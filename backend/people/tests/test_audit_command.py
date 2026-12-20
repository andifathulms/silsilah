"""audit_relationships lists exactly the bad rows and writes nothing."""
import json
from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from people import structures
from people.management.commands.audit_relationships import FINDINGS
from people.models import Person, Relationship
from people.tests.factory import build

PC, SP = "parent_child", "spouse"


def audit(*args):
    out = StringIO()
    call_command("audit_relationships", *args, "--json", stdout=out)
    return json.loads(out.getvalue())


class AuditRelationshipsTests(TestCase):
    def test_the_uji_trees_are_clean(self):
        for make in structures.PLANS:
            plan = make()
            build(plan, bulk=plan.key in ("uji8", "uji9"))
        report = audit()
        self.assertEqual((report["checked"], report["trees"]), (9, []))
        self.assertEqual(report["totals"], {key: 0 for key in FINDINGS})

    def test_lists_exactly_the_bad_rows(self):
        t = build(structures.uji7())
        n = t.id

        def add(type_, a, b, **data):
            """Past clean(), as old rows got in."""
            rows = Relationship.objects.bulk_create(
                [Relationship(tree=t.tree, type=type_, person_a_id=n[a], person_b_id=n[b], **data)]
            )
            return rows[0].pk

        expected = {
            "too_many_bio": [n["Ayu"]],
            "too_many_adopted": [n["Ilham"]],
            "direct_line_spouses": [add(SP, "Suparman", "Rizal")],
            "end_reason_on_parent": [add(PC, "Yuni", "Ayu", end_reason="divorce")],
            "dates_on_parent": [add(PC, "Yuni", "Bayu", is_biological=False, end_date="2001-01-01")],
            "non_biological_spouse": [add(SP, "Siti Rohmah", "Hendro", is_biological=False)],
            "link_dates": [add(SP, "Siti Rohmah", "Yanto", start_date="1985-01-01", end_date="1980-01-01")],
            "living_with_death_date": [n["Ade"]],
            "person_dates": [n["Suparman"]],
        }
        for adopter in ("Yanto", "Hendro", "Wahyu"):
            add(PC, adopter, "Ilham", is_biological=False)
        Person.objects.filter(pk=n["Ade"]).update(death_date="2020-01-01")
        Person.objects.filter(pk=n["Suparman"]).update(death_date="1939-12-31", death_date_precision="exact")
        before = list(Relationship.objects.order_by("id").values())
        report = audit("--tree", str(t.tree.id))
        self.assertEqual(report["trees"], [{"tree": t.tree.id, "findings": expected}])
        self.assertEqual(list(Relationship.objects.order_by("id").values()), before)
        text = StringIO()
        call_command("audit_relationships", stdout=text)
        self.assertIn("direct_line_spouses: 1", text.getvalue())
        self.assertNotIn("Suparman", text.getvalue())

    def test_duplicate_links(self):
        t = build(structures.uji7())
        rows = Relationship.objects.bulk_create([
            Relationship(tree=t.tree, type=SP, person_a=t.p["Suparmi"], person_b=t.p["Suparman"]),
            Relationship(tree=t.tree, type=PC, person_a=t.p["Siti Rohmah"], person_b=t.p["Ilham"]),
        ])
        self.assertEqual(
            audit()["trees"],
            [{"tree": t.tree.id, "findings": {"duplicate_links": [rows[1].pk], "reversed_spouses": [rows[0].pk]}}],
        )
