from django.urls import path

from . import views

urlpatterns = [
    path("billing/catalog/", views.CatalogView.as_view(), name="billing-catalog"),
    path("billing/webhooks/midtrans/", views.MidtransWebhookView.as_view(), name="midtrans-webhook"),
    path("trees/<int:tree_id>/billing/", views.TreeBillingView.as_view(), name="tree-billing"),
    path("trees/<int:tree_id>/billing/checkout/", views.CheckoutView.as_view(), name="tree-checkout"),
    path("trees/<int:tree_id>/billing/patungan/", views.PatunganCreateView.as_view(), name="patungan-create"),
    path("trees/<int:tree_id>/print-orders/", views.PrintOrderView.as_view(), name="print-orders"),
    path("patungan/<str:token>/", views.PatunganPublicView.as_view(), name="patungan-public"),
    path("patungan/<str:token>/contribute/", views.PatunganContributeView.as_view(), name="patungan-contribute"),
    path("patungan/<str:token>/cancel/", views.PatunganCancelView.as_view(), name="patungan-cancel"),
    path("payments/<str:order_id>/", views.PaymentStatusView.as_view(), name="payment-status"),
    path("payments/<str:order_id>/simulate/", views.PaymentSimulateView.as_view(), name="payment-simulate"),
]
