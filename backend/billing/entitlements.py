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


# Trees owned by a superadmin (Silsilah's own accounts) always have the top
# plan, whatever they bought; Tree.plan itself is left alone.
STAFF_PLAN = "paguyuban_plus"


def _superuser_ids():
    from django.contrib.auth.models import User
    from django.core.cache import cache

    ids = cache.get("billing:superuser_ids")
    if ids is None:
        ids = set(User.objects.filter(is_superuser=True, is_active=True).values_list("id", flat=True))
        cache.set("billing:superuser_ids", ids, 300)
    return ids


def effective_plan(tree):
    """The plan in force right now (an expired paid plan falls back to Gratis;
    a superadmin's tree is always on the top plan)."""
    if getattr(tree, "owner_id", None) in _superuser_ids():
        return PLANS[STAFF_PLAN]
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
    """Everything uploaded for a tree: photos, source documents, recordings."""
    from people.models import HeritageItem, MediaItem, PersonFact

    total = 0
    for model in (MediaItem, PersonFact, HeritageItem):
        total += model.objects.filter(person__tree=tree).aggregate(s=Sum("size_bytes"))["s"] or 0
    return total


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


def editors_active(tree):
    """Editors can write only while the plan covers them. When a paid plan
    lapses, editors keep their membership and history but act as viewers
    (they can still send suggestions) until the family renews."""
    plan = effective_plan(tree)
    return plan.max_editors is None or editor_count(tree) <= plan.max_editors


def check_generations(tree, before):
    """Called after a write, inside its transaction: refuse it if it made the
    tree deeper than the plan allows. A tree already over the limit (after a
    lapse) can still be edited as long as it doesn't get deeper."""
    from people.graph import generation_count

    plan = effective_plan(tree)
    if plan.max_generations is None:
        return
    after = generation_count(tree)
    if after > plan.max_generations and after > before:
        raise PlanLimitExceeded(
            "generations",
            plan.max_generations,
            plan.code,
            f"{plan.name} trees go up to {plan.max_generations} generations. "
            "Upgrade the tree's plan to go further back or further down.",
        )


def generations_before(tree):
    """Snapshot for check_generations; 0 when the plan has no limit (cheap)."""
    if effective_plan(tree).max_generations is None:
        return 0
    from people.graph import generation_count

    return generation_count(tree)


def check_gallery(tree):
    plan = effective_plan(tree)
    if not plan.gallery:
        raise PlanLimitExceeded(
            "gallery",
            None,
            plan.code,
            f"Photo galleries, documents and recordings aren't included in {plan.name}. "
            "Each person's profile photo is free.",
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
        allows = (
            f"{plan.name} doesn't include editors"
            if plan.max_editors == 0
            else f"{plan.name} allows {plan.max_editors} editors"
        )
        raise PlanLimitExceeded(
            "editors",
            plan.max_editors,
            plan.code,
            f"{allows}. Invite relatives as viewers (always free; they can suggest "
            "corrections), or upgrade so they can edit with you.",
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
