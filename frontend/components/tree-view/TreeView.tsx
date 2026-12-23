"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import GenerationRail, { railRows } from "@/components/tree-view/GenerationRail";
import OverviewLayer, { type OverviewLabel } from "@/components/tree-view/OverviewLayer";
import FoldPill from "@/components/tree-view/FoldPill";
import TreeCard from "@/components/tree-view/TreeCard";
import TreeLines from "@/components/tree-view/TreeLines";
import TreeScene, { CULL_FROM, growOf, sceneData, type SceneData, type TreeSceneProps } from "@/components/tree-view/TreeScene";
import {
  centreCam,
  DRAG_PX,
  fitCam,
  isFar,
  K_BACA,
  K_MIN,
  levelFor,
  MARGIN,
  minimalPan,
  openingCam,
  TreeCamera,
  ZOOM_STEP,
  zoomAbout,
  camTransform,
  type Box,
  type Cam,
  type Level,
} from "@/components/tree-view/camera";
import { useFeedback } from "@/components/ui/Feedback";
import { useBreakpoint } from "@/lib/breakpoints";
import { canvasMeasure, tableMeasure, YEARS_LETTER_SPACING, type Measure } from "@/lib/card-fit";
import { useI18n } from "@/lib/i18n";
import { DUR, firstRevealThisSession, prefersReducedMotion, STAGGER_ITEM, STAGGER_ITEM_MAX, STAGGER_ROW, STAGGER_ROW_MAX } from "@/lib/motion";
import {
  autoFold,
  userFoldsAfter,
  defaultRoot,
  descendantSet,
  drawnParents,
  familyGraph,
  foldFamilies,
  foldGraph,
  hiddenFor,
  lineageSet,
  rootFor,
  splitStandIns,
  withStandIns,
  type FamilyGraph,
  type FoldStem,
} from "@/lib/lineage";
import type { Ghosts } from "@/lib/proposals";
import { layoutRanks } from "@/lib/ranks";
import {
  computePedigreeLayout,
  computeTreeLayout,
  GEOMETRY_COMPACT,
  GEOMETRY_FULL,
  keepOpen,
  layoutShift,
  type TreeLayout,
} from "@/lib/tree-layout";
import { jalurIds, type DrawItem, type LineSegment, type PillSpec } from "@/lib/tree-lines";
import { treeWords, wordFill } from "@/lib/tree-words";
import { fullName } from "@/lib/people";
import { MQ } from "@/lib/breakpoints";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { Coparent, Person, Relationship } from "@/lib/types";

declare global {
  interface Window {
    __silsilahQa?: { treeCommits: number };
  }
}

export type TreeViewMode = "lineage" | "all" | "ancestors" | "descendants";

export interface TreeCameraHandle {
  /** 400 ms (§7.4); k to 1 when k < 0.9. */
  centerOn(personId: number, opts?: { animate?: boolean }): void;
  /** "Lihat semua" (§8.6, the 0.2 floor and its toast). */
  fitAll(): void;
  /** Zoom buttons, 240 ms. */
  zoomBy(step: 1 | -1): void;
  /** Folds or opens that person's families (03: "Ciutkan anak", F). */
  toggleFold(personId: number): void;
  isFolded(personId: number): boolean;
  readonly k: number;
}

export interface TreeViewProps {
  people: Person[];
  relationships: Relationship[];
  /** Redacted payloads (§11.13). */
  coparents?: Coparent[];
  variant: "app" | "share";
  /** Divorce, adoption and asuh marks: Pemilik and Kontributor only. */
  privateMarks: boolean;
  view: TreeViewMode;
  /** Line root (lineage) or start person (ancestors, descendants). */
  lineRootId?: number | null;
  /** Tree.main_root. */
  mainRootId?: number | null;
  /** View root: locate-fixed and the Jalur origin (§11.5). */
  centredId?: number | null;
  selectedId?: number | null;
  /** A reference-card tap selects that person and centres the real card (§12.12). */
  onSelect?: (id: number | null) => void;
  /** Shift+Enter, mouse double-click: full profile (a touch double-tap zooms in, §8.6). */
  onOpen?: (id: number) => void;
  /** Share "Anda" tab. */
  youId?: number | null;
  /** Share: relation words for redacted living cards ("Sepupu Anda"). */
  relationWords?: Map<number, string>;
  /** lib/proposals.ts buildGhosts(). */
  ghosts?: Ghosts;
  showArchived?: boolean;
  /** Safe viewport, CSS px. */
  insets?: { top: number; right: number; bottom: number; left: number };
  /** "silsilah_line_{treeId}"; folds at `${storageKey}:folds`. */
  storageKey?: string;
  cameraRef?: React.Ref<TreeCameraHandle>;
  /** Gesture end only, never per frame. */
  onCamera?: (k: number, level: "baca" | "ikhtisar") => void;
  /** Panel data: extraParents, hidden families. */
  onLayout?: (layout: TreeLayout) => void;
  /** Forces the preset; default by width. */
  preset?: "full" | "compact";
  /** The opening frame's k; QA only, default 1. */
  openK?: number;
  /** aria-label, "Pohon keluarga {tree}". */
  label: string;
}

/** Fold safety (spec-editor §3.4 (c)): a person whose data changed stays open for 10 minutes. Not a motion value. */
const EDIT_KEEP_MS = 600000;

function readStored(key: string | undefined): string | null {
  if (!key || typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStored(key: string | undefined, value: string | null) {
  if (!key) return;
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* per-viewer convenience only */
  }
}
function readFolds(key: string | undefined): Set<number> | null {
  const v = readStored(key ? `${key}:folds` : undefined);
  if (!v) return null;
  try {
    const ids = JSON.parse(v) as unknown;
    return Array.isArray(ids) ? new Set(ids.filter((x): x is number => typeof x === "number" && Number.isFinite(x))) : null;
  } catch {
    return null;
  }
}

const EMPTY_STEMS = new Map<string, FoldStem>();
/** React state follows the camera this long after the last pointer, wheel or key event (spec-editor §3.2). */
const GESTURE_END_MS = 120;
/** A second touch tap this soon and this near zooms in one step (DECISIONS §8.6). */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 24;
/** The fling's velocity is read over the last 80 ms of a pan (spec-editor §3.6). */
const FLING_WINDOW_MS = 80;
/** Keyboard pan steps (spec-editor §3.6). */
const KEY_PAN = 80;
const KEY_PAN_FAR = 320;
const CAMERA_KEY = "silsilah_camera";
/** A "Disetujui" chip shows this long (DECISIONS §7.4 "Ghost approved"). Not a motion value: the chip's life. */
const APPROVED_MS = 4000;

/** The clones of one relayout (Task 18), drawn for as long as they fade: old lines, leaving cards, closing pills, at their
 * old world places moved by the camera's jump (`shift`), so they stay where they were on screen. */
interface Exiting {
  id: number;
  shift: { x: number; y: number };
  lines: DrawItem[];
  approvedLines: DrawItem[];
  cards: SceneData["cards"];
  pills: PillSpec[];
  nodeW: number;
  nodeH: number;
  locale: TreeSceneProps["locale"];
}
/** A segment's place, for comparing two layouts: its id (a folded family's stem keeps its id when it opens) and its
 * points. */
const segId = (s: LineSegment) => s.id.replace(/^stem:fold:/, "stem:");
const segPts = (s: LineSegment): number[] => (s.points ? s.points.flat() : [s.x1 ?? 0, s.y1 ?? 0, s.x2 ?? 0, s.y2 ?? 0]);

type SavedCams = Record<string, { x: number; y: number; k: number; p: number | null }>;
function readCams(): SavedCams {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(CAMERA_KEY) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as SavedCams) : {};
  } catch {
    return {};
  }
}

/** Ikhtisar's overlay in world px (TreeView builds it per render; the camera host places it per frame). */
interface OverviewData {
  /** In the order of `pills`: the stem's x, where it starts (the parents' bracket or the bottom of their bars), the pill's width. */
  pills: { x: number; base: number; w: number }[];
  chips: { x: number; y: number; w: number; centre: boolean }[];
  /** Every bar, [left, top, right, bottom]. */
  bars: number[][];
  /** The chosen labels' bar centres and widths, in the order rendered. */
  labels: { bx: number; by: number; w: number }[];
}
const PILL_H = 32;
/** `--bar-h`: an overview bar's height, world px. */
const BAR_H = 28;
const CHIP_H = 24;
const LABEL_H = 24;
/** At most this many overview labels (DECISIONS §8.6). */
const MAX_LABELS = 40;
const near = (a: number[], b: number[], m: number) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;

/** The overlay's places on screen at camera `c` (Task 15): each pill 12 px under its base, moved down its own stem 1 px
 * at a time until it is 4 px clear of the pills placed before it (§12.14), and left out, with its stem, where it would
 * then overlap a bar; the chips at their world places, never scaled. */
function placeOverview(d: OverviewData, c: Cam) {
  const { k } = c;
  const bars = d.bars.map(([l, t, r, b]) => [l * k + c.x, t * k + c.y, r * k + c.x, b * k + c.y]);
  const placed: number[][] = [];
  const pills = d.pills.map((p) => {
    const cx = p.x * k + c.x;
    const base = p.base * k + c.y;
    const box = (top: number) => [cx - p.w / 2, top, cx + p.w / 2, top + PILL_H];
    let top = base + 12;
    for (let guard = 0; guard < 4000 && placed.some((q) => near(box(top), q, 4)); guard++) top += 1;
    const shown = !bars.some((q) => near(box(top), q, 0));
    if (shown) placed.push(box(top));
    return { cx, base, top, w: p.w, shown };
  });
  const chips = d.chips.map((ch) => {
    const left = ch.x * k + c.x - (ch.centre ? ch.w / 2 : 0);
    const top = ch.y * k + c.y;
    return [left, top, left + ch.w, top + CHIP_H];
  });
  return { pills, pillBoxes: placed, chips };
}

/**
 * The tree on a page (CONTRACTS §5.3; DECISIONS §8, §11.5, §11.6, §12.12-§12.17): the data flow from the props to one
 * `TreeScene`, the four views, folding (lib/lineage.ts's fold model with spec-editor §3.4's fold safety), presets and
 * ranks.
 */
export default function TreeView(props: TreeViewProps) {
  const {
    people, relationships, coparents, variant, privateMarks, view, lineRootId, mainRootId, centredId, selectedId,
    youId, relationWords, ghosts, showArchived, insets, storageKey, onLayout, label, onSelect, onOpen, onCamera, openK,
  } = props;
  const { locale } = useI18n();
  const words = treeWords(locale);
  const descId = useId();
  const canvasRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const ovData = useRef<OverviewData | null>(null);
  // Kept as "w x h" text: a queued update that React replays from an older state then yields an equal value, never a
  // new object, so a replay cannot start a relayout (and with it a loop of relayout motions).
  const [sizeText, setSizeText] = useState("");
  const size = useMemo(() => {
    if (!sizeText) return null;
    const [w, h] = sizeText.split("x").map(Number);
    return { w, h };
  }, [sizeText]);
  // The first level comes from the opening k (Task 15).
  const firstLevel: Level = (openK ?? 1) < K_BACA ? "ikhtisar" : "baca";
  const [level, setLevel] = useState<Level>(firstLevel);
  const levelRef = useRef<Level>(firstLevel);
  // The level being left: drawn under the new one for DUR.state, fading out (§7.4); none under reduced motion.
  const [leaving, setLeaving] = useState<Level | null>(null);
  const shownLevel = useRef(firstLevel);
  useLayoutEffect(() => {
    if (shownLevel.current === level) return;
    const old = shownLevel.current;
    shownLevel.current = level;
    if (prefersReducedMotion()) return setLeaving(null);
    setLeaving(old);
    const id = setTimeout(() => setLeaving(null), DUR.state);
    return () => clearTimeout(id);
  }, [level]);
  const [, setK] = useState(1);
  const [announce, setAnnounce] = useState("");
  const { toast } = useFeedback();
  const coarse = useMediaQuery(MQ.coarse);
  // The generation rail (§8.8): 36 px below 1024, 64 from 1024 (`--rail-w`); the safe viewport starts right of it.
  const wideRail = useMediaQuery(MQ.desktop);
  const railW = wideRail ? 64 : 36;
  const margin = coarse ? MARGIN.coarse : MARGIN.fine;

  // 1. The data, with the pending ghosts; archived people only on request.
  const all = useMemo(() => {
    const list = [...people, ...(ghosts?.people ?? [])];
    return showArchived ? list : list.filter((p) => !p.is_archived);
  }, [people, ghosts, showArchived]);
  const rels = useMemo(() => {
    const ids = new Set(all.map((p) => p.id));
    return [...relationships, ...(ghosts?.relationships ?? [])].filter((r) => ids.has(r.person_a) && ids.has(r.person_b));
  }, [all, relationships, ghosts]);
  const graph = useMemo(() => familyGraph(all, rels), [all, rels]);
  const ranks = useMemo(() => layoutRanks({ people: all, relationships: rels, coparents }), [all, rels, coparents]);
  const treeKey = storageKey?.replace(/^silsilah_line_/, "") ?? "anon";
  const byIdMap = graph.byId;

  // 2. The preset: COMPACT on a phone, FULL from 760 (§8.1); a breakpoint change re-lays out.
  const bp = useBreakpoint();
  const preset: "full" | "compact" = props.preset ?? (bp === "phone" ? "compact" : "full");
  const geometry = preset === "compact" ? GEOMETRY_COMPACT : GEOMETRY_FULL;

  // 3. The main line's root.
  const mainRoot = useMemo(
    () => (mainRootId != null && graph.byId.has(mainRootId) ? mainRootId : defaultRoot(graph)),
    [graph, mainRootId]
  );

  // 4. The view root.
  const [remembered, setRemembered] = useState<number | null>(() => {
    const v = readStored(storageKey);
    return v != null && Number.isFinite(Number(v)) ? Number(v) : null;
  });
  const pinned = useRef(mainRootId);
  useEffect(() => {
    if (pinned.current === mainRootId) return;
    pinned.current = mainRootId;
    setRemembered(null);
    writeStored(storageKey, null);
  }, [mainRootId, storageKey]);
  const lineRoot = [lineRootId, remembered, mainRoot].find((x) => x != null && graph.byId.has(x)) ?? null;
  const root = view === "lineage" ? lineRoot : null;
  const startPerson = [lineRootId, selectedId, centredId, youId, mainRoot].find((x) => x != null && graph.byId.has(x)) ?? null;
  const start = view === "ancestors" || view === "descendants" ? startPerson : null;
  // Someone outside the line (search, a relative's row) switches to the line they belong to, as today.
  const target = centredId ?? selectedId ?? null;
  useEffect(() => {
    if (view !== "lineage" || target == null || lineRoot == null || !graph.byId.has(target)) return;
    if (lineageSet(graph, lineRoot).has(target)) return;
    const r = rootFor(graph, target);
    if (r == null || r === lineRoot) return;
    setRemembered(r);
    writeStored(storageKey, r === mainRoot ? null : String(r));
  }, [view, target, lineRoot, graph, mainRoot, storageKey]);

  // 5. The people of the view.
  const base = useMemo(() => {
    if (view === "lineage") return root != null ? lineageSet(graph, root) : new Set<number>();
    if (view === "all") return new Set(graph.byId.keys());
    if (start == null) return new Set<number>();
    if (view === "descendants") return descendantSet(graph, start);
    // Leluhur: every ancestor reached through drawn parents (rule P, §12.13) and the spouses of all of them.
    const set = new Set<number>([start]);
    const stack = [start];
    while (stack.length) {
      const x = stack.pop()!;
      for (const q of drawnParents(graph, x))
        if (!set.has(q)) {
          set.add(q);
          stack.push(q);
        }
    }
    for (const id of [...set]) for (const s of graph.spouses.get(id) ?? []) set.add(s);
    return set;
  }, [view, root, start, graph]);

  // 6. Folding (none in Leluhur), with lib/lineage.ts's fold model.
  const pedigree = view === "ancestors";
  const viewPeople = useMemo(() => all.filter((p) => base.has(p.id)), [all, base]);
  const viewRels = useMemo(() => rels.filter((r) => base.has(r.person_a) && base.has(r.person_b)), [rels, base]);
  const fg = useMemo(() => foldGraph(familyGraph(viewPeople, viewRels)), [viewPeople, viewRels]);
  const partners = fg.partners;

  // Fold safety: people created in this tab, and people whose data changed in the last 10 minutes.
  const firstIds = useRef<Set<number> | null>(null);
  if (firstIds.current == null && people.length) firstIds.current = new Set(people.map((p) => p.id));
  const editedAt = useRef(new Map<number, number>());
  const signatures = useRef<Map<number, string> | null>(null);
  const editedIds = useMemo(() => {
    const relsOf = new Map<number, string[]>();
    for (const r of relationships)
      for (const id of [r.person_a, r.person_b]) {
        const list = relsOf.get(id) ?? [];
        list.push(JSON.stringify(r));
        relsOf.set(id, list);
      }
    const next = new Map<number, string>();
    for (const p of people) next.set(p.id, JSON.stringify(p) + JSON.stringify((relsOf.get(p.id) ?? []).sort()));
    const prev = signatures.current;
    const now = Date.now();
    if (prev) for (const [id, sig] of next) if (prev.has(id) && prev.get(id) !== sig) editedAt.current.set(id, now);
    signatures.current = next;
    return [...editedAt.current].filter(([, t]) => now - t < EDIT_KEEP_MS).map(([id]) => id);
  }, [people, relationships]);
  const freshIds = useMemo(
    () => (firstIds.current ? people.filter((p) => !firstIds.current!.has(p.id)).map((p) => p.id) : []),
    [people]
  );
  const safeIds = useMemo(() => {
    const ids: number[] = [...freshIds, ...editedIds];
    if (centredId != null) ids.push(centredId);
    if (selectedId != null) ids.push(selectedId, ...(fg.drawn.get(selectedId) ?? []), ...(partners.get(selectedId) ?? []));
    return ids;
  }, [freshIds, editedIds, centredId, selectedId, fg, partners]);
  // The selected person's children are protected from automatic folding only: a fold on the selected person is the
  // viewer's way to hide them (owner ruling 23 Dec 2026).
  const selectedKids = useMemo(
    () => (selectedId != null ? (graph.children.get(selectedId) ?? []).filter((c) => base.has(c)) : []),
    [selectedId, graph, base]
  );
  const anchor = centredId ?? (view === "lineage" ? root : view === "all" ? mainRoot : start);
  const keep = useMemo(
    () => keepOpen(rels, [anchor, ...safeIds].filter((x): x is number => x != null)),
    [rels, anchor, safeIds]
  );
  const autoKeep = useMemo(
    () => (selectedKids.length ? keepOpen(rels, [anchor, ...safeIds, ...selectedKids].filter((x): x is number => x != null)) : keep),
    [rels, keep, anchor, safeIds, selectedKids]
  );

  // Folds made by hand (automatic folding is off from then on), per tree.
  const [manualFolds, setManualFolds] = useState<Set<number> | null>(() => readFolds(storageKey));
  const saveFolds = useCallback(
    (next: Set<number>) => {
      setManualFolds(next);
      writeStored(storageKey ? `${storageKey}:folds` : undefined, JSON.stringify([...next]));
    },
    [storageKey]
  );

  const openLayout = useMemo(
    () => computeTreeLayout(viewPeople, viewRels, { geometry, ranks }),
    [viewPeople, viewRels, geometry, ranks]
  );
  const layoutFn = useCallback(
    (pp: Person[], rr: Relationship[]) => computeTreeLayout(pp, rr, { geometry, ranks }),
    [geometry, ranks]
  );
  const safeW = size ? size.w - (insets?.left ?? 0) - railW - (insets?.right ?? 0) : 0;
  const maxWidth = 1.5 * safeW;
  const autoKey = `${treeKey}|${view}|${root ?? start}|${preset}`;
  const [tapped, setTapped] = useState<{ key: string; fold: Set<number> } | null>(null);
  const autoMemo = useRef<{ key: string; fold: Set<number> } | null>(null);
  const autoFolds = useMemo(() => {
    if (manualFolds || pedigree || !size) return new Set<number>();
    const without = (fold: Set<number>) => new Set([...fold].filter((id) => !autoKeep.has(id)));
    if (tapped?.key === autoKey) return without(tapped.fold);
    if (autoMemo.current?.key === autoKey) return without(autoMemo.current.fold);
    const fold = autoFold(viewPeople, viewRels, fg, openLayout, { keep: autoKeep, maxWidth, layout: layoutFn });
    autoMemo.current = { key: autoKey, fold };
    return fold;
  }, [manualFolds, pedigree, size, tapped, autoKey, autoKeep, viewPeople, viewRels, fg, openLayout, maxWidth, layoutFn]);

  const collapsed = manualFolds ?? autoFolds;
  const hidden = useMemo(
    () => (pedigree ? new Set<number>() : hiddenFor(collapsed, fg, manualFolds ? keep : autoKeep)),
    [pedigree, collapsed, fg, manualFolds, keep, autoKeep]
  );
  const shown = useMemo(() => new Set([...base].filter((id) => !hidden.has(id))), [base, hidden]);
  const shownPeople = useMemo(() => all.filter((p) => shown.has(p.id)), [all, shown]);
  const shownRels = useMemo(() => rels.filter((r) => shown.has(r.person_a) && shown.has(r.person_b)), [rels, shown]);

  // A fold the viewer made is kept, even on the selected or centred person; it opens only when someone it hides
  // becomes protected (spec-editor §3.4, `userFoldsAfter`).
  const wasSafe = useRef<Set<number>>(new Set());
  useEffect(() => {
    const before = wasSafe.current;
    wasSafe.current = new Set(safeIds);
    if (!manualFolds) return;
    const next = userFoldsAfter(manualFolds, fg, safeIds, before);
    if (next !== manualFolds) saveFolds(next);
  }, [manualFolds, safeIds, fg, saveFolds]);

  const toggleFold = useCallback(
    (id: number) => {
      const closedBy = [id, ...(partners.get(id) ?? [])].filter((x) => collapsed.has(x));
      if (manualFolds) {
        const next = new Set(manualFolds);
        if (closedBy.length) closedBy.forEach((x) => next.delete(x));
        else next.add(id);
        saveFolds(next);
      } else if (closedBy.length) {
        // The viewer opens an automatic fold (§12.15): only the people it hid can fold again; automatic folding stays on.
        setTapped({
          key: autoKey,
          fold: autoFold(viewPeople, viewRels, fg, openLayout, {
            keep: autoKeep, maxWidth, layout: layoutFn, folded: collapsed, opened: closedBy,
          }),
        });
      } else {
        saveFolds(new Set([...collapsed, id]));
      }
    },
    [partners, collapsed, manualFolds, saveFolds, autoKey, viewPeople, viewRels, fg, openLayout, autoKeep, maxWidth, layoutFn]
  );
  const isFolded = useCallback(
    (id: number) => collapsed.has(id) || (partners.get(id) ?? []).some((p) => collapsed.has(p)),
    [collapsed, partners]
  );

  const families = useMemo(
    () => (pedigree ? [] : foldFamilies(collapsed, hidden, shown, fg)),
    [pedigree, collapsed, hidden, shown, fg]
  );

  // 7. The layout as drawn (without stand-ins).
  const { layout, stems } = useMemo(() => {
    if (pedigree) {
      const L = start != null && shown.has(start)
        ? computePedigreeLayout(shownPeople, shownRels, start, { geometry })
        : computeTreeLayout([], [], { geometry });
      return { layout: L, stems: EMPTY_STEMS };
    }
    const [lp, lr] = withStandIns(shownPeople, shownRels, families);
    return splitStandIns(computeTreeLayout(lp, lr, { geometry, ranks }), families);
  }, [pedigree, start, shown, shownPeople, shownRels, families, geometry, ranks]);
  useEffect(() => {
    onLayout?.(layout);
  }, [layout, onLayout]);
  const folds = useMemo(() => ({ families, stems }), [families, stems]);

  // The rail's rows (Task 16): each person's generation in the whole tree, from one extra layout per data change.
  const absRow = useMemo(() => {
    const whole = computeTreeLayout(all, rels, { geometry, ranks });
    return new Map(whole.nodes.map((n) => [n.id, n.row ?? 0]));
  }, [all, rels, geometry, ranks]);
  const railRowsNow = useMemo(
    () => railRows(layout, absRow, all, words, new Set((ghosts?.people ?? []).map((p) => p.id))),
    [layout, absRow, all, words, ghosts]
  );

  // 8. The Jalur (§11.5).
  const pathIds = useMemo(
    () => jalurIds(shownRels, centredId ?? null, selectedId ?? null, shownPeople),
    [shownRels, centredId, selectedId, shownPeople]
  );

  // The one Tab stop: the selected card if shown, else the centred one, else the first card in reading order.
  const tabStopId = useMemo(() => {
    const ids = new Set(layout.nodes.map((n) => n.id));
    if (selectedId != null && ids.has(selectedId)) return selectedId;
    if (centredId != null && ids.has(centredId)) return centredId;
    const first = [...layout.nodes].sort((a, b) => a.y - b.y || a.x - b.x)[0];
    return first?.id ?? null;
  }, [layout, selectedId, centredId]);

  // 9. The canvas: the scene renders after the first size measurement, so the server and the first client render agree.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const read = () => setSizeText(`${el.clientWidth}x${el.clientHeight}`);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    // The share tree's first reveal (§7.4, §11.11), decided once, before the first drawn frame.
    revealOnce.current ??= variant === "share" && !prefersReducedMotion() && firstRevealThisSession(window.location.pathname);
    setReveal(revealOnce.current);
    read();
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const measureRef = useRef<Measure | null>(null);
  if (size && !measureRef.current) measureRef.current = canvasMeasure();
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setFontsReady(true));
    return () => {
      live = false;
    };
  }, []);

  // ---- Task 18: the relayout motion (DECISIONS §7.4). The first reveal plays once, then the scene drops its classes.
  const revealOnce = useRef<boolean | null>(null);
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    if (!reveal) return;
    const id = setTimeout(() => setReveal(false), STAGGER_ROW * (STAGGER_ROW_MAX - 1) + DUR.enter * 1.5);
    return () => clearTimeout(id);
  }, [reveal]);
  const [approvedIds, setApprovedIds] = useState<number[]>([]);
  const [exiting, setExiting] = useState<Exiting | null>(null);
  const sceneProps = useMemo<TreeSceneProps>(
    () => ({
      layout, people: byIdMap, relationships: shownRels, preset, locale, privateMarks, level, leaving, selectedId, centredId,
      youId, pathIds, ghosts, relationWords, measure: measureRef.current ?? undefined, folds, tabStopId,
      approvedIds: approvedIds.length ? approvedIds : undefined,
    }),
    // fontsReady: the measured widths change once the fonts are in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layout, byIdMap, shownRels, preset, locale, privateMarks, level, leaving, selectedId, centredId, youId, pathIds, ghosts,
      relationWords, folds, tabStopId, approvedIds, size != null, fontsReady]
  );
  // The scene's derived data, once per layout, selection, folds, level and measure (Task 19).
  const data = useMemo(() => sceneData(sceneProps), [sceneProps]);

  // ---- Task 12: the camera (spec-editor §3, DECISIONS §8.6, §11.6). Pan and zoom write the DOM; React state changes
  // only at gesture end, on a level change, on selection and on data.
  const safe: Box = {
    x: (insets?.left ?? 0) + railW,
    y: insets?.top ?? 0,
    w: (size?.w ?? 0) - (insets?.left ?? 0) - railW - (insets?.right ?? 0),
    h: (size?.h ?? 0) - (insets?.top ?? 0) - (insets?.bottom ?? 0),
  };
  const big = layout.nodes.length > CULL_FROM;
  const live = useRef({ selectedId, onCamera, storageKey, treeKey, safeH: safe.h, big, size });
  live.current = { selectedId, onCamera, storageKey, treeKey, safeH: safe.h, big, size };
  // Culling (Task 19, spec-editor §3.2): the viewport grown by one viewport on every side, in world px; set when the
  // opening frame is set, at gesture end and at a level switch, never per frame. Null (nothing culled) on small trees.
  const [cull, setCull] = useState<Box | null>(null);
  const updateCull = useCallback((c: Cam) => {
    const { big: on, size: sz } = live.current;
    if (!on || !sz) return setCull((prev) => (prev == null ? prev : null));
    const w = sz.w / c.k;
    const h = sz.h / c.k;
    const next = { x: -c.x / c.k - w, y: -c.y / c.k - h, w: 3 * w, h: 3 * h };
    setCull((prev) => (prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next));
  }, []);
  const gestureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chooseLabels = useRef<() => void>(() => {});
  const cameraBox = useRef<TreeCamera | null>(null);
  const apply = useCallback((c: Cam) => {
    const w = worldRef.current;
    if (!w) return;
    w.style.transform = camTransform(c);
    w.style.setProperty("--inv-k", String(1 / c.k));
    // The rail moves with the tree's y only (Task 16).
    const rail = railRef.current;
    if (rail)
      for (const row of rail.querySelectorAll<HTMLElement>(".rail-row"))
        row.style.transform = `translateY(${Number(row.dataset.y) * c.k + c.y}px) translateY(-50%)`;
    // Ikhtisar's overlay: transforms only, no React (Task 15).
    const ov = overlayRef.current;
    const d = ovData.current;
    if (ov && d) {
      const at = placeOverview(d, c);
      const stems = ov.querySelectorAll<HTMLElement>(".ov-stem");
      const hits = ov.querySelectorAll<HTMLElement>(".fold-hit");
      at.pills.forEach((p, i) => {
        const stem = stems[i];
        const hit = hits[i];
        if (!stem || !hit) return;
        const show = p.shown ? "" : "none";
        stem.style.display = show;
        hit.style.display = show;
        stem.style.transform = `translate(${p.cx}px, ${p.base}px) scaleY(${Math.max(0, p.top - p.base)})`;
        const hw = Math.max(48, p.w);
        hit.style.transform = `translate(${p.cx - hw / 2}px, ${p.top - (48 - PILL_H) / 2}px)`;
      });
      const chips = ov.querySelectorAll<HTMLElement>(".line-chip");
      at.chips.forEach((b, i) => {
        if (chips[i]) chips[i].style.transform = `translate(${b[0]}px, ${b[1]}px)`;
      });
      const labels = ov.querySelectorAll<HTMLElement>(".ov-label");
      d.labels.forEach((l, i) => {
        if (labels[i]) labels[i].style.transform = `translate(${l.bx * c.k + c.x - l.w / 2}px, ${l.by * c.k + c.y - LABEL_H / 2}px)`;
      });
    }
    const lv = levelFor(c.k, levelRef.current);
    if (lv !== levelRef.current) {
      levelRef.current = lv;
      setLevel(lv); // the only per-frame state change: a level switch
      updateCull(c);
    }
  }, []);
  const scheduleGestureEnd = useCallback((c: Cam) => {
    if (gestureTimer.current) clearTimeout(gestureTimer.current);
    gestureTimer.current = setTimeout(() => {
      gestureTimer.current = null;
      const { selectedId: p, onCamera: report, storageKey: key, treeKey: tk } = live.current;
      setK(c.k);
      updateCull(c);
      chooseLabels.current();
      report?.(c.k, levelRef.current);
      if (!key) return;
      try {
        window.sessionStorage.setItem(CAMERA_KEY, JSON.stringify({ ...readCams(), [tk]: { x: c.x, y: c.y, k: c.k, p: p ?? null } }));
      } catch {
        /* per-session convenience only */
      }
    }, GESTURE_END_MS);
  }, []);
  if (!cameraBox.current) cameraBox.current = new TreeCamera({ apply: (c) => apply(c), settle: (c) => scheduleGestureEnd(c) });
  const camera = cameraBox.current;
  useEffect(
    () => () => {
      camera.dispose();
      if (gestureTimer.current) clearTimeout(gestureTimer.current);
    },
    [camera]
  );
  /** Puts the camera at `c` now, before paint (opening frame, anchor compensation). */
  const jump = (c: Cam) => {
    camera.set(c);
    apply(camera.cam);
  };

  const nodeW = layout.geometry?.nodeW ?? geometry.nodeW;
  const nodeH = layout.geometry?.nodeH ?? geometry.nodeH;
  const boxOf = (id: number | null | undefined): Box | null => {
    if (id == null) return null;
    const n = layout.nodes.find((q) => q.id === id);
    return n ? { x: n.x, y: n.y, w: nodeW, h: nodeH } : null;
  };
  const union = (bs: (Box | null)[]): Box | null => {
    const list = bs.filter((b): b is Box => b != null);
    if (!list.length) return null;
    const x = Math.min(...list.map((b) => b.x));
    const y = Math.min(...list.map((b) => b.y));
    return { x, y, w: Math.max(...list.map((b) => b.x + b.w)) - x, h: Math.max(...list.map((b) => b.y + b.h)) - y };
  };
  /** The start person's box (§8.6): selected, centred, "Anda", the line root and its first spouse on a share link, the main root. */
  const startBox = (): Box | null => {
    const lr = view === "lineage" ? root : start;
    const shareRoot = variant === "share" && lr != null
      ? union([boxOf(lr), boxOf((graph.spouses.get(lr) ?? []).find((sp) => layout.nodes.some((n) => n.id === sp)))])
      : null;
    return boxOf(selectedId) ?? boxOf(centredId) ?? boxOf(youId) ?? shareRoot ?? boxOf(mainRoot) ?? boxOf(lr)
      ?? (layout.nodes[0] ? { x: layout.nodes[0].x, y: layout.nodes[0].y, w: nodeW, h: nodeH } : null);
  };

  const centerOn = (id: number, opts: { animate?: boolean } = {}) => {
    const box = boxOf(id);
    if (!box || !size) return;
    const cam = camera.cam;
    const target = centreCam(box, safe, cam.k < K_BACA ? 1 : cam.k);
    if (opts.animate === false || isFar(cam, target, safe.w)) {
      camera.set(target);
      scheduleGestureEnd(target);
    } else camera.animateTo(target, DUR.camera, "standard");
  };
  const fitAll = () => {
    if (!size) return;
    const { cam, fitK } = fitCam({ x: 0, y: 0, w: layout.width, h: layout.height }, safe);
    camera.animateTo(cam, DUR.camera, "standard");
    if (fitK < K_MIN) toast({ message: words.zoom.tooBig });
  };
  const zoomBy = (step: 1 | -1) => {
    const cam = camera.cam;
    camera.animateTo(zoomAbout(cam, cam.k * ZOOM_STEP ** step, safe.x + safe.w / 2, safe.y + safe.h / 2), DUR.enter, "standard");
  };
  // The person whose fold changed: the relayout keeps their couple still.
  const foldAnchor = useRef<number | null>(null);
  /** The relayout a fold tap causes (Task 18 item 5): "open" or "close". */
  const foldMotion = useRef<"open" | "close" | null>(null);
  const foldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toggleFoldAt = (id: number) => {
    if (foldTimer.current) return; // a fold is closing
    const closing = !isFolded(id);
    if (closing && !prefersReducedMotion()) {
      // Fold: the children leave first (kid-out, DUR.enter * 0.75), then the fold commits.
      const next = new Set([...(manualFolds ?? collapsed), id]);
      const goes = [...hiddenFor(next, fg, keep)].filter((x) => !hidden.has(x));
      const world = worldRef.current;
      for (const x of goes) world?.querySelector(`[data-node="${x}"]`)?.classList.add("kid-out");
      foldTimer.current = setTimeout(() => {
        foldTimer.current = null;
        foldAnchor.current = id;
        foldMotion.current = "close";
        toggleFold(id);
      }, DUR.enter * 0.75);
      return;
    }
    foldAnchor.current = id;
    foldMotion.current = closing ? "close" : "open";
    toggleFold(id);
  };
  useImperativeHandle(props.cameraRef, () => ({
    centerOn,
    fitAll,
    zoomBy,
    toggleFold: toggleFoldAt,
    isFolded,
    get k() {
      return camera.cam.k;
    },
  }));

  // Selection: a plain tap pans only when the card is not fully inside the safe viewport less the margin (spec-editor §3.3).
  const select = (id: number) => {
    onSelect?.(id);
    const box = boxOf(id);
    if (!box) return;
    const cam = camera.cam;
    const to = minimalPan(cam, box, safe, margin);
    if (to !== cam) camera.animateTo(to, DUR.camera, "standard");
  };
  // A reference card does what the real card does, and the camera centres the real card in one move (§12.12).
  const refTap = (id: number) => {
    onSelect?.(id);
    centerOn(id);
  };
  const foldTap = (key: string) => {
    const f = families.find((q) => q.key === key);
    if (f) toggleFoldAt(f.id);
  };


  // ---- Task 18: the relayout motion (DECISIONS §7.4, BOARDS Gerak D2-D4, D9). Runs in the relayout's layout effect,
  // before paint: FLIP by transform, classes from tree.css, and clones for what leaves. Never on the first frame.
  const prevScene = useRef<{ data: SceneData; graph: FamilyGraph } | null>(null);
  const motionTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const motionEls = useRef<{ el: Element; cls: string[]; transform: boolean }[]>([]);
  /** Ends every running relayout motion at once (a new relayout, unmount). */
  const finishMotion = () => {
    motionTimers.current.forEach(clearTimeout);
    motionTimers.current = [];
    for (const m of motionEls.current) {
      m.el.classList.remove(...m.cls);
      if (m.transform) (m.el as HTMLElement).style.transform = "";
    }
    motionEls.current = [];
    setExiting(null);
  };
  useEffect(() => () => {
    finishMotion();
    if (foldTimer.current) clearTimeout(foldTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const later = (ms: number, fn: () => void) => motionTimers.current.push(setTimeout(fn, ms));
  const exitSeq = useRef(0);

  const runMotion = (prevLayout: TreeLayout, opts: { viewSwitch: boolean; camShift: { x: number; y: number } }) => {
    const world = worldRef.current;
    const before = prevScene.current;
    if (!world || !before) return;
    finishMotion();
    const fold = foldMotion.current;
    foldMotion.current = null;
    const old = before.data;
    // A fold that was about to close and did not: its children are visible again.
    for (const el of world.querySelectorAll(".kid-out")) el.classList.remove("kid-out");

    // D9: a ghost that disappears while a real person with the same name and drawn parents appears was approved.
    const oldIds = new Set(prevLayout.nodes.map((n) => n.id));
    const newIds = new Set(layout.nodes.map((n) => n.id));
    const arrived = layout.nodes.filter((n) => !oldIds.has(n.id)).map((n) => n.id);
    const goneGhosts = [...old.ghostIds].filter((g) => !data.ghostIds.has(g) && oldIds.has(g));
    const approved = new Map<number, number>(); // real id -> ghost id
    const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
    for (const g of goneGhosts) {
      const gp = before.graph.byId.get(g);
      if (!gp) continue;
      const parents = drawnParents(before.graph, g);
      const real = arrived.find((r) => !approved.has(r) && graph.byId.get(r) && fullName(graph.byId.get(r)!) === fullName(gp)
        && sameSet(drawnParents(graph, r), parents));
      if (real != null) approved.set(real, g);
    }
    const reduced = prefersReducedMotion();
    if (approved.size) {
      const ids = [...approved.keys()];
      setApprovedIds((prev) => [...prev, ...ids]);
      // The chip shows for 4 s, then fades (160) and goes; under reduced motion it goes without a fade (§7.4).
      setTimeout(() => {
        const w = worldRef.current;
        if (!reduced) for (const id of ids) w?.querySelector(`[data-chip="chip:approved:${id}"]`)?.classList.add("lv-out");
        setTimeout(() => setApprovedIds((prev) => prev.filter((x) => !ids.includes(x))), reduced ? 0 : DUR.exit);
      }, APPROVED_MS);
    }
    if (reduced) return;

    const c = opts.camShift;
    const els: { el: Element; dx: number; dy: number }[] = [];
    const flipOf = (el: Element | null | undefined, dx: number, dy: number) => {
      if (el && (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5)) els.push({ el, dx, dy });
    };
    const mark = (el: Element | null | undefined, ...cls: string[]) => {
      if (!el) return;
      el.classList.add(...cls);
      motionEls.current.push({ el, cls, transform: false });
    };
    const q = (sel: string) => world.querySelector(sel);
    const isClone = (el: Element) => !!el.closest(".tree-exit, .lines-old, .approved-old, .lv-out");
    const segEls = (id: string) => [...world.querySelectorAll(`[data-seg="${CSS.escape(id)}"]`)].filter((el) => !isClone(el));

    // Cards (and Ikhtisar's bars): FLIP those in both layouts; arrivals arrive (or come out of their family, after a
    // fold opens); the approved person turns from pending to real.
    const oldAt = new Map(prevLayout.nodes.map((n) => [n.id, n]));
    for (const n of layout.nodes) {
      const o = oldAt.get(n.id);
      if (o) flipOf(q(`[data-node="${n.id}"]`), o.x - n.x + c.x, o.y - n.y + c.y);
    }
    const childIndex = new Map<number, number>();
    for (const f of layout.families) f.children.forEach((id, i) => childIndex.set(id, i));
    for (const id of arrived) {
      const el = q(`[data-node="${id}"]`);
      if (approved.has(id)) {
        if (el) {
          el.classList.add("approved");
          setTimeout(() => el.classList.remove("approved"), APPROVED_MS);
        }
        continue;
      }
      if (fold === "open") {
        // --item: the birth-order index in the family (a partner who comes with them takes theirs).
        const i = childIndex.get(id) ?? (partners.get(id) ?? []).map((p) => childIndex.get(p)).find((x) => x != null) ?? 0;
        (el as HTMLElement | null)?.style.setProperty("--item", String(i));
        mark(el, "kid-in");
      } else mark(el, "arrive");
    }
    // Leaving cards: clones fade out above the cards (not after a fold: its children left before it committed; not an
    // approved ghost: its card turns real in place).
    const approvedGhosts = new Set(approved.values());
    const leavingCards = fold === "close" ? [] : old.cards.filter(({ n }) => !newIds.has(n.id) && !approvedGhosts.has(n.id));

    // Chips and pills by key.
    const oldChips = new Map(old.chips.map((ch) => [ch.key, ch]));
    for (const ch of data.chips) {
      const o = oldChips.get(ch.key);
      if (o) flipOf(q(`[data-chip="${CSS.escape(ch.key)}"]`), o.x - ch.x + c.x, o.y - ch.y + c.y);
    }
    const oldPills = new Map(old.pills.map((p) => [p.key, p]));
    const newPillKeys = new Set(data.pills.map((p) => p.key));
    const pillEl = (key: string) => q(`[data-fold="${CSS.escape(key.slice("fold:".length))}"]`);
    for (const p of data.pills) {
      const o = oldPills.get(p.key);
      if (o) flipOf(pillEl(p.key), o.x - p.x + c.x, o.y - p.y + c.y);
      else if (fold === "close") mark(pillEl(p.key), "pill-in", "after-fold");
      else mark(pillEl(p.key), "pill-in");
    }
    const closingPills = old.pills.filter((p) => !newPillKeys.has(p.key));

    // Lines (§7.4 "Connectors during a relayout"): a family whose lines all moved by one (dx, dy) moves as one <g> with
    // the cards; in the others, new lines grow and changed ones crossfade with a clone of the old ones.
    const oldSegs = new Map(old.lines.map((sg) => [segId(sg), sg]));
    const byGroup = new Map<string, LineSegment[]>();
    for (const sg of data.lines) byGroup.set(sg.group, [...(byGroup.get(sg.group) ?? []), sg]);
    const oldByGroup = new Map<string, number>();
    for (const sg of old.lines) oldByGroup.set(sg.group, (oldByGroup.get(sg.group) ?? 0) + 1);
    const fading = new Set<string>(); // old segment ids drawn once more, fading out
    const approvedOld = new Set<string>();
    const ghostSeg = (sg: LineSegment) => sg.people.some((x) => approvedGhosts.has(x));
    const realSeg = (sg: LineSegment) => sg.id.startsWith("drop:") && approved.has(sg.people[sg.people.length - 1]);
    const groupEls = (g: string) => [...world.querySelectorAll(`.tree-svg g[data-family="${CSS.escape(g)}"]`)].filter((el) => !isClone(el));
    for (const [g, segs] of byGroup) {
      const deltas = segs.map((sg) => {
        const o = oldSegs.get(segId(sg));
        if (!o || o.kind !== sg.kind) return null;
        const a = segPts(o);
        const b = segPts(sg);
        if (a.length !== b.length) return null;
        const dx = a[0] - b[0];
        const dy = a[1] - b[1];
        return a.every((v, i) => Math.abs(v - b[i] - (i % 2 ? dy : dx)) < 0.5) ? [dx, dy] : null;
      });
      const one = deltas.every((d) => d && Math.abs(d[0] - deltas[0]![0]) < 0.5 && Math.abs(d[1] - deltas[0]![1]) < 0.5);
      if (one && oldByGroup.get(g) === segs.length) {
        const [dx, dy] = deltas[0]!;
        for (const el of groupEls(g)) flipOf(el, dx + c.x, dy + c.y);
        continue;
      }
      segs.forEach((sg, i) => {
        const o = oldSegs.get(segId(sg));
        const d = deltas[i];
        if (realSeg(sg)) {
          for (const el of segEls(sg.id)) mark(el, "approved-line");
        } else if (!o) {
          const grow = growOf(sg, layout);
          for (const el of segEls(sg.id)) {
            if (grow.from) (el as SVGElement).style.setProperty("--grow-from", grow.from);
            mark(el, grow.axis === "x" ? "grow-x" : "grow-y");
          }
        } else if (d && Math.abs(d[0]) < 0.5 && Math.abs(d[1]) < 0.5) {
          for (const el of segEls(sg.id)) flipOf(el, c.x, c.y);
        } else {
          fading.add(o.id);
          for (const el of segEls(sg.id)) mark(el, "lines-new");
        }
      });
    }
    const newSegIds = new Set(data.lines.map(segId));
    for (const o of old.lines) {
      if (newSegIds.has(segId(o))) continue;
      if (ghostSeg(o)) approvedOld.add(o.id);
      else fading.add(o.id);
    }

    // The view switch: a slower FLIP, opacity-only enters and exits (tree.css `.is-view-switch`).
    if (opts.viewSwitch) {
      mark(world, "is-view-switch");
    }
    // FLIP: last place first (no class), one style flush, then the class and the way home in the next frame.
    const afterExit = !opts.viewSwitch && leavingCards.length > 0;
    const bases = els.map(({ el }) => {
      const t = el instanceof HTMLElement && !el.classList.contains("node") ? getComputedStyle(el).transform : "none";
      return t && t !== "none" ? ` ${t}` : "";
    });
    els.forEach(({ el, dx, dy }, i) => {
      (el as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)${bases[i]}`;
      motionEls.current.push({ el, cls: ["flip", "after-exit"], transform: true });
    });
    if (els.length) world.getBoundingClientRect();
    if (els.length)
      requestAnimationFrame(() => {
        els.forEach(({ el }, i) => {
          el.classList.add("flip");
          if (afterExit) el.classList.add("after-exit");
          (el as HTMLElement).style.transform = bases[i] ? `translate(0px, 0px)${bases[i]}` : "";
        });
      });
    // Everything is home by the longest of: the FLIP, an arrival (120 + 240), the fourth child (90 + 280), the view switch.
    const flipMs = (opts.viewSwitch ? DUR.view : DUR.move) + (afterExit ? DUR.exit : 0);
    const enterMs = Math.max(DUR.enter * 1.5, DUR.move + (STAGGER_ITEM_MAX - 1) * STAGGER_ITEM);
    later(Math.max(flipMs, enterMs, opts.viewSwitch ? DUR.view + DUR.enter : 0) + DUR.state, finishMotion);

    // The clones: drawn in the next commit, gone after their fade.
    const lineItems = (ids: Set<string>) => old.items.filter((it) => !("at" in it) && ids.has(it.seg.id));
    if (fading.size || approvedOld.size || leavingCards.length || closingPills.length) {
      const id = ++exitSeq.current;
      setExiting({ id, shift: c, lines: lineItems(fading), approvedLines: lineItems(approvedOld), cards: leavingCards,
        pills: closingPills, nodeW: old.nodeW, nodeH: old.nodeH, locale });
      later(Math.max(DUR.exit, approvedOld.size ? DUR.enter : 0), () => setExiting((e) => (e?.id === id ? null : e)));
    }
  };

  // 3. The opening frame (k 1, never fit-all), then 7. the relayout anchor and the minimum reveal after an add, and 8. the
  // view switch.
  const opened = useRef(false);
  const prevLayout = useRef<TreeLayout | null>(null);
  const prevView = useRef(view);
  const prevAll = useRef<Set<number>>(new Set());
  const pendingCentre = useRef<number | null>(null);
  useLayoutEffect(() => {
    const world = worldRef.current;
    if (!size || !world || !layout.nodes.length) return;
    const prev = prevLayout.current;
    const prevIds = prevAll.current;
    prevLayout.current = layout;
    prevAll.current = new Set(all.map((p) => p.id));
    const viewChanged = prevView.current !== view;
    prevView.current = view;
    const foldId = foldAnchor.current;
    foldAnchor.current = null;

    if (!opened.current) {
      opened.current = true;
      const saved = storageKey ? readCams()[treeKey] : undefined;
      if (saved && Number.isFinite(saved.k) && (selectedId == null || selectedId === saved.p)) {
        jump({ x: saved.x, y: saved.y, k: saved.k });
        updateCull(camera.cam);
        return;
      }
      const box = startBox();
      if (!box) return;
      const k = openK ?? 1;
      if (k < K_BACA) {
        jump(centreCam(box, safe, k));
        updateCull(camera.cam);
        return;
      }
      // §12.17: every card, chip and pill in the first frame is whole (the world has no transform yet).
      const boxes: Box[] = layout.nodes.map((n) => (n.id === youId ? { x: n.x, y: n.y - 24, w: nodeW, h: nodeH + 24 } : { x: n.x, y: n.y, w: nodeW, h: nodeH }));
      for (const q of layout.refs ?? []) boxes.push({ x: q.x, y: q.y, w: q.w, h: q.h });
      if (privateMarks) for (const ph of layout.placeholders ?? []) boxes.push({ x: ph.x, y: ph.y, w: nodeW, h: nodeH });
      const wr = world.getBoundingClientRect();
      for (const el of world.querySelectorAll(".line-chip, .fold-pill")) {
        const r = el.getBoundingClientRect();
        boxes.push({ x: r.left - wr.left, y: r.top - wr.top, w: r.width, h: r.height });
      }
      jump(openingCam(box, boxes, safe, k));
      updateCull(camera.cam);
      return;
    }
    if (!prev || prev === layout) return;

    if (viewChanged) {
      // 8. View switch: fit when the new view reads at 0.9 or more (k at most 1), else the start person at k 1 (T-W2).
      const { cam: fit, fitK } = fitCam({ x: 0, y: 0, w: layout.width, h: layout.height }, safe);
      const box = startBox();
      if (fitK >= K_BACA) camera.animateTo(fit, DUR.view, "move");
      else if (box) camera.animateTo(centreCam(box, safe, 1), DUR.view, "move");
      // The FLIP starts in the same frame as the camera (§7.4 "View switch").
      runMotion(prev, { viewSwitch: true, camShift: { x: 0, y: 0 } });
      // People only: a pending proposal's ghost is not one yet (§12.14).
      const ghostIds = new Set((ghosts?.people ?? []).map((p) => p.id));
      setAnnounce(wordFill(words.canvas.view, { view: words.views[view], n: layout.nodes.filter((nd) => !ghostIds.has(nd.id)).length }));
      return;
    }

    // 7. Anchor compensation (L41): the anchor stays exactly where it was on screen.
    const anchorId = foldId ?? selectedId ?? centredId ?? undefined;
    const sh = layoutShift(prev, layout, anchorId);
    const camBefore = camera.cam;
    if (sh.still > 0 && (sh.dx || sh.dy)) {
      const cam = camera.cam;
      jump({ ...cam, x: cam.x - sh.dx * cam.k, y: cam.y - sh.dy * cam.k });
    }
    // Task 18: everything starts where it was on screen; the camera's jump is part of the FLIP.
    runMotion(prev, { viewSwitch: false, camShift: { x: (camBefore.x - camera.cam.x) / camera.cam.k, y: (camBefore.y - camera.cam.y) / camera.cam.k } });

    // Search, a relative's row, "Ke Anda": the centred person, once their card is laid out.
    if (pendingCentre.current != null && boxOf(pendingCentre.current)) {
      const id = pendingCentre.current;
      pendingCentre.current = null;
      centerOn(id);
      return;
    }

    // The minimum reveal after an add (spec-editor §3.4, §12.17): one move, the selection stays.
    if (foldId != null) return;
    const before = new Set(prev.nodes.map((n) => n.id));
    const added = layout.nodes.filter((n) => !before.has(n.id) && !prevIds.has(n.id));
    if (!added.length) return;
    const anchorBox = boxOf(selectedId ?? centredId);
    const V = { x: safe.x + margin, y: safe.y + margin, w: safe.w - 2 * margin, h: safe.h - 2 * margin };
    const reveal = (R: Box): Cam | null => {
      const cam = camera.cam;
      const l = R.x * cam.k + cam.x;
      const t = R.y * cam.k + cam.y;
      if (l >= V.x && t >= V.y && l + R.w * cam.k <= V.x + V.w && t + R.h * cam.k <= V.y + V.h) return cam;
      if (R.w * cam.k <= V.w && R.h * cam.k <= V.h) return minimalPan(cam, R, safe, margin);
      const k2 = Math.max(K_BACA, Math.min(V.w / R.w, V.h / R.h));
      if (R.w * k2 > V.w + 0.5 || R.h * k2 > V.h + 0.5) return null;
      const z = zoomAbout(cam, k2, (R.x + R.w / 2) * cam.k + cam.x, (R.y + R.h / 2) * cam.k + cam.y);
      return minimalPan(z, R, safe, margin);
    };
    const all1 = union([anchorBox, ...added.map((n) => boxOf(n.id))]);
    const first = union([anchorBox, boxOf(added[0].id)]);
    const to = (all1 && reveal(all1)) ?? (first && reveal(first));
    if (to && to !== camera.cam) camera.animateTo(to, DUR.camera, "standard");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, size != null]);

  // The scene the next relayout starts from (Task 18).
  useLayoutEffect(() => {
    prevScene.current = { data, graph };
  });

  // The centred person changes (search, a relative's row): centre their card once it is laid out.
  const prevCentred = useRef(centredId);
  useEffect(() => {
    if (prevCentred.current === centredId) return;
    prevCentred.current = centredId;
    if (centredId == null || !opened.current) return;
    if (boxOf(centredId)) centerOn(centredId);
    else pendingCentre.current = centredId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centredId]);

  // 9. Insets or size change: the selected card keeps its place as a fraction of the safe viewport.
  const prevSafe = useRef<Box | null>(null);
  useLayoutEffect(() => {
    if (!size) return;
    const old = prevSafe.current;
    prevSafe.current = safe;
    if (!old || !opened.current) return;
    if (old.x === safe.x && old.y === safe.y && old.w === safe.w && old.h === safe.h) return;
    const cam = camera.cam;
    const box = boxOf(selectedId);
    if (box) {
      const fx = ((box.x + box.w / 2) * cam.k + cam.x - old.x) / Math.max(1, old.w);
      const fy = ((box.y + box.h / 2) * cam.k + cam.y - old.y) / Math.max(1, old.h);
      const moved = { k: cam.k, x: safe.x + fx * safe.w - (box.x + box.w / 2) * cam.k, y: safe.y + fy * safe.h - (box.y + box.h / 2) * cam.k };
      jump(minimalPan(moved, box, safe, margin));
    } else {
      jump({ k: cam.k, x: cam.x + (safe.x + safe.w / 2) - (old.x + old.w / 2), y: cam.y + (safe.y + safe.h / 2) - (old.y + old.h / 2) });
    }
    scheduleGestureEnd(camera.cam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safe.x, safe.y, safe.w, safe.h]);

  // 11. Screen reader: the selection.
  const prevSelected = useRef(selectedId);
  useEffect(() => {
    if (prevSelected.current === selectedId) return;
    prevSelected.current = selectedId;
    const p = selectedId != null ? graph.byId.get(selectedId) : undefined;
    if (!p) return;
    const parents = drawnParents(graph, p.id).map((q) => graph.byId.get(q)).filter((q): q is Person => !!q).map(fullName);
    setAnnounce(parents.length
      ? wordFill(words.canvas.selectedChild, { name: fullName(p), parents: parents.join(words.canvas.and) })
      : wordFill(words.canvas.selected, { name: fullName(p) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // 5. Pointer input (spec-editor §3.6): pan, pinch, tap, double-tap and the fling, without React state.
  const gesture = useRef<{
    pointers: Map<number, { x: number; y: number }>;
    pan: { id: number; sx: number; sy: number; cam: Cam; moved: boolean; samples: { x: number; y: number; t: number }[] } | null;
    pinch: { k0: number; d0: number; mx: number; my: number; cam: Cam } | null;
    multi: boolean;
    lastTap: { x: number; y: number; t: number } | null;
    mouse: boolean;
  }>({ pointers: new Map(), pan: null, pinch: null, multi: false, lastTap: null, mouse: false });
  const local = (e: { clientX: number; clientY: number }) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const startPinch = () => {
    const g = gesture.current;
    const [a, b] = [...g.pointers.values()];
    g.pinch = { k0: camera.cam.k, d0: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cam: { ...camera.cam } };
    g.pan = null;
    g.multi = true;
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const g = gesture.current;
    g.mouse = e.pointerType === "mouse";
    camera.stop();
    const pt = local(e);
    g.pointers.set(e.pointerId, pt);
    if (g.pointers.size === 1) {
      g.multi = false;
      g.pan = { id: e.pointerId, sx: pt.x, sy: pt.y, cam: { ...camera.cam }, moved: false, samples: [{ ...pt, t: e.timeStamp }] };
    } else if (g.pointers.size === 2) startPinch();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g.pointers.has(e.pointerId)) return;
    const pt = local(e);
    g.pointers.set(e.pointerId, pt);
    if (g.pinch && g.pointers.size >= 2) {
      const [a, b] = [...g.pointers.values()];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const p = g.pinch;
      camera.set(zoomAbout({ ...p.cam, x: p.cam.x + mx - p.mx, y: p.cam.y + my - p.my }, (p.k0 * d) / p.d0, mx, my));
      return;
    }
    const pan = g.pan;
    if (!pan || pan.id !== e.pointerId) return;
    const dx = pt.x - pan.sx;
    const dy = pt.y - pan.sy;
    if (!pan.moved && Math.hypot(dx, dy) >= DRAG_PX) {
      pan.moved = true;
      canvasRef.current?.setPointerCapture(e.pointerId);
    }
    if (!pan.moved) return;
    pan.samples.push({ ...pt, t: e.timeStamp });
    while (pan.samples.length > 2 && e.timeStamp - pan.samples[0].t > FLING_WINDOW_MS) pan.samples.shift();
    camera.set({ ...pan.cam, x: pan.cam.x + dx, y: pan.cam.y + dy });
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g.pointers.has(e.pointerId)) return;
    const pt = local(e);
    g.pointers.delete(e.pointerId);
    if (g.pinch) {
      if (g.pointers.size === 1) {
        // One of two lifts: the other finger goes on as a pan.
        const [[id, q]] = [...g.pointers.entries()];
        g.pinch = null;
        g.pan = { id, sx: q.x, sy: q.y, cam: { ...camera.cam }, moved: true, samples: [{ ...q, t: e.timeStamp }] };
      } else if (!g.pointers.size) {
        g.pinch = null;
        scheduleGestureEnd(camera.cam);
      }
      return;
    }
    const pan = g.pan;
    if (!pan || pan.id !== e.pointerId) return;
    g.pan = null;
    if (pan.moved) {
      const s0 = pan.samples[0];
      const s1 = pan.samples[pan.samples.length - 1];
      const dt = Math.max(1, s1.t - s0.t);
      if (!camera.flingFrom((s1.x - s0.x) / dt, (s1.y - s0.y) / dt)) scheduleGestureEnd(camera.cam);
      return;
    }
    if (g.multi) return;
    // A tap (under 6 px).
    if (e.pointerType === "touch") {
      const last = g.lastTap;
      if (last && e.timeStamp - last.t < DOUBLE_TAP_MS && Math.hypot(pt.x - last.x, pt.y - last.y) < DOUBLE_TAP_PX) {
        g.lastTap = null;
        const cam = camera.cam;
        camera.animateTo(zoomAbout(cam, cam.k * ZOOM_STEP, pt.x, pt.y), DUR.enter, "standard");
        return;
      }
      g.lastTap = { ...pt, t: e.timeStamp };
    }
    activate(e.target as Element);
  };
  const onPointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    g.pointers.delete(e.pointerId);
    if (g.pointers.size < 2) g.pinch = null;
    if (g.pan?.id === e.pointerId) g.pan = null;
    scheduleGestureEnd(camera.cam);
  };
  /** A tap or an activation on the world or the overlay: a card selects, a bar selects and centres at k 1 (§8.6), a
   * reference card goes to the real one, a pill opens its family. */
  const activate = (target: Element) => {
    const el = target.closest("[data-node],[data-ref],[data-fold]");
    if (!el || !(worldRef.current?.contains(el) || overlayRef.current?.contains(el))) return;
    const node = el.getAttribute("data-node");
    const ref = el.getAttribute("data-ref");
    const fold = el.getAttribute("data-fold");
    if (node != null && el.classList.contains("bar-hit")) refTap(Number(node));
    else if (node != null) select(Number(node));
    else if (ref != null) refTap(Number(ref));
    else if (fold != null) foldTap(fold);
  };
  // Enter or Space on a focused pill, and assistive technology's activation (`click` with `detail` 0).
  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.detail === 0) activate(e.target as Element);
  };
  const onDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!gesture.current.mouse) return;
    const el = (e.target as Element).closest("[data-node]");
    if (el && worldRef.current?.contains(el)) onOpen?.(Number(el.getAttribute("data-node")));
  };
  // Wheel: Ctrl or ⌘ zooms about the pointer, otherwise it pans (a non-passive listener, so the page never scrolls).
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.stop();
      const r = el.getBoundingClientRect();
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? Math.max(1, live.current.safeH) : 1;
      let dx = e.deltaX * unit;
      let dy = e.deltaY * unit;
      const cam = camera.cam;
      if (e.ctrlKey || e.metaKey) camera.set(zoomAbout(cam, cam.k * Math.exp(-dy * 0.01), e.clientX - r.left, e.clientY - r.top));
      else {
        if (e.shiftKey && !dx) {
          dx = dy;
          dy = 0;
        }
        camera.set({ ...cam, x: cam.x - dx, y: cam.y - dy });
      }
      scheduleGestureEnd(camera.cam);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [camera, scheduleGestureEnd]);

  // 10. Keyboard (spec-editor §3.6, §11.1-§11.3; phase 03 adds Home, End, C, 1-4, F, I, ?, Esc).
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    camera.stop();
    const target = e.target as HTMLElement;
    const card = target.closest("[data-node],[data-ref]");
    if (card && worldRef.current?.contains(card)) {
      const isRef = card.hasAttribute("data-ref");
      const id = Number(card.getAttribute(isRef ? "data-ref" : "data-node"));
      if (e.key === "Enter" && e.shiftKey) {
        e.preventDefault();
        onOpen?.(id);
        return;
      }
      const bar = card.classList.contains("bar-hit");
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (isRef || bar) refTap(id);
        else select(id);
        return;
      }
      // A bar is placed by its centre (Ikhtisar); a card by its top-left corner.
      const cs = (card as HTMLElement).style;
      const n0 = isRef ? null : nodeAt.get(id);
      const x = n0 ? n0.x + nodeW / 2 : parseFloat(cs.left) + (bar ? 0 : nodeW / 2);
      const y = n0 ? n0.y : parseFloat(cs.top) - (bar ? nodeH / 2 : 0);
      const nearest = (ids: number[]) => {
        let best: { id: number; d: number } | null = null;
        for (const n of layout.nodes) if (ids.includes(n.id)) {
          const d = Math.abs(n.x + nodeW / 2 - x);
          if (!best || d < best.d) best = { id: n.id, d };
        }
        return best?.id ?? null;
      };
      let next: number | null = null;
      if (e.key === "ArrowUp") next = nearest(fg.drawn.get(id) ?? []);
      else if (e.key === "ArrowDown") next = nearest(layout.nodes.filter((n) => (fg.drawn.get(n.id) ?? []).includes(id)).map((n) => n.id));
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const dir = e.key === "ArrowLeft" ? -1 : 1;
        let best: { id: number; d: number } | null = null;
        for (const n of layout.nodes) {
          const d = (n.x + nodeW / 2 - x) * dir;
          if (Math.abs(n.y - y) < 1 && d > 0.5 && (!best || d < best.d)) best = { id: n.id, d };
        }
        next = best?.id ?? null;
      } else return;
      e.preventDefault();
      if (next == null) return;
      worldRef.current?.querySelector<HTMLElement>(`[data-node="${next}"]`)?.focus({ preventScroll: true });
      const box = boxOf(next);
      if (box) {
        const to = minimalPan(camera.cam, box, safe, margin);
        if (to !== camera.cam) {
          camera.set(to);
          scheduleGestureEnd(to);
        }
      }
      return;
    }
    if (target !== canvasRef.current) return;
    const step = e.shiftKey ? KEY_PAN_FAR : KEY_PAN;
    const cam = camera.cam;
    const pan: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (pan[e.key]) {
      e.preventDefault();
      camera.set({ ...cam, x: cam.x + pan[e.key][0], y: cam.y + pan[e.key][1] });
      scheduleGestureEnd(camera.cam);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomBy(1);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomBy(-1);
    } else if (e.key === "0") {
      e.preventDefault();
      fitAll();
    }
  };

  // ---- Task 15: Ikhtisar's screen-space overlay (§8.6): the fold pills, the selected person's chips and up to 40 labels.
  const overview = useMemo(() => (level === "ikhtisar" ? { chips: data.chips, pills: data.pills } : null), [level, data]);
  const ovPills = overview?.pills ?? [];
  const ovChips = useMemo(
    () => (overview && selectedId != null ? overview.chips.filter((c) => c.people.includes(selectedId)) : []),
    [overview, selectedId]
  );
  // Label candidates: everyone with children by their number of shown descendants (most first, ties by lower id), then
  // everyone else (partners, people without children) top to bottom, left to right, as the poster does (owner, 23 Dec).
  const ranked = useMemo(() => {
    if (level !== "ikhtisar") return [];
    const ids = new Set(layout.nodes.map((n) => n.id));
    const kids = (id: number) => (graph.children.get(id) ?? []).filter((c) => ids.has(c));
    const out: { id: number; n: number }[] = [];
    for (const id of ids) {
      if (!kids(id).length) continue;
      const seen = new Set<number>();
      const stack = kids(id);
      while (stack.length) {
        const x = stack.pop()!;
        if (seen.has(x) || x === id) continue;
        seen.add(x);
        stack.push(...kids(x));
      }
      out.push({ id, n: seen.size });
    }
    const parents = out.sort((a, b) => b.n - a.n || a.id - b.id).map((q) => q.id);
    const chosen = new Set(parents);
    const rest = layout.nodes.filter((n) => !chosen.has(n.id)).sort((a, b) => a.y - b.y || a.x - b.x || a.id - b.id);
    return [...parents, ...rest.map((n) => n.id)];
  }, [level, layout, graph]);
  const [labels, setLabels] = useState<(OverviewLabel & { w: number })[]>([]);
  const nodeAt = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  const baseOf = (pill: { parents: number[] }) => {
    const [a, b] = pill.parents;
    const cp = b != null ? layout.couples.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a)) : undefined;
    if (cp?.route) return cp.route.y;
    const ys = pill.parents.map((id) => nodeAt.get(id)?.y).filter((y): y is number => y != null);
    return (ys.length ? Math.max(...ys) : 0) + (nodeH + BAR_H) / 2;
  };
  const barData = (): Omit<OverviewData, "labels"> => ({
    pills: ovPills.map((p) => ({ x: p.x, base: baseOf(p), w: p.w })),
    chips: ovChips.map((c) => ({ x: c.x, y: c.y, w: c.w, centre: c.anchor === "centre" })),
    bars: [
      ...layout.nodes.map((n) => [n.x, n.y + (nodeH - BAR_H) / 2, n.x + nodeW, n.y + (nodeH + BAR_H) / 2]),
      ...(layout.refs ?? []).map((q) => {
        const cx = q.x + q.w / 2;
        const cy = q.y + q.h / 2;
        return [cx - nodeW / 2, cy - BAR_H / 2, cx + nodeW / 2, cy + BAR_H / 2];
      }),
    ],
  });
  const centreOf = (id: number) => {
    const n = nodeAt.get(id);
    return n ? { bx: n.x + nodeW / 2, by: n.y + nodeH / 2 } : null;
  };
  ovData.current = level === "ikhtisar"
    ? { ...barData(), labels: labels.map((l) => ({ ...(centreOf(l.id) ?? { bx: -1e6, by: -1e6 }), w: l.w })) }
    : null;
  // The set is chosen at the level switch, at every gesture end and on selection: a candidate is placed when its bar's
  // centre is inside the safe viewport and its label box overlaps no pill, chip or label placed before it.
  chooseLabels.current = () => {
    if (levelRef.current !== "ikhtisar" || level !== "ikhtisar") {
      setLabels((prev) => (prev.length ? [] : prev));
      return;
    }
    const c = camera.cam;
    const at = placeOverview({ ...barData(), labels: [] }, c);
    const taken = [...at.pillBoxes, ...at.chips];
    const next: (OverviewLabel & { w: number })[] = [];
    const seen = new Set<number>();
    for (const id of [selectedId, centredId, youId, ...ranked]) {
      if (next.length >= MAX_LABELS) break;
      if (id == null || seen.has(id)) continue;
      seen.add(id);
      const ctr = centreOf(id);
      const p = graph.byId.get(id);
      if (!ctr || !p) continue;
      const bx = ctr.bx * c.k + c.x;
      const by = ctr.by * c.k + c.y;
      if (bx < safe.x || bx > safe.x + safe.w || by < safe.y || by > safe.y + safe.h) continue;
      const text = fullName(p);
      const w = tableMeasure(text, 600) - YEARS_LETTER_SPACING * [...text].length + 14;
      const box = [bx - w / 2, by - LABEL_H / 2, bx + w / 2, by + LABEL_H / 2];
      if (taken.some((q) => near(box, q, 0))) continue;
      taken.push(box);
      next.push({ id, text, w });
    }
    setLabels((prev) => (prev.length === next.length && prev.every((l, i) => l.id === next[i].id && l.text === next[i].text) ? prev : next));
  };
  useEffect(() => {
    chooseLabels.current();
  }, [level, selectedId, centredId, youId, layout, overview, safe.x, safe.y, safe.w, safe.h]);
  // Every commit: the overlay's new elements (and the rail's rows) get their places before paint.
  useLayoutEffect(() => {
    if (opened.current) apply(camera.cam);
  });

  // Task 18: the clones of the last relayout, at their old places (moved by the camera's jump), fading out.
  const exitLines = exiting && (exiting.lines.length || exiting.approvedLines.length) ? (
    <g style={{ transform: `translate(${exiting.shift.x}px, ${exiting.shift.y}px)` }}>
      {exiting.lines.length > 0 && <g className="lines-old"><TreeLines items={exiting.lines} /></g>}
      {exiting.approvedLines.length > 0 && <g className="approved-old"><TreeLines items={exiting.approvedLines} /></g>}
    </g>
  ) : null;
  const exitNodes = exiting && (exiting.cards.length || exiting.pills.length) ? (
    <div className="tree-exit" aria-hidden="true" style={{ transform: `translate(${exiting.shift.x}px, ${exiting.shift.y}px)` }}>
      {exiting.cards.map(({ n, p, card }) => (
        <div key={n.id} className="leave" style={{ left: n.x, top: n.y, width: exiting.nodeW, height: exiting.nodeH }}>
          <TreeCard card={card} kind="node" personId={n.id} gender={p.gender} x={0} y={0} w={exiting.nodeW} h={exiting.nodeH}
            tabbable={false} bare />
        </div>
      ))}
      {exiting.pills.map((pill) => {
        const tw = treeWords(exiting.locale);
        const text = pill.count === 1 ? tw.fold.child : wordFill(tw.fold.children, { n: pill.count });
        return (
          <div key={pill.key} className="pill-out">
            <FoldPill pill={pill} text={text} label={text} tabbable={false} bare />
          </div>
        );
      })}
    </div>
  ) : null;

  // 12. QA builds: count every commit of this component.
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_QA !== "1") return;
    const q = (window.__silsilahQa ??= { treeCommits: 0 });
    q.treeCommits++;
  });

  return (
    <div ref={canvasRef} className="tree-canvas" role="group" aria-label={label} aria-describedby={descId} tabIndex={0}
      data-testid="tree-canvas" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel} onClick={onClick} onDoubleClick={onDoubleClick} onKeyDown={onKeyDown}>
      <p id={descId} className="sr-only">{words.canvas.describe}</p>
      <p className="sr-only" aria-live="polite">{announce}</p>
      {size && (
        <TreeScene {...sceneProps} data={data} worldRef={worldRef} reveal={reveal} cull={cull}
          exitLines={exitLines} exitNodes={exitNodes} />
      )}
      {size && (
        <div ref={railRef}>
          <GenerationRail rows={railRowsNow} showDecade={wideRail && level === "baca"} />
        </div>
      )}
      {size && (
        <OverviewLayer pills={ovPills} chips={ovChips} labels={level === "ikhtisar" ? labels : []} tabStopId={tabStopId}
          locale={locale} entering={level === "ikhtisar" && leaving != null} overlayRef={overlayRef} />
      )}
    </div>
  );
}

