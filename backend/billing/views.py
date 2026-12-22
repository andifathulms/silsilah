from django.conf import settings
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import ErrorDetail, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from trees.models import Tree, TreeMembership

from . import services
from .entitlements import effective_plan, usage
from .models import Patungan, Payment, PrintOrder
from .plans import MIN_CONTRIBUTION, PRODUCTS, catalog
from .providers import MidtransProvider, ProviderError, get_provider
from .serializers import (
    CheckoutSerializer,
    ContributionSerializer,
    PatunganCreateSerializer,
    PatunganSerializer,
    PaymentSerializer,
    PrintOrderSerializer,
)


def _tree_for(request, tree_id, owner=False):
    tree = get_object_or_404(Tree, pk=tree_id)
    role = tree.role_for(request.user)
    if role is None:
        raise PermissionDenied("You are not a member of this tree.")
    if owner and role != TreeMembership.ROLE_OWNER:
        raise PermissionDenied("Only the tree owner can manage billing.")
    return tree, role


def _return_url(tree_id):
    return f"{settings.FRONTEND_URL}/trees/{tree_id}/billing"


def _provider_error(e):
    return Response({"detail": str(e)}, status=status.HTTP_502_BAD_GATEWAY)


class CatalogView(APIView):
    """Public prices and plan entitlements (pricing page, billing screen)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        data = catalog()
        data["warisan_left"] = max(0, data["warisan_cap"] - services.warisan_sold())
        data["contact_whatsapp"] = settings.PAYMENT_WHATSAPP
        return Response(data)


class TreeBillingView(APIView):
    """Plan, usage and (for the owner) payment history of one tree."""

    permission_classes = [IsAuthenticated]

    def get(self, request, tree_id):
        tree, role = _tree_for(request, tree_id)
        plan = effective_plan(tree)
        data = {
            "plan": {"code": plan.code, "name": plan.name, "family": plan.family},
            "plan_expires_at": tree.plan_expires_at if plan.code != "gratis" else None,
            "entitlements": plan.entitlements(),
            "usage": usage(tree),
            "is_owner": role == TreeMembership.ROLE_OWNER,
            # Anyone holding the link may chip in, so every member gets it; the list with amounts stays the owner's.
            "open_patungan": (
                tree.patungan.filter(status=Patungan.STATUS_OPEN)
                .order_by("-created_at")
                .values_list("token", flat=True)
                .first()
            ),
        }
        if role == TreeMembership.ROLE_OWNER:
            data["payments"] = PaymentSerializer(
                tree.payments.exclude(Q(kind=Payment.KIND_CONTRIBUTION) & ~Q(status=Payment.STATUS_PAID))[:50],
                many=True,
            ).data
            data["patungan"] = PatunganSerializer(
                tree.patungan.filter(status=Patungan.STATUS_OPEN), many=True
            ).data
        return Response(data)


class CheckoutView(APIView):
    """Owner buys a plan for the tree; returns where to send the browser."""

    permission_classes = [IsAuthenticated]

    def post(self, request, tree_id):
        tree, _ = _tree_for(request, tree_id, owner=True)
        ser = CheckoutSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        product = services.validate_plan_purchase(tree, ser.validated_data["product"])
        payment = Payment(
            tree=tree,
            kind=Payment.KIND_PLAN,
            product=product.code,
            description=f"{product.name} — {tree.name}"[:200],
            amount=product.price,
            payer_name=request.user.get_full_name() or request.user.username,
            payer_email=request.user.email,
            created_by=request.user,
        )
        try:
            services.start_checkout(payment, _return_url(tree.id))
        except ProviderError as e:
            return _provider_error(e)
        return Response(
            {"order_id": payment.order_id, "redirect_url": payment.redirect_url},
            status=status.HTTP_201_CREATED,
        )


class PatunganCreateView(APIView):
    """Owner opens a split-payment link for a plan."""

    permission_classes = [IsAuthenticated]

    def post(self, request, tree_id):
        tree, _ = _tree_for(request, tree_id, owner=True)
        ser = PatunganCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        product = services.validate_plan_purchase(tree, ser.validated_data["product"])
        pat = Patungan.objects.create(
            tree=tree,
            product=product.code,
            target_amount=product.price,
            message=ser.validated_data.get("message", ""),
            created_by=request.user,
        )
        return Response(PatunganSerializer(pat).data, status=status.HTTP_201_CREATED)


class PatunganCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, token):
        pat = get_object_or_404(Patungan, token=token)
        _tree_for(request, pat.tree_id, owner=True)
        if pat.status == Patungan.STATUS_OPEN:
            pat.status = Patungan.STATUS_CANCELLED
            pat.save(update_fields=["status"])
        return Response(PatunganSerializer(pat).data)


class PatunganPublicView(APIView):
    """Anyone with the link can see progress and chip in — relatives don't
    need an account to contribute."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, token):
        pat = get_object_or_404(Patungan, token=token)
        return Response(PatunganSerializer(pat).data)


class PatunganContributeView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, token):
        pat = get_object_or_404(Patungan, token=token)
        if pat.status != Patungan.STATUS_OPEN:
            raise ValidationError({"detail": "This patungan is no longer open."})
        ser = ContributionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        remaining = max(0, pat.target_amount - pat.raised)
        amount = ser.validated_data["amount"]
        # The last contribution may be below the minimum: it closes the patungan.
        if amount < MIN_CONTRIBUTION and amount != remaining:
            raise ValidationError(
                {"amount": [ErrorDetail(f"Minimal Rp {MIN_CONTRIBUTION:,}".replace(",", "."), code="min_value")]}
            )
        amount = min(amount, remaining)
        if amount <= 0:
            raise ValidationError({"detail": "The target has already been reached."})
        product = PRODUCTS[pat.product]
        payment = Payment(
            tree=pat.tree,
            kind=Payment.KIND_CONTRIBUTION,
            product=pat.product,
            description=f"Patungan {product.name} — {pat.tree.name}"[:200],
            amount=amount,
            patungan=pat,
            payer_name=(ser.validated_data.get("name") or "").strip(),
            payer_anonymous=ser.validated_data["anonymous"],
            payer_email=ser.validated_data.get("email", ""),
        )
        try:
            services.start_checkout(payment, f"{settings.FRONTEND_URL}/pay/{pat.token}")
        except ProviderError as e:
            return _provider_error(e)
        return Response(
            {"order_id": payment.order_id, "redirect_url": payment.redirect_url},
            status=status.HTTP_201_CREATED,
        )


class PaymentStatusView(APIView):
    """Public status of one checkout (the order id is unguessable)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, order_id):
        p = get_object_or_404(Payment, order_id=order_id)
        if p.kind == Payment.KIND_CONTRIBUTION and p.patungan_id:
            back = f"/pay/{p.patungan.token}"
        elif p.kind == Payment.KIND_PRINT:
            back = f"/trees/{p.tree_id}/print?ordered=1"
        else:
            back = f"/trees/{p.tree_id}/billing"
        provider = get_provider()
        return Response(
            {
                **PaymentSerializer(p).data,
                "tree_name": p.tree.name,
                "return_path": back,
                "can_simulate": p.provider == "manual" and provider.can_simulate(),
                "bank_transfer": settings.BANK_TRANSFER_INSTRUCTIONS if p.provider == "manual" else "",
                "manual": _manual_details(p),
            }
        )


def _manual_details(payment):
    """Where to send a manual transfer (the checkout page's copy rows); empty strings for other providers."""
    manual = payment.provider == "manual"
    values = {
        "bank": settings.BANK_NAME,
        "account_number": settings.BANK_ACCOUNT_NUMBER,
        "holder": settings.BANK_ACCOUNT_HOLDER,
        "qris_url": settings.QRIS_IMAGE_URL,
        "whatsapp": settings.PAYMENT_WHATSAPP,
    }
    return {k: (v if manual else "") for k, v in values.items()}


class PaymentSimulateView(APIView):
    """DEBUG-only: complete a manual checkout to exercise the full flow."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, order_id):
        if not settings.DEBUG:
            return Response(status=status.HTTP_404_NOT_FOUND)
        p = get_object_or_404(Payment, order_id=order_id, provider="manual")
        if request.data.get("result") == "failed":
            services.mark_failed(p)
        else:
            services.mark_paid(p, {"simulated": True})
        p.refresh_from_db()
        return Response(PaymentSerializer(p).data)


class MidtransWebhookView(APIView):
    """Midtrans HTTP notification. Verified by signature; amount re-checked."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        provider = get_provider()
        if not isinstance(provider, MidtransProvider):
            return Response(status=status.HTTP_404_NOT_FOUND)
        data = request.data
        if not provider.verify_signature(data):
            return Response({"detail": "invalid signature"}, status=status.HTTP_403_FORBIDDEN)
        p = Payment.objects.filter(order_id=data.get("order_id")).first()
        if not p:
            return Response({"detail": "unknown order"}, status=status.HTTP_404_NOT_FOUND)
        try:
            gross = int(float(data.get("gross_amount", 0)))
        except (TypeError, ValueError):
            gross = -1
        if gross != p.amount:
            return Response({"detail": "amount mismatch"}, status=status.HTTP_400_BAD_REQUEST)
        outcome = provider.outcome(data)
        payload = {k: data.get(k) for k in ("transaction_status", "payment_type", "transaction_id", "fraud_status")}
        if outcome == "paid":
            services.mark_paid(p, payload)
        elif outcome in ("failed", "expired"):
            services.mark_failed(
                p, Payment.STATUS_EXPIRED if outcome == "expired" else Payment.STATUS_FAILED, payload
            )
        return Response({"ok": True})


class PrintOrderView(APIView):
    """List (members) and place (owner/editor) print orders for a tree.
    GET ?quote=product&quantity=n returns a price quote without ordering."""

    permission_classes = [IsAuthenticated]

    def get(self, request, tree_id):
        tree, _ = _tree_for(request, tree_id)
        product = request.query_params.get("quote")
        if product:
            try:
                qty = int(request.query_params.get("quantity", 1))
            except ValueError:
                raise ValidationError({"quantity": "Must be a number."})
            q = services.quote_print(tree, product, qty)
            return Response({k: v for k, v in q.items() if k != "product"})
        return Response(PrintOrderSerializer(tree.print_orders.all()[:50], many=True).data)

    def post(self, request, tree_id):
        tree, role = _tree_for(request, tree_id)
        if role not in (TreeMembership.ROLE_OWNER, TreeMembership.ROLE_EDITOR):
            raise PermissionDenied("Only owners and editors can order prints.")
        ser = PrintOrderSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        q = services.quote_print(tree, ser.validated_data["product"], ser.validated_data.get("quantity", 1))
        product = q["product"]
        payment = Payment(
            tree=tree,
            kind=Payment.KIND_PRINT,
            product=product.code,
            description=f"{ser.validated_data.get('quantity', 1)}× {product.name} — {tree.name}"[:200],
            amount=q["amount"],
            payer_name=ser.validated_data["recipient_name"],
            payer_email=request.user.email,
            created_by=request.user,
        )
        try:
            services.start_checkout(payment, f"{settings.FRONTEND_URL}/trees/{tree.id}/print?ordered=1")
        except ProviderError as e:
            return _provider_error(e)
        order = ser.save(
            tree=tree,
            payment=payment,
            unit_price=q["unit_price"],
            discount_pct=q["discount_pct"],
            amount=q["amount"],
            created_by=request.user,
        )
        return Response(
            {**PrintOrderSerializer(order).data, "redirect_url": payment.redirect_url},
            status=status.HTTP_201_CREATED,
        )
