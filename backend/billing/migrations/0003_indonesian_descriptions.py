"""Payment descriptions start with the product's name: the old English names become the Indonesian ones."""
import re

from django.db import migrations

NAMES = [  # longest first: "… A1" is the start of "… A1, framed"
    ("Family tree poster · A1, framed", "Poster pohon keluarga · A1 berbingkai"),
    ("Family tree poster · A1", "Poster pohon keluarga · A1"),
    ("Family tree poster · A2", "Poster pohon keluarga · A2"),
    ("Family book · hardcover", "Buku silsilah · sampul keras"),
    ("Paguyuban 2000 · 1 year", "Paguyuban 2000 · 1 tahun"),
    ("Paguyuban Plus · 1 year", "Paguyuban Plus · 1 tahun"),
    ("Paguyuban 500 · 1 year", "Paguyuban 500 · 1 tahun"),
    ("Keluarga · 1 month", "Keluarga · 1 bulan"),
    ("Keluarga · 1 year", "Keluarga · 1 tahun"),
    ("Warisan · lifetime", "Warisan · seumur hidup"),
]
PREFIX = r"^((?:Patungan |\d+× )?)"


def rename(text, pairs):
    for old, new in pairs:
        out, n = re.subn(PREFIX + re.escape(old), lambda m: m.group(1) + new, text)
        if n:
            return out
    return text


def _run(apps, pairs):
    Payment = apps.get_model("billing", "Payment")
    for p in Payment.objects.only("id", "description").iterator():
        new = rename(p.description, pairs)[:200]
        if new != p.description:
            Payment.objects.filter(pk=p.pk).update(description=new)


def forwards(apps, schema_editor):
    _run(apps, NAMES)


def backwards(apps, schema_editor):
    _run(apps, sorted(((new, old) for old, new in NAMES), key=lambda x: -len(x[0])))


class Migration(migrations.Migration):
    dependencies = [("billing", "0002_print_orders")]

    operations = [migrations.RunPython(forwards, backwards)]
