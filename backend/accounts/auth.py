from django.core.cache import cache
from django.utils import timezone
from rest_framework.authentication import TokenAuthentication

TOUCH_SECONDS = 10 * 60


def touch(user):
    """Record that `user` is active now (at most once per TOUCH_SECONDS)."""
    if cache.add(f"seen:{user.pk}", 1, TOUCH_SECONDS):
        from .models import UserActivity

        UserActivity.objects.update_or_create(user=user, defaults={"last_seen_at": timezone.now()})


class TrackingTokenAuthentication(TokenAuthentication):
    """Token auth that also keeps UserActivity.last_seen_at (backoffice)."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result:
            touch(result[0])
        return result
