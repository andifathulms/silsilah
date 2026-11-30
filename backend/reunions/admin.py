from django.contrib import admin

from .models import RSVP, Reunion


class RSVPInline(admin.TabularInline):
    model = RSVP
    extra = 0


@admin.register(Reunion)
class ReunionAdmin(admin.ModelAdmin):
    list_display = ("title", "tree", "starts_at", "location")
    list_filter = ("tree",)
    inlines = [RSVPInline]
