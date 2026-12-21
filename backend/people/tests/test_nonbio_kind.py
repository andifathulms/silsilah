"""K4: a non-biological parent is adoptive ("angkat") or raising ("asuh"),
stored as Relationship.nonbio_kind (spec-kinship §1.7, §2.2)."""
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase
from rest_framework.test import APITestCase

from people import structures
from people.models import Person, Relationship
from people.tests.factory import build, link, member

PC, SP = "parent_child", "spouse"


def migrate_to(target):
    """Migrate, then the models of every app as the database now is."""
    MigrationExecutor(connection).migrate(target)
    loader = MigrationExecutor(connection).loader
    return loader.project_state(list(loader.applied_migrations)).apps


class BackfillTests(TransactionTestCase):
    def setUp(self):
        self.addCleanup(lambda: migrate_to(MigrationExecutor(connection).loader.graph.leaf_nodes()))
        self.apps = migrate_to([("people", "0019_relationship_nonbio_kind")])

    def test_old_non_biological_links_become_adoptive(self):
        User, Tree = self.apps.get_model("auth", "User"), self.apps.get_model("trees", "Tree")
        Person, Relationship = (self.apps.get_model("people", m) for m in ("Person", "Relationship"))
        tree = Tree.objects.create(name="Keluarga Uji", owner=User.objects.create(username="dewi"))
        parent, other, child = (Person.objects.create(tree=tree, name=n) for n in ("Sekar", "Damar", "Laras"))
        old = Relationship.objects.create(
            tree=tree, type=PC, person_a=parent, person_b=child, is_biological=False, nonbio_kind=""
        ).pk
        birth = Relationship.objects.create(tree=tree, type=PC, person_a=other, person_b=child).pk

        Relationship = migrate_to([("people", "0020_backfill_nonbio_kind")]).get_model("people", "Relationship")
        self.assertEqual(Relationship.objects.get(pk=old).nonbio_kind, "adopted")
        self.assertEqual(Relationship.objects.get(pk=birth).nonbio_kind, "")


class NonbioKindTests(APITestCase):
    def setUp(self):
        self.t = build(structures.uji4())
        self.client.force_authenticate(self.t.owner)
        self.url = f"/api/trees/{self.t.tree.id}/change-requests/"

    def edge(self, a, b, type_=PC):
        return link(self.t.tree, self.t.p[a], self.t.p[b], type_)

    def send(self, *ops):
        return self.client.post(self.url, {"ops": list(ops)}, format="json")

    def update(self, rel, **data):
        return self.send({"action": "update_relationship", "payload": {"relationship": rel.id, **data}})

    def create(self, a, b, **data):
        return {"action": "create_relationship", "payload": {"type": PC, "person_a": a, "person_b": b, **data}}

    def test_a_kind_alone_means_not_biological(self):
        rel = self.edge("Tono", "Putri Rahmawati")
        res = self.update(rel, nonbio_kind="raised")
        self.assertEqual(res.status_code, 201, res.data)
        rel.refresh_from_db()
        self.assertEqual((rel.is_biological, rel.nonbio_kind), (False, "raised"))

    def test_biological_clears_the_kind(self):
        rel = self.edge("Rahmat Hidayat", "Rudi")
        res = self.update(rel, is_biological=True)
        self.assertEqual(res.status_code, 201, res.data)
        rel.refresh_from_db()
        self.assertEqual((rel.is_biological, rel.nonbio_kind), (True, ""))

    def test_biological_with_a_kind_is_refused(self):
        res = self.update(self.edge("Tono", "Putri Rahmawati"), is_biological=True, nonbio_kind="adopted")
        self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(res.data["code"], "field_not_for_type")
        self.assertEqual(res.data["params"]["field"], "nonbio_kind")

    def test_a_marriage_has_no_kind(self):
        res = self.update(self.edge("Rahmat Hidayat", "Nur Fadilah", SP), nonbio_kind="adopted")
        self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(res.data["code"], "field_not_for_type")

    def test_not_biological_alone_is_adoptive(self):
        res = self.send(self.create(self.t.id["Tono"], self.t.id["Raka"], is_biological=False))
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(self.edge("Tono", "Raka").nonbio_kind, "adopted")

    def test_four_raising_parents_and_no_fifth(self):
        raisers = [Person.objects.create(tree=self.t.tree, name=f"Pengasuh {n}") for n in range(1, 6)]
        raka = self.t.id["Raka"]
        res = self.send(*(self.create(p.id, raka, nonbio_kind="raised") for p in raisers[:4]))
        self.assertEqual(res.status_code, 201, res.data)
        res = self.send(self.create(raisers[4].id, raka, nonbio_kind="raised"))
        self.assertEqual(res.status_code, 400, res.data)
        self.assertEqual(res.data["code"], "too_many_parents")
        self.assertEqual(res.data["params"]["kind"], "raised")

    def test_the_factory_stores_rudi_as_raised(self):
        edges = Relationship.objects.filter(type=PC, person_b=self.t.p["Rudi"])
        self.assertEqual(sorted(edges.values_list("nonbio_kind", flat=True)), ["raised", "raised"])

    def test_viewers_get_no_kind_for_a_living_child(self):
        self.client.force_authenticate(member(self.t.tree, "pembaca", "viewer"))
        res = self.client.get(f"/api/trees/{self.t.tree.id}/graph/")
        self.assertEqual(res.status_code, 200)
        putri = self.t.id["Putri Rahmawati"]
        kept = [r for r in res.json()["relationships"] if r["type"] == PC and r["person_b"] == putri]
        self.assertEqual(len(kept), 2)
        for edge in kept:
            self.assertIsNone(edge["nonbio_kind"])
            self.assertTrue(edge["_redacted"])
