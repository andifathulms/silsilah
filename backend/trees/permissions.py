"""Shared tree-scoped permission classes.

All tree-scoped views (people, relationships, the tree itself) resolve the
requesting user's TreeMembership role and gate on it here, rather than
scattering role checks inline in each view.
"""
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Tree, TreeMembership

EDITOR_ROLES = {TreeMembership.ROLE_OWNER, TreeMembership.ROLE_EDITOR}
OWNER_ROLES = {TreeMembership.ROLE_OWNER}


class ApprovalRequired(PermissionDenied):
    """An editor in an approval-mode tree tried a direct write; the client
    should send the same change as a proposal instead."""

    default_code = "approval_required"

    def __init__(self):
        super().__init__(
            {
                "code": "approval_required",
                "detail": "Changes to this tree need the owner's approval. "
                "Send them as a proposal.",
            }
        )


def tree_of(obj):
    """The Tree an object belongs to: itself, its .tree, or its person's tree
    (photos, events, comments, sources, heritage hang off a Person)."""
    if isinstance(obj, Tree):
        return obj
    tree = getattr(obj, "tree", None)
    if tree is None and getattr(obj, "person", None) is not None:
        tree = obj.person.tree
    return tree


def get_tree_from_view(view):
    """Resolve the Tree a view operates on from its URL kwargs."""
    tree_id = view.kwargs.get("tree_id") or view.kwargs.get("pk")
    if tree_id is None:
        return None
    return Tree.objects.filter(pk=tree_id).first()


class IsTreeMember(BasePermission):
    """Read access requires membership (or a public link for the tree);
    write access requires Editor or Owner role.

    A public (anonymous) request is allowed read-only access only when the
    tree has ``is_public_link_enabled`` set. Privacy field-stripping for
    living people is handled at the serializer level, not here.
    """

    def has_permission(self, request, view):
        tree = get_tree_from_view(view)
        if tree is None:
            # No specific tree in scope (e.g. list/create of trees) — defer to
            # object-level / view-level auth.
            return True

        role = tree.role_for(request.user)

        if request.method in SAFE_METHODS:
            return role is not None or tree.is_public_link_enabled
        # Views that write the tree's structure set ``approval_gated``; editors
        # of an approval-mode tree must go through /change-requests/ instead.
        if getattr(view, "approval_gated", False) and tree.requires_proposals(request.user):
            raise ApprovalRequired()
        if role == TreeMembership.ROLE_EDITOR:
            from billing import entitlements

            if not entitlements.editors_active(tree):
                plan = entitlements.effective_plan(tree)
                raise entitlements.PlanLimitExceeded(
                    "editors",
                    plan.max_editors,
                    plan.code,
                    "This tree's plan doesn't include editors right now. You can still "
                    "suggest corrections; the admin can upgrade so you can edit again.",
                )
        return role in EDITOR_ROLES

    def has_object_permission(self, request, view, obj):
        tree = tree_of(obj)
        role = tree.role_for(request.user)
        if request.method in SAFE_METHODS:
            return role is not None or tree.is_public_link_enabled
        return role in EDITOR_ROLES


class IsTreeOwner(BasePermission):
    """Owner-only actions: rename/delete tree, manage members."""

    def has_permission(self, request, view):
        tree = get_tree_from_view(view)
        if tree is None:
            return True
        if request.method in SAFE_METHODS:
            role = tree.role_for(request.user)
            return role is not None or tree.is_public_link_enabled
        return tree.role_for(request.user) in OWNER_ROLES

    def has_object_permission(self, request, view, obj):
        tree = obj if isinstance(obj, Tree) else getattr(obj, "tree", None)
        if request.method in SAFE_METHODS:
            role = tree.role_for(request.user)
            return role is not None or tree.is_public_link_enabled
        return tree.role_for(request.user) in OWNER_ROLES


class CanShareTree(BasePermission):
    """Read-only public links: the owner and editors may create and list
    them. Not gated on the plan's editor slots, like inviting viewers.
    Revoking is limited further to the owner or the link's creator."""

    def has_permission(self, request, view):
        tree = get_tree_from_view(view)
        if tree is None:
            return False
        return tree.role_for(request.user) in EDITOR_ROLES

    def has_object_permission(self, request, view, obj):
        role = obj.tree.role_for(request.user)
        if request.method in SAFE_METHODS:
            return role in EDITOR_ROLES
        return role in OWNER_ROLES or (
            role in EDITOR_ROLES and obj.created_by_id == request.user.id
        )


class IsTreeMemberAnyRole(BasePermission):
    """Any member of the tree, read or write. Used where the view itself
    decides what each role may do (proposals: a viewer may suggest)."""

    def has_permission(self, request, view):
        tree = get_tree_from_view(view)
        if tree is None:
            return False
        return tree.role_for(request.user) is not None


class CanReviewProposals(BasePermission):
    """Approve, reject or revert proposals: the tree owner."""

    message = "Only the tree's admin can review proposals."

    def has_permission(self, request, view):
        tree = get_tree_from_view(view)
        if tree is None:
            return False
        return tree.can_review(request.user)


class CanRevertProposal(BasePermission):
    """Revert an applied request: the reviewer at any time, its author for
    15 minutes after it was applied (BE-5)."""

    message = "Only the tree's admin can review proposals."

    def has_permission(self, request, view):
        return get_tree_from_view(view) is not None

    def has_object_permission(self, request, view, obj):
        from proposals.services import can_self_revert  # local: avoids a circular import

        return obj.tree.can_review(request.user) or can_self_revert(obj, request.user)


class IsBackupOwner(BasePermission):
    """The tree's named backup admin (takeover flow)."""

    message = "Only the tree's backup admin can do this."

    def has_permission(self, request, view):
        tree = get_tree_from_view(view)
        return bool(tree and tree.is_backup(request.user))
