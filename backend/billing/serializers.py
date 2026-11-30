from rest_framework import serializers

from .models import Patungan, Payment, PrintOrder
from .plans import MIN_CONTRIBUTION, PRODUCTS


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "order_id", "kind", "product", "description", "amount", "status",
            "provider", "payer_name", "created_at", "paid_at",
        ]


class PatunganSerializer(serializers.ModelSerializer):
    raised = serializers.IntegerField(read_only=True)
    product_name = serializers.SerializerMethodField()
    contributors = serializers.SerializerMethodField()
    tree_name = serializers.CharField(source="tree.name", read_only=True)

    class Meta:
        model = Patungan
        fields = [
            "token", "tree", "tree_name", "product", "product_name", "target_amount",
            "raised", "status", "message", "contributors", "created_at", "funded_at",
        ]
        read_only_fields = fields

    def get_product_name(self, obj):
        p = PRODUCTS.get(obj.product)
        return p.name if p else obj.product

    def get_contributors(self, obj):
        # Names and amounts only — no emails on the public page.
        return [
            {"name": c.payer_name or "Anonim", "amount": c.amount, "paid_at": c.paid_at}
            for c in obj.contributions.filter(status=Payment.STATUS_PAID).order_by("paid_at")
        ]


class CheckoutSerializer(serializers.Serializer):
    product = serializers.CharField()


class PatunganCreateSerializer(serializers.Serializer):
    product = serializers.CharField()
    message = serializers.CharField(max_length=300, required=False, allow_blank=True)


class ContributionSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    email = serializers.EmailField(required=False, allow_blank=True)
    amount = serializers.IntegerField(min_value=MIN_CONTRIBUTION)


class PrintOrderSerializer(serializers.ModelSerializer):
    product_name = serializers.SerializerMethodField()
    payment_status = serializers.CharField(source="payment.status", read_only=True, default=None)
    order_id = serializers.CharField(source="payment.order_id", read_only=True, default=None)

    class Meta:
        model = PrintOrder
        fields = [
            "id", "product", "product_name", "quantity", "unit_price", "discount_pct", "amount",
            "recipient_name", "phone", "address", "city", "postal_code", "notes",
            "status", "tracking_number", "payment_status", "order_id", "created_at", "shipped_at",
        ]
        read_only_fields = [
            "id", "unit_price", "discount_pct", "amount", "status", "tracking_number",
            "payment_status", "order_id", "created_at", "shipped_at",
        ]

    def get_product_name(self, obj):
        p = PRODUCTS.get(obj.product)
        return p.name if p else obj.product
