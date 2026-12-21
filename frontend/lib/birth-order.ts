import type { Person } from "./types";

export type OrderedChild = Pick<Person, "id" | "birth_order" | "birth_date">;

/**
 * Children as the tree draws them (engine rule B): "anak ke-N" takes the Nth
 * place; the others fill the free places by birth date, undated last, then id.
 */
export function displayOrder<C extends OrderedChild>(children: C[]): C[] {
  const byDate = (a: C, b: C) => {
    const x = a.birth_date ?? "~";
    const y = b.birth_date ?? "~";
    return x < y ? -1 : x > y ? 1 : a.id - b.id;
  };
  const rest = children.filter((c) => c.birth_order == null).sort(byDate);
  const numbered = children.filter((c) => c.birth_order != null).sort((a, b) => a.birth_order! - b.birth_order! || byDate(a, b));
  const out: C[] = [];
  let i = 0;
  let j = 0;
  while (i < numbered.length || j < rest.length) {
    if (i < numbered.length && (j >= rest.length || numbered[i].birth_order! - 1 <= out.length)) out.push(numbered[i++]);
    else out.push(rest[j++]);
  }
  return out;
}

/** Where a new child lands when nobody says otherwise: last, or by birth date when one is given. */
export function naturalPosition(existing: OrderedChild[], birthDate: string | null): number {
  if (!birthDate) return existing.length;
  let at = 0;
  existing.forEach((c, i) => {
    if (c.birth_date && c.birth_date <= birthDate) at = i + 1;
  });
  return existing.some((c) => c.birth_date) ? at : existing.length;
}

export interface BirthOrderPlan {
  /** birth_order of each new child, or null when the order needs no numbers. */
  created: (number | null)[];
  /** Existing children whose number changes. */
  updates: { id: number; birth_order: number }[];
  /** "anak ke-{n}" of the first new child. */
  first: number;
}

/**
 * Numbers for `newCount` children put in at `position` (0 = eldest) among
 * `existing` (in displayOrder). Numbers are written only when someone is
 * already numbered or the reader moved the child away from `natural`; then
 * everyone gets one, 1..n, so the order never depends on when people were added.
 */
export function planBirthOrder(
  existing: OrderedChild[],
  newCount: number,
  position: number,
  natural: number = existing.length
): BirthOrderPlan {
  const at = Math.min(Math.max(position, 0), existing.length);
  if (at === natural && existing.every((c) => c.birth_order == null))
    return { created: Array(newCount).fill(null), updates: [], first: at + 1 };
  const updates: BirthOrderPlan["updates"] = [];
  let shared = 0;
  existing.forEach((c, i) => {
    const prev = existing[i - 1];
    // Twins share a number; they keep sharing one unless the new child goes between them.
    const twin = prev && i !== at && c.birth_order != null && c.birth_order === prev.birth_order;
    if (!twin) shared = i < at ? i + 1 : i + newCount + 1;
    if (c.birth_order !== shared) updates.push({ id: c.id, birth_order: shared });
  });
  return { created: Array.from({ length: newCount }, (_, k) => at + k + 1), updates, first: at + 1 };
}
