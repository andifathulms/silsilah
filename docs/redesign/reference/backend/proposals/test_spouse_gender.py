"""Filling in a spouse's gender is part of the proposal: shown, and undone
with it."""
from rest_framework.test import APITestCase

from people import structures
from people.models import Person
from people.tests.factory import build
from proposals.models import ChangeRequest


class SpouseGenderOpTests(APITestCase):
    """Uji 7: Ade's gender is not recorded."""

    def setUp(self):
        self.t = build(structures.uji7())
        self.client.force_authenticate(self.t.owner)
        self.url = f"/api/trees/{self.t.tree.id}/change-requests/"
        self.ade = self.t.p["Ade"]

    def marry(self, a, b, *before):
        rel = {"action": "create_relationship", "payload": {"type": "spouse", "person_a": a, "person_b": b}}
        res = self.client.post(self.url, {"ops": [*before, rel]}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        ops = ChangeRequest.objects.get(pk=res.data["id"]).ops.order_by("order")
        return res.data, [(op.action, op.payload) for op in ops]

    def new(self, **payload):
        return {"action": "create_person", "temp_ref": "new:1", "payload": {"name": "Rina", **payload}}

    def test_an_existing_spouse_gets_a_visible_op_and_a_revert_undoes_it(self):
        data, ops = self.marry(self.ade.pk, "new:1", self.new(gender="female"))
        self.assertEqual([a for a, _ in ops], ["create_person", "create_relationship", "update_person"])
        self.assertEqual(ops[2][1], {"gender": "male"})
        self.ade.refresh_from_db()
        self.assertEqual(self.ade.gender, "male")
        self.assertEqual(self.client.post(f"{self.url}{data['id']}/revert/").status_code, 200)
        self.ade.refresh_from_db()
        self.assertEqual(self.ade.gender, "")

    def test_a_new_spouse_gets_it_in_their_own_op(self):
        _, ops = self.marry("new:1", self.t.id["Ayu"], self.new())
        self.assertEqual([a for a, _ in ops], ["create_person", "create_relationship"])
        self.assertEqual(ops[0][1]["gender"], "male")

    def test_nothing_is_filled_when_both_or_neither_are_known(self):
        self.assertEqual(len(self.marry(self.ade.pk, "new:1", self.new())[1]), 2)
        self.assertEqual(len(self.marry(self.t.id["Salsa"], self.t.id["Ilham"])[1]), 1)
        self.assertEqual(Person.objects.get(pk=self.ade.pk).gender, "")
