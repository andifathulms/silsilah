// DECISIONS §8.3, §8.4, §11.4, §11.5, §12.4 and §12.12. The first four tests are the §12.4 cases of
// docs/redesign/reference/kit/tools/fit.test.mjs on the same scene; the rest run on the engine fixtures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutSegments, segmentPath, findCrossings, drawRuns, strokeWidth, jalurIds, markPath, jalurPaths, lineChips, chipWidth, chipBox, linesUnder, foldPills, pillStems, pillBox, linesToBars, BAR_H } from "./tree-lines.ts";
import { computeTreeLayout, GEOMETRY_FULL, GEOMETRY_COMPACT } from "./tree-layout.ts";
import { familyGraph, defaultRoot, lineageSet, foldGraph, hiddenFor, foldFamilies, withStandIns, splitStandIns } from "./lineage.ts";
import { andaTabRect } from "./card-fit.ts";
import { treeWords } from "./tree-words.ts";
import { scenarios, rahman, rahmanRedacted } from "./test-fixtures/scenarios.mjs";
import { bigFamily } from "./test-fixtures/fam.mjs";

// two families crossing: family "a" (first in engine order) has a horizontal bar, family "b" a stem through it
const crossScene = () => [
  { id: "b:a", kind: "descent", group: "a", x1: 50, y1: 100, x2: 250, y2: 100 },
  { id: "d:a1", kind: "descent", group: "a", x1: 50, y1: 100, x2: 50, y2: 180 },
  { id: "s:b", kind: "descent", group: "b", x1: 150, y1: 40, x2: 150, y2: 160 },
  { id: "c:b", kind: "couple", group: "b", x1: 120, y1: 40, x2: 180, y2: 40 },
];

test("§12.4: crossings between families are found; the later family carries the casing; own junctions never count", () => {
  const c = findCrossings(crossScene(), ["a", "b"]);
  assert.deepEqual(c.map((x) => [x.late, x.early, x.x, x.y, x.kind]), [["s:b", "b:a", 150, 100, "cross"]]);
  assert.equal(findCrossings(crossScene(), ["b", "a"])[0].late, "b:a");
  assert.deepEqual(findCrossings(crossScene().map((s) => ({ ...s, group: "x" }))), []);
  const t = findCrossings([{ id: "p", group: "a", x1: 0, y1: 0, x2: 100, y2: 0 }, { id: "q", group: "b", x1: 50, y1: 0, x2: 50, y2: 60 }], ["a", "b"]);
  assert.deepEqual(t.map((x) => x.kind), ["touch"]);
});

test("§12.4 static: each family drawn as one group, its casings (canvas, width + 4) right before its own strokes", () => {
  const segs = crossScene();
  const runs = drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"]));
  assert.deepEqual(runs.map((r) => r.role), ["line", "line", "casing", "line", "line"]);
  assert.equal(runs.at(-1).key, "c:b", 'the "=" is drawn last in its family');
  assert.equal(strokeWidth(runs[2].seg) + 4, 6, "the casing is the stroke + 4");
  const plain = segs.map((s) => (s.id === "s:b" ? { ...s, x1: 300, x2: 300 } : s));
  assert.ok(!drawRuns(plain, ["a", "b"], findCrossings(plain, ["a", "b"])).some((r) => r.role === "casing"));
});

test("§12.4 + §11.5: the path stays whole where a later family crosses it (a path patch on top)", () => {
  const segs = crossScene();
  segs[0].onPath = true;
  const runs = drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"]));
  assert.deepEqual(runs.slice(-2).map((r) => [r.role, r.key]), [["patch-casing", "casing:patch:b:a@s:b"], ["patch", "patch:b:a@s:b"]]);
  assert.deepEqual([runs.at(-1).at, runs.at(-1).dir, runs.at(-1).half, strokeWidth(runs.at(-1).seg)], [[150, 100], [1, 0], 5, 3]);
  assert.deepEqual([runs.at(-1).toStart, runs.at(-1).toEnd], [100, 100], "world px from the crossing to the piece's ends");
  const near = segs.map((s) => (s.id === "s:b" ? { ...s, x1: 53, x2: 53 } : s.id === "c:b" ? { ...s, x1: 23, x2: 83 } : s));
  const clip = drawRuns(near, ["a", "b"], findCrossings(near, ["a", "b"])).at(-1);
  assert.deepEqual([clip.role, clip.toStart, clip.toEnd], ["patch", 3, 197], "a patch never runs past its piece (the kit's patchSeg clip)");
  segs[2].onPath = true;
  assert.ok(!drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"])).some((r) => r.role.startsWith("patch")));
});

test("§12.4 live data: casings keyed \"casing:<key>\" right before the line they case", () => {
  const segs = crossScene();
  const runs = drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"]));
  assert.deepEqual(runs.map((r) => r.key), ["b:a", "d:a1", "casing:s:b", "s:b", "c:b"]);
  assert.equal(runs[2].seg, runs[3].seg, "the casing is the same segment, so it moves with it");
});

const W = treeWords("id");
const idOf = (f, n) => f.people.find((p) => p.name === n).id;
const pk = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`);
const lay = (f, opts) => computeTreeLayout(f.people, f.rels, opts);

test("§8.3 Rahman for members: \"=\" couples, the divorced pair's gap on Nadia's side, Fajar's ring, every drop reaching its card", () => {
  const f = rahman();
  const L = lay(f, { geometry: GEOMETRY_FULL });
  const { segments, groups } = layoutSegments(L, { privateMarks: true });
  const seg = (id) => segments.find((s) => s.id === id);
  const [bapak, siti, ahmad, nadia, rina, fajar] = ["H. Bapak Rahman", "Hj. Ibu Siti", "Ahmad Rahman", "Nadia", "Rina", "Fajar"].map((n) => idOf(f, n));
  assert.equal(seg(`couple:${pk(bapak, siti)}`).kind, "couple");
  assert.equal(seg(`couple:${pk(ahmad, rina)}`).kind, "couple");
  const div = seg(`couple:${pk(ahmad, nadia)}`);
  assert.deepEqual([div.kind, div.exSide], ["coupleDivorced", "left"]);
  assert.ok(segmentPath(div).ticks && segmentPath(div).d.split("M").length === 3, "a 10 px gap with two ticks");
  const ring = segments.find((s) => s.kind === "adoptedDrop");
  assert.ok(ring.id.endsWith(`:${fajar}`) && ring.ring[1] === L.families.find((x) => x.children.includes(fajar)).barY + 6);
  for (const s of segments) assert.ok(groups.includes(s.group), s.id);
  assert.deepEqual(groups.filter((g) => g.startsWith("family:")), L.families.map((x) => `family:${x.key}`));
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  for (const s of segments.filter((x) => x.id.startsWith("drop:"))) {
    const end = s.points ? s.points.at(-1) : [s.x2, s.y2];
    const child = byId.get(Number(s.id.split(":").at(-1)));
    assert.deepEqual(end, [child.x + 92, child.y], s.id);
  }
  assert.deepEqual(findCrossings(segments, groups), [], "Rahman draws without crossings");
});

test("§11.13 Rahman on a public link: Ahmad and Nadia as a co-parent bracket, no members' marks", () => {
  const { f, ranks } = rahmanRedacted();
  const L = lay(f, { geometry: GEOMETRY_COMPACT, ranks });
  const { segments } = layoutSegments(L, { privateMarks: false });
  const u = segments.find((s) => s.id === `union:${pk(idOf(f, "Ahmad Rahman"), idOf(f, "Nadia"))}`);
  assert.equal(u.kind, "coupleCoparent");
  assert.equal(u.points.length, 4, "stub, join, stub");
  assert.deepEqual([...new Set(segments.map((s) => s.kind))].sort(), ["couple", "coupleCoparent", "descent"]);
});

test("§12.4 crossings on the fixtures: only between families, always with the later family as `late`", () => {
  let total = 0;
  for (const sc of scenarios.filter((s) => !s.big)) {
    const L = computeTreeLayout(sc.build().people, sc.build().rels, { geometry: GEOMETRY_FULL });
    const { segments, groups } = layoutSegments(L, { privateMarks: true });
    const order = new Map(groups.map((g, i) => [g, i]));
    for (const c of findCrossings(segments, groups)) {
      total++;
      assert.ok(c.earlyGroup !== c.lateGroup && order.get(c.earlyGroup) < order.get(c.lateGroup), `${sc.id}: ${c.early} / ${c.late}`);
    }
  }
  assert.ok(total > 0, "some fixtures cross (hub brackets, n09)");
});

test("§11.5 Jalur: from the centred person to the selected one, else the selected person's ancestor line", () => {
  const f = rahman();
  const [bapak, ahmad, budi, hana] = ["H. Bapak Rahman", "Ahmad Rahman", "Budi", "Hana"].map((n) => idOf(f, n));
  assert.deepEqual(jalurIds(f.rels, bapak, hana), [bapak, ahmad, budi, hana]);
  assert.deepEqual(jalurIds(f.rels, hana, hana), [hana, budi, ahmad, bapak]);
  assert.deepEqual(jalurIds(f.rels, null, hana), [hana, budi, ahmad, bapak]);
  assert.deepEqual(jalurIds(f.rels, bapak, null), []);
  const L = lay(f, { geometry: GEOMETRY_FULL });
  const { segments } = layoutSegments(L, { privateMarks: true });
  const on = markPath(segments, L, [bapak, ahmad, budi, hana]).filter((s) => s.onPath).map((s) => s.id);
  const fam = (c) => L.families.find((x) => x.children.includes(c)).key;
  for (const id of [`couple:${pk(bapak, idOf(f, "Hj. Ibu Siti"))}`, `stem:${fam(ahmad)}`, `drop:${fam(ahmad)}:${ahmad}`, `couple:${pk(ahmad, idOf(f, "Nadia"))}`, `stem:${fam(budi)}`, `drop:${fam(budi)}:${budi}`, `couple:${pk(budi, idOf(f, "Gita"))}`, `drop:${fam(hana)}:${hana}`])
    assert.ok(on.includes(id), id);
  for (const id of on) assert.ok(!id.includes(`:${idOf(f, "Citra")}`) && !id.includes(`:${idOf(f, "Dewi Rahman, S.Pd.")}`), `${id} is off the path`);
  assert.equal(jalurPaths(L, [bapak, ahmad, budi, hana]).length, on.length);
  // a secondary parent is a chip, never a line: the Jalur goes through the parents a child is drawn under
  const sf = scenarios.find((s) => s.id === "secondary").build();
  const SL = lay(sf, { geometry: GEOMETRY_FULL });
  const ss = layoutSegments(SL, { privateMarks: true }).segments;
  const ids = jalurIds(sf.rels, idOf(sf, "Darmo"), idOf(sf, "Budi"), sf.people);
  assert.deepEqual(ids.map((x) => sf.people.find((p) => p.id === x).name), ["Darmo", "Bu Dewi", "Budi"]);
  for (let i = 1; i < ids.length; i++) assert.ok(markPath(ss, SL, [ids[i - 1], ids[i]]).some((s) => s.onPath), `the step ${ids[i - 1]} to ${ids[i]} is drawn`);
  assert.deepEqual(jalurIds(sf.rels, null, idOf(sf, "Budi"), sf.people), [idOf(sf, "Budi"), idOf(sf, "Bu Dewi"), idOf(sf, "Darmo")]);
});

test("§8.3 / §8.4 chips on Rahman: members see ke-n, cerai, hingga and angkat; a public link sees hingga only", () => {
  const f = rahman();
  const people = new Map(f.people.map((p) => [p.id, p]));
  const L = lay(f, { geometry: GEOMETRY_FULL });
  const { segments } = layoutSegments(L, { privateMarks: true });
  const chips = lineChips(L, segments, { relationships: f.rels, people, words: W, privateMarks: true });
  assert.deepEqual(chips.map((c) => c.text).sort(), ["angkat", "hingga 2015", "ke-1 · cerai 2001", "ke-2"]);
  const an = chips.find((c) => c.text.startsWith("ke-1"));
  const fam = L.families.find((x) => x.parents.includes(idOf(f, "Nadia")));
  const ahmadNode = L.nodes.find((n) => n.id === idOf(f, "Ahmad Rahman"));
  assert.deepEqual([an.x, an.y, an.anchor], [fam.stemX, ahmadNode.y + 76 + 4, "centre"]);
  assert.equal(an.w, chipWidth("ke-1 · cerai 2001"));
  const ang = chips.find((c) => c.text === "angkat");
  const fajar = L.nodes.find((n) => n.id === idOf(f, "Fajar"));
  const fajarFam = L.families.find((x) => x.children.includes(fajar.id));
  assert.deepEqual([ang.x, ang.anchor, ang.y], [fajar.x + 92, "centre", fajarFam.barY + 14], "on the drop, under the ring");
  assert.ok(ang.y + 24 <= fajar.y, "never into the child's card");
  const { f: pf, ranks } = rahmanRedacted();
  const PL = lay(pf, { geometry: GEOMETRY_COMPACT, ranks });
  const ps = layoutSegments(PL, { privateMarks: false }).segments;
  assert.deepEqual(lineChips(PL, ps, { relationships: pf.rels, people: new Map(pf.people.map((p) => [p.id, p])), words: W, privateMarks: false }).map((c) => c.text), ["hingga 2015"]);
});

/** Fold `folded` in the view `set` as TreeView does (DECISIONS §12.13, §12.14): lib/lineage.ts foldGraph on the view,
 * hiddenFor, foldFamilies, withStandIns and splitStandIns; then the line model, the chips, the pills (placeFoldPills,
 * through foldPills) and the pills' stems. */
function foldScene(f, set, folded, { geometry, ranks, privateMarks = true } = {}) {
  const sub = (ids) => [f.people.filter((p) => ids.has(p.id)), f.rels.filter((r) => ids.has(r.person_a) && ids.has(r.person_b))];
  const fg = foldGraph(familyGraph(...sub(set)));
  const collapsed = new Set(folded);
  const hidden = hiddenFor(collapsed, fg);
  const shown = new Set([...set].filter((x) => !hidden.has(x)));
  const families = foldFamilies(collapsed, hidden, shown, fg);
  const [people, rels] = sub(shown);
  const { layout: L, stems } = splitStandIns(computeTreeLayout(...withStandIns(people, rels, families), { geometry, ranks }), families);
  const { segments, groups } = layoutSegments(L, { privateMarks });
  const chips = lineChips(L, segments, { relationships: rels, people: new Map(people.map((p) => [p.id, p])), words: W, privateMarks });
  const pills = foldPills(L, families, stems, chips, W);
  return { hidden, shown, families, L, stems, segments: [...segments, ...pillStems(pills)], groups: [...groups, ...pills.map((p) => p.key)], chips, pills };
}

test("§8.4 + §12.13 fold pills: one per folded family, on its own stem, 12 px below the pair or the co-parent join, 8 px below the couple's chip", () => {
  for (const [label, f, ranks] of [["member", rahman(), undefined], ["public", rahmanRedacted().f, rahmanRedacted().ranks]]) {
    const all = new Set(f.people.map((p) => p.id));
    const ahmad = idOf(f, "Ahmad Rahman");
    const s = foldScene(f, all, [ahmad], { geometry: GEOMETRY_FULL, ranks, privateMarks: label === "member" });
    assert.deepEqual(s.pills.map((p) => p.count), [2, 2], `${label}: "2 anak" under each of Ahmad's two families`);
    assert.ok(!s.L.nodes.some((n) => s.families.some((fam) => fam.standIn === n.id)), `${label}: no stand-in card`);
    for (const p of s.pills) {
      assert.equal(p.person, ahmad, `${label}: the pill opens Ahmad's fold`);
      const [a, b] = p.parents.map((id) => s.L.nodes.find((n) => n.id === id));
      assert.ok(p.x > Math.min(a.x, b.x) + 184 - 0.5 && p.x < Math.max(a.x, b.x) + 0.5, `${label}: ${p.key} between its pair`);
      const st = s.stems.get(p.key.slice("fold:".length));
      assert.equal(p.x, st.x, `${label}: ${p.key} on its family's stem`);
      const chip = s.chips.find((c) => c.key.startsWith("chip:couple:") && p.parents.every((x) => c.people.includes(x)));
      assert.equal(p.y - 16, chip ? chip.y + 24 + 8 : Math.max(a.y + 76, st.y) + 12, `${label}: ${p.key} top`);
      const stem = s.segments.find((x) => x.id === `stem:${p.key}`);
      assert.deepEqual([stem.x1, stem.y1, stem.x2, stem.y2], [p.x, st.y, p.x, p.y - 16], `${label}: the stem reaches the pill`);
    }
    assert.equal(s.pills.filter((p) => s.chips.some((c) => c.key.startsWith("chip:couple:") && p.parents.every((x) => c.people.includes(x)))).length, label === "member" ? 2 : 0);
  }
});

test("§12.14 a pending child is never folded: it stays drawn under its parents, and their pill on the family's stem counts the folded children only", () => {
  const f = scenarios.find((x) => x.id === "04-polygamy-4-wives").build();
  const [umar, khadijah] = ["Haji Umar", "Khadijah"].map((n) => idOf(f, n));
  const sorted = (...ids) => [...ids].sort((a, b) => a - b);
  // Kirana, proposed as the child of Haji Umar and Khadijah (a bracketed marriage): a ghost as lib/proposals.ts
  // buildGhosts makes it (negative ids, `_pending` = the change request's id)
  f.people.push({ id: -1001, tree: 1, name: "Kirana", gender: "female", birth_date: null, death_date: null, is_living: true, photo: null, notes: "", is_archived: false, created_at: "", _pending: 7 });
  for (const [i, p] of [umar, khadijah].entries()) f.rels.push({ id: -1002 - i, tree: 1, type: "parent_child", person_a: p, person_b: -1001, start_date: null, end_date: null, is_biological: true, _pending: 7 });
  const all = new Set(f.people.map((p) => p.id));
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const s = foldScene(f, all, [umar], { geometry });
    assert.ok(!s.hidden.has(-1001), "Kirana is never folded");
    const fam = s.L.families.find((q) => q.children.includes(-1001));
    assert.deepEqual([sorted(...fam.parents), fam.children], [sorted(umar, khadijah), [-1001]], "Kirana stays drawn under the pair; the stand-in is not drawn");
    const key = sorted(umar, khadijah).join(":");
    const pill = s.pills.find((p) => p.key === `fold:${key}`);
    assert.deepEqual([pill.count, pill.folded, pill.x, pill.stemY], [2, 2, fam.stemX, fam.stemY], '"2 anak" (Kamal, Kartini, never Kirana) on the bracket\'s stem');
    const mine = new Set(s.segments.filter((x) => x.group === `family:${fam.key}`).map((x) => x.id));
    for (const p of s.pills) {
      const own = p.parents.length === 2 ? [`couple:${pk(...p.parents)}`, `union:${pk(...p.parents)}`] : [];
      const hits = linesUnder(pillBox(p), s.segments, p.key).filter((id) => !own.includes(id) && !(p === pill && mine.has(id)));
      assert.deepEqual(hits, [], `${p.key}: no line that is not its own`);
    }
  }
});

test("§12.14 fold pills never collide: folding W1 in r11, her bracketed family's pill follows its own line into the stand-in's empty slot", () => {
  const f = scenarios.find((x) => x.id === "r11-bracket-wife-single-child").build();
  const all = new Set(f.people.map((p) => p.id));
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const s = foldScene(f, all, [idOf(f, "W1")], { geometry });
    const order = (p) => s.stems.get(p.key.slice("fold:".length)).order;
    const [first, later] = [...s.pills].sort((a, b) => order(a) - order(b));
    assert.equal(s.pills.length, 2, "her own child's family and her bracketed marriage's: stems 40 px apart");
    assert.equal(first.path.length, 2, "the first pill (engine order) on its own stem");
    const slot = s.stems.get(later.key.slice("fold:".length)).slot;
    assert.equal(later.path.length, 4, "the later pill follows its family's line: stem, bar, drop");
    assert.ok(later.x === slot.x + slot.w / 2 && later.y - 16 >= slot.y - 0.01 && later.y + 16 <= slot.y + slot.h + 0.01, "inside the stand-in's slot");
    assert.deepEqual(s.segments.filter((x) => x.group === later.key).map((x) => x.id), [`stem:${later.key}`, `stem:${later.key}:1`, `stem:${later.key}:2`]);
  }
});

test("§12.13 drawn with the pills' stems, every card that had a line keeps one after any single fold (every fixture's line)", () => {
  const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ["wide600", bigFamily(600, 7, 7)]];
  const lined = (s) => new Set(s.segments.flatMap((x) => x.people));
  let n = 0;
  for (const [id, f] of fixtures) {
    const g = familyGraph(f.people, f.rels);
    const root = defaultRoot(g);
    if (root == null) continue;
    const set = lineageSet(g, root);
    const before = lined(foldScene(f, set, [], { geometry: GEOMETRY_COMPACT }));
    for (const p of set) {
      if (!(g.children.get(p) ?? []).some((c) => set.has(c))) continue;
      n++;
      const s = foldScene(f, set, [p], { geometry: GEOMETRY_COMPACT });
      assert.ok(s.shown.has(p), `${id}: folded ${p} stays`);
      const now = lined(s);
      for (const x of s.shown) if (before.has(x)) assert.ok(now.has(x), `${id}: fold ${p}: ${x} keeps a line`);
    }
  }
  assert.ok(n > 800, `${n} folds`);
});

test("§12.3 no chip, \"Anda\" tab or fold pill covers a line that is not its own; no pill on a pill or a card (every fixture, FULL and COMPACT, members)", (t) => {
  const meets = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const found = [];
  let items = 0;
  for (const sc of scenarios.filter((s) => !s.big)) {
    const f = sc.build();
    const g = familyGraph(f.people, f.rels);
    const all = new Set(f.people.map((p) => p.id));
    for (const [preset, geometry] of [["full", GEOMETRY_FULL], ["compact", GEOMETRY_COMPACT]]) {
      const open = foldScene(f, all, [], { geometry });
      for (const c of open.chips) {
        items++;
        for (const hit of linesUnder(chipBox(c), open.segments, c.group)) found.push(`${sc.id} ${preset}: chip "${c.text}" over ${hit}`);
      }
      const tab = andaTabRect(preset);
      for (const n of open.L.nodes) {
        items++;
        for (const hit of linesUnder([n.x + tab.x, n.y + tab.y, n.x + tab.x + tab.w, n.y + tab.y + tab.h], open.segments)) found.push(`${sc.id} ${preset}: tab of ${n.id} over ${hit}`);
      }
      for (const p of all) {
        if (!(g.children.get(p) ?? []).length) continue;
        const s = foldScene(f, all, [p], { geometry });
        const G = s.L.geometry;
        const cards = s.L.nodes.map((n) => [n.x, n.y, n.x + G.nodeW, n.y + G.nodeH]);
        s.pills.forEach((pill, i) => {
          items++;
          const own = pill.parents.length === 2 ? [`couple:${pk(...pill.parents)}`, `union:${pk(...pill.parents)}`] : [];
          for (const hit of linesUnder(pillBox(pill), s.segments, pill.key)) if (!own.includes(hit)) found.push(`${sc.id} ${preset}: fold ${p}: pill ${pill.key} over ${hit}`);
          for (const other of s.pills.slice(0, i)) if (meets(pillBox(pill), pillBox(other))) found.push(`${sc.id} ${preset}: fold ${p}: pill ${pill.key} on pill ${other.key}`);
          if (cards.some((c) => meets(pillBox(pill), c))) found.push(`${sc.id} ${preset}: fold ${p}: pill ${pill.key} on a card`);
        });
      }
    }
  }
  t.diagnostic(`${items} chips, tabs and pills checked`);
  assert.ok(items > 5000, `${items} items checked`);
  assert.deepEqual(found, []);
});

test("a fork at the end of the bar: the bar reaches the fork point, no rounded gap", async () => {
  const { Fam } = await import("./test-fixtures/fam.mjs");
  const { twinSets } = await import("./family-rules.ts");
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const f = new Fam();
    const h = f.p("Agus", "male", { born: "1975-01-01" });
    const w = f.p("Maya", "female", { born: "1978-01-01" });
    f.marry(h, w);
    const twins = ["Rama", "Shinta"].map((n) => f.kid([h, w], n, n === "Rama" ? "male" : "female", { born: "2002-03-10" }));
    f.kid([h, w], "Bima", "male", { born: "2009-12-01" });
    f.kid([h, w], "Cahaya", "female", { born: "2012-02-10" });
    const layout = computeTreeLayout(f.people, f.rels, { geometry });
    const { segments } = layoutSegments(layout, { privateMarks: true, twins: twinSets(f.people, f.rels) });
    const fork = segments.find((s) => s.kind === "twinFork" && s.people.includes(twins[0]));
    const bars = segments.filter((s) => s.id.startsWith("bar:"));
    const ends = bars.flatMap((s) => [s.x1, s.x2]);
    assert.ok(ends.some((x) => Math.abs(x - fork.x1) < 0.5), "a bar piece ends at the fork point");
    assert.ok(Math.min(...ends) >= fork.x1 - 0.5, "the bar starts at the fork point");
  }
});

test("Ikhtisar lines reach the bars: no line ends on the edge of a card that is not drawn", () => {
  for (const [name, geometry] of [["full", GEOMETRY_FULL], ["compact", GEOMETRY_COMPACT]]) {
    const f = rahman();
    const layout = computeTreeLayout(f.people, f.rels, { geometry });
    const before = layoutSegments(layout, { privateMarks: true }).segments;
    const after = linesToBars(before, layout);
    const gap = (geometry.nodeH - BAR_H) / 2;
    const drops = before.filter((q) => q.id.startsWith("drop:"));
    assert.ok(drops.length > 0, name);
    for (const d of drops) {
      const lastY = (q) => (q.points ? q.points[q.points.length - 1][1] : q.y2);
      const to = after.find((q) => q.id === d.id);
      assert.equal(lastY(to), lastY(d) + gap, `${name} ${d.id}`);
    }
    for (const q of before.filter((q) => q.id.startsWith("bar:"))) assert.deepEqual(after.find((r) => r.id === q.id), q);
  }
});
