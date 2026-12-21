from django.db import migrations


def forwards(apps, schema_editor):
    Relationship = apps.get_model("people", "Relationship")
    Relationship.objects.filter(
        type="parent_child", is_biological=False, nonbio_kind=""
    ).update(nonbio_kind="adopted")


class Migration(migrations.Migration):
    dependencies = [("people", "0019_relationship_nonbio_kind")]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
