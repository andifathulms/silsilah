import uuid
from datetime import timedelta

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone


def _invite_token():
    return uuid.uuid4().hex


class Tree(models.Model):
    # How contributors' (editors') writes land. "contributors" = they become
    # proposals (Usulan) the owner approves; "off" = editors write directly.
    APPROVAL_OFF = "off"
    APPROVAL_CONTRIBUTORS = "contributors"
    APPROVAL_CHOICES = [
        (APPROVAL_OFF, "Editors write directly"),
        (APPROVAL_CONTRIBUTORS, "Editors' changes need approval"),
    ]

    # Backup admin (Admin cadangan): reviews proposals once the owner has been
    # away this long, and can take over the tree after the longer period.
    BACKUP_REVIEW_AFTER_DAYS = 60
    TAKEOVER_AFTER_DAYS = 180
    TAKEOVER_NOTICE_DAYS = 7

    name = models.CharField(max_length=200)
    owner = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="owned_trees"
    )
    is_public_link_enabled = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    # Billing: plans are bought per tree (the family pays, not each person).
    # Only billing.services may change these — never the tree API.
    plan = models.CharField(max_length=32, default="gratis")
    # Null with a paid plan = lifetime (Warisan). Ignored for Gratis.
    plan_expires_at = models.DateTimeField(null=True, blank=True)
    # New trees require approval; trees that existed before this setting keep
    # direct editing (the migration backfills "off").
    approval_mode = models.CharField(
        max_length=16, choices=APPROVAL_CHOICES, default=APPROVAL_CONTRIBUTORS
    )
    backup_owner = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="backup_for_trees"
    )
    # Last time the owner opened the tree; drives the backup admin's rights.
    owner_last_seen_at = models.DateTimeField(default=timezone.now)
    # Set when the backup asks to take over; cleared if the owner comes back.
    takeover_requested_at = models.DateTimeField(null=True, blank=True)
    # Regional kinship terms shown beside the formal label (Eyang, Ompung…).
    KINSHIP_CHOICES = [
        ("umum", "General Indonesian"),
        ("jawa", "Javanese"),
        ("sunda", "Sundanese"),
        ("batak", "Batak Toba"),
        ("minang", "Minangkabau"),
        ("bugis", "Bugis"),
    ]
    kinship_style = models.CharField(max_length=10, choices=KINSHIP_CHOICES, default="umum")

    def __str__(self):
        return self.name

    @property
    def effective_plan(self):
        from billing.entitlements import effective_plan

        return effective_plan(self)

    def role_for(self, user):
        """Return the requesting user's role in this tree, or None."""
        if not user or not user.is_authenticated:
            return None
        membership = self.memberships.filter(user=user).first()
        return membership.role if membership else None

    def requires_proposals(self, user):
        """Editors of an approval-mode tree can't write directly."""
        return (
            self.approval_mode == self.APPROVAL_CONTRIBUTORS
            and self.role_for(user) == TreeMembership.ROLE_EDITOR
        )

    def can_review(self, user):
        """Who approves, rejects and reverts proposals: the owner, or the
        backup admin while the owner has been away long enough."""
        if self.role_for(user) == TreeMembership.ROLE_OWNER:
            return True
        return (
            self.is_backup(user)
            and self.owner_inactive_days() >= self.BACKUP_REVIEW_AFTER_DAYS
        )

    def is_backup(self, user):
        return bool(
            user
            and user.is_authenticated
            and self.backup_owner_id == user.id
            and self.role_for(user) == TreeMembership.ROLE_EDITOR
        )

    def owner_inactive_days(self):
        return max(0, (timezone.now() - self.owner_last_seen_at).days)

    def mark_owner_seen(self):
        """Called when the owner opens the tree. Throttled to one write an
        hour; coming back also cancels a pending takeover request."""
        now = timezone.now()
        if now - self.owner_last_seen_at < timedelta(hours=1) and not self.takeover_requested_at:
            return
        self.owner_last_seen_at = now
        self.takeover_requested_at = None
        self.save(update_fields=["owner_last_seen_at", "takeover_requested_at"])

    def takeover_state(self, user):
        """For the backup admin: None, "request", "waiting" or "confirm"."""
        if not self.is_backup(user) or self.owner_inactive_days() < self.TAKEOVER_AFTER_DAYS:
            return None
        if self.takeover_requested_at is None:
            return "request"
        if timezone.now() - self.takeover_requested_at < timedelta(days=self.TAKEOVER_NOTICE_DAYS):
            return "waiting"
        return "confirm"


class TreeMembership(models.Model):
    ROLE_OWNER = "owner"
    ROLE_EDITOR = "editor"
    ROLE_VIEWER = "viewer"
    ROLE_CHOICES = [
        (ROLE_OWNER, "Owner"),
        (ROLE_EDITOR, "Editor"),
        (ROLE_VIEWER, "Viewer"),
    ]
    tree = models.ForeignKey(
        Tree, on_delete=models.CASCADE, related_name="memberships"
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    # A trusted editor's additions and edits skip the approval queue (they are
    # still recorded and revertable). Archiving and unlinking still need approval.
    is_trusted = models.BooleanField(default=False)

    class Meta:
        unique_together = ("tree", "user")

    def __str__(self):
        return f"{self.user} — {self.role} of {self.tree}"


class Invitation(models.Model):
    """A shareable invite link that grants a role on acceptance.

    Unlike the direct email invite (which requires the person to already have
    an account), an Invitation is a token anyone can open, sign up through, and
    accept — removing the onboarding wall.
    """

    tree = models.ForeignKey(
        Tree, on_delete=models.CASCADE, related_name="invitations"
    )
    email = models.EmailField(blank=True)  # optional target hint
    role = models.CharField(
        max_length=10,
        choices=[
            (TreeMembership.ROLE_EDITOR, "Editor"),
            (TreeMembership.ROLE_VIEWER, "Viewer"),
        ],
    )
    token = models.CharField(max_length=32, unique=True, default=_invite_token)
    invited_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name="sent_invitations"
    )
    accepted_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="accepted_invitations",
    )
    accepted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Invite to {self.tree} as {self.role}"

    @property
    def is_accepted(self):
        return self.accepted_by_id is not None
