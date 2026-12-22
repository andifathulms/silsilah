// lib/life-events.ts: a person's life line (07 Task 25; spec-pages §1.2 "Lini masa tab"): the rows the tree already
// knows (birth, marriages, children, the deaths of parents and partners, death) with their date precision, then the
// events the family wrote. Pure, no words: titles are keys with their names.
import { fullName } from "./people.ts";
import type { DatePrecision, LifeEvent, LifeEventType, Person, Relationship } from "./types.ts";

export type LifeKind = LifeEventType | "child";
export interface LifeRow {
  key: string;
  kind: LifeKind;
  title: { key: string; vars?: Record<string, string> } | string;
  date: string | null;
  precision: DatePrecision;
  place: string;
  description: string;
  auto: boolean;
  eventId?: number;
}

type Rel = Relationship & { start_date_precision?: DatePrecision | null };

const sex = (g: string | null | undefined) => {
  const v = (g ?? "").toLowerCase();
  return v.startsWith("m") ? "M" : v.startsWith("f") ? "F" : "";
};

/** Own birth first and own death last on the same day; everything else by date, undated at the end. */
function rank(row: LifeRow): number {
  if (row.key === "birth") return 0;
  if (row.key === "death") return 2;
  return 1;
}

export function lifeEvents(person: Person, people: Person[], relationships: Relationship[], events: LifeEvent[]): LifeRow[] {
  const byId = new Map(people.map((p) => [p.id, p]));
  const id = person.id;
  const born = person.birth_date;
  const died = person.is_living ? null : person.death_date;
  const inLife = (d: string) => (!born || d >= born) && (!died || d <= died);
  const rows: LifeRow[] = [];
  const auto = (key: string, kind: LifeKind, title: LifeRow["title"], date: string, precision: DatePrecision | null | undefined, place = "") =>
    rows.push({ key, kind, title, date, precision: precision ?? "exact", place, description: "", auto: true });

  if (born) auto("birth", "birth", { key: "life.born" }, born, person.birth_date_precision, person.birth_place ?? "");
  for (const r of relationships as Rel[]) {
    if (r.type === "spouse" && (r.person_a === id || r.person_b === id)) {
      const other = byId.get(r.person_a === id ? r.person_b : r.person_a);
      if (!other) continue;
      if (r.start_date) auto(`married-${r.id}`, "marriage", { key: "life.married", vars: { name: fullName(other) } }, r.start_date, r.start_date_precision);
      if (!other.is_living && other.death_date && inLife(other.death_date))
        auto(`spouse-died-${other.id}`, "death", { key: `life.spouseDied${sex(other.gender)}`, vars: { name: fullName(other) } }, other.death_date, other.death_date_precision);
    } else if (r.type === "parent_child" && r.person_a === id) {
      const child = byId.get(r.person_b);
      if (child?.birth_date) auto(`child-${child.id}`, "child", { key: "life.child", vars: { name: fullName(child) } }, child.birth_date, child.birth_date_precision);
    } else if (r.type === "parent_child" && r.person_b === id) {
      const parent = byId.get(r.person_a);
      if (parent && !parent.is_living && parent.death_date && inLife(parent.death_date))
        auto(`parent-died-${parent.id}`, "death", { key: `life.parentDied${sex(parent.gender)}`, vars: { name: fullName(parent) } }, parent.death_date, parent.death_date_precision);
    }
  }
  if (died) auto("death", "death", { key: "life.died" }, died, person.death_date_precision, person.death_place ?? "");

  for (const e of events) {
    const row: LifeRow = {
      key: `e${e.id}`,
      kind: e.type,
      title: e.title || { key: `event.${e.type}` },
      date: e.date,
      precision: "exact",
      place: e.place,
      description: e.description,
      auto: false,
      eventId: e.id,
    };
    // A stored birth or death on the day the tree knows takes the automatic row's place.
    const own = e.type === "birth" || e.type === "death" ? rows.findIndex((r) => r.key === e.type && r.date === e.date) : -1;
    if (own >= 0) {
      const replaced = rows[own];
      rows[own] = { ...row, key: replaced.key, precision: replaced.precision, place: e.place || replaced.place };
    } else rows.push(row);
  }

  // Keys of rows the stored events took over keep their place in the order: birth first, death last.
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      const da = a.r.date, db = b.r.date;
      if (!da || !db) return da ? -1 : db ? 1 : a.i - b.i;
      if (da !== db) return da < db ? -1 : 1;
      return rank(a.r) - rank(b.r) || a.i - b.i;
    })
    .map(({ r }) => r);
}
