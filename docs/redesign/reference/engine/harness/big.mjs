// ~600-person synthetic family: timing, issue counts, folding, and layout
// stability (how far existing cards move when one child is added).
import { writeFileSync } from "node:fs";
import { Fam, analyze, summarize, treeViewPipeline, renderHTML, computeTreeLayout } from "./lib.mjs";

const OUT = new URL("./out/", import.meta.url).pathname;
import { rng, bigFamily } from "./fam.mjs";
export { bigFamily };

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('big.mjs');
if (IS_MAIN) {
const f = bigFamily(600, 7, 7);
const people = [...f.people].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id));
const rels = f.rels;
const out = [];
const log = (s) => {
  out.push(s);
  console.log(s);
};
log(`people ${people.length}, relationships ${rels.length}`);
// warm-up + timing of the raw layout
computeTreeLayout(people, rels);
const runs = [];
for (let i = 0; i < 5; i++) {
  const t = performance.now();
  computeTreeLayout(people, rels);
  runs.push(performance.now() - t);
}
const L = computeTreeLayout(people, rels);
log(`computeTreeLayout (Semua): median ${runs.sort((a, b) => a - b)[2].toFixed(1)}ms; ${Math.round(L.width)}x${Math.round(L.height)}px; ${L.families.length} families; ${L.couples.length} couple lines`);
const drops = L.families.reduce((s, x) => s + x.children.length, 0);
log(`DOM in "Semua": ${L.nodes.length} cards + ${L.couples.length} <line> + ${L.families.length} family <path> + ${drops} drop <path> + ${L.nodes.length} minimap <rect> = ${L.nodes.length * 2 + L.couples.length + L.families.length + drops} elements re-rendered on every pan frame`);
const issues = analyze(L, people, rels);
log(`issues (Semua): ${JSON.stringify(summarize(issues))}`);
writeFileSync(`${OUT}big-issues.txt`, issues.map((i) => `${i.kind}: ${i.msg}`).join("\n"));
for (const [label, viewW] of [["desktop 1440 with panel (viewW 1076)", 1076], ["phone (viewW 390)", 390]]) {
  const t = performance.now();
  const P = treeViewPipeline(people, rels, { mode: "lineage", viewW });
  const ms = performance.now() - t;
  const iss = analyze(P.L, P.vp, P.vr);
  log(`TreeView pipeline, Garis keturunan, ${label}: ${ms.toFixed(0)}ms, ${P.calls} computeTreeLayout calls; base width ${Math.round(P.baseWidth)}px → ${Math.round(P.L.width)}px; ${P.L.nodes.length} visible of ${people.length}; folded ${P.fold.size}; pills ${P.pills.length}; badges ${[...(P.folded?.counts ?? new Map()).values()].filter((n) => n > 0).length}; unconnected ${P.folded?.unconnected}; issues ${JSON.stringify(summarize(iss))}`);
  if (viewW === 1076) writeFileSync(`${OUT}big-lineage-desktop.html`, renderHTML("~600 people — Garis keturunan, desktop", P.L, { pills: P.pills, issues: iss.slice(0, 60) }));
}
writeFileSync(`${OUT}big-all.html`, renderHTML("~600 people — Semua", L, { issues: issues.slice(0, 80) }));

// Stability: add one child under a deep couple and compare positions.
function displacement(A, B) {
  const pa = new Map(A.nodes.map((n) => [n.id, n]));
  const d = [];
  for (const n of B.nodes) {
    const o = pa.get(n.id);
    if (o) d.push(Math.hypot(n.x - o.x, n.y - o.y));
  }
  d.sort((a, b) => a - b);
  return { moved: d.filter((x) => x > 1).length, of: d.length, mean: d.reduce((s, x) => s + x, 0) / d.length, p90: d[Math.floor(d.length * 0.9)], max: d[d.length - 1] };
}
const couples = rels.filter((r) => r.type === "spouse");
const R = rng(99);
const samples = [];
for (let s = 0; s < 8; s++) {
  const c = couples[Math.floor(R() * couples.length)];
  const g = new Fam();
  g.people = [...people];
  g.rels = [...rels];
  g.nextId = Math.max(...people.map((p) => p.id)) + 1;
  g.nextRel = Math.max(...rels.map((r) => r.id)) + 1;
  g.kid([c.person_a, c.person_b], "Anak baru", "female", { born: "2025-01-01" });
  const B = computeTreeLayout(g.people, g.rels);
  samples.push(displacement(L, B));
}
log(`stability, add 1 child to a random couple (8 samples, Semua): ` + samples.map((x) => `${x.moved}/${x.of} moved, mean ${x.mean.toFixed(0)}px, p90 ${x.p90.toFixed(0)}px, max ${x.max.toFixed(0)}px`).join(" | "));

// Lineage-mode stability on a medium tree (the default view): 120 people.
const m = bigFamily(120, 11, 5);
const mp = [...m.people].sort((a, b) => (a.name < b.name ? -1 : 1));
const base = treeViewPipeline(mp, m.rels, { mode: "lineage", viewW: 1076 });
const mc = m.rels.filter((r) => r.type === "spouse");
const ms2 = [];
for (let s = 0; s < 6; s++) {
  const c = mc[Math.floor(R() * mc.length)];
  const g = new Fam();
  g.people = [...mp];
  g.rels = [...m.rels];
  g.nextId = Math.max(...mp.map((p) => p.id)) + 1;
  g.nextRel = Math.max(...m.rels.map((r) => r.id)) + 1;
  g.kid([c.person_a, c.person_b], "Anak baru", "female", { born: "2025-01-01" });
  const after = treeViewPipeline(g.people, g.rels, { mode: "lineage", viewW: 1076 });
  ms2.push({ ...displacement(base.L, after.L), foldBefore: base.fold.size, foldAfter: after.fold.size, visBefore: base.L.nodes.length, visAfter: after.L.nodes.length });
}
log(`stability on 120 people, Garis keturunan desktop (auto-fold on): ` + ms2.map((x) => `${x.moved}/${x.of} moved (mean ${x.mean.toFixed(0)}px, max ${x.max.toFixed(0)}px), visible ${x.visBefore}→${x.visAfter}, folds ${x.foldBefore}→${x.foldAfter}`).join(" | "));
writeFileSync(`${OUT}big-summary.txt`, out.join("\n"));

}
