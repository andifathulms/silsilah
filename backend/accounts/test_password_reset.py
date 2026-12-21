import re
from unittest import mock

from django.contrib.auth.models import User
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from silsilah.emails import send_email

from .models import AccountProfile


@override_settings(FRONTEND_URL="https://example.test")
class PasswordResetTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("citra77", "citra@example.com", "melati-1994", first_name="Citra")

    def ask(self, email="citra@example.com", **extra):
        return self.client.post("/api/auth/password-reset/", {"email": email}, format="json", **extra)

    def link(self):
        self.ask()
        return dict(re.search(r"atur-ulang\?uid=(?P<uid>[\w-]+)&token=(?P<token>[\w-]+)", mail.outbox[-1].body).groupdict())

    def confirm(self, link, password="kebun-teh-1994"):
        return self.client.post("/api/auth/password-reset/confirm/", {**link, "password": password}, format="json")

    def test_unknown_address_answers_the_same_and_sends_nothing(self):
        self.assertEqual(self.ask("siapa@example.com").status_code, 204)
        self.assertEqual(mail.outbox, [])

    def test_known_address_gets_one_email(self):
        self.assertEqual(self.ask("CITRA@example.com").status_code, 204)
        message = mail.outbox[0]
        self.assertEqual((message.to, message.subject), (["citra@example.com"], "Atur ulang kata sandi Jejak Silsilah"))
        self.assertIn("Halo Citra,", message.body)
        self.assertIn("https://example.test/login/atur-ulang?uid=", message.body)
        self.assertIn("/email/wordmark.png", message.alternatives[0][0])

    def test_google_only_account_is_told_to_use_google(self):
        self.user.set_unusable_password()
        self.user.save()
        self.ask()
        self.assertEqual(mail.outbox[0].subject, "Akun Anda memakai Masuk dengan Google")
        self.assertNotIn("atur-ulang", mail.outbox[0].body)

    def test_three_per_address_and_ten_per_visitor(self):
        for _ in range(5):
            self.assertEqual(self.ask().status_code, 204)
        self.assertEqual(len(mail.outbox), 3)
        cache.clear()
        mail.outbox.clear()
        for n in range(12):
            User.objects.create_user(f"u{n}", f"u{n}@example.com", "melati-1994")
            self.ask(f"u{n}@example.com")
        self.assertEqual(len(mail.outbox), 10)

    def test_confirm_signs_out_everywhere_and_in_here(self):
        old = Token.objects.create(user=self.user).key
        link = self.link()
        self.assertEqual(self.client.get("/api/auth/password-reset/check/", link).json(), {"ok": True})
        res = self.confirm(link)
        self.assertEqual(res.status_code, 200)
        self.assertNotEqual(res.json()["token"], old)
        self.assertFalse(Token.objects.filter(key=old).exists())
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("kebun-teh-1994"))
        self.assertTrue(AccountProfile.objects.get(user=self.user).email_verified_at)
        self.assertEqual(self.confirm(link).json()["code"], "link_invalid")  # used once

    def test_weak_password_keeps_the_link(self):
        link = self.link()
        res = self.confirm(link, "12345678")
        self.assertEqual((res.status_code, res.json()["code"]), (400, "invalid"))
        self.assertIn("password_entirely_numeric", res.json()["password"])
        self.assertEqual(self.confirm(link).status_code, 200)

    def test_old_or_broken_link(self):
        link = self.link()
        with override_settings(PASSWORD_RESET_TIMEOUT=-1):
            self.assertEqual(self.confirm(link).json()["code"], "link_invalid")
        for bad in ({}, {"uid": "!!", "token": "x"}, {"uid": link["uid"], "token": "x"}):
            res = self.client.get("/api/auth/password-reset/check/", bad)
            self.assertEqual((res.status_code, res.json()["code"]), (400, "link_invalid"))

    def test_mail_failure_is_not_an_error(self):
        with mock.patch("django.core.mail.EmailMultiAlternatives.send", side_effect=OSError):
            self.assertEqual(self.ask().status_code, 204)
            self.assertFalse(send_email(["a@example.com"], "x", ["y"]))
        self.assertFalse(send_email([""], "x", ["y"]))
