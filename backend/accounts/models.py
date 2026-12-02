from django.conf import settings
from django.db import models


class GoogleIdentity(models.Model):
    """Links a user to their Google account by Google's stable subject id
    (`sub`), not by email: an address can change hands, the sub can't."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="google_identity"
    )
    sub = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user} ↔ google:{self.sub}"


class UserActivity(models.Model):
    """When a user last used the app. Token auth never updates Django's
    last_login, so accounts.auth touches this at most every few minutes."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="activity")
    last_seen_at = models.DateTimeField(db_index=True)
