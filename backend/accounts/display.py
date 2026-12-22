import re
from operator import attrgetter

from rest_framework import serializers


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


def claimed_people(tree_id):
    """{user id: the Person they claimed in this tree}."""
    from people.models import Person

    return {
        p.claimed_by_id: p
        for p in Person.objects.filter(tree_id=tree_id, claimed_by__isnull=False).only(
            "id", "name", "title_prefix", "title_suffix", "gender", "claimed_by_id"
        )
    }


def user_ref(user, person=None):
    """{"name", "gender"} of an account inside one tree: its own name, else the name of the person it
    claimed there, else the username."""
    if user is None:
        return None
    name = user.get_full_name().strip() or (person.name if person else "") or display_name(user)
    return {"name": name, "gender": person.gender if person else ""}


class UserRefField(serializers.Field):
    """user_ref() of obj.<user>; the tree's claims are read once per response."""

    def __init__(self, user, tree="tree_id", **kwargs):
        kwargs["source"] = "*"
        kwargs["read_only"] = True
        super().__init__(**kwargs)
        self.user_attr, self.tree_path = user, tree

    def to_representation(self, obj):
        user = getattr(obj, self.user_attr)
        if user is None:
            return None
        tree = self.context.get("tree")
        tree_id = tree.id if tree is not None else attrgetter(self.tree_path)(obj)
        claims = self.context.setdefault("_claims", {})
        if tree_id not in claims:
            claims[tree_id] = claimed_people(tree_id)
        return user_ref(user, claims[tree_id].get(user.id))
