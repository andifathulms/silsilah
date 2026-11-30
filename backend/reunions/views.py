from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from billing.entitlements import require_feature
from trees.models import Tree, TreeMembership

from .models import RSVP, Reunion
from .serializers import ReunionSerializer, RSVPSerializer

EDITOR_ROLES = (TreeMembership.ROLE_OWNER, TreeMembership.ROLE_EDITOR)


def _member(request, tree_id):
    tree = get_object_or_404(Tree, pk=tree_id)
    role = tree.role_for(request.user)
    if role is None:
        raise PermissionDenied("You are not a member of this tree.")
    return tree, role


class ReunionListView(APIView):
    """Members see reunions (upcoming first, then past); owners/editors on a
    Paguyuban plan create them."""

    permission_classes = [IsAuthenticated]

    def get(self, request, tree_id):
        tree, _ = _member(request, tree_id)
        now = timezone.now()
        upcoming = list(tree.reunions.filter(starts_at__gte=now).order_by("starts_at"))
        past = list(tree.reunions.filter(starts_at__lt=now).order_by("-starts_at")[:10])
        ctx = {"request": request}
        return Response(
            {
                "upcoming": ReunionSerializer(upcoming, many=True, context=ctx).data,
                "past": ReunionSerializer(past, many=True, context=ctx).data,
            }
        )

    def post(self, request, tree_id):
        tree, role = _member(request, tree_id)
        if role not in EDITOR_ROLES:
            raise PermissionDenied("Only owners and editors can plan reunions.")
        require_feature(tree, "reunions")
        ser = ReunionSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        ser.save(tree=tree, created_by=request.user)
        return Response(ser.data, status=status.HTTP_201_CREATED)


class ReunionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get(self, request, tree_id, pk, edit=False):
        tree, role = _member(request, tree_id)
        if edit and role not in EDITOR_ROLES:
            raise PermissionDenied("Only owners and editors can change reunions.")
        return get_object_or_404(Reunion, pk=pk, tree=tree)

    def patch(self, request, tree_id, pk):
        reunion = self._get(request, tree_id, pk, edit=True)
        ser = ReunionSerializer(reunion, data=request.data, partial=True, context={"request": request})
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)

    def delete(self, request, tree_id, pk):
        self._get(request, tree_id, pk, edit=True).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RSVPView(APIView):
    """Any member — viewers included — can RSVP for themselves."""

    permission_classes = [IsAuthenticated]

    def post(self, request, tree_id, pk):
        tree, _ = _member(request, tree_id)
        reunion = get_object_or_404(Reunion, pk=pk, tree=tree)
        ser = RSVPSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        RSVP.objects.update_or_create(
            reunion=reunion,
            user=request.user,
            defaults={
                "status": data["status"],
                "guests": data["guests"] if data["status"] == RSVP.YES else 0,
                "note": data.get("note", ""),
            },
        )
        return Response(ReunionSerializer(reunion, context={"request": request}).data)
