from django.contrib import admin

from .models import Article


@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    """A fallback only: articles are written at /staf/blog."""
    list_display = ("title", "category", "status", "published_at")
    list_filter = ("status", "category")
    search_fields = ("title", "slug")
    readonly_fields = ("created_at", "updated_at")
