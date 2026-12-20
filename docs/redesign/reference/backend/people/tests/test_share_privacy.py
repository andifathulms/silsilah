"""Share links and the support view: redacted links, and the ranks the tree
engine orders them with (DECISIONS §11.13)."""
from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from people import structures
from people.models import ShareLink
from people.tests.factory import build

PC, SP = "parent_child", "spouse"


def rahman():
    """Keluarga Besar Rahman, the canvas family (BOARDS §1.2-§1.4)."""
    p = structures.Plan("rahman", "Keluarga Besar Rahman")
    bapak = p.person("Bapak Rahman", "L", "1940-03-12", "2015-06-01")
    ibu = p.person("Ibu Siti", "P", "~1943", "2020-01-15")
    ahmad = p.person("Ahmad Rahman", "L", "1965-11-02", order=1)
    dewi = p.person("Dewi Rahman", "P", "1968-04-19", order=2)
    nadia = p.person("Nadia", "P", "1967-02-10")
    rina = p.person("Rina", "P", "1972-09-30")
    budi = p.person("Budi", "L", "1992-01-05")
    citra = p.person("Citra", "P", "1994-10-11")
    eka = p.person("Eka", "P", "2005-12-01")
    fajar = p.person("Fajar", "L", "2008-05-14")
    gita = p.person("Gita", "P", "1993-07-07")
    hana = p.person("Hana", "P", "2020-02-20")
    p.marry(bapak, ibu, "1962-05-01", "2015-06-01", "death")
    p.marry(ahmad, nadia, "1990-06-01", "2001-03-15", "divorce")
    p.marry(ahmad, rina, "2003-07-20")
    p.marry(budi, gita, "2018-11-11")
    p.kids([bapak, ibu], [ahmad, dewi])
    p.kids([ahmad, nadia], [budi, citra])
    p.kids([ahmad, rina], [eka])
    p.kids([ahmad, rina], [fajar], bio=False, kind="adopted")
    p.kids([budi, gita], [hana])
    return p


class ShareCase(APITestCase):
    def share(self, plan, root=None):
        self.t = build(plan)
        link = ShareLink.objects.create(tree=self.t.tree, root_person=self.t.p.get(root), created_by=self.t.owner)
        res = self.client.get(f"/api/share/{link.token}/")
        self.assertEqual(res.status_code, 200)
        return res.json()

    def marriage(self, data, a, b):
        ids = {self.t.id[a], self.t.id[b]}
        return next(
            (r for r in data["relationships"] if r["type"] == SP and {r["person_a"], r["person_b"]} == ids), None
        )

    def ranks(self, data):
        return {p["name"]: p["sibling_rank"] for p in data["people"]}

    def per_person(self, **by_name):
        return {str(self.t.id[name.replace("_", " ")]): n for name, n in by_name.items()}


class RahmanShareTests(ShareCase):
    def test_public_payload_hides_the_divorce_but_keeps_the_order(self):
        data = self.share(rahman())
        self.assertIsNone(self.marriage(data, "Ahmad Rahman", "Nadia"))
        self.assertEqual(
            data["coparents"],
            [{
                "person_a": self.t.id["Ahmad Rahman"], "person_b": self.t.id["Nadia"],
                "marriage_rank": self.per_person(Ahmad_Rahman=1, Nadia=1),
            }],
        )
        second = self.marriage(data, "Ahmad Rahman", "Rina")
        self.assertEqual(second["marriage_rank"], self.per_person(Ahmad_Rahman=2, Rina=1))
        self.assertEqual(
            (second["start_date"], second["end_date"], second["end_reason"], second["_redacted"]),
            (None, None, None, True),
        )
        self.assertEqual(
            self.ranks(data),
            {"Ahmad Rahman": 1, "Dewi Rahman": 2, "Budi": 1, "Citra": 2, "Eka": 1, "Fajar": 2, "Hana": 1,
             "Bapak Rahman": None, "Ibu Siti": None, "Nadia": None, "Rina": None, "Gita": None},
        )
        fajar = [r for r in data["relationships"] if r["type"] == PC and r["person_b"] == self.t.id["Fajar"]]
        self.assertEqual([r["is_biological"] for r in fajar], [None, None])
        founders = self.marriage(data, "Bapak Rahman", "Ibu Siti")  # both deceased: public
        self.assertEqual((founders["start_date"], founders["end_reason"]), ("1962-05-01", "death"))
        self.assertNotIn("divorce", str(data))

    def test_a_branch_link_keeps_whole_tree_ranks(self):
        """Ahmad's branch has no parents of his in it, yet he stays child 1."""
        data = self.share(rahman(), root="Ahmad Rahman")
        self.assertNotIn("Dewi Rahman", self.ranks(data))
        self.assertEqual(self.ranks(data)["Ahmad Rahman"], 1)
        self.assertEqual(self.marriage(data, "Ahmad Rahman", "Rina")["marriage_rank"][str(self.t.id["Ahmad Rahman"])], 2)


class UjiShareTests(ShareCase):
    def test_deceased_couples_stay_public(self):
        data = self.share(structures.uji1())
        row = self.marriage(data, "Umar", "Fatimah")
        self.assertEqual((row["start_date"], row["end_reason"]), ("1946-01-20", "death"))
        self.assertNotIn("_redacted", row)
        self.assertIsNone(self.marriage(data, "Hasan", "Nur Aini")["start_date"])
        wives = [self.marriage(data, "Abdullah", w)["marriage_rank"] for w in ("Siti Aminah", "Fatimah", "Khadijah")]
        self.assertEqual([r[str(self.t.id["Abdullah"])] for r in wives], [1, 2, 3])
        self.assertEqual(wives[1][str(self.t.id["Fatimah"])], 2)  # her second marriage too

    def test_a_deceased_childs_links_are_unchanged(self):
        data = self.share(structures.uji5())
        kids = {r["person_b"]: r for r in data["relationships"] if r["type"] == PC}
        self.assertIs(kids[self.t.id["Cahaya"]]["is_biological"], True)
        self.assertIsNone(kids[self.t.id["Bima"]]["is_biological"])
        ranks = self.ranks(data)
        order = sorted((n, name) for name, n in ranks.items() if n)
        self.assertEqual([name for _, name in order], ["Rama", "Shinta", "Aqila", "Aqil", "Aqsa", "Bima", "Cahaya"])


class SupportViewTests(ShareCase):
    def view(self, *, superuser):
        self.t = build(rahman())
        staff = User.objects.create_user("staf", "staf@example.com", "pass12345", is_staff=True, is_superuser=superuser)
        self.client.force_authenticate(staff)
        base = f"/api/staff/trees/{self.t.tree.id}/support"
        if not superuser:
            self.assertEqual(self.client.post(f"{base}/", {"reason": "Bantu pengurus"}).status_code, 201)
        res = self.client.get(f"{base}/view/")
        self.assertEqual(res.status_code, 200, res.data)
        return res.json()

    def test_support_session_is_viewer_level(self):
        data = self.view(superuser=False)
        self.assertIsNone(self.marriage(data, "Ahmad Rahman", "Nadia"))
        self.assertEqual(len(data["coparents"]), 1)
        self.assertEqual(self.ranks(data)["Citra"], 2)

    def test_superadmin_sees_links_unredacted_with_ranks(self):
        data = self.view(superuser=True)
        row = self.marriage(data, "Ahmad Rahman", "Nadia")
        self.assertEqual((row["end_reason"], row["marriage_rank"]), ("divorce", self.per_person(Ahmad_Rahman=1, Nadia=1)))
        self.assertEqual(data["coparents"], [])
