"""Backup admin (Admin cadangan) handover.

The owner names one member as backup. After the owner has been away
TAKEOVER_AFTER_DAYS, the backup can ask to take over: the owner is emailed
and has TAKEOVER_NOTICE_DAYS to come back (opening the tree cancels it).
After that the backup confirms and becomes the owner. Nothing is deleted;
the previous owner stays a member.
"""
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from billing import entitlements

from .models import Tree, TreeMembership


@transaction.atomic
def request_takeover(tree, user):
    tree = Tree.objects.select_for_update().get(pk=tree.pk)
    state = tree.takeover_state(user)
    if state != "request":
        raise ValidationError({"detail": "A takeover can't be requested right now.", "state": state})
    tree.takeover_requested_at = timezone.now()
    tree.save(update_fields=["takeover_requested_at"])
    from proposals import notify

    transaction.on_commit(lambda: notify.takeover_requested(tree))
    return tree


@transaction.atomic
def complete_takeover(tree, user):
    tree = Tree.objects.select_for_update().get(pk=tree.pk)
    if tree.takeover_state(user) != "confirm":
        raise ValidationError({"detail": "The notice period hasn't ended, or the owner came back."})
    previous = tree.owner
    old = tree.memberships.get(user=previous)
    new = tree.memberships.get(user=user)

    # The previous owner keeps editing rights if the plan has an editor slot,
    # otherwise they stay as a viewer. Nobody loses access to the tree.
    old.role = TreeMembership.ROLE_VIEWER
    old.save(update_fields=["role"])
    try:
        entitlements.check_editor_slot(tree, previous)
        old.role = TreeMembership.ROLE_EDITOR
        old.save(update_fields=["role"])
    except entitlements.PlanLimitExceeded:
        pass
    new.role = TreeMembership.ROLE_OWNER
    new.is_trusted = False
    new.save(update_fields=["role", "is_trusted"])

    tree.owner = user
    tree.backup_owner = None
    tree.takeover_requested_at = None
    tree.owner_last_seen_at = timezone.now()
    tree.save(update_fields=["owner", "backup_owner", "takeover_requested_at", "owner_last_seen_at"])
    from proposals import notify

    transaction.on_commit(lambda: notify.takeover_done(tree, previous))
    return tree
