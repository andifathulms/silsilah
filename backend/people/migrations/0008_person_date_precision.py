from django.db import migrations, models

PRECISION = [
    ("exact", "Exact"),
    ("year", "Year only"),
    ("about", "About"),
    ("before", "Before"),
    ("after", "After"),
]


class Migration(migrations.Migration):
    """Uncertain dates (year only, about, before/after) and birth order."""

    dependencies = [
        ("people", "0007_person_names"),
    ]

    operations = [
        migrations.AddField(
            model_name="person",
            name="birth_date_precision",
            field=models.CharField(choices=PRECISION, default="exact", max_length=8),
        ),
        migrations.AddField(
            model_name="person",
            name="death_date_precision",
            field=models.CharField(choices=PRECISION, default="exact", max_length=8),
        ),
        migrations.AddField(
            model_name="person",
            name="birth_order",
            field=models.PositiveSmallIntegerField(blank=True, null=True),
        ),
    ]
