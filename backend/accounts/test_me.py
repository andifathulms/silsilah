from django.contrib.auth.models import User
from rest_framework.test import APITestCase


class MeTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user("dewi", "dewi@example.com", "pass12345")

    def test_patch_changes_the_two_names(self):
        self.client.force_authenticate(self.user)
        res = self.client.patch(
            "/api/auth/me/",
            {"first_name": "  Dewi ", "last_name": "Rahman", "username": "lain", "email": "x@example.com", "is_staff": True},
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["display_name"], "Dewi Rahman")
        self.user.refresh_from_db()
        self.assertEqual((self.user.first_name, self.user.last_name), ("Dewi", "Rahman"))
        self.assertEqual((self.user.username, self.user.email, self.user.is_staff), ("dewi", "dewi@example.com", False))

    def test_empty_first_name_is_refused(self):
        self.client.force_authenticate(self.user)
        res = self.client.patch("/api/auth/me/", {"first_name": "  ", "last_name": "X"}, format="json")
        self.assertEqual(res.status_code, 400)
        self.user.refresh_from_db()
        self.assertEqual(self.user.last_name, "")

    def test_anonymous_is_refused(self):
        res = self.client.patch("/api/auth/me/", {"first_name": "Dewi"}, format="json")
        self.assertEqual(res.status_code, 401)
