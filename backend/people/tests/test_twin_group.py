"""K14: Person.twin_group travels through proposals, changelog, revert, ranks
and every audience's payload."""
from rest_framework.test import APITestCase

from people import structures
from people.models import Person, PersonChangeLog, Relationship
from people.privacy import person_facts, sibling_ranks
from people.serializers import PersonSerializer, PublicPersonSerializer
from people.tests import factory
from people.views import tree_links


class TwinGroupTests(APITestCase):
    def setUp(self):
        self.f = factory.build(structures.uji5())
        self.tree = self.f.tree
        self.rama = self.f.p["Rama"]
        self.shinta = self.f.p["Shinta"]
        self.url = f"/api/trees/{self.tree.id}/change-requests/"
        self.client.force_authenticate(self.f.owner)

    def propose(self, ops):
        return self.client.post(self.url, {"ops": ops, "note": ""}, format="json")

    def set_twins(self, value=1):
        return self.propose([
            {"action": "update_person", "target_person": self.rama.id, "payload": {"twin_group": value}},
            {"action": "update_person", "target_person": self.shinta.id, "payload": {"twin_group": value}},
        ])

    def test_round_trip(self):
        res = self.set_twins()
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["status"], "approved")
        got = self.client.get(f"/api/trees/{self.tree.id}/people/{self.rama.id}/")
        self.assertEqual(got.data["twin_group"], 1)
        back = self.client.post(f"{self.url}{res.data['id']}/revert/")
        self.assertIn(back.status_code, (200, 201), back.data)
        self.rama.refresh_from_db()
        self.shinta.refresh_from_db()
        self.assertIsNone(self.rama.twin_group)
        self.assertIsNone(self.shinta.twin_group)

    def test_changelog(self):
        self.assertEqual(self.set_twins().status_code, 201)
        log = PersonChangeLog.objects.filter(person=self.rama).order_by("-changed_at", "-id").first()
        self.assertEqual(log.diff.get("twin_group"), [None, 1])

    def test_range(self):
        for bad in (0, 100):
            res = self.propose([
                {"action": "update_person", "target_person": self.rama.id, "payload": {"twin_group": bad}},
            ])
            self.assertEqual(res.status_code, 400, (bad, res.data))
            self.rama.refresh_from_db()
            self.assertIsNone(self.rama.twin_group)
        for good in (1, 99):
            res = self.propose([
                {"action": "update_person", "target_person": self.rama.id, "payload": {"twin_group": good}},
            ])
            self.assertEqual(res.status_code, 201, (good, res.data))
            self.rama.refresh_from_db()
            self.assertEqual(self.rama.twin_group, good)

    def test_rank(self):
        mother = Person.objects.create(tree=self.tree, name="Ibu Uji", gender="female")
        kids = [
            Person.objects.create(tree=self.tree, name="Anak 1", twin_group=1),
            Person.objects.create(tree=self.tree, name="Anak 2"),
            Person.objects.create(tree=self.tree, name="Anak 3", twin_group=1),
        ]
        for kid in kids:
            Relationship.objects.create(
                tree=self.tree, type=Relationship.TYPE_PARENT_CHILD, person_a=mother, person_b=kid
            )
        people = person_facts(Person.objects.filter(tree=self.tree, is_archived=False))
        ranks = sibling_ranks(list(tree_links(self.tree)), people)
        first, second, third = (ranks[k.id] for k in kids)
        self.assertEqual(abs(first - third), 1)
        self.assertEqual(sorted([first, second, third]), [1, 2, 3])

    def test_public(self):
        self.rama.twin_group = 3
        self.rama.save()
        self.assertTrue(self.rama.is_living)
        self.assertEqual(PublicPersonSerializer(self.rama).data["twin_group"], 3)
        self.assertEqual(PersonSerializer(self.rama, context={"role": "viewer"}).data["twin_group"], 3)
