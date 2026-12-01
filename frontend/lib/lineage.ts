import type { Person, Relationship } from "./types";

/**
 * Garis keturunan: a silsilah is read from one founding couple downward.
 * People who married in belong to the tree, but their own parents and
 * siblings belong to *their* family's silsilah. This module decides who is
 * in the line being viewed, and how much family each visible person has
 * folded away (shown as a badge that switches the view to that family).
 */
export interface FamilyGraph {
  parents: Map<number, number[]>;
  children: Map<number, number[]>;
  spouses: Map<number, number[]>;
  byId: Map<number, Person>;
}

function push(m: Map<number, number[]>, k: number, v: number) {
  const a = m.get(k);
  if (!a) m.set(k, [v]);
  else if (!a.includes(v)) a.push(v);
}

export function familyGraph(people: Person[], relationships: Relationship[]): FamilyGraph {
  const byId = new Map(people.map((p) => [p.id, p]));
  const parents = new Map<number, number[]>();
  const children = new Map<number, number[]>();
  const spouses = new Map<number, number[]>();
  for (const r of relationships) {
    if (!byId.has(r.person_a) || !byId.has(r.person_b)) continue;
    if (r.type === "parent_child") {
      push(children, r.person_a, r.person_b);
      push(parents, r.person_b, r.person_a);
    } else {
      push(spouses, r.person_a, r.person_b);
      push(spouses, r.person_b, r.person_a);
    }
  }
  return { parents, children, spouses, byId };
}

function walk(start: number[], next: (id: number) => number[]): Set<number> {
  const seen = new Set<number>(start);
  const stack = [...start];
  while (stack.length) {
    const x = stack.pop()!;
    for (const n of next(x)) if (!seen.has(n)) {
      seen.add(n);
      stack.push(n);
    }
  }
  return seen;
}

const descendantsOf = (g: FamilyGraph, ids: number[]) => walk(ids, (x) => g.children.get(x) ?? []);
const ancestorsOf = (g: FamilyGraph, ids: number[]) => walk(ids, (x) => g.parents.get(x) ?? []);

/** Among candidates, the one heading the biggest line (ties: born earliest, then oldest record). */
function pickRoot(g: FamilyGraph, candidates: number[]): number | null {
  let best: number | null = null;
  let bestScore = -1;
  for (const id of candidates) {
    const couple = [id, ...(g.spouses.get(id) ?? [])];
    const score = descendantsOf(g, couple).size;
    const better =
      score > bestScore ||
      (score === bestScore && best != null && (g.byId.get(id)?.birth_date ?? "9999") < (g.byId.get(best)?.birth_date ?? "9999")) ||
      (score === bestScore && best != null && (g.byId.get(id)?.birth_date ?? "9999") === (g.byId.get(best)?.birth_date ?? "9999") && id < best);
    if (better) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

/** The tree's main line: the founder (someone with no parents) heading the most descendants. */
export function defaultRoot(g: FamilyGraph): number | null {
  const tops = [...g.byId.keys()].filter((id) => id > 0 && !(g.parents.get(id)?.length));
  return pickRoot(g, tops);
}

/** The line a person was born into: their founder heading the most descendants. */
export function rootFor(g: FamilyGraph, id: number): number | null {
  const tops = [...ancestorsOf(g, [id])].filter((x) => !(g.parents.get(x)?.length));
  return pickRoot(g, tops.length ? tops : [id]);
}

/**
 * Who is in the line headed by `root`: the root couple, their ancestors
 * (so the founders of each spouse still show above them), every descendant,
 * and the spouses of all of those. Spouses' own parents and siblings are not.
 */
export function lineageSet(g: FamilyGraph, root: number): Set<number> {
  const couple = [root, ...(g.spouses.get(root) ?? [])];
  const set = new Set<number>();
  for (const id of ancestorsOf(g, couple)) set.add(id);
  for (const id of descendantsOf(g, couple)) set.add(id);
  for (const id of [...set]) for (const s of g.spouses.get(id) ?? []) set.add(s);
  return set;
}

/**
 * For each visible person, how many relatives are folded away behind them:
 * hidden people reachable through their parents, children or spouses
 * without passing through anyone visible. Also returns how many people
 * aren't connected to the visible line at all.
 */
export function foldedFamilies(g: FamilyGraph, visible: Set<number>) {
  const counts = new Map<number, number>();
  const reached = new Set<number>();
  const neighbours = (x: number) => [
    ...(g.parents.get(x) ?? []),
    ...(g.children.get(x) ?? []),
    ...(g.spouses.get(x) ?? []),
  ];
  for (const id of visible) {
    const start = neighbours(id).filter((n) => !visible.has(n));
    if (!start.length) continue;
    const hidden = walk(start, (x) => neighbours(x).filter((n) => !visible.has(n)));
    hidden.forEach((h) => reached.add(h));
    counts.set(id, hidden.size);
  }
  let unconnected = 0;
  for (const id of g.byId.keys()) if (!visible.has(id) && !reached.has(id)) unconnected++;
  return { counts, unconnected };
}
