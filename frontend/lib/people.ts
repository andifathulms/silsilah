/** Small, pure helpers for presenting people consistently across the UI. */

/** "Ahmad Rahman" → "AR", "Citra" → "C". Handles extra whitespace. */
export function initials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return (first + last).toUpperCase();
}

/** CSS modifier for avatar rings / node accents: male | female | genderless. */
export function genderClass(gender: string | null | undefined): "male" | "female" | "genderless" {
  const g = (gender || "").toLowerCase();
  if (g.startsWith("m")) return "male";
  if (g.startsWith("f") || g.startsWith("w")) return "female";
  return "genderless";
}

/** Year part of an ISO date ("1965-11-02" → "1965"), or "". */
export function year(date: string | null | undefined): string {
  return date ? date.slice(0, 4) : "";
}

type Precision = "exact" | "year" | "about" | "before" | "after" | undefined;

const SHORT_MARK: Record<string, string> = { about: "±", before: "<", after: ">" };

/** Year with a compact uncertainty mark: "± 1943", "< 1945", "1931". */
export function preciseYear(date: string | null | undefined, precision?: Precision): string {
  const y = year(date);
  if (!y) return "";
  const mark = precision ? SHORT_MARK[precision] : undefined;
  return mark ? `${mark} ${y}` : y;
}

/** Compact life span: "1965 –", "1940 – 2015", "± 1943 – 2020", or "". */
export function lifespan(p: {
  birth_date?: string | null;
  death_date?: string | null;
  is_living?: boolean;
  birth_date_precision?: Precision;
  death_date_precision?: Precision;
}): string {
  const b = preciseYear(p.birth_date, p.birth_date_precision);
  const d = preciseYear(p.death_date, p.death_date_precision);
  if (b && d) return `${b} – ${d}`;
  if (d) return `– ${d}`;
  if (b) return p.is_living === false ? `${b} – ?` : `${b} –`;
  return "";
}

/** Whole years between two ISO dates (or until today). */
export function ageFrom(birth: string | null | undefined, until?: string | null): number | null {
  if (!birth) return null;
  const b = new Date(birth);
  const e = until ? new Date(until) : new Date();
  if (Number.isNaN(b.getTime()) || Number.isNaN(e.getTime())) return null;
  let age = e.getFullYear() - b.getFullYear();
  const m = e.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && e.getDate() < b.getDate())) age--;
  return age >= 0 ? age : null;
}

/** Locale-aware long date: "2 Nov 1965". */
export function formatDate(date: string | null | undefined, locale: string): string {
  if (!date) return "";
  const d = new Date(date + "T00:00:00");
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const PRECISION_WORDS: Record<string, Record<string, string>> = {
  en: { about: "about", before: "before", after: "after" },
  id: { about: "sekitar", before: "sebelum", after: "setelah" },
};

/** Date as precise as it's known: "2 Nov 1965", "1931", "sekitar 1943". */
export function formatPersonDate(
  date: string | null | undefined,
  precision: Precision,
  locale: string
): string {
  if (!date) return "";
  if (!precision || precision === "exact") return formatDate(date, locale);
  const y = year(date);
  if (precision === "year") return y;
  const word = (PRECISION_WORDS[locale] ?? PRECISION_WORDS.en)[precision];
  return word ? `${word} ${y}` : y;
}

/** Name with titles: "H. Darmo Wiryo, S.Pd." */
export function fullName(p: { name: string; title_prefix?: string; title_suffix?: string }): string {
  const core = [p.title_prefix?.trim(), p.name].filter(Boolean).join(" ");
  return p.title_suffix?.trim() ? `${core}, ${p.title_suffix.trim()}` : core;
}
