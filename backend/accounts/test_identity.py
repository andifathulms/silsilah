from unittest import mock

from django.contrib.auth.models import User
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APITestCase

from . import google
from .display import display_name, public_name
from .models import AccountProfile, GoogleIdentity


class DisplayNameTests(SimpleTestCase):
    def test_names(self):
        self.assertEqual(display_name(User(username="x1", first_name="Dewi", last_name="Rahman")), "Dewi Rahman")
        self.assertEqual(display_name(User(username="x1", email="dinda.raka@example.com")), "Dinda Raka")
        self.assertEqual(display_name(User(username="x1")), "Pengguna")
        self.assertEqual(public_name(User(username="x1", email="dinda.raka@example.com")), "")
        self.assertEqual(public_name(None), "")


class LoginTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user("citra77", "citra@example.com", "melati-1994", first_name="Citra")

    def login(self, **body):
        return self.client.post("/api/auth/login/", body, format="json")

    def test_email_any_case_or_username(self):
        for identifier in ("citra@example.com", "Citra@Example.com", "CITRA77"):
            res = self.login(identifier=identifier, password="melati-1994")
            self.assertEqual(res.status_code, 200, identifier)
            self.assertEqual(res.json()["user"]["display_name"], "Citra")

    def test_old_clients_still_send_username(self):
        self.assertEqual(self.login(username="citra77", password="melati-1994").status_code, 200)

    def test_wrong_and_unknown_answer_the_same(self):
        for body in ({"identifier": "citra77", "password": "salah"}, {"identifier": "siapa", "password": "salah"}, {}):
            res = self.login(**body)
            self.assertEqual((res.status_code, res.json()["code"]), (400, "invalid_credentials"))

    def test_inactive_only_with_the_right_password(self):
        User.objects.update(is_active=False)
        self.assertEqual(self.login(identifier="citra77", password="salah").json()["code"], "invalid_credentials")
        res = self.login(identifier="citra77", password="melati-1994")
        self.assertEqual((res.status_code, res.json()["code"]), (403, "inactive"))


class RegisterTests(APITestCase):
    def register(self, **body):
        return self.client.post("/api/auth/register/", body, format="json")

    def test_name_email_password(self):
        res = self.register(name="Laila Rahman", email="Laila@example.com", password="kebun-teh-1994")
        self.assertEqual(res.status_code, 201)
        user = User.objects.get()
        self.assertEqual((user.username, user.email, user.first_name, user.last_name),
                         ("laila", "laila@example.com", "Laila Rahman", ""))
        self.assertEqual(res.json()["user"]["display_name"], "Laila Rahman")

    def test_field_codes(self):
        User.objects.create_user("citra77", "citra@example.com", "melati-1994")
        res = self.register(name="", email="CITRA@example.com", password="pendek")
        self.assertEqual(res.status_code, 400)
        body = res.json()
        self.assertEqual((body["code"], body["name"], body["email"], body["password"]),
                         ("invalid", ["required"], ["email_taken"], ["password_too_short"]))
        body = self.register(name="Laila", email="laila", password="9182736450").json()
        self.assertEqual((body["email"], body["password"]), (["invalid"], ["password_entirely_numeric"]))
        self.assertEqual(self.register(name="L", email="l@example.com", password="password123").json()["password"],
                         ["password_too_common"])


@override_settings(GOOGLE_CLIENT_ID="client-123")
class GoogleLinkTests(APITestCase):
    def google(self, sub="g-9", email="citra@example.com"):
        with mock.patch.object(google, "verify", return_value={"sub": sub, "email": email, "email_verified": True}):
            return self.client.post("/api/auth/google/", {"credential": "x"}, format="json")

    def setUp(self):
        self.user = User.objects.create_user("citra77", "citra@example.com", "melati-1994", first_name="Citra")

    def test_verified_password_account_is_linked(self):
        AccountProfile.mark_verified(self.user)
        res = self.google()
        self.assertEqual((res.status_code, res.json()["created"]), (200, False))
        self.assertEqual(GoogleIdentity.objects.get().user, self.user)

    def test_unverified_password_account_is_refused(self):
        res = self.google()
        self.assertEqual((res.status_code, res.json()["code"]), (409, "email_taken"))
        self.assertFalse(GoogleIdentity.objects.exists())

    def test_second_google_account_cannot_take_over(self):
        AccountProfile.mark_verified(self.user)
        self.google()
        self.assertEqual(self.google(sub="g-10").status_code, 409)

    def test_google_account_counts_as_verified(self):
        self.google(email="baru@example.com")
        self.assertTrue(AccountProfile.objects.get(user__email="baru@example.com").email_verified_at)
