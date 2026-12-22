"""Seed the fictional families of the redesign's boards, for development and the QA gate.

    python manage.py seed_demo [--fresh]

Creates (docs/redesign/CONTRACTS.md §9.4, BOARDS.md §1):
  - "Keluarga Besar Rahman": 12 people, 4 generations; a remarriage after a divorce, an adopted child, someone with
    no parents in the tree, an uncertain date, two pending proposals, invite codes, a join request, a share link, a
    patungan and an open order;
  - "Bani Darmo" (595 people, 8 generations), "Trah Wiryo" (38, 4) and "Keluarga besar (contoh)" (601), generated;
  - the blog's seven articles (blog/demo.py) and two reunions in Bani Darmo (reunions/demo.py);
  - the accounts demo, budi, citra, gita, surya and staf, all with the password "demopass123".

Runs only with DEBUG on. --fresh deletes the seeded trees first; trees of any other account are never touched.
Everyone and everything here is made up.
"""
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from billing.models import Patungan, Payment
from billing.services import activate_plan, mark_paid
from blog.demo import seed_articles
from people.demo_families import big_family
from people.models import HeritageItem, Person, PersonChangeLog, Relationship, ShareLink
from proposals import services as proposals
from proposals.models import ChangeRequest
from reunions.demo import seed_reunions
from trees.models import Invitation, JoinRequest, Tree, TreeMembership

RAHMAN = "Keluarga Besar Rahman"
DARMO = "Bani Darmo"
WIRYO = "Trah Wiryo"
WIDE = "Keluarga besar (contoh)"
PASSWORD = "demopass123"
# username: (first name, email, is_staff)
ACCOUNTS = {
    "demo": ("Dewi", "dewi@example.com", False),
    "budi": ("Budi", "budi@example.com", False),
    "citra": ("Citra", "citra@example.com", False),
    "gita": ("Gita", "gita@example.com", False),
    "surya": ("Surya", "surya@example.com", False),
    "staf": ("Staf", "staf@example.com", True),
}
# (owner, tree name): what --fresh may delete. "Demo Family" is the seed before the redesign.
SEEDED = [("demo", RAHMAN), ("demo", "Demo Family"), ("surya", DARMO), ("surya", WIRYO), ("surya", WIDE)]


class Command(BaseCommand):
    help = "Seed the fictional demo families (development and QA only)."

    def add_arguments(self, parser):
        parser.add_argument("--fresh", action="store_true", help="Delete the seeded trees first and rebuild them.")

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("seed_demo runs only with DEBUG on: it creates accounts with a known password.")
        self.now = timezone.now()
        self.users = {name: self.account(name) for name in ACCOUNTS}
        if options["fresh"]:
            for owner, name in SEEDED:
                Tree.objects.filter(owner=self.users[owner], name=name).delete()
        if Tree.objects.filter(owner=self.users["demo"], name=RAHMAN).exists():
            self.stdout.write(self.style.WARNING("The demo trees already exist. Pass --fresh to rebuild them."))
            return
        rahman = self.rahman()
        darmo, wiryo, wide = self.generated()
        seed_articles(self.users["staf"])
        seed_reunions(darmo, darmo.owner, self.users["demo"])
        for tree in (rahman, darmo, wiryo, wide):
            self.stdout.write(self.style.SUCCESS(f"{tree.name} (id={tree.id}): {tree.people.count()} people"))
        self.stdout.write(
            "Accounts (password demopass123): demo = Dewi, Pemilik of Keluarga Besar Rahman; budi = Kontributor; "
            "citra = Pembaca; gita asks to join; surya owns the generated trees; staf = backoffice.\n"
            "Codes: RAHMA-7K4PQ9 (Pembaca), RAHMA-H3NW2D (Gita, used), RAHMA-5MX2TC (expired). "
            "Share link: /share/contoh-rahman  Patungan: /pay/patungan-rahman"
        )

    # --- accounts -----------------------------------------------------------------------------------------------

    def account(self, username):
        first_name, email, is_staff = ACCOUNTS[username]
        user = User.objects.filter(username=username).first()
        if user and user.email not in ("", email, f"{username}@example.com"):
            raise CommandError(f"The account '{username}' belongs to someone else. Seed an empty database instead.")
        if user is None:
            user = User(username=username)
            user.set_password(PASSWORD)
        user.first_name, user.email, user.is_staff = first_name, email, is_staff
        user.save()
        return user

    def ago(self, **kwargs):
        return self.now - timedelta(**kwargs)

    # --- Keluarga Besar Rahman ------------------------------------------------------------------------------------

    def rahman(self):
        demo, budi_user, citra_user, gita_user = (self.users[u] for u in ("demo", "budi", "citra", "gita"))
        tree = Tree.objects.create(
            name=RAHMAN, owner=demo, approval_mode=Tree.APPROVAL_CONTRIBUTORS, kinship_style="umum", backup_owner=budi_user
        )
        for user, role in ((demo, "owner"), (budi_user, "editor"), (citra_user, "viewer")):
            TreeMembership.objects.create(tree=tree, user=user, role=role)
        activate_plan(tree, "keluarga_year")  # contributors and the gallery are paid features

        def person(name, gender, born, **kwargs):
            p = Person(tree=tree, name=name, gender=gender, birth_date=born, **kwargs)
            p._changed_by = demo
            p.save()
            return p

        def parents(child, *people, biological=True):
            for p in people:
                Relationship.objects.create(
                    tree=tree, type="parent_child", person_a=p, person_b=child, is_biological=biological
                )

        def marry(a, b, start, **kwargs):
            Relationship.objects.create(tree=tree, type="spouse", person_a=a, person_b=b, start_date=start, **kwargs)

        grandpa = person(
            "Bapak Rahman", "male", "1940-03-12", title_prefix="H.", is_living=False, death_date="2015-06-01",
            nickname="Mbah Kakung", birth_place="Klaten", origin_place="Klaten", death_place="Jakarta",
            burial_place="TPU Karet Bivak", burial_plot="Blok AA1 No. 14", burial_lat="-6.207900", burial_lng="106.809800",
        )
        grandma = person(
            "Ibu Siti", "female", "1943-01-01", title_prefix="Hj.", birth_date_precision="about", is_living=False,
            death_date="2020-01-15", nickname="Mbah Uti", other_names=["Siti Aminah"],
        )
        ahmad = person("Ahmad Rahman", "male", "1965-11-02", birth_order=1)
        dewi = person("Dewi Rahman", "female", "1968-04-19", birth_order=2, title_suffix="S.Pd.", claimed_by=demo)
        nadia = person("Nadia", "female", "1967-02-10", birth_place="Bandung", notes="Pindah ke Surabaya, 1990",
                       phone="0812-0000-0000")
        rina = person("Rina", "female", "1972-09-30")
        budi = person("Budi", "male", "1992-01-05", birth_order=1, claimed_by=budi_user)
        citra = person("Citra", "female", "1994-10-11", birth_order=2, claimed_by=citra_user)
        eka = person("Eka", "female", "2005-12-01", birth_order=3)
        fajar = person("Fajar", "male", "2008-05-14", birth_order=4)
        gita = person("Gita", "female", "1993-07-07")
        hana = person("Hana", "female", "2020-02-20")

        marry(grandpa, grandma, "1962-05-01", end_date="2015-06-01", end_reason="death")
        marry(ahmad, nadia, "1990-06-01", end_date="2001-03-15", end_reason="divorce")
        marry(ahmad, rina, "2003-07-20")
        marry(budi, gita, "2018-11-11")
        parents(ahmad, grandpa, grandma)
        parents(dewi, grandpa, grandma)
        parents(budi, ahmad, nadia)
        parents(citra, ahmad, nadia)
        parents(eka, ahmad, rina)
        parents(fajar, ahmad, rina, biological=False)
        parents(hana, budi, gita)

        HeritageItem.objects.create(
            person=grandpa, kind="story", title="Merantau dari Klaten ke Jakarta", created_by=demo,
            body="Tahun 1962 Bapak berangkat naik kereta dengan satu koper dan alamat seorang paman.",
        )
        # Two proposals from Budi wait for Dewi: ghost card, badges, inbox and notice row.
        kirana, _ = proposals.submit(
            tree, budi_user,
            [
                {"action": "create_person", "temp_ref": "new:1",
                 "payload": {"name": "Kirana", "gender": "female", "birth_date": "2021-03-14"}},
                {"action": "create_relationship",
                 "payload": {"type": "parent_child", "person_a": citra.id, "person_b": "new:1"}},
            ],
            note="Dari Kartu Keluarga Citra",
        )
        birth, _ = proposals.submit(
            tree, budi_user,
            [{"action": "update_person", "target_person": grandpa.id, "payload": {"birth_date": "1939-03-12"}}],
            note="Menurut cerita Bu Dewi, Bapak lahir setahun lebih awal.",
        )

        Invitation.objects.create(
            tree=tree, role="viewer", invited_by=demo, code="RAHMA7K4PQ9", label="Grup WhatsApp keluarga", uses=3,
            expires_at=self.now + timedelta(days=30),
        )
        for_gita = Invitation.objects.create(
            tree=tree, role="editor", invited_by=demo, code="RAHMAH3NW2D", label="untuk Gita", person=gita, max_uses=1,
            uses=1, needs_approval=True, expires_at=self.now + timedelta(days=7),
        )
        Invitation.objects.create(
            tree=tree, role="viewer", invited_by=demo, code="RAHMA5MX2TC", label="Arisan Lebaran 2025", uses=12,
            expires_at=self.now.replace(year=2025, month=6, day=30, hour=16, minute=59),
        )
        request = JoinRequest.objects.create(tree=tree, user=gita_user, invitation=for_gita, role="editor", person=gita)
        ShareLink.objects.create(tree=tree, token="contoh-rahman", created_by=demo)

        chip_in = Patungan.objects.create(
            tree=tree, product="keluarga_year", target_amount=249_000, token="patungan-rahman", created_by=demo,
            message="Yuk jaga pohon keluarga kita bersama.",
        )
        for user, amount, when in ((demo, 100_000, self.ago(days=3)), (budi_user, 50_000, self.ago(hours=26))):
            paid = Payment.objects.create(
                tree=tree, kind=Payment.KIND_CONTRIBUTION, product="keluarga_year", amount=amount, patungan=chip_in,
                description="Patungan Keluarga", provider="manual", payer_name=user.first_name, payer_email=user.email,
                created_by=user,
            )
            mark_paid(paid)
            Payment.objects.filter(pk=paid.pk).update(created_at=when, paid_at=when)
        Payment.objects.create(
            order_id="SIL-8F2KQ7", tree=tree, kind=Payment.KIND_PLAN, product="keluarga_year", amount=249_000,
            description="Keluarga · 1 tahun", provider="manual", payer_name=demo.first_name, payer_email=demo.email,
            created_by=demo,
        )

        # The ages the boards show: "2 jam lalu", "14 menit lalu", "dibuat 3 hari lalu".
        long_ago = self.ago(days=40)
        Tree.objects.filter(pk=tree.pk).update(created_at=long_ago)
        TreeMembership.objects.filter(tree=tree).update(joined_at=long_ago)
        tree.people.update(created_at=long_ago)
        PersonChangeLog.objects.filter(person__tree=tree).update(changed_at=long_ago)
        Patungan.objects.filter(pk=chip_in.pk).update(created_at=self.ago(days=3))
        ChangeRequest.objects.filter(pk__in=[kirana.pk, birth.pk]).update(created_at=self.ago(hours=2), updated_at=self.ago(hours=2))
        JoinRequest.objects.filter(pk=request.pk).update(created_at=self.ago(minutes=14))
        return tree

    # --- generated trees --------------------------------------------------------------------------------------------

    def generated(self):
        demo, surya = self.users["demo"], self.users["surya"]
        darmo, people = self.build(
            DARMO, big_family(595, 3, 7, first_year=1805, founders=("Darmo Wongso", "Nyai Darmo"), surname="Darmo",
                              gone_before=1940), self.ago(days=1, hours=2))
        activate_plan(darmo, "paguyuban_2000_year")
        TreeMembership.objects.create(tree=darmo, user=demo, role="editor")
        # Dewi married into this family: the first living woman born in the sixties whose own parents are not in it.
        children = {r.person_b_id for r in darmo.relationships.filter(type="parent_child")}
        dewi = next(p for p in people if p.gender == "female" and p.is_living and p.id not in children
                    and 1966 <= int(p.birth_date[:4]) <= 1970)
        Person.objects.filter(pk=dewi.pk).update(
            name="Dewi Rahman", birth_date="1968-04-19", claimed_by=demo)
        husband = darmo.relationships.get(type="spouse", person_b_id=dewi.id).person_a
        change, _ = proposals.submit(
            darmo, demo, [{"action": "update_person", "target_person": husband.id, "payload": {"birth_place": "Klaten"}}],
            note="Menurut buku nikah kami.",
        )
        ChangeRequest.objects.filter(pk=change.pk).update(created_at=self.ago(days=1, hours=2), updated_at=self.ago(days=1, hours=2))

        wiryo, _ = self.build(
            WIRYO, big_family(38, 8, 3, first_year=1905, founders=("Wiryo Sentono", "Nyai Wiryo"), surname="Wiryo",
                              gone_before=1940), self.ago(days=5, hours=2))
        TreeMembership.objects.create(tree=wiryo, user=demo, role="viewer")
        wide, _ = self.build(WIDE, big_family(600, 7, 7), self.ago(days=9))
        activate_plan(wide, "paguyuban_2000_year")
        return darmo, wiryo, wide

    def build(self, name, family, changed):
        """Bulk-insert a generated family (no change log, no signals) owned by surya."""
        tree = Tree.objects.create(name=name, owner=self.users["surya"])
        TreeMembership.objects.create(tree=tree, user=self.users["surya"], role="owner")
        people = Person.objects.bulk_create([
            Person(tree=tree, name=p["name"], gender=p["gender"], birth_date=p["birth_date"], death_date=p["death_date"],
                   is_living=p["is_living"])
            for p in family.people
        ])
        Relationship.objects.bulk_create([
            Relationship(tree=tree, type=r["type"], person_a=people[r["person_a"] - 1], person_b=people[r["person_b"] - 1],
                         start_date=r["start_date"], is_biological=r["is_biological"])
            for r in family.links
        ])
        tree.people.update(created_at=changed)
        Tree.objects.filter(pk=tree.pk).update(created_at=changed, owner_last_seen_at=self.now)
        return tree, people
