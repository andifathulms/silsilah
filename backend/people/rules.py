"""The rules every family link and every person's dates must satisfy, with
stable codes and Indonesian messages (docs/redesign, spec-kinship §1.2-§1.9).

`Relationship.clean()` calls check_relationship(), so proposals, the plain
endpoints, merge, revert and GEDCOM import share one rule set. A refusal is a
RuleError (a Django ValidationError); error_payload() turns it into the API
body {"detail", "code", "params"}, and Refused carries that body through DRF
unchanged. The codes and texts are mirrored in frontend/lib/errors.ts.
"""
from django.core.exceptions import ValidationError
from django.db.models import Q
from rest_framework import serializers, status
from rest_framework.exceptions import APIException

from .kinship.dates import bounds, certainly_before

PC, SP = "parent_child", "spouse"

# Parents per child and kind. "raised" (asuh) exists from phase 04 on.
LIMITS = {"bio": 2, "adopted": 2, "raised": 4}

FIELD_WORDS = {
    "start_date": "Tanggal mulai",
    "end_date": "Tanggal berakhir",
    "end_reason": "Alasan berakhir",
    "is_biological": "Jenis hubungan orang tua",
    "nonbio_kind": "Angkat atau asuh",
}
TYPE_WORDS = {SP: "pernikahan", PC: "hubungan orang tua dan anak"}
DUPLICATE_LINK = "Mereka sudah terhubung seperti ini."
OTHER_TREE = "Kedua orang harus berada di pohon yang sama."
IMMUTABLE_LINK = "Hubungan ini tidak bisa dipindah. Hapus, lalu buat hubungan baru."


class RuleError(ValidationError):
    """A refused link or date. The message is already formatted: params are
    never handed to Django, whose %-formatting would trip over a "%" in a name."""

    def __init__(self, code, message, **params):
        super().__init__(message, code=code)
        self.rule_params = params


class Refused(APIException):
    """400 with the payload exactly as given. A DRF ValidationError raised in
    a serializer's validate() would be rewrapped: values become lists and ids
    become strings."""

    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "refused"

    def __init__(self, payload):
        self.detail = payload


def first_error(exc):
    """The one error to report: the first RuleError, else the first error."""
    errors = list(getattr(exc, "error_list", []))
    for group in getattr(exc, "error_dict", {}).values():
        errors.extend(group)
    return next((e for e in errors if isinstance(e, RuleError)), errors[0] if errors else exc)


def error_payload(exc):
    """{"detail", "code", "params"} for any validation error."""
    if isinstance(exc, Refused):
        return exc.detail
    if isinstance(exc, ValidationError):
        e = first_error(exc)
        return {
            "detail": " ".join(e.messages),
            "code": getattr(e, "code", None) or "invalid",
            "params": getattr(e, "rule_params", {}),
        }
    if isinstance(exc, serializers.ValidationError):
        detail = exc.detail
        if isinstance(detail, dict):
            text = " ".join(
                f"{k}: {' '.join(map(str, v)) if isinstance(v, list) else v}" for k, v in detail.items()
            )
            field = next(iter(detail), None)
            first = detail.get(field)
            first = first[0] if isinstance(first, list) and first else first
            return {"detail": text, "code": getattr(first, "code", None) or "invalid", "params": {"field": field}}
        items = detail if isinstance(detail, list) else [detail]
        return {
            "detail": " ".join(map(str, items)),
            "code": getattr(items[0], "code", None) or "invalid" if items else "invalid",
            "params": {},
        }
    return {"detail": str(exc), "code": "invalid", "params": {}}


def parent_bucket(is_biological, nonbio_kind=""):
    """Which of the three parent kinds a parent edge is."""
    if is_biological:
        return "bio"
    return "raised" if nonbio_kind == "raised" else "adopted"


# --- Links -------------------------------------------------------------------

def _original(rel):
    """The stored row as it is now, or None for a new link."""
    from .models import Relationship

    if rel.pk is None:
        return None
    fields = ["type", "person_a_id", "person_b_id", *Relationship.DATA_FIELDS]
    return Relationship.objects.filter(pk=rel.pk).values(*fields).first()


def check_relationship(rel):
    """Refuse an impossible link. Called by Relationship.clean().

    A rule runs only when a value it reads is new or changed, so an old row
    that breaks a rule can still be edited, and so be put right."""
    _normalise(rel)
    _check_identity(rel)
    before = _original(rel)

    def changed(*fields):
        return before is None or any(before[f] != getattr(rel, f) for f in fields)

    if changed("type", *rel.DATA_FIELDS):
        _check_fields_for_type(rel)
        _check_dates(rel)
    if changed("type", "person_a_id", "person_b_id"):
        _check_duplicate(rel)
        above = _ancestor_ids({rel.person_a_id})
        if rel.type == PC:
            _check_no_cycle(rel, above)
        _check_direct_line(rel, above)
    if rel.type == PC and changed("type", "person_b_id", "is_biological", "nonbio_kind"):
        _check_parent_caps(rel)


def _normalise(rel):
    """Silent fixes that lose nothing (spec-kinship §1.7): a missing date has
    no precision to speak of; a birth parent has no kind; a non-biological
    parent of no stated kind is adoptive (old clients send only
    is_biological=false)."""
    if rel.start_date is None:
        rel.start_date_precision = "exact"
    if rel.end_date is None:
        rel.end_date_precision = "exact"
    if rel.type == PC:
        if rel.is_biological:
            rel.nonbio_kind = ""
        elif rel.nonbio_kind == "":
            rel.nonbio_kind = "adopted"


def _check_identity(rel):
    if rel.person_a_id == rel.person_b_id:
        raise RuleError("self_link", "Pilih dua orang yang berbeda.")
    if rel.person_a.tree_id != rel.person_b.tree_id or (rel.tree_id and rel.tree_id != rel.person_a.tree_id):
        raise RuleError("other_tree", OTHER_TREE)


def _check_fields_for_type(rel):
    """A marriage has no parent kind; a parent link has no end reason; a
    birth parent has no dates (the birth is on the person), an adoptive one
    no end ("diangkat sejak"), a raising one both ("diasuh 1990-2000")."""
    if rel.type == SP:
        wrong = ["is_biological"] if not rel.is_biological else []
        if rel.nonbio_kind:
            wrong.append("nonbio_kind")
        belongs_to = PC
    elif rel.type == PC:
        bucket = parent_bucket(rel.is_biological, rel.nonbio_kind)
        wrong = ["end_reason"] if rel.end_reason else []
        if rel.end_date and bucket != "raised":
            wrong.append("end_date")
        if rel.start_date and bucket == "bio":
            wrong.append("start_date")
        belongs_to = SP
    else:
        return
    if wrong:
        raise field_not_for_type(wrong[0], belongs_to)


def field_not_for_type(field, belongs_to):
    """The refusal of a value the link's type can't have."""
    return RuleError(
        "field_not_for_type",
        f"{FIELD_WORDS[field]} hanya berlaku untuk {TYPE_WORDS[belongs_to]}.",
        field=field, field_word=FIELD_WORDS[field], type=belongs_to, type_word=TYPE_WORDS[belongs_to],
    )


def _check_dates(rel):
    if certainly_before(
        bounds(rel.end_date, rel.end_date_precision), bounds(rel.start_date, rel.start_date_precision)
    ):
        raise RuleError("date_order", "Tanggal berakhir tidak boleh sebelum tanggal mulai.", field="end_date")


def check_same_link(rel, attrs):
    """The plain endpoint edits a link's details, never whom it connects."""
    for field in ("type", "person_a", "person_b"):
        if field in attrs and attrs[field] != getattr(rel, field):
            raise RuleError("immutable_link", IMMUTABLE_LINK, field=field)


def pair_q(a_id, b_id, type_):
    """The rows that already connect these two this way: a marriage in either
    order, a parent link in this order only."""
    q = Q(person_a_id=a_id, person_b_id=b_id)
    return q | Q(person_a_id=b_id, person_b_id=a_id) if type_ == SP else q


def _check_duplicate(rel):
    from .models import Relationship

    same = Relationship.objects.filter(tree_id=rel.person_a.tree_id, type=rel.type).filter(
        pair_q(rel.person_a_id, rel.person_b_id, rel.type)
    )
    if same.exclude(pk=rel.pk).exists():
        raise RuleError(
            "duplicate_link", DUPLICATE_LINK, a_id=rel.person_a_id, b_id=rel.person_b_id, type=rel.type
        )


def _walk(start_ids, up):
    """Everyone above (up) or below these people, the start not included
    unless it is reached again. Archived people count: a link through them is
    still a fact."""
    from .models import Relationship

    here, there = ("person_b_id", "person_a_id") if up else ("person_a_id", "person_b_id")
    seen, frontier = set(), set(start_ids)
    while frontier:
        found = set(
            Relationship.objects.filter(type=PC, **{f"{here}__in": frontier}).values_list(there, flat=True)
        )
        frontier = found - seen
        seen |= frontier
    return seen


def _ancestor_ids(start_ids):
    return _walk(start_ids, up=True)


def _descendant_ids(start_ids):
    return _walk(start_ids, up=False)


def _check_no_cycle(rel, above):
    """The child may not already be an ancestor of the parent."""
    if rel.person_b_id in above:
        a, b = rel.person_a, rel.person_b
        raise RuleError(
            "cycle",
            f"{a.name} tidak bisa menjadi orang tua {b.name}, karena {b.name} sudah tercatat sebagai leluhur {a.name}.",
            a=a.name, b=b.name, a_id=a.pk, b_id=b.pk,
        )


def _check_direct_line(rel, above):
    """No marriage between an ancestor and a descendant, and no parent link
    that would put an existing couple on one line. Siblings, cousins, uncles
    and nieces and in-laws are not refused: families record real marriages."""
    from .models import Relationship

    a, b = rel.person_a, rel.person_b
    if rel.type == PC:
        up, down = above | {a.pk}, _descendant_ids({b.pk}) | {b.pk}
        clash = (
            Relationship.objects.filter(type=SP)
            .filter(Q(person_a__in=up, person_b__in=down) | Q(person_a__in=down, person_b__in=up))
            .select_related("person_a", "person_b")
            .first()
        )
        if clash is None:
            return
        a, b = clash.person_a, clash.person_b
    elif rel.type != SP or (b.pk not in above and a.pk not in _ancestor_ids({b.pk})):
        return
    raise RuleError(
        "direct_line_spouse",
        f"{a.name} dan {b.name} satu garis keturunan langsung, jadi tidak bisa dicatat menikah.",
        a=a.name, b=b.name, a_id=a.pk, b_id=b.pk,
    )


def _parent_kinds(child_id):
    """How many non-archived parents of each kind a child has, per edge id."""
    from .models import Relationship

    rows = Relationship.objects.filter(type=PC, person_b_id=child_id, person_a__is_archived=False)
    return {pk: parent_bucket(bio, kind) for pk, bio, kind in rows.values_list("pk", "is_biological", "nonbio_kind")}


def _too_many_parents(child, bucket):
    word = {"bio": "kandung", "adopted": "angkat", "raised": "asuh"}[bucket]
    number = {2: "dua", 4: "empat"}[LIMITS[bucket]]
    return RuleError(
        "too_many_parents",
        f"{child.name} sudah punya {number} orang tua {word}.",
        child=child.name, child_id=child.pk, kind=bucket, kind_word=word, limit=LIMITS[bucket],
    )


def _check_parent_caps(rel):
    """At most two birth, two adoptive and four raising parents. Archived
    parents don't count, so a wrong one can be archived and replaced."""
    bucket = parent_bucket(rel.is_biological, rel.nonbio_kind)
    others = [kind for pk, kind in _parent_kinds(rel.person_b_id).items() if pk != rel.pk]
    if others.count(bucket) >= LIMITS[bucket]:
        raise _too_many_parents(rel.person_b, bucket)


def check_restore(person):
    """Refuse to bring back an archived parent whose child has since been
    given others, when that would put the child over a cap."""
    from .models import Relationship

    links = Relationship.objects.filter(type=PC, person_a=person).select_related("person_b").order_by("id")
    for link in links:
        bucket = parent_bucket(link.is_biological, link.nonbio_kind)
        others = [kind for pk, kind in _parent_kinds(link.person_b_id).items() if pk != link.pk]
        if others.count(bucket) >= LIMITS[bucket]:
            raise _too_many_parents(link.person_b, bucket)


# --- People ------------------------------------------------------------------

LIFE_FIELDS = ("birth_date", "birth_date_precision", "death_date", "death_date_precision", "is_living")


def check_person_dates(attrs, instance=None):
    """Refuse impossible life dates. `attrs` are validated values about to be
    written over `instance` (None for a new person); returned with is_living
    switched off when a death date arrives without a word about it. Nothing is
    checked when no life field changes, so an old bad row stays editable."""
    if instance is not None and all(attrs.get(f, getattr(instance, f)) == getattr(instance, f) for f in LIFE_FIELDS):
        return attrs
    if attrs.get("death_date") and "is_living" not in attrs:
        attrs = {**attrs, "is_living": False}

    def value(field, default=None):
        return attrs[field] if field in attrs else getattr(instance, field, default)

    death = value("death_date")
    if death and value("is_living", True):
        raise RuleError(
            "living_with_death_date", "Orang yang masih hidup tidak bisa punya tanggal wafat."
        )
    if certainly_before(
        bounds(death, value("death_date_precision", "exact")),
        bounds(value("birth_date"), value("birth_date_precision", "exact")),
    ):
        raise RuleError("date_order", "Tanggal wafat tidak boleh sebelum tanggal lahir.", field="death_date")
    return attrs
