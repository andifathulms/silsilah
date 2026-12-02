from django.urls import path

from . import views as v

urlpatterns = [
    # Public
    path("blog/", v.ArticleListView.as_view()),
    path("blog/index/", v.ArticleSlugsView.as_view()),
    path("blog/images/<int:pk>/", v.image_file),
    path("blog/<slug:slug>/", v.ArticleDetailView.as_view()),
    path("blog/<slug:slug>/view/", v.ArticleReadView.as_view()),
    path("blog/<slug:slug>/share/", v.ArticleShareView.as_view()),
    # Staff
    path("staff/blog/articles/", v.StaffArticleListView.as_view()),
    path("staff/blog/articles/<int:pk>/", v.StaffArticleDetailView.as_view()),
    path("staff/blog/articles/<int:pk>/cover/", v.StaffArticleCoverView.as_view()),
    path("staff/blog/images/", v.StaffImageView.as_view()),
    path("staff/blog/preview/", v.StaffPreviewView.as_view()),
    path("staff/blog/analytics/", v.StaffAnalyticsView.as_view()),
    path("staff/blog/settings/", v.StaffSettingsView.as_view()),
]
