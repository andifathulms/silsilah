// The Keluarga tab of the person page for Keluarga Besar Rahman (board Profil, frame 2), from the same /family/ answers
// as panel-family.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { familyTab } from "./family-tab.ts";
import { loadDicts } from "../qa/dicts.mjs";
import { nameOf, people, relationships } from "./test-fixtures/rahman-people.mjs";

const families = JSON.parse(readFileSync(new URL("./test-fixtures/rahman-family.json", import.meta.url), "utf8"));
const dict = loadDicts().id;
const t = (k, v) => {
  assert.ok(k in dict, `missing key ${k}`);
  return dict[k].replace(/\{(\w+)\}/g, (_, n) => String(v?.[n] ?? `{${n}}`));
};
const saved = people.filter((p) => p.id > 0);
const links = relationships.filter((r) => !r._pending);
const tab = (id, x = {}) => familyTab({ person: saved.find((p) => p.id === id), people: saved, relationships: links, family: families.full[id], editor: true, nameOf, t, locale: "id", ...x });
const rows = (list) => list.map((r) => `${nameOf(r.person)} | ${r.meta} | ${r.label}`);
const chips = (list) => list.map((c) => [nameOf(c.person), c.year, ...c.tags].filter(Boolean).join(" "));

test("Ahmad Rahman: the board, word for word", () => {
  const f = tab(3);
  assert.equal(f.count, 9);
  assert.deepEqual(rows(f.parents), ["H. Bapak Rahman | 1940–2015 | Ayah", "Hj. Ibu Siti | ± 1943–2020 | Ibu"]);
  assert.equal(f.parentsFull, "Ayah dan ibu sudah ada");
  assert.deepEqual(f.marriages.map((m) => [m.order, m.label, nameOf(m.person), m.meta, m.line, m.childrenLabel, chips(m.children)]), [
    [1, "Istri ke-1", "Nadia", "lahir 1967", "Menikah 1 Juni 1990 · Cerai 15 Maret 2001", "Anak dari pernikahan ini (2)", ["Budi 1992", "Citra 1994"]],
    [2, "Istri ke-2", "Rina", "lahir 1972", "Menikah 20 Juli 2003 · Masih menikah", "Anak dari pernikahan ini (2)", ["Eka 2005", "Fajar 2008 angkat"]],
  ]);
  assert.deepEqual(f.otherChildren, []);
  assert.deepEqual(rows(f.siblings), ["Dewi Rahman, S.Pd. | lahir 1968 | Adik"]);
  assert.deepEqual(chips(f.grandchildren), ["Hana 2020"]);
  assert.deepEqual(rows(f.inLaws), ["Gita | lahir 1993 · istri Budi | Menantu"]);
});

test("half siblings, a step-mother, in-laws and missing parents", () => {
  const citra = tab(8);
  assert.deepEqual(rows(citra.parents), ["Ahmad Rahman | lahir 1965 | Ayah", "Nadia | lahir 1967 | Ibu", "Rina | lahir 1972 · istri Ahmad Rahman | Ibu tiri"]);
  assert.deepEqual(rows(citra.siblings), ["Budi | lahir 1992 | Kakak", "Eka | lahir 2005 · ibu Rina | Adik seayah", "Fajar | lahir 2008 · ibu Rina · anak angkat | Adik seayah"]);
  assert.deepEqual(rows(citra.grandparents), ["H. Bapak Rahman | 1940–2015 · dari ayah | Kakek", "Hj. Ibu Siti | ± 1943–2020 · dari ayah | Nenek"]);
  assert.deepEqual(rows(citra.inLaws), ["Gita | lahir 1993 | Kakak ipar"]);
  const rina = tab(6);
  assert.deepEqual(rina.otherChildren.map((g) => [g.label, chips(g.children)]), [["Anak tiri (2)", ["Budi 1992", "Citra 1994"]]]);
  assert.equal(rina.marriages[0].label, "Suami");
  const gita = tab(11);
  assert.deepEqual(gita.missingParents, ["Ayah belum diisi", "Ibu belum diisi"]);
  assert.deepEqual(rows(gita.inLaws).slice(0, 2), ["Ahmad Rahman | lahir 1965 | Ayah mertua", "Nadia | lahir 1967 | Ibu mertua"]);
  assert.deepEqual(rows(tab(10).parents), ["Ahmad Rahman | lahir 1965 | Ayah angkat", "Rina | lahir 1972 | Ibu angkat"]);
  assert.equal(tab(1).marriages[0].line, "Menikah 1 Mei 1962 · Hingga H. Bapak Rahman wafat, 2015");
});

test("Pembaca: no marriage words, no adoption, no empty parent lines", () => {
  const seen = saved.map((p) => (p.is_living ? { ...p, birth_date: null, _private_redacted: true } : p));
  const rels = links.filter((r) => r.end_reason !== "divorce").map((r) => (r.type === "spouse" ? { ...r, start_date: null, end_reason: null, _redacted: true } : { ...r, is_biological: null, _redacted: true }));
  const look = (id) => tab(id, { editor: false, people: seen, relationships: rels, family: families.public[id] });
  const ahmad = look(3);
  assert.deepEqual(ahmad.marriages.map((m) => [m.order, m.label, nameOf(m.person), m.line]), [[null, "Istri", "Rina", null]]);
  assert.deepEqual(ahmad.otherChildren.map((g) => [g.label, g.note, chips(g.children)]), [["Anak dengan Nadia (2)", null, ["Budi", "Citra"]]]);
  for (const id of [3, 5, 6, 8, 10, 11]) assert.ok(!/cerai|menikah|angkat|belum diisi/i.test(JSON.stringify(look(id))), `person ${id}`);
});

test("assumed order, unknown mother, a second relation", () => {
  const base = families.full[3];
  const f = tab(3, { family: {
    ...base,
    spouses: base.spouses.map((s) => ({ ...s, order_basis: "assumed" })),
    children: [...base.children, { other_parent: null, marriage: null, kind: "bio", items: [{ id: 12, rel: 1, kind: "bio", twin: false }] }],
    also: { 6: ["cousins"] },
  } });
  assert.deepEqual(f.marriages.map((m) => m.label), ["Istri ke-1 (perkiraan)", "Istri ke-2 (perkiraan) · juga sepupu"]);
  assert.equal(f.otherChildren[0].label, "Anak dengan orang tua lain yang belum diisi (1)");
});
