"""Wedding anniversaries: ongoing marriages of two living people, for editors."""
from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from people import structures
from people.models import Relationship
from people.tests.factory import build, link, member


class AnniversaryTests(APITestCase):
    def setUp(self):
        self.t = build(structures.uji2())
        # Every marriage in the tree has its anniversary tomorrow.
        day = timezone.localdate() + timedelta(days=1)
        self.day = day.replace(year=2000, day=28 if (day.month, day.day) == (2, 29) else day.day)
        Relationship.objects.filter(tree=self.t.tree, type="spouse").update(start_date=self.day)

    def names(self, user):
        self.client.force_authenticate(user)
        res = self.client.get(f"/api/trees/{self.t.tree.id}/on-this-day/")
        return sorted(o["name"] for o in res.data["occasions"] if o["kind"] == "anniversary")

    def test_only_ongoing_marriages_of_living_people(self):
        """Not Budi and Ani (divorced) nor Dodi and Ina (she died)."""
        self.assertEqual(self.names(self.t.owner), ["Ani Wulandari & Dodi Hermawan", "Budi Santoso & Citra Dewi"])

    def test_ended_without_a_date(self):
        row = link(self.t.tree, self.t.p["Budi Santoso"], self.t.p["Citra Dewi"], "spouse")
        Relationship.objects.filter(pk=row.pk).update(end_reason="divorce")
        self.assertEqual(self.names(self.t.owner), ["Ani Wulandari & Dodi Hermawan"])

    def test_viewers_get_none(self):
        self.assertEqual(self.names(member(self.t.tree, "pembaca", "viewer")), [])
