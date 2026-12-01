/**
 * Peringatan wafat: the 7th, 40th, 100th and 1000th day after a death
 * (counting the day of death as the first day, as tahlilan is usually
 * counted), and the yearly haul on the Hijri anniversary.
 *
 * Hijri dates come from the browser's Umm al-Qura calendar. They can differ
 * by a day from a local announcement (and a death after maghrib belongs to
 * the next Hijri day), so the UI labels them as estimates.
 */

export interface RemembranceDay {
  day: number;
  date: Date;
}

export interface Haul {
  /** Which haul this is: 1 = first anniversary. */
  nth: number;
  date: Date;
  hijri: string;
}

const MILESTONES = [7, 40, 100, 1000];

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function milestoneDays(deathISO: string): RemembranceDay[] {
  const death = parseISO(deathISO);
  return MILESTONES.map((day) => ({ day, date: addDays(death, day - 1) }));
}

type HijriParts = { y: number; m: number; d: number };

function hijriParts(date: Date): HijriParts | null {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    }).formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value?.replace(/\D/g, ""));
    const out = { y: get("year"), m: get("month"), d: get("day") };
    return Number.isFinite(out.y) && Number.isFinite(out.m) && Number.isFinite(out.d) ? out : null;
  } catch {
    return null;
  }
}

/** Next haul on or after `from` (default today), or null if the browser
 * has no Hijri calendar. */
export function nextHaul(deathISO: string, locale: string, from: Date = new Date()): Haul | null {
  const death = hijriParts(parseISO(deathISO));
  if (!death) return null;
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  // A Hijri year is ~354 days; scan a little more than one.
  for (let i = 0; i < 390; i++) {
    const day = addDays(start, i);
    const h = hijriParts(day);
    if (!h) return null;
    // Died on the 30th, and this year the month has only 29 days: the 29th.
    const isLastOfShortMonth = death.d === 30 && h.d === 29 && hijriParts(addDays(day, 1))?.d === 1;
    if (h.m === death.m && (h.d === death.d || isLastOfShortMonth) && h.y > death.y) {
      let hijri = "";
      try {
        hijri = new Intl.DateTimeFormat(`${locale === "id" ? "id" : "en"}-u-ca-islamic-umalqura`, {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(day);
      } catch {
        hijri = `${h.d}/${h.m}/${h.y}`;
      }
      return { nth: h.y - death.y, date: day, hijri };
    }
  }
  return null;
}
