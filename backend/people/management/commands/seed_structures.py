"""Seed the nine fictional "Uji" trees (people/structures.py) for development
and the QA stack: every family shape the tree and the rules must handle.

`demo` (the seed_demo owner, created when missing) owns all nine. Uji 7 stays
on Gratis; the others get Keluarga through billing. A tree that exists is left
alone; --fresh deletes and rebuilds the Uji trees, and only those.

Usage:
    python manage.py seed_structures [--fresh]
"""
from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from billing.services import grant_plan
from people import structures
from trees.models import Tree, TreeMembership

# Generated trees are written in bulk; the hand-made ones through save().
BULK = ("uji8", "uji9")


class Command(BaseCommand):
    help = "Seed the fictional Uji 1-9 trees (development only)."

    def add_arguments(self, parser):
        parser.add_argument("--fresh", action="store_true", help="Delete the Uji trees of demo first.")

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Hanya untuk pengembangan.")
        from people.tests.factory import persist

        owner = self.ensure_owner()
        for make in structures.PLANS:
            plan = make()
            existing = Tree.objects.filter(owner=owner, name=plan.name)
            if options["fresh"]:
                existing.delete()
            elif existing.exists():
                self.stdout.write(f"{plan.name}: already there.")
                continue
            tree = Tree.objects.create(name=plan.name, owner=owner, kinship_style=plan.kinship)
            TreeMembership.objects.create(tree=tree, user=owner, role=TreeMembership.ROLE_OWNER)
            if plan.plan != "gratis":
                grant_plan(tree, "keluarga_year", by=owner, reason="Pohon uji")
            persist(plan, tree, bulk=plan.key in BULK)
            people, edges, marriages = plan.summary()
            self.stdout.write(self.style.SUCCESS(
                f"{plan.name}: {people} people, {edges} parent links, {marriages} marriages."
            ))

    def ensure_owner(self):
        """The demo account as seed_demo makes it; an existing one is untouched."""
        owner, created = User.objects.get_or_create(
            username="demo", defaults={"email": "dewi@example.com", "first_name": "Dewi"}
        )
        if created:
            owner.set_password("demopass123")
            owner.save()
        return owner
