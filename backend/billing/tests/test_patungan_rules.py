from dataclasses import replace
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework.test import APITestCase

from billing.models import Patungan, Payment
from billing.plans import PRODUCTS
from trees.models import Tree, TreeMembership

MANUAL = {
    "BANK_NAME": "BCA", "BANK_ACCOUNT_NUMBER": "1234567890", "BANK_ACCOUNT_HOLDER": "PT Jejak Silsilah",
    "QRIS_IMAGE_URL": "https://example.com/qris.png", "PAYMENT_WHATSAPP": "6281234567890",
}


@override_settings(DEBUG=True, MIDTRANS_SERVER_KEY="")
class PatunganRuleTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("pemilik_akun", "o@example.com", "pass12345", first_name="Ahmad")
        self.tree = Tree.objects.create(name="Keluarga Uji", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role=TreeMembership.ROLE_OWNER)
        self.client.force_authenticate(self.owner)
        res = self.client.post(f"/api/trees/{self.tree.id}/billing/patungan/", {"product": "keluarga_year"})
        self.assertEqual(res.status_code, 201, res.data)
        self.token = res.data["token"]
        self.client.force_authenticate(None)

    def post(self, **body):
        return self.client.post(f"/api/patungan/{self.token}/contribute/", body, format="json")

    def paid(self, amount, **body):
        res = self.post(amount=amount, **body)
        self.assertEqual(res.status_code, 201, res.data)
        self.client.post(f"/api/payments/{res.data['order_id']}/simulate/", {"result": "paid"})
        return res

    def test_the_last_contribution_may_be_below_the_minimum(self):
        self.paid(249000 - 99000, name="Budi")
        self.assertEqual(self.post(name="Eka", amount=5000).status_code, 400)  # 99.000 left
        self.paid(94000, name="Citra")  # 5.000 left
        res = self.post(name="Eka", amount=4000)
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.data["amount"][0].code, "min_value")
        res = self.post(name="Eka", amount=5000)
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(Payment.objects.get(order_id=res.data["order_id"]).amount, 5000)

    def test_anonymous_contributors_have_no_name_anywhere(self):
        self.assertEqual(self.post(amount=20000, name="").status_code, 400)
        self.assertIn("name", self.post(amount=20000).data)
        self.paid(20000, anonymous=True)
        self.paid(30000, anonymous=True, name="Rahasia Sekali")
        pub = self.client.get(f"/api/patungan/{self.token}/")
        self.assertEqual([c["name"] for c in pub.data["contributors"]], ["Tanpa nama", "Tanpa nama"])
        self.assertNotIn("Rahasia Sekali", pub.content.decode())
        self.client.force_authenticate(self.owner)
        billing = self.client.get(f"/api/trees/{self.tree.id}/billing/")
        self.assertNotIn("Rahasia Sekali", billing.content.decode())
        self.assertIn("Tanpa nama", [p["payer_name"] for p in billing.data["payments"]])

    def test_created_by_name_is_the_first_name_only(self):
        pub = self.client.get(f"/api/patungan/{self.token}/")
        self.assertEqual(pub.data["created_by_name"], "Ahmad")
        self.owner.first_name = ""
        self.owner.save()
        pub = self.client.get(f"/api/patungan/{self.token}/")
        self.assertEqual(pub.data["created_by_name"], "")
        self.assertNotIn("pemilik_akun", pub.content.decode())

    def test_open_patungan_for_every_member(self):
        editor = User.objects.create_user("editor", "e@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=editor, role=TreeMembership.ROLE_EDITOR)
        self.client.force_authenticate(editor)
        data = self.client.get(f"/api/trees/{self.tree.id}/billing/").data
        self.assertEqual(data["open_patungan"], self.token)
        self.assertNotIn("patungan", data)
        Patungan.objects.filter(token=self.token).update(status=Patungan.STATUS_CANCELLED)
        self.assertIsNone(self.client.get(f"/api/trees/{self.tree.id}/billing/").data["open_patungan"])

    def test_transfer_details_only_for_manual_payments(self):
        order = self.post(name="Budi", amount=20000).data["order_id"]
        with override_settings(**MANUAL):
            manual = self.client.get(f"/api/payments/{order}/").data["manual"]
            self.assertEqual(
                manual,
                {"bank": "BCA", "account_number": "1234567890", "holder": "PT Jejak Silsilah",
                 "qris_url": "https://example.com/qris.png", "whatsapp": "6281234567890"},
            )
            self.assertEqual(self.client.get("/api/billing/catalog/").data["contact_whatsapp"], "6281234567890")
            Payment.objects.filter(order_id=order).update(provider="midtrans")
            manual = self.client.get(f"/api/payments/{order}/").data["manual"]
            self.assertEqual(set(manual.values()), {""})
            self.assertEqual(len(manual), 5)


@override_settings(DEBUG=True, MIDTRANS_SERVER_KEY="")
class PrintOptionTests(APITestCase):
    def setUp(self):
        on = {c: replace(p, available=True) for c, p in PRODUCTS.items() if p.kind == "print"}
        patcher = patch.dict(PRODUCTS, on)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Uji", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.client.force_authenticate(self.owner)
        self.url = f"/api/trees/{self.tree.id}/print-orders/"
        self.body = {
            "product": "poster_a2", "quantity": 1, "recipient_name": "Ahmad Rahman", "phone": "08123456789",
            "address": "Jl. Melati No. 5", "city": "Makassar", "postal_code": "90111",
            "province": "Sulawesi Selatan", "district": "Panakkukang", "village": "Masale",
        }

    def test_options_round_trip(self):
        res = self.client.post(self.url, {**self.body, "options": {"ukuran": "a2"}}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        row = self.client.get(self.url).data[0]
        self.assertEqual(row["options"], {"ukuran": "a2"})
        self.assertEqual((row["province"], row["district"], row["village"]), ("Sulawesi Selatan", "Panakkukang", "Masale"))

    def test_unknown_option_is_refused(self):
        res = self.client.post(self.url, {**self.body, "options": {"warna": "merah"}}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("options", res.data)
