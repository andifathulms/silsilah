"""The one place that turns ChangeOps into tree writes.

``apply_ops`` is used for auto-applied writes, for approvals, and (inside a
rolled-back transaction) to validate a proposal when it is submitted, so the
rules — cycle prevention, same-tree checks, plan limits — live in one path.
"""
from datetime import timedelta
from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import APIException, PermissionDenied

from billing import entitlements
from people import rules
from people.rules import Refused, RuleError, error_payload
from people.models import Person, PersonFact, Relationship
from trees.models import Tree, TreeMembership

from . import merge as merging
from .models import ChangeOp, ChangeRequest

# BE-5: how long an author may revert their own applied request.
SELF_REVERT_WINDOW = timedelta(minutes=15)


def can_self_revert(cr, user, now=None):
    """BE-5: the author takes back their own applied change for 15 minutes."""
    now = now or timezone.now()
    return (
        cr.author_id == user.id
        and cr.status == ChangeRequest.STATUS_APPROVED
        and cr.reviewed_at is not None
        and now - cr.reviewed_at <= SELF_REVERT_WINDOW
    )

# BE-6: how long an idempotency key holds its request.
IDEMPOTENCY_WINDOW = timedelta(hours=24)


def replayed_request(tree, author, key):
    """BE-6: the request this author already sent with this key in the last 24 hours, or None.
    An older request gives the key up, so it can be used again."""
    if key is None:
        return None
    cr = ChangeRequest.objects.filter(tree=tree, author=author, idempotency_key=key).first()
    if cr is None:
        return None
    if timezone.now() - cr.created_at <= IDEMPOTENCY_WINDOW:
        return cr
    ChangeRequest.objects.filter(pk=cr.pk).update(idempotency_key=None)
    return None


def request_refs(cr):
    """temp_ref -> created person id, as submit() returns them, rebuilt from the ops."""
    return {op.temp_ref: op.result_id for op in cr.ops.all()
            if op.action == ChangeOp.CREATE_PERSON and op.temp_ref and op.result_id}


# Person fields a proposal may set. Kept in one list so the write serializer,
# conflict detection and revert agree.
def _check_gender(payload, i):
    """Male, female or empty only (people/genders.py)."""
    from people.genders import normalize_gender

    if "gender" in payload:
        try:
            payload["gender"] = normalize_gender(payload["gender"])
        except serializers.ValidationError as exc:
            raise serializers.ValidationError({"ops": f"Change {i + 1}: {exc.detail[0]}"})


def _death_means_deceased(payload):
    """A death date sent without is_living makes the person deceased. Written
    into the op, so the proposal shows it and a revert undoes it."""
    if payload.get("death_date") and "is_living" not in payload:
        payload["is_living"] = False


PERSON_FIELDS = [
    "name",
    "gender",
    "birth_date",
    "death_date",
    "is_living",
    "notes",
    # Names
    "nickname",
    "title_prefix",
    "title_suffix",
    "marga",
    "other_names",
    # Uncertain dates
    "birth_date_precision",
    "death_date_precision",
    "birth_order",
    "twin_group",
    "is_placeholder",
    # Places and the grave
    "birth_place",
    "death_place",
    "origin_place",
    "domicile",
    "burial_place",
    "burial_plot",
    "burial_lat",
    "burial_lng",
    # Culture (private)
    "religion",
    "ethnicity",
]
RELATIONSHIP_FIELDS = ["type", "person_a", "person_b", *Relationship.DATA_FIELDS]
# What update_relationship may change (marriage dates and status, adoption).
RELATIONSHIP_EDIT_FIELDS = list(Relationship.DATA_FIELDS)

MODE_DIRECT = "direct"  # applied on submit
MODE_TRUSTED = "trusted"  # applied on submit unless it removes something
MODE_PROPOSE = "propose"  # waits for the owner

# Roles that see every request in a tree (and the live values behind them).
REVIEW_VISIBLE_ROLES = {TreeMembership.ROLE_OWNER, TreeMembership.ROLE_EDITOR}


class StaleProposal(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_code = "stale"
    default_detail = "Something this proposal changes no longer exists."


class _DryRun(Exception):
    pass


class RelationshipEditSerializer(serializers.ModelSerializer):
    class Meta:
        model = Relationship
        fields = Relationship.DATA_FIELDS

    def validate(self, attrs):
        """What the payload means before the model runs (spec-kinship §1.7):
        a kind alone says "not biological"; biological with a kind is a
        contradiction, refused rather than guessed."""
        kind = attrs.get("nonbio_kind")
        if kind and "is_biological" not in attrs:
            attrs["is_biological"] = False
        elif kind and attrs.get("is_biological") is True:
            raise rules.Refused(rules.error_payload(rules.field_not_for_type("nonbio_kind", rules.PC)))
        return attrs


class PersonWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Person
        fields = PERSON_FIELDS

    def validate(self, attrs):
        try:
            return rules.check_person_dates(attrs, self.instance)
        except rules.RuleError as exc:
            raise rules.Refused(rules.error_payload(exc))


# --- Who writes how ---------------------------------------------------------

def write_mode(tree, user):
    """How this user's writes land in this tree, or None if they can't write."""
    role = tree.role_for(user)
    if role == TreeMembership.ROLE_OWNER:
        return MODE_DIRECT
    if role == TreeMembership.ROLE_EDITOR:
        if not entitlements.editors_active(tree):
            return None  # plan doesn't cover editors: they suggest, like viewers
        if tree.approval_mode == Tree.APPROVAL_OFF:
            return MODE_DIRECT
        membership = tree.memberships.filter(user=user).only("is_trusted").first()
        return MODE_TRUSTED if membership and membership.is_trusted else MODE_PROPOSE
    return None


def classify(tree, user, ops):
    """Decide how a bundle lands: returns (needs_approval, kind).

    - A member editing only their own claimed profile applies directly.
    - A claim ("Ini saya") always waits for the owner, unless the owner makes it.
    - A viewer may only suggest field corrections (kind "suggestion").
    - Otherwise the role's write mode decides.
    """
    role = tree.role_for(user)
    if role is None:
        raise PermissionDenied("You aren't a member of this tree.")
    actions = {op["action"] for op in ops}

    if ChangeOp.CLAIM_PERSON in actions:
        if len(ops) != 1:
            raise serializers.ValidationError({"ops": "Send a profile claim on its own."})
        _validate_claim(tree, user, ops[0]["target_person"])
        return role != TreeMembership.ROLE_OWNER, ChangeRequest.KIND_PROPOSAL

    if actions == {ChangeOp.UPDATE_PERSON} and all(
        op["target_person"].claimed_by_id == user.id for op in ops
    ):
        return False, ChangeRequest.KIND_PROPOSAL

    mode = write_mode(tree, user)
    if mode is None:
        if actions == {ChangeOp.UPDATE_PERSON}:
            return True, ChangeRequest.KIND_SUGGESTION
        raise PermissionDenied("Viewers can suggest corrections to a person's details.")
    if mode == MODE_DIRECT:
        return False, ChangeRequest.KIND_PROPOSAL
    if mode == MODE_TRUSTED:
        return any(op["action"] in ChangeOp.DESTRUCTIVE for op in ops), ChangeRequest.KIND_PROPOSAL
    return True, ChangeRequest.KIND_PROPOSAL


def _refuse_placeholder_claim(person):
    """Someone nobody has identified yet can't be "me"."""
    if person.is_placeholder:
        raise Refused(error_payload(RuleError(
            "placeholder_claim", 'Profil "belum diketahui" tidak bisa diakui. Isi dulu siapa orangnya.'
        )))


def _validate_claim(tree, user, person):
    _refuse_placeholder_claim(person)
    if person.claimed_by_id and person.claimed_by_id != user.id:
        raise serializers.ValidationError({"detail": "Someone has already claimed this profile."})
    if person.claimed_by_id == user.id:
        raise serializers.ValidationError({"detail": "This is already your profile."})
    if Person.objects.filter(tree=tree, claimed_by=user).exists():
        raise serializers.ValidationError({"detail": "You've already claimed a profile in this tree."})
    if ChangeOp.objects.filter(
        request__tree=tree,
        request__author=user,
        request__status=ChangeRequest.STATUS_PENDING,
        action=ChangeOp.CLAIM_PERSON,
    ).exists():
        raise serializers.ValidationError({"detail": "Your profile claim is already waiting for the admin."})


# --- Normalising incoming ops ----------------------------------------------

def _json_value(value):
    if value is None:
        return None
    if isinstance(value, Decimal):
        return float(value)
    if hasattr(value, "isoformat"):
        return value.isoformat()
    if hasattr(value, "pk"):
        return value.pk
    return value


def _person_snapshot(person, fields):
    return {f: _json_value(getattr(person, f)) for f in fields}


def _relationship_snapshot(rel):
    return {f: _json_value(getattr(rel, f)) for f in RELATIONSHIP_FIELDS} | {"id": rel.id}


OPPOSITE_GENDER = {"male": "female", "female": "male"}


def _spouse_gender_ops(tree, ops):
    """A new marriage where only one gender is known fills in the other
    (suami ↔ istri). Visible in the proposal and undone with it: a new
    person's op gets the gender, an existing person gets an update_person op.
    Returns those extra ops; they go last, so "Change N" still counts what
    the client sent."""
    created = {op["temp_ref"]: op["payload"] for op in ops if op["action"] == ChangeOp.CREATE_PERSON}
    sent = {
        op["target_person"].pk: op["payload"]
        for op in ops
        if op["action"] == ChangeOp.UPDATE_PERSON and op["payload"].get("gender")
    }
    extra = {}

    def gender(ref):
        if ref in created:
            return created[ref].get("gender") or ""
        if ref in extra or ref in sent:
            return (extra.get(ref) or {"payload": sent.get(ref)})["payload"]["gender"]
        return Person.objects.get(pk=ref).gender

    for op in ops:
        if op["action"] != ChangeOp.CREATE_RELATIONSHIP or op["payload"].get("type") != Relationship.TYPE_SPOUSE:
            continue
        a, b = op["payload"]["person_a"], op["payload"]["person_b"]
        for known, other in ((a, b), (b, a)):
            fill = OPPOSITE_GENDER.get(gender(known))
            if not fill or gender(other):
                continue
            if other in created:
                created[other]["gender"] = fill
            else:
                person = Person.objects.get(pk=other)
                extra[other] = {
                    "action": ChangeOp.UPDATE_PERSON,
                    "payload": {"gender": fill},
                    "temp_ref": "",
                    "target_person": person,
                    "base": _person_snapshot(person, ["gender"]),
                }
            break
    return list(extra.values())


def normalize_ops(tree, raw_ops):
    """Check the shape of incoming ops and capture the ``base`` values they
    were made against. Returns a list of dicts ready to become ChangeOps."""
    if not isinstance(raw_ops, list) or not raw_ops:
        raise serializers.ValidationError({"ops": "Send at least one change."})
    if len(raw_ops) > 50:
        raise serializers.ValidationError({"ops": "Too many changes in one proposal."})

    actions = {a for a, _ in ChangeOp.ACTION_CHOICES}
    seen_refs = set()
    out = []
    for i, raw in enumerate(raw_ops):
        if not isinstance(raw, dict):
            raise serializers.ValidationError({"ops": f"Change {i + 1} is malformed."})
        action = raw.get("action")
        if action not in actions:
            raise serializers.ValidationError({"ops": f"Change {i + 1}: unknown action."})
        payload = raw.get("payload") or {}
        if not isinstance(payload, dict):
            raise serializers.ValidationError({"ops": f"Change {i + 1}: payload must be an object."})
        op = {
            "action": action,
            "payload": payload,
            "temp_ref": "",
            "target_person": None,
            "base": {},
        }

        if action == ChangeOp.CREATE_PERSON:
            ref = str(raw.get("temp_ref") or f"new:{i + 1}")
            if not ref.startswith("new:") or ref in seen_refs or len(ref) > 40:
                raise serializers.ValidationError({"ops": f"Change {i + 1}: bad temp_ref."})
            seen_refs.add(ref)
            op["temp_ref"] = ref
            op["payload"] = {k: v for k, v in payload.items() if k in PERSON_FIELDS}
            _check_gender(op["payload"], i)
            _death_means_deceased(op["payload"])

        elif action in (
            ChangeOp.UPDATE_PERSON,
            ChangeOp.ARCHIVE_PERSON,
            ChangeOp.RESTORE_PERSON,
            ChangeOp.CLAIM_PERSON,
        ):
            person = Person.objects.filter(pk=raw.get("target_person"), tree=tree).first()
            if person is None:
                raise serializers.ValidationError({"ops": f"Change {i + 1}: person not found."})
            op["target_person"] = person
            if action == ChangeOp.UPDATE_PERSON:
                fields = {k: v for k, v in payload.items() if k in PERSON_FIELDS}
                if not fields:
                    raise serializers.ValidationError({"ops": f"Change {i + 1}: nothing to change."})
                _check_gender(fields, i)
                if person.is_living:
                    _death_means_deceased(fields)
                op["payload"] = fields
                op["base"] = _person_snapshot(person, fields.keys())
            else:
                op["payload"] = {}

        elif action == ChangeOp.MERGE_PERSON:
            drop = Person.objects.filter(pk=raw.get("target_person"), tree=tree).first()
            keep = Person.objects.filter(pk=payload.get("into"), tree=tree).first()
            if drop is None or keep is None:
                raise serializers.ValidationError({"ops": f"Change {i + 1}: person not found."})
            try:
                merging.check(tree, drop, keep)
            except serializers.ValidationError as exc:
                raise serializers.ValidationError({"ops": f"Change {i + 1}: {exc.detail[0]}"})
            op["target_person"] = drop
            op["payload"] = {"into": keep.pk, "photo": bool(payload.get("photo"))}

        elif action == ChangeOp.CREATE_RELATIONSHIP:
            op["payload"] = {k: v for k, v in payload.items() if k in RELATIONSHIP_FIELDS}
            for side in ("person_a", "person_b"):
                ref = op["payload"].get(side)
                if isinstance(ref, str) and ref.startswith("new:"):
                    if ref not in seen_refs:
                        raise serializers.ValidationError(
                            {"ops": f"Change {i + 1}: {ref} must be created earlier in the same proposal."}
                        )
                elif not isinstance(ref, int) or not Person.objects.filter(pk=ref, tree=tree).exists():
                    raise serializers.ValidationError({"ops": f"Change {i + 1}: person not found."})

        elif action == ChangeOp.DELETE_RELATIONSHIP:
            rel = Relationship.objects.filter(pk=payload.get("relationship"), tree=tree).first()
            if rel is None:
                raise serializers.ValidationError({"ops": f"Change {i + 1}: relationship not found."})
            op["payload"] = {"relationship": rel.id}
            op["base"] = _relationship_snapshot(rel)

        elif action == ChangeOp.UPDATE_RELATIONSHIP:
            rel = Relationship.objects.filter(pk=payload.get("relationship"), tree=tree).first()
            if rel is None:
                raise serializers.ValidationError({"ops": f"Change {i + 1}: relationship not found."})
            fields = {k: v for k, v in payload.items() if k in RELATIONSHIP_EDIT_FIELDS}
            if not fields:
                raise serializers.ValidationError({"ops": f"Change {i + 1}: nothing to change."})
            op["payload"] = {"relationship": rel.id, **fields}
            op["base"] = _relationship_snapshot(rel)

        out.append(op)
    return out + _spouse_gender_ops(tree, out)


# --- Applying ---------------------------------------------------------------

def _raise_op_error(index, exc):
    payload = rules.error_payload(exc)
    raise rules.Refused({**payload, "detail": f"Change {index + 1}: {payload['detail']}", "op": index})


# Ops that can make the tree deeper (checked against the plan's generations).
GROWS_DEPTH = (ChangeOp.CREATE_RELATIONSHIP, ChangeOp.RESTORE_PERSON, ChangeOp.MERGE_PERSON)


def apply_ops(tree, ops, actor, *, check_limits=True):
    """Apply ChangeOps (saved or unsaved) in order inside the caller's
    transaction. Sets ``result_id`` on each op. Returns {temp_ref: person_id}."""
    refs = {}

    generations_before = 0
    if check_limits:
        adding = sum(1 for op in ops if op.action in (ChangeOp.CREATE_PERSON, ChangeOp.RESTORE_PERSON))
        if adding:
            entitlements.check_people(tree, adding=adding)
        if any(op.action in GROWS_DEPTH for op in ops):
            generations_before = entitlements.generations_before(tree)

    def resolve(ref):
        if isinstance(ref, str) and ref.startswith("new:"):
            return refs[ref]
        person = Person.objects.filter(pk=ref, tree=tree).first()
        if person is None:
            raise StaleProposal()
        return person

    for i, op in enumerate(ops):
        try:
            if op.action == ChangeOp.CREATE_PERSON:
                ser = PersonWriteSerializer(data=op.payload)
                ser.is_valid(raise_exception=True)
                person = Person(tree=tree, **ser.validated_data)
                person._changed_by = actor
                # "Add me to the tree" from joining: the new person is the
                # author's own profile (set only by submit_for_author).
                if op.base.get("claim_for_author") and actor and not Person.objects.filter(
                    tree=tree, claimed_by=actor
                ).exists():
                    person.claimed_by = actor
                person.save()
                refs[op.temp_ref] = person
                op.result_id = person.id

            elif op.action == ChangeOp.UPDATE_PERSON:
                person = _live_target(op)
                # Revert restores what was there just before this write, not
                # what was there when the proposal was sent.
                op.base = _person_snapshot(person, op.payload.keys())
                ser = PersonWriteSerializer(person, data=op.payload, partial=True)
                ser.is_valid(raise_exception=True)
                for k, v in ser.validated_data.items():
                    setattr(person, k, v)
                person._changed_by = actor
                person.save()
                op.result_id = person.id

            elif op.action in (ChangeOp.ARCHIVE_PERSON, ChangeOp.RESTORE_PERSON):
                person = _live_target(op)
                if op.action == ChangeOp.RESTORE_PERSON and person.is_archived:
                    rules.check_restore(person)
                person.is_archived = op.action == ChangeOp.ARCHIVE_PERSON
                person._changed_by = actor
                person.save()
                op.result_id = person.id

            elif op.action == ChangeOp.CREATE_RELATIONSHIP:
                p = op.payload
                # An empty date field means "no date"; the rest is validated
                # like an edit, so every DATA_FIELDS value survives.
                data = {
                    f: None if f.endswith("_date") and p[f] == "" else p[f]
                    for f in Relationship.DATA_FIELDS
                    if f in p
                }
                ser = RelationshipEditSerializer(data=data, partial=True)
                ser.is_valid(raise_exception=True)
                rel = Relationship(
                    tree=tree,
                    type=p.get("type"),
                    person_a=resolve(p.get("person_a")),
                    person_b=resolve(p.get("person_b")),
                    **{**Relationship.DATA_DEFAULTS, **ser.validated_data},
                )
                rel.save()  # runs full_clean → people/rules.py
                op.result_id = rel.id

            elif op.action == ChangeOp.CLAIM_PERSON:
                person = _live_target(op)
                _refuse_placeholder_claim(person)
                if person.claimed_by_id and person.claimed_by_id != actor.id:
                    raise serializers.ValidationError("Someone has already claimed this profile.")
                if Person.objects.filter(tree=tree, claimed_by=actor).exclude(pk=person.pk).exists():
                    raise serializers.ValidationError("This member already has a profile in this tree.")
                person.claimed_by = actor
                person.save(update_fields=["claimed_by"])
                op.result_id = person.id

            elif op.action == ChangeOp.MERGE_PERSON:
                drop = _live_target(op)
                keep = Person.objects.filter(pk=op.payload.get("into"), tree=tree).first()
                if keep is None:
                    raise StaleProposal()
                op.base = merging.merge(tree, drop, keep, actor, take_photo=op.payload.get("photo", False))
                op.result_id = keep.id

            elif op.action == ChangeOp.UPDATE_RELATIONSHIP:
                rel = Relationship.objects.filter(pk=op.payload.get("relationship"), tree=tree).first()
                if rel is None:
                    raise StaleProposal()
                op.base = _relationship_snapshot(rel)
                ser = RelationshipEditSerializer(rel, data=op.payload, partial=True)
                ser.is_valid(raise_exception=True)
                for k, v in ser.validated_data.items():
                    setattr(rel, k, v)
                rel.save()
                op.result_id = rel.id

            elif op.action == ChangeOp.DELETE_RELATIONSHIP:
                rel = Relationship.objects.filter(pk=op.payload.get("relationship"), tree=tree).first()
                if rel is None:
                    raise StaleProposal()
                op.result_id = rel.id
                rel.delete()
        except StaleProposal:
            raise
        except (DjangoValidationError, serializers.ValidationError, rules.Refused) as exc:
            _raise_op_error(i, exc)

    if check_limits and any(op.action in GROWS_DEPTH for op in ops):
        entitlements.check_generations(tree, generations_before)

    return {ref: person.id for ref, person in refs.items()}


def _live_target(op):
    person = op.target_person
    if person is None:
        raise StaleProposal()
    person.refresh_from_db()
    return person


def dry_run(tree, ops, actor):
    """Validate ops by applying them and rolling back."""
    try:
        with transaction.atomic():
            apply_ops(tree, ops, actor, check_limits=False)
            raise _DryRun()
    except _DryRun:
        pass
    finally:
        for op in ops:
            op.result_id = None
            if op.action == ChangeOp.MERGE_PERSON:
                op.base = {}  # filled in when it really applies


def _build_ops(request, normalized):
    return [
        ChangeOp(
            request=request,
            order=i,
            action=op["action"],
            target_person=op["target_person"],
            temp_ref=op["temp_ref"],
            payload=op["payload"],
            base=op["base"],
        )
        for i, op in enumerate(normalized)
    ]


# --- Lifecycle --------------------------------------------------------------

@transaction.atomic
def submit(tree, author, raw_ops, note="", idempotency_key=None):
    """Create a ChangeRequest. Applied at once when the author doesn't need
    approval; otherwise validated and left pending. A new request keeps the
    client's `idempotency_key` (BE-6); one merged into an open edit doesn't.

    Returns (change_request, refs) — refs maps temp_ref → new person id for
    applied requests, and is empty for pending ones."""
    normalized = normalize_ops(tree, raw_ops)
    pending, kind = classify(tree, author, normalized)

    cr = ChangeRequest(tree=tree, author=author, kind=kind, note=(note or "").strip()[:2000])
    ops = _build_ops(cr, normalized)

    if not pending:
        refs = apply_ops(tree, ops, author)
        cr.status = ChangeRequest.STATUS_APPROVED
        cr.auto_applied = True
        cr.reviewed_at = timezone.now()
        cr.idempotency_key = idempotency_key
        cr.save()
        for op in ops:
            op.request = cr
        ChangeOp.objects.bulk_create(ops)
        return cr, refs

    dry_run(tree, ops, author)
    merged = _merge_into_open_edit(tree, author, normalized)
    if merged is not None:
        return merged, {}
    cr.idempotency_key = idempotency_key
    cr.save()
    for op in ops:
        op.request = cr
    ChangeOp.objects.bulk_create(ops)
    return cr, {}


@transaction.atomic
def submit_for_author(tree, author, raw_ops, note="", *, approved_by=None, claim_ref=None):
    """A bundle made by the system on someone's behalf (joining a tree and
    adding yourself). Skips the role check, since the author may be a brand-new
    viewer: it's applied now when ``approved_by`` (the reviewer approving the
    join) is given, and otherwise waits for the admin like any proposal.
    ``claim_ref`` names the created person who becomes the author's profile."""
    normalized = normalize_ops(tree, raw_ops)
    for op in normalized:
        if claim_ref and op["temp_ref"] == claim_ref:
            op["base"] = {"claim_for_author": True}
    cr = ChangeRequest(tree=tree, author=author, kind=ChangeRequest.KIND_PROPOSAL, note=(note or "").strip()[:2000])
    ops = _build_ops(cr, normalized)
    if approved_by is not None:
        refs = apply_ops(tree, ops, author)
        cr.status = ChangeRequest.STATUS_APPROVED
        cr.reviewed_by = approved_by
        cr.reviewed_at = timezone.now()
        cr.save()
    else:
        dry_run(tree, ops, author)
        refs = {}
        cr.save()
    for op in ops:
        op.request = cr
    ChangeOp.objects.bulk_create(ops)
    return cr, refs


def _merge_into_open_edit(tree, author, normalized):
    """A contributor's repeated edits to the same person stack into their open
    proposal instead of spawning duplicates. Only for pure field edits."""
    if len(normalized) != 1 or normalized[0]["action"] != ChangeOp.UPDATE_PERSON:
        return None
    op = normalized[0]
    existing = (
        ChangeOp.objects.select_related("request")
        .filter(
            request__tree=tree,
            request__author=author,
            request__status=ChangeRequest.STATUS_PENDING,
            action=ChangeOp.UPDATE_PERSON,
            target_person=op["target_person"],
        )
        .first()
    )
    if existing is None:
        return None
    existing.payload = {**existing.payload, **op["payload"]}
    existing.base = {**op["base"], **existing.base}
    existing.save(update_fields=["payload", "base"])
    existing.request.save(update_fields=["updated_at"])
    return existing.request


def _lock_pending(cr):
    cr = ChangeRequest.objects.select_for_update().get(pk=cr.pk)
    if cr.status != ChangeRequest.STATUS_PENDING:
        raise serializers.ValidationError({"detail": f"This proposal is already {cr.status}."})
    return cr


def stale_reason(cr):
    for op in cr.ops.all():
        if op.action in (
            ChangeOp.UPDATE_PERSON, ChangeOp.ARCHIVE_PERSON, ChangeOp.RESTORE_PERSON, ChangeOp.CLAIM_PERSON
        ):
            if op.target_person_id is None:
                return "A person in this proposal was deleted."
        if op.action == ChangeOp.CLAIM_PERSON and cr.author_id is None:
            return "The member who made this claim has left."
        if op.action == ChangeOp.UPDATE_RELATIONSHIP and not Relationship.objects.filter(
            pk=op.payload.get("relationship")
        ).exists():
            return "The relationship to change no longer exists."
        if op.action == ChangeOp.DELETE_RELATIONSHIP and not Relationship.objects.filter(
            pk=op.payload.get("relationship")
        ).exists():
            return "The relationship to remove no longer exists."
        if op.action == ChangeOp.CREATE_RELATIONSHIP:
            for side in ("person_a", "person_b"):
                ref = op.payload.get(side)
                if not (isinstance(ref, str) and ref.startswith("new:")) and not Person.objects.filter(
                    pk=ref, tree_id=cr.tree_id
                ).exists():
                    return "A person in this proposal was deleted."
    return None


def approve(cr, reviewer, edits=None):
    """Apply a pending proposal. ``edits`` = {op_id: payload} lets the reviewer
    fix values first ("Ubah lalu setujui"); the author's version is kept."""
    reason = stale_reason(cr)
    if reason:
        # Committed on its own: the stale status must survive the error.
        with transaction.atomic():
            cr = _lock_pending(cr)
            cr.status = ChangeRequest.STATUS_STALE
            cr.review_note = reason
            cr.reviewed_by = reviewer
            cr.reviewed_at = timezone.now()
            cr.save()
        raise StaleProposal(reason)
    return _approve(cr, reviewer, edits)


@transaction.atomic
def _no_self_review(cr, reviewer):
    """Only the owner may decide their own requests; a backup admin can't
    approve what they proposed themselves."""
    if cr.author_id == reviewer.id and cr.tree.role_for(reviewer) != TreeMembership.ROLE_OWNER:
        raise PermissionDenied("Someone else has to review your own proposal.")


def _approve(cr, reviewer, edits):
    cr = _lock_pending(cr)
    _no_self_review(cr, reviewer)
    if edits is not None and not isinstance(edits, dict):
        raise serializers.ValidationError({"edits": "Send edits as {change id: values}."})
    ops = list(cr.ops.select_related("target_person"))
    for op in ops:
        new_payload = (edits or {}).get(op.id) or (edits or {}).get(str(op.id))
        if new_payload is not None and not isinstance(new_payload, dict):
            raise serializers.ValidationError({"edits": "Each edit must be an object of field values."})
        if new_payload is not None and op.action in (ChangeOp.CREATE_PERSON, ChangeOp.UPDATE_PERSON):
            allowed = {k: v for k, v in new_payload.items() if k in PERSON_FIELDS}
            if allowed != op.payload:
                op.original_payload = op.payload
                op.payload = allowed

    apply_ops(cr.tree, ops, cr.author or reviewer)
    for op in ops:
        op.save(update_fields=["payload", "original_payload", "result_id", "base"])
    cr.status = ChangeRequest.STATUS_APPROVED
    cr.reviewed_by = reviewer
    cr.reviewed_at = timezone.now()
    cr.save()
    return cr


@transaction.atomic
def reject(cr, reviewer, reason):
    reason = (reason or "").strip()
    if not reason:
        raise serializers.ValidationError({"reason": "Tell the contributor why."})
    cr = _lock_pending(cr)
    cr.status = ChangeRequest.STATUS_REJECTED
    cr.reviewed_by = reviewer
    cr.reviewed_at = timezone.now()
    cr.review_note = reason[:2000]
    cr.save()
    return cr


@transaction.atomic
def withdraw(cr, user):
    if cr.author_id != user.id:
        raise PermissionDenied("Only the author can withdraw a proposal.")
    cr = _lock_pending(cr)
    cr.status = ChangeRequest.STATUS_WITHDRAWN
    cr.save()
    return cr


@transaction.atomic
def replace_ops(cr, user, raw_ops, note=None):
    """The author edits their own pending proposal."""
    if cr.author_id != user.id:
        raise PermissionDenied("Only the author can edit a proposal.")
    cr = _lock_pending(cr)
    if raw_ops is not None:
        normalized = normalize_ops(cr.tree, raw_ops)
        # An edited proposal must be the same kind of request the author could
        # send today: a viewer's suggestion can't grow into structural changes,
        # and a claim can't be rewritten at all.
        if any(op.action == ChangeOp.CLAIM_PERSON for op in cr.ops.all()) or any(
            op["action"] == ChangeOp.CLAIM_PERSON for op in normalized
        ):
            raise serializers.ValidationError({"detail": "A profile claim can't be edited; withdraw it instead."})
        pending, kind = classify(cr.tree, user, normalized)
        if not pending or kind != cr.kind:
            raise serializers.ValidationError(
                {"detail": "These changes can't replace this proposal. Withdraw it and send them again."}
            )
        ops = _build_ops(cr, normalized)
        dry_run(cr.tree, ops, user)
        cr.ops.all().delete()
        ChangeOp.objects.bulk_create(ops)
    if note is not None:
        cr.note = note.strip()[:2000]
    cr.save()
    return cr


@transaction.atomic
def revert(cr, user):
    """Undo an applied request. Field edits only roll back where nobody has
    changed the value since; everything skipped is reported back."""
    cr = ChangeRequest.objects.select_for_update().get(pk=cr.pk)
    if cr.status != ChangeRequest.STATUS_APPROVED:
        raise serializers.ValidationError({"detail": "Only applied changes can be reverted."})

    skipped = []
    for op in reversed(list(cr.ops.all())):
        if op.action == ChangeOp.CREATE_PERSON:
            person = Person.objects.filter(pk=op.result_id, tree=cr.tree).first()
            if person and not person.is_archived:
                person.claimed_by = None
                person.is_archived = True
                person._changed_by = user
                person.save()

        elif op.action == ChangeOp.UPDATE_PERSON:
            person = Person.objects.filter(pk=op.result_id or op.target_person_id, tree=cr.tree).first()
            if person is None:
                skipped.append(op.id)
                continue
            current = _person_snapshot(person, op.payload.keys())
            # Only roll back fields still holding the value this request set.
            restore = {
                f: old for f, old in op.base.items()
                if f in op.payload and current.get(f) == _json_value(op.payload[f])
            }
            if len(restore) < len(op.payload):
                skipped.append(op.id)
            if restore:
                ser = PersonWriteSerializer(person, data=restore, partial=True)
                try:
                    ser.is_valid(raise_exception=True)
                except rules.Refused:
                    skipped.append(op.id)  # the old values no longer fit the rest
                    continue
                for k, v in ser.validated_data.items():
                    setattr(person, k, v)
                person._changed_by = user
                person.save()

        elif op.action in (ChangeOp.ARCHIVE_PERSON, ChangeOp.RESTORE_PERSON):
            person = Person.objects.filter(pk=op.result_id, tree=cr.tree).first()
            if person:
                if op.action == ChangeOp.ARCHIVE_PERSON and person.is_archived:
                    # Un-archiving brings them back into the plan's count.
                    entitlements.check_people(cr.tree)
                    try:
                        rules.check_restore(person)
                    except rules.RuleError:
                        skipped.append(op.id)  # a child has other parents now
                        continue
                person.is_archived = op.action == ChangeOp.RESTORE_PERSON
                person._changed_by = user
                person.save()

        elif op.action == ChangeOp.CREATE_RELATIONSHIP:
            Relationship.objects.filter(pk=op.result_id, tree=cr.tree).delete()

        elif op.action == ChangeOp.UPDATE_RELATIONSHIP:
            rel = Relationship.objects.filter(pk=op.result_id, tree=cr.tree).first()
            if rel is None:
                skipped.append(op.id)
                continue
            fields = [f for f in RELATIONSHIP_EDIT_FIELDS if f in op.payload]
            current = {f: _json_value(getattr(rel, f)) for f in fields}
            restore = {f: op.base.get(f) for f in fields if current[f] == _json_value(op.payload[f])}
            if len(restore) < len(fields):
                skipped.append(op.id)
            if restore:
                ser = RelationshipEditSerializer(rel, data=restore, partial=True)
                ser.is_valid(raise_exception=True)
                for k, v in ser.validated_data.items():
                    setattr(rel, k, v)
                try:
                    rel.save()
                except DjangoValidationError:
                    skipped.append(op.id)  # the old value no longer fits

        elif op.action == ChangeOp.MERGE_PERSON:
            # The duplicate comes back into the plan's people count.
            entitlements.check_people(cr.tree)
            if not merging.unmerge(cr.tree, op.target_person_id, op.base, user):
                skipped.append(op.id)

        elif op.action == ChangeOp.CLAIM_PERSON:
            Person.objects.filter(pk=op.result_id, tree=cr.tree, claimed_by=cr.author).update(claimed_by=None)

        elif op.action == ChangeOp.DELETE_RELATIONSHIP:
            snap = op.base
            a = Person.objects.filter(pk=snap.get("person_a"), tree=cr.tree).first()
            b = Person.objects.filter(pk=snap.get("person_b"), tree=cr.tree).first()
            if a is None or b is None:
                skipped.append(op.id)
                continue
            if Relationship.objects.filter(tree=cr.tree, type=snap["type"]).filter(
                rules.pair_q(a.pk, b.pk, snap["type"])
            ).exists():
                continue  # re-added since; don't duplicate it
            try:
                Relationship.objects.create(
                    tree=cr.tree,
                    type=snap["type"],
                    person_a=a,
                    person_b=b,
                    **{f: snap.get(f, default) for f, default in Relationship.DATA_DEFAULTS.items()},
                )
            except DjangoValidationError:
                skipped.append(op.id)

    cr.status = ChangeRequest.STATUS_REVERTED
    cr.reverted_by = user
    cr.reverted_at = timezone.now()
    cr.save()
    return cr, sorted(set(skipped))


# Fields a proposal's value can be kept for as an alternative version.
FACT_FIELDS = {f for f, _ in PersonFact.FIELD_CHOICES}
_SHORT_MARK = {"about": "± ", "before": "< ", "after": "> "}


def _fact_value(payload, field):
    value = payload[field]
    if field.endswith("_date") and value:
        precision = payload.get(f"{field}_precision", "exact")
        if precision != "exact":
            return f"{_SHORT_MARK.get(precision, '')}{str(value)[:4]}"
    return "" if value is None else str(value)


@transaction.atomic
def keep_as_alternative(cr, reviewer):
    """'Simpan sebagai versi lain': don't change the person; keep the
    proposed values beside the current ones, with the author's note as the
    source. Only for proposals that edit facts."""
    cr = _lock_pending(cr)
    _no_self_review(cr, reviewer)
    ops = list(cr.ops.select_related("target_person"))
    if not ops or any(op.action != ChangeOp.UPDATE_PERSON for op in ops):
        raise serializers.ValidationError({"detail": "Only edits to a person's details can be kept as another version."})
    source = cr.note.strip() or f"Usulan dari {cr.author.username if cr.author else '?'}"
    created = 0
    for op in ops:
        if op.target_person is None:
            raise StaleProposal()
        for field in op.payload:
            if field in FACT_FIELDS:
                PersonFact.objects.create(
                    person=op.target_person,
                    field=field,
                    kind=PersonFact.KIND_ALTERNATIVE,
                    value=_fact_value(op.payload, field)[:300],
                    source=source[:300],
                    confidence="unsure",
                    created_by=cr.author,
                )
                created += 1
    if not created:
        raise serializers.ValidationError({"detail": "None of these details can be kept as another version."})
    cr.status = ChangeRequest.STATUS_ALTERNATIVE
    cr.reviewed_by = reviewer
    cr.reviewed_at = timezone.now()
    cr.save()
    return cr


def conflicts(op):
    """Fields of an update whose live value changed after it was proposed."""
    if op.action != ChangeOp.UPDATE_PERSON or op.target_person is None:
        return []
    live = _person_snapshot(op.target_person, op.base.keys())
    return [f for f, v in op.base.items() if live.get(f) != v]
