import re

from django.contrib.auth.models import User


def username_from(email):
    """dinda.raka@example.com -> dinda.raka (or dinda.raka2, 3, ... when taken)."""
    base = re.sub(r"[^a-z0-9._]", "", email.split("@")[0].lower())[:24] or "pengguna"
    name, n = base, 1
    while User.objects.filter(username__iexact=name).exists():
        n += 1
        name = f"{base}{n}"
    return name
