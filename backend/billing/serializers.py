from rest_framework import serializers
from rest_framework.exceptions import ErrorDetail

from .models import Patungan, Payment, PrintOrder
from .plans import PRODUCTS


ANON = "Tanpa nama"
# The poster studio's query keys (lib/poster.ts PosterQuery): the only keys a print order's options may hold.
POSTER_OPTION_KEYS = {"isi", "dari", "gen", "ukuran", "arah", "judul", "sub", "tahun", "foto", "panggilan", "qr"}


def payer_label(payment):
    """The contributor's name as the family sees it: "Tanpa nama" when they asked for it or gave none."""
    return ANON if payment.payer_anonymous or not payment.payer_name else payment.payer_name


class PaymentSerializer(serializers.ModelSerializer):
    payer_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            "order_id", "kind", "product", "description", "amount", "status",
            "provider", "payer_name", "created_at", "paid_at",
        ]

    def get_payer_name(self, obj):
        return payer_label(obj)


class PatunganSerializer(serializers.ModelSerializer):
    raised = serializers.IntegerField(read_only=True)
    product_name = serializers.SerializerMethodField()
    contributors = serializers.SerializerMethodField()
    tree_name = serializers.CharField(source="tree.name", read_only=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Patungan
        fields = [
            "token", "tree", "tree_name", "product", "product_name", "target_amount",
            "raised", "status", "message", "contributors", "created_at", "funded_at", "created_by_name",
        ]
        read_only_fields = fields

    def get_product_name(self, obj):
        p = PRODUCTS.get(obj.product)
        return p.name if p else obj.product

    def get_contributors(self, obj):
        # Names and amounts only — no emails on the public page.
        return [
            {"name": payer_label(c), "amount": c.amount, "paid_at": c.paid_at}
            for c in obj.contributions.filter(status=Payment.STATUS_PAID).order_by("paid_at")
        ]


    def get_created_by_name(self, obj):
        """The owner's first name on the public page; nothing else of the account."""
        return obj.created_by.first_name.strip() if obj.created_by else ""


class CheckoutSerializer(serializers.Serializer):
    product = serializers.CharField()


class PatunganCreateSerializer(serializers.Serializer):
    product = serializers.CharField()
    message = serializers.CharField(max_length=300, required=False, allow_blank=True)


class ContributionSerializer(serializers.Serializer):
    anonymous = serializers.BooleanField(default=False)
    name = serializers.CharField(max_length=120, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    # The minimum is checked by the view: the last contribution may be smaller (it equals what is left).
    amount = serializers.IntegerField(min_value=1)

    def validate(self, attrs):
        if not attrs.get("anonymous") and not (attrs.get("name") or "").strip():
            raise serializers.ValidationError({"name": ErrorDetail("Wajib diisi.", code="required")})
        return attrs


class PrintOrderSerializer(serializers.ModelSerializer):
    product_name = serializers.SerializerMethodField()
    payment_status = serializers.CharField(source="payment.status", read_only=True, default=None)
    order_id = serializers.CharField(source="payment.order_id", read_only=True, default=None)

    class Meta:
        model = PrintOrder
        fields = [
            "id", "product", "product_name", "quantity", "unit_price", "discount_pct", "amount",
            "recipient_name", "phone", "address", "city", "postal_code", "notes",
            "province", "district", "village", "options",
            "status", "tracking_number", "payment_status", "order_id", "created_at", "shipped_at",
        ]
        read_only_fields = [
            "id", "unit_price", "discount_pct", "amount", "status", "tracking_number",
            "payment_status", "order_id", "created_at", "shipped_at",
        ]

    def get_product_name(self, obj):
        p = PRODUCTS.get(obj.product)
        return p.name if p else obj.product

    def validate_options(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Must be an object.")
        unknown = sorted(set(value) - POSTER_OPTION_KEYS)
        if unknown:
            raise serializers.ValidationError(f"Unknown keys: {', '.join(unknown)}.")
        for key, v in value.items():
            if not isinstance(v, str) or len(v) > 80:
                raise serializers.ValidationError(f"{key}: a text of at most 80 characters.")
        return value
