import type { Coparent, Person, Relationship } from "./types";
import { lifeLine, lifespan } from "./format.ts";
import { birthScope, kinStruct, relativesOf, shareGraph, type ShareGraph } from "./share-family.ts";

/** What the person panel says about one person, from the tree in hand: the
 * /graph/ payload the server already redacted for this audience, plus the
 * pending ghosts. Phase 08 swaps the source for GET /people/{id}/family/. */
type T = (key: string, vars?: Record<string, string | number>) => string;

export interface FamilyRow {
  person: Person;
  meta: string;
  /** The link between this row and the panel's person (null for siblings). */
  relId: number | null;
  /** Id of the pending proposal that would add this person. */
  pending?: number;
}
export interface FamilySection {
  label: string | null;
  rows: FamilyRow[];
}
export type FamilyGroupKind = "parent" | "spouse" | "child" | "sibling";
export interface FamilyGroup {
  kind: FamilyGroupKind;
  sections: FamilySection[];
  count: number;
  /** "Ayah belum diisi" lines; editors only. */
  missing: string[];
}
export interface PanelFamily {
  centred: boolean;
  /** "Anak H. Bapak Rahman"; null when centred, or for in-laws (phase 08). */
  relation: string | null;
  facts: string;
  /** The same without the gender word: the phone sheet's peek. */
  factsShort: string;
  /** "Anak angkat dari Ahmad Rahman dan Rina"; editors only. */
  adopted: string | null;
  groups: FamilyGroup[];
}
export interface PanelFamilyInput {
  person: Person;
  centredId: number | null;
  people: Person[];
  relationships: Relationship[];
  coparents?: Coparent[];
  /** Pemilik and Kontributor: private marks and missing slots are shown. */
  editor: boolean;
  canReview: boolean;
  nameOf: (p: Person) => string;
  t: T;
  locale: "id" | "en";
  today?: string;
}

const sexOf = (p?: Person | null) => (p?.gender === "male" || p?.gender === "female" ? p.gender : "none");
const yearOf = (d: string | null | undefined) => (d ? d.slice(0, 4) : "");

/** Words for the first line. In-laws answer null until GATES.kinAffinal. */
export function relationLine(g: ShareGraph, centredId: number, id: number, nameOf: (p: Person) => string, t: T): string | null {
  const centred = g.byId.get(centredId);
  if (!centred || centredId === id) return null;
  const k = kinStruct(g, centredId, id);
  const sex = sexOf(g.byId.get(id));
  let word: string;
  if (k.kind === "spouse") word = t(`panel.rel.spouse.${sex}`);
  else if (k.kind === "descendant") word = k.down <= 3 ? t(`panel.rel.down${k.down}`) : t("panel.rel.downN", { n: k.down });
  else if (k.kind === "ancestor") word = k.up <= 2 ? t(`panel.rel.up${k.up}.${sex}`) : k.up === 3 ? t("panel.rel.up3") : t("panel.rel.upN", { n: k.up });
  else if (k.kind === "sibling") word = siblingWord(g, centredId, id, t);
  else if (k.kind === "pibling") word = k.up === 2 ? t(`panel.rel.pibling.${sex}`) : t("panel.rel.kin");
  else if (k.kind === "nibling") word = k.down === 2 ? t("panel.rel.nibling") : t("panel.rel.kin");
  else if (k.kind === "cousin") word = k.up === 2 && k.down === 2 ? t("panel.rel.cousin") : t("panel.rel.kin");
  else return null;
  return t("panel.rel.line", { word: word.charAt(0).toUpperCase() + word.slice(1), name: nameOf(centred) });
}

/** "kakak", "adik", "adik seayah"; "saudara" when the order is unknown. */
export function siblingWord(g: ShareGraph, meId: number, otherId: number, t: T): string {
  const me = g.byId.get(meId);
  const other = g.byId.get(otherId);
  const mine = g.parents.get(meId) ?? [];
  const theirs = g.parents.get(otherId) ?? [];
  const shared = mine.filter((x) => theirs.includes(x));
  // "seayah" needs two known parents on both sides: one recorded parent in
  // common says nothing about the other one.
  const half = shared.length === 1 && mine.length >= 2 && theirs.length >= 2;
  const sameSet = !half;
  let cmp = 0; // < 0: other is older
  if (sameSet && me?.sibling_rank != null && other?.sibling_rank != null) cmp = other.sibling_rank - me.sibling_rank;
  else if (sameSet && me?.birth_order != null && other?.birth_order != null) cmp = other.birth_order - me.birth_order;
  else if (me?.birth_date && other?.birth_date) {
    const exact = (p: Person) => (p.birth_date_precision ?? "exact") === "exact";
    const a = exact(me) && exact(other) ? me.birth_date : yearOf(me.birth_date);
    const b = exact(me) && exact(other) ? other.birth_date : yearOf(other.birth_date);
    cmp = b < a ? -1 : b > a ? 1 : 0;
  }
  const word = t(cmp < 0 ? "panel.sib.elder" : cmp > 0 ? "panel.sib.younger" : "panel.sib.any");
  if (!half) return word;
  const sex = sexOf(g.byId.get(shared[0]));
  return `${word} ${t(`panel.sib.half.${sex}`)}`;
}

/** "ke-1 · menikah 1990, bercerai 2001". */
function marriageMeta(r: Relationship, a: Person, b: Person, nth: number | null, t: T): string {
  const parts: string[] = [];
  const start = yearOf(r.start_date);
  if (start) parts.push(t("panel.mar.start", { year: start }));
  const deaths = [a, b].filter((p) => !p.is_living);
  if (r.end_reason === "divorce") parts.push(yearOf(r.end_date) ? t("panel.mar.divorced", { year: yearOf(r.end_date) }) : t("panel.mar.divorcedNoYear"));
  else if (r.end_reason === "death" || deaths.length) {
    const years = deaths.map((p) => yearOf(p.death_date)).filter(Boolean).sort();
    const end = yearOf(r.end_date) || years[0];
    parts.push(end ? t("panel.mar.death", { year: end }) : t("panel.mar.deathNoYear"));
  }
  const words = parts.join(", ");
  return [nth != null ? t("panel.spouseNth", { n: nth }) : "", words].filter(Boolean).join(" · ");
}

export function panelFamily(input: PanelFamilyInput): PanelFamily {
  const { person, centredId, editor, canReview, nameOf, t, locale, today } = input;
  const all = input.people.some((p) => p.id === person.id) ? input.people : [...input.people, person];
  const g = shareGraph(all, input.relationships);
  const me = person.id;
  const rel = relativesOf(g, me);
  const edge = (p: number, c: number) =>
    g.rels.find((r) => r.type === "parent_child" && r.person_a === p && r.person_b === c) ?? null;
  const adoptedBy = (p: number, c: number) => edge(p, c)?.is_biological === false;
  const row = (p: Person, meta: string, relId: number | null): FamilyRow =>
    p._pending
      ? { person: p, meta: t(canReview ? "panel.pendingYou" : "panel.pendingAdmin"), relId: null, pending: p._pending }
      : { person: p, meta, relId };

  // Parents: father, then mother, then anyone without a recorded gender.
  const rank = { male: 0, female: 1, none: 2 };
  const parents = [...rel.parents].sort((a, b) => rank[sexOf(a)] - rank[sexOf(b)]);
  const parentRows = parents.map((p) =>
    row(p, [editor && adoptedBy(p.id, me) ? t("panel.adoptive") : "", lifespan(p, locale)].filter(Boolean).join(" · "), edge(p.id, me)?.id ?? null)
  );
  const missing: string[] = [];
  if (editor && person.id > 0) {
    if (!parents.length) missing.push(t("panel.noFather"), t("panel.noMother"));
    else if (parents.length === 1) {
      const sex = sexOf(parents[0]);
      missing.push(t(sex === "male" ? "panel.noMother" : sex === "female" ? "panel.noFather" : "panel.noOtherParent"));
    }
  }

  // Spouses in marriage order: the server's rank, else the start date.
  const marriages = g.rels
    .filter((r) => r.type === "spouse" && (r.person_a === me || r.person_b === me))
    .map((r) => ({ r, other: g.byId.get(r.person_a === me ? r.person_b : r.person_a)! }))
    .sort((x, y) => {
      const rx = x.r.marriage_rank?.[me] ?? 999;
      const ry = y.r.marriage_rank?.[me] ?? 999;
      return rx - ry || (x.r.start_date ?? "9999").localeCompare(y.r.start_date ?? "9999") || x.r.id - y.r.id;
    });
  const spouseRows = marriages.map(({ r, other }, i) =>
    row(other, marriageMeta(r, person, other, marriages.length > 1 ? i + 1 : null, t), r.id)
  );

  // Children, grouped by their other parent when there is more than one.
  const sections = new Map<number | null, FamilyRow[]>();
  for (const c of rel.children) {
    const others = (g.parents.get(c.id) ?? []).filter((p) => p !== me);
    const key = others[0] ?? null;
    const meta = [editor && adoptedBy(me, c.id) ? t("panel.adoptedChild") : "", lifespan(c, locale)].filter(Boolean).join(" · ");
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key)!.push(row(c, meta, edge(me, c.id)?.id ?? null));
  }
  // A marriage the server left out (§11.13) still has its place: the rank of its coparents entry.
  const partners = [
    ...marriages.map(({ r, other }, i) => ({ id: other.id, rank: r.marriage_rank?.[me] ?? i + 1 })),
    ...(input.coparents ?? [])
      .filter((c) => c.person_a === me || c.person_b === me)
      .map((c) => ({ id: c.person_a === me ? c.person_b : c.person_a, rank: (c.marriage_rank[me] ?? 1) - 0.5 })),
  ].sort((x, y) => x.rank - y.rank);
  const order = (key: number | null) => {
    if (key == null) return 1e9;
    const i = partners.findIndex((x) => x.id === key);
    return i >= 0 ? i : 1e6;
  };
  const marriedTo = new Set(marriages.map((m) => m.other.id));
  const childSections: FamilySection[] = [...sections]
    .sort(([a], [b]) => order(a) - order(b))
    .map(([key, rows]) => {
      if (sections.size < 2 && (key == null || marriedTo.has(key) || !editor)) return { label: null, rows };
      if (key == null) return { label: t("panel.childOtherUnknown"), rows };
      const base = t("panel.childWith", { name: nameOf(g.byId.get(key)!) });
      return { label: editor && !marriedTo.has(key) ? `${base} · ${t("panel.notMarried")}` : base, rows };
    });

  const sibRow = (s: Person) => {
    const theirs = g.parents.get(s.id) ?? [];
    const adopted = editor && theirs.length > 0 && theirs.every((p) => adoptedBy(p, s.id));
    return row(s, [siblingWord(g, me, s.id, t), adopted ? t("panel.adoptedChild") : ""].filter(Boolean).join(" · "), null);
  };
  const isHalf = (s: Person) => {
    const mine = g.parents.get(me) ?? [];
    const theirs = g.parents.get(s.id) ?? [];
    return mine.length >= 2 && theirs.length >= 2 && mine.filter((x) => theirs.includes(x)).length === 1;
  };
  const sibs = [...rel.siblingsFull, ...rel.siblingsHalf];
  const siblingRows = [...sibs.filter((s) => !isHalf(s)), ...sibs.filter(isHalf)].map(sibRow);

  const group = (kind: FamilyGroupKind, secs: FamilySection[], miss: string[] = []): FamilyGroup => {
    const filled = secs.filter((s) => s.rows.length);
    return { kind, sections: filled, count: filled.reduce((n, s) => n + s.rows.length, 0), missing: miss };
  };

  // "Anak ke-1 dari 2" only from a recorded birth order (BOARDS §1.2).
  const ofN = Math.max(birthScope(g, me), person.birth_order ?? 0);
  const position = person.birth_order != null && ofN > 1 ? t("panel.birthPos", { n: person.birth_order, of: ofN }) : "";
  const gender = sexOf(person) === "none" ? t("gender.empty") : t(`gender.${person.gender}`);
  const adoptive = parents.filter((p) => adoptedBy(p.id, me));

  const short = [lifeLine(person, locale, today), position].filter(Boolean).join(" · ");
  return {
    centred: centredId === me,
    relation: centredId == null ? null : relationLine(g, centredId, me, nameOf, t),
    facts: `${short} · ${gender}`,
    factsShort: short,
    adopted:
      editor && adoptive.length
        ? t(adoptive.length > 1 ? "panel.adoptedBy2" : "panel.adoptedBy1", { a: nameOf(adoptive[0]), b: adoptive[1] ? nameOf(adoptive[1]) : "" })
        : null,
    groups: [
      group("parent", [{ label: null, rows: parentRows }], missing),
      group("spouse", [{ label: null, rows: spouseRows }]),
      group("child", childSections),
      group("sibling", [{ label: null, rows: siblingRows }]),
    ],
  };
}
