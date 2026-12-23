from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.display import public_name
from billing import entitlements

from .models import Invitation, JoinRequest, Tree, TreeMembership
from . import joining, services
from .permissions import CanReviewProposals, IsBackupOwner, IsTreeMemberAnyRole, IsTreeOwner
from .serializers import (
    JoinRequestSerializer,
    InvitationSerializer,
    InviteSerializer,
    TreeMembershipSerializer,
    TreeSerializer,
)


class TreeViewSet(viewsets.ModelViewSet):
    """CRUD for trees the user can see, plus member management.

    List/retrieve are scoped to trees the user is a member of. Rename/delete
    and member management are Owner-only (enforced by IsTreeOwner).
    """

    serializer_class = TreeSerializer
    permission_classes = [IsAuthenticated, IsTreeOwner]

    def get_queryset(self):
        from django.db.models import OuterRef, Subquery
        from django.db.models.functions import Coalesce, Greatest

        from proposals.models import ChangeRequest

        user = self.request.user
        latest = ChangeRequest.objects.filter(tree=OuterRef("pk")).order_by("-created_at").values("created_at")[:1]
        return (
            Tree.objects.filter(memberships__user=user)
            .distinct()
            .annotate(last_activity_at=Greatest("created_at", Coalesce(Subquery(latest), "created_at")))
            .order_by("-created_at")
        )

    def get_permissions(self):
        if self.action == "takeover":
            return [IsAuthenticated(), IsBackupOwner()]
        return super().get_permissions()

    def retrieve(self, request, *args, **kwargs):
        tree = self.get_object()
        if tree.role_for(request.user) == TreeMembership.ROLE_OWNER:
            tree.mark_owner_seen()
        return Response(self.get_serializer(tree).data)

    @action(detail=True, methods=["post"])
    def takeover(self, request, pk=None):
        """Backup admin: first call asks (owner is emailed); after the notice
        period a second call completes the handover."""
        tree = self.get_object()
        if tree.takeover_state(request.user) == "confirm":
            tree = services.complete_takeover(tree, request.user)
        else:
            tree = services.request_takeover(tree, request.user)
        return Response(self.get_serializer(tree).data)

    def perform_create(self, serializer):
        with transaction.atomic():
            tree = serializer.save(owner=self.request.user)
            TreeMembership.objects.create(
                tree=tree, user=self.request.user, role=TreeMembership.ROLE_OWNER
            )

    @action(detail=True, methods=["get", "post"], url_path="members")
    def members(self, request, pk=None):
        tree = self.get_object()
        if request.method == "GET":
            memberships = tree.memberships.select_related("user", "joined_via").all()
            return Response(TreeMembershipSerializer(memberships, many=True).data)
        # POST = invite (owner only, already gated by IsTreeOwner)
        return self.invite(request, pk)

    @action(detail=True, methods=["post"], url_path="invite")
    def invite(self, request, pk=None):
        """Invite by email. Someone with an account is added and told so;
        anyone else gets an email with a single-use invite code."""
        from proposals import notify

        from .serializers import CODE_DEFAULTS

        tree = self.get_object()
        serializer = InviteSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        role = serializer.validated_data["role"]
        invited_user = serializer.context["invited_user"]
        if role == TreeMembership.ROLE_EDITOR:
            entitlements.check_editor_slot(tree, invited_user)

        if invited_user is not None:
            membership, created = TreeMembership.objects.update_or_create(
                tree=tree, user=invited_user, defaults={"role": role}
            )
            emailed = notify.added_to_tree(tree, invited_user, request.user, role)
            return Response(
                {**TreeMembershipSerializer(membership).data, "result": "added", "emailed": emailed},
                status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
            )

        # The email itself is the identity check, so the code joins directly.
        from datetime import timedelta

        inv = Invitation.objects.create(
            tree=tree,
            role=role,
            email=email,
            invited_by=request.user,
            max_uses=1,
            needs_approval=False,
            label=email,
            expires_at=timezone.now() + timedelta(days=CODE_DEFAULTS[role]["days"]),
        )
        emailed = notify.invite_code(inv, request.user)
        return Response(
            {**InvitationSerializer(inv, context={"tree": tree}).data, "result": "code_sent", "emailed": emailed},
            status=status.HTTP_201_CREATED,
        )

    @action(
        detail=True,
        methods=["patch", "delete"],
        url_path="members/(?P<member_id>[^/.]+)",
    )
    def member_detail(self, request, pk=None, member_id=None):
        tree = self.get_object()
        membership = tree.memberships.filter(pk=member_id).first()
        if not membership:
            return Response(status=status.HTTP_404_NOT_FOUND)
        if membership.role == TreeMembership.ROLE_OWNER:
            raise ValidationError("The tree owner's membership cannot be changed here.")
        if request.method == "DELETE":
            membership.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        fields = []
        if "role" in request.data:
            new_role = request.data.get("role")
            if new_role not in (TreeMembership.ROLE_EDITOR, TreeMembership.ROLE_VIEWER):
                raise ValidationError("role must be 'editor' or 'viewer'.")
            if new_role == TreeMembership.ROLE_EDITOR:
                entitlements.check_editor_slot(tree, membership.user)
            membership.role = new_role
            fields.append("role")
        if "is_trusted" in request.data:
            membership.is_trusted = request.data.get("is_trusted") in (True, "true", "1", 1)
            fields.append("is_trusted")
        if not fields:
            raise ValidationError("Send role and/or is_trusted.")
        membership.save(update_fields=fields)
        return Response(TreeMembershipSerializer(membership).data)


class InvitationViewSet(viewsets.ModelViewSet):
    """Owner-managed invite codes (and the links that carry them)."""

    serializer_class = InvitationSerializer
    permission_classes = [IsAuthenticated, IsTreeOwner]

    def get_tree(self):
        return get_object_or_404(Tree, pk=self.kwargs["tree_id"])

    def get_queryset(self):
        return Invitation.objects.filter(tree_id=self.kwargs["tree_id"])

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["tree"] = self.get_tree()
        return ctx

    def perform_create(self, serializer):
        tree = self.get_tree()
        if serializer.validated_data.get("role") == TreeMembership.ROLE_EDITOR:
            entitlements.check_editor_slot(tree)
        serializer.save(tree=tree, invited_by=self.request.user)

    @action(detail=True, methods=["post"])
    def revoke(self, request, tree_id=None, pk=None):
        inv = self.get_object()
        if not inv.revoked_at:
            inv.revoked_at = timezone.now()
            inv.save(update_fields=["revoked_at"])
        return Response(self.get_serializer(inv).data)


class InvitationPreviewView(APIView):
    """What an invite code or link leads to: the tree's name, its size and founders, who invites and as what. Never
    anyone else from inside the tree. Wrong guesses are rate-limited."""

    permission_classes = [AllowAny]

    def get(self, request, token=None):
        from people.share_summary import family_summary, person_hints

        from .models import display_code

        invite = joining.find_invitation(request, token, usable=False)
        tree = invite.tree
        role = tree.role_for(request.user)
        waiting = None
        if request.user.is_authenticated:
            waiting = JoinRequest.objects.filter(
                tree=tree, user=request.user, status=JoinRequest.STATUS_PENDING
            ).select_related("person").first()
        family = family_summary(tree, tree.people.filter(is_archived=False).values_list("id", flat=True))
        return Response(
            {
                "tree": {"id": tree.id, "name": tree.name},
                "role": invite.role,
                "effective_role": joining.role_in_effect(invite),
                "approval_mode": tree.approval_mode,
                "code": display_code(invite.code),
                "inviter_name": public_name(invite.invited_by),
                "already_accepted": invite.is_accepted,
                "already_member": bool(role),
                "my_role": role,
                "my_request": waiting and {
                    "id": waiting.id,
                    "created_at": waiting.created_at,
                    "person_name": waiting.person.name if waiting.person_id else (waiting.new_person or {}).get("name"),
                },
                "problem": invite.problem(),
                "needs_approval": invite.needs_approval,
                "for_person": invite.person and {
                    "id": invite.person_id,
                    "name": invite.person.name,
                    "gender": invite.person.gender,
                    "hint": person_hints(tree, [invite.person_id]).get(invite.person_id, ""),
                },
                "family": {k: family[k] for k in ("people", "generations", "since", "shape", "founders", "more_founders")},
            }
        )


class InvitationSummaryView(APIView):
    """The part of an invitation its WhatsApp preview shows. `problem` says why a known code no longer works."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, token=None):
        from people.share_summary import family_summary

        invite = joining.find_invitation(request, token, usable=False)
        tree = invite.tree
        family = family_summary(tree, tree.people.filter(is_archived=False).values_list("id", flat=True))
        problem = invite.problem()
        return Response(
            {
                "tree_name": tree.name,
                "inviter_name": public_name(invite.invited_by),
                # What the invitation's first step says, so the page renders it on the server.
                "role": invite.role,
                "effective_role": joining.role_in_effect(invite),
                "approval_mode": tree.approval_mode,
                "needs_approval": invite.needs_approval,
                "usable": problem is None,
                "problem": problem,
                "expires_at": invite.expires_at if problem == "expired" else None,
                **{k: family[k] for k in ("people", "generations", "since", "shape")},
            }
        )


class InvitationAcceptView(APIView):
    """Join with a code or link (auth required)."""

    permission_classes = [IsAuthenticated]

    def post(self, request, token=None):
        invite = joining.find_invitation(request, token)
        result = joining.join(
            invite, request.user, request.data.get("person"), request.data.get("new_person")
        )
        if result["status"] != "member" and not invite.is_accepted:
            invite.accepted_by = request.user
            invite.accepted_at = timezone.now()
            invite.save(update_fields=["accepted_by", "accepted_at"])
        return Response(result)


class JoinPeopleView(APIView):
    """'Yang mana Anda?': names in the tree matching ?q=, for a code holder."""

    permission_classes = [IsAuthenticated]

    def get(self, request, token=None):
        invite = joining.find_invitation(request, token)
        return Response(joining.people_matching(invite, request.query_params.get("q")))


class JoinRequestViewSet(viewsets.GenericViewSet):
    """The admin's list of people waiting to join (or for a higher role)."""

    serializer_class = JoinRequestSerializer
    permission_classes = [IsAuthenticated, IsTreeMemberAnyRole, CanReviewProposals]
    pagination_class = None

    def get_queryset(self):
        qs = JoinRequest.objects.filter(tree_id=self.kwargs["tree_id"]).select_related(
            "user", "invitation", "person", "decided_by", "share_link__created_by"
        )
        status_param = self.request.query_params.get("status")
        if status_param:
            qs = qs.filter(status__in=status_param.split(","))
        return qs

    def list(self, request, tree_id=None):
        return Response(self.get_serializer(self.get_queryset()[:200], many=True).data)

    @action(detail=True, methods=["post"])
    def approve(self, request, tree_id=None, pk=None):
        req, info = joining.approve(self.get_object(), request.user, request.data.get("role"))
        return Response({**self.get_serializer(req).data, **info})

    @action(detail=True, methods=["post"])
    def decline(self, request, tree_id=None, pk=None):
        req = joining.decide(self.get_object(), request.user, JoinRequest.STATUS_DECLINED, request.data.get("note", ""))
        return Response(self.get_serializer(req).data)


class MyJoinRequestsView(APIView):
    """'Menunggu admin' on My trees: the requester's own requests."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = JoinRequest.objects.filter(user=request.user).select_related("tree", "user", "invitation", "person", "share_link__created_by")[:20]
        return Response(JoinRequestSerializer(qs, many=True).data)

    def post(self, request, pk=None):
        req = get_object_or_404(JoinRequest, pk=pk, user=request.user)
        req = joining.decide(req, request.user, JoinRequest.STATUS_WITHDRAWN)
        return Response(JoinRequestSerializer(req).data)
