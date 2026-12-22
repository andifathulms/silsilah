import type { Person, Relationship } from "./types";

/** Family facts the canvas draws from the loaded links, the same rules as people/kinship/graph.py: who is raised (asuh)
 * by whom, and who are twins. Who hangs from whom is the engine's (lib/tree-layout.ts choosePrimary). */

export const linkKey = (parent: number, child: number) => `${parent}>${child}`;

/** Links that say "diasuh": "{parent}>{child}". Hidden ones (redacted, `is_biological` null) are not in it. */
export function raisedLinks(relationships: Relationship[]): Set<string> {
  const out = new Set<string>();
  for (const r of relationships)
    if (r.type === "parent_child" && r.is_biological === false && r.nonbio_kind === "raised") out.add(linkKey(r.person_a, r.person_b));
  return out;
}

const exactBirth = (p: Person) => (p.birth_date && (p.birth_date_precision ?? "exact") === "exact" ? p.birth_date : null);

/** Two siblings born together: the same twin_group, or the same exact birth date. A shared birth_order is not enough. */
export const bornTogether = (a: Person, b: Person): boolean =>
  (a.twin_group != null && a.twin_group === b.twin_group) || (exactBirth(a) != null && exactBirth(a) === exactBirth(b));

/** The twin sets of a tree, each in id order: born together and with the same, known biological parents. */
export function twinSets(people: Iterable<Person>, relationships: Relationship[]): number[][] {
  const bio = new Map<number, number[]>();
  for (const r of relationships)
    if (r.type === "parent_child" && !r._pending && r.is_biological !== false) bio.set(r.person_b, [...(bio.get(r.person_b) ?? []), r.person_a]);
  const families = new Map<string, Person[]>();
  for (const p of people) {
    const ps = bio.get(p.id);
    if (!ps || p._pending) continue;
    const key = [...ps].sort((a, b) => a - b).join(":");
    families.set(key, [...(families.get(key) ?? []), p]);
  }
  const out: number[][] = [];
  for (const kids of families.values()) {
    const left = [...kids].sort((a, b) => a.id - b.id);
    while (left.length) {
      const set = [left.shift()!];
      for (let i = 0; i < left.length; i++)
        if (set.some((p) => bornTogether(p, left[i]))) {
          set.push(...left.splice(i, 1));
          i = -1;
        }
      if (set.length > 1) out.push(set.map((p) => p.id).sort((a, b) => a - b));
    }
  }
  return out;
}

type Numbered = Pick<Person, "id" | "birth_order" | "twin_group">;

/** The twin_group to store for people marked as twins (spec-kinship §2.3): their lowest birth order, else one more than
 * any twin_group their siblings use. It only has to be shared inside the set and different from another set's. */
export function twinGroupFor(twins: Numbered[], siblings: Numbered[]): number {
  const orders = twins.map((p) => p.birth_order).filter((n): n is number => n != null && n > 0);
  const inSet = new Set(twins.map((p) => p.id));
  const used = new Set(siblings.filter((p) => !inSet.has(p.id)).map((p) => p.twin_group).filter((n): n is number => n != null));
  const first = orders.length ? Math.min(...orders) : 0;
  if (first && !used.has(first)) return first;
  return Math.min(99, 1 + Math.max(0, ...used));
}

/** The twin sets "Urutan lahir" starts with: child id -> the smallest id of their set. */
export function twinTokens(children: Person[]): Map<number, number> {
  const out = new Map<number, number>();
  children.forEach((c, i) => {
    const with_ = children.slice(0, i).find((p) => bornTogether(p, c));
    const token = with_ ? out.get(with_.id) ?? with_.id : null;
    if (with_ && token != null) out.set(with_.id, token).set(c.id, token);
  });
  return out;
}

/** What "Urutan lahir" saves: twins standing together share the number of the first of them ("2 · 2"), and a set gets
 * one twin_group. Twins known by their equal birth dates need none. Only people whose values change are returned. */
export function numberWithTwins(order: Person[], tokens: Map<number, number>): { id: number; birth_order: number; twin_group: number | null }[] {
  const at = order.map((p, i) => ({ p, token: tokens.get(p.id), birth_order: i + 1 }));
  at.forEach((x, i) => {
    if (i && x.token != null && at[i - 1].token === x.token) x.birth_order = at[i - 1].birth_order;
  });
  const given: Numbered[] = [];
  const groups = new Map<number, number | null>();
  for (const x of at) {
    if (x.token == null || groups.has(x.token)) continue;
    const set = at.filter((y) => y.token === x.token);
    const byDate = set.every((y) => y.p.twin_group == null && exactBirth(y.p) != null && exactBirth(y.p) === exactBirth(set[0].p));
    const group = set.length < 2 || byDate ? null : twinGroupFor(set.map((y) => ({ id: y.p.id, birth_order: y.birth_order, twin_group: null })), given);
    groups.set(x.token, group);
    if (group != null) given.push({ id: x.p.id, birth_order: null, twin_group: group });
  }
  return at
    .map((x) => ({ id: x.p.id, birth_order: x.birth_order, twin_group: x.token == null ? null : groups.get(x.token) ?? null, p: x.p }))
    .filter((x) => x.birth_order !== (x.p.birth_order ?? null) || x.twin_group !== (x.p.twin_group ?? null))
    .map(({ id, birth_order, twin_group }) => ({ id, birth_order, twin_group }));
}
