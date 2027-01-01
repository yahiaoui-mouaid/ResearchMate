from io import StringIO

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class UserModelTests(TestCase):
    def test_create_normal_user_and_manager(self):
        normal = User.objects.create_user(
            email="Normal@Example.com",
            password="StrongPassword123!",
            first_name="Alice",
        )
        manager = User.objects.create_manager(
            email="manager@example.com",
            password="StrongPassword123!",
            first_name="Bob",
        )

        self.assertEqual(normal.email, "normal@example.com")
        self.assertTrue(normal.is_normal_user)
        self.assertFalse(normal.is_manager)
        self.assertFalse(normal.is_admin)
        self.assertFalse(normal.is_superuser)

        self.assertTrue(manager.is_manager)
        self.assertFalse(manager.is_normal_user)
        self.assertFalse(manager.is_admin)
        self.assertFalse(manager.is_superuser)

    def test_only_one_admin_allowed(self):
        admin = User.objects.create_superuser(
            email="admin@example.com",
            password="StrongPassword123!",
        )
        self.assertTrue(admin.is_admin)
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)

        # Creating a second admin via create_superuser must fail.
        with self.assertRaises(ValidationError):
            User.objects.create_superuser(
                email="admin2@example.com",
                password="StrongPassword123!",
            )

        # Promoting an existing normal user to admin must also fail.
        normal = User.objects.create_user(
            email="user@example.com",
            password="StrongPassword123!",
        )
        normal.role = User.Role.ADMIN
        with self.assertRaises(ValidationError):
            normal.save()

    def test_create_user_rejects_admin_role(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(
                email="sneaky@example.com",
                password="StrongPassword123!",
                role=User.Role.ADMIN,
            )

    def test_create_admin_command_is_idempotent(self):
        out1 = StringIO()
        call_command(
            "create_admin",
            "--email=admin@example.com",
            "--password=StrongPassword123!",
            stdout=out1,
        )
        self.assertIn("Created single admin user", out1.getvalue())
        self.assertEqual(User.objects.filter(role=User.Role.ADMIN).count(), 1)

        out2 = StringIO()
        call_command(
            "create_admin",
            "--email=second@example.com",
            "--password=StrongPassword123!",
            stdout=out2,
        )
        self.assertIn("already exists", out2.getvalue())
        self.assertEqual(User.objects.filter(role=User.Role.ADMIN).count(), 1)


class DjoserAndRoleAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="admin@example.com",
            password="AdminPassword123!",
            first_name="System",
            last_name="Admin",
        )
        self.manager = User.objects.create_manager(
            email="manager@example.com",
            password="ManagerPassword123!",
            first_name="Maya",
        )
        self.normal = User.objects.create_user(
            email="normal@example.com",
            password="NormalPassword123!",
            first_name="Nora",
        )

    def _login(self, email: str, password: str) -> str:
        res = self.client.post(
            "/api/auth/jwt/create/",
            {"email": email, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        return res.data["access"]

    def _auth_header(self, token: str) -> dict[str, str]:
        return {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    def test_djoser_registration_creates_normal_user_and_blocks_escalation(self):
        # Standard signup succeeds as normal user.
        res = self.client.post(
            "/api/auth/users/",
            {
                "email": "newuser@example.com",
                "password": "StrongPassword123!",
                "first_name": "Sam",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data["role"], User.Role.NORMAL)

        # Registering as admin is rejected.
        res_admin = self.client.post(
            "/api/auth/users/",
            {
                "email": "fakeadmin@example.com",
                "password": "StrongPassword123!",
                "role": "admin",
            },
            format="json",
        )
        self.assertEqual(res_admin.status_code, status.HTTP_400_BAD_REQUEST)

        # Self-registering as manager is rejected.
        res_mgr = self.client.post(
            "/api/auth/users/",
            {
                "email": "fakemanager@example.com",
                "password": "StrongPassword123!",
                "role": "manager",
            },
            format="json",
        )
        self.assertEqual(res_mgr.status_code, status.HTTP_400_BAD_REQUEST)

    def test_djoser_jwt_login_and_me_endpoint_role_readonly(self):
        token = self._login("normal@example.com", "NormalPassword123!")

        me = self.client.get("/api/auth/users/me/", **self._auth_header(token))
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["email"], "normal@example.com")
        self.assertEqual(me.data["role"], User.Role.NORMAL)

        # Attempting to self-promote via PATCH /me/ must not change role.
        patch = self.client.patch(
            "/api/auth/users/me/",
            {"first_name": "Updated", "role": "admin"},
            format="json",
            **self._auth_header(token),
        )
        self.assertEqual(patch.status_code, status.HTTP_200_OK)
        self.normal.refresh_from_db()
        self.assertEqual(self.normal.first_name, "Updated")
        self.assertEqual(self.normal.role, User.Role.NORMAL)

    def test_admin_can_create_manager_and_switch_roles(self):
        admin_token = self._login("admin@example.com", "AdminPassword123!")
        manager_token = self._login("manager@example.com", "ManagerPassword123!")
        normal_token = self._login("normal@example.com", "NormalPassword123!")

        # Manager and normal user cannot create managers.
        for tok in (manager_token, normal_token):
            denied = self.client.post(
                "/api/users/managers/",
                {"email": "m2@example.com", "password": "StrongPassword123!"},
                format="json",
                **self._auth_header(tok),
            )
            self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        # Admin can create a manager.
        created = self.client.post(
            "/api/users/managers/",
            {
                "email": "m2@example.com",
                "password": "StrongPassword123!",
                "first_name": "Marcus",
            },
            format="json",
            **self._auth_header(admin_token),
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED, created.data)
        self.assertEqual(created.data["role"], User.Role.MANAGER)

        # Admin can promote normal user -> manager.
        promote = self.client.patch(
            f"/api/users/{self.normal.id}/role/",
            {"role": "manager"},
            format="json",
            **self._auth_header(admin_token),
        )
        self.assertEqual(promote.status_code, status.HTTP_200_OK, promote.data)
        self.normal.refresh_from_db()
        self.assertEqual(self.normal.role, User.Role.MANAGER)

        # Admin cannot promote another user to admin or demote itself.
        bad_admin = self.client.patch(
            f"/api/users/{self.normal.id}/role/",
            {"role": "admin"},
            format="json",
            **self._auth_header(admin_token),
        )
        self.assertEqual(bad_admin.status_code, status.HTTP_400_BAD_REQUEST)

        demote_self = self.client.patch(
            f"/api/users/{self.admin.id}/role/",
            {"role": "normal"},
            format="json",
            **self._auth_header(admin_token),
        )
        self.assertEqual(demote_self.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_list_scoping_by_role(self):
        admin_token = self._login("admin@example.com", "AdminPassword123!")
        manager_token = self._login("manager@example.com", "ManagerPassword123!")
        normal_token = self._login("normal@example.com", "NormalPassword123!")

        # Normal user is forbidden from listing users.
        res_normal = self.client.get("/api/users/", **self._auth_header(normal_token))
        self.assertEqual(res_normal.status_code, status.HTTP_403_FORBIDDEN)

        # Manager sees only normal users.
        res_manager = self.client.get("/api/users/", **self._auth_header(manager_token))
        self.assertEqual(res_manager.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_manager.data), 1)
        self.assertEqual(res_manager.data[0]["email"], "normal@example.com")

        # Admin sees all users (admin + manager + normal).
        res_admin = self.client.get("/api/users/", **self._auth_header(admin_token))
        self.assertEqual(res_admin.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_admin.data), 3)
