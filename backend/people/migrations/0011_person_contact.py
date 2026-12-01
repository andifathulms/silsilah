from django.db import migrations, models


class Migration(migrations.Migration):
    """Contact details a member sets on their own claimed profile."""

    dependencies = [
        ("people", "0010_person_places"),
    ]

    operations = [
        migrations.AddField(model_name="person", name="phone", field=models.CharField(blank=True, max_length=30)),
        migrations.AddField(model_name="person", name="contact_email", field=models.EmailField(blank=True, max_length=254)),
        migrations.AddField(
            model_name="person",
            name="contact_visibility",
            field=models.CharField(
                choices=[("admin", "Admin only"), ("members", "Tree members"), ("nobody", "Nobody")],
                default="members",
                max_length=8,
            ),
        ),
    ]
