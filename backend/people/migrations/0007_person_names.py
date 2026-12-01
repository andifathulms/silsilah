import people.models
from django.db import migrations, models


class Migration(migrations.Migration):
    """Names as families use them: nickname, titles, marga, other names."""

    dependencies = [
        ("people", "0006_person_claimed_by"),
    ]

    operations = [
        migrations.AddField(
            model_name="person",
            name="nickname",
            field=models.CharField(blank=True, max_length=100),
        ),
        migrations.AddField(
            model_name="person",
            name="title_prefix",
            field=models.CharField(blank=True, max_length=60),
        ),
        migrations.AddField(
            model_name="person",
            name="title_suffix",
            field=models.CharField(blank=True, max_length=60),
        ),
        migrations.AddField(
            model_name="person",
            name="marga",
            field=models.CharField(blank=True, max_length=100),
        ),
        migrations.AddField(
            model_name="person",
            name="other_names",
            field=models.JSONField(blank=True, default=list, validators=[people.models.validate_name_list]),
        ),
    ]
