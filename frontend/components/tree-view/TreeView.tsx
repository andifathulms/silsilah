"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import TreeScene from "@/components/tree-view/TreeScene";
import { useBreakpoint } from "@/lib/breakpoints";
import { canvasMeasure, type Measure } from "@/lib/card-fit";
import { useI18n } from "@/lib/i18n";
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
  type TreeLayout,
} from "@/lib/tree-layout";
import { jalurIds } from "@/lib/tree-lines";
import { treeWords } from "@/lib/tree-words";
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

/**
 * The tree on a page (CONTRACTS §5.3; DECISIONS §8, §11.5, §11.6, §12.12-§12.17): the data flow from the props to one
 * `TreeScene`, the four views, folding (lib/lineage.ts's fold model with spec-editor §3.4's fold safety), presets and
 * ranks.
 */
export default function TreeView(props: TreeViewProps) {
  const {
    people, relationships, coparents, variant, privateMarks, view, lineRootId, mainRootId, centredId, selectedId,
    youId, relationWords, ghosts, showArchived, insets, storageKey, onLayout, label,
  } = props;
  const { locale } = useI18n();
  const words = treeWords(locale);
  const descId = useId();
  const canvasRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [level] = useState<"baca" | "ikhtisar">("baca");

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

  // 12. QA builds: count every commit of this component.
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_QA !== "1") return;
    const q = (window.__silsilahQa ??= { treeCommits: 0 });
    q.treeCommits++;
  });

  return (
    <div ref={canvasRef} className="tree-canvas" role="group" aria-label={label} aria-describedby={descId} tabIndex={0}
      data-testid="tree-canvas">
      <p id={descId} className="sr-only">{words.canvas.describe}</p>
      <p className="sr-only" aria-live="polite" />
      {size && (
        <TreeScene layout={layout} people={byIdMap} relationships={shownRels} preset={preset} locale={locale}
          privateMarks={privateMarks} level={level} selectedId={selectedId} centredId={centredId} youId={youId}
          pathIds={pathIds} ghosts={ghosts} relationWords={relationWords} measure={measureRef.current ?? undefined}
          folds={folds} tabStopId={tabStopId} worldRef={worldRef} />
      )}
    </div>
  );
}

