"""Person.claimed_by_name: the linked account's first name, else its username
(phase 03 Part B, "Akun Dewi terhubung"); never on a public link."""
from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from people.models import Person, ShareLink
from people.tests.factory import build, member
from people.tests.test_share_privacy import rahman


class ClaimedByNameTests(APITestCase):
    def setUp(self):
        self.t = build(rahman())
        self.dewi = self.t.id["Dewi Rahman"]
        account = User.objects.create_user("dewi.r", "dewi@example.com", "pass12345", first_name="Dewi")
        Person.objects.filter(pk=self.dewi).update(claimed_by=account)
        self.editor = member(self.t.tree, "kontributor", "editor")
        self.viewer = member(self.t.tree, "pembaca", "viewer")

    def graph_row(self, user, pk):
        self.client.force_authenticate(user)
        res = self.client.get(f"/api/trees/{self.t.tree.id}/graph/")
        self.assertEqual(res.status_code, 200)
        return next(p for p in res.json()["people"] if p["id"] == pk)

    def test_every_member_reads_the_first_name(self):
        for user in (self.t.owner, self.editor, self.viewer):
            self.assertEqual(self.graph_row(user, self.dewi)["claimed_by_name"], "Dewi")

    def test_username_without_a_first_name_and_none_without_a_claim(self):
        User.objects.filter(username="dewi.r").update(first_name="")
        self.assertEqual(self.graph_row(self.t.owner, self.dewi)["claimed_by_name"], "dewi.r")
        self.assertIsNone(self.graph_row(self.t.owner, self.t.id["Ahmad Rahman"])["claimed_by_name"])

    def test_not_on_a_public_link(self):
        link = ShareLink.objects.create(tree=self.t.tree, created_by=self.t.owner)
        res = self.client.get(f"/api/share/{link.token}/")
        self.assertEqual(res.status_code, 200)
        for row in res.json()["people"]:
            self.assertNotIn("claimed_by_name", row)
            self.assertNotIn("claimed_by_username", row)
