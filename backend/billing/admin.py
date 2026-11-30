from django.contrib import admin, messages
from django.utils import timezone

from . import services
from .models import Patungan, Payment, PrintOrder


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("order_id", "tree", "kind", "description", "amount", "status", "provider", "created_at", "paid_at")
    list_filter = ("status", "kind", "provider")
    search_fields = ("order_id", "tree__name", "payer_name", "payer_email")
    readonly_fields = ("order_id", "provider_payload", "created_at", "paid_at", "redirect_url")
    actions = ["confirm_paid"]

    @admin.action(description="Confirm payment received (bank transfer / QRIS)")
    def confirm_paid(self, request, queryset):
        n = 0
        for p in queryset.filter(status=Payment.STATUS_PENDING):
            services.mark_paid(p, {"confirmed_by": request.user.username})
            n += 1
        self.message_user(request, f"Confirmed {n} payment(s); plans and orders updated.", messages.SUCCESS)


@admin.register(Patungan)
class PatunganAdmin(admin.ModelAdmin):
    list_display = ("tree", "product", "target_amount", "status", "created_at", "funded_at")
    list_filter = ("status", "product")
    readonly_fields = ("token",)


@admin.register(PrintOrder)
class PrintOrderAdmin(admin.ModelAdmin):
    list_display = ("id", "tree", "product", "quantity", "amount", "status", "city", "created_at")
    list_filter = ("status", "product")
    search_fields = ("tree__name", "recipient_name", "phone", "tracking_number")
    readonly_fields = ("payment", "unit_price", "discount_pct", "amount", "created_at")
    actions = ["start_production", "mark_shipped"]

    @admin.action(description="Move to production")
    def start_production(self, request, queryset):
        n = queryset.filter(status=PrintOrder.STATUS_PAID).update(status=PrintOrder.STATUS_PRODUCTION)
        self.message_user(request, f"{n} order(s) in production.", messages.SUCCESS)

    @admin.action(description="Mark shipped (add tracking numbers first)")
    def mark_shipped(self, request, queryset):
        n = queryset.filter(
            status__in=[PrintOrder.STATUS_PAID, PrintOrder.STATUS_PRODUCTION]
        ).update(status=PrintOrder.STATUS_SHIPPED, shipped_at=timezone.now())
        self.message_user(request, f"{n} order(s) marked shipped.", messages.SUCCESS)
