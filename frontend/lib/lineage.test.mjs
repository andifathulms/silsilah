// Garis keturunan (lib/lineage.ts) after DECISIONS §12.11: the line includes co-parents; §12.12: folding follows
// drawn families (foldPartners); §12.13: a fold belongs to a family (its parents stay where they are, joined through a
// stand-in child: foldGraph, hiddenFor, foldFamilies, withStandIns, splitStandIns), and no line draws an island
// (ancestors only through drawn parents); §12.14: folding hides every descendant (the fold above holds an in-law's
// children with the hidden line), Keturunan includes co-parents (descendantSet), pending children are never folded or
// counted, the automatic folding is deterministic and earns its place (autoFold), fold pills never collide
// (placeFoldPills: the later family's pill moves down its own stem; the kit's pill checks over every single fold) and
// the default line starts from a founder by birth (defaultRoot).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Fam, bigFamily, rng } from "./test-fixtures/fam.mjs";
import { scenarios, rahman, rahmanRedacted } from "./test-fixtures/scenarios.mjs";
import { computeTreeLayout, GEOMETRY_FULL, GEOMETRY_COMPACT } from "./tree-layout.ts";
import { pillSize, chipObstacles, treeViewPipeline } from "./test-fixtures/lib.mjs";

const LIN = await import("./lineage.ts");
const { familyGraph, defaultRoot, lineageSet, foldedFamilies, rootFor } = LIN;

const idOf = (f, name) => {
  const p = f.people.find((x) => x.name === name);
  if (!p) throw new Error(`no ${name}`);
  return p.id;
};
const names = (f, ids) => [...ids].map((id) => f.people.find((p) => p.id === id).name).sort();
const lineOf = (f) => {
  const g = familyGraph(f.people, f.rels);
  const root = defaultRoot(g);
  return { g, root, set: lineageSet(g, root) };
};
/** The engine on the line subset, as TreeView lays out Garis keturunan (no folds). */
const layLine = (f, set, opts = {}) =>
  computeTreeLayout(f.people.filter((p) => set.has(p.id)), f.rels.filter((r) => set.has(r.person_a) && set.has(r.person_b)), opts);
/** The family a child hangs from in a layout: its parents' ids, sorted. */
const hangsFrom = (L, child) => {
  const fam = L.families.find((x) => x.children.includes(child));
  return fam ? [...fam.parents].sort((a, b) => a - b) : null;
};
const sorted = (...ids) => [...ids].sort((a, b) => a - b);
const scenario = (id) => scenarios.find((s) => s.id === id).build();

// Pembaca view of the Rahman payload: as the public one (rahmanRedacted: R1, R2, R4), but R6 keeps the
// viewer's own spouse and parent edges (DECISIONS §11.13). For the line only R2 matters: Ahmad–Nadia (both
// living, divorced) is omitted unless the viewer is one of them.
function rahmanPembaca(viewerName) {
  const { f, ranks } = rahmanRedacted();
  const full = rahman();
  const viewer = idOf(full, viewerName);
  const an = full.rels.find((r) => r.type === "spouse" && [r.person_a, r.person_b].includes(idOf(full, "Ahmad Rahman")) && [r.person_a, r.person_b].includes(idOf(full, "Nadia")));
  if ([an.person_a, an.person_b].includes(viewer)) {
    f.rels.push({ ...an });
    ranks.coparents = [];
    ranks.marriageRank[an.id] = { [an.person_a]: 1, [an.person_b]: 1 };
  }
  return { f, ranks, viewer };
}

test("§12.11 unmarried co-parents stand in the line beside their partner", () => {
  for (const [id, a, b, kids] of [
    ["07-unmarried-parents", "Rudi", "Maya", ["Kevin"]],
    ["coparents", "Rudi", "Lia", ["Anak Rudi-Lia", "Anak kedua"]],
    ["07b-coparents-in-main-line", "Dodi", "Mira", ["Raka", "Rani"]],
    ["r05-unmarried-then-married-others", "Andi", "Bella", ["Kiki"]],
  ]) {
    const f = scenario(id);
    const { set } = lineOf(f);
    assert.ok(set.has(idOf(f, b)), `${id}: ${b} (co-parent of ${a}) is in the line`);
    for (const geometry of [undefined, GEOMETRY_FULL, GEOMETRY_COMPACT]) {
      const L = layLine(f, set, geometry ? { geometry } : {});
      for (const k of kids) assert.deepEqual(hangsFrom(L, idOf(f, k)), sorted(idOf(f, a), idOf(f, b)), `${id}: ${k} hangs from ${a} and ${b}`);
      assert.ok((L.unions ?? []).some((u) => sorted(u.a, u.b).join() === sorted(idOf(f, a), idOf(f, b)).join()), `${id}: drawn as co-parents (no "=")`);
    }
  }
  // r05: Bella has two partners; the main line stays the founders' (the root is chosen on spouses only)
  const r05 = scenario("r05-unmarried-then-married-others");
  assert.equal(lineOf(r05).root, idOf(r05, "Darmo"));
  assert.ok(!lineOf(r05).set.has(idOf(r05, "Dodi")), "r05: Bella's husband Dodi is not Andi's line");
});

test("§12.11 the in-law of a redacted view (R2 co-parent link) stays in the line: Nadia", () => {
  const { f, ranks } = rahmanRedacted();
  const { set } = lineOf(f);
  const [ahmad, nadia, budi, citra] = ["Ahmad Rahman", "Nadia", "Budi", "Citra"].map((n) => idOf(f, n));
  assert.ok(set.has(nadia));
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const L = layLine(f, set, { geometry, ranks });
    for (const c of [budi, citra]) assert.deepEqual(hangsFrom(L, c), sorted(ahmad, nadia));
    assert.ok((L.unions ?? []).some((u) => sorted(u.a, u.b).join() === sorted(ahmad, nadia).join()), "Ahmad + Nadia as co-parents");
    assert.ok(!L.couples.some((c) => sorted(c.a, c.b).join() === sorted(ahmad, nadia).join()), "no marriage line");
    // ranks still order the union in its place: Nadia left of Ahmad, Rina right (§11.13 test)
    const x = (id) => L.nodes.find((n) => n.id === id).x;
    assert.ok(x(nadia) < x(ahmad) && x(ahmad) < x(idOf(f, "Rina")));
  }
});

test("§12.11 Rahman under member, Pembaca and public: the same line, Budi and Citra under Ahmad and Nadia", () => {
  const full = rahman();
  const everyone = names(full, full.people.map((p) => p.id));
  const views = [
    ["member", { f: full, ranks: undefined }],
    ["pembaca Citra", rahmanPembaca("Citra")],
    ["pembaca Nadia (R6: her own marriage kept)", rahmanPembaca("Nadia")],
    ["public", rahmanRedacted()],
  ];
  for (const [label, { f, ranks }] of views) {
    const { root, set } = lineOf(f);
    assert.equal(root, idOf(f, "H. Bapak Rahman"), `${label}: root`);
    assert.deepEqual(names(f, set), everyone, `${label}: everyone is in the line`);
    const L = layLine(f, set, { geometry: GEOMETRY_COMPACT, ranks });
    for (const c of ["Budi", "Citra"]) assert.deepEqual(hangsFrom(L, idOf(f, c)), sorted(idOf(f, "Ahmad Rahman"), idOf(f, "Nadia")), `${label}: ${c}`);
    assert.deepEqual(hangsFrom(L, idOf(f, "Hana")), sorted(idOf(f, "Budi"), idOf(f, "Gita")), `${label}: Hana`);
    assert.equal(foldedFamilies(familyGraph(f.people, f.rels), set).unconnected, 0, `${label}: nobody left over`);
  }
});

test("§12.11 partners' own parents and siblings stay out, and so do parents a child is not drawn under", () => {
  const f = new Fam();
  const [ayah, ibu] = [f.p("Ayah", "male", { born: "1930-01-01", died: "1990-01-01" }), f.p("Ibu", "female", { born: "1932-01-01", died: "1995-01-01" })];
  f.marry(ayah, ibu, { start: "1955-01-01" });
  const anak = f.kid([ayah, ibu], "Anak", "male", { born: "1960-01-01" });
  // a wife with her own parents and a sister
  const [pakS, buS] = [f.p("Pak Sari", "male", { born: "1935-01-01" }), f.p("Bu Sari", "female", { born: "1937-01-01" })];
  f.marry(pakS, buS);
  const sari = f.kid([pakS, buS], "Sari", "female", { born: "1962-01-01" });
  const adikSari = f.kid([pakS, buS], "Adik Sari", "female", { born: "1965-01-01" });
  f.marry(anak, sari, { start: "1985-01-01" });
  f.kid([anak, sari], "Cucu", "female", { born: "1987-01-01" });
  f.kid([anak, sari], "Cucu 2", "male", { born: "1989-01-01" });
  // an unmarried co-parent with her own parents and a brother
  const [pakM, buM] = [f.p("Pak Mawar", "male", { born: "1936-01-01" }), f.p("Bu Mawar", "female", { born: "1938-01-01" })];
  f.marry(pakM, buM);
  const mawar = f.kid([pakM, buM], "Mawar", "female", { born: "1963-01-01" });
  const kakakMawar = f.kid([pakM, buM], "Kakak Mawar", "male", { born: "1960-06-01" });
  const bayu = f.kid([anak, mawar], "Bayu", "male", { born: "1982-01-01" });
  // Mawar's husband (not Anak's partner) and their child stay out too
  const suamiMawar = f.p("Suami Mawar", "male", { born: "1961-01-01" });
  f.marry(mawar, suamiMawar, { start: "1990-01-01" });
  const anakMawar = f.kid([mawar, suamiMawar], "Anak Mawar", "female", { born: "1991-01-01" });
  // a child adopted by Anak and Sari: the birth parents are a chip, not cards in the line
  const [lahirA, lahirB] = [f.p("Ayah kandung", "male", { born: "1958-01-01" }), f.p("Ibu kandung", "female", { born: "1959-01-01" })];
  const angkat = f.kid([lahirA, lahirB], "Anak angkat", "male", { born: "1990-01-01" });
  f.link(anak, angkat, false);
  f.link(sari, angkat, false);
  const { g, root, set } = lineOf(f);
  assert.equal(root, ayah);
  assert.deepEqual(names(f, set), ["Anak", "Anak angkat", "Ayah", "Bayu", "Cucu", "Cucu 2", "Ibu", "Mawar", "Sari"]);
  for (const out of [pakS, buS, adikSari, pakM, buM, kakakMawar, suamiMawar, anakMawar, lahirA, lahirB]) assert.ok(!set.has(out));
  const L = layLine(f, set, { geometry: GEOMETRY_FULL });
  assert.deepEqual(hangsFrom(L, bayu), sorted(anak, mawar));
  assert.deepEqual(hangsFrom(L, angkat), sorted(anak, sari));
  // each partner's own family is folded away behind them ("Lihat keluarga …" badge counts)
  const { counts } = foldedFamilies(g, set);
  assert.equal(counts.get(sari), 3); // Pak Sari, Bu Sari, Adik Sari
  assert.equal(counts.get(mawar), 5); // Pak Mawar, Bu Mawar, Kakak Mawar, Suami Mawar, Anak Mawar
  assert.equal(counts.get(bayu) ?? 0, 0);
  assert.equal(counts.get(angkat), 2); // the birth parents
});

test("§12.11 a birth parent beside adoptive ones is not pulled into the line (21-two-fathers)", () => {
  const f = scenario("21-two-fathers");
  const { set } = lineOf(f);
  assert.ok(set.has(idOf(f, "Nur")) && set.has(idOf(f, "Raka")));
  assert.ok(!set.has(idOf(f, "Ayah kandung")));
});

test("drawnParents follows the engine's rule P for every child of every harness fixture", () => {
  assert.equal(typeof LIN.drawnParents, "function", "lineage.ts exports drawnParents");
  let n = 0;
  for (const sc of [...scenarios.map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ["big-600-11", bigFamily(600, 11, 7)]]) {
    const [id, f] = sc;
    const g = familyGraph(f.people, f.rels);
    const L = computeTreeLayout(f.people, f.rels, {});
    for (const fam of L.families)
      for (const c of [...fam.children, ...(fam.crossChildren ?? []), ...(fam.refs ?? []).map((r) => r.id)]) {
        n++;
        assert.deepEqual(LIN.drawnParents(g, c), [...fam.parents].sort((a, b) => a - b), `${id}: child ${c}`);
      }
  }
  assert.ok(n > 1500, `${n} children checked`);
});

test("every fixture's line: no card without a line, no child under one parent when its partner is known", () => {
  const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ["wide600", bigFamily(600, 7, 7)], ["big-600-11", bigFamily(600, 11, 7)]];
  for (const [id, f] of fixtures) {
    const { g, root, set } = lineOf(f);
    if (root == null) continue;
    const L = layLine(f, set);
    const linked = new Set([root]);
    for (const fam of L.families) for (const x of [...fam.parents, ...fam.children, ...(fam.crossChildren ?? [])]) linked.add(x);
    for (const c of L.couples) linked.add(c.a).add(c.b);
    for (const u of L.unions ?? []) linked.add(u.a).add(u.b);
    for (const x of set) assert.ok(linked.has(x), `${id}: ${x} has a line`);
    // a child drawn under one parent although its drawn pair has two and the line parent is one of them
    for (const fam of L.families)
      if (fam.parents.length === 1)
        for (const c of fam.children) {
          const pair = LIN.drawnParents(g, c);
          assert.ok(pair.length < 2 || !pair.includes(fam.parents[0]), `${id}: child ${c} hangs from ${fam.parents[0]} alone`);
        }
  }
});

test("wide600: spouses' parents and siblings in the tree stay out of the line", () => {
  const f = bigFamily(600, 7, 7);
  const { g, root, set } = lineOf(f);
  const spouses = new Set([root, ...(g.spouses.get(root) ?? [])]);
  const walk = (start, next) => { const s = new Set(start); const st = [...start]; while (st.length) for (const n of next(st.pop())) if (!s.has(n)) { s.add(n); st.push(n); } return s; };
  const core = new Set([...walk([...spouses], (x) => g.parents.get(x) ?? []), ...walk([...spouses], (x) => g.children.get(x) ?? [])]);
  let checked = 0;
  for (const x of set) {
    if (core.has(x)) continue; // an in-law
    for (const p of g.parents.get(x) ?? []) {
      checked++;
      assert.ok(!set.has(p), `in-law ${x}: parent ${p} stays out`);
      for (const sib of g.children.get(p) ?? []) if (sib !== x && !core.has(sib)) assert.ok(!set.has(sib), `in-law ${x}: sibling ${sib} stays out`);
    }
  }
  assert.ok(checked > 20, `${checked} in-law parents checked`);
});

// DECISIONS §12.12, §12.13: folding as TreeView does it (lib/lineage.ts foldGraph on the view, hiddenFor, foldFamilies,
// withStandIns, splitStandIns), with TreeView's pill position (one pill per folded family, at the end of its stem).
const PRESETS = [["legacy", undefined], ["full", GEOMETRY_FULL], ["compact", GEOMETRY_COMPACT]];
const sub = (f, set) => [f.people.filter((p) => set.has(p.id)), f.rels.filter((r) => set.has(r.person_a) && set.has(r.person_b))];
/**
 * The view as TreeView draws it with `folds` (person names or ids) folded: Garis keturunan of the main line, Semua, or
 * Keturunan of `active`. Pills as TreeView places them (lib/lineage.ts placeFoldPills with TreeView's pill size and
 * chips; a lineage.ts without placeFoldPills gets verify-r4's rule: 12 px below the cards or the bracket, never moved).
 */
function foldView(f, foldNames, { geometry, ranks, view = "garis", active = null } = {}) {
  const g = familyGraph(f.people, f.rels);
  const V =
    view === "garis" ? lineageSet(g, defaultRoot(g))
    : view === "keturunan" ? (LIN.descendantSet ? LIN.descendantSet(g, active) : oldKeturunan(f, active))
    : new Set(f.people.map((p) => p.id));
  const fg = LIN.foldGraph(familyGraph(...sub(f, V)));
  fg.pending ??= new Set(); // a lineage.ts before §12.14 knows no pending children
  const collapsed = new Set(foldNames.map((n) => (typeof n === "number" ? n : idOf(f, n))));
  const hidden = LIN.hiddenFor(collapsed, fg);
  const shown = new Set([...V].filter((x) => !hidden.has(x)));
  const families = LIN.foldFamilies(collapsed, hidden, shown, fg);
  const opts = { ...(geometry ? { geometry } : {}), ...(ranks ? { ranks } : {}) };
  const raw = computeTreeLayout(...LIN.withStandIns(...sub(f, shown), families), opts);
  const { layout: L, stems } = LIN.splitStandIns(raw, families);
  const W = L.geometry?.nodeW ?? 184, H = L.geometry?.nodeH ?? 64;
  const chips = chipObstacles(L);
  const placed = LIN.placeFoldPills
    ? LIN.placeFoldPills(L, families, stems, pillSize, chips)
    : families.map((fam) => {
        const ns = fam.parents.map((p) => L.nodes.find((n) => n.id === p));
        const stem = stems.get(fam.key);
        const c = ns.length === 2 ? L.couples.find((q) => fam.parents.includes(q.a) && fam.parents.includes(q.b)) : undefined;
        const base = c?.route ? c.route.y : ns[0].y + H;
        const chip = !!c && (Object.keys(c.marriageNo ?? {}).length > 0 || c.rujuk !== undefined);
        const y = chip ? base + 30 : base + 12;
        return { key: fam.key, x: stem?.x, y, stemY: stem?.y ?? y, path: [[stem?.x, stem?.y ?? y], [stem?.x, y]], ...pillSize(fam) };
      });
  const byKey = new Map(families.map((fam) => [fam.key, fam]));
  const pills = placed.map((p) => ({ ...byKey.get(p.key), ...p, kids: byKey.get(p.key).kids }));
  return { V, fg, collapsed, hidden, shown, families, raw, L, stems, pills, chips, W, H };
}
/** Keturunan before §12.14 (TreeView): descendants and their spouses only. */
function oldKeturunan(f, active) {
  const kids = new Map(), sp = new Map();
  const add = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
  for (const r of f.rels) if (r.type === "parent_child") add(kids, r.person_a, r.person_b); else { add(sp, r.person_a, r.person_b); add(sp, r.person_b, r.person_a); }
  const set = new Set([active]), st = [active];
  while (st.length) for (const c of kids.get(st.pop()) ?? []) if (!set.has(c)) { set.add(c); st.push(c); }
  for (const id of [...set]) for (const s2 of sp.get(id) ?? []) set.add(s2);
  return set;
}
const rowOf = (L, id) => L.nodes.find((n) => n.id === id)?.row;
const rowOrder = (L, id) => L.nodes.filter((n) => n.row === rowOf(L, id)).sort((a, b) => a.x - b.x).map((n) => n.id);
const joined = (L, a, b) => [...L.couples, ...(L.unions ?? [])].some((u) => sorted(u.a, u.b).join() === sorted(a, b).join());
/** Everyone below `ids` through the parents each child is drawn under (rule P): what folding them must hide. */
function drawnDescendants(fg, ids) {
  const kids = new Map();
  for (const [c, ps] of fg.drawn) for (const p of ps) (kids.get(p) ?? kids.set(p, []).get(p)).push(c);
  const seen = new Set(), st = [...ids];
  while (st.length) for (const c of kids.get(st.pop()) ?? []) if (!seen.has(c)) { seen.add(c); st.push(c); }
  return seen;
}
/** Every drawn line as a segment with its union's key and half its stroke (TreeView's drawing), pill lines included. */
function drawnLines(L, W, pills = []) {
  const out = [];
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  const key = (ids) => sorted(...ids).join(":");
  const route = (k, r, half) => out.push({ k, r: [r.x1, r.top, r.x1, r.y], half }, { k, r: [Math.min(r.x1, r.x2), r.y, Math.max(r.x1, r.x2), r.y], half }, { k, r: [r.x2, r.y, r.x2, r.top], half });
  for (const fam of L.families) {
    const k = key(fam.parents);
    out.push({ k, r: [fam.stemX, fam.stemY, fam.stemX, fam.barY], half: 1 });
    if (fam.barHi - fam.barLo > 0.5) out.push({ k, r: [fam.barLo, fam.barY, fam.barHi, fam.barY], half: 1 });
    for (const c of [...fam.children, ...(fam.crossChildren ?? [])]) { const n = byId.get(c); if (n) out.push({ k, r: [n.x + W / 2, fam.barY, n.x + W / 2, n.y], half: 1 }); }
    for (const q of fam.refs ?? []) out.push({ k, r: [q.x, fam.barY, q.x, q.y], half: 1 });
  }
  for (const c of L.couples) {
    const a = byId.get(c.a), b = byId.get(c.b);
    if (!a || !b) continue;
    if (c.route) route(key([c.a, c.b]), c.route, 2.5);
    else out.push({ k: key([c.a, c.b]), r: [Math.min(a.x, b.x) + W, a.y + (L.geometry?.nodeH ?? 64) / 2, Math.max(a.x, b.x), a.y + (L.geometry?.nodeH ?? 64) / 2], half: 2.5 });
  }
  for (const u of L.unions ?? []) if (u.route) route(key([u.a, u.b]), u.route, 1);
  for (const p of pills) for (let i = 1; i < (p.path ?? []).length; i++) out.push({ k: p.key, r: [...p.path[i - 1], ...p.path[i]], half: 1 });
  return out;
}
const boxHit = (a, b, tol = 0) => a[0] < b[2] - tol && b[0] < a[2] - tol && a[1] < b[3] - tol && b[1] < a[3] - tol;
/**
 * The kit's pill checks (kit/layout.mjs checkScene, DECISIONS §12.3, §12.14) in app form, on a `foldView`: a pill on a
 * line that is not its own family's (another family's stem, bar or drop, a couple line, bracket or co-parent join,
 * another pill's line), a pill on a pill, a card or a chip, a pill that is neither on its own stem nor at the end of its
 * family's own line in the stand-in's slot, a blocked pill.
 */
function pillIssues(r) {
  const out = [];
  const rect = (p) => [p.x - p.w / 2, p.y, p.x + p.w / 2, p.y + p.h];
  const segs = drawnLines(r.L, r.W, r.pills);
  const cards = [...r.L.nodes.map((n) => [n.x, n.y, n.x + r.W, n.y + r.H]), ...(r.L.refs ?? []).map((q) => [q.x, q.y, q.x + (q.w ?? r.W), q.y + (q.h ?? r.H)])];
  r.pills.forEach((p, i) => {
    const pr = rect(p);
    if (p.blocked) out.push(`pill-blocked ${p.key}`);
    for (const s of segs) {
      const [x1, y1, x2, y2] = s.r;
      if (s.k !== p.key && boxHit(pr, [Math.min(x1, x2) - s.half, Math.min(y1, y2) - s.half, Math.max(x1, x2) + s.half, Math.max(y1, y2) + s.half])) out.push(`pill-on-line ${p.key}/${s.k}`);
    }
    for (let j = i + 1; j < r.pills.length; j++) if (boxHit(pr, rect(r.pills[j]), 0.5)) out.push(`pill-on-pill ${p.key}/${r.pills[j].key}`);
    if (cards.some((c) => boxHit(pr, c, 0.5))) out.push(`pill-on-card ${p.key}`);
    for (const c of r.chips) if (boxHit(pr, [c.x1, c.y1, c.x2, c.y2], -2)) out.push(`chip-on-pill ${p.key}`);
    const st = r.stems.get(p.key);
    const path = p.path ?? [];
    const onStem = st && path.length === 2 && Math.abs(st.x - p.x) < 0.01;
    const inSlot = st?.slot && path.length === 4 && Math.abs(st.slot.x + st.slot.w / 2 - p.x) < 0.01 && p.y >= st.slot.y - 0.01 && p.y + p.h <= st.slot.y + st.slot.h + 0.01;
    const starts = st && path.length && Math.abs(path[0][0] - st.x) < 0.01 && Math.abs(path[0][1] - st.y) < 0.01;
    const ends = path.length && Math.abs(path[path.length - 1][0] - p.x) < 0.01 && Math.abs(path[path.length - 1][1] - p.y) < 0.01;
    if (!starts || !ends || !(onStem || inSlot)) out.push(`pill-off-stem ${p.key}`);
    else if (inSlot) out.push(`info-pill-in-slot ${p.key}`);
  });
  return out;
}
/** TreeView's automatic folding (`autoFolded`) with the lineage.ts under test; one without autoFold gets the loop it
 * had before §12.14 (verify-r4: candidates in the order people arrive, a whole generation at a time, no pruning). */
function tvAuto(people, rels, viewW, { geometry } = {}) {
  const lay = (pp, rr) => computeTreeLayout(pp, rr, geometry ? { geometry } : {});
  const g = familyGraph(people, rels);
  const root = defaultRoot(g);
  const V = root == null ? new Set(people.map((p) => p.id)) : lineageSet(g, root);
  const [vp, vr] = [people.filter((p) => V.has(p.id)), rels.filter((r) => V.has(r.person_a) && V.has(r.person_b))];
  const fg = LIN.foldGraph(familyGraph(vp, vr));
  const open = lay(vp, vr);
  const keep = new Set();
  for (const st = [root]; st.length; ) { const x = st.pop(); if (x == null || keep.has(x)) continue; keep.add(x); for (const q of g.parents.get(x) ?? []) st.push(q); }
  for (const id of [...keep]) for (const s of g.spouses.get(id) ?? []) keep.add(s);
  let fold = new Set();
  if (open.width > viewW * 1.5) {
    if (LIN.autoFold) fold = LIN.autoFold(vp, vr, fg, open, { keep, maxWidth: viewW * 1.5, layout: lay });
    else {
      const depth = new Map();
      const depthOf = (id, seen = new Set()) => { if (depth.has(id)) return depth.get(id); if (seen.has(id)) return 0; seen.add(id); const ps = (g.parents.get(id) ?? []).filter((x) => V.has(x)); const d = ps.length ? Math.max(...ps.map((x) => depthOf(x, seen) + 1)) : 0; depth.set(id, d); return d; };
      const cands = [];
      for (const id of vp.map((p) => p.id).sort((x, y) => Number(!(g.parents.get(x)?.length)) - Number(!(g.parents.get(y)?.length)))) {
        if (keep.has(id) || !(g.children.get(id) ?? []).some((c) => V.has(c)) || (fg.partners.get(id) ?? []).some((s) => cands.includes(s))) continue;
        cands.push(id);
      }
      for (const lv of [...new Set(cands.map((id) => depthOf(id)))].filter((lv) => lv >= 2).sort((a, b) => b - a)) {
        for (const id of cands) if (depthOf(id) === lv) fold.add(id);
        const hide = LIN.hiddenFor(fold, fg), shown = new Set([...V].filter((x) => !hide.has(x)));
        if (lay(...LIN.withStandIns(vp.filter((p) => shown.has(p.id)), vr.filter((r) => shown.has(r.person_a) && shown.has(r.person_b)), LIN.foldFamilies(fold, hide, shown, fg))).width <= viewW * 1.5) break;
      }
    }
  }
  const drawnWidth = (fold2) => {
    const hide = LIN.hiddenFor(fold2, fg), shown = new Set([...V].filter((x) => !hide.has(x)));
    return lay(...LIN.withStandIns(vp.filter((p) => shown.has(p.id)), vr.filter((r) => shown.has(r.person_a) && shown.has(r.person_b)), LIN.foldFamilies(fold2, hide, shown, fg))).width;
  };
  return { fold, open, fg, width: fold.size ? drawnWidth(fold) : open.width, drawnWidth };
}
/** Every shown person with a line in the open view keeps one (a folded family's stand-in counts: the pill's stem). */
function linesOf(L) {
  const s = new Set();
  for (const fam of L.families) if (fam.children.length || fam.refs?.length) for (const x of [...fam.parents, ...fam.children, ...(fam.crossChildren ?? [])]) s.add(x);
  for (const c of L.couples) s.add(c.a).add(c.b);
  for (const u of L.unions ?? []) s.add(u.a).add(u.b);
  return s;
}

test("§12.12 foldPartners: spouses and the other parent each child is drawn under, nobody else", () => {
  assert.equal(typeof LIN.foldPartners, "function", "lineage.ts exports foldPartners");
  for (const [label, f] of [["member", rahman()], ["public", rahmanRedacted().f]]) {
    const pa = LIN.foldPartners(familyGraph(f.people, f.rels));
    assert.deepEqual(names(f, pa.get(idOf(f, "Ahmad Rahman"))), ["Nadia", "Rina"], `${label}: Ahmad's partners`);
    assert.deepEqual(names(f, pa.get(idOf(f, "Nadia"))), ["Ahmad Rahman"], `${label}: Nadia's partners`);
  }
  const f07 = scenario("07-unmarried-parents");
  const p07 = LIN.foldPartners(familyGraph(f07.people, f07.rels));
  assert.deepEqual(names(f07, p07.get(idOf(f07, "Rudi"))), ["Lina", "Maya"]);
  const f21 = scenario("21-two-fathers");
  const p21 = LIN.foldPartners(familyGraph(f21.people, f21.rels));
  assert.ok(!(p21.get(idOf(f21, "Ayah kandung")) ?? []).length, "a birth parent beside adoptive ones folds with nobody");
});

test("§12.13 folding Nadia on the public link: she stays beside Ahmad, Budi and Citra fold, the pill under the pair", () => {
  const { f, ranks } = rahmanRedacted();
  const [ahmad, nadia, rina] = ["Ahmad Rahman", "Nadia", "Rina"].map((n) => idOf(f, n));
  for (const [label, geometry] of PRESETS) {
    const open = foldView(f, [], { geometry, ranks });
    const r = foldView(f, ["Nadia"], { geometry, ranks });
    assert.deepEqual(names(f, r.hidden), ["Budi", "Citra", "Gita", "Hana"], `${label}: hidden`);
    for (const id of [nadia, ahmad, rina]) assert.equal(rowOf(r.L, id), rowOf(open.L, id), `${label}: ${id} keeps its row`);
    const row = rowOrder(r.L, ahmad);
    assert.equal(row.indexOf(nadia) + 1, row.indexOf(ahmad), `${label}: Nadia stands beside Ahmad (left)`);
    assert.equal(row.indexOf(ahmad) + 1, row.indexOf(rina), `${label}: Rina on his right`);
    assert.ok(joined(r.L, ahmad, nadia), `${label}: the co-parent join stays`);
    assert.equal(r.pills.length, 1, `${label}: one pill`);
    const [p] = r.pills;
    assert.equal(p.kids.length, 2, `${label}: "2 anak"`);
    assert.equal(p.id, nadia, `${label}: the pill opens Nadia's fold`);
    assert.deepEqual(sorted(...p.parents), sorted(ahmad, nadia));
    const u = r.L.unions.find((x) => sorted(x.a, x.b).join() === sorted(ahmad, nadia).join());
    assert.ok(Math.abs(p.x - (u.route.x1 + u.route.x2) / 2) < 0.5, `${label}: the pill under the join's middle`);
    const nN = r.L.nodes.find((n) => n.id === nadia), nA = r.L.nodes.find((n) => n.id === ahmad);
    assert.ok(p.x > Math.min(nN.x, nA.x) + r.W && p.x < Math.max(nN.x, nA.x), `${label}: between the two cards`);
    assert.equal(p.y, u.route.y + 12, `${label}: top 12 px below the co-parent join (§12.14)`);
    assert.ok(!r.L.nodes.some((n) => n.id === p.standIn), "the stand-in is never drawn");
  }
});

test("§12.13 folding Ahmad hides Budi and Citra (and Eka, Fajar) and keeps Nadia and Rina where they are", () => {
  for (const [label, { f, ranks }] of [["public", rahmanRedacted()], ["member", { f: rahman() }]]) {
    const [ahmad, nadia, rina, dewi] = ["Ahmad Rahman", "Nadia", "Rina", "Dewi Rahman, S.Pd."].map((n) => idOf(f, n));
    for (const [preset, geometry] of PRESETS) {
      const open = foldView(f, [], { geometry, ranks });
      const r = foldView(f, ["Ahmad Rahman"], { geometry, ranks });
      assert.deepEqual(names(f, r.hidden), ["Budi", "Citra", "Eka", "Fajar", "Gita", "Hana"], `${label} ${preset}: hidden`);
      for (const id of [nadia, ahmad, rina, dewi]) assert.equal(rowOf(r.L, id), rowOf(open.L, id), `${label} ${preset}: keeps its row`);
      assert.deepEqual(rowOrder(r.L, ahmad), rowOrder(open.L, ahmad), `${label} ${preset}: the same order in the row`);
      assert.ok(joined(r.L, ahmad, nadia) && joined(r.L, ahmad, rina), `${label} ${preset}: both unions stay`);
      // a fold belongs to a family: one pill per family, each under its own pair
      const byPair = new Map(r.pills.map((p) => [sorted(...p.parents).join(), p]));
      assert.equal(r.pills.length, 2, `${label} ${preset}: two pills`);
      assert.deepEqual(names(f, byPair.get(sorted(ahmad, nadia).join()).kids), ["Budi", "Citra"]);
      assert.deepEqual(names(f, byPair.get(sorted(ahmad, rina).join()).kids), ["Eka", "Fajar"]);
      for (const p of r.pills) {
        assert.equal(p.id, ahmad);
        const [a, b] = p.parents.map((x) => r.L.nodes.find((n) => n.id === x));
        assert.ok(p.x > Math.min(a.x, b.x) + r.W - 0.5 && p.x < Math.max(a.x, b.x) + 0.5, `${label} ${preset}: pill between its pair`);
      }
    }
  }
});

test("§12.13 folding a founder hides the in-laws of the hidden line (also in-laws whose parents are outside the line)", () => {
  for (const [label, { f, ranks }] of [["public", rahmanRedacted()], ["member", { f: rahman() }]]) {
    const r = foldView(f, ["H. Bapak Rahman"], { ranks });
    assert.deepEqual(r.L.nodes.map((n) => n.person.name).sort(), ["H. Bapak Rahman", "Hj. Ibu Siti"], label);
    for (const inLaw of ["Nadia", "Rina", "Gita"]) assert.ok(r.hidden.has(idOf(f, inLaw)), `${label}: ${inLaw} folds with her partner`);
    assert.equal(r.pills.length, 1);
    assert.deepEqual(names(f, r.pills[0].kids), ["Ahmad Rahman", "Dewi Rahman, S.Pd."]);
  }
  // 18: G3 Istri's parents are in the tree but not in the line; folding G2 Putra hides her with G3 Putra (TreeView
  // runs the walk on the view, so she has no parents there and does not float up to the top row)
  const f18 = scenario("18-deep-lineage");
  const open = foldView(f18, []);
  const r = foldView(f18, ["G2 Putra"]);
  assert.ok(r.hidden.has(idOf(f18, "G3 Putra")) && r.hidden.has(idOf(f18, "G3 Istri")), "G3 Istri folds with G3 Putra");
  for (const n of r.L.nodes) assert.equal(n.row, rowOf(open.L, n.id), `${n.person.name} keeps its row`);
});

test("§12.13 07 and coparents: folding Rudi hides Kevin; the co-parent stays joined to him", () => {
  const f07 = scenario("07-unmarried-parents");
  const [rudi, maya, lina] = ["Rudi", "Maya", "Lina"].map((n) => idOf(f07, n));
  for (const [label, geometry] of PRESETS) {
    for (const view of ["garis", "semua"]) {
      const open = foldView(f07, [], { geometry, view });
      const r = foldView(f07, ["Rudi"], { geometry, view });
      assert.ok(r.hidden.has(idOf(f07, "Kevin")), `${label} ${view}: Kevin folds`);
      assert.deepEqual(r.L.nodes.map((n) => n.person.name).sort(), ["Darmo", "Lina", "Maya", "Rudi", "Sari", "Siti"], `${label} ${view}`);
      for (const id of [rudi, maya, lina]) assert.equal(rowOf(r.L, id), rowOf(open.L, id), `${label} ${view}: keeps its row`);
      assert.ok(joined(r.L, rudi, maya), `${label} ${view}: Rudi and Maya still joined`);
      assert.deepEqual(r.pills.map((p) => `${names(f07, p.parents)}:${p.kids.length}`).sort(), ["Lina,Rudi:2", "Maya,Rudi:1"]);
      const m = foldView(f07, ["Maya"], { geometry, view });
      assert.deepEqual(names(f07, m.hidden), ["Kevin"], `${label} ${view}: folding Maya folds Kevin only`);
      assert.ok(joined(m.L, rudi, maya));
    }
  }
  const fco = scenario("coparents");
  const r = foldView(fco, ["Rudi"]);
  assert.deepEqual(names(fco, r.hidden), ["Anak Rudi-Lia", "Anak kedua"]);
  assert.ok(joined(r.L, idOf(fco, "Rudi"), idOf(fco, "Lia")), "Lia stays joined to Rudi");
});

test("§12.13 a fold hides only the folded person's families: a partner's own child stays (08, 12, r11)", () => {
  // 08: Tika is Sari's child with an unknown father, drawn under Sari alone; folding Sari's husband Bowo folds
  // Umi and Vino only, and folding Sari folds both her families
  const f08 = scenario("08-single-parent");
  for (const view of ["garis", "semua"]) {
    const r = foldView(f08, ["Bowo"], { view });
    assert.deepEqual(names(f08, r.hidden), ["Umi", "Vino"], `08 ${view}: folding Bowo`);
    assert.deepEqual(r.pills.map((p) => names(f08, p.parents).join("+")), ["Bowo+Sari"], `08 ${view}: one pill, under Sari and Bowo`);
    const s = foldView(f08, ["Sari"], { view });
    assert.deepEqual(names(f08, s.hidden), ["Tika", "Umi", "Vino"], `08 ${view}: folding Sari`);
    assert.equal(s.pills.length, 2, `08 ${view}: two pills, one per family`);
  }
  // 12: Gita (anak tiri) hangs from Rina alone; folding her stepfather Ahmad folds Eka and Fani only
  const f12 = scenario("12-step-child");
  assert.deepEqual(names(f12, foldView(f12, ["Ahmad"], { view: "semua" }).hidden), ["Eka", "Fani"], "12: folding Ahmad");
  // r11: folding a wife never folds the husband's child with an unknown mother, and folding him keeps his wives' own
  const r11 = scenario("r11-bracket-wife-single-child");
  for (const w of ["W1", "W2", "W3"]) assert.ok(!foldView(r11, [w], { view: "semua" }).hidden.has(idOf(r11, "Hadi only (ibu tak diisi)")), `r11: folding ${w}`);
  const hadi = foldView(r11, ["Hadi"], { view: "semua" });
  for (const k of ["W1 only (ayah tak diisi)", "W3 only (ayah tak diisi)"]) assert.ok(!hadi.hidden.has(idOf(r11, k)), `r11: folding Hadi keeps ${k}`);
  assert.ok(hadi.hidden.has(idOf(r11, "Hadi only (ibu tak diisi)")), "r11: folding Hadi folds his own child");
});

test("§12.13 the harness port of TreeView's pipeline folds the same way (manual folds)", async () => {
  const { treeViewPipeline } = await import("./test-fixtures/lib.mjs");
  for (const [f, ranks, fold] of [[rahmanRedacted().f, rahmanRedacted().ranks, ["Nadia"]], [rahman(), undefined, ["Ahmad Rahman"]], [scenario("07-unmarried-parents"), undefined, ["Rudi"]]]) {
    const a = foldView(f, fold, { ranks, geometry: GEOMETRY_FULL });
    const b = treeViewPipeline(f.people, f.rels, { mode: "lineage", viewW: 0, folds: fold.map((n) => idOf(f, n)), ranks, geometry: GEOMETRY_FULL });
    assert.deepEqual([...b.hidden].sort(), [...a.hidden].sort());
    assert.deepEqual(b.L.nodes.map((n) => [n.id, n.x, n.y]), a.L.nodes.map((n) => [n.id, n.x, n.y]));
    assert.deepEqual(b.pills.map((p) => [p.key, p.x, p.y, p.children]), a.pills.map((p) => [p.key, p.x, p.y, p.kids.length]));
  }
});

// Fixtures for the sweeps: the harness fixtures, the redacted Rahman, big-600 (islands only) and 200 random trees
// (the second reviewer's generator, `gen2`, in harness/fam.mjs).
const { gen2 } = await import("./test-fixtures/fam.mjs");
const randomTrees = () => Array.from({ length: 200 }, (_, i) => [`gen2-${7001 + i}`, gen2(7001 + i, 20 + (((i + 1) * 53) % 131))]);

// DECISIONS §12.14 -----------------------------------------------------------------------------------------------------

test("§12.14 folding hides every descendant: 04, folding Haji Ismail hides Kamal and Kartini, Khadijah stays beside Salim, his pill holds them", () => {
  const f = scenario("04-polygamy-4-wives");
  const [ismail, rukmini, khadijah, salim, rahmat] = ["Haji Ismail", "Hajjah Rukmini", "Khadijah", "Salim (alm.)", "Rahmat"].map((n) => idOf(f, n));
  for (const [label, geometry] of PRESETS) {
    const open = foldView(f, [], { view: "semua", geometry });
    const r = foldView(f, ["Haji Ismail"], { view: "semua", geometry });
    assert.deepEqual(names(f, r.hidden), ["Abdul", "Aisyah", "Aminah", "Faisal", "Fatimah", "Haji Umar", "Halimah", "Kamal", "Kartini", "Zahra", "Zainab", "Zaki"], `${label}: every descendant folds, with the wives who have no other partner`);
    // Khadijah has another partner in view: she stays beside Salim, joined, Rahmat under them
    for (const id of [khadijah, salim, rahmat]) assert.ok(r.shown.has(id), `${label}: ${id} stays`);
    assert.ok(joined(r.L, khadijah, salim), `${label}: Khadijah and Salim stay joined`);
    const row = rowOrder(r.L, khadijah);
    assert.equal(Math.abs(row.indexOf(khadijah) - row.indexOf(salim)), 1, `${label}: Khadijah beside Salim`);
    assert.deepEqual(hangsFrom(r.L, rahmat), sorted(khadijah, salim), `${label}: Rahmat under Khadijah and Salim`);
    // the children she had with the hidden line are held by the fold above: one pill, the founders'
    assert.equal(r.pills.length, 1, `${label}: one pill`);
    const [p] = r.pills;
    assert.equal(p.id, ismail, `${label}: Haji Ismail's pill`);
    assert.deepEqual(sorted(...p.parents), sorted(ismail, rukmini));
    assert.deepEqual(names(f, p.kids), ["Haji Umar", "Halimah"]);
    assert.equal(p.folded, 9, `${label}: it counts the 9 descendants, Kamal and Kartini among them (not the wives)`);
    // a tap on it opens Haji Ismail's fold (TreeView toggleCollapse): Kamal and Kartini are back, everyone in place
    const tap = foldView(f, [...r.collapsed].filter((x) => x !== p.id), { view: "semua", geometry });
    assert.ok(tap.shown.has(idOf(f, "Kamal")) && tap.shown.has(idOf(f, "Kartini")), `${label}: the pill opens them`);
    assert.deepEqual(tap.L.nodes.map((n) => [n.id, n.x, n.y]), open.L.nodes.map((n) => [n.id, n.x, n.y]));
  }
  // folding Haji Umar folds his four families; every wife stays
  const u = foldView(f, ["Haji Umar"], { view: "semua" });
  assert.deepEqual(names(f, u.hidden), ["Abdul", "Aisyah", "Faisal", "Kamal", "Kartini", "Zahra", "Zaki"]);
  assert.equal(u.pills.length, 4);
});

test("§12.14 Keturunan takes co-parents as Garis keturunan does: Nadia beside Ahmad on the public link, 07's Maya", () => {
  const ket = (f, id) => (LIN.descendantSet ? LIN.descendantSet(familyGraph(f.people, f.rels), id) : oldKeturunan(f, id));
  const { f, ranks } = rahmanRedacted();
  const [ahmad, nadia, rina] = ["Ahmad Rahman", "Nadia", "Rina"].map((n) => idOf(f, n));
  const ahmadLine = ["Ahmad Rahman", "Budi", "Citra", "Eka", "Fajar", "Gita", "Hana", "Nadia", "Rina"];
  assert.deepEqual(names(f, ket(f, ahmad)), ahmadLine, "public: Ahmad's Keturunan keeps Nadia (a co-parent link there)");
  assert.equal(ket(f, idOf(f, "H. Bapak Rahman")).size, f.people.length, "public: the founder's Keturunan is everyone");
  for (const [label, geometry] of PRESETS) {
    const r = foldView(f, [], { view: "keturunan", active: ahmad, geometry, ranks });
    for (const c of ["Budi", "Citra"]) assert.deepEqual(hangsFrom(r.L, idOf(f, c)), sorted(ahmad, nadia), `${label}: ${c} under Ahmad and Nadia`);
    const row = rowOrder(r.L, ahmad);
    assert.equal(row.indexOf(nadia) + 1, row.indexOf(ahmad), `${label}: Nadia beside Ahmad`);
    assert.equal(row.indexOf(ahmad) + 1, row.indexOf(rina), `${label}: Rina on his right`);
    assert.ok(joined(r.L, ahmad, nadia), `${label}: joined as co-parents`);
  }
  const h = treeViewPipeline(f.people, f.rels, { mode: "descendants", active: ahmad, viewW: 0, ranks, geometry: GEOMETRY_FULL });
  assert.deepEqual(names(f, h.vp.map((p) => p.id)), ahmadLine, "the harness pipeline (TreeView's focus set) agrees");
  // members: the same people (Nadia a spouse there); his parents and his sister stay out
  const m = rahman();
  assert.deepEqual(names(m, ket(m, idOf(m, "Ahmad Rahman"))), ahmadLine);
  // 07: Kevin's mother Maya, never married to Rudi, stays in Rudi's and Darmo's Keturunan, Kevin under both
  const f07 = scenario("07-unmarried-parents");
  const [rudi, maya] = [idOf(f07, "Rudi"), idOf(f07, "Maya")];
  assert.deepEqual(names(f07, ket(f07, rudi)), ["Kevin", "Laras", "Lina", "Maya", "Mira", "Rudi"]);
  assert.ok(ket(f07, idOf(f07, "Darmo")).has(maya));
  assert.deepEqual(hangsFrom(foldView(f07, [], { view: "keturunan", active: rudi }).L, idOf(f07, "Kevin")), sorted(rudi, maya));
  // partners' own parents and siblings stay out, as in the line (§12.11)
  const x = new Fam();
  const [ayah, ibu] = [x.p("Ayah", "male", { born: "1930-01-01" }), x.p("Ibu", "female", { born: "1932-01-01" })];
  x.marry(ayah, ibu);
  const anak = x.kid([ayah, ibu], "Anak", "male", { born: "1960-01-01" });
  const [pakS, buS] = [x.p("Pak Sari", "male", { born: "1935-01-01" }), x.p("Bu Sari", "female", { born: "1937-01-01" })];
  x.marry(pakS, buS);
  const sari = x.kid([pakS, buS], "Sari", "female", { born: "1962-01-01" });
  x.kid([pakS, buS], "Adik Sari", "female", { born: "1965-01-01" });
  const mawar = x.p("Mawar", "female", { born: "1963-01-01" });
  x.kid([x.p("Pak Mawar", "male", { born: "1936-01-01" })], "Kakak Mawar", "male", { born: "1960-01-01" });
  x.link(idOf(x, "Pak Mawar"), mawar);
  x.marry(anak, sari);
  x.kid([anak, sari], "Cucu", "female", { born: "1987-01-01" });
  x.kid([anak, mawar], "Bayu", "male", { born: "1982-01-01" });
  assert.deepEqual(names(x, ket(x, anak)), ["Anak", "Bayu", "Cucu", "Mawar", "Sari"]);
  assert.deepEqual(names(x, ket(x, ayah)), ["Anak", "Ayah", "Bayu", "Cucu", "Ibu", "Mawar", "Sari"]);
});

test("§12.14 a pending child (§8.7) is never folded or counted", () => {
  // Rahman with a proposal adding Kirana as Citra's child: a ghost person and edge as lib/proposals.ts makes them
  // (negative id, `_pending` = the request id)
  const f = rahman();
  const tree = f.people[0].tree;
  const citra = idOf(f, "Citra");
  const kirana = -7001;
  f.people.push({ id: kirana, tree, name: "Kirana", gender: "female", birth_date: null, death_date: null, is_living: true, photo: null, notes: "", is_archived: false, created_at: "", _pending: 7 });
  f.rels.push({ id: -7002, tree, type: "parent_child", person_a: citra, person_b: kirana, start_date: null, end_date: null, is_biological: true, _pending: 7 });
  // Citra's only child is the pending one: folding her hides nobody and no pill counts Kirana
  for (const view of ["garis", "semua"]) {
    const r = foldView(f, ["Citra"], { view });
    assert.deepEqual(names(f, r.hidden), [], `${view}: Kirana is never folded`);
    assert.equal(r.pills.length, 0, `${view}: no "1 anak" for a pending child`);
  }
  // with a child of her own, folding Citra folds Raka only ("1 anak"); Kirana stays, drawn under her
  const raka = f.kid([citra], "Raka", "male", { born: "2016-01-01" });
  for (const [label, geometry] of PRESETS)
    for (const view of ["garis", "semua"]) {
      const r = foldView(f, ["Citra"], { view, geometry });
      assert.deepEqual(names(f, r.hidden), ["Raka"], `${label} ${view}: folding Citra folds Raka only`);
      assert.equal(r.pills.length, 1);
      assert.deepEqual(r.pills[0].kids, [raka], `${label} ${view}: "1 anak", Kirana not counted`);
      assert.equal(r.pills[0].folded, 1);
      assert.deepEqual(hangsFrom(r.L, kirana), [citra], `${label} ${view}: Kirana stays under Citra`);
      assert.ok(!r.L.nodes.some((n) => n.id === raka), `${label} ${view}: the stand-in is not drawn`);
      assert.deepEqual(pillIssues(r), [], `${label} ${view}: the pill is clear`);
    }
  // folding Ahmad folds Citra, so Kirana goes with her (no parent left in view), but no pill counts her
  const a = foldView(f, ["Ahmad Rahman"], { view: "garis" });
  assert.ok(a.hidden.has(kirana), "Kirana is hidden with Citra");
  const an = a.pills.find((p) => sorted(...p.parents).join() === sorted(idOf(f, "Ahmad Rahman"), idOf(f, "Nadia")).join());
  assert.deepEqual(names(f, an.kids), ["Budi", "Citra"]);
  assert.equal(an.folded, 4, "Budi, Citra, Hana and Raka; Kirana is not counted");
  // the automatic folding never picks a pending person, nor a family of pending children only
  if (LIN.autoFold) {
    const g = familyGraph(f.people, f.rels);
    const fg = LIN.foldGraph(g);
    const open = computeTreeLayout(f.people, f.rels);
    const fold = LIN.autoFold(f.people, f.rels, fg, open, { keep: [], maxWidth: 10, layout: (pp, rr) => computeTreeLayout(pp, rr) });
    assert.ok(!fold.has(kirana) && fg.pending.has(kirana));
  }
});

test("§12.14 automatic folding is deterministic: the same folds whatever order people arrive in (every fixture and 200 random trees, 1076 and 390 px)", (t) => {
  const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ...randomTrees()];
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const shuffle = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const key = (s) => [...s].sort((a, b) => a - b).join(",");
  const byName = (ps) => [...ps].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id));
  let views = 0, folded = 0, differ = 0;
  for (const [id, f] of fixtures)
    for (const viewW of [1076, 390]) {
      views++;
      const base = key(tvAuto(f.people, f.rels, viewW).fold);
      if (base) folded++;
      const orders = [[byName(f.people), f.rels], [[...f.people].reverse(), [...f.rels].reverse()], [shuffle(f.people), shuffle(f.rels)], [shuffle(f.people), shuffle(f.rels)]];
      if (orders.some(([ps, rs]) => key(tvAuto(ps, rs, viewW).fold) !== base)) { differ++; if (differ <= 5) t.diagnostic(`${id}@${viewW}: the folds depend on the input order`); }
    }
  t.diagnostic(`${views} views, ${folded} auto-folded, ${differ} depend on the order people arrive in`);
  assert.equal(differ, 0);
  assert.equal(views, 622);
});

test("§12.14 automatic folding earns its place: Rahman on a 390 px phone folds nothing; every fold made narrows the drawn tree", (t) => {
  const f = rahman();
  const r = tvAuto(f.people, f.rels, 390);
  assert.ok(r.open.width > 390 * 1.5, "the line is wider than 1.5 phone widths");
  assert.deepEqual([...r.fold], [], "folding Budi (Hana) would not make it narrower");
  let views = 0, folds = 0, useless = 0;
  for (const [id, fx] of [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ...randomTrees()])
    for (const viewW of [1076, 390]) {
      const a = tvAuto(fx.people, fx.rels, viewW);
      if (!a.fold.size) continue;
      views++;
      assert.ok(a.width < a.open.width - 0.5, `${id}@${viewW}: the folds make the tree narrower`);
      const hidden = LIN.hiddenFor(a.fold, a.fg);
      for (const x of a.fold) {
        if (hidden.has(x)) continue; // under another fold: it opens a generation at a time
        folds++;
        if (a.drawnWidth(new Set([...a.fold].filter((y) => y !== x))) <= a.width + 0.5) { useless++; if (useless <= 5) t.diagnostic(`${id}@${viewW}: folding ${x} gains nothing`); }
      }
    }
  t.diagnostic(`${views} auto-folded views, ${folds} visible folds, ${useless} that gain nothing`);
  assert.equal(useless, 0);
});

test("§12.14 fold pills never collide: the later family's pill moves down its own stem (04 compact, n09, r11, gen2-7111)", () => {
  // 04 COMPACT, folding Khadijah: her two families' stems are 90 px apart (Salim beside her, Haji Umar's bracket)
  const f04 = scenario("04-polygamy-4-wives");
  const k = foldView(f04, ["Khadijah"], { view: "semua", geometry: GEOMETRY_COMPACT });
  assert.equal(k.pills.length, 2);
  assert.deepEqual(pillIssues(k), [], "04 compact: no pill on a pill or a line");
  const [first, later] = [...k.pills].sort((a, b) => (k.stems.get(a.key)?.order ?? 0) - (k.stems.get(b.key)?.order ?? 0));
  assert.deepEqual(names(f04, first.parents), ["Khadijah", "Salim (alm.)"], "the earlier family in engine order");
  assert.deepEqual(names(f04, later.parents), ["Haji Umar", "Khadijah"]);
  assert.ok(Math.abs(first.x - later.x) < (first.w + later.w) / 2, "they would overlap side by side");
  assert.ok(later.y >= first.y + first.h + 4 - 0.01, "the later pill moved down its own stem, 4 px clear");
  assert.equal(later.path.length, 2, "on its own stem");
  // n09, folding Teguh (and Mira): the pill under his co-parent join with Mira clears the bracket of his marriage to
  // Lestari that runs under the join
  const n09 = scenario("n09-coparents-later-marry-each-other-then-others");
  for (const [label, geometry] of PRESETS)
    for (const view of ["semua", "garis"])
      for (const who of ["Teguh", "Mira"]) {
        const r = foldView(n09, [who], { view, geometry });
        assert.deepEqual(pillIssues(r), [], `n09 ${label} ${view} fold ${who}`);
        const p = r.pills.find((q) => names(n09, q.parents).join() === "Mira,Teguh");
        const u = r.L.unions.find((x) => sorted(x.a, x.b).join() === sorted(...p.parents).join());
        assert.ok(p.y >= u.route.y + 12 - 0.01, `n09 ${label} ${view}: 12 px or more below the join`);
      }
  // r11: folding W1 gives two pills 40 px apart (her own child, and Hadi's bracketed union with her)
  const r11 = scenario("r11-bracket-wife-single-child");
  for (const [label, geometry] of PRESETS)
    for (const who of ["W1", "Hadi"]) assert.deepEqual(pillIssues(foldView(r11, [who], { view: "semua", geometry })).filter((x) => !x.startsWith("info")), [], `r11 ${label} fold ${who}`);
  // gen2-7111: the engine places Q10g2 5,300 px from his parents even with nothing folded, and another family's drop
  // runs 24 px beside their stem: folding Q9g1, the pill follows the family's own line to the stand-in's empty slot
  const g = gen2(7111, 20 + ((111 * 53) % 131));
  const q = foldView(g, [9], { view: "semua" });
  assert.deepEqual(pillIssues(q), ["info-pill-in-slot 8:9"]);
  assert.equal(q.pills[0].path.length, 4, "stem, bar and drop, as the open family's line");
});

/** The default root before §12.14: the founder heading the most descendants (counted with their spouses), ties: born
 * earliest, then the oldest record. */
function rootBefore(g) {
  let best = null, bestScore = -1;
  const born = (x) => g.byId.get(x)?.birth_date ?? "9999";
  for (const id of g.byId.keys()) {
    if (!(id > 0) || g.parents.get(id)?.length) continue;
    const seen = new Set([id, ...(g.spouses.get(id) ?? [])]), st = [...seen];
    while (st.length) for (const c of g.children.get(st.pop()) ?? []) if (!seen.has(c)) { seen.add(c); st.push(c); }
    if (seen.size > bestScore || (seen.size === bestScore && (born(id) < born(best) || (born(id) === born(best) && id < best)))) { best = id; bestScore = seen.size; }
  }
  return best;
}

test("§12.14 the default line starts from a founder by birth (03, r14, a8, n07, gen2-7064, and a spouse who married into three families); no other default root changes", () => {
  for (const [id, want, before] of [["03-divorce-both-remarry", "Darmo", "Nadia"], ["r14-hub-wife-second-husband-polygamous", "Darmo", "M2"], ["a8-two-secondary-wives", "Darmo", "Khadijah"], ["n07-step-siblings-marry", "Darmo", "Yanti"]]) {
    const f = scenario(id);
    const g = familyGraph(f.people, f.rels);
    assert.equal(rootBefore(g), idOf(f, before), `${id}: ${before} married in`);
    assert.equal(defaultRoot(g), idOf(f, want), `${id}: the line starts from ${want}`);
  }
  const g64 = gen2(7064, 20 + ((64 * 53) % 131));
  assert.equal(defaultRoot(familyGraph(g64.people, g64.rels)), idOf(g64, "Q2g0"), "gen2-7064");
  // verify-r5: a spouse who married in and whose every partner was born into the tree (Ratna, wife of Doni, then of
  // Feri, and Edi's co-parent: three families) heads no line of her own, so the line starts from a founder of a
  // partner's line even when her own line by birth is as big (5 and 5 here); the same in any input order
  const x = new Fam();
  const fam = (n, y) => {
    const a = x.p(`Pak ${n}`, "male", { born: `${y}-01-01` }), b = x.p(`Bu ${n}`, "female", { born: `${y + 2}-01-01` });
    x.marry(a, b);
    return [a, b];
  };
  const [pa, ba] = fam("Anwar", 1920), [pb, bb] = fam("Basuki", 1921), [pc, bc] = fam("Cahyo", 1922);
  const doni = x.kid([pa, ba], "Doni", "male", { born: "1945-01-01" });
  x.kid([pa, ba], "Dewanti", "female", { born: "1947-01-01" });
  const edi = x.kid([pb, bb], "Edi", "male", { born: "1944-01-01" });
  const feri = x.kid([pc, bc], "Feri", "male", { born: "1943-01-01" });
  x.kid([pc, bc], "Fina", "female", { born: "1946-01-01" });
  const ratna = x.p("Ratna", "female", { born: "1946-01-01" });
  x.marry(doni, ratna, { start: "1965-01-01", end: "1968-01-01", reason: "divorce" });
  const gilang = x.kid([doni, ratna], "Gilang", "male", { born: "1966-01-01" });
  x.kid([edi, ratna], "Hesti", "female", { born: "1969-01-01" });
  x.marry(feri, ratna, { start: "1972-01-01" });
  x.kid([feri, ratna], "Indra", "male", { born: "1973-01-01" });
  const yuli = x.p("Yuli", "female", { born: "1967-01-01" });
  x.marry(gilang, yuli);
  x.kid([gilang, yuli], "Jaka", "male", { born: "1991-01-01" });
  const gx = familyGraph(x.people, x.rels);
  assert.equal(rootBefore(gx), ratna, "the founder heading the most descendants is Ratna, who married in");
  assert.equal(defaultRoot(gx), pa, "the line starts from Pak Anwar (Doni's father), not from Ratna");
  assert.equal(defaultRoot(familyGraph([...x.people].reverse(), [...x.rels].reverse())), pa, "in any input order");
  const changed = [];
  for (const [id, f] of [...scenarios.map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ["big-600-11", bigFamily(600, 11, 7)], ["wide600", bigFamily(600, 7, 7)], ...randomTrees()]) {
    const g = familyGraph(f.people, f.rels);
    if (defaultRoot(g) !== rootBefore(g)) changed.push(id);
  }
  assert.deepEqual(changed.sort(), ["03-divorce-both-remarry", "a8-two-secondary-wives", "gen2-7064", "n07-step-siblings-marry", "r14-hub-wife-second-husband-polygamous"]);
});

/** The line with ancestors walked through every parent (before §12.13), for the comparison. */
function allParentLine(g, root) {
  const walk = (start, next) => { const s = new Set(start); const st = [...start]; while (st.length) for (const n of next(st.pop())) if (!s.has(n)) { s.add(n); st.push(n); } return s; };
  const partnersOf = (id, among) => {
    const out = [...(g.spouses.get(id) ?? [])];
    for (const c of g.children.get(id) ?? []) {
      if (among && !among.has(c)) continue;
      const pair = LIN.drawnParents(g, c);
      if (pair.includes(id)) for (const p of pair) if (p !== id && !out.includes(p)) out.push(p);
    }
    return out;
  };
  const couple = [root, ...partnersOf(root)];
  const line = new Set([...walk(couple, (x) => g.parents.get(x) ?? []), ...walk(couple, (x) => g.children.get(x) ?? [])]);
  const set = new Set(line);
  for (const id of line) for (const p of partnersOf(id, line)) set.add(p);
  return set;
}
/** Groups of cards joined by drawn lines (couples, co-parent joins, a family's parents and children, its reference cards). */
function groupsOf(L, ids) {
  const adj = new Map([...ids].map((x) => [x, []]));
  const link = (a, b) => { adj.get(a)?.push(b); adj.get(b)?.push(a); };
  for (const fam of L.families) for (const p of fam.parents) { for (const q of fam.parents) link(p, q); for (const k of [...fam.children, ...(fam.crossChildren ?? []), ...(fam.refs ?? []).map((r) => r.id)]) link(p, k); }
  for (const c of L.couples) link(c.a, c.b);
  for (const u of L.unions ?? []) link(u.a, u.b);
  const seen = new Set();
  let n = 0;
  for (const x of ids) { if (seen.has(x)) continue; n++; const st = [x]; seen.add(x); while (st.length) for (const y of adj.get(st.pop()) ?? []) if (!seen.has(y)) { seen.add(y); st.push(y); } }
  return n;
}

test("§12.13 no islands: every line a viewer can open (search, family badge) in every fixture draws one connected tree", (t) => {
  const fixtures = [...scenarios.map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ["big-600-11", bigFamily(600, 11, 7)], ...randomTrees()];
  let lines = 0, islands = 0, changed = 0, defaultChanged = 0, gained = 0;
  for (const [id, f] of fixtures) {
    const g = familyGraph(f.people, f.rels);
    const dr = defaultRoot(g);
    const roots = new Set([dr, ...f.people.map((p) => rootFor(g, p.id))].filter((r) => r != null));
    for (const root of roots) {
      lines++;
      const set = lineageSet(g, root);
      if (groupsOf(layLine(f, set), set) > 1) { islands++; assert.fail(`${id}: the line of ${root} draws an island`); }
      const old = allParentLine(g, root);
      if (old.size !== set.size || [...old].some((x) => !set.has(x))) {
        changed++;
        gained += [...set].filter((x) => !old.has(x)).length;
        if (root === dr) defaultChanged++;
      }
    }
  }
  t.diagnostic(`${fixtures.length} fixtures, ${lines} lines, ${islands} islands, ${changed} lines differ from the all-parent walk (${defaultChanged} default lines)`);
  assert.equal(islands, 0);
  assert.equal(defaultChanged, 0, "no default line changes");
  assert.equal(gained, 0, "the drawn-parent walk only leaves birth-parent ancestries out");
  assert.deepEqual([fixtures.length, lines, changed], [314, 7455, 162], "the measured numbers (DECISIONS §12.13)");
});

/** The walk before §12.12 (the repo's TreeView): spouses only, all parents, the whole tree. */
function repoHidden(collapsed, f) {
  const P = new Map(), S = new Map();
  const add = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
  for (const r of f.rels) if (r.type === "parent_child") add(P, r.person_b, r.person_a); else if (r.type === "spouse") { add(S, r.person_a, r.person_b); add(S, r.person_b, r.person_a); }
  const hide = new Set();
  const closed = (p) => collapsed.has(p) || hide.has(p) || (S.get(p) ?? []).some((s) => collapsed.has(s));
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of f.people) {
      if (hide.has(p.id)) continue;
      const par = P.get(p.id) ?? [], sps = S.get(p.id) ?? [];
      if ((par.length > 0 && par.every(closed)) || (par.length === 0 && sps.length > 0 && sps.every((x) => hide.has(x)))) { hide.add(p.id); changed = true; }
    }
  }
  return hide;
}

test("§12.14 the fold sweep: every single fold in Semua and Garis keturunan, every fixture and 200 random trees, with the kit's pill checks", (t) => {
  const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f, rahmanRedacted().ranks], ...randomTrees()];
  const n = { folds: 0, pills: 0, keepsDescendant: 0, hidesOther: 0, lessThanRepo: 0, lineLost: 0, parentsMoved: 0, coparentsApart: 0, garisRowsMoved: 0, semuaRowsMoved: 0, semuaFoldedMoved: 0, pillInSlot: 0 };
  const bad = {};
  for (const [id, f, ranks] of fixtures) {
    const g = familyGraph(f.people, f.rels);
    for (const view of ["semua", "garis"]) {
      if (view === "garis" && defaultRoot(g) == null) continue;
      const open = foldView(f, [], { view, ranks });
      const rows = new Map(open.L.nodes.map((x) => [x.id, x.row]));
      const lined = linesOf(open.L);
      for (const p of f.people) {
        if (!open.V.has(p.id) || !(open.fg.children.get(p.id) ?? []).some((c) => open.V.has(c))) continue;
        n.folds++;
        const r = foldView(f, [p.id], { view, ranks });
        // folding hides every descendant (DECISIONS §12.14), whoever their other parent is
        const desc = drawnDescendants(r.fg, [p.id]);
        if ([...desc].some((x) => !r.hidden.has(x) && !r.fg.pending?.has(x))) { n.keepsDescendant++; assert.fail(`${id} ${view}: folding ${p.id} keeps a descendant`); }
        // and nobody else, but in-laws whose partners are all hidden (and what hangs from a hidden person)
        for (const x of r.hidden) {
          if (desc.has(x)) continue;
          const d = r.fg.drawn.get(x) ?? [], pa = r.fg.partners.get(x) ?? [];
          if (!(d.length ? d.some((q) => r.hidden.has(q)) : pa.length > 0 && pa.every((q) => r.hidden.has(q)))) { n.hidesOther++; assert.fail(`${id} ${view}: folding ${p.id} hides ${x}`); }
        }
        // hides less than the repo's walk only where the repo closed a family the folded person does not head
        // (a partner's own child drawn under that partner alone): never a descendant of the folded person
        const less = [...repoHidden(r.collapsed, f)].filter((x) => r.V.has(x) && !r.hidden.has(x));
        if (less.length) {
          n.lessThanRepo++;
          if (less.some((x) => desc.has(x))) assert.fail(`${id} ${view}: folding ${p.id} keeps a child of the folded person`);
        }
        // no card loses its line (the stand-in's family is the pill's stem)
        const now = linesOf(r.raw);
        if ([...r.shown].some((x) => lined.has(x) && !now.has(x))) { n.lineLost++; assert.fail(`${id} ${view}: folding ${p.id} leaves a card without a line`); }
        // a folded family's parents stay joined, and (in Garis keturunan) on their rows
        for (const fam of r.families) {
          if (fam.parents.length === 2 && !joined(r.raw, ...fam.parents)) { n.coparentsApart++; assert.fail(`${id} ${view}: folding ${p.id} parts ${fam.parents}`); }
          if (view === "garis" && fam.parents.some((x) => rows.get(x) !== rowOf(r.raw, x))) { n.parentsMoved++; assert.fail(`${id} garis: folding ${p.id} moves ${fam.parents}`); }
        }
        const moved = r.L.nodes.filter((x) => rows.get(x.id) !== x.row).length;
        if (moved) n[view === "garis" ? "garisRowsMoved" : "semuaRowsMoved"]++;
        if (view === "semua" && rowOf(r.raw, p.id) !== rows.get(p.id)) n.semuaFoldedMoved++;
        // the kit's pill checks: a pill on a line or on a pill is an error (DECISIONS §12.14)
        n.pills += r.pills.length;
        for (const issue of pillIssues(r)) {
          if (issue.startsWith("info-pill-in-slot")) { n.pillInSlot++; continue; }
          const k = issue.split(" ")[0];
          bad[k] = (bad[k] ?? 0) + 1;
          if (bad[k] <= 3) t.diagnostic(`${id} ${view} fold ${p.id}: ${issue}`);
        }
      }
    }
  }
  t.diagnostic(JSON.stringify({ ...n, ...bad }));
  assert.deepEqual(bad, {}, "no pill on a line, a pill, a card or a chip; every pill on its own family's line");
  assert.equal(n.lessThanRepo, 10, "the repo's walk also folded a partner's own family in 10 single folds (08, 12, r11)");
  assert.ok(n.folds > 11000, `${n.folds} folds`);
});

test("§12.14 fold pills never collide over every single fold, FULL and COMPACT (the kit's checks)", (t) => {
  const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f, rahmanRedacted().ranks], ...randomTrees()];
  for (const [label, geometry] of PRESETS.slice(1)) {
    const n = { folds: 0, pills: 0, pillInSlot: 0 };
    const bad = {};
    for (const [id, f, ranks] of fixtures) {
      const g = familyGraph(f.people, f.rels);
      for (const view of ["semua", "garis"]) {
        if (view === "garis" && defaultRoot(g) == null) continue;
        const open = foldView(f, [], { view, ranks, geometry });
        for (const p of f.people) {
          if (!open.V.has(p.id) || !(open.fg.children.get(p.id) ?? []).some((c) => open.V.has(c))) continue;
          n.folds++;
          const r = foldView(f, [p.id], { view, ranks, geometry });
          n.pills += r.pills.length;
          for (const issue of pillIssues(r)) {
            if (issue.startsWith("info-pill-in-slot")) { n.pillInSlot++; continue; }
            const k = issue.split(" ")[0];
            bad[k] = (bad[k] ?? 0) + 1;
            if (bad[k] <= 3) t.diagnostic(`${label} ${id} ${view} fold ${p.id}: ${issue}`);
          }
        }
      }
    }
    t.diagnostic(`${label} ${JSON.stringify({ ...n, ...bad })}`);
    assert.deepEqual(bad, {}, `${label}: no pill on a line, a pill, a card or a chip`);
  }
});

// ---- Phase 02 additions (docs/redesign/02-tree.md, Task 2): several folds at once, as the automatic folding folds a
// whole generation (DECISIONS §12.13, with the reference helpers foldView, linesOf and joined above); and DECISIONS
// §12.15, which is newer than the reference: the partners of the people fold safety keeps in view are never hidden.

test("§12.13 several folds at once (as auto-fold folds a level): no card loses its line, every folded pair stays joined", () => {
  const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f]];
  const r = rng(11);
  let n = 0;
  for (const [id, f] of fixtures)
    for (const view of ["semua", "garis"]) {
      if (view === "garis" && defaultRoot(familyGraph(f.people, f.rels)) == null) continue;
      const open = foldView(f, [], { view });
      const lined = linesOf(open.L);
      const heads = [...open.V].filter((p) => (open.fg.children.get(p) ?? []).some((c) => open.V.has(c)));
      for (let t = 0; t < 6; t++) {
        const folds = heads.filter(() => r() < 0.3);
        if (folds.length < 2) continue;
        n++;
        const v = foldView(f, folds, { view });
        const now = linesOf(v.raw);
        for (const x of v.shown) if (lined.has(x)) assert.ok(now.has(x), `${id} ${view}: folds ${folds}: ${x} keeps a line`);
        for (const fam of v.families)
          if (fam.parents.length === 2) assert.ok(joined(v.raw, ...fam.parents), `${id} ${view}: folds ${folds}: ${fam.parents} stay joined`);
      }
    }
  assert.ok(n > 500, `${n} fold sets`);
});

const { keepOpen } = await import("./tree-layout.ts");

test("§12.15 partners of the people fold safety keeps in view are never hidden: r15, folding the young wife's parents keeps her and her child beside Kakek Darmo", (t) => {
  const f = scenario("r15-grandfather-young-wife");
  const [darmo, istri, anak, pak] = ["Kakek Darmo", "Istri Muda", "Anak Kakek muda", "Pak Besan Muda"].map((n) => idOf(f, n));
  const { root, set } = lineOf(f);
  assert.equal(root, darmo);
  const fg = LIN.foldGraph(familyGraph(...sub(f, set)));
  const collapsed = new Set([pak]);
  assert.ok(LIN.hiddenFor(collapsed, fg).has(istri), "without fold safety the fold hides her: she descends from Pak Besan Muda");
  const hidden = LIN.hiddenFor(collapsed, fg, keepOpen(f.rels, [root]));
  assert.ok(!hidden.has(istri) && !hidden.has(anak), "the root's wife and their child stay");
  const shown = new Set([...set].filter((x) => !hidden.has(x)));
  const L = computeTreeLayout(...LIN.withStandIns(...sub(f, shown), LIN.foldFamilies(collapsed, hidden, shown, fg)));
  assert.ok(joined(L, darmo, istri), "she stays joined to Kakek Darmo");
  assert.deepEqual(hangsFrom(L, anak), sorted(darmo, istri));
  const open = layLine(f, set);
  for (const x of L.nodes) assert.equal(x.row, rowOf(open, x.id), `${x.person.name} keeps its row`);
  // every single fold in every fixture's default line and in Semua, fold safety keeping the root's line (keepOpen of
  // the root): no partner of a kept person is hidden, and in the line the root keeps its row
  const count = { garis: 0, semua: 0 };
  for (const [id, fx] of [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ...randomTrees()]) {
    const g = familyGraph(fx.people, fx.rels);
    const r = defaultRoot(g);
    if (r == null) continue;
    const keep = keepOpen(fx.rels, [r]);
    for (const view of ["garis", "semua"]) {
      const V = view === "garis" ? lineageSet(g, r) : new Set(fx.people.map((p) => p.id));
      const vfg = LIN.foldGraph(familyGraph(...sub(fx, V)));
      const stays = new Set([...keep].flatMap((k) => vfg.partners.get(k) ?? []));
      const row0 = view === "garis" ? rowOf(layLine(fx, V), r) : null;
      for (const p of V) {
        if (!(vfg.children.get(p) ?? []).some((c) => V.has(c))) continue;
        count[view]++;
        const folded = new Set([p]);
        const hid = LIN.hiddenFor(folded, vfg, keep);
        assert.deepEqual([...stays].filter((x) => hid.has(x)), [], `${id} ${view}: folding ${p} hides a partner of a kept person`);
        if (view === "semua") continue;
        const kept = new Set([...V].filter((x) => !hid.has(x)));
        const L2 = computeTreeLayout(...LIN.withStandIns(...sub(fx, kept), LIN.foldFamilies(folded, hid, kept, vfg)));
        assert.equal(rowOf(L2, r), row0, `${id}: folding ${p} moves the root`);
      }
    }
  }
  t.diagnostic(`${count.garis} single folds in the default lines, ${count.semua} in Semua`);
});

// ---- Phase 02 additions (docs/redesign/02-tree.md, Task 11): DECISIONS §12.15, no automatic fold is kept under
// another fold, and opening one runs the automatic folding again on what the tap reveals (`folded`, `opened`).

test("§12.15 automatic folds are recomputed when a fold opens: none under another fold, a tap hides nobody in view, opens one generation at a time and keeps no fold that gains nothing", (t) => {
  // every fixture's default line; Semua too for the three random trees whose layout needs the folds checked again
  // (gen2-7049 and gen2-7054 when the folds under others are dropped, gen2-7059 after a tap)
  const semua = ["gen2-7049", "gen2-7054", "gen2-7059"];
  let views = 0, taps = 0, again = 0, alsoOpened = 0;
  for (const [id, f] of [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ...randomTrees()])
    for (const view of semua.includes(id) ? ["garis", "semua"] : ["garis"]) {
      const g = familyGraph(f.people, f.rels);
      const root = defaultRoot(g);
      if (root == null) continue;
      const V = view === "garis" ? lineageSet(g, root) : new Set(f.people.map((p) => p.id));
      const [vp, vr] = sub(f, V);
      const fg = LIN.foldGraph(familyGraph(vp, vr));
      const open = computeTreeLayout(vp, vr);
      const keep = keepOpen(f.rels, [root]);
      const drawn = (folds) => {
        const hidden = LIN.hiddenFor(folds, fg, keep);
        const shown = new Set([...V].filter((x) => !hidden.has(x)));
        return { hidden, width: computeTreeLayout(...LIN.withStandIns(...sub(f, shown), LIN.foldFamilies(folds, hidden, shown, fg))).width };
      };
      // every fold is in view (none under another fold) and makes the drawn tree narrower
      const check = (folds, what) => {
        const now = drawn(folds);
        for (const y of folds) {
          assert.ok(!now.hidden.has(y), `${what}: ${y} is not under another fold`);
          assert.ok(drawn(new Set([...folds].filter((z) => z !== y))).width > now.width + 0.5, `${what}: folding ${y} gains something`);
        }
        return now;
      };
      for (const viewW of [1076, 390]) {
        if (open.width <= viewW * 1.5) continue;
        const opts = { keep, maxWidth: viewW * 1.5, layout: (pp, rr) => computeTreeLayout(pp, rr) };
        const a = LIN.autoFold(vp, vr, fg, open, opts);
        if (!a.size) continue;
        views++;
        const before = check(a, `${id} ${view}@${viewW}`);
        for (const x of a) {
          taps++;
          // the viewer opens x's fold: the automatic folding runs again on what the tap reveals
          const b = LIN.autoFold(vp, vr, fg, open, { ...opts, folded: a, opened: [x] });
          const what = `${id} ${view}@${viewW}: opening ${x}`;
          const now = check(b, what);
          assert.ok(!b.has(x), `${what}: ${x} stays open`);
          for (const c of fg.children.get(x) ?? []) if ((fg.drawn.get(c) ?? []).includes(x)) assert.ok(!now.hidden.has(c), `${what}: shows ${c}`);
          assert.deepEqual([...V].filter((p) => !before.hidden.has(p) && now.hidden.has(p)), [], `${what}: hides nobody who was in view`);
          if ((fg.children.get(x) ?? []).some((c) => b.has(c) || (fg.partners.get(c) ?? []).some((q) => b.has(q)))) again++;
          if ([...a].some((y) => y !== x && !b.has(y))) alsoOpened++;
        }
      }
    }
  t.diagnostic(`${views} auto-folded views, ${taps} folds, each opened: ${again} fold the next generation again, ${alsoOpened} also open a fold that no longer narrows the tree`);
  assert.ok(again > 0);
});

// ---- Owner ruling 23 Dec 2026 (spec-editor §3.4, §8.1 F): a fold the viewer asks for (F, "Ciutkan anak", a pill) is
// kept, even on the selected person; fold safety protects from automatic folds only. TreeView's sets, mirrored: the
// protected people of a selection are the person, the parents they are drawn under and their partners (`safeIds`);
// the selected person's children join them for the automatic folding only (`autoKeep`).

test("owner ruling 23 Dec 2026: a fold the viewer makes on the selected person stays folded and hides the children; it opens only when someone it hides becomes protected", (t) => {
  let folds = 0;
  for (const [id, f] of [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ...randomTrees()]) {
    const g = familyGraph(f.people, f.rels);
    const root = defaultRoot(g);
    if (root == null) continue;
    const V = lineageSet(g, root);
    const fg = LIN.foldGraph(familyGraph(...sub(f, V)));
    for (const x of V) {
      const kids = (fg.children.get(x) ?? []).filter((c) => (fg.drawn.get(c) ?? []).includes(x) && !fg.pending.has(c));
      if (!kids.length) continue;
      folds++;
      const safe = [x, ...(fg.drawn.get(x) ?? []), ...(fg.partners.get(x) ?? [])];
      const keep = keepOpen(f.rels, [root, ...safe]);
      const mine = new Set([x]); // F on the selected person
      const what = `${id}: F on ${x}`;
      assert.equal(LIN.userFoldsAfter(mine, fg, safe, new Set(safe)), mine, `${what}: the fold is kept`);
      assert.equal(LIN.userFoldsAfter(mine, fg, safe, new Set()), mine, `${what}: selecting ${x} again keeps it`);
      // the children go (§12.15 still keeps a partner of a kept person, e.g. r15's young wife beside the root)
      const stays = new Set([...keep].flatMap((k) => fg.partners.get(k) ?? []));
      const hidden = LIN.hiddenFor(mine, fg, keep);
      for (const c of kids) if (!stays.has(c)) assert.ok(hidden.has(c), `${what}: hides ${c}`);
      // a child added or edited under the fold becomes protected: the fold opens
      const after = LIN.userFoldsAfter(mine, fg, [...safe, kids[0]], new Set(safe));
      assert.ok(!after.has(x), `${what}: ${kids[0]} becomes protected and the fold opens`);
    }
  }
  t.diagnostic(`${folds} folds on a selected person`);
  assert.ok(folds > 1000);
});

test("owner ruling 23 Dec 2026: automatic folding still never hides the selected person, their drawn parents, partners or children", (t) => {
  let checked = 0;
  for (const [id, f] of [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ...randomTrees()]) {
    const g = familyGraph(f.people, f.rels);
    const root = defaultRoot(g);
    if (root == null) continue;
    const V = lineageSet(g, root);
    const [vp, vr] = sub(f, V);
    const fg = LIN.foldGraph(familyGraph(vp, vr));
    const open = computeTreeLayout(vp, vr);
    const viewW = 390;
    if (open.width <= viewW * 1.5) continue;
    const opts = { maxWidth: viewW * 1.5, layout: (pp, rr) => computeTreeLayout(pp, rr) };
    // select the people the root's automatic folding folds: their children are what folding would hide
    const a = LIN.autoFold(vp, vr, fg, open, { ...opts, keep: keepOpen(f.rels, [root]) });
    for (const x of [...a].slice(0, 2)) {
      const close = [x, ...(fg.drawn.get(x) ?? []), ...(fg.partners.get(x) ?? [])];
      const kids = (g.children.get(x) ?? []).filter((c) => V.has(c));
      const autoKeep = keepOpen(f.rels, [root, ...close, ...kids]);
      const fold = LIN.autoFold(vp, vr, fg, open, { ...opts, keep: autoKeep });
      const hidden = LIN.hiddenFor(fold, fg, autoKeep);
      assert.deepEqual([...close, ...kids].filter((p) => hidden.has(p)), [], `${id}: selecting ${x}, automatic folding hides close family`);
      assert.ok(!fold.has(x), `${id}: ${x}'s family is not folded automatically while selected`);
      checked++;
    }
  }
  t.diagnostic(`${checked} selections checked`);
  assert.ok(checked > 20);
});
