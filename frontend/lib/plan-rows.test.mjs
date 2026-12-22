import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { planRows } from "./plan-rows.ts";

const catalog = JSON.parse(readFileSync(new URL("./catalog.json", import.meta.url), "utf8"));
const plan = (code) => catalog.plans.find((p) => p.code === code);
const days = (code) => catalog.products.find((p) => p.code === code).days;
const values = (rows) => rows.map((r) => `${r.on ? "✓" : "–"} ${r.value}`);

test("plan rows: the four default columns are Paket frame 1 (DECISIONS §12.19: no print discount row)", () => {
  const labels = planRows(plan("gratis"), null, "id").map((r) => r.label);
  assert.deepEqual(labels, [
    "Orang",
    "Generasi",
    "Kontributor yang ikut mengisi",
    "Galeri foto, dokumen & rekaman",
    "Poster tanpa tanda air",
    "Reuni & RSVP",
    "Nama paguyuban di poster",
    "Masa berlaku",
  ]);
  assert.deepEqual(values(planRows(plan("gratis"), null, "id")), [
    "✓ Hingga 50",
    "✓ Hingga 4",
    "– Tidak termasuk",
    "✓ Foto profil saja",
    "– Tidak termasuk",
    "– Tidak termasuk",
    "– Tidak termasuk",
    "✓ Selamanya",
  ]);
  assert.deepEqual(values(planRows(plan("keluarga"), days("keluarga_year"), "id")), [
    "✓ Tanpa batas",
    "✓ Tanpa batas",
    "✓ Tanpa batas",
    "✓ 20 GB",
    "✓ Termasuk",
    "– Tidak termasuk",
    "– Tidak termasuk",
    "✓ 1 tahun",
  ]);
  assert.deepEqual(values(planRows(plan("warisan"), days("warisan"), "id")), [
    "✓ Tanpa batas",
    "✓ Tanpa batas",
    "✓ Tanpa batas",
    "✓ 20 GB",
    "✓ Termasuk",
    "– Tidak termasuk",
    "– Tidak termasuk",
    "✓ Seumur hidup",
  ]);
  assert.deepEqual(values(planRows(plan("paguyuban_500"), days("paguyuban_500_year"), "id")), [
    "✓ Hingga 500",
    "✓ Tanpa batas",
    "✓ Tanpa batas",
    "✓ 50 GB",
    "✓ Termasuk",
    "✓ Termasuk",
    "✓ Termasuk",
    "✓ 1 tahun",
  ]);
});

test("plan rows: monthly Keluarga, the larger Paguyuban sizes, English", () => {
  assert.equal(planRows(plan("keluarga"), days("keluarga_month"), "id").at(-1).value, "1 bulan");
  assert.equal(planRows(plan("paguyuban_2000"), 365, "id")[0].value, "Hingga 2.000");
  const plus = planRows(plan("paguyuban_plus"), days("paguyuban_plus_year"), "id");
  assert.equal(plus[0].value, "Tanpa batas");
  assert.equal(plus[3].value, "250 GB");
  assert.ok(!plus.some((r) => /%/.test(r.value)), "no page names a print discount (DECISIONS §12.19)");
  assert.deepEqual(values(planRows(plan("gratis"), null, "en")).slice(0, 4), [
    "✓ Up to 50",
    "✓ Up to 4",
    "– Not included",
    "✓ Profile photo only",
  ]);
});
