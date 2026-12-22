import type { Person, Relationship } from "./types";

/** Lower-case, no titles or punctuation: "H. Siti Aminah" ~ "siti aminah". */
export function normName(s: string) {
  return s
    .toLowerCase()
    .replace(/\b(h|hj|dr|ir|raden|rd|r)\.?\s+/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Everyone directly linked to a person (parents, children, spouses). */
function linkedTo(id: number, relationships: Relationship[]) {
  const out = new Set<number>();
  for (const r of relationships) {
    if (r._pending) continue;
    if (r.person_a === id) out.add(r.person_b);
    else if (r.person_b === id) out.add(r.person_a);
  }
  return out;
}

/**
 * People who are probably the same as `person`: the same name (titles and
 * punctuation aside) and at least one relative in common, so two cousins
 * who happen to share a name aren't flagged. The usual cause is someone
 * added twice, once under one parent and once under both.
 */
export function likelyDuplicates(person: Person, people: Person[], relationships: Relationship[]): Person[] {
  const name = normName(person.name);
  if (name.length < 3 || person.id < 0) return [];
  if (person.is_placeholder) return [];
  const mine = linkedTo(person.id, relationships);
  return people.filter((p) => {
    if (p.id === person.id || p.id < 0 || p.is_archived || p.is_placeholder || normName(p.name) !== name) return false;
    const theirs = linkedTo(p.id, relationships);
    if (mine.has(p.id)) return false; // parent/child/spouse of each other: not one person
    for (const id of theirs) if (mine.has(id)) return true;
    return false;
  });
}
