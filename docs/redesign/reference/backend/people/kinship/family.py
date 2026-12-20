"""Everything the app says about one person's relatives (spec-kinship §3.3).

family(g, me) returns ids only: the app already has every person from
/graph/. Each relative is listed once, in the closest category; the other
categories they also belong to are named in "also".
"""
from datetime import date

from .dates import certainly_before
from .graph import KIND_RANK, OLDER, RAISED, YOUNGER

CLASS_RANK = {
    c: i for i, c in enumerate(
        ("full", "one_parent_known", "half_paternal", "half_maternal", "half", "adoptive", "raised", "step")
    )
}
SIDE_RANK = {"father": 0, "mother": 1, "parent": 2, "both": 3}
AGE_RANK = {OLDER: 0, None: 1, YOUNGER: 2}
PRECEDENCE = (
    "spouses", "parents", "children", "siblings", "step_parents", "step_children", "grandparents",
    "grandchildren", "piblings", "niblings", "cousins", "in_laws.parents", "in_laws.children",
    "in_laws.siblings", "in_laws.co_parents", "in_laws.co_siblings",
)


class _List:
    """Entries of one category in insertion order, one per person; `via` adds up."""

    def __init__(self):
        self.rows = {}

    def add(self, pid, via=None, **extra):
        row = self.rows.get(pid)
        if row is None:
            self.rows[pid] = {"id": pid, **({"via": [via]} if via is not None else {}), **extra}
            return True
        if via is not None and via not in row["via"]:
            row["via"].append(via)
        return False


def _parents(g, me):
    primary = g.primary(me)
    rows = sorted(
        g.parents.get(me, ()),
        key=lambda e: (e.parent not in primary, KIND_RANK[e.kind], g.parent_key(e.parent)),
    )
    return [{"id": e.parent, "rel": e.rel_id, "kind": e.kind, "role": g.role(e.parent)} for e in rows]


def _spouses(g, me):
    rows = g.ordered_marriages(me)
    out = []
    for n, (m, basis) in enumerate(rows, start=1):
        others = [g.concurrent(m, other) for other, _ in rows if other is not m]
        out.append({
            "id": m.other(me), "rel": m.rel_id, "order": n, "order_basis": basis,
            "status": g.status(m), "death_of": g.death_of(m),
            "concurrent": True if True in others else None if None in others else False,
        })
    return out


def _children(g, me):
    groups = {}
    for e in g.children.get(me, ()):
        if e.kind == RAISED:
            key = (None, RAISED)
        else:
            alike = [
                p.parent for p in g.parents[e.child]
                if p.parent != me and KIND_RANK[p.kind] == KIND_RANK[e.kind]
            ]
            key = (min(alike) if alike else None, "")
        groups.setdefault(key, []).append(e)
    for rows in groups.values():
        rows.sort(key=lambda e: g.child_key(e.child))
    place = {s: n for n, s in enumerate(g.spouses(me))}

    def group_key(item):
        (other, kind), rows = item
        if kind == RAISED:
            return 3, 0, date.max, 0
        if other is None:
            return 2, 0, date.max, 0
        if other in place:
            return 0, place[other], date.max, other
        return 1, 0, min((g.nodes[e.child].birth[0] or date.max for e in rows)), other

    out = []
    for (other, kind), rows in sorted(groups.items(), key=group_key):
        m = g.married(me, other) if other else None
        ids = [e.child for e in rows]
        out.append({
            "other_parent": other,
            "marriage": m.rel_id if m else None,
            "kind": kind or rows[0].kind,
            "items": [
                {"id": e.child, "rel": e.rel_id, "kind": e.kind, "twin": any(g.twins(e.child, c) for c in ids)}
                for e in rows
            ],
        })
    return out


def _siblings(g, me):
    mine = set(g.parent_ids(me)) | set(g.raisers(me))
    rows = []
    for y in g.sibling_ids(me):
        order = g.order_of(y, me)
        rows.append((
            (CLASS_RANK[g.sib_class(me, y)], AGE_RANK[order], g.nodes[y].birth[0] or date.max,
             g.nodes[y].birth_order or 999, y),
            {
                "id": y, "class": g.sib_class(me, y),
                "shared": sorted(mine & (set(g.parent_ids(y)) | set(g.raisers(y))), key=g.parent_key),
                "order": order, "twin": g.twins(me, y),
            },
        ))
    return [row for _key, row in sorted(rows, key=lambda r: r[0])]


def _position(g, me):
    primary = g.primary(me)
    if not primary:
        return None
    scope = min(primary, key=lambda p: (-len(g.child_ids(p)), g.parent_key(p)))
    kids = g.child_ids(scope)
    if me not in kids:  # raised only: no place among the raisers' own children
        return None
    numbers = [g.nodes[k].birth_order for k in kids if g.nodes[k].birth_order]
    of = max([len(kids), *numbers])
    mine = g.nodes[me].birth_order
    if mine and mine <= of:
        return {"n": mine, "of": of, "scope": scope, "basis": "birth_order"}
    ranked = sorted(kids, key=lambda k: (g.nodes[k].birth[0] or date.max, k))
    known = all(g.nodes[k].birth != (None, None) for k in kids) and all(
        certainly_before(g.nodes[x].birth, g.nodes[y].birth) or g.twins(x, y)
        for i, x in enumerate(ranked) for y in ranked[i + 1:]
    )
    return {"n": ranked.index(me) + 1 if known else None, "of": of, "scope": scope, "basis": "birth_date"}


def _suggestions(g, me):
    """The one spouse of an only known birth parent who may be the other one."""
    bio = g.bio_parents(me)
    everyone = {e.parent for e in g.parents.get(me, ())}
    if len(bio) != 1 or len(g.parent_ids(me)) != 1:
        return []
    (parent,) = bio
    fits = [m for m in g.marriages.get(parent, ()) if g.could_include_birth(m, me)]
    if len(fits) != 1:
        return []
    other = fits[0].other(parent)
    gender = g.nodes[parent].gender
    if other in everyone or (gender and gender == g.nodes[other].gender):
        return []
    return [{"parent": parent, "suggested": other, "marriage": fits[0].rel_id}]


def family(g, me):
    parents = _parents(g, me)
    family_parents = sorted(g.parent_ids(me), key=g.parent_key)
    all_parents = {row["id"] for row in parents}
    own_children = sorted(g.child_ids(me), key=g.child_key)
    spouses = _spouses(g, me)
    spouse_ids = [row["id"] for row in spouses]
    children = _children(g, me)
    siblings = _siblings(g, me)
    blood_siblings = [row["id"] for row in siblings if row["class"] != "step"]

    lists = {key: _List() for key in PRECEDENCE}

    for p in family_parents:
        for s in g.spouses(p):
            m = g.married(p, s)
            if s not in all_parents and g.overlaps(m, me):
                lists["step_parents"].add(s, p, marriage=m.rel_id, status=g.status(m))
    for s in spouse_ids:
        m = g.married(me, s)
        for c in sorted(g.child_ids(s), key=g.child_key):
            if c not in own_children and c not in g.raised_children(me) and g.overlaps(m, c):
                lists["step_children"].add(c, s, marriage=m.rel_id)

    grandparents = lists["grandparents"]
    for p in family_parents:
        for e in sorted(g.parents.get(p, ()), key=lambda e: g.parent_key(e.parent)):
            if e.kind != RAISED and not grandparents.add(e.parent, p, side=g.role(p), kind=e.kind):
                grandparents.rows[e.parent]["side"] = "both"
    for c in own_children:
        for grandchild in sorted(g.child_ids(c), key=g.child_key):
            lists["grandchildren"].add(grandchild, c)

    # Aunts and uncles by blood, their current or late spouses, and the cousins.
    piblings, cousins, sides = lists["piblings"], lists["cousins"], {}
    by_blood = []
    for p in family_parents:
        near = [(AGE_RANK[g.order_of(q, p)], g.nodes[q].birth[0] or date.max, q) for q in g.sibling_ids(p, step=False)]
        for _age, _born, q in sorted(near):
            if q not in all_parents:
                by_blood.append((p, q))
                piblings.add(q, p, side=g.role(p), order=g.order_of(q, p), by_marriage=False, through=None)
    for p, q in by_blood:
        for s in g.spouses(q):
            if s not in all_parents and s not in piblings.rows and g.status(g.married(q, s)) in ("ongoing", "death"):
                piblings.add(s, p, side=g.role(p), order=g.order_of(q, p), by_marriage=True, through=q)
        for c in sorted(g.child_ids(q), key=g.child_key):
            if c == me:
                continue
            sides.setdefault(c, set()).add(p)
            cousins.add(c, q, side=g.role(p), double=False)
    for c, through in sides.items():
        cousins.rows[c]["double"] = len(through) > 1
    ordered = sorted(
        piblings.rows.values(), key=lambda r: (SIDE_RANK[r["side"]], r["by_marriage"], AGE_RANK[r["order"]])
    )
    piblings.rows = {row["id"]: row for row in ordered}

    for y in blood_siblings:
        for c in sorted(g.child_ids(y), key=g.child_key):
            lists["niblings"].add(c, y, by_marriage=False)
    for s in spouse_ids:
        for z in g.sibling_ids(s, step=False):
            for c in sorted(g.child_ids(z), key=g.child_key):
                if c not in own_children:
                    lists["niblings"].add(c, z, by_marriage=True)

    for s in spouse_ids:
        for row in _parents(g, s):
            if row["kind"] != RAISED:
                lists["in_laws.parents"].add(row["id"], s)
        for z in sorted(g.sibling_ids(s, step=False), key=g.child_key):
            lists["in_laws.siblings"].add(z, s, path="spouse_sibling", order=g.order_of(z, s))
            for other in g.spouses(z):
                if other != me:
                    lists["in_laws.co_siblings"].add(other, s)
    for y in blood_siblings:
        for s in g.spouses(y):
            lists["in_laws.siblings"].add(s, y, path="sibling_spouse", order=g.order_of(y, me))
    for c in own_children:
        for z in g.spouses(c):
            lists["in_laws.children"].add(z, c)
            for p in sorted(g.parent_ids(z), key=g.parent_key):
                if p != me and p not in spouse_ids:
                    lists["in_laws.co_parents"].add(p, c)

    listed = {
        "spouses": spouse_ids,
        "parents": [row["id"] for row in parents],
        "children": [item["id"] for group in children for item in group["items"]],
        "siblings": [row["id"] for row in siblings],
    }
    first, also = {}, {}
    for key in PRECEDENCE:
        for pid in dict.fromkeys(listed.get(key, lists[key].rows)):
            if pid == me:
                continue
            if pid not in first:
                first[pid] = key
            else:
                also.setdefault(str(pid), []).append(key)

    def once(key):
        return [row for pid, row in lists[key].rows.items() if first.get(pid) == key]

    return {
        "person": me,
        "primary_parents": g.primary(me),
        "parents": parents,
        "step_parents": once("step_parents"),
        "spouses": spouses,
        "children": children,
        "step_children": once("step_children"),
        "siblings": [row for row in siblings if first[row["id"]] == "siblings"],
        "grandparents": once("grandparents"),
        "grandchildren": once("grandchildren"),
        "piblings": once("piblings"),
        "niblings": once("niblings"),
        "cousins": once("cousins"),
        "in_laws": {key.split(".")[1]: once(key) for key in PRECEDENCE if key.startswith("in_laws.")},
        "position": _position(g, me),
        "twins": sorted((row["id"] for row in siblings if row["twin"]), key=g.child_key),
        "suggestions": {"co_parents": _suggestions(g, me)},
        "also": also,
    }
