from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("trees", "0004_tree_approval_mode"),
    ]

    operations = [
        migrations.AddField(
            model_name="treemembership",
            name="is_trusted",
            field=models.BooleanField(default=False),
        ),
    ]
