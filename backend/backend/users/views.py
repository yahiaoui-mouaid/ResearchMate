from django.contrib.auth import get_user_model
from rest_framework import generics

from users.permissions import IsAdmin, IsManagerOrAdmin
from users.serializers import (
    ManagerCreateSerializer,
    UserRoleUpdateSerializer,
    UserSerializer,
)

User = get_user_model()


class UserListView(generics.ListAPIView):
    """List users. Admin sees all users; managers see normal users. Supports ?role=<role>."""

    serializer_class = UserSerializer
    permission_classes = [IsManagerOrAdmin]

    def get_queryset(self):
        queryset = User.objects.all()
        if self.request.user.is_manager:
            queryset = queryset.filter(role=User.Role.NORMAL)

        role_filter = self.request.query_params.get("role")
        if role_filter:
            queryset = queryset.filter(role=role_filter.strip().lower())
        return queryset


class ManagerCreateView(generics.CreateAPIView):
    """Admin-only endpoint to create a new manager account."""

    serializer_class = ManagerCreateSerializer
    permission_classes = [IsAdmin]


class UserRoleUpdateView(generics.UpdateAPIView):
    """Admin-only endpoint to assign a user's role ('normal' or 'manager')."""

    queryset = User.objects.all()
    serializer_class = UserRoleUpdateSerializer
    permission_classes = [IsAdmin]
    http_method_names = ["patch", "put"]
