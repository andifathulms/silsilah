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


def add_member(inv, user, role):
    """Create or raise a membership (never lowers a role, never the owner)."""
    tree = inv.tree
    existing = tree.memberships.filter(user=user).first()
    if existing and ROLE_RANK[existing.role] >= ROLE_RANK[role]:
        return existing
    if role == TreeMembership.ROLE_EDITOR:
        entitlements.check_editor_slot(tree, user)
    membership, _ = TreeMembership.objects.update_or_create(tree=tree, user=user, defaults={"role": role})
    return membership
