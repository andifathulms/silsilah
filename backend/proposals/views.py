import uuid

from django.db import IntegrityError
from django.db.models import Prefetch, Q
from django.shortcuts import get_object_or_404
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ErrorDetail
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from people.models import Person
from trees.models import Tree
from trees.permissions import CanReviewProposals, CanRevertProposal, IsTreeMemberAnyRole

from . import services
from .models import ChangeOp, ChangeRequest, ChangeRequestComment
from .serializers import ChangeRequestCommentSerializer, ChangeRequestSerializer


class ChangeRequestViewSet(
    mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet
):
    """Usulan: every structural change to a tree goes through here.

    POST applies at once when the author doesn't need approval (201,
    status "approved") and otherwise leaves a pending proposal (202).
    """

    serializer_class = ChangeRequestSerializer
    permission_classes = [IsAuthenticated, IsTreeMemberAnyRole]
    pagination_class = None

    def get_permissions(self):
        if self.action == "revert":
            return [IsAuthenticated(), IsTreeMemberAnyRole(), CanRevertProposal()]
        if self.action in ("approve", "reject", "keep_alternative"):
            return [IsAuthenticated(), IsTreeMemberAnyRole(), CanReviewProposals()]
        return super().get_permissions()

    def get_tree(self):
        if not hasattr(self, "_tree"):
            self._tree = get_object_or_404(Tree, pk=self.kwargs["tree_id"])
        return self._tree

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["role"] = self.get_tree().role_for(self.request.user)
        return ctx

    def get_queryset(self):
        tree = self.get_tree()
        qs = (
            ChangeRequest.objects.filter(tree=tree)
            .select_related("author", "reviewed_by", "reverted_by")
            .prefetch_related(
                Prefetch("ops", queryset=ChangeOp.objects.select_related("target_person", "request")),
                Prefetch("comments", queryset=ChangeRequestComment.objects.select_related("author")),
            )
        )
        if tree.role_for(self.request.user) not in services.REVIEW_VISIBLE_ROLES:
            qs = qs.filter(author=self.request.user)

        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status__in=params["status"].split(","))
        if params.get("person", "").isdigit():
            pid = int(params["person"])
            qs = qs.filter(Q(ops__target_person_id=pid) | Q(ops__result_id=pid)).distinct()
        if params.get("mine") in ("1", "true"):
            qs = qs.filter(author=self.request.user)
        return qs

    def list(self, request, tree_id=None):
        qs = self.get_queryset()
        limit = request.query_params.get("limit", "")
        qs = qs[: min(int(limit), 200)] if limit.isdigit() else qs[:200]
        return Response(self.get_serializer(qs, many=True).data)

    def _respond(self, cr, code=status.HTTP_200_OK, **extra):
        cr = ChangeRequest.objects.prefetch_related(
            "ops__target_person", "ops__request", "comments__author"
        ).get(pk=cr.pk)
        data = self.get_serializer(cr).data
        data.update(extra)
        return Response(data, status=code)

    def create(self, request, tree_id=None):
        tree = self.get_tree()
        raw = request.data.get("idempotency_key")
        try:
            key = uuid.UUID(str(raw)) if raw not in (None, "") else None
        except ValueError:
            raise serializers.ValidationError(
                {"idempotency_key": [ErrorDetail("Must be a valid UUID.", code="invalid")]}
            )
        replay = services.replayed_request(tree, request.user, key)
        if replay is not None:
            return self._respond(replay, status.HTTP_200_OK, refs=services.request_refs(replay))
        try:
            cr, refs = services.submit(
                tree, request.user, request.data.get("ops"), request.data.get("note", ""), idempotency_key=key
            )
        except IntegrityError:  # the same key raced in from a second tab
            replay = services.replayed_request(tree, request.user, key)
            if replay is None:
                raise
            return self._respond(replay, status.HTTP_200_OK, refs=services.request_refs(replay))
        code = status.HTTP_201_CREATED if cr.status == ChangeRequest.STATUS_APPROVED else status.HTTP_202_ACCEPTED
        return self._respond(cr, code, refs=refs)

    def partial_update(self, request, tree_id=None, pk=None):
        cr = services.replace_ops(
            self.get_object(), request.user, request.data.get("ops"), request.data.get("note")
        )
        return self._respond(cr)

    @action(detail=True, methods=["post"])
    def approve(self, request, tree_id=None, pk=None):
        edits = request.data.get("edits") or {}
        cr = services.approve(self.get_object(), request.user, edits=edits)
        return self._respond(cr)

    @action(detail=True, methods=["post"], url_path="keep-alternative")
    def keep_alternative(self, request, tree_id=None, pk=None):
        cr = services.keep_as_alternative(self.get_object(), request.user)
        return self._respond(cr)

    @action(detail=True, methods=["post"])
    def reject(self, request, tree_id=None, pk=None):
        cr = services.reject(self.get_object(), request.user, request.data.get("reason", ""))
        return self._respond(cr)

    @action(detail=True, methods=["post"])
    def withdraw(self, request, tree_id=None, pk=None):
        cr = services.withdraw(self.get_object(), request.user)
        return self._respond(cr)

    @action(detail=True, methods=["post"])
    def revert(self, request, tree_id=None, pk=None):
        cr, skipped = services.revert(self.get_object(), request.user)
        return self._respond(cr, skipped_ops=skipped)

    @action(detail=True, methods=["post"])
    def comments(self, request, tree_id=None, pk=None):
        cr = self.get_object()
        if not (cr.author_id == request.user.id or self.get_tree().can_review(request.user)):
            return Response(
                {"detail": "Only the author and the admin can discuss a proposal."},
                status=status.HTTP_403_FORBIDDEN,
            )
        ser = ChangeRequestCommentSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ser.save(request=cr, author=request.user)
        cr.save(update_fields=["updated_at"])
        return self._respond(cr, status.HTTP_201_CREATED)


class ClaimView(APIView):
    """"Ini saya": POST claims a person as your own profile (the owner
    confirms it like any proposal); DELETE removes the link (the claimant or
    the admin)."""

    permission_classes = [IsAuthenticated, IsTreeMemberAnyRole]

    def post(self, request, tree_id=None, pk=None):
        tree = get_object_or_404(Tree, pk=tree_id)
        cr, _ = services.submit(tree, request.user, [{"action": "claim_person", "target_person": pk}])
        data = ChangeRequestSerializer(
            cr, context={"request": request, "role": tree.role_for(request.user)}
        ).data
        code = status.HTTP_201_CREATED if cr.status == ChangeRequest.STATUS_APPROVED else status.HTTP_202_ACCEPTED
        return Response(data, status=code)

    def delete(self, request, tree_id=None, pk=None):
        tree = get_object_or_404(Tree, pk=tree_id)
        person = get_object_or_404(Person, pk=pk, tree=tree)
        if person.claimed_by_id != request.user.id and not tree.can_review(request.user):
            return Response(
                {"detail": "Only the person who claimed this profile or the admin can unlink it."},
                status=status.HTTP_403_FORBIDDEN,
            )
        person.claimed_by = None
        person.save(update_fields=["claimed_by"])
        return Response(status=status.HTTP_204_NO_CONTENT)
