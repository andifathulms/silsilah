// The backoffice's formatters (09 Task 8): WIB days and times, money, sizes, "3 hari lalu" and trends in words.
// Pure and tested (lib/staff-format.test.mjs); no Intl date formats.
import { day, num, stamp } from "./format.ts";

const WIB = 7 * 3_600_000; // UTC+7, no summer time
/** The WIB calendar day of a timestamp, "2026-12-13". */
const wibDay = (iso: string) => new Date(Date.parse(iso) + WIB).toISOString().slice(0, 10);

export const n = (v: number | null | undefined) => (v == null ? "–" : num(v));
export const rupiah = (v: number) => `Rp ${num(v)}`;
export const rupiahShort = (v: number) => (v >= 1_000_000 ? `Rp ${num(v / 1_000_000, "id", 1)} jt` : rupiah(v));
export const date = (iso: string | null | undefined) => (iso ? day(wibDay(iso)) : "–");
export const dateTime = (iso: string | null | undefined) => (iso ? stamp(iso, "id", { wib: true }) : "–");
/** A timestamp as a datetime-local value in WIB, "2026-12-02T08:00". */
export const toWibInput = (iso: string | null) => (iso ? new Date(Date.parse(iso) + WIB).toISOString().slice(0, 16) : "");

export function bytes(v: number | null | undefined): string {
  if (v == null) return "–";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let x = v;
  while (x >= 1024 && i < units.length - 1) {
    x /= 1024;
    i++;
  }
  return `${num(x, "id", i ? 1 : 0)} ${units[i]}`;
}

/** "3 hari lalu", "kemarin", "dalam 5 hari"; a date from 45 days on; "belum pernah" without one. */
export function ago(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return "belum pernah";
  const minutes = Math.round((Date.parse(iso) - now.getTime()) / 60_000);
  const m = Math.abs(minutes);
  const future = minutes > 0;
  if (m < 1) return "baru saja";
  if (m >= 45 * 1440) return date(iso);
  const [count, unit] = m < 60 ? [m, "menit"] : m < 1440 ? [Math.floor(m / 60), "jam"] : [Math.floor(m / 1440), "hari"];
  if (unit === "hari" && count === 1) return future ? "besok" : "kemarin";
  return future ? `dalam ${count} ${unit}` : `${count} ${unit} lalu`;
}

export type Trend = { dir: "up" | "down" | "flat" | "none"; text: string };
/** The direction in words, never by colour (spec-pages §1.13). */
export function trend(k: { value: number; before: number; change_pct: number | null }): Trend {
  if (k.value === k.before || k.change_pct === 0) return { dir: "flat", text: "sama" };
  if (k.change_pct == null) return { dir: "none", text: "" };
  return k.change_pct > 0 ? { dir: "up", text: `naik ${num(k.change_pct)}%` } : { dir: "down", text: `turun ${num(-k.change_pct)}%` };
}
