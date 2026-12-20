"""Regression tests for the backend review findings."""
from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from people.models import HeritageItem, Person, Relationship
from trees.models import Tree, TreeMembership


class ReviewFixTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.editor = User.objects.create_user("editor", "e@example.com", "pass12345")
        self.viewer = User.objects.create_user("viewer", "v@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")  # paid: editors, gallery
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        TreeMembership.objects.create(tree=self.tree, user=self.editor, role="editor")
        TreeMembership.objects.create(tree=self.tree, user=self.viewer, role="viewer")
        self.rina = Person.objects.create(tree=self.tree, name="Rina", birth_date="1962-01-01")
        self.darmo = Person.objects.create(tree=self.tree, name="Darmo", is_living=False)
        self.url = f"/api/trees/{self.tree.id}/change-requests/"

    def post(self, user, ops, note=""):
        self.client.force_authenticate(user)
        return self.client.post(self.url, {"ops": ops, "note": note}, format="json")

    def test_viewer_cannot_turn_suggestion_into_structural_change(self):
        cr = self.post(self.viewer, [{"action": "update_person", "target_person": self.darmo.id, "payload": {"notes": "x"}}]).data
        res = self.client.patch(f"{self.url}{cr['id']}/", {"ops": [{"action": "archive_person", "target_person": self.rina.id}]}, format="json")
        self.assertIn(res.status_code, (400, 403))
        self.assertEqual(self.client.get(f"{self.url}{cr['id']}/").data["ops"][0]["action"], "update_person")

    def test_claim_cannot_be_rewritten(self):
        self.client.force_authenticate(self.viewer)
        cr = self.client.post(f"/api/trees/{self.tree.id}/people/{self.rina.id}/claim/").data
        res = self.client.patch(
            f"{self.url}{cr['id']}/",
            {"ops": [{"action": "update_person", "target_person": self.rina.id, "payload": {"notes": "x"}}]},
            format="json",
        )
        self.assertEqual(res.status_code, 400)

    def test_backup_must_be_editor_and_cannot_self_approve(self):
        self.client.force_authenticate(self.owner)
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"backup_owner": self.viewer.id}, format="json")
        self.assertEqual(res.status_code, 400)
        self.client.patch(f"/api/trees/{self.tree.id}/", {"backup_owner": self.editor.id}, format="json")
        Tree.objects.filter(pk=self.tree.pk).update(owner_last_seen_at=timezone.now() - timedelta(days=90))
        cr = self.post(self.editor, [{"action": "update_person", "target_person": self.darmo.id, "payload": {"notes": "x"}}]).data
        self.assertEqual(self.client.post(f"{self.url}{cr['id']}/approve/").status_code, 403)

    def test_author_never_sees_reviewers_private_corrections(self):
        data = self.post(self.viewer, [{"action": "update_person", "target_person": self.rina.id, "payload": {"birth_date": "1990-01-01"}}]).data
        self.client.force_authenticate(self.owner)
        self.client.post(
            f"{self.url}{data['id']}/approve/",
            {"edits": {str(data["ops"][0]["id"]): {"birth_date": "1962-03-04"}}},
            format="json",
        )
        self.client.force_authenticate(self.viewer)
        op = self.client.get(f"{self.url}{data['id']}/").data["ops"][0]
        self.assertEqual(op["payload"], {"birth_date": "1990-01-01"})
        self.assertIsNone(op["original_payload"])

    def test_revert_restores_value_from_just_before_approval(self):
        cr = self.post(self.editor, [{"action": "update_person", "target_person": self.darmo.id, "payload": {"birth_place": "A"}}]).data
        self.darmo.birth_place = "OwnerValue"
        self.darmo.save()
        self.client.force_authenticate(self.owner)
        self.client.post(f"{self.url}{cr['id']}/approve/")
        self.client.post(f"{self.url}{cr['id']}/revert/")
        self.darmo.refresh_from_db()
        self.assertEqual(self.darmo.birth_place, "OwnerValue")

    def test_revert_unlink_does_not_duplicate(self):
        rel = Relationship.objects.create(tree=self.tree, type="spouse", person_a=self.rina, person_b=self.darmo)
        cr = self.post(self.owner, [{"action": "delete_relationship", "payload": {"relationship": rel.id}}]).data
        Relationship.objects.create(tree=self.tree, type="spouse", person_a=self.rina, person_b=self.darmo)
        self.client.post(f"{self.url}{cr['id']}/revert/")
        self.assertEqual(Relationship.objects.filter(type="spouse").count(), 1)

    def test_malformed_input_is_400(self):
        cr = self.post(self.editor, [{"action": "update_person", "target_person": self.darmo.id, "payload": {"notes": "x"}}]).data
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post(f"{self.url}{cr['id']}/approve/", {"edits": [1]}, format="json").status_code, 400)
        res = self.post(self.owner, [{"action": "create_relationship", "payload": {"type": "spouse", "person_a": [1], "person_b": self.darmo.id}}])
        self.assertEqual(res.status_code, 400)
        self.assertEqual(self.client.get(self.url, {"person": "abc"}).status_code, 200)

    def test_editor_cannot_delete_others_heritage_in_approval_mode(self):
        item = HeritageItem.objects.create(person=self.darmo, kind="story", title="t", created_by=self.owner)
        mine = HeritageItem.objects.create(person=self.darmo, kind="story", title="m", created_by=self.editor)
        self.client.force_authenticate(self.editor)
        base = f"/api/trees/{self.tree.id}/people/{self.darmo.id}/heritage/"
        self.assertEqual(self.client.delete(f"{base}{item.id}/").status_code, 403)
        self.assertEqual(self.client.delete(f"{base}{mine.id}/").status_code, 204)

    def test_owner_deletes_media_and_events(self):
        from people.models import LifeEvent

        event = LifeEvent.objects.create(person=self.darmo, type="career", title="Guru")
        self.client.force_authenticate(self.owner)
        res = self.client.delete(f"/api/trees/{self.tree.id}/people/{self.darmo.id}/events/{event.id}/")
        self.assertEqual(res.status_code, 204)

    def test_public_visitors_dont_see_claimant(self):
        self.tree.is_public_link_enabled = True
        self.tree.save()
        self.rina.claimed_by = self.viewer
        self.rina.save()
        self.client.force_authenticate(None)
        data = self.client.get(f"/api/trees/{self.tree.id}/people/{self.rina.id}/").data
        self.assertNotIn("claimed_by_username", data)


class RelationshipEditTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="T", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.a = Person.objects.create(tree=self.tree, name="Ahmad")
        self.b = Person.objects.create(tree=self.tree, name="Nadia")
        self.rel = Relationship.objects.create(tree=self.tree, type="spouse", person_a=self.a, person_b=self.b)
        self.url = f"/api/trees/{self.tree.id}/change-requests/"
        self.client.force_authenticate(self.owner)

    def test_mark_divorce_and_revert(self):
        res = self.client.post(
            self.url,
            {"ops": [{"action": "update_relationship",
                      "payload": {"relationship": self.rel.id, "end_date": "2001-03-15", "end_reason": "divorce"}}]},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        self.rel.refresh_from_db()
        self.assertEqual((self.rel.end_date.isoformat(), self.rel.end_reason), ("2001-03-15", "divorce"))
        self.client.post(f"{self.url}{res.data['id']}/revert/")
        self.rel.refresh_from_db()
        self.assertEqual((self.rel.end_date, self.rel.end_reason), (None, ""))

    def test_cycle_error_names_the_people(self):
        Relationship.objects.all().delete()  # a couple can't also be parent and child
        Relationship.objects.create(tree=self.tree, type="parent_child", person_a=self.a, person_b=self.b)
        res = self.client.post(
            self.url,
            {"ops": [{"action": "create_relationship",
                      "payload": {"type": "parent_child", "person_a": self.b.id, "person_b": self.a.id}}]},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertEqual(
            res.data["detail"],
            "Change 1: Nadia tidak bisa menjadi orang tua Ahmad, karena Ahmad sudah tercatat sebagai leluhur Nadia.",
        )
