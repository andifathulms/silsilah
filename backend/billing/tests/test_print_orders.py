from dataclasses import replace
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework.test import APITestCase

from billing.models import PrintOrder
from billing.plans import PRODUCTS
from trees.models import Tree, TreeMembership

ADDRESS = {
    "recipient_name": "Ahmad Rahman", "phone": "08123456789",
    "address": "Jl. Melati No. 5", "city": "Makassar", "postal_code": "90111",
}


@override_settings(DEBUG=True, MIDTRANS_SERVER_KEY="")
class PrintOrderTests(APITestCase):
    def setUp(self):
        # Prints are off (PRINTS_AVAILABLE); the order code is kept and tested.
        on = {c: replace(p, available=True) for c, p in PRODUCTS.items() if p.kind == "print"}
        patcher = patch.dict(PRODUCTS, on)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Uji", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.client.force_authenticate(self.owner)
        self.url = f"/api/trees/{self.tree.id}/print-orders/"

    def test_poster_order_creates_payment_and_becomes_paid(self):
        res = self.client.post(self.url, {"product": "poster_a2", "quantity": 1, **ADDRESS})
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["amount"], 149000)
        self.assertEqual(res.data["status"], "awaiting_payment")
        self.client.post(f"/api/payments/{res.data['order_id']}/simulate/", {"result": "paid"})
        self.assertEqual(PrintOrder.objects.get(pk=res.data["id"]).status, "paid")

    def test_book_bulk_discount(self):
        q = self.client.get(self.url, {"quote": "book", "quantity": 25}).data
        self.assertEqual(q["discount_pct"], 10)
        self.assertEqual(q["amount"], round(175000 * 25 * 0.9))
        q = self.client.get(self.url, {"quote": "book", "quantity": 24}).data
        self.assertEqual(q["discount_pct"], 0)

    def test_paguyuban_discount_does_not_stack_with_bulk(self):
        self.tree.plan = "paguyuban_500"
        self.tree.save()
        q = self.client.get(self.url, {"quote": "book", "quantity": 30}).data
        self.assertEqual(q["discount_pct"], 15)

    def test_viewer_cannot_order(self):
        viewer = User.objects.create_user("v", "v@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=viewer, role="viewer")
        self.client.force_authenticate(viewer)
        res = self.client.post(self.url, {"product": "poster_a2", **ADDRESS})
        self.assertEqual(res.status_code, 403)

    def test_client_cannot_set_price(self):
        res = self.client.post(self.url, {"product": "poster_a1", "amount": 1, "unit_price": 1, **ADDRESS})
        self.assertEqual(res.data["amount"], 249000)

    def test_plan_products_are_not_printable(self):
        res = self.client.post(self.url, {"product": "keluarga_year", **ADDRESS})
        self.assertEqual(res.status_code, 400)


class PrintsOffTests(APITestCase):
    def test_orders_are_refused(self):
        owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        tree = Tree.objects.create(name="Keluarga Uji", owner=owner)
        TreeMembership.objects.create(tree=tree, user=owner, role="owner")
        self.client.force_authenticate(owner)
        url = f"/api/trees/{tree.id}/print-orders/"
        self.assertEqual(self.client.post(url, {"product": "poster_a2", "quantity": 1, **ADDRESS}).status_code, 400)
        self.assertEqual(PrintOrder.objects.count(), 0)
        self.assertEqual(self.client.get(url).status_code, 200)
