from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    JoinPeopleView,
    JoinRequestViewSet,
    MyJoinRequestsView,
    InvitationAcceptView,
    InvitationPreviewView,
    InvitationSummaryView,
    InvitationViewSet,
    TreeViewSet,
)

router = DefaultRouter()
router.register(r"trees", TreeViewSet, basename="tree")

invitation_list = InvitationViewSet.as_view({"get": "list", "post": "create"})
invitation_detail = InvitationViewSet.as_view({"delete": "destroy"})
invitation_revoke = InvitationViewSet.as_view({"post": "revoke"})

urlpatterns = router.urls + [
    path(
        "trees/<int:tree_id>/invitations/",
        invitation_list,
        name="invitation-list",
    ),
    path(
        "trees/<int:tree_id>/invitations/<int:pk>/",
        invitation_detail,
        name="invitation-detail",
    ),
    path(
        "trees/<int:tree_id>/invitations/<int:pk>/revoke/",
        invitation_revoke,
        name="invitation-revoke",
    ),
    # A typed code or a link token; same views.
    path("join/<str:token>/", InvitationPreviewView.as_view(), name="join-preview"),
    path("join/<str:token>/summary/", InvitationSummaryView.as_view(), name="join-summary"),
    path("join/<str:token>/accept/", InvitationAcceptView.as_view(), name="join-accept"),
    path("join/<str:token>/people/", JoinPeopleView.as_view(), name="join-people"),
    path(
        "trees/<int:tree_id>/join-requests/",
        JoinRequestViewSet.as_view({"get": "list"}),
        name="joinrequest-list",
    ),
    path(
        "trees/<int:tree_id>/join-requests/<int:pk>/approve/",
        JoinRequestViewSet.as_view({"post": "approve"}),
        name="joinrequest-approve",
    ),
    path(
        "trees/<int:tree_id>/join-requests/<int:pk>/decline/",
        JoinRequestViewSet.as_view({"post": "decline"}),
        name="joinrequest-decline",
    ),
    path("me/join-requests/", MyJoinRequestsView.as_view(), name="my-join-requests"),
    path("me/join-requests/<int:pk>/withdraw/", MyJoinRequestsView.as_view(), name="my-join-request-withdraw"),
    path("invitations/<str:token>/", InvitationPreviewView.as_view(), name="invitation-preview"),
    path(
        "invitations/<str:token>/accept/",
        InvitationAcceptView.as_view(),
        name="invitation-accept",
    ),
]
