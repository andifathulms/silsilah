// Who is `other` to `me`? The kinship engine of the share page and the landing (spec-kinship §3.2, §3.4; DECISIONS
// §11.15): pure, no words, no React. `Kin` is field for field the backend's `kin` object, so from phase 08
// lib/kin-path.test.mjs compares this file with backend/people/kinship/cases.json. Walk order: self, spouse, blood
// (birth and adoptive edges), asuh, then by marriage.
import type { Person, Relationship } from "./types";

export type KinType = "self" | "spouse" | "blood" | "asuh" | "affinal" | "none";
export type KinHop = "U" | "D" | "S" | "RU" | "RD";
export type KinStatus = "divorced" | "death" | "ended" | "ongoing";

export interface Kin {
  v: 2;
  type: KinType;
  path: number[]; // me … other; hops.length + 1 ids
  hops: KinHop[];
  signature: string; // "U2 D1", "S U1", "RU1"
  up: number;
  down: number;
  gender: "M" | "F" | "";
  side: "father" | "mother" | "parent" | null;
  order: "older" | "younger" | null; // other compared with me
  line_order: "older" | "younger" | null; // the two people just below the common ancestor
  twin: boolean;
  half: "paternal" | "maternal" | "unknown" | null;
  one_parent_known: boolean;
  adoptive: boolean;
  step: "parent" | "child" | "sibling" | null;
  asuh: "parent" | "child" | "sibling" | null;
  spouse_status: KinStatus | null;
  overlap_known: boolean;
  before_birth: boolean;
  double: boolean;
  also: Kin | null;
}

type Kind = "bio" | "adopted" | "raised";
type Bounds = [lo: string | null, hi: string | null];
interface Node { id: number; gender: "M" | "F" | ""; living: boolean; birth: Bounds; death: Bounds; exactBirth: string | null; order: number | null; rank: number | null; twins: number | null }
interface Marriage { id: number; a: number; b: number; start: Bounds; end: Bounds; reason: string; ended: boolean; hasStart: boolean }

export interface KinGraph {
  nodes: Map<number, Node>;
  parents: Map<number, Map<number, Kind>>; // child → parent → kind
  children: Map<number, Map<number, Kind>>;
  marriages: Map<number, Marriage[]>;
  depths: Map<number, Map<number, number>>; // memo of ancestors()
  walks: Map<number, Map<number, Walk>>; // memo of byMarriage()
}

const ABOUT_YEARS = 10;
const pad = (y: number) => String(Math.min(9999, Math.max(1, y))).padStart(4, "0");

/** [earliest, latest] day a recorded date can mean; null = open. */
function bounds(d: string | null | undefined, precision: string | null | undefined): Bounds {
  if (!d) return [null, null];
  const y = Number(d.slice(0, 4));
  if (precision === "year") return [`${pad(y)}-01-01`, `${pad(y)}-12-31`];
  if (precision === "about") return [`${pad(y - ABOUT_YEARS)}-01-01`, `${pad(y + ABOUT_YEARS)}-12-31`];
  if (precision === "before") return [null, d];
  if (precision === "after") return [d, null];
  return [d, d];
}
const before = (a: string | null, b: string | null) => a != null && b != null && a < b;
const minKnown = (xs: (string | null)[]) => xs.filter((x): x is string => x != null).sort()[0] ?? null;

type Rel = Relationship & { nonbio_kind?: string | null; start_date_precision?: string | null; end_date_precision?: string | null };
type Someone = Person & { twin_group?: number | null; sibling_rank?: number | null };

function kindOf(r: Rel): Kind {
  if (r.nonbio_kind === "raised") return "raised";
  if (r.nonbio_kind === "adopted" || r.is_biological === false) return "adopted";
  return "bio"; // also an edge whose kind the server hid (null): it reads as an ordinary child
}

export function kinGraph(people: Person[], relationships: Relationship[]): KinGraph {
  const g: KinGraph = { nodes: new Map(), parents: new Map(), children: new Map(), marriages: new Map(), depths: new Map(), walks: new Map() };
  for (const p of people as Someone[]) {
    if (p.is_archived) continue;
    const s = (p.gender ?? "").toLowerCase();
    const exact = !p.birth_date_precision || p.birth_date_precision === "exact";
    g.nodes.set(p.id, {
      id: p.id,
      gender: s.startsWith("m") ? "M" : s.startsWith("f") ? "F" : "",
      living: p.is_living !== false,
      birth: bounds(p.birth_date, p.birth_date_precision),
      death: bounds(p.death_date, p.death_date_precision),
      exactBirth: exact ? (p.birth_date ?? null) : null,
      order: p.birth_order ?? null,
      rank: p.sibling_rank ?? null,
      twins: p.twin_group ?? null,
    });
  }
  const put = (m: Map<number, Map<number, Kind>>, k: number, v: number, kind: Kind) => {
    if (!m.has(k)) m.set(k, new Map());
    m.get(k)!.set(v, kind);
  };
  for (const r of [...(relationships as Rel[])].sort((x, y) => x.id - y.id)) {
    if (!g.nodes.has(r.person_a) || !g.nodes.has(r.person_b)) continue;
    if (r.type === "parent_child") {
      put(g.parents, r.person_b, r.person_a, kindOf(r));
      put(g.children, r.person_a, r.person_b, kindOf(r));
    } else {
      const m: Marriage = {
        id: r.id, a: r.person_a, b: r.person_b,
        start: bounds(r.start_date, r.start_date_precision), end: bounds(r.end_date, r.end_date_precision),
        reason: r.end_reason ?? "", ended: !!(r.end_date || r.end_reason), hasStart: !!r.start_date,
      };
      for (const id of [m.a, m.b]) g.marriages.set(id, [...(g.marriages.get(id) ?? []), m]);
    }
  }
  return g;
}

const NONE: ReadonlyMap<number, Kind> = new Map();
const edges = (m: Map<number, Map<number, Kind>>, id: number) => m.get(id) ?? NONE;
const asc = (ids: number[]) => ids.sort((a, b) => a - b);
const pick = (m: Map<number, Map<number, Kind>>, id: number, ok: (k: Kind) => boolean) =>
  asc([...edges(m, id)].filter(([, k]) => ok(k)).map(([x]) => x));
const family = (k: Kind) => k !== "raised";
const B = (g: KinGraph, id: number) => pick(g.parents, id, (k) => k === "bio");
const P = (g: KinGraph, id: number) => pick(g.parents, id, family);
const R = (g: KinGraph, id: number) => pick(g.parents, id, (k) => k === "raised");
const C = (g: KinGraph, id: number) => pick(g.children, id, family);
const other = (m: Marriage, id: number) => (m.a === id ? m.b : m.a);
const roleOf = (g: KinGraph, id: number) => ({ M: "father", F: "mother", "": "parent" } as const)[g.nodes.get(id)!.gender];

function status(g: KinGraph, m: Marriage): KinStatus {
  if (m.reason === "divorce") return "divorced";
  if (m.reason === "death" || !g.nodes.get(m.a)!.living || !g.nodes.get(m.b)!.living) return "death";
  return m.end[0] || m.end[1] ? "ended" : "ongoing";
}
/** The marriage of two people that counts: one still going, else the latest recorded. */
function marriageOf(g: KinGraph, a: number, b: number): Marriage | null {
  const ms = (g.marriages.get(a) ?? []).filter((m) => other(m, a) === b);
  return ms.find((m) => status(g, m) === "ongoing") ?? ms[ms.length - 1] ?? null;
}
function endHi(g: KinGraph, m: Marriage) {
  return status(g, m) === "ongoing" ? null : minKnown([m.end[1], g.nodes.get(m.a)!.death[1], g.nodes.get(m.b)!.death[1]]);
}
/** The earliest recorded end, or null while the marriage is open (then it runs to today). */
function endLo(g: KinGraph, m: Marriage) {
  return status(g, m) === "ongoing" ? null : minKnown([m.end[0], g.nodes.get(m.a)!.death[0], g.nodes.get(m.b)!.death[0]]);
}
function overlapsLife(g: KinGraph, m: Marriage, id: number) {
  const p = g.nodes.get(id)!;
  return !before(endHi(g, m), p.birth[0]) && !before(p.death[1], m.start[0]);
}
/** Two marriages that certainly ran at the same time, with nothing hidden or ended by date or reason ("madu"). */
function overlapKnown(g: KinGraph, m1: Marriage, m2: Marriage) {
  if (!m1.hasStart || !m2.hasStart || m1.ended || m2.ended || !m1.start[1] || !m2.start[1]) return false;
  const start = m1.start[1] > m2.start[1] ? m1.start[1] : m2.start[1];
  return [m1, m2].every((m) => status(g, m) === "ongoing" || before(start, endLo(g, m)));
}

function twins(g: KinGraph, a: number, b: number): boolean {
  const pa = B(g, a), pb = B(g, b);
  if (a === b || !pa.length || pa.join() !== pb.join()) return false;
  const x = g.nodes.get(a)!, y = g.nodes.get(b)!;
  return (x.twins != null && x.twins === y.twins) || (!!x.exactBirth && x.exactBirth === y.exactBirth);
}
function orderOf(g: KinGraph, x: number, ref: number): "older" | "younger" | null {
  if (x === ref || twins(g, x, ref)) return null;
  const a = g.nodes.get(x)!, b = g.nodes.get(ref)!;
  if (a.order != null && b.order != null && a.order !== b.order && P(g, x).some((p) => P(g, ref).includes(p)))
    return a.order < b.order ? "older" : "younger";
  if (before(a.birth[1], b.birth[0])) return "older";
  if (before(b.birth[1], a.birth[0])) return "younger";
  // A redacted payload hides living people's dates but says where each child stands among the children of the same
  // parents (sibling_rank, DECISIONS §11.13): the order the tree and the list already show.
  if (a.rank != null && b.rank != null && a.rank !== b.rank && P(g, x).length && P(g, x).join() === P(g, ref).join())
    return a.rank < b.rank ? "older" : "younger";
  return null;
}

/** Every ancestor of `start` (itself at 0) by the shortest way up; `avoid` is never walked through. */
function ancestors(g: KinGraph, start: number, avoid: number | null = null): Map<number, number> {
  if (avoid == null && g.depths.has(start)) return g.depths.get(start)!;
  const depth = new Map([[start, 0]]);
  for (let frontier = [start], d = 1; frontier.length; d++) {
    const next: number[] = [];
    for (const id of frontier)
      for (const p of P(g, id)) if (p !== avoid && !depth.has(p)) { depth.set(p, d); next.push(p); }
    frontier = next;
  }
  if (avoid == null) g.depths.set(start, depth);
  return depth;
}
/** The ids from `x` up to its ancestor `c`: shortest; birth before adoptive, father first, then the lower id. */
function climb(g: KinGraph, x: number, c: number, avoid: number | null, first: number | null = null): number[] {
  const path = [x];
  for (let left = ancestors(g, x, avoid).get(c)!; left > 0; left--) {
    const at = path[path.length - 1];
    const ways = first != null && path.length === 1 ? [first] : P(g, at).filter((p) => p !== avoid && ancestors(g, p, avoid).get(c) === left - 1);
    const rank = (p: number) => (edges(g.parents, at).get(p) === "bio" ? 0 : 2) + (g.nodes.get(p)!.gender === "M" ? 0 : 1);
    ways.sort((p, q) => rank(p) - rank(q) || p - q);
    path.push(ways[0]);
  }
  return path;
}

function sign(hops: KinHop[]): string {
  const runs: [string, number][] = [];
  for (const h of hops) {
    const last = runs[runs.length - 1];
    if (last && last[0] === h && h !== "S") last[1]++;
    else runs.push([h, 1]);
  }
  return runs.map(([h, n]) => (h === "S" ? "S" : `${h}${n}`)).join(" ");
}

function make(g: KinGraph, type: KinType, path: number[], hops: KinHop[], extra: Partial<Kin> = {}): Kin {
  const me = path[0], o = path[path.length - 1];
  return {
    v: 2, type, path, hops, signature: sign(hops), up: 0, down: 0, gender: g.nodes.get(o)!.gender,
    side: hops[0] === "U" ? roleOf(g, path[1]) : null,
    order: orderOf(g, o, me), line_order: null, twin: twins(g, me, o), half: null, one_parent_known: false,
    adoptive: false, step: null, asuh: null, spouse_status: null, overlap_known: false, before_birth: false,
    double: false, also: null, ...extra,
  };
}

interface Found { up: number; down: number; c: number; first: number | null; avoid: number | null }
const rankOf = (f: Found) => [f.up + f.down, Math.max(f.up, f.down), f.up, f.c];
const lower = (a: number[], b: number[]) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

function bloodKin(g: KinGraph, f: Found, me: number, o: number): Kin {
  const up = f.up ? climb(g, me, f.c, null, f.first) : [me];
  const down = climb(g, o, f.c, f.avoid).reverse();
  const path = [...up, ...down.slice(1)];
  const hops: KinHop[] = [...Array<KinHop>(f.up).fill("U"), ...Array<KinHop>(f.down).fill("D")];
  const extra: Partial<Kin> = { up: f.up, down: f.down };
  const adopted = (child: number, parent: number) => edges(g.parents, child).get(parent) === "adopted";
  extra.adoptive = (f.up > 0 && adopted(me, path[1])) || (f.down > 0 && adopted(o, path[path.length - 2]));
  if (f.up && f.down) extra.line_order = orderOf(g, path[f.up + 1], path[f.up - 1]);
  if (f.up === 1 && f.down === 1) {
    const mine = B(g, me), theirs = B(g, o);
    const shared = mine.filter((p) => theirs.includes(p));
    extra.adoptive = shared.length === 0;
    if (shared.length === 1) {
      if (mine.length < 2 || theirs.length < 2) extra.one_parent_known = true;
      else extra.half = ({ M: "paternal", F: "maternal", "": "unknown" } as const)[g.nodes.get(shared[0])!.gender];
    }
  }
  return make(g, "blood", path, hops, extra);
}

/** The best blood relation, and the best one through another parent when it differs. */
function blood(g: KinGraph, me: number, o: number): { kin: Kin; second: Kin | null } | null {
  const found: Found[] = [];
  const theirs = ancestors(g, o);
  const isAncestor = theirs.has(me);
  if (isAncestor) found.push({ up: 0, down: theirs.get(me)!, c: me, first: null, avoid: null });
  // When I am their ancestor, a way around me may exist too; a way through me is the same relation told twice.
  const around = isAncestor ? ancestors(g, o, me) : theirs;
  for (const q of P(g, me)) {
    let best: Found | null = null;
    for (const [c, d] of ancestors(g, q)) {
      const down = around.get(c);
      if (down == null) continue;
      const f: Found = { up: d + 1, down, c, first: q, avoid: isAncestor ? me : null };
      if (!best || lower(rankOf(f), rankOf(best)) < 0) best = f;
    }
    if (best) found.push(best);
  }
  if (!found.length) return null;
  found.sort((a, b) => lower(rankOf(a), rankOf(b)));
  const top = found[0];
  const ties = found.filter((f) => f.first != null && !lower(rankOf(f), rankOf(top)));
  const kin = bloodKin(g, ties.length > 1 ? { ...top, first: null } : top, me, o);
  if (top.up >= 2 && top.down >= 2) kin.double = found.filter((f) => f.up === top.up && f.down === top.down).length > 1;
  const second = found.find((f) => f.up !== top.up || f.down !== top.down);
  return { kin, second: second ? bloodKin(g, second, me, o) : null };
}

function asuh(g: KinGraph, me: number, o: number): Kin | null {
  if (R(g, me).includes(o)) return make(g, "asuh", [me, o], ["RU"], { asuh: "parent" });
  if (R(g, o).includes(me)) return make(g, "asuh", [me, o], ["RD"], { asuh: "child" });
  const mine = edges(g.parents, me), theirs = edges(g.parents, o);
  const q = asc([...mine.keys()]).find((p) => theirs.has(p) && (mine.get(p) === "raised" || theirs.get(p) === "raised"));
  if (q == null) return null;
  return make(g, "asuh", [me, q, o], [mine.get(q) === "raised" ? "RU" : "U", theirs.get(q) === "raised" ? "RD" : "D"], { asuh: "sibling" });
}

const MAX_HOPS = 6;
const MAX_MARRIAGES = 2;
interface Walk { path: number[]; hops: KinHop[]; s: number; closed: number }
const FIRST: Record<string, number> = { U: 0, D: 1, S: 2 };
const walkRank = (w: Walk) => [w.s, FIRST[w.hops[0]], w.closed, ...w.path];
const isBlood = (hops: KinHop[]) => /^U*D*$/.test(hops.join(""));

/** The nearest way by marriage from `me` to everyone it reaches: one search per "Anda", shared by every card. */
function byMarriage(g: KinGraph, me: number): Map<number, Walk> {
  const known = g.walks.get(me);
  if (known) return known;
  const reached = new Map<number, Walk>();
  g.walks.set(me, reached);
  let level: Walk[] = [{ path: [me], hops: [], s: 0, closed: 0 }];
  const settled = new Set([`${me}:0`]);
  for (let n = 0; n < MAX_HOPS && level.length; n++) {
    const next = new Map<string, Walk>();
    for (const w of level) {
      const x = w.path[w.path.length - 1], prev = w.path[w.path.length - 2], last = w.hops[w.hops.length - 1];
      const step = (y: number, hop: "U" | "D" | "S", closed = 0) => {
        if (w.path.includes(y)) return;
        const to: Walk = { path: [...w.path, y], hops: [...w.hops, hop], s: w.s + (hop === "S" ? 1 : 0), closed: w.closed + closed };
        const key = `${y}:${to.s}`;
        if (settled.has(key)) return;
        const old = next.get(key);
        if (!old || lower(walkRank(to), walkRank(old)) < 0) next.set(key, to);
      };
      for (const p of P(g, x)) step(p, "U");
      const mine = last === "S" ? C(g, prev) : [];
      for (const c of C(g, x)) if (!mine.includes(c)) step(c, "D"); // a shared child is blood
      if (w.s < MAX_MARRIAGES) {
        const theirs = last === "U" ? P(g, prev) : [];
        for (const y of asc([...new Set((g.marriages.get(x) ?? []).map((m) => other(m, x)))]))
          if (!theirs.includes(y)) step(y, "S", status(g, marriageOf(g, x, y)!) === "ongoing" ? 0 : 1); // my other parent is no step-parent
      }
    }
    const here = new Map<number, Walk>(); // the first level that reaches someone decides; then the best rank
    for (const w of next.values()) {
      const o = w.path[w.path.length - 1];
      if (reached.has(o) || isBlood(w.hops)) continue;
      const old = here.get(o);
      if (!old || lower(walkRank(w), walkRank(old)) < 0) here.set(o, w);
    }
    for (const [o, w] of here) reached.set(o, w);
    for (const key of next.keys()) settled.add(key);
    level = [...next.values()];
  }
  return reached;
}

function affinal(g: KinGraph, me: number, o: number): Kin | null {
  const w = byMarriage(g, me).get(o);
  return w ? affinalKin(g, w) : null;
}

function affinalKin(g: KinGraph, w: Walk): Kin {
  const { path, hops } = w;
  const signature = sign(hops);
  const extra: Partial<Kin> = {};
  // The blood stretch: the longest run of ups followed by downs, the first one on a tie.
  let from = 0, up = 0, down = 0;
  for (let i = 0; i < hops.length; ) {
    let u = 0, d = 0;
    while (hops[i + u] === "U") u++;
    while (hops[i + u + d] === "D") d++;
    if (u + d > up + down) [from, up, down] = [i, u, d];
    i += Math.max(1, u + d);
  }
  Object.assign(extra, { up, down });
  if (up && down) extra.line_order = orderOf(g, path[from + up + 1], path[from + up - 1]);
  const at = hops.lastIndexOf("S");
  const m = at < 0 ? null : marriageOf(g, path[at], path[at + 1])!;
  const me = path[0], o = path[path.length - 1];
  if (m && ["S S", "U1 S", "S D1"].includes(signature)) extra.spouse_status = status(g, m);
  if (signature === "S S") extra.overlap_known = overlapKnown(g, marriageOf(g, path[0], path[1])!, m!);
  if (signature === "U1 S") {
    if (overlapsLife(g, m!, me)) extra.step = "parent";
    else extra.before_birth = true;
  }
  if (signature === "S D1" && overlapsLife(g, m!, o)) extra.step = "child";
  if (signature === "U1 S D1" && overlapsLife(g, m!, me) && overlapsLife(g, m!, o)) extra.step = "sibling";
  return make(g, "affinal", path, hops, extra);
}

/** `other` as seen by `me`. Ids that are not in the graph answer "none". */
export function kinPath(g: KinGraph, me: number, o: number): Kin {
  if (!g.nodes.has(me) || !g.nodes.has(o))
    return { ...make({ ...g, nodes: new Map([[me, EMPTY], [o, EMPTY]]) }, "none", [me, o], []), path: [] };
  if (me === o) return make(g, "self", [me], []);
  const b = blood(g, me, o);
  const wed = marriageOf(g, me, o);
  if (wed) return make(g, "spouse", [me, o], ["S"], { spouse_status: status(g, wed), also: b?.kin ?? null });
  const raised = asuh(g, me, o);
  if (b) {
    const near = b.second || raised ? null : affinal(g, me, o);
    const also = b.second ?? raised ?? (near && near.hops.length <= b.kin.up + b.kin.down ? near : null);
    return { ...b.kin, also };
  }
  if (raised) return { ...raised, also: affinal(g, me, o) };
  return affinal(g, me, o) ?? { ...make(g, "none", [me, o], []), path: [] };
}

const EMPTY: Node = { id: 0, gender: "", living: true, birth: [null, null], death: [null, null], exactBirth: null, order: null, rank: null, twins: null };
