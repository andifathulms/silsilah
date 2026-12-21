"""BE-6: one request per user action. The same idempotency key from the same
author on the same tree within 24 hours returns the first request."""
import uuid
from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from people import structures
from people.models import Person
from people.tests.factory import build, member
from trees.models import Tree

from .models import ChangeRequest

OPS = [{"action": "create_person", "temp_ref": "new:1", "payload": {"name": "Gilang"}}]


class IdempotencyTests(APITestCase):
    def setUp(self):
        self.dewi = User.objects.create_user("dewi", "dewi@example.com", "pass12345")
        self.t = build(structures.uji2(), owner=self.dewi)
        self.tree = self.t.tree
        self.budi = member(self.tree, "budi", "editor")
        self.url = f"/api/trees/{self.tree.id}/change-requests/"

    def post(self, user, key=None):
        self.client.force_authenticate(user)
        body = {"ops": OPS}
        if key is not None:
            body["idempotency_key"] = key
        return self.client.post(self.url, body, format="json")

    def gilangs(self):
        return Person.objects.filter(tree=self.tree, name="Gilang").count()

    def test_the_same_key_twice_makes_one_request(self):
        key = str(uuid.uuid4())
        first, second = self.post(self.dewi, key), self.post(self.dewi, key)
        self.assertEqual((first.status_code, second.status_code), (201, 200), second.data)
        self.assertEqual(second.data["id"], first.data["id"])
        self.assertEqual(second.data["refs"], first.data["refs"])
        self.assertEqual(ChangeRequest.objects.filter(tree=self.tree).count(), 1)
        self.assertEqual(self.gilangs(), 1)

    def test_a_pending_request_is_returned_too(self):
        Tree.objects.filter(pk=self.tree.pk).update(approval_mode=Tree.APPROVAL_CONTRIBUTORS)
        key = str(uuid.uuid4())
        first, second = self.post(self.budi, key), self.post(self.budi, key)
        self.assertEqual((first.status_code, second.status_code), (202, 200), second.data)
        self.assertEqual(second.data["id"], first.data["id"])

    def test_one_key_from_two_authors_makes_two_requests(self):
        Tree.objects.filter(pk=self.tree.pk).update(approval_mode=Tree.APPROVAL_OFF)
        key = str(uuid.uuid4())
        first, second = self.post(self.dewi, key), self.post(self.budi, key)
        self.assertEqual((first.status_code, second.status_code), (201, 201), second.data)
        self.assertNotEqual(first.data["id"], second.data["id"])

    def test_a_key_older_than_24_hours_is_free_again(self):
        key = str(uuid.uuid4())
        old = self.post(self.dewi, key).data["id"]
        ChangeRequest.objects.filter(pk=old).update(created_at=timezone.now() - timedelta(hours=25))
        res = self.post(self.dewi, key)
        self.assertEqual(res.status_code, 201, res.data)
        self.assertNotEqual(res.data["id"], old)
        self.assertIsNone(ChangeRequest.objects.get(pk=old).idempotency_key)

    def test_a_key_must_be_a_uuid(self):
        res = self.post(self.dewi, "abc")
        self.assertEqual(res.status_code, 400, res.data)
        self.assertIn("idempotency_key", res.data)
        self.assertEqual(res.data["idempotency_key"][0].code, "invalid")

    def test_no_key_makes_a_request_per_post(self):
        first, second = self.post(self.dewi), self.post(self.dewi)
        self.assertEqual((first.status_code, second.status_code), (201, 201))
        self.assertNotEqual(first.data["id"], second.data["id"])
        self.assertEqual(self.gilangs(), 2)
