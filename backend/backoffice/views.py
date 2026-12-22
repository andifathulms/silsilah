"""The staff API behind /staf (is_staff). Lists and details carry counts and
metadata, never the people inside a tree; looking inside takes a support
session (reason, Viewer-level, 30 minutes). Every change is audited, and
only superusers give plans, change accounts or read everyone's log."""
import logging
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Count, Exists, OuterRef, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from billing import services as billing
from billing.models import Payment, PrintOrder
from billing.plans import PRODUCTS
from people.graph import generation_count
from people import privacy
from people.models import Person, Relationship, ShareLink
from people.serializers import PublicPersonSerializer
from people.views import tree_links, with_sibling_ranks
from proposals.models import ChangeRequest
from trees.models import Invitation, JoinRequest, Tree, TreeMembership

from . import stats
from .audit import record
from .models import StaffAction, SupportSession

log = logging.getLogger(__name__)


def _send(to, subject, body):
    """Plain-text staff e-mails (shipping, plan reminder) until phase 09 moves them onto silsilah.emails.
    Delivery problems are logged, never raised."""
    to = [address for address in to if address]
    if not to:
        return False
    try:
        send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, to)
        return True
    except Exception:  # noqa: BLE001 — any transport error is non-fatal
        log.exception("Could not send email %r", subject)
        return False

SUPPORT_MINUTES = 30
PAGE = 25


class StaffView(APIView):
    permission_classes = [IsAdminUser]


def superuser_only(request):
    if not request.user.is_superuser:
        return Response({"detail": "Hanya superadmin yang bisa melakukan ini."}, status=status.HTTP_403_FORBIDDEN)
    return None


def page_of(request, qs):
    try:
        page = max(1, int(request.query_params.get("page", 1)))
    except ValueError:
        page = 1
    count = qs.count()
    return qs[(page - 1) * PAGE: page * PAGE], {"count": count, "page": page, "pages": max(1, -(-count // PAGE))}


def days_param(request, allowed=(7, 30, 90), default=30):
    try:
        d = int(request.query_params.get("days", default))
    except ValueError:
        d = default
    return d if d in allowed else default


def reason_of(request, minimum=5):
    reason = str(request.data.get("reason") or "").strip()
    return reason if len(reason) >= minimum else None


# ---- overview ----

class OverviewView(StaffView):
    def get(self, request):
        return Response(stats.overview(days_param(request)))


class BadgesView(StaffView):
    """Counts for the sidebar: what is waiting for staff."""

    def get(self, request):
        return Response(stats.needs_you())


# ---- users ----

def _user_plan(user, now):
    best = None
    for tree in user.owned_trees.all():
        plan = stats.effective_plan(tree)
        if plan.code != "gratis" and (best is None or (plan.max_people or 10**9) > (best.max_people or 10**9)):
            best = plan
    return {"code": best.code, "name": best.name} if best else {"code": "gratis", "name": "Gratis"}


def user_row(u, now):
    seen = getattr(getattr(u, "activity", None), "last_seen_at", None)
    return {
        "id": u.pk, "username": u.username, "name": u.get_full_name(), "email": u.email,
        "login": "google" if hasattr(u, "google_identity") else "password",
        "trees_owned": u.n_owned, "trees_joined": u.n_joined,
        "last_seen_at": seen or u.last_login, "date_joined": u.date_joined,
        "is_active": u.is_active, "is_staff": u.is_staff, "is_superuser": u.is_superuser,
        "plan": _user_plan(u, now),
    }


def users_qs():
    return User.objects.select_related("activity", "google_identity").prefetch_related("owned_trees").annotate(
        n_owned=Count("owned_trees", distinct=True),
        n_joined=Count("memberships", filter=~Q(memberships__role=TreeMembership.ROLE_OWNER), distinct=True),
    )


class UserListView(StaffView):
    """GET ?q=&filter=owners|paying|inactive|staff&page="""

    def get(self, request):
        now = timezone.now()
        qs = users_qs().order_by("-date_joined")
        q = request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(Q(username__icontains=q) | Q(email__icontains=q) | Q(first_name__icontains=q)
                           | Q(last_name__icontains=q))
        f = request.query_params.get("filter", "")
        paying = Tree.objects.filter(owner=OuterRef("pk")).exclude(plan="gratis").filter(
            Q(plan_expires_at__isnull=True) | Q(plan_expires_at__gt=now))
        if f == "owners":
            qs = qs.filter(n_owned__gt=0)
        elif f == "paying":
            qs = qs.filter(Exists(paying))
        elif f == "inactive":
            cutoff = now - timedelta(days=90)
            qs = qs.filter(Q(activity__last_seen_at__lt=cutoff) | Q(activity__isnull=True, date_joined__lt=cutoff))
        elif f == "staff":
            qs = qs.filter(is_staff=True)
        rows, meta = page_of(request, qs)
        base = User.objects
        counts = {
            "all": base.count(),
            "owners": base.filter(owned_trees__isnull=False).distinct().count(),
            "paying": base.filter(Exists(paying)).count(),
            "staff": base.filter(is_staff=True).count(),
        }
        return Response({**meta, "counts": counts, "results": [user_row(u, now) for u in rows]})


class UserDetailView(StaffView):
    """GET one account: its trees, memberships, payments, join requests.
    PATCH {is_active?, is_staff?, reason} (superuser)."""

    def _payload(self, user):
        now = timezone.now()
        u = users_qs().get(pk=user.pk)
        owned = Tree.objects.filter(owner=user).select_related("owner")
        people = dict(Person.objects.filter(tree__in=owned, is_archived=False).values("tree_id")
                      .annotate(n=Count("id")).values_list("tree_id", "n"))
        memberships = TreeMembership.objects.filter(user=user).exclude(role=TreeMembership.ROLE_OWNER) \
            .select_related("tree", "tree__owner")
        payments = Payment.objects.filter(Q(created_by=user) | Q(tree__owner=user)).select_related("tree") \
            .order_by("-created_at")[:20]
        joins = JoinRequest.objects.filter(user=user).select_related("tree").order_by("-created_at")[:10]
        return {
            **user_row(u, now),
            "owned": [stats.tree_row(t, people=people.get(t.pk, 0)) for t in owned],
            "memberships": [{"tree": {"id": m.tree_id, "name": m.tree.name, "owner": m.tree.owner.username},
                             "role": m.role, "joined_at": m.joined_at} for m in memberships],
            "payments": [payment_row(p) for p in payments],
            "join_requests": [{"tree": j.tree.name, "status": j.status, "created_at": j.created_at} for j in joins],
            "actions": StaffActionSerializer.many(StaffAction.objects.filter(target_type="user", target_id=str(user.pk))[:20]),
        }

    def get(self, request, pk):
        return Response(self._payload(get_object_or_404(User, pk=pk)))

    def patch(self, request, pk):
        denied = superuser_only(request)
        if denied:
            return denied
        user = get_object_or_404(User, pk=pk)
        reason = reason_of(request)
        if not reason:
            return Response({"reason": "Tulis alasannya (minimal 5 huruf)."}, status=status.HTTP_400_BAD_REQUEST)
        if user == request.user:
            return Response({"detail": "Tidak bisa mengubah akun sendiri dari sini."}, status=status.HTTP_400_BAD_REQUEST)
        changed = []
        if "is_active" in request.data:
            user.is_active = bool(request.data["is_active"])
            changed.append("diaktifkan" if user.is_active else "dinonaktifkan")
            if not user.is_active:
                Token.objects.filter(user=user).delete()  # signs them out everywhere
        if "is_staff" in request.data:
            user.is_staff = bool(request.data["is_staff"])
            changed.append("dijadikan staf" if user.is_staff else "dicabut dari staf")
        if not changed:
            return Response({"detail": "Tidak ada perubahan."}, status=status.HTTP_400_BAD_REQUEST)
        user.save(update_fields=["is_active", "is_staff"])
        record(request.user, "user.update", f"Akun {user.username} {', '.join(changed)}", user, reason)
        return Response(self._payload(user))


# ---- trees ----

def trees_qs():
    return Tree.objects.select_related("owner").annotate(
        n_people=Count("people", filter=Q(people__is_archived=False), distinct=True),
        n_members=Count("memberships", distinct=True),
    )


class TreeListView(StaffView):
    """GET ?q=&filter=paid|full|approval|away&sort=new|people&page="""

    def get(self, request):
        now = timezone.now()
        qs = trees_qs()
        q = request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(owner__username__icontains=q) | Q(owner__email__icontains=q))
        f = request.query_params.get("filter", "")
        paid_q = ~Q(plan="gratis") & (Q(plan_expires_at__isnull=True) | Q(plan_expires_at__gt=now))
        if f == "paid":
            qs = qs.filter(paid_q)
        elif f == "full":
            qs = qs.filter(~paid_q, n_people__gte=40)
        elif f == "approval":
            qs = qs.filter(approval_mode=Tree.APPROVAL_CONTRIBUTORS)
        elif f == "away":
            qs = qs.filter(owner_last_seen_at__lt=now - timedelta(days=60))
        qs = qs.order_by("-n_people", "-created_at") if request.query_params.get("sort") == "people" \
            else qs.order_by("-created_at")
        rows, meta = page_of(request, qs)
        rows = list(rows)
        changed = stats.last_changed([t.pk for t in rows])
        counts = {
            "all": Tree.objects.count(),
            "paid": Tree.objects.filter(paid_q).count(),
            "approval": Tree.objects.filter(approval_mode=Tree.APPROVAL_CONTRIBUTORS).count(),
            "away": Tree.objects.filter(owner_last_seen_at__lt=now - timedelta(days=60)).count(),
        }
        return Response({**meta, "counts": counts, "results": [
            stats.tree_row(t, people=t.n_people, members=t.n_members, changed=changed.get(t.pk)) for t in rows]})


def active_session(user, tree):
    return SupportSession.objects.filter(staff=user, tree=tree, expires_at__gt=timezone.now()).first()


class TreeDetailView(StaffView):
    """GET a tree's size, members, proposals, links, plan and money; never
    the people inside it."""

    def get(self, request, pk):
        tree = get_object_or_404(trees_qs(), pk=pk)
        roles = dict(TreeMembership.objects.filter(tree=tree).values("role").annotate(n=Count("id"))
                     .values_list("role", "n"))
        proposals = dict(ChangeRequest.objects.filter(tree=tree).values("status").annotate(n=Count("id"))
                         .values_list("status", "n"))
        session = active_session(request.user, tree)
        return Response({
            **stats.tree_row(tree, people=tree.n_people, members=tree.n_members,
                             changed=stats.last_changed([tree.pk]).get(tree.pk)),
            "owner_email": tree.owner.email,
            "backup_owner": tree.backup_owner.username if tree.backup_owner_id else None,
            "kinship_style": tree.kinship_style,
            "relationships": Relationship.objects.filter(tree=tree).count(),
            "generations": generation_count(tree),
            "storage_bytes": stats.tree_storage(tree.pk),
            "roles": {r: roles.get(r, 0) for r in ("owner", "editor", "viewer")},
            "proposals": {"pending": proposals.get("pending", 0), "approved": proposals.get("approved", 0),
                          "total": sum(proposals.values())},
            "share_links": ShareLink.objects.filter(tree=tree).count(),
            "invitations_open": Invitation.objects.filter(tree=tree, revoked_at__isnull=True).count(),
            "payments": [payment_row(p) for p in Payment.objects.filter(tree=tree).order_by("-created_at")[:10]],
            "print_orders": [print_row(o) for o in PrintOrder.objects.filter(tree=tree).order_by("-created_at")[:10]],
            "can_view_full": request.user.is_superuser,
            "support": {"active_until": session.expires_at if session else None,
                        "recent": [{"staff": s.staff.username, "reason": s.reason, "at": s.created_at}
                                   for s in SupportSession.objects.filter(tree=tree).select_related("staff")[:5]]},
        })


class SupportOpenView(StaffView):
    """POST {reason}: open the tree for support, as a Viewer, for 30 minutes."""

    def post(self, request, pk):
        tree = get_object_or_404(Tree, pk=pk)
        reason = reason_of(request)
        if not reason:
            return Response({"reason": "Tulis alasannya (minimal 5 huruf)."}, status=status.HTTP_400_BAD_REQUEST)
        session = SupportSession.objects.create(staff=request.user, tree=tree, reason=reason,
                                                expires_at=timezone.now() + timedelta(minutes=SUPPORT_MINUTES))
        record(request.user, "tree.support_open", f'Membuka "{tree.name}" sebagai Viewer', tree, reason)
        return Response({"expires_at": session.expires_at}, status=status.HTTP_201_CREATED)


class SupportTreeView(StaffView):
    """GET the tree in the public share's shape. Staff see it as a Viewer
    (living people redacted) while a support session is open; superadmins
    see the whole tree, unredacted, at any time. Every superadmin look is
    still written to the log."""

    def get(self, request, pk):
        tree = get_object_or_404(Tree, pk=pk)
        full = request.user.is_superuser
        session = active_session(request.user, tree)
        if not session and not full:
            return Response({"detail": "Buka dulu untuk bantuan (dengan alasan).", "code": "support_closed"},
                            status=status.HTTP_403_FORBIDDEN)
        if full and not StaffAction.objects.filter(
            actor=request.user, action="tree.view_full", target_type="tree", target_id=str(tree.pk),
            created_at__gt=timezone.now() - timedelta(minutes=SUPPORT_MINUTES),
        ).exists():
            record(request.user, "tree.view_full", f'Melihat pohon "{tree.name}" lengkap', tree, "")
        people = list(Person.objects.filter(tree=tree, is_archived=False))
        rels, coparents, sibling_ranks = privacy.ranked_view(
            tree_links(tree), privacy.person_facts(people), privacy.FULL if full else privacy.VIEWER
        )
        return Response({
            "tree": {"id": tree.pk, "name": tree.name, "kinship_style": tree.kinship_style},
            "reason": session.reason if session else "",
            "counts": {"people": len(people), "generations": generation_count(tree)},
            "scope": "whole_tree", "root_person": None, "main_root": tree.main_root_id,
            "shared_by": "", "shared_at": session.created_at if session else timezone.now(),
            "expires_at": session.expires_at if session else None, "full": full,
            "people": with_sibling_ranks(
                PublicPersonSerializer(people, many=True, context={"request": request, "full": full}).data,
                sibling_ranks,
            ),
            "relationships": rels,
            "coparents": coparents,
        })


class SupportEndView(StaffView):
    """POST: close your own running support sessions on this tree now."""

    def post(self, request, pk):
        tree = get_object_or_404(Tree, pk=pk)
        now = timezone.now()
        ended = SupportSession.objects.filter(staff=request.user, tree=tree, expires_at__gt=now).update(expires_at=now)
        if ended:
            record(request.user, "tree.support_end", f'Mengakhiri sesi bantuan "{tree.name}"', tree)
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---- payments ----

def payment_row(p):
    note = (p.provider_payload or {}).get("notification") or {}
    row = {
        "id": p.pk, "order_id": p.order_id, "tree": {"id": p.tree_id, "name": p.tree.name},
        "kind": p.kind, "product": p.product, "description": p.description, "amount": p.amount,
        "status": p.status, "provider": p.provider, "payer_name": p.payer_name, "payer_email": p.payer_email,
        "created_at": p.created_at, "paid_at": p.paid_at,
        "confirmed_by": note.get("confirmed_by"), "reference": note.get("reference"),
    }
    if p.patungan_id:
        pat = p.patungan
        row["patungan"] = {"raised": pat.raised, "target": pat.target_amount, "status": pat.status}
    return row


class PaymentListView(StaffView):
    """GET ?status=pending|paid|failed&q=&page="""

    def get(self, request):
        qs = Payment.objects.select_related("tree", "patungan").order_by("-created_at")
        st = request.query_params.get("status", "pending")
        if st == "pending":
            qs = qs.filter(status=Payment.STATUS_PENDING)
        elif st == "paid":
            qs = qs.filter(status=Payment.STATUS_PAID)
        elif st == "failed":
            qs = qs.filter(status__in=[Payment.STATUS_FAILED, Payment.STATUS_EXPIRED])
        q = request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(Q(order_id__icontains=q) | Q(tree__name__icontains=q) | Q(payer_name__icontains=q)
                           | Q(payer_email__icontains=q))
        rows, meta = page_of(request, qs)
        days = days_param(request, (7, 30, 90, 365), 30)
        start = timezone.now() - timedelta(days=days)
        paid = Payment.objects.filter(status=Payment.STATUS_PAID, paid_at__gte=start, amount__gt=0)
        by_product = {}
        for product, amount in paid.values_list("product", "amount"):
            name = PRODUCTS[product].name if product in PRODUCTS else product
            by_product[name] = by_product.get(name, 0) + amount
        counts = {k: Payment.objects.filter(status__in=v).count() for k, v in {
            "pending": [Payment.STATUS_PENDING], "paid": [Payment.STATUS_PAID],
            "failed": [Payment.STATUS_FAILED, Payment.STATUS_EXPIRED]}.items()}
        return Response({**meta, "counts": counts, "results": [payment_row(p) for p in rows],
                         "revenue": {"days": days, "total": stats.revenue(start, timezone.now()),
                                     "by_product": sorted(by_product.items(), key=lambda x: -x[1])}})


class PaymentActionView(StaffView):
    """POST {action: "mark_paid", reference} | {action: "mark_failed", reason}."""

    def post(self, request, pk):
        payment = get_object_or_404(Payment.objects.select_related("tree"), pk=pk)
        if payment.status != Payment.STATUS_PENDING:
            return Response({"detail": "Pembayaran ini sudah tidak menunggu."}, status=status.HTTP_409_CONFLICT)
        action = request.data.get("action")
        if action == "mark_paid":
            reference = str(request.data.get("reference") or "").strip()
            if len(reference) < 3:
                return Response({"reference": "Isi referensi transfer (nama bank, nomor, atau catatan)."},
                                status=status.HTTP_400_BAD_REQUEST)
            billing.mark_paid(payment, {"confirmed_by": request.user.username, "reference": reference[:120]})
            record(request.user, "payment.mark_paid",
                   f"Tandai lunas {payment.order_id} · {payment.description} · Rp {payment.amount:,}".replace(",", "."),
                   payment, reference)
        elif action == "mark_failed":
            reason = reason_of(request) or "dibatalkan staf"
            billing.mark_failed(payment, payload={"failed_by": request.user.username, "reason": reason})
            record(request.user, "payment.mark_failed", f"Tandai gagal {payment.order_id}", payment, reason)
        else:
            return Response({"action": "Tindakan tidak dikenal."}, status=status.HTTP_400_BAD_REQUEST)
        payment.refresh_from_db()
        return Response(payment_row(payment))


# ---- print orders ----

def print_row(o):
    return {
        "id": o.pk, "tree": {"id": o.tree_id, "name": o.tree.name}, "product": o.product,
        "product_name": PRODUCTS[o.product].name if o.product in PRODUCTS else o.product,
        "quantity": o.quantity, "amount": o.amount, "status": o.status,
        "recipient_name": o.recipient_name, "phone": o.phone, "address": o.address, "city": o.city,
        "postal_code": o.postal_code, "notes": o.notes, "tracking_number": o.tracking_number,
        "province": o.province, "district": o.district, "village": o.village, "options": o.options,
        "created_at": o.created_at, "shipped_at": o.shipped_at,
    }


class PrintListView(StaffView):
    """GET ?status=awaiting_payment|paid|in_production|shipped|cancelled&page="""

    def get(self, request):
        qs = PrintOrder.objects.select_related("tree").order_by("-created_at")
        st = request.query_params.get("status", "paid")
        if st in dict(PrintOrder.STATUS_CHOICES):
            qs = qs.filter(status=st)
        rows, meta = page_of(request, qs)
        counts = dict(PrintOrder.objects.values("status").annotate(n=Count("id")).values_list("status", "n"))
        return Response({**meta, "counts": {k: counts.get(k, 0) for k, _ in PrintOrder.STATUS_CHOICES},
                         "results": [print_row(o) for o in rows]})


class PrintActionView(StaffView):
    """POST {action: "start_production"} | {action: "ship", tracking_number}
    | {action: "cancel", reason}."""

    def post(self, request, pk):
        with transaction.atomic():
            order = get_object_or_404(PrintOrder.objects.select_for_update(of=("self",)).select_related("tree", "created_by"), pk=pk)
            action = request.data.get("action")
            if action == "start_production" and order.status == PrintOrder.STATUS_PAID:
                order.status = PrintOrder.STATUS_PRODUCTION
                order.save(update_fields=["status"])
                record(request.user, "print.production", f"Pesanan cetak #{order.pk} mulai diproduksi", order)
            elif action == "ship" and order.status in (PrintOrder.STATUS_PAID, PrintOrder.STATUS_PRODUCTION):
                tracking = str(request.data.get("tracking_number") or "").strip()
                if len(tracking) < 4:
                    return Response({"tracking_number": "Isi nomor resi."}, status=status.HTTP_400_BAD_REQUEST)
                order.status = PrintOrder.STATUS_SHIPPED
                order.tracking_number = tracking[:80]
                order.shipped_at = timezone.now()
                order.save(update_fields=["status", "tracking_number", "shipped_at"])
                record(request.user, "print.ship", f"Pesanan cetak #{order.pk} dikirim · resi {tracking}", order)
                if order.created_by and order.created_by.email:
                    _send([order.created_by.email], f"Pesanan cetak {order.tree.name} sudah dikirim",
                          f"Halo {order.recipient_name},\n\nPesanan {print_row(order)['product_name']} untuk "
                          f"{order.tree.name} sudah kami kirim.\nNomor resi: {tracking}\n\nTerima kasih,\nTim Silsilah")
            elif action == "cancel" and order.status != PrintOrder.STATUS_SHIPPED:
                reason = reason_of(request)
                if not reason:
                    return Response({"reason": "Tulis alasannya."}, status=status.HTTP_400_BAD_REQUEST)
                order.status = PrintOrder.STATUS_CANCELLED
                order.save(update_fields=["status"])
                record(request.user, "print.cancel", f"Pesanan cetak #{order.pk} dibatalkan", order, reason)
            else:
                return Response({"detail": "Tindakan ini tidak cocok untuk status pesanan sekarang."},
                                status=status.HTTP_409_CONFLICT)
        return Response(print_row(order))


# ---- plans ----

def _last_reminder(tree_ids):
    out = {}
    for tid, at in StaffAction.objects.filter(action="plan.remind", target_type="tree",
                                              target_id__in=[str(t) for t in tree_ids]) \
            .values_list("target_id", "created_at"):
        if tid not in out or at > out[tid]:
            out[tid] = at
    return out


class PlansView(StaffView):
    """GET paid trees, what ends within 30 days, what lapsed, gifts given."""

    def get(self, request):
        now = timezone.now()
        paid_q = ~Q(plan="gratis") & (Q(plan_expires_at__isnull=True) | Q(plan_expires_at__gt=now))
        ending = list(stats.expiring(30, now))
        reminded = _last_reminder([t.pk for t in ending])
        lapsed = Tree.objects.exclude(plan="gratis").filter(plan_expires_at__lte=now,
                                                            plan_expires_at__gt=now - timedelta(days=30))
        gifts = Payment.objects.filter(provider="gift").select_related("tree", "created_by").order_by("-created_at")[:20]
        return Response({
            "paid_trees": Tree.objects.filter(paid_q).count(),
            "ending_30": len(ending),
            "lapsed_30": lapsed.count(),
            "plans": stats.plan_mix(),
            "warisan": {"sold": billing.warisan_sold(), "cap": billing.WARISAN_CAP},
            "ending": [{**stats.tree_row(t), "owner_email": t.owner.email,
                        "reminded_at": reminded.get(str(t.pk))} for t in ending],
            "lapsed": [stats.tree_row(t) | {"expired_at": t.plan_expires_at} for t in lapsed.select_related("owner")[:20]],
            "gifts": [{"tree": {"id": g.tree_id, "name": g.tree.name}, "description": g.description,
                       "by": g.created_by.username if g.created_by else None, "at": g.created_at} for g in gifts],
            "products": [{"code": p.code, "name": p.name} for p in PRODUCTS.values() if p.kind == "plan"],
            "can_grant": request.user.is_superuser,
        })


class PlanRemindView(StaffView):
    """POST {tree}: email the owner that the plan ends soon."""

    def post(self, request):
        tree = get_object_or_404(Tree.objects.select_related("owner"), pk=request.data.get("tree") or 0)
        if not tree.plan_expires_at or not tree.owner.email:
            return Response({"detail": "Pohon ini tidak punya tanggal berakhir atau pemiliknya tanpa email."},
                            status=status.HTTP_400_BAD_REQUEST)
        when = tree.plan_expires_at.astimezone(stats.WIB).strftime("%d-%m-%Y")
        sent = _send([tree.owner.email], f"Paket {stats.effective_plan(tree).name} untuk {tree.name} berakhir {when}",
                     f"Halo {tree.owner.first_name or tree.owner.username},\n\n"
                     f"Paket {stats.effective_plan(tree).name} untuk pohon \"{tree.name}\" berakhir pada {when}. "
                     "Setelah itu pohon tetap utuh dan bisa dibuka, tetapi kembali ke batas paket Gratis.\n\n"
                     f"Perpanjang di sini: {settings.FRONTEND_URL}/trees/{tree.pk}?upgrade=1\n\nSalam,\nTim Silsilah")
        if not sent:
            return Response({"detail": "Email gagal dikirim."}, status=status.HTTP_502_BAD_GATEWAY)
        record(request.user, "plan.remind", f'Pengingat paket dikirim ke pemilik "{tree.name}"', tree)
        return Response({"reminded_at": timezone.now()})


class PlanGrantView(StaffView):
    """POST {tree, product, reason} (superuser): give a plan without payment."""

    def post(self, request):
        denied = superuser_only(request)
        if denied:
            return denied
        tree = get_object_or_404(Tree, pk=request.data.get("tree") or 0)
        reason = reason_of(request)
        if not reason:
            return Response({"reason": "Tulis alasannya (minimal 5 huruf)."}, status=status.HTTP_400_BAD_REQUEST)
        payment = billing.grant_plan(tree, str(request.data.get("product") or ""), request.user, reason)
        tree.refresh_from_db()
        record(request.user, "plan.grant", f'Beri paket {PRODUCTS[payment.product].name} ke "{tree.name}"', tree, reason)
        return Response(stats.tree_row(tree), status=status.HTTP_201_CREATED)


# ---- system and the audit log ----

class StaffActionSerializer:
    @staticmethod
    def many(rows):
        return [{"id": a.pk, "actor": a.actor.username if a.actor_id else None, "action": a.action,
                 "summary": a.summary, "target_type": a.target_type, "target_id": a.target_id,
                 "reason": a.reason, "at": a.created_at} for a in rows]


class SystemView(StaffView):
    def get(self, request):
        return Response(stats.system())


class AuditLogView(StaffView):
    """GET ?action=<prefix>&page=: everyone's actions for superusers, your
    own for other staff."""

    def get(self, request):
        qs = StaffAction.objects.select_related("actor")
        if not request.user.is_superuser:
            qs = qs.filter(actor=request.user)
        prefix = request.query_params.get("action", "").strip()
        if prefix:
            qs = qs.filter(action__startswith=prefix)
        rows, meta = page_of(request, qs)
        return Response({**meta, "results": StaffActionSerializer.many(rows), "all_staff": request.user.is_superuser})
