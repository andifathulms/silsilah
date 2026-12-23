import { GEOMETRY_LEGACY, type TreeLayout, type LayoutNode, type Family } from "./tree-layout.ts";
import type { Person, Relationship } from "./types";
import { tableMeasure, YEARS_LETTER_SPACING, type Measure } from "./card-fit.ts";
import { wordFill, type TreeWords } from "./tree-words.ts";
import { drawnParents, familyGraph, foldPartners, placeFoldPills, type FoldFamily, type FoldStem, type PillObstacle } from "./lineage.ts";

// ------------------------------------------------------------------ segments (DECISIONS §8.3, §11.3, §11.4)

export type LineKind =
  | "descent" | "couple" | "coupleDivorced" | "coupleCoparent" | "adoptedDrop" | "raisedDrop" | "twinFork"
  | "pending" | "placeholderLink";

/** One drawn line of the tree in world px. A straight segment has x1..y2; a bracket or a rounded drop has `points`
 * (a polyline; `r` rounds its inner corners). `group` is its drawing family (§12.4), `people` the persons it joins. */
export interface LineSegment {
  id: string;
  kind: LineKind;
  group: string;
  people: number[];
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: [number, number][];
  r?: number;
  /** coupleDivorced: the family's stem x (or the rule's middle) and the side of the ex-partner's gap. */
  stemX?: number;
  exSide?: "left" | "right";
  /** adoptedDrop: the open ring's centre (6 px below the bar, r 5). */
  ring?: [number, number];
  onPath?: boolean;
}

export interface SegmentOptions {
  /** Members' marks: divorce ticks, the adoption ring, placeholder links (DECISIONS §10 #3, §8.2). */
  privateMarks: boolean;
  /** Pending (proposed) people: ghost ids from lib/proposals.ts buildGhosts(). */
  ghostIds?: Set<number>;
  /** Pending relationships: "s:{low}:{high}" for a spouse pair, "p:{parent}>{child}" for a parent link. */
  pendingPairs?: Set<string>;
  /** Links that say "diasuh" (lib/family-rules.ts raisedLinks): a dotted drop, members only. None while GATES.asuh is off. */
  raised?: Set<string>;
  /** Twin sets (lib/family-rules.ts twinSets): one fork each. None while GATES.kembar is off. */
  twins?: number[][];
}

const R = 8; // outer drops turn off the bar with this radius
const pairKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
const sameSet = (a: number[], b: number[]) => a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();

/** The family whose parents are exactly this pair, if the layout has one. */
export function familyOf(layout: TreeLayout, a: number, b: number): Family | undefined {
  return layout.families.find((f) => sameSet(f.parents, [a, b]));
}

/**
 * Every line of a layout, in world px, with its drawing family (`group`) and the order of the families
 * (`groups`: pending placeholder links, then childless couples in engine order, then `layout.families` in engine
 * order: DECISIONS §12.4, §12.12). Pure.
 */
export function layoutSegments(layout: TreeLayout, opts: SegmentOptions): { segments: LineSegment[]; groups: string[] } {
  const G = layout.geometry ?? GEOMETRY_LEGACY;
  const W = G.nodeW;
  const H = G.nodeH;
  const byId = new Map<number, LayoutNode>(layout.nodes.map((n) => [n.id, n]));
  const ghosts = opts.ghostIds ?? new Set<number>();
  const pend = opts.pendingPairs ?? new Set<string>();
  const raised = opts.privateMarks ? opts.raised ?? new Set<string>() : new Set<string>();
  const twinOf = new Map((opts.twins ?? []).flatMap((set, i) => set.map((id): [number, number] => [id, i])));
  const segments: LineSegment[] = [];
  const pre: string[] = [];
  const couplesCount = new Map<number, number>();
  for (const c of layout.couples) for (const id of [c.a, c.b]) couplesCount.set(id, (couplesCount.get(id) ?? 0) + 1);
  const groupOfPair = (a: number, b: number) => {
    const f = familyOf(layout, a, b);
    if (f) return `family:${f.key}`;
    const g = `couple:${pairKey(a, b)}`;
    if (!pre.includes(g)) pre.push(g);
    return g;
  };
  // placeholder links (Leluhur, members only)
  if (opts.privateMarks)
    (layout.ghostCouples ?? []).forEach((g, i) => {
      pre.unshift(`ghost:${i}`);
      segments.push({ id: `ghost:${i}`, kind: "placeholderLink", group: `ghost:${i}`, people: [], x1: g.x1, y1: g.y, x2: g.x2, y2: g.y });
    });
  for (const c of layout.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    if (!a || !b) continue;
    const id = `couple:${pairKey(c.a, c.b)}`;
    const group = groupOfPair(c.a, c.b);
    const pending = pend.has(`s:${pairKey(c.a, c.b)}`) || ghosts.has(c.a) || ghosts.has(c.b);
    if (c.route) {
      const r = c.route;
      segments.push({ id, kind: pending ? "pending" : "couple", group, people: [c.a, c.b], points: [[r.x1, r.top], [r.x1, r.y], [r.x2, r.y], [r.x2, r.top]] });
      continue;
    }
    const y = a.y + H / 2;
    const x1 = Math.min(a.x, b.x) + W;
    const x2 = Math.max(a.x, b.x);
    if (pending) segments.push({ id, kind: "pending", group, people: [c.a, c.b], x1, y1: y, x2, y2: y });
    else if (c.ended === "divorce" && opts.privateMarks) {
      const f = familyOf(layout, c.a, c.b);
      const [left, right] = a.x < b.x ? [c.a, c.b] : [c.b, c.a];
      const exSide = (couplesCount.get(left) ?? 0) < (couplesCount.get(right) ?? 0) ? "left" : "right";
      segments.push({ id, kind: "coupleDivorced", group, people: [c.a, c.b], x1, y1: y, x2, y2: y, stemX: f ? f.stemX : (x1 + x2) / 2, exSide });
    } else segments.push({ id, kind: "couple", group, people: [c.a, c.b], x1, y1: y, x2, y2: y });
  }
  for (const u of layout.unions ?? []) {
    const id = `union:${pairKey(u.a, u.b)}`;
    const group = groupOfPair(u.a, u.b);
    if (u.route) {
      const r = u.route;
      segments.push({ id, kind: "coupleCoparent", group, people: [u.a, u.b], points: [[r.x1, r.top], [r.x1, r.y], [r.x2, r.y], [r.x2, r.top]] });
    } else segments.push({ id, kind: "coupleCoparent", group, people: [u.a, u.b], x1: u.x1, y1: u.y, x2: u.x2, y2: u.y });
  }
  for (const g of layout.refCouples ?? []) {
    const id = `refcouple:${pairKey(g.a, g.b)}`;
    segments.push({ id, kind: g.married ? "couple" : "coupleCoparent", group: groupOfPair(g.a, g.b), people: [g.a, g.b], x1: g.x1, y1: g.y, x2: g.x2, y2: g.y });
  }
  for (const f of layout.families) {
    if (f.dashed && !opts.privateMarks) continue;
    const group = `family:${f.key}`;
    const allGhost = f.children.length > 0 && f.children.every((c) => ghosts.has(c) || f.parents.every((p) => pend.has(`p:${p}>${c}`)));
    const famKind: LineKind = f.dashed ? "placeholderLink" : allGhost ? "pending" : "descent";
    const isRaised = (c: number) => f.parents.some((p) => raised.has(`${p}>${c}`));
    const isPending = (c: number) => ghosts.has(c) || f.parents.some((p) => pend.has(`p:${p}>${c}`));
    // Twins: their drops leave the bar from one point, the middle of their cards (§8.3).
    const forkX = new Map<number, number>();
    if (!f.dashed) {
      const sets = new Map<number, LayoutNode[]>();
      for (const c of f.children) {
        const n = byId.get(c);
        const set = twinOf.get(c);
        if (n && set != null && !f.adopted.includes(c) && !isPending(c)) sets.set(set, [...(sets.get(set) ?? []), n]);
      }
      for (const set of sets.values())
        if (set.length > 1) for (const n of set) forkX.set(n.id, set.reduce((x, m) => x + m.x + W / 2, 0) / set.length);
    }
    const stops = [f.stemX, ...f.children.flatMap((c) => forkX.get(c) ?? (byId.has(c) ? byId.get(c)!.x + W / 2 : [])), ...(f.refs ?? []).map((q) => q.x)];
    const lo = forkX.size ? Math.min(...stops) : f.barLo;
    const hi = forkX.size ? Math.max(...stops) : f.barHi;
    const wide = hi - lo > 2 * R;
    const outer = (x: number) => (wide && Math.abs(x - lo) < 0.5 ? -1 : wide && Math.abs(x - hi) < 0.5 ? 1 : 0);
    // A fork leaves the bar from its very end (no rounded corner there), so the bar reaches the fork point.
    const square = (x: number) => Math.abs(f.stemX - x) < 0.5 || [...forkX.values()].some((v) => Math.abs(v - x) < 0.5);
    const barStart = !wide || square(lo) ? lo : lo + R;
    const barEnd = !wide || square(hi) ? hi : hi - R;
    const allRaised = famKind === "descent" && f.children.length > 0 && !(f.refs ?? []).length && f.children.every(isRaised);
    if (f.barY > f.stemY) segments.push({ id: `stem:${f.key}`, kind: allRaised ? "raisedDrop" : famKind, group, people: [...f.parents], x1: f.stemX, y1: f.stemY, x2: f.stemX, y2: f.barY });
    // `x`: where the drop leaves the bar; `to`: where it meets the card.
    const drops: { id: number; x: number; to: number; y: number; ref: boolean }[] = [];
    for (const c of f.children) {
      const n = byId.get(c);
      if (n) drops.push({ id: c, x: forkX.get(c) ?? n.x + W / 2, to: n.x + W / 2, y: n.y, ref: false });
    }
    for (const q of f.refs ?? []) drops.push({ id: q.id, x: q.x, to: q.x, y: q.y, ref: true });
    // the bar, split at the stem and every inner drop so the Jalur can take only its own stretch (§11.5)
    if (barEnd - barStart > 0.5) {
      const cuts = [barStart, barEnd, f.stemX, ...drops.map((d) => d.x)].filter((x) => x >= barStart - 0.5 && x <= barEnd + 0.5);
      const xs = [...new Set(cuts.map((x) => Math.round(x * 100) / 100))].sort((p, q) => p - q);
      for (let i = 1; i < xs.length; i++)
        segments.push({ id: `bar:${f.key}:${i - 1}`, kind: famKind, group, people: [...f.parents], x1: xs[i - 1], y1: f.barY, x2: xs[i], y2: f.barY });
    }
    for (const d of drops) {
      const fork = !d.ref && forkX.has(d.id);
      const side = fork || Math.abs(d.x - f.stemX) < 0.5 ? 0 : outer(d.x);
      const pendingDrop = famKind === "placeholderLink" ? false : isPending(d.id);
      const adopted = !d.ref && opts.privateMarks && f.adopted.includes(d.id);
      const kind: LineKind = famKind === "placeholderLink" ? "placeholderLink" : pendingDrop ? "pending" : !d.ref && isRaised(d.id) ? "raisedDrop" : adopted ? "adoptedDrop" : fork ? "twinFork" : "descent";
      const seg: LineSegment = { id: d.ref ? `ref:${f.key}:${d.id}` : `drop:${f.key}:${d.id}`, kind, group, people: [...f.parents, d.id] };
      if (side) {
        seg.points = [[d.x - side * R, f.barY], [d.x, f.barY], [d.x, d.y]];
        seg.r = R;
      } else Object.assign(seg, { x1: d.x, y1: f.barY, x2: d.to, y2: d.y });
      if (kind === "adoptedDrop") seg.ring = [d.x, f.barY + 6];
      segments.push(seg);
    }
  }
  const groups = [...pre, ...layout.families.filter((f) => !f.dashed || opts.privateMarks).map((f) => `family:${f.key}`)];
  return { segments, groups };
}

/** The height of an Ikhtisar bar in world px (`--bar-h`), centred in its card's box. */
export const BAR_H = 28;

/** Ikhtisar: the lines that end on a card's top or bottom edge run on to its bar, which is lower than the card, so no
 * line stops in the air. Only vertical ends move; the rest of the line stays where the layout put it. Pure. */
export function linesToBars(segments: LineSegment[], layout: TreeLayout): LineSegment[] {
  const G = layout.geometry ?? GEOMETRY_LEGACY;
  const gap = (G.nodeH - BAR_H) / 2;
  const boxes = [...layout.nodes, ...(layout.refs ?? [])];
  /** The end (x, y) of a vertical piece coming from `fromY`, moved onto the bar when it lies on a card's edge. */
  const end = (x: number, y: number, fromY: number) => {
    const at = (edge: (b: { x: number; y: number }) => number) => boxes.some((b) => x >= b.x - 0.5 && x <= b.x + G.nodeW + 0.5 && Math.abs(edge(b) - y) < 0.75);
    if (fromY < y && at((b) => b.y)) return y + gap;
    if (fromY > y && at((b) => b.y + G.nodeH)) return y - gap;
    return y;
  };
  return segments.map((s) => {
    if (s.points) {
      const p = s.points;
      const n = p.length - 1;
      const y0 = end(p[0][0], p[0][1], p[1][1]);
      const yn = end(p[n][0], p[n][1], p[n - 1][1]);
      if (y0 === p[0][1] && yn === p[n][1]) return s;
      return { ...s, points: p.map(([x, y], i) => [x, i === 0 ? y0 : i === n ? yn : y] as [number, number]) };
    }
    const y1 = end(s.x1!, s.y1!, s.y2!);
    const y2 = end(s.x2!, s.y2!, s.y1!);
    return y1 === s.y1 && y2 === s.y2 ? s : { ...s, y1, y2 };
  });
}

/** SVG path data of a segment in world px: `d` (the line), `ticks` (divorce: two 45° ticks in a 10 px gap 4 px from
 * the stem toward the ex-partner, §8.3), `ring` (adoption: an open ring r 5 centred 6 px below the bar). */
export function segmentPath(s: LineSegment): { d: string; ticks?: string; ring?: { cx: number; cy: number; r: number } } {
  const f = (n: number) => Math.round(n * 100) / 100;
  let d: string;
  if (s.points) {
    const p = s.points;
    const r = s.r ?? 0;
    d = `M ${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 1; i < p.length; i++) {
      const [x, y] = p[i];
      if (r && i < p.length - 1) {
        const [px, py] = p[i - 1];
        const [nx, ny] = p[i + 1];
        const l1 = Math.hypot(x - px, y - py) || 1;
        const l2 = Math.hypot(nx - x, ny - y) || 1;
        const a = Math.min(r, l1);
        const b = Math.min(r, l2);
        d += ` L ${f(x - ((x - px) / l1) * a)} ${f(y - ((y - py) / l1) * a)} Q ${f(x)} ${f(y)} ${f(x + ((nx - x) / l2) * b)} ${f(y + ((ny - y) / l2) * b)}`;
      } else d += ` L ${f(x)} ${f(y)}`;
    }
  } else d = `M ${f(s.x1!)} ${f(s.y1!)} L ${f(s.x2!)} ${f(s.y2!)}`;
  const out: { d: string; ticks?: string; ring?: { cx: number; cy: number; r: number } } = { d };
  if (s.kind === "coupleDivorced" && s.stemX != null) {
    const y = s.y1!;
    const g0 = s.exSide === "right" ? s.stemX + 4 : s.stemX - 14;
    const g1 = g0 + 10;
    out.d = `M ${f(s.x1!)} ${f(y)} L ${f(g0)} ${f(y)} M ${f(g1)} ${f(y)} L ${f(s.x2!)} ${f(y)}`;
    const gc = g0 + 5;
    const o = 2.83;
    out.ticks = [gc - 2, gc + 2].map((x) => `M ${f(x - o)} ${f(y + o)} L ${f(x + o)} ${f(y - o)}`).join(" ");
  }
  if (s.ring) out.ring = { cx: s.ring[0], cy: s.ring[1], r: 5 };
  return out;
}

// ------------------------------------------------------------------ crossings (DECISIONS §12.4, §12.12)

/** The straight pieces of a segment, in world px: [x1, y1, x2, y2] each. */
export function segmentPieces(s: Pick<LineSegment, "points" | "x1" | "y1" | "x2" | "y2">): [number, number, number, number][] {
  if (s.points) {
    const out: [number, number, number, number][] = [];
    for (let i = 1; i < s.points.length; i++) out.push([...s.points[i - 1], ...s.points[i]] as [number, number, number, number]);
    return out;
  }
  return [[s.x1!, s.y1!, s.x2!, s.y2!]];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function meet(p: number[], q: number[], tol = 0.75): { x: number; y: number; kind: "cross" | "touch" } | null {
  const [x1, y1, x2, y2] = p;
  const [x3, y3, x4, y4] = q;
  const Lp = Math.hypot(x2 - x1, y2 - y1);
  const Lq = Math.hypot(x4 - x3, y4 - y3);
  if (Lp < 0.01 || Lq < 0.01) return null;
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < 1e-9 * Lp * Lq) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  const tp = tol / Lp;
  const tq = tol / Lq;
  if (t < -tp || t > 1 + tp || u < -tq || u > 1 + tq) return null;
  const endP = t < tp || t > 1 - tp;
  const endQ = u < tq || u > 1 - tq;
  if (endP && endQ) return null;
  return { x: r2(x1 + t * (x2 - x1)), y: r2(y1 + t * (y2 - y1)), kind: endP || endQ ? "touch" : "cross" };
}

export interface Crossing {
  early: string;
  late: string;
  earlyGroup: string;
  lateGroup: string;
  x: number;
  y: number;
  kind: "cross" | "touch";
}

/** Lines of two different families that cross (or one ends on the other). `late` is the line of the family drawn
 * later (in `groups` order; default: first appearance), which carries the casing. A port of the kit's
 * findCrossings (docs/redesign/reference/kit/tree-draw.mjs). */
export function findCrossings(segments: Pick<LineSegment, "id" | "group" | "points" | "x1" | "y1" | "x2" | "y2">[], groups?: string[]): Crossing[] {
  const order = new Map((groups ?? []).map((g, i) => [g, i]));
  for (const s of segments) {
    const g = s.group ?? "";
    if (!order.has(g)) order.set(g, order.size);
  }
  const items = segments.map((s, i) => {
    const pieces = segmentPieces(s);
    const xs = pieces.flatMap((p) => [p[0], p[2]]);
    const ys = pieces.flatMap((p) => [p[1], p[3]]);
    return { s, i, g: s.group ?? "", pieces, box: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1] };
  });
  const C = 256;
  const cells = new Map<string, typeof items>();
  for (const it of items)
    for (let cx = Math.floor(it.box[0] / C); cx <= Math.floor(it.box[2] / C); cx++)
      for (let cy = Math.floor(it.box[1] / C); cy <= Math.floor(it.box[3] / C); cy++) {
        const k = cx + "," + cy;
        const list = cells.get(k);
        if (list) list.push(it);
        else cells.set(k, [it]);
      }
  const seen = new Set<string>();
  const out: Crossing[] = [];
  for (const list of cells.values())
    for (let a = 0; a < list.length; a++)
      for (let b = a + 1; b < list.length; b++) {
        const A = list[a];
        const B = list[b];
        if (A.g === B.g) continue;
        const pk = A.i < B.i ? A.i + ":" + B.i : B.i + ":" + A.i;
        if (seen.has(pk)) continue;
        seen.add(pk);
        if (A.box[0] > B.box[2] || B.box[0] > A.box[2] || A.box[1] > B.box[3] || B.box[1] > A.box[3]) continue;
        for (const p of A.pieces)
          for (const q of B.pieces) {
            const hit = meet(p, q);
            if (!hit) continue;
            const [early, late] = order.get(A.g)! < order.get(B.g)! || (order.get(A.g) === order.get(B.g) && A.i < B.i) ? [A, B] : [B, A];
            out.push({ early: early.s.id, late: late.s.id, earlyGroup: early.g, lateGroup: late.g, x: hit.x, y: hit.y, kind: hit.kind });
          }
      }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Stroke width of a kind in screen px (DECISIONS §8.3): "=" 5, path 3, asuh 2.5, placeholder 1.5, others 2. */
export function strokeWidth(s: Pick<LineSegment, "kind" | "onPath">): number {
  if (s.kind === "couple" || s.kind === "coupleDivorced") return 5;
  if (s.kind === "placeholderLink") return 1.5;
  if (s.kind === "raisedDrop") return 2.5;
  if (s.kind === "pending") return 2;
  return s.onPath ? 3 : 2;
}

export type DrawItem =
  | { role: "casing" | "line"; key: string; seg: LineSegment }
  | { role: "patch-casing" | "patch"; key: string; seg: LineSegment; at: [number, number]; dir: [number, number]; half: number; toStart: number; toEnd: number };

const isCouple = (s: LineSegment) => s.kind === "couple" || s.kind === "coupleDivorced";

/**
 * The lines in draw order (DECISIONS §12.4, §12.12): families one after the other in `groups` order; inside a family
 * first the casings of its lines that cross an earlier family's line (key "casing:<id>": the line's own path in the
 * canvas colour, stroke + 4), then its lines (ordinary, then on the path, then "=" rules, then "=" on the path).
 * Last, a path patch for every crossing where the earlier line is on the path and the later is not: a short piece of
 * the earlier line ("patch:<early>@<late>"), centred on the crossing, with its own casing ("casing:patch:…"),
 * `half` screen px each way (the later stroke's casing half-width + 2), never past the ends of its piece: `toStart` and
 * `toEnd` are the world px from the crossing to the piece's ends (the kit's patchSeg clips the same way). The renderer
 * draws each half at min(half / k, toStart or toEnd) world px (tree.css `.tree-patch`, with --inv-k).
 */
export function drawRuns(segments: LineSegment[], groups: string[], crossings: Crossing[]): DrawItem[] {
  const order = new Map(groups.map((g, i) => [g, i]));
  for (const s of segments) if (!order.has(s.group)) order.set(s.group, order.size);
  const rank = (s: LineSegment) => (isCouple(s) ? 2 : 0) + (s.onPath ? 1 : 0);
  const sorted = segments.map((s, i) => [s, i] as const).sort((a, b) => order.get(a[0].group)! - order.get(b[0].group)! || rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const cased = new Set(crossings.map((c) => c.late));
  const out: DrawItem[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j < sorted.length && sorted[j].group === sorted[i].group) j++;
    const run = sorted.slice(i, j);
    for (const s of run) if (cased.has(s.id)) out.push({ role: "casing", key: "casing:" + s.id, seg: s });
    for (const s of run) out.push({ role: "line", key: s.id, seg: s });
    i = j;
  }
  const byId = new Map(segments.map((s) => [s.id, s]));
  const done = new Set<string>();
  for (const cr of crossings) {
    const key = cr.early + "@" + cr.late;
    if (cr.kind !== "cross" || done.has(key)) continue;
    done.add(key);
    const A = byId.get(cr.early);
    const B = byId.get(cr.late);
    if (!A || !B || !A.onPath || B.onPath) continue;
    const piece = segmentPieces(A).find(([x1, y1, x2, y2]) => Math.abs((x2 - x1) * (cr.y - y1) - (y2 - y1) * (cr.x - x1)) < 0.5 * Math.hypot(x2 - x1, y2 - y1) + 0.01 &&
      cr.x >= Math.min(x1, x2) - 0.8 && cr.x <= Math.max(x1, x2) + 0.8 && cr.y >= Math.min(y1, y2) - 0.8 && cr.y <= Math.max(y1, y2) + 0.8);
    if (!piece) continue;
    const [x1, y1, x2, y2] = piece;
    const L = Math.hypot(x2 - x1, y2 - y1);
    const dir: [number, number] = [r2((x2 - x1) / L), r2((y2 - y1) / L)];
    const half = (strokeWidth(B) + 4) / 2 + 2;
    const t = Math.min(L, Math.max(0, ((cr.x - x1) * (x2 - x1) + (cr.y - y1) * (y2 - y1)) / L));
    const ends = { toStart: r2(t), toEnd: r2(L - t) };
    out.push({ role: "patch-casing", key: "casing:patch:" + key, seg: A, at: [cr.x, cr.y], dir, half, ...ends });
    out.push({ role: "patch", key: "patch:" + key, seg: A, at: [cr.x, cr.y], dir, half, ...ends });
  }
  return out;
}

// ------------------------------------------------------------------ the path "Jalur" (DECISIONS §11.5)

/**
 * The persons along the line of kinship from `fromId` (the centred person, the view root) to `toId` (the selected
 * person): the shortest chain of drawn lines, neighbours tried in id order. A step goes from a child to a parent it
 * is drawn under (`drawnParents`, the engine's rule P: never a secondary parent, which is a chip, not a line) and
 * back, or between partners (spouses and co-parents, `foldPartners`). When `fromId` is null or equals `toId`: the
 * selected person's ancestor line, up to the topmost drawn ancestor (at each step the parent with the longest line of
 * ancestors above them; ties: the lower id). No selection: []. Pass the people and relationships of what is drawn,
 * so the path never leaves the canvas; without `people` everyone counts as gender not filled.
 */
export function jalurIds(relationships: Relationship[], fromId: number | null, toId: number | null, people?: Person[]): number[] {
  if (toId == null) return [];
  const parents = new Map<number, number[]>();
  const nb = new Map<number, number[]>();
  const add = (m: Map<number, number[]>, k: number, v: number) => {
    const a = m.get(k);
    if (!a) m.set(k, [v]);
    else if (!a.includes(v)) a.push(v);
  };
  const ids = new Set<number>();
  for (const r of relationships) ids.add(r.person_a).add(r.person_b);
  const g = familyGraph(people ?? [...ids].map((id) => ({ id, gender: "" }) as unknown as Person), relationships);
  for (const c of g.byId.keys())
    for (const p of drawnParents(g, c)) {
      add(parents, c, p);
      add(nb, c, p);
      add(nb, p, c);
    }
  for (const [a, list] of foldPartners(g)) for (const b of list) add(nb, a, b);
  if (fromId == null || fromId === toId) {
    const depth = new Map<number, number>();
    const up = (id: number, seen: Set<number>): number => {
      if (depth.has(id)) return depth.get(id)!;
      if (seen.has(id)) return 0;
      seen.add(id);
      const d = Math.max(0, ...(parents.get(id) ?? []).map((p) => up(p, seen) + 1));
      depth.set(id, d);
      return d;
    };
    const line = [toId];
    let cur = toId;
    while ((parents.get(cur) ?? []).length) {
      const next = [...parents.get(cur)!].sort((a, b) => up(b, new Set()) - up(a, new Set()) || a - b)[0];
      if (line.includes(next)) break;
      line.push(next);
      cur = next;
    }
    return line;
  }
  const prev = new Map<number, number>([[fromId, fromId]]);
  const queue = [fromId];
  while (queue.length && !prev.has(toId)) {
    const x = queue.shift()!;
    for (const y of [...(nb.get(x) ?? [])].sort((a, b) => a - b))
      if (!prev.has(y)) {
        prev.set(y, x);
        queue.push(y);
      }
  }
  if (!prev.has(toId)) return [];
  const out = [toId];
  while (out[out.length - 1] !== fromId) out.push(prev.get(out[out.length - 1])!);
  return out.reverse();
}

/** Marks the segments the Jalur runs over (onPath): for a parent and child, the family's stem, the stretch of its bar
 * between the stem and the child's drop, the drop, and the parents' "=" or co-parent line (the rule turns --path,
 * §11.5); for two partners, their line. Returns new segments; the input is not changed. */
export function markPath(segments: LineSegment[], layout: TreeLayout, ids: number[]): LineSegment[] {
  const on = new Set<string>();
  const lineOf = (a: number, b: number) => [`couple:${pairKey(a, b)}`, `union:${pairKey(a, b)}`, `refcouple:${pairKey(a, b)}`];
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const W = (layout.geometry ?? GEOMETRY_LEGACY).nodeW;
  for (let i = 1; i < ids.length; i++) {
    const [u, v] = [ids[i - 1], ids[i]];
    const fam = (p: number, c: number) => layout.families.find((f) => f.parents.includes(p) && (f.children.includes(c) || (f.refs ?? []).some((q) => q.id === c)));
    const f = fam(u, v) ?? fam(v, u);
    if (!f) {
      for (const k of lineOf(u, v)) on.add(k);
      continue;
    }
    const child = f.parents.includes(u) && (f.children.includes(v) || (f.refs ?? []).some((q) => q.id === v)) ? v : u;
    const isRef = !f.children.includes(child);
    const n = byId.get(child);
    const fork = segments.find((s) => s.kind === "twinFork" && s.id === `drop:${f.key}:${child}`);
    const dropX = isRef ? (f.refs ?? []).find((q) => q.id === child)!.x : fork ? fork.x1! : n ? n.x + W / 2 : f.stemX;
    on.add(`stem:${f.key}`);
    on.add(isRef ? `ref:${f.key}:${child}` : `drop:${f.key}:${child}`);
    const lo = Math.min(f.stemX, dropX) - 0.5;
    const hi = Math.max(f.stemX, dropX) + 0.5;
    for (const s of segments) if (s.id.startsWith(`bar:${f.key}:`) && Math.min(s.x1!, s.x2!) >= lo && Math.max(s.x1!, s.x2!) <= hi) on.add(s.id);
    if (f.parents.length === 2) for (const k of lineOf(f.parents[0], f.parents[1])) on.add(k);
  }
  return segments.map((s) => (on.has(s.id) ? { ...s, onPath: true } : s.onPath ? { ...s, onPath: false } : s));
}

/** SVG path data (world px) of the Jalur between `ids` (jalurIds) on a layout. */
export function jalurPaths(layout: TreeLayout, ids: number[]): string[] {
  const { segments } = layoutSegments(layout, { privateMarks: true });
  return markPath(segments, layout, ids).filter((s) => s.onPath).map((s) => segmentPath(s).d);
}

// ------------------------------------------------------------------ chips (DECISIONS §8.3, §8.4, §11.4, §12.12)

export interface ChipSpec {
  key: string;
  text: string;
  tone: "line" | "pending" | "success";
  /** x: the chip's centre (anchor "centre") or its left edge (anchor "left"); y: its top. World px. */
  x: number;
  y: number;
  anchor: "centre" | "left";
  w: number;
  group: string;
  people: number[];
}
export interface ChipContext {
  relationships: Relationship[];
  people: Map<number, Person>;
  words: TreeWords;
  privateMarks: boolean;
  ghostIds?: Set<number>;
  measure?: Measure;
}

/** A chip's width: 14/600 text with letter-spacing 0.005em, padding 8 + 8, border 1 + 1, and a 16 px icon + 4 gap. */
export function chipWidth(text: string, measure: Measure = tableMeasure, icon = false): number {
  return Math.ceil(measure(text, 600) - [...text].length * 0.07 + 18 + (icon ? 20 : 0));
}

const CHIP_H = 24;

/** A chip's box in world px, [left, top, right, bottom], at its own top or at `y`. */
export function chipBox(c: Pick<ChipSpec, "x" | "y" | "w" | "anchor">, y: number = c.y): [number, number, number, number] {
  return c.anchor === "left" ? [c.x, y, c.x + c.w, y + CHIP_H] : [c.x - c.w / 2, y, c.x + c.w / 2, y + CHIP_H];
}

const overlaps = (a: number[], b: number[], m = 0) => a[0] < b[2] - m && b[0] < a[2] - m && a[1] < b[3] - m && b[1] < a[3] - m;

function pieceHits([x1, y1, x2, y2]: [number, number, number, number], [l, t, r, b]: number[]): boolean {
  if (Math.abs(y1 - y2) < 0.01) return y1 > t && y1 < b && Math.max(x1, x2) > l && Math.min(x1, x2) < r;
  if (Math.abs(x1 - x2) < 0.01) return x1 > l && x1 < r && Math.max(y1, y2) > t && Math.min(y1, y2) < b;
  for (let i = 0; i <= 40; i++) {
    const x = x1 + ((x2 - x1) * i) / 40;
    const y = y1 + ((y2 - y1) * i) / 40;
    if (x > l && x < r && y > t && y < b) return true;
  }
  return false;
}

/** The ids of the segments outside `ownGroup` whose drawn stroke (half its width each side, at least 1 px) a box
 * covers: DECISIONS §12.3, no chip, tab or pill on a line that is not its own (the kit's linesCovered). */
export function linesUnder(box: number[], segments: LineSegment[], ownGroup?: string): string[] {
  return segments
    .filter((s) => s.group !== ownGroup && segmentPieces(s).some((pc) => {
      const h = Math.max(1, strokeWidth(s) / 2);
      return pieceHits(pc, [box[0] - h, box[1] - h, box[2] + h, box[3] + h]);
    }))
    .map((s) => s.id);
}

/** The cards of a layout as boxes (world px): people, reference cards and, for members, the Leluhur placeholders. */
function cardBoxes(layout: TreeLayout, privateMarks: boolean): number[][] {
  const G = layout.geometry ?? GEOMETRY_LEGACY;
  return [
    ...layout.nodes.map((n) => [n.x, n.y, n.x + G.nodeW, n.y + G.nodeH]),
    ...(layout.refs ?? []).map((q) => [q.x, q.y, q.x + q.w, q.y + q.h]),
    ...(privateMarks ? (layout.placeholders ?? []).map((q) => [q.x, q.y, q.x + G.nodeW, q.y + G.nodeH]) : []),
  ];
}

/** The chips of a layout's lines (DECISIONS §8.4, the kit's TREE-STYLE.md placement rules): "ke-n", "rujuk",
 * "hingga {year}", members' "cerai {year}" on a couple's stem with its top 4 px below the card row (a childless
 * couple: under the gap's middle); a bracketed union's chip 4 px below its bracket, at the bracket's foot where the
 * stem continues (childless: under the bracket's middle); members' "angkat" on an adopted child's drop 14 px below the
 * bar (under the ring), or beside the drop (left edge 12 px right of it, 8 px below the bar) when the row gap leaves
 * no room above the card (COMPACT); "Usulan" on a pending drop's midpoint. Then, as the kit: in order of top, then
 * x, a chip that touches a card, comes within 2 px of an earlier chip, or covers a line of another group
 * (`linesUnder`) slides down its own stem in 2 px steps, never lower than 30 px above its family's bar; a chip that
 * finds no free place stays where it was. */
export function lineChips(layout: TreeLayout, segments: LineSegment[], ctx: ChipContext): ChipSpec[] {
  const G = layout.geometry ?? GEOMETRY_LEGACY;
  const W = G.nodeW;
  const H = G.nodeH;
  const measure = ctx.measure ?? tableMeasure;
  const w = ctx.words;
  const ghosts = ctx.ghostIds ?? new Set<number>();
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const segById = new Map(segments.map((s) => [s.id, s]));
  const count = new Map<number, number>();
  for (const c of layout.couples) for (const id of [c.a, c.b]) count.set(id, (count.get(id) ?? 0) + 1);
  const out: ChipSpec[] = [];
  const limits = new Map<ChipSpec, number>();
  for (const c of layout.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    const seg = segById.get(`couple:${pairKey(c.a, c.b)}`);
    if (!a || !b || !seg || seg.kind === "pending") continue;
    const parts: string[] = [];
    const ranked = Object.keys(c.marriageNo ?? {}).map(Number).sort((p, q) => (count.get(q) ?? 0) - (count.get(p) ?? 0) || p - q);
    if (ranked.length) parts.push(wordFill(w.chip.marriageNo, { n: c.marriageNo![ranked[0]] }));
    if (c.rujuk !== undefined) parts.push(c.rujuk ? wordFill(w.chip.rujukYear, { year: c.rujuk.slice(0, 4) }) : w.chip.rujuk);
    if (c.ended === "death") {
      const years = [c.a, c.b].map((id) => ctx.people.get(id)).filter((p): p is Person => !!p && !p.is_living && !!p.death_date).map((p) => Number(p.death_date!.slice(0, 4)));
      if (years.length) parts.push(wordFill(w.chip.until, { year: Math.min(...years) }));
    }
    if (c.ended === "divorce" && ctx.privateMarks) {
      const ends = ctx.relationships.filter((r) => r.type === "spouse" && pairKey(r.person_a, r.person_b) === pairKey(c.a, c.b) && r.end_date).map((r) => r.end_date!).sort();
      parts.push(ends.length ? wordFill(w.chip.divorce, { year: ends[ends.length - 1].slice(0, 4) }) : w.chip.divorceNoYear);
    }
    if (!parts.length) continue;
    const text = parts.join(w.chip.join);
    const f = familyOf(layout, c.a, c.b);
    let x: number;
    let y: number;
    if (c.route) {
      x = f ? c.route.x2 : (c.route.x1 + c.route.x2) / 2;
      y = c.route.y + 4;
    } else {
      x = f ? f.stemX : (Math.min(a.x, b.x) + W + Math.max(a.x, b.x)) / 2;
      y = a.y + H + 4;
    }
    const chip: ChipSpec = { key: `chip:couple:${pairKey(c.a, c.b)}`, text, tone: "line", x, y, anchor: "centre", w: chipWidth(text, measure), group: seg.group, people: [c.a, c.b] };
    out.push(chip);
    limits.set(chip, f ? f.barY - CHIP_H - 6 : y);
  }
  if (ctx.privateMarks)
    for (const f of layout.families)
      for (const c of f.adopted) {
        const n = byId.get(c);
        if (!n || ghosts.has(c)) continue;
        const drop = n.x + W / 2;
        const beside = f.barY + 14 + CHIP_H > n.y - 2;
        // "angkat", or "asuh" for a child who is only raised here.
        const asuh = segById.get(`drop:${f.key}:${c}`)?.kind === "raisedDrop";
        const text = asuh ? w.chip.raised : w.chip.adopted;
        const chip: ChipSpec = { key: `chip:${asuh ? "raised" : "adopted"}:${f.key}:${c}`, text, tone: "line", x: beside ? drop + 12 : drop, y: f.barY + (beside ? 8 : 14), anchor: beside ? "left" : "centre", w: chipWidth(text, measure), group: `family:${f.key}`, people: [...f.parents, c] };
        out.push(chip);
        limits.set(chip, chip.y);
      }
  // One "kembar" per fork, under the point it leaves the bar; 6 px below the bar when the row gap is short.
  const forks = new Map<string, LineSegment[]>();
  for (const s of segments) if (s.kind === "twinFork") forks.set(`${s.group}:${s.x1}`, [...(forks.get(`${s.group}:${s.x1}`) ?? []), s]);
  for (const set of forks.values()) {
    const { x1, y1, y2, group } = set[0];
    const people = [...new Set(set.flatMap((s) => s.people))];
    const chip: ChipSpec = { key: `chip:twins:${set[0].id}`, text: w.chip.twins, tone: "line", x: x1!, y: y1! + (y1! + 14 + CHIP_H > y2! - 2 ? 6 : 14), anchor: "centre", w: chipWidth(w.chip.twins, measure), group, people };
    out.push(chip);
    limits.set(chip, chip.y);
  }
  for (const s of segments) {
    if (s.kind !== "pending" || !s.id.startsWith("drop:")) continue;
    const pieces = segmentPieces(s);
    const [x1, y1, x2, y2] = pieces[pieces.length - 1];
    const chip: ChipSpec = { key: `chip:pending:${s.id}`, text: w.chip.pending, tone: "pending", x: (x1 + x2) / 2, y: (y1 + y2) / 2 - CHIP_H / 2, anchor: "centre", w: chipWidth(w.chip.pending, measure, true), group: s.group, people: s.people };
    out.push(chip);
    limits.set(chip, chip.y);
  }
  const cards = cardBoxes(layout, ctx.privateMarks);
  const placed: number[][] = [];
  for (const chip of [...out].sort((p, q) => p.y - q.y || p.x - q.x)) {
    const bad = (y: number) => {
      const r = chipBox(chip, y);
      return cards.some((q) => overlaps(r, q, 0.5)) || placed.some((q) => overlaps(r, q, -2)) || linesUnder(r, segments, chip.group).length > 0;
    };
    const limit = limits.get(chip) ?? chip.y;
    let y = chip.y;
    while (bad(y) && y + 2 <= limit) y += 2;
    if (!bad(y)) chip.y = y;
    placed.push(chipBox(chip));
  }
  return out;
}

// ------------------------------------------------------------------ fold pills (DECISIONS §8.4, §12.13, §12.14)

export interface PillSpec {
  /** "fold:" + the folded family's key (lib/lineage.ts FoldFamily.key, its parents in view). */
  key: string;
  /** Who a tap unfolds (FoldFamily.id): TreeView toggleFold(person). */
  person: number;
  /** The family's parents in view (one or two). */
  parents: number[];
  /** Its folded children ("{n} anak"; pending children never count). */
  count: number;
  /** Everyone folded under it, the children and everyone below them. */
  folded: number;
  /** The pill's centre, world px; the pill is 32 tall (its hit box 48 screen px). */
  x: number;
  y: number;
  /** Where the family's stem starts (the parents' line, the co-parent join, a bracket, or the lone parent's card). */
  stemY: number;
  /** The line from there to the pill's top centre (lib/lineage.ts `FoldPill.path`): the family's own stem straight
   * down, or, where the stem has no clear place, the family's line to the stand-in's empty slot (stem, bar, drop). */
  path: [number, number][];
  /** The pill's width (14/600 text + padding 12 + 12, border 1.5 + 1.5, chevron 16 + gap 4). */
  w: number;
}

const PILL_H = 32;

/**
 * One "N anak" pill per folded family (DECISIONS §8.4, §12.13, §12.14; TREE-STYLE.md section 4), placed by
 * lib/lineage.ts `placeFoldPills`, the code the canvas kit and the harness run: on the family's own stem
 * (`splitStandIns` `stems`), its top 12 px below the pair, the co-parent join or the bracket. In the engine's family
 * order, a pill that would overlap a card, a chip, an earlier pill or another family's line moves down its own stem
 * until it is clear (4 px; 8 px from a chip), or follows the family's own line into the stand-in's empty slot.
 * `layout` is the split layout (no stand-ins); `chips` are lineChips' placed chips; the width is measured as drawn.
 */
export function foldPills(layout: TreeLayout, families: FoldFamily[], stems: Map<string, FoldStem>, chips: ChipSpec[], words: TreeWords, measure: Measure = tableMeasure): PillSpec[] {
  const width = (f: FoldFamily) => {
    const text = f.kids.length === 1 ? words.fold.child : wordFill(words.fold.children, { n: f.kids.length });
    return Math.ceil(measure(text, 600) - [...text].length * YEARS_LETTER_SPACING + 24 + 3 + 20);
  };
  const kept: PillObstacle[] = chips.map((c) => {
    const [x1, y1, x2, y2] = chipBox(c);
    return { x1, y1, x2, y2, pad: 8 };
  });
  return placeFoldPills(layout, families, stems, (f) => ({ w: width(f), h: PILL_H }), kept).map((p) => ({
    key: `fold:${p.key}`,
    person: p.id,
    parents: [...p.parents],
    count: p.children,
    folded: p.descendants,
    x: p.x,
    y: p.y + PILL_H / 2,
    stemY: p.stemY,
    path: p.path,
    w: p.w,
  }));
}

/** The line of each folded family down to its pill (DECISIONS §12.13: the family keeps its stem): one segment per
 * piece of the pill's `path`, kind "descent", group = the pill's key, id "stem:{pill key}" for the first piece and
 * "stem:{pill key}:{i}" for the bar and the drop of a pill in the stand-in's slot. */
export function pillStems(pills: PillSpec[]): LineSegment[] {
  const out: LineSegment[] = [];
  for (const p of pills)
    for (let i = 1; i < p.path.length; i++) {
      const [x1, y1] = p.path[i - 1];
      const [x2, y2] = p.path[i];
      if (Math.abs(x2 - x1) + Math.abs(y2 - y1) < 0.5) continue;
      out.push({ id: i === 1 ? `stem:${p.key}` : `stem:${p.key}:${i - 1}`, kind: "descent", group: p.key, people: [...p.parents], x1, y1, x2, y2 });
    }
  return out;
}

/** A pill's box in world px, [left, top, right, bottom]. */
export function pillBox(p: Pick<PillSpec, "x" | "y" | "w">): [number, number, number, number] {
  return [p.x - p.w / 2, p.y - PILL_H / 2, p.x + p.w / 2, p.y + PILL_H / 2];
}
