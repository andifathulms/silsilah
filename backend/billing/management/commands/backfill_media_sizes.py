"""Fill MediaItem.size_bytes for photos uploaded before storage quotas.

Run once after deploying the storage quota (safe to re-run):
    python manage.py backfill_media_sizes
"""
from django.core.management.base import BaseCommand

from people.models import MediaItem


class Command(BaseCommand):
    help = "Backfill MediaItem.size_bytes from the stored files."

    def handle(self, *args, **opts):
        done = missing = 0
        for item in MediaItem.objects.filter(size_bytes=0).iterator():
            try:
                item.size_bytes = item.image.size
            except Exception:  # file gone or storage unreachable
                missing += 1
                continue
            item.save(update_fields=["size_bytes"])
            done += 1
        self.stdout.write(self.style.SUCCESS(f"Updated {done} items; {missing} could not be read."))
