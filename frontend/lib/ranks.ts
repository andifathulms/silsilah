import type { Coparent, Person, Relationship } from "./types";
import type { LayoutRanks } from "./tree-layout.ts";

/**
 * The engine's ranks (DECISIONS §11.13) from the server's fields: each spouse edge's `marriage_rank`
 * ({personId: n}), each person's `sibling_rank`, and the `coparents` entries (marriages that redaction turned into
 * co-parent links). Fields the payload lacks are left out; an empty object lets the engine order by dates.
 */
export function layoutRanks(p: { people: Person[]; relationships: Relationship[]; coparents?: Coparent[] }): LayoutRanks {
  const out: LayoutRanks = {};
  const marriageRank: Record<number, Record<number, number>> = {};
  for (const r of p.relationships)
    if (r.type === "spouse" && r.marriage_rank && Object.keys(r.marriage_rank).length) marriageRank[r.id] = r.marriage_rank;
  if (Object.keys(marriageRank).length) out.marriageRank = marriageRank;
  const siblingRank: Record<number, number> = {};
  for (const x of p.people) if (x.sibling_rank != null) siblingRank[x.id] = x.sibling_rank;
  if (Object.keys(siblingRank).length) out.siblingRank = siblingRank;
  if (p.coparents?.length)
    out.coparents = p.coparents.map((c) => ({ person_a: c.person_a, person_b: c.person_b, marriage_rank: c.marriage_rank }));
  return out;
}
