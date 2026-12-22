"""The fictional reunions of the QA seed (seed_demo): one coming and one past, in a tree on a Paguyuban plan."""
from datetime import timedelta
from zoneinfo import ZoneInfo

from django.utils import timezone

from .models import RSVP, Reunion

WIB = ZoneInfo("Asia/Jakarta")


def seed_reunions(tree, owner, member):
    """Rebuilds the tree's reunions. `member` (Dewi) has not answered the coming one."""
    tree.reunions.all().delete()
    today = timezone.now().astimezone(WIB).replace(hour=10, minute=0, second=0, microsecond=0)
    coming = Reunion.objects.create(
        tree=tree, title="Halal bihalal Bani Darmo", starts_at=today + timedelta(days=120),
        location="Balai Desa Contoh, Klaten", description="Bawa makanan untuk arisan; narahubung Dewi.", created_by=owner)
    RSVP.objects.create(reunion=coming, user=owner, status=RSVP.YES, guests=3)
    past = Reunion.objects.create(
        tree=tree, title="Arisan keluarga", starts_at=today - timedelta(days=40),
        location="Rumah keluarga Darmo, Klaten", created_by=owner)
    RSVP.objects.create(reunion=past, user=owner, status=RSVP.YES)
    RSVP.objects.create(reunion=past, user=member, status=RSVP.YES, guests=1)
