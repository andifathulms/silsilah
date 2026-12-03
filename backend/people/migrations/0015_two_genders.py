"""Gender is male, female or empty: normalise older spellings and clear any
third value (it was offered as "Lainnya" before)."""
from django.db import migrations


def forwards(apps, schema_editor):
    Person = apps.get_model("people", "Person")
    for p in Person.objects.exclude(gender__in=["", "male", "female"]).only("id", "gender"):
        v = (p.gender or "").strip().lower()
        if v in ("m", "l", "laki-laki", "laki", "pria") or v.startswith("laki"):
            new = "male"
        elif v in ("f", "p", "perempuan", "w", "wanita"):
            new = "female"
        else:
            new = ""
        # update(), not save(): a data clean-up isn't an edit in anyone's changelog.
        Person.objects.filter(pk=p.pk).update(gender=new)


class Migration(migrations.Migration):
    dependencies = [("people", "0014_relationship_end_reason")]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
