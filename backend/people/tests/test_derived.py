"""Archived people drop out of the derived relatives."""
from rest_framework.test import APITestCase

from people import structures
from people.models import Person
from people.tests.factory import build


class ArchivedRelativesTests(APITestCase):
    def names(self, person, kind):
        base = f"/api/trees/{self.t.tree.id}/people/{self.t.id[person]}"
        return {p["name"] for p in self.client.get(f"{base}/relatives/").data[kind]}

    def test_relatives_and_siblings(self):
        self.t = build(structures.uji6())
        self.client.force_authenticate(self.t.owner)
        cases = [
            ("Dimas", "parents", "Lina"), ("Anton", "children", "Dimas"), ("Eka", "spouses", "Dimas"),
            ("Anton", "siblings_full", "Bambang"), ("Fikri", "grandparents", "Lina"),
        ]
        for person, kind, relative in cases:
            with self.subTest(kind):
                self.assertIn(relative, self.names(person, kind))
                Person.objects.filter(pk=self.t.id[relative]).update(is_archived=True)
                self.assertNotIn(relative, self.names(person, kind))
                Person.objects.filter(pk=self.t.id[relative]).update(is_archived=False)
        Person.objects.filter(pk=self.t.id["Bambang"]).update(is_archived=True)
        res = self.client.get(f"/api/trees/{self.t.tree.id}/people/{self.t.id['Anton']}/siblings/")
        self.assertEqual(res.data, {"full": [], "half": [], "classified": []})
