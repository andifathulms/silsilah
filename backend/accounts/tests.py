from unittest import mock

from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from . import google
from .models import GoogleIdentity

URL = "/api/auth/google/"


def claims(sub="g-1", email="dinda.raka@gmail.com", **extra):
    return {"sub": sub, "email": email, "email_verified": True,
            "iss": "https://accounts.google.com", "given_name": "Dinda",
            "family_name": "Raka", **extra}


@override_settings(GOOGLE_CLIENT_ID="client-123.apps.googleusercontent.com")
class GoogleLoginTests(APITestCase):
    def post(self, verified=None, error=None):
        with mock.patch.object(google, "verify") as verify:
            if error:
                verify.side_effect = google.GoogleTokenError(error)
            else:
                verify.return_value = verified or claims()
            return self.client.post(URL, {"credential": "id-token"}, format="json")

    def test_get_returns_client_id(self):
        res = self.client.get(URL)
        self.assertEqual(res.json(), {"client_id": "client-123.apps.googleusercontent.com"})

    @override_settings(GOOGLE_CLIENT_ID="")
    def test_off_without_client_id(self):
        self.assertEqual(self.client.get(URL).json(), {"client_id": None})
        self.assertEqual(self.client.post(URL, {"credential": "x"}, format="json").status_code, 404)

    def test_first_login_creates_account_without_password(self):
        res = self.post()
        self.assertEqual(res.status_code, 201)
        body = res.json()
        self.assertTrue(body["created"])
        user = User.objects.get(email="dinda.raka@gmail.com")
        self.assertEqual(user.username, "dinda.raka")
        self.assertEqual((user.first_name, user.last_name), ("Dinda", "Raka"))
        self.assertFalse(user.has_usable_password())
        self.assertEqual(body["token"], Token.objects.get(user=user).key)
        self.assertEqual(GoogleIdentity.objects.get(user=user).sub, "g-1")

    def test_second_login_reuses_account(self):
        first = self.post().json()
        res = self.post()
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.json()["created"])
        self.assertEqual(res.json()["token"], first["token"])
        self.assertEqual(User.objects.count(), 1)

    def test_matched_by_sub_even_if_email_changed(self):
        self.post()
        res = self.post(claims(email="new.address@gmail.com"))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(User.objects.count(), 1)

    def test_existing_password_account_is_not_linked(self):
        User.objects.create_user("dinda", email="Dinda.Raka@gmail.com", password="pw123456!")
        res = self.post()
        self.assertEqual(res.status_code, 409)
        self.assertEqual(res.json()["code"], "email_taken")
        self.assertFalse(GoogleIdentity.objects.exists())

    def test_username_taken_gets_a_number(self):
        User.objects.create_user("dinda.raka", email="other@example.com", password="pw123456!")
        self.post()
        self.assertTrue(User.objects.filter(username="dinda.raka2").exists())

    def test_bad_token_rejected(self):
        res = self.post(error="bad signature")
        self.assertEqual(res.status_code, 400)
        self.assertEqual(User.objects.count(), 0)

    def test_inactive_user_refused(self):
        self.post()
        User.objects.update(is_active=False)
        self.assertEqual(self.post().status_code, 403)


class VerifyTests(APITestCase):
    @override_settings(GOOGLE_CLIENT_ID="")
    def test_unconfigured_raises(self):
        with self.assertRaises(google.GoogleTokenError):
            google.verify("anything")

    @override_settings(GOOGLE_CLIENT_ID="client-123")
    def test_unverified_email_rejected(self):
        with mock.patch.object(google, "_keys") as keys, mock.patch("jwt.decode") as decode:
            keys.get_signing_key_from_jwt.return_value = mock.Mock(key="k")
            decode.return_value = claims(email_verified=False)
            with self.assertRaises(google.GoogleTokenError):
                google.verify("tok")

    @override_settings(GOOGLE_CLIENT_ID="client-123")
    def test_wrong_issuer_rejected(self):
        with mock.patch.object(google, "_keys") as keys, mock.patch("jwt.decode") as decode:
            keys.get_signing_key_from_jwt.return_value = mock.Mock(key="k")
            decode.return_value = claims(iss="https://evil.example")
            with self.assertRaises(google.GoogleTokenError):
                google.verify("tok")
