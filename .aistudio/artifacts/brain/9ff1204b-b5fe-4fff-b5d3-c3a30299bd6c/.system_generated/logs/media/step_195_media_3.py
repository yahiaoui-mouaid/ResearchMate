from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Allows access only to the single system admin user."""

    message = "Admin access is required."

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.is_admin)


class IsManager(BasePermission):
    """Allows access only to manager users."""

    message = "Manager access is required."

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.is_manager)


class IsManagerOrAdmin(BasePermission):
    """Allows access to managers and the admin."""

    message = "Manager or admin access is required."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_manager or request.user.is_admin)
        )


class IsNormalUser(BasePermission):
    """Allows access only to normal users."""

    message = "Normal user access is required."

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.is_normal_user)
