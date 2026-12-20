from django.contrib.auth.models import User

from people.models import Comment, Person, Relationship

from .tests import ProposalTestBase


def parents(person):
    return set(Relationship.objects.filter(type="parent_child", person_b=person).values_list("person_a_id", flat=True))


class MergeDuplicateTests(ProposalTestBase):
    """The case that prompted it: the same child added twice, once under the
    father alone and once under both parents, and the claimed copy is the
    one with only the father."""

    def setUp(self):
        super().setUp()
        self.ayah = Person.objects.create(tree=self.tree, name="Indra", gender="male")
        self.ibu = Person.objects.create(tree=self.tree, name="Khaerana", gender="female")
        self.adik = Person.objects.create(tree=self.tree, name="Najwa")
        self.member = User.objects.create_user("rasya", "r@example.com", "pass12345")
        self.claimed = Person.objects.create(tree=self.tree, name="Rasya", claimed_by=self.member, phone="0812")
        self.copy = Person.objects.create(tree=self.tree, name="Rasya", birth_place="Makassar")
        R = Relationship.objects.create
        R(tree=self.tree, type="spouse", person_a=self.ayah, person_b=self.ibu)
        R(tree=self.tree, type="parent_child", person_a=self.ayah, person_b=self.claimed)
        for child in (self.copy, self.adik):
            R(tree=self.tree, type="parent_child", person_a=self.ayah, person_b=child)
            R(tree=self.tree, type="parent_child", person_a=self.ibu, person_b=child)
        self.note = Comment.objects.create(person=self.copy, author=self.owner, body="Lahir di Makassar")

    def merge_ops(self, drop, keep, **fields):
        ops = []
        if fields:
            ops.append({"action": "update_person", "target_person": keep.id, "payload": fields})
        ops.append({"action": "merge_person", "target_person": drop.id, "payload": {"into": keep.id}})
        return ops

    def test_merge_moves_links_and_evidence_and_archives_the_copy(self):
        res = self.propose(self.owner, self.merge_ops(self.copy, self.claimed, birth_place="Makassar"))
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["status"], "approved")
        self.claimed.refresh_from_db()
        self.copy.refresh_from_db()
        self.assertEqual(parents(self.claimed), {self.ayah.id, self.ibu.id})
        self.assertEqual(parents(self.copy), set())
        self.assertTrue(self.copy.is_archived)
        self.assertEqual(self.claimed.birth_place, "Makassar")
        self.assertEqual(self.claimed.claimed_by, self.member)
        self.note.refresh_from_db()
        self.assertEqual(self.note.person, self.claimed)
        # No doubled father link.
        self.assertEqual(
            Relationship.objects.filter(type="parent_child", person_a=self.ayah, person_b=self.claimed).count(), 1
        )
        # Now full siblings with Najwa.
        sib = self.client.get(f"/api/trees/{self.tree.id}/people/{self.claimed.id}/siblings/").data
        self.assertIn(self.adik.id, [p["id"] for p in sib["full"]])

    def test_claim_moves_to_the_kept_copy(self):
        res = self.propose(self.owner, self.merge_ops(self.claimed, self.copy))
        self.assertEqual(res.status_code, 201, res.data)
        self.copy.refresh_from_db()
        self.claimed.refresh_from_db()
        self.assertEqual(self.copy.claimed_by, self.member)
        self.assertEqual(self.copy.phone, "0812")
        self.assertIsNone(self.claimed.claimed_by)
        self.assertEqual(parents(self.copy), {self.ayah.id, self.ibu.id})

    def test_revert_puts_everything_back(self):
        before_claimed, before_copy = parents(self.claimed), parents(self.copy)
        res = self.propose(self.owner, self.merge_ops(self.claimed, self.copy))
        res = self.client.post(f"{self.url}{res.data['id']}/revert/")
        self.assertEqual(res.status_code, 200, res.data)
        self.claimed.refresh_from_db()
        self.copy.refresh_from_db()
        self.assertFalse(self.claimed.is_archived)
        self.assertEqual(self.claimed.claimed_by, self.member)
        self.assertIsNone(self.copy.claimed_by)
        self.assertEqual(parents(self.claimed), before_claimed)
        self.assertEqual(parents(self.copy), before_copy)
        self.note.refresh_from_db()
        self.assertEqual(self.note.person, self.copy)

    def test_editor_merge_waits_for_owner(self):
        res = self.propose(self.editor, self.merge_ops(self.copy, self.claimed))
        self.assertEqual(res.status_code, 202, res.data)
        self.assertEqual(res.data["ops"][0]["base"], {})
        self.assertEqual(res.data["status"], "pending")
        self.copy.refresh_from_db()
        self.assertFalse(self.copy.is_archived)
        self.assertIn(str(self.claimed.id), res.data["names"])

    def test_viewer_cannot_merge(self):
        res = self.propose(self.viewer, self.merge_ops(self.copy, self.claimed))
        self.assertEqual(res.status_code, 403)

    def test_two_claimed_profiles_are_refused(self):
        other = User.objects.create_user("other", "x@example.com", "pass12345")
        self.copy.claimed_by = other
        self.copy.save()
        res = self.propose(self.owner, self.merge_ops(self.copy, self.claimed))
        self.assertEqual(res.status_code, 400)

    def test_parent_and_child_cannot_be_merged(self):
        res = self.propose(self.owner, self.merge_ops(self.ayah, self.adik))
        self.assertEqual(res.status_code, 400)

    def test_merge_that_makes_a_cycle_is_refused(self):
        # Najwa's daughter can't be the same person as Najwa's father.
        cucu = Person.objects.create(tree=self.tree, name="Cucu")
        Relationship.objects.create(tree=self.tree, type="parent_child", person_a=self.adik, person_b=cucu)
        res = self.propose(self.owner, self.merge_ops(self.ayah, cucu))
        self.assertEqual(res.status_code, 400)
        self.assertIn(res.data["code"], ("cycle", "direct_line_spouse"))
        self.ayah.refresh_from_db()
        self.assertFalse(self.ayah.is_archived)
