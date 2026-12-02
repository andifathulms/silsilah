"""Readers and shares of articles. A reading is posted once per browser
session by the article page, and counted here once per address and article
per half hour, never for crawlers or articles that aren't live. Only numbers
are kept: the referrer is reduced to a kind of source and dropped, and the
address is only a cache key.

The public sees an article's count once it reaches
BlogSettings.public_views_threshold; staff always see it."""
import re
from datetime import timedelta
from urllib.parse import urlsplit

from django.conf import settings
from django.db import transaction
from django.db.models import F, Sum
from django.utils import timezone

from .models import Article, ArticleShareDay, ArticleViewDay, BlogSettings
from .services import WIB

REPEAT_SECONDS = 30 * 60
SHARE_REPEAT_SECONDS = 10 * 60
SEARCH = ("google.", "bing.", "duckduckgo.", "yahoo.", "yandex.", "ecosia.", "baidu.", "search.brave.")
SOCIAL = ("facebook.", "fb.", "instagram.", "t.co", "twitter.", "x.com", "tiktok.", "whatsapp.", "wa.me",
          "linkedin.", "lnkd.in", "pinterest.", "threads.", "line.me", "telegram.", "t.me", "youtube.", "reddit.")
_CRAWLER = re.compile(
    r"bot\b|bot/|crawl|spider|slurp|facebookexternalhit|facebookcatalog|whatsapp|telegram|preview|"
    r"embedly|quora link|outbrain|pinterest|vkshare|w3c_validator|lighthouse|headless|python-requests|curl/|wget",
    re.I)


def is_crawler(user_agent):
    return not user_agent or bool(_CRAWLER.search(user_agent))


def client_ip(request):
    return (request.META.get("HTTP_X_FORWARDED_FOR") or request.META.get("REMOTE_ADDR") or "").split(",")[0].strip()


def today():
    return timezone.now().astimezone(WIB).date()


def source_of(referrer, utm_medium=""):
    """'search', 'social', 'internal', 'direct' or 'other' for a referring URL.
    A link from the share buttons (utm_medium=share) is social even when the
    app sends no referrer, as WhatsApp usually doesn't."""
    if str(utm_medium or "").lower() == "share":
        return "social"
    host = (urlsplit(str(referrer or "")).hostname or "").lower()
    if not host:
        return "direct"
    own = {urlsplit(settings.FRONTEND_URL).hostname or ""} | {h.lstrip(".") for h in settings.ALLOWED_HOSTS if h != "*"}
    if host in own or host.removeprefix("www.") in own:
        return "internal"
    bare = host.removeprefix("www.").removeprefix("m.").removeprefix("l.").removeprefix("lm.")
    if any(bare.startswith(s) or f".{s}" in f".{bare}" for s in SEARCH):
        return "search"
    if any(bare == s or bare.startswith(s) or f".{s}" in f".{bare}" for s in SOCIAL):
        return "social"
    return "other"


def count_view(article, source, day=None):
    with transaction.atomic():
        row, _ = ArticleViewDay.objects.get_or_create(article=article, day=day or today(), source=source)
        ArticleViewDay.objects.filter(pk=row.pk).update(views=F("views") + 1)
        # update() leaves updated_at alone: a reading isn't an edit (the sitemap's lastmod).
        Article.objects.filter(pk=article.pk).update(views=F("views") + 1)


def count_share(article, channel, day=None):
    with transaction.atomic():
        row, _ = ArticleShareDay.objects.get_or_create(article=article, day=day or today(), channel=channel)
        ArticleShareDay.objects.filter(pk=row.pk).update(shares=F("shares") + 1)
        Article.objects.filter(pk=article.pk).update(shares=F("shares") + 1)


def public_views(article, threshold=None):
    """The count the public may see, or None below the threshold."""
    threshold = BlogSettings.current().public_views_threshold if threshold is None else threshold
    return article.views if article.views >= max(threshold, 1) else None


# ---- staff analytics ----

def daily(qs, days, until=None):
    """[{day, views}] for the last `days` days, zero-filled."""
    until = until or today()
    start = until - timedelta(days=days - 1)
    per_day = dict(qs.filter(day__gte=start).values_list("day").annotate(n=Sum("views")))
    return [{"day": (start + timedelta(days=i)).isoformat(), "views": per_day.get(start + timedelta(days=i), 0)}
            for i in range(days)]


def by_source(qs):
    totals = dict(qs.values_list("source").annotate(n=Sum("views")))
    return [{"key": k, "label": v, "views": totals.get(k, 0)} for k, v in ArticleViewDay.SOURCES]


def by_channel(qs):
    totals = dict(qs.values_list("channel").annotate(n=Sum("shares")))
    return [{"key": k, "label": v, "shares": totals.get(k, 0)} for k, v in ArticleShareDay.CHANNELS]


def analytics(days=30):
    """The blog's readers over `days` days: per day, per source, top articles, shares."""
    start = today() - timedelta(days=days - 1)
    period = ArticleViewDay.objects.filter(day__gte=start)
    shares = ArticleShareDay.objects.filter(day__gte=start)
    top = (period.values("article", "article__title", "article__slug", "article__views")
           .annotate(n=Sum("views")).order_by("-n")[:10])
    return {
        "days": days,
        "total_period": period.aggregate(n=Sum("views"))["n"] or 0,
        "total_all_time": Article.objects.aggregate(n=Sum("views"))["n"] or 0,
        "daily": daily(ArticleViewDay.objects.all(), days),
        "by_source": by_source(period),
        "top": [{"id": r["article"], "title": r["article__title"], "slug": r["article__slug"],
                 "views_period": r["n"], "views_total": r["article__views"]} for r in top],
        "shares_period": shares.aggregate(n=Sum("shares"))["n"] or 0,
        "shares_by_channel": by_channel(shares),
        "public_views_threshold": BlogSettings.current().public_views_threshold,
    }


def article_stats(article, days=30):
    series = daily(article.view_days.all(), days)
    return {"views": article.views, "days": days, "daily": series,
            "views_period": sum(d["views"] for d in series), "by_source": by_source(article.view_days.all()),
            "shares": article.shares, "shares_by_channel": by_channel(article.share_days.all())}
