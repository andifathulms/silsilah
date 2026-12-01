import type { Relationship } from "./types";

/**
 * Generation arithmetic for the free plan's depth limit, mirrored from the
 * server's people.graph (the server still decides). "Up" = longest chain of
 * ancestors ending at a person (them included); "down" = longest chain of
 * descendants starting at them.
 */
export interface GenerationIndex {
  total: number;
  up: (id: number) => number;
  down: (id: number) => number;
}

export function generationIndex(personIds: number[], relationships: Relationship[]): GenerationIndex {
  const ids = new Set(personIds);
  const parents = new Map<number, number[]>();
  const children = new Map<number, number[]>();
  for (const r of relationships) {
    if (r.type !== "parent_child" || r._pending || !ids.has(r.person_a) || !ids.has(r.person_b)) continue;
    (parents.get(r.person_b) ?? parents.set(r.person_b, []).get(r.person_b)!).push(r.person_a);
    (children.get(r.person_a) ?? children.set(r.person_a, []).get(r.person_a)!).push(r.person_b);
  }
  const memo = (edges: Map<number, number[]>) => {
    const cache = new Map<number, number>();
    const walk = (id: number, seen: Set<number>): number => {
      const hit = cache.get(id);
      if (hit !== undefined) return hit;
      if (seen.has(id)) return 1; // bad data: break the loop
      seen.add(id);
      let best = 0;
      for (const n of edges.get(id) ?? []) best = Math.max(best, walk(n, seen));
      seen.delete(id);
      cache.set(id, best + 1);
      return best + 1;
    };
    return (id: number) => walk(id, new Set());
  };
  const up = memo(parents);
  const down = memo(children);
  let total = 0;
  for (const id of ids) total = Math.max(total, up(id));
  return { total, up, down };
}

export type RelativeKindForLimit = "parent" | "child" | "spouse" | "sibling";

/** Generations the tree would have after adding a NEW person as `kind` of `anchor`. */
export function depthAfterAdding(index: GenerationIndex, anchor: number, kind: RelativeKindForLimit): number {
  if (kind === "parent") return Math.max(index.total, 1 + index.down(anchor));
  if (kind === "child") return Math.max(index.total, index.up(anchor) + 1);
  return index.total; // spouse, sibling: same generation
}
