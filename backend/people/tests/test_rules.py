"""One stable code, one Indonesian message and the same params for every
refused link, on every write path (people/rules.py)."""
from django.core.exceptions import ValidationError
from rest_framework.test import APITestCase

from people import structures
from people.models import Person, Relationship
from people.rules import RuleError, error_payload, first_error
from people.tests.factory import build

PC, SP = "parent_child", "spouse"


class RuleCase(APITestCase):
    """A Uji tree with its owner signed in, and helpers for both write paths."""

    plan = staticmethod(structures.uji6)

    def setUp(self):
        self.t = build(self.plan())
        self.client.force_authenticate(self.t.owner)
        self.base = f"/api/trees/{self.t.tree.id}"

    def rel(self, type_, a, b, **data):
        """A create_relationship op between two people named in the plan (or "new:n")."""
        ids = [self.t.id.get(x, x) for x in (a, b)]
        return {
            "action": "create_relationship",
            "payload": {"type": type_, "person_a": ids[0], "person_b": ids[1], **data},
        }

    def propose(self, *ops):
        return self.client.post(f"{self.base}/change-requests/", {"ops": list(ops)}, format="json")

    def post_rel(self, type_, a, b, **data):
        return self.client.post(f"{self.base}/relationships/", self.rel(type_, a, b, **data)["payload"], format="json")

    def edge(self, type_, a, b):
        """The row between two named people, either way round for a marriage."""
        rows = Relationship.objects.filter(tree=self.t.tree, type=type_)
        ids = (self.t.id[a], self.t.id[b])
        return rows.get(person_a__in=ids, person_b__in=ids) if type_ == SP else rows.get(
            person_a=ids[0], person_b=ids[1]
        )

    def assertRefused(self, res, code, detail, params=None, op=None):
        self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(res.data["code"], code)
        prefix = "" if op is None else f"Change {op + 1}: "
        self.assertEqual(res.data["detail"], prefix + detail)
        self.assertEqual(res.data.get("op"), op)
        if params is not None:
            self.assertEqual(res.data["params"], params)


class IdentityRuleTests(RuleCase):
    def test_self_link(self):
        text = "Pilih dua orang yang berbeda."
        self.assertRefused(self.propose(self.rel(SP, "Eka", "Eka")), "self_link", text, {}, op=0)
        self.assertRefused(self.post_rel(SP, "Eka", "Eka"), "self_link", text, {})

    def test_other_tree(self):
        other = build(structures.uji2())
        res = self.client.post(
            f"{self.base}/relationships/",
            {"type": SP, "person_a": self.t.id["Eka"], "person_b": next(iter(other.id.values()))},
            format="json",
        )
        self.assertRefused(res, "other_tree", "Kedua orang harus berada di pohon yang sama.", {})

    def test_cycle(self):
        text = "Fikri tidak bisa menjadi orang tua Anton, karena Anton sudah tercatat sebagai leluhur Fikri."
        params = {"a": "Fikri", "b": "Anton", "a_id": self.t.id["Fikri"], "b_id": self.t.id["Anton"]}
        self.assertRefused(self.propose(self.rel(PC, "Fikri", "Anton")), "cycle", text, params, op=0)
        self.assertRefused(self.post_rel(PC, "Fikri", "Anton"), "cycle", text, params)

    def test_op_index_names_the_failing_change(self):
        new = {"action": "create_person", "temp_ref": "new:1", "payload": {"name": "Ratih", "gender": "female"}}
        res = self.propose(new, self.rel(PC, "Fikri", "new:1"), self.rel(PC, "new:1", "Anton"))
        self.assertEqual((res.data["code"], res.data["op"]), ("cycle", 2))
        self.assertFalse(self.t.tree.people.filter(name="Ratih").exists())  # nothing half-written


class ErrorPayloadTests(RuleCase):
    def test_rule_error_survives_full_clean(self):
        eka = self.t.p["Eka"]
        with self.assertRaises(ValidationError) as caught:
            Relationship(tree=self.t.tree, type="nope", person_a=eka, person_b=eka).full_clean()
        self.assertIsInstance(first_error(caught.exception), RuleError)  # not the invalid choice
        self.assertEqual(error_payload(caught.exception)["code"], "self_link")

    def test_a_percent_sign_in_a_name(self):
        exc = RuleError("cycle", "Budi 100% tidak bisa", a="Budi 100%")
        self.assertEqual(
            error_payload(exc), {"detail": "Budi 100% tidak bisa", "code": "cycle", "params": {"a": "Budi 100%"}}
        )

    def test_unknown_type_is_invalid_choice(self):
        res = self.propose(self.rel("cousin", "Eka", "Fikri"))
        self.assertEqual((res.status_code, res.data["code"], res.data["op"]), (400, "invalid_choice", 0))

    def test_serializer_errors_keep_their_field_and_code(self):
        res = self.propose({"action": "create_person", "temp_ref": "new:1", "payload": {"gender": "male"}})
        self.assertEqual(
            (res.status_code, res.data["code"], res.data["params"], res.data["op"]),
            (400, "required", {"field": "name"}, 0),
        )


class DuplicateRuleTests(RuleCase):
    TEXT = "Mereka sudah terhubung seperti ini."

    def test_a_marriage_in_either_order(self):
        for a, b in (("Dimas", "Eka"), ("Eka", "Dimas")):
            params = {"a_id": self.t.id[a], "b_id": self.t.id[b], "type": SP}
            self.assertRefused(self.propose(self.rel(SP, a, b)), "duplicate_link", self.TEXT, params, op=0)
            self.assertRefused(self.post_rel(SP, a, b), "duplicate_link", self.TEXT, params)

    def test_a_parent_link_twice(self):
        self.assertRefused(self.post_rel(PC, "Eka", "Fikri"), "duplicate_link", self.TEXT)
        self.assertRefused(self.post_rel(PC, "Eka", "Fikri", is_biological=False), "duplicate_link", self.TEXT)

    def test_editing_a_link_is_not_a_duplicate(self):
        row = self.edge(SP, "Dimas", "Eka")
        res = self.propose(
            {"action": "update_relationship", "payload": {"relationship": row.pk, "start_date": "2006-07-01"}}
        )
        self.assertEqual(res.status_code, 201, res.data)

    def test_reverting_an_unlink_does_not_double_a_link_added_since(self):
        row = self.edge(SP, "Dimas", "Eka")
        unlink = self.propose({"action": "delete_relationship", "payload": {"relationship": row.pk}})
        self.assertEqual(self.post_rel(SP, "Eka", "Dimas").status_code, 201)
        res = self.client.post(f"{self.base}/change-requests/{unlink.data['id']}/revert/")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(self.edge(SP, "Dimas", "Eka").person_a_id, self.t.id["Eka"])


class DirectLineRuleTests(RuleCase):
    """Uji 6: Dimas and Eka are married cousins, with a son Fikri."""

    def refuse(self, res, a, b, op=0):
        self.assertRefused(
            res, "direct_line_spouse",
            f"{a} dan {b} satu garis keturunan langsung, jadi tidak bisa dicatat menikah.",
            {"a": a, "b": b, "a_id": self.t.id[a], "b_id": self.t.id[b]}, op=op,
        )

    def test_no_marriage_with_an_ancestor(self):
        self.refuse(self.propose(self.rel(SP, "Dimas", "Anton")), "Dimas", "Anton")
        self.refuse(self.propose(self.rel(SP, "Mbah Sastro", "Fikri")), "Mbah Sastro", "Fikri")
        self.refuse(self.post_rel(SP, "Fikri", "Mbah Sastro"), "Fikri", "Mbah Sastro", op=None)

    def test_no_parent_link_between_spouses(self):
        self.refuse(self.propose(self.rel(PC, "Eka", "Dimas")), "Dimas", "Eka")

    def test_no_parent_link_that_joins_a_couple_from_further_away(self):
        """Dimas as Bambang's father would make his wife Eka his granddaughter."""
        self.refuse(self.propose(self.rel(PC, "Dimas", "Bambang")), "Dimas", "Eka")

    def test_archived_people_still_connect_the_line(self):
        Person.objects.filter(pk=self.t.id["Anton"]).update(is_archived=True)
        self.refuse(self.propose(self.rel(SP, "Dimas", "Mbah Sastro")), "Dimas", "Mbah Sastro")

    def test_cousins_and_in_laws_may_marry(self):
        row = self.edge(SP, "Dimas", "Eka")
        res = self.propose(
            {"action": "delete_relationship", "payload": {"relationship": row.pk}},
            self.rel(SP, "Dimas", "Eka"),
            self.rel(SP, "Bambang", "Lina"),
        )
        self.assertEqual(res.status_code, 201, res.data)


class AdoptiveLineRuleTests(RuleCase):
    plan = staticmethod(structures.uji4)

    def test_adoption_counts_as_the_line(self):
        res = self.propose(self.rel(SP, "Rahmat Hidayat", "Putri Rahmawati"))
        self.assertEqual((res.status_code, res.data["code"]), (400, "direct_line_spouse"))
