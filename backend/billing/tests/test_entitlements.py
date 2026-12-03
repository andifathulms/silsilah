from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from billing.entitlements import effective_plan
from billing.plans import PLANS

FREE = PLANS["gratis"]
from people.models import Person
from trees.models import Invitation, Tree, TreeMembership


def make_tree(owner, **kw):
    tree = Tree.objects.create(name="Keluarga Uji", owner=owner, **kw)
    TreeMembership.objects.create(tree=tree, user=owner, role=TreeMembership.ROLE_OWNER)
    return tree


class PlanLimitTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.client.force_authenticate(self.owner)
        self.tree = make_tree(self.owner)

    def fill_people(self, n):
        Person.objects.bulk_create(
            [Person(tree=self.tree, name=f"P{i}") for i in range(n)]
        )

    def test_gratis_people_limit_returns_402_with_details(self):
        self.fill_people(FREE.max_people)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "One too many"})
        self.assertEqual(res.status_code, 402)
        self.assertEqual(res.data["code"], "plan_limit")
        self.assertEqual(res.data["limit"], "people")
        self.assertEqual(res.data["allowed"], FREE.max_people)

    def test_archived_people_do_not_count(self):
        self.fill_people(FREE.max_people)
        Person.objects.filter(tree=self.tree).update(is_archived=True)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "Fits"})
        self.assertEqual(res.status_code, 201)

    def test_restoring_archived_person_respects_limit(self):
        self.fill_people(FREE.max_people)
        archived = Person.objects.create(tree=self.tree, name="Old", is_archived=True)
        res = self.client.patch(
            f"/api/trees/{self.tree.id}/people/{archived.id}/", {"is_archived": False}, format="json"
        )
        self.assertEqual(res.status_code, 402)

    def test_paid_plan_lifts_people_limit(self):
        self.tree.plan = "keluarga"
        self.tree.plan_expires_at = timezone.now() + timedelta(days=30)
        self.tree.save()
        self.fill_people(FREE.max_people)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "Allowed"})
        self.assertEqual(res.status_code, 201)

    def test_expired_plan_falls_back_to_gratis(self):
        self.tree.plan = "keluarga"
        self.tree.plan_expires_at = timezone.now() - timedelta(days=1)
        self.assertEqual(effective_plan(self.tree).code, "gratis")

    def test_lifetime_plan_has_no_expiry(self):
        self.tree.plan = "warisan"
        self.tree.plan_expires_at = None
        self.assertEqual(effective_plan(self.tree).code, "warisan")

    def test_plan_cannot_be_set_through_tree_api(self):
        res = self.client.patch(
            f"/api/trees/{self.tree.id}/", {"plan": "paguyuban_plus"}, format="json"
        )
        self.assertIn(res.status_code, (200, 400))
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "gratis")

    def test_editor_limit_on_invite_links_but_viewers_are_free(self):
        # Gratis has no editors at all; viewers are always free.
        res = self.client.post(f"/api/trees/{self.tree.id}/invitations/", {"role": "editor"})
        self.assertEqual(res.status_code, 402)
        self.assertEqual(res.data["limit"], "editors")
        res = self.client.post(f"/api/trees/{self.tree.id}/invitations/", {"role": "viewer"})
        self.assertEqual(res.status_code, 201)

    def test_accepting_editor_invite_checks_slot(self):
        invite = Invitation.objects.create(tree=self.tree, role="editor", invited_by=self.owner)
        newcomer = User.objects.create_user("new", "new@example.com", "pass12345")
        self.client.force_authenticate(newcomer)
        res = self.client.post(f"/api/invitations/{invite.token}/accept/")
        # No editor slot on Gratis: they join as a viewer instead of failing.
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data["downgraded"])
        self.assertEqual(self.tree.role_for(newcomer), "viewer")

    def test_tree_serializer_exposes_plan_and_entitlements(self):
        res = self.client.get(f"/api/trees/{self.tree.id}/")
        self.assertEqual(res.data["plan"]["code"], "gratis")
        self.assertEqual(res.data["entitlements"]["max_people"], FREE.max_people)
        self.assertEqual(res.data["entitlements"]["max_generations"], FREE.max_generations)
        self.assertFalse(res.data["entitlements"]["gallery"])
        self.assertFalse(res.data["entitlements"]["hd_export"])


class NewFreeLimitTests(APITestCase):
    """Gratis: 4 generations, 50 people, no editors, no gallery; the profile
    photo stays free."""

    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.client.force_authenticate(self.owner)
        self.tree = make_tree(self.owner)
        self.url = f"/api/trees/{self.tree.id}/change-requests/"

    def chain(self, n):
        people = [Person.objects.create(tree=self.tree, name=f"G{i}") for i in range(n)]
        from people.models import Relationship

        for a, b in zip(people, people[1:]):
            Relationship.objects.create(tree=self.tree, type="parent_child", person_a=a, person_b=b)
        return people

    def add_child(self, parent):
        return self.client.post(
            self.url,
            {"ops": [
                {"action": "create_person", "temp_ref": "new:1", "payload": {"name": "Next"}},
                {"action": "create_relationship",
                 "payload": {"type": "parent_child", "person_a": parent.id, "person_b": "new:1"}},
            ]},
            format="json",
        )

    def test_fifth_generation_needs_upgrade(self):
        people = self.chain(4)
        res = self.add_child(people[-1])
        self.assertEqual(res.status_code, 402)
        self.assertEqual(res.data["limit"], "generations")
        self.assertFalse(Person.objects.filter(name="Next").exists())  # rolled back
        # Adding within the existing depth (a sibling) is fine.
        self.assertEqual(self.add_child(people[-2]).status_code, 201)
        # So is going deeper on a paid plan.
        self.tree.plan = "keluarga"
        self.tree.save()
        self.assertEqual(self.add_child(people[-1]).status_code, 201)

    def test_direct_relationship_endpoint_checks_generations(self):
        people = self.chain(4)
        extra = Person.objects.create(tree=self.tree, name="Above")
        res = self.client.post(
            f"/api/trees/{self.tree.id}/relationships/",
            {"type": "parent_child", "person_a": extra.id, "person_b": people[0].id},
        )
        self.assertEqual(res.status_code, 402)

    def test_lapsed_tree_over_limit_can_still_be_edited(self):
        self.tree.plan = "keluarga"
        self.tree.save()
        people = self.chain(6)
        self.tree.plan_expires_at = timezone.now() - timedelta(days=1)
        self.tree.save()
        res = self.client.post(
            self.url,
            {"ops": [{"action": "update_person", "target_person": people[0].id, "payload": {"notes": "x"}}]},
            format="json",
        )
        self.assertEqual(res.status_code, 201)

    def test_editors_on_lapsed_plan_only_suggest(self):
        editor = User.objects.create_user("ed", "ed@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=editor, role=TreeMembership.ROLE_EDITOR)
        p = Person.objects.create(tree=self.tree, name="Darmo", is_living=False)
        self.client.force_authenticate(editor)
        self.assertIsNone(self.client.get(f"/api/trees/{self.tree.id}/").data["my_write_mode"])
        res = self.client.post(
            self.url,
            {"ops": [{"action": "update_person", "target_person": p.id, "payload": {"notes": "x"}}]},
            format="json",
        )
        self.assertEqual(res.status_code, 202)
        self.assertEqual(res.data["kind"], "suggestion")
        res = self.client.post(f"/api/trees/{self.tree.id}/people/{p.id}/events/", {"type": "other", "title": "x"})
        self.assertEqual(res.status_code, 402)

    def test_gallery_is_premium_but_profile_photo_is_free(self):
        import shutil
        import tempfile

        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.test import override_settings

        tmp = tempfile.mkdtemp()
        p = Person.objects.create(tree=self.tree, name="Darmo")
        png = (b"\x89PNG\r\n\x1a\n" + b"\x00" * 64)
        try:
            with override_settings(MEDIA_ROOT=tmp):
                res = self.client.post(
                    f"/api/trees/{self.tree.id}/people/{p.id}/media/",
                    {"image": SimpleUploadedFile("a.png", png, content_type="image/png")},
                )
                self.assertEqual(res.status_code, 402)
                self.assertEqual(res.data["limit"], "gallery")
                res = self.client.post(
                    f"/api/trees/{self.tree.id}/people/{p.id}/photo/",
                    {"photo": SimpleUploadedFile("a.png", png, content_type="image/png")},
                )
                self.assertEqual(res.status_code, 200, res.data)
                self.assertTrue(res.data["photo"])
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


class SuperadminPlanTests(APITestCase):
    """A superadmin's trees always have the top plan; Tree.plan is untouched."""

    def test_superadmin_trees_are_top_plan(self):
        from django.contrib.auth.models import User
        from billing.entitlements import effective_plan
        from trees.models import Tree

        boss = User.objects.create_superuser("bos-plan", "b@contoh.id", "x-Strong-pass-91")
        member = User.objects.create_user("biasa", password="x-Strong-pass-91")
        mine = Tree.objects.create(name="Punya bos", owner=boss)
        theirs = Tree.objects.create(name="Punya biasa", owner=member)
        self.assertEqual(effective_plan(mine).code, "paguyuban_plus")
        self.assertEqual(mine.plan, "gratis")
        self.assertEqual(effective_plan(theirs).code, "gratis")
        boss.is_superuser = False
        boss.save()
        self.assertEqual(effective_plan(mine).code, "gratis")
