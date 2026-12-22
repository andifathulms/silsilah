import { fullName } from "./people.ts";
import type { Person, Relationship } from "./types";

/**
 * One normal form for a typed name and a stored one (spec-editor §6.1):
 * "Achmad" = "Ahmad", "Soekarno" = "Sukarno", "Muhammad" = "Muhamad".
 */
export function normalizeName(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’‘`]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/oe/g, "u")
    .replace(/dj/g, "j")
    .replace(/tj/g, "c")
    .replace(/nj/g, "ny")
    .replace(/sj/g, "sy")
    .replace(/ch/g, "kh")
    .replace(/kh/g, "h")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/y\b/g, "i")
    .trim();
}

interface Entry {
  person: Person;
  /** Normal forms: the stored name alone, then the name with its titles and marga. */
  name: string;
  full: string;
  /** Nickname and other names. */
  others: string[];
}

export interface PersonIndex {
  entries: Entry[];
  byId: Map<number, Person>;
  parents: Map<number, number[]>;
  children: Map<number, number[]>;
  spouses: Map<number, number[]>;
}

export interface PersonMatch {
  person: Person;
  /** 0 full-name prefix, 1 word prefix, 2 nickname or other name, 3 inside a word. */
  rank: 0 | 1 | 2 | 3;
}

export interface SearchOptions {
  /** Ties go to people fewer links away from this person. */
  anchorId?: number | null;
  limit?: number;
}

/** Build once per graph version (useMemo). Archived, pending and placeholder-id people are left out. */
export function buildPersonIndex(people: Person[], relationships: Relationship[]): PersonIndex {
  const live = people.filter((p) => p.id > 0 && !p.is_archived);
  const byId = new Map(live.map((p) => [p.id, p]));
  const index: PersonIndex = { entries: [], byId, parents: new Map(), children: new Map(), spouses: new Map() };
  const push = (m: Map<number, number[]>, k: number, v: number) => {
    const list = m.get(k);
    if (!list) m.set(k, [v]);
    else if (!list.includes(v)) list.push(v);
  };
  for (const r of relationships) {
    if (r._pending || !byId.has(r.person_a) || !byId.has(r.person_b)) continue;
    if (r.type === "parent_child") {
      push(index.parents, r.person_b, r.person_a);
      push(index.children, r.person_a, r.person_b);
    } else {
      push(index.spouses, r.person_a, r.person_b);
      push(index.spouses, r.person_b, r.person_a);
    }
  }
  index.entries = live.map((person) => ({
    person,
    name: normalizeName(person.name),
    full: normalizeName([person.title_prefix, person.name, person.marga, person.title_suffix].filter(Boolean).join(" ")),
    others: [person.nickname, ...(person.other_names ?? [])].filter((s): s is string => !!s).map(normalizeName),
  }));
  return index;
}

/** Everyone reachable from `id` through `edges`, not counting `id`. */
export function reach(edges: Map<number, number[]>, id: number): Set<number> {
  const seen = new Set<number>();
  const stack = [...(edges.get(id) ?? [])];
  while (stack.length) {
    const n = stack.pop()!;
    if (n === id || seen.has(n)) continue;
    seen.add(n);
    stack.push(...(edges.get(n) ?? []));
  }
  return seen;
}

function distances(index: PersonIndex, from: number | null | undefined): Map<number, number> {
  const dist = new Map<number, number>();
  if (from == null) return dist;
  dist.set(from, 0);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    for (const edges of [index.parents, index.children, index.spouses])
      for (const n of edges.get(id) ?? [])
        if (!dist.has(n)) {
          dist.set(n, dist.get(id)! + 1);
          queue.push(n);
        }
  }
  return dist;
}

function rankOf(e: Entry, q: string): PersonMatch["rank"] | null {
  if (e.name.startsWith(q) || e.full.startsWith(q)) return 0;
  if (` ${e.full}`.includes(` ${q}`) || ` ${e.name}`.includes(` ${q}`)) return 1;
  if (e.others.some((o) => ` ${o}`.includes(` ${q}`))) return 2;
  if (q.length >= 2 && (e.full.includes(q) || e.others.some((o) => o.includes(q)))) return 3;
  return null;
}

export function searchPeople(index: PersonIndex, query: string, opts: SearchOptions = {}): PersonMatch[] {
  const q = normalizeName(query);
  if (!q) return [];
  const hits: PersonMatch[] = [];
  for (const e of index.entries) {
    const rank = rankOf(e, q);
    if (rank !== null) hits.push({ person: e.person, rank });
  }
  const dist = distances(index, opts.anchorId);
  const far = (m: PersonMatch) => dist.get(m.person.id) ?? Number.MAX_SAFE_INTEGER;
  hits.sort(
    (a, b) =>
      a.rank - b.rank || far(a) - far(b) || (a.person.name < b.person.name ? -1 : a.person.name > b.person.name ? 1 : 0) || a.person.id - b.person.id
  );
  return hits.slice(0, opts.limit ?? 8);
}

/** True when one insertion, deletion or substitution at most turns a into b. */
export function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < s.length && s[i] === l[i]) i++;
  return s.length === l.length ? s.slice(i + 1) === l.slice(i + 1) : s.slice(i) === l.slice(i + 1);
}

/**
 * "Mungkin orang yang sama": people who already carry this name, leaving out
 * the anchor and the anchor's own parents, spouses, children and siblings
 * (the preview already shows them).
 */
export function lookalikes(index: PersonIndex, name: string, anchorId: number): PersonMatch[] {
  const q = normalizeName(name);
  if (q.length < 3) return [];
  const near = new Set([anchorId]);
  for (const edges of [index.parents, index.children, index.spouses]) for (const n of edges.get(anchorId) ?? []) near.add(n);
  for (const p of index.parents.get(anchorId) ?? []) for (const s of index.children.get(p) ?? []) near.add(s);
  const same = (o: string) => o === q || (q.length >= 6 && o.length >= 6 && withinOneEdit(o, q));
  return index.entries
    .filter((e) => !near.has(e.person.id) && !e.person.is_placeholder && [e.name, e.full, ...e.others].some(same))
    .map((e) => ({ person: e.person, rank: 0 as const }))
    .slice(0, 3);
}

/** What tells two people with one name apart, for the caller to put into words. */
export interface Disambiguator {
  kind: "child" | "spouse";
  names: string[];
}

export function disambiguator(index: PersonIndex, id: number): Disambiguator | null {
  const names = (ids: number[]) => ids.slice(0, 2).map((n) => fullName(index.byId.get(n)!));
  const parents = index.parents.get(id) ?? [];
  if (parents.length) return { kind: "child", names: names(parents) };
  const spouses = index.spouses.get(id) ?? [];
  return spouses.length ? { kind: "spouse", names: names(spouses.slice(0, 1)) } : null;
}
