import type { Coparent, Person, Relationship } from "./types";

/** "Daftar": the tree as text, generation by generation, for small phones, screen readers and browsers without
 * JavaScript. Pure: the server and the client render the same list. */
export interface ListChild {
  id: number;
  /** Place among the children of the same parents (the order the tree draws); null for an only child. */
  nth: number | null;
  /** True when this person has a block of their own further down ("Lihat keluarga"). */
  family: boolean;
}
export interface ListUnion {
  /** The other parent or spouse; null when nobody else is recorded. */
  partner: number | null;
  children: ListChild[];
}
export interface ListBlock {
  head: number;
  unions: ListUnion[];
}
export interface ListGeneration {
  n: number; // 1 = the oldest
  /** 1940 for "1940-an", from the earliest birth year a visitor may know; null when there is none. */
  decade: number | null;
  people: number;
  blocks: ListBlock[];
}

type Pair = [number, number | null];
const keyOf = ([a, b]: Pair) => (b == null ? `${a}` : a < b ? `${a}:${b}` : `${b}:${a}`);

/** `parentsOf(child)`: the parents the tree draws the child under (lib/lineage.ts drawnParents). */
export function shareList(
  people: Person[],
  relationships: Relationship[],
  coparents: Coparent[],
  parentsOf: (child: number) => number[],
  rootId: number | null = null
): ListGeneration[] {
  const byId = new Map(people.filter((p) => !p.is_archived).map((p) => [p.id, p]));
  const parents = new Map([...byId.keys()].map((id) => [id, parentsOf(id).filter((p) => byId.has(p)).slice(0, 2)]));
  const unions = new Map<string, { pair: Pair; children: number[]; rank: Record<number, number> }>();
  const union = (pair: Pair) => {
    const k = keyOf(pair);
    if (!unions.has(k)) unions.set(k, { pair, children: [], rank: {} });
    return unions.get(k)!;
  };
  for (const r of relationships)
    if (r.type === "spouse" && byId.has(r.person_a) && byId.has(r.person_b)) Object.assign(union([r.person_a, r.person_b]).rank, r.marriage_rank);
  for (const c of coparents) if (byId.has(c.person_a) && byId.has(c.person_b)) Object.assign(union([c.person_a, c.person_b]).rank, c.marriage_rank);
  for (const [child, ps] of parents) if (ps.length) union([ps[0], ps[1] ?? null]).children.push(child);

  const partners = new Map<number, Set<number>>();
  for (const { pair: [a, b] } of unions.values())
    if (b != null) for (const [x, y] of [[a, b], [b, a]]) partners.set(x, (partners.get(x) ?? new Set()).add(y));

  // Generation = one below the lower parent; someone who married in stands beside their partner.
  const gen = new Map<number, number>();
  const depth = (id: number, seen: Set<number>): number => {
    if (gen.has(id)) return gen.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const ps = parents.get(id)!;
    const d = ps.length ? 1 + Math.max(...ps.map((p) => depth(p, seen))) : 0;
    gen.set(id, d);
    return d;
  };
  for (const id of byId.keys()) depth(id, new Set());
  for (let moved = true, i = 0; moved && i < 50; i++) {
    moved = false;
    for (const [id, ps] of parents) {
      const at = Math.max(ps.length ? 1 + Math.max(...ps.map((p) => gen.get(p)!)) : 0, ...(ps.length ? [] : [...(partners.get(id) ?? [])].map((p) => gen.get(p)!)));
      if (at > gen.get(id)!) { gen.set(id, at); moved = true; }
    }
  }

  // One block per head. The head of a couple: who has more unions, then who has parents here, then the man, then the lower id.
  const weight = (id: number) => [-[...unions.values()].filter((u) => u.pair.includes(id)).length, parents.get(id)!.length ? 0 : 1, byId.get(id)!.gender === "male" ? 0 : 1, id];
  const less = (a: number[], b: number[]) => a.map((x, i) => x - b[i]).find((d) => d) ?? 0;
  const blocks = new Map<number, ListBlock>();
  const open = (id: number) => {
    if (!blocks.has(id)) blocks.set(id, { head: id, unions: [] });
    return blocks.get(id)!;
  };
  const place = (id: number) => byId.get(id)!.sibling_rank ?? byId.get(id)!.birth_order ?? 999;
  const headOf = new Map<string, number>();
  for (const [k, { pair: [a, b] }] of unions) headOf.set(k, b == null || less(weight(a), weight(b)) < 0 ? a : b);
  for (const [k, u] of [...unions].sort(([ka, x], [kb, y]) => {
    const h = headOf.get(ka)!;
    return h - headOf.get(kb)! || (x.rank[h] ?? 999) - (y.rank[h] ?? 999) || (x.pair[1] == null ? 1 : 0) - (y.pair[1] == null ? 1 : 0);
  })) {
    const h = headOf.get(k)!;
    const kids = u.children.sort((x, y) => place(x) - place(y) || x - y);
    open(h).unions.push({
      partner: u.pair.find((p) => p != null && p !== h) ?? null,
      children: kids.map((id, i) => ({ id, nth: kids.length > 1 ? i + 1 : null, family: false })),
    });
  }
  // Nobody is left out: a person without family of their own stays a child's row, or gets a block alone.
  for (const id of byId.keys()) if (!parents.get(id)!.length && !partners.get(id)?.size) open(id);
  const listed = new Set([...blocks.values()].flatMap((b) => [b.head, ...b.unions.map((u) => u.partner)]));
  for (const b of blocks.values()) for (const u of b.unions) for (const c of u.children) c.family = listed.has(c.id);

  // Left to right as in the tree: blocks follow their parents' block, then birth order; the link's root comes first.
  const out: ListGeneration[] = [];
  const seat = new Map<number, number>();
  for (let n = 0; n <= Math.max(-1, ...gen.values()); n++) {
    const here = [...byId.keys()].filter((id) => gen.get(id) === n);
    const order = (id: number) => {
      const own = parents.get(id)!.map((p) => seat.get(p)).filter((x): x is number => x != null);
      return [id === rootId ? 0 : 1, own.length ? Math.min(...own) : 1e6, place(id), id];
    };
    const mine = [...blocks.values()].filter((b) => gen.get(b.head) === n).sort((a, b) => less(order(a.head), order(b.head)));
    mine.forEach((b, i) => [b.head, ...b.unions.map((u) => u.partner)].forEach((id) => id != null && !seat.has(id) && seat.set(id, i)));
    const years = here.map((id) => byId.get(id)!.birth_date).filter((d): d is string => !!d).map((d) => Number(d.slice(0, 4)));
    if (here.length) out.push({ n: n + 1, decade: years.length ? Math.floor(Math.min(...years) / 10) * 10 : null, people: here.length, blocks: mine });
  }
  return out;
}

const ROMAN: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export const roman = (n: number): string => {
  for (const [v, s] of ROMAN) if (n >= v) return s + roman(n - v);
  return "";
};
