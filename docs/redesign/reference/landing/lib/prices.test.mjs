import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fill, formatRupiah, groupDigits, plan, priceVars, product } from "./prices.ts";

const c = JSON.parse(readFileSync(new URL("./catalog.json", import.meta.url), "utf8"));

test("rupiah and counts are grouped without toLocaleString", () => {
  assert.equal(formatRupiah(0), "Rp 0");
  assert.equal(formatRupiah(29000), "Rp 29.000");
  assert.equal(formatRupiah(1490000), "Rp 1.490.000");
  assert.equal(groupDigits(1000, "id"), "1.000");
  assert.equal(groupDigits(1000, "en"), "1,000");
});

const nb = (s) => s.replace(/ /g, "\u00a0");

test("every number comes from the catalog", () => {
  const v = priceVars(c, "id");
  const year = product(c, "keluarga_year").price;
  const month = product(c, "keluarga_month").price;
  assert.equal(v.keluargaYear, nb(formatRupiah(year)));
  assert.equal(v.keluargaPerMonth, nb(formatRupiah(year / 12)));
  assert.equal(Number(v.yearSavingPct), Math.floor((1 - year / (12 * month)) * 100));
  assert.equal(v.gratisPeople, String(plan(c, "gratis").max_people));
  for (const [k, s] of Object.entries(v)) assert.ok(s && !/NaN|undefined|null/.test(s), k);
});

test("today's catalog gives the numbers on the canvas (BOARDS §1.6)", () => {
  const v = priceVars(c, "id");
  assert.deepEqual(
    [v.gratisPeople, v.gratisGens, v.keluargaYear, v.keluargaPerMonth, v.yearSavingPct, v.keluargaStorage, v.warisanCap, v.minContribution, v.p500, v.pPlus],
    ["50", "4", "Rp 249.000", "Rp 20.750", "28", "20 GB", "1.000", "Rp 10.000", "Rp 2.500.000", "Rp 5.000.000"].map(nb),
  );
});

test("fill throws on an unknown placeholder", () => {
  assert.equal(fill("mulai {a}", { a: "Rp 1" }), "mulai Rp 1");
  assert.throws(() => fill("{b}", { a: "" }), /no value for \{b\}/);
});
