// lib/format.ts: every date, year, age and time string of the app (DECISIONS §4.7, §11.17; spec-pages §0.5).
// Fixed month tables and no toLocale* calls, so the server and the browser always print the same text.
// Dates ("2015-06-01") are plain calendar dates and never pass through a time zone. Timestamps are shown in the
// device's zone, or in WIB with stamp(…, { wib: true }).
import type { Locale } from "./locale.ts";
import type { DatePrecision, Person } from "./types.ts";

export const MONTHS: Record<Locale, { short: string[]; long: string[] }> = {
  id: {
    short: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
    long: ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"],
  },
  en: {
    short: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    long: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
};
const DAYS: Record<Locale, string[]> = {
  id: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

const WORDS = {
  id: {
    about: "sekitar", before: "sebelum", after: "setelah",
    born: "lahir", died: "wafat", Born: "Lahir", Died: "Wafat",
    living: "Masih hidup", noYear: "tahun belum diisi", diedNoYear: "wafat, tahun belum diisi",
    NoBirthYear: "Tahun lahir belum diisi", DeceasedNoYear: "Sudah wafat · tahun belum diisi", deceased: "sudah wafat",
    ageLiving: "{n} tahun", ageAtDeath: "usia {n}",
    justNow: "baru saja", minutes: "{n} menit lalu", hours: "{n} jam lalu", yesterday: "kemarin", days: "{n} hari lalu",
  },
  en: {
    about: "about", before: "before", after: "after",
    born: "born", died: "died", Born: "Born", Died: "Died",
    living: "Living", noYear: "year not added", diedNoYear: "died, year not added",
    NoBirthYear: "Birth year not added", DeceasedNoYear: "Deceased · year not added", deceased: "deceased",
    ageLiving: "aged {n}", ageAtDeath: "aged {n}",
    justNow: "just now", minutes: "{n} min ago", hours: "{n} h ago", yesterday: "yesterday", days: "{n} days ago",
  },
} as const;

export type LifeFields = Pick<
  Person,
  "is_living" | "birth_date" | "death_date" | "birth_date_precision" | "death_date_precision" | "_private_redacted"
>;

const fill = (s: string, n: number) => s.replace("{n}", String(n));
const two = (n: number) => String(n).padStart(2, "0");

/** [year, month 1-12, day] of an ISO date or the date part of a timestamp; null when it is not one. */
function parts(date: string | null | undefined): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date ?? "");
  if (!m) return null;
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? [Number(m[1]), month, Number(m[3])] : null;
}
const yearOf = (date: string | null | undefined) => parts(date)?.[0] ?? null;
const isFuzzy = (p: DatePrecision | undefined) => p === "about" || p === "before" || p === "after";

/** "2 Nov 1965" · "1931" · "sekitar 1943" · "sebelum 1950" · "setelah 1950"; "" without a date. */
export function day(date: string | null, precision: DatePrecision = "exact", locale: Locale = "id"): string {
  const d = parts(date);
  if (!d) return date ?? "";
  if (precision === "year") return String(d[0]);
  if (precision !== "exact") return `${WORDS[locale][precision]} ${d[0]}`;
  return `${d[2]} ${MONTHS[locale].short[d[1] - 1]} ${d[0]}`;
}

/** "2 November 1965". */
export function dayLong(date: string, locale: Locale = "id"): string {
  const d = parts(date);
  return d ? `${d[2]} ${MONTHS[locale].long[d[1] - 1]} ${d[0]}` : date;
}

const clock = (d: Date, locale: Locale) => `${two(d.getHours())}${locale === "id" ? "." : ":"}${two(d.getMinutes())}`;

/** "Sabtu, 12 April 2027 · 10.00". */
export function event(iso: string, locale: Locale = "id"): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${DAYS[locale][d.getDay()]}, ${d.getDate()} ${MONTHS[locale].long[d.getMonth()]} ${d.getFullYear()} · ${clock(d, locale)}`;
}

/** "Desember 2026", in Jakarta time (WIB = UTC+7): the month a link was shared. */
export function monthYear(iso: string, locale: Locale = "id"): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const j = new Date(d.getTime() + 7 * 3_600_000);
  return `${MONTHS[locale].long[j.getUTCMonth()]} ${j.getUTCFullYear()}`;
}

/** The years line of a card, row, chip or poster (DECISIONS §4.7, column "Card years line"). */
export function lifespan(p: LifeFields, locale: Locale = "id"): string {
  const w = WORDS[locale];
  if (p.is_living && p._private_redacted) return w.living;
  const b = yearOf(p.birth_date);
  const d = yearOf(p.death_date);
  const fuzzy = (b !== null && isFuzzy(p.birth_date_precision)) || (d !== null && isFuzzy(p.death_date_precision));
  const mark = fuzzy ? "± " : "";
  if (p.is_living) return b === null ? w.noYear : `${w.born} ${mark}${b}`;
  if (b !== null) return `${mark}${b}–${d ?? "?"}`;
  return d === null ? w.diedNoYear : `${w.died} ${mark}${d}`;
}

/** Whole years between two ISO dates, or until today (WIB); null when unknown or negative. */
export function age(birth: string | null, until?: string | null): number | null {
  const b = parts(birth);
  const u = parts(until ?? todayIso());
  if (!b || !u) return null;
  const n = u[0] - b[0] - (u[1] < b[1] || (u[1] === b[1] && u[2] < b[2]) ? 1 : 0);
  return n >= 0 ? n : null;
}

/** The life line of the panel, sheet and profile (DECISIONS §4.7, column "Panel"). `today`: an ISO date. */
export function lifeLine(p: LifeFields, locale: Locale = "id", today?: string): string {
  const w = WORDS[locale];
  if (p.is_living && p._private_redacted) return w.living;
  const bp = p.birth_date_precision ?? "exact";
  const dp = p.death_date_precision ?? "exact";
  const b = yearOf(p.birth_date);
  const d = yearOf(p.death_date);
  const full = (date: string | null, precision: DatePrecision) =>
    precision === "exact" ? dayLong(date ?? "", locale) : day(date, precision, locale);
  if (p.is_living) {
    if (b === null) return w.NoBirthYear;
    const born = `${w.Born} ${full(p.birth_date, bp)}`;
    const n = isFuzzy(bp) ? null : age(p.birth_date, today ?? null);
    return n === null ? born : `${born} · ${fill(w.ageLiving, n)}`;
  }
  if (b === null && d === null) return w.DeceasedNoYear;
  if (d === null) return `${w.Born} ${full(p.birth_date, bp)} · ${w.deceased}`;
  if (b === null) return `${w.Died} ${full(p.death_date, dp)}`;
  if (isFuzzy(bp) || isFuzzy(dp)) {
    // One date is uncertain: years only, and no age (it would look exact).
    const yearly = (date: string | null, precision: DatePrecision) => day(date, isFuzzy(precision) ? precision : "year", locale);
    return `${w.Born} ${yearly(p.birth_date, bp)} · ${w.Died} ${yearly(p.death_date, dp)}`;
  }
  const n = age(p.birth_date, p.death_date);
  const tail = n === null ? "" : ` · ${fill(w.ageAtDeath, n)}`;
  if (bp === "exact" && dp === "exact") return `${w.Born} ${dayLong(p.birth_date!, locale)} · ${w.Died} ${dayLong(p.death_date!, locale)}${tail}`;
  return `${b}–${d}${tail}`;
}

/** "baru saja" · "5 menit lalu" · "2 jam lalu" · "kemarin" · "3 hari lalu" · "2 Nov" · "2 Nov 2025". */
export function relative(iso: string, now: Date | string, locale: Locale = "id"): string {
  const w = WORDS[locale];
  const then = new Date(iso);
  const ref = new Date(now);
  if (Number.isNaN(then.getTime())) return iso;
  const minutes = Math.floor((ref.getTime() - then.getTime()) / 60_000);
  if (minutes < 1) return w.justNow;
  if (minutes < 60) return fill(w.minutes, minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return fill(w.hours, hours);
  if (hours < 48) return w.yesterday;
  if (hours < 168) return fill(w.days, Math.floor(hours / 24));
  const date = `${then.getDate()} ${MONTHS[locale].short[then.getMonth()]}`;
  return then.getFullYear() === ref.getFullYear() ? date : `${date} ${then.getFullYear()}`;
}

/** "13 Des 2026, 13.29"; with { wib: true } in Jakarta time: "13 Des 2026, 13.29 WIB". */
export function stamp(iso: string, locale: Locale = "id", opts?: { wib?: boolean }): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  if (opts?.wib) {
    const j = new Date(d.getTime() + 7 * 3_600_000); // WIB = UTC+7, no summer time
    const time = `${two(j.getUTCHours())}${locale === "id" ? "." : ":"}${two(j.getUTCMinutes())}`;
    return `${j.getUTCDate()} ${MONTHS[locale].short[j.getUTCMonth()]} ${j.getUTCFullYear()}, ${time} WIB`;
  }
  return `${d.getDate()} ${MONTHS[locale].short[d.getMonth()]} ${d.getFullYear()}, ${clock(d, locale)}`;
}

/** Today's date in WIB as "2026-12-13". */
export function todayIso(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** "1.490.000" (ID), "1,490,000" (EN); up to `maxFraction` decimals. Intl with a fixed locale never mismatches. */
export function num(n: number, locale: Locale = "id", maxFraction = 0): string {
  return new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-US", { maximumFractionDigits: maxFraction }).format(n);
}

const PREFIX: [RegExp, DatePrecision][] = [
  [/^(?:sekitar|kira-kira|±|~|about|circa|c\.)\s*/i, "about"],
  [/^(?:sebelum|before)\s+/i, "before"],
  [/^(?:sesudah|setelah|after)\s+/i, "after"],
];

/** "3", "mar", "Maret", "march" → 3; anything else → null. */
export function parseMonth(text: string): number | null {
  const s = text.trim().toLowerCase().replace(/\.$/, "");
  if (/^\d{1,2}$/.test(s)) return Number(s) >= 1 && Number(s) <= 12 ? Number(s) : null;
  if (s.length < 3) return null;
  const extra: Record<string, number> = { agt: 8, ags: 8, agst: 8, nop: 11, nopember: 11, pebruari: 2 };
  if (extra[s]) return extra[s];
  for (const set of [MONTHS.id, MONTHS.en]) {
    const i = set.long.findIndex((m, n) => m.toLowerCase().startsWith(s) || set.short[n].toLowerCase() === s);
    if (i >= 0) return i + 1;
  }
  return null;
}

export function daysInMonth(year: number, month: number): number {
  return [31, (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

/** "YYYY-MM-DD", or null when the calendar has no such day. */
export function isoDate(year: number, month: number, day: number): string | null {
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** A pasted date in any usual spelling, with its precision (spec-editor §6.2). Day before month. */
export function parseDateInput(text: string): { date: string | null; precision: DatePrecision } | null {
  let s = text.trim().replace(/\s+/g, " ");
  let precision: DatePrecision | null = null;
  for (const [re, p] of PREFIX)
    if (re.test(s)) {
      precision = p;
      s = s.replace(re, "");
      break;
    }
  if (/^\d{4}$/.test(s)) {
    const date = isoDate(Number(s), 1, 1);
    return date ? { date, precision: precision ?? "year" } : null;
  }
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmy = s.match(/^(\d{1,2})[-/. ]([a-z.]+|\d{1,2})[-/. ](\d{4})$/i);
  const month = iso ? Number(iso[2]) : dmy ? parseMonth(dmy[2]) : null;
  if (month === null) return null;
  const date = iso ? isoDate(Number(iso[1]), month, Number(iso[3])) : isoDate(Number(dmy![3]), month, Number(dmy![1]));
  return date ? { date, precision: precision ?? "exact" } : null;
}
