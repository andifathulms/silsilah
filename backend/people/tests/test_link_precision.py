"""K3: marriage dates carry a precision ("menikah sekitar 1985"), like a
person's dates (spec-kinship §2.1)."""
from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from people import structures
from people.models import Relationship
from people.tests.factory import build, link, member

SP = "spouse"


class LinkPrecisionTests(APITestCase):
    def setUp(self):
        self.t = build(structures.uji2())
        self.client.force_authenticate(self.t.owner)
        self.marriage = link(self.t.tree, self.t.p["Budi Santoso"], self.t.p["Citra Dewi"], SP)

    def update(self, **data):
        return self.client.post(
            f"/api/trees/{self.t.tree.id}/change-requests/",
            {"ops": [{"action": "update_relationship", "payload": {"relationship": self.marriage.id, **data}}]},
            format="json",
        )

    def test_precision_is_stored_and_read_back(self):
        res = self.update(start_date="1985-01-01", start_date_precision="about")
        self.assertEqual(res.status_code, 201, res.data)
        self.marriage.refresh_from_db()
        self.assertEqual(self.marriage.start_date_precision, "about")
        res = self.client.get(f"/api/trees/{self.t.tree.id}/relationships/{self.marriage.id}/")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["start_date_precision"], "about")

    def test_an_end_inside_an_about_start_is_accepted(self):
        """1980 lies inside "sekitar 1985" (1975-1995)."""
        res = self.update(
            start_date="1985-01-01", start_date_precision="about", end_date="1980-01-01", end_date_precision="exact"
        )
        self.assertEqual(res.status_code, 201, res.data)

    def test_an_end_certainly_before_the_start_is_refused(self):
        res = self.update(
            start_date="1985-01-01", start_date_precision="exact", end_date="1980-01-01", end_date_precision="exact"
        )
        self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(res.data["code"], "date_order")
        self.assertEqual(res.data["params"]["field"], "end_date")

    def test_a_precision_without_its_date_is_stored_exact(self):
        rel = Relationship.objects.create(
            tree=self.t.tree, type=SP, person_a=self.t.p["Eko Prasetyo"], person_b=self.t.p["Gita Hermawan"],
            start_date=None, start_date_precision="about",
        )
        rel.refresh_from_db()
        self.assertEqual(rel.start_date_precision, "exact")

    def test_viewers_get_no_precision_for_a_living_couple(self):
        Relationship.objects.filter(pk=self.marriage.pk).update(
            start_date="1997-01-01", start_date_precision="about", end_date_precision="before"
        )
        self.client.force_authenticate(member(self.t.tree, "pembaca", "viewer"))
        res = self.client.get(f"/api/trees/{self.t.tree.id}/graph/")
        self.assertEqual(res.status_code, 200)
        edge = next(r for r in res.json()["relationships"] if r["id"] == self.marriage.id)
        self.assertIsNone(edge["start_date_precision"])
        self.assertIsNone(edge["end_date_precision"])
        self.assertTrue(edge["_redacted"])

    def test_anniversaries_need_an_exact_wedding_date(self):
        day = timezone.localdate() + timedelta(days=1)
        day = day.replace(year=2000, day=28 if (day.month, day.day) == (2, 29) else day.day)

        def anniversaries():
            res = self.client.get(f"/api/trees/{self.t.tree.id}/on-this-day/")
            return [o["name"] for o in res.data["occasions"] if o["kind"] == "anniversary"]

        Relationship.objects.filter(pk=self.marriage.pk).update(start_date=day, start_date_precision="year")
        self.assertNotIn("Budi Santoso & Citra Dewi", anniversaries())
        Relationship.objects.filter(pk=self.marriage.pk).update(start_date_precision="exact")
        self.assertIn("Budi Santoso & Citra Dewi", anniversaries())
