"""Share links for visitors: the summary behind the cover and the preview, and asking to join from a link."""
from django.contrib.auth.models import User
from django.core.cache import cache
from rest_framework.test import APITestCase

from people import structures
from people.models import Person, ShareLink
from people.tests.factory import build
from trees.models import JoinRequest, TreeMembership


def family():
    p = structures.Plan("rahman", "Keluarga Besar Rahman")
    bapak = p.person("Bapak Rahman", "L", "1940-03-12", "2015-06-01")
    ibu = p.person("Ibu Siti", "P", "~1943", "2020-01-15")
    ahmad = p.person("Ahmad Rahman", "L", "1965-11-02", order=1)
    dewi = p.person("Dewi Rahman", "P", "1968-04-19", order=2)
    nadia = p.person("Nadia", "P", "1967-02-10")
    rina = p.person("Rina", "P", "1972-09-30")
    budi = p.person("Budi", "L", "1992-01-05")
    p.marry(bapak, ibu, "1962-05-01", "2015-06-01", "death")
    p.marry(ahmad, nadia, "1990-06-01", "2001-03-15", "divorce")
    p.marry(ahmad, rina, "2003-07-20")
    p.kids([bapak, ibu], [ahmad, dewi])
    p.kids([ahmad, nadia], [budi])
    return p


class ShareCase(APITestCase):
    def setUp(self):
        cache.clear()
        self.t = build(family())
        self.t.owner.first_name = "Dewi Rahman"
        self.t.owner.save()
        self.guest = User.objects.create_user("gita77", "gita@example.com", "melati-1994", first_name="Gita")

    def link(self, root=None, **extra):
        return ShareLink.objects.create(tree=self.t.tree, root_person=self.t.p.get(root), created_by=self.t.owner, **extra)

    def ask(self, link, user=None, **body):
        self.client.force_authenticate(user or self.guest)
        return self.client.post(f"/api/share/{link.token}/join-request/", body, format="json")


class SummaryTests(ShareCase):
    def summary(self, link):
        return self.client.get(f"/api/share/{link.token}/summary/").json()

    def test_whole_tree(self):
        s = self.summary(self.link())
        self.assertEqual((s["tree_id"], s["tree_name"], s["people"], s["generations"], s["since"]),
                         (self.t.tree.id, "Keluarga Besar Rahman", 7, 3, 1940))
        self.assertEqual((s["shared_by"], s["allow_join"], s["kinship_style"], s["scope"]), ("Dewi", True, "umum", "whole_tree"))
        self.assertEqual(s["root_id"], self.t.id["Bapak Rahman"])
        self.assertEqual([(f["name"], f["birth_date"], f["birth_date_precision"]) for f in s["founders"]],
                         [("Bapak Rahman", "1940-03-12", "exact"), ("Ibu Siti", "1943-01-01", "about")])

    def test_a_hidden_marriage_never_makes_founders(self):
        s = self.summary(self.link("Ahmad Rahman"))
        self.assertEqual([f["name"] for f in s["founders"]], ["Ahmad Rahman", "Rina"])  # not Nadia: divorced, both living
        self.assertTrue(all(f["birth_date"] is None and f["_private_redacted"] for f in s["founders"]))
        self.assertNotIn("1965", str(s))

    def test_five_spouses_are_cut_to_four(self):
        abdullah = self.t.p["Bapak Rahman"]
        from people.models import Relationship
        for n in range(4):
            wife = Person.objects.create(tree=self.t.tree, name=f"Istri {n}", gender="female", is_living=False)
            Relationship.objects.create(tree=self.t.tree, type="spouse", person_a=abdullah, person_b=wife)
        s = self.summary(self.link())
        self.assertEqual((len(s["founders"]), s["more_founders"]), (5, 1))

    def test_empty_tree(self):
        Person.objects.all().delete()
        s = self.summary(self.link())
        self.assertEqual((s["people"], s["generations"], s["since"], s["root_id"], s["founders"]), (0, 0, None, None, []))


class ShareJoinTests(ShareCase):
    def test_needs_an_account(self):
        self.assertEqual(self.client.post(f"/api/share/{self.link().token}/join-request/").status_code, 401)

    def test_request_with_a_person_is_approved_as_viewer(self):
        link = self.link()
        res = self.ask(link, person=self.t.id["Budi"], message="  Saya cucu Pak Rahman.  ")
        self.assertEqual((res.status_code, res.json()["status"]), (200, "pending"))
        self.client.force_authenticate(self.t.owner)
        url = f"/api/trees/{self.t.tree.id}/join-requests/"
        item = self.client.get(url, {"status": "pending"}).json()[0]
        self.assertEqual((item["role"], item["code"], item["message"], item["via_share_link_by"], item["user_name"]),
                         ("viewer", None, "Saya cucu Pak Rahman.", "Dewi Rahman", "Gita"))
        self.assertEqual(self.client.post(f"{url}{item['id']}/approve/").status_code, 200)
        self.assertEqual(self.t.tree.role_for(self.guest), "viewer")
        self.assertEqual(Person.objects.get(pk=self.t.id["Budi"]).claimed_by, self.guest)

    def test_request_to_be_added_is_approved(self):
        res = self.ask(self.link(), new_person={"name": "Laila", "gender": "female", "parents": [self.t.id["Budi"]]})
        self.client.force_authenticate(self.t.owner)
        rid = res.json()["request"]
        self.assertEqual(self.client.post(f"/api/trees/{self.t.tree.id}/join-requests/{rid}/approve/").status_code, 200)
        laila = Person.objects.get(name="Laila")
        self.assertEqual((laila.gender, laila.claimed_by), ("female", self.guest))

    def test_only_people_inside_the_branch(self):
        res = self.ask(self.link("Budi"), person=self.t.id["Dewi Rahman"])
        self.assertIsNone(JoinRequest.objects.get(pk=res.json()["request"]).person)
        self.ask(self.link("Budi"), new_person={"name": "Laila", "parents": [self.t.id["Dewi Rahman"], self.t.id["Budi"]]})
        self.assertEqual(JoinRequest.objects.get().new_person["parents"], [self.t.id["Budi"]])

    def test_asking_again_updates_the_one_request(self):
        first = self.ask(self.link()).json()
        again = self.ask(self.link(), message="Halo").json()
        self.assertEqual((first["request"], first["created_at"]), (again["request"], again["created_at"]))
        self.assertEqual(JoinRequest.objects.get().message, "Halo")

    def test_member_and_closed_link(self):
        TreeMembership.objects.create(tree=self.t.tree, user=self.guest, role="viewer")
        self.assertEqual(self.ask(self.link()).json(), {"status": "member", "tree": self.t.tree.id, "role": "viewer"})
        res = self.ask(self.link(allow_join_requests=False))
        self.assertEqual((res.status_code, res.json()["code"]), (403, "join_closed"))

    def test_five_an_hour(self):
        link = self.link()
        self.assertEqual([self.ask(link).status_code for _ in range(6)], [200] * 5 + [429])
        self.assertEqual(self.ask(link).json()["code"], "too_many_requests")

    def test_only_the_owner_or_creator_switches_asking_off(self):
        link = self.link()
        url = f"/api/trees/{self.t.tree.id}/share-links/{link.id}/"
        TreeMembership.objects.create(tree=self.t.tree, user=self.guest, role="editor")
        self.client.force_authenticate(self.guest)
        self.assertEqual(self.client.patch(url, {"allow_join_requests": False}, format="json").status_code, 403)
        self.client.force_authenticate(self.t.owner)
        self.assertEqual(self.client.patch(url, {"allow_join_requests": "no"}, format="json").status_code, 400)
        res = self.client.patch(url, {"allow_join_requests": False, "root_person": self.t.id["Budi"]}, format="json")
        self.assertEqual((res.json()["allow_join_requests"], res.json()["root_person"]), (False, None))
        self.assertFalse(self.client.get(f"/api/share/{link.token}/").json()["allow_join"])
