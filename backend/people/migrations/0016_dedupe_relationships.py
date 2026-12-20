"""Fold duplicate links into one row, before the one_link_per_pair constraint.

Two rows for one couple (either way round), or for the same two people in a
parent link, become the oldest row; a detail only a newer row knew (a date,
how the marriage ended) is kept."""
from django.db import migrations

# Relationship.DATA_DEFAULTS as they were when this migration was written.
DEFAULTS = {"start_date": None, "end_date": None, "end_reason": "", "is_biological": True}


def dedupe(apps, schema_editor):
    Relationship = apps.get_model("people", "Relationship")
    first, removed = {}, 0
    rows = Relationship.objects.order_by("id").values("id", "tree_id", "type", "person_a_id", "person_b_id", *DEFAULTS)
    for row in list(rows):
        a, b = sorted((row["person_a_id"], row["person_b_id"]))
        kept = first.setdefault((row["tree_id"], row["type"], a, b), row)
        if kept is row:
            continue
        missing = {f: row[f] for f, empty in DEFAULTS.items() if kept[f] == empty and row[f] != empty}
        if missing:
            Relationship.objects.filter(pk=kept["id"]).update(**missing)
            kept.update(missing)
        Relationship.objects.filter(pk=row["id"]).delete()
        removed += 1
    if removed:
        print(f" deduplicated {removed} relationships", end="")


class Migration(migrations.Migration):
    dependencies = [("people", "0015_two_genders")]

    operations = [migrations.RunPython(dedupe, migrations.RunPython.noop)]
