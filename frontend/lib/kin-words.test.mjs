// lib/kin-words.test.mjs: the Indonesian labels of spec-kinship §6.4 and the sentences of BOARDS §1.5 and §7.3.
import { test } from "node:test";
import assert from "node:assert/strict";
import { kinGraph, kinPath } from "./kin-path.ts";
import { KIN_WORDS, kinAnswer, kinCallTerms, kinCardWord, kinDetailLine, kinPathSteps, kinShown, kinTerm } from "./kin-words.ts";
import { build } from "./test-fixtures/kin-build.mjs";

function look(tree, me, to, audience = "full") {
  const t = build(tree, audience);
  const people = new Map(t.people.map((p) => [p.id, p]));
  const kin = kinPath(kinGraph(t.people, t.relationships), t.id[me], t.id[to]);
  return { kin, people, other: people.get(t.id[to]) };
}
const ALL = { affinal: true };

const LABELS = [
  ["uji1", "Hasan", "Yusuf", "kakak laki-laki seibu"], ["uji1", "Ahmad", "Fatimah", "ibu tiri"], ["uji1", "Yusuf", "Abdullah", "ayah tiri"],
  ["uji1", "Hasan", "Umar", "suami ibu"], ["uji1", "Siti Aminah", "Fatimah", "madu"], ["uji1", "Nur Aini", "Abdullah", "ayah mertua"],
  ["uji1", "Abdullah", "Nur Aini", "menantu perempuan"], ["uji1", "Farhan", "Zainab", "bibi"], ["uji1", "Yusuf", "Zainab", "saudara tiri"],
  ["uji2", "Eko Prasetyo", "Dian Lestari", "adik perempuan"], ["uji2", "Gita Hermawan", "Budi Santoso", "mantan suami ibu"],
  ["uji2", "Fajar Santoso", "Gita Hermawan", ""], ["uji2", "Citra Dewi", "Ani Wulandari", ""], ["uji2", "Budi Santoso", "Ani Wulandari", "mantan istri"],
  ["uji3", "Agung", "Tuti", "bibi", "ibu tiri"], ["uji3", "Wati", "Yanti", "adik perempuan seayah", "sepupu"], ["uji3", "Joko", "Umi", "adik ipar"],
  ["uji3", "Slamet", "Tuti", "kakak ipar"], ["uji3", "Pak Harjo", "Mbah Karto", "besan"], ["uji3", "Tuti", "Sri", "kakak perempuan", ""],
  ["uji4", "Putri Rahmawati", "Rahmat Hidayat", "ayah angkat"], ["uji4", "Rahmat Hidayat", "Putri Rahmawati", "anak angkat"],
  ["uji4", "Putri Rahmawati", "Rudi", "saudara asuh"], ["uji4", "Rudi", "Nur Fadilah", "ibu asuh"], ["uji4", "Nur Fadilah", "Rudi", "anak asuh"],
  ["uji4", "Tono", "Sari", "ibu dari anak"], ["uji4", "Rahmat Hidayat", "Alya", "cucu perempuan"], ["uji5", "Rama", "Shinta", "saudara kembar"],
  ["uji6", "Dimas", "Eka", "istri", "sepupu"], ["uji6", "Fikri", "Mbah Sastro", "kakek buyut"], ["uji6", "Fikri", "Bambang", "kakek", "kakek"],
  ["uji6", "Bambang", "Fikri", "cucu laki-laki", "cucu keponakan"], ["uji6", "Lina", "Wulan", "besan"], ["uji7", "Salsa", "Hendro", "mantan suami ibu"],
  ["uji7", "Rizal", "Ade", "adik"], ["uji7", "Ilham", "Yanto", "paman"], ["uji7", "Ayu", "Ilham", "sepupu"],
];
for (const [tree, me, to, label, also] of LABELS)
  test(`kin-words: ${tree}: ${me} → ${to} = "${label}"${also ? `, juga "${also}"` : ""}`, () => {
    const { kin, people, other } = look(tree, me, to);
    const opts = { ...ALL, people };
    assert.equal(kinTerm(kin, other, "id", opts), label);
    if (also != null) assert.equal(kinTerm(kin.also, other, "id", opts), also);
  });

test("kin-words: details", () => {
  const d = (tree, me, to, audience) => { const { kin, people } = look(tree, me, to, audience); return kinDetailLine(kin, people, "id", ALL); };
  assert.equal(d("rahman", "Citra", "Dewi Rahman"), "Adik perempuan dari ayah Anda, Ahmad Rahman.");
  assert.equal(d("rahman", "Citra", "Hana"), "Anak perempuan dari kakak Anda, Budi.");
  assert.equal(d("rahman", "Citra", "Hana", "public"), "Anak perempuan dari saudara Anda, Budi.");
  assert.equal(d("rahman", "Citra", "Gita"), "Istri kakak Anda, Budi.");
  assert.equal(d("uji7", "Ilham", "Yanto"), "Suami bibi Anda, Dewi.");
  assert.equal(d("uji3", "Yanti", "Bagus"), "Sepupu dari dua pihak (ayah dan ibu).");
  assert.equal(d("uji2", "Citra Dewi", "Ani Wulandari"), "Sama-sama pernah menikah dengan Budi Santoso.");
  assert.equal(d("uji4", "Tono", "Sari"), "Ibu dari Putri Rahmawati.");
  const { kin, people } = look("uji6", "Fikri", "Bambang");
  assert.equal(kinDetailLine(kin.also, people, "id"), "Adik dari kakek Anda, Anton.");
  assert.equal(kinDetailLine(look("rahman", "Citra", "Ahmad Rahman").kin, people, "id"), null);
});

test("kin-words: the share sheet's sentences (BOARDS §7.3)", () => {
  const { kin, people, other } = look("rahman", "Citra", "Dewi Rahman", "public");
  assert.equal(kinAnswer(kin, "Dewi Rahman, S.Pd.", "id"), "Dewi Rahman, S.Pd. adalah bibi Anda.");
  assert.equal(kinAnswer(kin, "Dewi", "en"), "Dewi is your aunt.");
  assert.deepEqual(kinCallTerms(kin, other, "umum", "id"), ["Tante", "Bibi"]);
  assert.deepEqual(kinPathSteps(kin, people, "id").map((s) => s.text), ["ayah Anda, Ahmad Rahman", "ayahnya, Bapak Rahman", "putrinya, Dewi Rahman"]);
  assert.deepEqual(kinPathSteps(kin, people, "en").map((s) => s.text), ["your father, Ahmad Rahman", "their father, Bapak Rahman", "their daughter, Dewi Rahman"]);
  assert.equal(kinAnswer(look("rahman", "Citra", "Citra").kin, "Citra", "id"), "Ini Anda sendiri.");
  assert.equal(kinAnswer(look("uji2", "Fajar Santoso", "Gita Hermawan").kin, "Gita", "id", ALL), "Gita terhubung dengan Anda lewat pernikahan.");
});

test("kin-words: card words", () => {
  const w = (to, audience) => { const { kin, other } = look("rahman", "Citra", to, audience); return kinCardWord(kin, other, "id"); };
  assert.deepEqual(["Ahmad Rahman", "Nadia", "Dewi Rahman", "Budi", "Eka", "Hana", "Gita", "Rina", "Citra"].map((n) => w(n)),
    ["Ayah Anda", "Ibu Anda", "Bibi Anda", "Kakak Anda", "Adik Anda", "Keponakan Anda", "Kakak ipar Anda", "Ibu tiri Anda", ""]);
  assert.equal(w("Budi", "public"), "Saudara Anda"); // living dates are hidden, so nobody may say who is older
});

test("kin-words: call terms only where they add something, and only umum", () => {
  const c = (to, style = "umum") => { const { kin, other } = look("rahman", "Citra", to); return kinCallTerms(kin, other, style, "id").join(", "); };
  assert.deepEqual(["Ahmad Rahman", "Nadia", "Bapak Rahman", "Budi", "Eka", "Hana", "Gita"].map((n) => c(n)), ["Ayah, Bapak", "", "", "Kak, Abang", "Dik", "", ""]);
  assert.equal(c("Dewi Rahman", "jawa"), "");
});

test("kin-words: in-law, step and asuh words are on", () => {
  const cases = [["rahman", "Citra", "Gita", "kakak ipar"], ["rahman", "Citra", "Rina", "ibu tiri"], ["uji4", "Rudi", "Nur Fadilah", "ibu asuh"]];
  for (const [tree, me, to, word] of cases) {
    const { kin, other } = look(tree, me, to);
    assert.equal(kinShown(kin), true);
    assert.equal(kinTerm(kin, other, "id"), word);
    assert.equal(kinAnswer(kin, "Gita", "id", { affinal: false }), "Gita belum terhubung dengan Anda di pohon ini. Mungkin ada hubungan yang belum dicatat.");
  }
});

test("kin-words: removed cousins, far ancestors and both languages", () => {
  const people = [], relationships = [];
  const add = (id, gender, parent) => { people.push({ id, name: `P${id}`, gender, is_living: false }); if (parent) relationships.push({ id, type: "parent_child", person_a: parent, person_b: id, is_biological: true }); };
  add(1, "male"); add(2, "male", 1); add(3, "female", 1); add(4, "female", 2); add(5, "male", 3); add(6, "male", 4); add(7, "female", 6); add(8, "female", 5);
  add(9, "female", 7);
  const g = kinGraph(people, relationships), m = new Map(people.map((p) => [p.id, p]));
  const t = (a, b, l = "id") => kinTerm(kinPath(g, a, b), m.get(b), l, { people: m });
  assert.deepEqual([t(6, 5), t(5, 6), t(7, 5), t(5, 7), t(6, 8), t(6, 5, "en"), t(5, 7, "en")],
    ["sepupu ibu", "anak sepupu", "sepupu nenek", "cucu sepupu", "sepupu dua kali", "mother's cousin", "cousin's granddaughter"]);
  assert.equal(kinAnswer(kinPath(g, 9, 1), "P1", "id", { people: m }), "P1 adalah leluhur Anda (5 generasi di atas Anda).");
  assert.equal(kinAnswer(kinPath(g, 9, 5), "P5", "id", { people: m }), "P5 dan Anda sama-sama keturunan P1.");
  assert.deepEqual(Object.keys(KIN_WORDS.id), Object.keys(KIN_WORDS.en));
});
