import hashlib

from django.core.cache import cache

HOUR = 60 * 60
PER_EMAIL, PER_IP = 3, 10


def _count(key, limit):
    """Count one attempt on `key`; False once `limit` is passed within the hour."""
    cache.add(key, 0, HOUR)
    try:
        return cache.incr(key) <= limit
    except ValueError:  # expired between the two calls
        cache.set(key, 1, HOUR)
        return True


def client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    return forwarded.split(",")[0].strip() or request.META.get("REMOTE_ADDR", "")


def allow_reset(request, email):
    """At most 3 reset emails per address and 10 per visitor in an hour."""
    digest = hashlib.sha1(email.lower().encode()).hexdigest()
    by_ip = _count(f"pwreset:ip:{client_ip(request)}", PER_IP)
    return _count(f"pwreset:email:{digest}", PER_EMAIL) and by_ip
