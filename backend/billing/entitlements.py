"""Server-side plan enforcement. Every limit is checked here, on write — the
frontend only *displays* entitlements; it never decides them.

Limits are soft on downgrade: when a paid plan lapses, nothing is deleted.
The tree keeps all its people and photos; only *new* additions beyond the
Gratis limits are blocked until the family renews.
"""
from django.db.models import Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException

from .plans import GRATIS, PLANS, get_plan


class PlanLimitExceeded(APIException):
    status_code = status.HTTP_402_PAYMENT_REQUIRED
    default_code = "plan_limit"
    default_detail = "This tree has reached a limit of its current plan."

    def __init__(self, limit, allowed, plan, message=None):
        self.detail = {
            "code": "plan_limit",
            "limit": limit,
            "allowed": allowed,
            "plan": plan,
            "detail": message or self.default_detail,
        }


def effective_plan(tree):
    """The plan in force right now (an expired paid plan falls back to Gratis)."""
    code = getattr(tree, "plan", GRATIS) or GRATIS
    expires = getattr(tree, "plan_expires_at", None)
    if code != GRATIS and expires is not None and expires <= timezone.now():
        return PLANS[GRATIS]
    return get_plan(code)


def people_count(tree):
    from people.models import Person

    return Person.objects.filter(tree=tree, is_archived=False).count()


def editor_count(tree):
    from trees.models import TreeMembership

    return tree.memberships.filter(role=TreeMembership.ROLE_EDITOR).count()


def storage_bytes(tree):
    """Everything uploaded for a tree: photos and source documents."""
    from people.models import MediaItem, PersonFact

    media = MediaItem.objects.filter(person__tree=tree).aggregate(s=Sum("size_bytes"))["s"] or 0
    facts = PersonFact.objects.filter(person__tree=tree).aggregate(s=Sum("size_bytes"))["s"] or 0
    return media + facts


def usage(tree):
    return {
        "people": people_count(tree),
        "editors": editor_count(tree),
        "storage_bytes": storage_bytes(tree),
    }


def check_people(tree, adding=1):
    plan = effective_plan(tree)
    if plan.max_people is None:
        return
    if people_count(tree) + adding > plan.max_people:
        raise PlanLimitExceeded(
            "people",
            plan.max_people,
            plan.code,
            f"{plan.name} allows up to {plan.max_people} people in a tree. "
            "Upgrade the tree's plan to add more — nobody's data is removed.",
        )


def check_editor_slot(tree, user=None):
    """Called before granting the editor role. Re-granting an existing editor
    is always fine."""
    from trees.models import TreeMembership

    plan = effective_plan(tree)
    if plan.max_editors is None:
        return
    if user is not None and tree.memberships.filter(
        user=user, role=TreeMembership.ROLE_EDITOR
    ).exists():
        return
    if editor_count(tree) >= plan.max_editors:
        raise PlanLimitExceeded(
            "editors",
            plan.max_editors,
            plan.code,
            f"{plan.name} allows {plan.max_editors} editors. Invite more people as "
            "viewers (always free), or upgrade for unlimited editors.",
        )


def check_storage(tree, adding_bytes):
    plan = effective_plan(tree)
    allowed = plan.storage_mb * 1024 * 1024
    if storage_bytes(tree) + adding_bytes > allowed:
        raise PlanLimitExceeded(
            "storage",
            plan.storage_mb,
            plan.code,
            f"This tree has used its {plan.storage_mb} MB of photo storage on {plan.name}.",
        )


def require_feature(tree, feature):
    plan = effective_plan(tree)
    if not getattr(plan, feature, False):
        raise PlanLimitExceeded(
            feature,
            None,
            plan.code,
            f"This feature isn't included in {plan.name}.",
        )
