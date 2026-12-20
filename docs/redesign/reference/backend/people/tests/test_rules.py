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


class ParentCapTests(RuleCase):
    """Uji 4: Putri has two adoptive (Rahmat, Nur) and two birth parents (Tono, Sari)."""

    plan = staticmethod(structures.uji4)

    def refuse(self, res, child, kind, word, op=0):
        self.assertRefused(
            res, "too_many_parents", f"{child} sudah punya dua orang tua {word}.",
            {"child": child, "child_id": self.t.id[child], "kind": kind, "kind_word": word, "limit": 2}, op=op,
        )

    def archive(self, name):
        res = self.propose({"action": "archive_person", "target_person": self.t.id[name]})
        self.assertEqual(res.status_code, 201, res.data)
        return res.data["id"]

    def test_third_parent_of_either_kind(self):
        putri = "Putri Rahmawati"
        self.refuse(self.propose(self.rel(PC, "Rudi", putri)), putri, "bio", "kandung")
        self.refuse(self.post_rel(PC, "Rudi", putri), putri, "bio", "kandung", op=None)
        self.refuse(self.propose(self.rel(PC, "Rudi", putri, is_biological=False)), putri, "adopted", "angkat")

    def test_changing_the_kind_counts(self):
        row = self.edge(PC, "Rahmat Hidayat", "Putri Rahmawati")
        res = self.propose(
            {"action": "update_relationship", "payload": {"relationship": row.pk, "is_biological": True}}
        )
        self.refuse(res, "Putri Rahmawati", "bio", "kandung")

    def test_an_archived_parent_can_be_replaced_but_not_brought_back(self):
        putri = "Putri Rahmawati"
        request = self.archive("Tono")
        self.assertEqual(self.propose(self.rel(PC, "Rudi", putri)).status_code, 201)
        restore = {"action": "restore_person", "target_person": self.t.id["Tono"]}
        self.refuse(self.propose(restore), putri, "bio", "kandung")
        res = self.client.patch(f"{self.base}/people/{self.t.id['Tono']}/", {"is_archived": False}, format="json")
        self.refuse(res, putri, "bio", "kandung", op=None)
        res = self.client.post(f"{self.base}/change-requests/{request}/revert/")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(len(res.data["skipped_ops"]), 1)
        self.assertTrue(Person.objects.get(pk=self.t.id["Tono"]).is_archived)

    def test_unlink_before_link_in_one_bundle(self):
        unlink = {
            "action": "delete_relationship",
            "payload": {"relationship": self.edge(PC, "Tono", "Putri Rahmawati").pk},
        }
        link = self.rel(PC, "Rudi", "Putri Rahmawati")
        self.assertEqual(self.propose(link, unlink).status_code, 400)
        self.assertEqual(self.propose(unlink, link).status_code, 201)

    def test_a_row_over_the_cap_can_still_be_put_right(self):
        extra = Relationship.objects.bulk_create(
            [Relationship(tree=self.t.tree, type=PC, person_a=self.t.p["Rudi"], person_b=self.t.p["Alya"])]
        )[0]
        res = self.propose(
            {"action": "update_relationship", "payload": {"relationship": extra.pk, "is_biological": False}}
        )
        self.assertEqual(res.status_code, 201, res.data)


class CoParentTests(RuleCase):
    """Uji 1: Abdullah and his three wives."""

    plan = staticmethod(structures.uji1)

    def test_a_child_of_all_three_wives(self):
        child = {"action": "create_person", "temp_ref": "new:1", "payload": {"name": "Maryam", "gender": "female"}}
        parents = [self.rel(PC, p, "new:1") for p in ("Abdullah", "Siti Aminah", "Fatimah", "Khadijah")]
        res = self.propose(child, *parents)
        self.assertEqual((res.status_code, res.data["code"], res.data["op"]), (400, "too_many_parents", 3))
        self.assertFalse(self.t.tree.people.filter(name="Maryam").exists())


class MergeCapTests(RuleCase):
    plan = staticmethod(structures.uji7)

    def test_a_merge_that_would_give_three_birth_parents(self):
        copy = Person.objects.create(tree=self.t.tree, name="Rizal (2)")
        for parent in ("Suparman", "Suparmi"):
            Relationship.objects.create(tree=self.t.tree, type=PC, person_a=self.t.p[parent], person_b=copy)
        res = self.propose(
            {"action": "merge_person", "target_person": copy.pk, "payload": {"into": self.t.id["Rizal"]}}
        )
        self.assertEqual((res.status_code, res.data["code"], res.data["op"]), (400, "too_many_parents", 0))
        copy.refresh_from_db()
        self.assertFalse(copy.is_archived)
        self.assertEqual(Relationship.objects.filter(person_b=copy).count(), 2)


class LinkFieldRuleTests(RuleCase):
    def edit(self, row, **data):
        return self.propose({"action": "update_relationship", "payload": {"relationship": row.pk, **data}})

    def refuse(self, res, field, field_word, type_, type_word, op=0):
        self.assertRefused(
            res, "field_not_for_type", f"{field_word} hanya berlaku untuk {type_word}.",
            {"field": field, "field_word": field_word, "type": type_, "type_word": type_word}, op=op,
        )

    def test_marriage_fields_on_a_parent_link(self):
        row, marriage = self.edge(PC, "Eka", "Fikri"), (SP, "pernikahan")
        self.refuse(self.edit(row, end_reason="divorce"), "end_reason", "Alasan berakhir", *marriage)
        self.refuse(self.edit(row, start_date="2010-01-01"), "start_date", "Tanggal mulai", *marriage)
        self.refuse(self.edit(row, is_biological=False, end_date="2010-01-01"), "end_date", "Tanggal berakhir", *marriage)
        # "Diangkat sejak" is a fact about an adoption.
        self.assertEqual(self.edit(row, is_biological=False, start_date="2010-01-01").status_code, 201)

    def test_parent_kind_on_a_marriage(self):
        parent = ("is_biological", "Jenis hubungan orang tua", PC, "hubungan orang tua dan anak")
        self.refuse(self.edit(self.edge(SP, "Dimas", "Eka"), is_biological=False), *parent)
        self.refuse(self.post_rel(SP, "Bambang", "Lina", is_biological=False), *parent, op=None)

    def test_a_link_cannot_be_moved(self):
        row = self.edge(PC, "Eka", "Fikri")
        url = f"{self.base}/relationships/{row.pk}/"
        res = self.client.patch(url, {"person_b": self.t.id["Dimas"]}, format="json")
        self.assertRefused(
            res, "immutable_link", "Hubungan ini tidak bisa dipindah. Hapus, lalu buat hubungan baru.",
            {"field": "person_b"},
        )
        res = self.client.patch(url, {"person_b": self.t.id["Fikri"], "is_biological": False}, format="json")
        self.assertEqual((res.status_code, res.data["is_biological"]), (200, False))


class DateRuleTests(RuleCase):
    DEATH = "Tanggal wafat tidak boleh sebelum tanggal lahir."

    def edit(self, name, **payload):
        return self.propose({"action": "update_person", "target_person": self.t.id[name], "payload": payload})

    def test_a_marriage_ends_after_it_starts(self):
        row = self.edge(SP, "Dimas", "Eka")
        data = {"start_date": "1985-01-01", "end_date": "1980-01-01"}
        text = "Tanggal berakhir tidak boleh sebelum tanggal mulai."
        res = self.propose({"action": "update_relationship", "payload": {"relationship": row.pk, **data}})
        self.assertRefused(res, "date_order", text, {"field": "end_date"}, op=0)
        self.assertRefused(self.post_rel(SP, "Bambang", "Lina", **data), "date_order", text, {"field": "end_date"})

    def test_only_certainly_wrong_dates_are_refused(self):
        ok = self.edit(
            "Fikri", birth_date="1990-06-01", death_date="1990-01-01", death_date_precision="year", is_living=False
        )
        self.assertEqual(ok.status_code, 201, ok.data)
        res = self.edit("Dimas", birth_date="1990-01-01", birth_date_precision="year", death_date="1989-12-31")
        self.assertRefused(res, "date_order", self.DEATH, {"field": "death_date"}, op=0)

    def test_plain_endpoint(self):
        url = f"{self.base}/people/"
        res = self.client.post(url, {"name": "Laras", "birth_date": "1990-05-05", "death_date": "1980-05-05"}, format="json")
        self.assertRefused(res, "date_order", self.DEATH, {"field": "death_date"})
        res = self.client.post(url, {"name": "Laras", "death_date": "1980-05-05"}, format="json")
        self.assertEqual((res.status_code, res.data["is_living"]), (201, False))

    def test_a_death_date_makes_a_person_deceased_and_a_revert_undoes_both(self):
        res = self.edit("Dimas", death_date="2021-01-01")
        self.assertEqual(res.status_code, 201, res.data)
        dimas = Person.objects.get(pk=self.t.id["Dimas"])
        self.assertFalse(dimas.is_living)
        self.client.post(f"{self.base}/change-requests/{res.data['id']}/revert/")
        dimas.refresh_from_db()
        self.assertEqual((dimas.is_living, dimas.death_date), (True, None))

    def test_living_again_must_drop_the_death_date(self):
        res = self.edit("Mbah Sumi", is_living=True)
        self.assertRefused(
            res, "living_with_death_date", "Orang yang masih hidup tidak bisa punya tanggal wafat.",
            {}, op=0,
        )
        self.assertEqual(self.edit("Mbah Sumi", is_living=True, death_date=None).status_code, 201)

    def test_an_old_contradiction_does_not_block_other_edits(self):
        Person.objects.filter(pk=self.t.id["Dimas"]).update(death_date="2021-01-01")  # still marked living
        self.assertEqual(self.edit("Dimas", nickname="Mas Dim").status_code, 201)
        self.assertEqual(self.edit("Dimas", birth_place="Solo", is_living=False).status_code, 201)
