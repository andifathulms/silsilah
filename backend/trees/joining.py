"""Joining a tree with an invite code (or a legacy invite link).

Codes are short and typed by hand ("DARMO-7K4PQ9"); links carry the long
token. Both resolve to an Invitation here, and every rule about expiry,
uses, revocation and guessing lives in this module.
"""
from django.core.cache import cache
from django.db import transaction
from django.db.models import F
from rest_framework import status
from rest_framework.exceptions import APIException, NotFound

from billing import entitlements
from proposals import notify

from .models import Invitation, TreeMembership, normalize_code

# Wrong guesses allowed per hour, per account and per IP.
MAX_FAILED_LOOKUPS = 10
FAIL_WINDOW = 60 * 60


class TooManyAttempts(APIException):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_code = "too_many_attempts"
    default_detail = "Too many wrong codes. Try again in an hour, or ask the admin to send the link."


class CodeUnusable(APIException):
    status_code = status.HTTP_410_GONE
    default_code = "code_unusable"

    def __init__(self, reason):
        messages = {
            "revoked": "This code was cancelled by the tree's admin.",
            "expired": "This code has expired. Ask the admin for a new one.",
            "used_up": "This code has already been used. Ask the admin for a new one.",
        }
        super().__init__({"code": reason, "detail": messages.get(reason, "This code can't be used.")})


class JoinClosed(APIException):
    """The share link's owner switched asking to join off."""

    status_code = status.HTTP_403_FORBIDDEN
    default_code = "join_closed"

    def __init__(self):
        super().__init__({"code": "join_closed", "detail": "This link doesn't take join requests."})


class TooManyRequests(APIException):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_code = "too_many_requests"

    def __init__(self):
        super().__init__({"code": "too_many_requests", "detail": "Too many requests. Try again in an hour."})


# Requests one account may send from share links per hour.
MAX_SHARE_REQUESTS = 5


def _client_keys(request):
    ip = (request.META.get("HTTP_X_FORWARDED_FOR") or request.META.get("REMOTE_ADDR") or "").split(",")[0].strip()
    keys = [f"join-fail:ip:{ip}"]
    if request.user and request.user.is_authenticated:
        keys.append(f"join-fail:user:{request.user.id}")
    return keys


def _check_rate(request):
    if any((cache.get(k) or 0) >= MAX_FAILED_LOOKUPS for k in _client_keys(request)):
        raise TooManyAttempts()


def _record_failure(request):
    for k in _client_keys(request):
        if cache.add(k, 1, FAIL_WINDOW):
            continue
        try:
            cache.incr(k)
        except ValueError:
            cache.set(k, 1, FAIL_WINDOW)


def find_invitation(request, key, *, usable=True):
    """Resolve a typed code or a link token. Wrong guesses count toward the
    rate limit; a known but unusable code says why (410)."""
    _check_rate(request)
    key = (key or "").strip()
    inv = None
    if len(key) == 32 and all(c in "0123456789abcdef" for c in key.lower()):
        inv = Invitation.objects.select_related("tree", "invited_by", "person").filter(token=key.lower()).first()
    if inv is None:
        code = normalize_code(key)
        if code:
            inv = Invitation.objects.select_related("tree", "invited_by", "person").filter(code=code).first()
    if inv is None:
        _record_failure(request)
        raise NotFound("No invite with this code. Check the spelling with whoever sent it.")
    if usable:
        reason = inv.problem()
        if reason:
            raise CodeUnusable(reason)
    return inv


ROLE_RANK = {TreeMembership.ROLE_VIEWER: 1, TreeMembership.ROLE_EDITOR: 2, TreeMembership.ROLE_OWNER: 3}


@transaction.atomic
def consume(inv):
    """Count one use, refusing if someone else just used the last one."""
    inv = Invitation.objects.select_for_update().get(pk=inv.pk)
    reason = inv.problem()
    if reason:
        raise CodeUnusable(reason)
    Invitation.objects.filter(pk=inv.pk).update(uses=F("uses") + 1)
    inv.refresh_from_db()
    return inv


def add_member(tree, user, role):
    """Create or raise a membership (never lowers a role, never the owner)."""
    existing = tree.memberships.filter(user=user).first()
    if existing and ROLE_RANK[existing.role] >= ROLE_RANK[role]:
        return existing
    if role == TreeMembership.ROLE_EDITOR:
        entitlements.check_editor_slot(tree, user)
    membership, _ = TreeMembership.objects.update_or_create(tree=tree, user=user, defaults={"role": role})
    return membership


# --- Joining, with or without the admin -------------------------------------

def _usable_person(tree, user, person_id):
    """The person someone says they are, if it's free to link to them.
    Returns (person or None, warning or None)."""
    from people.models import Person

    if not person_id:
        return None, None
    person = Person.objects.filter(pk=person_id, tree=tree, is_archived=False, is_placeholder=False).first()
    if person is None:
        return None, None
    if person.claimed_by_id and person.claimed_by_id != user.id:
        return None, "already_claimed"
    if Person.objects.filter(tree=tree, claimed_by=user).exclude(pk=person.pk).exists():
        return None, "has_profile"
    return person, None


def clean_new_person(tree, raw):
    """Validate "add me to the tree": a name, an optional gender, and up to
    two parents already in this tree."""
    from rest_framework.exceptions import ValidationError

    from people.genders import normalize_gender
    from people.models import Person

    if not raw:
        return None
    if not isinstance(raw, dict):
        raise ValidationError({"new_person": "Send your name and parents."})
    name = str(raw.get("name") or "").strip()[:200]
    if not name:
        raise ValidationError({"new_person": "Type your name."})
    try:
        gender = normalize_gender(raw.get("gender"))
    except ValidationError:
        gender = ""  # a third value: join anyway, gender not recorded
    parent_ids = [p for p in (raw.get("parents") or []) if isinstance(p, int)][:2]
    parents = list(Person.objects.filter(tree=tree, pk__in=parent_ids, is_archived=False).values_list("id", flat=True))
    return {"name": name, "gender": gender, "parents": parents}


def new_person_ops(new_person):
    ops = [{"action": "create_person", "temp_ref": "new:1", "payload": {"name": new_person["name"], "gender": new_person["gender"]}}]
    for pid in new_person["parents"]:
        ops.append({"action": "create_relationship", "payload": {"type": "parent_child", "person_a": pid, "person_b": "new:1"}})
    return ops


def _add_me(tree, user, new_person, inv, approved_by=None):
    """Put the joiner into the tree as their own profile. Applied now when the
    admin is approving their join; otherwise a proposal for the admin."""
    from proposals import services as proposals

    note = f"Bergabung lewat kode {inv.code}" if inv is not None else "Bergabung lewat tautan berbagi"
    return proposals.submit_for_author(
        tree, user, new_person_ops(new_person), note, approved_by=approved_by, claim_ref="new:1"
    )


@transaction.atomic
def join(inv, user, person_id=None, new_person=None):
    """Use a code. Returns a dict the client shows:
    {"status": "member" | "joined" | "pending", "tree", "role", ...}."""
    from .models import JoinRequest

    tree = inv.tree
    new_person = None if person_id else clean_new_person(tree, new_person)
    role = tree.role_for(user)
    if role == TreeMembership.ROLE_OWNER or (role and ROLE_RANK[role] >= ROLE_RANK[inv.role]):
        return {"status": "member", "tree": tree.id, "role": role}

    person, warning = _usable_person(tree, user, person_id or inv.person_id)
    # Asking for a higher role always goes to the admin.
    if inv.needs_approval or role is not None:
        inv = consume(inv)
        req, created = JoinRequest.objects.update_or_create(
            tree=tree,
            user=user,
            status=JoinRequest.STATUS_PENDING,
            defaults={"invitation": inv, "role": inv.role, "person": person, "new_person": new_person},
        )
        if created:  # a repeated request updates the row and sends nothing
            transaction.on_commit(lambda: notify.join_requested(req))
        return {"status": "pending", "tree": tree.id, "role": role, "request": req.id, "warning": warning}

    inv = consume(inv)
    granted, downgraded = _grant(tree, inv, user, inv.role)
    claim_pending = False
    if new_person is not None:
        # Adding a person always goes past the admin.
        _add_me(tree, user, new_person, inv)
        claim_pending = True
    elif person is not None:
        # Without an admin in the loop, a profile claim still needs one.
        from proposals import services as proposals

        try:
            cr, _ = proposals.submit(tree, user, [{"action": "claim_person", "target_person": person.id}])
            claim_pending = cr.status == "pending"
        except Exception:  # noqa: BLE001 — a failed claim must not undo joining
            warning = warning or "claim_failed"
    return {
        "status": "joined",
        "tree": tree.id,
        "role": granted.role,
        "downgraded": downgraded,
        "claim_pending": claim_pending,
        "warning": warning,
    }


@transaction.atomic
def request_from_share(share, user, person_id=None, new_person=None, message=""):
    """Ask to join from a public share link. Always a request for the viewer role: the admin checks who it is and may
    give more. Only people inside the link can be named."""
    from .models import JoinRequest

    if not share.allow_join_requests:
        raise JoinClosed()
    tree = share.tree
    role = tree.role_for(user)
    if role:
        return {"status": "member", "tree": tree.id, "role": role}
    waiting = JoinRequest.objects.filter(tree=tree, user=user, status=JoinRequest.STATUS_PENDING).first()
    if waiting and waiting.invitation_id:
        # Asked with a code already (perhaps for a higher role): keep that one.
        return {"status": "pending", "request": waiting.id, "created_at": waiting.created_at}

    key = f"share-join:user:{user.id}"
    cache.add(key, 0, FAIL_WINDOW)
    if (cache.get(key) or 0) >= MAX_SHARE_REQUESTS:
        raise TooManyRequests()

    allowed = share.allowed_person_ids()
    person, _ = _usable_person(tree, user, person_id if person_id in allowed else None)
    new_person = None if person else clean_new_person(tree, new_person)
    if new_person:
        new_person["parents"] = [pid for pid in new_person["parents"] if pid in allowed]
    req, created = JoinRequest.objects.update_or_create(
        tree=tree,
        user=user,
        status=JoinRequest.STATUS_PENDING,
        defaults={
            "invitation": None,
            "share_link": share,
            "role": TreeMembership.ROLE_VIEWER,
            "person": person,
            "new_person": new_person,
            "message": str(message or "").strip()[:300],
        },
    )
    if created:
        transaction.on_commit(lambda: notify.join_requested(req))
    try:
        cache.incr(key)
    except ValueError:  # the hour ended in between
        cache.set(key, 1, FAIL_WINDOW)
    return {"status": "pending", "request": req.id, "created_at": req.created_at}


def role_in_effect(inv):
    """The role this invitation gives today: an editor invitation gives viewer while the plan has no free slot."""
    if inv.role == TreeMembership.ROLE_EDITOR:
        try:
            entitlements.check_editor_slot(inv.tree)
        except entitlements.PlanLimitExceeded:
            return TreeMembership.ROLE_VIEWER
    return inv.role


def _grant(tree, inv, user, role):
    """Add the membership. A contributor role the plan can't cover becomes
    viewer (they can still suggest), rather than failing."""
    downgraded = False
    if role == TreeMembership.ROLE_EDITOR:
        try:
            entitlements.check_editor_slot(tree, user)
        except entitlements.PlanLimitExceeded:
            role, downgraded = TreeMembership.ROLE_VIEWER, True
    membership = add_member(tree, user, role)
    if membership.joined_via_id is None and inv is not None:
        from django.utils import timezone

        membership.joined_via = inv
        membership.joined_at = timezone.now()
        membership.save(update_fields=["joined_via", "joined_at"])
    return membership, downgraded


@transaction.atomic
def approve(req, reviewer, role=None):
    from django.utils import timezone
    from rest_framework.exceptions import ValidationError

    from .models import JoinRequest

    # Lock only the request row: invitation is nullable (outer join), and
    # Postgres refuses FOR UPDATE on the nullable side of an outer join.
    req = JoinRequest.objects.select_for_update(of=("self",)).select_related("tree", "invitation").get(pk=req.pk)
    if req.status != JoinRequest.STATUS_PENDING:
        raise ValidationError({"detail": f"This request is already {req.status}."})
    role = role or req.role
    if role not in (TreeMembership.ROLE_EDITOR, TreeMembership.ROLE_VIEWER):
        raise ValidationError({"role": "Choose viewer or editor."})

    membership, downgraded = _grant(req.tree, req.invitation, req.user, role)

    # The admin approving is the identity check: link the profile directly.
    person, warning = _usable_person(req.tree, req.user, req.person_id)
    if person is not None and person.claimed_by_id != req.user.id:
        person.claimed_by = req.user
        person.save(update_fields=["claimed_by"])
    elif req.new_person:
        new_person = clean_new_person(req.tree, req.new_person)
        try:
            with transaction.atomic():
                _add_me(req.tree, req.user, new_person, req.invitation, approved_by=reviewer)
        except entitlements.PlanLimitExceeded:
            # Over the plan's people/generations: they still join; adding
            # them waits in Usulan until the tree is upgraded.
            _add_me(req.tree, req.user, new_person, req.invitation)
            warning = "person_waiting"

    req.status = JoinRequest.STATUS_APPROVED
    req.role = membership.role
    req.decided_by = reviewer
    req.decided_at = timezone.now()
    req.save()
    return req, {"downgraded": downgraded, "warning": warning}


def decide(req, user, status_to, note=""):
    from django.utils import timezone
    from rest_framework.exceptions import ValidationError

    from .models import JoinRequest

    if req.status != JoinRequest.STATUS_PENDING:
        raise ValidationError({"detail": f"This request is already {req.status}."})
    req.status = status_to
    req.decided_by = user
    req.decided_at = timezone.now()
    req.note = (note or "")[:300]
    req.save()
    return req


def people_matching(inv, query):
    """'Yang mana Anda?': a few people in the tree whose name matches, for a
    code holder. Names only (plus years for those who have died)."""
    from people.models import Person
    from people.share_summary import person_hints

    q = (query or "").strip()
    if len(q) < 3:
        return []
    found = list(
        Person.objects.filter(tree=inv.tree, is_archived=False, is_placeholder=False, name__icontains=q)
        .order_by("name")[:6]
    )
    hints = person_hints(inv.tree, [p.id for p in found])
    return [
        {
            "id": p.id,
            "name": p.name,
            "years": None if p.is_living else (
                f"{p.birth_date.year if p.birth_date else '?'}–{p.death_date.year if p.death_date else '?'}"
            ),
            "gender": p.gender,
            "hint": hints.get(p.id, ""),
            "claimed": bool(p.claimed_by_id),
        }
        for p in found
    ]
