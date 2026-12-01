import type { Person, Relationship } from "./types";

// Card geometry (shared with the renderer).
export const NODE_W = 184;
export const NODE_H = 64;
const COUPLE_GAP = 14; // gap between spouses inside a couple
const BLOCK_GAP = 34; // gap between separate couples/singles in a row
const ROW_GAP = 72; // vertical gap between generations
const PAD = 48;

export interface LayoutNode {
  id: number;
  person: Person;
  x: number;
  y: number;
}
export interface CoupleLink {
  a: number;
  b: number;
}
export interface ChildLink {
  child: number;
  parents: number[];
}
export interface TreeLayout {
  nodes: LayoutNode[];
  couples: CoupleLink[];
  childLinks: ChildLink[];
  width: number;
  height: number;
}

function push(map: Map<number, number[]>, k: number, v: number) {
  const a = map.get(k);
  if (!a) map.set(k, [v]);
  else if (!a.includes(v)) a.push(v);
}
function ensureSet(map: Map<number, Set<number>>, k: number): Set<number> {
  let s = map.get(k);
  if (!s) map.set(k, (s = new Set()));
  return s;
}

/**
 * A generation-aware layout that survives real pedigrees — including two
 * family branches joined by a marriage. People are grouped into "blocks"
 * (a couple + remarriages sit together), assigned to generation rows, ordered
 * to reduce crossings, then positioned by iterative barycenter with per-row
 * overlap resolution. Couples always stay adjacent; nobody is orphaned.
 */
export function computeTreeLayout(
  people: Person[],
  relationships: Relationship[]
): TreeLayout {
  const byId = new Map(people.map((p) => [p.id, p]));
  const childrenOf = new Map<number, number[]>();
  const parentsOf = new Map<number, number[]>();
  const spousesOf = new Map<number, number[]>();
  for (const r of relationships) {
    if (r.type === "parent_child") {
      if (!byId.has(r.person_a) || !byId.has(r.person_b)) continue;
      push(childrenOf, r.person_a, r.person_b);
      push(parentsOf, r.person_b, r.person_a);
    } else if (r.type === "spouse") {
      if (!byId.has(r.person_a) || !byId.has(r.person_b)) continue;
      push(spousesOf, r.person_a, r.person_b);
      push(spousesOf, r.person_b, r.person_a);
    }
  }
  const ids = people.map((p) => p.id);
  if (ids.length === 0)
    return { nodes: [], couples: [], childLinks: [], width: 0, height: 0 };

  // --- 1. Generations (longest path from ancestors) ---
  const gen = new Map<number, number>();
  const visiting = new Set<number>();
  const baseGen = (id: number): number => {
    const c = gen.get(id);
    if (c !== undefined) return c;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    let g = 0;
    for (const p of parentsOf.get(id) ?? []) if (p !== id) g = Math.max(g, baseGen(p) + 1);
    visiting.delete(id);
    gen.set(id, g);
    return g;
  };
  ids.forEach(baseGen);

  const spousePairs: [number, number][] = [];
  {
    const seen = new Set<string>();
    for (const r of relationships) {
      if (r.type !== "spouse" || !byId.has(r.person_a) || !byId.has(r.person_b)) continue;
      const k = [r.person_a, r.person_b].sort((a, b) => a - b).join("-");
      if (!seen.has(k)) {
        seen.add(k);
        spousePairs.push([r.person_a, r.person_b]);
      }
    }
  }
  // Align spouses onto the same row, then push children below — iterate to settle.
  for (let pass = 0; pass < 10; pass++) {
    let changed = false;
    for (const [a, b] of spousePairs) {
      const m = Math.max(gen.get(a)!, gen.get(b)!);
      if (gen.get(a)! !== m) (gen.set(a, m), (changed = true));
      if (gen.get(b)! !== m) (gen.set(b, m), (changed = true));
    }
    for (const id of ids) {
      const gi = gen.get(id)!;
      for (const c of childrenOf.get(id) ?? [])
        if (gen.get(c)! <= gi) (gen.set(c, gi + 1), (changed = true));
    }
    if (!changed) break;
  }

  // --- 2. Blocks: union same-generation spouses ---
  const uf = new Map<number, number>();
  ids.forEach((id) => uf.set(id, id));
  const find = (x: number): number => {
    let r = x;
    while (uf.get(r) !== r) r = uf.get(r)!;
    while (uf.get(x) !== r) {
      const n = uf.get(x)!;
      uf.set(x, r);
      x = n;
    }
    return r;
  };
  for (const [a, b] of spousePairs) if (gen.get(a) === gen.get(b)) uf.set(find(a), find(b));

  const pairKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
  const marriedOn = new Map<string, string>();
  for (const r of relationships)
    if (r.type === "spouse" && r.start_date) marriedOn.set(pairKey(r.person_a, r.person_b), r.start_date);

  const blockMembersRaw = new Map<number, number[]>();
  for (const id of ids) {
    const b = find(id);
    const arr = blockMembersRaw.get(b);
    if (arr) arr.push(id);
    else blockMembersRaw.set(b, [id]);
  }
  // Order members inside a block so a multi-marriage "hub" sits in the middle.
  const orderMembers = (members: number[]): number[] => {
    if (members.length <= 2) return members;
    const set = new Set(members);
    const adj = new Map<number, number[]>();
    for (const m of members)
      adj.set(m, (spousesOf.get(m) ?? []).filter((s) => set.has(s)));
    // Start from the end whose marriage began first, so with remarriages the
    // first spouse sits on the left and the latest on the right.
    const ends = members.filter((m) => adj.get(m)!.length === 1);
    const married = (m: number) => marriedOn.get(pairKey(m, adj.get(m)![0])) ?? "~";
    ends.sort((x, y) => (married(x) < married(y) ? -1 : married(x) > married(y) ? 1 : x - y));
    let start = ends[0] ?? members[0];
    const out: number[] = [];
    const seen = new Set<number>();
    let cur: number | undefined = start;
    while (cur !== undefined && !seen.has(cur)) {
      out.push(cur);
      seen.add(cur);
      cur = adj.get(cur)!.find((x) => !seen.has(x));
    }
    for (const m of members) if (!seen.has(m)) out.push(m);
    return out;
  };
  const blockMembers = new Map<number, number[]>();
  for (const [b, mem] of blockMembersRaw) blockMembers.set(b, orderMembers(mem));

  const blockOf = new Map<number, number>();
  ids.forEach((id) => blockOf.set(id, find(id)));
  const blockGen = new Map<number, number>();
  for (const [b, mem] of blockMembers) blockGen.set(b, gen.get(mem[0])!);

  const blockChildren = new Map<number, Set<number>>();
  const blockParents = new Map<number, Set<number>>();
  for (const id of ids)
    for (const c of childrenOf.get(id) ?? []) {
      const pb = blockOf.get(id)!;
      const cb = blockOf.get(c)!;
      if (pb === cb) continue;
      ensureSet(blockChildren, pb).add(cb);
      ensureSet(blockParents, cb).add(pb);
    }

  // --- 3. Rows + initial order (DFS from root blocks) ---
  const maxGen = Math.max(...[...blockGen.values()]);
  const rows: number[][] = Array.from({ length: maxGen + 1 }, () => []);
  const seenOrder = new Set<number>();
  // Siblings left to right. "Anak ke-N" is a position: that child takes the
  // Nth slot. Siblings without a number fill the other slots by birth date,
  // then in the order they were added. Only the block
  // member born into the family counts (not a spouse who married in).
  // The member of block b who is a child of parent block P (in a couple
  // block where both spouses' parents are shown, each belongs to a different
  // set of siblings).
  const parentBlockOf = (m: number) => {
    const ps = parentsOf.get(m);
    return ps?.length ? blockOf.get(ps[0]) : undefined;
  };
  const orderSiblings = (blocks: number[], P: number): number[] => {
    const sibling = (b: number) => {
      for (const m of blockMembers.get(b)!) if (parentBlockOf(m) === P) return byId.get(m)!;
      return byId.get(blockMembers.get(b)![0])!;
    };
    // With remarriages, each marriage's children sit together under their own
    // couple, left to right in the order the parents stand in the block;
    // birth order applies within each marriage, counting the ones before it.
    const parentMembers = blockMembers.get(P) ?? [];
    const coupleKey = (b: number) => {
      const idx = (parentsOf.get(sibling(b).id) ?? [])
        .map((pp) => parentMembers.indexOf(pp))
        .filter((i) => i >= 0);
      return idx.length ? idx.reduce((a, c) => a + c, 0) / idx.length : 0;
    };
    const keys = [...new Set(blocks.map(coupleKey))].sort((a, b) => a - b);
    if (keys.length > 1) {
      const out: number[] = [];
      for (const k of keys) out.push(...inMarriage(blocks.filter((b) => coupleKey(b) === k), sibling, out.length));
      return out;
    }
    return inMarriage(blocks, sibling, 0);
  };
  /** Birth order among one couple's children; `before` = siblings already
   * placed from earlier marriages (so a family-wide "anak ke-3" still works). */
  const inMarriage = (blocks: number[], sibling: (b: number) => Person, before: number): number[] => {
    const numbered = blocks
      .filter((b) => sibling(b).birth_order != null)
      .sort((x, y) => sibling(x).birth_order! - sibling(y).birth_order!);
    // Known birth dates first, oldest first; then the order they were added.
    const rest = blocks
      .filter((b) => sibling(b).birth_order == null)
      .map((b) => ({ b, d: sibling(b).birth_date ?? "~", id: sibling(b).id }))
      .sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : x.id - y.id))
      .map((o) => o.b);
    const out = [...rest];
    for (const b of numbered)
      out.splice(Math.min(Math.max(sibling(b).birth_order! - 1 - before, 0), out.length), 0, b);
    return out;
  };
  const dfs = (b: number) => {
    if (seenOrder.has(b)) return;
    seenOrder.add(b);
    rows[blockGen.get(b)!].push(b);
    for (const c of orderSiblings([...(blockChildren.get(b) ?? [])], b)) dfs(c);
  };
  for (const b of blockMembers.keys()) if (!(blockParents.get(b)?.size)) dfs(b);
  for (const b of blockMembers.keys()) if (!seenOrder.has(b)) dfs(b);

  // --- 4. Ordering passes (barycenter reorder to cut crossings) ---
  const orderIndex = new Map<number, number>();
  const reindex = () => rows.forEach((row) => row.forEach((b, i) => orderIndex.set(b, i)));
  reindex();
  const bary = (b: number, up: boolean): number => {
    const set = up ? blockParents.get(b) : blockChildren.get(b);
    if (!set || !set.size) return orderIndex.get(b)!;
    let s = 0;
    for (const n of set) s += orderIndex.get(n)!;
    return s / set.size;
  };
  for (let pass = 0; pass < 8; pass++) {
    const up = pass % 2 === 0;
    for (let g = 0; g <= maxGen; g++)
      rows[g] = rows[g]
        .map((b) => ({ b, k: bary(b, up) }))
        .sort((x, y) => x.k - y.k)
        .map((o) => o.b);
    reindex();
  }
  // Crossing reduction may shuffle siblings (a couple with children gets
  // pulled toward them). Put each set of siblings back in birth order within
  // the slots they occupy, so the family's order always wins.
  for (let g = 0; g <= maxGen; g++) {
    const groups = new Map<number, number[]>(); // parent block → row slots
    rows[g].forEach((b, i) => {
      for (const m of blockMembers.get(b)!) {
        const P = parentBlockOf(m);
        if (P === undefined) continue;
        const slots = groups.get(P) ?? groups.set(P, []).get(P)!;
        if (!slots.includes(i)) slots.push(i);
      }
    });
    // Biggest families first; a couple block that belongs to two families is
    // placed by the first and left alone by the second.
    const fixed = new Set<number>();
    for (const [P, all] of [...groups].sort((x, y) => y[1].length - x[1].length)) {
      const slots = all.filter((i) => !fixed.has(i));
      if (slots.length < 2) continue;
      const ordered = orderSiblings(slots.map((i) => rows[g][i]), P);
      slots.forEach((slot, k) => {
        rows[g][slot] = ordered[k];
        fixed.add(slot);
      });
    }
  }
  reindex();

  // --- 5. X by iterative barycenter with per-row overlap resolution ---
  const blockWidth = (b: number) => {
    const n = blockMembers.get(b)!.length;
    return n * NODE_W + (n - 1) * COUPLE_GAP;
  };
  const center = new Map<number, number>();
  for (let g = 0; g <= maxGen; g++) {
    let x = 0;
    for (const b of rows[g]) {
      const w = blockWidth(b);
      center.set(b, x + w / 2);
      x += w + BLOCK_GAP;
    }
  }
  // Where a person stands inside their block (a couple, or a remarriage
  // chain), so children aim at their own parents rather than the block's
  // middle.
  const memberX = (id: number) => {
    const b = blockOf.get(id)!;
    const mem = blockMembers.get(b)!;
    return center.get(b)! - blockWidth(b) / 2 + mem.indexOf(id) * (NODE_W + COUPLE_GAP) + NODE_W / 2;
  };
  const parentsMid = (b: number): number | null => {
    const xs: number[] = [];
    for (const m of blockMembers.get(b)!)
      for (const pp of parentsOf.get(m) ?? []) if (blockOf.has(pp)) xs.push(memberX(pp));
    return xs.length ? xs.reduce((a, c) => a + c, 0) / xs.length : null;
  };
  for (let iter = 0; iter < 70; iter++) {
    const desired = new Map<number, number>();
    for (const b of blockMembers.keys()) {
      const ns: number[] = [];
      const up = parentsMid(b);
      if (up != null) ns.push(up);
      for (const n of blockChildren.get(b) ?? []) ns.push(center.get(n)!);
      const target = ns.length ? ns.reduce((a, c) => a + c, 0) / ns.length : center.get(b)!;
      // Move halfway: parents chase children and children chase parents in
      // the same step, so a full move makes them trade places forever.
      desired.set(b, (center.get(b)! + target) / 2);
    }
    // Resolve overlaps without a rightward bias: blocks that would collide
    // merge into a cluster placed at the average of where its members want
    // to be, so a crowded row spreads evenly to both sides of its parents.
    for (let g = 0; g <= maxGen; g++) {
      type Cluster = { items: { b: number; w: number }[]; sum: number; n: number; width: number };
      const clusters: Cluster[] = [];
      const start = (c: Cluster) => c.sum / c.n;
      for (const b of rows[g]) {
        const w = blockWidth(b);
        clusters.push({ items: [{ b, w }], sum: desired.get(b)! - w / 2, n: 1, width: w });
        while (clusters.length > 1) {
          const cur = clusters[clusters.length - 1];
          const prev = clusters[clusters.length - 2];
          if (start(prev) + prev.width + BLOCK_GAP <= start(cur)) break;
          const shift = prev.width + BLOCK_GAP;
          clusters.splice(clusters.length - 2, 2, {
            items: [...prev.items, ...cur.items],
            sum: prev.sum + cur.sum - cur.n * shift,
            n: prev.n + cur.n,
            width: prev.width + BLOCK_GAP + cur.width,
          });
        }
      }
      for (const c of clusters) {
        let x = start(c);
        for (const { b, w } of c.items) {
          center.set(b, x + w / 2);
          x += w + BLOCK_GAP;
        }
      }
    }
  }

  // --- 6. Positions ---
  const pos = new Map<number, { x: number; y: number }>();
  for (const [b, mem] of blockMembers) {
    const w = blockWidth(b);
    let mx = center.get(b)! - w / 2;
    const y = blockGen.get(b)! * (NODE_H + ROW_GAP);
    for (const id of mem) {
      pos.set(id, { x: mx, y });
      mx += NODE_W + COUPLE_GAP;
    }
  }

  const nodes: LayoutNode[] = people
    .filter((p) => pos.has(p.id))
    .map((p) => ({ id: p.id, person: p, x: pos.get(p.id)!.x, y: pos.get(p.id)!.y }));

  const minX = Math.min(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  for (const n of nodes) {
    n.x = n.x - minX + PAD;
    n.y = n.y - minY + PAD;
  }
  const width = Math.max(...nodes.map((n) => n.x + NODE_W)) + PAD;
  const height = Math.max(...nodes.map((n) => n.y + NODE_H)) + PAD;

  const couples: CoupleLink[] = [];
  {
    const seen = new Set<string>();
    for (const [a, b] of spousePairs) {
      if (!pos.has(a) || !pos.has(b)) continue;
      const k = [a, b].sort((x, y) => x - y).join("-");
      if (!seen.has(k)) {
        seen.add(k);
        couples.push({ a, b });
      }
    }
  }
  const childLinks: ChildLink[] = [];
  for (const p of people) {
    const par = (parentsOf.get(p.id) ?? []).filter((id) => pos.has(id));
    if (par.length && pos.has(p.id)) childLinks.push({ child: p.id, parents: par });
  }

  return { nodes, couples, childLinks, width, height };
}
