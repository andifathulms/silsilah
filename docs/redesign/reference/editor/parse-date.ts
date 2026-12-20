// Append to frontend/lib/format.ts (phase 04 Task 8). MONTHS and DatePrecision are already in that file.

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
