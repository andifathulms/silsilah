/** Small, pure helpers for presenting people consistently across the UI. */
import { age, day, lifespan as formatLifespan, type LifeFields } from "./format.ts";
import type { Locale } from "./locale.ts";
import type { DatePrecision } from "./types.ts";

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

/* Format wrappers kept for the pages the redesign has not rebuilt yet; new code calls lib/format.ts with an explicit
 * locale. Phase 10 deletes them. */
type Precision = DatePrecision | undefined;
const asLocale = (l: string): Locale => (l === "en" ? "en" : "id");
/** The page language, for the wrappers whose callers never passed one. */
const pageLocale = (): Locale => asLocale(typeof document === "undefined" ? "id" : document.documentElement.lang);

/** Year part of an ISO date ("1965-11-02" → "1965"), or "". */
export function year(date: string | null | undefined): string {
  return day(date ?? null, "year");
}

/** "± 1943", "1931", or "". */
export function preciseYear(date: string | null | undefined, precision?: Precision): string {
  const y = year(date);
  return y && precision && precision !== "exact" && precision !== "year" ? `± ${y}` : y;
}

/** The card years line (lib/format.ts lifespan). */
export function lifespan(p: Partial<LifeFields>): string {
  const full: LifeFields = { is_living: true, birth_date: null, death_date: null, ...p };
  return formatLifespan(full, pageLocale());
}

/** Whole years between two ISO dates (or until today). */
export function ageFrom(birth: string | null | undefined, until?: string | null): number | null {
  return age(birth ?? null, until);
}

/** "2 Nov 1965". */
export function formatDate(date: string | null | undefined, locale: string): string {
  return day(date ?? null, "exact", asLocale(locale));
}

/** "2 Nov 1965", "1931", "sekitar 1943". */
export function formatPersonDate(date: string | null | undefined, precision: Precision, locale: string): string {
  return day(date ?? null, precision, asLocale(locale));
}

/** Name with titles: "H. Darmo Wiryo, S.Pd." */
export function fullName(p: { name: string; title_prefix?: string; title_suffix?: string }): string {
  const core = [p.title_prefix?.trim(), p.name].filter(Boolean).join(" ");
  return p.title_suffix?.trim() ? `${core}, ${p.title_suffix.trim()}` : core;
}

/** A copy of the list in name order (the graph comes by id). */
export function byName<P extends { name: string }>(people: P[]): P[] {
  return [...people].sort((a, b) => a.name.localeCompare(b.name));
}
