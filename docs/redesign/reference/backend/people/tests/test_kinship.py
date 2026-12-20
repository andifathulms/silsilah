"""relate() over the fixture families (spec-kinship §6.4). The words for these
answers are tested in frontend/lib/kin-words.test.mjs."""
from django.core.management import call_command
from django.test import SimpleTestCase
from rest_framework.test import APITestCase

from people import structures
from people.kinship.graph import TreeGraph
from people.kinship.relate import BLANK, relate
from people.management.commands.export_kin_cases import plan_rows
from people.tests.factory import build

# fixture | me | other | type | signature | facts
CASES = """
1|Hasan|Yusuf|blood|U1 D1|half=maternal order=older
1|Ahmad|Fatimah|affinal|U1 S|step=parent
1|Yusuf|Abdullah|affinal|U1 S|step=parent
1|Hasan|Umar|affinal|U1 S|before_birth=True spouse_status=death step=None
1|Siti Aminah|Fatimah|affinal|S S|overlap_known=True
1|Nur Aini|Abdullah|affinal|S U1|
1|Abdullah|Nur Aini|affinal|D1 S|
1|Farhan|Zainab|blood|U2 D1|side=father order=older line_order=younger
1|Yusuf|Zainab|affinal|U1 S D1|step=sibling
2|Eko Prasetyo|Citra Dewi|affinal|U1 S|step=parent
2|Eko Prasetyo|Hendra Hermawan|affinal|U1 S D1|step=sibling
2|Eko Prasetyo|Dian Lestari|blood|U1 D1|half=None order=younger
2|Gita Hermawan|Budi Santoso|affinal|U1 S|before_birth=True spouse_status=divorced
2|Fajar Santoso|Gita Hermawan|affinal|U1 S D1|step=None
2|Citra Dewi|Ani Wulandari|affinal|S S|overlap_known=False
3|Agung|Tuti|blood|U2 D1|side=mother line_order=younger also=affinal:U1_S:parent
3|Agung|Slamet|blood|U2 D1|side=father line_order=younger
3|Wati|Yanti|blood|U1 D1|half=paternal order=younger also=blood:U2_D2:None
3|Yanti|Bagus|blood|U2 D2|double=True
3|Joko|Umi|affinal|U1 D1 S|line_order=younger
3|Slamet|Tuti|affinal|U1 D1 S|line_order=older
3|Joko|Pak Harjo|affinal|S U1|via=Tuti
3|Pak Harjo|Mbah Karto|affinal|D1 S U1|via=Tuti
3|Tuti|Sri|blood|U1 D1|half=None order=older also=affinal:S_S:None
4|Putri Rahmawati|Rahmat Hidayat|blood|U1|adoptive=True
4|Rahmat Hidayat|Putri Rahmawati|blood|D1|adoptive=True
4|Putri Rahmawati|Tono|blood|U1|adoptive=False
4|Putri Rahmawati|Rudi|asuh|U1 RD1|asuh=sibling
4|Rudi|Nur Fadilah|asuh|RU1|asuh=parent
4|Nur Fadilah|Rudi|asuh|RD1|asuh=child
4|Andika Pratama|Tono|affinal|S U1|
4|Tono|Sari|affinal|D1 U1|
4|Rahmat Hidayat|Alya|blood|D2|adoptive=False
5|Rama|Shinta|blood|U1 D1|twin=True order=None
5|Bima|Cahaya|blood|U1 D1|order=younger
6|Dimas|Eka|spouse|S|spouse_status=ongoing also=blood:U2_D2:None
6|Fikri|Mbah Sastro|blood|U3|
6|Fikri|Bambang|blood|U2|also=blood:U3_D1:None
6|Bambang|Fikri|blood|D2|also=blood:U1_D3:None
6|Dimas|Wulan|affinal|S U1|
6|Lina|Wulan|affinal|D1 S U1|
7|Bayu|Yanto|affinal|U1 S|step=parent
7|Salsa|Hendro|affinal|U1 S|before_birth=True spouse_status=ended
7|Rizal|Yuni|affinal|U1 S|step=parent
7|Rizal|Ade|blood|U1 D1|one_parent_known=True order=younger gender=
7|Wahyu|Suparmi|affinal|S U1|
7|Ayu|Ilham|blood|U2 D2|
7|Ilham|Yanto|affinal|U2 D1 S|side=mother
"""


def load(number, audience="full"):
    people, links, ids = plan_rows(getattr(structures, f"uji{number}")())
    return TreeGraph.from_rows(people, links, audience), ids


def fact(kin, key, names):
    if key == "via":
        return names[kin["path"][1]]
    if key == "also":
        also = kin["also"]
        return also and f"{also['type']}:{also['signature'].replace(' ', '_')}:{also['step']}"
    return str(kin[key])


class RelateTests(SimpleTestCase):
    def test_table(self):
        for line in CASES.strip().splitlines():
            number, me, other, type_, signature, facts = line.split("|")
            graph, ids = load(number)
            names = {pid: name for name, pid in ids.items()}
            kin = relate(graph, ids[me], ids[other])
            with self.subTest(f"{me} -> {other}"):
                self.assertEqual((kin["type"], kin["signature"]), (type_, signature))
                self.assertEqual(len(kin["path"]), len(kin["hops"]) + 1)
                for key, value in (f.split("=") for f in facts.split()):
                    self.assertEqual(fact(kin, key, names), value, key)

    def test_redacted(self):
        graph, ids = load(4, "viewer")
        self.assertEqual(relate(graph, ids["Tono"], ids["Putri Rahmawati"]), {**BLANK, "gender": "F"})

    def test_self(self):
        graph, ids = load(1)
        kin = relate(graph, ids["Hasan"], ids["Hasan"])
        self.assertEqual((kin["type"], kin["path"], kin["also"]), ("self", [ids["Hasan"]], None))

    def test_cases_file_is_current(self):
        call_command("export_kin_cases", check=True, verbosity=0)


class RelationshipToTests(APITestCase):
    def get(self, f, me, other):
        self.client.force_authenticate(f.tree.owner)
        return self.client.get(f"/api/trees/{f.tree.id}/people/{f.id[me]}/relationship-to/{f.id[other]}/").data

    def test_old_keys_stay(self):
        one = build(structures.uji1())
        sibling = self.get(one, "Hasan", "Yusuf")
        self.assertEqual((sibling["kind"], sibling["up"], sibling["down"], sibling["label"]), ("sibling", 1, 1, "brother"))
        self.assertEqual(sibling["kin"]["half"], "maternal")
        step = self.get(one, "Ahmad", "Fatimah")
        self.assertEqual((step["kind"], step["kin"]["step"]), ("unrelated", "parent"))
        six = build(structures.uji6())
        wife = self.get(six, "Dimas", "Eka")
        self.assertEqual((wife["kind"], wife["sentence"]), ("spouse", "Eka is Dimas's wife."))
