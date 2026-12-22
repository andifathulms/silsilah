import type { Person, Relationship } from "./types";

/*
 * Silsilah tree layout engine (v2). Pure functions, no React.
 *
 * computeTreeLayout: generation rows + a bottom-up (Reingold–Tilford) tidy
 * layout over unions (couples, co-parents, single parents), with in-law
 * families placed as "satellites" next to the person they married into.
 * computePedigreeLayout: Leluhur, father left / mother right.
 *
 * ENGINE.md (next to this file in the plan) explains every step and rule.
 * Exported shapes are the v1 shapes plus optional fields; a renderer that
 * ignores the new fields still draws a correct (if plainer) tree.
 */

/** Card and spacing sizes (DECISIONS §8.1, §11.7). Every distance the
 * engine uses is one of these or derived from them. */
export interface Geometry {
  nodeW: number;
  nodeH: number;
  /** Between spouses standing side by side. */
  coupleGap: number;
  /** Between siblings in a row. */
  blockGap: number;
  /** Between families, and between separate trees. */
  familyGap: number;
  /** Vertical gap between generations (one bar lane). */
  rowGap: number;
  /** Extra room per extra bar lane in a row gap. */
  laneGap: number;
  /** Bars closer than this in one gap get separate lanes; a stem keeps this
   * far from a card that is not its family's. */
  barClearance: number;
  pad: number;
  /** Each further bracket lane under a row (non-adjacent unions) is this much lower. */
  unionLaneStep: number;
}
/** Today's cards (184 x 64, the shipped TreeView). The default. */
export const GEOMETRY_LEGACY: Geometry = { nodeW: 184, nodeH: 64, coupleGap: 14, blockGap: 34, familyGap: 64, rowGap: 72, laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8 };
/** DECISIONS §8.1 full card (>= 760 px). */
export const GEOMETRY_FULL: Geometry = { nodeW: 184, nodeH: 76, coupleGap: 40, blockGap: 34, familyGap: 64, rowGap: 80, laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8 };
/** DECISIONS §8.1 compact card (< 760 px, share tree on phones, landing hero). */
export const GEOMETRY_COMPACT: Geometry = { nodeW: 148, nodeH: 76, coupleGap: 32, blockGap: 20, familyGap: 40, rowGap: 72, laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8 };

// Legacy exports (today's TreeView draws cards with these).
export const NODE_W = GEOMETRY_LEGACY.nodeW;
export const NODE_H = GEOMETRY_LEGACY.nodeH;
export const LANE_GAP = GEOMETRY_LEGACY.laneGap;

// The geometry of the layout being computed (set on entry of each public
// function; the engine is synchronous, so this is never shared mid-run).
let gW = 184;
let gH = 64;
let gCouple = 14;
let gBlock = 34;
let gFamily = 64;
let gRow = 72;
let gLane = 14;
let gClear = 24;
let gPad = 48;
let gStep = 8;
function useGeometry(g: Partial<Geometry> | undefined): Geometry {
  const G: Geometry = { ...GEOMETRY_LEGACY, ...(g ?? {}) };
  gW = G.nodeW;
  gH = G.nodeH;
  gCouple = G.coupleGap;
  gBlock = G.blockGap;
  gFamily = G.familyGap;
  gRow = G.rowGap;
  gLane = G.laneGap;
  gClear = G.barClearance;
  gPad = G.pad;
  gStep = G.unionLaneStep;
  return G;
}
// Rule constants (DECISIONS §8.3, §11.4; spec L13).
const BRACKET_FIRST = 12; // first bracket lane: this far under the cards; each further lane + unionLaneStep
const BRACKET_TO_BAR = 36; // bars start this far below the last bracket lane
const SPUR = 0.3; // the hub's spur: 30 % of a card width from the hub's centre, toward the spouse
const SINGLE_OFFSET = 40; // a single parent's stem: card centre +/- 40, away from their unions (L13)
const UNION_STUB = 12; // co-parents (V6): 12 px stubs under the cards, joined; the stem leaves the middle

// ------------------------------------------------------------------ types

export interface LayoutNode {
  id: number;
  person: Person;
  x: number;
  y: number;
  /** Generation row (0 = top row of this layout). */
  row?: number;
  /** Twins/triplets: the same number on every member of the set (smallest id). */
  twin?: number;
}
/** Draw the couple line ("="), or a bracket under the row when `route` is set. */
export interface CoupleLink {
  a: number;
  b: number;
  /** The spouses do not stand side by side (a hub's 3rd and later spouses,
   * DECISIONS §8.3, §11.4): draw the "=" as a bracket UNDER the card row,
   * `M x1 top V y H x2 V top`: `top` is the cards' bottom edge and y > top.
   * x1 is the hub's spur (30 % of a card width from the hub's centre, toward
   * the spouse), x2 the bottom centre of the spouse with fewer marriages,
   * where that union's stem continues straight down. Lanes: the first 12 px
   * under the cards, each further one `unionLaneStep` lower, shorter brackets
   * nearer the cards. Never through a card. */
  route?: CoupleRoute;
  /** Marriage number ("ke-n") per spouse with two or more marriages in the
   * input: {personId: n}. Counted over the marriages present in the input
   * only (a marriage the audience cannot see, or that redaction turned into
   * co-parents, is never counted), in rule M order: `options.ranks` first,
   * then the first wedding (A10), A9, the eldest child (an ended undated
   * marriage: the eldest child's birth or the end date, whichever is earlier,
   * DECISIONS §12.6), relationship id. */
  marriageNo?: Record<number, number>;
  /** The pair married each other more than once (rujuk, lead A10): one union,
   * numbered from the first wedding; this is the latest wedding's date (null
   * when unknown), for the chip "ke-1 · rujuk 2010". Absent otherwise. */
  rujuk?: string | null;
  /** How the marriage ended, when recorded (the latest row for a couple who
   * married twice, K5). Divorce is a members-only mark (DECISIONS §10 #3). */
  ended?: "divorce" | "death";
}
/** An orthogonal connector `M x1 top V y H x2 V top` under a card row:
 * `top` = the cards' bottom edge, y below it. Couples: the bracket of a
 * non-adjacent union. Co-parents (`UnionLink`): the V6 shape (y = 12 px
 * under the cards), or a bracket when they do not stand side by side. */
export interface CoupleRoute {
  x1: number;
  x2: number;
  y: number;
  /** The card edge the connector leaves from. */
  top: number;
}
export interface ChildLink {
  child: number;
  parents: number[];
}
/** One set of parents and their children: drawn as a stem down from the
 * parents, a sibling bar over these children only, and a drop to each
 * child. Bars in the same gap never touch: they get separate lanes. */
export interface Family {
  key: string;
  parents: number[];
  children: number[];
  /** Children taken in (is_biological = false on an edge). Members see a
   * solid drop with an open ring and "angkat" (V9); viewers an ordinary drop. */
  adopted: number[];
  stemX: number;
  /** Where the stem starts: the couple line's middle, a bracket, or a parent's bottom. */
  stemY: number;
  barY: number;
  barLo: number;
  barHi: number;
  lane: number;
  /** Drawn dashed: a pedigree stem from two "not filled in" boxes. */
  dashed?: boolean;
  /** married | unmarried (co-parents, no marriage line) | single parent. */
  union?: "married" | "unmarried" | "single";
  /** Children standing with another family (their spouse's): the bar reaches over to them. */
  crossChildren?: number[];
  /** Extra drops to reference cards (`TreeLayout.refs`): a child drawn in
   * full elsewhere (with their spouse's family) and shown here as "sudah tampil".
   * x is the drop (the card's top centre), y the card's top; w x h = nodeW x nodeH. */
  refs?: { id: number; x: number; y: number; w?: number; h?: number }[];
  /** Secondary parents of a child (birth and adoptive both in the tree,
   * rule P): computed, never drawn (DECISIONS §8.3, §11.3 #2). Only in
   * `TreeLayout.secondaryFamilies`, never in `families`. */
  secondary?: boolean;
}
/** Co-parents without a marriage (V6): no couple line; `route` is the
 * solid connector under the cards (a bracket when not adjacent).
 * x1, x2, y: the inner card edges at mid-height (for renderers without route). */
export interface UnionLink {
  a: number;
  b: number;
  x1: number;
  x2: number;
  y: number;
  route?: CoupleRoute;
}
/** Leluhur: a card and a reference card standing as a couple (e.g. the child
 * of half-siblings): a solid line at card mid-height between x1 and x2 ("="
 * when `married`); the child's stem leaves its middle. */
export interface RefCouple {
  a: number;
  b: number;
  x1: number;
  x2: number;
  y: number;
  married: boolean;
}
/** A person drawn a second time as a "sudah tampil" reference card at x, y.
 * Pedigree: an ancestor met twice (its ancestors are drawn once, at the
 * first card). Main tree: a child shown in full with their spouse's family
 * (rule S3); `childId` is then the person itself. */
export interface PedigreeRef {
  key: string;
  /** The person drawn in full elsewhere: tapping the card centres node `id`. */
  id: number;
  childId: number;
  /** Top-left corner and size in world px: the normal card size nodeW x nodeH
   * (184 x 76 full, 148 x 76 compact, 184 x 64 legacy; DECISIONS §12.1), at the
   * top of its row, so its rows, drops and hit box are those of any card. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** A couple met again (Leluhur): one card "{a} & {b}" / "sudah tampil" for
   * both, father first; `id` is ids[0]. */
  ids?: number[];
}
/** Parents other than the child's drawn pair (rule P), for the panel
 * ("Anak kandung dari Tono dan Sari"). Nothing is drawn for them
 * (DECISIONS §8.3, §11.3 #2). kind: "birth" = birth parents of an adopted
 * child; "adoptive" = adoptive parents of a child drawn under its birth
 * parents; "other" = a third recorded parent (L11). One entry per kind. */
export interface ExtraParents {
  child: number;
  parents: number[];
  adopted: boolean;
  kind?: "birth" | "adoptive" | "other";
}
export interface TreeLayout {
  nodes: LayoutNode[];
  couples: CoupleLink[];
  childLinks: ChildLink[];
  families: Family[];
  width: number;
  height: number;
  /** Pedigree only: boxes for missing parents, and the dashed couple lines
   * that join them to their partner (also used between reference cards). */
  placeholders?: Placeholder[];
  ghostCouples?: { x1: number; x2: number; y: number }[];
  /** Leluhur: a solid line between a card and a reference card (`married`:
   * the "=" rule; otherwise a single line). Couple refs need none. */
  refCouples?: RefCouple[];
  unions?: UnionLink[];
  refs?: PedigreeRef[];
  extraParents?: ExtraParents[];
  /** Secondary parents' families (`Family.secondary`): data, never drawn. */
  secondaryFamilies?: Family[];
  /** Top y of each generation row. */
  rowY?: number[];
  /** The geometry this layout was computed with (card size, gaps). */
  geometry?: Geometry;
}
/** A rank: one number for both partners, or {personId: n} (the server's
 * `marriage_rank` on a spouse edge is per person). */
export type Rank = number | Record<number, number>;
/** Orders computed by the server on the unredacted data (DECISIONS §11.13).
 * The engine uses them before any date, so a redacted payload (dates nulled,
 * an ended living marriage omitted) still draws in the true order. */
export interface LayoutRanks {
  /** Spouse relationship id -> rank of that marriage. */
  marriageRank?: Record<number, Rank> | Map<number, Rank>;
  /** Person id -> 1-based rank among the children of their primary parent set. */
  siblingRank?: Record<number, number> | Map<number, number>;
  /** Marriages left out by redaction (R2): the pair draws as co-parents and
   * keeps its place in the order (the payload's `coparents` entries). */
  coparents?: { person_a: number; person_b: number; marriage_rank: Rank }[];
}
export interface LayoutOptions {
  /** Override the primary pair of a child (child id -> 1 or 2 of its parents). */
  primaryParents?: Map<number, number[]> | Record<number, number[]>;
  /** Card and spacing preset (GEOMETRY_FULL, GEOMETRY_COMPACT; default GEOMETRY_LEGACY). */
  geometry?: Partial<Geometry>;
  /** Server ranks (DECISIONS §11.13), used before dates. */
  ranks?: LayoutRanks;
}

// ------------------------------------------------------------------ graph

function push(map: Map<number, number[]>, k: number, v: number) {
  const a = map.get(k);
  if (!a) map.set(k, [v]);
  else if (!a.includes(v)) a.push(v);
}
const pairKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);

interface Marriage {
  a: number;
  b: number;
  /** The lowest relationship id of the pair (the order key's last tie-break). */
  relId: number;
  /** Every spouse row of the pair (ranks may name any of them). */
  relIds: number[];
  /** The order key's date: the pair's FIRST wedding (lead A10: a couple who
   * divorced and married each other again keeps the number of their first wedding). */
  start: string | null;
  /** Married more than once (rujuk): the latest wedding's date (null when
   * unknown). Undefined for a pair married once. */
  rujuk?: string | null;
  /** End and reason of the latest row (a remarried couple is not divorced). */
  end: string | null;
  reason: string;
  /** Spouse rows merged into this one (more than 1: rujuk). */
  rows: number;
}
interface Graph {
  byId: Map<number, Person>;
  ids: number[];
  parents: Map<number, number[]>;
  children: Map<number, number[]>;
  nonBio: Set<string>;
  marriage: Map<string, Marriage>;
  primary: Map<number, number[]>;
  secondary: Map<number, number[]>;
}

function readGraph(people: Person[], relationships: Relationship[], opts: LayoutOptions): Graph {
  const byId = new Map<number, Person>();
  for (const p of people) byId.set(p.id, p);
  const ids = [...byId.keys()].sort((a, b) => a - b);
  const parents = new Map<number, number[]>();
  const children = new Map<number, number[]>();
  const nonBio = new Set<string>();
  const raised = new Set<string>();
  const marriage = new Map<string, Marriage>();
  const spouseRows = new Map<string, Relationship[]>();
  const rels = [...relationships].sort((x, y) => x.id - y.id);
  for (const r of rels) {
    const a = r.person_a;
    const b = r.person_b;
    if (a === b || !byId.has(a) || !byId.has(b)) continue;
    if (r.type === "parent_child") {
      if (r.is_biological === false) nonBio.add(`${a}>${b}`);
      if (r.is_biological === false && r.nonbio_kind === "raised") raised.add(`${a}>${b}`);
      push(parents, b, a);
      push(children, a, b);
    } else if (r.type === "spouse") {
      // K5 / lead A10: several rows for one pair (divorced, then married
      // again: rujuk) are one marriage, numbered from its FIRST wedding; the
      // latest row says whether it has ended; `rujuk` is the latest wedding.
      const k = pairKey(a, b);
      const m = spouseRows.get(k);
      if (!m) spouseRows.set(k, [r]);
      else m.push(r);
    }
  }
  for (const [k, rows] of spouseRows) {
    // rows are in id order. The latest row: one that has not ended comes
    // after one that has; then the later start (an undated row counts as
    // earlier); then the higher id.
    const open = (r: Relationship) => (r.end_date || r.end_reason === "divorce" || r.end_reason === "death" ? 0 : 1);
    let last = rows[0];
    for (const r of rows)
      if (open(r) - open(last) > 0 || (open(r) === open(last) && ((r.start_date ?? "") > (last.start_date ?? "") || ((r.start_date ?? "") === (last.start_date ?? "") && r.id > last.id)))) last = r;
    const starts = rows.map((r) => r.start_date).filter((d): d is string => !!d).sort();
    const first = starts[0] ?? null;
    marriage.set(k, {
      a: rows[0].person_a,
      b: rows[0].person_b,
      relId: rows[0].id,
      relIds: rows.map((r) => r.id),
      start: first,
      rujuk: rows.length > 1 ? (last.start_date && last.start_date !== first ? last.start_date : null) : undefined,
      end: last.end_date ?? null,
      reason: last.end_reason ?? "",
      rows: rows.length,
    });
  }
  for (const l of parents.values()) l.sort((x, y) => x - y);
  for (const l of children.values()) l.sort((x, y) => x - y);
  const override =
    opts.primaryParents instanceof Map
      ? opts.primaryParents
      : new Map(Object.entries(opts.primaryParents ?? {}).map(([k, v]) => [Number(k), v] as [number, number[]]));
  const primary = new Map<number, number[]>();
  const secondary = new Map<number, number[]>();
  for (const [c, ps] of parents) {
    // Raising parents (asuh) count only when nobody else is recorded (L10 item 3).
    const near = ps.filter((p) => !raised.has(`${p}>${c}`));
    const pri = choosePrimary(c, near.length ? near : ps, override.get(c), byId, nonBio, marriage, children);
    primary.set(c, pri);
    const rest = ps.filter((p) => !pri.includes(p));
    if (rest.length) secondary.set(c, rest);
  }
  return { byId, ids, parents, children, nonBio, marriage, primary, secondary };
}

/**
 * The pair a child hangs from (rule P = spec L10/L11). In order:
 * 1. an explicit override (`options.primaryParents`);
 * 2. a child with non-biological (adoptive) edges hangs from its adoptive
 *    parents plus any birth parent married to an adoptive parent
 *    (step-parent adoption); its birth parents become a chip;
 * 3. otherwise its biological parents.
 * More than two candidates (a data error, L11): the married pair with the
 * most shared children (tie: the earliest marriage), else a man and a woman
 * of the lowest ids. Everyone else is a secondary parent (a chip, no line).
 */
function choosePrimary(
  child: number,
  ps: number[],
  forced: number[] | undefined,
  byId: Map<number, Person>,
  nonBio: Set<string>,
  marriage: Map<string, Marriage>,
  childrenOf: Map<number, number[]>
): number[] {
  if (forced) {
    const f = forced.filter((p) => ps.includes(p)).slice(0, 2);
    if (f.length) return f.sort((a, b) => a - b);
  }
  const adoptive = ps.filter((p) => nonBio.has(`${p}>${child}`));
  const bio = ps.filter((p) => !nonBio.has(`${p}>${child}`));
  const cand = adoptive.length ? [...adoptive, ...bio.filter((b) => adoptive.some((a) => marriage.has(pairKey(a, b))))] : bio;
  if (cand.length <= 2) return [...cand].sort((a, b) => a - b);
  let best: { pair: number[]; shared: number; start: string; relId: number } | null = null;
  for (let i = 0; i < cand.length; i++)
    for (let j = i + 1; j < cand.length; j++) {
      const m = marriage.get(pairKey(cand[i], cand[j]));
      if (!m) continue;
      const kj = new Set(childrenOf.get(cand[j]) ?? []);
      const shared = (childrenOf.get(cand[i]) ?? []).filter((k) => kj.has(k)).length;
      const start = m.start ?? "~";
      const better = !best || shared > best.shared || (shared === best.shared && (start < best.start || (start === best.start && m.relId < best.relId)));
      if (better) best = { pair: [cand[i], cand[j]], shared, start, relId: m.relId };
    }
  if (best) return best.pair.sort((a, b) => a - b);
  const g = (p: number) => byId.get(p)?.gender ?? "";
  const man = cand.find((p) => g(p) === "male");
  const woman = cand.find((p) => g(p) === "female");
  if (man != null && woman != null) return [man, woman].sort((a, b) => a - b);
  return cand.slice(0, 2);
}

/** A birth date is "exact" unless its precision says otherwise (year-only
 * dates are stored as YYYY-01-01 by PersonForm). */
const exactDate = (p: Person) => !!p.birth_date && (p.birth_date_precision == null || p.birth_date_precision === "exact");
/** Sort key for a birth date, precision-aware (L30): within one year, exact
 * dates first (by day), then year-only, then about/before/after. */
const dateKey = (p: Person) => {
  const d = p.birth_date;
  if (!d) return "~";
  const pr = p.birth_date_precision ?? "exact";
  return pr === "exact" ? `${d.slice(0, 4)}|0|${d.slice(5)}` : `${d.slice(0, 4)}|${pr === "year" ? 1 : 2}|${pr}`;
};

/** Siblings left to right (rule B = L30): `birth_order` is a slot ("anak
 * ke-N" takes the Nth place, counting `before` siblings from earlier
 * marriages); the others fill the free slots by birth date, then id. A twin
 * set (`twinOf`) is one unit: it is placed as a whole, so no sibling ever
 * lands between twins. */
function birthSort(list: Person[], before: number, twinOf: Map<number, number>, rank?: Map<number, number>): Person[] {
  // Server sibling ranks (DECISIONS §11.13) come before everything else: when
  // every sibling has one, they alone decide (twin sets stay one unit).
  if (rank && list.length > 1 && list.every((p) => rank.has(p.id))) {
    const r = (p: Person) => rank.get(p.id)!;
    const unit = new Map<number, number>();
    for (const p of list) {
      const k = twinOf.get(p.id) ?? p.id;
      unit.set(k, Math.min(unit.get(k) ?? Infinity, r(p)));
    }
    const u = (p: Person) => unit.get(twinOf.get(p.id) ?? p.id)!;
    return [...list].sort((x, y) => u(x) - u(y) || r(x) - r(y) || x.id - y.id);
  }
  const byDate = (x: Person, y: Person) => {
    if (rank?.has(x.id) && rank.has(y.id) && rank.get(x.id) !== rank.get(y.id)) return rank.get(x.id)! - rank.get(y.id)!;
    const dx = dateKey(x);
    const dy = dateKey(y);
    return dx < dy ? -1 : dx > dy ? 1 : x.id - y.id;
  };
  const inUnit = (x: Person, y: Person) =>
    x.birth_order != null && y.birth_order != null && x.birth_order !== y.birth_order ? x.birth_order - y.birth_order : byDate(x, y);
  const units = new Map<number, Person[]>();
  for (const p of list) {
    const k = twinOf.get(p.id) ?? p.id;
    (units.get(k) ?? units.set(k, []).get(k)!).push(p);
  }
  type U = { ps: Person[]; order: number | null; head: Person };
  const all: U[] = [...units.values()].map((ps) => {
    ps.sort(inUnit);
    const orders = ps.map((p) => p.birth_order).filter((o): o is number => o != null);
    return { ps, order: orders.length ? Math.min(...orders) : null, head: ps[0] };
  });
  const numbered = all.filter((u) => u.order != null).sort((x, y) => x.order! - y.order! || byDate(x.head, y.head));
  const rest = all.filter((u) => u.order == null).sort((x, y) => byDate(x.head, y.head));
  const out: Person[] = [];
  let i = 0;
  let j = 0;
  while (i < numbered.length || j < rest.length) {
    const slot = before + out.length;
    if (i < numbered.length && (j >= rest.length || numbered[i].order! - 1 <= slot)) out.push(...numbered[i++].ps);
    else out.push(...rest[j++].ps);
  }
  return out;
}

/** Twins (L16): siblings of one union sharing a birth_order or the same
 * exact birth date (either links them; year-only dates never do). An equal
 * birth_order with two different exact dates is a data slip, not twins (n19). */
function twinGroups(kids: Person[], into: Map<number, number>) {
  const parent = new Map<number, number>(kids.map((k) => [k.id, k.id]));
  const find = (x: number): number => (parent.get(x) === x ? x : find(parent.get(x)!));
  const byId = new Map(kids.map((k) => [k.id, k]));
  const first = new Map<string, number>();
  for (const k of kids)
    for (const key of [k.birth_order != null ? `o${k.birth_order}` : "", exactDate(k) ? `d${k.birth_date}` : "", k.twin_group != null ? `t${k.twin_group}` : ""]) {
      if (!key) continue;
      const f = first.get(key);
      if (f == null) first.set(key, k.id);
      else {
        const o = byId.get(f)!;
        if (key[0] === "o" && exactDate(k) && exactDate(o) && k.birth_date !== o.birth_date) continue;
        parent.set(find(k.id), find(f));
      }
    }
  const groups = new Map<number, number[]>();
  for (const k of kids) (groups.get(find(k.id)) ?? groups.set(find(k.id), []).get(find(k.id))!).push(k.id);
  for (const g of groups.values()) if (g.length > 1) for (const id of g) into.set(id, Math.min(...g));
}

// ------------------------------------------------------------------ unions

interface Union {
  key: string;
  members: number[];
  kind: "married" | "unmarried" | "single";
  info?: Marriage;
  kids: number[];
  secKids: number[];
  orderKey: string;
  tie: number;
}
const unionBefore = (a: Union, b: Union) => (a.orderKey < b.orderKey ? -1 : a.orderKey > b.orderKey ? 1 : a.tie - b.tie);

// Layout items: a block (people standing together in one row) or a dummy
// (a reserved slot a long drop passes through).
interface Group {
  union: Union | null;
  owner: Item;
  anchor: number; // x of the stem, relative to the owner's left edge
  kind: "line" | "bracket" | "single" | "dummy";
  spur?: number; // bracket: x of the other spouse's spur
  kids: Item[];
}
interface Item {
  idx: number;
  row: number;
  width: number;
  members: number[]; // empty for a dummy
  person: number; // the child this item leads to (birth order); -1 for roots
  parentGroup: Group | null;
  groups: Map<string, Group>;
  dummyGroup?: Group;
  off: number; // left edge relative to the parent item's left edge
  rel: number; // left edge relative to the tree root's left edge
  abs: number;
  tree: number;
  lo: number[];
  hi: number[];
  pre: number;
  post: number;
  cross: { m: number; u: Union }[];
  ref?: number; // a reference card for this person (rule S3)
  gap: number[]; // extra px between member i and i+1 (rule L9: union gaps stretch)
}

// ------------------------------------------------------------- ranks

interface Ranks {
  marriage: Map<number, Rank>;
  coparent: Map<string, Rank>;
  sibling: Map<number, number>;
}
const asMap = <V,>(m: Record<number, V> | Map<number, V> | undefined): Map<number, V> =>
  m instanceof Map ? m : new Map(Object.entries(m ?? {}).map(([k, v]) => [Number(k), v as V]));
function readRanks(r: LayoutRanks | undefined): Ranks {
  const coparent = new Map<string, Rank>();
  for (const c of r?.coparents ?? []) coparent.set(pairKey(c.person_a, c.person_b), c.marriage_rank);
  return { marriage: asMap(r?.marriageRank), coparent, sibling: asMap(r?.siblingRank) };
}

// ------------------------------------------------------------- main tree

/**
 * Main tree (Semua, Garis keturunan, Keturunan). See ENGINE.md for the
 * numbered steps; each step below is marked with its number.
 */
export function computeTreeLayout(
  people: Person[],
  relationships: Relationship[],
  options: LayoutOptions = {}
): TreeLayout {
  const GEO = useGeometry(options.geometry);
  const G = readGraph(people, relationships, options);
  const { byId, ids } = G;
  if (ids.length === 0) return { nodes: [], couples: [], childLinks: [], families: [], width: 0, height: 0, geometry: GEO };
  const ranks = readRanks(options.ranks);
  const hasEnded = (u: Union) => !!u.info && (!!u.info.end || u.info.reason === "divorce" || u.info.reason === "death");
  // Lead A9's case: ended, no start date, no children.
  const endedOnly = (u: Union) => u.kind === "married" && hasEnded(u) && !u.info!.start && !u.kids.length;
  const unionRank = (p: number, u: Union): number | undefined => {
    const r = u.info ? u.info.relIds.map((id) => ranks.marriage.get(id)).find((x) => x != null) : ranks.coparent.get(pairKey(u.members[0], u.members[1] ?? u.members[0]));
    if (r == null) return undefined;
    return typeof r === "number" ? r : r[p];
  };

  // --- 1. Unions: marriages, primary pairs (married, co-parents, single) ---
  const unions = new Map<string, Union>();
  const getUnion = (members: number[]): Union => {
    const ms = [...members].sort((a, b) => a - b);
    const key = ms.length === 2 ? `u${ms[0]}:${ms[1]}` : `s${ms[0]}`;
    let u = unions.get(key);
    if (!u) {
      const info = ms.length === 2 ? G.marriage.get(pairKey(ms[0], ms[1])) : undefined;
      u = { key, members: ms, kind: ms.length === 1 ? "single" : info ? "married" : "unmarried", info, kids: [], secKids: [], orderKey: "~", tie: 0 };
      unions.set(key, u);
    }
    return u;
  };
  for (const m of [...G.marriage.values()]) getUnion([m.a, m.b]);
  const primaryUnion = new Map<number, Union>();
  for (const c of ids) {
    const pp = G.primary.get(c);
    if (!pp?.length) continue;
    const u = getUnion(pp);
    u.kids.push(c);
    primaryUnion.set(c, u);
  }
  const secLinks: { u: Union; child: number }[] = [];
  for (const c of ids) {
    const S = G.secondary.get(c);
    if (!S?.length) continue;
    const prim = G.primary.get(c) ?? [];
    const used = new Set<number>();
    for (const s of S) {
      if (used.has(s)) continue;
      used.add(s);
      const mate = S.find((t) => !used.has(t) && G.marriage.has(pairKey(s, t)));
      let u: Union;
      if (mate != null) {
        used.add(mate);
        u = getUnion([s, mate]);
      } else {
        const pm = prim.find((t) => G.marriage.has(pairKey(s, t)));
        u = getUnion(pm != null ? [s, pm] : [s]);
      }
      u.secKids.push(c);
      secLinks.push({ u, child: c });
    }
  }
  for (const u of unions.values()) {
    let first: string | null = null;
    for (const k of u.kids) {
      const d = byId.get(k)!.birth_date;
      if (d && (first == null || d < first)) first = d;
    }
    // The order key: the first wedding; else the eldest child's birth. An
    // ended marriage with no wedding date that HAS children (DECISIONS §12.6):
    // the eldest child's birth or the end date, whichever is earlier (a
    // marriage that ended before another began is never numbered after it).
    // Lead A9: an ended marriage with no start date and no children sorts by
    // its end date (and below, before every marriage that has not ended).
    const end = u.kind === "married" && hasEnded(u) ? u.info!.end : null;
    if (u.info?.start) u.orderKey = u.info.start;
    else if (end && u.kids.length) u.orderKey = first != null && first < end ? first : end;
    else u.orderKey = first ?? (u.info && endedOnly(u) ? u.info.end ?? "~" : "~");
    u.tie = u.info ? u.info.relId : 1e9 + (u.kids.length ? Math.min(...u.kids) : u.members[0]);
  }
  const allUnions = [...unions.values()].sort(unionBefore);
  const unionsOf = new Map<number, Union[]>();
  for (const u of allUnions) for (const m of u.members) (unionsOf.get(m) ?? unionsOf.set(m, []).get(m)!).push(u);
  // Each person's unions in rule M order (DECISIONS §8.7, §11.4, §11.13):
  // 1. server ranks first (`options.ranks`), when given;
  // 2. then the order key (first wedding, else the eldest child's birth;
  //    an ended undated marriage with children: the earlier of that birth and
  //    the end date (§12.6); an ended childless one: its end date; ties by
  //    relationship id, co-parent and single unions after marriages with the
  //    same key);
  // 3. lead A9: an ended marriage with no start date and no children stands
  //    before every marriage that has not ended.
  const unionOrder = new Map<number, Union[]>();
  const unionsInOrder = (p: number): Union[] => {
    const memo = unionOrder.get(p);
    if (memo) return memo;
    let list = [...(unionsOf.get(p) ?? [])];
    const ongoing = list.findIndex((u) => u.kind === "married" && !hasEnded(u));
    if (ongoing >= 0) {
      const late = list.filter((u, i) => i > ongoing && endedOnly(u));
      if (late.length) {
        const rest = list.filter((u) => !late.includes(u));
        const at = rest.indexOf(list[ongoing]);
        list = [...rest.slice(0, at), ...late, ...rest.slice(at)];
      }
    }
    const rk = new Map<Union, number>();
    for (const u of list) {
      const r = unionRank(p, u);
      if (r != null) rk.set(u, r);
    }
    if (rk.size) {
      const base = new Map(list.map((u, i) => [u, i]));
      list.sort((x, y) => (rk.has(x) ? 0 : 1) - (rk.has(y) ? 0 : 1) || (rk.get(x) ?? 0) - (rk.get(y) ?? 0) || base.get(x)! - base.get(y)!);
    }
    unionOrder.set(p, list);
    return list;
  };
  /** Place of union u among p's unions (0 = first). */
  const posIn = (p: number, u: Union) => unionsInOrder(p).indexOf(u);
  // Twin sets (L16), per union: used by birth order, bridges and the output.
  const twins = new Map<number, number>();
  for (const u of allUnions) if (u.kids.length > 1) twinGroups(u.kids.map((k) => byId.get(k)!), twins);

  // --- 2. Generations: couples share a row, children strictly below ---
  const blocked = new Set<string>(); // couple unions kept apart (marriage to a descendant)
  const dropped = new Set<number>(); // children whose parent edge is ignored (parent cycle)
  let comp = new Map<number, number>();
  let topo: number[] = [];
  const inE = new Map<number, number[]>();
  const outE = new Map<number, number[]>();
  for (let attempt = 0; ; attempt++) {
    const uf = new Map<number, number>();
    for (const id of ids) uf.set(id, id);
    const find = (x: number): number => {
      let r = x;
      while (uf.get(r) !== r) r = uf.get(r)!;
      while (uf.get(x) !== r) {
        const n = uf.get(x)!;
        uf.set(x, r);
        x = n;
      }
      return r;
    };
    for (const u of allUnions) if (u.members.length === 2 && !blocked.has(u.key)) {
      const [a, b] = [find(u.members[0]), find(u.members[1])];
      if (a !== b) uf.set(Math.max(a, b), Math.min(a, b));
    }
    comp = new Map(ids.map((id) => [id, find(id)]));
    inE.clear();
    outE.clear();
    const indeg = new Map<number, number>();
    const roots = new Set(comp.values());
    for (const r of roots) indeg.set(r, 0);
    for (const c of ids) {
      const u = primaryUnion.get(c);
      if (!u || dropped.has(c)) continue;
      const to = comp.get(c)!;
      for (const m of new Set(u.members.map((x) => comp.get(x)!))) {
        (outE.get(m) ?? outE.set(m, []).get(m)!).push(to);
        (inE.get(to) ?? inE.set(to, []).get(to)!).push(m);
        indeg.set(to, indeg.get(to)! + 1);
      }
    }
    const queue = [...roots].filter((r) => indeg.get(r) === 0).sort((a, b) => a - b);
    topo = [];
    for (let qi = 0; qi < queue.length; qi++) {
      const r = queue[qi];
      topo.push(r);
      for (const t of outE.get(r) ?? []) {
        indeg.set(t, indeg.get(t)! - 1);
        if (indeg.get(t) === 0) queue.push(t);
      }
    }
    if (topo.length === roots.size) break;
    // A cycle: someone married their own descendant, or a parent loop.
    const stuck = new Set([...roots].filter((r) => !topo.includes(r)));
    let changed = false;
    for (const u of allUnions)
      if (u.members.length === 2 && !blocked.has(u.key) && stuck.has(comp.get(u.members[0])!)) {
        blocked.add(u.key);
        changed = true;
      }
    if (!changed) for (const c of ids) if (stuck.has(comp.get(c)!) && primaryUnion.has(c)) dropped.add(c);
    if (attempt > ids.length) break;
  }
  const rowOfComp = new Map<number, number>();
  for (const r of topo) {
    let g = 0;
    for (const p of inE.get(r) ?? []) g = Math.max(g, rowOfComp.get(p)! + 1);
    rowOfComp.set(r, g);
  }
  // Pull down (rule R3): a parentless group (founders of another family,
  // besan) moves down together with everything that hangs only from it,
  // until one of its edges into the rest of the tree is one row long.
  // Each move shortens edges and lengthens none, so this ends.
  const topoIdx = new Map(topo.map((r, i) => [r, i]));
  for (let pass = 0; pass < topo.length; pass++) {
    let moved = false;
    for (let i = topo.length - 1; i >= 0; i--) {
      const r = topo[i];
      if ((inE.get(r) ?? []).length || !(outE.get(r) ?? []).length) continue;
      const D = new Set<number>([r]);
      // Visit what hangs below r in topological order (a small heap of indices).
      const heap: number[] = [];
      const queued = new Set<number>();
      const pushH = (v: number) => {
        if (queued.has(v)) return;
        queued.add(v);
        heap.push(topoIdx.get(v)!);
        for (let k = heap.length - 1; k > 0; ) {
          const p = (k - 1) >> 1;
          if (heap[p] <= heap[k]) break;
          [heap[p], heap[k]] = [heap[k], heap[p]];
          k = p;
        }
      };
      const popH = () => {
        const top = heap[0];
        const last = heap.pop()!;
        if (heap.length) {
          heap[0] = last;
          for (let k = 0; ; ) {
            const l = 2 * k + 1;
            const rr = l + 1;
            let m = k;
            if (l < heap.length && heap[l] < heap[m]) m = l;
            if (rr < heap.length && heap[rr] < heap[m]) m = rr;
            if (m === k) break;
            [heap[m], heap[k]] = [heap[k], heap[m]];
            k = m;
          }
        }
        return top;
      };
      for (const w of outE.get(r) ?? []) pushH(w);
      while (heap.length) {
        const v = topo[popH()];
        if ((inE.get(v) ?? []).every((p) => D.has(p))) {
          D.add(v);
          for (const w of outE.get(v) ?? []) pushH(w);
        }
      }
      let slack = Infinity;
      for (const u of D) for (const v of outE.get(u) ?? []) if (!D.has(v)) slack = Math.min(slack, rowOfComp.get(v)! - rowOfComp.get(u)! - 1);
      if (slack !== Infinity && slack > 0) {
        for (const u of D) rowOfComp.set(u, rowOfComp.get(u)! + slack);
        moved = true;
      }
    }
    if (!moved) break;
  }
  {
    let min = Infinity;
    for (const v of rowOfComp.values()) min = Math.min(min, v);
    for (const [k, v] of rowOfComp) rowOfComp.set(k, v - min);
  }
  const rowOf = (id: number) => rowOfComp.get(comp.get(id)!)!;

  // --- 3. Blocks: who stands together in a row, and in what order ---
  const compMembers = new Map<number, number[]>();
  for (const id of ids) (compMembers.get(comp.get(id)!) ?? compMembers.set(comp.get(id)!, []).get(comp.get(id)!)!).push(id);
  const coupleIn = (u: Union) => u.members.length === 2 && !blocked.has(u.key) && comp.get(u.members[0]) === comp.get(u.members[1]);
  const bornIn = (id: number) => primaryUnion.has(id);
  const FAR = 5 * gW; // a cross link longer than this becomes a reference card (rule S3)
  // Steps 3-8 run once, or twice when a cross link turned out too long
  // (rule S3): the second run draws those as reference cards instead.
  const arrange = (asRef: Set<string>) => {
  const items: Item[] = [];
  const itemOf = new Map<number, Item>(); // person -> block item
  const newItem = (row: number, members: number[], person: number): Item => {
    const it: Item = {
      idx: items.length,
      row,
      width: members.length ? members.length * gW + (members.length - 1) * gCouple : 0,
      members,
      person,
      parentGroup: null,
      groups: new Map(),
      off: 0,
      rel: 0,
      abs: 0,
      tree: -1,
      lo: [],
      hi: [],
      pre: 0,
      post: 0,
      cross: [],
      gap: [],
    };
    items.push(it);
    return it;
  };
  for (const [, mem] of [...compMembers].sort((a, b) => a[0] - b[0])) {
    const it = newItem(rowOfComp.get(comp.get(mem[0])!)!, orderBlock(mem), -1);
    for (const m of mem) itemOf.set(m, it);
  }
  function orderBlock(mem: number[]): number[] {
    if (mem.length === 1) return mem;
    const set = new Set(mem);
    const adj = new Map<number, { o: number; u: Union }[]>();
    for (const m of mem) adj.set(m, []);
    for (const m of mem)
      for (const u of unionsOf.get(m) ?? [])
        if (coupleIn(u)) {
          const o = u.members[0] === m ? u.members[1] : u.members[0];
          if (set.has(o)) adj.get(m)!.push({ o, u });
        }
    if (mem.length === 2) {
      // L2: husband left, wife right. Unknown gender: the partner with
      // parents in the tree stands left, else the lower id.
      const [a, b] = [...mem].sort((x, y) => x - y);
      const ga = byId.get(a)!.gender;
      const gb = byId.get(b)!.gender;
      if (ga === "female" && gb === "male") return [b, a];
      if (ga === "male" || gb === "female") return [a, b];
      if (gb === "male" || ga === "female") return [b, a];
      return bornIn(b) && !bornIn(a) ? [b, a] : [a, b];
    }
    const degree = (m: number) => adj.get(m)!.length;
    const edges = mem.reduce((s, m) => s + degree(m), 0) / 2;
    const isChain = mem.every((m) => degree(m) <= 2) && edges === mem.length - 1;
    if (isChain && mem.length > 3) {
      // A chain of marriages (03, blended): the order along the chain is
      // forced. Orientation (spec L7; DECISIONS §8.7 covers hubs only): the
      // born-in member's earliest union on the left; with no born-in member
      // married twice, the end whose marriage came first on the left.
      const ends = mem.filter((m) => degree(m) === 1).sort((x, y) => unionBefore(adj.get(x)![0].u, adj.get(y)![0].u) || x - y);
      const out: number[] = [];
      const seen = new Set<number>();
      let cur: number | undefined = ends[0];
      while (cur !== undefined && !seen.has(cur)) {
        out.push(cur);
        seen.add(cur);
        cur = adj.get(cur)!.find((e) => !seen.has(e.o))?.o;
      }
      for (const m of mem) if (!seen.has(m)) out.push(m);
      const pv = out.filter((m) => degree(m) === 2 && bornIn(m)).sort((x, y) => x - y)[0];
      if (pv != null) {
        const first = [...adj.get(pv)!].sort((x, y) => posIn(pv, x.u) - posIn(pv, y.u))[0].o;
        if (out.indexOf(first) > out.indexOf(pv)) out.reverse();
      }
      return out;
    }
    // A hub (polygamy, or a person married two or more times), rule M
    // (DECISIONS §8.7, §11.4): the hub in the middle, the spouses in
    // marriage order left to right, the first ceil(k/2) on the hub's left
    // ("Nadia (ke-1) | Ahmad | Rina (ke-2)", "Aminah Fatma | Hasan |
    // Salmah"). A spouse's own other partners stand on that spouse's outer
    // side, at the outer end of the hub's side (lead A8, below).
    const hub = [...mem].sort((x, y) => degree(y) - degree(x) || Number(bornIn(y)) - Number(bornIn(x)) || x - y)[0];
    const seen = new Set<number>([hub]);
    const partners = [...adj.get(hub)!].sort((x, y) => posIn(hub, x.u) - posIn(hub, y.u));
    for (const e of partners) seen.add(e.o);
    const seg = (p: number, side: -1 | 1): number[] => {
      const subs = adj.get(p)!.filter((e) => !seen.has(e.o)).sort((x, y) => posIn(p, x.u) - posIn(p, y.u));
      for (const e of subs) seen.add(e.o);
      const parts = subs.map((e) => seg(e.o, side));
      return side < 0 ? [...parts.reverse().flat(), p] : [p, ...parts.flat()];
    };
    const k = partners.length;
    const nl = Math.ceil(k / 2);
    // Both lists nearest the hub first.
    const left: number[] = partners.slice(0, nl).map((e) => e.o).reverse();
    const right: number[] = partners.slice(nl).map((e) => e.o);
    const secondary = (m: number) => adj.get(m)!.some((e) => e.o !== hub);
    // Lead A8 (DECISIONS §11.4): a spouse with other partners of their own
    // stands at the outer end of their side, those partners beyond them; the
    // rest keep marriage order. Per side the outermost such spouse in
    // marriage order takes the end (left: the earliest, right: the latest).
    // A second one on the same side (A8 does not say) takes the other side's
    // outer end when no spouse there needs it, because A8's reason is that a
    // previous husband never stands between co-wives; otherwise it keeps its
    // place (the n01 limit: three such wives in one block).
    const secL = left.filter(secondary); // nearest the hub first
    const secR = right.filter(secondary);
    let endL: number | null = secL.length ? secL[secL.length - 1] : null;
    let endR: number | null = secR.length ? secR[secR.length - 1] : null;
    const spareL = secL.slice(0, -1);
    const spareR = secR.slice(0, -1);
    if (endR == null && spareL.length) endR = spareL[0];
    else if (endL == null && spareR.length) endL = spareR[0];
    for (const m of [endL, endR]) {
      if (m == null) continue;
      for (const list of [left, right]) if (list.includes(m)) list.splice(list.indexOf(m), 1);
    }
    if (endL != null) left.push(endL);
    if (endR != null) right.push(endR);
    const out = [...left.map((m) => seg(m, -1)).reverse().flat(), hub, ...right.map((m) => seg(m, 1)).flat()];
    for (const m of mem) if (!out.includes(m)) out.push(m);
    return out;
  }
  const memberIndex = (it: Item, id: number) => it.members.indexOf(id);
  const memberLeft = (it: Item, i: number) => {
    let x = i * (gW + gCouple);
    for (let k = 0; k < i; k++) x += it.gap[k] ?? 0;
    return x;
  };
  const centerOf = (it: Item, id: number) => memberLeft(it, memberIndex(it, id)) + gW / 2;
  const groupOf = (it: Item, u: Union): Group => {
    let g = it.groups.get(u.key);
    if (!g) {
      g = { union: u, owner: it, anchor: 0, kind: "single", kids: [] };
      it.groups.set(u.key, g);
    }
    return g;
  };
  const ownerOf = (u: Union): Item => {
    // The member in the lowest row owns the union (same row unless blocked).
    let best = u.members[0];
    for (const m of u.members) if (rowOf(m) > rowOf(best)) best = m;
    return itemOf.get(best)!;
  };
  const coupleDeg = (m: number) => (unionsOf.get(m) ?? []).filter((x) => coupleIn(x)).length;
  const placeAnchors = (it: Item) => {
    const singles: Group[] = [];
    for (const g of it.groups.values()) {
      const u = g.union!;
      if (!coupleIn(u)) {
        singles.push(g);
        continue;
      }
      const [ia, ib] = u.members.map((m) => memberIndex(it, m));
      if (Math.abs(ia - ib) === 1) {
        g.kind = "line";
        g.anchor = (memberLeft(it, Math.min(ia, ib)) + gW + memberLeft(it, Math.max(ia, ib))) / 2;
      } else {
        // Not side by side: a bracket under the row joins them (DECISIONS
        // §11.4); the children's stem drops from the bottom centre of the
        // spouse with fewer marriages. `spur` = the other one's spur, 30 % of
        // a card width from their centre, toward the stem.
        const [a, b] = u.members;
        const anchorM = coupleDeg(a) < coupleDeg(b) ? a : coupleDeg(b) < coupleDeg(a) ? b : Math.abs(memberIndex(it, a) - (it.members.length - 1) / 2) >= Math.abs(memberIndex(it, b) - (it.members.length - 1) / 2) ? a : b;
        const other = anchorM === a ? b : a;
        g.kind = "bracket";
        g.anchor = centerOf(it, anchorM);
        g.spur = centerOf(it, other) + Math.sign(g.anchor - centerOf(it, other)) * SPUR * gW;
      }
    }
    // A single parent's stem (L13): the card centre, or centre +/- 40 away
    // from the nearest stem of that parent's other unions, so it never
    // shares a vertical with a marriage's stem (B2).
    for (const g of singles) {
      const m = g.union!.members.find((x) => it.members.includes(x))!;
      const c = centerOf(it, m);
      g.kind = "single";
      let near: Group | null = null;
      for (const h of it.groups.values())
        if (h.kind !== "single" && h.union!.members.includes(m) && (!near || Math.abs(h.anchor - c) < Math.abs(near.anchor - c))) near = h;
      if (!near) {
        g.anchor = c;
        continue;
      }
      let dir = Math.sign(c - near.anchor);
      if (dir === 0) dir = Math.sign(c - (near.spur ?? c)) || 1;
      g.anchor = c + dir * SINGLE_OFFSET;
    }
  };
  // Every union gets a group on its owner (couple lines and brackets are
  // drawn from groups even without children).
  for (const u of allUnions) groupOf(ownerOf(u), u);

  // --- 4. Tree links: each block hangs from one family; long drops get dummies ---
  const ancDepth = new Map<number, number>();
  const depthUp = (id: number, guard: Set<number>): number => {
    const k = ancDepth.get(id);
    if (k !== undefined) return k;
    if (guard.has(id)) return 0;
    guard.add(id);
    let d = 0;
    const u = dropped.has(id) ? undefined : primaryUnion.get(id);
    for (const p of u?.members ?? []) d = Math.max(d, depthUp(p, guard) + 1);
    ancDepth.set(id, d);
    return d;
  };
  const descN = new Map<number, number>();
  const descOf = (id: number, guard: Set<number>): number => {
    const k = descN.get(id);
    if (k !== undefined) return k;
    if (guard.has(id)) return 0;
    guard.add(id);
    let n = 0;
    for (const c of G.children.get(id) ?? []) if (primaryUnion.get(c)?.members.includes(id)) n += 1 + descOf(c, guard);
    descN.set(id, n);
    return n;
  };
  const crossOf = new Map<string, Set<number>>(); // union -> children standing elsewhere
  const blockItems = [...new Set(itemOf.values())];
  for (const B of blockItems) {
    type Link = { m: number; u: Union; span: number; w: number[] };
    const links: Link[] = [];
    for (const m of B.members) {
      const u = primaryUnion.get(m);
      if (!u || dropped.has(m)) continue;
      const O = ownerOf(u);
      const span = B.row - O.row;
      if (span < 1) continue;
      const desc = u.members.reduce((s, p) => s + descOf(p, new Set()), 0);
      links.push({ m, u, span, w: [span > 1 ? 1 : 0, depthUp(m, new Set()), desc, -m] });
    }
    if (!links.length) continue;
    links.sort((x, y) => {
      for (let i = 0; i < x.w.length; i++) if (x.w[i] !== y.w[i]) return y.w[i] - x.w[i];
      return 0;
    });
    const [t, ...rest] = links;
    B.person = t.m;
    let g = groupOf(ownerOf(t.u), t.u);
    for (let r = ownerOf(t.u).row + 1; r < B.row; r++) {
      const D = newItem(r, [], t.m);
      g.kids.push(D);
      D.parentGroup = g;
      D.dummyGroup = { union: null, owner: D, anchor: 0, kind: "dummy", kids: [] };
      g = D.dummyGroup;
    }
    g.kids.push(B);
    B.parentGroup = g;
    for (const l of rest) {
      if (asRef.has(`${l.u.key}>${l.m}`)) {
        const R = newItem(ownerOf(l.u).row + 1, [], l.m);
        R.width = gW;
        R.ref = l.m;
        const g2 = groupOf(ownerOf(l.u), l.u);
        g2.kids.push(R);
        R.parentGroup = g2;
        continue;
      }
      B.cross.push({ m: l.m, u: l.u });
      (crossOf.get(l.u.key) ?? crossOf.set(l.u.key, new Set()).get(l.u.key)!).add(l.m);
    }
  }
  const groupsOf = (it: Item): Group[] => (it.dummyGroup ? [it.dummyGroup] : [...it.groups.values()]);
  for (const it of blockItems) placeAnchors(it);

  // --- 5. Sibling order: birth order inside each union, unions by anchor ---
  const sortKids = (it: Item) => {
    if (it.dummyGroup) return;
    let before = 0;
    for (const g of [...it.groups.values()].sort((a, b) => a.anchor - b.anchor)) {
      if (g.kids.length > 1) {
        const byPerson = new Map<number, Item>(g.kids.map((k) => [k.person, k]));
        g.kids = birthSort(g.kids.map((k) => byId.get(k.person)!), before, twins, ranks.sibling).map((p) => byPerson.get(p.id)!);
        g.kids = twinsFaceSpouses(g.kids);
      }
      before += g.kids.length;
    }
  };
  // K4: inside a twin set (consecutive after birthSort), a married twin
  // stands at the end toward their spouse: a twin whose spouse stands on
  // their right (a husband, L2) goes last, one whose spouse stands on their
  // left goes first, so no spouse ever stands between twins. Twins with
  // distinct explicit birth_order keep that order.
  function twinsFaceSpouses(kids: Item[]): Item[] {
    const out: Item[] = [];
    for (let i = 0; i < kids.length; ) {
      const tw = kids[i].ref == null ? twins.get(kids[i].person) : undefined;
      let j = i + 1;
      while (tw != null && j < kids.length && kids[j].ref == null && twins.get(kids[j].person) === tw) j++;
      const unit = kids.slice(i, j);
      const orders = new Set(unit.map((k) => byId.get(k.person)!.birth_order).filter((o) => o != null));
      if (unit.length > 1 && orders.size <= 1) {
        const side = (k: Item) => {
          if (k.members.length < 2) return 0;
          const at = k.members.indexOf(k.person);
          return at === 0 ? 1 : at === k.members.length - 1 ? -1 : 0;
        };
        out.push(...unit.filter((k) => side(k) < 0), ...unit.filter((k) => side(k) === 0), ...unit.filter((k) => side(k) > 0));
      } else out.push(...unit);
      i = j;
    }
    return out;
  }
  blockItems.forEach(sortKids);
  const roots = items.filter((it) => !it.parentGroup);
  const kidsOf = (it: Item): Item[] => groupsOf(it).sort((a, b) => a.anchor - b.anchor).flatMap((g) => g.kids);
  const number = () => {
    let n = 0;
    const visit = (it: Item, tree: number) => {
      it.tree = tree;
      it.pre = n++;
      for (const k of kidsOf(it)) visit(k, tree);
      it.post = n++;
    };
    roots.forEach((r, i) => visit(r, i));
  };
  number();

  // --- 6. Bridges: a couple joining two families faces the other family ---
  const topKid = (B: Item): Item => {
    let K = B;
    while (K.parentGroup && K.parentGroup.kind === "dummy") K = K.parentGroup.owner;
    return K;
  };
  // Bridges are given sides jointly per sibling group (B1): at most one
  // other family per edge of the group, so only the outermost couple's
  // in-law bar reaches over, and it reaches over nobody. A satellite bridge
  // goes to the edge where its in-law already stands (L2: husband left, so a
  // son's wife's family goes right, a daughter's husband's family left); a
  // twin set moves as one unit with the bridge outermost (B3); a bridge that
  // cannot get an edge (both taken, or pinned by an explicit birth_order in
  // the middle) is drawn as a reference card under the in-law's family
  // (rule S3) instead of a crossing. Same-tree bridges (cousin marriage)
  // face the other branch and may flip (L28 / S13).
  const vote = new Map<string, number>();
  const wantRef = new Set<string>();
  const otherLinks = (B: Item) => B.cross.filter((c) => c.u !== primaryUnion.get(B.person));
  type Bridge = { B: Item; K: Item; links: { m: number; u: Union }[]; T: number; same: boolean };
  const byGroup = new Map<Group, Bridge[]>();
  for (const B of blockItems) {
    const links = otherLinks(B);
    if (!links.length || !B.parentGroup) continue;
    const K = topKid(B);
    const g = K.parentGroup!;
    const T = ownerOf(links[0].u).tree;
    (byGroup.get(g) ?? byGroup.set(g, []).get(g)!).push({ B, K, links, T, same: T === K.tree });
  }
  const refLinks = (br: Bridge) => {
    for (const c of br.links) wantRef.add(`${c.u.key}>${c.m}`);
  };
  const face = (br: Bridge, side: -1 | 1) => {
    if (br.B.members.length !== 2) return;
    const crossM = br.links[0].m;
    const other = br.B.members[0] === crossM ? br.B.members[1] : br.B.members[0];
    const want = side < 0 ? [crossM, other] : [other, crossM];
    if (want[0] !== br.B.members[0]) {
      br.B.members = want;
      placeAnchors(br.B);
    }
  };
  let anyMove = false;
  for (const [g, list] of [...byGroup].sort((x, y) => x[0].owner.idx - y[0].owner.idx)) {
    // Twin sets are units (consecutive after birthSort).
    const units: Item[][] = [];
    for (const k of g.kids) {
      const last = units[units.length - 1];
      const tw = twins.get(k.person);
      if (last && tw != null && k.ref == null && last[0].ref == null && twins.get(last[0].person) === tw) last.push(k);
      else units.push([k]);
    }
    const uIdx = new Map<Item, number>();
    units.forEach((u, i) => u.forEach((k) => uIdx.set(k, i)));
    const n = units.length;
    const pinned = (i: number) => units[i].some((k) => byId.get(k.person)?.birth_order != null);
    const edge = new Map<number, string>(); // -1 / 1 -> who holds that edge
    const sideOfUnit = new Map<number, -1 | 1>();
    const bridgeOfUnit = new Map<number, Item>();
    const claimUnit = (i: number, side: -1 | 1, K: Item): boolean => {
      const had = sideOfUnit.get(i);
      if (had != null && (had !== side || bridgeOfUnit.get(i) !== K)) return false;
      if (pinned(i) && !(side < 0 ? i === 0 : i === n - 1)) return false;
      sideOfUnit.set(i, side);
      bridgeOfUnit.set(i, K);
      return true;
    };
    // Same tree (cousin marriage): the side of the other branch.
    for (const br of list.filter((b) => b.same)) {
      const idx = g.kids.indexOf(br.K);
      const O2 = ownerOf(br.links[0].u);
      const j = g.kids.findIndex((x) => x.pre <= O2.pre && O2.post <= x.post);
      const side: -1 | 1 = j >= 0 ? (j < idx ? -1 : 1) : O2.pre < g.owner.pre ? -1 : 1;
      edge.set(side, "same");
      if (j !== idx && br.B.members.length <= 2) claimUnit(uIdx.get(br.K)!, side, br.K);
      // K3: a hub keeps rule M's order, but moves to the edge facing its
      // same-tree spouse's branch when that spouse stands on that side.
      if (j !== idx && br.B.members.length > 2) {
        const m = br.links[0].m;
        const sd = Math.sign(br.B.members.indexOf(m) - br.B.members.indexOf(br.B.person));
        if (sd === side) claimUnit(uIdx.get(br.K)!, side, br.K);
      }
      face(br, side);
    }
    // A hub (3+ people) keeps its own order (DECISIONS §8.7); its spouses'
    // places in the row tell which side each in-law family is on. The whole
    // hub moves to the edge most of those families face, when that edge is free.
    for (const br of list.filter((b) => !b.same && b.B.members.length > 2)) {
      let sum = 0;
      for (const c of br.links) {
        const O2 = ownerOf(c.u);
        if (O2.tree === br.K.tree) continue;
        // The hub itself married in: face away from the family the block hangs from.
        const mid = (br.B.members.length - 1) / 2;
        const sd = Math.sign(br.B.members.indexOf(c.m) - mid) || -Math.sign(br.B.members.indexOf(br.B.person) - mid) || -1;
        sum += sd;
        const k = `${br.K.tree}>${O2.tree}`;
        vote.set(k, (vote.get(k) ?? 0) + sd);
      }
      const side = Math.sign(sum) as -1 | 0 | 1;
      if (side && !edge.has(side) && claimUnit(uIdx.get(br.K)!, side, br.K)) edge.set(side, "hub");
    }
    // Satellites: one edge per other tree.
    const targets = new Map<number, Bridge[]>();
    for (const br of list.filter((b) => !b.same && b.B.members.length <= 2)) (targets.get(br.T) ?? targets.set(br.T, []).get(br.T)!).push(br);
    const natural = (br: Bridge): -1 | 0 | 1 => {
      const [a, b] = br.B.members;
      const flexible = !byId.get(a)!.gender && !byId.get(b)!.gender;
      if (flexible) return 0;
      return br.B.members.indexOf(br.links[0].m) === 0 ? -1 : 1;
    };
    const T = [...targets].map(([t, brs]) => {
      brs.sort((x, y) => uIdx.get(x.K)! - uIdx.get(y.K)!);
      // L28: the earliest-married bridge sets the side; later ones face it.
      const byMarriage = [...brs].sort((x, y) => {
        const ux = unions.get(`u${Math.min(...x.B.members)}:${Math.max(...x.B.members)}`);
        const uy = unions.get(`u${Math.min(...y.B.members)}:${Math.max(...y.B.members)}`);
        return ux && uy ? unionBefore(ux, uy) : 0;
      });
      const nat = byMarriage.map(natural).find((v) => v !== 0) ?? 0;
      const lo = uIdx.get(brs[0].K)!;
      const hi = uIdx.get(brs[brs.length - 1].K)!;
      const lean = Math.sign(lo + hi - (n - 1)) || -1;
      return { t, brs, nat, dist: nat < 0 ? lo : nat > 0 ? n - 1 - hi : Math.min(lo, n - 1 - hi), lean: lean as -1 | 1 };
    });
    T.sort((x, y) => Number(x.nat === 0) - Number(y.nat === 0) || x.dist - y.dist || x.t - y.t);
    for (const tg of T) {
      const sides: (-1 | 1)[] = tg.nat ? [tg.nat as -1 | 1] : [tg.lean, (-tg.lean) as -1 | 1];
      const side = sides.find((sd) => !edge.has(sd));
      if (side == null) {
        tg.brs.forEach(refLinks);
        continue;
      }
      let ok = 0;
      for (const br of tg.brs) {
        if (!claimUnit(uIdx.get(br.K)!, side, br.K)) {
          refLinks(br);
          continue;
        }
        ok++;
        face(br, side);
        const k = `${br.K.tree}>${tg.t}`;
        vote.set(k, (vote.get(k) ?? 0) + side);
      }
      if (ok) edge.set(side, String(tg.t));
    }
    if (!sideOfUnit.size) continue;
    const ordered = (side: -1 | 1) =>
      [...sideOfUnit].filter(([, sd]) => sd === side).map(([i]) => i).sort((x, y) => x - y).flatMap((i) => {
        const u = units[i];
        const K = bridgeOfUnit.get(i)!;
        const rest = u.filter((k) => k !== K);
        return side < 0 ? [K, ...rest] : [...rest, K];
      });
    const L = ordered(-1);
    const R = ordered(1);
    const moved = new Set([...L, ...R]);
    const next = [...L, ...g.kids.filter((k) => !moved.has(k)), ...R];
    if (next.some((k, i) => k !== g.kids[i])) {
      g.kids = next;
      anyMove = true;
    }
  }
  const sideTo = new Map<string, -1 | 1>();
  for (const [k, v] of vote) if (v) sideTo.set(k, v > 0 ? 1 : -1);
  if (anyMove) number();

  // --- 7. Tidy layout per tree (bottom-up), then trees side by side ---
  const dropOff = (it: Item) => (it.ref != null ? gW / 2 : it.members.length ? centerOf(it, it.person) : 0);
  // Rule L9: under a block with several unions, no union's children may
  // stand around another union's stem (fitGroups' bounds). When the stems
  // stand too close together for that (children much wider than their
  // parents, e.g. a hub whose wife also has an earlier husband), the member
  // gap between them widens just enough: the couple line or arc gets longer.
  const widen = (it: Item, groups: Group[], mids: number[], first: number[], last: number[]) => {
    const n = groups.length;
    if (it.members.length < 2 || n < 2) return;
    const S: number[] = [0];
    for (let i = 1; i < n; i++) S[i] = S[i - 1] + mids[i] - mids[i - 1];
    for (let iter = 0; iter < 2 * n; iter++) {
      const A = groups.map((g) => g.anchor);
      const L: number[] = [];
      const Lsrc: number[] = [];
      const U: number[] = [];
      const Usrc: number[] = [];
      for (let i = 0; i < n; i++) {
        const v = i > 0 ? A[i - 1] + (mids[i] - first[i]) + gClear - S[i] : -Infinity;
        if (i === 0 || v > L[i - 1]) {
          L[i] = v;
          Lsrc[i] = i;
        } else {
          L[i] = L[i - 1];
          Lsrc[i] = Lsrc[i - 1];
        }
      }
      for (let i = n - 1; i >= 0; i--) {
        const v = i < n - 1 ? A[i + 1] - (last[i] - mids[i]) - gClear - S[i] : Infinity;
        if (i === n - 1 || v < U[i + 1]) {
          U[i] = v;
          Usrc[i] = i;
        } else {
          U[i] = U[i + 1];
          Usrc[i] = Usrc[i + 1];
        }
      }
      const i = L.findIndex((v, k) => v > U[k] + 0.5);
      if (i < 0) break;
      const a = Lsrc[i] - 1;
      const b = Usrc[i] + 1;
      const deficit = L[i] - U[i];
      // The member gap whose widening separates anchors a and b the most.
      let best = -1;
      let bestD = 0;
      const d0 = A[b] - A[a];
      for (let k = 0; k + 1 < it.members.length; k++) {
        it.gap[k] = (it.gap[k] ?? 0) + 1;
        placeAnchors(it);
        const d = groups[b].anchor - groups[a].anchor - d0;
        it.gap[k] -= 1;
        if (d > bestD + 1e-9) {
          best = k;
          bestD = d;
        }
      }
      placeAnchors(it);
      if (best < 0) break;
      it.gap[best] = (it.gap[best] ?? 0) + deficit / bestD + 0.5;
      placeAnchors(it);
    }
    it.width = memberLeft(it, it.members.length - 1) + gW;
  };
  const build = (it: Item) => {
    const lo = [0];
    const hi = [it.width];
    const groups = groupsOf(it).filter((g) => g.kids.length).sort((a, b) => a.anchor - b.anchor);
    if (groups.length) {
      const accLo: number[] = [];
      const accHi: number[] = [];
      const t = new Map<Item, number>();
      let first = true;
      groups.forEach((g, gi) => {
        g.kids.forEach((k, ki) => {
          build(k);
          let x = 0;
          if (!first) {
            x = -Infinity;
            const n = Math.min(accHi.length, k.hi.length);
            for (let d = 0; d < n; d++) {
              const gap = d === 0 ? (ki > 0 ? gBlock : gFamily) : gFamily;
              x = Math.max(x, accHi[d] + gap - k.lo[d]);
            }
            if (x === -Infinity) x = 0;
          }
          first = false;
          t.set(k, x);
          for (let d = 0; d < k.hi.length; d++) {
            accLo[d] = d < accLo.length ? Math.min(accLo[d], k.lo[d] + x) : k.lo[d] + x;
            accHi[d] = d < accHi.length ? Math.max(accHi[d], k.hi[d] + x) : k.hi[d] + x;
          }
          void gi;
        });
      });
      // Each union's stem over the middle of its own children: isotonic fit
      // (more room between union groups is allowed, never less).
      const mids = groups.map((g) => {
        const a = t.get(g.kids[0])! + dropOff(g.kids[0]);
        const b = t.get(g.kids[g.kids.length - 1])! + dropOff(g.kids[g.kids.length - 1]);
        return (a + b) / 2;
      });
      // K2: the bounds are on card edges, not drops: no card of one union's
      // children may stand under another union's stem (BAR_CLEARANCE clear),
      // so a stem never turns at the bar right above a stranger.
      const firsts = groups.map((g) => t.get(g.kids[0])!);
      const last = groups.map((g) => t.get(g.kids[g.kids.length - 1])! + g.kids[g.kids.length - 1].width);
      widen(it, groups, mids, firsts, last);
      hi[0] = it.width;
      // Weight: how wide each union's children spread (subtrees included).
      const wts = groups.map((g) => {
        let a = Infinity;
        let b = -Infinity;
        for (const k of g.kids) {
          a = Math.min(a, t.get(k)! + Math.min(...k.lo));
          b = Math.max(b, t.get(k)! + Math.max(...k.hi));
        }
        return Math.max(1, b - a);
      });
      // The first and last child's own card edges (a block may hold their spouse too).
      const childEdge = (k: Item, right: boolean) => {
        if (!k.members.length || k.ref != null) return t.get(k)! + (right ? k.width : 0);
        const x = t.get(k)! + memberLeft(k, memberIndex(k, k.person));
        return right ? x + gW : x;
      };
      const inFirst = groups.map((g) => childEdge(g.kids[0], false));
      const inLast = groups.map((g) => childEdge(g.kids[g.kids.length - 1], true));
      let y = fitGroups(groups.map((g) => g.anchor), mids, firsts, last, wts, inFirst, inLast);
      // L9 for own stems (K2): a stem that cannot be kept off a child's
      // spouse (its stems stand too close) widens the member gap that helps
      // with the least extra width.
      if (fitLeft && it.members.length > 1) {
        let done = false;
        for (let d = 16; d <= 2 * gW && !done; d += 16)
          for (let k = 0; k + 1 < it.members.length && !done; k++) {
            it.gap[k] = (it.gap[k] ?? 0) + d;
            placeAnchors(it);
            const y2 = fitGroups(groups.map((g) => g.anchor), mids, firsts, last, wts, inFirst, inLast);
            if (!fitLeft) {
              y = y2;
              done = true;
            } else {
              it.gap[k] -= d;
              placeAnchors(it);
            }
          }
        it.width = memberLeft(it, it.members.length - 1) + gW;
        hi[0] = it.width;
      }
      groups.forEach((g, i) => {
        const shift = y[i] - mids[i];
        for (const k of g.kids) k.off = t.get(k)! + shift;
      });
      for (const g of groups)
        for (const k of g.kids)
          for (let d = 0; d < k.hi.length; d++) {
            const D = d + 1;
            lo[D] = D < lo.length ? Math.min(lo[D], k.lo[d] + k.off) : k.lo[d] + k.off;
            hi[D] = D < hi.length ? Math.max(hi[D], k.hi[d] + k.off) : k.hi[d] + k.off;
          }
      // K2: a stem standing beyond its children (an L-shaped bar) keeps the
      // neighbours' children out from under it.
      for (const g of groups) {
        lo[1] = Math.min(lo[1], g.anchor - gClear);
        hi[1] = Math.max(hi[1], g.anchor + gClear);
      }
    }
    // A family whose children all stand elsewhere (cross children) still
    // drops a stem into the gap below: keep other families' bars and cards
    // from under it (K2/K3), so it is never placed over another family's bar.
    for (const g of groupsOf(it))
      if (!g.kids.length && g.union && crossOf.get(g.union.key)?.size) {
        lo[1] = lo.length > 1 ? Math.min(lo[1], g.anchor - gClear) : g.anchor - gClear;
        hi[1] = hi.length > 1 ? Math.max(hi[1], g.anchor + gClear) : g.anchor + gClear;
      }
    it.lo = lo;
    it.hi = hi;
  };
  const treeItems = new Map<number, Item[]>();
  for (const it of items) (treeItems.get(it.tree) ?? treeItems.set(it.tree, []).get(it.tree)!).push(it);
  for (const r of roots) build(r);
  const resolveRel = (it: Item, x: number) => {
    it.rel = x;
    for (const k of kidsOf(it)) resolveRel(k, x + k.off);
  };
  roots.forEach((r) => resolveRel(r, 0));

  // Placement. Occupied intervals per row: cards, and the span under each
  // sibling bar, so nothing is placed under another family's bar.
  // Per row: sorted, disjoint intervals (gaps too small to hold anything are merged).
  const occ = new Map<number, [number, number][]>();
  const firstEndAfter = (l: [number, number][], x: number) => {
    let lo = 0;
    let hi = l.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (l[m][1] > x) hi = m;
      else lo = m + 1;
    }
    return lo;
  };
  const addOcc = (row: number, a: number, b: number) => {
    const l = occ.get(row) ?? occ.set(row, []).get(row)!;
    let i = firstEndAfter(l, a - 2 * gFamily);
    let j = i;
    while (j < l.length && l[j][0] < b + 2 * gFamily) {
      a = Math.min(a, l[j][0]);
      b = Math.max(b, l[j][1]);
      j++;
    }
    l.splice(i, j - i, [a, b]);
  };
  const conflict = (row: number, x1: number, x2: number): [number, number] | null => {
    const l = occ.get(row);
    if (!l) return null;
    const i = firstEndAfter(l, x1 - gFamily);
    return i < l.length && l[i][0] < x2 + gFamily ? l[i] : null;
  };
  const placed = new Set<number>();
  const placeTree = (tr: number, t: number) => {
    placed.add(tr);
    for (const it of treeItems.get(tr)!) {
      it.abs = it.rel + t;
      addOcc(it.row, it.abs, it.abs + it.width);
    }
    for (const it of treeItems.get(tr)!)
      for (const g of groupsOf(it)) {
        if (!g.kids.length) continue;
        let a = Infinity;
        let b = -Infinity;
        for (const k of g.kids) {
          a = Math.min(a, k.abs);
          b = Math.max(b, k.abs + k.width);
        }
        // The stem too (K2): nobody is placed under another family's stem.
        addOcc(it.row + 1, Math.min(a, it.abs + g.anchor - gClear), Math.max(b, it.abs + g.anchor + gClear));
      }
  };
  const tSize = new Map<number, number>();
  const tMin = new Map<number, number>();
  for (const [tr, list] of treeItems) {
    let n = 0;
    let m = Infinity;
    for (const it of list) for (const x of it.members) {
      n++;
      m = Math.min(m, x);
    }
    tSize.set(tr, n);
    tMin.set(tr, m);
  }
  const order = [...treeItems.keys()].sort((a, b) => tSize.get(b)! - tSize.get(a)! || tMin.get(a)! - tMin.get(b)!);
  const rank = new Map(order.map((t, i) => [t, i]));
  // Links between trees: cross children.
  type TLink = { from: Item; fromX: number; to: Item; toX: number }; // from.x + fromX should meet to.x + toX
  const tlinks = new Map<number, TLink[]>();
  const addLink = (l: TLink) => {
    if (l.from.tree === l.to.tree) return;
    (tlinks.get(l.from.tree) ?? tlinks.set(l.from.tree, []).get(l.from.tree)!).push(l);
    (tlinks.get(l.to.tree) ?? tlinks.set(l.to.tree, []).get(l.to.tree)!).push(l);
  };
  for (const B of blockItems)
    for (const c of B.cross) {
      const O = ownerOf(c.u);
      addLink({ from: B, fromX: centerOf(B, c.m), to: O, toX: O.groups.get(c.u.key)?.anchor ?? 0 });
    }
  // Secondary parents are chips (L17): they never pull positions.
  const span = (tr: number) => {
    const r = roots[tr];
    return { r0: r.row, lo: r.lo, hi: r.hi };
  };
  const nearestFree = (tr: number, want: number, prefer: number): number => {
    const { r0, lo, hi } = span(tr);
    const search = (dir: 1 | -1) => {
      let t = want;
      for (let guard = 0; guard < 10000; guard++) {
        let moved = false;
        for (let d = 0; d < hi.length; d++) {
          const c = conflict(r0 + d, t + lo[d], t + hi[d]);
          if (!c) continue;
          t = dir > 0 ? c[1] + gFamily - lo[d] : c[0] - gFamily - hi[d];
          moved = true;
        }
        if (!moved) break;
      }
      return t;
    };
    const right = search(1);
    if (right === want) return want;
    const left = search(-1);
    return prefer < 0 ? left : prefer > 0 ? right : want - left <= right - want ? left : right;
  };
  const rightOfAll = (tr: number): number => {
    const { r0, lo, hi } = span(tr);
    let t = -Infinity;
    for (let d = 0; d < hi.length; d++) {
      const l = occ.get(r0 + d);
      if (l?.length) t = Math.max(t, l[l.length - 1][1] + gFamily - lo[d]);
    }
    if (t === -Infinity) {
      let maxX = -Infinity;
      for (const l of occ.values()) if (l.length) maxX = Math.max(maxX, l[l.length - 1][1]);
      t = maxX === -Infinity ? 0 : maxX + gFamily - Math.min(...lo);
    }
    return t;
  };
  if (order.length) placeTree(order[0], 0);
  const queue = order.length ? [order[0]] : [];
  for (let qi = 0; qi < queue.length || placed.size < order.length; qi++) {
    if (qi >= queue.length) {
      // Not linked to anything placed: to the right, tucked in by rows.
      const tr = order.find((x) => !placed.has(x))!;
      placeTree(tr, rightOfAll(tr));
      queue.push(tr);
      continue;
    }
    const cur = queue[qi];
    // Families linked to the same block are placed inner first (the one
    // married to the spouse nearest the block's middle takes the nearest
    // free place), so their bars nest instead of crossing.
    const inner = (tr: number) => {
      let d = Infinity;
      for (const l of tlinks.get(tr) ?? []) {
        const P = l.from.tree === tr && placed.has(l.to.tree) ? l.to : l.to.tree === tr && placed.has(l.from.tree) ? l.from : null;
        if (!P) continue;
        const x = P === l.to ? P.abs + l.toX : P.abs + l.fromX;
        d = Math.min(d, Math.abs(x - (P.abs + P.width / 2)));
      }
      return Math.round(d);
    };
    const next = [...new Set((tlinks.get(cur) ?? []).flatMap((l) => [l.from.tree, l.to.tree]))]
      .filter((x) => !placed.has(x))
      .sort((a, b) => inner(a) - inner(b) || rank.get(a)! - rank.get(b)!);
    for (const tr of next) {
      if (placed.has(tr)) continue;
      const want: number[] = [];
      for (const l of tlinks.get(tr) ?? []) {
        if (l.from.tree === tr && placed.has(l.to.tree)) want.push(l.to.abs + l.toX - (l.from.rel + l.fromX));
        else if (l.to.tree === tr && placed.has(l.from.tree)) want.push(l.from.abs + l.fromX - (l.to.rel + l.toX));
      }
      want.sort((a, b) => a - b);
      const w = want.length ? want[Math.floor((want.length - 1) / 2)] : rightOfAll(tr);
      // Which side the bridges face (vote in step 6), seen from a placed tree.
      let prefer = 0;
      for (const p of placed) prefer += (sideTo.get(`${p}>${tr}`) ?? 0) - (sideTo.get(`${tr}>${p}`) ?? 0);
      placeTree(tr, want.length ? nearestFree(tr, w, prefer) : w);
      queue.push(tr);
    }
  }

  // A parentless block whose children also stand elsewhere (the parents of
  // an in-law): slide it along its row, into free space only, toward the
  // middle of all its children, so its stem is not far off to one side.
  const rowItems = new Map<number, Item[]>();
  for (const it of items) (rowItems.get(it.row) ?? rowItems.set(it.row, []).get(it.row)!).push(it);
  for (const R of roots) {
    if (!R.members.length) continue;
    // Several unions with children of their own: fitGroups placed those
    // children around their stems; sliding the parents alone would put a
    // stem over another union's children (K2).
    if ([...R.groups.values()].filter((g) => g.kids.length).length > 1) continue;
    const want: number[] = [];
    for (const g of R.groups.values()) {
      const cr = crossOf.get(g.union!.key);
      if (!cr?.size) continue;
      const xs = [...g.kids.map((k) => k.abs + dropOff(k)), ...[...cr].map((m) => itemOf.get(m)!.abs + centerOf(itemOf.get(m)!, m))];
      want.push((Math.min(...xs) + Math.max(...xs)) / 2 - (R.abs + g.anchor));
    }
    if (!want.length) continue;
    const target = R.abs + want.reduce((a, b) => a + b, 0) / want.length;
    const bad: [number, number][] = [];
    for (const it of rowItems.get(R.row) ?? []) if (it !== R) bad.push([it.abs - gFamily - R.width, it.abs + it.width + gFamily]);
    for (const it of rowItems.get(R.row - 1) ?? [])
      for (const g of groupsOf(it)) {
        if (!g.kids.length) continue;
        let a = Infinity;
        let b = -Infinity;
        for (const k of g.kids) {
          a = Math.min(a, k.abs);
          b = Math.max(b, k.abs + k.width);
        }
        a = Math.min(a, it.abs + g.anchor - gClear);
        b = Math.max(b, it.abs + g.anchor + gClear);
        bad.push([a - gFamily - R.width, b + gFamily]);
      }
    bad.sort((x, y) => x[0] - y[0]);
    const merged: [number, number][] = [];
    for (const iv of bad) {
      const last = merged[merged.length - 1];
      if (last && iv[0] < last[1]) last[1] = Math.max(last[1], iv[1]);
      else merged.push([iv[0], iv[1]]);
    }
    const inside = (t: number) => {
      const i = firstEndAfter(merged, t + 0.01);
      return i < merged.length && merged[i][0] < t - 0.01;
    };
    // Slide, never jump: stop at the first occupied interval on the way, so
    // the family stays on the side it was placed on (facing its bridge).
    let best = target;
    for (const [lo, hi] of merged) {
      if (target < R.abs && hi <= R.abs + 0.01 && hi > best) best = hi;
      if (target > R.abs && lo >= R.abs - 0.01 && lo < best) best = lo;
    }
    if (inside(best)) best = R.abs;
    // K2: the family's stem never lands right above someone who is not its
    // child (an L-shaped bar over a child's spouse reads as that spouse's
    // family): step back toward where it was until the stem is clear.
    const own = new Set<number>();
    for (const g of R.groups.values()) for (const m of [...g.union!.kids]) own.add(m);
    const below = [...(rowItems.get(R.row + 1) ?? [])].flatMap((it) => it.members.map((m) => ({ m, x: it.abs + memberLeft(it, memberIndex(it, m)) })));
    for (let guard = 0; guard < 8 && best !== R.abs; guard++) {
      let moved = false;
      for (const g of R.groups.values()) {
        if (!(crossOf.get(g.union!.key)?.size)) continue;
        const sx = best + g.anchor;
        const hit = below.find((b) => !own.has(b.m) && sx > b.x - gClear && sx < b.x + gW + gClear);
        if (!hit) continue;
        const ownHere = below.some((b) => own.has(b.m) && sx > b.x && sx < b.x + gW);
        if (ownHere) continue;
        best = best < R.abs ? Math.min(R.abs, best + (hit.x + gW + gClear - sx)) : Math.max(R.abs, best - (sx - (hit.x - gClear)));
        moved = true;
      }
      if (!moved) break;
    }
    if (inside(best)) best = R.abs;
    R.abs = best;
  }

  // --- 8. People's x ---
  const xOf = new Map<number, number>();
  for (const it of blockItems) it.members.forEach((m, i) => xOf.set(m, it.abs + memberLeft(it, i)));
  const cx = (id: number) => xOf.get(id)! + gW / 2;
  let maxRow = 0;
  for (const it of items) maxRow = Math.max(maxRow, it.row);
  return { items, itemOf, blockItems, crossOf, ownerOf, groupsOf, xOf, cx, maxRow, centerOf, dropOff, wantRef };
  };
  // Rule S3: a cross child (drawn with their spouse's family) gets a
  // reference card under their own family instead of a long bar when
  // (a) it stands more than FAR beyond its family's own stem and children,
  // (b) it is a bridge that got no free edge in step 6, or (c, K3) the bar's
  // reach over to it would pass another family's stem or drop in that gap
  // (a needless crossing that puts the child among the wrong siblings), or
  // its long drop would pass through a card. Re-run until nothing new turns
  // into a reference; the set only grows, so this ends (6 passes max).
  const asRef = new Set<string>();
  let A = arrange(asRef);
  for (let pass = 0; pass < 6; pass++) {
    const more = new Set<string>();
    for (const k of A.wantRef) if (!asRef.has(k)) more.add(k);
    // Bridges without an edge first: the layout changes once they are
    // reference cards, so measure reaches and crossings after that.
    if (more.size) {
      for (const k of more) asRef.add(k);
      A = arrange(asRef);
      continue;
    }
    // Every family's stem and drops per parent row, as step 9 will draw them.
    type Span = { key: string; row: number; stem: number; drops: number[] };
    const spansByRow = new Map<number, Span[]>();
    for (const it of A.blockItems)
      for (const g of it.groups.values()) {
        const u = g.union!;
        const drops = [
          ...u.kids.filter((k) => A.xOf.has(k) && !dropped.has(k) && rowOf(k) > it.row && !g.kids.some((q) => q.ref === k)).map(A.cx),
          ...g.kids.filter((q) => q.ref != null).map((q) => q.abs + gW / 2),
        ];
        if (!drops.length) continue;
        const sp = { key: u.key, row: it.row, stem: it.abs + g.anchor, drops };
        (spansByRow.get(it.row) ?? spansByRow.set(it.row, []).get(it.row)!).push(sp);
      }
    // A long drop passing a row (a dummy column) crosses that row's bar gap too.
    for (const it of A.items)
      if (it.dummyGroup) (spansByRow.get(it.row) ?? spansByRow.set(it.row, []).get(it.row)!).push({ key: `dummy${it.idx}`, row: it.row, stem: it.abs, drops: [it.abs] });
    const rowCards = new Map<number, [number, number][]>();
    for (const it of A.blockItems) for (const m of it.members) (rowCards.get(it.row) ?? rowCards.set(it.row, []).get(it.row)!).push([A.xOf.get(m)!, A.xOf.get(m)! + gW]);
    type Cand = { k: string; key: string; len: number; hits: Set<string> };
    const itemOf0 = (m: number) => A.itemOf.get(m);
    const cands: Cand[] = [];
    for (const [key, ms] of A.crossOf) {
      const u = unions.get(key)!;
      const O = A.ownerOf(u);
      const g = O.groups.get(key)!;
      // Measured from the family's own children (its stem may have been
      // recentred toward the far child), or its stem when it has none.
      const xs = g.kids.length ? g.kids.map((k) => k.abs + A.dropOff(k)) : [O.abs + g.anchor];
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      const ownLo = Math.min(lo, O.abs + g.anchor);
      const ownHi = Math.max(hi, O.abs + g.anchor);
      for (const m of ms) {
        const k = `${key}>${m}`;
        if (asRef.has(k)) continue;
        const x = A.cx(m);
        if (x < lo - FAR || x > hi + FAR) {
          more.add(k);
          continue;
        }
        const hits = new Set<string>();
        const [e0, e1] = x > ownHi ? [ownHi, x] : x < ownLo ? [x, ownLo] : [x, x];
        if (e1 - e0 > 1) {
          for (const o of spansByRow.get(O.row) ?? []) {
            if (o.key === key) continue;
            if ([o.stem, ...o.drops].some((v) => v > e0 + 1 && v < e1 - 1)) hits.add(o.key);
          }
          // ...or over someone in the child's row who is neither this family's
          // child nor the child's spouse (they would read as a sibling).
          const mine = new Set([...u.kids, ...(unionsOf.get(m) ?? []).flatMap((x) => x.members)]);
          const cm = itemOf0(m);
          for (const q of cm ? cm.members : [])
            if (!mine.has(q)) {
              const qc = A.xOf.get(q)! + gW / 2;
              if (qc > e0 + 1 && qc < e1 - 1) hits.add(`card${q}`);
            }
        }
        // K2: the family's stem, at one end of its bar, lands right above
        // someone who is not its child (a satellite that could not stand over
        // its child): the cross child becomes a reference card.
        {
          const sx = O.abs + g.anchor;
          const ds = (spansByRow.get(O.row) ?? []).find((q) => q.key === key)?.drops ?? [];
          if (ds.length && (sx <= Math.min(...ds) + 1 || sx >= Math.max(...ds) - 1)) {
            const kidSet = new Set(u.kids);
            for (const it of A.blockItems)
              if (it.row === O.row + 1)
                for (const q of it.members) {
                  const qx = A.xOf.get(q)!;
                  if (!kidSet.has(q) && sx > qx + 4 && sx < qx + gW - 4) hits.add(`stem@${key}`);
                }
          }
        }
        // K4: a twin drawn with their spouse's family, away from the other
        // twin(s): shown as a reference card next to them instead.
        const tw = twins.get(m);
        if (tw != null && u.kids.some((k) => k !== m && twins.get(k) === tw && !ms.has(k)) && Math.abs(x - (lo + hi) / 2) > 1) hits.add(`twin${tw}`);
        // A drop longer than one row must not pass through a card.
        for (let r = O.row + 1; r < rowOf(m); r++) if ((rowCards.get(r) ?? []).some(([c0, c1]) => x > c0 + 0.5 && x < c1 - 0.5)) hits.add(`card@${r}`);
        if (hits.size) cands.push({ k, key, len: e1 - e0, hits });
      }
    }
    // Greedy, longest reach first; a family touched this pass waits for the next one.
    cands.sort((p, q) => q.len - p.len || (p.k < q.k ? -1 : 1));
    const touched = new Set<string>();
    for (const c of cands) {
      if (touched.has(c.key) || [...c.hits].some((h) => touched.has(h))) continue;
      more.add(c.k);
      touched.add(c.key);
      for (const h of c.hits) touched.add(h);
    }
    if (!more.size) break;
    for (const k of more) asRef.add(k);
    A = arrange(asRef);
  }
  const { blockItems, crossOf, ownerOf, xOf, cx, maxRow } = A;

  // --- 9. Connectors, lanes, rows ---
  type Draft = {
    key: string;
    u: Union;
    row: number;
    kind: Group["kind"];
    stemX: number;
    children: number[];
    drops: number[];
    cross: number[];
    lo: number;
    hi: number;
    lane: number;
    refs?: Item[];
  };
  // A bracket under the row (DECISIONS §11.4): from the hub's spur `x1` to
  // the bottom centre `x2` of the spouse who carries the stem.
  type Bracket = { u: Union; row: number; x1: number; x2: number; lane: number; fixed?: boolean };
  const centerOf = A.centerOf;
  const drafts: Draft[] = [];
  const brackets: Bracket[] = [];
  const bracketOf = new Map<string, Bracket>();
  for (const it of blockItems)
    for (const g of it.groups.values()) {
      const u = g.union!;
      if (g.kind === "bracket") {
        const a: Bracket = { u, row: it.row, x1: it.abs + g.spur!, x2: it.abs + g.anchor, lane: 0 };
        brackets.push(a);
        bracketOf.set(u.key, a);
      } else if (g.kind === "line" && u.kind === "unmarried" && u.kids.length) {
        // The V6 join of adjacent co-parents is 12 px under the cards: brackets keep off its lane.
        const [p, q] = u.members.map((m) => it.abs + centerOf(it, m)).sort((x, y) => x - y);
        brackets.push({ u, row: it.row, x1: p, x2: q, lane: 0, fixed: true });
      }
      const refKids = g.kids.filter((k) => k.ref != null);
      const asRefHere = new Set(refKids.map((k) => k.ref!));
      const kids = u.kids.filter((k) => xOf.has(k) && !dropped.has(k) && rowOf(k) > it.row && !asRefHere.has(k));
      if (kids.length || refKids.length) {
        const stemX = it.abs + g.anchor;
        const drops = kids.map(cx);
        const refDrops = refKids.map((k) => k.abs + gW / 2);
        const cr = crossOf.get(u.key);
        const all = [...drops, ...refDrops];
        drafts.push({ key: `f${u.key}`, u, row: it.row, kind: g.kind, stemX, children: kids, drops: all, cross: kids.filter((k) => cr?.has(k)), lo: Math.min(stemX, ...all), hi: Math.max(stemX, ...all), lane: 0, refs: refKids });
      }
    }
  const byRowD = new Map<number, Draft[]>();
  for (const d of drafts) (byRowD.get(d.row) ?? byRowD.set(d.row, []).get(d.row)!).push(d);
  const byRowB = new Map<number, Bracket[]>();
  for (const a of brackets) (byRowB.get(a.row) ?? byRowB.set(a.row, []).get(a.row)!).push(a);
  const barLanes = new Map<number, number>();
  const bracketLanes = new Map<number, number>();
  for (const [row, list] of byRowB) {
    // Shorter brackets nearer the cards, so nested ones never cross; the
    // two sides of a hub do not overlap and share lanes. V6 joins hold lane 0.
    const lanes: Bracket[][] = [list.filter((b) => b.fixed)];
    const span = (a: Bracket) => [Math.min(a.x1, a.x2), Math.max(a.x1, a.x2)];
    const sorted = list.filter((b) => !b.fixed).sort((a, b) => Math.abs(a.x2 - a.x1) - Math.abs(b.x2 - b.x1) || span(a)[0] - span(b)[0]);
    let real = 0;
    for (const a of sorted) {
      const [l1, h1] = span(a);
      let L = 0;
      while (lanes[L]?.some((o) => l1 < span(o)[1] + 1 && span(o)[0] < h1 + 1)) L++;
      (lanes[L] ??= []).push(a);
      a.lane = L;
      real = Math.max(real, L + 1);
    }
    if (real) bracketLanes.set(row, real);
  }
  for (const [row, list] of byRowD) {
    // Which of two overlapping bars goes higher: the order with fewer
    // crossings (a drop through the lower bar, or a stem through the upper).
    // K2: bars of two unions of one person closer than half a card would read
    // as one sibling line: they take different lanes.
    const kin = (a: Draft, b: Draft) => a.u.members.some((m) => b.u.members.includes(m));
    const overlap = (a: Draft, b: Draft) => {
      const c = kin(a, b) ? gW / 2 : gClear;
      return !(a.lo > b.hi + c || a.hi < b.lo - c);
    };
    const costAbove = (a: Draft, b: Draft) => {
      let c = 0;
      for (const x of a.drops) if (x > b.lo + 0.5 && x < b.hi - 0.5) c++;
      if (b.stemX > a.lo + 0.5 && b.stemX < a.hi - 0.5) c++;
      return c;
    };
    const score = new Map<Draft, number>();
    for (const a of list) {
      let s = 0;
      for (const b of list) if (a !== b && overlap(a, b)) s += costAbove(b, a) - costAbove(a, b);
      score.set(a, s);
    }
    const sorted = [...list].sort((a, b) => score.get(b)! - score.get(a)! || a.lo - b.lo || (a.key < b.key ? -1 : 1));
    const done: Draft[] = [];
    let n = 1;
    for (const d of sorted) {
      let L = 0;
      for (const o of done) if (overlap(d, o)) L = Math.max(L, o.lane + 1);
      d.lane = L;
      n = Math.max(n, L + 1);
      done.push(d);
    }
    barLanes.set(row, n);
  }
  // Under a row with brackets, its bars start BRACKET_TO_BAR below the last bracket lane.
  const bracketY = (row: number, lane: number) => rowY[row] + gH + BRACKET_FIRST + gStep * lane;
  const extra = (row: number) => {
    const nb = bracketLanes.get(row) ?? 0;
    return nb ? Math.max(0, BRACKET_FIRST + gStep * (nb - 1) + BRACKET_TO_BAR - gRow / 2) : 0;
  };
  const rowY: number[] = [];
  for (let r = 0; r <= maxRow; r++) rowY[r] = r === 0 ? 0 : rowY[r - 1] + gH + gRow + ((barLanes.get(r - 1) ?? 1) - 1) * gLane + extra(r - 1);
  const barY = (d: { row: number; lane: number }) => rowY[d.row] + gH + gRow / 2 + extra(d.row) + d.lane * gLane;
  const stemYOf = (row: number, kind: Group["kind"], u: Union) =>
    kind === "line" ? (u.kind === "unmarried" ? rowY[row] + gH + UNION_STUB : rowY[row] + gH / 2) : rowY[row] + gH;
  // Secondary parents (rule P): computed for the panel, never drawn
  // (DECISIONS §8.3, §11.3 #2): `extraParents` per child and kind, and a
  // `Family.secondary` entry per secondary union in `secondaryFamilies`.
  const extraParents: ExtraParents[] = [];
  const secDrafts: { u: Union; child: number; parents: number[]; stemX: number; row: number; kind: Group["kind"] }[] = [];
  for (const c of ids) {
    const S = (G.secondary.get(c) ?? []).filter((p) => xOf.has(p));
    if (!S.length || !xOf.has(c)) continue;
    const prim = G.primary.get(c) ?? [];
    const primAdoptive = prim.some((m) => G.nonBio.has(`${m}>${c}`));
    const adoptive = S.filter((p) => G.nonBio.has(`${p}>${c}`));
    const bio = S.filter((p) => !G.nonBio.has(`${p}>${c}`));
    if (adoptive.length) extraParents.push({ child: c, parents: adoptive, adopted: true, kind: "adoptive" });
    if (bio.length) extraParents.push({ child: c, parents: bio, adopted: primAdoptive, kind: primAdoptive ? "birth" : "other" });
  }
  for (const sl of secLinks) {
    const c = sl.child;
    if (!xOf.has(c) || !sl.u.members.every((m) => xOf.has(m))) continue;
    const O = ownerOf(sl.u);
    const g = O.groups.get(sl.u.key);
    if (!g) continue;
    const sec = new Set(G.secondary.get(c) ?? []);
    secDrafts.push({ u: sl.u, child: c, parents: sl.u.members.filter((m) => sec.has(m)), stemX: O.abs + g.anchor, row: O.row, kind: g.kind });
  }

  // --- 10. Output (shifted so the top-left card sits at gPad) ---
  let minX = Infinity;
  for (const x of xOf.values()) minX = Math.min(minX, x);
  const X = (x: number) => x - minX + gPad;
  const Y = (y: number) => y + gPad;
  const nodes: LayoutNode[] = people
    .filter((p) => xOf.has(p.id) && byId.get(p.id) === p)
    .map((p) => {
      const n: LayoutNode = { id: p.id, person: p, x: X(xOf.get(p.id)!), y: Y(rowY[rowOf(p.id)]), row: rowOf(p.id) };
      const tw = twins.get(p.id);
      if (tw != null) n.twin = tw;
      return n;
    });
  const mainRefs: PedigreeRef[] = [];
  const families: Family[] = drafts.map((d) => {
    const order = d.children.map((c, i) => ({ c, x: d.drops[i] })).sort((a, b) => a.x - b.x);
    const refY = (k: Item) => Y(rowY[k.row]);
    const f: Family = {
      key: d.key,
      parents: [...d.u.members].sort((a, b) => xOf.get(a)! - xOf.get(b)!),
      children: order.map((o) => o.c),
      adopted: d.children.filter((c) => d.u.members.some((p) => G.nonBio.has(`${p}>${c}`))),
      stemX: X(d.stemX),
      stemY: Y(stemYOf(d.row, d.kind, d.u)),
      barY: Y(barY(d)),
      barLo: X(d.lo),
      barHi: X(d.hi),
      lane: d.lane,
      union: d.u.kind,
    };
    if (d.cross.length) f.crossChildren = d.cross;
    if (d.refs?.length) {
      // A reference card has the normal card size (DECISIONS §12.1).
      f.refs = d.refs.map((k) => ({ id: k.ref!, x: X(k.abs + gW / 2), y: refY(k), w: gW, h: gH }));
      for (const k of d.refs) mainRefs.push({ key: `ref${d.u.key}>${k.ref}`, id: k.ref!, childId: k.ref!, x: X(k.abs), y: refY(k), w: gW, h: gH });
    }
    return f;
  });
  const secondaryFamilies: Family[] = secDrafts.map((d) => {
    const x = cx(d.child);
    return {
      key: `s${d.u.key}>${d.child}`,
      parents: [...d.parents].sort((a, b) => xOf.get(a)! - xOf.get(b)!),
      children: [d.child],
      adopted: d.parents.some((p) => G.nonBio.has(`${p}>${d.child}`)) ? [d.child] : [],
      stemX: X(d.stemX),
      stemY: Y(stemYOf(d.row, d.kind, d.u)),
      barY: Y(barY({ row: d.row, lane: 0 })),
      barLo: X(Math.min(d.stemX, x)),
      barHi: X(Math.max(d.stemX, x)),
      lane: 0,
      union: d.u.kind,
      secondary: true,
    };
  });
  const route = (u: Union): CoupleRoute | undefined => {
    const a = bracketOf.get(u.key);
    if (!a) return undefined;
    return { x1: X(a.x1), x2: X(a.x2), y: Y(bracketY(a.row, a.lane)), top: Y(rowY[a.row] + gH) };
  };
  // Visible order: each person's marriages present in the input, in rule M order.
  const marriages = new Map<number, Union[]>();
  for (const id of ids) {
    const list = unionsInOrder(id).filter((u) => u.kind === "married" && xOf.has(u.members[0]) && xOf.has(u.members[1]));
    if (list.length) marriages.set(id, list);
  }
  const couples: CoupleLink[] = [];
  const unionLinks: UnionLink[] = [];
  for (const u of allUnions) {
    if (u.members.length !== 2 || !xOf.has(u.members[0]) || !xOf.has(u.members[1])) continue;
    const [a, b] = [...u.members].sort((p, q) => xOf.get(p)! - xOf.get(q)!);
    if (u.kind === "married") {
      const c: CoupleLink = { a: u.info!.a, b: u.info!.b };
      const r = coupleIn(u) ? route(u) : undefined;
      if (r) c.route = r;
      for (const m of u.members) {
        const list = marriages.get(m)!;
        if (list.length > 1) (c.marriageNo ??= {})[m] = list.indexOf(u) + 1;
      }
      if (u.info!.reason === "divorce" || u.info!.reason === "death") c.ended = u.info!.reason;
      if (u.info!.rujuk !== undefined) c.rujuk = u.info!.rujuk;
      couples.push(c);
    } else if (u.kids.length && coupleIn(u)) {
      const row = rowOf(a);
      const l: UnionLink = { a, b, x1: X(xOf.get(a)! + gW), x2: X(xOf.get(b)!), y: Y(rowY[row] + gH / 2) };
      // DECISIONS §11.3 #1 (= spec V6): a 12 px stub down from each parent's
      // bottom centre, a horizontal join, the children's stem from its
      // middle; no "=". Not side by side: a bracket under the row instead.
      const [ca, cb] = [xOf.get(a)! + gW / 2, xOf.get(b)! + gW / 2];
      l.route = route(u) ?? { x1: X(ca), x2: X(cb), y: Y(rowY[row] + gH + UNION_STUB), top: Y(rowY[row] + gH) };
      unionLinks.push(l);
    }
  }
  const childLinks: ChildLink[] = [];
  for (const p of people) {
    const par = (G.parents.get(p.id) ?? []).filter((id) => xOf.has(id));
    if (par.length && xOf.has(p.id)) childLinks.push({ child: p.id, parents: par });
  }
  let maxX = 0;
  for (const n of nodes) maxX = Math.max(maxX, n.x + gW);
  for (const f of families) maxX = Math.max(maxX, f.barHi);
  const out: TreeLayout = {
    nodes,
    couples,
    childLinks,
    families,
    width: maxX + gPad,
    height: Y(rowY[maxRow] + gH) + gPad,
    rowY: rowY.map(Y),
    geometry: GEO,
  };
  if (unionLinks.length) out.unions = unionLinks;
  if (extraParents.length) out.extraParents = extraParents;
  if (secondaryFamilies.length) out.secondaryFamilies = secondaryFamilies;
  if (mainRefs.length) out.refs = mainRefs;
  return out;
}

/**
 * Where each union's children go under a block with several unions (rule
 * T2). Packed group middles `mids` may only move apart, never closer. Aim:
 * each group's middle under its own stem (weighted least squares), with no
 * sibling bar reaching over another union's children: group i+1 starts right
 * of stem i and group i ends left of stem i+1 (gClear). Solved
 * exactly as an isotonic regression with box bounds; when the bounds cannot
 * all hold, the fewest are dropped (then the least squares decides).
 */
function fitGroups(anchor: number[], mids: number[], first: number[], last: number[], w: number[], inFirst: number[], inLast: number[]): number[] {
  const n = mids.length;
  if (n === 1) return [anchor[0]];
  const s = mids.slice(1).map((m, i) => m - mids[i]);
  const S: number[] = [0];
  for (let i = 1; i < n; i++) S[i] = S[i - 1] + s[i - 1];
  // In y = x - S the spacing constraint is "y nondecreasing".
  const pav = isotonic(anchor.map((a, i) => a - S[i]), w);
  const lb = mids.map((m, i) => (i > 0 ? anchor[i - 1] + (m - first[i]) + gClear - S[i] : -Infinity));
  const ub = mids.map((m, i) => (i < n - 1 ? anchor[i + 1] - (last[i] - m) - gClear - S[i] : Infinity));
  const bounds: number[] = []; // 2i = lower bound of i, 2i+1 = upper bound of i
  for (let i = 0; i < n; i++) {
    if (lb[i] > -Infinity) bounds.push(2 * i);
    if (ub[i] < Infinity) bounds.push(2 * i + 1);
  }
  // Own-stem bounds (K2), never dropped: a group's own stem stands over its
  // own children's span or clear of the group, never over a child's spouse.
  const xl: number[] = new Array(n).fill(-Infinity);
  const xu: number[] = new Array(n).fill(Infinity);
  // With monotone (cumulative) bounds, clipping the free isotonic solution is optimal.
  const solve = (drop: Set<number>): number[] | null => {
    const L: number[] = [];
    const U: number[] = [];
    for (let i = 0; i < n; i++) L[i] = Math.max(i ? L[i - 1] : -Infinity, drop.has(2 * i) ? -Infinity : lb[i], xl[i]);
    for (let i = n - 1; i >= 0; i--) U[i] = Math.min(i < n - 1 ? U[i + 1] : Infinity, drop.has(2 * i + 1) ? Infinity : ub[i], xu[i]);
    for (let i = 0; i < n; i++) if (L[i] > U[i] + 1e-6) return null;
    return pav.map((v, i) => Math.min(U[i], Math.max(L[i], v)));
  };
  const sse = (y: number[]) => y.reduce((t, v, i) => t + w[i] * (v + S[i] - anchor[i]) ** 2, 0);
  // K2: the bounds are hard. Only when they cannot all hold (the stems
  // stand too close even after L9 widening) are the fewest dropped; among
  // those the least squares decides. (Round 1 also dropped a bound when
  // keeping it cost more than moving the groups two card widths: that let a
  // half-sibling stand under the other union's stem.)
  let dropped = 0;
  fitLeft = 0;
  const fit = (maxDrop = 3): number[] | null => {
    let best: number[] | null = null;
    let bestE = Infinity;
    const pick = (start: number, chosen: number[], k: number) => {
      if (chosen.length === k) {
        const y = solve(new Set(chosen));
        if (y) {
          const e = sse(y);
          if (e < bestE - 1e-6) {
            bestE = e;
            best = y;
          }
        }
        return;
      }
      for (let j = start; j < bounds.length; j++) pick(j + 1, [...chosen, bounds[j]], k);
    };
    let k = 0;
    for (; k <= Math.min(maxDrop, bounds.length) && !best; k++) pick(0, [], k);
    if (best) dropped = k - 1;
    return best;
  };
  let y = fit() ?? pav;
  const keep = dropped;
  const gaveUp = new Set<number>();
  for (let iter = 0; iter < 2 * n; iter++) {
    let changed = false;
    for (let i = 0; i < n && !changed; i++) {
      if (gaveUp.has(i)) continue;
      const Y = y[i] + S[i];
      const a = anchor[i];
      // Exits in y-space: [bound kind, value].
      let exits: [1 | -1, number][] = [];
      if (a > Y + (inLast[i] - mids[i]) + 0.5 && a < Y + (last[i] - mids[i]) + gClear - 0.5)
        exits = [[1, a - (last[i] - mids[i]) - gClear - S[i]], [-1, a - (inLast[i] - mids[i]) - S[i]]];
      else if (a < Y + (inFirst[i] - mids[i]) - 0.5 && a > Y + (first[i] - mids[i]) - gClear + 0.5)
        exits = [[-1, a - (first[i] - mids[i]) + gClear - S[i]], [1, a - (inFirst[i] - mids[i]) - S[i]]];
      if (!exits.length) continue;
      exits.sort((p, q) => Math.abs(p[1] - y[i]) - Math.abs(q[1] - y[i]));
      let ok = false;
      for (const [kind, v] of exits) {
        const [ol, ou] = [xl[i], xu[i]];
        if (kind > 0) xu[i] = Math.min(xu[i], v);
        else xl[i] = Math.max(xl[i], v);
        // Never at the price of another bound (an own-stem bound is the weakest).
        const y2 = fit(keep);
        if (y2) {
          y = y2;
          ok = true;
          break;
        }
        xl[i] = ol;
        xu[i] = ou;
      }
      if (!ok) gaveUp.add(i);
      changed = ok;
    }
    if (!changed) break;
  }
  fitLeft = gaveUp.size;
  return y.map((v, i) => v + S[i]);
}
/** Groups whose own stem could not be kept off a child's spouse in the last fitGroups call. */
let fitLeft = 0;

/** Weighted pool-adjacent-violators: the nondecreasing sequence nearest to `b`. */
function isotonic(b: number[], w: number[]): number[] {
  const val: number[] = [];
  const cnt: number[] = [];
  const wt: number[] = [];
  for (let i = 0; i < b.length; i++) {
    val.push(b[i]);
    cnt.push(1);
    wt.push(w[i]);
    while (val.length > 1 && val[val.length - 2] > val[val.length - 1]) {
      const v2 = val.pop()!;
      const c2 = cnt.pop()!;
      const w2 = wt.pop()!;
      const v1 = val.pop()!;
      const c1 = cnt.pop()!;
      const w1 = wt.pop()!;
      val.push((v1 * w1 + v2 * w2) / (w1 + w2));
      cnt.push(c1 + c2);
      wt.push(w1 + w2);
    }
  }
  const out: number[] = [];
  val.forEach((v, i) => {
    for (let k = 0; k < cnt[i]; k++) out.push(v);
  });
  return out;
}

/**
 * Who must stay open when the tree folds itself (rule H): the given people
 * (the anchor, the selected person, the person an add started from, anyone
 * created in this session), their spouses, all ancestors of those people,
 * and the spouses of all of those. A new spouse is kept with their partner
 * and the partner's whole line, so neither disappears behind a pill the
 * moment they are saved (B4). TreeView adds this set to `keep` before
 * choosing fold candidates.
 */
export function keepOpen(relationships: Relationship[], ids: Iterable<number>): Set<number> {
  const parents = new Map<number, number[]>();
  const spouses = new Map<number, number[]>();
  for (const r of relationships) {
    if (r.type === "parent_child") push(parents, r.person_b, r.person_a);
    else if (r.type === "spouse") {
      push(spouses, r.person_a, r.person_b);
      push(spouses, r.person_b, r.person_a);
    }
  }
  const keep = new Set<number>();
  const seeds = [...ids].filter((x) => x != null);
  const stack = [...seeds, ...seeds.flatMap((x) => spouses.get(x) ?? [])];
  while (stack.length) {
    const x = stack.pop()!;
    if (keep.has(x)) continue;
    keep.add(x);
    for (const p of parents.get(x) ?? []) stack.push(p);
  }
  for (const id of [...keep]) for (const s of spouses.get(id) ?? []) keep.add(s);
  return keep;
}

/**
 * How far to pan the camera after a relayout (rule H2, spec L41). With an
 * `anchor` present in both layouts (the person the edit started from, else
 * the centred person), the anchor's own shift: it stays exactly where it was
 * on screen. Without one, the shift shared by the most cards. `still` counts
 * the cards that move by exactly that shift, `of` the cards in both layouts.
 */
export function layoutShift(prev: TreeLayout, next: TreeLayout, anchor?: number | null): { dx: number; dy: number; still: number; of: number } {
  const before = new Map(prev.nodes.map((n) => [n.id, n]));
  const count = new Map<string, { dx: number; dy: number; n: number }>();
  let of = 0;
  let fixed: { dx: number; dy: number } | null = null;
  for (const n of next.nodes) {
    const o = before.get(n.id);
    if (!o) continue;
    of++;
    const dx = Math.round(n.x - o.x);
    const dy = Math.round(n.y - o.y);
    if (anchor != null && n.id === anchor) fixed = { dx, dy };
    const k = `${dx},${dy}`;
    const e = count.get(k) ?? count.set(k, { dx, dy, n: 0 }).get(k)!;
    e.n++;
  }
  if (fixed) return { dx: fixed.dx, dy: fixed.dy, still: count.get(`${fixed.dx},${fixed.dy}`)!.n, of };
  let best = { dx: 0, dy: 0, n: 0 };
  for (const e of count.values()) if (e.n > best.n || (e.n === best.n && Math.abs(e.dx) + Math.abs(e.dy) < Math.abs(best.dx) + Math.abs(best.dy))) best = e;
  return { dx: best.dx, dy: best.dy, still: best.n, of };
}

// --------------------------------------------------------------- pedigree

/** A dashed "not filled in yet" box where a parent is missing (pedigree). */
export interface Placeholder {
  key: string;
  /** The person whose parent this is. */
  childId: number;
  role: "father" | "mother";
  x: number;
  y: number;
}

/**
 * Leluhur (ancestors): a pedigree. The person stands at the bottom centre,
 * father on the left and mother on the right, each one's parents above
 * them, and so on up. Only direct ancestors are drawn; the pair is the
 * primary pair of the main tree (rule P). Secondary parents are omitted from
 * the drawing (DECISIONS §8.7, §11.3 #2); `extraParents` lists them for the
 * panel. A person met a second
 * time (cousin marriage) is drawn once; later meetings get a reference card
 * (`refs`). A missing parent above a known one becomes a placeholder, so
 * both sides stay balanced.
 */
export function computePedigreeLayout(
  people: Person[],
  relationships: Relationship[],
  focusId: number,
  options: LayoutOptions = {}
): TreeLayout {
  const GEO = useGeometry(options.geometry);
  const G = readGraph(people, relationships, options);
  const { byId } = G;
  const empty: TreeLayout = { nodes: [], couples: [], childLinks: [], families: [], width: 0, height: 0, placeholders: [], ghostCouples: [], geometry: GEO };
  if (!byId.has(focusId)) return empty;

  type Slot = { id: number | null; role: "father" | "mother" };
  // The pair drawn above a person.
  const shown = (id: number): number[] => G.primary.get(id) ?? [];
  const sides = (id: number): [Slot, Slot] | null => {
    const ps = shown(id);
    if (!ps.length) return null;
    let father: number | null = null;
    let mother: number | null = null;
    for (const p of ps) {
      const gnd = byId.get(p)!.gender;
      if (gnd === "male" && father == null) father = p;
      else if (gnd === "female" && mother == null) mother = p;
    }
    for (const p of ps) {
      if (p === father || p === mother) continue;
      if (father == null) father = p;
      else if (mother == null) mother = p;
    }
    return [
      { id: father, role: "father" },
      { id: mother, role: "mother" },
    ];
  };
  const depthMemo = new Map<number, number>();
  const depthOf = (id: number, guard: Set<number>): number => {
    const k = depthMemo.get(id);
    if (k !== undefined) return k;
    if (guard.has(id)) return 0;
    guard.add(id);
    const ps = shown(id);
    const d = ps.length ? 1 + Math.max(...ps.map((p) => depthOf(p, guard))) : 0;
    guard.delete(id);
    depthMemo.set(id, d);
    return d;
  };
  const maxDepth = Math.max(1, depthOf(focusId, new Set()));

  type Shape = Map<number, [number, number]>;
  type Sub = { key: string; pos: Map<string, number>; shape: Shape };
  type Box = { kind: "person" | "ref" | "missing"; id: number | null; ids?: number[]; child: number; role?: "father" | "mother"; depth: number };
  const boxes = new Map<string, Box>();
  type PFam = { child: string; childId: number; parents: [string, string] };
  const fams: PFam[] = [];
  const drawn = new Set<number>();
  let refN = 0;
  const leaf = (key: string, depth: number): Sub => ({ key, pos: new Map([[key, 0]]), shape: new Map([[depth, [-gW / 2, gW / 2]]]) });
  const sep = (left: Shape, right: Shape, gap: (d: number) => number) => {
    let s = -Infinity;
    for (const [d, [lo]] of right) {
      const l = left.get(d);
      if (l) s = Math.max(s, l[1] + gap(d) - lo);
    }
    return s;
  };
  const merge = (into: Sub, sub: Sub, dx: number) => {
    for (const [k, x] of sub.pos) into.pos.set(k, x + dx);
    for (const [d, [lo, hi]] of sub.shape) {
      const cur = into.shape.get(d);
      into.shape.set(d, cur ? [Math.min(cur[0], lo + dx), Math.max(cur[1], hi + dx)] : [lo + dx, hi + dx]);
    }
  };
  const build = (id: number | null, role: "father" | "mother", child: number, depth: number, expand: boolean): Sub => {
    if (id == null) {
      const key = `x${child}${role[0]}`;
      boxes.set(key, { kind: "missing", id: null, child, role, depth });
      return leaf(key, depth);
    }
    if (drawn.has(id)) {
      const key = `r${id}:${++refN}`;
      boxes.set(key, { kind: "ref", id, child, depth });
      return leaf(key, depth);
    }
    drawn.add(id);
    const key = `p${id}`;
    boxes.set(key, { kind: "person", id, child, depth });
    if (!expand || depth >= maxDepth) return leaf(key, depth);
    const pair = sides(id) ?? ([{ id: null, role: "father" }, { id: null, role: "mother" }] as [Slot, Slot]);
    if (pair[0].id != null && pair[1].id != null && drawn.has(pair[0].id) && drawn.has(pair[1].id)) {
      // Both parents already drawn (pedigree collapse): one couple reference
      // card "{a} & {b}" / "sudah tampil" right above (DECISIONS §11.3 #3, §12.1).
      const rk = `r${pair[0].id}&${pair[1].id}:${++refN}`;
      boxes.set(rk, { kind: "ref", id: pair[0].id, ids: [pair[0].id, pair[1].id], child: id, depth: depth + 1 });
      const out: Sub = { key, pos: new Map([[key, 0]]), shape: new Map([[depth, [-gW / 2, gW / 2]]]) };
      merge(out, leaf(rk, depth + 1), 0);
      fams.push({ child: key, childId: id, parents: [rk, rk] });
      return out;
    }
    const subs = pair.map((s) => build(s.id, s.role, id, depth + 1, true));
    const s1 = sep(subs[0].shape, subs[1].shape, (d) => (d === depth + 1 ? gCouple : gFamily));
    const right = s1 === -Infinity ? gW + gCouple : s1;
    const mid = right / 2;
    const out: Sub = { key, pos: new Map([[key, 0]]), shape: new Map([[depth, [-gW / 2, gW / 2]]]) };
    merge(out, subs[0], -mid);
    merge(out, subs[1], right - mid);
    fams.push({ child: key, childId: id, parents: [subs[0].key, subs[1].key] });
    return out;
  };
  const tree = build(focusId, "father", focusId, 0, true);

  const ROW = gH + gRow;
  let minX = Infinity;
  for (const x of tree.pos.values()) minX = Math.min(minX, x);
  minX -= gW / 2;
  const X = (key: string) => tree.pos.get(key)! - minX + gPad; // card centre
  const Yk = (key: string) => (maxDepth - boxes.get(key)!.depth) * ROW + gPad;
  const nodes: LayoutNode[] = [];
  const placeholders: Placeholder[] = [];
  const refs: PedigreeRef[] = [];
  for (const [key, b] of boxes) {
    if (b.kind === "person") nodes.push({ id: b.id!, person: byId.get(b.id!)!, x: X(key) - gW / 2, y: Yk(key), row: maxDepth - b.depth });
    else if (b.kind === "missing") placeholders.push({ key, childId: b.child, role: b.role!, x: X(key) - gW / 2, y: Yk(key) });
    else refs.push({ key, id: b.id!, ...(b.ids ? { ids: b.ids } : {}), childId: b.child, x: X(key) - gW / 2, y: Yk(key), w: gW, h: gH }); // §12.1: normal card size
  }
  const families: Family[] = [];
  const couples: CoupleLink[] = [];
  const childLinks: ChildLink[] = [];
  const ghostCouples: { x1: number; x2: number; y: number }[] = [];
  const refCouples: RefCouple[] = [];
  const unions: UnionLink[] = [];
  const realId = (key: string) => boxes.get(key)!.id;
  for (const f of fams) {
    const [k1, k2] = f.parents;
    const childX = X(f.child);
    const parentY = Yk(k1);
    const pairRef = k1 === k2; // a couple reference card
    const ids = pairRef ? boxes.get(k1)!.ids! : [realId(k1), realId(k2)].filter((x): x is number => x != null);
    const kind1 = boxes.get(k1)!.kind;
    const kind2 = boxes.get(k2)!.kind;
    const bothCards = kind1 === "person" && kind2 === "person";
    const married = ids.length === 2 && G.marriage.has(pairKey(ids[0], ids[1]));
    const x1 = X(k1) + gW / 2;
    const x2 = X(k2) - gW / 2;
    let stemY = parentY + gH / 2;
    if (pairRef) stemY = parentY + gH; // from the couple card's bottom
    else if (bothCards && married) couples.push({ a: ids[0], b: ids[1] });
    else if (bothCards) {
      unions.push({ a: ids[0], b: ids[1], x1, x2, y: parentY + gH / 2, route: { x1: X(k1), x2: X(k2), y: parentY + gH + UNION_STUB, top: parentY + gH } });
      stemY = parentY + gH + UNION_STUB;
    } else if (ids.length === 2) {
      // A card and a reference card: a solid line between them at card
      // mid-height (both are nodeH tall, §12.1; "=" for a marriage), never dashed.
      const y = parentY + gH / 2;
      refCouples.push({ a: ids[0], b: ids[1], x1, x2, y, married });
      stemY = y;
    } else ghostCouples.push({ x1, x2, y: parentY + gH / 2 });
    if (ids.length) childLinks.push({ child: f.childId, parents: ids });
    const missing = kind1 === "missing" && kind2 === "missing";
    families.push({
      key: `ped${f.childId}`,
      parents: ids,
      children: [f.childId],
      adopted: ids.some((p) => G.nonBio.has(`${p}>${f.childId}`)) ? [f.childId] : [],
      stemX: childX,
      stemY,
      barY: parentY + gH + gRow / 2,
      barLo: childX,
      barHi: childX,
      lane: 0,
      dashed: missing,
      union: missing ? undefined : ids.length === 2 && !married ? "unmarried" : ids.length === 2 ? "married" : "single",
    });
  }
  // Parents not drawn above a drawn person: data for the panel, per kind.
  const extraParents: ExtraParents[] = [];
  for (const n of nodes) {
    const rest = G.secondary.get(n.id) ?? [];
    if (!rest.length) continue;
    const upAdoptive = shown(n.id).some((p) => G.nonBio.has(`${p}>${n.id}`));
    const adoptive = rest.filter((p) => G.nonBio.has(`${p}>${n.id}`));
    const bio = rest.filter((p) => !G.nonBio.has(`${p}>${n.id}`));
    if (adoptive.length) extraParents.push({ child: n.id, parents: adoptive, adopted: true, kind: "adoptive" });
    if (bio.length) extraParents.push({ child: n.id, parents: bio, adopted: upAdoptive, kind: upAdoptive ? "birth" : "other" });
  }
  const all = [...nodes.map((n) => n.x), ...placeholders.map((p) => p.x), ...refs.map((r) => r.x)];
  const width = Math.max(...all) + gW + gPad;
  const height = maxDepth * ROW + gH + 2 * gPad;
  const rowY: number[] = [];
  for (let d = maxDepth; d >= 0; d--) rowY.push((maxDepth - d) * ROW + gPad);
  const out: TreeLayout = { nodes, couples, childLinks, families, width, height, placeholders, ghostCouples, rowY, geometry: GEO };
  if (extraParents.length) out.extraParents = extraParents;
  if (refs.length) out.refs = refs;
  if (unions.length) out.unions = unions;
  if (refCouples.length) out.refCouples = refCouples;
  return out;
}
