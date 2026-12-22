// Reuni (09 Task 14): the date chip, the WhatsApp text, the Google Calendar link, the .ics file and the form's fields.
process.env.TZ = "Asia/Jakarta";
import assert from "node:assert/strict";
import { test } from "node:test";
import { chip, formWhen, googleCalendarUrl, icsFile, mapsUrl, reunionUrl, whatsappText } from "./reunion.ts";

const R = {
  id: 7,
  title: "Halal bihalal Bani Darmo",
  starts_at: "2027-04-12T03:00:00Z", // a Monday, 10.00 WIB
  location: "Balai Desa, Klaten",
  description: "Bawa makanan untuk arisan.",
};
const URL_R = reunionUrl("https://jejaksilsilah.id", 3, 7);
const CTA = "Konfirmasi kehadiran di Jejak Silsilah:";

test("chip: month, day and year in the device's zone", () => {
  assert.deepEqual(chip(R.starts_at), { month: "Apr", day: "12", year: "2027" });
});

test("links: the reunion's address and the map search", () => {
  assert.equal(URL_R, "https://jejaksilsilah.id/trees/3/reunions#r7");
  assert.equal(mapsUrl("Balai Desa, Klaten"), "https://www.google.com/maps/search/?api=1&query=Balai%20Desa%2C%20Klaten");
});

test("whatsappText: five lines with a place, four without", () => {
  const lines = whatsappText(R, URL_R, CTA).split("\n");
  assert.equal(lines.length, 5);
  assert.equal(lines[0], "Halal bihalal Bani Darmo");
  assert.equal(lines[1], "Senin, 12 April 2027 · 10.00");
  assert.equal(lines[2], "Balai Desa, Klaten");
  assert.equal(lines[3], "");
  assert.equal(lines[4], `${CTA} ${URL_R}`);
  assert.equal(whatsappText({ ...R, location: "" }, URL_R, CTA).split("\n").length, 4);
});

test("googleCalendarUrl: three hours in UTC", () => {
  const url = googleCalendarUrl(R, URL_R);
  assert.ok(url.startsWith("https://calendar.google.com/calendar/render?action=TEMPLATE&"));
  assert.ok(url.includes("dates=20270412T030000Z%2F20270412T060000Z"), url);
});

test("icsFile: UTC start and end, CRLF, escaped text", () => {
  const ics = icsFile(R, URL_R, new Date("2026-12-23T00:00:00Z"));
  assert.ok(ics.includes("\r\nDTSTART:20270412T030000Z\r\n"));
  assert.ok(ics.includes("\r\nDTEND:20270412T060000Z\r\n"));
  assert.ok(ics.includes("\r\nDTSTAMP:20261223T000000Z\r\n"));
  assert.ok(ics.includes("LOCATION:Balai Desa\\, Klaten\r\n"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "every line ends in CRLF");
});

test("icsFile: no line over 75 octets for a long description", () => {
  const ics = icsFile({ ...R, description: "Bawa é makanan; ".repeat(25).slice(0, 400) }, URL_R);
  const enc = new TextEncoder();
  for (const line of ics.split("\r\n")) assert.ok(enc.encode(line).length <= 75, `${enc.encode(line).length}: ${line}`);
  // Unfolded, the description is whole again.
  assert.ok(ics.replace(/\r\n /g, "").includes("DESCRIPTION:Bawa é makanan\\; Bawa"));
});

test("formWhen: the form's date and time", () => {
  assert.deepEqual(formWhen(R.starts_at), { date: "2027-04-12", time: "10:00" });
});
