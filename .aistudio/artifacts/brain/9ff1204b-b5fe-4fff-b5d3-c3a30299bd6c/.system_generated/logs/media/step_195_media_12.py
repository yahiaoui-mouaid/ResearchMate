import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db.models import Q

User = get_user_model()


class Command(BaseCommand):
    help = "Create the single system admin user if one does not already exist."

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            default=os.getenv("DJANGO_ADMIN_EMAIL", "admin@researchmate.local"),
            help="Admin email address (or set DJANGO_ADMIN_EMAIL).",
        )
        parser.add_argument(
            "--password",
            default=os.getenv("DJANGO_ADMIN_PASSWORD", "AdminPass123!"),
            help="Admin password (or set DJANGO_ADMIN_PASSWORD).",
        )
        parser.add_argument(
            "--first-name",
            default=os.getenv("DJANGO_ADMIN_FIRST_NAME", "System"),
            help="Admin first name.",
        )
        parser.add_argument(
            "--last-name",
            default=os.getenv("DJANGO_ADMIN_LAST_NAME", "Admin"),
            help="Admin last name.",
        )

    def handle(self, *args, **options):
        existing = User.objects.filter(Q(role=User.Role.ADMIN) | Q(is_superuser=True)).first()
        if existing:
            self.stdout.write(
                self.style.WARNING(f"Single admin already exists: {existing.email}. Skipping creation.")
            )
            return

        admin_user = User.objects.create_superuser(
            email=options["email"],
            password=options["password"],
            first_name=options["first_name"],
            last_name=options["last_name"],
        )
        self.stdout.write(self.style.SUCCESS(f"Created single admin user: {admin_user.email}"))
