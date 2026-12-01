from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from people.gedcom import export_gedcom
from people.models import Person, PersonChangeLog
from trees.models import Tree, TreeMembership


class PersonProfileFieldTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.client.force_authenticate(self.owner)
        self.url = f"/api/trees/{self.tree.id}/change-requests/"

    def create(self, payload):
        return self.client.post(
            self.url,
            {"ops": [{"action": "create_person", "temp_ref": "new:1", "payload": payload}]},
            format="json",
        )

    def test_names_and_uncertain_dates_round_trip(self):
        res = self.create({
            "name": "Darmo Wiryo",
            "nickname": "Mbah Kakung",
            "title_prefix": "H.",
            "marga": "Siregar",
            "other_names": ["Darmo", "Soedarmo"],
            "birth_date": "1931-01-01",
            "birth_date_precision": "about",
            "birth_order": 2,
        })
        self.assertEqual(res.status_code, 201, res.data)
        pid = res.data["refs"]["new:1"]
        data = self.client.get(f"/api/trees/{self.tree.id}/people/{pid}/").data
        self.assertEqual(data["nickname"], "Mbah Kakung")
        self.assertEqual(data["other_names"], ["Darmo", "Soedarmo"])
        self.assertEqual(data["birth_date_precision"], "about")
        self.assertEqual(data["birth_order"], 2)
        log = PersonChangeLog.objects.get(person_id=pid)
        self.assertEqual(log.diff["nickname"], [None, "Mbah Kakung"])

    def test_bad_values_rejected(self):
        self.assertEqual(self.create({"name": "X", "other_names": "not a list"}).status_code, 400)
        self.assertEqual(self.create({"name": "X", "birth_date_precision": "maybe"}).status_code, 400)

    def test_gedcom_keeps_precision_and_name_parts(self):
        Person.objects.create(
            tree=self.tree, name="Siti Aminah", nickname="Mbah Uti", title_prefix="Hj.",
            birth_date="1943-01-01", birth_date_precision="about",
        )
        text = export_gedcom(self.tree)
        self.assertIn("2 DATE ABT 1943", text)
        self.assertIn("2 NICK Mbah Uti", text)
        self.assertIn("2 NPFX Hj.", text)
