import type { Person, Relationship } from "./types";

// Card geometry (shared with the renderer).
export const NODE_W = 184;
export const NODE_H = 64;
const COUPLE_GAP = 14; // gap between spouses inside a couple
const BLOCK_GAP = 34; // gap between siblings (or unrelated singles) in a row
const FAMILY_GAP = 64; // wider gap where one family's children end and the next begin
const ROW_GAP = 72; // vertical gap between generations
export const LANE_GAP = 14; // extra room per extra bar lane in a row gap
const BAR_CLEARANCE = 24; // bars closer than this in one gap get separate lanes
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
/** One set of parents and their children in one row: drawn as a stem down
 * from the parents, a sibling bar over these children only, and a drop to
 * each child. Bars in the same gap never touch: they get separate lanes. */
export interface Family {
  key: string;
  parents: number[];
  children: number[];
  /** Children taken in (is_biological = false on an edge): dashed drops. */
  adopted: number[];
  stemX: number;
  /** Where the stem starts: the couple line's middle, or a parent's bottom. */
  stemY: number;
  barY: number;
  barLo: number;
  barHi: number;
  lane: number;
  /** Drawn dashed: a pedigree stem from two "not filled in" boxes. */
  dashed?: boolean;
}
export interface TreeLayout {
  nodes: LayoutNode[];
  couples: CoupleLink[];
  childLinks: ChildLink[];
  families: Family[];
  width: number;
  height: number;
  /** Pedigree only: boxes for missing parents, and the dashed couple lines
   * that join them to their partner. */
  placeholders?: Placeholder[];
  ghostCouples?: { x1: number; x2: number; y: number }[];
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
    return { nodes: [], couples: [], childLinks: [], families: [], width: 0, height: 0 };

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

  // A family is one set of parents: siblings share it, half-siblings don't.
  const familyKey = (m: number): string | undefined => {
    const ps = (parentsOf.get(m) ?? []).filter((p) => byId.has(p));
    return ps.length ? [...ps].sort((a, b) => a - b).join("+") : undefined;
  };
  const blockFamilies = (b: number) =>
    blockMembers.get(b)!.map(familyKey).filter((k): k is string => !!k);
  // A couple whose two spouses both have parents in the tree belongs to two
  // families; it stands with the bigger one in its row.
  const familySize = new Map<string, number>();
  const primaryFamily = (b: number, g: number): string | undefined => {
    const ks = blockFamilies(b);
    if (ks.length <= 1) return ks[0];
    if (!familySize.size)
      for (const row of rows) for (const x of row) for (const k of blockFamilies(x)) familySize.set(k, (familySize.get(k) ?? 0) + 1);
    void g;
    return [...ks].sort((a, c) => (familySize.get(c) ?? 0) - (familySize.get(a) ?? 0))[0];
  };
  const sameFamily = (a: number, b: number) => {
    const ka = blockFamilies(a);
    return blockFamilies(b).some((k) => ka.includes(k));
  };
  const gapBetween = (a: number, b: number) => (sameFamily(a, b) ? BLOCK_GAP : FAMILY_GAP);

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
  // Keep each family's children side by side: a sibling group is moved
  // together to where most of it already stands, keeping its birth order.
  for (let g = 0; g <= maxGen; g++) {
    const groupOf = (b: number, i: number) => primaryFamily(b, g) ?? `solo:${i}`;
    const groups = new Map<string, { idx: number[]; blocks: number[] }>();
    rows[g].forEach((b, i) => {
      const k = groupOf(b, i);
      const e = groups.get(k) ?? groups.set(k, { idx: [], blocks: [] }).get(k)!;
      e.idx.push(i);
      e.blocks.push(b);
    });
    const mean = (xs: number[]) => xs.reduce((a, c) => a + c, 0) / xs.length;
    const order = [...groups.entries()].sort((a, b) => mean(a[1].idx) - mean(b[1].idx));
    // A couple joining two families stands at the edge of its own siblings,
    // with the spouse's siblings right beside it on the spouse's side, so
    // neither family's bar has to cross the other.
    const moved = new Set<string>();
    for (const b of rows[g]) {
      const ks = blockFamilies(b);
      if (ks.length !== 2) continue;
      const home = primaryFamily(b, g)!;
      const other = ks.find((k) => k !== home)!;
      if (moved.has(other) || other === home) continue;
      const mem = blockMembers.get(b)!;
      const right = mem.findIndex((m) => familyKey(m) === other) > mem.findIndex((m) => familyKey(m) === home);
      const hi = order.findIndex(([k]) => k === home);
      const oi = order.findIndex(([k]) => k === other);
      if (hi < 0 || oi < 0) continue;
      // When the family has said where this child stands (anak ke-, or a
      // birth date), birth order wins: the couple keeps its place and the
      // spouse's family goes on the nearer side, even if a line crosses.
      const homePerson = byId.get(mem.find((m) => familyKey(m) === home)!)!;
      const placed = homePerson.birth_order != null || !!homePerson.birth_date;
      const homeBlocks = order[hi][1].blocks.filter((x) => x !== b);
      let side = right;
      if (placed) {
        const at = order[hi][1].blocks.indexOf(b);
        side = at >= (order[hi][1].blocks.length - 1) / 2;
      } else {
        order[hi][1].blocks = right ? [...homeBlocks, b] : [b, ...homeBlocks];
      }
      const [otherEntry] = order.splice(oi, 1);
      const at = order.findIndex(([k]) => k === home);
      order.splice(side ? at + 1 : at, 0, otherEntry);
      moved.add(other);
    }
    rows[g] = order.flatMap(([, e]) => e.blocks);
  }
  reindex();
  // Couples with no parents in the tree (founders, in-laws' parents) have no
  // siblings to stay with: move each above where its children ended up.
  for (let g = maxGen - 1; g >= 0; g--) {
    const childIdx = (b: number) => {
      const cs = [...(blockChildren.get(b) ?? [])].filter((c) => blockGen.get(c) === g + 1);
      return cs.length ? cs.reduce((a, c) => a + orderIndex.get(c)!, 0) / cs.length : null;
    };
    const roots = rows[g].filter((b) => !blockFamilies(b).length && childIdx(b) != null);
    if (!roots.length) continue;
    const rest = rows[g].filter((b) => !roots.includes(b));
    for (const r of roots.sort((x, y) => childIdx(x)! - childIdx(y)!)) {
      const at = rest.findIndex((b) => childIdx(b) != null && childIdx(b)! > childIdx(r)!);
      rest.splice(at < 0 ? rest.length : at, 0, r);
    }
    rows[g] = rest;
    rows[g].forEach((b, i) => orderIndex.set(b, i));
  }

  // --- 5. X by iterative barycenter with per-row overlap resolution ---
  const blockWidth = (b: number) => {
    const n = blockMembers.get(b)!.length;
    return n * NODE_W + (n - 1) * COUPLE_GAP;
  };
  const center = new Map<number, number>();
  for (let g = 0; g <= maxGen; g++) {
    let x = 0;
    rows[g].forEach((b, i) => {
      if (i) x += gapBetween(rows[g][i - 1], b);
      const w = blockWidth(b);
      center.set(b, x + w / 2);
      x += w;
    });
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
  // A plain family tree (each block hangs from at most one parent block, as
  // in one family line) is laid out bottom-up instead: siblings evenly
  // spaced, every couple exactly over the middle of its children.
  const isForest = [...blockMembers.keys()].every((b) => (blockParents.get(b)?.size ?? 0) <= 1);
  if (isForest) {
    tidyLayout({ rows, blockMembers, blockChildren, blockParents, blockGen, blockWidth, orderIndex, parentsOf, center });
  }
  for (let iter = 0; iter < (isForest ? 0 : 70); iter++) {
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
      // Items carry their offset inside the cluster, since gaps differ
      // (siblings 34px apart, separate families 64px).
      type Item = { b: number; w: number; off: number };
      type Cluster = { items: Item[]; sum: number; n: number; width: number };
      const clusters: Cluster[] = [];
      const start = (c: Cluster) => c.sum / c.n;
      const lastOf = (c: Cluster) => c.items[c.items.length - 1].b;
      for (const b of rows[g]) {
        const w = blockWidth(b);
        clusters.push({ items: [{ b, w, off: 0 }], sum: desired.get(b)! - w / 2, n: 1, width: w });
        while (clusters.length > 1) {
          const cur = clusters[clusters.length - 1];
          const prev = clusters[clusters.length - 2];
          const gap = gapBetween(lastOf(prev), cur.items[0].b);
          if (start(prev) + prev.width + gap <= start(cur)) break;
          const shift = prev.width + gap;
          clusters.splice(clusters.length - 2, 2, {
            items: [...prev.items, ...cur.items.map((it) => ({ ...it, off: it.off + shift }))],
            sum: prev.sum + cur.sum - cur.n * shift,
            n: prev.n + cur.n,
            width: shift + cur.width,
          });
        }
      }
      for (const c of clusters) {
        const x0 = start(c);
        for (const { b, w, off } of c.items) center.set(b, x0 + off + w / 2);
      }
    }
  }

  // --- 6. Families, bar lanes, then positions ---
  // x is settled; y depends on how many bar lanes each row gap needs.
  const xOf = new Map<number, number>();
  for (const [b, mem] of blockMembers) {
    let mx = center.get(b)! - blockWidth(b) / 2;
    for (const id of mem) {
      xOf.set(id, mx);
      mx += NODE_W + COUPLE_GAP;
    }
  }
  const adoptedEdge = new Set(
    relationships
      .filter((r) => r.type === "parent_child" && r.is_biological === false)
      .map((r) => `${r.person_a}>${r.person_b}`)
  );
  const cx = (id: number) => xOf.get(id)! + NODE_W / 2;
  type Draft = Omit<Family, "barY" | "stemY"> & { gen: number; fromCouple: boolean };
  const drafts = new Map<string, Draft>();
  for (const id of ids) {
    const parents = (parentsOf.get(id) ?? []).filter((p) => xOf.has(p));
    if (!parents.length || !xOf.has(id)) continue;
    const g = gen.get(id)!;
    const key = `${[...parents].sort((a, b) => a - b).join("+")}@${g}`;
    let d = drafts.get(key);
    if (!d) {
      const ps = [...parents].sort((a, b) => xOf.get(a)! - xOf.get(b)!);
      // A couple standing side by side: the stem leaves the middle of the
      // line between them. Anyone else: from the bottom of the parent(s).
      const adjacent =
        ps.length === 2 &&
        blockOf.get(ps[0]) === blockOf.get(ps[1]) &&
        Math.abs(blockMembers.get(blockOf.get(ps[0])!)!.indexOf(ps[0]) - blockMembers.get(blockOf.get(ps[1])!)!.indexOf(ps[1])) === 1;
      const stemX = adjacent
        ? (xOf.get(ps[0])! + NODE_W + xOf.get(ps[1])!) / 2
        : ps.reduce((s2, p) => s2 + cx(p), 0) / ps.length;
      d = { key, parents: ps, children: [], adopted: [], stemX, barLo: stemX, barHi: stemX, lane: 0, gen: g, fromCouple: adjacent };
      drafts.set(key, d);
    }
    d.children.push(id);
    if (parents.some((p) => adoptedEdge.has(`${p}>${id}`))) d.adopted.push(id);
    d.barLo = Math.min(d.barLo, cx(id));
    d.barHi = Math.max(d.barHi, cx(id));
  }
  // Lanes per row gap. A family whose stem would come down through another
  // family's bar takes the upper lane, so stems don't cut across bars; then
  // each bar takes the first lane where nothing is within BAR_CLEARANCE.
  const lanesIn = new Map<number, number>();
  const byGen = new Map<number, Draft[]>();
  for (const d of drafts.values()) (byGen.get(d.gen) ?? byGen.set(d.gen, []).get(d.gen)!).push(d);
  for (const [g, list] of byGen) {
    const inside = (d: Draft) =>
      list.filter((o) => o !== d && d.stemX > o.barLo && d.stemX < o.barHi).length;
    const lanes: Draft[][] = [];
    [...list]
      .sort((a, b) => inside(b) - inside(a) || a.barLo - b.barLo)
      .forEach((d) => {
        let L = 0;
        while (lanes[L]?.some((o) => !(d.barLo > o.barHi + BAR_CLEARANCE || d.barHi < o.barLo - BAR_CLEARANCE))) L++;
        (lanes[L] ??= []).push(d);
        d.lane = L;
      });
    lanesIn.set(g, Math.max(1, lanes.length));
  }
  const rowY: number[] = [];
  for (let g = 0; g <= maxGen; g++)
    rowY[g] = g === 0 ? 0 : rowY[g - 1] + NODE_H + ROW_GAP + ((lanesIn.get(g) ?? 1) - 1) * LANE_GAP;

  const pos = new Map<number, { x: number; y: number }>();
  for (const id of ids) pos.set(id, { x: xOf.get(id)!, y: rowY[gen.get(id)!] });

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

  const families: Family[] = [...drafts.values()].map((d) => {
    const parentRowBottom = rowY[d.gen - 1] !== undefined ? rowY[d.gen - 1] + NODE_H : rowY[d.gen] - ROW_GAP;
    const n = lanesIn.get(d.gen) ?? 1;
    const gapH = rowY[d.gen] - parentRowBottom;
    const barY = parentRowBottom + (gapH - (n - 1) * LANE_GAP) / 2 + d.lane * LANE_GAP;
    const parentY = Math.max(...d.parents.map((p) => rowY[gen.get(p)!]));
    return {
      key: d.key,
      parents: d.parents,
      children: d.children.sort((a, b) => xOf.get(a)! - xOf.get(b)!),
      adopted: d.adopted,
      stemX: d.stemX - minX + PAD,
      stemY: (d.fromCouple ? parentY + NODE_H / 2 : parentY + NODE_H) - minY + PAD,
      barY: barY - minY + PAD,
      barLo: d.barLo - minX + PAD,
      barHi: d.barHi - minX + PAD,
      lane: d.lane,
    };
  });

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

  return { nodes, couples, childLinks, families, width, height };
}

type Contour = Map<number, [number, number]>; // row → [left edge, right edge]

/**
 * Bottom-up layout of a forest of blocks (Reingold–Tilford style). Each
 * block's subtree is built from its children's: they are pushed together
 * until their outlines on every row keep the gap (siblings 34px, cousins
 * 64px), then the block is centred so the stem from its couple lands on the
 * middle of the children's bar. Writes absolute block centres into `center`.
 */
function tidyLayout(ctx: {
  rows: number[][];
  blockMembers: Map<number, number[]>;
  blockChildren: Map<number, Set<number>>;
  blockParents: Map<number, Set<number>>;
  blockGen: Map<number, number>;
  blockWidth: (b: number) => number;
  orderIndex: Map<number, number>;
  parentsOf: Map<number, number[]>;
  center: Map<number, number>;
}) {
  const { rows, blockMembers, blockChildren, blockParents, blockGen, blockWidth, orderIndex, parentsOf, center } = ctx;
  const memberOffset = (b: number, id: number) =>
    -blockWidth(b) / 2 + blockMembers.get(b)!.indexOf(id) * (NODE_W + COUPLE_GAP) + NODE_W / 2;

  // Merge `right` into `left`, returning how far right had to move.
  const separation = (left: Contour, right: Contour, rowGap: (g: number) => number) => {
    let shift = -Infinity;
    for (const [g, [lo]] of right) {
      const l = left.get(g);
      if (l) shift = Math.max(shift, l[1] + rowGap(g) - lo);
    }
    return shift === -Infinity ? 0 : shift;
  };
  const addContour = (into: Contour, from: Contour, dx: number) => {
    for (const [g, [lo, hi]] of from) {
      const cur = into.get(g);
      into.set(g, cur ? [Math.min(cur[0], lo + dx), Math.max(cur[1], hi + dx)] : [lo + dx, hi + dx]);
    }
  };

  // Relative centres (to the subtree's own block) + outline per subtree.
  const rel = new Map<number, Map<number, number>>();
  const outline = new Map<number, Contour>();
  const build = (b: number, seen: Set<number>): void => {
    if (rel.has(b) || seen.has(b)) return;
    seen.add(b);
    const g = blockGen.get(b)!;
    const kids = [...(blockChildren.get(b) ?? [])]
      .filter((k) => !seen.has(k))
      .sort((x, y) => (orderIndex.get(x) ?? 0) - (orderIndex.get(y) ?? 0));
    const w = blockWidth(b);
    const pos = new Map<number, number>([[b, 0]]);
    const shape: Contour = new Map([[g, [-w / 2, w / 2]]]);
    if (kids.length) {
      kids.forEach((k) => build(k, seen));
      // Lay the children's subtrees side by side.
      const acc: Contour = new Map();
      const kidX = new Map<number, number>();
      kids.forEach((k, i) => {
        const dx = i === 0 ? 0 : separation(acc, outline.get(k)!, (row) => (row === g + 1 ? BLOCK_GAP : FAMILY_GAP));
        kidX.set(k, dx);
        addContour(acc, outline.get(k)!, dx);
      });
      // Each couple's stem lands on the middle of its own children's bar;
      // with remarriages, the block takes the average fit.
      const members = blockMembers.get(b)!;
      const fams = new Map<string, { stem: number; lo: number; hi: number }>();
      for (const k of kids) {
        for (const m of blockMembers.get(k)!) {
          const ps = (parentsOf.get(m) ?? []).filter((p) => members.includes(p));
          if (!ps.length) continue;
          const key = [...ps].sort((a, c) => a - c).join("+");
          const offs = ps.map((p) => memberOffset(b, p));
          const stem = offs.reduce((a, c) => a + c, 0) / offs.length;
          const x = kidX.get(k)! + memberOffset(k, m);
          const f = fams.get(key) ?? fams.set(key, { stem, lo: x, hi: x }).get(key)!;
          f.lo = Math.min(f.lo, x);
          f.hi = Math.max(f.hi, x);
        }
      }
      const fits = [...fams.values()].map((f) => (f.lo + f.hi) / 2 - f.stem);
      const at = fits.length ? fits.reduce((a, c) => a + c, 0) / fits.length : 0;
      for (const k of kids) {
        const dx = kidX.get(k)! - at;
        for (const [blk, x] of rel.get(k)!) pos.set(blk, x + dx);
        addContour(shape, outline.get(k)!, dx);
      }
    }
    rel.set(b, pos);
    outline.set(b, shape);
  };

  const roots: number[] = [];
  for (const row of rows) for (const b of row) if (!(blockParents.get(b)?.size)) roots.push(b);
  const seen = new Set<number>();
  const forest: Contour = new Map();
  let first = true;
  for (const r of roots) {
    build(r, seen);
    const dx = first ? 0 : separation(forest, outline.get(r)!, () => FAMILY_GAP);
    first = false;
    addContour(forest, outline.get(r)!, dx);
    for (const [blk, x] of rel.get(r)!) center.set(blk, x + dx);
  }
}

/** A dashed "not filled in yet" box where a parent is missing (pedigree). */
export interface Placeholder {
  key: string;
  /** The person whose parent this is. */
  childId: number;
  role: "father" | "mother";
  x: number;
  y: number;
}

/**
 * Leluhur (ancestors): a pedigree. The person stands at the bottom centre,
 * father on the left and mother on the right, each one's parents above
 * them, and so on up. Only direct ancestors are drawn. A missing parent
 * below the deepest known generation becomes a placeholder, so both sides
 * of the family stay balanced.
 */
export function computePedigreeLayout(
  people: Person[],
  relationships: Relationship[],
  focusId: number
): TreeLayout {
  const byId = new Map(people.map((p) => [p.id, p]));
  const empty: TreeLayout = { nodes: [], couples: [], childLinks: [], families: [], width: 0, height: 0, placeholders: [], ghostCouples: [] };
  if (!byId.has(focusId)) return empty;
  const parentsOf = new Map<number, number[]>();
  const adoptedEdge = new Set<string>();
  for (const r of relationships) {
    if (r.type !== "parent_child" || !byId.has(r.person_a) || !byId.has(r.person_b)) continue;
    push(parentsOf, r.person_b, r.person_a);
    if (r.is_biological === false) adoptedEdge.add(`${r.person_a}>${r.person_b}`);
  }

  // Father left, mother right; unknown genders fill whichever side is free.
  type Slot = { id: number | null; role: "father" | "mother"; child: number };
  const missing = (id: number): [Slot, Slot] => [
    { id: null, role: "father", child: id },
    { id: null, role: "mother", child: id },
  ];
  const sides = (id: number): [Slot, Slot] | null => {
    const ps = (parentsOf.get(id) ?? []).slice(0, 2);
    if (!ps.length) return null;
    let father: number | null = null;
    let mother: number | null = null;
    for (const p of ps) {
      const gnd = byId.get(p)!.gender;
      if (gnd === "male" && father == null) father = p;
      else if (gnd === "female" && mother == null) mother = p;
    }
    for (const p of ps) {
      if (p === father || p === mother) continue;
      if (father == null) father = p;
      else if (mother == null) mother = p;
    }
    return [
      { id: father, role: "father", child: id },
      { id: mother, role: "mother", child: id },
    ];
  };

  // Depth of the deepest known ancestor, to know how far to balance.
  const depthOf = (id: number, seen: Set<number>): number => {
    if (seen.has(id)) return 0;
    seen.add(id);
    const ps = parentsOf.get(id) ?? [];
    return ps.length ? 1 + Math.max(...ps.map((p) => depthOf(p, seen))) : 0;
  };
  const maxDepth = Math.max(1, depthOf(focusId, new Set()));

  // Subtree outline per depth (0 = the person), relative to the person.
  type Sub = { pos: Map<string, number>; shape: Map<number, [number, number]> };
  const used = new Set<number>();
  const slotKey = (s: Slot) => (s.id != null ? `p${s.id}` : `x${s.child}${s.role[0]}`);
  const build = (id: number | null, key: string, depth: number): Sub => {
    const pos = new Map<string, number>([[key, 0]]);
    const shape = new Map<number, [number, number]>([[depth, [-NODE_W / 2, NODE_W / 2]]]);
    if (id == null || depth >= maxDepth || used.has(id)) return { pos, shape };
    used.add(id);
    const pair = sides(id);
    // Below the deepest known generation, a missing couple is drawn as two
    // placeholders so the other side doesn't stand alone.
    const slots = pair ?? missing(id);
    const subs = slots.map((s) => build(s.id, slotKey(s), depth + 1));
    // Father's side, then mother's, pushed together: spouses 14px apart on
    // their own row, separate families 64px apart above it.
    let shift = -Infinity;
    for (const [d, [lo]] of subs[1].shape) {
      const l = subs[0].shape.get(d);
      if (l) shift = Math.max(shift, l[1] + (d === depth + 1 ? COUPLE_GAP : FAMILY_GAP) - lo);
    }
    const right = shift === -Infinity ? NODE_W + COUPLE_GAP : shift;
    // The person stands under the middle of the couple line.
    const mid = right / 2;
    const place = (sub: Sub, dx: number) => {
      for (const [k, x] of sub.pos) pos.set(k, x + dx - mid);
      for (const [d, [lo, hi]] of sub.shape) {
        const cur = shape.get(d);
        shape.set(d, cur ? [Math.min(cur[0], lo + dx - mid), Math.max(cur[1], hi + dx - mid)] : [lo + dx - mid, hi + dx - mid]);
      }
    };
    place(subs[0], 0);
    place(subs[1], right);
    return { pos, shape };
  };
  const tree = build(focusId, `p${focusId}`, 0);

  // Rows: the person at the bottom, eldest generation on top.
  const ROW = NODE_H + ROW_GAP;
  const depthByKey = new Map<string, number>();
  const placeholders: Placeholder[] = [];
  const families: Family[] = [];
  const couples: CoupleLink[] = [];
  const childLinks: ChildLink[] = [];
  const ghostCouples: { x1: number; x2: number; y: number }[] = [];
  const walk = (id: number, depth: number, seen: Set<number>) => {
    depthByKey.set(`p${id}`, depth);
    if (seen.has(id) || depth >= maxDepth) return;
    seen.add(id);
    const pair = sides(id) ?? missing(id);
    for (const s of pair) {
      if (s.id != null) walk(s.id, depth + 1, seen);
      else depthByKey.set(slotKey(s), depth + 1);
    }
  };
  walk(focusId, 0, new Set());

  const minX = Math.min(...[...tree.pos.values()]) - NODE_W / 2;
  const X = (key: string) => tree.pos.get(key)! - minX + PAD;
  const Y = (key: string) => (maxDepth - depthByKey.get(key)!) * ROW + PAD;
  const nodes: LayoutNode[] = [];
  for (const [key] of tree.pos) {
    if (!depthByKey.has(key)) continue;
    if (key.startsWith("p")) {
      const id = Number(key.slice(1));
      nodes.push({ id, person: byId.get(id)!, x: X(key) - NODE_W / 2, y: Y(key) });
    } else {
      const child = Number(key.slice(1, -1));
      placeholders.push({ key, childId: child, role: key.endsWith("f") ? "father" : "mother", x: X(key) - NODE_W / 2, y: Y(key) });
    }
  }
  // Lines: a couple line between the two parents (to a placeholder too),
  // and a stem from its middle down to the child.
  const seenFam = new Set<number>();
  for (const n of nodes) {
    if (seenFam.has(n.id) || (n.id !== focusId && !depthByKey.has(`p${n.id}`))) continue;
    seenFam.add(n.id);
    const depth = depthByKey.get(`p${n.id}`)!;
    if (depth >= maxDepth) continue;
    const pair = sides(n.id) ?? missing(n.id);
    const keys = pair.map(slotKey);
    if (!keys.every((k) => tree.pos.has(k))) continue;
    const real = pair.map((s) => s.id).filter((x): x is number => x != null);
    const childX = X(`p${n.id}`);
    const parentY = Y(keys[0]);
    if (real.length === 2) couples.push({ a: real[0], b: real[1] });
    else ghostCouples.push({ x1: X(keys[0]) + NODE_W / 2, x2: X(keys[1]) - NODE_W / 2, y: parentY + NODE_H / 2 });
    if (real.length) childLinks.push({ child: n.id, parents: real });
    families.push({
      key: `ped${n.id}`,
      parents: real,
      children: [n.id],
      adopted: real.some((p) => adoptedEdge.has(`${p}>${n.id}`)) ? [n.id] : [],
      stemX: childX,
      stemY: parentY + NODE_H / 2,
      barY: parentY + NODE_H + ROW_GAP / 2,
      barLo: childX,
      barHi: childX,
      lane: 0,
      dashed: real.length === 0,
    });
  }
  const all = [...nodes.map((n) => n.x), ...placeholders.map((p) => p.x)];
  const width = Math.max(...all) + NODE_W + PAD;
  const height = maxDepth * ROW + NODE_H + 2 * PAD;
  return { nodes, couples, childLinks, families, width, height, placeholders, ghostCouples };
}
