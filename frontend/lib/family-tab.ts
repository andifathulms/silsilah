import type { Person, PersonFamily, Relationship } from "./types";
import { day, dayLong, lifespan } from "./format.ts";

/** The person page's Keluarga tab as data: GET /people/{id}/family/ put into Indonesian words and reading order
 * (board Profil, frame 2). Pure, so the words are tested without a browser; FamilyTab.tsx only draws it. */
type T = (key: string, vars?: Record<string, string | number>) => string;

export interface TabRow {
  person: Person;
  /** Second line: "lahir 2005 · ibu Rina". */
  meta: string;
  /** Right side: "Ayah", "Adik seayah", "Ibu tiri · juga bibi". */
  label: string;
}
export interface TabChip {
  person: Person;
  year: string;
  tags: string[];
}
export interface TabMarriage {
  person: Person;
  meta: string;
  /** 1, 2, 3 … with two marriages or more, else null. */
  order: number | null;
  /** "Istri ke-1", "Istri" */
  label: string;
  /** "Menikah 1 Juni 1990 · Cerai 15 Maret 2001"; null when this reader may not know. */
  line: string | null;
  childrenLabel: string;
  children: TabChip[];
}
export interface TabChildren {
  label: string;
  /** "Tidak tercatat menikah"; editors only. */
  note: string | null;
  children: TabChip[];
}
export interface FamilyTabModel {
  /** The number beside "Keluarga" in the tabs. */
  count: number;
  parents: TabRow[];
  missingParents: string[];
  /** Why no parent can be added, or null. */
  parentsFull: string | null;
  marriages: TabMarriage[];
  otherChildren: TabChildren[];
  siblings: TabRow[];
  grandparents: TabRow[];
  grandchildren: TabChip[];
  inLaws: TabRow[];
}
export interface FamilyTabInput {
  person: Person;
  people: Person[];
  relationships: Relationship[];
  family: PersonFamily;
  editor: boolean;
  nameOf: (p: Person) => string;
  t: T;
  locale: "id" | "en";
}

const sexOf = (p?: Person | null) => (p?.gender === "male" || p?.gender === "female" ? p.gender : "none");
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Where a second relation is said, and its word ("· juga sepupu"). */
const ALSO: Record<string, string> = {
  step_parents: "stepParent", step_children: "stepChild", siblings: "sibling", grandparents: "grandparent", grandchildren: "grandchild",
  piblings: "pibling", niblings: "nibling", cousins: "cousin", "in_laws.parents": "parentInLaw", "in_laws.children": "childInLaw",
  "in_laws.siblings": "siblingInLaw", "in_laws.co_parents": "besan", "in_laws.co_siblings": "biras",
};

export function familyCount(f: PersonFamily, editor: boolean): number {
  return f.parents.length + f.step_parents.length + f.spouses.length + f.siblings.length
    + f.children.reduce((n, g) => n + g.items.length, 0) + (editor ? f.step_children.length : 0);
}

export function familyTab({ person, people, relationships, family: f, editor, nameOf, t, locale }: FamilyTabInput): FamilyTabModel {
  const me = person.id;
  const byId = new Map([...people, person].map((p) => [p.id, p]));
  const rels = new Map(relationships.map((r) => [r.id, r]));
  const get = (id: number | null | undefined) => (id == null ? undefined : byId.get(id));
  const words = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");
  const role = (key: string, p?: Person | null) => t(`family.${key}.${sexOf(p)}`);

  /** A label with the second relation, if any: "Istri · juga sepupu". At most one is added (K36). */
  const also = (id: number, label: string) => {
    const key = (f.also[String(id)] ?? []).map((k) => ALSO[k]).find(Boolean);
    return key ? `${label} · ${t("panel.also", { word: role(key, get(id)).toLowerCase() })}` : label;
  };
  const row = (id: number, label: string, ...meta: (string | null)[]): TabRow[] => {
    const p = get(id);
    return p ? [{ person: p, label: also(id, label), meta: words(lifespan(p, locale), ...meta) }] : [];
  };
  const chip = (id: number, ...tags: (string | false)[]): TabChip[] => {
    const p = get(id);
    if (!p) return [];
    const about = p.birth_date_precision === "about" ? "± " : "";
    const year = !p.is_living ? lifespan(p, locale) : p.birth_date ? `${about}${p.birth_date.slice(0, 4)}` : "";
    return [{ person: p, year, tags: tags.filter((x): x is string => !!x) }];
  };
  const childChips = (g: PersonFamily["children"][number]) =>
    g.items.flatMap((c) =>
      chip(c.id, editor && c.kind === "adopted" && t("family.tag.adopted"), editor && c.kind === "raised" && t("family.tag.raised"), c.twin && t("family.tag.twin"))
    );

  // Parents and step-parents.
  const kindOf = (kind: string | null) => (editor && kind === "adopted" ? "adoptiveParent" : editor && kind === "raised" ? "raisingParent" : "parent");
  const parents = [
    ...f.parents.flatMap((p) => row(p.id, role(kindOf(p.kind), get(p.id)))),
    ...f.step_parents.flatMap((p) => {
      const via = get(p.via[0]);
      return row(p.id, role("stepParent", get(p.id)), via ? t("family.of", { word: role("spouse", get(p.id)).toLowerCase(), name: nameOf(via) }) : null);
    }),
  ];
  const known = f.parents.filter((p) => f.primary_parents.includes(p.id));
  const missingParents = !editor ? []
    : !known.length ? [t("panel.noFather"), t("panel.noMother")]
    : known.length === 1 ? [t(known[0].role === "father" ? "panel.noMother" : known[0].role === "mother" ? "panel.noFather" : "panel.noOtherParent")]
    : [];

  // Marriages, each with its own children.
  const married = new Map(f.spouses.map((s) => [s.id, s]));
  const on = (date: string, precision?: Relationship["start_date_precision"]) =>
    !precision || precision === "exact" ? dayLong(date, locale) : day(date, precision, locale);
  const marriageLine = (s: PersonFamily["spouses"][number], spouse: Person): string | null => {
    const r = rels.get(s.rel);
    if (!r || r._redacted) return null;
    const start = r.start_date ? t("family.married", { date: on(r.start_date, r.start_date_precision) }) : editor ? t("family.marriedUnknown") : "";
    const end = r.end_date ? on(r.end_date, r.end_date_precision) : "";
    if (s.status === "ongoing") return words(start, r.start_date ? t("family.stillMarried") : "") || null;
    if (s.status === "divorced") return words(start, end ? t("family.divorcedOn", { date: end }) : t("family.divorced"));
    if (s.status === "ended") return words(start, end ? t("family.endedOn", { date: end }) : "") || null;
    const first = get(s.death_of) ?? (spouse.is_living ? person : spouse);
    const year = (r.end_date ?? first.death_date ?? "").slice(0, 4);
    return words(start, t(year ? "family.untilDeathYear" : "family.untilDeath", { name: nameOf(first), year }));
  };
  const marriages = f.spouses.flatMap((s): TabMarriage[] => {
    const spouse = get(s.id);
    if (!spouse) return [];
    const children = f.children.filter((g) => g.other_parent === s.id).flatMap(childChips);
    const several = f.spouses.length > 1;
    const word = role("spouse", spouse);
    const label = several ? t(s.order_basis === "assumed" ? "family.nthAssumed" : "family.nth", { word, n: s.order }) : word;
    return [{
      person: spouse, meta: lifespan(spouse, locale), order: several ? s.order : null, label: also(s.id, label), line: marriageLine(s, spouse),
      childrenLabel: children.length ? t("family.childrenOf", { n: children.length }) : t("family.childrenNone"), children,
    }];
  });

  // Children outside a marriage, then step-children.
  const otherChildren = f.children.filter((g) => g.other_parent == null || !married.has(g.other_parent)).map((g): TabChildren => {
    const children = childChips(g);
    const other = get(g.other_parent);
    if (other) return { label: t("family.childrenWith", { name: nameOf(other), n: children.length }), note: editor ? capital(t("panel.notMarried")) : null, children };
    const key = g.kind === "raised" && editor ? "family.childrenRaised" : f.spouses.length || f.children.length > 1 ? "family.childrenUnknown" : "family.children";
    return { label: t(key, { n: children.length }), note: null, children };
  });
  if (editor && f.step_children.length)
    otherChildren.push({ label: t("family.stepChildren", { n: f.step_children.length }), note: null, children: f.step_children.flatMap((c) => chip(c.id)) });

  // Siblings: "Adik seayah", with the parent they do not share.
  const adoptedBy = (p: number, c: number) =>
    relationships.some((r) => r.type === "parent_child" && r.person_a === p && r.person_b === c && r.is_biological === false && r.nonbio_kind !== "raised");
  const siblings = f.siblings.flatMap((s) => {
    const other = get(s.id);
    const one = s.shared.length === 1 ? get(s.shared[0]) : null;
    const half = s.class === "half_paternal" ? "male" : s.class === "half_maternal" ? "female" : s.class === "half" ? "none" : s.class === "adoptive" && one ? sexOf(one) : null;
    const base = s.twin ? t("panel.sib.twin") : t(s.order === "older" ? "panel.sib.elder" : s.order === "younger" ? "panel.sib.younger" : "panel.sib.any");
    const label = s.class === "step" ? t("panel.sib.step") : s.class === "raised" ? t("panel.sib.raised") : half ? `${base} ${t(`panel.sib.half.${half}`)}` : base;
    const unshared = half ? relationships.filter((r) => r.type === "parent_child" && r.person_b === s.id && !s.shared.includes(r.person_a)).map((r) => get(r.person_a)).find(Boolean) : null;
    const adopted = editor && s.shared.some((p) => adoptedBy(p, s.id));
    return other ? row(s.id, capital(label), unshared ? t("family.parentIs", { word: role("parent", unshared).toLowerCase(), name: nameOf(unshared) }) : null, adopted ? t("panel.adoptedChild") : null) : [];
  });

  const inLaws = [
    ...f.in_laws.parents.flatMap((p) => row(p.id, role("parentInLaw", get(p.id)))),
    ...f.in_laws.children.flatMap((p) => row(p.id, role("childInLaw", get(p.id)), p.via.map((v) => get(v)).filter((v): v is Person => !!v).slice(0, 1).map((v) => t("family.of", { word: role("spouse", get(p.id)).toLowerCase(), name: nameOf(v) }))[0] ?? null)),
    ...f.in_laws.siblings.flatMap((p) => row(p.id, t(p.order === "older" ? "family.inLawElder" : p.order === "younger" ? "family.inLawYounger" : "family.siblingInLaw.none"))),
    ...f.in_laws.co_parents.flatMap((p) => row(p.id, role("besan", get(p.id)))),
    ...f.in_laws.co_siblings.flatMap((p) => row(p.id, role("biras", get(p.id)))),
  ];
  const sides = (side: string) => (side === "father" ? t("family.sideFather") : side === "mother" ? t("family.sideMother") : null);

  return {
    count: familyCount(f, editor),
    parents,
    missingParents,
    parentsFull: known.length >= 2 ? t("family.parentsFull") : null,
    marriages,
    otherChildren,
    siblings,
    grandparents: f.grandparents.flatMap((g) => row(g.id, role("grandparent", get(g.id)), sides(g.side))),
    grandchildren: f.grandchildren.flatMap((g) => chip(g.id)),
    inLaws,
  };
}
