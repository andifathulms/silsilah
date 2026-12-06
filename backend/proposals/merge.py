"""'Gabungkan duplikat': fold one Person (the duplicate) into another (the
one kept), as the ``merge_person`` op of a proposal.

Everything that points at the duplicate moves to the kept person: family
links (a link the kept person already has is dropped instead of doubled),
photos, events, facts, heritage, comments, share links, invitations, join
requests, the tree's main line and the profile claim. The duplicate is then
archived, never deleted. Which details survive is chosen by the author and
sent as an ordinary ``update_person`` op on the kept person, before this one.

Every move is written into ``op.base`` so ``unmerge`` can put it back.
"""
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from rest_framework import serializers

from people.models import Comment, HeritageItem, LifeEvent, MediaItem, Person, PersonFact, Relationship, ShareLink
from trees.models import Invitation, JoinRequest, Tree

# (label in op.base, model, field pointing at the person)
MOVABLE = [
    ("media", MediaItem, "person"),
    ("events", LifeEvent, "person"),
    ("facts", PersonFact, "person"),
    ("heritage", HeritageItem, "person"),
    ("comments", Comment, "person"),
    ("share_links", ShareLink, "root_person"),
    ("invitations", Invitation, "person"),
    ("join_requests", JoinRequest, "person"),
]
CONTACT_FIELDS = ["phone", "contact_email", "contact_visibility"]


def check(tree, drop, keep):
    """Refuse merges that can't be right, before anything is written."""
    if keep is None or keep.tree_id != tree.id:
        raise serializers.ValidationError("The person to keep isn't in this tree.")
    if keep.pk == drop.pk:
        raise serializers.ValidationError("Pick two different people to merge.")
    if drop.is_archived or keep.is_archived:
        raise serializers.ValidationError("Archived people can't be merged; restore them first.")
    if Relationship.objects.filter(type=Relationship.TYPE_PARENT_CHILD).filter(
        Q(person_a=drop, person_b=keep) | Q(person_a=keep, person_b=drop)
    ).exists():
        raise serializers.ValidationError("A parent and their own child can't be the same person.")
    if drop.claimed_by_id and keep.claimed_by_id and drop.claimed_by_id != keep.claimed_by_id:
        raise serializers.ValidationError(
            "Both profiles belong to different accounts. Release one of the claims first."
        )


def _snapshot(rel):
    return {
        "type": rel.type,
        "person_a": rel.person_a_id,
        "person_b": rel.person_b_id,
        "start_date": rel.start_date.isoformat() if rel.start_date else None,
        "end_date": rel.end_date.isoformat() if rel.end_date else None,
        "end_reason": rel.end_reason,
        "is_biological": rel.is_biological,
    }


def _same_link_exists(tree, rel, keep, side):
    """Does the kept person already have this link (to the same relative)?"""
    other = rel.person_b_id if side == "person_a" else rel.person_a_id
    if rel.type == Relationship.TYPE_SPOUSE:
        return Relationship.objects.filter(tree=tree, type=rel.type).filter(
            person_a_id__in=(keep.pk, other), person_b_id__in=(keep.pk, other)
        ).exclude(pk=rel.pk).exists()
    a, b = (keep.pk, other) if side == "person_a" else (other, keep.pk)
    return Relationship.objects.filter(tree=tree, type=rel.type, person_a_id=a, person_b_id=b).exists()


def merge(tree, drop, keep, actor, *, take_photo=False):
    """Fold ``drop`` into ``keep``. Returns the record ``unmerge`` needs."""
    drop.refresh_from_db()
    keep.refresh_from_db()
    check(tree, drop, keep)
    record = {"into": keep.pk, "moved_links": [], "dropped_links": []}

    links = Relationship.objects.filter(tree=tree).filter(Q(person_a=drop) | Q(person_b=drop))
    for rel in list(links):
        side = "person_a" if rel.person_a_id == drop.pk else "person_b"
        other = rel.person_b_id if side == "person_a" else rel.person_a_id
        # A link between the two copies, or one the kept person already has,
        # would be a self-link or a double: drop it.
        if other == keep.pk or _same_link_exists(tree, rel, keep, side):
            record["dropped_links"].append(_snapshot(rel))
            rel.delete()
            continue
        setattr(rel, side, keep)
        rel.save()  # full_clean → cycle prevention ("X would be their own ancestor")
        record["moved_links"].append({"id": rel.pk, "side": side})

    for label, model, field in MOVABLE:
        ids = list(model.objects.filter(**{field: drop}).values_list("pk", flat=True))
        if ids:
            model.objects.filter(pk__in=ids).update(**{field: keep})
            record[label] = ids

    if tree.main_root_id == drop.pk:
        Tree.objects.filter(pk=tree.pk).update(main_root=keep)
        tree.main_root_id = keep.pk
        record["main_root"] = True

    if take_photo and drop.photo and drop.photo.name != (keep.photo.name if keep.photo else ""):
        record["photo"] = keep.photo.name if keep.photo else ""
        keep.photo = drop.photo.name

    if drop.claimed_by_id and not keep.claimed_by_id:
        record["claim"] = drop.claimed_by_id
        user = drop.claimed_by
        record["contact"] = {f: getattr(keep, f) for f in CONTACT_FIELDS}
        contact = {f: getattr(drop, f) for f in CONTACT_FIELDS}
        drop.claimed_by = None
        drop.save(update_fields=["claimed_by"])  # one claim per user per tree
        keep.claimed_by = user
        if not keep.phone and not keep.contact_email:
            for f, v in contact.items():
                setattr(keep, f, v)

    keep._changed_by = actor
    keep.save()
    drop.is_archived = True
    drop._changed_by = actor
    drop.save()
    return record


def unmerge(tree, drop_id, record, actor):
    """Put a merge back as far as nothing has changed since. Returns False
    when some part couldn't be restored."""
    complete = True
    keep = Person.objects.filter(pk=record.get("into"), tree=tree).first()
    drop = Person.objects.filter(pk=drop_id, tree=tree).first()
    if keep is None or drop is None:
        return False

    drop.is_archived = False
    if record.get("claim") and keep.claimed_by_id == record["claim"]:
        keep.claimed_by = None
        for f, v in (record.get("contact") or {}).items():
            setattr(keep, f, v)
        keep._changed_by = actor
        keep.save()
        drop.claimed_by_id = record["claim"]
    drop._changed_by = actor
    drop.save()

    if "photo" in record and keep.photo and keep.photo.name == drop.photo.name:
        keep.photo = record["photo"] or None
        keep._changed_by = actor
        keep.save()

    if record.get("main_root") and tree.main_root_id == keep.pk:
        Tree.objects.filter(pk=tree.pk).update(main_root=drop)

    for label, model, field in MOVABLE:
        ids = record.get(label) or []
        if ids:
            model.objects.filter(pk__in=ids, **{field: keep}).update(**{field: drop})

    for moved in record.get("moved_links", []):
        rel = Relationship.objects.filter(pk=moved["id"], tree=tree).first()
        if rel is None or getattr(rel, f"{moved['side']}_id") != keep.pk:
            complete = False
            continue
        setattr(rel, moved["side"], drop)
        try:
            rel.save()
        except DjangoValidationError:
            complete = False

    for snap in record.get("dropped_links", []):
        a = Person.objects.filter(pk=snap["person_a"], tree=tree).first()
        b = Person.objects.filter(pk=snap["person_b"], tree=tree).first()
        if a is None or b is None:
            complete = False
            continue
        if Relationship.objects.filter(tree=tree, type=snap["type"], person_a=a, person_b=b).exists():
            continue
        try:
            Relationship.objects.create(
                tree=tree, type=snap["type"], person_a=a, person_b=b,
                start_date=snap.get("start_date"), end_date=snap.get("end_date"),
                end_reason=snap.get("end_reason") or "", is_biological=snap.get("is_biological", True),
            )
        except DjangoValidationError:
            complete = False
    return complete
