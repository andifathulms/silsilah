import shutil
import tempfile

from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework.test import APITestCase

from people.gedcom import export_gedcom
from people.models import Person, PersonChangeLog
from trees.models import Tree, TreeMembership


class PersonProfileFieldTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")  # paid: editors, gallery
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
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")  # paid: editors, gallery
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


class PlacesContactMemoryTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.viewer = User.objects.create_user("viewer", "v@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")  # paid: editors, gallery
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        TreeMembership.objects.create(tree=self.tree, user=self.viewer, role="viewer")
        self.darmo = Person.objects.create(tree=self.tree, name="Darmo", is_living=False)
        self.rina = Person.objects.create(
            tree=self.tree, name="Rina", birth_place="Surabaya", domicile="Bandung", claimed_by=self.viewer
        )

    def get(self, user, person):
        self.client.force_authenticate(user)
        return self.client.get(f"/api/trees/{self.tree.id}/people/{person.id}/").data

    def test_grave_coordinates_through_a_proposal(self):
        self.client.force_authenticate(self.owner)
        res = self.client.post(
            f"/api/trees/{self.tree.id}/change-requests/",
            {"ops": [{"action": "update_person", "target_person": self.darmo.id,
                      "payload": {"burial_place": "TPU Ngagel", "burial_lat": -7.2891, "burial_lng": 112.7589}}]},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        data = self.get(self.owner, self.darmo)
        self.assertEqual(data["burial_place"], "TPU Ngagel")
        self.assertEqual(float(data["burial_lat"]), -7.2891)
        # …and it can be reverted (Decimal values round-trip through JSON).
        res = self.client.post(f"/api/trees/{self.tree.id}/change-requests/{res.data['id']}/revert/")
        self.assertEqual(res.data["skipped_ops"], [])
        self.darmo.refresh_from_db()
        self.assertIsNone(self.darmo.burial_lat)

    def test_living_places_private_for_viewers(self):
        other = User.objects.create_user("v2", "v2@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=other, role="viewer")
        data = self.get(other, self.rina)
        self.assertIsNone(data["birth_place"])
        self.assertIsNone(data["domicile"])
        # The person themselves still sees their own.
        self.assertEqual(self.get(self.viewer, self.rina)["domicile"], "Bandung")

    def test_contact_only_set_by_claimant_and_follows_visibility(self):
        url = f"/api/trees/{self.tree.id}/people/{self.rina.id}/contact/"
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.patch(url, {"phone": "0812"}).status_code, 403)
        self.client.force_authenticate(self.viewer)
        res = self.client.patch(url, {"phone": "081234567890", "contact_visibility": "admin"})
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(self.get(self.owner, self.rina)["phone"], "081234567890")
        other = User.objects.create_user("v2", "v2@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=other, role="viewer")
        self.assertEqual(self.get(other, self.rina)["phone"], "")
        self.assertNotIn("contact_visibility", self.get(other, self.rina))
        self.client.force_authenticate(self.viewer)
        self.client.patch(url, {"contact_visibility": "nobody"})
        self.assertEqual(self.get(self.owner, self.rina)["phone"], "")

    def test_viewers_share_memories_of_the_deceased_only(self):
        self.client.force_authenticate(self.viewer)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/{self.darmo.id}/comments/", {"body": "Mbah suka cerita"})
        self.assertEqual(res.status_code, 201)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/{self.rina.id}/comments/", {"body": "x"})
        self.assertEqual(res.status_code, 403)

    def test_places_include_people_fields(self):
        self.darmo.burial_place = "TPU Ngagel"
        self.darmo.save()
        self.client.force_authenticate(self.viewer)
        places = {p["place"] for p in self.client.get(f"/api/trees/{self.tree.id}/places/").data["places"]}
        self.assertIn("TPU Ngagel", places)
        self.assertNotIn("Surabaya", places)  # a living person's birthplace


_TMP_MEDIA = tempfile.mkdtemp(prefix="silsilah-test-media-")


@override_settings(MEDIA_ROOT=_TMP_MEDIA)
class HeritageAndCultureTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(_TMP_MEDIA, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.viewer = User.objects.create_user("viewer", "v@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")  # paid: editors, gallery
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        TreeMembership.objects.create(tree=self.tree, user=self.viewer, role="viewer")
        self.darmo = Person.objects.create(
            tree=self.tree, name="Darmo", is_living=False, religion="Islam", ethnicity="Jawa"
        )
        self.url = f"/api/trees/{self.tree.id}/people/{self.darmo.id}/heritage/"

    def test_story_and_recording(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.client.force_authenticate(self.owner)
        res = self.client.post(self.url, {"kind": "story", "title": "Merantau ke Jakarta", "body": "Tahun 1958…"})
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(self.client.post(self.url, {"kind": "recording", "title": "Suara Mbah"}).status_code, 400)
        audio = SimpleUploadedFile("mbah.m4a", b"\x00" * 2048, content_type="audio/mp4")
        res = self.client.post(self.url, {"kind": "recording", "title": "Suara Mbah", "file": audio})
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["file_kind"], "audio")
        from billing.entitlements import storage_bytes

        self.assertEqual(storage_bytes(self.tree), 2048)

    def test_non_media_upload_rejected(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.client.force_authenticate(self.owner)
        doc = SimpleUploadedFile("x.pdf", b"%PDF", content_type="application/pdf")
        res = self.client.post(self.url, {"kind": "heirloom", "title": "Keris", "file": doc})
        self.assertEqual(res.status_code, 400)

    def test_religion_and_ethnicity_hidden_from_viewers_even_when_deceased(self):
        self.client.force_authenticate(self.viewer)
        data = self.client.get(f"/api/trees/{self.tree.id}/people/{self.darmo.id}/").data
        self.assertIsNone(data["religion"])
        self.assertIsNone(data["ethnicity"])
        self.client.force_authenticate(self.owner)
        data = self.client.get(f"/api/trees/{self.tree.id}/people/{self.darmo.id}/").data
        self.assertEqual(data["religion"], "Islam")

    def test_owner_sets_kinship_style(self):
        self.client.force_authenticate(self.owner)
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"kinship_style": "batak"}, format="json")
        self.assertEqual(res.data["kinship_style"], "batak")
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"kinship_style": "klingon"}, format="json")
        self.assertEqual(res.status_code, 400)


class SpouseGenderTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.client.force_authenticate(self.owner)

    def add_spouse(self, anchor, payload):
        return self.client.post(
            f"/api/trees/{self.tree.id}/change-requests/",
            {"ops": [
                {"action": "create_person", "temp_ref": "new:1", "payload": payload},
                {"action": "create_relationship", "payload": {"type": "spouse", "person_a": anchor.id, "person_b": "new:1"}},
            ]},
            format="json",
        )

    def test_new_spouse_gets_the_opposite_gender(self):
        riyu = Person.objects.create(tree=self.tree, name="Riyu", gender="female")
        res = self.add_spouse(riyu, {"name": "Indra"})
        self.assertEqual(Person.objects.get(pk=res.data["refs"]["new:1"]).gender, "male")

    def test_works_the_other_way_and_never_overrides(self):
        unknown = Person.objects.create(tree=self.tree, name="X")
        self.add_spouse(unknown, {"name": "Siti", "gender": "female"})
        unknown.refresh_from_db()
        self.assertEqual(unknown.gender, "male")
        both = Person.objects.create(tree=self.tree, name="Y", gender="female")
        res = self.add_spouse(both, {"name": "Z", "gender": "female"})
        self.assertEqual(Person.objects.get(pk=res.data["refs"]["new:1"]).gender, "female")
