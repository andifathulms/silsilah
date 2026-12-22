// Layout engine tests: one fixture per family structure, asserting the
// invariants in ENGINE.md ("Invariants"). Runs on Node 22.6+ and 25:
//
//   node --experimental-strip-types --test tree-layout.test.mjs
//
// (Node >= 23.6 strips types without the flag; the flag is harmless there.)
// Imports: ./tree-layout.ts (the engine), ./test-fixtures/fam.mjs (family DSL and
// the synthetic big family) and ./test-fixtures/scenarios.mjs (the fixtures).
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTreeLayout, computePedigreeLayout, keepOpen, layoutShift, GEOMETRY_FULL, GEOMETRY_COMPACT, GEOMETRY_LEGACY } from "./tree-layout.ts";
import { scenarios, rahmanRedacted } from "./test-fixtures/scenarios.mjs";
import { Fam, bigFamily, rng } from "./test-fixtures/fam.mjs";

// Every fixture runs under the three presets (DECISIONS §11.7: FULL and COMPACT; LEGACY = today's cards).
const PRESETS = { legacy: GEOMETRY_LEGACY, full: GEOMETRY_FULL, compact: GEOMETRY_COMPACT };
// Geometry of the layout under test (set by geo(L) at the top of every check).
let NODE_W = 184;
let NODE_H = 64;
let COUPLE_GAP = 14;
const geo = (L) => {
  NODE_W = L.geometry.nodeW;
  NODE_H = L.geometry.nodeH;
  COUPLE_GAP = Math.min(L.geometry.coupleGap, L.geometry.blockGap); // the smallest gap two cards may have
};
const byName = (people) => [...people].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id));

/** Crossings allowed per fixture (ENGINE.md, "Trade-offs"). Since fix round 2
 * a bar that would cross another family's stem or drop becomes a reference
 * card (rule S3c), so every fixture must have 0. */
const CROSSING_BUDGET = {};
/** Fixtures where a wife may stand left of her husband: the L28 facing flip
 * (same-tree bridges: cousin and cross-generation marriage; a couple joining
 * two families in the opposite gender direction of an earlier couple). */
const L28 = new Set(["r04-double-cousin-turun-ranjang", "r08-15-generations-crossgen-top", "r17-three-siblings-into-one-family"]);

function graph(rels) {
  const parents = new Map();
  const spouses = new Map();
  for (const r of rels) {
    if (r.type === "parent_child") (parents.get(r.person_b) ?? parents.set(r.person_b, []).get(r.person_b)).push(r.person_a);
    else (spouses.get(r.person_a) ?? spouses.set(r.person_a, []).get(r.person_a)).push(r.person_b), (spouses.get(r.person_b) ?? spouses.set(r.person_b, []).get(r.person_b)).push(r.person_a);
  }
  return { parents, spouses };
}

const inside = (x, n) => x > n.x + 0.5 && x < n.x + (n.w ?? NODE_W) - 0.5;
const within = (y, n) => y > n.y + 0.5 && y < n.y + (n.h ?? NODE_H) - 0.5;
/** Cards and reference cards as boxes: a reference card has the normal card size (DECISIONS §12.1), so lines keep off it too. */
const cardBoxes = (L) => [...L.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, w: NODE_W, h: NODE_H })), ...(L.refs ?? []).map((r) => ({ id: r.id, ref: true, x: r.x, y: r.y, w: r.w, h: r.h }))];

/** Hard invariants of the main tree. Returns a list of violations (empty = pass). */
function invariants(L, people, rels) {
  geo(L);
  const bad = [];
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  const { parents, spouses } = graph(rels);
  // I1 every person exactly once
  if (L.nodes.length !== people.length || byId.size !== people.length) bad.push(`I1 ${L.nodes.length} cards for ${people.length} people`);
  // I2 no overlap, couple gap at least (cards and reference cards)
  const boxes = [...L.nodes, ...(L.refs ?? [])];
  const rows = new Map();
  for (const b of boxes) (rows.get(Math.round(b.y)) ?? rows.set(Math.round(b.y), []).get(Math.round(b.y))).push(b);
  for (const row of rows.values()) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) if (row[i].x - row[i - 1].x - NODE_W < COUPLE_GAP - 0.5) bad.push(`I2 overlap at y=${row[i].y}`);
  }
  // I3 married couples on one row; I4 a straight couple line never passes behind a card
  for (const c of L.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    if (Math.abs(a.y - b.y) > 0.5) bad.push(`I3 spouses ${c.a},${c.b} on different rows`);
    if (c.route) {
      // Bracket under the row (DECISIONS §11.4): from the hub's spur down to
      // its lane, across to the spouse's bottom centre; never through a card
      // or along a bar, never sharing a lane with another bracket.
      const r = c.route;
      const lo = Math.min(r.x1, r.x2);
      const hi = Math.max(r.x1, r.x2);
      if (!(r.y > r.top) || Math.abs(r.top - (a.y + NODE_H)) > 0.5) bad.push(`I4 bracket ${c.a}-${c.b} not under the cards`);
      const [hub, sp] = Math.abs(r.x2 - (a.x + NODE_W / 2)) < 0.5 ? [b, a] : [a, b];
      if (Math.abs(r.x2 - (sp.x + NODE_W / 2)) > 0.5 || Math.abs(Math.abs(r.x1 - (hub.x + NODE_W / 2)) - 0.3 * NODE_W) > 0.5) bad.push(`I4 bracket ${c.a}-${c.b} not at the spouse's centre and the hub's 30 % spur`);
      for (const n of cardBoxes(L)) {
        if (n.x < hi && n.x + n.w > lo && r.y > n.y - 0.5 && r.y < n.y + n.h + 0.5) bad.push(`I4 bracket ${c.a}-${c.b} through ${n.ref ? "reference " : ""}card ${n.id}`);
        if ([r.x1, r.x2].some((x) => inside(x, n)) && n.y < r.y - 0.5 && n.y + n.h > r.top + 0.5) bad.push(`I4 bracket leg ${c.a}-${c.b} through ${n.ref ? "reference " : ""}card ${n.id}`);
      }
      for (const f of L.families) if (Math.abs(f.barY - r.y) < 6 && f.barHi > lo && f.barLo < hi) bad.push(`I4 bracket ${c.a}-${c.b} runs along a bar`);
      for (const o of [...L.couples, ...(L.unions ?? [])]) if (o !== c && o.route && Math.abs(o.route.y - r.y) < 0.5 && Math.min(o.route.x1, o.route.x2) < hi - 0.5 && Math.max(o.route.x1, o.route.x2) > lo + 0.5) bad.push(`I4 bracket ${c.a}-${c.b} shares a lane with ${o.a}-${o.b}`);
    } else {
      const x1 = Math.min(a.x, b.x) + NODE_W;
      const x2 = Math.max(a.x, b.x);
      for (const n of cardBoxes(L)) if (Math.abs(n.y - a.y) < 0.5 && (n.ref || (n.id !== c.a && n.id !== c.b)) && n.x + n.w > x1 + 0.5 && n.x < x2 - 0.5) bad.push(`I4 couple line ${c.a}-${c.b} behind ${n.ref ? "reference " : ""}card ${n.id}`);
    }
  }
  for (const f of L.families) {
    const ps = f.parents.map((id) => byId.get(id));
    const kids = f.children.map((id) => byId.get(id));
    // I5 at most two parents; parents on one row; children strictly below
    if (f.secondary || f.dropX || f.label) bad.push(`I5 ${f.key}: a second line to a child (DECISIONS: one place per person; secondary families live in secondaryFamilies)`);
    if (f.parents.length > 2) bad.push(`I5 family ${f.key} has ${f.parents.length} parents`);
    if (new Set(ps.map((p) => Math.round(p.y))).size > 1) bad.push(`I5 parents of ${f.key} on different rows`);
    for (const k of kids) if (k.y <= ps[0].y) bad.push(`I5 child ${k.id} not below ${f.key}`);
    // I6 no stem, bar or drop through a card or a reference card (§12.1: reference cards are full-size)
    for (const n of cardBoxes(L)) {
      if (!n.ref && f.parents.includes(n.id)) continue;
      const top = Math.min(f.stemY, f.barY);
      const bot = Math.max(f.stemY, f.barY);
      const what = n.ref ? "reference card" : "card";
      if (inside(f.stemX, n) && n.y < bot - 0.5 && n.y + n.h > top + 0.5) bad.push(`I6 stem of ${f.key} through ${what} ${n.id}`);
      if (within(f.barY, n) && n.x < f.barHi - 0.5 && n.x + n.w > f.barLo + 0.5) bad.push(`I6 bar of ${f.key} through ${what} ${n.id}`);
    }
    f.children.forEach((cid, i) => {
      const k = byId.get(cid);
      const x = f.dropX ? f.dropX[i] : k.x + NODE_W / 2;
      for (const n of cardBoxes(L)) if ((n.ref || n.id !== cid) && inside(x, n) && n.y < k.y - 0.5 && n.y + n.h > f.barY + 0.5) bad.push(`I6 drop ${f.key}->${cid} through ${n.ref ? "reference card" : "card"} ${n.id}`);
      // I7 the bar reaches every drop
      if (!f.secondary && (x < f.barLo - 0.5 || x > f.barHi + 0.5)) bad.push(`I7 drop ${f.key}->${cid} outside its bar`);
    });
    // I6/I7 for the drops to the family's reference cards: they end on the card's top, reach the bar, cross no other card
    for (const q of f.refs ?? []) {
      if (q.w !== NODE_W || q.h !== NODE_H) bad.push(`I6 reference drop ${f.key}->${q.id}: card ${q.w}x${q.h}, not ${NODE_W}x${NODE_H}`);
      for (const n of cardBoxes(L)) if (!(n.ref && n.id === q.id && Math.abs(n.y - q.y) < 0.5) && inside(q.x, n) && n.y < q.y - 0.5 && n.y + n.h > f.barY + 0.5) bad.push(`I6 reference drop ${f.key}->${q.id} through card ${n.id}`);
      if (q.x < f.barLo - 0.5 || q.x > f.barHi + 0.5) bad.push(`I7 reference drop ${f.key}->${q.id} outside its bar`);
    }
    // I8 the stem starts at the parents: couple-line middle, bracket, or a parent's bottom
    const py = ps[0].y;
    const okY = [py + NODE_H / 2, py + NODE_H];
    const rt = L.couples.find((c) => f.parents.length === 2 && f.parents.includes(c.a) && f.parents.includes(c.b) && c.route)?.route ?? (L.unions ?? []).find((u) => f.parents.includes(u.a) && f.parents.includes(u.b) && u.route)?.route;
    if (rt) okY.push(rt.y);
    if (!okY.some((y) => Math.abs(y - f.stemY) < 0.5)) bad.push(`I8 stem of ${f.key} starts in mid-air (y=${f.stemY})`);
    if (f.parents.length === 1 && !inside(f.stemX, ps[0])) bad.push(`I8 single-parent stem of ${f.key} not under the parent`);
    // I9 twins (same `twin`) side by side within their family
    const order = [...f.children].sort((a, b) => byId.get(a).x - byId.get(b).x);
    const tw = new Map();
    order.forEach((c, i) => byId.get(c).twin != null && (tw.get(byId.get(c).twin) ?? tw.set(byId.get(c).twin, []).get(byId.get(c).twin)).push(i));
    for (const idx of tw.values()) if (idx[idx.length - 1] - idx[0] !== idx.length - 1) bad.push(`I9 twins apart in ${f.key}`);
    // I10 birth order among the family's own children (not cross, not bridge couples)
    if (!f.secondary) {
      const inL = new Set(L.nodes.map((n) => n.id));
      const bridge = (c) => (spouses.get(c) ?? []).some((s) => inL.has(s) && (parents.get(s) ?? []).some((p) => inL.has(p)));
      // A bridge's twins move with it as one unit (B3).
      const bridgeTwin = (c) => byId.get(c).twin != null && order.some((d) => d !== c && byId.get(d).twin === byId.get(c).twin && bridge(d));
      const own = order.filter((c) => !(f.crossChildren ?? []).includes(c) && !bridge(c) && !bridgeTwin(c)).map((c) => byId.get(c).person);
      if (own.every((p) => p.birth_order != null || p.birth_date)) {
        // Twins born the same day with no distinct birth_order may stand in
        // any order among themselves (K4: a married twin faces their spouse).
        const tie = (x, y) => (byId.get(x.id).twin != null && byId.get(x.id).twin === byId.get(y.id).twin && (x.birth_order ?? null) === (y.birth_order ?? null) ? 0 : x.id - y.id);
        const cmp = (x, y) => (x.birth_order != null && y.birth_order != null && x.birth_order !== y.birth_order ? x.birth_order - y.birth_order : (x.birth_order == null) !== (y.birth_order == null) ? 0 : (x.birth_date ?? "~") < (y.birth_date ?? "~") ? -1 : (x.birth_date ?? "~") > (y.birth_date ?? "~") ? 1 : tie(x, y));
        for (let i = 1; i < own.length; i++) if (cmp(own[i - 1], own[i]) > 0) bad.push(`I10 birth order in ${f.key}: ${own[i - 1].name} before ${own[i].name}`);
      }
    }
  }
  // I11 no two families' stems on one vertical (B2: a single parent's child
  // never hangs from a marriage's stem)
  const stems = L.families.filter((f) => f.children.length || f.refs?.length);
  for (let i = 0; i < stems.length; i++)
    for (let j = i + 1; j < stems.length; j++) {
      const A = stems[i];
      const B = stems[j];
      if (Math.abs(A.stemX - B.stemX) > 6) continue;
      const lo = Math.max(Math.min(A.stemY, A.barY), Math.min(B.stemY, B.barY));
      const hi = Math.min(Math.max(A.stemY, A.barY), Math.max(B.stemY, B.barY));
      if (hi - lo > 2) bad.push(`I11 stems of ${A.key} and ${B.key} share x=${A.stemX}`);
    }
  // I12 every recorded parent edge is a drop, a reference drop, or panel data (extraParents)
  for (const [c, ps] of parents)
    for (const p of ps) {
      if (!byId.has(c) || !byId.has(p)) continue;
      const drawn = L.families.some((f) => f.parents.includes(p) && (f.children.includes(c) || (f.refs ?? []).some((q) => q.id === c))) || (L.extraParents ?? []).some((e) => e.child === c && e.parents.includes(p));
      if (!drawn) bad.push(`I12 parent ${p} of ${c} neither drawn nor listed in extraParents`);
    }
  // I13 (K2) no stem turns at its bar right above a card that is not its child,
  // and no child stands right under another union stem of one of its parents.
  const fams = L.families.filter((f) => f.children.length);
  for (const f of fams) {
    const kids = f.children.map((k) => byId.get(k));
    const yc = kids[0].y;
    if (f.stemX <= f.barLo + 1 || f.stemX >= f.barHi - 1) {
      const below = L.nodes.find((n) => Math.abs(n.y - yc) < 1 && f.stemX > n.x + 4 && f.stemX < n.x + NODE_W - 4);
      if (below && !f.children.includes(below.id)) bad.push(`I13 stem of ${f.key} turns right above ${below.id}, not its child`);
    }
    for (const k of kids) {
      const x = k.x + NODE_W / 2;
      for (const o of fams) {
        if (o === f || !o.parents.some((p) => f.parents.includes(p)) || Math.abs(o.barY - f.barY) > 60) continue;
        const oy = byId.get(o.children[0]).y;
        if (Math.abs(oy - k.y) < 1 && Math.abs(x - o.stemX) + 1 < Math.abs(x - f.stemX) && Math.abs(x - o.stemX) < NODE_W / 2) bad.push(`I13 ${k.id} (of ${f.key}) stands under the stem of ${o.key}`);
      }
    }
  }
  // I14 rule M (DECISIONS §8.7, §11.4): a hub's spouses (none with another
  // marriage) stand in marriage order left to right, the first ceil(k/2) on the left.
  const ord = marriageOrder(rels, people);
  const coParent = new Set();
  for (const [c, ps] of parents) if (ps.length === 2 && !(spouses.get(ps[0]) ?? []).includes(ps[1])) ps.forEach((p) => coParent.add(p));
  for (const [p, list] of ord) {
    const P = byId.get(p);
    if (list.length < 2 || !P || coParent.has(p) || !list.every((m) => (ord.get(m.q)?.length ?? 0) === 1 && byId.get(m.q) && Math.abs(byId.get(m.q).y - P.y) < 1)) continue;
    const nl = Math.ceil(list.length / 2);
    const xs = list.map((m) => byId.get(m.q).x);
    if (!xs.every((x, i) => (i < nl ? x < P.x : x > P.x) && (i === 0 || x > xs[i - 1]))) bad.push(`I14 rule M order around ${p}`);
  }
  return bad;
}

/** Marriages per person in rule M order (an independent model of DECISIONS
 * §11.4, §12.6): the pair's FIRST wedding (A10), else the eldest shared child's
 * birth date (ended with children: that birth or the end date, whichever is
 * earlier), else (ended, childless) the end date, else ~; tie the first row id;
 * then A9: an ended marriage with no start date and no children stands before
 * every marriage that has not ended. The latest row says whether it ended. */
export function marriageOrder(rels, people) {
  const born = new Map(people.map((p) => [p.id, p.birth_date]));
  const kids = new Map();
  for (const r of rels) if (r.type === "parent_child") (kids.get(r.person_a) ?? kids.set(r.person_a, new Set()).get(r.person_a)).add(r.person_b);
  const pair = new Map();
  for (const r of [...rels].sort((x, y) => x.id - y.id)) {
    if (r.type !== "spouse") continue;
    const k = [r.person_a, r.person_b].sort((x, y) => x - y).join();
    const m = pair.get(k);
    if (!m) pair.set(k, { a: r.person_a, b: r.person_b, start: r.start_date, id: r.id, last: r });
    else {
      if (r.start_date && (!m.start || r.start_date < m.start)) m.start = r.start_date;
      if ((r.start_date ?? "") > (m.last.start_date ?? "") || ((r.start_date ?? "") === (m.last.start_date ?? "") && r.id > m.last.id)) m.last = r;
    }
  }
  const out = new Map();
  for (const m of pair.values()) {
    const ka = kids.get(m.a) ?? new Set();
    const sharedIds = [...(kids.get(m.b) ?? [])].filter((c) => ka.has(c));
    const shared = sharedIds.map((c) => born.get(c)).filter(Boolean).sort();
    const ended = !!(m.last.end_date || m.last.end_reason === "divorce" || m.last.end_reason === "death");
    const a9 = ended && !m.start && !sharedIds.length;
    // DECISIONS §12.6: ended, undated, with children: the eldest child's birth or the end date, whichever is earlier.
    const early = [shared[0], m.last.end_date].filter(Boolean).sort()[0];
    const key = m.start ?? (ended && sharedIds.length ? early : shared[0]) ?? (a9 ? m.last.end_date ?? "~" : "~");
    for (const [p, q] of [[m.a, m.b], [m.b, m.a]]) (out.get(p) ?? out.set(p, []).get(p)).push({ q, key, id: m.id, ended, a9 });
  }
  for (const [p, l] of out) {
    l.sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : x.id - y.id));
    const i = l.findIndex((m) => !m.ended);
    if (i < 0) continue;
    const late = l.filter((m, j) => j > i && m.a9);
    const rest = l.filter((m) => !late.includes(m));
    const at = rest.indexOf(l[i]);
    out.set(p, [...rest.slice(0, at), ...late, ...rest.slice(at)]);
  }
  return out;
}

/** Drops or stems that cross another family's bar (soft: budgeted per fixture). */
function crossings(L) {
  geo(L);
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  let n = 0;
  for (const A of L.families)
    for (const B of L.families) {
      if (A === B) continue;
      if (B.barY > Math.min(A.stemY, A.barY) + 0.5 && B.barY < Math.max(A.stemY, A.barY) - 0.5 && A.stemX > B.barLo + 0.5 && A.stemX < B.barHi - 0.5) n++;
      A.children.forEach((c, i) => {
        const k = byId.get(c);
        const x = A.dropX ? A.dropX[i] : k.x + NODE_W / 2;
        if (B.barY > A.barY + 0.5 && B.barY < k.y - 0.5 && x > B.barLo + 0.5 && x < B.barHi - 0.5) n++;
      });
    }
  return n;
}

function shuffled(arr, seed) {
  const R = rng(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const positions = (L) => JSON.stringify([...L.nodes].sort((a, b) => a.id - b.id).map((n) => [n.id, Math.round(n.x * 10), Math.round(n.y * 10)]));

for (const sc of scenarios) {
  for (const [pname, geometry] of Object.entries(PRESETS)) {
    if (sc.big && pname !== "legacy") continue; // wide600: once is enough (also in the 600-person test)
    test(`main tree: ${sc.id} [${pname}]`, () => {
      const f = sc.build();
      const people = byName(f.people);
      const L = computeTreeLayout(people, f.rels, { geometry });
      assert.equal(L.geometry.nodeW, geometry.nodeW);
      assert.deepEqual(invariants(L, people, f.rels), []);
      assert.ok(crossings(L) <= (CROSSING_BUDGET[sc.id] ?? 0), `crossings ${crossings(L)} > budget ${CROSSING_BUDGET[sc.id] ?? 0}`);
      // L2: husband left in a couple with no other union, except the L28 facing flip.
      if (!L28.has(sc.id)) {
        const unionsOf = new Map();
        const { parents } = graph(f.rels);
        const pairs = new Set(f.rels.filter((r) => r.type === "spouse").map((r) => [r.person_a, r.person_b].sort((x, y) => x - y).join()));
        for (const ps of parents.values()) if (ps.length === 2) pairs.add([...ps].sort((x, y) => x - y).join());
        for (const k of pairs) for (const x of k.split(",")) unionsOf.set(+x, (unionsOf.get(+x) ?? 0) + 1);
        const byId = new Map(L.nodes.map((n) => [n.id, n]));
        for (const c of L.couples) {
          const a = byId.get(c.a);
          const b = byId.get(c.b);
          if (unionsOf.get(c.a) !== 1 || unionsOf.get(c.b) !== 1) continue;
          const h = [a, b].find((n) => n.person.gender === "male");
          const w = [a, b].find((n) => n.person.gender === "female");
          if (h && w) assert.ok(h.x < w.x, `L2: ${w.person.name} stands left of her husband ${h.person.name}`);
        }
      }
      // Deterministic: input order (people by name, relationships in any order) does not matter.
      const L2 = computeTreeLayout(shuffled(f.people, 3), shuffled(f.rels, 5), { geometry });
      assert.equal(positions(L2), positions(L));
    });
  }
  if (sc.pedigreeOf)
    for (const [pname, geometry] of Object.entries(PRESETS))
    test(`Leluhur: ${sc.id} (${sc.pedigreeOf}) [${pname}]`, () => {
      const f = sc.build();
      const people = byName(f.people);
      const focus = people.find((p) => p.name === sc.pedigreeOf).id;
      const P = computePedigreeLayout(people, f.rels, focus, { geometry });
      geo(P);
      const byId = new Map(P.nodes.map((n) => [n.id, n]));
      assert.equal(byId.size, P.nodes.length, "a person drawn twice as a full card");
      const boxes = [...P.nodes, ...(P.placeholders ?? []), ...(P.refs ?? [])];
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++)
          assert.ok(!(Math.abs(boxes[i].y - boxes[j].y) < 1 && Math.abs(boxes[i].x - boxes[j].x) < NODE_W + COUPLE_GAP - 0.5), "pedigree boxes overlap");
      const refAt = new Map((P.refs ?? []).flatMap((r) => (r.ids ?? [r.id]).map((id) => [`${id}@${r.childId}`, r])));
      const { parents } = graph(f.rels);
      // Reference cards have the normal card size (§12.1); no stem runs through a card, an empty slot or a reference card.
      for (const r of P.refs ?? []) assert.deepEqual([r.w, r.h], [NODE_W, NODE_H], "reference card size");
      const sized = [...P.nodes.map((n) => ({ k: `card ${n.id}`, x: n.x, y: n.y, w: NODE_W, h: NODE_H })), ...(P.placeholders ?? []).map((q) => ({ k: `slot ${q.key}`, x: q.x, y: q.y, w: NODE_W, h: NODE_H })), ...(P.refs ?? []).map((r) => ({ k: `ref ${r.key}`, x: r.x, y: r.y, w: r.w, h: r.h }))];
      for (const fam of P.families) {
        const kid = byId.get(fam.children[0]);
        const y1 = kid ? kid.y : fam.barY;
        for (const b of sized) if (fam.stemX > b.x + 0.5 && fam.stemX < b.x + b.w - 0.5 && b.y < y1 - 0.5 && b.y + b.h > fam.stemY + 0.5) assert.fail(`stem to ${fam.children[0]} runs through ${b.k}`);
      }
      for (const fam of P.families) {
        const c = fam.children[0];
        const boxesOf = fam.parents.map((id) => refAt.get(`${id}@${c}`) ?? byId.get(id));
        assert.ok(boxesOf.every(Boolean), `a parent of ${c} has no card`);
        if (!fam.secondary && boxesOf.length) {
          const ph = (P.placeholders ?? []).filter((q) => q.childId === c);
          const lo = Math.min(...[...boxesOf, ...ph].map((b) => b.x));
          const hi = Math.max(...[...boxesOf, ...ph].map((b) => b.x)) + NODE_W;
          assert.ok(fam.stemX >= lo - 1 && fam.stemX <= hi + 1, `stem to ${c} detached from its parents`);
          const fa = boxesOf.find((b, i) => people.find((p) => p.id === fam.parents[i]).gender === "male");
          const mo = boxesOf.find((b, i) => people.find((p) => p.id === fam.parents[i]).gender === "female");
          if (fa && mo && fa !== mo) assert.ok(fa.x < mo.x, `father right of mother for ${c}`);
        }
        // Every recorded parent is a card, a reference card, or listed in extraParents (panel data; secondary parents are omitted from the drawing).
        const chip = (p) => (P.extraParents ?? []).some((e) => e.child === c && e.parents.includes(p));
        for (const p of parents.get(c) ?? []) assert.ok(byId.has(p) || refAt.has(`${p}@${c}`) || (P.refs ?? []).some((r) => r.id === p) || chip(p), `parent ${p} of ${c} not drawn`);
      }
    });
}

test("generations converge: 14-generation line, names sorting bottom-first, deep spouse ancestry", () => {
  const f = new Fam();
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const a = f.p("Z Pendiri", "male");
  const b = f.p("Z Pendiri Istri", "female");
  f.marry(a, b);
  const line = [];
  let par = [a, b];
  for (let g = 1; g <= 14; g++) {
    const c = f.kid(par, `${letters[14 - g]} gen${g}`, "male");
    const s = f.p(`${letters[14 - g]} gen${g} istri`, "female");
    f.marry(c, s);
    line.push(c);
    par = [c, s];
  }
  let anc = [f.p("Y anc0", "male"), f.p("Y anc0w", "female")];
  f.marry(anc[0], anc[1]);
  for (let k = 1; k <= 6; k++) {
    const c = f.kid(anc, `Y anc${k}`, k === 6 ? "female" : "male");
    if (k < 6) {
      const w = f.p(`Y anc${k}w`, "female");
      f.marry(c, w);
      anc = [c, w];
    } else anc = [c];
  }
  f.marry(line[0], anc[0]);
  const people = byName(f.people);
  const L = computeTreeLayout(people, f.rels);
  assert.deepEqual(invariants(L, people, f.rels), []);
  // The founders sit one row above their son (pulled down next to the bride's ancestry).
  const y = (id) => L.nodes.find((n) => n.id === id).y;
  assert.ok(y(line[0]) > y(a) && L.rowY.indexOf(y(line[0])) - L.rowY.indexOf(y(a)) === 1);
});

test("600 people: invariants, few crossings, fast", () => {
  const f = bigFamily(600, 7, 7);
  const people = byName(f.people);
  computeTreeLayout(people, f.rels);
  const t = performance.now();
  const L = computeTreeLayout(people, f.rels);
  const ms = performance.now() - t;
  assert.deepEqual(invariants(L, people, f.rels), []);
  assert.ok(crossings(L) <= 5, `crossings ${crossings(L)}`);
  assert.ok(ms < 250, `layout took ${ms.toFixed(0)} ms`);
});

test("stability: adding a child moves few cards once the camera follows layoutShift", () => {
  const f = bigFamily(600, 7, 7);
  const L = computeTreeLayout(f.people, f.rels);
  const R = rng(99);
  const couples = f.rels.filter((r) => r.type === "spouse");
  const moved = [];
  for (let s = 0; s < 12; s++) {
    const c = couples[Math.floor(R() * couples.length)];
    const g = new Fam();
    g.people = [...f.people];
    g.rels = [...f.rels];
    g.nextId = 1e6;
    g.nextRel = 1e6;
    g.kid([c.person_a, c.person_b], "Anak baru", "female", { born: "2025-01-01" });
    const sh = layoutShift(L, computeTreeLayout(g.people, g.rels));
    moved.push(sh.of - sh.still);
  }
  moved.sort((a, b) => a - b);
  // The round-1 engine moved a median of ~414 of 601 cards here.
  assert.ok(moved[Math.floor(moved.length / 2)] <= 120, `median moved ${moved[Math.floor(moved.length / 2)]}`);
});

test("keepOpen keeps the person, their ancestors and spouses", () => {
  const f = new Fam();
  const g1 = f.p("Kakek", "male");
  const g2 = f.p("Nenek", "female");
  f.marry(g1, g2);
  const a = f.kid([g1, g2], "Ayah", "male");
  const m = f.p("Ibu", "female");
  f.marry(a, m);
  const k = f.kid([a, m], "Anak baru", "female");
  const keep = keepOpen(f.rels, [k]);
  for (const id of [k, a, m, g1, g2]) assert.ok(keep.has(id));
  // B4: a new spouse is selected after an add; their partner's line stays open.
  const s = f.p("Pasangan baru", "female");
  const kk = f.kid([g1, g2], "Paman", "male");
  f.marry(kk, s);
  const keep2 = keepOpen(f.rels, [s]);
  for (const id of [s, kk, g1, g2]) assert.ok(keep2.has(id), `keepOpen([new spouse]) misses ${f.name(id)}`);
});

const sc = (id) => scenarios.find((s) => s.id === id).build();
const row = (L, f, r) => L.nodes.filter((n) => n.row === r).sort((a, b) => a.x - b.x).map((n) => f.name(n.id));

test("B1: two bridges in one sibling group take one edge each; a third becomes a reference card", () => {
  const f = sc("b1-twobesan-k34-sib");
  const L = computeTreeLayout(f.people, f.rels);
  const r1 = row(L, f, 1);
  // Anak 4 (daughter) faces her husband's family on the left, Anak 5 (son) his wife's on the right.
  assert.deepEqual(r1.slice(r1.indexOf("Besan A (menantu)"), r1.indexOf("Besan A (menantu)") + 2), ["Besan A (menantu)", "Anak 4"]);
  assert.ok(r1.indexOf("Anak 1") < r1.indexOf("Anak 2") && r1.indexOf("Anak 2") < r1.indexOf("Anak 3"), "only the junction children move (L31)");
  assert.ok(r1.indexOf("Anak 4") < r1.indexOf("Anak 1") && r1.indexOf("Anak 5") > r1.indexOf("Anak 3"));
  assert.equal(crossings(L), 0);
  const t = sc("b1-three-sons-besan");
  const T = computeTreeLayout(t.people, t.rels);
  assert.equal(crossings(T), 0);
  assert.equal((T.refs ?? []).length, 2, "the two sons who get no free edge: their wives are reference cards under their parents");
  const p = sc("b1-pinned-bridge-middle");
  const P = computeTreeLayout(p.people, p.rels);
  assert.deepEqual(row(P, p, 1).filter((n) => n.startsWith("Anak")), ["Anak ke-1", "Anak ke-2", "Anak ke-3"]);
  assert.equal((P.refs ?? []).length, 1);
});

test("B2: a bracketed wife's own child never shares the marriage's stem", () => {
  const f = sc("r11-bracket-wife-single-child");
  const L = computeTreeLayout(f.people, f.rels);
  const w1 = f.people.find((p) => p.name === "W1").id;
  const mine = L.families.filter((x) => x.parents.includes(w1));
  const xs = mine.map((x) => x.stemX);
  assert.equal(new Set(xs.map(Math.round)).size, xs.length);
  const single = mine.find((x) => x.parents.length === 1);
  const n = L.nodes.find((q) => q.id === w1);
  geo(L);
  assert.equal(Math.abs(single.stemX - (n.x + NODE_W / 2)), 40, "L13: centre +/- 40");
});

test("B3: twins stay one unit; year-only dates never make twins", () => {
  const f = sc("b3-twin-bridge");
  const L = computeTreeLayout(f.people, f.rels);
  const r1 = row(L, f, 1);
  assert.equal(Math.abs(r1.indexOf("Kembar A") - r1.indexOf("Kembar B")), 1);
  assert.ok(r1.indexOf("Suami Kembar A") === r1.indexOf("Kembar A") - 1, "husband left, facing his family");
  const g = sc("b3-twins-and-numbered");
  assert.deepEqual(row(computeTreeLayout(g.people, g.rels), g, 1), ["Satu", "Dua", "Kembar X", "Kembar Y", "Anak ke-4", "Bungsu"]);
  const r6 = sc("r06-twelve-kids-twins-mixed");
  const R6 = row(computeTreeLayout(r6.people, r6.rels), r6, 1);
  assert.equal(Math.abs(R6.indexOf("K06a twin") - R6.indexOf("K06b twin")), 1);
  const r12 = sc("r12-year-only-siblings");
  assert.equal(computeTreeLayout(r12.people, r12.rels).nodes.filter((n) => n.twin != null).length, 0);
  const t13 = sc("13-twins-triplets");
  assert.ok(computeTreeLayout(t13.people, t13.rels).nodes.some((n) => n.twin != null), "exact dates still make twins");
});

const xOf = (L, f, name) => L.nodes.find((n) => n.id === f.people.find((p) => p.name === name).id).x;

test("K1: rule M (DECISIONS §8.7, §11.4): marriage order left to right, brackets under the row", () => {
  for (const geometry of Object.values(PRESETS)) {
    const r = sc("remarriage");
    const R = computeTreeLayout(r.people, r.rels, { geometry });
    assert.deepEqual(row(R, r, 1).slice(0, 3), ["Nadia", "Ahmad", "Rina"], "Nadia (ke-1) | Ahmad | Rina (ke-2)");
    const p3 = sc("polygamy3");
    const P = computeTreeLayout(p3.people, p3.rels, { geometry });
    assert.deepEqual(row(P, p3, 1).slice(0, 4), ["Aminah", "Fatma", "Hasan", "Salmah"]);
    const br = P.couples.filter((c) => c.route);
    assert.equal(br.length, 1, "only Aminah's union is not side by side");
    const hasan = P.nodes.find((n) => n.person.name === "Hasan");
    const aminah = P.nodes.find((n) => n.person.name === "Aminah");
    const rt = br[0].route;
    assert.ok(rt.y > rt.top && rt.top === aminah.y + geometry.nodeH, "the bracket is under the row");
    assert.equal(rt.y - rt.top, 12, "first bracket lane 12 px under the cards");
    assert.equal(rt.x2, aminah.x + geometry.nodeW / 2, "the bracket ends at Aminah's bottom centre");
    assert.equal(rt.x1, hasan.x + geometry.nodeW / 2 - 0.3 * geometry.nodeW, "the hub's spur 30 % of a card width toward her");
    const fam = P.families.find((f) => f.parents.includes(aminah.id));
    assert.equal(fam.stemX, rt.x2, "Aminah's union's stem continues straight down from the bracket");
    assert.ok(Math.min(...P.families.filter((f) => f.parents.includes(hasan.id)).map((f) => f.barY)) >= rt.y + 36, "bars start 36 px below the last bracket");
    const no = (c) => c.marriageNo[hasan.id];
    assert.deepEqual(P.couples.filter((c) => c.marriageNo?.[hasan.id]).sort((x, y) => xOf(P, p3, p3.name(x.a === hasan.id ? x.b : x.a)) - xOf(P, p3, p3.name(y.a === hasan.id ? y.b : y.a))).map(no), [1, 2, 3]);
  }
  // 04: Khadijah (2nd) has an earlier husband: L5 puts her at the left end with Salim outside her.
  const p4 = sc("04-polygamy-4-wives");
  const L = computeTreeLayout(p4.people, p4.rels);
  assert.deepEqual(row(L, p4, 1).slice(0, 7), ["Salim (alm.)", "Khadijah", "Aminah", "Haji Umar", "Fatimah", "Zainab", "Halimah"]);
  for (const c of L.couples) if (c.route) assert.ok(c.route.y > c.route.top, "brackets under the cards");
  // Two brackets on one side nest: the shorter nearer the cards (lanes 12, 20, ...).
  const p5 = new Fam();
  const h = p5.p("Hub", "male", { born: "1930-01-01" });
  for (let i = 0; i < 5; i++) {
    const w = p5.p(`Istri ${i + 1}`, "female", { born: `${1935 + i}-01-01` });
    p5.marry(h, w, { start: `${1955 + i * 3}-01-01` });
    p5.kid([h, w], `Anak ${i + 1}`, "male", { born: `${1956 + i * 3}-01-01` });
  }
  const L5 = computeTreeLayout(p5.people, p5.rels);
  assert.deepEqual(row(L5, p5, 0), ["Istri 1", "Istri 2", "Istri 3", "Hub", "Istri 4", "Istri 5"]);
  const ys = L5.couples.filter((c) => c.route).map((c) => ({ len: Math.abs(c.route.x2 - c.route.x1), d: c.route.y - c.route.top })).sort((a, b) => a.len - b.len);
  assert.deepEqual(ys.map((q) => q.d), [12, 12, 20], "Istri 5 and Istri 2 share lane 1 (opposite sides), Istri 1 nests outside Istri 2");
});

test("K1: secondary parents are data only: secondaryFamilies + extraParents, no stubs, no Leluhur alt", () => {
  const a10 = sc("10-adopted-bio-in-tree");
  const A = computeTreeLayout(a10.people, a10.rels);
  for (const f of A.families) assert.ok(!f.secondary && !("label" in f) && !("dropX" in f));
  assert.ok(!("stubs" in A), "no reference stubs (DECISIONS §11.3 #2, #4)");
  assert.ok((A.secondaryFamilies ?? []).length >= 1 && A.secondaryFamilies.every((f) => f.secondary === true));
  assert.ok((A.extraParents ?? []).length >= 1 && A.extraParents.every((e) => e.kind === "birth" && e.adopted));
  for (const e of A.extraParents) assert.ok(A.families.find((f) => f.children.includes(e.child)).adopted.includes(e.child), "the child hangs from its adoptive parents");
  // Leluhur omits the secondary parents from the drawing.
  const focus = A.extraParents[0].child;
  const P = computePedigreeLayout(a10.people, a10.rels, focus, { alt: [focus] });
  for (const p of A.extraParents[0].parents) assert.ok(!P.nodes.some((n) => n.id === p));
  // 04c: the chip data never lists a drawn parent; n13: one entry per kind.
  const c4 = sc("04c-polygamy-3parents-default");
  const C = computeTreeLayout(c4.people, c4.rels);
  for (const e of C.extraParents ?? []) {
    const fam = C.families.find((f) => f.children.includes(e.child));
    for (const p of e.parents) assert.ok(!fam.parents.includes(p), "extraParents lists only parents not drawn");
  }
  const n13 = sc("n13-grandparents-adopt-stepfather-too");
  const N = computePedigreeLayout(n13.people, n13.rels, n13.people.find((p) => p.name === "Raka").id);
  for (const e of N.extraParents ?? []) for (const p of e.parents) assert.equal(n13.rels.find((r) => r.type === "parent_child" && r.person_a === p && r.person_b === e.child).is_biological === false, e.kind === "adoptive");
});

test("K2: no stem over a stranger in the plain remarriage and polygamy fixtures", () => {
  for (const id of ["02c-widow-remarries-with-children", "03-divorce-both-remarry", "04-polygamy-4-wives", "04d-polygamy-4-wives-with-parents", "r01-polygamy-wives-with-prior-husbands", "r11-bracket-wife-single-child", "n07-step-siblings-marry", "n09-coparents-later-marry-each-other-then-others"])
    for (const geometry of Object.values(PRESETS)) {
      const f = sc(id);
      const L = computeTreeLayout(f.people, f.rels, { geometry });
      assert.deepEqual(invariants(L, f.people, f.rels).filter((x) => x.startsWith("I13")), [], id);
      // Adjacent unions of one block: their bars never come within half a card of each other on one lane.
      geo(L);
      for (const A of L.families)
        for (const B of L.families)
          if (A !== B && A.parents.some((p) => B.parents.includes(p)) && Math.abs(A.barY - B.barY) < 0.5 && A.barHi < B.barLo) assert.ok(B.barLo - A.barHi >= NODE_W / 2, `${id}: bars of ${A.key} and ${B.key} ${B.barLo - A.barHi}px apart`);
    }
});

test("K3: a same-tree spouse's family is faced; a crossing bar becomes a reference card", () => {
  for (const id of ["n14-hub-wife2-is-cousin", "n14b-man-divorces-then-marries-cousin", "n14c-woman-divorces-then-marries-cousin"]) {
    const f = sc(id);
    const L = computeTreeLayout(f.people, f.rels);
    assert.equal(crossings(L), 0, id);
    assert.equal((L.refs ?? []).length, 0, `${id}: the cousin stands next to her own family, no reference card`);
  }
  for (const id of ["05-turun-ranjang", "06-brothers-marry-sisters", "r04-double-cousin-turun-ranjang", "r19-hub-three-wives-all-with-parents", "n07-step-siblings-marry", "n10-triplets-one-bridge-one-adopted-out"]) {
    const f = sc(id);
    const L = computeTreeLayout(f.people, f.rels);
    assert.equal(crossings(L), 0, id);
  }
  // n10: nobody stands between Hamdan's (reference) and Hamidah's drops under Pak Hamid's bar.
  const n10 = sc("n10-triplets-one-bridge-one-adopted-out");
  const T = computeTreeLayout(n10.people, n10.rels);
  const hamid = T.families.find((x) => x.parents.includes(n10.people.find((p) => p.name === "Pak Hamid").id));
  geo(T);
  const under = T.nodes.filter((n) => Math.abs(n.y - T.nodes.find((q) => q.person.name === "Hamidah").y) < 1 && n.x + NODE_W / 2 > hamid.barLo - 1 && n.x + NODE_W / 2 < hamid.barHi + 1);
  assert.deepEqual(under.map((n) => n.person.name), ["Hamidah"]);
});

test("K4: a married twin stands at the end toward the spouse; twins stay together", () => {
  for (const [ga, gb, married] of [["male", "male", 0], ["male", "male", 1], ["female", "female", 0], ["female", "female", 1], ["male", "female", 0], ["male", "female", 1]]) {
    const f = new Fam();
    const [h, w] = [f.p("Ayah", "male", { born: "1930-01-01" }), f.p("Ibu", "female", { born: "1933-01-01" })];
    f.marry(h, w, { start: "1950-01-01" });
    f.kid([h, w], "Sulung", "male", { born: "1952-01-01" });
    const t = [f.kid([h, w], "Kembar A", ga, { born: "1955-05-05" }), f.kid([h, w], "Kembar B", gb, { born: "1955-05-05" })];
    f.kid([h, w], "Bungsu", "female", { born: "1958-01-01" });
    const mg = f.people.find((p) => p.id === t[married]).gender === "male" ? "female" : "male";
    f.marry(t[married], f.p("Pasangan", mg, { born: "1956-01-01" }), { start: "1980-01-01" });
    const r = row(computeTreeLayout(f.people, f.rels), f, 1);
    assert.equal(Math.abs(r.indexOf("Kembar A") - r.indexOf("Kembar B")), 1, `${ga}/${gb} married ${married}: ${r.join(" | ")}`);
  }
});

test("K5 + A10: a couple married twice (rujuk) is one union, numbered from the first wedding, ended as the latest row says", () => {
  const f = sc("n15-same-couple-married-twice");
  const id = (n) => f.people.find((p) => p.name === n).id;
  for (const geometry of Object.values(PRESETS)) {
    const L = computeTreeLayout(f.people, f.rels, { geometry });
    const pair = (a, b) => L.couples.filter((x) => [x.a, x.b].sort().join() === [id(a), id(b)].sort().join());
    assert.equal(pair("Bambang", "Endang").length, 1, "one couple line for the pair");
    const c = pair("Bambang", "Endang")[0];
    assert.ok(c.ended !== "divorce", "the remarried couple is not drawn as divorced");
    assert.equal(c.marriageNo[id("Bambang")], 1, "ke-1: numbered from the first wedding (1978)");
    assert.equal(pair("Bambang", "Fitri")[0].marriageNo[id("Bambang")], 2);
    assert.equal(c.rujuk, "1992-01-01", "the rujuk date (latest wedding) is exposed for the chip");
    assert.equal(pair("Bambang", "Fitri")[0].rujuk, undefined);
    // Rule M: ke-1 left of the hub, ke-2 right.
    const x = (n) => L.nodes.find((q) => q.id === id(n)).x;
    assert.ok(x("Endang") < x("Bambang") && x("Bambang") < x("Fitri"));
    // Both periods' children hang from the one Endang union.
    const fam = L.families.find((g) => g.parents.includes(id("Endang")) && g.parents.includes(id("Bambang")));
    assert.deepEqual(fam.children.map((k) => L.nodes.find((q) => q.id === k).person.name).sort(), ["Anak 1979", "Anak 1993"]);
  }
  // A rujuk whose latest wedding is undated: rujuk is null (the chip says "rujuk" without a year).
  const g = sc("n15-same-couple-married-twice");
  g.rels.find((r) => r.type === "spouse" && r.start_date === "1992-01-01").start_date = null;
  const L2 = computeTreeLayout(g.people, g.rels);
  const c2 = L2.couples.find((x) => [x.a, x.b].includes(g.people.find((p) => p.name === "Endang").id));
  assert.equal(c2.rujuk, null);
  assert.ok(c2.ended !== "divorce", "the open row is the latest even when undated");
});

test("n19: an equal birth_order with different exact dates is not twins", () => {
  const f = sc("n19-twins-split-by-birth-order-data");
  const L = computeTreeLayout(f.people, f.rels);
  const bad = L.nodes.filter((n) => n.twin != null && f.people.filter((p) => L.nodes.find((q) => q.id === p.id)?.twin === n.twin).some((p) => p.birth_date && n.person.birth_date && p.birth_date !== n.person.birth_date));
  assert.deepEqual(bad.map((n) => n.person.name), []);
});

test("geometry presets: DECISIONS §8.1 values, every distance derived", () => {
  assert.deepEqual(GEOMETRY_FULL, { nodeW: 184, nodeH: 76, coupleGap: 40, blockGap: 34, familyGap: 64, rowGap: 80, laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8 });
  assert.deepEqual(GEOMETRY_COMPACT, { nodeW: 148, nodeH: 76, coupleGap: 32, blockGap: 20, familyGap: 40, rowGap: 72, laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8 });
  const f = sc("01-monogamous");
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const L = computeTreeLayout(f.people, f.rels, { geometry });
    const r1 = L.nodes.filter((n) => n.row === 1).sort((a, b) => a.x - b.x);
    const gaps = r1.slice(1).map((n, i) => n.x - r1[i].x - geometry.nodeW);
    assert.ok(gaps.includes(geometry.coupleGap) && gaps.includes(geometry.blockGap), `gaps ${gaps}`);
    assert.equal(L.rowY[1] - L.rowY[0], geometry.nodeH + geometry.rowGap);
    const P = computePedigreeLayout(f.people, f.rels, f.people.find((p) => p.name === "Rizki").id, { geometry });
    assert.equal(P.geometry.nodeW, geometry.nodeW);
  }
  // A layout after a preset does not leak into the next default call.
  assert.equal(computeTreeLayout(f.people, f.rels).geometry.nodeH, 64);
});

test("layoutShift with an anchor keeps that person still on screen", () => {
  const f = bigFamily(600, 7, 7);
  const L = computeTreeLayout(f.people, f.rels);
  const c = f.rels.filter((r) => r.type === "spouse")[40];
  const g = new Fam();
  g.people = [...f.people];
  g.rels = [...f.rels];
  g.nextId = 1e6;
  g.nextRel = 1e6;
  g.marry(c.person_a, g.p("Pasangan baru", "female"));
  const N = computeTreeLayout(g.people, g.rels);
  const sh = layoutShift(L, N, c.person_a);
  const before = L.nodes.find((n) => n.id === c.person_a);
  const after = N.nodes.find((n) => n.id === c.person_a);
  assert.ok(Math.abs(after.x - sh.dx - before.x) < 1 && Math.abs(after.y - sh.dy - before.y) < 1);
});

test("API: polygamy exposes brackets and marriage numbers; unions, refs and extra parents appear", () => {
  const p4 = sc("04-polygamy-4-wives");
  const L = computeTreeLayout(p4.people, p4.rels);
  const umar = p4.people.find((p) => p.name === "Haji Umar").id;
  const mine = L.couples.filter((c) => c.a === umar || c.b === umar);
  assert.equal(mine.length, 4);
  assert.deepEqual(mine.map((c) => c.marriageNo[umar]).sort(), [1, 2, 3, 4]);
  assert.equal(mine.filter((c) => c.route).length, 2);
  const u7 = sc("07-unmarried-parents");
  assert.equal(computeTreeLayout(u7.people, u7.rels).unions?.length, 1);
  const g10 = sc("10b-raised-by-grandparents");
  assert.equal(computeTreeLayout(g10.people, g10.rels).extraParents?.length, 1);
  const t13 = sc("13c-triplets-distinct-orders");
  const T = computeTreeLayout(t13.people, t13.rels);
  assert.equal(new Set(T.nodes.filter((n) => n.twin != null).map((n) => n.twin)).size, 2);
  const big = bigFamily(600, 7, 7);
  assert.ok((computeTreeLayout(big.people, big.rels).refs?.length ?? 0) > 0);
});

// ------------------------------------------------------------- fix round 3: lead rulings A8-A10, ranks, refs

const names = (L, f, ids) => ids.map((id) => f.name(id));
const nid = (f, n) => f.people.find((p) => p.name === n).id;
const coupleOf = (L, f, a, b) => L.couples.find((c) => [c.a, c.b].sort().join() === [nid(f, a), nid(f, b)].sort().join());

test("A8: a spouse with other partners stands at the outer end of their side, those partners beyond", () => {
  for (const geometry of Object.values(PRESETS)) {
    const a8 = sc("a8-two-secondary-wives");
    const L = computeTreeLayout(a8.people, a8.rels, { geometry });
    assert.deepEqual(row(L, a8, 1).slice(0, 7), ["Salim", "Khadijah", "Aminah", "Umar", "Fatimah", "Zainab", "Rudi"]);
    // The ruling's example (04): Salim | Khadijah | Aminah | Haji Umar | Fatimah | Zainab.
    const p4 = sc("04-polygamy-4-wives");
    assert.deepEqual(row(computeTreeLayout(p4.people, p4.rels, { geometry }), p4, 1).slice(0, 6), ["Salim (alm.)", "Khadijah", "Aminah", "Haji Umar", "Fatimah", "Zainab"]);
    // n01: three such wives. Istri 1 (left, earliest) and Istri 3 (right) take the ends; Istri 2 keeps her place.
    const n01 = sc("n01-four-wives-three-earlier-husbands");
    const N = computeTreeLayout(n01.people, n01.rels, { geometry });
    assert.deepEqual(row(N, n01, 1).slice(0, 8), ["Mantan suami 1", "Istri 1", "Mantan suami 2", "Istri 2", "Haji Rahmat", "Istri 4", "Istri 3", "Mantan suami 3"]);
  }
  // Two such spouses on one side and none on the other: the second takes the other side's outer end.
  const f = new Fam();
  const hub = f.p("Hub", "male", { born: "1930-01-01" });
  const ws = ["A", "B", "C"].map((n, i) => {
    const w = f.p(`Istri ${n}`, "female", { born: `${1935 + i}-01-01` });
    f.marry(hub, w, { start: `${1955 + i * 5}-01-01` });
    return w;
  });
  for (const [i, w] of [[0, ws[0]], [1, ws[1]]]) {
    const h = f.p(`Suami lain ${i + 1}`, "male", { born: "1928-01-01" });
    f.marry(h, w, { start: "1950-01-01", end: "1952-01-01", reason: "divorce" });
  }
  const L = computeTreeLayout(f.people, f.rels);
  assert.deepEqual(row(L, f, 0), ["Suami lain 1", "Istri A", "Hub", "Istri C", "Istri B", "Suami lain 2"]);
});

test("A9: an ended marriage with no start date and no children comes before every marriage that has not ended", () => {
  for (const geometry of Object.values(PRESETS)) {
    const n08 = sc("n08-ended-marriage-no-start-date");
    const L = computeTreeLayout(n08.people, n08.rels, { geometry });
    const rudi = nid(n08, "Rudi");
    assert.equal(coupleOf(L, n08, "Rudi", "Istri pertama").marriageNo[rudi], 1);
    assert.equal(coupleOf(L, n08, "Rudi", "Istri kedua").marriageNo[rudi], 2);
    assert.deepEqual(row(L, n08, 1).slice(0, 3), ["Istri pertama", "Rudi", "Istri kedua"]);
  }
  // Even when its end date is later than the ongoing marriage's start (a data slip), and with no end date at all;
  // several such marriages among themselves by end date, then relationship id.
  const f = new Fam();
  const hub = f.p("Hub", "male", { born: "1950-01-01" });
  const cur = f.p("Sekarang", "female", { born: "1955-01-01" });
  f.marry(hub, cur, { start: "1980-01-01" });
  f.kid([hub, cur], "Anak", "male", { born: "1981-01-01" });
  const late = f.p("Cerai 1985", "female", { born: "1952-01-01" });
  f.marry(hub, late, { end: "1985-01-01", reason: "divorce" });
  const early = f.p("Cerai 1975", "female", { born: "1951-01-01" });
  f.marry(hub, early, { end: "1975-01-01", reason: "divorce" });
  const nodate = f.p("Cerai tanpa tanggal", "female", { born: "1953-01-01" });
  f.marry(hub, nodate, { reason: "divorce" });
  const L = computeTreeLayout(f.people, f.rels);
  const no = (n) => coupleOf(L, f, "Hub", n).marriageNo[hub];
  assert.deepEqual(["Cerai 1975", "Cerai 1985", "Cerai tanpa tanggal", "Sekarang"].map(no), [1, 2, 3, 4]);
  // An ended undated marriage WITH children is keyed by the eldest child's birth or the end date, whichever is
  // earlier (DECISIONS §12.6; A9 is childless only): here the child (1975) before the end (1979).
  const g = new Fam();
  const h2 = g.p("Hub", "male", { born: "1950-01-01" });
  const a = g.p("Lama", "female", { born: "1952-01-01" });
  const b = g.p("Baru", "female", { born: "1955-01-01" });
  g.marry(h2, b, { start: "1980-01-01" });
  g.marry(h2, a, { end: "1979-01-01", reason: "divorce" });
  g.kid([h2, a], "Anak Lama", "male", { born: "1975-01-01" });
  const G2 = computeTreeLayout(g.people, g.rels);
  assert.equal(coupleOf(G2, g, "Hub", "Lama").marriageNo[h2], 1);
});

test("§12.6: an ended marriage with no wedding date that HAS children sorts by the eldest child's birth or the end date, whichever is earlier", () => {
  // build(endDate, childBirths, otherStart, reason): Hub married Baru from otherStart; Hub and Lama, no wedding
  // date, ended (end date / reason), with children born on childBirths (null = no date).
  const build = (end, births, start = "1980-01-01", reason = "divorce") => {
    const f = new Fam();
    const hub = f.p("Hub", "male", { born: "1950-01-01" });
    const lama = f.p("Lama", "female", { born: "1952-01-01" });
    const baru = f.p("Baru", "female", { born: "1955-01-01" });
    f.marry(hub, baru, { start });
    f.marry(hub, lama, { end, reason });
    births.forEach((b, i) => f.kid([hub, lama], `Anak Lama ${i + 1}`, i % 2 ? "female" : "male", b ? { born: b } : {}));
    f.kid([hub, baru], "Anak Baru", "female", { born: "1983-01-01" });
    return { f, hub };
  };
  const order = (f, L, hub) => ["Lama", "Baru"].map((n) => coupleOf(L, f, "Hub", n).marriageNo[hub]);
  for (const geometry of Object.values(PRESETS)) {
    // Divorced 1979 with a child born 1981 (after the divorce); the next marriage from 1980. The child's birth
    // alone (fix round 3) made Lama ke-2; min(1981, 1979) = 1979 makes her ke-1, on the hub's left (rule M).
    let { f, hub } = build("1979-01-01", ["1981-06-01"]);
    let L = computeTreeLayout(f.people, f.rels, { geometry });
    assert.deepEqual(order(f, L, hub), [1, 2], "ended 1979, before Baru's wedding in 1980");
    assert.deepEqual(row(L, f, 0), ["Lama", "Hub", "Baru"]);
    assert.deepEqual(invariants(L, f.people, f.rels), []);
    // No child has a birth date: the end date alone is the key (it was "~", after every dated marriage).
    ({ f, hub } = build("1979-01-01", [null, null]));
    L = computeTreeLayout(f.people, f.rels, { geometry });
    assert.deepEqual(order(f, L, hub), [1, 2], "the end date when no child has a date");
    // Ended by death: the same rule.
    ({ f, hub } = build("1979-01-01", ["1981-06-01"], "1980-01-01", "death"));
    L = computeTreeLayout(f.people, f.rels, { geometry });
    assert.deepEqual(order(f, L, hub), [1, 2], "ended by death in 1979");
    // The eldest child is earlier than the end: the child's birth (1975) is the key, before 1980 either way.
    ({ f, hub } = build("1990-01-01", ["1975-01-01", "1977-01-01"]));
    L = computeTreeLayout(f.people, f.rels, { geometry });
    assert.deepEqual(order(f, L, hub), [1, 2], "eldest child 1975");
    // A marriage that ended AFTER the other began, with its first child after that wedding (overlapping
    // marriages): min(1985, 1990) = 1985 > 1980, so it stays ke-2. The rule never moves it.
    ({ f, hub } = build("1990-01-01", ["1985-01-01"]));
    L = computeTreeLayout(f.people, f.rels, { geometry });
    assert.deepEqual(order(f, L, hub), [2, 1], "ended 1990, first child 1985: after Baru (1980)");
    assert.deepEqual(row(L, f, 0), ["Baru", "Hub", "Lama"]);
    // Ended (divorce recorded) without an end date: only the child's birth is known (1985 > 1980): ke-2.
    ({ f, hub } = build(null, ["1985-01-01"]));
    L = computeTreeLayout(f.people, f.rels, { geometry });
    assert.deepEqual(order(f, L, hub), [2, 1], "no end date: the eldest child's birth");
    // A marriage that has not ended keeps its child key: not ended, no wedding date, child 1981 -> after 1980.
    ({ f, hub } = build(null, ["1981-06-01"], "1980-01-01", ""));
    L = computeTreeLayout(f.people, f.rels, { geometry });
    assert.deepEqual(order(f, L, hub), [2, 1], "an ongoing marriage is never keyed by an end date");
  }
  // The independent order model agrees (it drives I14 and the harness's rv2-ended-after-later check).
  const { f, hub } = build("1979-01-01", ["1981-06-01"]);
  assert.deepEqual(marriageOrder(f.rels, f.people).get(hub).map((m) => f.name(m.q)), ["Lama", "Baru"]);
});

test("ranks (DECISIONS §11.13): the redacted Rahman payload draws in the true order; chips count visible marriages", () => {
  const { f, ranks } = rahmanRedacted();
  for (const geometry of Object.values(PRESETS)) {
    const L = computeTreeLayout(f.people, f.rels, { geometry, ranks });
    // Nadia (co-parents, rank 1) left of Ahmad, Rina (rank 2) right; Budi before Citra; Ahmad before Dewi.
    const r2 = row(L, f, 1);
    assert.ok(r2.indexOf("Nadia") < r2.indexOf("Ahmad Rahman") && r2.indexOf("Ahmad Rahman") < r2.indexOf("Rina"), r2.join(" | "));
    assert.ok(r2.indexOf("Rina") < r2.indexOf("Dewi Rahman, S.Pd."), "Dewi stands right of Ahmad's block");
    const r3 = row(L, f, 2);
    assert.ok(r3.indexOf("Budi") < r3.indexOf("Citra") && r3.indexOf("Eka") < r3.indexOf("Fajar"), r3.join(" | "));
    // Ahmad–Nadia: co-parents (no couple line, the §11.3 #1 bracket), no chip; Ahmad–Rina: no order chip (one visible marriage).
    assert.equal(coupleOf(L, f, "Ahmad Rahman", "Nadia"), undefined);
    assert.ok((L.unions ?? []).some((u) => [u.a, u.b].sort().join() === [nid(f, "Ahmad Rahman"), nid(f, "Nadia")].sort().join()));
    assert.equal(coupleOf(L, f, "Ahmad Rahman", "Rina").marriageNo, undefined);
    assert.equal(coupleOf(L, f, "Ahmad Rahman", "Rina").ended, undefined);
    assert.deepEqual(L.families.flatMap((x) => x.adopted), [], "no 'angkat' for redacted audiences");
  }
  // Without ranks the same payload falls back to relationship ids: the marriage first (Rina left). Ranks matter.
  const N = computeTreeLayout(f.people, f.rels);
  const rn = row(N, f, 1);
  assert.ok(rn.indexOf("Rina") < rn.indexOf("Ahmad Rahman"), "without ranks Rina stands left: " + rn.join(" | "));
  // siblingRank alone decides the order (here reversed on purpose).
  const rev = { ...ranks, siblingRank: { ...ranks.siblingRank, [nid(f, "Budi")]: 2, [nid(f, "Citra")]: 1 } };
  const V = computeTreeLayout(f.people, f.rels, { ranks: rev });
  const rv = row(V, f, 2);
  assert.ok(rv.indexOf("Citra") < rv.indexOf("Budi"), rv.join(" | "));
  // marriageRank as one number per relationship, and as a Map.
  const p3 = sc("polygamy3");
  const hasan = nid(p3, "Hasan");
  const rels = p3.rels.filter((r) => r.type === "spouse" && (r.person_a === hasan || r.person_b === hasan));
  const marriageRank = new Map(rels.map((r, i) => [r.id, 3 - i])); // reverse the true order
  const P = computeTreeLayout(p3.people, p3.rels, { ranks: { marriageRank } });
  assert.deepEqual(row(P, p3, 1).slice(0, 4), ["Salmah", "Fatma", "Hasan", "Aminah"]);
  assert.equal(coupleOf(P, p3, "Hasan", "Salmah").marriageNo[hasan], 1);
});

test("visible order: ke-n counts the marriages present in the input, so it never leaks a hidden marriage", () => {
  const p3 = sc("polygamy3");
  const hasan = nid(p3, "Hasan");
  // The member view: 1, 2, 3.
  const L = computeTreeLayout(p3.people, p3.rels);
  assert.deepEqual(["Aminah", "Fatma", "Salmah"].map((n) => coupleOf(L, p3, "Hasan", n).marriageNo[hasan]), [1, 2, 3]);
  // Fatma's marriage absent from the input (not visible to this audience): Salmah is ke-2, not ke-3.
  const fatma = nid(p3, "Fatma");
  const people = p3.people.filter((p) => p.id !== fatma && !p.name.startsWith("Anak Fatma"));
  const keep = new Set(people.map((p) => p.id));
  const H = computeTreeLayout(people, p3.rels.filter((r) => keep.has(r.person_a) && keep.has(r.person_b)));
  assert.deepEqual(["Aminah", "Salmah"].map((n) => coupleOf(H, p3, "Hasan", n).marriageNo[hasan]), [1, 2]);
  // A spouse edge to someone not in the input is ignored too.
  const I = computeTreeLayout(people, p3.rels);
  assert.deepEqual(["Aminah", "Salmah"].map((n) => coupleOf(I, p3, "Hasan", n).marriageNo[hasan]), [1, 2]);
  // Co-parent unions are never counted: Rudi (one marriage, one co-parent union) gets no chip.
  const u7 = sc("07-unmarried-parents");
  const U = computeTreeLayout(u7.people, u7.rels);
  for (const c of U.couples) assert.equal(c.marriageNo, undefined);
  // Rahman, member view: Ahmad's Nadia ke-1 (divorced), Rina ke-2; Budi = Gita gets no chip.
  const r = sc("rahman");
  const R = computeTreeLayout(r.people, r.rels);
  const ahmad = nid(r, "Ahmad Rahman");
  assert.deepEqual([coupleOf(R, r, "Ahmad Rahman", "Nadia").marriageNo[ahmad], coupleOf(R, r, "Ahmad Rahman", "Rina").marriageNo[ahmad]], [1, 2]);
  assert.equal(coupleOf(R, r, "Ahmad Rahman", "Nadia").ended, "divorce");
  assert.equal(coupleOf(R, r, "Budi", "Gita").marriageNo, undefined);
  assert.deepEqual(row(R, r, 1).slice(0, 4), ["Nadia", "Ahmad Rahman", "Rina", "Dewi Rahman, S.Pd."]);
});

test("co-parents (DECISIONS §11.3 #1, spec V6): 12 px stubs from each bottom centre, a join, the stem from its middle", () => {
  const cases = [["coparents", "Rudi", "Lia"], ["07-unmarried-parents", null, null], ["n09-coparents-later-marry-each-other-then-others", "Teguh", "Mira"]];
  for (const geometry of Object.values(PRESETS))
    for (const [id, a, b] of cases) {
      const f = sc(id);
      const L = computeTreeLayout(f.people, f.rels, { geometry });
      assert.ok((L.unions ?? []).length >= 1, id);
      for (const u of L.unions) {
        if (a && ![u.a, u.b].includes(nid(f, a))) continue;
        const A = L.nodes.find((n) => n.id === u.a);
        const B = L.nodes.find((n) => n.id === u.b);
        if (Math.abs(Math.abs(A.x - B.x) - (geometry.nodeW + geometry.coupleGap)) > 0.5) continue; // not side by side
        const r = u.route;
        assert.equal(r.top, A.y + geometry.nodeH, `${id}: stubs leave the card bottoms`);
        assert.equal(r.y - r.top, 12, `${id}: 12 px stubs`);
        assert.deepEqual([r.x1, r.x2].sort((p, q) => p - q), [A.x, B.x].sort((p, q) => p - q).map((x) => x + geometry.nodeW / 2), `${id}: from each bottom centre`);
        const fam = L.families.find((x) => x.parents.length === 2 && x.parents.includes(u.a) && x.parents.includes(u.b));
        assert.equal(fam.stemX, (r.x1 + r.x2) / 2, `${id}: the stem leaves the join's middle`);
        assert.equal(fam.stemY, r.y, `${id}: the stem starts at the join`);
        assert.equal(fam.union, "unmarried");
        assert.ok(!L.couples.some((c) => [c.a, c.b].sort().join() === [u.a, u.b].sort().join()), `${id}: no "=" for co-parents`);
      }
    }
  // Leluhur: co-parents above the focus person get the same connector.
  const f = sc("07b-coparents-in-main-line");
  const P = computePedigreeLayout(f.people, f.rels, f.people.find((p) => p.name === f.people.find((q) => q.id === Math.max(...f.people.map((x) => x.id))).name).id);
  for (const u of P.unions ?? []) assert.equal(u.route.y - u.route.top, 12);
});

test("reference cards (DECISIONS §11.3 #3, §12.1): the normal card size nodeW x nodeH in every preset, pointing to the full card", () => {
  for (const [pname, geometry] of Object.entries(PRESETS)) {
    let seen = 0;
    for (const sc0 of scenarios) {
      if (sc0.big) continue;
      const f = sc0.build();
      const L = computeTreeLayout(f.people, f.rels, { geometry });
      for (const r of L.refs ?? []) {
        seen++;
        assert.deepEqual([r.w, r.h], [geometry.nodeW, geometry.nodeH], `${sc0.id} [${pname}]: a reference card is a full-size card (§12.1)`);
        assert.ok(L.rowY.some((y) => Math.abs(y - r.y) < 0.5), `${sc0.id}: the reference card stands at the top of a card row`);
        assert.ok(L.nodes.some((n) => n.id === r.id), `${sc0.id}: ref ${r.id} has a full card`);
        const fam = L.families.find((x) => (x.refs ?? []).some((q) => q.id === r.id && Math.abs(q.x - (r.x + r.w / 2)) < 0.5));
        assert.ok(fam && fam.barY < r.y, `${sc0.id}: the ref hangs on an ordinary drop from its family's bar`);
        const fq = fam.refs.find((q) => q.id === r.id && Math.abs(q.x - (r.x + r.w / 2)) < 0.5);
        assert.deepEqual([fq.y, fq.w, fq.h], [r.y, geometry.nodeW, geometry.nodeH], `${sc0.id}: Family.refs carries the same card (drop ends on its top centre)`);
        // No card overlaps a reference card, over its whole (now full) height.
        for (const n of L.nodes) assert.ok(!(n.x < r.x + r.w && r.x < n.x + geometry.nodeW && n.y < r.y + r.h && r.y < n.y + geometry.nodeH), `${sc0.id}: ${n.id} overlaps ref ${r.id}`);
        // No stem, bar, drop or bracket of any family crosses the card's lower part (the part a 40 px card left free).
        for (const g of L.families) {
          if (g.stemX > r.x + 0.5 && g.stemX < r.x + r.w - 0.5 && Math.min(g.stemY, g.barY) < r.y + r.h - 0.5 && Math.max(g.stemY, g.barY) > r.y + 0.5) assert.fail(`${sc0.id}: stem of ${g.key} through ref ${r.id}`);
          if (g.barY > r.y + 0.5 && g.barY < r.y + r.h - 0.5 && g.barLo < r.x + r.w - 0.5 && g.barHi > r.x + 0.5) assert.fail(`${sc0.id}: bar of ${g.key} through ref ${r.id}`);
        }
        for (const c of [...L.couples, ...(L.unions ?? [])]) if (c.route && Math.min(c.route.x1, c.route.x2) < r.x + r.w && Math.max(c.route.x1, c.route.x2) > r.x && c.route.y > r.y && c.route.y < r.y + r.h) assert.fail(`${sc0.id}: bracket through ref ${r.id}`);
      }
    }
    assert.ok(seen >= 5, `main-tree refs exercised (${seen})`);
    if (pname === "full") assert.equal(geometry.nodeW, 184);
    if (pname === "compact") assert.equal(geometry.nodeW, 148);
    // Leluhur: a couple met again is ONE card for both, right above the child, with no couple line.
    const c = sc("cousins");
    const focus = c.people.find((p) => p.name === "Anak sepupu").id;
    const P = computePedigreeLayout(c.people, c.rels, focus, { geometry });
    assert.equal(P.refs.length, 1);
    const r = P.refs[0];
    assert.deepEqual(r.ids.map((i) => c.name(i)), ["Darmo", "Siti"]);
    assert.equal(r.id, r.ids[0]);
    assert.deepEqual([r.w, r.h], [geometry.nodeW, geometry.nodeH], "the couple reference card has the normal card size (§12.1)");
    assert.ok(P.rowY.some((y) => Math.abs(y - r.y) < 0.5), "on a card row");
    assert.ok(r.ids.every((i) => P.nodes.some((n) => n.id === i)), "both drawn in full elsewhere");
    const fam = P.families.find((x) => x.children[0] === r.childId);
    assert.equal(fam.stemX, r.x + r.w / 2, "centred over the child");
    assert.equal(fam.stemY, r.y + geometry.nodeH, "the stem leaves the card's bottom");
    assert.ok(fam.barY > fam.stemY, "the stem runs down from the card, never up through it");
    for (const n of [...P.nodes, ...(P.placeholders ?? [])]) assert.ok(!(Math.abs(n.y - r.y) < 0.5 && Math.abs(n.x - r.x) < geometry.nodeW + Math.min(geometry.coupleGap, geometry.blockGap) - 0.5), `card ${n.id ?? n.key} overlaps the couple reference card`);
    const ph = (x) => (P.placeholders ?? []).some((q) => Math.abs(q.x + geometry.nodeW - x) < 0.5 || Math.abs(q.x - x) < 0.5);
    for (const g of P.ghostCouples) assert.ok(ph(g.x1) || ph(g.x2), "a dashed line only at an empty slot, never between reference cards");
    assert.ok(!P.couples.some((x) => r.ids.includes(x.a) && r.ids.includes(x.b) && P.nodes.filter((n) => n.id === x.a).length !== 1));
  }
  // A card and a reference card as a pair (half-siblings' child): a solid line, never dashed.
  const f = new Fam();
  const A = f.p("Kakek A", "male", { born: "1920-01-01" });
  const B = f.p("Nenek B", "female", { born: "1922-01-01" });
  const C = f.p("Nenek C", "female", { born: "1925-01-01" });
  f.marry(A, B, { start: "1940-01-01", end: "1945-01-01", reason: "death" });
  f.marry(A, C, { start: "1947-01-01" });
  const F = f.kid([A, B], "Ayah", "male", { born: "1942-01-01" });
  const M = f.kid([A, C], "Ibu", "female", { born: "1948-01-01" });
  f.marry(F, M, { start: "1970-01-01" });
  const X = f.kid([F, M], "Cucu", "male", { born: "1972-01-01" });
  for (const geometry of Object.values(PRESETS)) {
    const P = computePedigreeLayout(f.people, f.rels, X, { geometry });
    assert.equal(P.refs.length, 1);
    assert.equal(P.refs[0].id, A);
    assert.deepEqual([P.refs[0].w, P.refs[0].h], [geometry.nodeW, geometry.nodeH]);
    assert.equal(P.refCouples.length, 1);
    const rc = P.refCouples[0];
    const partner = P.nodes.find((n) => n.id === C);
    assert.ok(rc.married && rc.y === P.refs[0].y + geometry.nodeH / 2, "the '=' meets the reference card at its mid-height");
    assert.equal(rc.y, partner.y + geometry.nodeH / 2, "the same height as the partner card's mid-height: an ordinary couple line");
    assert.ok(Math.abs(rc.x1 - (Math.min(P.refs[0].x, partner.x) + geometry.nodeW)) < 0.5 && Math.abs(rc.x2 - Math.max(P.refs[0].x, partner.x)) < 0.5, "between the two card edges");
    const fam = P.families.find((x) => x.children[0] === M);
    assert.equal(fam.stemY, rc.y);
    assert.deepEqual(P.ghostCouples, []);
  }
});

test("Rahman (BOARDS §1): rule M, divorce, widowed, adoption and the married-in spouse under FULL and COMPACT", () => {
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const r = sc("rahman");
    const L = computeTreeLayout(r.people, r.rels, { geometry });
    assert.deepEqual(row(L, r, 0), ["H. Bapak Rahman", "Hj. Ibu Siti"]);
    assert.deepEqual(row(L, r, 1), ["Nadia", "Ahmad Rahman", "Rina", "Dewi Rahman, S.Pd."]);
    const r3 = row(L, r, 2);
    assert.ok(r3.indexOf("Budi") < r3.indexOf("Citra") && r3.indexOf("Citra") < r3.indexOf("Eka") && r3.indexOf("Eka") < r3.indexOf("Fajar"), r3.join(" | "));
    assert.equal(r3[r3.indexOf("Budi") + 1], "Gita", "Budi left, Gita right");
    assert.equal(coupleOf(L, r, "H. Bapak Rahman", "Hj. Ibu Siti").ended, "death");
    assert.deepEqual(L.families.flatMap((x) => x.adopted).map((i) => r.name(i)), ["Fajar"]);
    assert.deepEqual(invariants(L, r.people, r.rels), []);
    assert.equal(crossings(L), 0);
  }
});

test("L10 item 3 (phase 08): a raising parent never wins over the birth parents; twin_group twins stand together", () => {
  for (const [pname, geometry] of Object.entries(PRESETS)) {
    const f = new Fam();
    const h = f.p("Rahmat", "male", { born: "1960-01-01" });
    const w = f.p("Nur", "female", { born: "1962-01-01" });
    f.marry(h, w);
    const dewi = f.p("Bu Dewi", "female", { born: "1958-01-01" });
    const rudi = f.kid([h, w], "Rudi", "male", { born: "1990-01-01" });
    f.link(dewi, rudi, false);
    f.rels[f.rels.length - 1].nonbio_kind = "raised";
    const wati = f.kid([dewi], "Wati", "female", { born: "1985-01-01", bio: false });
    f.rels[f.rels.length - 1].nonbio_kind = "raised";
    const [satu, , tiga] = ["Satu", "Dua", "Tiga"].map((n) => f.kid([h, w], n, "male"));
    for (const id of [satu, tiga]) f.people.find((p) => p.id === id).twin_group = 1;
    const people = byName(f.people);
    const L = computeTreeLayout(people, f.rels, { geometry });
    assert.deepEqual(invariants(L, people, f.rels), [], pname);
    const under = (id) => L.families.find((x) => x.children.includes(id))?.parents.join();
    assert.equal(under(rudi), [h, w].join(), `${pname}: Rudi hangs from his birth parents`);
    assert.equal(under(wati), String(dewi), `${pname}: raised alone, Wati hangs from Bu Dewi`);
    const kids = L.nodes.filter((n) => under(n.id) === [h, w].join()).sort((a, b) => a.x - b.x).map((n) => n.id);
    assert.equal(Math.abs(kids.indexOf(satu) - kids.indexOf(tiga)), 1, `${pname}: the twins stand side by side`);
  }
});
