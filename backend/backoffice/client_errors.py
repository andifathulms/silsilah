"""Errors the browser hit ("This page couldn't load"), reported by the
frontend's error pages so staff can see what broke. Kept as the last
``KEEP`` lines in SystemStatus("client_errors"), shown on /staf/sistem.
Anonymous, so it is capped per address and never stores more than a
message, a short stack, the page path and the release."""
import logging

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import SystemStatus

log = logging.getLogger("client_errors")
KEEP = 30
PER_HOUR = 20


def _clip(value, n):
    return str(value or "")[:n]


class ClientErrorView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []  # a stale token must not turn a report into a 401

    def post(self, request):
        ip = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[0].strip() or request.META.get("REMOTE_ADDR", "")
        key = f"client-errors:{ip}"
        cache.add(key, 0, 3600)
        if cache.incr(key) > PER_HOUR:
            return Response(status=204)
        data = request.data if isinstance(request.data, dict) else {}
        entry = {
            "at": timezone.now().isoformat(),
            "message": _clip(data.get("message"), 300),
            "stack": _clip(data.get("stack"), 1500),
            "digest": _clip(data.get("digest"), 40),
            # The path only: no query string (share tokens, ?p=<id>).
            "path": _clip(str(data.get("path") or "").split("?")[0], 200),
            "release": _clip(data.get("release") or settings.RELEASE, 40),
            "agent": _clip(request.META.get("HTTP_USER_AGENT"), 160),
        }
        log.warning("client error %s on %s: %s", entry["release"], entry["path"], entry["message"])
        with transaction.atomic():
            row, _ = SystemStatus.objects.select_for_update().get_or_create(key="client_errors")
            items = (row.value or {}).get("items", [])
            row.value = {"items": [entry, *items][:KEEP]}
            row.save()
        return Response(status=204)
