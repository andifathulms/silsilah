"""One tree as one requester may see it, in memory (spec-kinship §3.1-§3.2).

TreeGraph.load runs two queries; from_rows builds the same graph from plain
dicts (tests and export_kin_cases use it without a database). Links go through
privacy.redact_edges first, so nothing built on this graph can show a link the
audience may not see.

Words used here and in family.py and relate.py:
- a parent edge has a kind: "bio", "adopted", "raised" (asuh), or None when it
  was redacted (read as "bio", reported as None);
- "family" parents are the bio and adopted ones: every blood walk uses them,
  raised edges never count as blood.
"""
from datetime import date, timedelta
from typing import NamedTuple, Optional

from django.utils import timezone

from people import privacy
from people.models import Person, Relationship

from .dates import bounds, certainly_before

BIO, ADOPTED, RAISED = "bio", "adopted", "raised"
KIND_RANK = {BIO: 0, None: 0, ADOPTED: 1, RAISED: 2}
ROLE = {"male": "father", "female": "mother"}
ROLE_RANK = {"father": 0, "mother": 1, "parent": 2}
OLDER, YOUNGER = "older", "younger"

PERSON_ROW = (
    "id", "name", "gender", "is_living", "birth_date", "birth_date_precision",
    "death_date", "death_date_precision", "birth_order", "twin_group", "is_placeholder",
)
EDGE_ROW = ("id", "type", "person_a", "person_b", *Relationship.DATA_FIELDS)


class Node(NamedTuple):
    id: int
    name: str
    gender: str
    is_living: bool
    birth: tuple  # (lo, hi), None = not known
    death: tuple
    birth_order: Optional[int]
    twin_group: Optional[int]
    is_placeholder: bool


class Edge(NamedTuple):
    rel_id: int
    parent: int
    child: int
    kind: Optional[str]


class Marriage(NamedTuple):
    rel_id: int
    a: int
    b: int
    start: tuple
    end: tuple
    end_reason: Optional[str]

    def other(self, pid):
        return self.b if pid == self.a else self.a


def _iso(value):
    return value.isoformat() if hasattr(value, "isoformat") else (value or None)


def _bounds(value, precision):
    return bounds(date.fromisoformat(value) if value else None, precision)


def _kind(edge):
    if edge["is_biological"] is None:
        return None
    if edge["is_biological"]:
        return BIO
    return RAISED if edge.get("nonbio_kind") == "raised" else ADOPTED


def overlap_life(start, end_hi, person):
    """The span [start, end_hi] may touch the person's life; unknown never excludes."""
    if end_hi and person.birth[0] and end_hi < person.birth[0]:
        return False
    return not (person.death[1] and start[0] and person.death[1] < start[0])


class TreeGraph:
    def __init__(self):
        self.nodes = {}  # id -> Node, non-archived people
        self.parents = {}  # child id -> [Edge], by parent id
        self.children = {}  # parent id -> [Edge], by child id
        self.marriages = {}  # person id -> [Marriage], by relationship id
        self.today = timezone.localdate()
        self._primary = {}

    @classmethod
    def load(cls, tree, audience, self_person_id=None):
        people = list(Person.objects.filter(tree=tree, is_archived=False).order_by("id").values(*PERSON_ROW))
        edges = list(Relationship.objects.filter(tree=tree).order_by("id").values(*EDGE_ROW))
        return cls.from_rows(people, edges, audience, self_person_id)

    @classmethod
    def from_rows(cls, people, edges, audience, self_person_id=None):
        g = cls()
        people = [{**p, "birth_date": _iso(p["birth_date"]), "death_date": _iso(p["death_date"])} for p in people]
        edges = [{**e, "start_date": _iso(e["start_date"]), "end_date": _iso(e["end_date"])} for e in edges]
        facts = {p["id"]: p for p in people}
        edges = privacy.redact_edges(edges, facts, audience, self_person_id)
        for p in people:
            hidden = audience != privacy.FULL and p["is_living"] and p["id"] != self_person_id
            g.nodes[p["id"]] = Node(
                p["id"], p["name"], p["gender"] or "", p["is_living"],
                (None, None) if hidden else _bounds(p["birth_date"], p["birth_date_precision"]),
                _bounds(p["death_date"], p["death_date_precision"]),
                p["birth_order"], p["twin_group"], p["is_placeholder"],
            )
        for e in sorted(edges, key=lambda e: e["id"]):
            a, b = e["person_a"], e["person_b"]
            if e["type"] == Relationship.TYPE_PARENT_CHILD:
                edge = Edge(e["id"], a, b, _kind(e))
                g.parents.setdefault(b, []).append(edge)
                g.children.setdefault(a, []).append(edge)
            else:
                m = Marriage(
                    e["id"], a, b,
                    _bounds(e["start_date"], e["start_date_precision"]),
                    _bounds(e["end_date"], e["end_date_precision"]),
                    e["end_reason"],
                )
                g.marriages.setdefault(a, []).append(m)
                g.marriages.setdefault(b, []).append(m)
        for rows in g.parents.values():
            rows.sort(key=lambda e: e.parent)
        for rows in g.children.values():
            rows.sort(key=lambda e: e.child)
        g._primary = privacy.primary(edges, facts)
        return g

    # --- Parents and children ------------------------------------------------

    def parent_ids(self, pid, *kinds):
        """Parent ids through edges of these kinds (none given: family parents)."""
        kinds = kinds or (BIO, None, ADOPTED)
        return [e.parent for e in self.parents.get(pid, ()) if e.kind in kinds]

    def child_ids(self, pid, *kinds):
        kinds = kinds or (BIO, None, ADOPTED)
        return [e.child for e in self.children.get(pid, ()) if e.kind in kinds]

    def bio_parents(self, pid):
        return set(self.parent_ids(pid, BIO, None))

    def raisers(self, pid):
        return self.parent_ids(pid, RAISED)

    def raised_children(self, pid):
        return self.child_ids(pid, RAISED)

    def primary(self, pid):
        """The one or two parents the child is drawn under (rule P), father first."""
        return sorted(self._primary.get(pid, []), key=self.parent_key)

    def role(self, pid):
        return ROLE.get(self.nodes[pid].gender, "parent")

    def parent_key(self, pid):
        return ROLE_RANK[self.role(pid)], pid

    def child_key(self, pid):
        n = self.nodes[pid]
        return (n.birth_order is None, n.birth_order or 0, n.birth[0] or date.max, pid)

    # --- Age ---------------------------------------------------------------

    def twins(self, a, b):
        if a == b or not self.bio_parents(a) or self.bio_parents(a) != self.bio_parents(b):
            return False
        x, y = self.nodes[a], self.nodes[b]
        if x.twin_group is not None and x.twin_group == y.twin_group:
            return True
        return x.birth[0] is not None and x.birth[0] == x.birth[1] and x.birth == y.birth

    def order_of(self, pid, ref):
        """Is `pid` older or younger than `ref`? None when it can't be said."""
        if pid == ref or self.twins(pid, ref):
            return None
        x, y = self.nodes[pid], self.nodes[ref]
        if x.birth_order and y.birth_order and x.birth_order != y.birth_order:
            if set(self.parent_ids(pid)) & set(self.parent_ids(ref)):
                return OLDER if x.birth_order < y.birth_order else YOUNGER
        if certainly_before(x.birth, y.birth):
            return OLDER
        if certainly_before(y.birth, x.birth):
            return YOUNGER
        return None

    # --- Marriages -----------------------------------------------------------

    def married(self, a, b):
        """The marriage of two people, or None (one link per pair)."""
        return next((m for m in self.marriages.get(a, ()) if m.other(a) == b), None)

    def status(self, m):
        if m.end_reason == "divorce":
            return "divorced"
        if m.end_reason == "death" or not (self.nodes[m.a].is_living and self.nodes[m.b].is_living):
            return "death"
        return "ended" if m.end != (None, None) else "ongoing"

    def death_of(self, m):
        """Who died first, when the marriage ended by a death and it can be said."""
        if self.status(m) != "death":
            return None
        a, b = self.nodes[m.a], self.nodes[m.b]
        dead = [n for n in (a, b) if not n.is_living]
        if len(dead) == 1:
            return dead[0].id
        if certainly_before(a.death, b.death):
            return a.id
        if certainly_before(b.death, a.death):
            return b.id
        return None

    def end_hi(self, m):
        """The latest day the marriage can have lasted; None = not known, or ongoing."""
        if self.status(m) == "ongoing":
            return None
        highs = [m.end[1], self.nodes[m.a].death[1], self.nodes[m.b].death[1]]
        return min((h for h in highs if h), default=None)

    def end_lo(self, m):
        if self.status(m) == "ongoing":
            return self.today
        lows = [m.end[0], self.nodes[m.a].death[0], self.nodes[m.b].death[0]]
        return min((low for low in lows if low), default=None)

    def overlaps(self, m, pid):
        return overlap_life(m.start, self.end_hi(m), self.nodes[pid])

    def could_include_birth(self, m, pid):
        born = self.nodes[pid].birth
        if born[1] and m.start[0] and born[1] < m.start[0]:
            return False
        end = self.end_hi(m)
        return not (end and born[0] and end + timedelta(days=300) < born[0])

    def concurrent(self, m1, m2):
        """True, False, or None when the dates can't tell."""
        if self.status(m1) == self.status(m2) == "ongoing":
            return True
        lo1, lo2 = self.end_lo(m1), self.end_lo(m2)
        if m1.start[1] and m2.start[1] and lo1 and lo2 and max(m1.start[1], m2.start[1]) < min(lo1, lo2):
            return True
        hi1, hi2 = self.end_hi(m1), self.end_hi(m2)
        if (hi1 and m2.start[0] and hi1 < m2.start[0]) or (hi2 and m1.start[0] and hi2 < m1.start[0]):
            return False
        return None

    def ordered_marriages(self, pid):
        """[(Marriage, order_basis)] of one person, in order."""
        rows = []
        for m in self.marriages.get(pid, ()):
            kids = [self.nodes[c] for c in set(self.child_ids(pid)) & set(self.child_ids(m.other(pid)))]
            births = [k.birth[0] for k in kids if k.birth[0]]
            orders = [k.birth_order for k in kids if k.birth_order]
            if m.start != (None, None):
                anchor, basis = m.start[0] or m.start[1], "start_date"
            elif births:
                anchor, basis = min(births), "children"
            else:
                anchor, basis = (date.max if self.status(m) == "ongoing" else date.min), "assumed"
            rows.append(((anchor, min(orders, default=999), m.rel_id), m, basis))
        rows.sort(key=lambda row: row[0])
        return [(m, basis) for _key, m, basis in rows]

    def spouses(self, pid):
        return [m.other(pid) for m, _basis in self.ordered_marriages(pid)]

    # --- Siblings --------------------------------------------------------------

    def sib_class(self, me, other):
        """spec-kinship §3.2: full, one_parent_known, half_paternal,
        half_maternal, half, adoptive, raised, step, or None."""
        if me == other:
            return None
        mine, theirs = self.bio_parents(me), self.bio_parents(other)
        shared = mine & theirs
        if len(shared) >= 2:
            return "full"
        if len(shared) == 1:
            if len(mine) < 2 or len(theirs) < 2:
                return "one_parent_known"
            return {"male": "half_paternal", "female": "half_maternal"}.get(
                self.nodes[next(iter(shared))].gender, "half"
            )
        family, others = set(self.parent_ids(me)), set(self.parent_ids(other))
        if family & others:
            return "adoptive"
        mine_all = family | set(self.raisers(me))
        if mine_all & (others | set(self.raisers(other))):
            return RAISED
        if any(self.step_link(me, other, p, s) for p in family for s in self.spouses(p) if s not in mine_all):
            return "step"
        return None

    def step_link(self, me, other, parent, spouse):
        """`other` is a child of my parent's spouse, and that marriage touched both our lives."""
        if spouse not in self.parent_ids(other):
            return False
        m = self.married(parent, spouse)
        return self.overlaps(m, me) and self.overlaps(m, other)

    def sibling_ids(self, me, step=True):
        """Everyone with a sib_class; `step=False` leaves the step-siblings out."""
        family = self.parent_ids(me)
        found = {c for p in family + self.raisers(me) for c in self.child_ids(p) + self.raised_children(p)}
        if step:
            found |= {c for p in family for s in self.spouses(p) for c in self.child_ids(s)}
        return [y for y in sorted(found) if self.sib_class(me, y) not in (None if step else "step", None)]
