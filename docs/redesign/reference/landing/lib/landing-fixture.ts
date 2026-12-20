import type { Person, Relationship } from "./types";
import type { Locale } from "./locale";
import { computePedigreeLayout, computeTreeLayout, GEOMETRY_COMPACT, GEOMETRY_FULL, type TreeLayout } from "./tree-layout.ts";
import { layoutRanks } from "./ranks.ts";
import { drawRuns, findCrossings, jalurIds, layoutSegments, markPath, type DrawItem } from "./tree-lines.ts";
import { kinGraph, kinPath, type Kin } from "./kin-path.ts";
import { kinCallTerms, kinTerm } from "./kin-words.ts";
import { GATES } from "./gates.ts";

/** The fictional "Keluarga Besar Rahman" of backend/people/management/commands/seed_demo.py (BOARDS §1), as the landing
 * shows it. Never replace it with real people. */
export const ID = {
  rahman: 1, siti: 2, ahmad: 3, dewi: 4, nadia: 5, rina: 6, budi: 7, citra: 8, eka: 9, fajar: 10, gita: 11, hana: 12,
} as const;

const person = (id: number, name: string, gender: "male" | "female", birth: string, more: Partial<Person> = {}): Person =>
  ({
    id, tree: 0, name, gender, birth_date: birth, death_date: null, is_living: true, photo: null, notes: null,
    is_archived: false, created_at: "2026-01-01T00:00:00Z", title_prefix: "", title_suffix: "",
    birth_date_precision: "exact", death_date_precision: "exact", birth_order: null, claimed_by: null, ...more,
  }) as Person;

const PEOPLE: Person[] = [
  person(ID.rahman, "Bapak Rahman", "male", "1940-03-12", { title_prefix: "H.", is_living: false, death_date: "2015-06-01" }),
  person(ID.siti, "Ibu Siti", "female", "1943-01-01", { title_prefix: "Hj.", birth_date_precision: "about", is_living: false, death_date: "2020-01-15" }),
  person(ID.ahmad, "Ahmad Rahman", "male", "1965-11-02", { birth_order: 1 }),
  person(ID.dewi, "Dewi Rahman", "female", "1968-04-19", { title_suffix: "S.Pd.", birth_order: 2, claimed_by: 1 }),
  person(ID.nadia, "Nadia", "female", "1967-02-10"),
  person(ID.rina, "Rina", "female", "1972-09-30"),
  person(ID.budi, "Budi", "male", "1992-01-05", { birth_order: 1, claimed_by: 2 }),
  person(ID.citra, "Citra", "female", "1994-10-11", { birth_order: 2, claimed_by: 3 }),
  person(ID.eka, "Eka", "female", "2005-12-01", { birth_order: 1 }),
  person(ID.fajar, "Fajar", "male", "2008-05-14", { birth_order: 2 }),
  person(ID.gita, "Gita", "female", "1993-07-07"),
  person(ID.hana, "Hana", "female", "2020-02-20", { birth_order: 1 }),
];

let next = 0;
const spouse = (a: number, b: number, start: string, end: string | null = null, reason: "" | "divorce" | "death" = "", rank: [number, number] = [1, 1]): Relationship =>
  ({ id: ++next, tree: 0, type: "spouse", person_a: a, person_b: b, start_date: start, end_date: end, end_reason: reason, is_biological: true, marriage_rank: { [a]: rank[0], [b]: rank[1] } }) as Relationship;
const child = (parents: [number, number], id: number, bio = true): Relationship[] =>
  parents.map((p) => ({ id: ++next, tree: 0, type: "parent_child", person_a: p, person_b: id, start_date: null, end_date: null, end_reason: "", is_biological: bio }) as Relationship);

const RELATIONSHIPS: Relationship[] = [
  spouse(ID.rahman, ID.siti, "1962-01-01", "2015-06-01", "death"),
  ...child([ID.rahman, ID.siti], ID.ahmad),
  ...child([ID.rahman, ID.siti], ID.dewi),
  spouse(ID.ahmad, ID.nadia, "1990-01-01", "2001-01-01", "divorce"),
  spouse(ID.ahmad, ID.rina, "2003-01-01", null, "", [2, 1]),
  ...child([ID.ahmad, ID.nadia], ID.budi),
  ...child([ID.ahmad, ID.nadia], ID.citra),
  ...child([ID.ahmad, ID.rina], ID.eka),
  ...child([ID.ahmad, ID.rina], ID.fajar, false),
  spouse(ID.budi, ID.gita, "2018-01-01"),
  ...child([ID.budi, ID.gita], ID.hana),
];

const pick = (ids: readonly number[]) => ({
  people: PEOPLE.filter((p) => ids.includes(p.id)),
  relationships: RELATIONSHIPS.filter((r) => ids.includes(r.person_a) && ids.includes(r.person_b)),
});

/** A drawn tree: what TreeScene needs, plus who is selected, centred and on the path. */
export interface Drawing {
  people: Person[];
  relationships: Relationship[];
  layout: TreeLayout;
  selectedId: number | null;
  centredId: number | null;
  pathIds: number[] | null;
}

export type VignetteKey = "remarriage" | "adopted" | "halfsib" | "unknown";

/** The four structure drawings (BOARDS §4.1 item 3, T-L2 to T-L5); `phone` selects the subject so its chips show. */
export function buildVignette(key: VignetteKey, phone: boolean): Drawing {
  if (key === "unknown") {
    const layout = computePedigreeLayout(PEOPLE, RELATIONSHIPS, ID.gita, { geometry: GEOMETRY_COMPACT });
    return { people: PEOPLE, relationships: RELATIONSHIPS, layout, selectedId: ID.gita, centredId: null, pathIds: null };
  }
  const { ahmad, nadia, rina, budi, citra, eka, fajar } = ID;
  const ids = { remarriage: [ahmad, nadia, rina, budi, citra, eka], adopted: [ahmad, rina, eka, fajar], halfsib: [ahmad, nadia, rina, citra, eka] }[key];
  const s = pick(ids);
  const layout = computeTreeLayout(s.people, s.relationships, { geometry: GEOMETRY_COMPACT, ranks: layoutRanks(s) });
  const half = key === "halfsib";
  return {
    ...s, layout,
    selectedId: half ? eka : phone ? (key === "adopted" ? fajar : ahmad) : null,
    centredId: half ? citra : null,
    pathIds: half ? jalurIds(s.relationships, citra, eka, s.people) : null,
  };
}

/** The poster mock's tree: the whole family, FULL geometry (T-L6). */
export function buildPoster(): Drawing & { generations: number } {
  const s = { people: PEOPLE, relationships: RELATIONSHIPS };
  const layout = computeTreeLayout(s.people, s.relationships, { geometry: GEOMETRY_FULL, ranks: layoutRanks(s) });
  return { ...s, layout, selectedId: null, centredId: null, pathIds: null, generations: new Set(layout.nodes.map((n) => n.y)).size };
}

// ------------------------------------------------------------------ the hero

/** One hero line: the segment, its reveal row (0-3) and how it grows (DECISIONS §7.2, §7.4). */
export interface HeroLine {
  id: string;
  item: DrawItem;
  row: number;
  grow: "x" | "y" | "fade";
  /** transform-origin x of a bar, outward from its stem. */
  from: "0%" | "100%";
}

export interface Hero extends Drawing {
  lines: HeroLine[];
  /** person id → ids of the lines on the path from Citra to them */
  paths: Record<number, string[]>;
  /** person id → the two lines under the tree */
  answers: Record<number, [string, string]>;
  /** reading order: rows top to bottom, each left to right */
  rows: number[][];
}

const HERO = [ID.rahman, ID.siti, ID.ahmad, ID.dewi, ID.nadia, ID.budi, ID.citra, ID.gita, ID.hana];

/** Full stored name; someone with an academic suffix is called by the first word ("Dewi", DECISIONS §11.14). */
const called = (p: Person) =>
  p.title_suffix ? p.name.split(" ")[0] : [p.title_prefix, p.name].filter(Boolean).join(" ");

const T = {
  id: {
    tap: "Ketuk siapa saja. {x} adalah {term} Citra{detail}.",
    self: "Ini Citra, pusat tampilan ini. Ketuk kerabat lain untuk melihat hubungannya.",
    inLaw: "Ketuk siapa saja. {x} adalah {spouse} {y}, {term} Citra.",
    call: "Biasa dipanggil: {terms}",
  },
  en: {
    tap: "Tap anyone. {x} is Citra's {term}{detail}.",
    self: "This is Citra, the centre of this view. Tap another relative to see how they're related.",
    inLaw: "Tap anyone. {x} is the {spouse} of {y}, Citra's {term}.",
    call: "Usually called: {terms}",
  },
} as const;

const put = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k]);
/** "kakak laki-laki" → "kakak": before "-nya", and for nieces and nephews, the gender word is left out. */
const short = (term: string) => term.replace(/ (laki-laki|perempuan)$/, "");

/** The two hero lines for `x`, from the kinship engine (DECISIONS §11.14). */
function answer(x: Person, byId: Map<number, Person>, kinOf: (a: number, b: number) => Kin, locale: Locale): [string, string] {
  const w = T[locale];
  if (x.id === ID.citra) return [w.self, ""];
  const term = (a: number, b: number) => kinTerm(kinOf(a, b), byId.get(b)!, locale);
  const kin = kinOf(ID.citra, x.id);
  const name = called(x);
  // The relative between Citra and x whose words explain the answer: her parent, or her sibling.
  const link = kin.path[kin.path.length === 3 && kin.hops[1] === "U" ? 1 : kin.hops[kin.hops.length - 1] === "S" || kin.down === 2 ? kin.path.length - 2 : 1];
  if (kin.type === "affinal" && !GATES.kinAffinal) {
    return [put(w.inLaw, { x: name, spouse: term(link, x.id), y: called(byId.get(link)!), term: term(ID.citra, link) }), ""];
  }
  const niblings = kin.type === "blood" && kin.up === 1 && kin.down === 2;
  const explain = kin.type === "affinal" || (kin.type === "blood" && kin.up + kin.down > 1 && !(kin.up === 1 && kin.down === 1));
  let detail = "";
  if (explain) {
    const a = term(link, x.id);
    const b = term(ID.citra, link);
    detail = locale === "en" ? `, her ${b}'s ${a}` : kin.up === 2 && kin.down === 0 ? `, ${a} dari ${b}nya` : `, ${a} ${short(b)}nya`;
  }
  const t = term(ID.citra, x.id);
  const calls = kinCallTerms(kin, x, "umum", locale);
  return [put(w.tap, { x: name, term: niblings ? short(t) : t, detail }), calls.length ? put(w.call, { terms: calls.join(", ") }) : ""];
}

/** Everything the hero draws and says, computed at build time (the page is static). */
export function buildHero(locale: Locale): Hero {
  const s = pick(HERO);
  const layout = computeTreeLayout(s.people, s.relationships, { geometry: GEOMETRY_COMPACT, ranks: layoutRanks(s) });
  const { segments, groups } = layoutSegments(layout, { privateMarks: true });
  const items = drawRuns(segments, groups, findCrossings(segments, groups));
  const tops = [...new Set(layout.nodes.map((n) => n.y))].sort((a, b) => a - b);
  const rows = tops.map((y) => layout.nodes.filter((n) => n.y === y).sort((a, b) => a.x - b.x).map((n) => n.id));
  const h = GEOMETRY_COMPACT.nodeH;
  const lines = items.map((item): HeroLine => {
    if (item.role !== "line") throw new Error("the hero tree must have no crossing lines");
    const seg = item.seg;
    const xs = seg.points ? seg.points.map((p) => p[0]) : [seg.x1!, seg.x2!];
    const ys = seg.points ? seg.points.map((p) => p[1]) : [seg.y1!, seg.y2!];
    const bottom = Math.max(...ys);
    const flat = !seg.points && seg.y1 === seg.y2;
    const couple = seg.kind === "couple" || seg.kind === "coupleDivorced";
    const stem = layout.families.find((f) => seg.id.startsWith(`bar:${f.key}:`))?.stemX ?? 0;
    return {
      id: seg.id, item,
      row: Math.min(Math.max(0, tops.findIndex((y) => bottom <= y + h)), 3),
      grow: couple ? "fade" : flat ? "x" : "y",
      from: Math.min(...xs) >= stem - 0.5 ? "0%" : "100%",
    };
  });
  const byId = new Map(s.people.map((p) => [p.id, p]));
  const g = kinGraph(s.people, s.relationships);
  const kinOf = (a: number, b: number) => kinPath(g, a, b);
  const paths: Hero["paths"] = {};
  const answers: Hero["answers"] = {};
  for (const p of s.people) {
    const ids = jalurIds(s.relationships, ID.citra, p.id, s.people);
    paths[p.id] = markPath(segments, layout, ids).filter((x) => x.onPath).map((x) => x.id);
    answers[p.id] = answer(p, byId, kinOf, locale);
  }
  return { ...s, layout, selectedId: ID.dewi, centredId: ID.citra, pathIds: null, lines, paths, answers, rows };
}

// ------------------------------------------------------------------ the kinship table

export interface KinRow { pair: string; term: string; call: string }

/** The five rows of the kinship section, from the engine, never typed (spec-landing §3.7, BOARDS §4.1 item 7). */
export function buildKinRows(locale: Locale, pair: string): KinRow[] {
  const s = pick(HERO);
  const g = kinGraph(s.people, s.relationships);
  const byId = new Map(s.people.map((p) => [p.id, p]));
  const { rahman, siti, dewi, budi, citra } = ID;
  return ([[citra, rahman], [citra, siti], [citra, dewi], [citra, budi], [rahman, citra]] as const).map(([me, other]) => {
    const kin = kinPath(g, me, other);
    const o = byId.get(other)!;
    return {
      pair: put(pair, { a: called(o), b: called(byId.get(me)!) }),
      term: kinTerm(kin, o, locale),
      call: kinCallTerms(kin, o, "umum", locale).join(", "),
    };
  });
}
