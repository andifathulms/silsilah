import uuid
from datetime import timedelta

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone


def _invite_token():
    return uuid.uuid4().hex


# Invite codes: readable aloud, no 0/O, 1/I/L. "DARMO" + 6 → DARMO-7K4PQ9.
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
CODE_RANDOM_LEN = 6


def normalize_code(raw):
    """What people type → how codes are stored: upper case, letters and
    digits only ("darmo-7k4p q9" → "DARMO7K4PQ9")."""
    return "".join(ch for ch in (raw or "").upper() if ch.isascii() and ch.isalnum())


def make_code(tree_name):
    import secrets

    letters = "".join(ch for ch in (tree_name or "").upper() if "A" <= ch <= "Z")
    # Prefer the most distinctive word ("Keluarga Besar Darmo" → DARMO).
    words = [w for w in "".join(c if c.isalpha() or c == " " else " " for c in (tree_name or "").upper()).split()]
    skip = {"KELUARGA", "BESAR", "BANI", "TRAH", "FAMILY", "THE", "DAN", "AND", "DEMO"}
    word = next((w for w in reversed(words) if w not in skip and w.isascii()), letters)
    prefix = "".join(ch for ch in word if "A" <= ch <= "Z")[:5] or "SLSLH"
    while True:
        code = prefix + "".join(secrets.choice(CODE_ALPHABET) for _ in range(CODE_RANDOM_LEN))
        if not Invitation.objects.filter(code=code).exists():
            return code


def display_code(code):
    """DARMO7K4PQ9 → DARMO-7K4PQ9 (random part is always the last 6)."""
    if not code or len(code) <= CODE_RANDOM_LEN:
        return code
    return f"{code[:-CODE_RANDOM_LEN]}-{code[-CODE_RANDOM_LEN:]}"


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
    # Garis keturunan utama: the founder whose line the tree opens on. Empty
    # = the founder heading the most descendants (decided on the client).
    main_root = models.ForeignKey(
        "people.Person", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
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
    # The invite code they joined with (shown to the admin in Members).
    joined_via = models.ForeignKey(
        "trees.Invitation", on_delete=models.SET_NULL, null=True, blank=True, related_name="memberships"
    )
    joined_at = models.DateTimeField(null=True, blank=True)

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
    # Kode undangan: typed under "Punya kode undangan?" or carried by a link.
    code = models.CharField(max_length=16, unique=True, null=True, blank=True)
    max_uses = models.PositiveIntegerField(null=True, blank=True)  # null = unlimited
    uses = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(null=True, blank=True)
    # Joining waits for the admin (default for contributor codes).
    needs_approval = models.BooleanField(default=False)
    # "For whom": joining with this code links that person as their profile.
    person = models.ForeignKey(
        "people.Person", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    label = models.CharField(max_length=100, blank=True)  # "untuk keluarga Pakde"
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Invite to {self.tree} as {self.role}"

    @property
    def is_accepted(self):
        return self.accepted_by_id is not None

    def problem(self):
        """Why this code can't be used right now, or None."""
        if self.revoked_at:
            return "revoked"
        if self.expires_at and self.expires_at <= timezone.now():
            return "expired"
        if self.max_uses is not None and self.uses >= self.max_uses:
            return "used_up"
        return None

    def save(self, *args, **kwargs):
        if not self.code:
            self.code = make_code(self.tree.name)
        super().save(*args, **kwargs)


class JoinRequest(models.Model):
    """Someone used a code that needs the admin, or asked for a higher role.
    The admin approves (optionally changing the role) or declines. "person"
    is who they said they are in the tree; approving links that profile."""

    STATUS_PENDING = "pending"
    STATUS_APPROVED = "approved"
    STATUS_DECLINED = "declined"
    STATUS_WITHDRAWN = "withdrawn"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_DECLINED, "Declined"),
        (STATUS_WITHDRAWN, "Withdrawn"),
    ]

    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="join_requests")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="join_requests")
    invitation = models.ForeignKey(Invitation, on_delete=models.SET_NULL, null=True, blank=True, related_name="join_requests")
    role = models.CharField(
        max_length=10,
        choices=[(TreeMembership.ROLE_EDITOR, "Editor"), (TreeMembership.ROLE_VIEWER, "Viewer")],
    )
    person = models.ForeignKey(
        "people.Person", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    # "I'm not in the tree yet": {"name", "gender", "parents": [ids]}.
    new_person = models.JSONField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    decided_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    decided_at = models.DateTimeField(null=True, blank=True)
    note = models.CharField(max_length=300, blank=True)
    # Asked from a public share link instead of with a code.
    share_link = models.ForeignKey(
        "people.ShareLink", on_delete=models.SET_NULL, null=True, blank=True, related_name="join_requests"
    )
    message = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["tree", "user"],
                condition=models.Q(status="pending"),
                name="one_pending_join_request_per_user_per_tree",
            ),
        ]

    def __str__(self):
        return f"JoinRequest({self.user} → {self.tree}, {self.status})"
