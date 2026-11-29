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

/** Compact life span: "1965 –", "1940 – 2015", "– 2015", or "". */
export function lifespan(p: { birth_date?: string | null; death_date?: string | null; is_living?: boolean }): string {
  const b = year(p.birth_date);
  const d = year(p.death_date);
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
