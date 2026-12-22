import importlib

from django.test import SimpleTestCase

migration = importlib.import_module("billing.migrations.0003_indonesian_descriptions")
BACK = sorted(((new, old) for old, new in migration.NAMES), key=lambda x: -len(x[0]))


class DescriptionRenameTests(SimpleTestCase):
    def check(self, before, after):
        self.assertEqual(migration.rename(before, migration.NAMES), after)
        self.assertEqual(migration.rename(after, BACK), before)

    def test_patungan_prefix(self):
        self.check("Patungan Keluarga · 1 year — Pohon", "Patungan Keluarga · 1 tahun — Pohon")

    def test_quantity_and_the_longer_name(self):
        self.check("2× Family tree poster · A1, framed — Pohon", "2× Poster pohon keluarga · A1 berbingkai — Pohon")

    def test_gift_suffix(self):
        self.check("Keluarga · 1 year (hadiah: mitra)", "Keluarga · 1 tahun (hadiah: mitra)")

    def test_tree_name_after_the_dash_stays(self):
        self.check("Warisan · lifetime — Keluarga · 1 year", "Warisan · seumur hidup — Keluarga · 1 year")
