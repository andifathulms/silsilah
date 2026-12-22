"""Who sees what of family links (spec-kinship §4 as amended by DECISIONS
§11.13), and the ranks the tree engine needs, computed before redaction.

Audiences:
- FULL: the owner and editors (whatever the plan), and a superadmin's full view;
- VIEWER: a Pembaca, and staff in a support session;
- PUBLIC: anonymous visitors (share links, trees with is_public_link_enabled).
VIEWER and PUBLIC follow one rule set (§11.13); VIEWER adds only R6 (the
Pembaca's own person keeps their own links).

Everything below except audience_for and self_person_id is pure: `edges` is a
list of RelationshipSerializer dicts and `people` is person_facts() of the
tree's non-archived people. Edges with an end outside `people` (archived
people) are left out for every audience.

The ordering helpers port the reference engine
(docs/redesign/reference/engine/tree-layout.ts): primary() is choosePrimary
(rule P), sibling_ranks() is birthSort + twinGroups (rule B) with no earlier
siblings, and marriage_ranks() is the union order key + unionsInOrder (rule M,
lead A9) without server ranks. Plan phase 01 copies this file byte for byte
to backend/people/privacy.py.
"""
from functools import cmp_to_key

from trees.models import TreeMembership

from .models import Person, Relationship

FULL, VIEWER, PUBLIC = "full", "viewer", "public"
PC, SP = Relationship.TYPE_PARENT_CHILD, Relationship.TYPE_SPOUSE

# Fail closed: a link field added to Relationship.DATA_FIELDS later is hidden
# from redacted audiences without touching this file.
SPOUSE_HIDDEN = [f for f in Relationship.DATA_FIELDS if f not in ("is_biological", "nonbio_kind")]
PARENT_HIDDEN = [f for f in Relationship.DATA_FIELDS if f != "end_reason"]


# --- Audiences ---------------------------------------------------------------

def audience_for(tree, user):
    """FULL for the owner and editors (the same rule as PersonSerializer,
    whatever the plan), VIEWER for a Pembaca, PUBLIC for everyone else."""
    role = tree.role_for(user)
    if role in (TreeMembership.ROLE_OWNER, TreeMembership.ROLE_EDITOR):
        return FULL
    if role == TreeMembership.ROLE_VIEWER:
        return VIEWER
    return PUBLIC


def self_person_id(tree, user):
    """The requester's own (claimed, non-archived) person in this tree, or None."""
    if not getattr(user, "is_authenticated", False):
        return None
    return (
        Person.objects.filter(tree=tree, claimed_by=user, is_archived=False)
        .values_list("id", flat=True)
        .first()
    )


def _iso(value):
    if value is None or value == "":
        return None
    return value.isoformat() if hasattr(value, "isoformat") else str(value)


def person_facts(persons):
    """{id: facts} for loaded Person rows: what the rules and ranks read."""
    return {
        p.id: {
            "is_living": p.is_living,
            "gender": p.gender,
            "birth_date": _iso(p.birth_date),
            "birth_date_precision": p.birth_date_precision,
            "birth_order": p.birth_order,
            "twin_group": p.twin_group,
        }
        for p in persons
    }


# --- The graph as the engine reads it ----------------------------------------

def _pair(a, b):
    return (a, b) if a < b else (b, a)


def _ended(edge):
    return bool(edge.get("end_date")) or (edge.get("end_reason") or "") != ""


def _graph(edges, people):
    """parents and children (sorted ids), non-biological (parent, child) pairs,
    and the spouse rows of each pair (id order)."""
    parents, children, nonbio, rows, raised = {}, {}, set(), {}, set()
    for e in sorted(edges, key=lambda e: e["id"]):
        a, b = e["person_a"], e["person_b"]
        if a == b or a not in people or b not in people:
            continue
        if e["type"] == PC:
            if e.get("is_biological") is False:
                nonbio.add((a, b))
                if e.get("nonbio_kind") == "raised":
                    raised.add((a, b))
            parents.setdefault(b, []).append(a)
            children.setdefault(a, []).append(b)
        elif e["type"] == SP:
            rows.setdefault(_pair(a, b), []).append(e)
    for child, ids in parents.items():
        # Raising parents count only when nobody else is recorded (L10 item 3).
        parents[child] = sorted([p for p in ids if (p, child) not in raised] or ids)
    for ids in children.values():
        ids.sort()
    return parents, children, nonbio, rows


def _marriage(rows):
    """One marriage from the spouse rows of a pair (engine readGraph, lead
    A10): numbered from the first wedding; the latest row says how it ended."""

    def is_open(r):
        return 0 if _ended(r) else 1

    last = rows[0]
    for r in rows:
        start, last_start = r.get("start_date") or "", last.get("start_date") or ""
        if is_open(r) > is_open(last) or (
            is_open(r) == is_open(last) and (start > last_start or (start == last_start and r["id"] > last["id"]))
        ):
            last = r
    starts = sorted(r["start_date"] for r in rows if r.get("start_date"))
    return {
        "rel_id": rows[0]["id"],
        "rel_ids": [r["id"] for r in rows],
        "start": starts[0] if starts else None,
        "end": last.get("end_date"),
        "reason": last.get("end_reason") or "",
    }


def _primary(child, ps, nonbio, rows, children, people):
    adoptive = [p for p in ps if (p, child) in nonbio]
    bio = [p for p in ps if (p, child) not in nonbio]
    if adoptive:
        cand = adoptive + [b for b in bio if any(_pair(a, b) in rows for a in adoptive)]
    else:
        cand = bio
    if len(cand) <= 2:
        return sorted(cand)
    best = None
    for i in range(len(cand)):
        for j in range(i + 1, len(cand)):
            pair_rows = rows.get(_pair(cand[i], cand[j]))
            if not pair_rows:
                continue
            m = _marriage(pair_rows)
            theirs = set(children.get(cand[j], []))
            shared = sum(1 for k in children.get(cand[i], []) if k in theirs)
            start = m["start"] or "~"
            if best is None or shared > best[1] or (
                shared == best[1] and (start < best[2] or (start == best[2] and m["rel_id"] < best[3]))
            ):
                best = ([cand[i], cand[j]], shared, start, m["rel_id"])
    if best is not None:
        return sorted(best[0])
    man = next((p for p in cand if people[p]["gender"] == "male"), None)
    woman = next((p for p in cand if people[p]["gender"] == "female"), None)
    if man is not None and woman is not None:
        return sorted([man, woman])
    return cand[:2]


def primary(edges, people):
    """Rule P (spec-structures L10/L11; engine choosePrimary): child id -> the
    one or two parent ids the child is drawn from. Adoptive parents, plus a
    birth parent married to one of them; else the birth parents; with more
    than two candidates the married pair with the most shared children (tie:
    the earliest wedding, then the lower relationship id), else a man and a
    woman, else the first two."""
    parents, children, nonbio, rows = _graph(edges, people)
    return {c: _primary(c, ps, nonbio, rows, children, people) for c, ps in parents.items()}


# --- Sibling ranks (rule B) --------------------------------------------------

def _exact(p):
    return bool(p["birth_date"]) and p["birth_date_precision"] in (None, "", "exact")


def _date_key(p):
    """Within one year: exact dates first (by day), then year-only, then
    about/before/after; no date last."""
    d = p["birth_date"]
    if not d:
        return "~"
    pr = p["birth_date_precision"] or "exact"
    if pr == "exact":
        return f"{d[:4]}|0|{d[5:]}"
    return f"{d[:4]}|{1 if pr == 'year' else 2}|{pr}"


def _twins(ids, people):
    """Twin sets among one family's children (L16): the same birth_order or
    the same exact birth date; an equal birth_order with two different exact
    dates is a data slip, not twins (n19). Returns {id: smallest id of its set}."""
    parent = {k: k for k in ids}

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x

    first = {}
    for k in ids:
        p = people[k]
        keys = [
            f"o{p['birth_order']}" if p["birth_order"] is not None else "",
            f"d{p['birth_date']}" if _exact(p) else "",
            f"t{p['twin_group']}" if p.get("twin_group") is not None else "",
        ]
        for key in keys:
            if not key:
                continue
            f = first.get(key)
            if f is None:
                first[key] = k
                continue
            o = people[f]
            if key[0] == "o" and _exact(p) and _exact(o) and p["birth_date"] != o["birth_date"]:
                continue
            parent[find(k)] = find(f)
    groups = {}
    for k in ids:
        groups.setdefault(find(k), []).append(k)
    out = {}
    for group in groups.values():
        if len(group) > 1:
            for k in group:
                out[k] = min(group)
    return out


def _birth_sort(ids, twin_of, people):
    """Engine birthSort without ranks and with no earlier siblings: birth_order
    is a slot ("anak ke-N" takes the Nth place); the others fill the free
    slots by birth date, then id; a twin set moves as one unit."""

    def by_date(x, y):
        dx, dy = _date_key(people[x]), _date_key(people[y])
        if dx != dy:
            return -1 if dx < dy else 1
        return x - y

    def in_unit(x, y):
        ox, oy = people[x]["birth_order"], people[y]["birth_order"]
        if ox is not None and oy is not None and ox != oy:
            return ox - oy
        return by_date(x, y)

    units = {}
    for pid in ids:
        units.setdefault(twin_of.get(pid, pid), []).append(pid)
    all_units = []
    for members in units.values():
        members.sort(key=cmp_to_key(in_unit))
        orders = [people[m]["birth_order"] for m in members if people[m]["birth_order"] is not None]
        all_units.append({"ids": members, "order": min(orders) if orders else None, "head": members[0]})
    numbered = sorted(
        (u for u in all_units if u["order"] is not None),
        key=cmp_to_key(lambda x, y: (x["order"] - y["order"]) or by_date(x["head"], y["head"])),
    )
    rest = sorted((u for u in all_units if u["order"] is None), key=cmp_to_key(lambda x, y: by_date(x["head"], y["head"])))
    out, i, j = [], 0, 0
    while i < len(numbered) or j < len(rest):
        slot = len(out)
        if i < len(numbered) and (j >= len(rest) or numbered[i]["order"] - 1 <= slot):
            out.extend(numbered[i]["ids"])
            i += 1
        else:
            out.extend(rest[j]["ids"])
            j += 1
    return out


def sibling_ranks(edges, people):
    """person id -> 1-based place among the children of the same primary
    parent set, in rule B order. People without parents have no entry."""
    groups = {}
    for child, pair in sorted(primary(edges, people).items()):
        groups.setdefault(tuple(pair), []).append(child)
    ranks = {}
    for kids in groups.values():
        for n, pid in enumerate(_birth_sort(kids, _twins(kids, people), people), start=1):
            ranks[pid] = n
    return ranks


# --- Marriage ranks (rule M) -------------------------------------------------

def _a9(unions):
    """Lead A9: an ended marriage with no start date and no children that
    sorts after the person's first ongoing marriage moves to just before it."""
    ongoing = next((i for i, u in enumerate(unions) if not u["ended"]), -1)
    if ongoing < 0:
        return unions
    late = [u for i, u in enumerate(unions) if i > ongoing and u["ended_only"]]
    if not late:
        return unions
    moved = {id(u) for u in late}
    rest = [u for u in unions if id(u) not in moved]
    at = next(i for i, u in enumerate(rest) if u is unions[ongoing])
    return rest[:at] + late + rest[at:]


def marriage_ranks(edges, people):
    """spouse relationship id -> {person id: n}: the 1-based place of the
    marriage among each partner's marriages. Order key: the first wedding;
    else the eldest child's birth (an ended marriage without a wedding date
    that has children: the earlier of that birth and the end date, §12.6);
    else, for an ended childless one, the end date; ties by relationship id;
    then lead A9. Every row of a pair gets the pair's rank."""
    parents, children, nonbio, rows = _graph(edges, people)
    kids_of = {}
    for child, ps in parents.items():
        pair = _primary(child, ps, nonbio, rows, children, people)
        if len(pair) == 2:
            kids_of.setdefault(tuple(pair), []).append(child)
    unions = []
    for key, pair_rows in rows.items():
        m = _marriage(pair_rows)
        kids = kids_of.get(key, [])
        births = [people[k]["birth_date"] for k in kids if people[k]["birth_date"]]
        first = min(births) if births else None
        ended = bool(m["end"]) or m["reason"] in ("divorce", "death")
        end = m["end"] if ended else None
        ended_only = ended and not m["start"] and not kids
        if m["start"]:
            order = m["start"]
        elif end and kids:
            order = first if first is not None and first < end else end
        elif first is not None:
            order = first
        else:
            order = (m["end"] or "~") if ended_only else "~"
        unions.append({"pair": key, "m": m, "order": order, "ended": ended, "ended_only": ended_only})
    unions.sort(key=lambda u: (u["order"], u["m"]["rel_id"]))
    by_person = {}
    for u in unions:
        for pid in u["pair"]:
            by_person.setdefault(pid, []).append(u)
    place = {}
    for pid, theirs in by_person.items():
        for n, u in enumerate(_a9(theirs), start=1):
            place[(u["m"]["rel_id"], pid)] = n
    out = {}
    for u in unions:
        rank = {pid: place[(u["m"]["rel_id"], pid)] for pid in u["pair"]}
        for rid in u["m"]["rel_ids"]:
            out[rid] = dict(rank)
    return out


# --- Redaction -----------------------------------------------------------------

def _shown(edges, people):
    return [e for e in edges if e["person_a"] in people and e["person_b"] in people]


def _omitted(edge, people, audience, self_id):
    """R2: an ended marriage between two living people is left out for
    redacted audiences (not for the Pembaca's own marriages, R6)."""
    a, b = edge["person_a"], edge["person_b"]
    if audience == VIEWER and self_id is not None and self_id in (a, b):
        return False
    return people[a]["is_living"] and people[b]["is_living"] and _ended(edge)


def redact_edges(edges, people, audience, self_id=None):
    """The links an audience may see (spec-kinship §4.2 with the Public column
    for VIEWER too, DECISIONS §11.13). Returns new dicts; FULL gets them
    unchanged. R1 + R3: a marriage touching a living person loses its dates,
    precisions and end_reason. R2: see _omitted. R4: a living child keeps only
    the edges from primary() (computed on these unredacted edges), with
    is_biological, nonbio_kind, dates and precisions nulled. R5: a non-living
    child's edges are unchanged. R6 (VIEWER): the requester's own parent edges
    and marriages are unchanged. Every changed edge carries "_redacted": True."""
    shown = _shown(edges, people)
    if audience == FULL:
        return [dict(e) for e in shown]
    me = self_id if audience == VIEWER else None
    keep = primary(shown, people)
    out = []
    for e in shown:
        a, b = e["person_a"], e["person_b"]
        r = dict(e)
        if e["type"] == SP:
            if me is not None and me in (a, b):
                out.append(r)
                continue
            if not (people[a]["is_living"] or people[b]["is_living"]):
                out.append(r)
                continue
            if _omitted(e, people, audience, me):
                continue
            for f in SPOUSE_HIDDEN:
                r[f] = None
            r["_redacted"] = True
        else:
            if b == me or not people[b]["is_living"]:
                out.append(r)
                continue
            if a not in keep.get(b, []):
                continue
            for f in PARENT_HIDDEN:
                r[f] = None
            r["_redacted"] = True
        out.append(r)
    return out


def omitted_marriages(edges, people, audience, self_id=None):
    """The `coparents` entries: one {person_a, person_b, marriage_rank} per
    marriage R2 left out (no dates, no reason), so the engine still orders
    that union in its place. [] for FULL."""
    if audience == FULL:
        return []
    shown = _shown(edges, people)
    ranks = marriage_ranks(shown, people)
    out, seen = [], set()
    for e in sorted(shown, key=lambda e: e["id"]):
        if e["type"] != SP or not _omitted(e, people, audience, self_id):
            continue
        key = _pair(e["person_a"], e["person_b"])
        if key in seen:
            continue
        seen.add(key)
        out.append({"person_a": e["person_a"], "person_b": e["person_b"], "marriage_rank": ranks[e["id"]]})
    return out


def ranked_view(edges, people, audience, self_id=None, keep_ids=None):
    """(relationships, coparents, sibling ranks) as one audience sees them:
    ranks on the unredacted edges first, then redact_edges and
    omitted_marriages, then (share links) only what lies inside `keep_ids`.
    Each spouse edge gets "marriage_rank" for every audience."""
    shown = _shown(edges, people)
    marriage = marriage_ranks(shown, people)
    siblings = sibling_ranks(shown, people)
    rels = redact_edges(shown, people, audience, self_id)
    coparents = omitted_marriages(shown, people, audience, self_id)
    if keep_ids is not None:
        rels = [e for e in rels if e["person_a"] in keep_ids and e["person_b"] in keep_ids]
        coparents = [c for c in coparents if c["person_a"] in keep_ids and c["person_b"] in keep_ids]
    for e in rels:
        if e["type"] == SP:
            e["marriage_rank"] = marriage[e["id"]]
    return rels, coparents, siblings
