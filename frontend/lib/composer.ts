import { twinGroupFor } from "./family-rules.ts";
import { displayOrder, naturalPosition, planBirthOrder, type BirthOrderPlan } from "./birth-order.ts";
import { ChangeSet, type PersonValues } from "./changes.ts";
import { generationIndex } from "./generations.ts";
import { fullName } from "./people.ts";
import { reach, type PersonIndex } from "./person-search.ts";
import type { DatePrecision, Entitlements, Person, PersonRef, Relationship } from "./types";

/* ------------------------------------------------------------- form state */

export type RelativeKind = "parent" | "child" | "spouse" | "sibling";
export type LinkKind = "bio" | "adopted" | "raised";
export type MarriageStatus = "married" | "divorce" | "death";
export type GenderValue = "male" | "female" | "";
export interface DateValue {
  date: string | null;
  precision: DatePrecision;
}
export const NO_DATE: DateValue = { date: null, precision: "exact" };

/** One person the form adds: a typed name, or somebody already in the tree. */
export interface PersonSlot {
  name: string;
  personId: number | null;
  gender: GenderValue;
  deceased: boolean;
  birth: DateValue;
  death: DateValue;
  /** Father, mother: "Belum diketahui". Left empty, the person is stored as a placeholder ("Ayah Rizal"). */
  unknown?: boolean;
  /** Child, sibling rows after the first: born together with the row above. */
  twin?: boolean;
}
export function emptySlot(gender: GenderValue = ""): PersonSlot {
  return { name: "", personId: null, gender, deceased: false, birth: NO_DATE, death: NO_DATE };
}

export type CoParent =
  | { type: "person"; id: number }
  | { type: "new"; slot: PersonSlot; married: boolean }
  | { type: "unknown" };

export interface ComposerState {
  kind: RelativeKind;
  /** Parent and child links: kandung, angkat, diasuh. */
  linkKind: LinkKind;
  /** Child, sibling: one per typed line. Spouse: the first row. Kept when the kind changes. */
  rows: PersonSlot[];
  father: PersonSlot;
  mother: PersonSlot;
  /** "Mereka menikah", and the marriage's status (null = not chosen: follows "sudah wafat"). */
  parentsMarried: boolean;
  parentsStatus: MarriageStatus | null;
  /** Child: null = the reader still has to choose. */
  coParent: CoParent | null;
  /** Place among the children, 0 = eldest; null = where the tree would put them. */
  position: number | null;
  marriageStart: DateValue;
  marriageStatus: MarriageStatus | null;
  /** null = untouched: "Ditinggal wafat" takes the date of death. */
  marriageEnd: DateValue | null;
  /** Relationship id → answer for the anchor's other ongoing marriages. */
  otherMarriages: Record<number, MarriageStatus>;
  siblingKind: "full" | "father" | "mother";
  siblingAge: "older" | "younger" | "unknown";
  note: string;
}

/* ----------------------------------------------------------------- family */

export interface FamilyParent {
  person: Person;
  rel: Relationship;
  kind: LinkKind;
}
export interface FamilySpouse {
  person: Person;
  rel: Relationship;
  ended: boolean;
}
export interface ComposerFamily {
  anchor: Person;
  parents: FamilyParent[];
  spouses: FamilySpouse[];
  /** In the tree's order, children of every marriage together. */
  children: Person[];
  people: Person[];
  relationships: Relationship[];
}

export function linkKindOf(rel: Relationship): LinkKind {
  if (rel.is_biological !== false) return "bio"; // null (redacted) reads as plain
  return rel.nonbio_kind === "raised" ? "raised" : "adopted";
}

function childrenOf(ids: number[], people: Person[], relationships: Relationship[], every = false): Person[] {
  const count = new Map<number, number>();
  for (const r of relationships)
    if (r.type === "parent_child" && !r._pending && ids.includes(r.person_a)) count.set(r.person_b, (count.get(r.person_b) ?? 0) + 1);
  const need = every ? ids.length : 1;
  return displayOrder(people.filter((p) => p.id > 0 && (count.get(p.id) ?? 0) >= need));
}

/** The anchor's close family, from the loaded tree (pending people and links left out). */
export function familyOf(anchorId: number, people: Person[], relationships: Relationship[]): ComposerFamily | null {
  const byId = new Map(people.filter((p) => p.id > 0 && !p.is_archived).map((p) => [p.id, p]));
  const anchor = byId.get(anchorId);
  if (!anchor) return null;
  const live = relationships.filter((r) => !r._pending && byId.has(r.person_a) && byId.has(r.person_b));
  const parents = live
    .filter((r) => r.type === "parent_child" && r.person_b === anchorId)
    .map((rel) => ({ person: byId.get(rel.person_a)!, rel, kind: linkKindOf(rel) }));
  const order = (g: string) => (g === "male" ? 0 : g === "female" ? 1 : 2);
  parents.sort((a, b) => order(a.person.gender) - order(b.person.gender) || a.person.id - b.person.id);
  const spouses = live
    .filter((r) => r.type === "spouse" && (r.person_a === anchorId || r.person_b === anchorId))
    .map((rel) => ({
      person: byId.get(rel.person_a === anchorId ? rel.person_b : rel.person_a)!,
      rel,
      ended: !!rel.end_reason || !!rel.end_date,
    }));
  const rank = (s: FamilySpouse) => s.rel.marriage_rank?.[anchorId] ?? Number.MAX_SAFE_INTEGER;
  const start = (s: FamilySpouse) => s.rel.start_date ?? "~";
  spouses.sort((a, b) => rank(a) - rank(b) || (start(a) < start(b) ? -1 : start(a) > start(b) ? 1 : a.rel.id - b.rel.id));
  const all = [...byId.values()];
  return { anchor, parents, spouses, children: childrenOf([anchorId], all, live), people: all, relationships: live };
}

const parentsBy = (f: ComposerFamily, kind: LinkKind) => f.parents.filter((p) => p.kind === kind);

/** Parents a new sibling shares with the anchor: the biological ones, else the adoptive ones. */
export function sharedParents(f: ComposerFamily): Person[] {
  const bio = parentsBy(f, "bio");
  return (bio.length ? bio : parentsBy(f, "adopted")).slice(0, 2).map((p) => p.person);
}

/** Why a kind can't be added from the context bar, the sheet footer or the chooser. */
export function kindReasons(f: ComposerFamily, t: T): Partial<Record<RelativeKind, string>> {
  return parentsBy(f, "bio").length >= 2 ? { parent: t("composer.parentsFull") } : {};
}

/** The co-parent chosen when the form opens (spec-editor §4.2 item 1): never a guess between two marriages. */
export function defaultCoParent(f: ComposerFamily, contextId?: number): CoParent | null {
  if (contextId != null) return { type: "person", id: contextId };
  const ongoing = f.spouses.filter((s) => !s.ended);
  if (ongoing.length === 1) return { type: "person", id: ongoing[0].person.id };
  if (f.spouses.length === 1) return { type: "person", id: f.spouses[0].person.id };
  return f.spouses.length ? null : { type: "unknown" };
}

export function initialState(
  kind: RelativeKind,
  f: ComposerFamily,
  context: { coParentId?: number; position?: number; unknownParents?: boolean } = {}
): ComposerState {
  const opposite = f.anchor.gender === "male" ? "female" : f.anchor.gender === "female" ? "male" : "";
  return {
    kind,
    linkKind: kind === "parent" && parentsBy(f, "bio").length >= 2 ? "adopted" : "bio",
    rows: [emptySlot(kind === "spouse" ? opposite : "")],
    father: { ...emptySlot("male"), unknown: !!context.unknownParents },
    mother: { ...emptySlot("female"), unknown: !!context.unknownParents },
    parentsMarried: true,
    parentsStatus: null,
    coParent: defaultCoParent(f, context.coParentId),
    position: context.position ?? null,
    marriageStart: NO_DATE,
    marriageStatus: null,
    marriageEnd: null,
    otherMarriages: Object.fromEntries(
      f.spouses.filter((s) => !s.ended && !s.person.is_living).map((s) => [s.rel.id, "death" as const])
    ),
    siblingKind: "full",
    siblingAge: "unknown",
    note: "",
  };
}

/* ---------------------------------------------------------------- reading */

type T = (key: string, vars?: Record<string, string | number>) => string;

const filled = (s: PersonSlot) => s.personId !== null || s.name.trim() !== "";
const filledRows = (s: ComposerState) => s.rows.filter(filled);

/** The two parent places of the chosen kind: who is recorded, what is typed. */
export function parentSides(s: ComposerState, f: ComposerFamily) {
  const known = parentsBy(f, s.linkKind).map((p) => p.person);
  const father = known.find((p) => p.gender === "male") ?? null;
  const mother = known.find((p) => p.gender === "female") ?? null;
  const loose = known.find((p) => p.gender !== "male" && p.gender !== "female") ?? null;
  const free = known.length >= 2 ? 0 : 2 - known.length;
  return { known, father, mother, loose, free };
}

export function statusOf(chosen: MarriageStatus | null, deceased: boolean): MarriageStatus {
  return chosen ?? (deceased ? "death" : "married");
}

const isDeceased = (slot: PersonSlot, f: ComposerFamily) =>
  slot.personId === null ? slot.deceased : !f.people.find((p) => p.id === slot.personId)?.is_living;

/** The new marriage's end date: what was typed, else the date of death for "Ditinggal wafat". */
export function marriageEndOf(s: ComposerState, f: ComposerFamily): DateValue {
  const slot = s.rows[0];
  const status = statusOf(s.marriageStatus, isDeceased(slot, f) || !f.anchor.is_living);
  if (status === "married") return NO_DATE;
  if (s.marriageEnd) return s.marriageEnd;
  if (status === "divorce") return NO_DATE;
  const person = slot.personId === null ? null : f.people.find((p) => p.id === slot.personId);
  if (person ? !person.is_living : slot.deceased)
    return person ? { date: person.death_date, precision: person.death_date_precision ?? "exact" } : slot.death;
  return { date: f.anchor.death_date, precision: f.anchor.death_date_precision ?? "exact" };
}

/** Children the new ones join, in order, and where they go. */
export function orderPlan(s: ComposerState, f: ComposerFamily): { existing: Person[]; position: number; plan: BirthOrderPlan } {
  const rows = filledRows(s);
  const shared = s.kind === "sibling" ? siblingParents(s, f).existing.map((p) => p.id) : [];
  let existing = s.kind === "child" ? f.children : shared.length ? childrenOf(shared, f.people, f.relationships) : [f.anchor];
  const used = new Set(rows.map((r) => r.personId));
  existing = existing.filter((c) => !used.has(c.id));
  const natural = naturalPosition(existing, rows.length === 1 ? rows[0].birth.date : null);
  const me = existing.findIndex((c) => c.id === f.anchor.id);
  const byAge = s.kind !== "sibling" || s.siblingAge === "unknown" ? natural : s.siblingAge === "older" ? me : Math.max(natural, me + 1);
  const position = Math.min(s.position ?? byAge, existing.length);
  return { existing, position, plan: planBirthOrder(existing, Math.max(rows.length, 1), position, natural) };
}

/** A sibling's parents: people already recorded and new ones typed here. */
export function siblingParents(s: ComposerState, f: ComposerFamily): { existing: Person[]; added: PersonSlot[] } {
  const shared = sharedParents(f);
  if (shared.length === 2) {
    const [a, b] = shared;
    const father = a.gender === "female" ? b : a;
    const mother = father === a ? b : a;
    return { existing: s.siblingKind === "full" ? shared : [s.siblingKind === "father" ? father : mother], added: [] };
  }
  const typed = [s.father, s.mother].filter(filled).map((x) => ({ ...x, unknown: false }));
  if (shared.length === 1) return { existing: shared, added: typed.filter((x) => x.gender !== shared[0].gender).slice(0, 1) };
  const label = (x: PersonSlot) => `${x.gender === "female" ? "Ibu" : "Ayah"} ${f.anchor.name}`;
  return {
    existing: [],
    added: [s.father, s.mother].flatMap((x) => (filled(x) ? [{ ...x, unknown: false }] : x.unknown ? [{ ...x, name: label(x) }] : [])),
  };
}

/** The rows that are twins of each other: lists of row indexes ("Kembar dengan atas" joins a row to the one above). */
export function twinRows(rows: PersonSlot[]): number[][] {
  const sets: number[][] = [];
  rows.forEach((row, i) => {
    if (!i || !row.twin) return;
    const last = sets[sets.length - 1];
    if (last && last[last.length - 1] === i - 1) last.push(i);
    else sets.push([i - 1, i]);
  });
  return sets;
}

/* -------------------------------------------------------------------- ops */

const linkData = (k: LinkKind) => (k === "bio" ? { is_biological: true } : { is_biological: false, nonbio_kind: k });

function dates(prefix: "start_date" | "end_date" | "birth_date" | "death_date", v: DateValue) {
  return v.date ? { [prefix]: v.date, [`${prefix}_precision`]: v.precision } : {};
}

function marriageData(status: MarriageStatus, start: DateValue, end: DateValue) {
  return {
    ...dates("start_date", start),
    ...(status === "married" ? {} : { end_reason: status, ...dates("end_date", end) }),
  };
}

/** The whole form as one bundle: one request per action (spec-editor §4.0). */
export function buildComposerChanges(s: ComposerState, f: ComposerFamily): ChangeSet {
  const set = new ChangeSet();
  const anchor = f.anchor.id;
  const add = (slot: PersonSlot, extra: PersonValues = {}): PersonRef =>
    slot.personId ??
    set.createPerson({
      name: slot.name.trim(),
      gender: slot.gender,
      is_living: !slot.deceased,
      ...dates("birth_date", slot.birth),
      ...(slot.deceased ? dates("death_date", slot.death) : {}),
      ...(slot.unknown && s.kind === "sibling" ? { is_placeholder: true } : {}),
      ...extra,
    });
  const marry = (a: PersonRef, b: PersonRef, status: MarriageStatus) => set.link("spouse", a, b, marriageData(status, NO_DATE, NO_DATE));
  const married = (a: number, b: number) =>
    f.relationships.some((r) => r.type === "spouse" && [r.person_a, r.person_b].includes(a) && [r.person_a, r.person_b].includes(b));

  if (s.kind === "parent") {
    const { known } = parentSides(s, f);
    const typed = [s.father, s.mother].filter(filled).slice(0, 2 - known.length);
    const refs = typed.map((slot) => add(slot));
    for (const ref of refs) set.link("parent_child", ref, anchor, linkData(s.linkKind));
    const pair: PersonRef[] = [...known.map((p) => p.id as PersonRef), ...refs];
    if (pair.length === 2 && s.parentsMarried && !(typeof pair[0] === "number" && typeof pair[1] === "number" && married(pair[0], pair[1]))) {
      const dead = typed.some((x) => isDeceased(x, f)) || known.some((p) => !p.is_living);
      marry(pair[0], pair[1], statusOf(s.parentsStatus, dead));
    }
    return set;
  }

  if (s.kind === "spouse") {
    const slot = s.rows[0];
    if (!f.anchor.gender && slot.gender) set.updatePerson(f.anchor, { gender: slot.gender === "male" ? "female" : "male" });
    const ref = add(slot);
    const status = statusOf(s.marriageStatus, isDeceased(slot, f) || !f.anchor.is_living);
    set.link("spouse", anchor, ref, marriageData(status, s.marriageStart, marriageEndOf(s, f)));
    for (const o of f.spouses) {
      const answer = s.otherMarriages[o.rel.id];
      if (o.ended || !answer || answer === "married") continue;
      const dead = !o.person.is_living ? o.person : !f.anchor.is_living ? f.anchor : null;
      set.updateRelationship(o.rel, {
        end_reason: answer,
        ...(answer === "death" && dead?.death_date
          ? { end_date: dead.death_date, end_date_precision: dead.death_date_precision ?? "exact" }
          : {}),
      });
    }
    return set;
  }

  const rows = filledRows(s);
  const { plan, existing } = orderPlan(s, f);
  const parents: PersonRef[] = [];
  let kind: LinkKind = "bio";
  if (s.kind === "child") {
    kind = s.linkKind;
    parents.push(anchor);
    if (s.coParent?.type === "person") parents.push(s.coParent.id);
    if (s.coParent?.type === "new" && filled(s.coParent.slot)) {
      const ref = add(s.coParent.slot);
      parents.push(ref);
      if (s.coParent.married) marry(anchor, ref, statusOf(null, isDeceased(s.coParent.slot, f) || !f.anchor.is_living));
    }
  } else {
    const { existing: old, added } = siblingParents(s, f);
    const refs = added.map((slot) => add(slot));
    for (const ref of refs) if (!old.length) set.link("parent_child", ref, anchor, linkData("bio"));
    if (refs.length === 2 && s.parentsMarried && !added.some((x) => x.unknown)) marry(refs[0], refs[1], statusOf(s.parentsStatus, added.some((x) => isDeceased(x, f))));
    parents.push(...old.map((p) => p.id), ...refs);
  }
  for (const u of plan.updates) set.updatePerson(existing.find((c) => c.id === u.id)!, { birth_order: u.birth_order });
  // Twins share the number of the first of them, and one twin_group (birth links only).
  const orders = [...plan.created];
  const groups = new Map<number, number>();
  const taken = existing.map((c) => ({ id: c.id, birth_order: c.birth_order, twin_group: c.twin_group }));
  for (const set_ of kind === "bio" ? twinRows(rows) : []) {
    for (const i of set_) orders[i] = plan.created[set_[0]];
    const group = twinGroupFor(set_.map((i) => ({ id: -1 - i, birth_order: orders[i], twin_group: null })), taken);
    for (const i of set_) groups.set(i, group);
    taken.push({ id: -1 - set_[0], birth_order: null, twin_group: group });
  }
  rows.forEach((row, i) => {
    const values: PersonValues = {
      ...(orders[i] === null ? {} : { birth_order: orders[i] }),
      ...(groups.has(i) ? { twin_group: groups.get(i) } : {}),
    };
    if (row.personId !== null && Object.keys(values).length) {
      const person = f.people.find((p) => p.id === row.personId);
      if (person) set.updatePerson(person, values);
    }
    const ref = add(row, values);
    for (const p of parents) set.link("parent_child", p, ref, linkData(kind));
  });
  return set;
}

/* ---------------------------------------------------------------- preview */

export interface PreviewBox {
  key: string;
  label: string;
  state: "existing" | "new" | "unknown" | "more";
  /** Bottom row: this child's drop carries the tree's angkat or asuh mark. */
  mark?: "adopted" | "raised";
}
export interface PreviewDiagram {
  /** One or two people side by side. */
  top: PreviewBox[];
  /** "=" between them; false = together only through the children. */
  married: boolean;
  bottom: PreviewBox[];
  /** Plan limit: new boxes carry a lock. */
  locked: boolean;
}
export interface ComposerPreview {
  state: "empty" | "ok" | "blocked";
  /** Footer line, without the approval note. */
  sentence: string;
  /** Short caption of the phone's collapsed preview row. */
  caption: string;
  submitLabel: string;
  canSubmit: boolean;
  /** Shown under a disabled submit; null = plainly disabled. */
  reason: string | null;
  /** Plan limit: the info notice, and "Lihat paket" instead of the submit. */
  limit: { kind: "people" | "generations"; notice: string } | null;
  diagram: PreviewDiagram;
  /** The toast after saving. */
  summary: string;
}

export interface PreviewContext {
  t: T;
  proposing: boolean;
  /** Loaded: until the family is in, nothing can be sent (B7). */
  ready: boolean;
  entitlements?: Pick<Entitlements, "max_people" | "max_generations"> | null;
  planName?: string;
  peopleCount: number;
  /** A date field shows an error. */
  badDate?: boolean;
}

function newPeople(s: ComposerState, f: ComposerFamily): number {
  const slots =
    s.kind === "parent"
      ? [s.father, s.mother]
      : s.kind === "spouse"
        ? [s.rows[0]]
        : [...s.rows, ...(s.kind === "sibling" ? siblingParents(s, f).added : s.coParent?.type === "new" ? [s.coParent.slot] : [])];
  return slots.filter((x) => x.personId === null && x.name.trim() !== "").length;
}

/** Generations the tree has after this change (the server still decides). */
export function generationsAfter(s: ComposerState, f: ComposerFamily): number {
  const g = generationIndex(f.people.map((p) => p.id), f.relationships);
  const up = (x: PersonSlot) => (x.personId === null ? 1 : g.up(x.personId));
  const down = (x: PersonSlot) => (x.personId === null ? 1 : g.down(x.personId));
  const a = f.anchor.id;
  let depth = g.total;
  if (s.kind === "parent") for (const p of [s.father, s.mother].filter(filled)) depth = Math.max(depth, up(p) + g.down(a));
  if (s.kind === "child")
    for (const r of filledRows(s)) {
      const co = s.coParent?.type === "person" ? g.up(s.coParent.id) : s.coParent?.type === "new" ? up(s.coParent.slot) : 0;
      depth = Math.max(depth, Math.max(g.up(a), co) + down(r));
    }
  if (s.kind === "sibling") {
    const { existing, added } = siblingParents(s, f);
    const top = Math.max(0, ...existing.map((p) => g.up(p.id)), ...added.map(up));
    for (const r of filledRows(s)) depth = Math.max(depth, top + down(r));
    if (!existing.length && added.length) depth = Math.max(depth, top + g.down(a));
  }
  return depth;
}

export function composerPreview(s: ComposerState, f: ComposerFamily, ctx: PreviewContext): ComposerPreview {
  const { t } = ctx;
  const nameOf = (x: PersonSlot) => {
    const p = x.personId === null ? null : f.people.find((q) => q.id === x.personId);
    return p ? fullName(p) : x.name.trim();
  };
  const anchor = fullName(f.anchor);
  const box = (p: Person): PreviewBox => ({ key: `p${p.id}`, label: p.name, state: "existing" });
  const slotBox = (x: PersonSlot, key: string): PreviewBox => ({ key, label: nameOf(x), state: x.personId === null ? "new" : "existing" });
  const unknown: PreviewBox = { key: "unknown", label: t("composer.unknown"), state: "unknown" };
  const rows = filledRows(s);
  const n = rows.length;
  let sentence = "";
  let caption = "";
  let summary = "";
  let label = t(`composer.submit.${s.kind}`);
  let reason: string | null = null;
  let any = n > 0;
  const diagram: PreviewDiagram = { top: [], married: false, bottom: [], locked: false };
  const lk = s.kind === "child" || s.kind === "parent" ? s.linkKind : "bio";
  const marked = (b: PreviewBox, k: LinkKind): PreviewBox => (k === "bio" ? b : { ...b, mark: k });
  const isCouple = (a: number, b: number) =>
    f.relationships.some((r) => r.type === "spouse" && ((r.person_a === a && r.person_b === b) || (r.person_a === b && r.person_b === a)));

  /** At most three boxes: the new ones, then the two nearest children of the same pair; "+n" counts the rest. */
  const bottom = (existing: Person[], at: number, parents: number[], fresh: PreviewBox[]): PreviewBox[] => {
    const ofPair = (c: Person) => {
      const own = f.relationships.filter((r) => r.type === "parent_child" && r.person_b === c.id).map((r) => r.person_a);
      return own.length === parents.length && parents.every((p) => own.includes(p));
    };
    const shownNew = fresh.slice(0, 3);
    const left = existing.slice(0, at).filter(ofPair);
    const right = existing.slice(at).filter(ofPair);
    const room = 3 - shownNew.length;
    const takeLeft = Math.min(left.length, right.length ? Math.max(room - right.length, Math.ceil(room / 2)) : room);
    const before = left.slice(left.length - takeLeft);
    const after = right.slice(0, room - takeLeft);
    const hidden = left.length + right.length - before.length - after.length + fresh.length - shownNew.length;
    const more: PreviewBox[] = hidden > 0 ? [{ key: "more", label: `+${hidden}`, state: "more" }] : [];
    const old = (c: Person) => {
      const rel = f.relationships.find((r) => r.type === "parent_child" && r.person_b === c.id && r.person_a === parents[0]);
      return marked(box(c), rel ? linkKindOf(rel) : "bio");
    };
    return [...more, ...before.map(old), ...shownNew.map((b) => marked(b, lk)), ...after.map(old)];
  };

  if (s.kind === "parent") {
    const { known } = parentSides(s, f);
    const typed = [s.father, s.mother].filter(filled).slice(0, 2 - known.length);
    any = typed.length > 0;
    const names = typed.map(nameOf);
    const word = (x: PersonSlot) => t(`composer.parentWord.${x.gender || "none"}`);
    const kindWord = t(`composer.kind.${lk}`);
    const pair = [...known.map(box), ...typed.map((x, i) => slotBox(x, `n${i}`))];
    diagram.top = pair.length === 2 ? pair : [...pair, unknown];
    diagram.married = pair.length === 2 && (s.parentsMarried || (known.length === 2 && isCouple(known[0].id, known[1].id)));
    diagram.bottom = [marked(box(f.anchor), lk)];
    if (names.length === 2) {
      sentence = t(s.parentsMarried ? "composer.s.parents" : "composer.s.parentsUnmarried", { a: names[0], b: names[1], anchor, kind: kindWord });
      summary = t("composer.done.parents", { a: names[0], b: names[1], anchor });
    } else if (names.length === 1) {
      sentence = t("composer.s.parent", { name: names[0], word: `${word(typed[0])} ${kindWord}`, anchor });
      summary = t("composer.done.one", { name: names[0], word: lk === "bio" ? word(typed[0]) : `${word(typed[0])} ${kindWord}`, anchor });
    }
    if (any && lk === "bio" && parentsBy(f, "adopted").length) sentence += ` ${t("composer.s.staysAdopted", { anchor })}`;
    caption = any ? sentence : "";
  } else if (s.kind === "spouse") {
    const slot = s.rows[0];
    const role = t(`composer.spouseWord.${slot.gender || "none"}`);
    const start = s.marriageStart.date;
    const nth = 1 + f.spouses.filter((o) => !start || !o.rel.start_date || o.rel.start_date <= start).length;
    diagram.top = [box(f.anchor), any ? slotBox(slot, "n0") : unknown];
    diagram.married = true;
    if (any) {
      sentence = t(f.spouses.length ? "composer.s.spouseNth" : "composer.s.spouse", { name: nameOf(slot), role, n: nth, anchor });
      for (const o of f.spouses) {
        const a = s.otherMarriages[o.rel.id];
        if (!o.ended && a && a !== "married") sentence += ` ${t("composer.s.otherMarriage", { name: fullName(o.person), status: t(`composer.status.${a}`).toLowerCase() })}`;
      }
      summary = t("composer.done.one", { name: nameOf(slot), word: role, anchor });
    }
    caption = sentence;
    const open = f.spouses.find((o) => !o.ended && !s.otherMarriages[o.rel.id]);
    if (open) reason = t("composer.reason.otherMarriage", { name: fullName(open.person) });
  } else {
    const { existing, position, plan } = orderPlan(s, f);
    const fresh = rows.map((r, i) => slotBox(r, `n${i}`));
    const from = plan.first;
    const to = plan.first + n - 1;
    if (s.kind === "child") {
      const coPerson = s.coParent?.type === "person" ? f.people.find((p) => p.id === (s.coParent as { id: number }).id) ?? null : null;
      const coSlot = s.coParent?.type === "new" && filled(s.coParent.slot) ? s.coParent : null;
      const co = coPerson ? fullName(coPerson) : coSlot ? nameOf(coSlot.slot) : null;
      diagram.top = [box(f.anchor), coPerson ? box(coPerson) : coSlot ? slotBox(coSlot.slot, "co") : unknown];
      diagram.married = coPerson ? isCouple(f.anchor.id, coPerson.id) : !!coSlot?.married;
      diagram.bottom = bottom(existing, position, coPerson ? [f.anchor.id, coPerson.id] : coSlot ? [] : [f.anchor.id], fresh);
      const of = co ? t("composer.pair", { a: anchor, b: co }) : anchor;
      const v = { name: n ? nameOf(rows[0]) : "", count: n, n: from, from, to, of, anchor };
      const many = n > 1 ? "Many" : "";
      if (n) {
        sentence = lk !== "bio" ? t(`composer.s.child.${lk}${many}`, v) : n > 1 ? t("composer.s.childMany", v) : t(co ? "composer.s.child" : "composer.s.childAlone", v);
        summary = t(n > 1 ? "composer.done.children" : "composer.done.child", v);
      }
      caption = t(n > 1 ? "composer.caption.children" : "composer.caption.child", v);
      if (n > 1) label = t("composer.submit.children", { n });
      if (s.coParent === null) reason = t("composer.reason.coParent");
      if (s.coParent?.type === "new" && !filled(s.coParent.slot)) reason = t("composer.reason.coParentName");
    } else {
      const { existing: old, added } = siblingParents(s, f);
      const pair = [...old.map(box), ...added.map((x, i) => slotBox(x, `a${i}`))].slice(0, 2);
      diagram.top = pair.length === 2 ? pair : [...pair, unknown];
      diagram.married = pair.length === 2 && (old.length === 2 ? isCouple(old[0].id, old[1].id) : s.parentsMarried);
      diagram.bottom = bottom(existing, position, old.map((p) => p.id), fresh);
      const names = [...old.map(fullName), ...added.map(nameOf)];
      const half = sharedParents(f).length === 2 && s.siblingKind !== "full" ? s.siblingKind : null;
      const base = t(`composer.siblingWord.${s.siblingAge}`);
      const word = half ? `${base} ${t(`composer.half.${half}`)}` : `${base} ${t("composer.kind.bio")}`;
      const missing = half === "father" ? "female" : half === "mother" ? "male" : old[0]?.gender === "male" || added[0]?.gender === "male" ? "female" : "male";
      const of =
        names.length >= 2
          ? t("composer.pair", { a: names[0], b: names[1] })
          : names.length === 1
            ? t("composer.withUnknown", { a: names[0], word: t(`composer.parentWord.${missing}`) })
            : "";
      if (n) {
        sentence = added.length && added.every((x) => x.unknown)
          ? t("composer.s.siblingUnknown", { a: n > 1 ? t("composer.sib.count", { count: n }) : nameOf(rows[0]), b: anchor })
          : t(n > 1 ? "composer.s.siblings" : "composer.s.sibling", { name: nameOf(rows[0]), count: n, word, anchor, of });
        summary = n > 1 ? t("composer.done.siblings", { count: n, anchor }) : t("composer.done.one", { name: nameOf(rows[0]), word: half ? word : base, anchor });
      }
      caption = sentence;
      if (n > 1) label = t("composer.submit.siblings", { n });
      if (!names.length) {
        reason = t("composer.reason.siblingParents");
        if (n) sentence = reason;
      }
    }
  }

  // Plan limits, said before anyone taps (spec-editor §7.5).
  let limit: ComposerPreview["limit"] = null;
  const count = newPeople(s, f);
  const maxP = ctx.entitlements?.max_people ?? null;
  const maxG = ctx.entitlements?.max_generations ?? null;
  const plan = ctx.planName ?? "";
  if (any && maxP !== null && count > 0 && ctx.peopleCount + count > maxP) {
    sentence = t("composer.limit.people", { plan, max: maxP, left: Math.max(0, maxP - ctx.peopleCount), n: count });
    limit = { kind: "people", notice: `${sentence} ${t("composer.limit.safe")}` };
  } else if (any && maxG !== null) {
    const depth = generationsAfter(s, f);
    const now = generationIndex(f.people.map((p) => p.id), f.relationships).total;
    if (depth > maxG && depth > now) {
      sentence = t("composer.limit.generationsLine", { plan, max: maxG, n: depth });
      limit = { kind: "generations", notice: `${t("composer.limit.generations", { plan, max: maxG, n: depth })} ${t("composer.limit.safe")}` };
    }
  }
  diagram.locked = limit?.kind === "generations";
  if (ctx.badDate) reason ??= t("composer.reason.date");
  return {
    state: limit ? "blocked" : any ? "ok" : "empty",
    sentence: any ? sentence : "",
    caption: caption || t("composer.hint"),
    submitLabel: ctx.proposing ? t("composer.submit.propose") : label,
    canSubmit: ctx.ready && any && !reason && !limit,
    reason: any ? reason : null,
    limit,
    diagram,
    summary,
  };
}

/* ------------------------------------------------------------ who can be picked */

/** People the name fields show as "sudah ada" but can't offer, with the reason. */
export function excludedPeople(s: ComposerState, f: ComposerFamily, index: PersonIndex, t: T): Map<number, string> {
  const out = new Map<number, string>();
  const a = f.anchor;
  const anchor = fullName(a);
  const set = (id: number, key: string, vars: Record<string, string> = {}) => {
    if (!out.has(id)) out.set(id, t(key, { anchor, ...vars }));
  };
  set(a.id, "picker.no.self");
  for (const x of f.spouses) set(x.person.id, "picker.no.already", { word: t(`composer.spouseWord.${x.person.gender || "none"}`) });
  for (const x of f.parents) set(x.person.id, "picker.no.already", { word: t(`composer.parentWord.${x.person.gender || "none"}`) });
  for (const x of f.children) set(x.id, "picker.no.already", { word: t("composer.childWord") });
  const below = reach(index.children, a.id);
  const above = reach(index.parents, a.id);
  if (s.kind === "parent") for (const id of below) set(id, "picker.no.descendant");
  if (s.kind === "child" || s.kind === "sibling") for (const id of above) set(id, "picker.no.ancestor");
  if (s.kind === "spouse") for (const id of [...below, ...above]) set(id, "picker.no.directLine");
  if (s.kind === "sibling") for (const p of index.parents.get(a.id) ?? []) for (const id of index.children.get(p) ?? []) set(id, "picker.no.already", { word: t("composer.siblingWord.unknown") });
  if (s.kind === "child" || s.kind === "sibling") {
    const same = s.kind === "child" ? s.linkKind : "bio";
    const per = new Map<number, number>();
    for (const r of f.relationships) if (r.type === "parent_child" && linkKindOf(r) === same) per.set(r.person_b, (per.get(r.person_b) ?? 0) + 1);
    if (same !== "raised") for (const [id, n] of per) if (n >= 2) set(id, "picker.no.parentsFull", { kind: t(`composer.kind.${same}`) });
  }
  return out;
}
