"""The Uji fixtures (people/structures.py) save under the model's own rules
and have the sizes of spec-kinship §6.1."""
from io import StringIO

from django.contrib.auth.models import User
from django.core.management import CommandError, call_command
from django.test import TestCase, override_settings

from people import structures
from people.models import Person, Relationship
from people.tests.factory import build
from trees.models import Tree

SIZES = {  # people, parent edges, marriages
    "uji1": (15, 18, 5),
    "uji2": (10, 10, 4),
    "uji3": (13, 18, 5),
    "uji4": (9, 10, 2),
    "uji5": (9, 14, 1),
    "uji6": (11, 12, 5),
    "uji7": (16, 18, 5),
}


def size(tree):
    edges = Relationship.objects.filter(tree=tree)
    return (
        Person.objects.filter(tree=tree).count(),
        edges.filter(type=Relationship.TYPE_PARENT_CHILD).count(),
        edges.filter(type=Relationship.TYPE_SPOUSE).count(),
    )


class StructureFixtureTests(TestCase):
    def test_every_fixture_saves_with_its_exact_size(self):
        for key, expected in SIZES.items():
            with self.subTest(key):
                plan = getattr(structures, key)()
                self.assertEqual(plan.summary(), expected)
                self.assertEqual(size(build(plan).tree), expected)

    def test_generated_trees(self):
        eight, nine = structures.uji8(), structures.uji9()
        self.assertEqual(len([e for e in eight.edges if e[1] == "Soekardi"]), 12)
        self.assertEqual(len(nine.people), 600)
        self.assertEqual(structures.generation_count(nine), 8)
        self.assertEqual(size(build(nine, bulk=True).tree), nine.summary())


class SeedStructuresTests(TestCase):
    def test_refuses_outside_debug(self):
        with override_settings(DEBUG=False), self.assertRaisesMessage(CommandError, "Hanya untuk pengembangan."):
            call_command("seed_structures", stdout=StringIO())
        self.assertFalse(Tree.objects.exists())

    @override_settings(DEBUG=True)
    def test_creates_nine_trees_owned_by_demo_once(self):
        for _ in range(2):  # running it again changes nothing
            call_command("seed_structures", stdout=StringIO())
        demo = User.objects.get(username="demo")
        trees = {t.name: t for t in Tree.objects.filter(owner=demo)}
        self.assertEqual(sorted(name[:5] for name in trees), [f"Uji {n}" for n in range(1, 10)])
        self.assertEqual({t.role_for(demo) for t in trees.values()}, {"owner"})
        self.assertEqual(
            {name[:5]: t.plan for name, t in trees.items() if t.plan == "gratis"}, {"Uji 7": "gratis"}
        )
