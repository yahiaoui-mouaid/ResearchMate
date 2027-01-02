from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("djoser.urls")),
    path("api/auth/", include("djoser.urls.jwt")),
    path("api/users/", include("users.urls")),
    path("api/research/", include("research.urls")),
    path("api/", include("research.v2_urls")),
]
