from datetime import datetime, timezone as dt_timezone

from django.contrib.auth.models import User
from django.core import mail
from rest_framework.test import APITestCase

from people.models import Person
from proposals import notify
from trees.models import Tree, TreeMembership

FORBIDDEN = ("penonton", "kontributor", "— Silsilah")


class EmailTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345", first_name="Ahmad")
        self.tree = Tree.objects.create(name="Keluarga Besar Rahman", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")

    def assertClean(self, message):
        for word in FORBIDDEN:
            self.assertNotIn(word, message.body)
            self.assertNotIn(word, message.subject)

    def test_digest_links_to_usulan(self):
        oldest = datetime(2026, 3, 5, 3, 0, tzinfo=dt_timezone.utc)
        self.assertTrue(notify.digest(self.tree, self.owner, 2, oldest))
        message = mail.outbox[-1]
        self.assertEqual(message.subject, "2 usulan menunggu di Keluarga Besar Rahman")
        self.assertIn(f"/trees/{self.tree.id}/usulan", message.body)
        self.assertIn("Halo Ahmad,", message.body)
        self.assertIn("Maret 2026", message.body)
        self.assertClean(message)

    def test_join_request_mails_the_owner_only(self):
        editor = User.objects.create_user("editor", "e@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=editor, role="editor")
        dewi_p = Person.objects.create(tree=self.tree, name="Dewi Rahman", gender="female")
        self.client.force_authenticate(self.owner)
        code = self.client.post(
            f"/api/trees/{self.tree.id}/invitations/", {"role": "viewer", "needs_approval": True}, format="json"
        ).data["code"]
        dewi = User.objects.create_user("dewi", "dewi@example.com", "pass12345", first_name="Dewi")
        self.client.force_authenticate(dewi)
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.post(f"/api/join/{code}/accept/", {"person": dewi_p.id}, format="json")
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ["o@example.com"])
        self.assertEqual(message.subject, "Dewi ingin bergabung ke Keluarga Besar Rahman")
        self.assertIn(f"/trees/{self.tree.id}/anggota", message.body)
        self.assertIn("sebagai Pembaca", message.body)
        self.assertIn("Dia mengaku sebagai Dewi Rahman.", message.body)
        self.assertClean(message)

        # Asking again updates the request and sends nothing.
        with self.captureOnCommitCallbacks(execute=True):
            self.client.post(f"/api/join/{code}/accept/", {"person": dewi_p.id}, format="json")
        self.assertEqual(len(mail.outbox), 1)

    def test_invitation_says_pembaca(self):
        self.client.force_authenticate(self.owner)
        res = self.client.post(
            f"/api/trees/{self.tree.id}/invite/", {"email": "pakde@example.com", "role": "viewer"}, format="json"
        )
        self.assertIn(res.status_code, (200, 201), res.data)
        message = mail.outbox[-1]
        self.assertEqual(message.subject, "Ahmad mengundang Anda ke pohon keluarga Keluarga Besar Rahman")
        self.assertIn("sebagai Pembaca", message.body)
        self.assertIn("/join/", message.body)
        self.assertClean(message)

    def test_added_and_takeover_mails_use_names(self):
        budi = User.objects.create_user("budi_1", "b@example.com", "pass12345", first_name="Budi")
        notify.added_to_tree(self.tree, budi, self.owner, "editor")
        message = mail.outbox[-1]
        self.assertIn("Halo Budi,", message.body)
        self.assertIn("Ahmad menambahkan Anda", message.body)
        self.assertIn("sebagai Kontributor", message.body)
        self.assertClean(message)
        self.tree.backup_owner = budi
        self.tree.save()
        notify.takeover_requested(self.tree)
        message = mail.outbox[-1]
        self.assertEqual(message.subject, "Budi meminta menjadi admin Keluarga Besar Rahman")
        self.assertClean(message)
        notify.takeover_done(self.tree, budi)
        self.assertClean(mail.outbox[-1])
