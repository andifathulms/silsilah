"""Numbers for the backoffice. Counts and metadata only: nothing here returns
the names, dates or photos of the people inside a family's tree."""
from datetime import timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.contrib.auth.models import User
from django.db import connection
from django.db.models import Count, Max, Q, Sum
from django.utils import timezone

from billing.entitlements import effective_plan
from billing.models import Payment, PrintOrder
from billing.plans import PLANS, WARISAN_CAP
from billing.services import warisan_sold
from people.models import HeritageItem, MediaItem, Person, PersonChangeLog, PersonFact, ShareLink
from proposals.models import ChangeRequest
from trees.models import Invitation, Tree, TreeMembership

from .models import SystemStatus

WIB = ZoneInfo("Asia/Jakarta")
EXPIRING_DAYS = 7


def today():
    return timezone.now().astimezone(WIB).date()


def window(days, now=None):
    now = now or timezone.now()
    return now - timedelta(days=days), now


def active_tree_ids(start, end):
    """Trees someone worked on between start and end: people added or
    edited, or proposals made."""
    ids = set(Person.objects.filter(created_at__gte=start, created_at__lt=end).values_list("tree_id", flat=True))
    ids |= set(PersonChangeLog.objects.filter(changed_at__gte=start, changed_at__lt=end)
               .values_list("person__tree_id", flat=True))
    ids |= set(ChangeRequest.objects.filter(created_at__gte=start, created_at__lt=end).values_list("tree_id", flat=True))
    return ids


def revenue(start, end):
    return Payment.objects.filter(status=Payment.STATUS_PAID, paid_at__gte=start, paid_at__lt=end, amount__gt=0) \
        .aggregate(s=Sum("amount"))["s"] or 0


def _kpi(value, before):
    change = None if not before else round((value - before) * 100 / before)
    return {"value": value, "before": before, "change_pct": change}


def daily_signups(days):
    end = today()
    start = end - timedelta(days=days - 1)
    counts = {}
    for joined in User.objects.filter(date_joined__gte=timezone.now() - timedelta(days=days + 1)) \
            .values_list("date_joined", flat=True):
        d = joined.astimezone(WIB).date()
        counts[d] = counts.get(d, 0) + 1
    return [{"day": (start + timedelta(days=i)).isoformat(), "count": counts.get(start + timedelta(days=i), 0)}
            for i in range(days)]


def funnel(start, end):
    """Of the people who signed up in the period: how far they got."""
    users = User.objects.filter(date_joined__gte=start, date_joined__lt=end)
    signed = users.count()
    trees = Tree.objects.filter(owner__in=users)
    made = trees.values("owner").distinct().count()
    filled = trees.annotate(n=Count("people", filter=Q(people__is_archived=False))).filter(n__gte=10) \
        .values("owner").distinct().count()
    invited_trees = set(TreeMembership.objects.filter(tree__in=trees).exclude(role=TreeMembership.ROLE_OWNER)
                        .values_list("tree_id", flat=True))
    invited_trees |= set(Invitation.objects.filter(tree__in=trees).values_list("tree_id", flat=True))
    invited_trees |= set(ShareLink.objects.filter(tree__in=trees).values_list("tree_id", flat=True))
    invited = trees.filter(pk__in=invited_trees).values("owner").distinct().count()
    paid = trees.filter(payments__status=Payment.STATUS_PAID, payments__amount__gt=0).values("owner").distinct().count()
    steps = [("signed_up", "Daftar", signed), ("made_tree", "Membuat pohon", made),
             ("ten_people", "Mengisi ≥ 10 orang", filled), ("invited", "Mengundang keluarga", invited),
             ("paid", "Membayar", paid)]
    return [{"key": k, "label": label, "count": n, "pct": round(n * 100 / signed) if signed else 0}
            for k, label, n in steps]


def plan_mix():
    counts = {code: 0 for code in PLANS}
    for tree in Tree.objects.only("plan", "plan_expires_at", "owner_id"):
        counts[effective_plan(tree).code] += 1
    return [{"code": code, "name": PLANS[code].name, "trees": n} for code, n in counts.items()]


def expiring(days, now=None):
    now = now or timezone.now()
    return Tree.objects.exclude(plan="gratis").filter(
        plan_expires_at__gt=now, plan_expires_at__lte=now + timedelta(days=days)
    ).select_related("owner").order_by("plan_expires_at")


def needs_you():
    now = timezone.now()
    pending = Payment.objects.filter(status=Payment.STATUS_PENDING, provider="manual")
    oldest = pending.order_by("created_at").values_list("created_at", flat=True).first()
    to_produce = PrintOrder.objects.filter(status=PrintOrder.STATUS_PAID)
    in_production = PrintOrder.objects.filter(status=PrintOrder.STATUS_PRODUCTION)
    return {
        "payments_pending": pending.count(),
        "payments_oldest": oldest,
        "prints_to_produce": to_produce.count(),
        "prints_in_production": in_production.count(),
        "plans_expiring": expiring(EXPIRING_DAYS, now).count(),
        "owners_away": Tree.objects.filter(owner_last_seen_at__lt=now - timedelta(days=60)).count(),
    }


def overview(days):
    now = timezone.now()
    start, end = window(days, now)
    prev_start = start - timedelta(days=days)
    users_now = User.objects.filter(date_joined__gte=start).count()
    users_before = User.objects.filter(date_joined__gte=prev_start, date_joined__lt=start).count()
    people_now = Person.objects.filter(created_at__gte=start).count()
    people_before = Person.objects.filter(created_at__gte=prev_start, created_at__lt=start).count()
    return {
        "days": days,
        "kpis": {
            "new_users": _kpi(users_now, users_before),
            "active_trees": _kpi(len(active_tree_ids(start, end)), len(active_tree_ids(prev_start, start))),
            "people_added": _kpi(people_now, people_before),
            "revenue": _kpi(revenue(start, end), revenue(prev_start, start)),
        },
        "totals": {"users": User.objects.count(), "trees": Tree.objects.count(),
                   "people": Person.objects.filter(is_archived=False).count()},
        "daily_signups": daily_signups(days),
        "funnel": funnel(start, end),
        "plans": plan_mix(),
        "warisan": {"sold": warisan_sold(), "cap": WARISAN_CAP},
        "needs": needs_you(),
        "health": health_brief(),
    }


# ---- trees ----

def tree_row(tree, people=None, members=None, changed=None):
    plan = effective_plan(tree)
    return {
        "id": tree.pk, "name": tree.name,
        "owner": {"id": tree.owner_id, "username": tree.owner.username, "name": tree.owner.get_full_name()},
        "people": people, "members": members, "last_changed": changed,
        "plan": plan.code, "plan_name": plan.name, "plan_expires_at": tree.plan_expires_at if plan.code != "gratis" else None,
        "max_people": plan.max_people, "approval_mode": tree.approval_mode,
        "created_at": tree.created_at, "owner_last_seen_at": tree.owner_last_seen_at,
    }


def tree_storage(tree_id):
    total = 0
    for model in (MediaItem, PersonFact, HeritageItem):
        total += model.objects.filter(person__tree_id=tree_id).aggregate(s=Sum("size_bytes"))["s"] or 0
    return total


def last_changed(tree_ids):
    """{tree_id: latest person add/edit or proposal}."""
    out = {}

    def merge(rows):
        for tid, at in rows:
            if at and (tid not in out or at > out[tid]):
                out[tid] = at

    merge(Person.objects.filter(tree_id__in=tree_ids).values("tree_id").annotate(m=Max("created_at"))
          .values_list("tree_id", "m"))
    merge(PersonChangeLog.objects.filter(person__tree_id__in=tree_ids).values("person__tree_id")
          .annotate(m=Max("changed_at")).values_list("person__tree_id", "m"))
    merge(ChangeRequest.objects.filter(tree_id__in=tree_ids).values("tree_id").annotate(m=Max("created_at"))
          .values_list("tree_id", "m"))
    return out


# ---- system ----

def _meminfo():
    try:
        with open("/proc/meminfo") as f:
            rows = dict(line.split(":", 1) for line in f)
        kb = lambda k: int(rows[k].split()[0])  # noqa: E731
        with open("/proc/loadavg") as f:
            load = [float(x) for x in f.read().split()[:3]]
        return {"mem_total_mb": kb("MemTotal") // 1024, "mem_available_mb": kb("MemAvailable") // 1024,
                "swap_used_mb": (kb("SwapTotal") - kb("SwapFree")) // 1024, "load": load}
    except (OSError, KeyError, ValueError):
        return None


def _media_bytes():
    total = 0
    for model in (MediaItem, PersonFact, HeritageItem):
        total += model.objects.aggregate(s=Sum("size_bytes"))["s"] or 0
    return total


def _db_bytes():
    if connection.vendor != "postgresql":
        return None
    with connection.cursor() as cur:
        cur.execute("SELECT pg_database_size(current_database())")
        return cur.fetchone()[0]


def health_brief():
    mem = _meminfo()
    backup = SystemStatus.objects.filter(key="backup").first()
    ok = bool(mem is None or (mem["mem_available_mb"] >= 500 and mem["load"][0] <= 2))
    return {"ok": ok, "server": mem, "backup_at": backup.value.get("at") if backup else None}


def system():
    backup = SystemStatus.objects.filter(key="backup").first()
    return {
        "release": settings.RELEASE,
        "server": _meminfo(),
        "backup": backup.value if backup else None,
        "client_errors": (SystemStatus.objects.filter(key="client_errors").values_list("value", flat=True).first()
                          or {}).get("items", []),
        "db_bytes": _db_bytes(),
        "media_bytes": _media_bytes(),
        "storage": "s3" if "s3" in settings.STORAGES["default"]["BACKEND"].lower() else "local",
        "email": settings.EMAIL_BACKEND.rsplit(".", 1)[-1],
        "counts": {
            "users": User.objects.count(), "trees": Tree.objects.count(),
            "people": Person.objects.count(), "payments": Payment.objects.count(),
        },
    }
