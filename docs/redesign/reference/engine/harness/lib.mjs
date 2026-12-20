// Harness helpers: a tiny family DSL, automatic layout checks, a faithful
// HTML renderer (mirrors TreeView.tsx drawing code), and a port of the
// TreeView folding pipeline (lineage mode + autoFolded + hiddenFor).
// ENGINE=orig runs the round-1 engine (src/tree-layout.orig.ts); default is the v2 engine.
const ENGINE = process.env.ENGINE_PATH ?? (process.env.ENGINE === "orig" ? "./src/tree-layout.orig.ts" : "../tree-layout.ts");
const eng = await import(ENGINE);
const { computeTreeLayout, computePedigreeLayout } = eng;
// Geometry of the layout being checked or drawn (L.geometry; legacy 184 x 64 by default).
const LEGACY = { nodeW: 184, nodeH: 64, coupleGap: 14 };
let NODE_W = 184;
let NODE_H = 64;
let COUPLE_GAP = 14;
let COUPLE_LINE = 14; // the gap between two spouses standing side by side
export function useGeo(L) {
  const g = L?.geometry ?? LEGACY;
  NODE_W = g.nodeW;
  NODE_H = g.nodeH;
  COUPLE_GAP = Math.min(g.coupleGap, g.blockGap ?? g.coupleGap); // the smallest gap two cards may have
  COUPLE_LINE = g.coupleGap;
  return g;
}
export const keepOpen = eng.keepOpen;
export const ENGINE_NAME = process.env.ENGINE === "orig" ? "orig" : "v2";
import { familyGraph, defaultRoot, lineageSet, descendantSet, foldedFamilies, foldGraph, hiddenFor, foldFamilies, withStandIns, splitStandIns, autoFold, placeFoldPills } from "./src/lineage.ts";
// The fold model is the app's own (`lib/lineage.ts`, DECISIONS §12.13, §12.14); re-exported for the canvas kit and the tests.
export { hiddenFor, foldGraph, foldFamilies, withStandIns, splitStandIns, autoFold, placeFoldPills, descendantSet };


import { Fam } from "./fam.mjs";
export { Fam };

// ------------------------------------------------------------- checks
const near = (a, b, eps = 0.5) => Math.abs(a - b) < eps;

export function analyze(L, people, rels) {
  useGeo(L);
  const issues = [];
  const add = (kind, msg, extra = {}) => issues.push({ kind, msg, ...extra });
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  const pById = new Map(people.map((p) => [p.id, p]));
  const nm = (id) => pById.get(id)?.name ?? `#${id}`;
  const ys = [...new Set(L.nodes.map((n) => Math.round(n.y)))].sort((a, b) => a - b);
  const rowIdx = new Map(ys.map((y, i) => [y, i]));
  const rowOf = (n) => rowIdx.get(Math.round(n.y));
  // Reference cards ("sudah tampil") have the normal card size (DECISIONS §12.1): lines must keep off them too.
  const refBoxes = (L.refs ?? []).map((q) => ({ id: q.id, ref: true, key: q.key, x: q.x, y: q.y, w: q.w ?? NODE_W, h: q.h ?? NODE_H }));
  const cardBoxes = [...L.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, w: NODE_W, h: NODE_H })), ...refBoxes];
  const bn = (b) => (b.ref ? `[↗ ${nm(b.id)}]` : nm(b.id));
  const spousesOf = new Map();
  for (const r of rels)
    if (r.type === "spouse") {
      (spousesOf.get(r.person_a) ?? spousesOf.set(r.person_a, []).get(r.person_a)).push(r.person_b);
      (spousesOf.get(r.person_b) ?? spousesOf.set(r.person_b, []).get(r.person_b)).push(r.person_a);
    }
  const parentsOf = new Map();
  for (const r of rels)
    if (r.type === "parent_child")
      (parentsOf.get(r.person_b) ?? parentsOf.set(r.person_b, []).get(r.person_b)).push(r.person_a);

  // 1. overlaps / tight gaps per row
  for (const y of ys) {
    const row = L.nodes.filter((n) => Math.round(n.y) === y).sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) {
      const gap = row[i].x - (row[i - 1].x + NODE_W);
      if (gap < -0.5) add("node-overlap", `${nm(row[i - 1].id)} and ${nm(row[i].id)} overlap by ${(-gap).toFixed(1)}px`);
      else if (gap < COUPLE_GAP - 0.5) add("tight-gap", `${nm(row[i - 1].id)} | ${nm(row[i].id)} gap ${gap.toFixed(1)}px`);
    }
  }
  // 2. couple lines (a routed couple is a bracket under the row: check it instead)
  const routeOf = new Map();
  for (const c of [...L.couples, ...(L.unions ?? [])]) if (c.route) routeOf.set([c.a, c.b].sort((x, y) => x - y).join("-"), c.route);
  for (const c of L.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    if (!a || !b) continue;
    if (!near(a.y, b.y, 1)) {
      add("spouses-different-rows", `${nm(c.a)} (row ${rowOf(a)}) and ${nm(c.b)} (row ${rowOf(b)}) are spouses on different rows; the couple line is drawn flat at ${nm(c.a)}'s mid-height`);
      continue;
    }
    if (c.route) {
      // A bracket under the row (DECISIONS §11.4): from the hub's spur down
      // to its lane, across, and up to the spouse's bottom centre; never
      // through a card or along a bar.
      const r = c.route;
      const lo = Math.min(r.x1, r.x2);
      const hi = Math.max(r.x1, r.x2);
      if (!(r.y > r.top + 0.5) || !near(r.top, a.y + NODE_H)) add("bracket-not-under", `bracket ${nm(c.a)}–${nm(c.b)} is not under the cards`);
      const inCard = (x, n) => x >= n.x - 0.5 && x <= n.x + NODE_W + 0.5;
      const atCentre = (x, n) => near(x, n.x + NODE_W / 2, 1);
      if (!((inCard(r.x1, a) && atCentre(r.x2, b)) || (inCard(r.x1, b) && atCentre(r.x2, a)))) add("bracket-misattached", `bracket ${nm(c.a)}–${nm(c.b)} does not end on its spouses`);
      const hit = cardBoxes.filter((n) => (n.x < hi && n.x + n.w > lo && r.y > n.y - 0.5 && r.y < n.y + n.h + 0.5) || ([r.x1, r.x2].some((x) => x > n.x + 0.5 && x < n.x + n.w - 0.5) && n.y < r.y - 0.5 && n.y + n.h > r.top + 0.5));
      if (hit.length) add("bracket-through-card", `bracket ${nm(c.a)}–${nm(c.b)} runs through ${hit.map(bn).join(", ")}`);
      for (const f of L.families) if (Math.abs(f.barY - r.y) < 6 && !(f.barHi < lo || f.barLo > hi)) add("bracket-merges-bar", `bracket ${nm(c.a)}–${nm(c.b)} runs along the sibling bar of [${f.parents.map(nm).join("+")}]`);
      for (const o of [...L.couples, ...(L.unions ?? [])]) {
        if (o === c || !o.route || Math.abs(o.route.y - r.y) > 0.5) continue;
        if (Math.min(o.route.x1, o.route.x2) < hi - 0.5 && Math.max(o.route.x1, o.route.x2) > lo + 0.5) add("brackets-merge", `bracket ${nm(c.a)}–${nm(c.b)} shares a lane with ${nm(o.a)}–${nm(o.b)}`);
      }
      continue;
    }
    const x1 = Math.min(a.x, b.x) + NODE_W;
    const x2 = Math.max(a.x, b.x);
    const between = cardBoxes.filter((n) => near(n.y, a.y, 1) && (n.ref || (n.id !== c.a && n.id !== c.b)) && n.x + n.w > x1 + 0.5 && n.x < x2 - 0.5);
    if (between.length)
      add("couple-line-behind-cards", `line ${nm(c.a)}–${nm(c.b)} runs behind ${between.map(bn).join(", ")} (reads as a marriage to the neighbour)`);
  }
  // 3. families
  for (const f of L.families) {
    const parents = f.parents.map((id) => byId.get(id)).filter(Boolean);
    const kids = f.children.map((id) => byId.get(id)).filter(Boolean);
    if (!kids.length) continue;
    const label = `[${f.parents.map(nm).join(" + ") || "?"}]${f.secondary ? "~" : ""}`;
    const dropAt = (cid) => (f.dropX ? f.dropX[f.children.indexOf(cid)] : byId.get(cid).x + NODE_W / 2);
    if (f.secondary) {
      // A secondary connector (adoptive / third parent): only card crossings matter.
      for (const n of cardBoxes) {
        if (!n.ref && (f.parents.includes(n.id) || f.children.includes(n.id))) continue;
        const top = Math.min(f.stemY, f.barY);
        const bot = Math.max(f.stemY, f.barY);
        if (f.stemX > n.x + 0.5 && f.stemX < n.x + n.w - 0.5 && n.y < bot - 0.5 && n.y + n.h > top + 0.5) add("stem-through-card", `${label}: stem passes through ${bn(n)}'s card`);
        if (f.barY > n.y + 0.5 && f.barY < n.y + n.h - 0.5 && n.x < f.barHi && n.x + n.w > f.barLo) add("bar-through-card", `${label}: bar passes through ${bn(n)}'s card`);
      }
      for (const k of kids) {
        const x = dropAt(k.id);
        for (const n of cardBoxes) if ((n.ref || n.id !== k.id) && x > n.x + 0.5 && x < n.x + n.w - 0.5 && n.y < k.y - 0.5 && n.y + n.h > f.barY + 0.5) add("drop-through-card", `${label}: drop to ${nm(k.id)} passes through ${bn(n)}'s card`);
      }
      continue;
    }
    if (f.parents.length > 2) add("more-than-two-parents", `${label} is one family with ${f.parents.length} parents; children: ${f.children.map(nm).join(", ")}`);
    const parentY = parents.length ? Math.max(...parents.map((p) => p.y)) : null;
    const rt = f.parents.length === 2 ? routeOf.get([...f.parents].sort((x, y) => x - y).join("-")) : null;
    // Bracket under the row: the stem leaves the bottom centre of the spouse where the bracket ends.
    const fromArc = !!rt && rt.y > rt.top && parentY != null && near(f.stemY, parentY + NODE_H) && near(f.stemX, rt.x2) && parents.some((p) => near(f.stemX, p.x + NODE_W / 2));
    // Co-parents (V6): the stem leaves the middle of the connector under the cards.
    const fromV6 = !!rt && rt.y > rt.top && near(f.stemY, rt.y) && f.stemX > Math.min(rt.x1, rt.x2) && f.stemX < Math.max(rt.x1, rt.x2);
    const fromBracket = fromArc || fromV6;
    const fromCouple = parentY != null && (near(f.stemY, parentY + NODE_H / 2) || fromBracket);
    if (f.parents.length >= 2 && !fromCouple && !f.dashed)
      add("parents-not-joined", `${label}: no couple line joins these parents; the stem starts at the bottom edge between/under cards (x=${f.stemX.toFixed(0)})`);
    if (parentY != null && !fromCouple) {
      const under = cardBoxes.filter((n) => near(n.y, parentY, 1) && (n.ref || !f.parents.includes(n.id)) && f.stemX > n.x + 1 && f.stemX < n.x + n.w - 1);
      if (under.length) add("stem-from-nonparent", `${label}: stem drops from under ${under.map(bn).join(", ")}, who is not a parent`);
    }
    if (parentY != null && fromCouple && !fromBracket && parents.length === 2) {
      // stem leaves the couple-line middle: is that between the two parents?
      const lo = Math.min(...parents.map((p) => p.x)) + NODE_W;
      const hi = Math.max(...parents.map((p) => p.x));
      // Rule L9 may widen a couple's gap (nobody stands in it: couple-line-behind-cards checks that).
      if (hi - lo > COUPLE_LINE + 1) {
        const inGap = L.nodes.filter((n) => near(n.y, parentY, 1) && n.x + NODE_W > lo + 0.5 && n.x < hi - 0.5);
        add(inGap.length ? "stem-long-couple" : "info-couple-widened", `${label}: parents ${(hi - lo).toFixed(0)}px apart${inGap.length ? " with " + inGap.map((n) => nm(n.id)).join(", ") + " between" : ""}`);
      }
    }
    // parents standing on different rows: one of them gets no line at all
    if (parents.length >= 2 && new Set(parents.map((p) => Math.round(p.y))).size > 1)
      add("parents-different-rows", `${label}: parents stand on rows ${parents.map((p) => rowOf(p)).join(" and ")}; ${parents.filter((p) => Math.round(p.y) !== Math.round(parentY)).map((p) => nm(p.id)).join(", ")} gets no line to ${f.children.map(nm).join(", ")}`);
    // generation skip
    if (parents.length) {
      const pr = Math.max(...parents.map(rowOf));
      const cr = rowOf(kids[0]);
      if (cr - pr > 1) add("info-long-drop", `${label} → ${f.children.map(nm).join(", ")}: children are ${cr - pr} rows below their parents; the stem crosses ${cr - pr - 1} row(s)`);
      if (cr <= pr) add("child-not-below", `${label}: children not below parents`);
    }
    // stem through cards (any card or reference card other than the parents', between stemY and barY)
    for (const n of cardBoxes) {
      if (!n.ref && (f.parents.includes(n.id) || f.children.includes(n.id))) continue;
      const top = Math.min(f.stemY, f.barY);
      const bot = Math.max(f.stemY, f.barY);
      if (f.stemX > n.x + 0.5 && f.stemX < n.x + n.w - 0.5 && n.y < bot - 0.5 && n.y + n.h > top + 0.5)
        add("stem-through-card", `${label}: stem passes through ${bn(n)}'s card`);
      // the bar through a card (or a reference card) in a row it passes
      if (f.barY > n.y + 0.5 && f.barY < n.y + n.h - 0.5 && n.x < f.barHi - 0.5 && n.x + n.w > f.barLo + 0.5)
        add("bar-through-card", `${label}: bar passes through ${bn(n)}'s card`);
    }
    // drops through cards (to the children and to the family's reference cards)
    const dropEnds = [...kids.map((k) => ({ x: k.x + NODE_W / 2, y: k.y, to: k.id, ref: false })), ...(f.refs ?? []).map((q) => ({ x: q.x, y: q.y, to: q.id, ref: true }))];
    for (const d of dropEnds) {
      for (const n of cardBoxes) {
        if (n.ref === d.ref && n.id === d.to && near(n.y, d.y)) continue;
        if (d.x > n.x + 0.5 && d.x < n.x + n.w - 0.5 && n.y < d.y - 0.5 && n.y + n.h > f.barY + 0.5)
          add("drop-through-card", `${label}: drop to ${d.ref ? "[↗ " + nm(d.to) + "]" : nm(d.to)} passes through ${bn(n)}'s card`);
      }
    }
    // bar over unrelated cards (in the child row)
    const childY = kids[0].y;
    const okUnder = new Set(f.children);
    for (const c of f.children) for (const s of spousesOf.get(c) ?? []) okUnder.add(s);
    // co-parents of a child count like spouses (they stand beside the child)
    for (const [kid, ps] of parentsOf) for (const c of f.children) if (ps.includes(c)) for (const q of ps) okUnder.add(q);
    const unrelated = L.nodes.filter((n) => near(n.y, childY, 1) && !okUnder.has(n.id) && n.x + NODE_W / 2 > f.barLo + 1 && n.x + NODE_W / 2 < f.barHi - 1);
    if (unrelated.length) add("bar-over-unrelated", `${label}: sibling bar spans over ${unrelated.map((n) => nm(n.id)).join(", ")} (not a child or child's spouse)`);
    // offset of the stem from the children's middle
    const xs = kids.map((k) => k.x + NODE_W / 2);
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const off = Math.abs(f.stemX - mid);
    if (off > NODE_W * 1.5) add("children-far-from-parents", `${label}: children centred ${off.toFixed(0)}px away from the parents' stem (bar ${(f.barHi - f.barLo).toFixed(0)}px long)`);
    // interleaving: other families' children between this family's first and last child
    const loX = Math.min(...kids.map((k) => k.x));
    const hiX = Math.max(...kids.map((k) => k.x));
    const intr = L.nodes.filter((n) => near(n.y, childY, 1) && !f.children.includes(n.id) && n.x > loX && n.x < hiX && (parentsOf.get(n.id) ?? []).length > 0 && !(spousesOf.get(n.id) ?? []).some((s) => f.children.includes(s)));
    if (intr.length) add("siblings-split", `${label}: ${intr.map((n) => nm(n.id)).join(", ")} (another family's child) stands between these siblings`);
  }
  // 4. cross-family crossings
  const fam = L.families.filter((f) => f.children.some((c) => byId.has(c)));
  const tagged = (A, B) => (A.secondary || B.secondary ? "info-secondary-" : "");
  for (const A of fam)
    for (const B of fam) {
      if (A === B) continue;
      const la = `[${A.parents.map(nm).join("+")}]`;
      const lb = `[${B.parents.map(nm).join("+")}]`;
      // A's stem crosses B's bar
      if (B.barY > Math.min(A.stemY, A.barY) + 0.5 && B.barY < Math.max(A.stemY, A.barY) - 0.5 && A.stemX > B.barLo + 0.5 && A.stemX < B.barHi - 0.5)
        add(A.secondary || B.secondary ? "secondary-crosses-bar" : "stem-crosses-bar", `stem of ${la} crosses the sibling bar of ${lb}`);
      // A's drops cross B's bar
      for (const c of A.children) {
        const k = byId.get(c);
        if (!k) continue;
        const x = A.dropX ? A.dropX[A.children.indexOf(c)] : k.x + NODE_W / 2;
        if (B.barY > A.barY + 0.5 && B.barY < k.y - 0.5 && x > B.barLo + 0.5 && x < B.barHi - 0.5)
          add(A.secondary || B.secondary ? "secondary-crosses-bar" : "drop-crosses-bar", `drop ${la}→${nm(c)} crosses the sibling bar of ${lb}`);
      }
      // A's stem running down another family's drop line (reads as B's child hanging from A)
      for (const c of B.children) {
        const k = byId.get(c);
        if (!k || A === B || [...A.parents].sort().join() === [...B.parents].sort().join()) continue;
        const x = B.dropX ? B.dropX[B.children.indexOf(c)] : k.x + NODE_W / 2;
        if (Math.abs(A.stemX - x) < 6 && Math.min(A.barY, k.y) > Math.max(A.stemY, B.barY) - 0.5) add(tagged(A, B).replace("info-", "") + "stem-meets-drop", `stem of ${la} runs along the drop ${lb}→${nm(c)}`);
      }
      // same lane overlap
      if (A.key < B.key && near(A.barY, B.barY) && !(A.barHi < B.barLo - 0.5 || B.barHi < A.barLo - 0.5))
        add(tagged(A, B) + "bars-merge", `bars of ${la} and ${lb} share a lane and overlap: they read as one family`);
      // two bars in different lanes but overlapping x: a reader must follow lanes
      if (A.key < B.key && !near(A.barY, B.barY) && Math.abs(A.barY - B.barY) < 30 && !(A.barHi < B.barLo - 0.5 || B.barHi < A.barLo - 0.5))
        add(tagged(A, B) + "bars-stacked", `bars of ${la} and ${lb} overlap in x, ${Math.abs(A.barY - B.barY).toFixed(0)}px apart (lanes)`);
    }
  // 5. birth order within each family (rule from tree-layout inMarriage, per family)
  for (const f of L.families) {
    if (f.secondary) continue;
    // A bridge child (married to someone whose parents are drawn too) stands at
    // the edge facing the spouse's family (ENGINE.md rule G2): not counted here.
    const inLayout = new Set(L.nodes.map((n) => n.id));
    const bridge = (c) => (spousesOf.get(c) ?? []).some((sp) => (parentsOf.get(sp) ?? []).some((pp) => inLayout.has(pp)) && inLayout.has(sp));
    // A twin set moves as one unit with its bridge twin (B3): exempt it too.
    const twinOf = (c) => byId.get(c)?.twin;
    const bridgeTwin = (c) => twinOf(c) != null && f.children.some((d) => d !== c && twinOf(d) === twinOf(c) && bridge(d));
    const own = f.children.filter((c) => !(f.crossChildren ?? []).includes(c) && !bridge(c) && !bridgeTwin(c));
    if (own.length < 2) continue;
    const kids = own.map((id) => pById.get(id));
    const actual = [...own].sort((a, b) => byId.get(a).x - byId.get(b).x);
    const numbered = kids.filter((k) => k.birth_order != null).sort((x, y) => x.birth_order - y.birth_order);
    const rest = kids
      .filter((k) => k.birth_order == null)
      .sort((x, y) => ((x.birth_date ?? "~") < (y.birth_date ?? "~") ? -1 : (x.birth_date ?? "~") > (y.birth_date ?? "~") ? 1 : x.id - y.id));
    // natural expectation: numbered by number; dated by date; undated last
    const expected = [...kids].sort((x, y) => {
      const kx = x.birth_order ?? null;
      const ky = y.birth_order ?? null;
      if (kx != null && ky != null) return kx - ky;
      const dx = x.birth_date ?? "~";
      const dy = y.birth_date ?? "~";
      if (kx == null && ky == null) return dx < dy ? -1 : dx > dy ? 1 : x.id - y.id;
      return 0;
    });
    void numbered;
    void rest;
    const exp = expected.map((k) => k.id);
    // Twins of one set with no distinct birth_order may stand in any order among
    // themselves (K4: a married twin stands at the end toward their spouse).
    const twinKey = (id) => { const n = byId.get(id); const p = pById.get(id); return n?.twin != null ? `${n.twin}|${p.birth_order ?? ""}` : `#${id}`; };
    const canon = (ids) => { const out = []; for (const id of ids) { const k = twinKey(id); if (out[out.length - 1] !== k) out.push(k); } return out.join(); };
    if (kids.every((k) => k.birth_order != null || k.birth_date) && canon(exp) !== canon(actual))
      add("birth-order", `[${f.parents.map(nm).join("+")}] children left→right ${actual.map(nm).join(", ")}; expected ${exp.map(nm).join(", ")}`);
  }
  // 6. twins stay side by side (no sibling between members of a twin set)
  for (const f of L.families) {
    if (f.secondary) continue;
    const order = [...f.children].sort((a, b) => byId.get(a).x - byId.get(b).x);
    const tw = new Map();
    order.forEach((c, i) => {
      const t = byId.get(c)?.twin;
      if (t != null) (tw.get(t) ?? tw.set(t, []).get(t)).push(i);
    });
    for (const [t, idx] of tw) if (idx[idx.length - 1] - idx[0] !== idx.length - 1) add("twins-apart", `twins of set ${nm(t)} are not side by side`);
  }
  // 6b. a stem crossing a bracket: the hub's own other unions cross it by
  // design (DECISIONS §11.4, info); any other stem is a defect.
  for (const c of [...L.couples, ...(L.unions ?? [])]) {
    if (!c.route) continue;
    const r = c.route;
    const lo = Math.min(r.x1, r.x2);
    const hi = Math.max(r.x1, r.x2);
    const ca = byId.get(c.a);
    for (const f of L.families) {
      if (!(f.stemY < r.y - 0.5 && f.barY > r.y + 0.5 && f.stemX > lo + 0.5 && f.stemX < hi - 0.5)) continue;
      // Parents standing in the bracket's own block (same row, between or at its ends): the hub's own stems.
      const own = ca && f.parents.some((p) => { const n = byId.get(p); return n && near(n.y, ca.y, 1) && n.x + NODE_W > lo - NODE_W && n.x < hi + NODE_W; });
      add(own ? "info-stem-crosses-bracket" : "stem-crosses-couple", `stem of [${f.parents.map(nm).join("+")}] crosses the connector ${nm(c.a)}–${nm(c.b)}`);
    }
  }
  // 6c. two families' stems on one vertical (a single parent's child reads as the couple's)
  const withKids = L.families.filter((f) => f.children.length || f.refs?.length);
  for (let i = 0; i < withKids.length; i++)
    for (let j = i + 1; j < withKids.length; j++) {
      const A = withKids[i];
      const B = withKids[j];
      if (Math.abs(A.stemX - B.stemX) > 6) continue;
      const a0 = Math.min(A.stemY, A.barY), a1 = Math.max(A.stemY, A.barY), b0 = Math.min(B.stemY, B.barY), b1 = Math.max(B.stemY, B.barY);
      if (Math.min(a1, b1) - Math.max(a0, b0) > 2) add("stems-merge", `stems of [${A.parents.map(nm).join("+")}] and [${B.parents.map(nm).join("+")}] share x=${A.stemX.toFixed(0)}`);
    }
  // 7. the second reviewer's reading checks (K2: stems over strangers, wrong-union children, ...)
  for (const r of reading(L, people, rels)) if (!r.kind.startsWith("info-rv2")) issues.push(r);
  // 8. dedupe
  const seen = new Set();
  return issues.filter((i) => {
    const k = i.kind + i.msg;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// Reading checks by the second reviewer (harness/review-2.mjs, moved here; rule M hub order, K5 merged rows).
export function reading(L, people, rels) {
  useGeo(L);
  const out = [];
  const add = (kind, msg) => out.push({ kind, msg });
  const pById = new Map(people.map((p) => [p.id, p]));
  const nm = (id) => pById.get(id)?.name ?? `#${id}`;
  const node = new Map(L.nodes.map((n) => [n.id, n]));
  const g = (id) => pById.get(id)?.gender ?? "";
  // marriages per person, in the engine's documented order (start, else eldest child's birth, an ended undated
  // marriage with children: the earlier of that birth and the end date (§12.6), else ~; tie rel id)
  const kidsOf = new Map();
  for (const r of rels) if (r.type === "parent_child") (kidsOf.get(r.person_a) ?? kidsOf.set(r.person_a, new Set()).get(r.person_a)).add(r.person_b);
  const mar = new Map();
  // K5 / A10: several rows for one pair are one marriage, keyed by its FIRST
  // wedding; the latest row (an open one before an ended one) says whether it ended.
  const pairRows = new Map();
  const open = (r) => (r.end_date || r.end_reason === "divorce" || r.end_reason === "death" ? 0 : 1);
  for (const r of [...rels].sort((x, y) => x.id - y.id)) {
    if (r.type !== "spouse" || !node.has(r.person_a) || !node.has(r.person_b)) continue;
    const k = [r.person_a, r.person_b].sort((x, y) => x - y).join(":");
    const m = pairRows.get(k);
    if (!m) pairRows.set(k, { ...r, first: r.start_date, lastRow: r });
    else {
      if (r.start_date && (!m.first || r.start_date < m.first)) m.first = r.start_date;
      const L0 = m.lastRow;
      if (open(r) > open(L0) || (open(r) === open(L0) && ((r.start_date ?? "") > (L0.start_date ?? "") || ((r.start_date ?? "") === (L0.start_date ?? "") && r.id > L0.id)))) m.lastRow = r;
    }
  }
  for (const r of pairRows.values()) {
    const ka = kidsOf.get(r.person_a) ?? new Set(), kb = kidsOf.get(r.person_b) ?? new Set();
    const sharedIds = [...ka].filter((k) => kb.has(k));
    const shared = sharedIds.map((k) => pById.get(k)?.birth_date).filter(Boolean).sort();
    const ended = !open(r.lastRow);
    // A9: ended, no start date, no children: keyed by the end date, and before every marriage that has not ended.
    const a9 = ended && !r.first && !sharedIds.length;
    // DECISIONS §12.6: ended, no start date, with children: the eldest child's birth or the end date, whichever is earlier.
    const early = [shared[0], r.lastRow.end_date].filter(Boolean).sort()[0];
    const key = r.first ?? (ended && sharedIds.length ? early : shared[0]) ?? (a9 ? r.lastRow.end_date ?? "~" : "~");
    for (const [p, q] of [[r.person_a, r.person_b], [r.person_b, r.person_a]]) (mar.get(p) ?? mar.set(p, []).get(p)).push({ q, key, id: r.id, end: r.lastRow.end_date, ended, a9 });
  }
  for (const [p, list] of mar) {
    list.sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : x.id - y.id));
    const i = list.findIndex((m) => !m.ended);
    if (i < 0) continue;
    const late = list.filter((m, j) => j > i && m.a9);
    const rest = list.filter((m) => !late.includes(m));
    const at = rest.indexOf(list[i]);
    mar.set(p, [...rest.slice(0, at), ...late, ...rest.slice(at)]);
  }
  for (const [p, list] of mar) {
    if (list.length < 2) continue;
    const P = node.get(p);
    // spouses that themselves have other marriages are L5 exceptions
    const plain = list.filter((m) => (mar.get(m.q)?.length ?? 0) === 1);
    if ((mar.get(p).length >= 2) && list.every((m) => node.get(m.q) && Math.abs(node.get(m.q).y - P.y) < 1)) {
      // Rule M (DECISIONS §8.7, §11.4): marriage order left to right, the first ceil(k/2) on the hub's left
      // (only when p is the hub, with spouses who have no other marriage: L5 moves secondary hubs).
      const isHub = list.every((m) => (mar.get(m.q)?.length ?? 0) < list.length);
      if (isHub && plain.length === list.length) {
        const nl = Math.ceil(list.length / 2);
        const xs = list.map((m) => node.get(m.q).x);
        const ok = xs.every((x, i) => (i < nl ? x < P.x : x > P.x) && (i === 0 || x > xs[i - 1]));
        if (!ok) add("rv2-hub-order", `${nm(p)}: spouses ${list.map((m) => nm(m.q)).join(", ")} stand ${list.map((m) => (node.get(m.q).x > P.x ? "R" : "L") + Math.round(Math.abs(node.get(m.q).x - P.x))).join(" ")}`);
      }
    }
    // marriage number badges must follow the order
    list.forEach((m, i) => {
      const c = L.couples.find((c) => (c.a === p && c.b === m.q) || (c.b === p && c.a === m.q));
      const no = c?.marriageNo?.[p];
      if (no != null && no !== i + 1) add("rv2-marriage-no", `${nm(p)} = ${nm(m.q)}: badge ${no}, expected ${i + 1} (keys ${list.map((x) => x.key).join(",")})`);
      // a marriage that ended before another one started must not get the higher number
      for (const o of list) if (o !== m && m.end && o.key !== "~" && m.end <= o.key && list.indexOf(m) > list.indexOf(o)) add("rv2-ended-after-later", `${nm(p)}: marriage to ${nm(m.q)} ended ${m.end} but is ordered after the one to ${nm(o.q)} (${o.key})`);
    });
  }
  // L2 husband left for 2-person couples standing side by side
  for (const c of L.couples) {
    if (c.route) continue;
    const a = node.get(c.a), b = node.get(c.b);
    if (!a || !b) continue;
    const [m, w] = g(c.a) === "male" && g(c.b) === "female" ? [a, b] : g(c.b) === "male" && g(c.a) === "female" ? [b, a] : [null, null];
    if (m && w && (mar.get(m.id)?.length ?? 0) === 1 && (mar.get(w.id)?.length ?? 0) === 1 && m.x > w.x) add("rv2-wife-left", `${nm(w.id)} stands left of her husband ${nm(m.id)}`);
  }
  // an arc passing over a person who is not married to either end (reads as if that person were in the marriage)
  for (const c of L.couples) {
    if (!c.route) continue;
    const lo = Math.min(c.route.x1, c.route.x2), hi = Math.max(c.route.x1, c.route.x2);
    const y = node.get(c.a)?.y;
    const under = L.nodes.filter((n) => Math.abs(n.y - y) < 1 && n.id !== c.a && n.id !== c.b && n.x + NODE_W > lo + 1 && n.x < hi - 1);
    // A co-parent of either end (a shared child) is a partner, not a stranger.
    const coParent = (x, y) => [...(kidsOf.get(x) ?? [])].some((k) => (kidsOf.get(y) ?? new Set()).has(k));
    const strangers = under.filter((n) => !(mar.get(n.id) ?? []).some((m) => m.q === c.a || m.q === c.b) && !coParent(n.id, c.a) && !coParent(n.id, c.b));
    if (strangers.length) add("rv2-arc-over-stranger", `arc ${nm(c.a)}=${nm(c.b)} passes over ${strangers.map((n) => nm(n.id)).join(", ")} (not married to either)`);
  }
  // half-sibling groups of one person interleave (children of union A left and right of union B's)
  const fams = L.families.filter((f) => f.children.length);
  for (let i = 0; i < fams.length; i++)
    for (let j = i + 1; j < fams.length; j++) {
      const A = fams[i], B = fams[j];
      if (!A.parents.some((p) => B.parents.includes(p))) continue;
      const xa = A.children.map((c) => node.get(c)).filter(Boolean), xb = B.children.map((c) => node.get(c)).filter(Boolean);
      if (!xa.length || !xb.length || Math.abs(xa[0].y - xb[0].y) > 1) continue;
      const aLo = Math.min(...xa.map((n) => n.x)), aHi = Math.max(...xa.map((n) => n.x)), bLo = Math.min(...xb.map((n) => n.x)), bHi = Math.max(...xb.map((n) => n.x));
      if ((bLo > aLo && bLo < aHi) || (aLo > bLo && aLo < bHi)) add("rv2-halfsib-interleave", `children of [${A.parents.map(nm).join("+")}] and [${B.parents.map(nm).join("+")}] interleave`);
      // stem order vs group order
      if ((A.stemX - B.stemX) * ((aLo + aHi) / 2 - (bLo + bHi) / 2) < 0) add("rv2-groups-swapped", `[${A.parents.map(nm).join("+")}] stem is ${A.stemX < B.stemX ? "left" : "right"} of [${B.parents.map(nm).join("+")}] but its children are on the other side`);
    }
  // a child's card is nearer another union stem of one of its parents than its own (reads as the wrong mother)
  for (const f of fams) {
    for (const c of f.children) {
      const n = node.get(c);
      if (!n) continue;
      const cx = n.x + NODE_W / 2;
      const own = Math.abs(cx - f.stemX);
      for (const o of fams) {
        if (o === f || !o.parents.some((p) => f.parents.includes(p))) continue;
        if (Math.abs(o.barY - f.barY) > 60) continue;
        const ocx = o.children.map((k) => node.get(k)).filter(Boolean);
        if (!ocx.length || Math.abs(ocx[0].y - n.y) > 1) continue;
        if (Math.abs(cx - o.stemX) + 1 < own && (cx < Math.min(f.barLo, f.stemX) + 1 || cx > Math.max(f.barHi, f.stemX) - 1 || true) && Math.abs(cx - o.stemX) < NODE_W / 2) add("rv2-under-other-union", `${nm(c)} (child of ${f.parents.map(nm).join("+")}) stands right under the stem of ${o.parents.map(nm).join("+")}`);
      }
    }
  }
  // an L-shaped stem (bar only on one side) ending right above a card that is not its child:
  // the eye follows the vertical down to that card
  for (const f of fams) {
    const kids = f.children.map((k) => node.get(k)).filter(Boolean);
    if (!kids.length) continue;
    const yc = kids[0].y;
    const oneSided = f.stemX <= f.barLo + 1 || f.stemX >= f.barHi - 1;
    if (!oneSided) continue;
    const below = L.nodes.find((n) => Math.abs(n.y - yc) < 1 && f.stemX > n.x + 4 && f.stemX < n.x + NODE_W - 4);
    if (below && !f.children.includes(below.id)) add("rv2-stem-points-at-stranger", `stem of [${f.parents.map(nm).join("+")}] turns at the bar right above ${nm(below.id)}, who is not their child`);
  }
  const nr = (L.refs ?? []).length;
  if (nr) add("info-rv2-refs", `${nr} reference card(s): ${(L.refs ?? []).map((r) => nm(r.id)).join(", ")}`);
  const nx = (L.extraParents ?? []).length;
  if (nx) add("info-rv2-chips", `${nx} chip(s): ${(L.extraParents ?? []).map((e) => `${nm(e.child)}<-${e.kind}:${e.parents.map(nm).join("+")}`).join("; ")}`);
  return out;
}


// Semantic checks by the adversarial reviewer (harness/review-1.mjs), shared here.
export function semantic(L, people, rels) {
  useGeo(L);
  const out = [];
  const add = (kind, msg) => out.push({ kind, msg });
  const pById = new Map(people.map((p) => [p.id, p]));
  const nm = (id) => pById.get(id)?.name ?? `#${id}`;
  const cnt = new Map();
  for (const n of L.nodes) cnt.set(n.id, (cnt.get(n.id) ?? 0) + 1);
  for (const p of people) if (!cnt.has(p.id)) add("person-missing", nm(p.id));
  for (const [id, c] of cnt) if (c > 1) add("person-twice", nm(id));
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  const parentsOf = new Map();
  for (const r of rels) if (r.type === "parent_child" && pById.has(r.person_a) && pById.has(r.person_b)) (parentsOf.get(r.person_b) ?? parentsOf.set(r.person_b, []).get(r.person_b)).push(r.person_a);
  // every parent edge is drawn somewhere
  for (const r of rels) {
    if (r.type !== "parent_child" || !pById.has(r.person_a) || !pById.has(r.person_b) || r.person_a === r.person_b) continue;
    const p = r.person_a, c = r.person_b;
    const ok = L.families.some((f) => f.parents.includes(p) && (f.children.includes(c) || (f.refs ?? []).some((q) => q.id === c))) || (L.extraParents ?? []).some((e) => e.child === c && e.parents.includes(p));
    if (!ok) add("edge-lost", `${nm(p)} -> ${nm(c)} has no connector or chip`);
  }
  // each family only lists real parents of each child
  const primaryOf = new Map();
  for (const f of L.families) {
    for (const c of [...f.children, ...(f.refs ?? []).map((q) => q.id)]) {
      for (const p of f.parents) if (!(parentsOf.get(c) ?? []).includes(p)) add("wrong-parent", `[${f.parents.map(nm).join("+")}] drops to ${nm(c)} but ${nm(p)} is not a recorded parent`);
      if (!f.secondary) {
        if (primaryOf.has(c)) add("child-in-two-primary", `${nm(c)} hangs from [${primaryOf.get(c)}] and [${f.parents.map(nm).join("+")}]`);
        else primaryOf.set(c, f.parents.map(nm).join("+"));
      }
    }
    if (f.secondary && f.dropX) f.children.forEach((c, i) => { const k = byId.get(c); if (k && (f.dropX[i] < k.x || f.dropX[i] > k.x + NODE_W)) add("secondary-drop-off-card", `${nm(c)}`); });
    // the bar must reach every drop (including refs)
    for (const q of f.refs ?? []) if (q.x < f.barLo - 0.5 || q.x > f.barHi + 0.5) add("ref-drop-off-bar", `[${f.parents.map(nm).join("+")}] ref ${nm(q.id)}`);
  }
  // every marriage between two drawn people is drawn once
  for (const r of rels) {
    if (r.type !== "spouse" || !byId.has(r.person_a) || !byId.has(r.person_b)) continue;
    const n = L.couples.filter((c) => (c.a === r.person_a && c.b === r.person_b) || (c.a === r.person_b && c.b === r.person_a)).length;
    if (n !== 1) add("marriage-drawn-" + n, `${nm(r.person_a)} = ${nm(r.person_b)}`);
  }
  // brackets: attached to their spouses; never crossing or merging with another bracket
  const br = [];
  for (const c of [...L.couples, ...(L.unions ?? [])]) {
    if (!c.route) continue;
    const a = byId.get(c.a), b = byId.get(c.b);
    const r = c.route;
    const inCard = (x, n) => n && x >= n.x - 0.5 && x <= n.x + NODE_W + 0.5;
    if (!((inCard(r.x1, a) && inCard(r.x2, b)) || (inCard(r.x1, b) && inCard(r.x2, a)))) add("bracket-misattached", `${nm(c.a)}=${nm(c.b)}`);
    // Over-arcs leave the card tops; co-parent connectors (V6) the card bottoms.
    if (a && Math.abs(r.top - (r.y < r.top ? a.y : a.y + NODE_H)) > 0.5) add("bracket-top-off", `${nm(c.a)}=${nm(c.b)}`);
    br.push({ c, lo: Math.min(r.x1, r.x2), hi: Math.max(r.x1, r.x2), y: r.y, top: r.top, xs: [r.x1, r.x2] });
  }
  for (const A of br)
    for (const B of br) {
      if (A === B) continue;
      if (Math.abs(A.top - B.top) > 1) continue;
      for (const x of A.xs) if (x > B.lo + 1 && x < B.hi - 1 && B.y > A.top + 0.5 && B.y < A.y - 0.5) add("bracket-crosses-bracket", `${nm(A.c.a)}=${nm(A.c.b)} spur crosses ${nm(B.c.a)}=${nm(B.c.b)}`);
      if (A.c.a < B.c.a && Math.abs(A.y - B.y) < 3 && !(A.hi < B.lo || B.hi < A.lo)) add("brackets-merge", `${nm(A.c.a)}=${nm(A.c.b)} / ${nm(B.c.a)}=${nm(B.c.b)}`);
    }
  // two different families' stems on one vertical
  const fam = L.families.filter((f) => f.children.length || f.refs?.length);
  for (let i = 0; i < fam.length; i++)
    for (let j = i + 1; j < fam.length; j++) {
      const A = fam[i], B = fam[j];
      if (Math.abs(A.stemX - B.stemX) > 6) continue;
      if ([...A.parents].sort().join() === [...B.parents].sort().join()) continue; // same couple: solid + dashed share a stem
      const a0 = Math.min(A.stemY, A.barY), a1 = Math.max(A.stemY, A.barY), b0 = Math.min(B.stemY, B.barY), b1 = Math.max(B.stemY, B.barY);
      if (Math.min(a1, b1) - Math.max(a0, b0) > 2) add("stems-merge", `[${A.parents.map(nm).join("+")}] and [${B.parents.map(nm).join("+")}] stems share x=${A.stemX.toFixed(0)}`);
    }
  // a stem running along a bracket's vertical of another couple (reads as that couple's children)
  for (const f of fam)
    for (const b of br) {
      const sameCouple = f.parents.length === 2 && f.parents.includes(b.c.a) && f.parents.includes(b.c.b);
      if (sameCouple) continue;
      for (const x of b.xs) if (Math.abs(f.stemX - x) < 4 && f.stemY < b.y - 0.5 && Math.abs(f.stemY - b.top) < 1) add("stem-on-bracket", `[${f.parents.map(nm).join("+")}] stem runs down ${nm(b.c.a)}=${nm(b.c.b)} bracket leg`);
    }
  // reference cards: no overlap with cards
  for (const q of L.refs ?? [])
    for (const n of L.nodes) if (Math.abs(n.y - q.y) < 1 && Math.abs(n.x - q.x) < NODE_W - 0.5) add("ref-overlap", `[= ${nm(q.id)}] overlaps ${nm(n.id)}`);
  // a marriage's spouses are adjacent, or bracketed
  return out;
}


export function summarize(issues, { info = false } = {}) {
  const c = {};
  for (const i of issues) if (info || !i.kind.startsWith("info-")) c[i.kind] = (c[i.kind] ?? 0) + 1;
  return c;
}

// ------------------------------------------------- folding pipeline
// TreeView's folding, run with the app's own code (`lib/lineage.ts`: foldGraph, hiddenFor, foldFamilies,
// withStandIns, splitStandIns, autoFold, placeFoldPills; DECISIONS §12.12-§12.14). Only TreeView's keep set, its
// chips' geometry and its pill size are mirrored here.

function maps(rels) {
  const c = new Map();
  const p = new Map();
  const s = new Map();
  for (const r of rels) {
    if (r.type === "parent_child") {
      (c.get(r.person_a) ?? c.set(r.person_a, []).get(r.person_a)).push(r.person_b);
      (p.get(r.person_b) ?? p.set(r.person_b, []).get(r.person_b)).push(r.person_a);
    } else if (r.type === "spouse") {
      (s.get(r.person_a) ?? s.set(r.person_a, []).get(r.person_a)).push(r.person_b);
      (s.get(r.person_b) ?? s.set(r.person_b, []).get(r.person_b)).push(r.person_a);
    }
  }
  return { childrenOf: c, parentsOf: p, spousesOf: s };
}

const sub = (people, rels, ids) => [people.filter((p) => ids.has(p.id)), rels.filter((r) => ids.has(r.person_a) && ids.has(r.person_b))];

/** TreeView's pill size (DECISIONS §8.4: 32 tall; 14/600 text and a 16 px chevron, estimated per character). */
export const pillSize = (f) => ({ w: Math.ceil(`${f.kids.length} anak`.length * 7.6 + 47), h: 32 });

/** TreeView's "ke-n" / "rujuk" chips (`coupleChips`) as pill obstacles: 18 tall, 8 px kept clear. */
export function chipObstacles(L) {
  const W = L.geometry?.nodeW ?? 184, H = L.geometry?.nodeH ?? 64;
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  const marriages = new Map();
  for (const c of L.couples) for (const id of [c.a, c.b]) marriages.set(id, (marriages.get(id) ?? 0) + 1);
  const out = [];
  for (const c of L.couples) {
    const a = byId.get(c.a), b = byId.get(c.b);
    if (!a || !b) continue;
    const hub = Object.keys(c.marriageNo ?? {}).map(Number).sort((p, q) => (marriages.get(q) ?? 0) - (marriages.get(p) ?? 0))[0];
    const no = hub != null ? c.marriageNo[hub] : null;
    const words = [no != null ? `ke-${no}` : null, c.rujuk !== undefined ? (c.rujuk ? `rujuk ${c.rujuk.slice(0, 4)}` : "rujuk") : null].filter(Boolean).join(" · ");
    if (!words) continue;
    const w = words.length * 6 + 16;
    const x = c.route ? c.route.x2 : (Math.min(a.x, b.x) + W + Math.max(a.x, b.x)) / 2;
    const y = c.route ? c.route.y + 4 : a.y + H + 4;
    out.push({ x1: x - w / 2, y1: y, x2: x + w / 2, y2: y + 18, pad: 8 });
  }
  return out;
}

/** What TreeView shows by default (chrome on): lineage mode + auto folding.
 * mode: "lineage" | "all" | "descendants" (Keturunan of `active`). viewW = usable canvas width. folds: the viewer's
 * own folds (TreeView `manualFolds`: person ids), which switch the automatic folding off. ranks: layout ranks
 * (redacted payloads). */
export function treeViewPipeline(people, rels, { mode = "lineage", viewW = 1076, mainId = null, active = null, layoutCalls, keepIds = [], geometry, folds = null, ranks } = {}) {
  const t0 = performance.now();
  let calls = 0;
  const layoutFn = (pp, rr) => {
    calls++;
    return computeTreeLayout(pp, rr, { ...(geometry ? { geometry } : {}), ...(ranks ? { ranks } : {}) });
  };
  const { parentsOf, spousesOf } = maps(rels);
  const graph = familyGraph(people, rels);
  const root = defaultRoot(graph);
  const lineage = mode === "lineage" && root != null ? lineageSet(graph, root) : null;
  const focusSet = mode === "descendants" && active != null ? descendantSet(graph, active) : null;
  const folded = lineage ? foldedFamilies(graph, lineage) : null;
  const baseVisible = people.filter((p) => (!lineage || lineage.has(p.id)) && (!focusSet || focusSet.has(p.id))).map((p) => p.id);
  // TreeView `view` and `fg`: the fold graph of the people in view (an in-law whose parents are outside the line has none here)
  const [viewP, viewR] = sub(people, rels, new Set(baseVisible));
  const fg = foldGraph(familyGraph(viewP, viewR));
  const open = layoutFn(viewP, viewR);
  const baseWidth = open.width;
  const anchor = mainId ?? root ?? null;
  let fold = new Set(folds ?? []);
  if (!folds && viewW && baseWidth > viewW * 1.5) {
    let keep = new Set();
    if (keepIds.length && keepOpen) keep = keepOpen(rels, [anchor, ...keepIds].filter((x) => x != null));
    else if (anchor != null) {
      const stack = [anchor];
      while (stack.length) {
        const x = stack.pop();
        if (keep.has(x)) continue;
        keep.add(x);
        for (const pp of parentsOf.get(x) ?? []) stack.push(pp);
      }
      for (const id of [...keep]) for (const sp of spousesOf.get(id) ?? []) keep.add(sp);
    }
    fold = autoFold(viewP, viewR, fg, open, { keep, maxWidth: viewW * 1.5, layout: layoutFn });
  }
  const hidden = hiddenFor(fold, fg);
  const visIds = new Set(baseVisible.filter((id) => !hidden.has(id)));
  const [vp, vr] = sub(people, rels, visIds);
  const families = foldFamilies(fold, hidden, visIds, fg);
  const raw = layoutFn(...withStandIns(vp, vr, families));
  const { layout: L, stems } = splitStandIns(raw, families);
  useGeo(L);
  // fold pills (TreeView foldPills): one per folded family, on its own stem, placed by the app's placeFoldPills
  const pills = placeFoldPills(L, families, stems, pillSize, chipObstacles(L));
  const ms = performance.now() - t0;
  if (layoutCalls) layoutCalls.n = calls;
  return { L, raw, vp, vr, root, lineage, focusSet, folded, fold, hidden, families, stems, pills, baseWidth, open, ms, calls, fg };
}

// ------------------------------------------------------------- render
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** HTML mirroring TreeView's world: SVG links under absolutely-placed cards.
 * Draws the v2 fields too (brackets, marriage numbers, unions, secondary
 * connectors, pedigree refs, twins) the way consumer-changes.patch does. */
export function renderHTML(title, L, { pills = [], issues = [], badges = new Map(), note = "", members = true, people = [] } = {}) {
  useGeo(L);
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  const lines = [];
  const drops = []; // drawn last, over a background halo, so a crossing reads as a crossing
  const labels = [];
  const cnt = (id) => L.couples.filter((x) => x.a === id || x.b === id).length;
  for (const c of L.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    if (!a || !b) continue;
    // "=" (DECISIONS §8.3): a 5 px line stroke with a 2 px canvas stroke over it.
    const dbl = (d) => `<path class="eq" d="${d}"/><path class="eqin" d="${d}"/>`;
    let mx, my;
    if (c.route) {
      // Bracket under the row (§11.4); the "ke-n" chip on the stem 4 px below the bracket.
      const r = c.route;
      lines.push(dbl(`M ${r.x1} ${r.top} V ${r.y} H ${r.x2} V ${r.top}`));
      mx = r.x2;
      my = r.y + 4 + 8;
    } else {
      const y = a.y + NODE_H / 2;
      const x1 = Math.min(a.x, b.x) + NODE_W;
      const x2 = Math.max(a.x, b.x);
      lines.push(dbl(`M ${x1} ${y} H ${x2}`));
      mx = (x1 + x2) / 2;
      my = a.y + NODE_H + 4 + 8;
    }
    // Number only from the side of the spouse with the most marriages (the hub).
    const hub = Object.keys(c.marriageNo ?? {}).map(Number).sort((x, y) => cnt(y) - cnt(x))[0];
    const words = [];
    if (hub != null) words.push(`ke-${c.marriageNo[hub]}`);
    if (c.rujuk !== undefined) words.push(c.rujuk ? `rujuk ${c.rujuk.slice(0, 4)}` : "rujuk");
    if (c.ended === "divorce" && members) words.push("cerai");
    if (c.ended === "death") words.push("hingga wafat");
    if (words.length) labels.push(`<span class="mno" style="left:${mx}px;top:${my}px">${words.join(" · ")}</span>`);
    if (c.ended === "divorce" && members && !c.route) {
      const y = a.y + NODE_H / 2;
      const xm = (Math.min(a.x, b.x) + NODE_W + Math.max(a.x, b.x)) / 2;
      lines.push(`<path class="tick" d="M ${xm - 4} ${y + 4} l 6 -8 M ${xm + 1} ${y + 4} l 6 -8"/>`);
    }
  }
  for (const u of L.unions ?? []) {
    if (u.route) lines.push(`<path class="union" d="M ${u.route.x1} ${u.route.top} V ${u.route.y} H ${u.route.x2} V ${u.route.top}" fill="none"/>`);
    else lines.push(`<line class="union" x1="${u.x1}" y1="${u.y}" x2="${u.x2}" y2="${u.y}"/>`);
  }
  for (const g of L.refCouples ?? []) lines.push(g.married ? `<path class="eq" d="M ${g.x1} ${g.y} H ${g.x2}"/><path class="eqin" d="M ${g.x1} ${g.y} H ${g.x2}"/>` : `<path class="union" d="M ${g.x1} ${g.y} H ${g.x2}"/>`);
  for (const g of L.ghostCouples ?? []) lines.push(`<line class="couple ghost" x1="${g.x1}" y1="${g.y}" x2="${g.x2}" y2="${g.y}"/>`);
  for (const f of L.families) {
    const r = 8;
    const lo = f.barLo;
    const hi = f.barHi;
    const outer = (x) => (Math.abs(x - lo) < 0.5 && hi - lo > 2 * r ? -1 : Math.abs(x - hi) < 0.5 && hi - lo > 2 * r ? 1 : 0);
    const barStart = Math.abs(f.stemX - lo) < 0.5 ? lo : lo + r;
    const barEnd = Math.abs(f.stemX - hi) < 0.5 ? hi : hi - r;
    const stemD = `M ${f.stemX} ${f.stemY} V ${f.barY}`;
    const barD = hi - lo > 0.5 ? `M ${barStart} ${f.barY} H ${barEnd}` : "";
    lines.push(`<path class="parent${f.dashed ? " ghost" : ""}" d="${stemD} ${barD}"/>`);
    for (const q of f.refs ?? []) drops.push(`<path class="halo" d="M ${q.x} ${f.barY} V ${q.y}"/><path class="parent" d="M ${q.x} ${f.barY} V ${q.y}"/>`);
    for (const cid of f.children) {
      const child = byId.get(cid);
      if (!child) continue;
      const x = child.x + NODE_W / 2;
      const cy = child.y;
      const side = Math.abs(x - f.stemX) < 0.5 ? 0 : outer(x);
      const d = side === 0 ? `M ${x} ${f.barY} V ${cy}` : `M ${x - side * r} ${f.barY} Q ${x} ${f.barY} ${x} ${f.barY + r} V ${cy}`;
      drops.push(`<path class="halo" d="${d}"/><path class="parent" d="${d}"/>`);
      // Adopted (V9, members only): an open ring where the drop leaves the bar, and "angkat".
      if (members && f.adopted.includes(cid)) {
        drops.push(`<circle class="ring" cx="${x}" cy="${f.barY + 6}" r="5"/>`);
        labels.push(`<span class="chip" style="left:${x + 30}px;top:${f.barY + 22}px">angkat</span>`);
      }
    }
  }
  lines.push(...drops);
  const card = (n, extra = "", sub = null, box = null) => {
    const p = n.person;
    const g = (p.gender || "").startsWith("m") ? "male" : (p.gender || "").startsWith("f") ? "female" : "genderless";
    const span = [p.birth_date?.slice(0, 4), p.death_date?.slice(0, 4)].filter(Boolean).join(" – ");
    const ini = p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
    const badge = badges.get(n.id) ? `<span class="fam">+${badges.get(n.id)}</span>` : "";
    const twin = n.twin != null ? `<span class="twin">kembar</span>` : "";
    const size = box ? `;width:${box.w ?? NODE_W}px;height:${box.h ?? NODE_H}px` : ""; // reference cards: the normal card size (§12.1)
    return `<div class="card ${g}${p.is_living ? "" : " dead"}${extra}" style="left:${n.x}px;top:${n.y}px${size}">${badge}${twin}<span class="av">${esc(ini)}</span><span class="tx"><b>${esc(p.name)}</b><i>${esc(sub ?? (span || (p.birth_order ? "anak ke-" + p.birth_order : "")) + " · #" + n.id)}</i></span></div>`;
  };
  const cards = L.nodes.map((n) => card(n)).join("\n");
  const pById = new Map([...people.map((p) => [p.id, p]), ...L.nodes.map((n) => [n.id, n.person])]);
  const refName = (q) => (q.ids ?? [q.id]).map((id) => pById.get(id)?.name ?? "#" + id).join(" & ");
  const refs = (L.refs ?? []).map((q) => card({ id: q.id, person: { ...(pById.get(q.id) ?? { gender: "", is_living: true }), name: refName(q) }, x: q.x, y: q.y }, " ref", "↗ sudah tampil", q)).join("\n");
  const ph = (L.placeholders ?? []).map((q) => `<div class="card ghostbox" style="left:${q.x}px;top:${q.y}px">${q.role === "father" ? "Ayah belum diisi" : "Ibu belum diisi"}</div>`).join("\n");
  // a folded family keeps its stem, from the parents' line to the pill (TreeView); a pill in the stand-in's slot is
  // reached by the family's own line (stem, bar, drop: placeFoldPills `path`)
  const pillStems = pills
    .filter((q) => q.stemY != null && q.y > q.stemY + 0.5)
    .map((q) => (q.path?.length > 2 ? `<path class="parent" d="M ${q.path.map(([x, y]) => `${x} ${y}`).join(" L ")}"/>` : `<path class="parent" d="M ${q.x} ${q.stemY} V ${q.y}"/>`))
    .join("");
  const pl = pills.map((q) => `<div class="pill" style="left:${q.x}px;top:${q.y}px">${q.children} anak ▾</div>`).join("\n");
  const iss = issues.length ? `<ol class="iss">${issues.map((i) => `<li><b>${esc(i.kind)}</b> ${esc(i.msg)}</li>`).join("")}</ol>` : `<p class="ok">no issues detected</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{margin:0;font:13px/1.3 -apple-system,Segoe UI,Roboto,sans-serif;background:#f6f5f0;color:#1b1f1a}
h1{font-size:16px;margin:10px 14px 2px} .note{margin:0 14px 6px;color:#696459}
.world{position:relative;width:${L.width}px;height:${L.height}px;background-image:radial-gradient(rgba(27,31,26,.08) 1px,transparent 1px);background-size:20px 20px}
svg{position:absolute;left:0;top:0;overflow:visible}
.eq{stroke:#8f8775;stroke-width:5;fill:none} .eqin{stroke:#f6f5f0;stroke-width:2;fill:none} .tick{stroke:#8f8775;stroke-width:1.5;fill:none} .couple{stroke:#8f8775;stroke-width:2;fill:none} .parent{stroke:#c4bca9;stroke-width:1.5;fill:none} .adopted{stroke-dasharray:4 4} .ghost{stroke-dasharray:4 4;opacity:.7}
.halo{stroke:#f6f5f0;stroke-width:6;fill:none} .union{stroke:#c4bca9;stroke-width:1.5;fill:none}
.ring{stroke:#a39a86;stroke-width:1.5;fill:#f6f5f0} .chip.ref{border-color:#a39a86;background:#fbfaf6}
.card{position:absolute;box-sizing:border-box;width:${NODE_W}px;height:${NODE_H}px;display:flex;align-items:center;gap:8px;padding:0 10px 0 8px;border-radius:12px;background:#fff;border:1px solid #e6e2d8;box-shadow:0 1px 2px rgba(20,30,24,.06)}
.card.dead{background:#f2f0ea;border-style:dashed;border-color:#d4cec0}
.card.ref{background:#f6f5f0;border:1.5px solid #a39a86} .card.ref .av{display:none} .card.ref .tx b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;color:#4a4a42}
.av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:600;font-size:12px;flex-shrink:0;--c:#7d786c;color:var(--c);background:color-mix(in srgb,var(--c) 14%,#fff);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--c) 45%,transparent)}
.male .av{--c:#3f7d68} .female .av{--c:#b0664c}
.tx{display:grid;min-width:0} .tx b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .tx i{font-style:normal;font-size:11px;color:#696459}
.ghostbox{border:1.5px dashed #d4cec0;background:rgba(255,255,255,.55);color:#696459;font-size:12px}
.pill{position:absolute;transform:translateX(-50%);height:26px;padding:0 10px;border-radius:99px;border:1px solid #e8d9ad;background:#f5ecd6;font-size:12px;font-weight:600;display:flex;align-items:center}
.fam{position:absolute;top:-9px;left:10px;height:18px;padding:0 6px;border-radius:99px;background:#fff;border:1px solid #58ad86;color:#16563d;font-size:10px;font-weight:700}
.twin{position:absolute;top:-9px;right:10px;height:16px;padding:0 6px;border-radius:99px;background:#eef3fb;border:1px solid #9db3d6;color:#34507a;font-size:10px;font-weight:600}
.mno,.chip,.div{position:absolute;transform:translate(-50%,-50%);font-size:10px;font-weight:700;border-radius:99px;padding:0 5px;line-height:15px}
.mno{background:#fff;border:1px solid #c19a45;color:#7a5c1c} .chip{background:#fff;border:1px solid #b9ae95;color:#5d5544;font-weight:600} .div{color:#7a5c1c;background:#f6f5f0}
.iss{margin:8px 14px;padding-left:18px;color:#b0412a;max-width:1200px} .ok{margin:8px 14px;color:#1d7150}
</style></head><body><h1>${esc(title)}</h1><p class="note">${esc(note)} · ${L.nodes.length} cards · ${Math.round(L.width)}×${Math.round(L.height)}px</p>
<div class="world"><svg width="${L.width}" height="${L.height}">${lines.join("")}${pillStems}</svg>${cards}${refs}${ph}${pl}${labels.join("")}</div>${iss}</body></html>`;
}

export { computeTreeLayout, computePedigreeLayout, NODE_W, NODE_H, familyGraph, defaultRoot, lineageSet };
