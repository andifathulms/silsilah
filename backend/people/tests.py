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


class PersonFactTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.editor = User.objects.create_user("editor", "e@example.com", "pass12345")
        self.viewer = User.objects.create_user("viewer", "v@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        TreeMembership.objects.create(tree=self.tree, user=self.editor, role="editor")
        TreeMembership.objects.create(tree=self.tree, user=self.viewer, role="viewer")
        self.darmo = Person.objects.create(tree=self.tree, name="Darmo", is_living=False, birth_date="1931-01-01")
        self.rina = Person.objects.create(tree=self.tree, name="Rina")

    def url(self, person):
        return f"/api/trees/{self.tree.id}/people/{person.id}/facts/"

    def test_editor_adds_source_even_in_approval_mode(self):
        self.client.force_authenticate(self.editor)
        res = self.client.post(
            self.url(self.darmo),
            {"field": "birth_date", "kind": "source", "source": "Akta kelahiran", "confidence": "sure"},
        )
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["created_by_username"], "editor")

    def test_alternative_needs_value_and_source(self):
        self.client.force_authenticate(self.owner)
        res = self.client.post(self.url(self.darmo), {"field": "birth_date", "kind": "alternative", "source": "x"})
        self.assertEqual(res.status_code, 400)
        res = self.client.post(self.url(self.darmo), {"field": "birth_date", "kind": "source"})
        self.assertEqual(res.status_code, 400)

    def test_living_persons_facts_hidden_from_viewers(self):
        self.client.force_authenticate(self.owner)
        self.client.post(self.url(self.rina), {"field": "name", "source": "KK"})
        self.client.post(self.url(self.darmo), {"field": "name", "source": "KK"})
        self.client.force_authenticate(self.viewer)
        self.assertEqual(self.client.get(self.url(self.rina)).data["results"], [])
        self.assertEqual(len(self.client.get(self.url(self.darmo)).data["results"]), 1)
        self.assertEqual(self.client.post(self.url(self.darmo), {"field": "name", "source": "x"}).status_code, 403)

    def test_keep_proposal_as_alternative_version(self):
        self.client.force_authenticate(self.viewer)
        cr = self.client.post(
            f"/api/trees/{self.tree.id}/change-requests/",
            {"ops": [{"action": "update_person", "target_person": self.darmo.id,
                      "payload": {"birth_date": "1929-01-01", "birth_date_precision": "about"}}],
             "note": "Cerita Bu Wati"},
            format="json",
        ).data
        self.client.force_authenticate(self.owner)
        res = self.client.post(f"/api/trees/{self.tree.id}/change-requests/{cr['id']}/keep-alternative/")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["status"], "alternative")
        self.darmo.refresh_from_db()
        self.assertEqual(self.darmo.birth_date.isoformat(), "1931-01-01")
        fact = self.darmo.facts.get(field="birth_date")
        self.assertEqual((fact.kind, fact.value, fact.source), ("alternative", "± 1929", "Cerita Bu Wati"))

    def test_keep_alternative_only_for_field_edits(self):
        self.client.force_authenticate(self.editor)
        cr = self.client.post(
            f"/api/trees/{self.tree.id}/change-requests/",
            {"ops": [{"action": "archive_person", "target_person": self.darmo.id}]},
            format="json",
        ).data
        self.client.force_authenticate(self.owner)
        res = self.client.post(f"/api/trees/{self.tree.id}/change-requests/{cr['id']}/keep-alternative/")
        self.assertEqual(res.status_code, 400)
