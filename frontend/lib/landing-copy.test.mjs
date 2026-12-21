import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COPY } from "./landing-copy.ts";
import { fill, priceVars } from "./prices.ts";

const catalog = JSON.parse(readFileSync(new URL("./catalog.json", import.meta.url), "utf8"));
const strings = (v, path = "") =>
  typeof v === "string" ? [[path, v]] : Object.entries(v ?? {}).flatMap(([k, x]) => strings(x, path ? `${path}.${k}` : k));

// spec-landing F2: claims that were wrong or are not shipped, plus §11.16 and §10 #21
const BANNED = /gratis 2 bulan|2 months free|banyak keluarga|most families|seikhlasnya|beberapa admin|2\.000\+|2,000\+|500\+|adik tiri|sepupu dua kali|Demo langsung|live demo|penonton|Natal|Christmas|Alm\.|Almh\./i;

for (const locale of ["id", "en"]) {
  test(`${locale}: every placeholder has a catalog value`, () => {
    const vars = { ...priceVars(catalog, locale), gens: "4", people: "12", a: "A", b: "B" };
    for (const [path, s] of strings(COPY[locale])) assert.ok(!/[{}]/.test(fill(s, vars)), path);
  });
  test(`${locale}: no typed price, no banned claim, no slash between call terms`, () => {
    for (const [path, s] of strings(COPY[locale])) {
      if (path !== "pricing.gratis.price") assert.ok(!/Rp\s?\d/.test(s), `${path}: ${s}`);
      assert.ok(!BANNED.test(s), `${path}: ${s}`);
      assert.ok(!/Tante \/|Ayah \//.test(s), path);
    }
  });
}

test("both languages have the same keys and list lengths", () => {
  assert.deepEqual(strings(COPY.en).map(([p]) => p), strings(COPY.id).map(([p]) => p));
});

test("testimonials stay empty until there are real ones", () => {
  assert.deepEqual(COPY.id.voices.items, []);
  assert.deepEqual(COPY.en.voices.items, []);
});
