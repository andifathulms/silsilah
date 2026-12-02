from django.core.management.base import BaseCommand
from django.utils import timezone

from backoffice.models import SystemStatus


class Command(BaseCommand):
    """Called by scripts/backup.sh after each dump, so /staf/sistem can show
    the last backup (the dumps live on the host, outside the container)."""

    help = "Record that a database backup was written."

    def add_arguments(self, parser):
        parser.add_argument("--file", required=True)
        parser.add_argument("--bytes", type=int, default=0)

    def handle(self, *args, **opts):
        SystemStatus.objects.update_or_create(
            key="backup",
            defaults={"value": {"at": timezone.now().isoformat(), "file": opts["file"], "bytes": opts["bytes"]}},
        )
        self.stdout.write("noted")
