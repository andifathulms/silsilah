from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from people.models import LifeEvent, Person
from trees.models import Tree, TreeMembership

KINDS = {
    "birth", "marriage", "death", "education", "career", "residence", "immigration", "military", "religious",
    "other", "origin", "burial",
}


class PlaceKindTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.client.force_authenticate(self.owner)

    def kinds(self, place):
        res = self.client.get(f"/api/trees/{self.tree.id}/places/")
        self.assertEqual(res.status_code, 200)
        every = [e["kind"] for p in res.data["places"] for e in p["entries"]]
        self.assertTrue(set(every) <= KINDS, every)
        return [e["kind"] for p in res.data["places"] if p["place"] == place for e in p["entries"]]

    def test_event_kind_is_its_code(self):
        p = Person.objects.create(tree=self.tree, name="Ahmad")
        LifeEvent.objects.create(person=p, type="immigration", place="Medan")
        self.assertEqual(self.kinds("Medan"), ["immigration"])

    def test_person_places_have_codes(self):
        Person.objects.create(
            tree=self.tree, name="Siti", birth_place="Padang", origin_place="Bukittinggi",
            death_place="Jakarta", burial_place="Karet", is_living=False,
        )
        self.assertEqual(self.kinds("Padang"), ["birth"])
        self.assertEqual(self.kinds("Bukittinggi"), ["origin"])
        self.assertEqual(self.kinds("Jakarta"), ["death"])
        self.assertEqual(self.kinds("Karet"), ["burial"])
