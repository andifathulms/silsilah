import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { productLabel } from "./products.ts";

const catalog = JSON.parse(readFileSync(new URL("./catalog.json", import.meta.url), "utf8"));

test("products: every catalog product has both labels, and the Indonesian one is its name", () => {
  assert.ok(catalog.products.length > 0);
  for (const p of catalog.products) {
    const id = productLabel(p.code, "id", "");
    const en = productLabel(p.code, "en", "");
    assert.ok(id && en, `no label for ${p.code}`);
    assert.equal(id, p.name, p.code);
  }
});

test("products: an unknown code returns the fallback", () => {
  assert.equal(productLabel("mug", "id", "Mug keluarga"), "Mug keluarga");
  assert.equal(productLabel("mug", "en"), "mug");
});
