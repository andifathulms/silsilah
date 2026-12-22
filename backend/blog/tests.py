"""The blog: the Markdown subset renders safely; drafts and scheduled
articles stay out of the public API; staff write, schedule and publish, and
only a superuser deletes; readers and shares are counted once per address,
never for crawlers, and shown publicly only from the threshold."""
import io
import shutil
import tempfile
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from . import markdown as md
from . import services, stats
from .models import Article, ArticleImage, BlogSettings

BROWSER = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"
MEDIA = tempfile.mkdtemp()


def png(name="a.png"):
    buf = io.BytesIO()
    Image.new("RGB", (4, 3), (20, 80, 40)).save(buf, "PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


class RenderTests(TestCase):
    def test_blocks(self):
        html = md.render("## Asal Usul Marga\n\nParagraf satu\nbaris dua\n\n- satu\n- dua\n\n1. pertama\n2. kedua\n\n"
                         "> kutipan bijak\n\n---\n\n### Sub bagian")
        self.assertIn('<h2 id="asal-usul-marga">Asal Usul Marga</h2>', html)
        self.assertIn("<p>Paragraf satu<br>baris dua</p>", html)
        self.assertIn("<ul><li>satu</li><li>dua</li></ul>", html)
        self.assertIn("<ol><li>pertama</li><li>kedua</li></ol>", html)
        self.assertIn("<blockquote><p>kutipan bijak</p></blockquote>", html)
        self.assertIn("<hr>", html)
        self.assertIn('<h3 id="sub-bagian">Sub bagian</h3>', html)

    def test_inline(self):
        html = md.render("Ini **penting** dan *miring*, lihat [harga](/#pricing) atau [luar](https://contoh.id/a_b_c).")
        self.assertIn("<strong>penting</strong>", html)
        self.assertIn("<em>miring</em>", html)
        self.assertIn('<a href="/#pricing">harga</a>', html)
        self.assertIn('<a href="https://contoh.id/a_b_c" rel="noopener" target="_blank">luar</a>', html)

    def test_images_with_captions(self):
        html = md.render('![Kakek dan nenek](/api/blog/images/3/ "Yogyakarta, 1962")')
        self.assertEqual(html, '<figure><img src="/api/blog/images/3/" alt="Kakek dan nenek" loading="lazy">'
                               "<figcaption>Yogyakarta, 1962</figcaption></figure>")

    def test_nothing_unsafe_gets_through(self):
        html = md.render("<script>alert(1)</script> [klik](javascript:alert(1)) [x](//evil.com)\n\n"
                         '![a](javascript:alert(1))\n\n<img src=x onerror=alert(1)>\n\n[q](https://x.id/"onmouseover="a)')
        self.assertNotIn("<script", html)
        self.assertNotIn("<img src=x", html)
        self.assertNotIn('href="javascript', html)
        self.assertNotIn('href="//evil', html)
        self.assertNotIn('src="javascript', html)
        self.assertNotIn('"onmouseover', html)
        self.assertIn("&lt;script&gt;", html)

    def test_reading_time_description_and_sections(self):
        body = "## Satu\n\n" + " ".join(["kata"] * 450) + "\n\n### Dua"
        self.assertEqual(md.reading_minutes(body), 2)
        self.assertEqual(md.headings(body), [{"id": "satu", "text": "Satu", "level": 2},
                                             {"id": "dua", "text": "Dua", "level": 3}])
        article = Article(title="x", body="**Tebal** dan [tautan](/a). " * 30)
        self.assertTrue(services.description(article).startswith("Tebal dan tautan."))
        self.assertLessEqual(len(services.description(article)), 160)


class PublicBlogTests(TestCase):
    def setUp(self):
        cache.clear()
        now = timezone.now()
        self.client = APIClient()
        self.live = Article.objects.create(
            title="Menelusuri Kakek Buyut", slug="menelusuri-kakek-buyut", category="riset",
            excerpt="Dari mana memulai.", body="## Mulai dari yang hidup\n\nTanya yang tertua.",
            status="published", published_at=now - timedelta(days=1))
        Article.objects.create(title="Draf Rahasia", slug="draf-rahasia", body="rahasia", status="draft")
        Article.objects.create(title="Terjadwal Rahasia", slug="terjadwal-rahasia", body="rahasia",
                               status="published", published_at=now + timedelta(days=2))

    def test_lists_live_articles_only(self):
        data = self.client.get("/api/blog/").json()
        self.assertEqual([a["slug"] for a in data["results"]], ["menelusuri-kakek-buyut"])
        self.assertEqual({c["key"]: c["count"] for c in data["categories"]}["riset"], 1)
        self.assertEqual(self.client.get("/api/blog/?kategori=cerita").json()["count"], 0)
        self.assertEqual([a["slug"] for a in self.client.get("/api/blog/index/").json()], ["menelusuri-kakek-buyut"])

    def test_article(self):
        data = self.client.get("/api/blog/menelusuri-kakek-buyut/").json()
        self.assertIn('<h2 id="mulai-dari-yang-hidup">', data["html"])
        self.assertEqual(data["toc"][0]["id"], "mulai-dari-yang-hidup")
        self.assertEqual(data["category_label"], "Menelusuri leluhur")
        self.assertIsNone(data["views"])
        for slug in ("draf-rahasia", "terjadwal-rahasia", "tidak-ada"):
            self.assertEqual(self.client.get(f"/api/blog/{slug}/").status_code, 404)

    @override_settings(MEDIA_ROOT=MEDIA)
    def test_images_are_public_at_a_stable_address(self):
        image = ArticleImage.objects.create(image=png(), content_type="image/png")
        res = self.client.get(f"/api/blog/images/{image.pk}/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res["Content-Type"], "image/png")
        self.assertIn("immutable", res["Cache-Control"])
        self.assertEqual(self.client.get("/api/blog/images/999/").status_code, 404)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)


@override_settings(MEDIA_ROOT=MEDIA)
class StaffBlogTests(TestCase):
    def setUp(self):
        self.staff = User.objects.create_user("penulis", password="x-Strong-pass-91", is_staff=True)
        self.boss = User.objects.create_superuser("bos", password="x-Strong-pass-91")
        self.member = User.objects.create_user("anggota", password="x-Strong-pass-91")
        self.client = APIClient()
        self.client.force_authenticate(self.staff)

    def test_members_and_visitors_get_nothing(self):
        for user in (self.member, None):
            c = APIClient()
            if user:
                c.force_authenticate(user)
            self.assertIn(c.get("/api/staff/blog/articles/").status_code, (401, 403))
            self.assertIn(c.post("/api/staff/blog/articles/", {"title": "x"}, format="json").status_code, (401, 403))
        self.assertTrue(self.client.get("/api/auth/me/").json()["is_staff"])

    def test_write_schedule_and_publish(self):
        res = self.client.post("/api/staff/blog/articles/", {"title": "Arti Kata Silsilah"}, format="json")
        self.assertEqual(res.status_code, 201)
        pk, slug = res.json()["id"], res.json()["slug"]
        self.assertEqual(slug, "arti-kata-silsilah")
        self.assertEqual(res.json()["state"], "draft")

        empty = self.client.patch(f"/api/staff/blog/articles/{pk}/", {"status": "published"}, format="json")
        self.assertIn("body", empty.json())

        later = self.client.patch(f"/api/staff/blog/articles/{pk}/", {
            "body": "Isi.", "status": "published", "published_at": "2099-01-01T08:00"}, format="json").json()
        self.assertEqual(later["state"], "scheduled")
        self.assertTrue(later["published_at"].startswith("2099-01-01T01:00:00"))  # 08:00 WIB
        self.assertEqual(APIClient().get(f"/api/blog/{slug}/").status_code, 404)

        now = self.client.patch(f"/api/staff/blog/articles/{pk}/", {"published_at": ""}, format="json").json()
        self.assertEqual(now["state"], "live")
        self.assertEqual(APIClient().get(f"/api/blog/{slug}/").status_code, 200)

        moved = self.client.patch(f"/api/staff/blog/articles/{pk}/", {"slug": "alamat-baru"}, format="json")
        self.assertIn("slug", moved.json())

    def test_default_author(self):
        pk = self.client.post("/api/staff/blog/articles/", {"title": "Tanpa penulis"}, format="json").json()["id"]
        self.assertEqual(Article.objects.get(pk=pk).author_name, "Tim Jejak Silsilah")
        self.client.patch(f"/api/staff/blog/articles/{pk}/", {"author_name": "  "}, format="json")
        self.assertEqual(Article.objects.get(pk=pk).author_name, "Tim Jejak Silsilah")

    def test_slugs_stay_unique_and_clear_of_api_paths(self):
        a = self.client.post("/api/staff/blog/articles/", {"title": "Sama"}, format="json").json()
        b = self.client.post("/api/staff/blog/articles/", {"title": "Sama"}, format="json").json()
        self.assertEqual((a["slug"], b["slug"]), ("sama", "sama-2"))
        self.assertEqual(self.client.post("/api/staff/blog/articles/", {"title": "Index"}, format="json").json()["slug"],
                         "index-2")
        res = self.client.patch(f"/api/staff/blog/articles/{a['id']}/", {"slug": "sama-2"}, format="json")
        self.assertIn("slug", res.json())

    def test_cover_body_images_and_preview(self):
        pk = self.client.post("/api/staff/blog/articles/", {"title": "Bergambar"}, format="json").json()["id"]
        res = self.client.post(f"/api/staff/blog/articles/{pk}/cover/", {"image": png()}, format="multipart")
        self.assertTrue(res.json()["cover"].startswith("/api/blog/images/"))
        bad = SimpleUploadedFile("x.png", b"<svg onload=alert(1)>", content_type="image/png")
        self.assertEqual(self.client.post("/api/staff/blog/images/", {"image": bad}, format="multipart").status_code, 400)
        res = self.client.post("/api/staff/blog/images/", {"image": png(), "article": pk, "alt": "Foto [lama]"},
                               format="multipart").json()
        self.assertEqual(res["markdown"], f"![Foto [lama]({res['url']})")
        prev = self.client.post("/api/staff/blog/preview/", {"body": "## A\n\n" + res["markdown"]}, format="json").json()
        self.assertIn(f'<img src="{res["url"]}"', prev["html"])

    def test_only_a_superuser_deletes_and_sets_the_threshold(self):
        pk = self.client.post("/api/staff/blog/articles/", {"title": "Hapus"}, format="json").json()["id"]
        self.assertEqual(self.client.delete(f"/api/staff/blog/articles/{pk}/").status_code, 403)
        self.assertEqual(self.client.patch("/api/staff/blog/settings/", {"public_views_threshold": 5},
                                           format="json").status_code, 403)
        boss = APIClient()
        boss.force_authenticate(self.boss)
        self.assertEqual(boss.patch("/api/staff/blog/settings/", {"public_views_threshold": 5},
                                    format="json").status_code, 200)
        self.assertEqual(BlogSettings.current().public_views_threshold, 5)
        self.assertEqual(boss.delete(f"/api/staff/blog/articles/{pk}/").status_code, 204)


class ReadersAndSharesTests(TestCase):
    def setUp(self):
        cache.clear()
        self.article = Article.objects.create(title="Dibaca", slug="dibaca", body="Isi.", status="published",
                                              published_at=timezone.now() - timedelta(hours=1))
        self.draft = Article.objects.create(title="Draf", slug="draf", body="Isi.")
        self.client = APIClient(HTTP_USER_AGENT=BROWSER)

    def read(self, slug="dibaca", ip="1.1.1.1", ua=BROWSER, **data):
        return self.client.post(f"/api/blog/{slug}/view/", data, format="json", REMOTE_ADDR=ip, HTTP_USER_AGENT=ua)

    def test_sources(self):
        self.assertEqual(stats.source_of("https://www.google.co.id/"), "search")
        self.assertEqual(stats.source_of("https://l.facebook.com/x"), "social")
        self.assertEqual(stats.source_of(""), "direct")
        self.assertEqual(stats.source_of("", "share"), "social")
        self.assertEqual(stats.source_of("https://contoh.id/a"), "other")

    def test_once_per_address_never_crawlers_or_drafts(self):
        self.assertEqual(self.read().status_code, 204)
        self.read()
        self.read(ip="2.2.2.2", referrer="https://www.google.com/")
        self.read(ip="3.3.3.3", ua="WhatsApp/2.23.20 A")
        self.read(ip="4.4.4.4", ua="Mozilla/5.0 (compatible; Googlebot/2.1)")
        self.read(slug="draf", ip="5.5.5.5")
        self.article.refresh_from_db()
        self.draft.refresh_from_db()
        self.assertEqual((self.article.views, self.draft.views), (2, 0))
        sources = {r["key"]: r["views"] for r in stats.by_source(self.article.view_days.all())}
        self.assertEqual((sources["direct"], sources["search"]), (1, 1))

    def test_public_count_from_the_threshold(self):
        Article.objects.filter(pk=self.article.pk).update(views=19)
        self.assertIsNone(self.client.get("/api/blog/dibaca/").json()["views"])
        Article.objects.filter(pk=self.article.pk).update(views=20)
        self.assertEqual(self.client.get("/api/blog/dibaca/").json()["views"], 20)

    def test_shares_per_channel(self):
        for ip, channel in (("1.1.1.1", "whatsapp"), ("1.1.1.1", "whatsapp"), ("2.2.2.2", "whatsapp"),
                            ("2.2.2.2", "copy"), ("3.3.3.3", "fax")):
            self.client.post("/api/blog/dibaca/share/", {"channel": channel}, format="json", REMOTE_ADDR=ip)
        self.client.post("/api/blog/draf/share/", {"channel": "x"}, format="json")
        self.article.refresh_from_db()
        self.assertEqual(self.article.shares, 3)
        staff = APIClient()
        staff.force_authenticate(User.objects.create_user("s", is_staff=True))
        data = staff.get("/api/staff/blog/analytics/?days=7").json()
        self.assertEqual(data["shares_period"], 3)
        self.assertEqual({c["key"]: c["shares"] for c in data["shares_by_channel"]}["whatsapp"], 2)
        detail = staff.get(f"/api/staff/blog/articles/{self.article.pk}/").json()
        self.assertEqual(detail["stats"]["shares"], 3)
