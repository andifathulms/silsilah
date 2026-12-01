from django.db import migrations, models


class Migration(migrations.Migration):
    """Approval mode per tree. Existing trees are backfilled with "off" so
    their editors keep today's direct editing; new trees default to requiring
    approval for contributors."""

    dependencies = [
        ("trees", "0003_tree_plan"),
    ]

    operations = [
        migrations.AddField(
            model_name="tree",
            name="approval_mode",
            field=models.CharField(
                choices=[
                    ("off", "Editors write directly"),
                    ("contributors", "Editors' changes need approval"),
                ],
                default="off",
                max_length=16,
            ),
        ),
        migrations.AlterField(
            model_name="tree",
            name="approval_mode",
            field=models.CharField(
                choices=[
                    ("off", "Editors write directly"),
                    ("contributors", "Editors' changes need approval"),
                ],
                default="contributors",
                max_length=16,
            ),
        ),
    ]
