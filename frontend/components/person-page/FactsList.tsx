"use client";

import { confidenceFor } from "@/components/facts/FactsPanel";
import Tag from "@/components/ui/Tag";
import { day, dayLong } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { DatePrecision, Person, PersonFact } from "@/lib/types";

type T = (key: string, vars?: Record<string, string | number>) => string;

export interface FactRow {
  key: string;
  label: string;
  value: string;
  /** The confidence of a sourced date: "Pasti", "Kemungkinan", "Belum pasti". */
  sure?: string | null;
}

/** "12 Maret 1940", "sekitar 1943", "1931". */
export function longDay(date: string, precision: DatePrecision | undefined, locale: Locale): string {
  return (precision ?? "exact") === "exact" ? dayLong(date, locale) : day(date, precision, locale);
}

const join = (...parts: (string | null | undefined)[]) => parts.filter((p) => p && p.trim()).join(" · ");

/** The facts of the person page, only those with a value, in the order of 07 Task 22.5. `scope`: among how many
 *  children "anak ke-n" counts (`birthScope`), when the graph is loaded. */
export function factRows(person: Person, facts: PersonFact[], scope: number | null, t: T, locale: Locale): FactRow[] {
  const rows: FactRow[] = [];
  const conf = (field: "birth_date" | "death_date") => {
    const c = confidenceFor(facts, field);
    return c ? t(`facts.conf.${c}`) : null;
  };
  const birth = person.birth_date ? longDay(person.birth_date, person.birth_date_precision, locale) : "";
  if (birth || person.birth_place)
    rows.push({ key: "born", label: t("pp.f.born"), value: join(birth, person.birth_place), sure: birth ? conf("birth_date") : null });
  if (!person.is_living) {
    const death = person.death_date ? longDay(person.death_date, person.death_date_precision, locale) : t("pp.f.noDate");
    rows.push({ key: "died", label: t("pp.f.died"), value: join(death, person.death_place), sure: person.death_date ? conf("death_date") : null });
  }
  if (person.birth_order != null) {
    const n = person.birth_order;
    const of = Math.max(scope ?? 0, n);
    rows.push({ key: "order", label: t("pp.f.birthOrder"), value: of > 1 ? t("panel.birthPos", { n, of }) : t("pp.f.nth", { n }) });
  }
  const g = (person.gender || "").toLowerCase();
  rows.push({
    key: "gender",
    label: t("pp.f.gender"),
    value: g.startsWith("m") ? t("gender.male") : g.startsWith("f") ? t("gender.female") : t("gender.empty"),
  });
  if (person.origin_place) rows.push({ key: "origin", label: t("pp.f.origin"), value: person.origin_place });
  if (person.is_living && person.domicile) rows.push({ key: "domicile", label: t("pp.f.domicile"), value: person.domicile });
  if (person.burial_place || person.burial_plot)
    rows.push({ key: "grave", label: t("pp.f.grave"), value: join(person.burial_place, person.burial_plot) });
  if (person.marga) rows.push({ key: "marga", label: t("pp.f.marga"), value: person.marga });
  if (person.other_names?.length) rows.push({ key: "names", label: t("pp.f.otherNames"), value: person.other_names.join(", ") });
  if (person.religion) rows.push({ key: "religion", label: t("pp.f.religion"), value: person.religion });
  if (person.ethnicity) rows.push({ key: "ethnicity", label: t("pp.f.ethnicity"), value: person.ethnicity });
  return rows;
}

/** The facts `dl` of the hero (07 Task 22.5; Profil frame 1). */
export default function FactsList({ rows }: { rows: FactRow[] }) {
  return (
    <dl className="prof-facts">
      {rows.map((r) => (
        <div key={r.key} className="prof-fact">
          <dt>{r.label}</dt>
          <dd className={r.key === "born" || r.key === "died" || r.key === "order" ? "num" : undefined}>
            {r.value}
            {r.sure && (
              <>
                {" "}
                <Tag>{r.sure}</Tag>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

