from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from people.models import Person, PersonChangeLog, Relationship
from trees.models import Tree, TreeMembership

from .models import ChangeRequest


class ProposalTestBase(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.editor = User.objects.create_user("editor", "e@example.com", "pass12345")
        self.viewer = User.objects.create_user("viewer", "v@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Darmo", owner=self.owner, plan="keluarga")  # paid: editors, gallery
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.editor_m = TreeMembership.objects.create(tree=self.tree, user=self.editor, role="editor")
        TreeMembership.objects.create(tree=self.tree, user=self.viewer, role="viewer")
        self.rina = Person.objects.create(tree=self.tree, name="Rina", birth_date="1962-01-01")
        self.darmo = Person.objects.create(tree=self.tree, name="Darmo", is_living=False)
        self.url = f"/api/trees/{self.tree.id}/change-requests/"

    def as_(self, user):
        self.client.force_authenticate(user)

    def add_child_ops(self, parent_id, name="Kirana"):
        return [
            {"action": "create_person", "temp_ref": "new:1", "payload": {"name": name, "gender": "female"}},
            {
                "action": "create_relationship",
                "payload": {"type": "parent_child", "person_a": parent_id, "person_b": "new:1"},
            },
        ]

    def propose(self, user, ops, note=""):
        self.as_(user)
        return self.client.post(self.url, {"ops": ops, "note": note}, format="json")


class ApprovalModeTests(ProposalTestBase):
    def test_new_trees_require_approval(self):
        self.assertEqual(self.tree.approval_mode, Tree.APPROVAL_CONTRIBUTORS)

    def test_editor_cannot_write_directly_in_approval_mode(self):
        self.as_(self.editor)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "X"})
        self.assertEqual(res.status_code, 403)
        self.assertEqual(res.data["code"], "approval_required")
        res = self.client.post(
            f"/api/trees/{self.tree.id}/relationships/",
            {"type": "spouse", "person_a": self.rina.id, "person_b": self.darmo.id},
        )
        self.assertEqual(res.data["code"], "approval_required")

    def test_editor_writes_directly_when_mode_off(self):
        self.tree.approval_mode = Tree.APPROVAL_OFF
        self.tree.save()
        self.as_(self.editor)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "X"})
        self.assertEqual(res.status_code, 201)
        res = self.propose(self.editor, self.add_child_ops(self.rina.id))
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["status"], "approved")

    def test_owner_writes_are_applied_and_recorded(self):
        res = self.propose(self.owner, self.add_child_ops(self.rina.id))
        self.assertEqual(res.status_code, 201)
        self.assertTrue(res.data["auto_applied"])
        kirana = Person.objects.get(pk=res.data["refs"]["new:1"])
        self.assertEqual(list(kirana.parents()), [self.rina])

    def test_tree_reports_write_mode_and_pending_count(self):
        self.propose(self.editor, self.add_child_ops(self.rina.id))
        self.as_(self.editor)
        data = self.client.get(f"/api/trees/{self.tree.id}/").data
        self.assertEqual(data["my_write_mode"], "propose")
        self.assertEqual(data["pending_count"], 1)
        self.as_(self.viewer)
        data = self.client.get(f"/api/trees/{self.tree.id}/").data
        self.assertIsNone(data["my_write_mode"])
        self.assertEqual(data["pending_count"], 0)

    def test_owner_sets_trust_and_mode(self):
        self.as_(self.owner)
        res = self.client.patch(
            f"/api/trees/{self.tree.id}/members/{self.editor_m.id}/", {"is_trusted": True}, format="json"
        )
        self.assertTrue(res.data["is_trusted"])
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"approval_mode": "off"}, format="json")
        self.assertEqual(res.data["approval_mode"], "off")
        self.as_(self.editor)
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"approval_mode": "contributors"}, format="json")
        self.assertEqual(res.status_code, 403)


class ProposalFlowTests(ProposalTestBase):
    def test_editor_proposal_waits_and_touches_nothing(self):
        before = Person.objects.count()
        res = self.propose(self.editor, self.add_child_ops(self.rina.id), note="Dari Kartu Keluarga")
        self.assertEqual(res.status_code, 202)
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(res.data["refs"], {})
        self.assertEqual(Person.objects.count(), before)
        self.assertEqual(res.data["names"], {str(self.rina.id): "Rina"})

    def test_approve_applies_bundle_atomically(self):
        cr_id = self.propose(self.editor, self.add_child_ops(self.rina.id)).data["id"]
        self.as_(self.owner)
        res = self.client.post(f"{self.url}{cr_id}/approve/")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["status"], "approved")
        kirana = Person.objects.get(name="Kirana")
        self.assertEqual(list(kirana.parents()), [self.rina])
        # The changelog credits the contributor, not the reviewer.
        self.assertEqual(PersonChangeLog.objects.filter(person=kirana).first().changed_by, self.editor)

    def test_only_owner_reviews(self):
        cr_id = self.propose(self.editor, self.add_child_ops(self.rina.id)).data["id"]
        for user in (self.editor, self.viewer):
            self.as_(user)
            self.assertEqual(self.client.post(f"{self.url}{cr_id}/approve/").status_code, 403)

    def test_edit_then_approve_keeps_authors_version(self):
        data = self.propose(self.editor, self.add_child_ops(self.rina.id, name="Kirana Putr")).data
        create_op = next(op for op in data["ops"] if op["action"] == "create_person")
        self.as_(self.owner)
        res = self.client.post(
            f"{self.url}{data['id']}/approve/",
            {"edits": {str(create_op["id"]): {"name": "Kirana Putri", "gender": "female"}}},
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.data)
        op = next(op for op in res.data["ops"] if op["action"] == "create_person")
        self.assertEqual(op["original_payload"]["name"], "Kirana Putr")
        self.assertTrue(Person.objects.filter(name="Kirana Putri").exists())

    def test_reject_needs_reason(self):
        cr_id = self.propose(self.editor, self.add_child_ops(self.rina.id)).data["id"]
        self.as_(self.owner)
        self.assertEqual(self.client.post(f"{self.url}{cr_id}/reject/", {"reason": ""}).status_code, 400)
        res = self.client.post(f"{self.url}{cr_id}/reject/", {"reason": "Sudah ada"})
        self.assertEqual(res.data["status"], "rejected")
        self.assertEqual(res.data["review_note"], "Sudah ada")

    def test_cycle_is_rejected_on_submit(self):
        Relationship.objects.create(
            tree=self.tree, type="parent_child", person_a=self.darmo, person_b=self.rina
        )
        res = self.propose(
            self.editor,
            [{"action": "create_relationship",
              "payload": {"type": "parent_child", "person_a": self.rina.id, "person_b": self.darmo.id}}],
        )
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.data["code"], "cycle")
        self.assertFalse(ChangeRequest.objects.exists())

    def test_cycle_created_after_submit_is_caught_on_approve(self):
        cr_id = self.propose(
            self.editor,
            [{"action": "create_relationship",
              "payload": {"type": "parent_child", "person_a": self.rina.id, "person_b": self.darmo.id}}],
        ).data["id"]
        Relationship.objects.create(
            tree=self.tree, type="parent_child", person_a=self.darmo, person_b=self.rina
        )
        self.as_(self.owner)
        res = self.client.post(f"{self.url}{cr_id}/approve/")
        self.assertEqual(res.status_code, 400)
        self.assertEqual(ChangeRequest.objects.get(pk=cr_id).status, "pending")

    def test_deleted_target_marks_stale(self):
        cr_id = self.propose(
            self.editor,
            [{"action": "update_person", "target_person": self.darmo.id, "payload": {"notes": "x"}}],
        ).data["id"]
        self.darmo.delete()
        self.as_(self.owner)
        res = self.client.post(f"{self.url}{cr_id}/approve/")
        self.assertEqual(res.status_code, 409)
        self.assertEqual(ChangeRequest.objects.get(pk=cr_id).status, "stale")

    def test_conflict_is_flagged(self):
        data = self.propose(
            self.editor,
            [{"action": "update_person", "target_person": self.rina.id, "payload": {"birth_date": "1963-02-02"}}],
        ).data
        self.rina.birth_date = "1960-05-05"
        self.rina.save()
        self.as_(self.owner)
        res = self.client.get(f"{self.url}{data['id']}/")
        self.assertEqual(res.data["ops"][0]["conflicts"], ["birth_date"])

    def test_repeated_edits_stack_into_one_proposal(self):
        a = self.propose(self.editor, [{"action": "update_person", "target_person": self.rina.id, "payload": {"notes": "a"}}]).data
        b = self.propose(self.editor, [{"action": "update_person", "target_person": self.rina.id, "payload": {"gender": "female"}}]).data
        self.assertEqual(a["id"], b["id"])
        self.assertEqual(b["ops"][0]["payload"], {"notes": "a", "gender": "female"})
        self.assertEqual(ChangeRequest.objects.count(), 1)

    def test_author_edits_and_withdraws(self):
        cr_id = self.propose(self.editor, self.add_child_ops(self.rina.id)).data["id"]
        self.as_(self.editor)
        res = self.client.patch(
            f"{self.url}{cr_id}/", {"ops": self.add_child_ops(self.rina.id, "Kirana P."), "note": "fix"}, format="json"
        )
        self.assertEqual(res.data["ops"][0]["payload"]["name"], "Kirana P.")
        res = self.client.post(f"{self.url}{cr_id}/withdraw/")
        self.assertEqual(res.data["status"], "withdrawn")
        self.as_(self.owner)
        self.assertEqual(self.client.post(f"{self.url}{cr_id}/approve/").status_code, 400)

    def test_plan_limit_checked_on_approve_not_submit(self):
        from billing.plans import PLANS

        # Proposed while the paid plan was active, approved after it lapsed
        # and the tree is at the Gratis people limit.
        res = self.propose(self.editor, self.add_child_ops(self.rina.id))
        self.assertEqual(res.status_code, 202)
        from datetime import timedelta

        from django.utils import timezone

        Tree.objects.filter(pk=self.tree.pk).update(plan_expires_at=timezone.now() - timedelta(days=1))
        limit = PLANS["gratis"].max_people
        Person.objects.bulk_create(
            [Person(tree=self.tree, name=f"P{i}") for i in range(limit - Person.objects.count())]
        )
        self.as_(self.owner)
        res = self.client.post(f"{self.url}{res.data['id']}/approve/")
        self.assertEqual(res.status_code, 402)
        self.assertEqual(ChangeRequest.objects.get().status, "pending")

    def test_comments_thread(self):
        cr_id = self.propose(self.editor, self.add_child_ops(self.rina.id)).data["id"]
        self.as_(self.owner)
        self.client.post(f"{self.url}{cr_id}/comments/", {"body": "Sumbernya apa?"})
        self.as_(self.editor)
        res = self.client.post(f"{self.url}{cr_id}/comments/", {"body": "KK tahun 2010"})
        self.assertEqual([c["body"] for c in res.data["comments"]], ["Sumbernya apa?", "KK tahun 2010"])


class TrustedEditorTests(ProposalTestBase):
    def setUp(self):
        super().setUp()
        self.editor_m.is_trusted = True
        self.editor_m.save()

    def test_trusted_additions_apply_directly(self):
        res = self.propose(self.editor, self.add_child_ops(self.rina.id))
        self.assertEqual(res.status_code, 201)
        self.assertTrue(Person.objects.filter(name="Kirana").exists())

    def test_trusted_removals_still_need_approval(self):
        res = self.propose(self.editor, [{"action": "archive_person", "target_person": self.darmo.id}])
        self.assertEqual(res.status_code, 202)
        self.darmo.refresh_from_db()
        self.assertFalse(self.darmo.is_archived)

    def test_trusted_editor_still_blocked_from_direct_endpoints(self):
        self.as_(self.editor)
        res = self.client.post(f"/api/trees/{self.tree.id}/people/", {"name": "X"})
        self.assertEqual(res.status_code, 403)


class VisibilityTests(ProposalTestBase):
    def test_viewer_cannot_propose_or_list_others(self):
        self.propose(self.editor, self.add_child_ops(self.rina.id))
        res = self.propose(self.viewer, self.add_child_ops(self.rina.id))
        self.assertEqual(res.status_code, 403)
        self.as_(self.viewer)
        self.assertEqual(self.client.get(self.url).data, [])

    def test_non_member_is_forbidden(self):
        stranger = User.objects.create_user("x", "x@example.com", "pass12345")
        self.as_(stranger)
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_filters(self):
        self.propose(self.editor, self.add_child_ops(self.rina.id))
        self.propose(self.editor, [{"action": "update_person", "target_person": self.darmo.id, "payload": {"notes": "n"}}])
        self.as_(self.owner)
        self.assertEqual(len(self.client.get(self.url, {"status": "pending"}).data), 2)
        self.assertEqual(len(self.client.get(self.url, {"person": self.darmo.id}).data), 1)


class RevertTests(ProposalTestBase):
    def approve(self, cr_id):
        self.as_(self.owner)
        res = self.client.post(f"{self.url}{cr_id}/approve/")
        self.assertEqual(res.status_code, 200, res.data)

    def test_revert_add_child(self):
        cr_id = self.propose(self.editor, self.add_child_ops(self.rina.id)).data["id"]
        self.approve(cr_id)
        res = self.client.post(f"{self.url}{cr_id}/revert/")
        self.assertEqual(res.data["status"], "reverted")
        kirana = Person.objects.get(name="Kirana")
        self.assertTrue(kirana.is_archived)
        self.assertFalse(Relationship.objects.filter(person_b=kirana).exists())

    def test_revert_field_edit_skips_fields_changed_since(self):
        cr_id = self.propose(
            self.editor,
            [{"action": "update_person", "target_person": self.rina.id,
              "payload": {"birth_date": "1963-02-02", "notes": "x"}}],
        ).data["id"]
        self.approve(cr_id)
        self.rina.refresh_from_db()
        self.rina.notes = "changed later"
        self.rina.save()
        res = self.client.post(f"{self.url}{cr_id}/revert/")
        self.assertEqual(len(res.data["skipped_ops"]), 1)
        self.rina.refresh_from_db()
        self.assertEqual(self.rina.birth_date.isoformat(), "1962-01-01")
        self.assertEqual(self.rina.notes, "changed later")

    def test_revert_unlink_restores_edge(self):
        rel = Relationship.objects.create(tree=self.tree, type="spouse", person_a=self.rina, person_b=self.darmo)
        cr_id = self.propose(self.editor, [{"action": "delete_relationship", "payload": {"relationship": rel.id}}]).data["id"]
        self.approve(cr_id)
        self.assertFalse(Relationship.objects.exists())
        self.client.post(f"{self.url}{cr_id}/revert/")
        self.assertTrue(Relationship.objects.filter(type="spouse", person_a=self.rina, person_b=self.darmo).exists())

    def test_only_applied_requests_revert(self):
        cr_id = self.propose(self.editor, self.add_child_ops(self.rina.id)).data["id"]
        self.as_(self.owner)
        self.assertEqual(self.client.post(f"{self.url}{cr_id}/revert/").status_code, 400)


class SeedDemoTests(APITestCase):
    """The QA seed (docs/redesign/CONTRACTS.md §9.4). The QA kit and every screenshot rely on these values."""

    @classmethod
    def setUpClass(cls):
        import tempfile

        super().setUpClass()
        cls.media = tempfile.mkdtemp()  # the seeded blog covers; never the developer's media folder

    @classmethod
    def tearDownClass(cls):
        import shutil

        shutil.rmtree(cls.media, ignore_errors=True)
        super().tearDownClass()

    def seed(self, **options):
        from io import StringIO

        from django.core.management import call_command

        with self.settings(DEBUG=True, MEDIA_ROOT=self.media):
            call_command("seed_demo", stdout=StringIO(), **options)

    def assert_blog_and_reunions(self):
        from blog.models import Article
        from reunions.models import Reunion

        self.assertEqual(Article.objects.count(), 7)
        self.assertEqual(Article.objects.exclude(cover=None).count(), 2)
        self.assertEqual(Reunion.objects.filter(tree__name="Bani Darmo").count(), 2)

    def test_seed_creates_the_board_fixtures(self):
        from billing.models import Payment
        from people.graph import generation_count
        from people.models import ShareLink
        from trees.models import Invitation, JoinRequest

        self.seed()
        tree = Tree.objects.get(name="Keluarga Besar Rahman")
        self.assertEqual((tree.people.count(), generation_count(tree)), (12, 4))
        self.assertEqual({m.user.username: m.role for m in tree.memberships.all()},
                         {"demo": "owner", "budi": "editor", "citra": "viewer"})
        self.assertEqual({p.name: p.claimed_by.username for p in tree.people.filter(claimed_by__isnull=False)},
                         {"Dewi Rahman": "demo", "Budi": "budi", "Citra": "citra"})
        pending = ChangeRequest.objects.filter(tree=tree, status="pending")
        self.assertEqual([c.author.username for c in pending], ["budi", "budi"])
        # Proposals don't touch the tree until approved.
        self.assertFalse(Person.objects.filter(tree=tree, name="Kirana").exists())
        self.assertEqual(set(Invitation.objects.filter(tree=tree).values_list("code", flat=True)),
                         {"RAHMA7K4PQ9", "RAHMAH3NW2D", "RAHMA5MX2TC"})
        self.assertEqual(JoinRequest.objects.get(tree=tree).user.username, "gita")
        self.assertTrue(ShareLink.objects.filter(tree=tree, token="contoh-rahman").exists())
        self.assertEqual(tree.patungan.get(token="patungan-rahman").raised, 150_000)
        self.assertEqual(Payment.objects.get(order_id="SIL-8F2KQ7").status, "pending")

        sizes = {"Bani Darmo": (595, 8), "Trah Wiryo": (38, 4), "Keluarga besar (contoh)": (601, 7)}
        for name, size in sizes.items():
            other = Tree.objects.get(name=name)
            self.assertEqual((other.people.count(), generation_count(other)), size, name)
        darmo = Tree.objects.get(name="Bani Darmo")
        self.assertEqual(darmo.role_for(tree.owner), "editor")
        self.assertEqual(darmo.people.get(claimed_by=tree.owner).name, "Dewi Rahman")
        self.assert_blog_and_reunions()

    def test_fresh_rebuilds_and_leaves_other_trees_alone(self):
        self.seed()
        other = Tree.objects.create(name="Bani Darmo", owner=User.objects.create_user("lain", password="x"))
        self.seed(fresh=True)
        self.assertEqual(Tree.objects.filter(name="Keluarga Besar Rahman").count(), 1)
        self.assertTrue(Tree.objects.filter(pk=other.pk).exists())
        self.seed(fresh=True)
        self.assert_blog_and_reunions()

    def test_refuses_a_real_database(self):
        from django.core.management import CommandError, call_command

        with self.assertRaises(CommandError):
            call_command("seed_demo")  # tests run with DEBUG off
        User.objects.create_user("budi", email="someone@example.org", password="x")
        with self.assertRaises(CommandError):
            self.seed()
        self.assertFalse(Tree.objects.exists())


class ClaimTests(ProposalTestBase):
    def claim(self, user, person):
        self.as_(user)
        return self.client.post(f"/api/trees/{self.tree.id}/people/{person.id}/claim/")

    def test_claim_waits_for_owner_then_self_edits_apply(self):
        res = self.claim(self.viewer, self.rina)
        self.assertEqual(res.status_code, 202)
        self.as_(self.viewer)
        self.assertEqual(self.client.get(f"/api/trees/{self.tree.id}/").data["my_claim_pending"], self.rina.id)
        self.as_(self.owner)
        self.client.post(f"{self.url}{res.data['id']}/approve/")
        self.rina.refresh_from_db()
        self.assertEqual(self.rina.claimed_by, self.viewer)

        # A viewer edits their own profile directly…
        res = self.propose(
            self.viewer,
            [{"action": "update_person", "target_person": self.rina.id, "payload": {"notes": "Saya sendiri"}}],
        )
        self.assertEqual(res.status_code, 201)
        self.rina.refresh_from_db()
        self.assertEqual(self.rina.notes, "Saya sendiri")
        # …but relationships still go through the owner.
        res = self.propose(
            self.viewer,
            [{"action": "create_relationship",
              "payload": {"type": "spouse", "person_a": self.rina.id, "person_b": self.darmo.id}}],
        )
        self.assertEqual(res.status_code, 403)

    def test_claimant_sees_own_private_fields(self):
        self.rina.claimed_by = self.viewer
        self.rina.save()
        self.as_(self.viewer)
        data = self.client.get(f"/api/trees/{self.tree.id}/people/{self.rina.id}/").data
        self.assertEqual(data["birth_date"], "1962-01-01")
        self.assertEqual(data["claimed_by_username"], "viewer")

    def test_owner_claims_directly(self):
        res = self.claim(self.owner, self.darmo)
        self.assertEqual(res.status_code, 201)
        self.darmo.refresh_from_db()
        self.assertEqual(self.darmo.claimed_by, self.owner)

    def test_one_profile_per_member_and_per_person(self):
        self.rina.claimed_by = self.editor
        self.rina.save()
        self.assertEqual(self.claim(self.viewer, self.rina).status_code, 400)
        self.assertEqual(self.claim(self.editor, self.darmo).status_code, 400)
        self.assertEqual(self.claim(self.viewer, self.darmo).status_code, 202)
        self.assertEqual(self.claim(self.viewer, self.darmo).status_code, 400)  # already waiting

    def test_unclaim(self):
        self.rina.claimed_by = self.viewer
        self.rina.save()
        self.as_(self.editor)
        self.assertEqual(self.client.delete(f"/api/trees/{self.tree.id}/people/{self.rina.id}/claim/").status_code, 403)
        self.as_(self.viewer)
        self.assertEqual(self.client.delete(f"/api/trees/{self.tree.id}/people/{self.rina.id}/claim/").status_code, 204)
        self.rina.refresh_from_db()
        self.assertIsNone(self.rina.claimed_by)

    def test_reviewer_releases_someone_elses_claim(self):
        self.rina.claimed_by = self.viewer
        self.rina.save()
        self.as_(self.owner)
        self.assertEqual(self.client.delete(f"/api/trees/{self.tree.id}/people/{self.rina.id}/claim/").status_code, 204)
        self.rina.refresh_from_db()
        self.assertIsNone(self.rina.claimed_by)
        self.assertTrue(self.tree.memberships.filter(user=self.viewer).exists())

    def test_revert_claim(self):
        cr_id = self.claim(self.viewer, self.rina).data["id"]
        self.as_(self.owner)
        self.client.post(f"{self.url}{cr_id}/approve/")
        self.client.post(f"{self.url}{cr_id}/revert/")
        self.rina.refresh_from_db()
        self.assertIsNone(self.rina.claimed_by)


class SuggestionTests(ProposalTestBase):
    def test_viewer_suggests_a_correction(self):
        res = self.propose(
            self.viewer,
            [{"action": "update_person", "target_person": self.darmo.id, "payload": {"birth_date": "1929-01-01"}}],
            note="Cerita Ibu",
        )
        self.assertEqual(res.status_code, 202)
        self.assertEqual(res.data["kind"], "suggestion")
        # Viewers never see the live values behind their suggestion.
        self.assertEqual(res.data["ops"][0]["base"], {})
        self.as_(self.owner)
        res = self.client.post(f"{self.url}{res.data['id']}/approve/")
        self.darmo.refresh_from_db()
        self.assertEqual(self.darmo.birth_date.isoformat(), "1929-01-01")

    def test_viewer_cannot_add_people(self):
        res = self.propose(self.viewer, self.add_child_ops(self.rina.id))
        self.assertEqual(res.status_code, 403)


class BackupAdminTests(ProposalTestBase):
    def setUp(self):
        super().setUp()
        from datetime import timedelta

        from django.utils import timezone

        self.timedelta, self.now = timedelta, timezone.now
        self.as_(self.owner)
        res = self.client.patch(f"/api/trees/{self.tree.id}/", {"backup_owner": self.editor.id}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.tree.refresh_from_db()

    def away(self, days):
        Tree.objects.filter(pk=self.tree.pk).update(owner_last_seen_at=self.now() - self.timedelta(days=days))
        self.tree.refresh_from_db()

    def test_backup_must_be_another_member(self):
        stranger = User.objects.create_user("x", "x@example.com", "pass12345")
        self.as_(self.owner)
        for uid in (stranger.id, self.owner.id):
            res = self.client.patch(f"/api/trees/{self.tree.id}/", {"backup_owner": uid}, format="json")
            self.assertEqual(res.status_code, 400)

    def test_backup_reviews_only_after_owner_is_away(self):
        cr_id = self.propose(self.viewer, [{"action": "update_person", "target_person": self.darmo.id, "payload": {"notes": "n"}}]).data["id"]
        self.as_(self.editor)
        self.assertEqual(self.client.post(f"{self.url}{cr_id}/approve/").status_code, 403)
        self.away(61)
        self.assertTrue(self.client.get(f"/api/trees/{self.tree.id}/").data["my_can_review"])
        self.assertEqual(self.client.post(f"{self.url}{cr_id}/approve/").status_code, 200)

    def test_owner_visit_marks_seen(self):
        self.away(90)
        self.as_(self.owner)
        data = self.client.get(f"/api/trees/{self.tree.id}/").data
        self.assertEqual(data["owner_inactive_days"], 0)

    def test_takeover_needs_notice_and_owner_can_cancel(self):
        from django.core import mail

        self.as_(self.editor)
        self.assertEqual(self.client.post(f"/api/trees/{self.tree.id}/takeover/").status_code, 400)
        self.away(181)
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.post(f"/api/trees/{self.tree.id}/takeover/")
        self.assertEqual(res.data["takeover_state"], "waiting")
        self.assertEqual(len(mail.outbox), 1)
        # The owner comes back: the request is cancelled.
        self.as_(self.owner)
        self.client.get(f"/api/trees/{self.tree.id}/")
        self.tree.refresh_from_db()
        self.assertIsNone(self.tree.takeover_requested_at)

    def test_takeover_completes_after_notice(self):
        self.away(200)
        Tree.objects.filter(pk=self.tree.pk).update(takeover_requested_at=self.now() - self.timedelta(days=8))
        self.as_(self.editor)
        res = self.client.post(f"/api/trees/{self.tree.id}/takeover/")
        self.assertEqual(res.status_code, 200, res.data)
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.owner, self.editor)
        self.assertEqual(self.tree.role_for(self.editor), "owner")
        self.assertEqual(self.tree.role_for(self.owner), "editor")
        self.assertIsNone(self.tree.backup_owner)

    def test_non_backup_cannot_take_over(self):
        self.away(200)
        self.as_(self.viewer)
        self.assertEqual(self.client.post(f"/api/trees/{self.tree.id}/takeover/").status_code, 403)


class DigestTests(ProposalTestBase):
    def test_digest_emails_owner(self):
        from io import StringIO

        from django.core import mail
        from django.core.management import call_command

        self.propose(self.editor, self.add_child_ops(self.rina.id))
        call_command("send_proposal_digest", stdout=StringIO())
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["o@example.com"])
        self.assertIn("1 usulan", mail.outbox[0].subject)


class AuthorNameTests(ProposalTestBase):
    """The notice row and the Kotak masuk name people, not usernames (phase 03)."""

    def test_first_name_else_username(self):
        self.editor.first_name = "Budi"
        self.editor.save()
        self.propose(self.editor, self.add_child_ops(self.rina.id))
        self.propose(self.viewer, [{"action": "update_person", "target_person": self.rina.id, "payload": {"notes": "x"}}])
        self.as_(self.owner)
        names = {cr["author_username"]: cr["author_name"] for cr in self.client.get(self.url).json()}
        self.assertEqual(names["editor"], "Budi")
        self.assertEqual(names["viewer"], "viewer")
