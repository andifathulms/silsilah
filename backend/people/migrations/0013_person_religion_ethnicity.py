from django.db import migrations, models


class Migration(migrations.Migration):
    """Optional, private religion and ethnicity (suku)."""

    dependencies = [
        ("people", "0012_heritageitem"),
    ]

    operations = [
        migrations.AddField(model_name="person", name="religion", field=models.CharField(blank=True, max_length=60)),
        migrations.AddField(model_name="person", name="ethnicity", field=models.CharField(blank=True, max_length=60)),
    ]
