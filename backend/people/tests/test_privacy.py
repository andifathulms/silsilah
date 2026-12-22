"""Who sees what of family links (people/privacy.py, spec-kinship §4.4 as
amended by DECISIONS §11.13): the plain relationships endpoint."""
from rest_framework.test import APITestCase

from people import structures
from people.models import Person
from people.privacy import FULL, PUBLIC, VIEWER, audience_for, primary, redact_edges, self_person_id
from people.tests.factory import build, link, member

PC, SP = "parent_child", "spouse"


class PrivacyCase(APITestCase):
    plan = staticmethod(structures.uji4)

    def setUp(self):
        self.t = build(self.plan())
        self.viewer = member(self.t.tree, "pembaca", "viewer")
        self.url = f"/api/trees/{self.t.tree.id}/relationships/"

    def rows(self, user):
        self.client.force_authenticate(user)
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, 200, res.data)
        return res.data["results"]

    def parents_of(self, rows, child):
        names = {pk: name for name, pk in self.t.id.items()}
        return {names[r["person_a"]]: r for r in rows if r["type"] == PC and r["person_b"] == self.t.id[child]}

    def marriage(self, rows, a, b):
        ids = {self.t.id[a], self.t.id[b]}
        return next((r for r in rows if r["type"] == SP and {r["person_a"], r["person_b"]} == ids), None)


class AudienceTests(PrivacyCase):
    def test_audience_per_role(self):
        editor = member(self.t.tree, "kontributor", "editor")
        stranger = member(build(structures.uji2()).tree, "orang-lain", "owner")
        for user, audience in ((self.t.owner, FULL), (editor, FULL), (self.viewer, VIEWER), (stranger, PUBLIC)):
            self.assertEqual(audience_for(self.t.tree, user), audience)

    def test_own_person_must_be_claimed_and_not_archived(self):
        self.assertIsNone(self_person_id(self.t.tree, self.viewer))
        putri = self.t.id["Putri Rahmawati"]
        Person.objects.filter(pk=putri).update(claimed_by=self.viewer)
        self.assertEqual(self_person_id(self.t.tree, self.viewer), putri)
        Person.objects.filter(pk=putri).update(is_archived=True)
        self.assertIsNone(self_person_id(self.t.tree, self.viewer))


class AdoptionTests(PrivacyCase):
    """Uji 4: Putri has adoptive and birth parents, Rudi is raised by others."""

    def test_owner_sees_everything(self):
        rows = self.rows(self.t.owner)
        self.assertEqual(
            {name: r["is_biological"] for name, r in self.parents_of(rows, "Putri Rahmawati").items()},
            {"Rahmat Hidayat": False, "Nur Fadilah": False, "Tono": True, "Sari": True},
        )
        self.assertFalse(any("_redacted" in r for r in rows))

    def test_viewer_gets_the_drawn_parents_without_the_kind(self):
        rows = self.rows(self.viewer)
        putri = self.parents_of(rows, "Putri Rahmawati")
        self.assertEqual(set(putri), {"Rahmat Hidayat", "Nur Fadilah"})
        for row in [*putri.values(), *self.parents_of(rows, "Rudi").values()]:
            self.assertIsNone(row["is_biological"])
            self.assertIs(row["_redacted"], True)
        self.assertEqual(len(self.parents_of(rows, "Rudi")), 2)
        couple = self.marriage(rows, "Rahmat Hidayat", "Nur Fadilah")
        self.assertEqual((couple["start_date"], couple["end_date"], couple["end_reason"]), (None, None, None))

    def test_a_hidden_link_is_not_found(self):
        hidden = link(self.t.tree, self.t.p["Tono"], self.t.p["Putri Rahmawati"])
        shown = link(self.t.tree, self.t.p["Nur Fadilah"], self.t.p["Putri Rahmawati"])
        self.client.force_authenticate(self.viewer)
        self.assertEqual(self.client.get(f"{self.url}{hidden.id}/").status_code, 404)
        res = self.client.get(f"{self.url}{shown.id}/")
        self.assertEqual((res.status_code, res.data["is_biological"]), (200, None))
        self.client.force_authenticate(self.t.owner)
        self.assertEqual(self.client.get(f"{self.url}{hidden.id}/").status_code, 200)

    def test_viewers_see_their_own_links_as_they_are(self):
        Person.objects.filter(pk=self.t.id["Putri Rahmawati"]).update(claimed_by=self.viewer)
        rows = self.rows(self.viewer)
        self.assertEqual(
            {name: r["is_biological"] for name, r in self.parents_of(rows, "Putri Rahmawati").items()},
            {"Rahmat Hidayat": False, "Nur Fadilah": False, "Tono": True, "Sari": True},
        )
        self.assertEqual(self.marriage(rows, "Putri Rahmawati", "Andika Pratama")["start_date"], "2016-12-12")
        self.assertIsNone(self.parents_of(rows, "Rudi")["Nur Fadilah"]["is_biological"])

    def test_raised_child_keeps_birth_parents(self):
        """A raising parent counts only when nobody else is recorded (L10 item 3)."""
        people = {
            1: {"is_living": False, "gender": "male", "birth_date": None},
            2: {"is_living": False, "gender": "female", "birth_date": None},
            3: {"is_living": True, "gender": "female", "birth_date": None},
            4: {"is_living": True, "gender": "male", "birth_date": None},
        }

        def edge(pk, parent, bio, kind=""):
            return {
                "id": pk, "type": PC, "person_a": parent, "person_b": 4, "is_biological": bio,
                "nonbio_kind": kind, "start_date": None, "end_date": None, "end_reason": "",
            }

        edges = [edge(1, 1, True), edge(2, 2, True), edge(3, 3, False, "raised")]
        kept = redact_edges(edges, people, PUBLIC)
        self.assertEqual(sorted(e["person_a"] for e in kept), [1, 2])
        self.assertEqual(primary(edges, people)[4], [1, 2])

    def test_anonymous_needs_the_public_link(self):
        self.client.force_authenticate(None)
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
        self.t.tree.is_public_link_enabled = True
        self.t.tree.save()
        self.assertEqual(len(self.parents_of(self.rows(None), "Putri Rahmawati")), 2)

    def test_the_person_filter_is_redacted_too(self):
        self.client.force_authenticate(self.viewer)
        rows = self.client.get(self.url, {"person": self.t.id["Putri Rahmawati"]}).data["results"]
        self.assertEqual(set(self.parents_of(rows, "Putri Rahmawati")), {"Rahmat Hidayat", "Nur Fadilah"})


class MarriageTests(PrivacyCase):
    """Uji 2: a divorce between two living people, and a widower."""

    plan = staticmethod(structures.uji2)

    def test_viewer(self):
        rows = self.rows(self.viewer)
        self.assertIsNone(self.marriage(rows, "Budi Santoso", "Ani Wulandari"))  # left out, not marked
        self.assertEqual(set(self.parents_of(rows, "Eko Prasetyo")), {"Budi Santoso", "Ani Wulandari"})
        for a, b in (("Dodi Hermawan", "Ina Marlina"), ("Budi Santoso", "Citra Dewi")):
            row = self.marriage(rows, a, b)
            self.assertEqual((row["start_date"], row["end_date"], row["end_reason"]), (None, None, None))
            self.assertIs(row["_redacted"], True)

    def test_owner_sees_the_divorce(self):
        row = self.marriage(self.rows(self.t.owner), "Budi Santoso", "Ani Wulandari")
        self.assertEqual((row["end_date"], row["end_reason"]), ("1995-03-20", "divorce"))
