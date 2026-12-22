from django.urls import path

from . import views as v
from .client_errors import ClientErrorView

urlpatterns = [
    path("client-errors/", ClientErrorView.as_view()),
    path("staff/overview/", v.OverviewView.as_view()),
    path("staff/badges/", v.BadgesView.as_view()),
    path("staff/users/", v.UserListView.as_view()),
    path("staff/users/<int:pk>/", v.UserDetailView.as_view()),
    path("staff/trees/", v.TreeListView.as_view()),
    path("staff/trees/<int:pk>/", v.TreeDetailView.as_view()),
    path("staff/trees/<int:pk>/support/", v.SupportOpenView.as_view()),
    path("staff/trees/<int:pk>/support/view/", v.SupportTreeView.as_view()),
    path("staff/trees/<int:pk>/support/end/", v.SupportEndView.as_view()),
    path("staff/payments/", v.PaymentListView.as_view()),
    path("staff/payments/<int:pk>/", v.PaymentActionView.as_view()),
    path("staff/prints/", v.PrintListView.as_view()),
    path("staff/prints/<int:pk>/", v.PrintActionView.as_view()),
    path("staff/plans/", v.PlansView.as_view()),
    path("staff/plans/remind/", v.PlanRemindView.as_view()),
    path("staff/plans/grant/", v.PlanGrantView.as_view()),
    path("staff/system/", v.SystemView.as_view()),
    path("staff/log/", v.AuditLogView.as_view()),
]
