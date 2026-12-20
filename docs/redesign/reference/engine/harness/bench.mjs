// node bench.mjs  (ENGINE=orig for the round-1 engine)
// Timing (median of 7 after warm-up), issues, and cards moved when one child
// is added to a random couple (20 samples): raw layout coordinates, and
// "anchored" = after shifting the new layout so the parents keep their x
// (what TreeView does by compensating the camera).
import { Fam, analyze, summarize, computeTreeLayout, ENGINE_NAME } from "./lib.mjs";
import * as V2 from "../tree-layout.ts";
import { bigFamily } from "./big.mjs";
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const out = { engine: ENGINE_NAME };
for (const [n, gens] of [[600, 7], [2400, 9]]) {
  const f = bigFamily(n, 7, gens);
  const people = [...f.people].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id));
  const rels = f.rels;
  computeTreeLayout(people, rels);
  const runs = [];
  for (let i = 0; i < 7; i++) { const t = performance.now(); computeTreeLayout(people, rels); runs.push(performance.now() - t); }
  runs.sort((a, b) => a - b);
  const L = computeTreeLayout(people, rels);
  const iss = summarize(analyze(L, people, rels));
  const total = Object.values(iss).reduce((a, b) => a + b, 0);
  const R = rng(99);
  const couples = rels.filter((r) => r.type === "spouse");
  const moved = [], shifted = [];
  for (let s = 0; s < 20; s++) {
    const c = couples[Math.floor(R() * couples.length)];
    const g = new Fam();
    g.people = [...people]; g.rels = [...rels];
    g.nextId = Math.max(...people.map((p) => p.id)) + 1; g.nextRel = Math.max(...rels.map((r) => r.id)) + 1;
    g.kid([c.person_a, c.person_b], "Anak baru", "female", { born: "2025-01-01" });
    const B = computeTreeLayout(g.people, g.rels);
    const pa = new Map(L.nodes.map((x) => [x.id, x]));
    const pb = new Map(B.nodes.map((x) => [x.id, x]));
    const dx = pb.get(c.person_a).x - pa.get(c.person_a).x;
    const dy = pb.get(c.person_a).y - pa.get(c.person_a).y;
    let m = 0;
    for (const x of L.nodes) { const y = pb.get(x.id); if (Math.hypot(y.x - x.x, y.y - x.y) > 1) m++; }
    moved.push(m); void dx; void dy;
    const sh = V2.layoutShift(L, B);
    shifted.push(sh.of - sh.still);
  }
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  out[n] = { people: people.length, rels: rels.length, msMedian: +runs[3].toFixed(1), msMin: +runs[0].toFixed(1), width: Math.round(L.width), height: Math.round(L.height), issues: iss, issueTotal: total,
    movedMedian: med(moved), movedP90: [...moved].sort((x, y) => x - y)[17], movedMax: Math.max(...moved), unmovedRuns: moved.filter((x) => x === 0).length, movedAfterCameraShiftMedian: med(shifted), movedAfterCameraShiftP90: [...shifted].sort((x, y) => x - y)[17], movedAfterCameraShiftMax: Math.max(...shifted), of: people.length };
}
console.log(JSON.stringify(out));
