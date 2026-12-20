"""/family/ over the fixture families (spec-kinship §6.3, §1.10, §4.4)."""
from django.contrib.auth.models import User
from django.db import connection
from django.test import SimpleTestCase
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APITestCase

from people import structures
from people.kinship.family import family
from people.kinship.graph import TreeGraph
from people.management.commands.export_kin_cases import NO_DATA, plan_rows
from people.models import Person, Relationship
from people.tests.factory import build
from trees.models import TreeMembership



class Fixture:
    """One plan in memory, read by name."""

    def __init__(self, plan, audience="full", me=None, edit=None):
        self.people, self.links, self.ids = plan_rows(plan)
        if edit:
            edit(self)
        self.names = {pid: name for name, pid in self.ids.items()}
        self.graph = TreeGraph.from_rows(self.people, self.links, audience, self.ids.get(me))

    def person(self, name, gender, **values):
        pid = self.ids[name] = len(self.people) + 1
        self.people.append({**self.people[0], "id": pid, "name": name, "gender": gender, "is_living": True,
                            "birth_date": None, "death_date": None, "birth_order": None, **values})

    def parent(self, parent, child, **values):
        self.links.append({**NO_DATA, "id": len(self.links) + 1, "type": "parent_child",
                           "person_a": self.ids[parent], "person_b": self.ids[child], **values})

    def of(self, name):
        return family(self.graph, self.ids[name])

    def n(self, ids):
        return [self.names[i] for i in ids]

    def rows(self, rows, *keys):
        """[(name, value of each key)], with ids in the values turned into names."""
        def value(row, key):
            v = row[key]
            if key in ("via", "shared"):
                return self.n(v)
            return self.names.get(v, v) if key in ("through", "death_of") else v

        return [(self.names[r["id"]], *(value(r, k) for k in keys)) if keys else self.names[r["id"]] for r in rows]

    def also(self, relatives):
        return {self.names[int(k)]: v for k, v in relatives["also"].items()}


class FamilyTests(SimpleTestCase):
    maxDiff = None

    def test_uji1_three_marriages(self):
        t = Fixture(structures.uji1())
        hasan = t.of("Hasan")
        self.assertEqual(t.rows(hasan["parents"], "kind", "role"),
                         [("Abdullah", "bio", "father"), ("Fatimah", "bio", "mother")])
        self.assertEqual(t.rows(hasan["step_parents"]), ["Siti Aminah", "Khadijah"])
        self.assertEqual(t.rows(hasan["siblings"], "class", "order"), [
            ("Ahmad", "half_paternal", "older"), ("Aisyah", "half_paternal", "older"),
            ("Zainab", "half_paternal", "younger"), ("Ali", "half_paternal", "younger"),
            ("Ibrahim", "half_paternal", "younger"), ("Yusuf", "half_maternal", "older"),
        ])
        self.assertEqual(hasan["position"], {"n": 3, "of": 6, "scope": t.ids["Abdullah"], "basis": "birth_date"})
        self.assertEqual(t.rows(hasan["spouses"], "order", "status"), [("Nur Aini", 1, "ongoing")])

        abdullah = t.of("Abdullah")
        self.assertEqual(t.rows(abdullah["spouses"], "order", "status", "death_of", "concurrent"), [
            ("Siti Aminah", 1, "death", "Abdullah", True), ("Fatimah", 2, "death", "Abdullah", True),
            ("Khadijah", 3, "death", "Abdullah", True),
        ])
        self.assertEqual([(t.names[g["other_parent"]], t.rows(g["items"])) for g in abdullah["children"]], [
            ("Siti Aminah", ["Ahmad", "Aisyah"]), ("Fatimah", ["Hasan"]), ("Khadijah", ["Zainab", "Ali", "Ibrahim"]),
        ])
        self.assertEqual(t.rows(abdullah["step_children"], "via"), [("Yusuf", ["Fatimah"])])

        self.assertEqual(t.rows(t.of("Fatimah")["spouses"], "order", "status", "death_of", "concurrent"), [
            ("Umar", 1, "death", "Umar", False), ("Abdullah", 2, "death", "Abdullah", False),
        ])
        yusuf = t.of("Yusuf")
        self.assertEqual(t.rows(yusuf["siblings"], "class"), [
            ("Hasan", "half_maternal"), ("Ahmad", "step"), ("Aisyah", "step"), ("Zainab", "step"),
            ("Ali", "step"), ("Ibrahim", "step"),
        ])
        self.assertEqual(t.rows(yusuf["step_parents"]), ["Abdullah"])

        farhan = t.of("Farhan")
        self.assertEqual(t.rows(farhan["grandparents"], "side"), [("Abdullah", "father"), ("Fatimah", "father")])
        self.assertEqual(t.rows(farhan["piblings"], "side", "order", "by_marriage"), [
            ("Ahmad", "father", "older", False), ("Yusuf", "father", "older", False),
            ("Aisyah", "father", "older", False), ("Zainab", "father", "younger", False),
            ("Ali", "father", "younger", False), ("Ibrahim", "father", "younger", False),
        ])
        nur = t.of("Nur Aini")["in_laws"]
        self.assertEqual(t.rows(nur["parents"]), ["Abdullah", "Fatimah"])
        self.assertEqual({p for _n, p in t.rows(nur["siblings"], "path")}, {"spouse_sibling"})
        self.assertEqual(len(nur["siblings"]), 6)

    def test_uji2_divorce_and_remarriage(self):
        t = Fixture(structures.uji2())
        eko = t.of("Eko Prasetyo")
        self.assertEqual(t.rows(eko["siblings"], "class", "order"), [
            ("Dian Lestari", "full", "younger"), ("Fajar Santoso", "half_paternal", "younger"),
            ("Gita Hermawan", "half_maternal", "younger"), ("Hendra Hermawan", "step", "older"),
        ])
        self.assertEqual(t.rows(eko["step_parents"], "via"), [
            ("Citra Dewi", ["Budi Santoso"]), ("Dodi Hermawan", ["Ani Wulandari"]),
        ])
        self.assertEqual((eko["position"]["n"], eko["position"]["of"], eko["position"]["scope"]),
                         (1, 3, t.ids["Budi Santoso"]))
        self.assertEqual(eko["suggestions"]["co_parents"], [])
        gita = t.of("Gita Hermawan")
        self.assertEqual(t.rows(gita["siblings"], "class", "order"), [
            ("Hendra Hermawan", "half_paternal", "older"), ("Eko Prasetyo", "half_maternal", "older"),
            ("Dian Lestari", "half_maternal", "older"),
        ])
        self.assertEqual(gita["step_parents"], [])
        self.assertEqual(t.rows(t.of("Budi Santoso")["spouses"], "order", "status", "concurrent"), [
            ("Ani Wulandari", 1, "divorced", False), ("Citra Dewi", 2, "ongoing", False),
        ])

    def test_uji3_marrying_a_late_wifes_sister(self):
        t = Fixture(structures.uji3())
        joko = t.of("Joko")
        self.assertEqual(t.rows(joko["spouses"], "order", "status", "death_of"),
                         [("Sri", 1, "death", "Sri"), ("Tuti", 2, "ongoing", None)])
        self.assertEqual(t.rows(joko["siblings"], "class", "order"), [("Slamet", "full", "younger")])
        self.assertEqual(t.rows(joko["in_laws"]["parents"], "via"),
                         [("Pak Harjo", ["Sri", "Tuti"]), ("Bu Harjo", ["Sri", "Tuti"])])
        self.assertEqual(t.rows(joko["in_laws"]["siblings"]), ["Umi"])
        self.assertEqual(joko["in_laws"]["co_siblings"], [])
        self.assertEqual(t.also(joko)["Slamet"], ["in_laws.co_siblings"])
        self.assertNotIn("Agung", t.also(joko))  # his own child is nobody's niece by marriage

        agung = t.of("Agung")
        self.assertEqual(t.rows(agung["step_parents"]), ["Tuti"])
        self.assertEqual(t.also(agung)["Tuti"], ["piblings"])
        self.assertEqual(t.rows(agung["piblings"], "side", "order", "by_marriage"),
                         [("Slamet", "father", "younger", False), ("Umi", "mother", "younger", False)])
        self.assertEqual(t.rows(agung["cousins"], "double"), [("Bagus", True)])
        self.assertEqual(t.rows(agung["siblings"], "class", "order"),
                         [("Wati", "full", "younger"), ("Yanti", "half_paternal", "younger")])
        harjo = t.of("Pak Harjo")["in_laws"]
        self.assertEqual(t.rows(harjo["children"]), ["Joko", "Slamet"])
        self.assertEqual(t.rows(harjo["co_parents"]), ["Mbah Karto", "Mbah Painem"])

    def test_uji4_adopted_and_raised(self):
        t = Fixture(structures.uji4())
        putri = t.of("Putri Rahmawati")
        self.assertEqual(t.rows(putri["parents"], "kind", "role"), [
            ("Rahmat Hidayat", "adopted", "father"), ("Nur Fadilah", "adopted", "mother"),
            ("Tono", "bio", "father"), ("Sari", "bio", "mother"),
        ])
        self.assertEqual(t.n(putri["primary_parents"]), ["Rahmat Hidayat", "Nur Fadilah"])
        self.assertEqual(t.rows(putri["siblings"], "class", "order"), [("Rudi", "raised", "younger")])
        rudi = t.of("Rudi")
        self.assertEqual({kind for _n, kind in t.rows(rudi["parents"], "kind")}, {"raised"})
        self.assertEqual(t.n(rudi["primary_parents"]), ["Rahmat Hidayat", "Nur Fadilah"])
        self.assertIsNone(rudi["position"])
        self.assertEqual(t.rows(t.of("Andika Pratama")["in_laws"]["parents"]),
                         ["Rahmat Hidayat", "Nur Fadilah", "Tono", "Sari"])
        self.assertEqual(t.of("Nur Fadilah")["children"][-1]["kind"], "raised")

    def test_uji4_redacted(self):
        t = Fixture(structures.uji4(), audience="viewer")
        putri = t.of("Putri Rahmawati")
        self.assertEqual(t.rows(putri["parents"], "kind"), [("Rahmat Hidayat", None), ("Nur Fadilah", None)])
        self.assertEqual(t.of("Tono")["children"], [])

    def test_uji5_twins(self):
        t = Fixture(structures.uji5())
        rama = t.of("Rama")
        self.assertEqual(t.n(rama["twins"]), ["Shinta"])
        self.assertEqual(rama["position"], {"n": 1, "of": 7, "scope": t.ids["Agus Setiawan"], "basis": "birth_order"})
        self.assertEqual(t.rows(rama["siblings"][:1], "order", "twin"), [("Shinta", None, True)])
        aqil = t.of("Aqil")
        self.assertEqual((t.n(aqil["twins"]), aqil["position"]["n"]), (["Aqila", "Aqsa"], 4))
        self.assertEqual(t.of("Cahaya")["position"]["n"], 7)

    def test_twins_without_dates(self):
        def edit(t):
            for p in t.people:
                if p["name"] in ("Rama", "Shinta"):
                    p.update(birth_date=None, twin_group=1)

        t = Fixture(structures.uji5(), edit=edit)
        self.assertEqual(t.n(t.of("Rama")["twins"]), ["Shinta"])
        self.assertEqual(t.n(t.of("Shinta")["twins"]), ["Rama"])

    def test_uji6_married_cousins(self):
        t = Fixture(structures.uji6())
        dimas = t.of("Dimas")
        self.assertEqual(t.rows(dimas["spouses"]), ["Eka"])
        self.assertEqual(t.rows(dimas["piblings"], "by_marriage", "through"),
                         [("Bambang", False, None), ("Wulan", True, "Bambang")])
        self.assertEqual(t.also(dimas), {
            "Eka": ["cousins"], "Bambang": ["in_laws.parents"], "Wulan": ["in_laws.parents"],
        })
        self.assertEqual(t.rows(t.of("Fikri")["grandparents"], "side"), [
            ("Anton", "father"), ("Lina", "father"), ("Bambang", "mother"), ("Wulan", "mother"),
        ])

    def test_uji7_incomplete_parents(self):
        t = Fixture(structures.uji7())
        rizal = t.of("Rizal")
        self.assertEqual(t.rows(rizal["siblings"], "class", "order"), [("Ade", "one_parent_known", "younger")])
        self.assertEqual(t.rows(rizal["step_parents"]), ["Yuni"])
        self.assertEqual(rizal["suggestions"]["co_parents"], [])
        ilham = t.of("Ilham")
        self.assertEqual(t.rows(ilham["piblings"], "order", "by_marriage"), [
            ("Lestari", "older", False), ("Teguh", "younger", False), ("Dewi", "younger", False),
            ("Wahyu", "older", True), ("Yuni", "younger", True), ("Yanto", "younger", True),
        ])
        self.assertEqual(set(t.rows(ilham["cousins"])), {"Ayu", "Rizal", "Ade", "Bayu", "Salsa"})
        self.assertEqual((ilham["position"]["n"], ilham["position"]["of"]), (1, 1))
        salsa = t.of("Salsa")
        self.assertEqual(salsa["step_parents"], [])
        self.assertEqual(t.rows(salsa["siblings"], "class", "order"), [("Bayu", "half_maternal", "older")])

    def test_shared_unknown_father(self):
        def edit(t, father=True):
            t.person("Nanda", "female", birth_date="2000-01-01")
            t.parent("Siti Rohmah", "Nanda")
            if father:
                t.person("Ayah Ilham", "male", is_placeholder=True)
                t.parent("Ayah Ilham", "Ilham")
                t.parent("Ayah Ilham", "Nanda")

        t = Fixture(structures.uji7(), edit=edit)
        self.assertEqual(t.rows(t.of("Ilham")["siblings"], "class", "order"), [("Nanda", "full", "younger")])
        t = Fixture(structures.uji7(), edit=lambda t: edit(t, father=False))
        self.assertEqual(t.rows(t.of("Ilham")["siblings"], "class"), [("Nanda", "one_parent_known")])

    def test_co_parent_suggestions(self):
        def undated(t):
            for e in t.links:
                if e["type"] == "spouse" and e["person_b"] == t.ids["Yuni"]:
                    e["start_date"] = None

        t = Fixture(structures.uji7(), edit=undated)
        (row,) = t.of("Rizal")["suggestions"]["co_parents"]
        self.assertEqual((t.names[row["parent"]], t.names[row["suggested"]]), ("Teguh", "Yuni"))

        def motherless(t):
            t.links = [e for e in t.links if (e["type"], e["person_a"], e["person_b"])
                       != ("parent_child", t.ids["Fatimah"], t.ids["Hasan"])]

        t = Fixture(structures.uji1(), edit=motherless)
        self.assertEqual(t.of("Hasan")["suggestions"]["co_parents"], [])


class FamilyEndpointTests(APITestCase):
    def setUp(self):
        self.f = build(structures.uji4())
        self.viewer = User.objects.create_user("pembaca", "pembaca@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.f.tree, user=self.viewer, role="viewer")

    def get(self, name, user, path="family/"):
        self.client.force_authenticate(user)
        return self.client.get(f"/api/trees/{self.f.tree.id}/people/{self.f.id[name]}/{path}")

    def test_owner_and_viewer(self):
        owner = self.get("Putri Rahmawati", self.f.tree.owner).data
        self.assertEqual([p["kind"] for p in owner["parents"]], ["adopted", "adopted", "bio", "bio"])
        viewer = self.get("Putri Rahmawati", self.viewer).data
        self.assertEqual([(p["id"], p["kind"]) for p in viewer["parents"]],
                         [(self.f.id["Rahmat Hidayat"], None), (self.f.id["Nur Fadilah"], None)])
        self.assertEqual(self.get("Tono", self.viewer).data["children"], [])
        self.assertIn(self.get("Tono", None).status_code, (401, 403))

    def test_own_person_is_not_redacted(self):
        Person.objects.filter(pk=self.f.id["Putri Rahmawati"]).update(claimed_by=self.viewer)
        self.assertEqual(len(self.get("Putri Rahmawati", self.viewer).data["parents"]), 4)

    def test_archived(self):
        Person.objects.filter(pk=self.f.id["Rudi"]).update(is_archived=True)
        self.assertEqual(self.get("Rudi", self.f.tree.owner).status_code, 404)
        relatives = self.get("Nur Fadilah", self.f.tree.owner).data
        self.assertNotIn(self.f.id["Rudi"], [i["id"] for g in relatives["children"] for i in g["items"]])

    def test_old_endpoints(self):
        siblings = self.get("Putri Rahmawati", self.f.tree.owner, "siblings/").data
        self.assertEqual((siblings["full"], siblings["half"], len(siblings["classified"])), ([], [], 1))
        relatives = self.get("Alya", self.f.tree.owner, "relatives/").data
        self.assertEqual([p["name"] for p in relatives["parents"]], ["Andika Pratama", "Putri Rahmawati"])
        self.assertEqual([p["name"] for p in relatives["siblings_full"]], ["Raka"])
        self.assertEqual(len(relatives["grandparents"]), 4)

    def test_queries_do_not_grow_with_the_tree(self):
        def queries(f):
            self.client.force_authenticate(f.tree.owner)
            with CaptureQueriesContext(connection) as seen:
                self.client.get(f"/api/trees/{f.tree.id}/people/{min(f.id.values())}/family/")
            return len(seen)

        small = queries(self.f)
        big = build(structures.uji8(), bulk=True)
        self.assertEqual(queries(big), small)
        self.assertLessEqual(small, 8)
        self.assertGreater(Relationship.objects.filter(tree=big.tree).count(), 50)
