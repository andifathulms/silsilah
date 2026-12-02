"""The blog API. Public: live articles, readings, shares and images (no
auth). Staff (is_staff): write, schedule, publish and read the numbers;
only a superuser deletes or changes the settings."""
from django.core.cache import cache
from django.http import FileResponse, Http404, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from PIL import Image, UnidentifiedImageError
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from backoffice.audit import record

from . import markdown as md
from . import services, stats
from .models import Article, ArticleImage, ArticleShareDay, BlogSettings

PAGE_SIZE = 12
MAX_IMAGE_BYTES = 5 * 1024 * 1024
IMAGE_TYPES = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp", "GIF": "image/gif"}


# ---- public ----

class PublicView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []


class ArticleListView(PublicView):
    """GET live articles, newest first: ?kategori=, ?page=, ?limit= (max 12)."""

    def get(self, request):
        qs = services.live().select_related("cover")
        category = request.query_params.get("kategori", "")
        if category in services.CATEGORY_LABELS:
            qs = qs.filter(category=category)
        try:
            size = min(PAGE_SIZE, max(1, int(request.query_params.get("limit", PAGE_SIZE))))
            page = max(1, int(request.query_params.get("page", 1)))
        except ValueError:
            size, page = PAGE_SIZE, 1
        count = qs.count()
        threshold = BlogSettings.current().public_views_threshold
        counts = {}
        for key in services.live().values_list("category", flat=True):
            counts[key] = counts.get(key, 0) + 1
        return Response({
            "count": count, "page": page, "pages": max(1, -(-count // size)),
            "results": [services.card(a, threshold) for a in qs[(page - 1) * size: page * size]],
            "categories": [{"key": k, "label": v, "count": counts.get(k, 0)} for k, v in Article.CATEGORIES],
        })


class ArticleSlugsView(PublicView):
    """GET every live article's slug and last change, for the sitemap and feed."""

    def get(self, request):
        rows = services.live().only("slug", "updated_at", "title", "excerpt", "body", "published_at", "category")
        return Response([{"slug": a.slug, "title": a.title, "updated_at": a.updated_at.isoformat(),
                          "published_at": a.published_at.isoformat(), "description": services.description(a),
                          "category_label": services.CATEGORY_LABELS.get(a.category, "")} for a in rows])


class ArticleDetailView(PublicView):
    """GET one live article with its HTML, sections and related articles."""

    def get(self, request, slug):
        article = services.live().select_related("cover").filter(slug=slug).first()
        if not article:
            return Response({"detail": "Artikel tidak ditemukan."}, status=status.HTTP_404_NOT_FOUND)
        threshold = BlogSettings.current().public_views_threshold
        return Response({**services.full(article, threshold),
                         "related": [services.card(a, threshold) for a in services.related(article)]})


class ArticleReadView(PublicView):
    """POST {referrer?, utm_medium?}: someone is reading the article. Always 204."""

    def post(self, request, slug):
        article = services.live().filter(slug=slug).only("pk").first()
        if article and not stats.is_crawler(request.META.get("HTTP_USER_AGENT")):
            if cache.add(f"blogview:{stats.client_ip(request)}:{article.pk}", 1, stats.REPEAT_SECONDS):
                data = request.data if hasattr(request.data, "get") else {}
                stats.count_view(article, stats.source_of(data.get("referrer"), data.get("utm_medium")))
        return Response(status=status.HTTP_204_NO_CONTENT)


class ArticleShareView(PublicView):
    """POST {channel}: a reader pressed a share button. Counted once per
    address, article and channel per 10 minutes. Always 204."""

    def post(self, request, slug):
        channel = request.data.get("channel") if hasattr(request.data, "get") else None
        article = services.live().filter(slug=slug).only("pk").first()
        if (article and channel in dict(ArticleShareDay.CHANNELS)
                and not stats.is_crawler(request.META.get("HTTP_USER_AGENT"))):
            if cache.add(f"blogshare:{stats.client_ip(request)}:{article.pk}:{channel}", 1, stats.SHARE_REPEAT_SECONDS):
                stats.count_share(article, channel)
        return Response(status=status.HTTP_204_NO_CONTENT)


def image_file(request, pk):
    """GET /api/blog/images/<id>/: the file itself from local storage, or a
    redirect to a fresh signed address from S3/R2. An image never changes
    (a new upload is a new id), so it can be cached for a year."""
    image = get_object_or_404(ArticleImage, pk=pk)
    try:
        path = image.image.path
    except NotImplementedError:
        response = HttpResponseRedirect(image.image.url)
        response["Cache-Control"] = "public, max-age=600"
        return response
    try:
        response = FileResponse(open(path, "rb"), content_type=image.content_type)
    except FileNotFoundError:
        raise Http404
    response["Cache-Control"] = "public, max-age=31536000, immutable"
    response["X-Content-Type-Options"] = "nosniff"
    return response


# ---- staff ----

class StaffView(APIView):
    permission_classes = [IsAdminUser]


def _staff_article(article, request):
    return {**services.staff_detail(article), "stats": stats.article_stats(article), "options": {
        "categories": [{"key": k, "label": v} for k, v in Article.CATEGORIES],
        "can_delete": request.user.is_superuser,
    }}


def _save_image(request, article=None):
    """(ArticleImage, None) for a valid uploaded image, or (None, 400)."""
    f = request.FILES.get("image")
    if not f:
        return None, Response({"image": "Pilih gambar dulu."}, status=status.HTTP_400_BAD_REQUEST)
    if f.size > MAX_IMAGE_BYTES:
        return None, Response({"image": "Gambar paling besar 5 MB."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        with Image.open(f) as im:
            kind = im.format
            im.verify()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        kind = None
    if kind not in IMAGE_TYPES:
        return None, Response({"image": "Unggah gambar JPG, PNG, WebP atau GIF."}, status=status.HTTP_400_BAD_REQUEST)
    f.seek(0)
    image = ArticleImage.objects.create(article=article, image=f, content_type=IMAGE_TYPES[kind],
                                        created_by=request.user)
    return image, None


class StaffArticleListView(StaffView):
    """GET articles (?state=draft|scheduled|live, ?q=); POST to start one."""

    def get(self, request):
        rows = [services.staff_row(a) for a in Article.objects.select_related("cover").order_by("-updated_at")]
        counts = {k: sum(r["state"] == k for r in rows) for k in ("draft", "scheduled", "live")}
        wanted, q = request.GET.get("state", ""), request.GET.get("q", "").strip().lower()
        if wanted in counts:
            rows = [r for r in rows if r["state"] == wanted]
        if q:
            rows = [r for r in rows if q in r["title"].lower() or q in r["slug"]]
        return Response({"results": rows, "state_counts": counts})

    def post(self, request):
        fields, errors = services.clean(request.data)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        article = Article.objects.create(created_by=request.user, **fields)
        return Response(_staff_article(article, request), status=status.HTTP_201_CREATED)


class StaffArticleDetailView(StaffView):
    """GET one article to edit; PATCH to save (publishing included); DELETE (superuser)."""

    def get(self, request, pk):
        return Response(_staff_article(get_object_or_404(Article, pk=pk), request))

    def patch(self, request, pk):
        article = get_object_or_404(Article, pk=pk)
        fields, errors = services.clean(request.data, article)
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        was = services.state(article)
        for name, value in fields.items():
            setattr(article, name, value)
        article.save()
        now = services.state(article)
        if now != was:
            labels = {"draft": "jadi draf", "scheduled": "dijadwalkan", "live": "diterbitkan"}
            record(request.user, f"blog.{now}", f'Artikel {labels[now]}: "{article.title}"', article)
        return Response(_staff_article(article, request))

    def delete(self, request, pk):
        if not request.user.is_superuser:
            return Response({"detail": "Hanya superadmin yang bisa menghapus artikel."}, status=status.HTTP_403_FORBIDDEN)
        article = get_object_or_404(Article, pk=pk)
        record(request.user, "blog.delete", f'Artikel dihapus: "{article.title}"', article)
        article.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StaffArticleCoverView(StaffView):
    """POST image=<file> to set the cover; DELETE to remove it."""

    def post(self, request, pk):
        article = get_object_or_404(Article, pk=pk)
        image, error = _save_image(request, article)
        if error:
            return error
        article.cover = image
        article.save(update_fields=["cover", "updated_at"])
        return Response(_staff_article(article, request))

    def delete(self, request, pk):
        article = get_object_or_404(Article, pk=pk)
        article.cover = None
        article.save(update_fields=["cover", "updated_at"])
        return Response(_staff_article(article, request))


class StaffImageView(StaffView):
    """POST image=<file> (article=<id>, alt= optional): an image for an
    article's body. Answers its address and the line to paste."""

    def post(self, request):
        article = Article.objects.filter(pk=request.data.get("article") or 0).first()
        image, error = _save_image(request, article)
        if error:
            return error
        alt = str(request.data.get("alt") or "").replace("]", "").strip()
        return Response({"url": image.url, "markdown": f"![{alt}]({image.url})"}, status=status.HTTP_201_CREATED)


class StaffPreviewView(StaffView):
    """POST {body}: the HTML the article will show, with its sections."""

    def post(self, request):
        body = str(request.data.get("body") or "")
        return Response({"html": md.render(body), "toc": md.headings(body),
                         "reading_minutes": md.reading_minutes(body), "words": len(md.plain_text(body).split())})


class StaffAnalyticsView(StaffView):
    """GET ?days=7|30|90: readers per day, per source, top articles, shares."""

    def get(self, request):
        try:
            days = int(request.GET.get("days", 30))
        except ValueError:
            days = 30
        data = stats.analytics(days if days in (7, 30, 90) else 30)
        data["can_change_settings"] = request.user.is_superuser
        return Response(data)


class StaffSettingsView(StaffView):
    """PATCH {public_views_threshold} (superuser)."""

    def patch(self, request):
        if not request.user.is_superuser:
            return Response({"detail": "Hanya superadmin yang bisa mengubah pengaturan blog."},
                            status=status.HTTP_403_FORBIDDEN)
        try:
            value = int(request.data.get("public_views_threshold"))
            if not 1 <= value <= 1_000_000:
                raise ValueError
        except (TypeError, ValueError):
            return Response({"public_views_threshold": "Isi angka 1 atau lebih."}, status=status.HTTP_400_BAD_REQUEST)
        row = BlogSettings.current()
        before = row.public_views_threshold
        row.public_views_threshold = value
        row.save(update_fields=["public_views_threshold", "updated_at"])
        record(request.user, "blog.settings", f"Ambang jumlah pembaca publik: {before} → {value}")
        return Response({"public_views_threshold": value})
