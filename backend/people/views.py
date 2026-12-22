import hashlib

from django.db import transaction
from django.http import Http404, HttpResponse, HttpResponseNotModified
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.cache import patch_vary_headers
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from billing import entitlements
from trees.models import Tree
from trees.permissions import CanShareTree, IsTreeMember, IsTreeMemberAnyRole

from . import privacy, rules
from .models import (
    Comment,
    HeritageItem,
    LifeEvent,
    MediaItem,
    Person,
    PersonFact,
    Relationship,
    ShareLink,
)
from .kinship.family import family
from .kinship.graph import TreeGraph
from .share_summary import family_summary
from .serializers import (
    CommentSerializer,
    HeritageItemSerializer,
    LifeEventSerializer,
    MediaItemSerializer,
    PersonChangeLogSerializer,
    PersonContactSerializer,
    PersonFactSerializer,
    PersonSerializer,
    PublicPersonSerializer,
    RelationshipSerializer,
    ShareLinkSerializer,
)

EDITOR_ROLES = ("owner", "editor")


class TreeScopedMixin:
    """Resolves the parent tree from the URL and exposes the requester's role.

    Every people/relationship endpoint is nested under a tree, so membership
    and role are resolved once here and reused for querysets + serializer
    privacy context.
    """

    permission_classes = [AllowAny, IsTreeMember]

    def get_tree(self):
        return get_object_or_404(Tree, pk=self.kwargs["tree_id"])

    def get_role(self):
        return self.get_tree().role_for(self.request.user)

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["role"] = self.get_role()
        ctx["tree"] = self.get_tree()
        return ctx

    def check_can_change(self, obj):
        """In an approval-mode tree, editors add photos, events, sources and
        heritage freely, but may only change or remove what they added
        themselves; anything else needs the owner."""
        tree = self.get_tree()
        if not tree.requires_proposals(self.request.user):
            return
        added_by = getattr(obj, "created_by_id", None) or getattr(obj, "author_id", None)
        if added_by != self.request.user.id:
            raise PermissionDenied("In this tree only the admin can change or remove what others added.")

    def perform_update(self, serializer):
        self.check_can_change(serializer.instance)
        super().perform_update(serializer)

    def perform_destroy(self, instance):
        self.check_can_change(instance)
        super().perform_destroy(instance)


class PersonViewSet(TreeScopedMixin, viewsets.ModelViewSet):
    serializer_class = PersonSerializer
    # Editors of an approval-mode tree write people through proposals.
    approval_gated = True

    def get_queryset(self):
        qs = Person.objects.filter(tree_id=self.kwargs["tree_id"])
        # Hide archived people from list unless explicitly requested.
        if self.action == "list" and self.request.query_params.get(
            "include_archived"
        ) not in ("1", "true"):
            qs = qs.filter(is_archived=False)
        return qs.order_by("id")

    def perform_create(self, serializer):
        tree = self.get_tree()
        entitlements.check_people(tree)
        serializer.save(tree=tree)

    def perform_update(self, serializer):
        # Restoring an archived person counts toward the plan's limits.
        tree = self.get_tree()
        restoring = serializer.instance.is_archived and serializer.validated_data.get("is_archived") is False
        if restoring:
            entitlements.check_people(tree)
            try:
                rules.check_restore(serializer.instance)
            except rules.RuleError as exc:
                raise rules.Refused(rules.error_payload(exc))
        with transaction.atomic():
            before = entitlements.generations_before(tree) if restoring else 0
            super().perform_update(serializer)
            if restoring:
                entitlements.check_generations(tree, before)

    @action(detail=True, methods=["post"])
    def archive(self, request, tree_id=None, pk=None):
        person = self.get_object()
        person._changed_by = request.user
        person.is_archived = True
        person.save()
        return Response(self.get_serializer(person).data)

    # --- Derived relatives: never stored, always what this requester may see ---

    def tree_graph(self):
        tree = self.get_tree()
        audience = privacy.audience_for(tree, self.request.user)
        own = privacy.self_person_id(tree, self.request.user) if audience == privacy.VIEWER else None
        return TreeGraph.load(tree, audience, own)

    def known(self, graph, pk):
        """The person's id, or 404 when archived or not in this tree."""
        if int(pk) not in graph.nodes:
            raise Http404
        return int(pk)

    @action(detail=True, methods=["get"])
    def family(self, request, tree_id=None, pk=None):
        """Every relative of one person, by category, as ids (the people
        themselves come from /graph/)."""
        graph = self.tree_graph()
        return Response(family(graph, self.known(graph, pk)))

    def _people(self, groups):
        """{name: [ids]} -> {name: [PersonSerializer data]} in the same order."""
        wanted = {pid for ids in groups.values() for pid in ids}
        rows = {p.id: p for p in Person.objects.filter(tree_id=self.kwargs["tree_id"], id__in=wanted)}
        ctx = self.get_serializer_context()
        return {
            name: PersonSerializer([rows[pid] for pid in ids], many=True, context=ctx).data
            for name, ids in groups.items()
        }

    @staticmethod
    def _sibling_ids(relatives, *classes):
        return [row["id"] for row in relatives["siblings"] if row["class"] in classes]

    @action(detail=True, methods=["get"])
    def siblings(self, request, tree_id=None, pk=None):
        """Deprecated: use /family/. `full` and `half` hold only siblings known
        to be so; `classified` has everyone, with the class."""
        graph = self.tree_graph()
        relatives = family(graph, self.known(graph, pk))
        return Response({
            **self._people({
                "full": self._sibling_ids(relatives, "full"),
                "half": self._sibling_ids(relatives, "half_paternal", "half_maternal", "half"),
            }),
            "classified": relatives["siblings"],
        })

    @action(detail=True, methods=["get"])
    def relatives(self, request, tree_id=None, pk=None):
        """Deprecated: use /family/ with /graph/."""
        graph = self.tree_graph()
        relatives = family(graph, self.known(graph, pk))
        return Response(self._people({
            "parents": [row["id"] for row in relatives["parents"]],
            "children": [item["id"] for group in relatives["children"] for item in group["items"]],
            "spouses": [row["id"] for row in relatives["spouses"]],
            "siblings_full": self._sibling_ids(relatives, "full"),
            "siblings_half": self._sibling_ids(relatives, "half_paternal", "half_maternal", "half"),
            "grandparents": [row["id"] for row in relatives["grandparents"]],
        }))

    @action(
        detail=True,
        methods=["get"],
        url_path="relationship-to/(?P<other_id>[0-9]+)",
    )
    def relationship_to(self, request, tree_id=None, pk=None, other_id=None):
        from .relationship_utils import describe_relationship, relationship_structure

        person = self.get_object()
        other = get_object_or_404(Person, pk=other_id, tree_id=tree_id)
        struct = relationship_structure(person, other, int(tree_id))
        label = describe_relationship(person, other, int(tree_id))
        return Response(
            {
                "person": person.id,
                "other": other.id,
                "other_name": other.name,
                # Structured descriptor — the frontend composes a localized label.
                "kind": struct["kind"],
                "up": struct["up"],
                "down": struct["down"],
                "gender": struct["gender"],
                # English fallback for non-i18n API consumers.
                "label": label,
                "sentence": f"{other.name} is {person.name}'s {label}."
                if label not in ("the same person", "not directly related by blood")
                else (
                    f"{other.name} and {person.name} are the same person."
                    if label == "the same person"
                    else f"{other.name} is {label} to {person.name}."
                ),
            }
        )

    @action(detail=True, methods=["get"], url_path="changelog")
    def changelog(self, request, tree_id=None, pk=None):
        # Changelog visible to Editor+ only (PRD #9).
        if self.get_role() not in ("owner", "editor"):
            return Response(
                {"detail": "Changelog is visible to editors and owners only."},
                status=status.HTTP_403_FORBIDDEN,
            )
        person = self.get_object()
        logs = person.change_log.all()
        return Response(PersonChangeLogSerializer(logs, many=True).data)


def tree_links(tree):
    """Every link of a tree as RelationshipSerializer rows, by id: the input
    of people/privacy.py, which needs the whole tree."""
    return RelationshipSerializer(Relationship.objects.filter(tree=tree).order_by("id"), many=True).data


def with_sibling_ranks(rows, ranks):
    """Serialized people + sibling_rank (null without parents)."""
    return [{**row, "sibling_rank": ranks.get(row["id"])} for row in rows]


class RelationshipViewSet(TreeScopedMixin, viewsets.ModelViewSet):
    serializer_class = RelationshipSerializer
    approval_gated = True

    def get_queryset(self):
        qs = Relationship.objects.filter(tree_id=self.kwargs["tree_id"])
        person_id = self.request.query_params.get("person")
        if person_id:
            qs = qs.filter(person_a_id=person_id) | qs.filter(person_b_id=person_id)
        return qs.order_by("id")

    def visible(self):
        """{id: row as this requester may see it}, or None for the owner and
        editors, who see every link as it is."""
        tree = self.get_tree()
        audience = privacy.audience_for(tree, self.request.user)
        if audience == privacy.FULL:
            return None
        people = privacy.person_facts(Person.objects.filter(tree=tree, is_archived=False))
        me = privacy.self_person_id(tree, self.request.user)
        return {e["id"]: e for e in privacy.redact_edges(tree_links(tree), people, audience, me)}

    def list(self, request, *args, **kwargs):
        rows = self.visible()
        if rows is None:
            return super().list(request, *args, **kwargs)
        ids = self.get_queryset().values_list("id", flat=True)
        return self.get_paginated_response(self.paginate_queryset([rows[i] for i in ids if i in rows]))

    def retrieve(self, request, *args, **kwargs):
        rows = self.visible()
        rel = self.get_object()
        if rows is None:
            return Response(self.get_serializer(rel).data)
        if rel.id not in rows:
            raise NotFound()
        return Response(rows[rel.id])

    def perform_create(self, serializer):
        tree = self.get_tree()
        with transaction.atomic():
            before = entitlements.generations_before(tree)
            serializer.save(tree=tree)
            entitlements.check_generations(tree, before)


class TreeGraphView(APIView):
    """The whole tree in one response: every person, every link and the ranks
    the tree engine orders them with, as this requester may see them. Not
    paginated. The body is hashed into an ETag, so an unchanged tree costs the
    client an empty 304."""

    permission_classes = [AllowAny, IsTreeMember]

    def get(self, request, tree_id=None):
        tree = get_object_or_404(Tree, pk=tree_id)
        role = tree.role_for(request.user)
        audience = privacy.audience_for(tree, request.user)
        full = audience == privacy.FULL
        me = privacy.self_person_id(tree, request.user) if audience == privacy.VIEWER else None
        people = list(
            Person.objects.filter(tree=tree, is_archived=False).select_related("claimed_by").order_by("id")
        )
        relationships, coparents, sibling_ranks = privacy.ranked_view(
            tree_links(tree), privacy.person_facts(people), audience, me
        )
        archived = (
            Person.objects.filter(tree=tree, is_archived=True).select_related("claimed_by").order_by("name", "id")
            if full
            else []
        )
        ctx = {"role": role, "tree": tree, "request": request}
        archived = PersonSerializer(archived, many=True, context=ctx).data
        body = JSONRenderer().render(
            {
                "tree": tree.id,
                "audience": audience,
                "people": with_sibling_ranks(PersonSerializer(people, many=True, context=ctx).data, sibling_ranks),
                "archived": archived,
                "relationships": relationships,
                "coparents": coparents,
                "counts": {
                    "people": len(people),
                    "relationships": len(relationships),
                    "archived": len(archived),
                },
            }
        )
        etag = f'W/"{hashlib.sha1(body).hexdigest()[:20]}"'
        known = [tag.strip() for tag in request.headers.get("If-None-Match", "").split(",")]
        response = HttpResponseNotModified() if etag in known else HttpResponse(body, content_type="application/json")
        response["ETag"] = etag
        response["Cache-Control"] = "private, no-cache"
        patch_vary_headers(response, ["Authorization", "Cookie"])
        return response


class MediaItemViewSet(TreeScopedMixin, viewsets.ModelViewSet):
    """Photos attached to a Person (PRD #22).

    Media of a living person is hidden from Viewers and public visitors, the
    same rule as the profile photo. Only Editor+ can upload/delete.
    """

    serializer_class = MediaItemSerializer

    def get_queryset(self):
        person = get_object_or_404(
            Person, pk=self.kwargs["person_id"], tree_id=self.kwargs["tree_id"]
        )
        if person.is_living and self.get_role() not in EDITOR_ROLES:
            return MediaItem.objects.none()
        return person.media.all()

    def create(self, request, *args, **kwargs):
        # The plan check comes before file validation, so a free tree gets
        # the upgrade message rather than an image error.
        entitlements.check_gallery(self.get_tree())
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        person = get_object_or_404(
            Person, pk=self.kwargs["person_id"], tree_id=self.kwargs["tree_id"]
        )
        upload = self.request.FILES.get("image")
        size = getattr(upload, "size", 0) or 0
        entitlements.check_storage(person.tree, size)
        serializer.save(person=person, size_bytes=size)

    def perform_update(self, serializer):
        # Filling in empty details is adding; changing written ones follows the usual rule. The file itself never
        # changes here: a new image would pass by the storage limit.
        item = serializer.instance
        if item.caption or item.event_date:
            self.check_can_change(item)
        serializer.validated_data.pop("image", None)
        serializer.save()


class PersonFactViewSet(TreeScopedMixin, viewsets.ModelViewSet):
    """Sources and alternative versions of a person's facts.

    Additive evidence, so Editors add them directly (like photos and
    events); a living person's facts are hidden from Viewers.
    """

    serializer_class = PersonFactSerializer

    def get_person(self):
        return get_object_or_404(Person, pk=self.kwargs["person_id"], tree_id=self.kwargs["tree_id"])

    def get_queryset(self):
        person = self.get_person()
        if person.is_living and self.get_role() not in EDITOR_ROLES:
            return PersonFact.objects.none()
        return person.facts.select_related("created_by")

    def perform_create(self, serializer):
        person = self.get_person()
        upload = self.request.FILES.get("attachment")
        size = getattr(upload, "size", 0) or 0
        if size:
            entitlements.check_gallery(person.tree)
            entitlements.check_storage(person.tree, size)
        serializer.save(person=person, created_by=self.request.user, size_bytes=size)


class HeritageItemViewSet(TreeScopedMixin, viewsets.ModelViewSet):
    """Warisan: recordings, stories, recipes and heirlooms on a person.
    Additive, so Editors add them directly; a living person's are hidden
    from Viewers."""

    serializer_class = HeritageItemSerializer

    def get_person(self):
        return get_object_or_404(Person, pk=self.kwargs["person_id"], tree_id=self.kwargs["tree_id"])

    def get_queryset(self):
        person = self.get_person()
        if person.is_living and self.get_role() not in EDITOR_ROLES:
            return HeritageItem.objects.none()
        return person.heritage.select_related("created_by")

    def perform_create(self, serializer):
        person = self.get_person()
        upload = self.request.FILES.get("file")
        size = getattr(upload, "size", 0) or 0
        if size:
            entitlements.check_gallery(person.tree)
            entitlements.check_storage(person.tree, size)
        serializer.save(person=person, created_by=self.request.user, size_bytes=size)


class CommentViewSet(TreeScopedMixin, viewsets.ModelViewSet):
    """Collaborative memories/stories on a Person.

    Any member reads; Editor+ posts (enforced by IsTreeMember). A comment can
    be deleted by its author or the tree owner.
    """

    serializer_class = CommentSerializer

    def get_permissions(self):
        # Kenangan: any member may share a memory of a relative who has died;
        # comments on living people stay with editors. Any member may delete
        # their own story (destroy refuses anyone else but the owner).
        if self.action in ("create", "destroy"):
            return [IsAuthenticated(), IsTreeMemberAnyRole()]
        return super().get_permissions()

    def get_queryset(self):
        return Comment.objects.filter(
            person_id=self.kwargs["person_id"],
            person__tree_id=self.kwargs["tree_id"],
        ).select_related("author")

    def perform_create(self, serializer):
        person = get_object_or_404(
            Person, pk=self.kwargs["person_id"], tree_id=self.kwargs["tree_id"]
        )
        if self.get_role() not in EDITOR_ROLES and person.is_living:
            raise PermissionDenied("Viewers can share memories of relatives who have passed away.")
        serializer.save(person=person, author=self.request.user)

    def destroy(self, request, *args, **kwargs):
        comment = self.get_object()
        is_owner = self.get_role() == "owner"
        if comment.author_id != request.user.id and not is_owner:
            return Response(
                {"detail": "Only the author or tree owner can delete this comment."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)


class LifeEventViewSet(TreeScopedMixin, viewsets.ModelViewSet):
    """Timeline events for a Person (birth, marriage, migration, …).

    A living person's events are hidden from Viewers and public visitors.
    """

    serializer_class = LifeEventSerializer

    def get_person(self):
        return get_object_or_404(
            Person, pk=self.kwargs["person_id"], tree_id=self.kwargs["tree_id"]
        )

    def get_queryset(self):
        person = self.get_person()
        if person.is_living and self.get_role() not in EDITOR_ROLES:
            return LifeEvent.objects.none()
        return person.events.all()

    def perform_create(self, serializer):
        serializer.save(person=self.get_person())


class ShareLinkViewSet(viewsets.ModelViewSet):
    """Tokenized read-only links into a tree (branch or whole). The owner and
    editors create them; the owner or the link's creator revokes them."""

    serializer_class = ShareLinkSerializer
    permission_classes = [IsAuthenticated, CanShareTree]

    def get_tree(self):
        return get_object_or_404(Tree, pk=self.kwargs["tree_id"])

    def get_queryset(self):
        return ShareLink.objects.filter(tree_id=self.kwargs["tree_id"])

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["tree"] = self.get_tree()
        return ctx

    def perform_create(self, serializer):
        serializer.save(tree=self.get_tree(), created_by=self.request.user)

    def partial_update(self, request, *args, **kwargs):
        """Only the join switch can change; a link keeps its branch and its address for life."""
        share = self.get_object()
        allow = request.data.get("allow_join_requests")
        if not isinstance(allow, bool):
            return Response(
                {"detail": "allow_join_requests must be true or false.", "allow_join_requests": ["invalid"]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        share.allow_join_requests = allow
        share.save(update_fields=["allow_join_requests"])
        return Response(self.get_serializer(share).data)


class PersonContactView(APIView):
    """A member's own contact details (WhatsApp, email) and who may see them.
    Only the member who claimed the profile can set them."""

    permission_classes = [IsAuthenticated, IsTreeMemberAnyRole]

    def patch(self, request, tree_id=None, pk=None):
        person = get_object_or_404(Person, pk=pk, tree_id=tree_id)
        if person.claimed_by_id != request.user.id:
            return Response(
                {"detail": "Only the member whose profile this is can set contact details."},
                status=status.HTTP_403_FORBIDDEN,
            )
        ser = PersonContactSerializer(person, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)


class PersonPhotoView(APIView):
    """The one profile photo per person, free on every plan.

    Set by the owner, the member who claimed the profile, or an editor. In an
    approval-mode tree an editor can add a photo where there is none, but not
    replace someone else's choice. Viewers can't.
    """

    permission_classes = [IsAuthenticated, IsTreeMemberAnyRole]
    MAX_BYTES = 5 * 1024 * 1024

    def _check(self, request, tree, person):
        user = request.user
        role = tree.role_for(user)
        if role == "owner" or person.claimed_by_id == user.id:
            return
        if role == "editor" and entitlements.editors_active(tree):
            if not tree.requires_proposals(user) or not person.photo:
                return
        raise PermissionDenied("Only the admin, an editor, or the person themselves can set this photo.")

    def post(self, request, tree_id=None, pk=None):
        tree = get_object_or_404(Tree, pk=tree_id)
        person = get_object_or_404(Person, pk=pk, tree=tree)
        self._check(request, tree, person)
        upload = request.FILES.get("photo")
        if upload is None:
            return Response({"photo": "Choose a photo."}, status=status.HTTP_400_BAD_REQUEST)
        if not (getattr(upload, "content_type", "") or "").startswith("image/"):
            return Response({"photo": "Upload an image."}, status=status.HTTP_400_BAD_REQUEST)
        if upload.size > self.MAX_BYTES:
            return Response({"photo": "Photos can be up to 5 MB."}, status=status.HTTP_400_BAD_REQUEST)
        person.photo = upload
        person._changed_by = request.user
        person.save()
        return Response(PersonSerializer(person, context={"request": request, "role": tree.role_for(request.user), "tree": tree}).data)

    def delete(self, request, tree_id=None, pk=None):
        tree = get_object_or_404(Tree, pk=tree_id)
        person = get_object_or_404(Person, pk=pk, tree=tree)
        role = tree.role_for(request.user)
        if role != "owner" and person.claimed_by_id != request.user.id:
            raise PermissionDenied("Only the admin or the person themselves can remove this photo.")
        person.photo = None
        person._changed_by = request.user
        person.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PlacesView(APIView):
    """Aggregate the family's places from life events — a roots/migration map.

    Living people's events are excluded for non-Editors (privacy).
    """

    permission_classes = [AllowAny, IsTreeMember]

    def get(self, request, tree_id=None):
        tree = get_object_or_404(Tree, pk=tree_id)
        is_editor = tree.role_for(request.user) in EDITOR_ROLES

        events = LifeEvent.objects.filter(
            person__tree=tree, person__is_archived=False
        ).exclude(place="").select_related("person")
        if not is_editor:
            events = events.exclude(person__is_living=True)

        places = {}

        def add(place, person, kind, date):
            key = (place or "").strip()
            if not key:
                return
            bucket = places.setdefault(key, {"place": key, "count": 0, "entries": []})
            bucket["count"] += 1
            bucket["entries"].append({
                "person": person.id,
                "name": person.name,
                "kind": kind,
                "date": date.isoformat() if date else None,
            })

        for e in events:
            add(e.place, e.person, e.type, e.date)

        # Places recorded on the people themselves. A living person's
        # birthplace and domicile are private, like their birth date.
        for p in tree.people.filter(is_archived=False):
            private_ok = is_editor or not p.is_living
            if private_ok:
                add(p.birth_place, p, "birth", p.birth_date)
            add(p.origin_place, p, "origin", None)
            add(p.death_place, p, "death", p.death_date)
            add(p.burial_place, p, "burial", None)

        result = sorted(places.values(), key=lambda p: -p["count"])
        return Response({"places": result})


class _DryRun(Exception):
    """Rolls an import back after it has been counted."""


class GedcomView(APIView):
    """Export the tree as GEDCOM (GET) or import GEDCOM into it (POST).

    Both require Editor+ — export includes full detail, import writes data.
    """

    permission_classes = [IsAuthenticated, IsTreeMember]
    # Import writes many people at once: owner-only in approval-mode trees.
    approval_gated = True

    def get(self, request, tree_id=None):
        from .gedcom import export_gedcom

        tree = get_object_or_404(Tree, pk=tree_id)
        if tree.role_for(request.user) not in EDITOR_ROLES:
            return Response(
                {"detail": "Only editors and owners can export."},
                status=status.HTTP_403_FORBIDDEN,
            )
        text = export_gedcom(tree)
        resp = HttpResponse(text, content_type="text/vnd.familysearch.gedcom")
        safe = "".join(c for c in tree.name if c.isalnum() or c in " -_").strip() or "tree"
        resp["Content-Disposition"] = f'attachment; filename="{safe}.ged"'
        return resp

    MAX_IMPORT_BYTES = 10 * 1024 * 1024

    def post(self, request, tree_id=None):
        """Import a file. `?dry_run=1` does everything and takes it back, so the
        app can show what would happen; with `&target=new` it is tried in a new
        Gratis tree instead of this one."""
        from .gedcom import count_people, import_gedcom

        tree = get_object_or_404(Tree, pk=tree_id)
        if tree.role_for(request.user) not in EDITOR_ROLES:
            return Response(
                {"detail": "Only editors and owners can import."},
                status=status.HTTP_403_FORBIDDEN,
            )
        upload = request.FILES.get("file")
        raw = upload.read(self.MAX_IMPORT_BYTES + 1) if upload else str(request.data.get("text", "")).encode()
        if len(raw) > self.MAX_IMPORT_BYTES:
            return Response(
                {
                    "code": "file_too_large",
                    "detail": "Berkas GEDCOM terlalu besar (paling besar 10 MB).",
                    "params": {"n": 10},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        text = raw.decode("utf-8", errors="replace")
        if not count_people(text):
            return Response(
                {"code": "not_gedcom", "detail": "Berkas ini bukan GEDCOM, atau tidak berisi orang.", "params": {}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        dry_run = request.query_params.get("dry_run") == "1"
        try:
            with transaction.atomic():
                if dry_run and request.query_params.get("target") == "new":
                    tree = Tree.objects.create(name="Impor", owner=request.user)
                # Checked up front, so an import never half-completes.
                entitlements.check_people(tree, adding=count_people(text))
                before = entitlements.generations_before(tree)
                result = import_gedcom(tree, text, user=request.user, dry_run=dry_run)
                entitlements.check_generations(tree, before)
                if dry_run:
                    raise _DryRun
        except _DryRun:
            return Response(result)
        return Response(result, status=status.HTTP_201_CREATED)


class OnThisDayView(APIView):
    """Upcoming family occasions in the next ~45 days: birthdays of living
    people, wedding anniversaries, and memorial (death) anniversaries.

    Living people's birthdays and wedding anniversaries are only included for
    Editor+ (they're private to Viewers), matching the field-level privacy rule.
    """

    permission_classes = [AllowAny, IsTreeMember]

    def get(self, request, tree_id=None):
        import datetime

        tree = get_object_or_404(Tree, pk=tree_id)
        role = tree.role_for(request.user)
        is_editor = role in EDITOR_ROLES
        today = timezone.localdate()
        window = 45

        def days_until(d):
            year = today.year
            month, day = d.month, d.day
            try:
                nxt = datetime.date(year, month, day)
            except ValueError:
                nxt = datetime.date(year, month, 28)
            if nxt < today:
                try:
                    nxt = datetime.date(year + 1, month, day)
                except ValueError:
                    nxt = datetime.date(year + 1, month, 28)
            return (nxt - today).days

        occasions = []
        people = tree.people.filter(is_archived=False)

        for p in people:
            if p.birth_date and p.is_living and is_editor:
                du = days_until(p.birth_date)
                if du <= window:
                    occasions.append({
                        "kind": "birthday",
                        "person": p.id,
                        "name": p.name,
                        "date": p.birth_date.replace(year=today.year).isoformat(),
                        "days_until": du,
                        "turning": today.year - p.birth_date.year,
                    })
            if p.death_date and not p.is_living:
                du = days_until(p.death_date)
                if du <= window:
                    occasions.append({
                        "kind": "memorial",
                        "person": p.id,
                        "name": p.name,
                        "date": p.death_date.replace(year=today.year).isoformat(),
                        "days_until": du,
                        "years_ago": today.year - p.death_date.year,
                    })

        # Ongoing, exactly dated marriages of two living people ("sekitar
        # 1985" has no day to celebrate); their date is as private as a birthday.
        spouse_rels = tree.relationships.filter(
            type=Relationship.TYPE_SPOUSE, end_date__isnull=True, end_reason="", start_date__isnull=False,
            start_date_precision=Person.PRECISION_EXACT,
            person_a__is_living=True, person_b__is_living=True,
            person_a__is_archived=False, person_b__is_archived=False,
        ).select_related("person_a", "person_b") if is_editor else []
        for r in spouse_rels:
            du = days_until(r.start_date)
            if du <= window:
                occasions.append({
                    "kind": "anniversary",
                    "person": r.person_a_id,
                    "name": f"{r.person_a.name} & {r.person_b.name}",
                    "date": r.start_date.replace(year=today.year).isoformat(),
                    "days_until": du,
                    "years": today.year - r.start_date.year,
                })

        occasions.sort(key=lambda o: o["days_until"])
        return Response({"today": today.isoformat(), "occasions": occasions[:12]})


class PublicShareView(APIView):
    """Anonymous, read-only view of a shared tree/branch by token.

    Returns the tree name plus the branch's people and the relationships among
    them, with living-person fields redacted (Viewer-equivalent privacy).
    """

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, token=None):
        share = get_object_or_404(ShareLink, token=token)
        allowed_ids = share.allowed_person_ids()
        # Rules and ranks read the whole tree; the link then shows its branch.
        everyone = list(Person.objects.filter(tree=share.tree, is_archived=False))
        people = [p for p in everyone if p.id in allowed_ids]
        rels, coparents, sibling_ranks = privacy.ranked_view(
            tree_links(share.tree), privacy.person_facts(everyone), privacy.PUBLIC, keep_ids=allowed_ids
        )
        creator = share.created_by
        return Response(
            {
                "tree": {
                    "id": share.tree_id,
                    "name": share.tree.name,
                    "kinship_style": share.tree.kinship_style,
                },
                "scope": "branch" if share.root_person_id else "whole_tree",
                "root_person": share.root_person_id,
                # The owner's pinned main line, when it is inside this link.
                "main_root": share.tree.main_root_id
                if share.tree.main_root_id in allowed_ids
                else None,
                # First name only: enough for "Dibagikan oleh Andi".
                "shared_by": (creator.first_name or "").split(" ")[0] if creator else "",
                "shared_at": share.created_at,
                "allow_join": share.allow_join_requests,
                "people": with_sibling_ranks(
                    PublicPersonSerializer(people, many=True, context={"request": request}).data, sibling_ranks
                ),
                "relationships": rels,
                "coparents": coparents,
            }
        )


class PublicShareSummaryView(APIView):
    """What a link preview needs, without the people: the tree's name, how
    big and how old it is, and an anonymous outline of its main line.
    Used server-side by the share page's metadata and preview image."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, token=None):
        share = get_object_or_404(ShareLink.objects.select_related("tree", "created_by"), token=token)
        creator = share.created_by
        return Response(
            {
                "tree_id": share.tree_id,
                "tree_name": share.tree.name,
                "kinship_style": share.tree.kinship_style,
                "scope": "branch" if share.root_person_id else "whole_tree",
                # First name only: enough for "Dibagikan oleh Dewi".
                "shared_by": (creator.first_name or "").split(" ")[0] if creator else "",
                "shared_at": share.created_at,
                "allow_join": share.allow_join_requests,
                **family_summary(share.tree, share.allowed_person_ids(), share.root_person_id),
            }
        )


class PublicShareJoinRequestView(APIView):
    """POST {person?, new_person?, message?}: ask to join the tree from its share link. The admin decides."""

    permission_classes = [IsAuthenticated]

    def post(self, request, token=None):
        from trees import joining

        share = get_object_or_404(ShareLink.objects.select_related("tree"), token=token)
        return Response(
            joining.request_from_share(
                share, request.user, request.data.get("person"), request.data.get("new_person"), request.data.get("message")
            )
        )
