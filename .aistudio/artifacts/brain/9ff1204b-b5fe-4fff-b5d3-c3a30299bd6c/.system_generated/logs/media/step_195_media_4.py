from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from djoser.serializers import (
    UserCreateSerializer as BaseUserCreateSerializer,
    UserSerializer as BaseUserSerializer,
)
from rest_framework import serializers

User = get_user_model()


class UserSerializer(BaseUserSerializer):
    """Read/update serializer for Djoser current_user and user endpoints."""

    class Meta(BaseUserSerializer.Meta):
        model = User
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_active",
            "date_joined",
        )
        read_only_fields = ("id", "role", "is_active", "date_joined")


class UserCreateSerializer(BaseUserCreateSerializer):
    """Public Djoser registration serializer (creates normal users only)."""

    role = serializers.CharField(required=False, default=User.Role.NORMAL)

    class Meta(BaseUserCreateSerializer.Meta):
        model = User
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "password",
            "role",
        )
        read_only_fields = ("id",)

    def validate_role(self, value: str) -> str:
        normalized = value.strip().lower()
        if normalized == User.Role.ADMIN:
            raise serializers.ValidationError("Cannot register as admin. Only one system admin is allowed.")
        if normalized != User.Role.NORMAL:
            raise serializers.ValidationError(
                "Public registration only creates normal users. Only the admin can assign the manager role."
            )
        return User.Role.NORMAL


class ManagerCreateSerializer(serializers.ModelSerializer):
    """Admin-only serializer for creating manager accounts."""

    password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "password",
            "role",
        )
        read_only_fields = ("id", "role")

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_manager(password=password, **validated_data)


class UserRoleUpdateSerializer(serializers.ModelSerializer):
    """Admin-only serializer for switching a user between normal and manager."""

    role = serializers.ChoiceField(
        choices=[
            (User.Role.NORMAL, "Normal User"),
            (User.Role.MANAGER, "Manager"),
        ]
    )

    class Meta:
        model = User
        fields = ("id", "email", "role")
        read_only_fields = ("id", "email")

    def validate(self, attrs):
        if self.instance and self.instance.is_admin:
            raise serializers.ValidationError("The single admin user's role cannot be changed.")
        return attrs
