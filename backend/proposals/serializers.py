from rest_framework import serializers

from accounts.display import UserRefField
from people.models import Person
from trees.models import TreeMembership

from . import services
from .models import ChangeOp, ChangeRequest, ChangeRequestComment


class ChangeOpSerializer(serializers.ModelSerializer):
    target_name = serializers.CharField(source="target_person.name", read_only=True, default=None)
    conflicts = serializers.SerializerMethodField()

    class Meta:
        model = ChangeOp
        fields = [
            "id",
            "order",
            "action",
            "target_person",
            "target_name",
            "temp_ref",
            "payload",
            "base",
            "original_payload",
            "result_id",
            "conflicts",
        ]

    def get_conflicts(self, obj):
        if obj.request.status != ChangeRequest.STATUS_PENDING:
            return []
        return services.conflicts(obj)


class ChangeRequestCommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source="author.username", read_only=True, default=None)
    author_ref = UserRefField("author", tree="request.tree_id")

    class Meta:
        model = ChangeRequestComment
        fields = ["id", "author", "author_username", "author_ref", "body", "created_at"]
        read_only_fields = ["id", "author", "created_at"]


class ChangeRequestSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source="author.username", read_only=True, default=None)
    author_name = serializers.SerializerMethodField()
    author_role = serializers.SerializerMethodField()
    reviewed_by_username = serializers.CharField(
        source="reviewed_by.username", read_only=True, default=None
    )
    reverted_by_username = serializers.CharField(
        source="reverted_by.username", read_only=True, default=None
    )
    author_ref = UserRefField("author")
    reviewed_by_ref = UserRefField("reviewed_by")
    reverted_by_ref = UserRefField("reverted_by")
    ops = ChangeOpSerializer(many=True, read_only=True)
    comments = ChangeRequestCommentSerializer(many=True, read_only=True)
    # Names of every existing person the ops mention, so the client can
    # describe "Rina → parent of Kirana" without another request.
    names = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = ChangeRequest
        fields = [
            "id",
            "tree",
            "author",
            "author_username",
            "author_name",
            "author_ref",
            "author_role",
            "kind",
            "status",
            "note",
            "auto_applied",
            "created_at",
            "updated_at",
            "reviewed_by_username",
            "reviewed_by_ref",
            "reviewed_at",
            "review_note",
            "reverted_by_username",
            "reverted_by_ref",
            "reverted_at",
            "ops",
            "comments",
            "names",
            "is_mine",
        ]

    def get_is_mine(self, obj):
        request = self.context.get("request")
        return bool(request and obj.author_id == request.user.id)

    def get_author_name(self, obj):
        """What the family calls the author: their first name, else the username."""
        return (obj.author.first_name or obj.author.username) if obj.author else None

    def get_author_role(self, obj):
        roles = self.context.get("roles")
        if roles is None:
            roles = dict(
                TreeMembership.objects.filter(tree_id=obj.tree_id).values_list("user_id", "role")
            )
            self.context["roles"] = roles
        return roles.get(obj.author_id)

    def get_names(self, obj):
        ids = set()
        for op in obj.ops.all():
            if op.target_person_id:
                ids.add(op.target_person_id)
            into = op.payload.get("into") if isinstance(op.payload, dict) else None
            if isinstance(into, int):
                ids.add(into)
            for side in ("person_a", "person_b"):
                ref = op.payload.get(side) if isinstance(op.payload, dict) else None
                if isinstance(ref, int):
                    ids.add(ref)
                if op.base.get(side) and isinstance(op.base.get(side), int):
                    ids.add(op.base[side])
        return {
            str(pid): name
            for pid, name in Person.objects.filter(pk__in=ids, tree_id=obj.tree_id).values_list("id", "name")
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Viewers only ever see their own suggestions, and never the live
        # values they were made against (living people's details are private).
        if self.context.get("role") not in services.REVIEW_VISIBLE_ROLES:
            for op in data["ops"]:
                op["base"] = {}
                op["conflicts"] = []
                # The reviewer may have corrected private values before
                # approving; the author only ever sees what they sent.
                if op["original_payload"] is not None:
                    op["payload"] = op["original_payload"]
                op["original_payload"] = None
        return data
