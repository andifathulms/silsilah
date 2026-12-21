"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import TreeScene from "@/components/tree-view/TreeScene";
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
import { canvasMeasure, type Measure } from "@/lib/card-fit";
import { useI18n } from "@/lib/i18n";
import { DUR } from "@/lib/motion";
import {
  autoFold,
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
import { jalurIds } from "@/lib/tree-lines";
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

type SavedCams = Record<string, { x: number; y: number; k: number; p: number | null }>;
function readCams(): SavedCams {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(CAMERA_KEY) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as SavedCams) : {};
  } catch {
    return {};
  }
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
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [level, setLevel] = useState<Level>("baca");
  const levelRef = useRef<Level>("baca");
  const [, setK] = useState(1);
  const [announce, setAnnounce] = useState("");
  const { toast } = useFeedback();
  const coarse = useMediaQuery(MQ.coarse);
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
    if (selectedId != null) {
      ids.push(selectedId, ...(fg.drawn.get(selectedId) ?? []), ...(partners.get(selectedId) ?? []));
      ids.push(...(graph.children.get(selectedId) ?? []).filter((c) => base.has(c)));
    }
    return ids;
  }, [freshIds, editedIds, centredId, selectedId, fg, partners, graph, base]);
  const anchor = centredId ?? (view === "lineage" ? root : view === "all" ? mainRoot : start);
  const keep = useMemo(
    () => keepOpen(rels, [anchor, ...safeIds].filter((x): x is number => x != null)),
    [rels, anchor, safeIds]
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
  const safeW = size ? size.w - (insets?.left ?? 0) - (insets?.right ?? 0) : 0;
  const maxWidth = 1.5 * safeW;
  const autoKey = `${treeKey}|${view}|${root ?? start}|${preset}`;
  const [tapped, setTapped] = useState<{ key: string; fold: Set<number> } | null>(null);
  const autoMemo = useRef<{ key: string; fold: Set<number> } | null>(null);
  const autoFolds = useMemo(() => {
    if (manualFolds || pedigree || !size) return new Set<number>();
    const without = (fold: Set<number>) => new Set([...fold].filter((id) => !keep.has(id)));
    if (tapped?.key === autoKey) return without(tapped.fold);
    if (autoMemo.current?.key === autoKey) return without(autoMemo.current.fold);
    const fold = autoFold(viewPeople, viewRels, fg, openLayout, { keep, maxWidth, layout: layoutFn });
    autoMemo.current = { key: autoKey, fold };
    return fold;
  }, [manualFolds, pedigree, size, tapped, autoKey, keep, viewPeople, viewRels, fg, openLayout, maxWidth, layoutFn]);

  const collapsed = manualFolds ?? autoFolds;
  const hidden = useMemo(() => (pedigree ? new Set<number>() : hiddenFor(collapsed, fg, keep)), [pedigree, collapsed, fg, keep]);
  const shown = useMemo(() => new Set([...base].filter((id) => !hidden.has(id))), [base, hidden]);
  const shownPeople = useMemo(() => all.filter((p) => shown.has(p.id)), [all, shown]);
  const shownRels = useMemo(() => rels.filter((r) => shown.has(r.person_a) && shown.has(r.person_b)), [rels, shown]);

  // A manual fold never hides a kept person (spec-editor §3.4): the folds that hide one open. "Hides" is read without
  // `keep`: `keep` already keeps the partners of kept people in view, which would leave such a fold half open.
  useEffect(() => {
    if (!manualFolds) return;
    const hidden = hiddenFor(collapsed, fg);
    const opens = new Set<number>();
    const seen = new Set<number>();
    const walk = (x: number) => {
      if (seen.has(x)) return;
      seen.add(x);
      const up = fg.drawn.get(x) ?? [];
      if (!up.length) {
        for (const p of partners.get(x) ?? []) walk(p);
        return;
      }
      for (const q of up) {
        if (collapsed.has(q)) opens.add(q);
        for (const p of partners.get(q) ?? []) if (collapsed.has(p)) opens.add(p);
        if (hidden.has(q)) walk(q);
      }
    };
    for (const x of safeIds) if (hidden.has(x)) walk(x);
    if (!opens.size) return;
    const drop = new Set([...opens, ...[...opens].flatMap((id) => partners.get(id) ?? [])]);
    saveFolds(new Set([...manualFolds].filter((id) => !drop.has(id))));
  }, [manualFolds, safeIds, hidden, collapsed, fg, partners, saveFolds]);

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
            keep, maxWidth, layout: layoutFn, folded: collapsed, opened: closedBy,
          }),
        });
      } else {
        saveFolds(new Set([...collapsed, id]));
      }
    },
    [partners, collapsed, manualFolds, saveFolds, autoKey, viewPeople, viewRels, fg, openLayout, keep, maxWidth, layoutFn]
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
    const read = () => setSize((s) => (s && s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, []);
  const measureRef = useRef<Measure | null>(null);
  if (size && !measureRef.current) measureRef.current = canvasMeasure();
  const [, setFontsReady] = useState(false);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setFontsReady(true));
    return () => {
      live = false;
    };
  }, []);

  // ---- Task 12: the camera (spec-editor §3, DECISIONS §8.6, §11.6). Pan and zoom write the DOM; React state changes
  // only at gesture end, on a level change, on selection and on data.
  const safe: Box = {
    x: insets?.left ?? 0,
    y: insets?.top ?? 0,
    w: (size?.w ?? 0) - (insets?.left ?? 0) - (insets?.right ?? 0),
    h: (size?.h ?? 0) - (insets?.top ?? 0) - (insets?.bottom ?? 0),
  };
  const live = useRef({ selectedId, onCamera, storageKey, treeKey, safeH: safe.h });
  live.current = { selectedId, onCamera, storageKey, treeKey, safeH: safe.h };
  const gestureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cameraBox = useRef<TreeCamera | null>(null);
  const apply = useCallback((c: Cam) => {
    const w = worldRef.current;
    if (!w) return;
    w.style.transform = camTransform(c);
    w.style.setProperty("--inv-k", String(1 / c.k));
    const lv = levelFor(c.k, levelRef.current);
    if (lv !== levelRef.current) {
      levelRef.current = lv;
      setLevel(lv); // the only per-frame state change: a level switch
    }
  }, []);
  const scheduleGestureEnd = useCallback((c: Cam) => {
    if (gestureTimer.current) clearTimeout(gestureTimer.current);
    gestureTimer.current = setTimeout(() => {
      gestureTimer.current = null;
      const { selectedId: p, onCamera: report, storageKey: key, treeKey: tk } = live.current;
      setK(c.k);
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
  const toggleFoldAt = (id: number) => {
    foldAnchor.current = id;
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
        return;
      }
      const box = startBox();
      if (!box) return;
      const k = openK ?? 1;
      if (k < K_BACA) {
        jump(centreCam(box, safe, k));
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
      return;
    }
    if (!prev || prev === layout) return;

    if (viewChanged) {
      // 8. View switch: fit when the new view reads at 0.9 or more (k at most 1), else the start person at k 1 (T-W2).
      const { cam: fit, fitK } = fitCam({ x: 0, y: 0, w: layout.width, h: layout.height }, safe);
      const box = startBox();
      if (fitK >= K_BACA) camera.animateTo(fit, DUR.view, "move");
      else if (box) camera.animateTo(centreCam(box, safe, 1), DUR.view, "move");
      setAnnounce(wordFill(words.canvas.view, { view: words.views[view], n: layout.nodes.length }));
      return;
    }

    // 7. Anchor compensation (L41): the anchor stays exactly where it was on screen.
    const anchorId = foldId ?? selectedId ?? centredId ?? undefined;
    const sh = layoutShift(prev, layout, anchorId);
    if (sh.still > 0 && (sh.dx || sh.dy)) {
      const cam = camera.cam;
      jump({ ...cam, x: cam.x - sh.dx * cam.k, y: cam.y - sh.dy * cam.k });
    }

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
  /** A tap or an activation on the world: a card selects, a reference card goes to the real one, a pill opens its family. */
  const activate = (target: Element) => {
    const el = target.closest("[data-node],[data-ref],[data-fold]");
    if (!el || !worldRef.current?.contains(el)) return;
    const node = el.getAttribute("data-node");
    const ref = el.getAttribute("data-ref");
    const fold = el.getAttribute("data-fold");
    if (node != null) select(Number(node));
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
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (isRef) refTap(id);
        else select(id);
        return;
      }
      const x = parseFloat((card as HTMLElement).style.left) + nodeW / 2;
      const y = parseFloat((card as HTMLElement).style.top);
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
        <TreeScene layout={layout} people={byIdMap} relationships={shownRels} preset={preset} locale={locale}
          privateMarks={privateMarks} level={level} selectedId={selectedId} centredId={centredId} youId={youId}
          pathIds={pathIds} ghosts={ghosts} relationWords={relationWords} measure={measureRef.current ?? undefined}
          folds={folds} tabStopId={tabStopId} worldRef={worldRef} />
      )}
    </div>
  );
}

