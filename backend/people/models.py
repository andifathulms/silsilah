import uuid

from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.functions import Greatest, Least

from trees.models import Tree


def _share_token():
    return uuid.uuid4().hex


def validate_name_list(value):
    """other_names: a short list of plain strings."""
    if not isinstance(value, list) or len(value) > 12:
        raise ValidationError("Give up to 12 other names as a list.")
    for v in value:
        if not isinstance(v, str) or not v.strip() or len(v) > 120:
            raise ValidationError("Each other name must be text of up to 120 characters.")


class Person(models.Model):
    # How sure a date is. Year-only dates are stored as 1 January.
    PRECISION_EXACT = "exact"
    PRECISION_CHOICES = [
        ("exact", "Exact"),
        ("year", "Year only"),
        ("about", "About"),
        ("before", "Before"),
        ("after", "After"),
    ]

    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="people")
    name = models.CharField(max_length=200)
    gender = models.CharField(max_length=20, blank=True)
    birth_date = models.DateField(null=True, blank=True)
    death_date = models.DateField(null=True, blank=True)
    birth_date_precision = models.CharField(max_length=8, choices=PRECISION_CHOICES, default=PRECISION_EXACT)
    death_date_precision = models.CharField(max_length=8, choices=PRECISION_CHOICES, default=PRECISION_EXACT)
    # "Anak ke-": orders siblings when birth dates are unknown.
    birth_order = models.PositiveSmallIntegerField(null=True, blank=True)
    # Siblings with the same biological parents and the same twin_group were born
    # together (kembar). An opaque small number shared by the group, not a position.
    twin_group = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(99)]
    )
    # A real person whose identity isn't known yet ("Ayah Rizal", "Istri ke-2").
    # Lets two children share an unknown father, or a child hang from the right
    # unknown wife. The name holds a label the family can edit.
    is_placeholder = models.BooleanField(default=False)
    is_living = models.BooleanField(default=True)
    photo = models.ImageField(upload_to="people/", null=True, blank=True)
    notes = models.TextField(blank=True)
    # Names as the family actually uses them.
    nickname = models.CharField(max_length=100, blank=True)  # nama panggilan
    title_prefix = models.CharField(max_length=60, blank=True)  # H., Raden, dr.
    title_suffix = models.CharField(max_length=60, blank=True)  # S.Pd., M.Sc.
    marga = models.CharField(max_length=100, blank=True)  # marga / fam
    other_names = models.JSONField(default=list, blank=True, validators=[validate_name_list])
    # Places. Domicile and a living person's birthplace are private.
    birth_place = models.CharField(max_length=200, blank=True)
    death_place = models.CharField(max_length=200, blank=True)
    origin_place = models.CharField(max_length=200, blank=True)  # kampung asal
    domicile = models.CharField(max_length=200, blank=True)  # current city (living)
    # The grave, for ziarah.
    burial_place = models.CharField(max_length=200, blank=True)  # cemetery name
    burial_plot = models.CharField(max_length=100, blank=True)  # block / row
    burial_lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    burial_lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    # Contact details, set only by the member who claimed this profile.
    CONTACT_VISIBILITY = [("admin", "Admin only"), ("members", "Tree members"), ("nobody", "Nobody")]
    phone = models.CharField(max_length=30, blank=True)  # WhatsApp
    contact_email = models.EmailField(blank=True)
    contact_visibility = models.CharField(max_length=8, choices=CONTACT_VISIBILITY, default="members")
    # Optional, and private: only editors and the person themselves see them.
    religion = models.CharField(max_length=60, blank=True)
    ethnicity = models.CharField(max_length=60, blank=True)  # suku
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    # "Ini saya": the member's own account, linked once the owner confirms the
    # claim. The claimant edits their own facts without approval.
    claimed_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="claimed_people"
    )

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["tree", "claimed_by"],
                condition=models.Q(claimed_by__isnull=False),
                name="one_claimed_person_per_user_per_tree",
            ),
        ]

    def __str__(self):
        return self.name

    # --- Derived relationship queries -----------------------------------
    # These are always computed on read (never stored) so they can't drift
    # out of sync with the underlying Relationship edges. Archived people are
    # left out. One query per person: code that walks a family should read
    # people/privacy.py or people/kinship/ instead.

    def parents(self):
        parent_ids = self.relationships_as_b.filter(
            type=Relationship.TYPE_PARENT_CHILD
        ).values_list("person_a_id", flat=True)
        return Person.objects.filter(pk__in=parent_ids, is_archived=False)

    def children(self):
        child_ids = self.relationships_as_a.filter(
            type=Relationship.TYPE_PARENT_CHILD
        ).values_list("person_b_id", flat=True)
        return Person.objects.filter(pk__in=child_ids, is_archived=False)

    def spouses(self):
        as_a = self.relationships_as_a.filter(
            type=Relationship.TYPE_SPOUSE
        ).values_list("person_b_id", flat=True)
        as_b = self.relationships_as_b.filter(
            type=Relationship.TYPE_SPOUSE
        ).values_list("person_a_id", flat=True)
        return Person.objects.filter(pk__in=set(as_a) | set(as_b), is_archived=False)

    def siblings(self):
        """Return (full_siblings, half_siblings) querysets.

        A sibling shares at least one parent. Full = both parents shared,
        half = exactly one shared. Computed from parent_child edges.
        """
        my_parent_ids = set(self.parents().values_list("id", flat=True))
        if not my_parent_ids:
            return Person.objects.none(), Person.objects.none()

        candidate_ids = set(
            Relationship.objects.filter(
                type=Relationship.TYPE_PARENT_CHILD,
                person_a_id__in=my_parent_ids,
            )
            .exclude(person_b_id=self.id)
            .values_list("person_b_id", flat=True)
        )

        full, half = [], []
        for person in Person.objects.filter(pk__in=candidate_ids, is_archived=False):
            their_parent_ids = set(person.parents().values_list("id", flat=True))
            shared = my_parent_ids & their_parent_ids
            if len(shared) >= 2 and len(my_parent_ids) >= 2:
                full.append(person.id)
            elif shared:
                half.append(person.id)
        return (
            Person.objects.filter(pk__in=full),
            Person.objects.filter(pk__in=half),
        )

    def grandparents(self):
        grandparent_ids = set()
        for parent in self.parents():
            grandparent_ids.update(parent.parents().values_list("id", flat=True))
        return Person.objects.filter(pk__in=grandparent_ids)

    def branch_ids(self, include_ancestors=False):
        """Return the set of Person ids in this person's branch, for
        branch-scoped share links: this person, all descendants (walking
        parent_child edges down), plus each of those people's spouses.
        Optionally include ancestors walking up.
        """
        seen = {self.id}

        # Walk descendants downward.
        frontier = {self.id}
        while frontier:
            child_ids = set(
                Relationship.objects.filter(
                    type=Relationship.TYPE_PARENT_CHILD, person_a_id__in=frontier
                ).values_list("person_b_id", flat=True)
            )
            new = child_ids - seen
            seen |= new
            frontier = new

        if include_ancestors:
            frontier = {self.id}
            while frontier:
                parent_ids = set(
                    Relationship.objects.filter(
                        type=Relationship.TYPE_PARENT_CHILD, person_b_id__in=frontier
                    ).values_list("person_a_id", flat=True)
                )
                new = parent_ids - seen
                seen |= new
                frontier = new

        # Include spouses of everyone in the branch so couples aren't split.
        spouse_ids = set(
            Relationship.objects.filter(
                type=Relationship.TYPE_SPOUSE, person_a_id__in=seen
            ).values_list("person_b_id", flat=True)
        ) | set(
            Relationship.objects.filter(
                type=Relationship.TYPE_SPOUSE, person_b_id__in=seen
            ).values_list("person_a_id", flat=True)
        )
        seen |= spouse_ids
        return seen


class Relationship(models.Model):
    TYPE_PARENT_CHILD = "parent_child"
    TYPE_SPOUSE = "spouse"
    TYPE_CHOICES = [
        (TYPE_PARENT_CHILD, "Parent-child"),
        (TYPE_SPOUSE, "Spouse"),
    ]
    tree = models.ForeignKey(
        Tree, on_delete=models.CASCADE, related_name="relationships"
    )
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    # parent_child: person_a = parent, person_b = child.
    # spouse: order doesn't matter.
    person_a = models.ForeignKey(
        Person, on_delete=models.CASCADE, related_name="relationships_as_a"
    )
    person_b = models.ForeignKey(
        Person, on_delete=models.CASCADE, related_name="relationships_as_b"
    )
    start_date = models.DateField(null=True, blank=True)  # marriage date, etc.
    start_date_precision = models.CharField(max_length=8, choices=Person.PRECISION_CHOICES, default=Person.PRECISION_EXACT)
    end_date = models.DateField(null=True, blank=True)  # divorce/death
    end_date_precision = models.CharField(max_length=8, choices=Person.PRECISION_CHOICES, default=Person.PRECISION_EXACT)
    is_biological = models.BooleanField(default=True)  # parent_child only
    # spouse only: why the marriage ended (with end_date), for "cerai"/"wafat".
    END_REASONS = [("", "—"), ("divorce", "Divorce"), ("death", "Death")]
    end_reason = models.CharField(max_length=8, choices=END_REASONS, blank=True)
    # parent_child only: what a non-biological parent is ("angkat" or "asuh").
    # Empty exactly when the link is a marriage or biological; is_biological
    # stays the source of truth for "kandung or not".
    NONBIO_KINDS = [("", "—"), ("adopted", "Anak angkat"), ("raised", "Anak asuh / diasuh")]
    nonbio_kind = models.CharField(max_length=10, choices=NONBIO_KINDS, blank=True, default="")

    # What a link records besides its type and its two people, with the value
    # of a row that doesn't say. Every path that creates, edits, copies,
    # reverts or redacts a link iterates this list; a new field is added here
    # and in frontend/lib/types.ts (RelationshipDataField), nowhere else.
    DATA_DEFAULTS = {
        "start_date": None,
        "start_date_precision": "exact",
        "end_date": None,
        "end_date_precision": "exact",
        "end_reason": "",
        "is_biological": True,
        "nonbio_kind": "",
    }
    DATA_FIELDS = list(DATA_DEFAULTS)

    class Meta:
        constraints = [
            models.CheckConstraint(
                check=~models.Q(person_a=models.F("person_b")),
                name="no_self_relationship",
            ),
            # One row per couple and per parent and child, whichever way round
            # it was written. people/rules.py refuses it first, with the same code.
            models.UniqueConstraint(
                models.F("tree"),
                models.F("type"),
                Least("person_a", "person_b"),
                Greatest("person_a", "person_b"),
                name="one_link_per_pair",
                violation_error_code="duplicate_link",
                violation_error_message="Mereka sudah terhubung seperti ini.",
            ),
        ]

    def __str__(self):
        return f"{self.person_a} -[{self.type}]-> {self.person_b}"

    def clean(self):
        """The rules live in people/rules.py (codes, messages, cycle check)."""
        from . import rules

        rules.check_relationship(self)

    def save(self, *args, **kwargs):
        self.full_clean(exclude=None, validate_unique=False)
        super().save(*args, **kwargs)


class PersonChangeLog(models.Model):
    person = models.ForeignKey(
        Person, on_delete=models.CASCADE, related_name="change_log"
    )
    changed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    changed_at = models.DateTimeField(auto_now_add=True)
    diff = models.JSONField()  # {"field": [old, new], ...}

    class Meta:
        ordering = ["-changed_at"]

    def __str__(self):
        return f"Change to {self.person} at {self.changed_at}"


class MediaItem(models.Model):
    """A photo attached to a Person — either a general photo or one tied to a
    specific life event/note via caption + event_date (PRD #22).

    Media for living people is subject to the same privacy rule as their photo
    field: hidden from Viewers and public visitors (handled in the view).
    """

    person = models.ForeignKey(
        Person, on_delete=models.CASCADE, related_name="media"
    )
    image = models.ImageField(upload_to="media/")
    # Stored at upload time so storage quotas don't need to stat S3 objects.
    size_bytes = models.PositiveBigIntegerField(default=0)
    caption = models.CharField(max_length=300, blank=True)
    event_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["event_date", "created_at"]

    def __str__(self):
        return f"Media for {self.person}: {self.caption or self.image.name}"


class LifeEvent(models.Model):
    """A dated event in a person's life — birth, marriage, migration, career,
    etc. Powers the per-person timeline and the places/map view.

    Subject to the same privacy rule as other personal detail: a living
    person's events are hidden from Viewers and public visitors.
    """

    TYPE_CHOICES = [
        ("birth", "Birth"),
        ("marriage", "Marriage"),
        ("death", "Death"),
        ("education", "Education"),
        ("career", "Career"),
        ("residence", "Residence"),
        ("immigration", "Immigration / migration"),
        ("military", "Military"),
        ("religious", "Religious"),
        ("other", "Other"),
    ]

    person = models.ForeignKey(
        Person, on_delete=models.CASCADE, related_name="events"
    )
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default="other")
    title = models.CharField(max_length=200, blank=True)
    date = models.DateField(null=True, blank=True)
    place = models.CharField(max_length=200, blank=True)  # feeds the map view
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["date", "created_at"]

    def __str__(self):
        return f"{self.get_type_display()} of {self.person}"


class PersonFact(models.Model):
    """Evidence and disputed versions for one of a person's facts.

    - kind "source": where the current value comes from (akta kelahiran,
      Kartu Keluarga, a relative's account), with how sure it is.
    - kind "alternative": another version of the value that the family
      keeps alongside the main one ("1929, from Bu Wati's story").

    Like media and events, a living person's facts are hidden from Viewers
    and public visitors.
    """

    FIELD_CHOICES = [
        ("name", "Name"),
        ("birth_date", "Birth date"),
        ("death_date", "Death date"),
        ("birth_place", "Birth place"),
        ("death_place", "Death place"),
        ("burial_place", "Burial place"),
        ("parents", "Parents"),
        ("other", "Other"),
    ]
    KIND_SOURCE = "source"
    KIND_ALTERNATIVE = "alternative"
    KIND_CHOICES = [(KIND_SOURCE, "Source"), (KIND_ALTERNATIVE, "Alternative version")]
    CONFIDENCE_CHOICES = [("sure", "Sure"), ("likely", "Likely"), ("unsure", "Unsure")]

    person = models.ForeignKey(Person, on_delete=models.CASCADE, related_name="facts")
    field = models.CharField(max_length=20, choices=FIELD_CHOICES)
    kind = models.CharField(max_length=12, choices=KIND_CHOICES, default=KIND_SOURCE)
    value = models.CharField(max_length=300, blank=True)  # alternatives only
    source = models.CharField(max_length=300, blank=True)
    confidence = models.CharField(max_length=8, choices=CONFIDENCE_CHOICES, default="likely")
    attachment = models.ImageField(upload_to="sources/", null=True, blank=True)
    size_bytes = models.PositiveBigIntegerField(default=0)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["field", "kind", "-created_at"]

    def __str__(self):
        return f"{self.get_kind_display()} for {self.person}.{self.field}"


def validate_heritage_file(f):
    content_type = getattr(f, "content_type", "") or ""
    if content_type and not (content_type.startswith("image/") or content_type.startswith("audio/")):
        raise ValidationError("Upload a photo or an audio recording.")
    if getattr(f, "size", 0) > HeritageItem.MAX_BYTES:
        raise ValidationError("Files can be up to 25 MB.")


class HeritageItem(models.Model):
    """Warisan keluarga tied to a person: a voice recording of an elder, a
    written story, a recipe, or an heirloom (keris, batik, old Qur'an).

    Like media, a living person's items are hidden from Viewers. Uploaded
    files count toward the tree's storage.
    """

    MAX_BYTES = 25 * 1024 * 1024
    KIND_CHOICES = [
        ("recording", "Voice recording"),
        ("story", "Story"),
        ("recipe", "Recipe"),
        ("heirloom", "Heirloom"),
    ]

    person = models.ForeignKey(Person, on_delete=models.CASCADE, related_name="heritage")
    kind = models.CharField(max_length=10, choices=KIND_CHOICES)
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    file = models.FileField(upload_to="heritage/", null=True, blank=True, validators=[validate_heritage_file])
    size_bytes = models.PositiveBigIntegerField(default=0)
    date = models.DateField(null=True, blank=True)  # recorded on / made in
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["kind", "-created_at"]

    def __str__(self):
        return f"{self.get_kind_display()}: {self.title}"


class Comment(models.Model):
    """A collaborative memory/story left on a Person by a tree member.

    Turns the notes field into a conversation — relatives can add anecdotes,
    corrections, and stories without overwriting each other.
    """

    person = models.ForeignKey(
        Person, on_delete=models.CASCADE, related_name="comments"
    )
    author = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Comment on {self.person} by {self.author}"


class ShareLink(models.Model):
    """A tokenized, read-only public link into a tree.

    ``root_person`` scopes the link to a single branch (that person plus their
    descendants and spouses, optionally ancestors); leaving it null shares the
    whole tree. Anonymous visitors see the same redaction a Viewer would.
    """

    tree = models.ForeignKey(
        Tree, on_delete=models.CASCADE, related_name="share_links"
    )
    token = models.CharField(max_length=32, unique=True, default=_share_token)
    root_person = models.ForeignKey(
        Person, on_delete=models.CASCADE, null=True, blank=True,
        related_name="share_links",
    )
    include_ancestors = models.BooleanField(default=False)
    # Visitors with an account may ask to join through this link.
    allow_join_requests = models.BooleanField(default=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        scope = f"branch of {self.root_person}" if self.root_person else "whole tree"
        return f"ShareLink({scope})"

    def allowed_person_ids(self):
        """The set of Person ids this link exposes."""
        if self.root_person_id:
            return self.root_person.branch_ids(
                include_ancestors=self.include_ancestors
            )
        return set(
            self.tree.people.filter(is_archived=False).values_list("id", flat=True)
        )
