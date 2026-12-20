// Twins and asuh on the canvas: the rules (lib/family-rules.ts) and what the engine and the lines make of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Fam } from "./test-fixtures/fam.mjs";
import { computeTreeLayout, GEOMETRY_COMPACT, GEOMETRY_FULL } from "./tree-layout.ts";
import { drawnParents, familyGraph } from "./lineage.ts";
import { chipBox, layoutSegments, lineChips, markPath } from "./tree-lines.ts";
import { treeWords } from "./tree-words.ts";
import { bornTogether, numberWithTwins, raisedLinks, twinGroupFor, twinSets, twinTokens } from "./family-rules.ts";

const words = treeWords("id");
const person = (f, name) => f.people.find((p) => p.name === name);
const raise = (f, parent, child) => {
  f.link(parent, child, false);
  f.rels[f.rels.length - 1].nonbio_kind = "raised";
};
const parents = (f) => {
  const [a, b] = [f.p("Bagus", "male", { born: "1964-01-01" }), f.p("Ratna", "female", { born: "1966-01-01" })];
  f.marry(a, b);
  return [a, b];
};
const draw = (f, { geometry = GEOMETRY_FULL, privateMarks = true, asuh = true, kembar = true } = {}) => {
  const layout = computeTreeLayout(f.people, f.rels, { geometry });
  const { segments } = layoutSegments(layout, { privateMarks, raised: asuh ? raisedLinks(f.rels) : undefined, twins: kembar ? twinSets(f.people, f.rels) : undefined });
  const chips = lineChips(layout, segments, { relationships: f.rels, people: new Map(f.people.map((p) => [p.id, p])), words, privateMarks });
  return { layout, segments, chips, drop: (id) => segments.find((s) => s.id.startsWith("drop:") && s.id.endsWith(`:${id}`)) };
};

test("a raised child stays under the birth parents; alone, under whoever raised them", () => {
  const f = new Fam();
  const [ba, ra] = parents(f);
  const dewi = f.p("Bu Dewi", "female", { born: "1963-01-01" });
  const rudi = f.kid([ba, ra], "Rudi", "male", { born: "2001-01-01" });
  raise(f, dewi, rudi);
  const wati = f.kid([], "Wati", "female", { born: "1990-01-01" });
  raise(f, dewi, wati);
  assert.deepEqual(drawnParents(familyGraph(f.people, f.rels), rudi), [ba, ra]);
  assert.deepEqual(drawnParents(familyGraph(f.people, f.rels), wati), [dewi]);
  const d = draw(f);
  assert.ok(d.layout.families.some((x) => x.parents.join() === [ba, ra].join() && x.children.includes(rudi)));
  assert.equal(d.drop(rudi).kind, "descent");
  assert.equal(d.drop(wati).kind, "raisedDrop");
  assert.equal(d.segments.find((s) => s.id.startsWith("stem:") && s.people[0] === dewi)?.kind ?? "raisedDrop", "raisedDrop");
  assert.deepEqual(d.chips.map((c) => c.text), ["asuh"]);
  const seen = draw(f, { privateMarks: false });
  assert.equal(seen.drop(wati).kind, "descent");
  assert.deepEqual(seen.chips, []);
});

test("twins: the same group or the same exact day, and the same birth parents", () => {
  const f = new Fam();
  const ps = parents(f);
  const a = f.kid(ps, "Rama", "male", { born: "2002-03-10" });
  const b = f.kid(ps, "Shinta", "female", { born: "2002-03-10" });
  const c = f.kid(ps, "Aqil", "male", { order: 3 });
  const d = f.kid(ps, "Aqsa", "male", { order: 4 });
  const e = f.kid(ps, "Bima", "male", { order: 4 });
  f.kid([ps[0]], "Cahaya", "female", { born: "2002-03-10" });
  for (const id of [c, d]) f.people.find((p) => p.id === id).twin_group = 3;
  assert.deepEqual(twinSets(f.people, f.rels), [[a, b], [c, d]]);
  assert.equal(bornTogether(person(f, "Aqsa"), person(f, "Bima")), false); // one birth order is not a birthday
  assert.equal(bornTogether({ birth_date: "2002-01-01", birth_date_precision: "year" }, { birth_date: "2002-01-01", birth_date_precision: "year" }), false);
  assert.equal(e > 0, true);
});

test("the group number to store", () => {
  const p = (id, birth_order, twin_group = null) => ({ id, birth_order, twin_group });
  const kids = [p(1, 1), p(2, 2), p(3, 3), p(4, null), p(5, null), p(6, null, 4)];
  assert.equal(twinGroupFor([kids[1], kids[2]], kids), 2);
  assert.equal(twinGroupFor([kids[3], kids[4]], kids), 5);
  assert.equal(twinGroupFor([p(7, 4), p(8, 5)], kids), 5); // 4 belongs to another set
});

test("Urutan lahir with twins", () => {
  const p = (id, birth_order = null, x = {}) => ({ id, birth_order, twin_group: null, birth_date: null, ...x });
  const kids = [p(1, 1), p(2, 2), p(3, 3), p(4, 4)];
  assert.deepEqual([...twinTokens(kids)], []);
  const marked = new Map([[2, 2], [3, 2]]);
  assert.deepEqual(numberWithTwins(kids, marked), [{ id: 2, birth_order: 2, twin_group: 2 }, { id: 3, birth_order: 2, twin_group: 2 }]);
  const twins = [p(1, 1), p(2, 2, { twin_group: 2 }), p(3, 2, { twin_group: 2 }), p(4, 4)];
  assert.deepEqual([...twinTokens(twins)], [[2, 2], [3, 2]]);
  assert.deepEqual(numberWithTwins(twins, twinTokens(twins)), []); // nothing touched, nothing saved
  assert.deepEqual(numberWithTwins(twins, new Map()), [{ id: 2, birth_order: 2, twin_group: null }, { id: 3, birth_order: 3, twin_group: null }]);
  const dated = [p(1, 1), p(2, 2, { birth_date: "2002-03-10" }), p(3, 2, { birth_date: "2002-03-10" })];
  assert.deepEqual(numberWithTwins(dated, twinTokens(dated)), []);
  const two = numberWithTwins(kids, new Map([[1, 1], [2, 1], [3, 3], [4, 3]]));
  assert.deepEqual(two.map((x) => [x.id, x.birth_order, x.twin_group]), [[1, 1, 1], [2, 1, 1], [3, 3, 3], [4, 3, 3]]);
});

for (const [name, geometry] of [["full", GEOMETRY_FULL], ["compact", GEOMETRY_COMPACT]])
  test(`the fork: one point on the bar, one line to each twin, one "kembar" (${name})`, () => {
    const f = new Fam();
    const ps = parents(f);
    const first = f.kid(ps, "Sulung", "female", { born: "1999-01-01" });
    const twins = ["Aqila", "Aqil", "Aqsa"].map((n) => f.kid(ps, n, "male", { born: "2005-07-21" }));
    const { layout, segments, chips, drop } = draw(f, { geometry });
    const forks = twins.map(drop);
    assert.deepEqual(forks.map((s) => s.kind), ["twinFork", "twinFork", "twinFork"]);
    assert.equal(new Set(forks.map((s) => s.x1)).size, 1);
    const centre = (id) => layout.nodes.find((n) => n.id === id).x + geometry.nodeW / 2;
    forks.forEach((s, i) => assert.equal(s.x2, centre(twins[i])));
    assert.equal(forks[0].x1, (Math.min(...twins.map(centre)) + Math.max(...twins.map(centre))) / 2);
    const bars = segments.filter((s) => s.id.startsWith("bar:"));
    assert.ok(Math.max(...bars.map((s) => s.x2)) <= forks[0].x1 + 0.5); // the bar ends at the fork, not over the last twin
    assert.equal(drop(first).kind, "descent");
    const own = chips.filter((c) => c.text === "kembar");
    assert.equal(own.length, 1);
    const [l, t, r, b] = chipBox(own[0]);
    assert.ok(layout.nodes.every((n) => r <= n.x || l >= n.x + geometry.nodeW || b <= n.y || t >= n.y + geometry.nodeH), "the chip touches no card");
    const lit = markPath(segments, layout, [ps[0], twins[2]]).filter((s) => s.onPath);
    assert.ok(lit.some((s) => s.id === forks[2].id) && !lit.some((s) => s.id === forks[0].id));
    const all = draw(f, { geometry, kembar: false });
    assert.ok(all.segments.every((s) => s.kind !== "twinFork") && all.chips.every((c) => c.text !== "kembar"));
  });

test("twins marked by twin_group stand side by side", () => {
  const f = new Fam();
  const ps = parents(f);
  const [a, , c] = ["Satu", "Dua", "Tiga"].map((n) => f.kid(ps, n, "male"));
  for (const id of [a, c]) f.people.find((p) => p.id === id).twin_group = 1;
  const { layout } = draw(f);
  const row = layout.nodes.filter((n) => ![...ps].includes(n.id)).sort((x, y) => x.x - y.x).map((n) => n.id);
  assert.equal(Math.abs(row.indexOf(a) - row.indexOf(c)), 1);
});
