"""How two people are related (spec-kinship §3.4, DECISIONS §11.15).

relate(g, me, other) says who `other` is to `me`: structure only, never words.
frontend/lib/kin-path.ts is the same algorithm; people/kinship/cases.json holds
this module's answers for every pair of the fixture families, and
lib/kin-path.test.mjs compares the two. Change both, then run
`python manage.py export_kin_cases`.
"""
from .graph import ADOPTED, RAISED

MAX_HOPS, MAX_MARRIAGES = 6, 2
HOP_RANK = {"U": 0, "D": 1, "S": 2}
GENDER = {"male": "M", "female": "F"}
HALF = {"half_paternal": "paternal", "half_maternal": "maternal", "half": "unknown"}
WITH_STATUS = ("S", "S S", "U1 S", "S D1")


def signature(hops):
    """"U2 D1 S": runs of equal hops; a marriage has no number."""
    runs = []
    for hop in hops:
        if runs and runs[-1][0] == hop and hop != "S":
            runs[-1][1] += 1
        else:
            runs.append([hop, 1])
    return " ".join(hop if hop == "S" else f"{hop}{n}" for hop, n in runs)


# Every key of an answer, with the value that says nothing.
BLANK = {
    "v": 2, "type": "none", "path": [], "hops": [], "signature": "", "up": 0, "down": 0, "gender": "",
    "side": None, "order": None, "line_order": None, "twin": False, "half": None, "one_parent_known": False,
    "adoptive": False, "step": None, "asuh": None, "spouse_status": None, "overlap_known": False,
    "before_birth": False, "double": False, "also": None,
}


def _kin(g, me, other, type_, path=(), hops=(), up=0, down=0):
    return {
        **BLANK,
        "type": type_,
        "path": list(path),
        "hops": list(hops),
        "signature": signature(hops),
        "up": up,
        "down": down,
        "gender": GENDER.get(g.nodes[other].gender, ""),
        "side": g.role(path[1]) if hops and hops[0] == "U" else None,
        "order": g.order_of(other, me),
    }


# --- Blood ---------------------------------------------------------------------

def _depths(g, start, around=None):
    """{ancestor: fewest generations up}, the start itself at 0. Nobody is
    reached through `around`."""
    depths, frontier, n = {start: 0}, [start], 0
    while frontier:
        n += 1
        above = []
        for pid in frontier:
            for p in g.parent_ids(pid):
                if p != around and p not in depths:
                    depths[p] = n
                    above.append(p)
        frontier = above
    return depths


def _climb(g, start, top, around=None):
    """The way up from `start` to `top`: on a shortest route, a birth parent
    before an adoptive one, then the father, then the lower id."""
    path, here = [start], start
    while here != top:
        steps = []
        for e in g.parents.get(here, ()):
            if e.kind != RAISED and e.parent != around:
                depths = _depths(g, e.parent, around)
                if top in depths:
                    steps.append(((depths[top], e.kind == ADOPTED, g.parent_key(e.parent)), e.parent))
        here = min(steps)[1]
        path.append(here)
    return path


def _edge_kind(g, parent, child):
    return next((e.kind for e in g.parents.get(child, ()) if e.parent == parent), None)


def _blood_kin(g, me, other, up, down, top, first=None, around=None):
    if up == 0:
        rise = [me]
    elif first is None:
        rise = _climb(g, me, top)
    else:
        rise = [me, *_climb(g, first, top)]
    path = rise + _climb(g, other, top, around)[-2::-1]
    kin = _kin(g, me, other, "blood", path, ["U"] * up + ["D"] * down, up, down)
    if up and down:
        kin["line_order"] = g.order_of(path[up + 1], path[up - 1])
    kin["adoptive"] = bool(
        (up and _edge_kind(g, path[1], me) == ADOPTED) or (down and _edge_kind(g, path[-2], other) == ADOPTED)
    )
    if (up, down) == (1, 1):
        class_ = g.sib_class(me, other)
        kin["twin"] = g.twins(me, other)
        kin["half"] = HALF.get(class_)
        kin["one_parent_known"] = class_ == "one_parent_known"
        kin["adoptive"] = class_ == "adoptive"
    return kin


def _blood(g, me, other):
    """(the closest blood relation, the next one with other numbers), or Nones.
    Each first step up from me is searched on its own, so a cousin who is also
    a half-sister shows both. When I am their ancestor, the other ways must not
    pass through me: those are the same relation told twice."""
    theirs = _depths(g, other)
    found = []  # (score, up, down, top, first parent, around)
    around = me if me in theirs else None
    if around is not None:
        down = theirs[me]
        found.append(((down, down, 0, me), 0, down, me, None, None))
        theirs = _depths(g, other, around)
    for first in g.parent_ids(me):
        best = None
        for top, depth in _depths(g, first).items():
            if top in theirs:
                up, down = depth + 1, theirs[top]
                score = (up + down, max(up, down), up, top)
                if best is None or score < best[0]:
                    best = (score, up, down, top, first, around)
        if best:
            found.append(best)
    if not found:
        return None, None
    found.sort(key=lambda f: (f[0], f[4] is not None and (_edge_kind(g, f[4], me) == ADOPTED, g.parent_key(f[4]))))
    _score, up, down, *_rest = found[0]
    kin = _blood_kin(g, me, other, *found[0][1:])
    kin["double"] = up >= 2 and down >= 2 and sum((f[1], f[2]) == (up, down) for f in found) > 1
    second = next((f for f in found[1:] if (f[1], f[2]) != (up, down)), None)
    return kin, _blood_kin(g, me, other, *second[1:]) if second else None


# --- Asuh ------------------------------------------------------------------------

def _asuh(g, me, other):
    mine, theirs = set(g.raisers(me)), set(g.raisers(other))
    if other in mine:
        role, path, hops = "parent", [me, other], ["RU"]
    elif me in theirs:
        role, path, hops = "child", [me, other], ["RD"]
    else:
        family, others = set(g.parent_ids(me)), set(g.parent_ids(other))
        shared = (mine & (others | theirs)) | (family & theirs)
        if not shared:
            return None
        q = min(shared)
        role, path = "sibling", [me, q, other]
        hops = ["RU" if q in mine else "U", "RD" if q in theirs else "D"]
    kin = _kin(g, me, other, "asuh", path, hops)
    kin["asuh"] = role
    return kin


# --- By marriage -------------------------------------------------------------------

def _steps(g, path, hops):
    """The next hops of a partial path: up, down, then across a marriage."""
    here = path[-1]
    before = path[-2] if len(path) > 1 else None
    for p in g.parent_ids(here):
        yield "U", p, 0
    for c in g.child_ids(here):
        # P2: a child my spouse and I share is blood, not a step-child.
        if not (hops and hops[-1] == "S" and before in g.parent_ids(c)):
            yield "D", c, 0
    for m in sorted(g.marriages.get(here, ()), key=lambda m: m.other(here)):
        # P1: my father's wife who is my mother is not a step-mother.
        if not (hops and hops[-1] == "U" and m.other(here) in g.parent_ids(before)):
            yield "S", m.other(here), int(g.status(m) != "ongoing")


def _affinal(g, me, other):
    level = {(me, 0): ((0, 0, 0, (me,)), ())}  # (person, marriages) -> (rank, hops)
    settled = set(level)
    for _ in range(MAX_HOPS):
        reached = {}
        for (_here, s), ((_s, first, ended, path), hops) in level.items():
            for hop, to, over in _steps(g, path, hops):
                marriages = s + (hop == "S")
                if to in path or marriages > MAX_MARRIAGES or (to, marriages) in settled:
                    continue
                rank = (marriages, first if hops else HOP_RANK[hop], ended + over, path + (to,))
                old = reached.get((to, marriages))
                if old is None or rank < old[0]:
                    reached[(to, marriages)] = (rank, hops + (hop,))
        hits = [hit for (to, _s), hit in reached.items() if to == other and not _is_blood(hit[1])]
        if hits:
            rank, hops = min(hits)
            return _affinal_kin(g, me, other, list(rank[3]), list(hops))
        settled |= set(reached)
        level = reached
    return None


def _is_blood(hops):
    """Only up, or only up and then down: the blood search has already answered."""
    return "S" not in hops and list(hops) == sorted(hops, reverse=True)


def _blood_segment(hops):
    """(start, up, down) of the longest run of ups then downs (the first on a tie)."""
    best = (0, 0, 0)
    i = 0
    while i < len(hops):
        j = i
        while j < len(hops) and hops[j] == "U":
            j += 1
        k = j
        while k < len(hops) and hops[k] == "D":
            k += 1
        if k - i > best[1] + best[2]:
            best = (i, j - i, k - j)
        i = max(k, i + 1)
    return best


def _affinal_kin(g, me, other, path, hops):
    at, up, down = _blood_segment(hops)
    kin = _kin(g, me, other, "affinal", path, hops, up, down)
    if up and down:
        top = at + up
        kin["line_order"] = g.order_of(path[top + 1], path[top - 1])
    marriages = [g.married(path[i], path[i + 1]) for i, hop in enumerate(hops) if hop == "S"]
    sign = kin["signature"]
    if sign in WITH_STATUS:
        kin["spouse_status"] = g.status(marriages[-1])
    if sign == "S S":
        m1, m2 = marriages
        dated = all(
            m.start != (None, None) and m.end == (None, None) and not m.end_reason for m in (m1, m2)
        )
        kin["overlap_known"] = dated and g.concurrent(m1, m2) is True
    elif sign == "U1 S":
        if g.overlaps(marriages[0], me):
            kin["step"] = "parent"
        else:
            kin["before_birth"] = True
    elif sign == "S D1" and g.overlaps(marriages[0], other):
        kin["step"] = "child"
    elif sign == "U1 S D1" and g.overlaps(marriages[0], me) and g.overlaps(marriages[0], other):
        kin["step"] = "sibling"
    return kin


# --- The answer ---------------------------------------------------------------------

def relate(g, me, other):
    if me == other:
        return _kin(g, me, other, "self", [me])
    blood, second = _blood(g, me, other)
    marriage = g.married(me, other)
    if marriage:
        kin = _kin(g, me, other, "spouse", [me, other], ["S"])
        kin["spouse_status"] = g.status(marriage)
        kin["also"] = blood
        return kin
    asuh = _asuh(g, me, other)
    by_marriage = _affinal(g, me, other)
    if blood:
        near = by_marriage and len(by_marriage["hops"]) <= blood["up"] + blood["down"]
        blood["also"] = second or asuh or (by_marriage if near else None)
        return blood
    if asuh:
        asuh["also"] = by_marriage
        return asuh
    return by_marriage or _kin(g, me, other, "none")
