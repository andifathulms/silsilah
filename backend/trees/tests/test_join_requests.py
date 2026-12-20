from django.contrib.auth.models import User
from django.core.cache import cache
from rest_framework.test import APITestCase

from people.models import Person
from trees.models import JoinRequest, Tree, TreeMembership


class JoinRequestTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Besar Darmo", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.rina_p = Person.objects.create(tree=self.tree, name="Rina Darmo")
        self.darmo_p = Person.objects.create(tree=self.tree, name="Darmo", is_living=False, birth_date="1931-01-01")
        self.rina = User.objects.create_user("rina", "r@example.com", "pass12345")

    def code(self, **body):
        self.client.force_authenticate(self.owner)
        return self.client.post(f"/api/trees/{self.tree.id}/invitations/", body, format="json").data["code"]

    def join(self, code, user, person=None):
        self.client.force_authenticate(user)
        return self.client.post(f"/api/join/{code}/accept/", {"person": person} if person else {}, format="json")

    def test_contributor_code_waits_for_admin_then_links_profile(self):
        code = self.code(role="editor")
        res = self.join(code, self.rina, self.rina_p.id)
        self.assertEqual(res.data["status"], "pending")
        self.assertIsNone(self.tree.role_for(self.rina))

        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get(f"/api/trees/{self.tree.id}/").data["join_request_count"], 1)
        req = self.client.get(f"/api/trees/{self.tree.id}/join-requests/", {"status": "pending"}).data[0]
        self.assertEqual((req["username"], req["person_name"], req["role"]), ("rina", "Rina Darmo", "editor"))
        res = self.client.post(f"/api/trees/{self.tree.id}/join-requests/{req['id']}/approve/")
        self.assertEqual(res.status_code, 200, res.data)

        self.assertEqual(self.tree.role_for(self.rina), "editor")
        self.rina_p.refresh_from_db()
        self.assertEqual(self.rina_p.claimed_by, self.rina)
        m = self.tree.memberships.get(user=self.rina)
        self.assertEqual(m.joined_via.code, code)

    def test_admin_can_change_role_or_decline(self):
        code = self.code(role="editor")
        self.join(code, self.rina)
        req = JoinRequest.objects.get()
        self.client.force_authenticate(self.owner)
        self.client.post(f"/api/trees/{self.tree.id}/join-requests/{req.id}/approve/", {"role": "viewer"})
        self.assertEqual(self.tree.role_for(self.rina), "viewer")

        other = User.objects.create_user("x", "x@example.com", "pass12345")
        self.join(self.code(role="editor"), other)
        req2 = JoinRequest.objects.get(user=other)
        self.client.force_authenticate(self.owner)
        self.client.post(f"/api/trees/{self.tree.id}/join-requests/{req2.id}/decline/", {"note": "Siapa ya?"})
        self.assertIsNone(self.tree.role_for(other))
        self.client.force_authenticate(other)
        mine = self.client.get("/api/me/join-requests/").data[0]
        self.assertEqual((mine["status"], mine["tree_name"]), ("declined", "Keluarga Besar Darmo"))

    def test_viewer_code_joins_at_once_and_claim_goes_to_admin(self):
        code = self.code(role="viewer")
        res = self.join(code, self.rina, self.rina_p.id)
        self.assertEqual((res.data["status"], res.data["role"]), ("joined", "viewer"))
        self.assertTrue(res.data["claim_pending"])
        self.client.force_authenticate(self.rina)
        self.assertEqual(self.client.get(f"/api/trees/{self.tree.id}/").data["my_claim_pending"], self.rina_p.id)

    def test_code_for_a_person(self):
        code = self.code(role="editor", person=self.rina_p.id)
        self.join(code, self.rina)
        self.assertEqual(JoinRequest.objects.get().person, self.rina_p)

    def test_higher_role_from_existing_viewer_is_a_request(self):
        TreeMembership.objects.create(tree=self.tree, user=self.rina, role="viewer")
        code = self.code(role="editor", needs_approval=False)
        res = self.join(code, self.rina)
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(self.tree.role_for(self.rina), "viewer")

    def test_plan_without_editors_approves_as_viewer(self):
        code = self.code(role="editor")
        self.join(code, self.rina)
        self.tree.plan = "gratis"
        self.tree.save()
        self.client.force_authenticate(self.owner)
        req = JoinRequest.objects.get()
        res = self.client.post(f"/api/trees/{self.tree.id}/join-requests/{req.id}/approve/")
        self.assertTrue(res.data["downgraded"])
        self.assertEqual(self.tree.role_for(self.rina), "viewer")

    def test_claimed_person_is_not_taken_over(self):
        other = User.objects.create_user("x", "x@example.com", "pass12345")
        self.rina_p.claimed_by = other
        self.rina_p.save()
        res = self.join(self.code(role="editor"), self.rina, self.rina_p.id)
        self.assertEqual(res.data["warning"], "already_claimed")
        self.assertIsNone(JoinRequest.objects.get().person)

    def test_people_matching_for_code_holders(self):
        code = self.code(role="viewer")
        self.client.force_authenticate(self.rina)
        res = self.client.get(f"/api/join/{code}/people/", {"q": "darm"}).data
        names = {r["name"]: r for r in res}
        self.assertEqual(set(names), {"Rina Darmo", "Darmo"})
        self.assertIsNone(names["Rina Darmo"]["years"])  # living: name only
        self.assertEqual(names["Darmo"]["years"], "1931–?")
        self.assertEqual(self.client.get(f"/api/join/{code}/people/", {"q": "da"}).data, [])

    def test_only_reviewers_see_requests(self):
        self.join(self.code(role="editor"), self.rina)
        viewer = User.objects.create_user("v", "v@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=viewer, role="viewer")
        self.client.force_authenticate(viewer)
        self.assertEqual(self.client.get(f"/api/trees/{self.tree.id}/join-requests/").status_code, 403)

    def test_withdraw(self):
        self.join(self.code(role="editor"), self.rina)
        req = JoinRequest.objects.get()
        self.client.force_authenticate(self.rina)
        res = self.client.post(f"/api/me/join-requests/{req.id}/withdraw/")
        self.assertEqual(res.data["status"], "withdrawn")


class AddMeTests(APITestCase):
    """'Saya belum ada di pohon': joining and adding yourself under your parents."""

    def setUp(self):
        cache.clear()
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga Besar Darmo", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.rina = Person.objects.create(tree=self.tree, name="Rina")
        self.budi = Person.objects.create(tree=self.tree, name="Budi")
        self.kirana = User.objects.create_user("kirana", "k@example.com", "pass12345")

    def code(self, **body):
        self.client.force_authenticate(self.owner)
        return self.client.post(f"/api/trees/{self.tree.id}/invitations/", body, format="json").data["code"]

    def join(self, code, new_person):
        self.client.force_authenticate(self.kirana)
        return self.client.post(f"/api/join/{code}/accept/", {"new_person": new_person}, format="json")

    def me(self):
        return Person.objects.filter(tree=self.tree, name="Kirana").first()

    def test_approving_the_join_adds_me_as_my_own_profile(self):
        res = self.join(self.code(role="editor"), {"name": "Kirana", "gender": "female", "parents": [self.rina.id, self.budi.id]})
        self.assertEqual(res.data["status"], "pending")
        self.assertIsNone(self.me())
        self.client.force_authenticate(self.owner)
        req = self.client.get(f"/api/trees/{self.tree.id}/join-requests/").data[0]
        self.assertEqual(req["new_person_label"]["name"], "Kirana")
        self.assertEqual(sorted(req["new_person_label"]["parents"]), ["Budi", "Rina"])
        self.client.post(f"/api/trees/{self.tree.id}/join-requests/{req['id']}/approve/")
        me = self.me()
        self.assertEqual(me.claimed_by, self.kirana)
        self.assertEqual(set(me.parents()), {self.rina, self.budi})

    def test_viewer_code_joins_now_and_adding_me_is_a_proposal(self):
        res = self.join(self.code(role="viewer"), {"name": "Kirana", "parents": [self.rina.id]})
        self.assertEqual((res.data["status"], res.data["claim_pending"]), ("joined", True))
        self.assertIsNone(self.me())
        from proposals.models import ChangeRequest

        cr = ChangeRequest.objects.get(tree=self.tree, status="pending")
        self.assertEqual(cr.author, self.kirana)
        self.client.force_authenticate(self.owner)
        self.client.post(f"/api/trees/{self.tree.id}/change-requests/{cr.id}/approve/")
        self.assertEqual(self.me().claimed_by, self.kirana)

    def test_parents_from_another_tree_are_ignored(self):
        other = Tree.objects.create(name="X", owner=self.owner)
        stranger = Person.objects.create(tree=other, name="Stranger")
        self.join(self.code(role="editor"), {"name": "Kirana", "parents": [stranger.id]})
        from trees.models import JoinRequest

        self.assertEqual(JoinRequest.objects.get().new_person["parents"], [])

    def test_name_is_required(self):
        self.assertEqual(self.join(self.code(role="editor"), {"name": "  "}).status_code, 400)

    def test_a_third_gender_value_joins_with_none_recorded(self):
        res = self.join(self.code(role="viewer"), {"name": "Kirana", "gender": "other", "parents": [self.rina.id]})
        self.assertEqual(res.status_code, 200, res.data)
        from proposals.models import ChangeRequest

        op = ChangeRequest.objects.get(tree=self.tree, status="pending").ops.get(action="create_person")
        self.assertEqual(op.payload["gender"], "")
