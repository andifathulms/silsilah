"""Generated fictional families for the QA seed (seed_demo).

A port of `bigFamily` in docs/redesign/reference/engine/harness/fam.mjs: the same seed gives the same people, dates
and links, so "Keluarga besar (contoh)" is the 600-person fixture of the canvas and of the engine tests. Everything
here is made up; nothing comes from a real family.
"""

_M = 0xFFFFFFFF

MEN = ["Slamet", "Karta", "Wira", "Joyo", "Harjo", "Seno", "Marto", "Pranoto", "Suryo", "Broto", "Tirto", "Kusumo",
       "Dirjo", "Hadi", "Bagus", "Yoga", "Galih", "Panji", "Raka", "Satrio", "Teguh", "Wahyu", "Arif"]
WOMEN = ["Sekar", "Laras", "Ratna", "Wulan", "Ayu", "Kinanti", "Melati", "Puspa", "Rukmini", "Sriyati", "Tuminah",
         "Wagiyem", "Yuliati", "Anjani", "Cempaka", "Dahlia", "Endah", "Hartini", "Intan", "Jamilah", "Kartini",
         "Lestari", "Murni"]


def _rng(seed):
    """mulberry32, bit for bit as the JavaScript harness."""
    state = [seed & _M]

    def imul(a, b):
        return (a * b) & _M

    def rand():
        state[0] = (state[0] + 0x6D2B79F5) & _M
        s = state[0]
        t = imul(s ^ (s >> 15), 1 | s)
        t = ((t + imul(t ^ (t >> 7), 61 | t)) & _M) ^ t
        return ((t ^ (t >> 14)) & _M) / 4294967296

    return rand


class Family:
    def __init__(self):
        self.people, self.links = [], []

    @property
    def next_id(self):
        return len(self.people) + 1

    def person(self, name, gender, born, died=None):
        self.people.append({"id": self.next_id, "name": name, "gender": gender, "birth_date": born,
                            "death_date": died, "is_living": died is None})
        return len(self.people)

    def marry(self, a, b, start=None):
        self.links.append({"type": "spouse", "person_a": a, "person_b": b, "start_date": start, "is_biological": True})

    def parent(self, parent, child, biological=True):
        self.links.append({"type": "parent_child", "person_a": parent, "person_b": child, "start_date": None,
                           "is_biological": biological})


def big_family(target=600, seed=7, max_gen=7, *, first_year=1905, founders=("Leluhur", "Nyai Leluhur"), surname=None,
               gone_before=None):
    """About `target` people over at most `max_gen` + 1 generations.

    `surname` None names everyone "Putra g.id" / "Putri g.id" (the canvas fixture); otherwise first names from the
    lists above plus the surname for the men and women born into the family. `gone_before`: people born before that
    year count as deceased at 70.
    """
    R, f = _rng(seed), Family()
    year0 = first_year

    def name(g, gender, born_in=False):
        R()  # the harness draws a first name here; keep its sequence
        n = f.next_id
        if surname is None:
            return f"{'Putra' if gender == 'male' else 'Putri'} {g}.{n}"
        pool = MEN if gender == "male" else WOMEN
        first = pool[n % len(pool)]
        return f"{first} {surname}" if born_in else f"{first} {pool[(n // len(pool) + n + 7) % len(pool)]}"

    def other(gender):
        return "female" if gender == "male" else "male"

    h = f.person(founders[0], "male", f"{year0 - 25}-01-01", f"{year0 + 45}-01-01")
    w = f.person(founders[1], "female", f"{year0 - 20}-01-01", f"{year0 + 50}-01-01")
    f.marry(h, w, f"{year0}-01-01")
    frontier = [(h, w, 0)]
    while frontier and len(f.people) < target:
        following = []
        for a, b, g in frontier:
            if g >= max_gen or len(f.people) >= target:
                continue
            kids = 3 + int(R() * 4) if g < 2 else int(R() * 5)
            year = year0 + (g + 1) * 25
            for i in range(kids):
                if len(f.people) >= target:
                    break
                gender = "male" if R() < 0.5 else "female"
                parents = [a, b] if b is not None and R() > 0.03 else [a]
                adopted = R() < 0.02
                kid_name = name(g + 1, gender, born_in=True)
                born = f"{year + i * 2}-0{1 + i % 9}-01"
                kid = f.person(kid_name, gender, born, f"{year + i * 2}-06-01" if R() < 0.04 else None)
                for p in parents:
                    f.parent(p, kid, not adopted)
                if R() < 0.85:
                    sp = f.person(name(g + 1, other(gender)), other(gender), f"{year + i * 2 - 1}-01-01")
                    f.marry(kid, sp, f"{year + 22 + i}-01-01")
                    if R() < 0.12:
                        pa = f.person(name(g, "male"), "male", f"{year - 25}-01-01")
                        pb = f.person(name(g, "female"), "female", f"{year - 23}-01-01")
                        f.marry(pa, pb)
                        f.parent(pa, sp)
                        f.parent(pb, sp)
                        mark = len(f.people)
                        R()  # its name
                        sib_gender = "male" if R() < 0.5 else "female"
                        sib = f.person("", sib_gender, f"{year + 3}-01-01")
                        f.people[mark]["name"] = _sibling_name(g + 1, sib, sib_gender, surname)
                        f.parent(pa, sib)
                        f.parent(pb, sib)
                    following.append((kid, sp, g + 1))
                    if R() < 0.06:
                        sp2 = f.person(name(g + 1, other(gender)), other(gender), f"{year + i * 2 + 5}-01-01")
                        f.marry(kid, sp2, f"{year + 40 + i}-01-01")
                        following.append((kid, sp2, g + 1))
                        if gender == "male" and g < 3 and R() < 0.3:
                            sp3 = f.person(name(g + 1, "female"), "female", f"{year + i * 2 + 9}-01-01")
                            f.marry(kid, sp3, f"{year + 45 + i}-01-01")
                            following.append((kid, sp3, g + 1))
                elif R() < 0.3:
                    following.append((kid, None, g + 1))
        frontier = following
    if gone_before:
        for p in f.people:
            born = int(p["birth_date"][:4])
            if p["is_living"] and born < gone_before:
                p.update(is_living=False, death_date=f"{born + 70}-01-01")
    return f


def _sibling_name(g, n, gender, surname):
    if surname is None:
        return f"{'Putra' if gender == 'male' else 'Putri'} {g}.{n}"
    pool = MEN if gender == "male" else WOMEN
    return f"{pool[n % len(pool)]} {pool[(n // len(pool) + n + 7) % len(pool)]}"


def generations(family):
    """The longest chain of parents and children, as people.graph.generation_count counts it."""
    children = {}
    for link in family.links:
        if link["type"] == "parent_child":
            children.setdefault(link["person_a"], []).append(link["person_b"])
    depth = {}
    for p in reversed(family.people):  # children always come after their parents, except in-laws' parents
        depth[p["id"]] = 0

    def walk(i):
        if not depth[i]:
            depth[i] = 1 + max((walk(c) for c in children.get(i, ())), default=0)
        return depth[i]

    return max(walk(p["id"]) for p in family.people)
