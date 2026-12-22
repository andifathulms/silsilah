from rest_framework import serializers

from accounts.display import UserRefField, user_ref

from . import rules
from .genders import normalize_gender

from trees.models import TreeMembership

from .models import (
    Comment,
    LifeEvent,
    MediaItem,
    Person,
    PersonChangeLog,
    HeritageItem,
    PersonFact,
    Relationship,
    ShareLink,
)

# Fields hidden from Viewers / anonymous public-link visitors when the person
# is still living (PRD #20).
PRIVATE_LIVING_FIELDS = ["birth_date", "photo", "notes", "birth_place", "domicile"]
CONTACT_FIELDS = ["phone", "contact_email"]
# Hidden from Viewers and public visitors whether the person is living or not.
PRIVATE_ALWAYS_FIELDS = ["religion", "ethnicity"]

EDITOR_ROLES = {TreeMembership.ROLE_OWNER, TreeMembership.ROLE_EDITOR}


class PersonSerializer(serializers.ModelSerializer):
    """Serializes a Person, stripping private fields for living people when the
    requester is a Viewer or anonymous (public link).

    Privacy is enforced here — never rely on the frontend to hide fields it was
    already sent. The requester's role is passed in via ``context['role']``.
    """

    claimed_by_username = serializers.CharField(
        source="claimed_by.username", read_only=True, default=None
    )
    # The name to show for the linked account ("Akun Dewi terhubung"): first name, else username.
    claimed_by_name = serializers.SerializerMethodField()
    claimed_by_ref = serializers.SerializerMethodField()

    def validate_gender(self, value):
        return normalize_gender(value)

    def validate(self, attrs):
        try:
            return rules.check_person_dates(attrs, self.instance)
        except rules.RuleError as exc:
            raise rules.Refused(rules.error_payload(exc))

    class Meta:
        model = Person
        fields = [
            "id",
            "tree",
            "name",
            "gender",
            "birth_date",
            "death_date",
            "is_living",
            "photo",
            "notes",
            "is_archived",
            "created_at",
            "claimed_by",
            "claimed_by_username",
            "claimed_by_name",
            "claimed_by_ref",
            "nickname",
            "title_prefix",
            "title_suffix",
            "marga",
            "other_names",
            "birth_date_precision",
            "death_date_precision",
            "birth_order",
            "twin_group",
            "is_placeholder",
            "birth_place",
            "death_place",
            "origin_place",
            "domicile",
            "burial_place",
            "burial_plot",
            "burial_lat",
            "burial_lng",
            "phone",
            "contact_email",
            "contact_visibility",
            "religion",
            "ethnicity",
        ]
        read_only_fields = [
            "id", "tree", "created_at", "claimed_by", "phone", "contact_email", "contact_visibility",
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        role = self.context.get("role")
        is_editor = role in EDITOR_ROLES
        request = self.context.get("request")
        is_self = bool(
            request and instance.claimed_by_id and instance.claimed_by_id == getattr(request.user, "id", None)
        )
        if not is_self and not self._contact_visible(instance, role):
            for field in CONTACT_FIELDS:
                data[field] = ""
        if not is_self:
            data.pop("contact_visibility", None)
        if role is None:
            # Public-link visitors don't learn which account is which relative.
            data.pop("claimed_by", None)
            data.pop("claimed_by_username", None)
            data.pop("claimed_by_name", None)
            data.pop("claimed_by_ref", None)
        if not is_editor and not is_self:
            for field in PRIVATE_ALWAYS_FIELDS:
                data[field] = None
        if instance.is_living and not is_editor and not is_self:
            for field in PRIVATE_LIVING_FIELDS:
                data[field] = None
            data["_private_redacted"] = True
        return data

    def get_claimed_by_name(self, instance):
        user = instance.claimed_by
        if user is None:
            return None
        return user.first_name or user.username

    def get_claimed_by_ref(self, instance):
        return user_ref(instance.claimed_by, instance)

    def _contact_visible(self, instance, role):
        """Contact details follow the claimant's choice: members, admin only,
        or nobody. Unclaimed people have none."""
        if not instance.claimed_by_id or role is None:
            return False
        if instance.contact_visibility == "members":
            return True
        if instance.contact_visibility == "admin":
            tree = self.context.get("tree")
            request = self.context.get("request")
            return bool(tree and request and tree.can_review(request.user))
        return False

    def create(self, validated_data):
        request = self.context.get("request")
        instance = Person(**validated_data)
        if request and request.user.is_authenticated:
            instance._changed_by = request.user
        instance.save()
        return instance

    def update(self, instance, validated_data):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            instance._changed_by = request.user
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class RelationshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = Relationship
        fields = [
            "id",
            "tree",
            "type",
            "person_a",
            "person_b",
            *Relationship.DATA_FIELDS,
        ]
        read_only_fields = ["id", "tree"]

    def validate(self, attrs):
        # Build a transient instance and run model-level validation so cycle
        # prevention lives in one place (the model), not duplicated here.
        tree = self.context.get("tree")
        instance = Relationship(
            pk=getattr(self.instance, "pk", None),
            tree=tree,
            type=attrs.get("type", getattr(self.instance, "type", None)),
            person_a=attrs.get("person_a", getattr(self.instance, "person_a", None)),
            person_b=attrs.get("person_b", getattr(self.instance, "person_b", None)),
            **{
                f: attrs.get(f, getattr(self.instance, f, default))
                for f, default in Relationship.DATA_DEFAULTS.items()
            },
        )
        try:
            if self.instance:
                rules.check_same_link(self.instance, attrs)
            instance.clean()
        except rules.RuleError as exc:
            raise rules.Refused(rules.error_payload(exc))
        return attrs


class PersonChangeLogSerializer(serializers.ModelSerializer):
    changed_by_username = serializers.CharField(
        source="changed_by.username", read_only=True, default=None
    )
    changed_by_ref = UserRefField("changed_by", tree="person.tree_id")

    class Meta:
        model = PersonChangeLog
        fields = ["id", "person", "changed_by", "changed_by_username", "changed_by_ref", "changed_at", "diff"]


class MediaItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaItem
        fields = ["id", "person", "image", "caption", "event_date", "created_at"]
        read_only_fields = ["id", "person", "created_at"]


class CommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(
        source="author.username", read_only=True, default=None
    )
    author_ref = UserRefField("author", tree="person.tree_id")

    class Meta:
        model = Comment
        fields = ["id", "person", "author", "author_username", "author_ref", "body", "created_at"]
        read_only_fields = ["id", "person", "author", "created_at"]


class LifeEventSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source="get_type_display", read_only=True)

    class Meta:
        model = LifeEvent
        fields = [
            "id",
            "person",
            "type",
            "type_display",
            "title",
            "date",
            "place",
            "description",
            "created_at",
        ]
        read_only_fields = ["id", "person", "created_at"]


class ShareLinkSerializer(serializers.ModelSerializer):
    root_person_name = serializers.CharField(
        source="root_person.name", read_only=True, default=None
    )
    scope = serializers.SerializerMethodField()
    can_revoke = serializers.SerializerMethodField()
    created_by_ref = UserRefField("created_by")

    class Meta:
        model = ShareLink
        fields = [
            "id",
            "token",
            "root_person",
            "root_person_name",
            "include_ancestors",
            "allow_join_requests",
            "scope",
            "can_revoke",
            "created_by_ref",
            "created_at",
        ]
        read_only_fields = ["id", "token", "created_at"]

    def get_scope(self, obj):
        return "branch" if obj.root_person_id else "whole_tree"

    def get_can_revoke(self, obj):
        request = self.context.get("request")
        if not request:
            return False
        return obj.tree.role_for(request.user) == TreeMembership.ROLE_OWNER or (
            obj.created_by_id == request.user.id
        )

    def validate_root_person(self, value):
        tree = self.context.get("tree")
        if value and tree and value.tree_id != tree.id:
            raise serializers.ValidationError(
                "root_person must belong to this tree."
            )
        return value


class PublicPersonSerializer(serializers.ModelSerializer):
    """Read-only person representation for anonymous share-link visitors.

    Applies the same living-person redaction a Viewer gets — never trust the
    frontend to hide it.
    """

    media = serializers.SerializerMethodField()

    class Meta:
        model = Person
        fields = [
            "id",
            "name",
            "gender",
            "birth_date",
            "death_date",
            "is_living",
            "photo",
            "notes",
            "media",
            "nickname",
            "title_prefix",
            "title_suffix",
            "marga",
            "birth_date_precision",
            "death_date_precision",
            "birth_order",
            "twin_group",
            "is_placeholder",
            "birth_place",
            "death_place",
            "origin_place",
            "burial_place",
            "burial_plot",
            "burial_lat",
            "burial_lng",
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # A superadmin's full view of a tree (backoffice) skips the redaction.
        if instance.is_living and not self.context.get("full"):
            for field in PRIVATE_LIVING_FIELDS:
                data[field] = None
            data["media"] = []
            data["_private_redacted"] = True
        return data

    def get_media(self, instance):
        if instance.is_living and not self.context.get("full"):
            return []
        request = self.context.get("request")
        return MediaItemSerializer(
            instance.media.all(), many=True, context={"request": request}
        ).data


class PersonFactSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True, default=None
    )
    created_by_ref = UserRefField("created_by", tree="person.tree_id")

    class Meta:
        model = PersonFact
        fields = [
            "id",
            "person",
            "field",
            "kind",
            "value",
            "source",
            "confidence",
            "attachment",
            "created_by",
            "created_by_username",
            "created_by_ref",
            "created_at",
        ]
        read_only_fields = ["id", "person", "created_by", "created_at"]

    def validate(self, attrs):
        if attrs.get("kind") == PersonFact.KIND_ALTERNATIVE and not (attrs.get("value") or "").strip():
            raise serializers.ValidationError({"value": "Give the other version's value."})
        if not (attrs.get("source") or "").strip() and not attrs.get("attachment"):
            raise serializers.ValidationError({"source": "Say where this comes from, or attach a document."})
        return attrs


class PersonContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = Person
        fields = ["phone", "contact_email", "contact_visibility"]


class HeritageItemSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True, default=None
    )
    created_by_ref = UserRefField("created_by", tree="person.tree_id")
    file_kind = serializers.SerializerMethodField()

    class Meta:
        model = HeritageItem
        fields = [
            "id",
            "person",
            "kind",
            "title",
            "body",
            "file",
            "file_kind",
            "date",
            "created_by",
            "created_by_username",
            "created_by_ref",
            "created_at",
        ]
        read_only_fields = ["id", "person", "created_by", "created_at"]

    def get_file_kind(self, obj):
        if not obj.file:
            return None
        name = obj.file.name.lower()
        audio = (".mp3", ".m4a", ".aac", ".wav", ".ogg", ".oga", ".opus", ".webm", ".amr", ".3gp")
        return "audio" if name.endswith(audio) else "image"

    def validate(self, attrs):
        if attrs.get("kind") == "recording" and not attrs.get("file"):
            raise serializers.ValidationError({"file": "Attach the audio recording."})
        return attrs
