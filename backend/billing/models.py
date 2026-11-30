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
