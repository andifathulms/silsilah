import { test } from "node:test";
import assert from "node:assert/strict";
import { treeWords, wordFill } from "./tree-words.ts";

const leaves = (o, path = []) =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? leaves(v, [...path, k]) : [[[...path, k].join("."), v]]));

test("both locales have the same keys, and every string is non-empty", () => {
  const id = leaves(treeWords("id")), en = leaves(treeWords("en"));
  assert.deepEqual(id.map(([k]) => k), en.map(([k]) => k));
  for (const [k, v] of [...id, ...en]) if (typeof v === "string") assert.ok(v.length > 0 || k.endsWith("join"), k);
});

test("Indonesian words are DECISIONS' words (§8.9 legend order, §12.1 reference card, §8.6 toast)", () => {
  const w = treeWords("id");
  assert.deepEqual(Object.values(w.legend.rows), [
    "Garis keturunan", "Menikah", "Bercerai", "Pernikahan berakhir karena wafat", "Orang tua bersama, tanpa garis pernikahan",
    "Anak angkat", "Anak asuh", "Kembar", "Sudah wafat (bingkai ganda)", "Laki-laki kotak, perempuan bulat, belum diisi belah ketupat",
    "Usulan, menunggu persetujuan", "Belum diisi", "Belum diketahui siapa", "Sudah tampil di tempat lain", "Jalur orang terpilih",
  ]);
  assert.equal(wordFill(w.aria.reference, { name: "Gita" }), "Gita, sudah tampil di tempat lain. Ketuk untuk menuju.");
  assert.equal(w.zoom.tooBig, "Pohon terlalu besar untuk ditampilkan sekaligus. Gunakan Cari untuk pindah ke seseorang.");
  assert.equal(wordFill(w.chip.marriageNo, { n: 1 }) + w.chip.join + wordFill(w.chip.until, { year: 2015 }), "ke-1 · hingga 2015");
  assert.equal(wordFill(w.fold.children, { n: 12 }), "12 anak");
  assert.equal(wordFill(w.rail.decade, { d: 1940 }), "1940-an");
  assert.equal(treeWords("xx").legend.title, "Keterangan", "anything but en is Indonesian");
});

test("wordFill fills holes and leaves unknown ones", () => {
  assert.equal(wordFill("{a} & {b}", { a: "Mbah Kakung", b: "Mbah Putri" }), "Mbah Kakung & Mbah Putri");
  assert.equal(wordFill("{x}", {}), "{x}");
});
