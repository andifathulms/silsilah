"""The blog (/blog): articles written by staff at /staf/blog, read on the
public Next.js pages (server-rendered, so search engines get the full text).
See blog/markdown.py for the body format and blog/stats.py for readers."""
from django.conf import settings
from django.db import models


class ArticleImage(models.Model):
    """An image used by an article, as its cover or inside the body. Served at
    a stable public address (/api/blog/images/<id>/) whatever the storage, so
    the address can live in Markdown and in link previews."""
    article = models.ForeignKey("Article", on_delete=models.SET_NULL, null=True, blank=True, related_name="images")
    image = models.ImageField(upload_to="blog/")
    content_type = models.CharField(max_length=40, default="image/jpeg")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def url(self):
        return f"/api/blog/images/{self.pk}/"


class Article(models.Model):
    """Live once published and its published_at has passed (a future time
    schedules it). A live article keeps its slug."""
    CATEGORIES = [
        ("cerita", "Kisah keluarga"),
        ("tradisi", "Adat & kekerabatan"),
        ("riset", "Menelusuri leluhur"),
        ("panduan", "Panduan Silsilah"),
    ]
    STATUSES = [("draft", "Draf"), ("published", "Terbit")]

    title = models.CharField(max_length=140)
    slug = models.SlugField(max_length=120, unique=True)
    category = models.CharField(max_length=12, choices=CATEGORIES, default="cerita")
    excerpt = models.CharField(max_length=200, blank=True, help_text="Ringkasan, juga deskripsi untuk mesin pencari.")
    body = models.TextField(blank=True, help_text="Markdown sederhana (blog/markdown.py).")
    cover = models.ForeignKey(ArticleImage, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    cover_alt = models.CharField(max_length=160, blank=True)
    author_name = models.CharField(max_length=80, default="Tim Jejak Silsilah")
    seo_title = models.CharField(max_length=70, blank=True, help_text="Judul di hasil pencarian, bila beda dari judul.")
    status = models.CharField(max_length=10, choices=STATUSES, default="draft")
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    # All-time readers and shares; the *Day tables hold them per day.
    views = models.PositiveIntegerField(default=0, editable=False)
    shares = models.PositiveIntegerField(default=0, editable=False)

    class Meta:
        ordering = ["-published_at", "-created_at"]
        verbose_name = "Artikel"
        verbose_name_plural = "Artikel"

    def __str__(self):
        return self.title


# ---- readers and shares (blog/stats.py): only counts, never who ----

class ArticleViewDay(models.Model):
    """Readers of an article on one day (WIB) from one kind of source. No
    address, page or person is kept."""
    SOURCES = [
        ("search", "Mesin pencari"),
        ("social", "Media sosial & chat"),
        ("internal", "Dari situs Silsilah"),
        ("direct", "Langsung"),
        ("other", "Situs lain"),
    ]
    article = models.ForeignKey(Article, on_delete=models.CASCADE, related_name="view_days")
    day = models.DateField()
    source = models.CharField(max_length=10, choices=SOURCES)
    views = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["article", "day", "source"], name="blog_one_view_row")]
        indexes = [models.Index(fields=["day"], name="blog_view_day_idx")]


class ArticleShareDay(models.Model):
    """Presses of an article's share buttons on one day (WIB), per channel."""
    CHANNELS = [
        ("whatsapp", "WhatsApp"),
        ("facebook", "Facebook"),
        ("x", "X"),
        ("telegram", "Telegram"),
        ("copy", "Salin tautan"),
        ("native", "Menu bagikan ponsel"),
    ]
    article = models.ForeignKey(Article, on_delete=models.CASCADE, related_name="share_days")
    day = models.DateField()
    channel = models.CharField(max_length=10, choices=CHANNELS)
    shares = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["article", "day", "channel"], name="blog_one_share_row")]
        indexes = [models.Index(fields=["day"], name="blog_share_day_idx")]


class BlogSettings(models.Model):
    """One row (pk 1), changed by a superuser at /staf/blog."""
    public_views_threshold = models.PositiveIntegerField(
        default=20, help_text="Jumlah pembaca tampil di publik setelah mencapai angka ini.")
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def current(cls):
        return cls.objects.get_or_create(pk=1)[0]
