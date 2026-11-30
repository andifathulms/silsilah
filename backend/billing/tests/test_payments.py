import hashlib
from datetime import timedelta

from django.contrib.auth.models import User
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from billing.models import Patungan, Payment
from trees.models import Tree, TreeMembership

SERVER_KEY = "SB-Mid-server-TEST"


def make_tree(owner):
    tree = Tree.objects.create(name="Keluarga Uji", owner=owner)
    TreeMembership.objects.create(tree=tree, user=owner, role=TreeMembership.ROLE_OWNER)
    return tree


def signed(order_id, status_code, gross, **extra):
    sig = hashlib.sha512(f"{order_id}{status_code}{gross}{SERVER_KEY}".encode()).hexdigest()
    return {"order_id": order_id, "status_code": status_code, "gross_amount": gross,
            "signature_key": sig, **extra}


@override_settings(DEBUG=True, MIDTRANS_SERVER_KEY="")
class ManualCheckoutTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = make_tree(self.owner)
        self.client.force_authenticate(self.owner)

    def checkout(self, product):
        return self.client.post(f"/api/trees/{self.tree.id}/billing/checkout/", {"product": product})

    def test_checkout_then_simulated_payment_activates_plan(self):
        res = self.checkout("keluarga_year")
        self.assertEqual(res.status_code, 201)
        self.assertIn("/checkout/", res.data["redirect_url"])
        order = res.data["order_id"]
        status = self.client.get(f"/api/payments/{order}/").data
        self.assertTrue(status["can_simulate"])
        self.assertEqual(status["amount"], 249000)
        self.client.post(f"/api/payments/{order}/simulate/", {"result": "paid"})
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "keluarga")
        self.assertGreater(self.tree.plan_expires_at, timezone.now() + timedelta(days=360))

    def test_renewal_extends_from_current_expiry(self):
        for _ in range(2):
            order = self.checkout("keluarga_year").data["order_id"]
            self.client.post(f"/api/payments/{order}/simulate/", {"result": "paid"})
        self.tree.refresh_from_db()
        self.assertGreater(self.tree.plan_expires_at, timezone.now() + timedelta(days=725))

    def test_failed_payment_keeps_gratis(self):
        order = self.checkout("keluarga_month").data["order_id"]
        self.client.post(f"/api/payments/{order}/simulate/", {"result": "failed"})
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "gratis")
        self.assertEqual(Payment.objects.get(order_id=order).status, "failed")

    def test_only_owner_can_buy(self):
        editor = User.objects.create_user("ed", "ed@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=editor, role="editor")
        self.client.force_authenticate(editor)
        self.assertEqual(self.checkout("keluarga_year").status_code, 403)
        # …but members can see the plan and usage.
        res = self.client.get(f"/api/trees/{self.tree.id}/billing/")
        self.assertEqual(res.status_code, 200)
        self.assertNotIn("payments", res.data)

    def test_non_member_is_forbidden(self):
        stranger = User.objects.create_user("x", "x@example.com", "pass12345")
        self.client.force_authenticate(stranger)
        self.assertEqual(self.client.get(f"/api/trees/{self.tree.id}/billing/").status_code, 403)

    def test_lifetime_tree_cannot_buy_keluarga(self):
        self.tree.plan = "warisan"
        self.tree.save()
        self.assertEqual(self.checkout("keluarga_year").status_code, 400)

    def test_unknown_or_print_product_rejected(self):
        self.assertEqual(self.checkout("nope").status_code, 400)
        self.assertEqual(self.checkout("poster_a2").status_code, 400)

    @override_settings(DEBUG=False)
    def test_simulate_is_disabled_outside_debug(self):
        order = self.checkout("keluarga_year").data["order_id"]
        res = self.client.post(f"/api/payments/{order}/simulate/", {"result": "paid"})
        self.assertEqual(res.status_code, 404)


@override_settings(DEBUG=True, MIDTRANS_SERVER_KEY="")
class PatunganTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = make_tree(self.owner)
        self.client.force_authenticate(self.owner)
        res = self.client.post(
            f"/api/trees/{self.tree.id}/billing/patungan/", {"product": "keluarga_year", "message": "Ayo patungan!"}
        )
        self.assertEqual(res.status_code, 201)
        self.token = res.data["token"]
        self.client.force_authenticate(None)  # relatives contribute without an account

    def contribute(self, name, amount):
        res = self.client.post(f"/api/patungan/{self.token}/contribute/", {"name": name, "amount": amount})
        self.assertEqual(res.status_code, 201, res.data)
        self.client.post(f"/api/payments/{res.data['order_id']}/simulate/", {"result": "paid"})
        return res

    def test_contributions_fund_the_plan(self):
        self.contribute("Budi", 100000)
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "gratis")
        self.contribute("Citra", 149000)
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "keluarga")
        pub = self.client.get(f"/api/patungan/{self.token}/").data
        self.assertEqual(pub["status"], "funded")
        self.assertEqual(pub["raised"], 249000)
        self.assertEqual([c["name"] for c in pub["contributors"]], ["Budi", "Citra"])
        self.assertNotIn("email", pub["contributors"][0])

    def test_contribution_capped_at_remaining_and_minimum_enforced(self):
        self.contribute("Budi", 200000)
        res = self.client.post(f"/api/patungan/{self.token}/contribute/", {"name": "Eka", "amount": 100000})
        self.assertEqual(Payment.objects.get(order_id=res.data["order_id"]).amount, 49000)
        res = self.client.post(f"/api/patungan/{self.token}/contribute/", {"name": "Eka", "amount": 5000})
        self.assertEqual(res.status_code, 400)

    def test_funded_patungan_rejects_more(self):
        self.contribute("Budi", 249000)
        res = self.client.post(f"/api/patungan/{self.token}/contribute/", {"name": "Late", "amount": 20000})
        self.assertEqual(res.status_code, 400)


@override_settings(MIDTRANS_SERVER_KEY=SERVER_KEY)
class MidtransWebhookTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = make_tree(self.owner)
        self.payment = Payment.objects.create(
            tree=self.tree, kind="plan", product="keluarga_year", description="Keluarga",
            amount=249000, provider="midtrans",
        )
        self.url = "/api/billing/webhooks/midtrans/"

    def post(self, data):
        return self.client.post(self.url, data, format="json")

    def test_settlement_activates_plan_and_is_idempotent(self):
        data = signed(self.payment.order_id, "200", "249000.00", transaction_status="settlement")
        self.assertEqual(self.post(data).status_code, 200)
        self.tree.refresh_from_db()
        first_expiry = self.tree.plan_expires_at
        self.assertEqual(self.tree.plan, "keluarga")
        self.post(data)  # duplicate notification
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan_expires_at, first_expiry)

    def test_bad_signature_rejected(self):
        data = signed(self.payment.order_id, "200", "249000.00", transaction_status="settlement")
        data["signature_key"] = "0" * 128
        self.assertEqual(self.post(data).status_code, 403)
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "gratis")

    def test_amount_mismatch_rejected(self):
        data = signed(self.payment.order_id, "200", "1000.00", transaction_status="settlement")
        self.assertEqual(self.post(data).status_code, 400)

    def test_expire_marks_payment_expired(self):
        data = signed(self.payment.order_id, "407", "249000.00", transaction_status="expire")
        self.post(data)
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, "expired")

    def test_capture_with_fraud_challenge_is_not_paid(self):
        data = signed(self.payment.order_id, "201", "249000.00", transaction_status="capture", fraud_status="challenge")
        self.post(data)
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, "failed")


class CatalogTests(APITestCase):
    def test_catalog_is_public_and_lists_prices(self):
        res = self.client.get("/api/billing/catalog/")
        self.assertEqual(res.status_code, 200)
        prices = {p["code"]: p["price"] for p in res.data["products"]}
        self.assertEqual(prices["keluarga_year"], 249000)
        self.assertEqual(res.data["warisan_left"], 1000)
