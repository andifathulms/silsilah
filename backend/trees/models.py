import uuid

from django.contrib.auth.models import User
from django.db import models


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
        """Who approves, rejects and reverts proposals."""
        return self.role_for(user) == TreeMembership.ROLE_OWNER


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
