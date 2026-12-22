import io
import shutil
import tempfile

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from people.models import MediaItem, Person
from trees.models import Tree, TreeMembership

_TMP_MEDIA = tempfile.mkdtemp(prefix="silsilah-test-media-")


def png(name="foto.png"):
    buf = io.BytesIO()
    Image.new("RGB", (4, 4), "white").save(buf, "PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


@override_settings(MEDIA_ROOT=_TMP_MEDIA)
class MediaDetailsTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(_TMP_MEDIA, ignore_errors=True)

    def setUp(self):
        self.owner = User.objects.create_user("owner", "o@example.com", "pass12345")
        self.tree = Tree.objects.create(name="Keluarga", owner=self.owner, plan="keluarga")
        TreeMembership.objects.create(tree=self.tree, user=self.owner, role="owner")
        self.editor = User.objects.create_user("editor", "e@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=self.editor, role="editor")
        self.viewer = User.objects.create_user("viewer", "v@example.com", "pass12345")
        TreeMembership.objects.create(tree=self.tree, user=self.viewer, role="viewer")
        self.person = Person.objects.create(tree=self.tree, name="Ahmad", is_living=False)
        self.item = MediaItem.objects.create(person=self.person, image=png())
        self.url = f"/api/trees/{self.tree.id}/people/{self.person.id}/media/{self.item.id}/"
        self.body = {"caption": "Pernikahan 1962", "event_date": "1962-06-10"}

    def patch(self, user, body, **kw):
        self.client.force_authenticate(user)
        return self.client.patch(self.url, body, **kw)

    def test_contributor_fills_in_the_details(self):
        res = self.patch(self.editor, self.body, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.item.refresh_from_db()
        self.assertEqual((self.item.caption, str(self.item.event_date)), ("Pernikahan 1962", "1962-06-10"))

    def test_reader_is_refused(self):
        res = self.patch(self.viewer, self.body, format="json")
        self.assertEqual(res.status_code, 403)
        self.item.refresh_from_db()
        self.assertEqual((self.item.caption, self.item.event_date), ("", None))

    def test_an_image_sent_along_is_ignored(self):
        before = self.item.image.name
        res = self.patch(self.editor, {**self.body, "image": png("lain.png")}, format="multipart")
        self.assertEqual(res.status_code, 200, res.data)
        self.item.refresh_from_db()
        self.assertEqual(self.item.image.name, before)
        self.assertEqual(self.item.caption, "Pernikahan 1962")

    def test_approval_mode_allows_filling_in_once(self):
        self.tree.approval_mode = Tree.APPROVAL_CONTRIBUTORS
        self.tree.save()
        self.assertEqual(self.patch(self.editor, self.body, format="json").status_code, 200)
        res = self.patch(self.editor, {"caption": "Lain", "event_date": None}, format="json")
        self.assertEqual(res.status_code, 403)
        self.item.refresh_from_db()
        self.assertEqual(self.item.caption, "Pernikahan 1962")
