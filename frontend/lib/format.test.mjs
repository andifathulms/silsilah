// lib/format.test.mjs: every row of DECISIONS §4.7 and §11.17, the spec-pages §0.5 table, and the dash and "±" rules.
process.env.TZ = "Asia/Jakarta";
import { test } from "node:test";
import assert from "node:assert/strict";
import { MONTHS, age, day, dayLong, event, isoDate, lifeLine, lifespan, monthYear, num, parseDateInput, parseMonth, relative, stamp, todayIso } from "./format.ts";

const TODAY = "2026-12-13";
const life = (o) => ({ is_living: true, birth_date: null, death_date: null, birth_date_precision: "exact", death_date_precision: "exact", ...o });
const dead = (o) => life({ is_living: false, ...o });

// [case, person, card, panel]
const ROWS = [
  ["living, exact", life({ birth_date: "1965-11-02" }), "lahir 1965", "Lahir 2 November 1965 · 61 tahun"],
  ["living, year only", life({ birth_date: "1965-01-01", birth_date_precision: "year" }), "lahir 1965", "Lahir 1965 · 61 tahun"],
  ["living, about", life({ birth_date: "1943-01-01", birth_date_precision: "about" }), "lahir ± 1943", "Lahir sekitar 1943"],
  ["deceased, both exact", dead({ birth_date: "1940-03-12", death_date: "2015-06-01" }), "1940–2015", "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75"],
  ["deceased, years only", dead({ birth_date: "1940-01-01", death_date: "2015-01-01", birth_date_precision: "year", death_date_precision: "year" }), "1940–2015", "1940–2015 · usia 75"],
  ["approximate", dead({ birth_date: "1943-01-01", birth_date_precision: "about", death_date: "2020-01-15" }), "± 1943–2020", "Lahir sekitar 1943 · Wafat 2020"],
  ["death year unknown", dead({ birth_date: "1880-01-01", birth_date_precision: "year" }), "1880–?", "Lahir 1880 · sudah wafat"],
  ["birth year unknown", dead({ death_date: "2015-01-01", death_date_precision: "year" }), "wafat 2015", "Wafat 2015"],
  ["deceased, no year", dead({}), "wafat, tahun belum diisi", "Sudah wafat · tahun belum diisi"],
  ["living, redacted", life({ _private_redacted: true }), "Masih hidup", "Masih hidup"],
  ["living, no year", life({}), "tahun belum diisi", "Tahun lahir belum diisi"],
];

for (const [name, p, card, panel] of ROWS) {
  test(`format §4.7: ${name}`, () => {
    assert.equal(lifespan(p), card);
    assert.equal(lifeLine(p, "id", TODAY), panel);
  });
}

test("format: English life strings", () => {
  const ahmad = life({ birth_date: "1965-11-02" });
  assert.equal(lifespan(ahmad, "en"), "born 1965");
  assert.equal(lifeLine(ahmad, "en", TODAY), "Born 2 November 1965 · aged 61");
  assert.equal(lifespan(dead({}), "en"), "died, year not added");
  assert.equal(lifespan(life({ _private_redacted: true }), "en"), "Living");
});

test("format: a compact range has an en dash and no spaces; ± has one space", () => {
  for (const [, p] of ROWS) {
    const s = lifespan(p);
    assert.doesNotMatch(s, /\s–|–\s| - |±\S|±\s\s/);
  }
});

test("format: day, dayLong, event", () => {
  assert.equal(day("1965-11-02"), "2 Nov 1965");
  assert.equal(day("1931-01-01", "year"), "1931");
  assert.equal(day("1943-01-01", "about"), "sekitar 1943");
  assert.equal(day("1950-01-01", "before"), "sebelum 1950");
  assert.equal(day("1950-01-01", "after"), "setelah 1950");
  assert.equal(day("1943-01-01", "about", "en"), "about 1943");
  assert.equal(day(null), "");
  assert.equal(dayLong("1965-11-02"), "2 November 1965");
  assert.equal(event("2027-04-12T03:00:00Z"), "Senin, 12 April 2027 · 10.00");
  assert.equal(event("2027-04-12T03:00:00Z", "en"), "Monday, 12 April 2027 · 10:00");
  assert.equal(monthYear("2026-11-30T18:00:00Z"), "Desember 2026"); // 1 Dec, 01.00 WIB
  assert.equal(monthYear("2026-12-15T03:00:00Z", "en"), "December 2026");
});

test("format: month tables", () => {
  for (const l of ["id", "en"]) assert.deepEqual([MONTHS[l].short.length, MONTHS[l].long.length], [12, 12]);
  assert.equal(MONTHS.id.short.join(" "), "Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des");
  assert.equal(MONTHS.id.long[7], "Agustus");
});

test("format: relative, with a fixed now", () => {
  const now = "2026-12-13T13:29:00+07:00";
  const at = (s) => relative(s, now);
  assert.equal(at("2026-12-13T13:28:30+07:00"), "baru saja");
  assert.equal(at("2026-12-13T13:15:00+07:00"), "14 menit lalu");
  assert.equal(at("2026-12-13T11:20:00+07:00"), "2 jam lalu");
  assert.equal(at("2026-12-12T10:00:00+07:00"), "kemarin");
  assert.equal(at("2026-12-10T10:00:00+07:00"), "3 hari lalu");
  assert.equal(at("2026-11-02T10:00:00+07:00"), "2 Nov");
  assert.equal(at("2025-11-02T10:00:00+07:00"), "2 Nov 2025");
  assert.equal(relative("2026-12-12T10:00:00+07:00", now, "en"), "yesterday");
});

test("format: stamp, age, todayIso, num", () => {
  assert.equal(stamp("2026-12-13T13:29:00+07:00"), "13 Des 2026, 13.29");
  assert.equal(stamp("2026-12-13T13:29:00+07:00", "en"), "13 Dec 2026, 13:29");
  assert.equal(stamp("2026-12-13T18:29:00Z", "id", { wib: true }), "14 Des 2026, 01.29 WIB");
  assert.equal(age("1940-03-12", "2015-03-11"), 74);
  assert.equal(age("1940-03-12", "2015-03-12"), 75);
  assert.equal(age(null), null);
  assert.equal(todayIso(new Date("2026-12-12T17:30:00Z")), "2026-12-13");
  assert.equal(num(1490000), "1.490.000");
  assert.equal(num(2.34, "id", 1), "2,3");
});


test("parseDateInput: every pasted spelling", () => {
  const exact = { date: "1965-03-12", precision: "exact" };
  for (const s of ["12-3-1965", "12/03/1965", "12.3.1965", "12 Maret 1965", "12 mar 1965", "1965-03-12", " 12  Maret 1965 "])
    assert.deepEqual(parseDateInput(s), exact, s);
  assert.deepEqual(parseDateInput("sekitar 1943"), { date: "1943-01-01", precision: "about" });
  assert.deepEqual(parseDateInput("± 1943"), { date: "1943-01-01", precision: "about" });
  assert.deepEqual(parseDateInput("sebelum 1945"), { date: "1945-01-01", precision: "before" });
  assert.deepEqual(parseDateInput("sesudah 1950"), { date: "1950-01-01", precision: "after" });
  assert.deepEqual(parseDateInput("setelah 1950"), { date: "1950-01-01", precision: "after" });
  assert.deepEqual(parseDateInput("1943"), { date: "1943-01-01", precision: "year" });
  for (const s of ["", "31 Februari 2001", "12-13-1965", "Maret 1965", "12 Maret", "65", "abc"]) assert.equal(parseDateInput(s), null, s);
});
test("parseMonth and isoDate", () => {
  assert.equal(parseMonth("agustus"), 8); assert.equal(parseMonth("Agt"), 8); assert.equal(parseMonth("13"), null); assert.equal(parseMonth("ma"), null);
  assert.equal(isoDate(2000, 2, 29), "2000-02-29"); assert.equal(isoDate(1900, 2, 29), null);
});
