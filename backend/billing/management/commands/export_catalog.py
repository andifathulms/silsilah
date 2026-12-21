"""Write the plan catalog the static pages are built from (frontend/lib/catalog.json)."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from billing.plans import catalog

PATH = Path(settings.BASE_DIR).parent / "frontend" / "lib" / "catalog.json"


def render():
    return json.dumps(catalog(), indent=2, sort_keys=True, ensure_ascii=False) + "\n"


class Command(BaseCommand):
    help = "Write frontend/lib/catalog.json from billing/plans.py."

    def handle(self, *args, **options):
        PATH.write_text(render(), encoding="utf-8")
        self.stdout.write(f"Wrote {PATH}")
