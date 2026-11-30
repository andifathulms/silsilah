from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from billing.entitlements import effective_plan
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
        self.fill_people(150)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "One too many"})
        self.assertEqual(res.status_code, 402)
        self.assertEqual(res.data["code"], "plan_limit")
        self.assertEqual(res.data["limit"], "people")
        self.assertEqual(res.data["allowed"], 150)

    def test_archived_people_do_not_count(self):
        self.fill_people(150)
        Person.objects.filter(tree=self.tree).update(is_archived=True)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "Fits"})
        self.assertEqual(res.status_code, 201)

    def test_restoring_archived_person_respects_limit(self):
        self.fill_people(150)
        archived = Person.objects.create(tree=self.tree, name="Old", is_archived=True)
        res = self.client.patch(
            f"/api/trees/{self.tree.id}/people/{archived.id}/", {"is_archived": False}, format="json"
        )
        self.assertEqual(res.status_code, 402)

    def test_paid_plan_lifts_people_limit(self):
        self.tree.plan = "keluarga"
        self.tree.plan_expires_at = timezone.now() + timedelta(days=30)
        self.tree.save()
        self.fill_people(150)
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
        for i in range(5):
            u = User.objects.create_user(f"ed{i}", f"ed{i}@example.com", "pass12345")
            TreeMembership.objects.create(tree=self.tree, user=u, role=TreeMembership.ROLE_EDITOR)
        res = self.client.post(f"/api/trees/{self.tree.id}/invitations/", {"role": "editor"})
        self.assertEqual(res.status_code, 402)
        self.assertEqual(res.data["limit"], "editors")
        res = self.client.post(f"/api/trees/{self.tree.id}/invitations/", {"role": "viewer"})
        self.assertEqual(res.status_code, 201)

    def test_accepting_editor_invite_checks_slot(self):
        invite = Invitation.objects.create(tree=self.tree, role="editor", invited_by=self.owner)
        for i in range(5):
            u = User.objects.create_user(f"ed{i}", f"ed{i}@example.com", "pass12345")
            TreeMembership.objects.create(tree=self.tree, user=u, role=TreeMembership.ROLE_EDITOR)
        newcomer = User.objects.create_user("new", "new@example.com", "pass12345")
        self.client.force_authenticate(newcomer)
        res = self.client.post(f"/api/invitations/{invite.token}/accept/")
        self.assertEqual(res.status_code, 402)

    def test_tree_serializer_exposes_plan_and_entitlements(self):
        res = self.client.get(f"/api/trees/{self.tree.id}/")
        self.assertEqual(res.data["plan"]["code"], "gratis")
        self.assertEqual(res.data["entitlements"]["max_people"], 150)
        self.assertFalse(res.data["entitlements"]["hd_export"])
