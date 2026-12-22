import uuid

from django.contrib.auth.models import User
from django.db import models

from trees.models import Tree


def _order_id():
    return f"SIL-{uuid.uuid4().hex[:16].upper()}"


def _token():
    return uuid.uuid4().hex


class Patungan(models.Model):
    """A shared "chip in" link for a tree's plan: relatives contribute any
    amount until the target is reached, then the plan activates.

    Contributions are ordinary Payments pointing back here.
    """

    STATUS_OPEN = "open"
    STATUS_FUNDED = "funded"
    STATUS_CANCELLED = "cancelled"
    STATUS_CHOICES = [
        (STATUS_OPEN, "Open"),
        (STATUS_FUNDED, "Funded"),
        (STATUS_CANCELLED, "Cancelled"),
    ]

    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="patungan")
    product = models.CharField(max_length=40)
    target_amount = models.PositiveIntegerField()
    token = models.CharField(max_length=32, unique=True, default=_token)
    message = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default=STATUS_OPEN)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)
    funded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "patungan"

    def __str__(self):
        return f"Patungan {self.product} for {self.tree}"

    @property
    def raised(self):
        return (
            self.contributions.filter(status=Payment.STATUS_PAID).aggregate(
                s=models.Sum("amount")
            )["s"]
            or 0
        )


class Payment(models.Model):
    """One checkout: a plan purchase, a patungan contribution or a print order.

    Status only moves forward through billing.services.mark_paid/mark_failed,
    which are idempotent — webhooks may arrive more than once.
    """

    KIND_PLAN = "plan"
    KIND_CONTRIBUTION = "contribution"
    KIND_PRINT = "print"
    KIND_CHOICES = [
        (KIND_PLAN, "Plan"),
        (KIND_CONTRIBUTION, "Patungan contribution"),
        (KIND_PRINT, "Print order"),
    ]

    STATUS_PENDING = "pending"
    STATUS_PAID = "paid"
    STATUS_FAILED = "failed"
    STATUS_EXPIRED = "expired"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_PAID, "Paid"),
        (STATUS_FAILED, "Failed"),
        (STATUS_EXPIRED, "Expired"),
    ]

    order_id = models.CharField(max_length=40, unique=True, default=_order_id)
    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="payments")
    kind = models.CharField(max_length=16, choices=KIND_CHOICES)
    product = models.CharField(max_length=40)
    description = models.CharField(max_length=200)
    amount = models.PositiveIntegerField()  # IDR, whole rupiah
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_PENDING)
    provider = models.CharField(max_length=20)
    redirect_url = models.URLField(max_length=500, blank=True)
    patungan = models.ForeignKey(
        Patungan, on_delete=models.CASCADE, null=True, blank=True, related_name="contributions"
    )
    payer_name = models.CharField(max_length=120, blank=True)
    # The contributor asked to be listed as "Tanpa nama"; staff still see the name to reconcile transfers.
    payer_anonymous = models.BooleanField(default=False)
    payer_email = models.EmailField(blank=True)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="payments"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    provider_payload = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order_id} · {self.description} · {self.status}"


class PrintOrder(models.Model):
    """A printed keepsake (poster or family book), fulfilled by a print
    partner. Paid through a regular Payment; production and shipping are
    tracked here from Django admin."""

    STATUS_AWAITING = "awaiting_payment"
    STATUS_PAID = "paid"
    STATUS_PRODUCTION = "in_production"
    STATUS_SHIPPED = "shipped"
    STATUS_CANCELLED = "cancelled"
    STATUS_CHOICES = [
        (STATUS_AWAITING, "Awaiting payment"),
        (STATUS_PAID, "Paid — to produce"),
        (STATUS_PRODUCTION, "In production"),
        (STATUS_SHIPPED, "Shipped"),
        (STATUS_CANCELLED, "Cancelled"),
    ]

    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="print_orders")
    payment = models.ForeignKey(
        Payment, on_delete=models.SET_NULL, null=True, blank=True, related_name="print_orders"
    )
    product = models.CharField(max_length=40)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.PositiveIntegerField()
    discount_pct = models.PositiveSmallIntegerField(default=0)
    amount = models.PositiveIntegerField()
    recipient_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30)
    address = models.TextField()
    city = models.CharField(max_length=80)
    postal_code = models.CharField(max_length=10, blank=True)
    province = models.CharField(max_length=60, blank=True)
    district = models.CharField(max_length=80, blank=True)  # kecamatan
    village = models.CharField(max_length=80, blank=True)  # kelurahan / desa
    # The poster studio's choices (lib/poster.ts PosterQuery), so the print shop can redraw it.
    options = models.JSONField(default=dict, blank=True)
    notes = models.CharField(max_length=500, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_AWAITING)
    tracking_number = models.CharField(max_length=80, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)
    shipped_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.quantity}× {self.product} for {self.tree}"

    def mark_paid(self):
        if self.status == self.STATUS_AWAITING:
            self.status = self.STATUS_PAID
            self.save(update_fields=["status"])
