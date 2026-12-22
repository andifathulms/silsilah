from django.contrib.auth.models import User
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APITestCase

from people.models import Person, Relationship, ShareLink
from people.tests.factory import member
from trees.models import JoinRequest, Tree, TreeMembership


class DisplayRefTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345", first_name="Ahmad")
        self.tree = Tree.objects.create(name="Keluarga Besar Rahman", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")

    def members(self):
        self.client.force_authenticate(self.owner)
        res = self.client.get(f"/api/trees/{self.tree.id}/members/")
        self.assertEqual(res.status_code, 200, res.data)
        return {m["username"]: m for m in res.data}

    def test_member_ref_uses_first_name_then_person_then_username(self):
        budi = member(self.tree, "budi", "editor")
        budi.first_name = "Budi"
        budi.save()
        citra = member(self.tree, "citra", "viewer")
        Person.objects.create(tree=self.tree, name="Citra", gender="female", claimed_by=citra)
        member(self.tree, "tanpanama", "viewer")
        rows = self.members()
        self.assertEqual(rows["budi"]["user_ref"], {"name": "Budi", "gender": ""})
        self.assertEqual(rows["citra"]["user_ref"], {"name": "Citra", "gender": "female"})
        self.assertEqual(rows["tanpanama"]["user_ref"]["name"], "Tanpanama")

    def test_member_person_name_has_titles(self):
        dewi = member(self.tree, "dewi", "editor")
        p = Person.objects.create(tree=self.tree, name="Dewi Rahman", title_suffix="S.Pd.", gender="female", claimed_by=dewi)
        row = self.members()["dewi"]
        self.assertEqual((row["person"], row["person_name"]), (p.id, "Dewi Rahman, S.Pd."))
        self.assertIsNone(self.members()["owner"]["person_name"])

    def test_join_request_hint(self):
        sari = Person.objects.create(tree=self.tree, name="Sari", gender="female")
        budi = Person.objects.create(tree=self.tree, name="Budi", gender="male")
        Relationship.objects.create(tree=self.tree, type="spouse", person_a=budi, person_b=sari)
        user = User.objects.create_user("sari", "sari@example.com", "pass12345")
        req = JoinRequest.objects.create(tree=self.tree, user=user, role="viewer", person=sari)
        self.client.force_authenticate(self.owner)
        url = f"/api/trees/{self.tree.id}/join-requests/"
        self.assertEqual(self.client.get(url).data[0]["person_hint"], "istri Budi")
        self.assertEqual(self.client.get(url).data[0]["user_ref"], {"name": "Sari", "gender": ""})

        ayah = Person.objects.create(tree=self.tree, name="Darmo", gender="male")
        ibu = Person.objects.create(tree=self.tree, name="Wati", gender="female")
        for parent in (ayah, ibu):
            Relationship.objects.create(tree=self.tree, type="parent_child", person_a=parent, person_b=sari)
        self.assertEqual(self.client.get(url).data[0]["person_hint"], "anak Darmo & Wati")
        req.person = None
        req.save()
        self.assertEqual(self.client.get(url).data[0]["person_hint"], "")

    def test_public_payload_has_no_account_refs(self):
        citra = member(self.tree, "citra", "viewer")
        Person.objects.create(tree=self.tree, name="Citra", gender="female", claimed_by=citra)
        link = ShareLink.objects.create(tree=self.tree, created_by=self.owner)
        self.client.force_authenticate(None)
        res = self.client.get(f"/api/share/{link.token}/")
        self.assertEqual(res.status_code, 200)
        self.assertNotIn("claimed_by_ref", res.content.decode())
        self.assertNotIn("_ref", res.content.decode())

    def test_refs_do_not_add_queries_per_row(self):
        def count(n):
            for i in range(n):
                user = member(self.tree, f"m{n}_{i}", "viewer")
                Person.objects.create(tree=self.tree, name=f"Orang {i}", claimed_by=user)
            self.client.force_authenticate(self.owner)
            with CaptureQueriesContext(connection) as ctx:
                self.client.get(f"/api/trees/{self.tree.id}/members/")
            TreeMembership.objects.filter(tree=self.tree).exclude(user=self.owner).delete()
            return len(ctx.captured_queries)

        self.assertEqual(count(3), count(10))


class TreeActivityTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.client.force_authenticate(self.owner)

    def make_tree(self, name):
        tree = Tree.objects.create(name=name, owner=self.owner)
        TreeMembership.objects.create(tree=tree, user=self.owner, role="owner")
        return tree

    def activity(self, tree):
        res = self.client.get("/api/trees/")
        rows = res.data["results"] if isinstance(res.data, dict) else res.data
        return next(t["last_activity_at"] for t in rows if t["id"] == tree.id)

    def test_activity_is_creation_then_latest_request(self):
        from datetime import timedelta

        from rest_framework.fields import DateTimeField

        from proposals.models import ChangeRequest

        tree = self.make_tree("Pohon A")
        self.assertEqual(self.activity(tree), DateTimeField().to_representation(tree.created_at))
        req = ChangeRequest.objects.create(tree=tree, author=self.owner)
        later = tree.created_at + timedelta(days=3)
        ChangeRequest.objects.filter(pk=req.pk).update(created_at=later)
        self.assertEqual(self.activity(tree), DateTimeField().to_representation(later))

    def test_queryset_is_one_query(self):
        from trees.views import TreeViewSet

        def evaluate():
            view = TreeViewSet()
            view.request = type("R", (), {"user": self.owner})()
            with self.assertNumQueries(1):
                list(view.get_queryset())

        for i in range(3):
            self.make_tree(f"Pohon {i}")
        evaluate()
        for i in range(5):
            self.make_tree(f"Pohon lagi {i}")
        evaluate()


class TreeNameTests(APITestCase):
    def test_name_is_trimmed_and_spaces_collapsed(self):
        user = User.objects.create_user("dewi", "d@example.com", "pass12345")
        self.client.force_authenticate(user)
        res = self.client.post("/api/trees/", {"name": "  Keluarga   Besar\tRahman "}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["name"], "Keluarga Besar Rahman")
        self.assertEqual(Tree.objects.get(pk=res.data["id"]).name, "Keluarga Besar Rahman")

    def test_blank_name_is_refused(self):
        user = User.objects.create_user("dewi", "d@example.com", "pass12345")
        self.client.force_authenticate(user)
        res = self.client.post("/api/trees/", {"name": "   "}, format="json")
        self.assertEqual(res.status_code, 400)
