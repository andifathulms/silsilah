"""Email each tree's reviewer a daily summary of proposals waiting for them.

Goes to the owner; when the owner has been away long enough for the backup
admin to review, it goes to the backup admin as well. Run once a day, e.g.:

    python manage.py send_proposal_digest
"""
from django.core.management.base import BaseCommand
from django.db.models import Count, Min

from proposals import notify
from proposals.models import ChangeRequest
from trees.models import Tree


class Command(BaseCommand):
    help = "Email reviewers a summary of pending proposals."

    def handle(self, *args, **options):
        rows = (
            ChangeRequest.objects.filter(status=ChangeRequest.STATUS_PENDING)
            .values("tree_id")
            .annotate(n=Count("id"), oldest=Min("created_at"))
        )
        sent = 0
        for row in rows:
            tree = Tree.objects.select_related("owner", "backup_owner").get(pk=row["tree_id"])
            recipients = [tree.owner]
            if tree.backup_owner and tree.can_review(tree.backup_owner):
                recipients.append(tree.backup_owner)
            for user in recipients:
                if notify.digest(tree, user, row["n"], row["oldest"]):
                    sent += 1
        self.stdout.write(self.style.SUCCESS(f"Sent {sent} digest email(s)."))
