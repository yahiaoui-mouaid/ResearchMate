from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q
from django.utils import timezone


class UserManager(BaseUserManager):
    """Custom manager supporting normal users, managers, and a single system admin."""

    def _normalize_email_strict(self, email: str) -> str:
        if not email or not email.strip():
            raise ValueError("An email address is required.")
        return self.normalize_email(email.strip()).lower()

    def create_user(self, email: str, password: str | None = None, role: str | None = None, **extra_fields):
        email = self._normalize_email_strict(email)
        role = role or self.model.Role.NORMAL

        if role == self.model.Role.ADMIN or extra_fields.get("is_superuser"):
            raise ValueError("Use create_superuser() to create the single admin user.")

        if role not in (self.model.Role.NORMAL, self.model.Role.MANAGER):
            raise ValueError(f"Invalid role '{role}'. Must be 'normal' or 'manager'.")

        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_staff", False)
        extra_fields["is_superuser"] = False

        user = self.model(email=email, role=role, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.full_clean()
        user.save(using=self._db)
        return user

    def create_manager(self, email: str, password: str | None = None, **extra_fields):
        extra_fields.pop("role", None)
        return self.create_user(email=email, password=password, role=self.model.Role.MANAGER, **extra_fields)

    def create_superuser(self, email: str, password: str | None = None, **extra_fields):
        email = self._normalize_email_strict(email)

        if self.model.objects.filter(Q(role=self.model.Role.ADMIN) | Q(is_superuser=True)).exists():
            raise ValidationError("Only one admin user can exist in the system.")

        extra_fields["role"] = self.model.Role.ADMIN
        extra_fields["is_staff"] = True
        extra_fields["is_superuser"] = True
        extra_fields.setdefault("is_active", True)

        if not password:
            raise ValueError("Superuser (admin) must have a password.")

        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.full_clean()
        user.save(using=self._db)
        return user


class User(AbstractBaseUser, PermissionsMixin):
    """Custom email-based User with two user roles (normal, manager) and a single admin."""

    class Role(models.TextChoices):
        NORMAL = "normal", "Normal User"
        MANAGER = "manager", "Manager"
        ADMIN = "admin", "Admin"

    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.NORMAL,
        db_index=True,
    )
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    class Meta:
        ordering = ["-date_joined"]
        constraints = [
            models.UniqueConstraint(
                fields=["role"],
                condition=Q(role="admin"),
                name="unique_single_admin_role",
            ),
            models.UniqueConstraint(
                fields=["is_superuser"],
                condition=Q(is_superuser=True),
                name="unique_single_superuser",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.email} ({self.get_role_display()})"

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    @property
    def is_normal_user(self) -> bool:
        return self.role == self.Role.NORMAL

    @property
    def is_manager(self) -> bool:
        return self.role == self.Role.MANAGER

    @property
    def is_admin(self) -> bool:
        return self.role == self.Role.ADMIN

    def _sync_and_validate_role(self) -> None:
        if self.email:
            self.email = self.email.strip().lower()

        if self.role == self.Role.ADMIN or self.is_superuser:
            self.role = self.Role.ADMIN
            self.is_staff = True
            self.is_superuser = True

            other_admin_exists = (
                User.objects.filter(Q(role=self.Role.ADMIN) | Q(is_superuser=True))
                .exclude(pk=self.pk)
                .exists()
            )
            if other_admin_exists:
                raise ValidationError({"role": "Only one admin user can exist in the system."})
        else:
            self.is_superuser = False

    def clean(self) -> None:
        super().clean()
        self._sync_and_validate_role()

    def save(self, *args, **kwargs):
        update_fields = kwargs.get("update_fields")
        # Skip role invariant checks for lightweight updates like last_login.
        if update_fields is None or any(
            field in update_fields for field in ("role", "is_superuser", "is_staff", "email")
        ):
            self._sync_and_validate_role()
            if update_fields is not None and (self.role == self.Role.ADMIN or self.is_superuser):
                kwargs["update_fields"] = set(update_fields) | {"role", "is_staff", "is_superuser"}
        super().save(*args, **kwargs)
