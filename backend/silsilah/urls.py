"""Root URL configuration for Silsilah."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connection
from django.http import JsonResponse
from django.urls import include, path


def health(request):
    """Liveness + DB check for deploy smoke tests and uptime monitors."""
    with connection.cursor() as cur:
        cur.execute("SELECT 1")
    return JsonResponse({"status": "ok", "release": settings.RELEASE})


urlpatterns = [
    path("api/health/", health),
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("trees.urls")),
    path("api/", include("people.urls")),
    path("api/", include("billing.urls")),
    path("api/", include("reunions.urls")),
    path("api/", include("proposals.urls")),
    path("api/", include("blog.urls")),
    path("api/", include("backoffice.urls")),
]

if settings.DEBUG and not getattr(settings, "USE_S3", False):
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
