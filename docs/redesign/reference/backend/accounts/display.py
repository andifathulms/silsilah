import re


def display_name(user):
    """What other people see instead of a username: first and last name, else a tidy form of the email's local part."""
    if user is None:
        return ""
    name = f"{user.first_name} {user.last_name}".strip()
    if name:
        return name
    local = re.sub(r"[._+\-]+", " ", (user.email or "").split("@")[0]).strip()
    return local.title() or "Pengguna"


def public_name(user):
    """The name a visitor without an account may see (share links, invitations): the name the person typed
    themselves, never anything derived from an email or a username."""
    return f"{user.first_name} {user.last_name}".strip() if user else ""
