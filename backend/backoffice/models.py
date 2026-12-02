"""The staff portal at /staf: what staff did (StaffAction), when they looked
inside a family's tree for support (SupportSession), and facts the server
reports about itself (SystemStatus, e.g. the last backup)."""
from django.conf import settings
from django.db import models


class StaffAction(models.Model):
    """One line of the audit log. Written by backoffice.audit.record only."""

    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    action = models.CharField(max_length=40, db_index=True)  # "payment.mark_paid", "tree.support_open", …
    summary = models.CharField(max_length=300)
    target_type = models.CharField(max_length=30, blank=True)  # "tree", "user", "payment", …
    target_id = models.CharField(max_length=40, blank=True)
    reason = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.summary


class SupportSession(models.Model):
    """A staff member opened a tree to help its family: given a reason, seen
    as a Viewer would (living people redacted), for a limited time."""

    staff = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    tree = models.ForeignKey("trees.Tree", on_delete=models.CASCADE, related_name="+")
    reason = models.CharField(max_length=300)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        ordering = ["-created_at"]


class SystemStatus(models.Model):
    """A fact the server reports, by key (e.g. "backup": {at, file, bytes})."""

    key = models.CharField(max_length=40, unique=True)
    value = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)
