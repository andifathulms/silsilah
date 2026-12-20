"""Data migrations, run against the schema they were written for."""
from django.db import IntegrityError, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase

BEFORE = [("people", "0015_two_genders")]
AFTER = [("people", "0017_relationship_unique_pair")]


def migrate_to(target):
    """Migrate, then the models of every app as the database now is."""
    MigrationExecutor(connection).migrate(target)
    loader = MigrationExecutor(connection).loader
    return loader.project_state(list(loader.applied_migrations)).apps


class DedupeRelationshipsTests(TransactionTestCase):
    def setUp(self):
        self.addCleanup(self.migrate_to_latest)
        self.apps = migrate_to(BEFORE)

    def migrate_to_latest(self):
        migrate_to(MigrationExecutor(connection).loader.graph.leaf_nodes())

    def test_one_row_per_pair_keeps_every_detail(self):
        User, Tree = self.apps.get_model("auth", "User"), self.apps.get_model("trees", "Tree")
        Person, Relationship = (self.apps.get_model("people", m) for m in ("Person", "Relationship"))
        tree = Tree.objects.create(name="Keluarga Uji", owner=User.objects.create(username="dewi"))
        a, b, child = (Person.objects.create(tree=tree, name=n) for n in ("Sekar", "Damar", "Laras"))

        def rel(type_, x, y, **data):
            return Relationship.objects.create(tree=tree, type=type_, person_a=x, person_b=y, **data).pk

        kept = rel("spouse", a, b, start_date="1990-01-01")
        rel("spouse", b, a, start_date="1991-01-01", end_reason="divorce")
        rel("spouse", a, b, end_date="2001-01-01")
        parent = rel("parent_child", a, child)
        rel("parent_child", a, child)
        other = rel("parent_child", b, child, is_biological=False)

        Relationship = migrate_to(AFTER).get_model("people", "Relationship")
        rows = {r.pk: r for r in Relationship.objects.all()}
        self.assertEqual(set(rows), {kept, parent, other})
        couple = rows[kept]
        self.assertEqual(
            (couple.person_a_id, str(couple.start_date), str(couple.end_date), couple.end_reason),
            (a.pk, "1990-01-01", "2001-01-01", "divorce"),
        )
        self.assertFalse(rows[other].is_biological)
        with self.assertRaises(IntegrityError), transaction.atomic():
            Relationship.objects.create(tree_id=tree.pk, type="spouse", person_a_id=b.pk, person_b_id=a.pk)
