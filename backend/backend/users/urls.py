from django.urls import path

from users.views import ManagerCreateView, UserListView, UserRoleUpdateView

app_name = "users"

urlpatterns = [
    path("", UserListView.as_view(), name="user-list"),
    path("managers/", ManagerCreateView.as_view(), name="manager-create"),
    path("<int:pk>/role/", UserRoleUpdateView.as_view(), name="user-role-update"),
]
