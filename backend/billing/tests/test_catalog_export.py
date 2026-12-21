from unittest import skipUnless

from django.test import SimpleTestCase

from billing.management.commands.export_catalog import PATH, render


class CatalogExportTest(SimpleTestCase):
    @skipUnless(PATH.exists(), "the API image has no frontend folder")
    def test_frontend_catalog_is_current(self):
        """After a change in plans.py run `python manage.py export_catalog` and commit the file."""
        self.assertEqual(PATH.read_text(encoding="utf-8"), render())
