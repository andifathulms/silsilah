"""Billing state changes. The only code allowed to change a tree's plan."""
from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .entitlements import effective_plan
from .models import Patungan, Payment
from .plans import PRODUCTS, WARISAN_CAP, get_plan
from .providers import get_provider


def warisan_sold():
    # Contributions carry the product code too, so count only direct plan
    # purchases plus fully funded patungan.
    return Payment.objects.filter(
        kind=Payment.KIND_PLAN, product="warisan", status=Payment.STATUS_PAID
    ).count() + Patungan.objects.filter(
        product="warisan", status=Patungan.STATUS_FUNDED
    ).count()


def validate_plan_purchase(tree, product_code):
    product = PRODUCTS.get(product_code)
    if not product or product.kind != "plan" or not product.available:
        raise ValidationError({"product": "Unknown plan product."})
    current = effective_plan(tree)
    if current.code == "warisan" and product.plan in ("keluarga", "warisan"):
        raise ValidationError({"product": "This tree already has Warisan (lifetime)."})
    if product.plan == "warisan" and warisan_sold() >= WARISAN_CAP:
        raise ValidationError({"product": "The Warisan lifetime offer is sold out."})
    return product


def activate_plan(tree, product_code):
    """Apply a paid plan product to a tree. Buying the same plan again extends
    it from the current expiry; switching plans starts a fresh period."""
    product = PRODUCTS[product_code]
    now = timezone.now()
    if product.days is None:
        tree.plan = product.plan
        tree.plan_expires_at = None
    else:
        same = tree.plan == product.plan and tree.plan_expires_at and tree.plan_expires_at > now
        start = tree.plan_expires_at if same else now
        tree.plan = product.plan
        tree.plan_expires_at = start + timedelta(days=product.days)
    tree.save(update_fields=["plan", "plan_expires_at"])


@transaction.atomic
def grant_plan(tree, product_code, by, reason):
    """Give a tree a plan without payment (partners, testers, making good on
    a problem). Recorded as a zero-rupiah "gift" payment, so the plan's
    history and the Warisan count stay true; revenue sums ignore it."""
    product = validate_plan_purchase(tree, product_code)
    payment = Payment.objects.create(
        tree=tree,
        kind=Payment.KIND_PLAN,
        product=product.code,
        description=f"{product.name} (hadiah: {reason})"[:200],
        amount=0,
        status=Payment.STATUS_PAID,
        provider="gift",
        created_by=by,
        paid_at=timezone.now(),
    )
    activate_plan(tree, product.code)
    return payment


def start_checkout(payment, return_url):
    provider = get_provider()
    payment.provider = provider.code
    payment.save()
    payment.redirect_url = provider.create_checkout(payment, return_url)
    payment.save(update_fields=["redirect_url", "provider_payload"])
    return payment


@transaction.atomic
def mark_paid(payment, payload=None):
    """Idempotent: a duplicate webhook for a paid payment is a no-op."""
    payment = Payment.objects.select_for_update().get(pk=payment.pk)
    if payment.status == Payment.STATUS_PAID:
        return payment
    payment.status = Payment.STATUS_PAID
    payment.paid_at = timezone.now()
    if payload:
        payment.provider_payload = {**payment.provider_payload, "notification": payload}
    payment.save()

    if payment.kind == Payment.KIND_PLAN:
        activate_plan(payment.tree, payment.product)
    elif payment.kind == Payment.KIND_CONTRIBUTION and payment.patungan_id:
        pat = Patungan.objects.select_for_update().get(pk=payment.patungan_id)
        if pat.status == Patungan.STATUS_OPEN and pat.raised >= pat.target_amount:
            pat.status = Patungan.STATUS_FUNDED
            pat.funded_at = timezone.now()
            pat.save(update_fields=["status", "funded_at"])
            activate_plan(pat.tree, pat.product)
    elif payment.kind == Payment.KIND_PRINT:
        for order in payment.print_orders.all():
            order.mark_paid()
    return payment


@transaction.atomic
def mark_failed(payment, status=Payment.STATUS_FAILED, payload=None):
    payment = Payment.objects.select_for_update().get(pk=payment.pk)
    if payment.status != Payment.STATUS_PENDING:
        return payment
    payment.status = status
    if payload:
        payment.provider_payload = {**payment.provider_payload, "notification": payload}
    payment.save()
    return payment


def plan_name(product_code):
    p = PRODUCTS.get(product_code)
    return get_plan(p.plan).name if p and p.plan else ""


def quote_print(tree, product_code, quantity):
    """Price a print order: the larger of the bulk discount (books) and the
    plan's print discount (Paguyuban) applies — they don't stack."""
    product = PRODUCTS.get(product_code)
    if not product or product.kind != "print" or not product.available:
        raise ValidationError({"product": "Unknown print product."})
    if quantity < 1 or quantity > 500:
        raise ValidationError({"quantity": "Order between 1 and 500 copies."})
    bulk = product.bulk_discount_pct if product.bulk_min and quantity >= product.bulk_min else 0
    discount = max(bulk, effective_plan(tree).print_discount_pct)
    unit = product.price
    amount = round(unit * quantity * (100 - discount) / 100)
    return {"product": product, "unit_price": unit, "discount_pct": discount, "amount": amount}
