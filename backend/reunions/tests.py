from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from trees.models import Tree, TreeMembership


class ReunionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.viewer = User.objects.create_user("viewer", "v@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Bani Rahman", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        TreeMembership.objects.create(tree=self.tree, user=self.viewer, role="viewer")
        self.url = f"/api/trees/{self.tree.id}/reunions/"
        self.body = {
            "title": "Halal bihalal Bani Rahman",
            "starts_at": (timezone.now() + timedelta(days=30)).isoformat(),
            "location": "Rumah Ibu Siti, Makassar",
        }

    def test_gratis_cannot_create_reunions(self):
        self.client.force_authenticate(self.owner)
        res = self.client.post(self.url, self.body)
        self.assertEqual(res.status_code, 402)
        self.assertEqual(res.data["limit"], "reunions")

    def test_paguyuban_flow_with_rsvps_and_headcount(self):
        self.tree.plan = "paguyuban_500"
        self.tree.save()
        self.client.force_authenticate(self.owner)
        res = self.client.post(self.url, self.body)
        self.assertEqual(res.status_code, 201)
        rid = res.data["id"]
        self.client.post(f"{self.url}{rid}/rsvp/", {"status": "yes", "guests": 3})
        self.client.force_authenticate(self.viewer)
        res = self.client.post(f"{self.url}{rid}/rsvp/", {"status": "yes", "guests": 1})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["counts"]["headcount"], 6)
        self.assertEqual(res.data["my_rsvp"]["guests"], 1)
        # Changing to "no" drops their guests from the headcount.
        res = self.client.post(f"{self.url}{rid}/rsvp/", {"status": "no", "guests": 4})
        self.assertEqual(res.data["counts"]["headcount"], 4)
        listing = self.client.get(self.url).data
        self.assertEqual(len(listing["upcoming"]), 1)

    def test_viewer_cannot_create_and_strangers_cannot_see(self):
        self.tree.plan = "paguyuban_500"
        self.tree.save()
        self.client.force_authenticate(self.viewer)
        self.assertEqual(self.client.post(self.url, self.body).status_code, 403)
        stranger = User.objects.create_user("x", "x@example.com", "pass12345")
        self.client.force_authenticate(stranger)
        self.assertEqual(self.client.get(self.url).status_code, 403)
