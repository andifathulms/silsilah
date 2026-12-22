// lib/kin-path.test.mjs: the hand-checked kinship cases of spec-kinship §6.4 and spec-share §7 item 6. From phase 08
// the same file also compares kinPath with every case of backend/people/kinship/cases.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kinGraph, kinPath } from "./kin-path.ts";
import { build } from "./test-fixtures/kin-build.mjs";

const GRAPHS = new Map();
/** Kin of `to` seen by `me` in a fixture; audience "full" or "public" (redacted like people/privacy.py). */
function kin(tree, me, to, audience = "full") {
  const key = `${tree}:${audience}`;
  if (!GRAPHS.has(key)) {
    const t = build(tree, audience);
    GRAPHS.set(key, { t, g: kinGraph(t.people, t.relationships) });
  }
  const { t, g } = GRAPHS.get(key);
  const k = kinPath(g, t.id[me], t.id[to]);
  return { ...k, names: k.path.map((id) => t.name[id]), raw: k };
}
const has = (actual, expected) => {
  for (const [k, v] of Object.entries(expected)) {
    if (k === "also" && v) has(actual.also ?? assert.fail("no second relation"), v);
    else assert.deepEqual(actual[k], v, `${k} of ${actual.signature || actual.type}`);
  }
};
const blood = (signature, extra = {}) => ({ type: "blood", signature, ...extra });
const wed = (signature, extra = {}) => ({ type: "affinal", signature, ...extra });

// [tree, me, other, facts]
export const CASES = [
  ["uji1", "Hasan", "Yusuf", blood("U1 D1", { half: "maternal", order: "older", gender: "M" })],
  ["uji1", "Ahmad", "Fatimah", wed("U1 S", { step: "parent" })],
  ["uji1", "Yusuf", "Abdullah", wed("U1 S", { step: "parent" })],
  ["uji1", "Hasan", "Umar", wed("U1 S", { before_birth: true, step: null, spouse_status: "death" })],
  ["uji1", "Siti Aminah", "Fatimah", wed("S S", { overlap_known: true })],
  ["uji1", "Nur Aini", "Abdullah", wed("S U1")],
  ["uji1", "Abdullah", "Nur Aini", wed("D1 S")],
  ["uji1", "Farhan", "Zainab", blood("U2 D1", { side: "father", order: "older", line_order: "younger" })],
  ["uji1", "Yusuf", "Zainab", wed("U1 S D1", { step: "sibling" })],
  ["uji2", "Eko Prasetyo", "Citra Dewi", wed("U1 S", { step: "parent" })],
  ["uji2", "Eko Prasetyo", "Hendra Hermawan", wed("U1 S D1", { step: "sibling" })],
  ["uji2", "Eko Prasetyo", "Dian Lestari", blood("U1 D1", { half: null, one_parent_known: false, order: "younger", also: null })],
  ["uji2", "Gita Hermawan", "Budi Santoso", wed("U1 S", { before_birth: true, spouse_status: "divorced" })],
  ["uji2", "Fajar Santoso", "Gita Hermawan", wed("U1 S D1", { step: null })],
  ["uji2", "Citra Dewi", "Ani Wulandari", wed("S S", { overlap_known: false })],
  ["uji3", "Agung", "Tuti", blood("U2 D1", { side: "mother", line_order: "younger", also: wed("U1 S", { step: "parent" }) })],
  ["uji3", "Agung", "Slamet", blood("U2 D1", { side: "father", line_order: "younger" })],
  ["uji3", "Wati", "Yanti", blood("U1 D1", { half: "paternal", order: "younger", also: blood("U2 D2") })],
  ["uji3", "Yanti", "Bagus", blood("U2 D2", { double: true })],
  ["uji3", "Joko", "Umi", wed("U1 D1 S", { line_order: "younger" })],
  ["uji3", "Slamet", "Tuti", wed("U1 D1 S", { line_order: "older" })],
  ["uji3", "Joko", "Pak Harjo", wed("S U1", { names: ["Joko", "Tuti", "Pak Harjo"] })],
  ["uji3", "Pak Harjo", "Mbah Karto", wed("D1 S U1", { names: ["Pak Harjo", "Tuti", "Joko", "Mbah Karto"] })],
  ["uji3", "Tuti", "Sri", blood("U1 D1", { order: "older", also: wed("S S") })],
  ["uji4", "Putri Rahmawati", "Rahmat Hidayat", blood("U1", { adoptive: true })],
  ["uji4", "Rahmat Hidayat", "Putri Rahmawati", blood("D1", { adoptive: true })],
  ["uji4", "Putri Rahmawati", "Tono", blood("U1", { adoptive: false })],
  ["uji4", "Putri Rahmawati", "Rudi", { type: "asuh", asuh: "sibling" }],
  ["uji4", "Rudi", "Nur Fadilah", { type: "asuh", signature: "RU1", asuh: "parent" }],
  ["uji4", "Nur Fadilah", "Rudi", { type: "asuh", signature: "RD1", asuh: "child" }],
  ["uji4", "Andika Pratama", "Tono", wed("S U1")],
  ["uji4", "Tono", "Sari", wed("D1 U1")],
  ["uji4", "Rahmat Hidayat", "Alya", blood("D2", { adoptive: false })],
  ["uji4", "Tono", "Putri Rahmawati", { type: "none", path: [], hops: [] }, "public"],
  ["uji5", "Rama", "Shinta", blood("U1 D1", { twin: true, order: null })],
  ["uji5", "Bima", "Cahaya", blood("U1 D1", { twin: false, order: "younger" })],
  ["uji6", "Dimas", "Eka", { type: "spouse", signature: "S", spouse_status: "ongoing", also: blood("U2 D2") }],
  ["uji6", "Fikri", "Mbah Sastro", blood("U3")],
  ["uji6", "Fikri", "Bambang", blood("U2", { also: blood("U3 D1", { line_order: "younger" }) })],
  ["uji6", "Bambang", "Fikri", blood("D2", { also: blood("U1 D3") })],
  ["uji6", "Dimas", "Wulan", wed("S U1")],
  ["uji6", "Lina", "Wulan", wed("D1 S U1")],
  ["uji7", "Bayu", "Yanto", wed("U1 S", { step: "parent" })],
  ["uji7", "Salsa", "Hendro", wed("U1 S", { before_birth: true, spouse_status: "ended" })],
  ["uji7", "Rizal", "Yuni", wed("U1 S", { step: "parent" })],
  ["uji7", "Rizal", "Ade", blood("U1 D1", { one_parent_known: true, half: null, order: "younger", gender: "" })],
  ["uji7", "Wahyu", "Suparmi", wed("S U1")],
  ["uji7", "Ayu", "Ilham", blood("U2 D2", { double: false })],
  ["uji7", "Ilham", "Yanto", wed("U2 D1 S", { side: "mother" })],
  // Keluarga Besar Rahman (BOARDS §1), members and the public link
  ["rahman", "Citra", "Budi", blood("U1 D1", { half: null, order: "older", also: null })],
  ["rahman", "Citra", "Eka", blood("U1 D1", { half: "paternal", order: "younger" })],
  ["rahman", "Citra", "Fajar", blood("U1 D1", { adoptive: true, half: null })],
  ["rahman", "Citra", "Dewi Rahman", blood("U2 D1", { side: "father", line_order: "younger", names: ["Citra", "Ahmad Rahman", "Bapak Rahman", "Dewi Rahman"] })],
  ["rahman", "Ahmad Rahman", "Fajar", blood("D1", { adoptive: true, also: null })],
  ["rahman", "Nadia", "Rina", wed("S S", { overlap_known: false })],
  ["rahman", "Citra", "Budi", blood("U1 D1", { half: null, order: null }), "public"],
  ["rahman", "Citra", "Fajar", blood("U1 D1", { adoptive: false, half: "paternal", order: null }), "public"],
  ["rahman", "Citra", "Dewi Rahman", blood("U2 D1", { line_order: "younger" }), "public"],
  ["rahman", "Citra", "Rina", wed("U1 S", { step: "parent" }), "public"],
  ["rahman", "Citra", "Gita", wed("U1 D1 S"), "public"],
  ["rahman", "Ahmad Rahman", "Nadia", wed("D1 U1"), "public"],
  ["rahman", "Nadia", "Rina", wed("D1 U1 S"), "public"],
];

for (const [tree, me, to, facts, audience = "full"] of CASES)
  test(`kin-path: ${tree}${audience === "public" ? " (public)" : ""}: ${me} → ${to} = ${facts.signature ?? facts.type}`, () =>
    has(kin(tree, me, to, audience), facts));

test("kin-path: self, strangers and unknown ids", () => {
  const me = kin("rahman", "Citra", "Citra");
  has(me, { type: "self", hops: [], signature: "", order: null, also: null });
  const { people, relationships } = build("rahman", "full");
  assert.equal(kinPath(kinGraph(people, []), 1, 2).type, "none");
  assert.equal(kinPath(kinGraph(people, relationships), 1, 999).type, "none");
});

test("kin-path: hidden dates, but the server's place among full siblings (sibling_rank)", () => {
  const t = build("rahman", "public");
  for (const [name, n] of [["Budi", 1], ["Citra", 2], ["Eka", 1], ["Fajar", 2]]) t.people[t.id[name] - 1].sibling_rank = n;
  const g = kinGraph(t.people, t.relationships);
  const order = (a, b) => kinPath(g, t.id[a], t.id[b]).order;
  assert.deepEqual([order("Citra", "Budi"), order("Budi", "Citra"), order("Eka", "Fajar")], ["older", "younger", "younger"]);
  assert.equal(order("Citra", "Eka"), null); // ranks of two different couples say nothing about each other
});

test("kin-path: every relation read backwards mirrors its hops, and no path repeats anyone", () => {
  const FLIP = { U: "D", D: "U", S: "S", RU: "RD", RD: "RU" };
  for (const tree of ["uji1", "uji2", "uji3", "uji4", "uji6", "uji7", "rahman"]) {
    const t = build(tree, "full");
    const g = kinGraph(t.people, t.relationships);
    for (const a of t.people)
      for (const b of t.people) {
        const x = kinPath(g, a.id, b.id), y = kinPath(g, b.id, a.id);
        assert.equal(x.type, y.type, `${tree} ${a.name} ${b.name}`);
        assert.equal(new Set(x.path).size, x.path.length);
        assert.equal(x.path.length, x.type === "none" ? 0 : x.hops.length + 1);
        if (x.type === "blood") assert.deepEqual([x.up, x.down], [y.down, y.up]);
        if (["blood", "spouse", "asuh"].includes(x.type)) assert.equal(x.hops.map((h) => FLIP[h]).reverse().join(), y.hops.join());
      }
  }
});

test("kin-path: 600 people answer fast enough for every card", () => {
  const people = [], relationships = [];
  let rel = 1;
  for (let i = 1; i <= 600; i++) {
    people.push({ id: i, name: `P${i}`, gender: i % 2 ? "male" : "female", is_living: true });
    if (i > 2) for (const p of [Math.floor((i - 1) / 2), Math.floor((i - 1) / 2) - 1]) if (p > 0) relationships.push({ id: rel++, type: "parent_child", person_a: p, person_b: i, is_biological: true });
  }
  const g = kinGraph(people, relationships);
  const t0 = performance.now();
  for (const p of people) kinPath(g, 600, p.id);
  console.log(`kin-path: 600 relations in ${Math.round(performance.now() - t0)} ms`);
});

const golden = JSON.parse(
  readFileSync(new URL("../../backend/people/kinship/cases.json", import.meta.url), "utf8")
);
const whole = (kin) => ({ ...golden.blank, ...kin, also: kin.also ? whole(kin.also) : null });

for (const { name, audience, graph, kin: rows } of golden.cases)
  test(`the backend agrees: ${name}, ${audience}`, () => {
    const g = kinGraph(graph.people, graph.relationships);
    const called = new Map(graph.people.map((p) => [p.id, p.name]));
    const wrong = [];
    for (const { me, other, kin } of rows) {
      const got = kinPath(g, me, other);
      try {
        assert.deepEqual(got, whole(kin));
      } catch {
        wrong.push({ pair: `${called.get(me)} -> ${called.get(other)}`, got, want: whole(kin) });
      }
    }
    assert.deepEqual(wrong.slice(0, 3), [], `${wrong.length} of ${rows.length} pairs differ`);
  });
