from django.contrib import admin

from .models import ChangeOp, ChangeRequest, ChangeRequestComment


class ChangeOpInline(admin.TabularInline):
    model = ChangeOp
    extra = 0
    readonly_fields = ("action", "target_person", "temp_ref", "payload", "base", "original_payload", "result_id")


@admin.register(ChangeRequest)
class ChangeRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "tree", "author", "kind", "status", "auto_applied", "created_at")
    list_filter = ("status", "kind", "auto_applied")
    inlines = [ChangeOpInline]


@admin.register(ChangeRequestComment)
class ChangeRequestCommentAdmin(admin.ModelAdmin):
    list_display = ("request", "author", "created_at")
