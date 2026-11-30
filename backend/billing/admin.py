from django.contrib import admin, messages

from . import services
from .models import Patungan, Payment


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
