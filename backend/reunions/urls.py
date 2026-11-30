from django.urls import path

from . import views

urlpatterns = [
    path("trees/<int:tree_id>/reunions/", views.ReunionListView.as_view(), name="reunion-list"),
    path("trees/<int:tree_id>/reunions/<int:pk>/", views.ReunionDetailView.as_view(), name="reunion-detail"),
    path("trees/<int:tree_id>/reunions/<int:pk>/rsvp/", views.RSVPView.as_view(), name="reunion-rsvp"),
]
