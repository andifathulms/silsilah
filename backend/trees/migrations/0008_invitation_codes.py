import django.db.models.deletion
from django.db import migrations, models


def give_existing_links_codes(apps, schema_editor):
    """Links already shared keep working exactly as before (unlimited uses,
    no expiry, no approval); they just also get a code the admin can see
    and revoke."""
    import secrets

    Invitation = apps.get_model("trees", "Invitation")
    alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
    used = set(Invitation.objects.exclude(code=None).values_list("code", flat=True))
    for inv in Invitation.objects.filter(code=None).select_related("tree"):
        prefix = "".join(ch for ch in (inv.tree.name.upper().split() or ["SLSLH"])[-1] if "A" <= ch <= "Z")[:5] or "SLSLH"
        while True:
            code = prefix + "".join(secrets.choice(alphabet) for _ in range(6))
            if code not in used:
                break
        used.add(code)
        inv.code = code
        inv.save(update_fields=["code"])


class Migration(migrations.Migration):
    dependencies = [
        ("trees", "0007_tree_kinship_style"),
        ("people", "0014_relationship_end_reason"),
    ]

    operations = [
        migrations.AddField(model_name="invitation", name="code", field=models.CharField(blank=True, max_length=16, null=True, unique=True)),
        migrations.AddField(model_name="invitation", name="max_uses", field=models.PositiveIntegerField(blank=True, null=True)),
        migrations.AddField(model_name="invitation", name="uses", field=models.PositiveIntegerField(default=0)),
        migrations.AddField(model_name="invitation", name="expires_at", field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name="invitation", name="needs_approval", field=models.BooleanField(default=False)),
        migrations.AddField(
            model_name="invitation",
            name="person",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to="people.person"),
        ),
        migrations.AddField(model_name="invitation", name="label", field=models.CharField(blank=True, max_length=100)),
        migrations.AddField(model_name="invitation", name="revoked_at", field=models.DateTimeField(blank=True, null=True)),
        migrations.RunPython(give_existing_links_codes, migrations.RunPython.noop),
    ]
