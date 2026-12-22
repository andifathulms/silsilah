"""English words and old keys for /relationship-to/.

The relationship itself comes from people/kinship/relate.py (the `kin` object,
which the app words itself, in lib/kin-words.ts). The keys built here (kind,
up, down, gender, label, sentence) are kept for other clients of the API; they
know blood relatives and spouses only.
"""


def _ordinal(n):
    if 10 <= n % 100 <= 20:
        suffix = "th"
    else:
        suffix = {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


def _greats(n):
    """n=1 -> '', n=2 -> 'great-', n=3 -> 'great-great-', ..."""
    return "great-" * (n - 1)


def relationship_structure(kin):
    """{kind, up, down, gender} of a `kin` object: self, spouse, ancestor,
    descendant, sibling, pibling, nibling, cousin or unrelated."""
    up, down = kin["up"], kin["down"]
    if kin["type"] in ("self", "spouse"):
        kind, up, down = kin["type"], 0, 0
    elif kin["type"] != "blood":
        kind, up, down = "unrelated", 0, 0
    elif up == 0:
        kind = "descendant"
    elif down == 0:
        kind = "ancestor"
    elif up == 1:
        kind = "sibling" if down == 1 else "nibling"
    else:
        kind = "pibling" if down == 1 else "cousin"
    return {"kind": kind, "up": up, "down": down, "gender": kin["gender"]}


def legacy_relationship(kin, name, other_name):
    structure = relationship_structure(kin)
    label = describe_relationship(structure)
    if structure["kind"] == "self":
        sentence = f"{other_name} and {name} are the same person."
    elif structure["kind"] == "unrelated":
        sentence = f"{other_name} is {label} to {name}."
    else:
        sentence = f"{other_name} is {name}'s {label}."
    return {**structure, "label": label, "sentence": sentence}


def _by_gender(g, male, female, neutral):
    return male if g == "M" else female if g == "F" else neutral


def describe_relationship(s):
    """English label of a relationship_structure()."""
    kind, up, down, g = s["kind"], s["up"], s["down"], s["gender"]

    if kind == "self":
        return "the same person"
    if kind == "unrelated":
        return "not directly related by blood"
    if kind == "spouse":
        return _by_gender(g, "husband", "wife", "spouse")
    if kind == "descendant":
        if down == 1:
            return _by_gender(g, "son", "daughter", "child")
        if down == 2:
            return _by_gender(g, "grandson", "granddaughter", "grandchild")
        return _greats(down - 1) + _by_gender(g, "grandson", "granddaughter", "grandchild")
    if kind == "ancestor":
        if up == 1:
            return _by_gender(g, "father", "mother", "parent")
        if up == 2:
            return _by_gender(g, "grandfather", "grandmother", "grandparent")
        return _greats(up - 1) + _by_gender(g, "grandfather", "grandmother", "grandparent")
    if kind == "sibling":
        return _by_gender(g, "brother", "sister", "sibling")
    if kind == "pibling":
        base = _by_gender(g, "uncle", "aunt", "aunt or uncle")
        if up >= 3:
            return (_greats(up - 2) + "grand" + base) if up >= 4 else "grand" + base
        return base
    if kind == "nibling":
        base = _by_gender(g, "nephew", "niece", "niece or nephew")
        if down >= 3:
            return (_greats(down - 2) + "grand" + base) if down >= 4 else "grand" + base
        return base
    # cousin
    degree = min(up, down) - 1
    removal = abs(up - down)
    label = f"{_ordinal(degree)} cousin"
    if removal == 1:
        label += " once removed"
    elif removal == 2:
        label += " twice removed"
    elif removal >= 3:
        label += f" {removal} times removed"
    return label
