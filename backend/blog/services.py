"""What is live, the shapes the API answers with, and the editor's checks."""
from datetime import datetime
from datetime import timezone as dt_timezone
from zoneinfo import ZoneInfo

from django.utils import timezone
from django.utils.text import slugify

from . import markdown as md
from .models import Article

WIB = ZoneInfo("Asia/Jakarta")
CATEGORY_LABELS = dict(Article.CATEGORIES)


def live(now=None):
    return Article.objects.filter(status="published", published_at__lte=now or timezone.now())


def is_live(article, now=None):
    return (article.status == "published" and article.published_at is not None
            and article.published_at <= (now or timezone.now()))


def state(article, now=None):
    """'draft', 'scheduled' or 'live'."""
    if article.status != "published" or not article.published_at:
        return "draft"
    return "live" if article.published_at <= (now or timezone.now()) else "scheduled"


# Addresses the API already uses under /api/blog/.
RESERVED_SLUGS = {"index", "images"}


def unique_slug(title, exclude_pk=None):
    base = slugify(title)[:110].strip("-") or "artikel"
    slug, n = base, 2
    while slug in RESERVED_SLUGS or Article.objects.filter(slug=slug).exclude(pk=exclude_pk).exists():
        slug, n = f"{base}-{n}", n + 1
    return slug


def description(article):
    if article.excerpt:
        return article.excerpt
    text = md.plain_text(article.body)
    return text[:157].rsplit(" ", 1)[0].rstrip(".,;:") + "…" if len(text) > 160 else text


def _iso(dt):
    return dt.astimezone(dt_timezone.utc).isoformat() if dt else None


# ---- the public API ----

def card(article, threshold):
    from .stats import public_views
    return {
        "slug": article.slug, "title": article.title, "category": article.category,
        "category_label": CATEGORY_LABELS.get(article.category, article.category),
        "excerpt": description(article),
        "cover": article.cover.url if article.cover_id else None, "cover_alt": article.cover_alt,
        "published_at": _iso(article.published_at), "updated_at": _iso(article.updated_at),
        "reading_minutes": md.reading_minutes(article.body), "author_name": article.author_name,
        "views": public_views(article, threshold),
    }


def full(article, threshold):
    return {**card(article, threshold), "html": md.render(article.body), "toc": md.headings(article.body),
            "seo_title": article.seo_title or article.title}


def related(article, n=3):
    others = live().select_related("cover").exclude(pk=article.pk)
    same = list(others.filter(category=article.category)[:n])
    if len(same) < n:
        same += list(others.exclude(pk__in=[a.pk for a in same])[: n - len(same)])
    return same


# ---- writing (staff) ----

def parse_when(value):
    """An ISO date-time from the editor; one without an offset is WIB, where
    the articles are written. Empty means none."""
    if value in (None, ""):
        return None
    dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    return dt if dt.tzinfo else dt.replace(tzinfo=WIB)


def clean(data, instance=None):
    """(fields, errors) from the editor, errors by field in Indonesian. A live
    article keeps its address: links and search results point at it."""
    errors, out = {}, {}

    def given(name):
        return name in data or instance is None

    def text(name, limit, required=False, label=""):
        if not given(name):
            return
        value = str(data.get(name) or "").strip()
        if required and not value:
            errors[name] = f"{label} wajib diisi."
        elif len(value) > limit:
            errors[name] = f"{label} paling panjang {limit} karakter."
        out[name] = value

    text("title", 140, True, "Judul")
    text("excerpt", 200, label="Ringkasan")
    text("cover_alt", 160, label="Teks alt sampul")
    text("seo_title", 70, label="Judul di pencarian")
    if given("author_name"):
        out["author_name"] = str(data.get("author_name") or "").strip()[:80] or "Tim Jejak Silsilah"
    if given("body"):
        out["body"] = str(data.get("body") or "")
    if given("category"):
        category = data.get("category") or "cerita"
        if category not in CATEGORY_LABELS:
            errors["category"] = "Kategori tidak dikenal."
        out["category"] = category

    if "slug" in data:
        slug = slugify(str(data.get("slug") or ""))[:120]
        if not slug or slug in RESERVED_SLUGS:
            errors["slug"] = "Alamat hanya huruf kecil, angka dan tanda hubung."
        elif Article.objects.filter(slug=slug).exclude(pk=getattr(instance, "pk", None)).exists():
            errors["slug"] = "Alamat ini sudah dipakai artikel lain."
        elif instance and instance.pk and slug != instance.slug and is_live(instance):
            errors["slug"] = "Artikel yang sudah terbit tidak bisa ganti alamat."
        out["slug"] = slug
    elif instance is None and out.get("title"):
        out["slug"] = unique_slug(out["title"])

    if "status" in data:
        if data["status"] not in ("draft", "published"):
            errors["status"] = "Status tidak dikenal."
        out["status"] = data["status"]
    if "published_at" in data:
        try:
            out["published_at"] = parse_when(data.get("published_at"))
        except ValueError:
            errors["published_at"] = "Tanggal dan jam tidak dikenali."
    status = out.get("status", getattr(instance, "status", "draft"))
    if status == "published":
        if not md.plain_text(out.get("body", getattr(instance, "body", ""))):
            errors["body"] = "Isi artikel masih kosong."
        # Published without a time (or with it cleared) means now.
        if out.get("published_at", getattr(instance, "published_at", None)) is None:
            out["published_at"] = timezone.now()
    return out, errors


def staff_row(article):
    return {
        "id": article.pk, "title": article.title, "slug": article.slug, "category": article.category,
        "category_label": CATEGORY_LABELS.get(article.category, article.category), "status": article.status,
        "state": state(article), "published_at": _iso(article.published_at), "updated_at": _iso(article.updated_at),
        "author_name": article.author_name, "excerpt": article.excerpt, "description": description(article),
        "cover": article.cover.url if article.cover_id else None,
        "reading_minutes": md.reading_minutes(article.body), "words": len(md.plain_text(article.body).split()),
        "views": article.views, "shares": article.shares,
    }


def staff_detail(article):
    return {**staff_row(article), "body": article.body, "cover_alt": article.cover_alt,
            "seo_title": article.seo_title,
            "created_by": article.created_by.get_username() if article.created_by else None}
