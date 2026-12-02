"""Tree-wide graph measures computed on read (never stored)."""


def generation_depths(person_ids, parent_edges):
    """Generation index per person: 1 + the longest chain of ancestors above
    them. ``parent_edges`` is an iterable of (parent_id, child_id). Iterative,
    with a visiting guard, so bad data can't recurse forever."""
    ids = set(person_ids)
    parents_of = {}
    for a, b in parent_edges:
        if a in ids and b in ids:
            parents_of.setdefault(b, []).append(a)

    depth = {}
    for start in ids:
        if start in depth:
            continue
        stack = [(start, False)]
        visiting = set()
        while stack:
            node, done = stack.pop()
            if node in depth:
                continue
            if done:
                visiting.discard(node)
                depth[node] = 1 + max((depth.get(p, 0) for p in parents_of.get(node, [])), default=0)
                continue
            visiting.add(node)
            stack.append((node, True))
            for p in parents_of.get(node, []):
                if p not in depth and p not in visiting:
                    stack.append((p, False))
    return depth


def generation_count(tree):
    """Generations in a tree: the longest parent → child chain among people
    who aren't archived. Spouses never add a generation."""
    from .models import Person, Relationship

    ids = list(Person.objects.filter(tree=tree, is_archived=False).values_list("id", flat=True))
    edges = Relationship.objects.filter(tree=tree, type=Relationship.TYPE_PARENT_CHILD).values_list(
        "person_a_id", "person_b_id"
    )
    return max(generation_depths(ids, edges).values(), default=0)


def line_shape(root_ids, children_of, sort_key, max_gens=5, max_nodes=160):
    """An anonymous outline of a family line for the share preview image:
    the founders and their descendants as dots on generation rows, with
    parents centred over their children. Returns
    ``{"nodes": [[x, gen], ...], "edges": [[parent_index, child_index], ...]}``
    with x in 0..1. No ids, names or dates leave this function."""
    placed = {}  # person id -> index in nodes
    order = []  # (id, gen, parent_id) in depth-first order
    stack = [(rid, 0, None) for rid in reversed(root_ids)]
    while stack and len(order) < max_nodes:
        pid, gen, parent = stack.pop()
        if pid in placed or gen >= max_gens:
            continue
        placed[pid] = len(order)
        order.append((pid, gen, parent))
        kids = sorted(children_of.get(pid, ()), key=sort_key)
        for kid in reversed(kids):
            if kid not in placed:
                stack.append((kid, gen + 1, pid))

    # Tidy layout: leaves get consecutive slots, a parent sits over the
    # middle of its children. Founders (a couple) sit side by side.
    kids_of = {}
    for pid, _, parent in order:
        if parent is not None:
            kids_of.setdefault(parent, []).append(pid)
    x = {}
    cursor = [0.0]

    def place(pid):
        kids = kids_of.get(pid, [])
        # Iterative-safe in practice: depth is capped at max_gens.
        if not kids:
            x[pid] = cursor[0]
            cursor[0] += 1
            return
        for k in kids:
            place(k)
        x[pid] = (x[kids[0]] + x[kids[-1]]) / 2

    tops = [pid for pid, gen, parent in order if parent is None]
    for top in tops:
        place(top)
    if len(tops) == 2 and not kids_of.get(tops[1]):
        # The second founder is the first one's spouse: shift them apart.
        x[tops[1]] = x[tops[0]] + 0.5
        x[tops[0]] -= 0.5
    if not x:
        return {"nodes": [], "edges": []}
    lo, hi = min(x.values()), max(x.values())
    span = (hi - lo) or 1
    nodes = [[round((x[pid] - lo) / span, 4), gen] for pid, gen, _ in order]
    edges = [[placed[parent], placed[pid]] for pid, _, parent in order if parent is not None]
    if len(tops) == 2:
        edges.append([placed[tops[0]], placed[tops[1]]])  # the couple line
    return {"nodes": nodes, "edges": edges}
