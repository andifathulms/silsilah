"""K17: Person.is_placeholder, someone not identified yet. Never claimed,
never picked when joining, never kept over a known person in a merge, and
counted by the plan like anyone else."""
from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from billing import entitlements
from people import structures
from people.models import Person, Relationship
from people.tests import factory
from proposals.models import ChangeRequest
from trees import joining
from trees.models import Invitation, TreeMembership


class PlaceholderTests(APITestCase):
    def setUp(self):
        self.f = factory.build(structures.uji7())
        self.tree = self.f.tree
        self.ilham = self.f.p["Ilham"]
        self.ayah = Person.objects.create(tree=self.tree, name="Ayah Ilham", gender="male", is_placeholder=True)
        Relationship.objects.create(
            tree=self.tree, type=Relationship.TYPE_PARENT_CHILD, person_a=self.ayah, person_b=self.ilham
        )
        self.url = f"/api/trees/{self.tree.id}/change-requests/"

    def merge(self, drop, keep):
        self.client.force_authenticate(self.f.owner)
        return self.client.post(
            self.url,
            {"ops": [{"action": "merge_person", "target_person": drop.id, "payload": {"into": keep.id}}], "note": ""},
            format="json",
        )

    def test_claim_refused(self):
        member = User.objects.create_user("anggota", "a@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=member, role="viewer")
        self.client.force_authenticate(member)
        before = ChangeRequest.objects.count()
        res = self.client.post(f"/api/trees/{self.tree.id}/people/{self.ayah.id}/claim/")
        self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(res.data["code"], "placeholder_claim")
        self.assertEqual(ChangeRequest.objects.count(), before)
        self.ayah.refresh_from_db()
        self.assertIsNone(self.ayah.claimed_by_id)

    def test_merge_keep_placeholder_refused(self):
        res = self.merge(self.f.p["Rizal"], self.ayah)
        self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(res.data["code"], "merge_keep_placeholder")

    def test_merge_into_known_moves_links(self):
        harun = Person.objects.create(tree=self.tree, name="Pak Harun", gender="male")
        res = self.merge(self.ayah, harun)
        self.assertEqual(res.status_code, 201, res.data)
        self.assertTrue(
            Relationship.objects.filter(
                type=Relationship.TYPE_PARENT_CHILD, person_a=harun, person_b=self.ilham
            ).exists()
        )
        self.ayah.refresh_from_db()
        harun.refresh_from_db()
        self.assertTrue(self.ayah.is_archived)
        self.assertFalse(harun.is_placeholder)

    def test_join_picker_excludes(self):
        inv = Invitation.objects.create(tree=self.tree, role="viewer", invited_by=self.f.owner, person=self.ayah)
        self.assertEqual([p for p in joining.people_matching(inv, "Ayah") if p["id"] == self.ayah.id], [])
        joiner = User.objects.create_user("baru", "b@example.com", "pass12345")
        out = joining.join(inv, joiner)
        self.assertEqual(out["status"], "joined")
        self.assertFalse(Person.objects.filter(tree=self.tree, claimed_by=joiner).exists())
        self.assertFalse(ChangeRequest.objects.filter(tree=self.tree, author=joiner).exists())

    def test_counts_toward_plan(self):
        self.assertEqual(self.tree.plan, "gratis")
        self.assertEqual(entitlements.people_count(self.tree), 17)
        limit = entitlements.effective_plan(self.tree).max_people
        entitlements.check_people(self.tree, adding=limit - 17)
        with self.assertRaises(entitlements.PlanLimitExceeded):
            entitlements.check_people(self.tree, adding=limit - 16)
