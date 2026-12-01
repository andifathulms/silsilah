import django.db.models.deletion
import people.models
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    """Family heritage on a person: recordings, stories, recipes, heirlooms."""

    dependencies = [
        ("people", "0011_person_contact"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="HeritageItem",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                (
                    "kind",
                    models.CharField(
                        choices=[
                            ("recording", "Voice recording"),
                            ("story", "Story"),
                            ("recipe", "Recipe"),
                            ("heirloom", "Heirloom"),
                        ],
                        max_length=10,
                    ),
                ),
                ("title", models.CharField(max_length=200)),
                ("body", models.TextField(blank=True)),
                (
                    "file",
                    models.FileField(
                        blank=True, null=True, upload_to="heritage/", validators=[people.models.validate_heritage_file]
                    ),
                ),
                ("size_bytes", models.PositiveBigIntegerField(default=0)),
                ("date", models.DateField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "created_by",
                    models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to=settings.AUTH_USER_MODEL),
                ),
                (
                    "person",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE, related_name="heritage", to="people.person"
                    ),
                ),
            ],
            options={"ordering": ["kind", "-created_at"]},
        ),
    ]
