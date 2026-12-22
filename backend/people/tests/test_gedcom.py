"""GEDCOM out and back in (spec-kinship §5.4)."""
import datetime

from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from people import structures
from people.gedcom import _parse_date, export_gedcom, import_gedcom
from people.models import Person, Relationship
from people.tests.factory import build
from trees.models import Tree, TreeMembership

D = datetime.date


def lines(*rows):
    return "\n".join(rows) + "\n"


class GedcomTestCase(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("ged", "ged@example.com", "pass12345")
        self.client.force_authenticate(self.owner)

    def tree(self, plan="keluarga"):
        tree = Tree.objects.create(name="Impor", owner=self.owner, plan=plan)
        TreeMembership.objects.create(tree=tree, user=self.owner, role="owner")
        return tree

    def round_trip(self, plan):
        source = build(plan(), owner=self.owner)
        tree = self.tree()
        self.result = import_gedcom(tree, export_gedcom(source.tree))
        self.assertEqual(self.result["warnings"], [])
        return tree

    def parents(self, tree, name):
        rows = Relationship.objects.filter(tree=tree, type="parent_child", person_b__name=name)
        return sorted((r.person_a.name, r.is_biological, r.nonbio_kind) for r in rows)

    def marriage(self, tree, a, b):
        pair = {a, b}
        return next(
            (r for r in Relationship.objects.filter(tree=tree, type="spouse")
             if {r.person_a.name, r.person_b.name} == pair),
            None,
        )


class RoundTripTests(GedcomTestCase):
    def test_adopted_raised_and_unmarried(self):
        tree = self.round_trip(structures.uji4)
        self.assertEqual(self.parents(tree, "Putri Rahmawati"), [
            ("Nur Fadilah", False, "adopted"), ("Rahmat Hidayat", False, "adopted"),
            ("Sari", True, ""), ("Tono", True, ""),
        ])
        self.assertEqual(self.parents(tree, "Rudi"), [
            ("Nur Fadilah", False, "raised"), ("Rahmat Hidayat", False, "raised"),
        ])
        self.assertIsNone(self.marriage(tree, "Tono", "Sari"))
        self.assertEqual(self.marriage(tree, "Rahmat Hidayat", "Nur Fadilah").start_date, D(1990, 9, 9))

    def test_divorce_and_death(self):
        tree = self.round_trip(structures.uji2)
        divorced = self.marriage(tree, "Budi Santoso", "Ani Wulandari")
        self.assertEqual((divorced.end_reason, divorced.end_date), ("divorce", D(1995, 3, 20)))
        widowed = self.marriage(tree, "Dodi Hermawan", "Ina Marlina")
        self.assertEqual((widowed.end_reason, widowed.end_date), ("death", D(1990, 2, 2)))

    def test_precision_and_three_marriages(self):
        tree = self.round_trip(structures.uji1)
        abdullah = Person.objects.get(tree=tree, name="Abdullah")
        self.assertEqual((abdullah.birth_date, abdullah.birth_date_precision), (D(1920, 1, 1), "about"))
        self.assertEqual(Person.objects.get(tree=tree, name="Umar").birth_date_precision, "year")
        starts = [self.marriage(tree, "Abdullah", w).start_date for w in ("Siti Aminah", "Fatimah", "Khadijah")]
        self.assertEqual(starts, [D(1942, 6, 10), D(1952, 3, 2), D(1956, 7, 15)])

    def test_end_without_reason(self):
        tree = self.round_trip(structures.uji7)
        ended = self.marriage(tree, "Dewi", "Hendro")
        self.assertEqual((ended.end_reason, ended.end_date), ("", D(2000, 6, 1)))

    def test_every_link_field_survives(self):
        source = self.tree()
        a = Person.objects.create(tree=source, name="Karto", gender="male")
        b = Person.objects.create(tree=source, name="Painem", gender="female", is_placeholder=True)
        Relationship.objects.create(
            tree=source, type="spouse", person_a=a, person_b=b,
            start_date=D(1960, 1, 1), start_date_precision="about",
            end_date=D(1980, 1, 1), end_date_precision="before", end_reason="divorce",
        )
        tree = self.tree()
        import_gedcom(tree, export_gedcom(source))
        row = self.marriage(tree, "Karto", "Painem")
        self.assertEqual(
            (row.start_date, row.start_date_precision, row.end_date, row.end_date_precision, row.end_reason),
            (D(1960, 1, 1), "about", D(1980, 1, 1), "before", "divorce"),
        )
        self.assertTrue(Person.objects.get(tree=tree, name="Painem").is_placeholder)

    def test_undated_death(self):
        source = self.tree()
        Person.objects.create(tree=source, name="Mbah Painem", is_living=False)
        text = export_gedcom(source)
        self.assertIn("1 DEAT Y", text)
        tree = self.tree()
        import_gedcom(tree, text)
        person = Person.objects.get(tree=tree)
        self.assertEqual((person.is_living, person.death_date), (False, None))

    def test_third_birth_parent_is_kept(self):
        source = self.tree()
        people = [Person.objects.create(tree=source, name=n, gender=g) for n, g in
                  (("Ayah", "male"), ("Ibu", "female"), ("Lain", "female"), ("Anak", ""))]
        Relationship.objects.bulk_create(
            Relationship(tree=source, type="parent_child", person_a=p, person_b=people[3]) for p in people[:3]
        )
        text = export_gedcom(source)
        family = None
        with_child = []
        for line in text.splitlines():
            if line.endswith(" FAM"):
                family = []
            elif family is not None and line.startswith(("1 HUSB", "1 WIFE")):
                family.append(line.split()[2])
            elif family is not None and line == f"1 CHIL @I{people[3].id}@":
                with_child += family
        self.assertEqual(sorted(with_child), sorted(f"@I{p.id}@" for p in people[:3]))


class ImportTests(GedcomTestCase):
    FAMILY = (
        "0 @I1@ INDI", "1 NAME Budi /Santoso/", "1 NAME Pak Budi", "1 SEX M",
        "0 @I2@ INDI", "1 NAME Ani", "1 SEX F",
        "0 @I3@ INDI", "1 NAME Eko", "1 FAMC @F1@",
        "0 @F1@ FAM", "1 HUSB @I1@", "1 WIFE @I2@", "1 CHIL @I3@", "0 TRLR",
    )

    def test_other_apps_omit_marr(self):
        tree = self.tree()
        import_gedcom(tree, lines("0 HEAD", "1 SOUR OtherApp", *self.FAMILY))
        self.assertIsNotNone(self.marriage(tree, "Budi Santoso", "Ani"))
        self.assertEqual(Person.objects.get(tree=tree, name="Budi Santoso").other_names, ["Pak Budi"])
        own = self.tree()
        import_gedcom(own, "\ufeff" + lines("0 HEAD", "1 SOUR Silsilah", *self.FAMILY))
        self.assertIsNone(self.marriage(own, "Budi Santoso", "Ani"))
        self.assertEqual(len(self.parents(own, "Eko")), 2)

    def test_dates(self):
        for value, date, precision in (
            ("12 MAR 1931", D(1931, 3, 12), "exact"),
            ("MAR 1931", D(1931, 3, 1), "year"),
            ("1931", D(1931, 1, 1), "year"),
            ("ABT 1920", D(1920, 1, 1), "about"),
            ("EST 1920", D(1920, 1, 1), "about"),
            ("CAL 1920", D(1920, 1, 1), "about"),
            ("ABT 12 MAR 1920", D(1920, 3, 12), "about"),
            ("BEF 1945", D(1945, 1, 1), "before"),
            ("AFT 1950", D(1950, 1, 1), "after"),
            ("BET 1900 AND 1910", D(1905, 1, 1), "about"),
            ("FROM 1950 TO 1960", D(1950, 1, 1), "year"),
            ("INT 1931 (kira-kira)", D(1931, 1, 1), "year"),
            ("@#DJULIAN@ 1700", D(1700, 1, 1), "year"),
            ("30 FEB 1931", D(1931, 1, 1), "year"),
            ("tidak tahu", None, "exact"),
            ("", None, "exact"),
        ):
            with self.subTest(value):
                self.assertEqual(_parse_date(value), (date, precision))

    def test_cycle_is_skipped_and_reported(self):
        tree = self.tree()
        result = import_gedcom(tree, lines(
            "0 HEAD", "1 SOUR OtherApp",
            "0 @I1@ INDI", "1 NAME Budi", "0 @I2@ INDI", "1 NAME Eko",
            "0 @F1@ FAM", "1 HUSB @I1@", "1 CHIL @I2@",
            "0 @F2@ FAM", "1 HUSB @I2@", "1 CHIL @I1@", "0 TRLR",
        ))
        self.assertEqual((result["people_imported"], result["relationships_imported"]), (2, 1))
        self.assertEqual(result["skipped"], 1)
        self.assertEqual(result["warnings"][0]["code"], "cycle")
        self.assertEqual(result["warnings"][0]["people"], ["Eko", "Budi"])

    def test_death_before_birth_is_a_warning(self):
        tree = self.tree()
        result = import_gedcom(tree, lines(
            "0 @I1@ INDI", "1 NAME Budi", "1 BIRT", "2 DATE 1950", "1 DEAT", "2 DATE 1940", "0 TRLR",
        ))
        self.assertEqual(result["warnings"], [
            {"code": "date_order", "params": {"field": "death_date"}, "people": ["Budi"]},
        ])
        self.assertEqual(Person.objects.filter(tree=tree).count(), 1)


class EndpointTests(GedcomTestCase):
    TEXT = lines("0 HEAD", "1 SOUR OtherApp", *ImportTests.FAMILY)

    def post(self, tree, query="", text=None):
        return self.client.post(f"/api/trees/{tree.id}/gedcom/{query}", {"text": text or self.TEXT}, format="json")

    def test_dry_run_writes_nothing(self):
        tree = self.tree()
        before = (Person.objects.count(), Relationship.objects.count(), Tree.objects.count())
        for query in ("?dry_run=1", "?dry_run=1&target=new"):
            res = self.post(tree, query)
            self.assertEqual(res.status_code, 200, res.data)
            self.assertEqual(
                (res.data["people_imported"], res.data["relationships_imported"], res.data["dry_run"]), (3, 3, True)
            )
            self.assertEqual((Person.objects.count(), Relationship.objects.count(), Tree.objects.count()), before)
        res = self.post(tree)
        self.assertEqual((res.status_code, res.data["dry_run"]), (201, False))
        self.assertEqual(Person.objects.filter(tree=tree).count(), 3)

    def test_plan_limit_in_both_modes(self):
        text = lines("0 HEAD", *(row for n in range(51) for row in (f"0 @I{n}@ INDI", f"1 NAME Orang {n}")))
        gratis, paid = self.tree("gratis"), self.tree()
        for tree, query in ((gratis, "?dry_run=1"), (gratis, ""), (paid, "?dry_run=1&target=new")):
            self.assertEqual(self.post(tree, query, text).status_code, 402)
        self.assertEqual(self.post(paid, "?dry_run=1", text).status_code, 200)

    def test_bad_files(self):
        tree = self.tree()
        res = self.post(tree, text="halo")
        self.assertEqual((res.status_code, res.data["code"]), (400, "not_gedcom"))
        res = self.post(tree, text="x" * (10 * 1024 * 1024 + 1))
        self.assertEqual((res.status_code, res.data["code"]), (400, "file_too_large"))
