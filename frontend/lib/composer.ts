import { displayOrder } from "./birth-order.ts";
import type { DatePrecision, Person, Relationship } from "./types";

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

type T = (key: string, vars?: Record<string, string | number>) => string;
