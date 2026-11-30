"""Payment providers.

- "manual": bank transfer / QRIS confirmed by an admin (Django admin action
  "Mark as paid"). Always available and safe for production. In DEBUG the
  checkout page can also simulate success/failure for development.
- "midtrans": Midtrans Snap (QRIS, GoPay, OVO, DANA, virtual accounts,
  cards). Enabled when MIDTRANS_SERVER_KEY is set.

Payments are taken on the web, not through app stores, to avoid store fees.
"""
import base64
import hashlib
import hmac
import json
import urllib.error
import urllib.request

from django.conf import settings


class ProviderError(Exception):
    pass


class ManualProvider:
    code = "manual"

    def create_checkout(self, payment, return_url):
        return f"{settings.FRONTEND_URL}/checkout/{payment.order_id}"

    def can_simulate(self):
        return bool(settings.DEBUG)


class MidtransProvider:
    code = "midtrans"

    def __init__(self):
        self.server_key = settings.MIDTRANS_SERVER_KEY
        self.base = (
            "https://app.midtrans.com"
            if settings.MIDTRANS_IS_PRODUCTION
            else "https://app.sandbox.midtrans.com"
        )

    def can_simulate(self):
        return False

    def _auth(self):
        return "Basic " + base64.b64encode(f"{self.server_key}:".encode()).decode()

    def create_checkout(self, payment, return_url):
        body = {
            "transaction_details": {"order_id": payment.order_id, "gross_amount": payment.amount},
            "item_details": [
                {
                    "id": payment.product[:50],
                    "price": payment.amount,
                    "quantity": 1,
                    "name": payment.description[:50],
                }
            ],
            "customer_details": {
                "first_name": (payment.payer_name or "Silsilah")[:50],
                "email": payment.payer_email or None,
            },
            "callbacks": {"finish": return_url},
        }
        req = urllib.request.Request(
            f"{self.base}/snap/v1/transactions",
            data=json.dumps(body).encode(),
            headers={
                "Authorization": self._auth(),
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode())
        except urllib.error.HTTPError as e:
            raise ProviderError(f"Midtrans error {e.code}: {e.read().decode()[:300]}")
        except urllib.error.URLError as e:
            raise ProviderError(f"Midtrans unreachable: {e.reason}")
        payment.provider_payload = {"snap_token": data.get("token")}
        return data["redirect_url"]

    def verify_signature(self, data):
        """signature_key = SHA512(order_id + status_code + gross_amount + server_key)."""
        raw = f"{data.get('order_id', '')}{data.get('status_code', '')}{data.get('gross_amount', '')}{self.server_key}"
        expected = hashlib.sha512(raw.encode()).hexdigest()
        return hmac.compare_digest(expected, str(data.get("signature_key", "")))

    @staticmethod
    def outcome(data):
        """Map a Midtrans notification to paid | failed | expired | pending."""
        status = data.get("transaction_status")
        if status == "capture":
            return "paid" if data.get("fraud_status", "accept") == "accept" else "failed"
        if status == "settlement":
            return "paid"
        if status in ("deny", "cancel", "failure"):
            return "failed"
        if status == "expire":
            return "expired"
        return "pending"


def get_provider():
    if getattr(settings, "MIDTRANS_SERVER_KEY", ""):
        return MidtransProvider()
    return ManualProvider()
