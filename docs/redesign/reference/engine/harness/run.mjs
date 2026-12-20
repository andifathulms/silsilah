// Runs every scenario through the real layout code and the TreeView pipeline,
// prints detected problems, and writes HTML renders + JSON to out/.
import { writeFileSync, mkdirSync } from "node:fs";
import { analyze, semantic, summarize, treeViewPipeline, renderHTML, computeTreeLayout, computePedigreeLayout, Fam } from "./lib.mjs";
import { scenarios } from "./scenarios.mjs";
import * as engine from "../tree-layout.ts";
// GEOM=full|compact: run under a DECISIONS §8.1 preset (default: today's cards).
const GEO = process.env.GEOM === "full" ? engine.GEOMETRY_FULL : process.env.GEOM === "compact" ? engine.GEOMETRY_COMPACT : undefined;
const opt = GEO ? { geometry: GEO } : {};

const OUT = process.env.OUT ? process.env.OUT.replace(/\/?$/, "/") : new URL("./out/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const only = process.argv[2];
const report = {};
const lines = [];
const log = (s = "") => {
  lines.push(s);
  console.log(s);
};

function pedigreeChecks(P, people, rels) {
  const W = P.geometry?.nodeW ?? 184;
  const CG = P.geometry?.coupleGap ?? 14;
  const issues = [];
  const pById = new Map(people.map((p) => [p.id, p]));
  const byId = new Map(P.nodes.map((n) => [n.id, n]));
  const nm = (id) => pById.get(id)?.name ?? `#${id}`;
  // families whose stem is not under its parents (parents moved elsewhere)
  // a parent drawn as a "sama dengan" reference card stands in for that child
  // A couple reference card ("{a} & {b} · sudah tampil") stands in for both parents.
  const refAt = new Map((P.refs ?? []).flatMap((r) => (r.ids ?? [r.id]).map((id) => [`${id}@${r.childId}`, r])));
  const boxOf = (id, child) => refAt.get(`${id}@${child}`) ?? byId.get(id);
  for (const f of P.families) {
    if (!f.parents.length) continue;
    // A "belum diisi" placeholder stands in for a missing parent of this child.
    const ps = [...new Set([...f.parents.map((id) => boxOf(id, f.children[0])).filter(Boolean), ...(P.placeholders ?? []).filter((q) => q.childId === f.children[0])])];
    if (f.secondary) {
      const s = ps[0];
      if (!s || f.stemX < s.x - 1 || f.stemX > s.x + W + 1) issues.push({ kind: "pedigree-stem-detached", msg: `secondary stem to ${f.children.map(nm)} not under ${f.parents.map(nm)}` });
      continue;
    }
    const lo = Math.min(...ps.map((p) => p.x));
    const hi = Math.max(...ps.map((p) => p.x)) + W;
    if (f.stemX < lo - 1 || f.stemX > hi + 1) issues.push({ kind: "pedigree-stem-detached", msg: `stem to ${f.children.map(nm)} at x=${f.stemX.toFixed(0)} but its parents ${f.parents.map(nm).join(" + ")} stand at x=${lo.toFixed(0)}–${hi.toFixed(0)}` });
    // the couple line must pass over the stem
    if (ps.length === 2) {
      const a = Math.min(ps[0].x, ps[1].x) + W;
      const b = Math.max(ps[0].x, ps[1].x);
      const behind = P.nodes.filter((n) => Math.abs(n.y - ps[0].y) < 1 && !f.parents.includes(n.id) && n.x + W > a && n.x < b);
      if (behind.length) issues.push({ kind: "pedigree-couple-behind", msg: `${f.parents.map(nm).join(" + ")}: couple line runs behind ${behind.map((n) => nm(n.id)).join(", ")}` });
      else if (b - a > CG + 0.5) issues.push({ kind: "info-pedigree-couple-long", msg: `${f.parents.map(nm).join(" + ")} are ${(b - a).toFixed(0)}px apart (long couple line; normal in a pedigree)` });
    }
  }
  // overlapping cards (incl. placeholders)
  const rects = [...P.nodes.map((n) => ({ x: n.x, y: n.y, l: nm(n.id) })), ...(P.placeholders ?? []).map((q) => ({ x: q.x, y: q.y, l: `[${q.role} of ${nm(q.childId)}]` })), ...(P.refs ?? []).map((q) => ({ x: q.x, y: q.y, l: `[= ${nm(q.id)}]` }))];
  // every primary parent of a drawn person is drawn (card, reference or placeholder)
  const ids = new Set(P.nodes.map((n) => n.id));
  for (const n of P.nodes) {
    const f = P.families.find((x) => !x.secondary && x.children[0] === n.id);
    if (!f) continue;
    if (f.parents.some((id) => !boxOf(id, n.id))) issues.push({ kind: "pedigree-parent-missing", msg: `a parent of ${nm(n.id)} is not drawn` });
  }
  void ids;
  // every recorded parent of a child in the pedigree is drawn somewhere (card or reference)
  const refIds = new Set((P.refs ?? []).flatMap((r) => r.ids ?? [r.id]));
  for (const f of P.families) {
    if (f.secondary) continue;
    const c = f.children[0];
    // A parent outside the drawn pair must at least be a chip (extraParents, L38).
    const chip = (p) => (P.extraParents ?? []).some((e) => e.child === c && e.parents.includes(p));
    for (const r of rels) if (r.type === "parent_child" && r.person_b === c && !byId.has(r.person_a) && !refIds.has(r.person_a) && !chip(r.person_a) && pById.has(r.person_a)) issues.push({ kind: "pedigree-parent-dropped", msg: `${nm(r.person_a)} (a parent of ${nm(c)}) is not drawn` });
  }
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++)
      if (Math.abs(rects[i].y - rects[j].y) < 1 && Math.abs(rects[i].x - rects[j].x) < W - 0.5) issues.push({ kind: "pedigree-overlap", msg: `${rects[i].l} overlaps ${rects[j].l}` });
  // ancestors present in data but missing from the drawing
  return issues;
}

for (const sc of scenarios) {
  if (only && !sc.id.startsWith(only)) continue;
  const f = sc.build();
  // Production order: the API returns people sorted by name (Person.Meta.ordering = ["name"]).
  const people = process.env.IDORDER ? f.people : [...f.people].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id));
  const rels = f.rels;
  const t0 = performance.now();
  const all = computeTreeLayout(people, rels, opt);
  const tAll = performance.now() - t0;
  const issuesAll = [...analyze(all, people, rels), ...semantic(all, people, rels)];
  const desk = treeViewPipeline(people, rels, { mode: "lineage", viewW: 1076, geometry: GEO });
  const issuesLine = [...analyze(desk.L, desk.vp, desk.vr), ...semantic(desk.L, desk.vp, desk.vr)];
  const phone = treeViewPipeline(people, rels, { mode: "lineage", viewW: 390, geometry: GEO });
  const badges = new Map([...(desk.folded?.counts ?? new Map())].filter(([, n]) => n > 0));
  writeFileSync(`${OUT}${sc.id}-all.html`, renderHTML(`${sc.title} — mode "Semua"`, all, { people, issues: issuesAll, note: `computeTreeLayout ${tAll.toFixed(1)}ms` }));
  writeFileSync(`${OUT}${sc.id}-lineage.html`, renderHTML(`${sc.title} — mode "Garis keturunan" (desktop, viewW 1076)`, desk.L, { people, pills: desk.pills, issues: issuesLine, badges, note: `root=${f.name(desk.root)} · folded ${desk.fold.size} · hidden ${desk.hidden.size} · unconnected ${desk.folded?.unconnected ?? 0}` }));
  const entry = {
    title: sc.title,
    people: people.length,
    relationships: rels.length,
    all: { width: all.width, height: all.height, ms: +tAll.toFixed(2), issues: summarize(issuesAll), details: issuesAll.map((i) => `${i.kind}: ${i.msg}`) },
    lineage: {
      root: f.name(desk.root),
      visible: desk.L.nodes.length,
      badges: Object.fromEntries([...badges].map(([id, n]) => [f.name(id), n])),
      unconnected: desk.folded?.unconnected ?? 0,
      width: desk.L.width,
      issues: summarize(issuesLine),
    },
    phone: { baseWidth: phone.baseWidth, foldedFamilies: phone.fold.size, hidden: phone.hidden.size, width: phone.L.width, layoutCalls: phone.calls, ms: +phone.ms.toFixed(1) },
  };
  if (sc.pedigreeOf) {
    const focus = people.find((p) => p.name === sc.pedigreeOf).id;
    const P = computePedigreeLayout(people, rels, focus, opt);
    const pi = pedigreeChecks(P, people, rels);
    entry.pedigree = { focus: sc.pedigreeOf, nodes: P.nodes.length, placeholders: P.placeholders.length, issues: summarize(pi), details: pi.map((i) => `${i.kind}: ${i.msg}`), drawn: P.nodes.map((n) => `${f.name(n.id)}@(${n.x.toFixed(0)},${n.y.toFixed(0)})`) };
    writeFileSync(`${OUT}${sc.id}-pedigree.html`, renderHTML(`${sc.title} — Leluhur of ${sc.pedigreeOf}`, P, { people, issues: pi }));
  }
  report[sc.id] = entry;
  log(`\n=== ${sc.id}: ${sc.title}`);
  log(`  people ${people.length}, rels ${rels.length}; Semua: ${Math.round(all.width)}x${Math.round(all.height)}px in ${tAll.toFixed(1)}ms`);
  log(`  Semua issues: ${JSON.stringify(entry.all.issues)}`);
  for (const d of entry.all.details) log(`    - ${d}`);
  log(`  Garis keturunan (root ${entry.lineage.root}): ${entry.lineage.visible} visible, badges ${JSON.stringify(entry.lineage.badges)}, unconnected ${entry.lineage.unconnected}, issues ${JSON.stringify(entry.lineage.issues)}`);
  log(`  Phone (viewW 390): base width ${Math.round(phone.baseWidth)}px → after auto-fold ${Math.round(phone.L.width)}px, folded ${phone.fold.size}, hidden ${phone.hidden.size}, ${phone.calls} layout calls, ${phone.ms.toFixed(1)}ms`);
  if (entry.pedigree) {
    log(`  Leluhur(${entry.pedigree.focus}): ${entry.pedigree.nodes} cards, ${entry.pedigree.placeholders} placeholders, issues ${JSON.stringify(entry.pedigree.issues)}`);
    for (const d of entry.pedigree.details) log(`    - ${d}`);
    log(`    drawn: ${entry.pedigree.drawn.join("  ")}`);
  }
}

writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 1));
writeFileSync(`${OUT}summary.txt`, lines.join("\n"));
