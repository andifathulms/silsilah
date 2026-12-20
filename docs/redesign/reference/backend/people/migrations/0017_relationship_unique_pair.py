"""At most one link of a type between two people, whichever way round."""
from django.db import migrations, models
from django.db.models.functions import Greatest, Least


class Migration(migrations.Migration):
    dependencies = [("people", "0016_dedupe_relationships")]

    operations = [
        migrations.AddConstraint(
            model_name="relationship",
            constraint=models.UniqueConstraint(
                models.F("tree"),
                models.F("type"),
                Least("person_a", "person_b"),
                Greatest("person_a", "person_b"),
                name="one_link_per_pair",
                violation_error_code="duplicate_link",
                violation_error_message="Mereka sudah terhubung seperti ini.",
            ),
        ),
    ]
