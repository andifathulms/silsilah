"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronsDownUp, ChevronsUpDown, Home, Keyboard, Maximize2, Minus, Plus, Lock, Users } from "lucide-react";
import {
  autoFold,
  defaultRoot,
  descendantSet,
  familyGraph,
  foldedFamilies,
  foldFamilies,
  foldGraph,
  hiddenFor,
  lineageSet,
  placeFoldPills,
  rootFor,
  splitStandIns,
  withStandIns,
  type FoldStem,
  type PillObstacle,
} from "@/lib/lineage";
import type { Coparent, Person, Relationship } from "@/lib/types";
import { layoutRanks } from "@/lib/ranks";
import { mediaUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { genderClass, initials, lifespan } from "@/lib/people";
import {
  computePedigreeLayout,
  computeTreeLayout,
  keepOpen,
  layoutShift,
  NODE_H,
  NODE_W,
  type LayoutNode,
  type TreeLayout,
} from "@/lib/tree-layout";

interface Props {
  people: Person[];
  relationships: Relationship[];
  /** Person to center the view on ("show me my branch"). */
  mainId?: number | null;
  /** Externally selected person (kept in sync with the detail panel). */
  selectedId?: number | null;
  onSelect?: (personId: number) => void;
  /** Double-click / Shift+Enter on a node (e.g. to open the full profile). */
  onOpen?: (personId: number) => void;
  /** Show on-canvas controls (focus, zoom, minimap). Off for print. */
  chrome?: boolean;
  /** Extra space reserved on the right for a docked panel (px). */
  insetRight?: number;
  /** Extra space reserved at the bottom for a bottom sheet (px). */
  insetBottom?: number;
  /** "+" handles on the selected person: add a parent, spouse or child. */
  onAddRelative?: (personId: number, kind: AddKind, side?: "father" | "mother") => void;
  /** Whether adding that relation would pass the plan's limits (shows a lock). */
  addLocked?: (personId: number, kind: AddKind) => boolean;
  /** localStorage key for the family line this viewer last looked at. */
  rootStorageKey?: string;
  /** The owner's pinned main line (founder id); otherwise the biggest line. */
  mainRootId?: number | null;
  /**
   * "share": the public read-only page. Adds generation labels, a ring on
   * the founding couple, a "back to the founders" control and a one-time
   * reveal, and labels living people whose dates are hidden.
   */
  variant?: "app" | "share";
  /** Members (Owner and Editor) see divorce and adoption marks; Viewers and
   * share links see a plain couple line and ordinary descent (DECISIONS
   * §10 #3). Default: the app with editing handles. */
  privateMarks?: boolean;
  coparents?: Coparent[];
}

export type AddKind = "parent" | "child" | "spouse";

interface Transform {
  x: number;
  y: number;
  k: number;
}

type FocusMode = "lineage" | "all" | "ancestors" | "descendants";
// Modes that follow the selected person (and re-frame when it changes).
const followsActive = (m: FocusMode) => m === "ancestors" || m === "descendants";

function readRoot(key?: string): number | null {
  if (!key) return null;
  try {
    const v = window.localStorage.getItem(key);
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}

/** The families this viewer folded or opened by hand, per tree; null until
 * they do (folding is automatic until then). */
function readFolds(key: string | null): Set<number> | null {
  if (!key || typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(key);
    return v ? new Set((JSON.parse(v) as number[]).filter(Number.isFinite)) : null;
  } catch {
    return null;
  }
}
function writeFolds(key: string | null, folds: Set<number>) {
  if (!key) return;
  try {
    window.localStorage.setItem(key, JSON.stringify([...folds]));
  } catch {
    /* per-viewer convenience only */
  }
}

const MIN_K = 0.15;
const MAX_K = 2.4;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Silsilah's own family-tree renderer — no third-party charting. Layout comes
 * from `computeTreeLayout`; this component draws the SVG links and HTML cards
 * and owns pan / zoom / select / recenter and keyboard navigation:
 *   ↑ parent · ↓ child · ← → neighbour in the same generation
 *   Enter select · Shift+Enter open profile · + / − zoom · 0 fit
 */
export default function TreeView({
  people,
  relationships,
  mainId,
  selectedId,
  onSelect,
  onOpen,
  chrome = true,
  insetRight = 0,
  insetBottom = 0,
  onAddRelative,
  addLocked,
  rootStorageKey,
  mainRootId,
  variant = "app",
  privateMarks,
  coparents,
}: Props) {
  const { t, locale } = useI18n();
  const isShare = variant === "share";
  const showMarks = privateMarks ?? (!isShare && onAddRelative != null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<number, HTMLDivElement>());
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [tf, setTf] = useState<Transform>({ x: 0, y: 0, k: 1 });
  const [animate, setAnimate] = useState(false);
  const [active, setActive] = useState<number | null>(selectedId ?? mainId ?? null);
  // Folded families. Until the viewer folds or opens one themselves, folding
  // is automatic (see autoFolded); after that their choice is kept per tree.
  const foldKey = rootStorageKey ? `${rootStorageKey}:folds` : null;
  const [manualFolds, setManualFolds] = useState<Set<number> | null>(() => readFolds(foldKey));
  const [hoverId, setHoverId] = useState<number | null>(null);
  // The family line being viewed (garis keturunan); "all" shows everyone.
  const [focusMode, setFocusMode] = useState<FocusMode>(chrome ? "lineage" : "all");
  const [lineageRoot, setLineageRoot] = useState<number | null>(() =>
    typeof window === "undefined" ? null : readRoot(rootStorageKey)
  );
  // Lines visited via a family badge, for "back".
  const [rootTrail, setRootTrail] = useState<number[]>([]);
  const [showKeys, setShowKeys] = useState(false);
  const pendingFocus = useRef<number | null>(null);

  // The usable viewport, excluding any docked panel / bottom sheet.
  const viewW = Math.max(0, size.w - insetRight);
  const viewH = Math.max(0, size.h - insetBottom);

  // Child/parent/spouse maps (from full data) for collapse logic + toggles.
  const { childrenOf, parentsOf, spousesOf } = useMemo(() => {
    const c = new Map<number, number[]>();
    const p = new Map<number, number[]>();
    const s = new Map<number, number[]>();
    for (const r of relationships) {
      if (r.type === "parent_child") {
        (c.get(r.person_a) ?? c.set(r.person_a, []).get(r.person_a)!).push(r.person_b);
        (p.get(r.person_b) ?? p.set(r.person_b, []).get(r.person_b)!).push(r.person_a);
      } else if (r.type === "spouse") {
        (s.get(r.person_a) ?? s.set(r.person_a, []).get(r.person_a)!).push(r.person_b);
        (s.get(r.person_b) ?? s.set(r.person_b, []).get(r.person_b)!).push(r.person_a);
      }
    }
    return { childrenOf: c, parentsOf: p, spousesOf: s };
  }, [relationships]);

  // Focus mode: restrict to a person's ancestors or descendants (+ spouses,
  // so couples still render). null = whole tree.
  const graph = useMemo(() => familyGraph(people, relationships), [people, relationships]);
  const ranks = useMemo(() => layoutRanks({ people, relationships, coparents }), [people, relationships, coparents]);
  const mainRoot = useMemo(
    () => (mainRootId != null && graph.byId.has(mainRootId) ? mainRootId : defaultRoot(graph)),
    [graph, mainRootId]
  );
  // When the owner pins a different main line, everyone starts from it again.
  const pinned = useRef(mainRootId);
  useEffect(() => {
    if (pinned.current === mainRootId) return;
    pinned.current = mainRootId;
    setRootTrail([]);
    setLineageRoot(null);
    try {
      if (rootStorageKey) window.localStorage.removeItem(rootStorageKey);
    } catch {
      /* per-viewer convenience only */
    }
  }, [mainRootId, rootStorageKey]);
  const root = lineageRoot != null && graph.byId.has(lineageRoot) ? lineageRoot : mainRoot;
  const lineage = useMemo(
    () => (focusMode === "lineage" && root != null ? lineageSet(graph, root) : null),
    [focusMode, root, graph]
  );
  const folded = useMemo(() => (lineage ? foldedFamilies(graph, lineage) : null), [graph, lineage]);

  function switchLine(next: number | null, { remember = true } = {}) {
    if (remember && root != null && next !== root) setRootTrail((tr) => [...tr, root]);
    setLineageRoot(next);
    try {
      if (rootStorageKey) {
        if (next == null || next === mainRoot) window.localStorage.removeItem(rootStorageKey);
        else window.localStorage.setItem(rootStorageKey, String(next));
      }
    } catch {
      /* per-viewer convenience only */
    }
  }

  // Picking someone outside the current line (search, a relative's chip)
  // switches to the line they belong to instead of showing an empty canvas.
  useEffect(() => {
    if (focusMode !== "lineage" || mainId == null || !lineage || lineage.has(mainId) || !graph.byId.has(mainId)) return;
    const r = rootFor(graph, mainId);
    if (r != null && r !== root) switchLine(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainId]);

  const focusSet = useMemo(() => {
    if (focusMode === "all" || focusMode === "lineage" || active == null) return null;
    // Keturunan takes partners as Garis keturunan does (DECISIONS §12.14):
    // spouses and the other parent each child is drawn under, so a co-parent
    // (a public view's Nadia) stays beside their partner.
    if (focusMode === "descendants") return descendantSet(graph, active);
    const set = new Set<number>([active]);
    const stack = [active];
    while (stack.length) {
      const x = stack.pop()!;
      for (const nx of parentsOf.get(x) ?? [])
        if (!set.has(nx)) {
          set.add(nx);
          stack.push(nx);
        }
    }
    for (const id of [...set])
      for (const s of spousesOf.get(id) ?? []) set.add(s);
    return set;
  }, [focusMode, active, graph, parentsOf, spousesOf]);

  // --- Automatic folding -------------------------------------------------
  // When the whole tree is much wider than the screen, families outside the
  // selected person's own line fold into a "N anak" pill: their ancestors,
  // them, their spouse and their children stay open.
  // Leluhur is a pedigree: father left, mother right, nothing folds.
  const pedigree = focusMode === "ancestors";
  const baseVisible = useMemo(() => {
    const show = (id: number) => (!focusSet || focusSet.has(id)) && (!lineage || lineage.has(id));
    return people.filter((p) => show(p.id)).map((p) => p.id);
  }, [people, focusSet, lineage]);
  // What folding reads (lib/lineage.ts foldGraph), built on the people in
  // view: an in-law whose own parents are outside the line has none here, so
  // they fold with their partner instead of floating up to the top row. Who
  // folds with whom: spouses, and the other parent each child is drawn under
  // (DECISIONS §12.12), so a co-parent family folds like a couple's.
  const view = useMemo(() => {
    const ids = new Set(baseVisible);
    return {
      people: people.filter((p) => ids.has(p.id)),
      relationships: relationships.filter((r) => ids.has(r.person_a) && ids.has(r.person_b)),
    };
  }, [baseVisible, people, relationships]);
  const fg = useMemo(() => foldGraph(familyGraph(view.people, view.relationships)), [view]);
  const partnersOf = fg.partners;
  // The view laid out with nothing folded: its width decides whether to fold,
  // and its families give the automatic folding its order.
  const openLayout = useMemo(() => computeTreeLayout(view.people, view.relationships, { ranks }), [view, ranks]);
  const baseWidth = openLayout.width;
  // Anchored on the person centred or searched for (not every click, which
  // would rearrange the tree under the pointer), else the line's founder.
  const anchor = mainId ?? root ?? null;
  // People created in this session (absent from the first load) never fold (L36).
  const firstIds = useRef<Set<number> | null>(null);
  if (firstIds.current == null && people.length) firstIds.current = new Set(people.map((p) => p.id));
  const freshIds = useMemo(() => people.filter((p) => firstIds.current && !firstIds.current.has(p.id)).map((p) => p.id), [people]);
  // The fold set is chosen once per tree, mode, anchor and screen class; an
  // add never re-folds (L36): later data changes only open what must stay open.
  const foldMemo = useRef<{ key: string; fold: Set<number> } | null>(null);
  const autoFolded = useMemo(() => {
    if (!chrome || !viewW || pedigree || baseWidth <= viewW * 1.5) return new Set<number>();
    // The anchor's line, the selected person (the page selects whoever was
    // just added) and everyone created in this session stay open, with their
    // spouses, all their ancestors and those people's spouses.
    const keep = keepOpen(relationships, [anchor, selectedId, ...freshIds].filter((x): x is number => x != null));
    const memoKey = `${people[0]?.tree ?? ""}|${focusMode}|${lineage ? "l" : "a"}|${anchor}|${viewW < 760 ? "phone" : "wide"}`;
    if (foldMemo.current?.key === memoKey) return new Set([...foldMemo.current.fold].filter((id) => !keep.has(id)));
    // Fold from the youngest families upward, a generation at a time, until it
    // fits; a generation that makes the drawn tree no narrower stays open, and
    // so does every family whose fold would not make it narrower (DECISIONS
    // §12.14: a fold earns its place). The founders and their children always
    // stay open. Candidates follow the engine's family order, never the order
    // people arrive in; widths are measured as drawn, with each folded
    // family's stand-in child (§12.13).
    const fold = autoFold(view.people, view.relationships, fg, openLayout, {
      keep,
      maxWidth: viewW * 1.5,
      layout: (pp, rr) => computeTreeLayout(pp, rr, { ranks }),
    });
    foldMemo.current = { key: memoKey, fold };
    return fold;
  }, [chrome, viewW, pedigree, baseWidth, anchor, selectedId, freshIds, focusMode, lineage, fg, view, openLayout, people, relationships, ranks]);
  const collapsed = manualFolds ?? autoFolded;
  const setCollapsed = (next: Set<number>) => {
    setManualFolds(next);
    writeFolds(foldKey, next);
  };

  // A fold belongs to a family and hides every descendant (DECISIONS
  // §12.12-§12.14; lib/lineage.ts hiddenFor): a person is hidden when a parent
  // they are drawn under is collapsed or hidden, whoever their other parent
  // is; the family's parents stay. A partner's family without the folded
  // person stays open (not a descendant); an in-law is hidden only when every
  // partner is hidden, and one who keeps a visible partner stays beside them
  // (the fold above holds the children they had with the hidden line). A
  // pending child (§8.7) is never folded or counted.
  const hidden = useMemo(() => (pedigree ? new Set<number>() : hiddenFor(collapsed, fg)), [pedigree, collapsed, fg]);
  // The folded families: each keeps a stand-in child in the layout, so its
  // parents stay where they were, joined (a pair of co-parents too).
  const foldFams = useMemo(() => {
    if (pedigree || hidden.size === 0) return [];
    const shown = new Set(baseVisible.filter((id) => !hidden.has(id)));
    return foldFamilies(collapsed, hidden, shown, fg);
  }, [pedigree, hidden, baseVisible, collapsed, fg]);

  // For each card heading a folded family, how many people fold under it.
  const hiddenCount = useMemo(() => {
    const counts = new Map<number, number>();
    for (const f of foldFams) for (const p of f.parents) counts.set(p, (counts.get(p) ?? 0) + f.folded);
    return counts;
  }, [foldFams]);

  const isFolded = (id: number) => collapsed.has(id) || hiddenCount.has(id);

  const { visiblePeople, visibleRels } = useMemo(() => {
    if (hidden.size === 0 && !focusSet && !lineage)
      return { visiblePeople: people, visibleRels: relationships };
    const show = (id: number) =>
      !hidden.has(id) && (!focusSet || focusSet.has(id)) && (!lineage || lineage.has(id));
    const vp = people.filter((p) => show(p.id));
    const vr = relationships.filter((r) => show(r.person_a) && show(r.person_b));
    return { visiblePeople: vp, visibleRels: vr };
  }, [people, relationships, hidden, focusSet, lineage]);

  // Folded families are laid out with their stand-in child, which is never
  // drawn: `stems` keeps where each folded family's stem starts.
  const { layout, stems } = useMemo(() => {
    if (pedigree && active != null)
      return { layout: computePedigreeLayout(visiblePeople, visibleRels, active), stems: new Map<string, FoldStem>() };
    const [pp, rr] = withStandIns(visiblePeople, visibleRels, foldFams);
    return splitStandIns(computeTreeLayout(pp, rr, { ranks }), foldFams);
  }, [pedigree, active, visiblePeople, visibleRels, foldFams, ranks]);
  // When the layout changes (an edit, a fold), pan so the active person (the
  // one the edit started from, or the centred one) stays exactly where it was
  // on screen (spec L41); without one, by the shift most cards share.
  const prevLayout = useRef<TreeLayout | null>(null);
  useEffect(() => {
    const prev = prevLayout.current;
    prevLayout.current = layout;
    if (!prev || pedigree) return;
    const s = layoutShift(prev, layout, active);
    if (s.still > 0 && (s.dx || s.dy)) setTf((v) => ({ ...v, x: v.x - s.dx * v.k, y: v.y - s.dy * v.k }));
  }, [layout, pedigree]);
  const nodeById = useMemo(() => {
    const m = new Map<number, LayoutNode>();
    layout.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [layout]);
  // Marriage numbers are shown from the side of the spouse married most often.
  const marriages = useMemo(() => {
    const n = new Map<number, number>();
    for (const c of layout.couples) for (const id of [c.a, c.b]) n.set(id, (n.get(id) ?? 0) + 1);
    return n;
  }, [layout]);
  // The order chip of each couple (by index in layout.couples): on the union's
  // stem, top 4 px below the bracket or the card row: "ke-n", a couple married
  // twice "ke-1 · rujuk 2010" (lead A10).
  const coupleChips = useMemo(
    () =>
      layout.couples.map((c) => {
        const a = nodeById.get(c.a);
        const b = nodeById.get(c.b);
        if (!a || !b) return null;
        const hub = Object.keys(c.marriageNo ?? {}).map(Number).sort((p, q) => (marriages.get(q) ?? 0) - (marriages.get(p) ?? 0))[0];
        const no = hub != null ? c.marriageNo![hub] : null;
        const words = [
          no != null ? t("tree.marriageNo", { n: no }) : null,
          c.rujuk !== undefined ? (c.rujuk ? t("tree.rujukYear", { year: c.rujuk.slice(0, 4) }) : t("tree.rujuk")) : null,
        ].filter(Boolean).join(" · ");
        if (!words) return null;
        const r = c.route;
        const mx = (Math.min(a.x, b.x) + NODE_W + Math.max(a.x, b.x)) / 2;
        return { words, w: words.length * 6 + 16, x: r ? r.x2 : mx, y: r ? r.y + 4 : a.y + NODE_H + 4 };
      }),
    [layout, nodeById, marriages, t]
  );

  // One "N anak" pill per folded family (DECISIONS §8.4, §12.13, §12.14), on
  // the family's own stem: top 12 px below the pair, the co-parent join or the
  // bracket (8 px below a "ke-n" chip). Where a pill would overlap another
  // pill or cover another family's line, the later family's pill (engine
  // order) moves down its own stem until it is clear (lib/lineage.ts
  // placeFoldPills). Sized as DECISIONS §8.4's pill (32 tall, 14/600 text and a
  // 16 px chevron). A tap opens the family.
  const foldPills = useMemo(() => {
    const chips: PillObstacle[] = coupleChips.flatMap((c) => (c ? [{ x1: c.x - c.w / 2, y1: c.y, x2: c.x + c.w / 2, y2: c.y + 18, pad: 8 }] : []));
    const label = (n: number) => t(n === 1 ? "tree.foldedKid" : "tree.foldedKids", { n });
    return placeFoldPills(layout, foldFams, stems, (f) => ({ w: Math.ceil(label(f.kids.length).length * 7.6 + 47), h: 32 }), chips);
  }, [layout, stems, foldFams, coupleChips, t]);

  // The founding couple of the line in view (ringed on the share page).
  const founders = useMemo(
    () => (isShare && root != null ? new Set([root, ...(spousesOf.get(root) ?? [])]) : null),
    [isShare, root, spousesOf]
  );

  // Generation rows: one per distinct y, labelled I, II, … with the decade
  // most of that row was born in (only dates the viewer can see).
  const genRows = useMemo(() => {
    if (!isShare) return [];
    const rows = new Map<number, number[]>();
    for (const n of layout.nodes) {
      const y = Math.round(n.y);
      const yr = n.person.birth_date ? Number(n.person.birth_date.slice(0, 4)) : NaN;
      if (!rows.has(y)) rows.set(y, []);
      if (!Number.isNaN(yr)) rows.get(y)!.push(yr);
    }
    return [...rows.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([y, years], i) => {
        years.sort((a, b) => a - b);
        const mid = years.length ? years[Math.floor(years.length / 2)] : null;
        return { y, n: i + 1, decade: mid != null ? Math.floor(mid / 10) * 10 : null };
      });
  }, [isShare, layout]);
  const rowOfY = useMemo(() => new Map(genRows.map((r) => [r.y, r.n - 1])), [genRows]);

  // One reveal when the share page first draws the tree.
  const [revealing, setRevealing] = useState(isShare);
  useEffect(() => {
    if (!revealing || layout.nodes.length === 0) return;
    const id = setTimeout(() => setRevealing(false), 1600);
    return () => clearTimeout(id);
  }, [revealing, layout.nodes.length]);

  // Links that a pending proposal would add are drawn dashed.
  const { pendingCouples, pendingChildren } = useMemo(() => {
    const couples = new Set<string>();
    const children = new Set<number>();
    for (const r of relationships) {
      if (!r._pending) continue;
      if (r.type === "spouse") couples.add(pairKey(r.person_a, r.person_b));
      else children.add(r.person_b);
    }
    return { pendingCouples: couples, pendingChildren: children };
  }, [relationships]);

  // On hover: the person + their immediate family (parents, spouses, children).
  const related = useMemo(() => {
    if (hoverId == null) return null;
    const s = new Set<number>([hoverId]);
    for (const x of parentsOf.get(hoverId) ?? []) s.add(x);
    for (const x of childrenOf.get(hoverId) ?? []) s.add(x);
    for (const x of spousesOf.get(hoverId) ?? []) s.add(x);
    return s;
  }, [hoverId, parentsOf, childrenOf, spousesOf]);

  function toggleCollapse(id: number) {
    const next = new Set(collapsed);
    // Opening a family folded through either partner (spouse or co-parent) opens it.
    const closedBy = [id, ...(partnersOf.get(id) ?? [])].filter((x) => next.has(x));
    if (closedBy.length) closedBy.forEach((x) => next.delete(x));
    else next.add(id);
    setCollapsed(next);
  }

  // Measure the container.
  useEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // The share page keeps a strip on the left for the generation labels.
  const padL = isShare ? 52 : 0;
  const fitK = useCallback(
    () => clamp(Math.min((viewW - padL) / layout.width, viewH / layout.height, 1), MIN_K, MAX_K),
    [viewW, viewH, layout, padL]
  );
  const fitAll = useCallback(
    (smooth = false) => {
      if (!viewW || !viewH || !layout.width) return;
      const k = fitK();
      setAnimate(smooth);
      setTf({
        x: padL + (viewW - padL - layout.width * k) / 2,
        // Near the top (under the view switcher), not floating mid-screen
        // above a band of empty canvas.
        y: Math.min(Math.max(24, (viewH - layout.height * k) / 2), chrome ? 112 : 48),
        k,
      });
    },
    [viewW, viewH, layout, padL, fitK]
  );

  // Share page opening view: the linked person up close; else the whole
  // tree if it stays readable; else the founders at a readable size.
  const frameShare = useCallback(() => {
    if (!viewW || !viewH || !layout.width) return;
    const target = mainId != null ? nodeById.get(mainId) : undefined;
    const fit = fitK();
    if (!target && fit >= 0.5) return fitAll(false);
    const k = target ? Math.max(fit, 0.8) : 0.62;
    const anchor = target ?? (root != null ? nodeById.get(root) : undefined) ?? layout.nodes[0];
    const spouse = !target && root != null ? (spousesOf.get(root) ?? []).map((id) => nodeById.get(id)).find(Boolean) : undefined;
    const cx = spouse ? (Math.min(anchor.x, spouse.x) + Math.max(anchor.x, spouse.x) + NODE_W) / 2 : anchor.x + NODE_W / 2;
    setAnimate(false);
    setTf({
      x: padL + (viewW - padL) / 2 - cx * k,
      y: target ? viewH / 2.3 - (anchor.y + NODE_H / 2) * k : 120 - anchor.y * k,
      k,
    });
  }, [viewW, viewH, layout, mainId, nodeById, fitK, fitAll, root, spousesOf, padL]);

  // App opening view: the whole tree if it stays readable (60%+); otherwise
  // the main line's founders at a readable size near the top, the rest a
  // drag away. The fit button still shows everything.
  const frameApp = useCallback(() => {
    if (!viewW || !viewH || !layout.width) return;
    if (fitK() >= 0.6) return fitAll(false);
    const k = 0.65;
    const anchor = (root != null ? nodeById.get(root) : undefined) ?? layout.nodes[0];
    if (!anchor) return fitAll(false);
    const spouse = (spousesOf.get(anchor.id) ?? []).map((id) => nodeById.get(id)).find((n) => n && Math.abs(n.y - anchor.y) < 1);
    const cx = spouse ? (Math.min(anchor.x, spouse.x) + Math.max(anchor.x, spouse.x) + NODE_W) / 2 : anchor.x + NODE_W / 2;
    setAnimate(false);
    setTf({ x: viewW / 2 - cx * k, y: (chrome ? 112 : 48) - anchor.y * k, k });
  }, [viewW, viewH, layout, fitK, fitAll, root, nodeById, spousesOf, chrome]);

  // Fit the whole tree when the underlying data (or first size) changes —
  // not on collapse, so folding a branch doesn't yank the whole view.
  useEffect(() => {
    if (isShare) frameShare();
    else frameApp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people, relationships, viewW, viewH]);

  function zoomBy(factor: number) {
    if (!viewW) return;
    const cx = viewW / 2;
    const cy = viewH / 2;
    setAnimate(true);
    setTf((cur) => {
      const k = clamp(cur.k * factor, MIN_K, MAX_K);
      const r = k / cur.k;
      return { x: cx - (cx - cur.x) * r, y: cy - (cy - cur.y) * r, k };
    });
  }

  const parentIds = useMemo(
    () => people.filter((p) => (childrenOf.get(p.id)?.length ?? 0) > 0).map((p) => p.id),
    [people, childrenOf]
  );

  // --- Minimap (overview + draggable viewport), shown for larger trees ---
  const MM_W = 168;
  const MM_H = 108;
  const mmScale = Math.min(
    MM_W / Math.max(layout.width, 1),
    MM_H / Math.max(layout.height, 1)
  );
  const showMinimap = chrome && layout.nodes.length > 10 && size.w > 640;
  function minimapPanTo(clientX: number, clientY: number, svg: Element) {
    const rect = svg.getBoundingClientRect();
    const wx = (clientX - rect.left) / mmScale; // world x under the cursor
    const wy = (clientY - rect.top) / mmScale;
    setAnimate(false);
    setTf((cur) => ({ x: viewW / 2 - wx * cur.k, y: viewH / 2 - wy * cur.k, k: cur.k }));
  }

  // Center on a specific person when asked (search / "center here").
  const centerOn = useCallback(
    (id: number, smooth = true) => {
      const n = nodeById.get(id);
      if (!n || !viewW) return;
      // Keep the current zoom (only nudge up if extremely zoomed out) so
      // focusing a person pans without a jarring jump.
      const k = clamp(Math.max(tf.k, 0.45), MIN_K, MAX_K);
      setAnimate(smooth);
      setTf({
        x: viewW / 2 - (n.x + NODE_W / 2) * k,
        y: viewH / 2.3 - (n.y + NODE_H / 2) * k,
        k,
      });
    },
    [nodeById, viewW, viewH, tf.k]
  );

  // Pan so a node is visible, without recentring if it's already on screen.
  const ensureVisible = useCallback(
    (id: number) => {
      const n = nodeById.get(id);
      if (!n || !viewW) return;
      const left = tf.x + n.x * tf.k;
      const top = tf.y + n.y * tf.k;
      const right = left + NODE_W * tf.k;
      const bottom = top + NODE_H * tf.k;
      const m = 32;
      if (left < m || top < m || right > viewW - m || bottom > viewH - m) centerOn(id, true);
    },
    [nodeById, viewW, viewH, tf, centerOn]
  );

  useEffect(() => {
    if (mainId != null) {
      setActive(mainId);
      centerOn(mainId, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainId]);

  // Follow external selection (panel links, search) without recentring twice.
  useEffect(() => {
    if (selectedId != null && selectedId !== active) setActive(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Re-fit when focus mode toggles, or (while focusing) when the anchor
  // person changes — the visible subtree size shifts, so re-frame it.
  useEffect(() => {
    fitAll(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMode, root]);
  useEffect(() => {
    if (followsActive(focusMode)) fitAll(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Move DOM focus after a keyboard step (node may have just re-rendered).
  useEffect(() => {
    const id = pendingFocus.current;
    if (id == null) return;
    pendingFocus.current = null;
    nodeRefs.current.get(id)?.focus({ preventScroll: true });
  });

  // --- Wheel zoom (around the cursor) ---
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      setAnimate(false);
      setTf((cur) => {
        // Trackpad pinch sends ctrlKey + small deltas: scale smoothly.
        const factor = e.ctrlKey ? Math.exp(-e.deltaY * 0.01) : e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const k = clamp(cur.k * factor, MIN_K, MAX_K);
        const ratio = k / cur.k;
        return { x: px - (px - cur.x) * ratio, y: py - (py - cur.y) * ratio, k };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // --- Drag to pan ---
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return;
    drag.current = { sx: e.clientX, sy: e.clientY, ox: tf.x, oy: tf.y, moved: false };
    setAnimate(false);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.sx;
    const dy = e.clientY - drag.current.sy;
    if (!drag.current.moved && Math.abs(dx) + Math.abs(dy) > 4) {
      drag.current.moved = true;
      // Capture only once it's a real pan, so plain clicks still reach nodes.
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    }
    if (drag.current.moved)
      setTf((cur) => ({ ...cur, x: drag.current!.ox + dx, y: drag.current!.oy + dy }));
  }
  function onPointerUp() {
    // Defer clearing so the click that ends a pan can see `moved`.
    const d = drag.current;
    setTimeout(() => {
      if (drag.current === d) drag.current = null;
    }, 0);
  }

  function select(id: number, { center = true, focus = false } = {}) {
    setActive(id);
    onSelect?.(id);
    if (focus) pendingFocus.current = id;
    if (!followsActive(focusMode)) {
      if (center) centerOn(id, true);
      else ensureVisible(id);
    }
  }

  /** Family badge: show the line this person was born into. */
  function showFamilyOf(id: number) {
    const r = rootFor(graph, id);
    if (r == null || r === root) {
      setFocusMode("all");
    } else {
      switchLine(r);
      setFocusMode("lineage");
    }
    setActive(id);
    onSelect?.(id);
    setTimeout(() => centerOn(id, true), 80);
  }

  /** Share page: back to the founding couple. */
  function goHome() {
    if (root == null) return fitAll(true);
    setActive(root);
    onSelect?.(root);
    centerOn(root, true);
  }

  function backLine() {
    const prev = rootTrail[rootTrail.length - 1];
    setRootTrail((tr) => tr.slice(0, -1));
    switchLine(prev ?? null, { remember: false });
  }

  function handleNodeClick(id: number) {
    if (drag.current?.moved) return; // was a pan, not a click
    select(id);
  }

  /** Reference card (DECISIONS §12.12): a tap or Enter does what a tap on the real card does. The normal select
   * handler moves the selection, the panel, the path and the keyboard focus to that person; then, in the same
   * frame, the camera centres their real card: one move (at once under reduced motion). In Leluhur and Keturunan
   * a new selection re-frames the view, which is then the one move. The reference card itself is never selected. */
  function handleRefClick(id: number) {
    if (drag.current?.moved) return; // was a pan, not a click
    const reframes = followsActive(focusMode) && id !== active;
    select(id, { center: false, focus: true });
    if (!reframes) centerOn(id, true);
  }

  // Spatial neighbours for ←/→: same generation row, nearest by x.
  function rowNeighbour(id: number, dir: 1 | -1): number | null {
    const n = nodeById.get(id);
    if (!n) return null;
    const row = layout.nodes
      .filter((m) => Math.abs(m.y - n.y) < 1)
      .sort((a, b) => a.x - b.x);
    const i = row.findIndex((m) => m.id === id);
    return row[i + dir]?.id ?? null;
  }
  function nearestVisible(ids: number[], from: number): number | null {
    const origin = nodeById.get(from);
    const vis = ids.map((i) => nodeById.get(i)).filter(Boolean) as LayoutNode[];
    if (!vis.length) return null;
    if (!origin) return vis[0].id;
    vis.sort((a, b) => Math.abs(a.x - origin.x) - Math.abs(b.x - origin.x));
    return vis[0].id;
  }

  function onNodeKeyDown(e: React.KeyboardEvent, id: number) {
    let next: number | null = null;
    switch (e.key) {
      case "ArrowUp":
        next = nearestVisible(parentsOf.get(id) ?? [], id);
        break;
      case "ArrowDown":
        next = nearestVisible(childrenOf.get(id) ?? [], id);
        break;
      case "ArrowLeft":
        next = rowNeighbour(id, -1);
        break;
      case "ArrowRight":
        next = rowNeighbour(id, 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (e.shiftKey) onOpen?.(id);
        else select(id);
        return;
      default:
        return;
    }
    e.preventDefault();
    if (next != null) select(next, { center: false, focus: true });
  }

  function onCanvasKeyDown(e: React.KeyboardEvent) {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomBy(1.25);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomBy(1 / 1.25);
    } else if (e.key === "0") {
      e.preventDefault();
      fitAll(true);
    } else if (e.key === "Escape" && showKeys) {
      setShowKeys(false);
    }
  }

  const empty = layout.nodes.length === 0;
  // The roving tab stop: the active node if visible, else the first node.
  const tabStop = active != null && nodeById.has(active) ? active : layout.nodes[0]?.id;
  const pathOf = (id: number | null) =>
    id == null
      ? null
      : new Set<number>([
          id,
          ...(parentsOf.get(id) ?? []),
          ...(childrenOf.get(id) ?? []),
          ...(spousesOf.get(id) ?? []),
        ]);
  const selPath = hoverId == null ? pathOf(active) : null;

  return (
    <div
      ref={wrapRef}
      className={`tree-canvas${empty ? " tree-empty" : ""}${isShare ? " share" : ""}`}
      role="group"
      aria-label={t("tree.canvasLabel")}
      onPointerDown={empty ? undefined : onPointerDown}
      onPointerMove={empty ? undefined : onPointerMove}
      onPointerUp={empty ? undefined : onPointerUp}
      onPointerCancel={empty ? undefined : onPointerUp}
      onKeyDown={onCanvasKeyDown}
    >
      {empty && <p className="muted">{t("tree.emptyPeople")}</p>}
      {!empty && (
        // One CSS-transformed "world" holds both the links SVG and the HTML
        // cards, so pan/zoom moves everything together (no foreignObject —
        // which fails to follow SVG transforms in some browsers).
        <div
          className={`tree-world${revealing ? " revealing" : ""}`}
          style={{
            transform: `translate(${tf.x}px, ${tf.y}px) scale(${tf.k})`,
            transformOrigin: "0 0",
            transition: animate ? "transform var(--dur-camera) var(--ease-standard)" : "none",
          }}
        >
          <svg
            className={`tree-links${related ? " has-hover" : ""}`}
            width={layout.width}
            height={layout.height}
            aria-hidden="true"
          >
            {layout.couples.map((c, i) => {
              const a = nodeById.get(c.a);
              const b = nodeById.get(c.b);
              if (!a || !b) return null;
              const y = a.y + NODE_H / 2;
              const x1 = Math.min(a.x, b.x) + NODE_W;
              const x2 = Math.max(a.x, b.x);
              const hi = c.a === hoverId || c.b === hoverId;
              const sel = !!selPath && (c.a === active || c.b === active);
              const pend = pendingCouples.has(pairKey(c.a, c.b));
              // Divorce is a members-only mark (DECISIONS §10 #3); death shows to all.
              const ended = c.ended === "death" || (c.ended === "divorce" && showMarks) ? c.ended : null;
              const cls = `link-couple${hi ? " hi" : ""}${sel ? " sel" : ""}${pend ? " pending" : ""}${ended ? ` ended-${ended}` : ""}`;
              // Not side by side (a hub's 3rd and later spouses): a bracket
              // UNDER the row, from the hub's spur to the spouse's bottom
              // centre (DECISIONS §11.4). Both drawn as "=": a 5 px line with a
              // 2 px canvas-coloured casing over it (.link-couple-casing).
              const r = c.route;
              const mx = (x1 + x2) / 2;
              const d = r ? `M ${r.x1} ${r.top} V ${r.y} H ${r.x2} V ${r.top}` : `M ${x1} ${y} H ${x2}`;
              // Chip on the union's stem (coupleChips).
              const chip = coupleChips[i];
              return (
                <g key={`c${i}`}>
                  <path className={cls} d={d} fill="none" />
                  <path className="link-couple-casing" d={d} fill="none" />
                  {ended === "divorce" && !r && (
                    <path className="link-divorce" d={`M ${mx - 5} ${y + 5} L ${mx - 1} ${y - 5} M ${mx + 1} ${y + 5} L ${mx + 5} ${y - 5}`} fill="none" />
                  )}
                  {chip && (
                    <g className="link-mno" transform={`translate(${chip.x} ${chip.y})`}>
                      <rect x={-chip.w / 2} y={0} width={chip.w} height={18} rx={6} />
                      <text textAnchor="middle" y={13}>{chip.words}</text>
                    </g>
                  )}
                </g>
              );
            })}
            {/* Co-parents, no marriage (V6): short stubs under both cards, joined; the stem leaves the middle. */}
            {layout.unions?.map((u, i) =>
              u.route ? <path key={`u${i}`} className="link-union" d={`M ${u.route.x1} ${u.route.top} V ${u.route.y} H ${u.route.x2} V ${u.route.top}`} fill="none" /> : null
            )}
            {/* Leluhur: a card and a reference card as a pair, solid ("=" when married). */}
            {layout.refCouples?.map((g, i) => (
              <g key={`rc${i}`}>
                <path className={g.married ? "link-couple" : "link-union"} d={`M ${g.x1} ${g.y} H ${g.x2}`} fill="none" />
                {g.married && <path className="link-couple-casing" d={`M ${g.x1} ${g.y} H ${g.x2}`} fill="none" />}
              </g>
            ))}
            {layout.ghostCouples?.map((g, i) => (
              <line key={`g${i}`} className="link-couple ghost" x1={g.x1} y1={g.y} x2={g.x2} y2={g.y} />
            ))}
            {layout.families.map((f) => {
              // One family = a stem from the parents, a bar over these
              // children only, and a drop to each child (tree-layout.ts).
              const members = [...f.parents, ...f.children];
              const famHi = hoverId != null && members.includes(hoverId);
              const famSel = !!selPath && active != null && members.includes(active);
              const row = isShare ? (rowOfY.get(Math.round(nodeById.get(f.children[0])?.y ?? -1)) ?? 0) : 0;
              const rowStyle = isShare ? ({ "--row": row } as React.CSSProperties) : undefined;
              const r = 8;
              const lo = f.barLo;
              const hi = f.barHi;
              // The bar is drawn between the outer drops' rounded corners; the
              // stem joins it straight down.
              const outer = (x: number) => (Math.abs(x - lo) < 0.5 && hi - lo > 2 * r ? -1 : Math.abs(x - hi) < 0.5 && hi - lo > 2 * r ? 1 : 0);
              const barStart = Math.abs(f.stemX - lo) < 0.5 ? lo : lo + r;
              const barEnd = Math.abs(f.stemX - hi) < 0.5 ? hi : hi - r;
              const stemD = `M ${f.stemX} ${f.stemY} V ${f.barY}`;
              const barD = hi - lo > 0.5 ? `M ${barStart} ${f.barY} H ${barEnd}` : "";
              const pend = f.children.some((c) => pendingChildren.has(c));
              const famCls = `link-parent${famHi ? " hi" : ""}${famSel ? " sel" : ""}${pend && f.children.every((c) => pendingChildren.has(c)) ? " pending" : ""}${f.dashed ? " ghost" : ""}`;
              return (
                <g key={`f${f.key}`}>
                  <path pathLength={isShare ? 1 : undefined} style={rowStyle} className={famCls} d={`${stemD} ${barD}`} fill="none" />
                  {f.refs?.map((q) => (
                    <path key={`r${q.id}`} className="link-parent" d={`M ${q.x} ${f.barY} V ${q.y}`} fill="none" />
                  ))}
                  {f.children.map((cid) => {
                    const child = nodeById.get(cid);
                    if (!child) return null;
                    const x = child.x + NODE_W / 2;
                    const cy = child.y;
                    const side = Math.abs(x - f.stemX) < 0.5 ? 0 : outer(x);
                    // Outer drops turn off the bar with a rounded corner.
                    const d =
                      side === 0
                        ? `M ${x} ${f.barY} V ${cy}`
                        : `M ${x - side * r} ${f.barY} Q ${x} ${f.barY} ${x} ${f.barY + r} V ${cy}`;
                    const hiDrop = hoverId != null && (hoverId === cid || f.parents.includes(hoverId));
                    // Adopted (V9, members only): a solid drop with an open ring at the bar.
                    const ring = showMarks && f.adopted.includes(cid);
                    const selDrop = !!selPath && active != null && (active === cid || f.parents.includes(active));
                    return (
                      <g key={`d${cid}`}>
                        <path
                          pathLength={isShare ? 1 : undefined}
                          style={rowStyle}
                          className={`link-parent${hiDrop || famHi ? " hi" : ""}${selDrop ? " sel" : ""}${pendingChildren.has(cid) ? " pending" : ""}`}
                          d={d}
                          fill="none"
                        />
                        {ring && <circle className="link-ring" cx={x} cy={f.barY + 6} r={5} />}
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {/* A folded family keeps its stem: from the parents' line to its "N anak" pill
                (placeFoldPills `path`: the stem, or where the stem has no clear place the
                family's own line to the stand-in's empty slot). */}
            {chrome &&
              foldPills.map((fp) =>
                fp.y > fp.stemY + 0.5 ? (
                  <path key={`fs${fp.key}`} className="link-parent" d={`M ${fp.path.map(([px, py]) => `${px} ${py}`).join(" L ")}`} fill="none" />
                ) : null
              )}
          </svg>

          {layout.nodes.map((n) => (
            <div
              key={n.id}
              className="tree-node-slot"
              style={{
                left: n.x,
                top: n.y,
                width: NODE_W,
                ...(isShare ? ({ "--row": rowOfY.get(Math.round(n.y)) ?? 0 } as React.CSSProperties) : {}),
              }}
              onMouseEnter={() => !drag.current && setHoverId(n.id)}
              onMouseLeave={() => setHoverId((h) => (h === n.id ? null : h))}
              onDoubleClick={() => onOpen?.(n.id)}
            >
              <TreeCard
                node={n}
                refCb={(el) => {
                  if (el) nodeRefs.current.set(n.id, el);
                  else nodeRefs.current.delete(n.id);
                }}
                tabbable={n.id === tabStop}
                selected={n.id === active}
                dimmed={related != null && !related.has(n.id)}
                sublabel={sublabel(n.person, t, isShare)}
                founder={!!founders?.has(n.id)}
                hasChildren={chrome && !pedigree && (childrenOf.get(n.id)?.length ?? 0) > 0}
                collapsed={isFolded(n.id)}
                hiddenCount={hiddenCount.get(n.id) ?? 0}
                familyCount={chrome ? folded?.counts.get(n.id) ?? 0 : 0}
                onShowFamily={() => showFamilyOf(n.id)}
                familyLabel={t("lineage.showFamily", { name: n.person.name })}
                onClick={() => handleNodeClick(n.id)}
                onKeyDown={(e) => onNodeKeyDown(e, n.id)}
                onToggleCollapse={() => toggleCollapse(n.id)}
                expandLabel={t("tree.expand")}
                collapseLabel={t("tree.collapse")}
              />
              {chrome && onAddRelative && n.id === active && n.id > 0 && (
                <AddHandles
                  locked={(k) => !!addLocked?.(n.id, k)}
                  onAdd={(k) => onAddRelative(n.id, k)}
                  label={(k) => t(`kind.${k}`)}
                  lockedNote={t("tree.lockedPlan")}
                  belowFold={isFolded(n.id)}
                />
              )}
            </div>
          ))}
          {layout.refs?.map((q) => {
            // Reference card (DECISIONS §12.1): a full-size card (q.w x q.h is the card size of the
            // layout), outline only, no gender glyph, no state slot. Line 1 the stored name, or
            // "{a} & {b}" for a Leluhur couple (2-line clamp); line 2 arrow-up-right + "sudah tampil".
            // A tap or Enter selects that person (q.id) and centres their real card (handleRefClick, §12.12);
            // this card never shows the selected state.
            // Two name lines + "sudah tampil" need the 76 px card (FULL, COMPACT); a shorter card (today's
            // 64 px GEOMETRY_LEGACY) keeps the name to one line, so no line is cut through the middle.
            const name = (q.ids ?? [q.id]).map((id) => people.find((x) => x.id === id)?.name ?? "").join(" & ");
            return (
              <button
                key={q.key}
                type="button"
                className="tree-node-slot tree-ref"
                style={{ left: q.x, top: q.y, width: q.w, height: q.h }}
                onClick={() => handleRefClick(q.id)}
                aria-label={t("tree.sameAsAria", { name })}
                title={name}
              >
                <b style={q.h < 76 ? { WebkitLineClamp: 1 } : undefined}>{name}</b>
                <span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                  {t("tree.sameAs")}
                </span>
              </button>
            );
          })}
          {/* Secondary parents (layout.extraParents, secondaryFamilies): nothing on
              the canvas (DECISIONS §8.3, §11.3 #2); the panel names them. */}
          {showMarks &&
            layout.families.flatMap((f) =>
              f.adopted.map((cid) => {
                const n = nodeById.get(cid);
                return n ? (
                  <span key={`ang${f.key}-${cid}`} className="tree-chip static" style={{ left: n.x + NODE_W / 2 + 34, top: f.barY + 12 }}>
                    {t("tree.adopted")}
                  </span>
                ) : null;
              })
            )}
          {layout.placeholders?.map((ph) => {
            const label = t(ph.role === "father" ? "tree.fatherMissing" : "tree.motherMissing");
            const locked = !!addLocked?.(ph.childId, "parent");
            return (
              <div key={ph.key} className="tree-node-slot tree-ghost" style={{ left: ph.x, top: ph.y, width: NODE_W, height: NODE_H }}>
                <span className="tree-ghost-label">{label}</span>
                {chrome && onAddRelative && (
                  <button
                    type="button"
                    className={`tree-ghost-add${locked ? " locked" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddRelative(ph.childId, "parent", ph.role);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                    aria-label={`${label} · ${locked ? t("tree.lockedPlan") : t("tree.fillIn")}`}
                    title={locked ? t("tree.lockedPlan") : undefined}
                  >
                    {locked ? <Lock size={12} strokeWidth={2.5} /> : <Plus size={13} strokeWidth={2.5} />} {t("tree.fillIn")}
                  </button>
                )}
              </div>
            );
          })}
          {chrome &&
            foldPills.map((fp) => (
              <button
                key={`fold${fp.key}`}
                type="button"
                className="tree-fold"
                style={{ left: fp.x, top: fp.y }}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleCollapse(fp.id);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                title={t("tree.foldedTitle", { n: fp.descendants })}
                aria-label={t("tree.foldedTitle", { n: fp.descendants })}
              >
                {t(fp.children === 1 ? "tree.foldedKid" : "tree.foldedKids", { n: fp.children })} <ChevronDown size={12} strokeWidth={2.5} />
              </button>
            ))}
        </div>
      )}

      {isShare && !empty &&
        // Only while rows are far enough apart on screen to label clearly.
        (genRows.length < 2 || (genRows[1].y - genRows[0].y) * tf.k >= 40) &&
        genRows.map((r) => {
          const top = tf.y + (r.y + NODE_H / 2) * tf.k;
          // Keep clear of the mode switch (top-left) and the minimap (bottom-left).
          const bottomGuard = showMinimap ? 150 : 24;
          if (top < 104 || top > viewH - bottomGuard) return null;
          return (
            <div key={r.y} className="tree-gen" style={{ top }} aria-hidden="true">
              <b>{toRoman(r.n)}</b>
              {r.decade != null && <span className="num">{locale === "id" ? `${r.decade}-an` : `${r.decade}s`}</span>}
            </div>
          );
        })}

      {chrome && !empty && (
        <div
          className="tree-float tree-focus"
          role="radiogroup"
          aria-label={t("tree.focus")}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {(["lineage", "all", "ancestors", "descendants"] as FocusMode[]).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={focusMode === m}
              className={focusMode === m ? "active" : ""}
              disabled={followsActive(m) && active == null}
              onClick={() => setFocusMode(m)}
            >
              {m === "lineage"
                ? t("lineage.mode")
                : m === "all"
                  ? t("tree.everyone")
                  : m === "ancestors"
                    ? t("tree.ancestors")
                    : t("tree.descendants")}
            </button>
          ))}
        </div>
      )}

      {chrome && !empty && focusMode === "lineage" && root != null && (
        <div className="tree-float tree-line" onPointerDown={(e) => e.stopPropagation()}>
          {rootTrail.length > 0 && (
            <button type="button" className="tree-line-back" onClick={backLine}>
              ← {t("lineage.back", { name: graph.byId.get(rootTrail[rootTrail.length - 1])?.name ?? "" })}
            </button>
          )}
          <span className="tree-line-name">{t("lineage.of", { name: graph.byId.get(root)?.name ?? "" })}</span>
          {(folded?.unconnected ?? 0) > 0 && (
            <button type="button" className="tree-line-more" onClick={() => setFocusMode("all")}>
              {t("lineage.unconnected", { n: folded!.unconnected })}
            </button>
          )}
        </div>
      )}

      {chrome && !empty && (
        <div
          className="tree-float tree-controls"
          style={{ right: 14 + insetRight, bottom: 14 + insetBottom }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {parentIds.length > 0 && !pedigree && (
            <button
              className="tree-ctrl"
              onClick={() => (collapsed.size ? setCollapsed(new Set()) : setCollapsed(new Set(parentIds)))}
              title={collapsed.size ? t("tree.expandAll") : t("tree.collapseAll")}
              aria-label={collapsed.size ? t("tree.expandAll") : t("tree.collapseAll")}
            >
              {collapsed.size ? <ChevronsUpDown size={16} /> : <ChevronsDownUp size={16} />}
            </button>
          )}
          <span className="tree-ctrl-sep" />
          <button className="tree-ctrl" onClick={() => zoomBy(1 / 1.25)} title={`${t("tree.zoomOut")} (−)`} aria-label={t("tree.zoomOut")}>
            <Minus size={16} />
          </button>
          <span className="tree-zoom num" aria-live="polite">{Math.round(tf.k * 100)}%</span>
          <button className="tree-ctrl" onClick={() => zoomBy(1.25)} title={`${t("tree.zoomIn")} (+)`} aria-label={t("tree.zoomIn")}>
            <Plus size={16} />
          </button>
          <button className="tree-ctrl" onClick={() => fitAll(true)} title={`${t("tree.fit")} (0)`} aria-label={t("tree.fit")}>
            <Maximize2 size={15} />
          </button>
          {isShare && root != null && (
            <button className="tree-ctrl" onClick={goHome} title={t("spub.home")} aria-label={t("spub.home")}>
              <Home size={15} />
            </button>
          )}
          <span className="tree-ctrl-sep hide-sm" />
          <button
            className={`tree-ctrl hide-sm ${showKeys ? "on" : ""}`}
            onClick={() => setShowKeys((s) => !s)}
            title={t("tree.shortcuts")}
            aria-label={t("tree.shortcuts")}
            aria-expanded={showKeys}
          >
            <Keyboard size={16} />
          </button>
          {showKeys && (
            <div className="tree-keys" role="note">
              <div className="label">{t("tree.shortcuts")}</div>
              <dl>
                <dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>{t("keys.parentChild")}</dd>
                <dt><kbd>←</kbd><kbd>→</kbd></dt><dd>{t("keys.sameGen")}</dd>
                <dt><kbd>Enter</kbd></dt><dd>{t("keys.select")}</dd>
                <dt><kbd>⇧</kbd><kbd>Enter</kbd></dt><dd>{t("keys.open")}</dd>
                <dt><kbd>+</kbd><kbd>−</kbd><kbd>0</kbd></dt><dd>{t("keys.zoom")}</dd>
                <dt><kbd>⌘</kbd><kbd>K</kbd></dt><dd>{t("keys.search")}</dd>
              </dl>
              <p className="muted text-xs mb-0">{t("tree.hint")}</p>
            </div>
          )}
        </div>
      )}

      {showMinimap && (
        <div
          className="tree-float tree-minimap"
          style={{ bottom: 14 + insetBottom }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-hidden="true"
        >
          <svg
            width={layout.width * mmScale}
            height={layout.height * mmScale}
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
              minimapPanTo(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (e.buttons) minimapPanTo(e.clientX, e.clientY, e.currentTarget);
            }}
          >
            {layout.nodes.map((n) => (
              <rect
                key={n.id}
                className={`mm-node ${genderClass(n.person.gender)} ${n.id === active ? "on" : ""}`}
                x={n.x * mmScale}
                y={n.y * mmScale}
                width={NODE_W * mmScale}
                height={NODE_H * mmScale}
                rx={1.5}
              />
            ))}
            <rect
              className="mm-view"
              x={(-tf.x / tf.k) * mmScale}
              y={(-tf.y / tf.k) * mmScale}
              width={(viewW / tf.k) * mmScale}
              height={(viewH / tf.k) * mmScale}
              rx={2}
            />
          </svg>
        </div>
      )}
    </div>
  );
}

/** The three "+" handles around the selected card. Locked handles stay
 * visible (with a lock) so the limit is explained where it's met. */
/** "+ Orang tua · + Pasangan · + Anak": one row under the selected card,
 * so it never covers a neighbouring card. A locked one says why. */
function AddHandles({
  locked,
  onAdd,
  label,
  lockedNote,
  belowFold = false,
}: {
  locked: (k: AddKind) => boolean;
  onAdd: (k: AddKind) => void;
  label: (k: AddKind) => string;
  lockedNote: string;
  /** This family is folded: sit under its "N anak" pill. */
  belowFold?: boolean;
}) {
  return (
    <div className={`tree-adds${belowFold ? " below-fold" : ""}`} onPointerDown={(e) => e.stopPropagation()}>
      {(["parent", "spouse", "child"] as AddKind[]).map((k) => {
        const isLocked = locked(k);
        return (
          <button
            key={k}
            type="button"
            className={`tree-add tree-add-${k}${isLocked ? " locked" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onAdd(k);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            aria-label={isLocked ? `${label(k)} · ${lockedNote}` : `+ ${label(k)}`}
            title={isLocked ? `${label(k)} · ${lockedNote}` : `+ ${label(k)}`}
          >
            {isLocked ? <Lock size={11} strokeWidth={2.5} /> : <Plus size={13} strokeWidth={2.75} />}
            <span className="tree-add-label">{label(k)}</span>
            {isLocked && <span className="tree-add-why">· {lockedNote}</span>}
          </button>
        );
      })}
    </div>
  );
}

function pairKey(a: number, b: number) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function TreeCard({
  node,
  refCb,
  tabbable,
  selected,
  dimmed,
  sublabel,
  hasChildren,
  collapsed,
  hiddenCount,
  onClick,
  onKeyDown,
  onToggleCollapse,
  expandLabel,
  collapseLabel,
  familyCount = 0,
  onShowFamily,
  familyLabel,
  founder = false,
}: {
  node: LayoutNode;
  refCb: (el: HTMLDivElement | null) => void;
  tabbable: boolean;
  selected: boolean;
  dimmed: boolean;
  sublabel: string;
  hasChildren: boolean;
  collapsed: boolean;
  hiddenCount: number;
  onClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onToggleCollapse: () => void;
  expandLabel: string;
  collapseLabel: string;
  /** Relatives folded away behind this person (married-in families). */
  familyCount?: number;
  onShowFamily?: () => void;
  familyLabel?: string;
  /** Share page: one of the founding couple. */
  founder?: boolean;
}) {
  const p = node.person;
  const photo = mediaUrl(p.photo);
  const g = genderClass(p.gender);
  const cls = [
    "tree-node",
    g,
    p.is_living ? "" : "deceased",
    selected ? "selected" : "",
    dimmed ? "dimmed" : "",
    photo ? "has-photo" : "",
    p._pending ? "pending" : "",
    founder ? "founder" : "",
  ]
    .filter(Boolean)
    .join(" ");
  // Offer the toggle only when this node actually has a foldable subtree
  // (children now, or hidden descendants while collapsed).
  // Folded families show a "N anak" pill under the couple instead.
  const showToggle = hasChildren && !collapsed;
  void hiddenCount;
  return (
    <div
      ref={refCb}
      className={cls}
      onClick={onClick}
      onKeyDown={onKeyDown}
      role="button"
      tabIndex={tabbable ? 0 : -1}
      aria-pressed={selected}
      aria-label={[p.name, sublabel].filter(Boolean).join(", ")}
      title={p.name}
    >
      <div className={`tree-node-avatar avatar ${g}`}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" draggable={false} />
        ) : (
          <span aria-hidden>{initials(p.name)}</span>
        )}
      </div>
      <div className="tree-node-body">
        <div className="tree-node-name">{p.name}</div>
        {sublabel && <div className="tree-node-sub">{sublabel}</div>}
      </div>
      {familyCount > 0 && onShowFamily && (
        <button
          type="button"
          className="tree-node-family"
          title={`${familyLabel} (${familyCount})`}
          aria-label={`${familyLabel} (${familyCount})`}
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation();
            onShowFamily();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <Users size={11} strokeWidth={2.5} /> +{familyCount}
        </button>
      )}
      {!!p._pending_edits && (
        <span className="tree-node-pending" aria-hidden>{p._pending_edits}</span>
      )}
      {showToggle && (
        <button
          className="tree-node-toggle"
          title={collapsed ? `${expandLabel} (${hiddenCount})` : collapseLabel}
          aria-label={collapsed ? `${expandLabel} (${hiddenCount})` : collapseLabel}
          aria-expanded={!collapsed}
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse();
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {collapsed ? `+${hiddenCount}` : <Minus size={12} strokeWidth={2.5} />}
        </button>
      )}
    </div>
  );
}

/** Compact node sublabel: "1965 –", "1940 – 2015", "Mbah Uti · ± 1943 – 2020". */
function sublabel(
  p: Person,
  t: (k: string, v?: Record<string, string | number>) => string,
  share = false
): string {
  if (p._pending) return t("proposals.pendingNode");
  // On a share link a living person's dates are hidden; say so plainly.
  const span = lifespan(p) || (share && p.is_living ? t("spub.living") : "");
  // The name the family uses goes first on the card: "Mbah Uti · ± 1943 – 2020".
  // Deceased people are told apart by the card's colour, not a symbol or
  // a religious phrase.
  if (p.nickname) return span ? `${p.nickname} · ${span}` : p.nickname;
  return span;
}

function toRoman(n: number): string {
  const map: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, r] of map) while (n >= v) { out += r; n -= v; }
  return out;
}
