import type { Coparent, Person, PersonFamily, Relationship } from "./types";
import type { Kin } from "./kin-path.ts";
import { lifeLine, lifespan } from "./format.ts";
import { kinTerm } from "./kin-words.ts";

/** What the person panel says about one person. Who is related to whom, and how, comes from GET /people/{id}/family/
 * (people/kinship/family.py); this file only finds the words and the order of the rows. Pending proposals, which the
 * server never counts as family, are added from the ghosts in `relationships`. */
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
  /** "Anak tiri: Budi, Citra (anak Nadia)" lines under the children; editors only. */
  step: string[];
}
export interface FamilyNote {
  kind: "placeholder" | "adopted" | "bio" | "raised" | "twins";
  text: string;
}
export interface PanelFamily {
  centred: boolean;
  /** "Anak H. Bapak Rahman", "Mantan menantu H. Bapak Rahman"; null when centred, unrelated or without a word. */
  relation: string | null;
  facts: string;
  /** The same without the gender word: the phone sheet's peek. */
  factsShort: string;
  /** Lines under the facts: "Belum diketahui siapa", "Anak angkat dari …", "Diasuh oleh …", "Kembar dengan …". */
  notes: FamilyNote[];
  groups: FamilyGroup[];
}
export interface PanelFamilyInput {
  person: Person;
  centredId: number | null;
  /** Everyone in the tree, ghosts included. */
  people: Person[];
  /** Every link, ghost links included (they carry `_pending`). */
  relationships: Relationship[];
  coparents?: Coparent[];
  /** /family/ of `person`; null while it loads (the groups are then empty). */
  family: PersonFamily | null;
  /** How `person` is related to the centred person (lib/kin-path.ts, over the saved links only). */
  kin: Kin | null;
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
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The server cannot say who is older when living people's dates are hidden; full siblings then follow the order they
 * are drawn in (`sibling_rank`, DECISIONS §11.13). */
function elder(order: "older" | "younger" | null, me: Person, other: Person): "older" | "younger" | null {
  if (order || me.sibling_rank == null || other.sibling_rank == null || me.sibling_rank === other.sibling_rank) return order;
  return other.sibling_rank < me.sibling_rank ? "older" : "younger";
}

/** "Anak H. Bapak Rahman": the first line of the panel. */
export function relationLine(kin: Kin | null, person: Person, centred: Person | undefined, rels: Relationship[], nameOf: (p: Person) => string, t: T, locale: "id" | "en"): string | null {
  if (!kin || !centred || kin.type === "self" || kin.type === "none") return null;
  let word = "";
  if (kin.signature === "D1 S" || kin.signature === "D2 S") {
    const [a, b] = kin.path.slice(-2);
    const ended = rels.some((r) => r.type === "spouse" && r.end_reason === "divorce" && [r.person_a, r.person_b].includes(a) && [r.person_a, r.person_b].includes(b));
    word = t(kin.signature === "D1 S" ? "panel.rel.childInLaw" : "panel.rel.grandchildInLaw");
    if (ended) word = t("panel.rel.former", { word });
  } else {
    const full = kin.type === "blood" && kin.up === 1 && kin.down === 1 && !kin.half && !kin.twin;
    word = kinTerm(full ? { ...kin, order: elder(kin.order, centred, person) } : kin, person, locale);
    if (locale === "id") word = word.replace(/ (laki-laki|perempuan|kandung)(?= |$)/, "");
  }
  if (!word) return null;
  const line = t("panel.rel.line", { word: capital(word), name: nameOf(centred) });
  const second = kin.also ? kinTerm(kin.also, person, locale).replace(locale === "id" ? / (laki-laki|perempuan|kandung)(?= |$)/ : /^$/, "") : "";
  return second ? `${line} · ${t("panel.also", { word: second })}` : line;
}

/** "menikah 1990, bercerai 2001", with "ke-1 · " when there are several marriages. */
function marriageMeta(r: Relationship | undefined, a: Person, b: Person, nth: number | null, t: T): string {
  const parts: string[] = [];
  const start = yearOf(r?.start_date);
  if (start) parts.push(t("panel.mar.start", { year: start }));
  const deaths = [a, b].filter((p) => !p.is_living);
  if (r?.end_reason === "divorce") parts.push(yearOf(r.end_date) ? t("panel.mar.divorced", { year: yearOf(r.end_date) }) : t("panel.mar.divorcedNoYear"));
  else if (r?.end_reason === "death" || deaths.length) {
    const years = deaths.map((p) => yearOf(p.death_date)).filter(Boolean).sort();
    const end = yearOf(r?.end_date) || years[0];
    parts.push(end ? t("panel.mar.death", { year: end }) : t("panel.mar.deathNoYear"));
  }
  return [nth != null ? t("panel.spouseNth", { n: nth }) : "", parts.join(", ")].filter(Boolean).join(" · ");
}

export function panelFamily(input: PanelFamilyInput): PanelFamily {
  const { person, centredId, family, editor, canReview, nameOf, t, locale, today } = input;
  const me = person.id;
  const byId = new Map([...input.people, person].map((p) => [p.id, p]));
  const rels = new Map(input.relationships.map((r) => [r.id, r]));
  const at = (ids: number[]) => ids.map((id) => byId.get(id)).filter((p): p is Person => !!p);
  const names = (ids: number[]) => {
    const all = at(ids).map(nameOf);
    return all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} ${t("panel.and")} ${all[all.length - 1]}`;
  };
  const row = (id: number, meta: string, relId: number | null): FamilyRow[] =>
    at([id]).map((p) => ({ person: p, meta, relId }));
  const words = (...parts: string[]) => parts.filter(Boolean).join(" · ");
  const group = (kind: FamilyGroupKind, sections: FamilySection[], missing: string[] = [], step: string[] = []): FamilyGroup => {
    const filled = sections.filter((s) => s.rows.length);
    return { kind, sections: filled, count: filled.reduce((n, s) => n + s.rows.length, 0), missing, step };
  };

  // Ghosts: links that only a pending proposal would add.
  const ghosts = input.relationships.filter((r) => r._pending);
  const ghostRow = (id: number): FamilyRow[] =>
    at([id]).map((p) => ({ person: p, meta: t(canReview ? "panel.pendingYou" : "panel.pendingAdmin"), relId: null, pending: p._pending }));
  const ghostIds = (pick: (r: Relationship) => number | null) => ghosts.map(pick).filter((id): id is number => id != null && !!byId.get(id)?._pending);

  // Parents.
  const parents = family?.parents ?? [];
  const primary = new Set(family?.primary_parents ?? []);
  const adopted = parents.some((p) => p.kind === "adopted");
  const parentRows = parents.flatMap((p) =>
    row(p.id, words(
      editor && p.kind === "adopted" ? t("panel.adoptive") : editor && p.kind === "raised" ? t("panel.raising") : editor && adopted && p.kind === "bio" ? t("panel.birth") : "",
      lifespan(byId.get(p.id)!, locale)
    ), p.rel)
  );
  const missing: string[] = [];
  if (editor && family) {
    const known = parents.filter((p) => primary.has(p.id));
    if (!known.length) missing.push(t("panel.noFather"), t("panel.noMother"));
    else if (known.length === 1)
      missing.push(t(known[0].role === "father" ? "panel.noMother" : known[0].role === "mother" ? "panel.noFather" : "panel.noOtherParent"));
  }

  // Spouses, in marriage order.
  const spouses = family?.spouses ?? [];
  const spouseRows = spouses.flatMap((s) =>
    byId.has(s.id) ? row(s.id, marriageMeta(rels.get(s.rel), person, byId.get(s.id)!, spouses.length > 1 ? s.order : null, t), s.rel) : []
  );

  // Children, by their other parent. A marriage the server left out (§11.13) keeps its place through its rank.
  const place = new Map<number | null, number>();
  for (const s of spouses) place.set(s.id, rels.get(s.rel)?.marriage_rank?.[me] ?? s.order);
  for (const c of input.coparents ?? [])
    if (c.person_a === me || c.person_b === me) place.set(c.person_a === me ? c.person_b : c.person_a, (c.marriage_rank[me] ?? 1) - 0.5);
  const married = new Set(spouses.map((s) => s.id));
  const groups = (family?.children ?? []).map((g) => ({
    key: g.other_parent,
    raised: g.kind === "raised",
    rows: g.items.flatMap((c) =>
      byId.has(c.id) ? row(c.id, words(
        editor && c.kind === "adopted" ? t("panel.adoptedChild") : editor && c.kind === "raised" ? t("panel.raisedChild") : "",
        c.twin ? t("panel.sib.twin") : "",
        lifespan(byId.get(c.id)!, locale)
      ), c.rel) : []
    ),
  }));
  for (const id of ghostIds((r) => (r.type === "parent_child" && r.person_a === me ? r.person_b : null))) {
    const other = ghosts.find((r) => r.type === "parent_child" && r.person_b === id && r.person_a !== me)?.person_a ?? null;
    let g = groups.find((x) => !x.raised && x.key === other);
    if (!g) groups.push((g = { key: other, raised: false, rows: [] }));
    g.rows.push(...ghostRow(id));
  }
  const orderOf = (g: { key: number | null; raised: boolean }) => (g.raised ? 3e9 : g.key == null ? 2e9 : place.get(g.key) ?? 1e9);
  groups.sort((a, b) => orderOf(a) - orderOf(b));
  const childSections: FamilySection[] = groups.map(({ key, raised, rows }) => {
    if (raised) return { label: groups.length > 1 ? t("panel.raisedGroup") : null, rows };
    if (groups.length < 2 && (key == null || married.has(key) || !editor)) return { label: null, rows };
    if (key == null) return { label: t("panel.childOtherUnknown"), rows };
    const base = t("panel.childWith", { name: nameOf(byId.get(key)!) });
    return { label: editor && !married.has(key) ? `${base} · ${t("panel.notMarried")}` : base, rows };
  });

  // Step-children, by their other parent: "Anak tiri: Budi, Citra (anak Nadia)".
  const steps = new Map<number | null, number[]>();
  for (const c of editor ? family?.step_children ?? [] : []) {
    const other = input.relationships.find((r) => r.type === "parent_child" && !r._pending && r.person_b === c.id && !c.via.includes(r.person_a))?.person_a ?? null;
    steps.set(other, [...(steps.get(other) ?? []), c.id]);
  }
  const step = [...steps].map(([other, ids]) => {
    const list = at(ids).map(nameOf).join(", ");
    return other != null && byId.has(other) ? t("panel.stepChildrenOf", { names: list, parent: nameOf(byId.get(other)!) }) : t("panel.stepChildren", { names: list });
  });

  // Siblings: "kakak", "adik seayah · anak angkat", "saudara tiri", "kembar".
  const adoptedBy = (p: number, c: number) =>
    input.relationships.some((r) => r.type === "parent_child" && r.person_a === p && r.person_b === c && r.is_biological === false && r.nonbio_kind !== "raised");
  // Children of the same parents first, then half, asuh and step.
  const closeness = (s: PersonFamily["siblings"][number]) =>
    s.class === "step" ? 3 : s.class === "raised" ? 2 : s.class.startsWith("half") || (s.class === "adoptive" && s.shared.length === 1) ? 1 : 0;
  const siblingRows = [...(family?.siblings ?? [])].sort((a, b) => closeness(a) - closeness(b)).flatMap((s) => {
    const other = byId.get(s.id);
    if (!other) return [];
    const one = s.shared.length === 1 ? byId.get(s.shared[0]) : null;
    const half =
      s.class === "half_paternal" ? "male" : s.class === "half_maternal" ? "female" : s.class === "half" ? "none" : s.class === "adoptive" && one ? sexOf(one) : null;
    const order = half ? s.order : elder(s.order, person, other);
    const base = s.twin ? t("panel.sib.twin") : t(order === "older" ? "panel.sib.elder" : order === "younger" ? "panel.sib.younger" : "panel.sib.any");
    const word =
      s.class === "step" ? t("panel.sib.step") : s.class === "raised" ? t("panel.sib.raised") : half ? `${base} ${t(`panel.sib.half.${half}`)}` : base;
    const isAdopted = editor && s.shared.some((p) => adoptedBy(p, s.id));
    return row(s.id, words(word, isAdopted ? t("panel.adoptedChild") : ""), null);
  });
  const ghostSiblings = [...new Set(ghostIds((r) => (r.type === "parent_child" && primary.has(r.person_a) ? r.person_b : null)))].flatMap(ghostRow);

  // The lines under the facts.
  const ids = (kind: string) => parents.filter((p) => p.kind === kind).map((p) => p.id);
  const notes: FamilyNote[] = [];
  if (person.is_placeholder) notes.push({ kind: "placeholder", text: t("panel.unknownPerson") });
  if (editor && ids("adopted").length) {
    notes.push({ kind: "adopted", text: t("panel.adoptedBy", { names: names(ids("adopted")) }) });
    if (ids("bio").length) notes.push({ kind: "bio", text: t("panel.bornTo", { names: names(ids("bio")) }) });
  }
  if (editor && ids("raised").length) notes.push({ kind: "raised", text: t("panel.raisedBy", { names: names(ids("raised")) }) });
  if (family?.twins.length) notes.push({ kind: "twins", text: t("panel.twinOf", { names: names(family.twins) }) });

  // "Anak ke-1 dari 2" only from a recorded birth order (BOARDS §1.2).
  const p = family?.position;
  const position = p?.basis === "birth_order" && p.n != null && p.of > 1 ? t("panel.birthPos", { n: p.n, of: p.of }) : "";
  const gender = sexOf(person) === "none" ? t("gender.empty") : t(`gender.${person.gender}`);
  const short = words(lifeLine(person, locale, today), position);
  return {
    centred: centredId === me,
    relation: centredId == null || centredId === me ? null : relationLine(input.kin, person, byId.get(centredId), input.relationships, nameOf, t, locale),
    facts: `${short} · ${gender}`,
    factsShort: short,
    notes,
    groups: [
      group("parent", [{ label: null, rows: parentRows }], missing),
      group("spouse", [{ label: null, rows: spouseRows }]),
      group("child", childSections, [], step),
      group("sibling", [{ label: null, rows: [...siblingRows, ...ghostSiblings] }]),
    ],
  };
}
