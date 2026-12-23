"""What an invitation shows before joining: the page, the WhatsApp preview and the name search."""
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from people.models import Person, Relationship
from trees.models import Invitation, Tree, TreeMembership


class JoinPreviewTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.owner = User.objects.create_user("dewi68", "dewi@example.com", "melati-1994", first_name="Dewi")
        self.guest = User.objects.create_user("gita77", "gita@example.com", "melati-1994", first_name="Gita")
        self.tree = Tree.objects.create(name="Keluarga Besar Rahman", owner=self.owner, plan="gratis", approval_mode="contributors")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        person = lambda name, gender, **kw: Person.objects.create(tree=self.tree, name=name, gender=gender, **kw)  # noqa: E731
        self.bapak = person("Bapak Rahman", "male", is_living=False, birth_date="1940-03-12", death_date="2015-06-01")
        self.ibu = person("Ibu Siti", "female", is_living=False, birth_date="1943-01-01", birth_date_precision="about")
        self.ahmad = person("Ahmad Rahman", "male", birth_date="1965-11-02")
        self.link("spouse", self.bapak, self.ibu)
        self.link("parent_child", self.bapak, self.ahmad)
        self.link("parent_child", self.ibu, self.ahmad)

    def link(self, type, a, b, **kw):
        return Relationship.objects.create(tree=self.tree, type=type, person_a=a, person_b=b, **kw)

    def invite(self, role="viewer", **kw):
        return Invitation.objects.create(tree=self.tree, role=role, invited_by=self.owner, **kw)

    def test_preview_names_the_inviter_and_the_family(self):
        inv = self.invite("editor", needs_approval=True)
        body = self.client.get(f"/api/join/{inv.code}/").json()
        self.assertEqual((body["inviter_name"], body["role"], body["effective_role"], body["approval_mode"]),
                         ("Dewi", "editor", "viewer", "contributors"))  # Gratis has no editors
        self.assertEqual({k: body["family"][k] for k in ("people", "generations", "since")},
                         {"people": 3, "generations": 2, "since": 1940})
        self.assertEqual([f["name"] for f in body["family"]["founders"]], ["Bapak Rahman", "Ibu Siti"])
        self.assertIsNone(body["my_request"])
        self.assertNotIn("invited_by", body)
        self.assertNotIn("dewi68", str(body))

    def test_invitation_for_one_person(self):
        gita = Person.objects.create(tree=self.tree, name="Gita", gender="female")
        self.link("spouse", self.ahmad, gita)
        inv = self.invite("editor", person=gita)
        self.assertEqual(self.client.get(f"/api/join/{inv.code}/").json()["for_person"],
                         {"id": gita.id, "name": "Gita", "gender": "female", "hint": "istri Ahmad Rahman"})

    def test_preview_tells_my_waiting_request(self):
        inv = self.invite(needs_approval=True)
        self.client.force_authenticate(self.guest)
        self.client.post(f"/api/join/{inv.code}/accept/", {"person": self.ahmad.id}, format="json")
        self.assertEqual(self.client.get(f"/api/join/{inv.code}/").json()["my_request"]["person_name"], "Ahmad Rahman")

    def test_summary_usable_and_not(self):
        inv = self.invite()
        url = f"/api/join/{inv.code}/summary/"
        body = self.client.get(url).json()
        self.assertEqual((body["tree_name"], body["inviter_name"], body["usable"], body["problem"], body["people"]),
                         ("Keluarga Besar Rahman", "Dewi", True, None, 3))
        self.assertNotIn("founders", body)
        Invitation.objects.update(expires_at=timezone.now() - timedelta(days=1))
        body = self.client.get(url).json()
        self.assertEqual((body["usable"], body["problem"], bool(body["expires_at"])), (False, "expired", True))

    def test_summary_says_what_step_one_says(self):
        inv = self.invite("editor", needs_approval=True)
        body = self.client.get(f"/api/join/{inv.code}/summary/").json()
        self.assertEqual((body["role"], body["effective_role"], body["approval_mode"], body["needs_approval"]),
                         ("editor", "viewer", "contributors", True))  # Gratis has no editors
        preview = self.client.get(f"/api/join/{inv.code}/").json()
        self.assertEqual({k: body[k] for k in ("role", "effective_role", "approval_mode", "needs_approval")},
                         {k: preview[k] for k in ("role", "effective_role", "approval_mode", "needs_approval")})

    def test_wrong_codes_count_per_visitor(self):
        codes = [self.client.get("/api/join/RAHMA-000000/summary/", HTTP_X_FORWARDED_FOR="10.0.0.1").status_code for _ in range(11)]
        self.assertEqual(codes, [404] * 10 + [429])
        self.assertEqual(self.client.get("/api/join/RAHMA-000000/summary/", HTTP_X_FORWARDED_FOR="10.0.0.2").status_code, 404)

    def test_people_hint_hides_adoption(self):
        putri = Person.objects.create(tree=self.tree, name="Putri", gender="female")
        tono = Person.objects.create(tree=self.tree, name="Tono", gender="male")
        self.link("parent_child", tono, putri)
        self.link("parent_child", self.ahmad, putri, is_biological=False)
        inv = self.invite()
        self.client.force_authenticate(self.guest)
        find = lambda q: {p["name"]: p["hint"] for p in self.client.get(f"/api/join/{inv.code}/people/", {"q": q}).json()}  # noqa: E731
        self.assertEqual(find("rahman"), {"Ahmad Rahman": "anak Bapak Rahman & Ibu Siti", "Bapak Rahman": "suami Ibu Siti"})
        self.assertEqual(find("putri"), {"Putri": "anak Ahmad Rahman"})
