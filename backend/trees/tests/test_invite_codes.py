from datetime import timedelta

from django.contrib.auth.models import User
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from trees.models import Invitation, Tree, TreeMembership, normalize_code


class InviteCodeTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Besar Darmo", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.guest = User.objects.create_user("guest", "g@example.com", "pass12345")
        self.base = f"/api/trees/{self.tree.id}/invitations/"

    def create(self, **body):
        self.client.force_authenticate(self.owner)
        res = self.client.post(self.base, body, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        return res.data

    def join(self, code, user=None):
        self.client.force_authenticate(user or self.guest)
        return self.client.post(f"/api/join/{code}/accept/")

    def test_code_shape_and_defaults(self):
        viewer = self.create(role="viewer")
        self.assertTrue(viewer["code"].startswith("DARMO"))
        self.assertEqual(viewer["display_code"], f"{viewer['code'][:-6]}-{viewer['code'][-6:]}")
        self.assertIsNone(viewer["max_uses"])
        self.assertFalse(viewer["needs_approval"])
        editor = self.create(role="editor")
        self.assertEqual(editor["max_uses"], 1)
        self.assertTrue(editor["needs_approval"])
        days = (Invitation.objects.get(pk=editor["id"]).expires_at - timezone.now()).days
        self.assertIn(days, (6, 7))

    def test_typed_code_is_forgiving(self):
        code = self.create(role="viewer")["display_code"]
        self.assertEqual(normalize_code(f"  {code.lower()} "), code.replace("-", ""))
        res = self.join(code.lower().replace("-", " "))
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(self.tree.role_for(self.guest), "viewer")

    def test_preview_by_code_shows_only_the_basics(self):
        code = self.create(role="viewer", label="untuk keluarga Pakde")["code"]
        self.client.force_authenticate(None)
        data = self.client.get(f"/api/join/{code}/").data
        self.assertEqual(data["tree"]["name"], "Keluarga Besar Darmo")
        self.assertEqual(data["role"], "viewer")
        self.assertNotIn("people", data)

    def test_uses_expiry_and_revoke(self):
        inv = self.create(role="viewer", max_uses=1)
        self.assertEqual(self.join(inv["code"]).status_code, 200)
        other = User.objects.create_user("o2", "o2@example.com", "pass12345")
        res = self.join(inv["code"], other)
        self.assertEqual((res.status_code, res.data["code"]), (410, "used_up"))

        inv2 = self.create(role="viewer")
        Invitation.objects.filter(pk=inv2["id"]).update(expires_at=timezone.now() - timedelta(minutes=1))
        self.assertEqual(self.join(inv2["code"], other).data["code"], "expired")

        inv3 = self.create(role="viewer")
        self.client.post(f"{self.base}{inv3['id']}/revoke/")
        self.assertEqual(self.join(inv3["code"], other).data["code"], "revoked")

    def test_rejoining_never_lowers_a_role(self):
        TreeMembership.objects.create(tree=self.tree, user=self.guest, role="editor")
        code = self.create(role="viewer")["code"]
        self.assertEqual(self.join(code).data["role"], "editor")
        self.assertEqual(Invitation.objects.get(code=code).uses, 0)

    def test_wrong_codes_are_rate_limited(self):
        self.client.force_authenticate(self.guest)
        for _ in range(10):
            self.assertEqual(self.client.get("/api/join/NOPE-AAAAAA/").status_code, 404)
        self.assertEqual(self.client.get("/api/join/NOPE-AAAAAA/").status_code, 429)

    def test_old_links_still_work(self):
        inv = Invitation.objects.create(tree=self.tree, role="viewer", invited_by=self.owner)
        self.assertTrue(inv.code)
        self.client.force_authenticate(self.guest)
        self.assertEqual(self.client.post(f"/api/invitations/{inv.token}/accept/").status_code, 200)

    def test_editor_codes_need_a_paid_plan(self):
        self.tree.plan = "gratis"
        self.tree.save()
        self.client.force_authenticate(self.owner)
        res = self.client.post(self.base, {"role": "editor"}, format="json")
        self.assertEqual(res.status_code, 402)
        self.assertEqual(self.client.post(self.base, {"role": "viewer"}, format="json").status_code, 201)

    def test_person_must_be_in_this_tree(self):
        from people.models import Person

        elsewhere = Tree.objects.create(name="Other", owner=self.owner)
        stranger = Person.objects.create(tree=elsewhere, name="X")
        self.client.force_authenticate(self.owner)
        res = self.client.post(self.base, {"role": "viewer", "person": stranger.id}, format="json")
        self.assertEqual(res.status_code, 400)


class EmailInviteTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Besar Darmo", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.client.force_authenticate(self.owner)

    def test_new_email_gets_a_single_use_code(self):
        from django.core import mail

        res = self.client.post(f"/api/trees/{self.tree.id}/invite/", {"email": "pakde@example.com", "role": "viewer"})
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["result"], "code_sent")
        self.assertTrue(res.data["emailed"])
        inv = Invitation.objects.get(email="pakde@example.com")
        self.assertEqual(inv.max_uses, 1)
        self.assertEqual(mail.outbox[0].to, ["pakde@example.com"])
        self.assertIn(res.data["display_code"], mail.outbox[0].body)

        newcomer = User.objects.create_user("pakde", "pakde@example.com", "pass12345")
        self.client.force_authenticate(newcomer)
        self.assertEqual(self.client.post(f"/api/join/{inv.code}/accept/").data["status"], "joined")

    def test_existing_account_is_added_and_told(self):
        from django.core import mail

        rina = User.objects.create_user("rina", "rina@example.com", "pass12345")
        res = self.client.post(f"/api/trees/{self.tree.id}/invite/", {"email": "RINA@example.com", "role": "editor"})
        self.assertEqual(res.data["result"], "added")
        self.assertEqual(self.tree.role_for(rina), "editor")
        self.assertIn("ditambahkan", mail.outbox[0].subject)


class MainLineTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")

    def test_owner_pins_the_main_line_founder(self):
        from people.models import Person

        mahmud = Person.objects.create(tree=self.tree, name="Andi Mahmud Gaffar")
        self.client.force_authenticate(self.owner)
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"main_root": mahmud.id}, format="json")
        self.assertEqual(res.data["main_root"], mahmud.id)
        other_tree = Tree.objects.create(name="X", owner=self.owner)
        stranger = Person.objects.create(tree=other_tree, name="S")
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"main_root": stranger.id}, format="json")
        self.assertEqual(res.status_code, 400)
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"main_root": None}, format="json")
        self.assertIsNone(res.data["main_root"])

    def test_only_owner_pins(self):
        from people.models import Person

        editor = User.objects.create_user("ed", "ed@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=editor, role="editor")
        p = Person.objects.create(tree=self.tree, name="P")
        self.client.force_authenticate(editor)
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"main_root": p.id}, format="json")
        self.assertEqual(res.status_code, 403)
