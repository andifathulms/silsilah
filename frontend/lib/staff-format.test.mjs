// The backoffice's formatters (09 Task 8): WIB dates, "lalu", money, sizes and trends in words.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ago, bytes, date, dateTime, n, rupiah, rupiahShort, toWibInput, trend } from "./staff-format.ts";

const AT = "2026-12-12T18:00:00Z";

test("date, dateTime and toWibInput use the WIB day and clock", () => {
  assert.equal(date(AT), "13 Des 2026");
  assert.equal(dateTime(AT), "13 Des 2026, 01.00 WIB");
  assert.equal(toWibInput(AT), "2026-12-13T01:00");
  assert.equal(date(null), "–");
  assert.equal(dateTime(undefined), "–");
  assert.equal(toWibInput(null), "");
});

test("ago: minutes, hours, days, a date from 45 days, never", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  const before = (ms) => new Date(now.getTime() - ms).toISOString();
  const after = (ms) => new Date(now.getTime() + ms).toISOString();
  const MIN = 60_000;
  const DAY = 1440 * MIN;
  assert.equal(ago(before(30_000), now), "baru saja");
  assert.equal(ago(before(14 * MIN), now), "14 menit lalu");
  assert.equal(ago(before(2 * 60 * MIN + 5 * MIN), now), "2 jam lalu");
  assert.equal(ago(before(DAY + 3 * 60 * MIN), now), "kemarin");
  assert.equal(ago(before(3 * DAY), now), "3 hari lalu");
  assert.equal(ago(before(60 * DAY), now), date(before(60 * DAY)));
  assert.equal(ago(before(60 * DAY), now), "21 Okt 2026");
  assert.equal(ago(null, now), "belum pernah");
  assert.equal(ago(after(5 * DAY), now), "dalam 5 hari");
  assert.equal(ago(after(DAY + MIN), now), "besok");
});

test("money and numbers", () => {
  assert.equal(rupiahShort(2_500_000), "Rp 2,5 jt");
  assert.equal(rupiahShort(249_000), "Rp 249.000");
  assert.equal(rupiah(1_250_000), "Rp 1.250.000");
  assert.equal(n(null), "–");
  assert.equal(n(1234), "1.234");
});

test("bytes", () => {
  assert.equal(bytes(2_411_725), "2,3 MB");
  assert.equal(bytes(512), "512 B");
  assert.equal(bytes(null), "–");
});

test("trend: the direction in words", () => {
  assert.deepEqual(trend({ value: 12, before: 10, change_pct: 20 }), { dir: "up", text: "naik 20%" });
  assert.deepEqual(trend({ value: 8, before: 10, change_pct: -20 }), { dir: "down", text: "turun 20%" });
  assert.deepEqual(trend({ value: 10, before: 10, change_pct: 0 }), { dir: "flat", text: "sama" });
  assert.deepEqual(trend({ value: 3, before: 0, change_pct: null }), { dir: "none", text: "" });
});
