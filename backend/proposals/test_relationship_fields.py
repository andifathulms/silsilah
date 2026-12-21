"""Every Relationship.DATA_FIELDS value survives every path that writes a
link: create, update, delete + revert, merge and unmerge. A field added to
the model's list without a sample here fails with a KeyError."""
from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from people.models import Person, Relationship
from trees.models import Tree, TreeMembership

PC, SP = "parent_child", "spouse"

# field -> (link type it belongs to, a value that isn't the default)
SAMPLES = {
    "start_date": (SP, "1998-06-06"),
    "start_date_precision": (SP, "about"),
    "end_date": (SP, "2004-02-01"),
    "end_date_precision": (SP, "before"),
    "end_reason": (SP, "death"),
    "is_biological": (PC, False),
    "nonbio_kind": (PC, "raised"),
}

# field -> what has to be sent with it for the value to stick (a precision
# needs its date). The assertions compare the tested field only.
WITH = {
    "start_date_precision": {"start_date": "1998-06-06"},
    "end_date_precision": {"end_date": "2004-02-01"},
    "nonbio_kind": {"is_biological": False},
}


def stored(rel, field):
    value = getattr(rel, field)
    return value.isoformat() if hasattr(value, "isoformat") else value


class LinkFieldParityTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("dewi", "dewi@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Uji", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.client.force_authenticate(self.owner)
        self.url = f"/api/trees/{self.tree.id}/change-requests/"
        self.a = self.person("Sekar", "female")
        self.b = self.person("Damar", "male")

    def person(self, name, gender=""):
        return Person.objects.create(tree=self.tree, name=name, gender=gender)

    def send(self, *ops):
        res = self.client.post(self.url, {"ops": list(ops)}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        return res.data["id"]

    def revert(self, request_id):
        res = self.client.post(f"{self.url}{request_id}/revert/")
        self.assertEqual(res.status_code, 200, res.data)

    def create_op(self, type_, a, b, **data):
        return {
            "action": "create_relationship",
            "payload": {"type": type_, "person_a": a.id, "person_b": b.id, **data},
        }

    def the_link(self, a, b):
        return Relationship.objects.get(tree=self.tree, person_a=a, person_b=b)

    def each_field(self):
        for field in Relationship.DATA_FIELDS:
            type_, value = SAMPLES[field]
            with self.subTest(field):
                yield field, type_, value
                Relationship.objects.filter(tree=self.tree).delete()

    def test_defaults_match_the_model(self):
        rel = Relationship.objects.create(tree=self.tree, type=SP, person_a=self.a, person_b=self.b)
        rel.refresh_from_db()
        self.assertEqual({f: getattr(rel, f) for f in Relationship.DATA_FIELDS}, Relationship.DATA_DEFAULTS)

    def test_create(self):
        for field, type_, value in self.each_field():
            self.send(self.create_op(type_, self.a, self.b, **WITH.get(field, {}), **{field: value}))
            self.assertEqual(stored(self.the_link(self.a, self.b), field), value)

    def test_update_and_revert(self):
        for field, type_, value in self.each_field():
            self.send(self.create_op(type_, self.a, self.b))
            rel = self.the_link(self.a, self.b)
            sent = self.send({"action": "update_relationship", "payload": {"relationship": rel.id, **WITH.get(field, {}), field: value}})
            rel.refresh_from_db()
            self.assertEqual(stored(rel, field), value)
            self.revert(sent)
            rel.refresh_from_db()
            self.assertEqual(getattr(rel, field), Relationship.DATA_DEFAULTS[field])

    def test_delete_then_revert(self):
        for field, type_, value in self.each_field():
            self.send(self.create_op(type_, self.a, self.b, **WITH.get(field, {}), **{field: value}))
            rel = self.the_link(self.a, self.b)
            self.revert(self.send({"action": "delete_relationship", "payload": {"relationship": rel.id}}))
            self.assertEqual(stored(self.the_link(self.a, self.b), field), value)

    def test_merge_then_unmerge(self):
        """Both a link that moves to the kept person and one that is dropped
        because the kept person already has it."""
        for field, type_, value in self.each_field():
            for kept_has_it in (False, True):
                keep = self.person("Sekar")
                drop = self.person("Sekar")
                self.send(self.create_op(type_, drop, self.b, **WITH.get(field, {}), **{field: value}))
                if kept_has_it:
                    self.send(self.create_op(type_, keep, self.b))
                merged = self.send({"action": "merge_person", "target_person": drop.id, "payload": {"into": keep.id}})
                if not kept_has_it:
                    self.assertEqual(stored(self.the_link(keep, self.b), field), value)
                self.revert(merged)
                self.assertEqual(stored(self.the_link(drop, self.b), field), value)

    def test_plain_endpoint_reads_and_writes_them(self):
        for field, type_, value in self.each_field():
            res = self.client.post(
                f"/api/trees/{self.tree.id}/relationships/",
                self.create_op(type_, self.a, self.b, **WITH.get(field, {}), **{field: value})["payload"], format="json",
            )
            self.assertEqual(res.status_code, 201, res.data)
            self.assertEqual(res.data[field], value)
