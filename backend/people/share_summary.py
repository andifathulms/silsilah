"""The outside of a tree for people who are not in it yet: its size, its age, the couple it starts from and an
anonymous outline. Used by share links and by invitations, for the page and for the WhatsApp preview."""

from .graph import generation_depths, line_shape
from .models import Person, Relationship
from .privacy import PUBLIC, person_facts, ranked_view

MAX_FOUNDER_SPOUSES = 4


def _edge_rows(tree):
    fields = ["id", "type", "person_a", "person_b", *Relationship.DATA_FIELDS]
    rows = Relationship.objects.filter(tree=tree).order_by("id").values(
        "id", "type", "person_a_id", "person_b_id", *Relationship.DATA_FIELDS
    )
    for r in rows:
        r["person_a"], r["person_b"] = r.pop("person_a_id"), r.pop("person_b_id")
        yield {k: (v.isoformat() if hasattr(v, "isoformat") else v) for k, v in ((f, r[f]) for f in fields)}


def _founder(p):
    """A name and, for someone who has died, their dates. A living founder is only a name."""
    dead = not p.is_living
    return {
        "id": p.id,
        "name": p.name,
        "title_prefix": p.title_prefix,
        "title_suffix": p.title_suffix,
        "gender": p.gender,
        "is_living": p.is_living,
        "birth_date": p.birth_date if dead else None,
        "birth_date_precision": p.birth_date_precision if dead else "exact",
        "death_date": p.death_date if dead else None,
        "death_date_precision": p.death_date_precision if dead else "exact",
        **({} if dead else {"_private_redacted": True}),
    }


def family_summary(tree, allowed_ids, root_id=None):
    """{people, generations, since, shape, root_id, founders, more_founders} of the people in `allowed_ids`.

    Couples come from the links a visitor may see: a marriage hidden by privacy (an ended one between two living
    people) never shows up as founders."""
    everyone = {p.id: p for p in Person.objects.filter(tree=tree, is_archived=False)}
    ids = set(allowed_ids) & set(everyone)
    rels, _, _ = ranked_view(list(_edge_rows(tree)), person_facts(everyone.values()), PUBLIC, keep_ids=ids)
    children_of, parents_of, marriages = {}, {}, {}
    for r in rels:
        a, b = r["person_a"], r["person_b"]
        if r["type"] == Relationship.TYPE_PARENT_CHILD:
            children_of.setdefault(a, []).append(b)
            parents_of.setdefault(b, []).append(a)
        else:
            rank = r["marriage_rank"]
            marriages.setdefault(a, []).append((rank.get(a, 0), b))
            marriages.setdefault(b, []).append((rank.get(b, 0), a))

    def descendants(start):
        seen, stack = set(), [start]
        while stack:
            for kid in children_of.get(stack.pop(), ()):
                if kid not in seen:
                    seen.add(kid)
                    stack.append(kid)
        return len(seen)

    if root_id not in ids:
        root_id = tree.main_root_id if tree.main_root_id in ids else None
    if root_id is None:
        tops = [i for i in ids if i not in parents_of]
        root_id = max(tops, key=lambda i: (descendants(i), -i), default=None)
    spouses = list(dict.fromkeys(pid for _, pid in sorted(marriages.get(root_id, []))))

    def sort_key(pid):
        p = everyone[pid]
        return (p.birth_order or 999, str(p.birth_date or "9999"), pid)

    couple = [] if root_id is None else [root_id, *spouses]
    edges = [(a, b) for a, kids in children_of.items() for b in kids]
    # Only the dead give away a birth year: living people's are private.
    years = [everyone[i].birth_date.year for i in ids if everyone[i].birth_date and not everyone[i].is_living]
    return {
        "people": len(ids),
        "generations": max(generation_depths(ids, edges).values(), default=0),
        "since": min(years, default=None),
        "shape": line_shape(couple, children_of, sort_key) if couple else {"nodes": [], "edges": []},
        "root_id": root_id,
        "founders": [_founder(everyone[i]) for i in couple[: 1 + MAX_FOUNDER_SPOUSES]],
        "more_founders": max(0, len(spouses) - MAX_FOUNDER_SPOUSES),
    }


def person_hints(tree, person_ids):
    """{person id: "anak Ahmad Rahman & Nadia" | "istri Budi"}: what tells two people of one name apart, from the links a
    visitor may know. A living adopted child shows the parents who raised them, never that there are others; a hidden
    marriage is never named."""
    everyone = {p.id: p for p in Person.objects.filter(tree=tree, is_archived=False)}
    rels, _, _ = ranked_view(list(_edge_rows(tree)), person_facts(everyone.values()), PUBLIC)
    parents, partners = {}, {}
    for r in rels:
        a, b = r["person_a"], r["person_b"]
        if r["type"] == Relationship.TYPE_PARENT_CHILD:
            parents.setdefault(b, []).append(a)
        else:
            for x, y in ((a, b), (b, a)):
                partners.setdefault(x, []).append((r["marriage_rank"].get(x, 0), y))
    out = {}
    for pid in person_ids:
        if parents.get(pid):
            # The father first, then by id, as everywhere else.
            names = sorted(parents[pid], key=lambda i: (everyone[i].gender != "male", i))[:2]
            out[pid] = "anak " + " & ".join(everyone[i].name for i in names)
        elif partners.get(pid):
            word = {"female": "istri", "male": "suami"}.get(everyone[pid].gender, "pasangan")
            out[pid] = f"{word} {everyone[min(partners[pid])[1]].name}"
    return out
