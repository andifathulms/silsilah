import { test } from "node:test";
import assert from "node:assert/strict";
import { payPct, payPreview, planLabel } from "./pay-words.ts";

const base = {
  token: "patungan-rahman", tree: 1, tree_name: "Keluarga Besar Rahman", product: "keluarga_year", product_name: "Keluarga · 1 tahun",
  target_amount: 249000, raised: 150000, status: "open", message: "", contributors: [], created_at: "2026-12-18T00:00:00Z", funded_at: null,
};

test("pay-words: an open patungan names the family, the share raised and the plan", () => {
  const p = payPreview(base);
  assert.equal(p.title, "Ayo patungan untuk Pohon Keluarga Besar Rahman");
  assert.equal(p.description, "60% terkumpul dari Rp 249.000. Paket Keluarga · 1 tahun untuk seluruh keluarga.");
  assert.deepEqual(p.card, {
    label: "Patungan keluarga", title: "Keluarga Besar Rahman",
    progress: { pct: 60, words: "Rp 150.000 dari Rp 249.000 terkumpul" }, foot: "Paket Keluarga · 1 tahun untuk seluruh keluarga",
  });
});

test("pay-words: a funded patungan thanks the family, the bar full", () => {
  const p = payPreview({ ...base, raised: 260000, status: "funded" });
  assert.equal(p.title, "Patungan Pohon Keluarga Besar Rahman sudah terkumpul");
  assert.equal(p.description, "Terima kasih. Paket Keluarga · 1 tahun sekarang aktif untuk seluruh keluarga.");
  assert.equal(p.card.progress.pct, 100);
  assert.equal(p.card.progress.words, "Rp 260.000 terkumpul");
});

test("pay-words: a cancelled or unknown patungan gets the closed words and the generic card", () => {
  for (const p of [payPreview({ ...base, status: "cancelled" }), payPreview(null)]) {
    assert.equal(p.title, "Patungan pohon keluarga · Jejak Silsilah");
    assert.equal(p.description, "Patungan ini sudah ditutup.");
    assert.equal(p.card, null);
  }
});

test("pay-words: an unknown product keeps its own name; the percentage never passes 100", () => {
  assert.equal(planLabel({ product: "poster_a1", product_name: "Poster pohon keluarga · A1" }), "Poster pohon keluarga · A1");
  assert.equal(planLabel({ product: "paguyuban_plus_year", product_name: "x" }), "Paguyuban Plus · 1 tahun");
  assert.equal(payPct(150000, 249000), 60);
  assert.equal(payPct(300000, 249000), 100);
});
