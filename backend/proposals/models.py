"""Proposals (Usulan): every structural write to a tree is a ChangeRequest —
a bundle of ChangeOps applied together or not at all.

Writes that don't need approval (the owner, trusted editors, a member editing
their own claimed profile, or any editor when the tree's approval mode is off)
are applied straight away and stored as an auto-approved request, so the whole
tree has one history that the owner can revert from.

Proposals store *intended operations*, never shadow copies of Person or
Relationship rows, so derived queries (siblings, ancestors, stats, share
links) can never see pending data.
"""
from django.contrib.auth.models import User
from django.db import models

from people.models import Person
from trees.models import Tree


class ChangeRequest(models.Model):
    STATUS_PENDING = "pending"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"
    STATUS_WITHDRAWN = "withdrawn"
    STATUS_STALE = "stale"
    STATUS_REVERTED = "reverted"
    # Not applied: the values were kept as alternative versions of the facts.
    STATUS_ALTERNATIVE = "alternative"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
        (STATUS_WITHDRAWN, "Withdrawn"),
        (STATUS_STALE, "Stale"),
        (STATUS_REVERTED, "Reverted"),
        (STATUS_ALTERNATIVE, "Kept as another version"),
    ]

    # proposal = from an editor; suggestion = a viewer's correction.
    KIND_PROPOSAL = "proposal"
    KIND_SUGGESTION = "suggestion"
    KIND_CHOICES = [(KIND_PROPOSAL, "Proposal"), (KIND_SUGGESTION, "Suggestion")]

    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="change_requests")
    author = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name="change_requests"
    )
    kind = models.CharField(max_length=12, choices=KIND_CHOICES, default=KIND_PROPOSAL)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default=STATUS_PENDING)
    note = models.TextField(blank=True)  # the author's reason / source
    # True when the write didn't need approval and was applied on submit.
    auto_applied = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    reviewed_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    review_note = models.TextField(blank=True)  # required when rejecting

    reverted_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    reverted_at = models.DateTimeField(null=True, blank=True)

    # BE-6: the client's key for one user action, so a retried save returns
    # this request instead of making a second one (proposals.services.replayed_request).
    idempotency_key = models.UUIDField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["tree", "status"])]
        constraints = [
            models.UniqueConstraint(fields=["tree", "author", "idempotency_key"], name="one_request_per_idempotency_key")
        ]

    def __str__(self):
        return f"ChangeRequest #{self.pk} ({self.status}) on {self.tree}"


class ChangeOp(models.Model):
    CREATE_PERSON = "create_person"
    UPDATE_PERSON = "update_person"
    ARCHIVE_PERSON = "archive_person"
    RESTORE_PERSON = "restore_person"
    CREATE_RELATIONSHIP = "create_relationship"
    DELETE_RELATIONSHIP = "delete_relationship"
    UPDATE_RELATIONSHIP = "update_relationship"
    CLAIM_PERSON = "claim_person"
    # Fold target_person (a duplicate) into payload["into"]; see merge.py.
    MERGE_PERSON = "merge_person"
    ACTION_CHOICES = [
        (CREATE_PERSON, "Create person"),
        (UPDATE_PERSON, "Update person"),
        (ARCHIVE_PERSON, "Archive person"),
        (RESTORE_PERSON, "Restore person"),
        (CREATE_RELATIONSHIP, "Create relationship"),
        (DELETE_RELATIONSHIP, "Delete relationship"),
        (UPDATE_RELATIONSHIP, "Update relationship"),
        (CLAIM_PERSON, "Claim profile"),
        (MERGE_PERSON, "Merge duplicate"),
    ]
    # Ops that remove something from the tree always need the owner.
    DESTRUCTIVE = {ARCHIVE_PERSON, DELETE_RELATIONSHIP, MERGE_PERSON}

    request = models.ForeignKey(ChangeRequest, on_delete=models.CASCADE, related_name="ops")
    order = models.PositiveSmallIntegerField(default=0)
    action = models.CharField(max_length=24, choices=ACTION_CHOICES)
    # The existing person this op acts on (update/archive/restore/claim).
    target_person = models.ForeignKey(
        Person, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    # Name for a person created in this bundle ("new:1"), so later ops in the
    # same bundle can link to them before they exist.
    temp_ref = models.CharField(max_length=40, blank=True)
    payload = models.JSONField(default=dict)  # proposed values
    # Live values when proposed: field values for update_person (to flag
    # conflicts), a snapshot of the edge for delete_relationship.
    base = models.JSONField(default=dict, blank=True)
    # The author's payload when the reviewer edited it before approving.
    original_payload = models.JSONField(null=True, blank=True)
    # The person/relationship created or affected when applied (for revert).
    result_id = models.BigIntegerField(null=True, blank=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.action} in #{self.request_id}"


class ChangeRequestComment(models.Model):
    """'Tanya dulu': a short thread between the reviewer and the author."""

    request = models.ForeignKey(ChangeRequest, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
