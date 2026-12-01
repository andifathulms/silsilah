from django.urls import path

from .views import ChangeRequestViewSet, ClaimView

cr_list = ChangeRequestViewSet.as_view({"get": "list", "post": "create"})
cr_detail = ChangeRequestViewSet.as_view({"get": "retrieve", "patch": "partial_update"})


def _action(name):
    return ChangeRequestViewSet.as_view({"post": name})


urlpatterns = [
    path("trees/<int:tree_id>/people/<int:pk>/claim/", ClaimView.as_view(), name="person-claim"),
    path("trees/<int:tree_id>/change-requests/", cr_list, name="changerequest-list"),
    path("trees/<int:tree_id>/change-requests/<int:pk>/", cr_detail, name="changerequest-detail"),
] + [
    path(
        f"trees/<int:tree_id>/change-requests/<int:pk>/{name}/",
        _action(name),
        name=f"changerequest-{name}",
    )
    for name in ("approve", "reject", "withdraw", "revert", "comments")
] + [
    path(
        "trees/<int:tree_id>/change-requests/<int:pk>/keep-alternative/",
        ChangeRequestViewSet.as_view({"post": "keep_alternative"}),
        name="changerequest-keep-alternative",
    ),
]
