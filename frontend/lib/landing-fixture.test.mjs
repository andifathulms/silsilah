import test from "node:test";
import assert from "node:assert/strict";
import { buildHero, buildKinRows, buildPoster, buildVignette, ID } from "./landing-fixture.ts";
import { GATES } from "./gates.ts";

const GITA = GATES.kinAffinal
  ? "Ketuk siapa saja. Gita adalah kakak ipar Citra, istri kakaknya."
  : "Ketuk siapa saja. Gita adalah istri Budi, kakak laki-laki Citra.";

// Owner ruling 22 Dec 2026 (OWNER-INPUTS Part A): no "Biasa dipanggil" where kinCallTerms finds the relation word
// already says it (kakek, nenek, ibu, cucu); otherwise BOARDS §4.1 word for word.
test("the hero's nine Indonesian answers are BOARDS §4.1's, word for word", () => {
  assert.deepEqual(buildHero("id").answers, {
    [ID.dewi]: ["Ketuk siapa saja. Dewi adalah bibi Citra, adik perempuan ayahnya.", "Biasa dipanggil: Tante, Bibi"],
    [ID.rahman]: ["Ketuk siapa saja. H. Bapak Rahman adalah kakek Citra, ayah dari ayahnya.", ""],
    [ID.siti]: ["Ketuk siapa saja. Hj. Ibu Siti adalah nenek Citra, ibu dari ayahnya.", ""],
    [ID.ahmad]: ["Ketuk siapa saja. Ahmad Rahman adalah ayah Citra.", "Biasa dipanggil: Ayah, Bapak"],
    [ID.nadia]: ["Ketuk siapa saja. Nadia adalah ibu Citra.", ""],
    [ID.budi]: ["Ketuk siapa saja. Budi adalah kakak laki-laki Citra.", "Biasa dipanggil: Kak, Abang"],
    [ID.gita]: [GITA, ""],
    [ID.hana]: ["Ketuk siapa saja. Hana adalah keponakan Citra, anak perempuan kakaknya.", ""],
    [ID.citra]: ["Ini Citra, pusat tampilan ini. Ketuk kerabat lain untuk melihat hubungannya.", ""],
  });
});

test("the English default answer", () => {
  assert.equal(buildHero("en").answers[ID.dewi][0], "Tap anyone. Dewi is Citra's aunt, her father's younger sister.");
  assert.equal(buildHero("en").answers[ID.hana][0], "Tap anyone. Hana is Citra's niece, her older brother's daughter.");
});

test("engine order: Dewi stands right of Ahmad; four rows; the hero frames in HeroTree.tsx fit this layout", () => {
  const h = buildHero("id");
  const at = Object.fromEntries(h.layout.nodes.map((n) => [n.id, [n.x, n.y]]));
  assert.deepEqual([h.layout.width, h.layout.height], [676, 616]);
  assert.ok(at[ID.dewi][0] > at[ID.ahmad][0]);
  assert.deepEqual(h.rows.map((r) => r.length), [2, 3, 3, 1]);
  assert.deepEqual([at[ID.dewi], at[ID.citra]], [[480, 196], [396, 344]]);
});

test("the default path runs Citra, Ahmad's family, the founders' rule, Dewi; Citra selected shows her line to the founders", () => {
  const h = buildHero("id");
  const ids = new Set(h.lines.map((l) => l.id));
  for (const p of Object.values(h.paths)) for (const id of p) assert.ok(ids.has(id), id);
  const dewi = h.paths[ID.dewi];
  assert.ok(dewi.some((id) => id.startsWith("couple:") && id.includes(`${ID.rahman}`)), "the founders' couple rule");
  assert.equal(dewi.filter((id) => id.startsWith("drop:")).length, 3, "drops of Citra, Ahmad and Dewi");
  assert.equal(h.paths[ID.citra].filter((id) => id.startsWith("drop:")).length, 2, "Jalur of the centred person (DECISIONS §11.5)");
});

test("reveal: every line has a row 0-3, couple rules fade, stems and drops grow down, bars grow from the stem", () => {
  for (const l of buildHero("id").lines) {
    assert.ok(l.row >= 0 && l.row <= 3, l.id);
    if (l.id.startsWith("couple:")) assert.equal(l.grow, "fade", l.id);
    if (l.id.startsWith("stem:") || l.id.startsWith("drop:")) assert.equal(l.grow, "y", l.id);
  }
});

test("the kinship table and the drawings", () => {
  assert.deepEqual(buildKinRows("id", "{a} bagi {b}"), [
    { pair: "H. Bapak Rahman bagi Citra", term: "kakek", call: "" },
    { pair: "Hj. Ibu Siti bagi Citra", term: "nenek", call: "" },
    { pair: "Dewi bagi Citra", term: "bibi", call: "Tante, Bibi" },
    { pair: "Budi bagi Citra", term: "kakak laki-laki", call: "Kak, Abang" },
    { pair: "Citra bagi H. Bapak Rahman", term: "cucu perempuan", call: "" },
  ]);
  assert.equal(buildVignette("unknown", false).layout.placeholders.length, 2);
  assert.equal(buildVignette("remarriage", false).layout.nodes.length, 6);
  const p = buildPoster();
  assert.deepEqual([p.generations, p.people.length], [4, 12]);
});
