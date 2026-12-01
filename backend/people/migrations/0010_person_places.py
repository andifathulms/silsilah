from django.db import migrations, models


class Migration(migrations.Migration):
    """Places in a life (birth, death, home village, domicile) and the grave."""

    dependencies = [
        ("people", "0009_personfact"),
    ]

    operations = [
        migrations.AddField(model_name="person", name="birth_place", field=models.CharField(blank=True, max_length=200)),
        migrations.AddField(model_name="person", name="death_place", field=models.CharField(blank=True, max_length=200)),
        migrations.AddField(model_name="person", name="origin_place", field=models.CharField(blank=True, max_length=200)),
        migrations.AddField(model_name="person", name="domicile", field=models.CharField(blank=True, max_length=200)),
        migrations.AddField(model_name="person", name="burial_place", field=models.CharField(blank=True, max_length=200)),
        migrations.AddField(model_name="person", name="burial_plot", field=models.CharField(blank=True, max_length=100)),
        migrations.AddField(
            model_name="person",
            name="burial_lat",
            field=models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True),
        ),
        migrations.AddField(
            model_name="person",
            name="burial_lng",
            field=models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True),
        ),
    ]
