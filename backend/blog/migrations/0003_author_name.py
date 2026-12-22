"""The default author is "Tim Jejak Silsilah"; articles still signed with the old default follow. update() leaves
updated_at alone, so no article reads as edited."""
from django.db import migrations, models

OLD, NEW = "Tim Silsilah", "Tim Jejak Silsilah"


def rename(apps, schema_editor):
    apps.get_model("blog", "Article").objects.filter(author_name=OLD).update(author_name=NEW)


def rename_back(apps, schema_editor):
    apps.get_model("blog", "Article").objects.filter(author_name=NEW).update(author_name=OLD)


class Migration(migrations.Migration):
    dependencies = [("blog", "0002_readers_and_shares")]

    operations = [
        migrations.AlterField(
            model_name="article", name="author_name", field=models.CharField(default="Tim Jejak Silsilah", max_length=80),
        ),
        migrations.RunPython(rename, rename_back),
    ]
