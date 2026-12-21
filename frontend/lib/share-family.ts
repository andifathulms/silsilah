import type { Person, Relationship } from "./types";

/**
 * Family facts for the public share page, computed from the people and
 * relationships the share payload already holds (so a branch link never
 * reaches outside its branch, and no extra requests are needed).
 */
export interface ShareGraph {
  byId: Map<number, Person>;
  parents: Map<number, number[]>;
  children: Map<number, number[]>;
  spouses: Map<number, number[]>;
  rels: Relationship[];
}

function push(m: Map<number, number[]>, k: number, v: number) {
  const a = m.get(k);
  if (!a) m.set(k, [v]);
  else if (!a.includes(v)) a.push(v);
}

export function shareGraph(people: Person[], relationships: Relationship[]): ShareGraph {
  const byId = new Map(people.map((p) => [p.id, p]));
  const parents = new Map<number, number[]>();
  const children = new Map<number, number[]>();
  const spouses = new Map<number, number[]>();
  const rels = relationships.filter((r) => byId.has(r.person_a) && byId.has(r.person_b));
  for (const r of rels) {
    if (r.type === "parent_child") {
      push(children, r.person_a, r.person_b);
      push(parents, r.person_b, r.person_a);
    } else {
      push(spouses, r.person_a, r.person_b);
      push(spouses, r.person_b, r.person_a);
    }
  }
  return { byId, parents, children, spouses, rels };
}

const birthKey = (p: Person | undefined) =>
  `${p?.birth_order != null ? String(p.birth_order).padStart(3, "0") : "999"}${p?.birth_date ?? "9999"}`;

function people(g: ShareGraph, ids: number[]): Person[] {
  return ids.map((id) => g.byId.get(id)).filter(Boolean) as Person[];
}

export interface Relatives {
  parents: Person[];
  spouses: Person[];
  children: Person[];
  siblingsFull: Person[];
  siblingsHalf: Person[];
}

export function relativesOf(g: ShareGraph, id: number): Relatives {
  const myParents = g.parents.get(id) ?? [];
  const full: number[] = [];
  const half: number[] = [];
  const seen = new Set<number>([id]);
  for (const par of myParents)
    for (const sib of g.children.get(par) ?? []) {
      if (seen.has(sib)) continue;
      seen.add(sib);
      const theirs = g.parents.get(sib) ?? [];
      const shared = theirs.filter((x) => myParents.includes(x)).length;
      if (shared >= 2 && myParents.length >= 2) full.push(sib);
      else half.push(sib);
    }
  const byBirth = (a: Person, b: Person) => birthKey(a).localeCompare(birthKey(b));
  return {
    parents: people(g, myParents),
    spouses: people(g, g.spouses.get(id) ?? []),
    children: people(g, g.children.get(id) ?? []).sort(byBirth),
    siblingsFull: people(g, full).sort(byBirth),
    siblingsHalf: people(g, half).sort(byBirth),
  };
}

/** Among how many children "anak ke-n" counts: all children of the parent who has the most (spec-kinship §3.2, B8). */
export function birthScope(g: ShareGraph, id: number): number {
  const counts = (g.parents.get(id) ?? []).map((p) => [...g.parents.values()].filter((list) => list.includes(p)).length);
  return Math.max(1, ...counts);
}

/** "Anak ke-2 dari 4": position among the children of the same parents. */
export function birthPosition(g: ShareGraph, id: number): { n: number; of: number } | null {
  const me = g.byId.get(id);
  const r = relativesOf(g, id);
  const of = birthScope(g, id);
  if (of < 2) return null;
  if (me?.birth_order) return { n: me.birth_order, of: Math.max(of, me.birth_order) };
  // Only infer the position when every child counted is a full sibling with an order or a date.
  if (of !== r.siblingsFull.length + 1) return null;
  const all = [me!, ...r.siblingsFull];
  if (all.some((p) => p.birth_order == null && !p.birth_date)) return null;
  all.sort((a, b) => birthKey(a).localeCompare(birthKey(b)));
  return { n: all.findIndex((p) => p.id === id) + 1, of };
}

const yearOf = (d: string | null | undefined) => (d ? Number(d.slice(0, 4)) : null);

export interface LifeMoment {
  kind: "born" | "married" | "firstChild" | "died";
  year: number;
  /** "married": the partner of that marriage. */
  partner?: number;
}

/** A few dated moments of a life, oldest first; one per dated marriage; empty when nothing is dated. */
export function lifeMoments(g: ShareGraph, id: number): LifeMoment[] {
  const p = g.byId.get(id);
  if (!p) return [];
  const out: LifeMoment[] = [];
  const born = yearOf(p.birth_date);
  if (born) out.push({ kind: "born", year: born });
  for (const r of g.rels) {
    if (r.type !== "spouse" || (r.person_a !== id && r.person_b !== id)) continue;
    const year = yearOf(r.start_date);
    if (year) out.push({ kind: "married", year, partner: r.person_a === id ? r.person_b : r.person_a });
  }
  const firstChild = (g.children.get(id) ?? [])
    .map((c) => yearOf(g.byId.get(c)?.birth_date))
    .filter((y): y is number => !!y)
    .sort((a, b) => a - b)[0];
  if (firstChild) out.push({ kind: "firstChild", year: firstChild });
  const died = yearOf(p.death_date);
  if (died) out.push({ kind: "died", year: died });
  return out.sort((a, b) => a.year - b.year);
}

/** Generation row (0 = the oldest) for everyone, by longest chain of ancestors. */
export function generationOf(g: ShareGraph): Map<number, number> {
  const memo = new Map<number, number>();
  const depth = (id: number, stack: Set<number>): number => {
    const known = memo.get(id);
    if (known != null) return known;
    if (stack.has(id)) return 0;
    stack.add(id);
    const ps = g.parents.get(id) ?? [];
    const d = ps.length ? Math.max(...ps.map((x) => depth(x, stack) + 1)) : 0;
    stack.delete(id);
    memo.set(id, d);
    return d;
  };
  for (const id of g.byId.keys()) depth(id, new Set());
  // A spouse who married in sits in their partner's generation.
  for (const [id, sps] of g.spouses)
    if (!(g.parents.get(id)?.length))
      memo.set(id, Math.max(memo.get(id) ?? 0, ...sps.map((s) => memo.get(s) ?? 0)));
  return memo;
}

export interface TreeStats {
  people: number;
  generations: number;
  /** Earliest birth year anyone visible has (living people's are hidden). */
  since: number | null;
}

export function treeStats(g: ShareGraph): TreeStats {
  const gens = generationOf(g);
  let since: number | null = null;
  for (const p of g.byId.values()) {
    const y = yearOf(p.birth_date);
    if (y && (since == null || y < since)) since = y;
  }
  return {
    people: g.byId.size,
    generations: g.byId.size ? Math.max(...gens.values()) + 1 : 0,
    since,
  };
}

export interface KinStruct {
  kind: string;
  up: number;
  down: number;
  gender: string;
}

function genderCode(g: string | null | undefined): string {
  const v = (g ?? "").toLowerCase();
  if (v.startsWith("m")) return "M";
  if (v.startsWith("f") || v.startsWith("w")) return "F";
  return "";
}

function ancestorDepths(g: ShareGraph, start: number): Map<number, number> {
  const depths = new Map<number, number>([[start, 0]]);
  let frontier = [start];
  let d = 0;
  while (frontier.length) {
    d += 1;
    const next: number[] = [];
    for (const id of frontier)
      for (const par of g.parents.get(id) ?? [])
        if (!depths.has(par)) {
          depths.set(par, d);
          next.push(par);
        }
    frontier = next;
  }
  return depths;
}

/**
 * How `other` relates to `person`, in the same shape as the members'
 * calculator (people/relationship_utils.py), so kinLabel can name it.
 * Walks only the edges inside this share.
 */
export function kinStruct(g: ShareGraph, person: number, other: number): KinStruct {
  const gender = genderCode(g.byId.get(other)?.gender);
  if (person === other) return { kind: "self", up: 0, down: 0, gender };
  if ((g.spouses.get(person) ?? []).includes(other)) return { kind: "spouse", up: 0, down: 0, gender };
  const da = ancestorDepths(g, person);
  const db = ancestorDepths(g, other);
  let best: number | null = null;
  for (const [id, a] of da) {
    const b = db.get(id);
    if (b == null) continue;
    if (best == null) {
      best = id;
      continue;
    }
    const ba = da.get(best)!;
    const bb = db.get(best)!;
    if (a + b < ba + bb || (a + b === ba + bb && Math.max(a, b) < Math.max(ba, bb))) best = id;
  }
  if (best == null) return { kind: "unrelated", up: 0, down: 0, gender };
  const up = da.get(best)!;
  const down = db.get(best)!;
  const kind =
    up === 0
      ? "descendant"
      : down === 0
        ? "ancestor"
        : up === 1 && down === 1
          ? "sibling"
          : down === 1
            ? "pibling"
            : up === 1
              ? "nibling"
              : "cousin";
  return { kind, up, down, gender };
}

