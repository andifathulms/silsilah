"""The backoffice: staff only; lists carry counts, never the people inside a
tree; looking inside takes a reason and a time-limited, Viewer-level support
session; money and print actions go through billing and are audited; only
superusers give plans or change accounts."""
from datetime import timedelta

from django.contrib.auth.models import User
from django.core import mail
from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from accounts.models import UserActivity
from billing.models import Payment, PrintOrder
from people.models import Person
from trees.models import Tree, TreeMembership

from .models import StaffAction, SupportSession

SECRET = "Siti Rahasia Hidup"


class Base(TestCase):
    def setUp(self):
        cache.clear()
        self.boss = User.objects.create_superuser("bos", "bos@contoh.id", "x-Strong-pass-91")
        self.helper = User.objects.create_user("helper", "h@contoh.id", "x-Strong-pass-91", is_staff=True)
        self.owner = User.objects.create_user("rina", "rina@contoh.id", "x-Strong-pass-91", first_name="Rina")
        self.tree = Tree.objects.create(name="Keluarga Kusuma", owner=self.owner)
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.living = Person.objects.create(tree=self.tree, name=SECRET, is_living=True, birth_date="1990-02-03")
        self.gone = Person.objects.create(tree=self.tree, name="Mbah Darmo", is_living=False, birth_date="1920-01-01")
        self.boss_c = APIClient()
        self.boss_c.force_authenticate(self.boss)
        self.helper_c = APIClient()
        self.helper_c.force_authenticate(self.helper)


class AccessTests(Base):
    def test_only_staff(self):
        member = APIClient()
        member.force_authenticate(self.owner)
        for url in ("/api/staff/overview/", "/api/staff/users/", "/api/staff/trees/", "/api/staff/payments/",
                    "/api/staff/prints/", "/api/staff/plans/", "/api/staff/system/", "/api/staff/log/"):
            self.assertEqual(member.get(url).status_code, 403, url)
            self.assertEqual(APIClient().get(url).status_code, 401, url)
            self.assertEqual(self.boss_c.get(url).status_code, 200, url)

    def test_overview_counts(self):
        data = self.boss_c.get("/api/staff/overview/?days=7").json()
        self.assertEqual(data["kpis"]["new_users"]["value"], 3)
        self.assertEqual(data["kpis"]["people_added"]["value"], 2)
        self.assertEqual(data["kpis"]["active_trees"]["value"], 1)
        self.assertEqual(data["funnel"][1]["count"], 1)  # rina made a tree
        self.assertEqual(len(data["daily_signups"]), 7)

    def test_token_use_records_last_seen(self):
        token = Token.objects.create(user=self.owner)
        c = APIClient(HTTP_AUTHORIZATION=f"Token {token.key}")
        c.get("/api/auth/me/")
        self.assertTrue(UserActivity.objects.filter(user=self.owner).exists())


class PrivacyTests(Base):
    def test_lists_and_details_never_carry_people(self):
        for url in ("/api/staff/trees/", f"/api/staff/trees/{self.tree.pk}/", "/api/staff/users/",
                    f"/api/staff/users/{self.owner.pk}/", "/api/staff/overview/"):
            body = self.boss_c.get(url).content.decode()
            self.assertNotIn(SECRET, body, url)
            self.assertNotIn("Mbah Darmo", body, url)
        detail = self.boss_c.get(f"/api/staff/trees/{self.tree.pk}/").json()
        self.assertEqual(detail["people"], 2)

    def test_support_view_needs_a_reason_and_redacts_the_living(self):
        url = f"/api/staff/trees/{self.tree.pk}/support/"
        self.assertEqual(self.helper_c.get(url + "view/").status_code, 403)
        self.assertEqual(self.helper_c.post(url, {"reason": ""}, format="json").status_code, 400)
        self.assertEqual(self.helper_c.post(url, {"reason": "Tiket #12 pohon kosong"}, format="json").status_code, 201)
        data = self.helper_c.get(url + "view/").json()
        people = {p["id"]: p for p in data["people"]}
        self.assertIsNone(people[self.living.pk].get("birth_date"))
        self.assertEqual(people[self.gone.pk]["birth_date"], "1920-01-01")
        log = StaffAction.objects.get(action="tree.support_open")
        self.assertEqual((log.actor, log.reason), (self.helper, "Tiket #12 pohon kosong"))
        # The session is the helper's, and it expires.
        SupportSession.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.helper_c.get(url + "view/").status_code, 403)


    def test_superadmin_sees_the_whole_tree_and_it_is_logged(self):
        url = f"/api/staff/trees/{self.tree.pk}/support/view/"
        self.assertTrue(self.boss_c.get(f"/api/staff/trees/{self.tree.pk}/").json()["can_view_full"])
        self.assertFalse(self.helper_c.get(f"/api/staff/trees/{self.tree.pk}/").json()["can_view_full"])
        data = self.boss_c.get(url).json()
        self.assertTrue(data["full"])
        people = {p["id"]: p for p in data["people"]}
        self.assertIsNotNone(people[self.living.pk]["birth_date"])
        self.boss_c.get(url)  # a reload isn't a second log line
        self.assertEqual(StaffAction.objects.filter(action="tree.view_full", actor=self.boss).count(), 1)
        # Other staff still need a reason, and still see the living redacted.
        self.assertEqual(self.helper_c.get(url).status_code, 403)

    def test_support_view_carries_the_reason_and_the_counts(self):
        url = f"/api/staff/trees/{self.tree.pk}/support/"
        self.helper_c.post(url, {"reason": "Pemilik minta dibantu"}, format="json")
        data = self.helper_c.get(url + "view/").json()
        self.assertEqual(data["reason"], "Pemilik minta dibantu")
        self.assertEqual(data["counts"], {"people": 2, "generations": 1})

    def test_ending_a_session_closes_the_view_and_is_logged_once(self):
        url = f"/api/staff/trees/{self.tree.pk}/support/"
        self.helper_c.post(url, {"reason": "Tiket #12 pohon kosong"}, format="json")
        self.assertEqual(self.helper_c.post(url + "end/").status_code, 204)
        res = self.helper_c.get(url + "view/")
        self.assertEqual((res.status_code, res.json()["code"]), (403, "support_closed"))
        self.assertEqual(StaffAction.objects.filter(action="tree.support_end", actor=self.helper).count(), 1)
        # A second end has nothing to close: 204 again, no second line.
        self.assertEqual(self.helper_c.post(url + "end/").status_code, 204)
        self.assertEqual(StaffAction.objects.filter(action="tree.support_end").count(), 1)

    def test_ending_only_closes_your_own_session(self):
        other = User.objects.create_user("helper2", "h2@contoh.id", "x-Strong-pass-91", is_staff=True)
        other_c = APIClient()
        other_c.force_authenticate(other)
        url = f"/api/staff/trees/{self.tree.pk}/support/"
        self.helper_c.post(url, {"reason": "Tiket #12 pohon kosong"}, format="json")
        self.assertEqual(other_c.post(url + "end/").status_code, 204)
        self.assertEqual(self.helper_c.get(url + "view/").status_code, 200)
        self.assertFalse(StaffAction.objects.filter(action="tree.support_end").exists())

    def test_ending_needs_staff(self):
        member = APIClient()
        member.force_authenticate(self.owner)
        self.assertEqual(member.post(f"/api/staff/trees/{self.tree.pk}/support/end/").status_code, 403)


class MoneyTests(Base):
    def test_confirm_a_transfer_activates_the_plan_and_is_logged(self):
        p = Payment.objects.create(tree=self.tree, kind="plan", product="keluarga_year", description="Keluarga",
                                   amount=249000, provider="manual")
        self.assertEqual(self.helper_c.get("/api/staff/badges/").json()["payments_pending"], 1)
        url = f"/api/staff/payments/{p.pk}/"
        self.assertEqual(self.helper_c.post(url, {"action": "mark_paid"}, format="json").status_code, 400)
        res = self.helper_c.post(url, {"action": "mark_paid", "reference": "BCA 0391 a.n. Rina"}, format="json")
        self.assertEqual(res.json()["status"], "paid")
        self.assertEqual(res.json()["confirmed_by"], "helper")
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "keluarga")
        self.assertEqual(self.helper_c.post(url, {"action": "mark_paid", "reference": "lagi"}, format="json").status_code, 409)
        self.assertTrue(StaffAction.objects.filter(action="payment.mark_paid", target_id=str(p.pk)).exists())
        self.assertEqual(self.boss_c.get("/api/staff/payments/?status=paid").json()["revenue"]["total"], 249000)

    def test_print_pipeline(self):
        o = PrintOrder.objects.create(tree=self.tree, product="poster_a2", unit_price=149000, amount=149000,
                                      recipient_name="Rina", phone="0812", address="Jl. Mawar 1", city="Yogyakarta",
                                      status=PrintOrder.STATUS_PAID, created_by=self.owner)
        url = f"/api/staff/prints/{o.pk}/"
        self.assertEqual(self.helper_c.post(url, {"action": "start_production"}, format="json").json()["status"],
                         "in_production")
        self.assertEqual(self.helper_c.post(url, {"action": "ship"}, format="json").status_code, 400)
        res = self.helper_c.post(url, {"action": "ship", "tracking_number": "JNE123456"}, format="json").json()
        self.assertEqual((res["status"], res["tracking_number"]), ("shipped", "JNE123456"))
        self.assertIn("JNE123456", mail.outbox[-1].body)
        self.assertEqual(self.helper_c.post(url, {"action": "cancel", "reason": "salah"}, format="json").status_code, 409)

    def test_only_a_superuser_gives_plans(self):
        body = {"tree": self.tree.pk, "product": "keluarga_month", "reason": "penguji beta"}
        self.assertEqual(self.helper_c.post("/api/staff/plans/grant/", body, format="json").status_code, 403)
        self.assertEqual(self.boss_c.post("/api/staff/plans/grant/", body, format="json").status_code, 201)
        self.tree.refresh_from_db()
        self.assertEqual(self.tree.plan, "keluarga")
        gift = Payment.objects.get(provider="gift")
        self.assertEqual((gift.amount, gift.status), (0, "paid"))
        self.assertEqual(self.boss_c.get("/api/staff/payments/?status=paid").json()["revenue"]["total"], 0)
        plans = self.boss_c.get("/api/staff/plans/").json()
        self.assertEqual(plans["ending_30"], 1)
        res = self.helper_c.post("/api/staff/plans/remind/", {"tree": self.tree.pk}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertIn("Keluarga Kusuma", mail.outbox[-1].subject)


class AccountTests(Base):
    def test_superuser_deactivates_with_a_reason_and_signs_them_out(self):
        Token.objects.create(user=self.owner)
        url = f"/api/staff/users/{self.owner.pk}/"
        self.assertEqual(self.helper_c.patch(url, {"is_active": False, "reason": "spam"}, format="json").status_code, 403)
        self.assertEqual(self.boss_c.patch(url, {"is_active": False}, format="json").status_code, 400)
        res = self.boss_c.patch(url, {"is_active": False, "reason": "akun spam"}, format="json")
        self.assertFalse(res.json()["is_active"])
        self.assertFalse(Token.objects.filter(user=self.owner).exists())
        self.assertEqual(self.boss_c.patch(f"/api/staff/users/{self.boss.pk}/", {"is_staff": False, "reason": "uji coba"},
                                           format="json").status_code, 400)

    def test_log_is_everyone_for_superusers_and_own_for_staff(self):
        self.helper_c.post(f"/api/staff/trees/{self.tree.pk}/support/", {"reason": "bantu Rina"}, format="json")
        self.boss_c.post(f"/api/staff/trees/{self.tree.pk}/support/", {"reason": "cek ulang"}, format="json")
        self.assertEqual(self.boss_c.get("/api/staff/log/").json()["count"], 2)
        self.assertEqual(self.helper_c.get("/api/staff/log/").json()["count"], 1)


class ClientErrorTests(Base):
    def test_browser_errors_are_kept_for_staff_without_query_strings(self):
        c = APIClient()
        res = c.post("/api/client-errors/", {"message": "ChunkLoadError: x", "path": "/share/abc?p=3",
                                             "release": "abc123"}, format="json")
        self.assertEqual(res.status_code, 204)
        items = self.helper_c.get("/api/staff/system/").json()["client_errors"]
        self.assertEqual(items[0]["message"], "ChunkLoadError: x")
        self.assertEqual(items[0]["path"], "/share/abc")
        for _ in range(30):
            c.post("/api/client-errors/", {"message": "again"}, format="json")
        self.assertLessEqual(len(self.helper_c.get("/api/staff/system/").json()["client_errors"]), 30)
