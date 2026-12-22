// lib/reunion.ts: the pure part of Reuni (09 Task 14): the date chip, links, the WhatsApp text and the calendar file.
import { MONTHS, event } from "./format.ts";
import type { Locale } from "./locale.ts";
import type { Reunion } from "./types.ts";

type Info = Pick<Reunion, "id" | "title" | "starts_at" | "location" | "description">;
const HOURS = 3; // Reunion stores no end: the calendar entry lasts three hours.

/** "20270412T030000Z" */
const utc = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
const span = (r: Info): [string, string] => {
  const t = Date.parse(r.starts_at);
  return [utc(t), utc(t + HOURS * 3_600_000)];
};

/** The date chip, in the device's zone like event(). */
export function chip(iso: string, locale: Locale = "id"): { month: string; day: string; year: string } {
  const d = new Date(iso);
  return { month: MONTHS[locale].short[d.getMonth()], day: String(d.getDate()), year: String(d.getFullYear()) };
}

export const reunionUrl = (origin: string, treeId: number, id: number) => `${origin}/trees/${treeId}/reunions#r${id}`;
export const mapsUrl = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

/** Title, time, place and the link, as one WhatsApp message. `cta` ends in a colon. */
export function whatsappText(r: Info, url: string, cta: string, locale: Locale = "id"): string {
  return [r.title, event(r.starts_at, locale), ...(r.location ? [r.location] : []), "", `${cta} ${url}`].join("\n");
}

export function googleCalendarUrl(r: Info, url: string): string {
  const q = new URLSearchParams({
    action: "TEMPLATE", text: r.title, dates: span(r).join("/"), location: r.location,
    details: [r.description, url].filter(Boolean).join("\n\n"),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
/** RFC 5545: at most 75 octets a line, continued with a space. */
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ""; }
    cur += ch;
  }
  return [...out, cur].join("\r\n ");
}

export function icsFile(r: Info, url: string, now: Date = new Date()): string {
  const [start, end] = span(r);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Jejak Silsilah//Reuni//ID", "BEGIN:VEVENT",
    `UID:reuni-${r.id}@jejaksilsilah.id`, `DTSTAMP:${utc(now.getTime())}`, `DTSTART:${start}`, `DTEND:${end}`,
    `SUMMARY:${esc(r.title)}`, ...(r.location ? [`LOCATION:${esc(r.location)}`] : []),
    `DESCRIPTION:${esc([r.description, url].filter(Boolean).join("\n\n"))}`, `URL:${url}`, "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}

/** The form's date and time fields ("2027-04-12", "10:00") from a timestamp, in the device's zone. */
export function formWhen(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  const two = (n: number) => String(n).padStart(2, "0");
  return { date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, time: `${two(d.getHours())}:${two(d.getMinutes())}` };
}
