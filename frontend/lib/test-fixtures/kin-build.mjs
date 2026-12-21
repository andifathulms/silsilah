// Turns a family of kin-structures.mjs into API-shaped people and relationships. "public" applies the redaction of
// backend/people/privacy.py that matters to kinship (R1-R5, DECISIONS §11.13).
import { STRUCTURES } from "./kin-structures.mjs";

export function build(tree, audience = "full") {
  const s = STRUCTURES[tree];
  const id = Object.fromEntries(s.people.map(([name], i) => [name, i + 1]));
  const name = Object.fromEntries(s.people.map(([n], i) => [i + 1, n]));
  const people = s.people.map(([n, gender, birth_date, bp, death_date, dp, is_living, birth_order], i) => ({
    id: i + 1, name: n, gender, is_living, birth_order, birth_date, birth_date_precision: bp, death_date, death_date_precision: dp,
  }));
  let rel = 1;
  let relationships = [
    ...s.marriages.map(([a, b, start_date, end_date, end_reason]) => ({ id: rel++, type: "spouse", person_a: id[a], person_b: id[b], start_date, end_date, end_reason, is_biological: true })),
    ...s.edges.map(([a, b, kind]) => ({ id: rel++, type: "parent_child", person_a: id[a], person_b: id[b], is_biological: kind === "bio", nonbio_kind: kind === "bio" ? "" : kind })),
  ];
  if (audience === "public") {
    const living = new Set(people.filter((p) => p.is_living).map((p) => p.id));
    const kinds = (child) => relationships.filter((r) => r.type === "parent_child" && r.person_b === child).map((r) => r.nonbio_kind);
    relationships = relationships.flatMap((r) => {
      if (r.type === "spouse") {
        if (!living.has(r.person_a) && !living.has(r.person_b)) return [r];
        if (living.has(r.person_a) && living.has(r.person_b) && (r.end_date || r.end_reason)) return [];
        return [{ ...r, start_date: null, end_date: null, end_reason: null }];
      }
      if (!living.has(r.person_b)) return [r];
      const all = kinds(r.person_b);
      const primary = all.includes("adopted") ? "adopted" : all.includes("") ? "" : "raised";
      return r.nonbio_kind === primary ? [{ ...r, is_biological: null, nonbio_kind: null }] : [];
    });
    for (const p of people) if (p.is_living) Object.assign(p, { birth_date: null, birth_date_precision: null });
  }
  return { people, relationships, id, name };
}
