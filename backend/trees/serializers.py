from django.contrib.auth.models import User
from rest_framework import serializers

from accounts.display import display_name

from .models import Invitation, JoinRequest, Tree, TreeMembership, display_code


# Safe defaults per role: viewer codes go to the whole WhatsApp group;
# contributor codes go to one person and wait for the admin.
CODE_DEFAULTS = {
    TreeMembership.ROLE_VIEWER: {"max_uses": None, "days": 30, "needs_approval": False},
    TreeMembership.ROLE_EDITOR: {"max_uses": 1, "days": 7, "needs_approval": True},
}


class InvitationSerializer(serializers.ModelSerializer):
    invited_by_username = serializers.CharField(
        source="invited_by.username", read_only=True, default=None
    )
    tree_name = serializers.CharField(source="tree.name", read_only=True)
    display_code = serializers.SerializerMethodField()
    person_name = serializers.CharField(source="person.name", read_only=True, default=None)
    problem = serializers.SerializerMethodField()
    # Write-only convenience; 0 or null = never expires.
    expires_in_days = serializers.IntegerField(write_only=True, required=False, allow_null=True, min_value=0, max_value=365)

    class Meta:
        model = Invitation
        fields = [
            "id",
            "tree",
            "tree_name",
            "email",
            "role",
            "token",
            "code",
            "display_code",
            "invited_by_username",
            "accepted_by",
            "accepted_at",
            "created_at",
            "max_uses",
            "uses",
            "expires_at",
            "expires_in_days",
            "needs_approval",
            "person",
            "person_name",
            "label",
            "revoked_at",
            "problem",
        ]
        read_only_fields = [
            "id", "tree", "token", "code", "accepted_by", "accepted_at", "created_at",
            "uses", "expires_at", "revoked_at",
        ]
        extra_kwargs = {"max_uses": {"required": False}, "needs_approval": {"required": False}}

    def get_display_code(self, obj):
        from .models import display_code

        return display_code(obj.code)

    def get_problem(self, obj):
        return obj.problem()

    def validate_person(self, value):
        tree = self.context.get("tree")
        if value is not None and tree is not None and value.tree_id != tree.id:
            raise serializers.ValidationError("That person isn't in this tree.")
        return value

    def create(self, validated_data):
        from datetime import timedelta

        from django.utils import timezone

        role = validated_data.get("role", TreeMembership.ROLE_VIEWER)
        defaults = CODE_DEFAULTS.get(role, CODE_DEFAULTS[TreeMembership.ROLE_VIEWER])
        days = validated_data.pop("expires_in_days", defaults["days"])
        validated_data.setdefault("max_uses", defaults["max_uses"])
        validated_data.setdefault("needs_approval", defaults["needs_approval"])
        if days:
            validated_data["expires_at"] = timezone.now() + timedelta(days=days)
        return super().create(validated_data)


class TreeMembershipSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    joined_via_code = serializers.SerializerMethodField()

    class Meta:
        model = TreeMembership
        fields = ["id", "user", "username", "email", "role", "is_trusted", "joined_via_code", "joined_at"]
        read_only_fields = ["id", "user", "joined_at"]

    def get_joined_via_code(self, obj):
        return display_code(obj.joined_via.code) if obj.joined_via_id else None


class JoinRequestSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    user_name = serializers.SerializerMethodField()
    via_share_link_by = serializers.SerializerMethodField()
    tree_name = serializers.CharField(source="tree.name", read_only=True)
    person_name = serializers.CharField(source="person.name", read_only=True, default=None)
    person_claimed_by_other = serializers.SerializerMethodField()
    new_person_label = serializers.SerializerMethodField()
    code = serializers.SerializerMethodField()
    current_role = serializers.SerializerMethodField()

    class Meta:
        model = JoinRequest
        fields = [
            "id", "tree", "tree_name", "user", "username", "role", "current_role", "person", "person_name",
            "person_claimed_by_other", "new_person", "new_person_label", "code", "status",
            "created_at", "decided_at", "note", "user_name", "message", "via_share_link_by",
        ]

    def get_user_name(self, obj):
        return display_name(obj.user)

    def get_via_share_link_by(self, obj):
        """Who made the share link this came through; None for requests made with a code."""
        return display_name(obj.share_link.created_by) or "" if obj.share_link_id else None

    def get_code(self, obj):
        return display_code(obj.invitation.code) if obj.invitation_id else None

    def get_new_person_label(self, obj):
        """'Kirana, child of Rina & Budi' for the admin's list."""
        if not obj.new_person:
            return None
        from people.models import Person

        names = list(
            Person.objects.filter(tree_id=obj.tree_id, pk__in=obj.new_person.get("parents") or []).values_list("name", flat=True)
        )
        return {"name": obj.new_person.get("name"), "parents": names}

    def get_current_role(self, obj):
        return obj.tree.role_for(obj.user)

    def get_person_claimed_by_other(self, obj):
        return bool(obj.person_id and obj.person.claimed_by_id and obj.person.claimed_by_id != obj.user_id)


PREVIEW_PEOPLE = 4


class TreeSerializer(serializers.ModelSerializer):
    my_role = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()
    # Dashboard card stats (read-only, computed on read — never stored).
    people_count = serializers.SerializerMethodField()
    generation_count = serializers.SerializerMethodField()
    preview_people = serializers.SerializerMethodField()
    # Plan is read-only here: only billing.services changes it after payment.
    plan = serializers.SerializerMethodField()
    plan_expires_at = serializers.DateTimeField(read_only=True)
    entitlements = serializers.SerializerMethodField()
    # How the requester's writes land: "direct", "trusted", "propose", or null.
    my_write_mode = serializers.SerializerMethodField()
    # Pending proposals the requester can see (badge on the tree header).
    pending_count = serializers.SerializerMethodField()
    # Backup admin: writable by the owner (must be another member).
    backup_owner = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), allow_null=True, required=False
    )
    backup_owner_username = serializers.CharField(
        source="backup_owner.username", read_only=True, default=None
    )
    my_can_review = serializers.SerializerMethodField()
    owner_inactive_days = serializers.SerializerMethodField()
    takeover_state = serializers.SerializerMethodField()
    takeover_requested_at = serializers.DateTimeField(read_only=True)
    # "Ini saya": the requester's claimed person, and a claim waiting for the owner.
    join_request_count = serializers.SerializerMethodField()
    my_person = serializers.SerializerMethodField()
    my_claim_pending = serializers.SerializerMethodField()

    class Meta:
        model = Tree
        fields = [
            "id",
            "name",
            "owner",
            "is_public_link_enabled",
            "created_at",
            "my_role",
            "member_count",
            "people_count",
            "generation_count",
            "preview_people",
            "plan",
            "plan_expires_at",
            "entitlements",
            "approval_mode",
            "kinship_style",
            "main_root",
            "my_write_mode",
            "pending_count",
            "backup_owner",
            "backup_owner_username",
            "my_can_review",
            "owner_inactive_days",
            "takeover_state",
            "takeover_requested_at",
            "my_person",
            "my_claim_pending",
            "join_request_count",
        ]
        read_only_fields = ["id", "owner", "created_at", "plan_expires_at"]

    def get_my_role(self, obj):
        request = self.context.get("request")
        return obj.role_for(request.user) if request else None

    def _user(self):
        request = self.context.get("request")
        return request.user if request else None

    def validate_main_root(self, value):
        if value is not None and self.instance is not None and value.tree_id != self.instance.id:
            raise serializers.ValidationError("That person isn't in this tree.")
        return value

    def validate_backup_owner(self, value):
        tree = self.instance
        if value is None or tree is None:
            return value
        if tree.role_for(value) != TreeMembership.ROLE_EDITOR:
            raise serializers.ValidationError("The backup admin must be one of the tree's editors.")
        return value

    def get_my_can_review(self, obj):
        user = self._user()
        return bool(user and obj.can_review(user))

    def get_owner_inactive_days(self, obj):
        # Only the owner and the backup see how long the owner has been away.
        user = self._user()
        if user and (obj.role_for(user) == TreeMembership.ROLE_OWNER or obj.is_backup(user)):
            return obj.owner_inactive_days()
        return None

    def get_takeover_state(self, obj):
        user = self._user()
        return obj.takeover_state(user) if user else None

    def get_join_request_count(self, obj):
        user = self._user()
        if not user or not obj.can_review(user):
            return 0
        return obj.join_requests.filter(status=JoinRequest.STATUS_PENDING).count()

    def get_my_person(self, obj):
        user = self._user()
        if not user or not user.is_authenticated:
            return None
        from people.models import Person

        return Person.objects.filter(tree=obj, claimed_by=user).values_list("id", flat=True).first()

    def get_my_claim_pending(self, obj):
        user = self._user()
        if not user or not user.is_authenticated:
            return None
        from proposals.models import ChangeOp, ChangeRequest

        return (
            ChangeOp.objects.filter(
                request__tree=obj,
                request__author=user,
                request__status=ChangeRequest.STATUS_PENDING,
                action=ChangeOp.CLAIM_PERSON,
            )
            .values_list("target_person_id", flat=True)
            .first()
        )

    def get_my_write_mode(self, obj):
        from proposals.services import write_mode

        request = self.context.get("request")
        return write_mode(obj, request.user) if request else None

    def get_pending_count(self, obj):
        from proposals.models import ChangeRequest

        request = self.context.get("request")
        if not request:
            return 0
        role = obj.role_for(request.user)
        qs = obj.change_requests.filter(status=ChangeRequest.STATUS_PENDING)
        if role in ("owner", "editor"):
            return qs.count()
        if role:
            return qs.filter(author=request.user).count()
        return 0

    def get_member_count(self, obj):
        return obj.memberships.count()

    def get_plan(self, obj):
        p = obj.effective_plan
        return {"code": p.code, "name": p.name, "family": p.family}

    def get_entitlements(self, obj):
        return obj.effective_plan.entitlements()

    def _stats(self, obj):
        """People count, generation depth and a small preview, computed once
        per tree from the parent_child edges of non-archived people."""
        cached = getattr(obj, "_card_stats", None)
        if cached is not None:
            return cached

        from people.models import Person, Relationship

        people = list(
            Person.objects.filter(tree=obj, is_archived=False)
            .only("id", "name", "gender")
            .order_by("name")
        )
        ids = {p.id for p in people}
        parents_of = {}
        for a, b in Relationship.objects.filter(
            tree=obj, type=Relationship.TYPE_PARENT_CHILD
        ).values_list("person_a", "person_b"):
            if a in ids and b in ids:
                parents_of.setdefault(b, []).append(a)

        # Generation index = longest chain of ancestors above a person.
        # Iterative with a visiting guard so bad data can't recurse forever.
        depth = {}

        def gen(pid):
            if pid in depth:
                return depth[pid]
            stack = [(pid, False)]
            visiting = set()
            while stack:
                node, done = stack.pop()
                if node in depth:
                    continue
                if done:
                    visiting.discard(node)
                    ps = parents_of.get(node, [])
                    depth[node] = 1 + max((depth.get(x, 0) for x in ps), default=0)
                    continue
                visiting.add(node)
                stack.append((node, True))
                for x in parents_of.get(node, []):
                    if x not in depth and x not in visiting:
                        stack.append((x, False))
            return depth[pid]

        for p in people:
            gen(p.id)

        oldest_first = sorted(people, key=lambda p: (depth.get(p.id, 1), p.name.lower()))
        stats = {
            "people_count": len(people),
            "generation_count": max(depth.values(), default=0),
            "preview_people": [
                {"id": p.id, "name": p.name, "gender": p.gender}
                for p in oldest_first[:PREVIEW_PEOPLE]
            ],
        }
        obj._card_stats = stats
        return stats

    def get_people_count(self, obj):
        return self._stats(obj)["people_count"]

    def get_generation_count(self, obj):
        return self._stats(obj)["generation_count"]

    def get_preview_people(self, obj):
        return self._stats(obj)["preview_people"]


class InviteSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(
        choices=[TreeMembership.ROLE_EDITOR, TreeMembership.ROLE_VIEWER]
    )

    def validate_email(self, value):
        # No account yet is fine: they get an email with an invite code.
        self.context["invited_user"] = User.objects.filter(email__iexact=value).first()
        return value
