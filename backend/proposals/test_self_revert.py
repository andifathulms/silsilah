"""BE-5: the author of an applied change may take it back for 15 minutes
after it was applied; after that only the tree's reviewer can."""
from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from people import structures
from people.models import Person
from people.tests.factory import build, member
from trees.models import Tree

from .models import ChangeRequest


class SelfRevertTests(APITestCase):
    def setUp(self):
        self.dewi = User.objects.create_user("dewi", "dewi@example.com", "pass12345")
        self.t = build(structures.uji2(), owner=self.dewi)
        self.tree = self.t.tree
        self.budi = member(self.tree, "budi", "editor")
        self.url = f"/api/trees/{self.tree.id}/change-requests/"

    def approval(self, mode):
        Tree.objects.filter(pk=self.tree.pk).update(approval_mode=mode)

    def add_person(self, user, name="Gilang"):
        self.client.force_authenticate(user)
        res = self.client.post(
            self.url,
            {"ops": [{"action": "create_person", "temp_ref": "new:1", "payload": {"name": name}}]},
            format="json",
        )
        self.assertIn(res.status_code, (201, 202), res.data)
        return res.data

    def applied_ago(self, cr_id, minutes):
        ChangeRequest.objects.filter(pk=cr_id).update(reviewed_at=timezone.now() - timedelta(minutes=minutes))

    def revert(self, user, cr_id):
        self.client.force_authenticate(user)
        return self.client.post(f"{self.url}{cr_id}/revert/")

    def test_the_author_reverts_within_15_minutes(self):
        self.approval(Tree.APPROVAL_OFF)
        cr = self.add_person(self.budi)
        self.applied_ago(cr["id"], 1)
        res = self.revert(self.budi, cr["id"])
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["status"], "reverted")
        self.assertTrue(Person.objects.get(pk=cr["refs"]["new:1"]).is_archived)

    def test_not_after_15_minutes(self):
        self.approval(Tree.APPROVAL_OFF)
        cr = self.add_person(self.budi)
        self.applied_ago(cr["id"], 16)
        self.assertEqual(self.revert(self.budi, cr["id"]).status_code, 403)

    def test_another_member_cannot(self):
        self.approval(Tree.APPROVAL_OFF)
        cr = self.add_person(self.budi)
        self.applied_ago(cr["id"], 1)
        other = member(self.tree, "eka", "editor")
        self.assertEqual(self.revert(other, cr["id"]).status_code, 403)

    def test_the_reviewer_reverts_at_any_time(self):
        self.approval(Tree.APPROVAL_OFF)
        cr = self.add_person(self.budi)
        self.applied_ago(cr["id"], 120)
        self.assertEqual(self.revert(self.dewi, cr["id"]).status_code, 200)

    def test_a_pending_request_is_withdrawn_not_reverted(self):
        self.approval(Tree.APPROVAL_CONTRIBUTORS)
        cr = self.add_person(self.budi)
        self.assertEqual(cr["status"], "pending")
        self.assertEqual(self.revert(self.budi, cr["id"]).status_code, 403)
        self.client.force_authenticate(self.dewi)
        res = self.client.post(f"{self.url}{cr['id']}/approve/")
        self.assertEqual(res.status_code, 200, res.data)
        self.applied_ago(cr["id"], 5)
        self.assertEqual(self.revert(self.budi, cr["id"]).status_code, 200)
