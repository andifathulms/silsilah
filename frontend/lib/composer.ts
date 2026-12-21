import { displayOrder, naturalPosition, planBirthOrder, type BirthOrderPlan } from "./birth-order.ts";
import { ChangeSet, type PersonValues } from "./changes.ts";
import type { DatePrecision, Person, PersonRef, Relationship } from "./types";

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
  context: { coParentId?: number; position?: number } = {}
): ComposerState {
  const opposite = f.anchor.gender === "male" ? "female" : f.anchor.gender === "female" ? "male" : "";
  return {
    kind,
    linkKind: kind === "parent" && parentsBy(f, "bio").length >= 2 ? "adopted" : "bio",
    rows: [emptySlot(kind === "spouse" ? opposite : "")],
    father: emptySlot("male"),
    mother: emptySlot("female"),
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
  const typed = [s.father, s.mother].filter(filled);
  if (shared.length === 1) return { existing: shared, added: typed.filter((x) => x.gender !== shared[0].gender).slice(0, 1) };
  return { existing: [], added: typed };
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
    if (refs.length === 2 && s.parentsMarried) marry(refs[0], refs[1], statusOf(s.parentsStatus, added.some((x) => isDeceased(x, f))));
    parents.push(...old.map((p) => p.id), ...refs);
  }
  for (const u of plan.updates) set.updatePerson(existing.find((c) => c.id === u.id)!, { birth_order: u.birth_order });
  rows.forEach((row, i) => {
    const order = plan.created[i];
    if (row.personId !== null && order !== null) {
      const person = f.people.find((p) => p.id === row.personId);
      if (person) set.updatePerson(person, { birth_order: order });
    }
    const ref = add(row, order === null ? {} : { birth_order: order });
    for (const p of parents) set.link("parent_child", p, ref, linkData(kind));
  });
  return set;
}

