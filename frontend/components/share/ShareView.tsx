"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import type { PublicPerson, PublicShare } from "@/lib/types";
import dynamic from "next/dynamic";
import type { TreeViewMode } from "@/components/tree-view/TreeView";

const TreeView = dynamic(() => import("@/components/tree-view/TreeView"), { ssr: false, loading: () => <TreeCanvasSkeleton /> });
import { treeWords, wordFill } from "@/lib/tree-words";
import Legend from "@/components/tree-view/Legend";
import ZoomBar from "@/components/tree-view/ZoomBar";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useBreakpoint } from "@/lib/breakpoints";
import { useI18n } from "@/lib/i18n";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import LangToggle from "@/components/LangToggle";
import Logo from "@/components/Logo";
import BottomSheet from "@/components/ui/BottomSheet";
import CommandPalette from "@/components/tree-view/CommandPalette";
import { shareGraph, treeStats } from "@/lib/share-family";
import PublicProfile from "./PublicProfile";
import ShareCover from "./ShareCover";
import KinshipCard from "./KinshipCard";
import { useShare } from "./ShareState";
import { TreeCanvasSkeleton } from "./TreeFrameSkeleton";

const VIEW_ORDER: TreeViewMode[] = ["lineage", "all", "ancestors", "descendants"];
const PANEL_W = 340;
const PANEL_GAP = 12;
const SHEET_PEEK = 176;

/**
 * The shared tree or branch, read-only. The payload comes from the server (ShareTreeData) and is already redacted
 * for this audience; the browser never fetches it again. Tasks 13-15 replace the cover, header and list.
 */
export default function ShareView({ payload: share }: { payload: PublicShare }) {
  const { t, locale } = useI18n();
  const { token, support, cover, leaveCover, ready, setPayload, selectedId, select, mode, setMode, viewRoot, mainRoot, onTreeLayout, camera } =
    useShare();
  const words = treeWords(locale);
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [zoomK, setZoomK] = useState(1);
  const bp = useBreakpoint();
  /** The generation rail's width (DECISIONS §8.8): the interim controls keep clear of it. */
  const railW = bp === "desktop" ? 64 : 36;
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => setPayload(share), [share, setPayload]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const graph = useMemo(() => shareGraph(share.people, share.relationships), [share]);
  const stats = useMemo(() => treeStats(graph), [graph]);
  const founders = useMemo(() => {
    if (mainRoot == null) return [];
    return [mainRoot, ...(graph.spouses.get(mainRoot) ?? [])].map((id) => graph.byId.get(id)).filter(Boolean) as PublicPerson[];
  }, [graph, mainRoot]);

  /** Select and bring into view (relative chips, search). */
  const focus = (id: number) => select(id, { centre: true });
  const [origin, setOrigin] = useState(""); // after mount: the server's HTML and the first client render agree
  useEffect(() => setOrigin(window.location.origin), []);
  const personUrl = (id: number) => `${origin}/share/${token}?p=${id}`;

  const shownId = selectedId ?? mainRoot;
  const selected: PublicPerson | null = share.people.find((p) => p.id === shownId) ?? null;

  const panel = (
    <>
      {selected && (
        <PublicProfile
          person={selected}
          graph={graph}
          treeName={share.tree.name}
          personUrl={personUrl(selected.id)}
          onSelect={focus}
          noShare={!!support}
          kinship={
            !support && share.people.length > 1 ? (
              <KinshipCard token={token} graph={graph} person={selected} kinshipStyle={share.tree.kinship_style} />
            ) : undefined
          }
        />
      )}
      {!support && (
        <p className="ws-foot text-xs">
          {t("pub.madeWith")} · <a href={locale === "en" ? "/en" : "/"}>{t("pub.makeYours")} <ArrowRight size={14} aria-hidden /></a>
        </p>
      )}
    </>
  );

  return (
    <div className="workspace share-page">
      {!support && (
        <header className="topbar wide">
          <div className="topbar-inner">
            <div className="topbar-left">
              <a href="/" className="brand brand-compact" aria-label="Jejak Silsilah">
                <Logo size={22} />
              </a>
              <div className="share-head">
                {cover === "gone" ? <h1 className="share-title truncate">{share.tree.name}</h1> : <p className="share-title truncate">{share.tree.name}</p>}
                <span className="share-meta num">{t("spub.meta", { people: stats.people, gens: stats.generations })}</span>
              </div>
            </div>
            <div className="topbar-right">
              <button className="ws-search" onClick={() => setSearchOpen(true)} aria-label={t("palette.label")}>
                <Search size={16} />
                <span className="hide-md">{t("spub.search")}</span>
                <kbd className="hide-md">⌘K</kbd>
              </button>
              <span className="hide-sm"><LangToggle /></span>
              <a href="/" className="share-cta hide-phone">
                {t("spub.cta")} <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </header>
      )}

      <main className="ws-body">
        <div className="ws-canvas">
          {/* Mounted once the page state holds the payload: a parent update during TreeView's first frames would
              re-run its relayout before its size settles. */}
          {cover === "gone" && ready && (
            <TreeView
              people={share.people}
              relationships={share.relationships}
              coparents={share.coparents ?? []}
              variant="share"
              privateMarks={!!support?.full}
              view={mode}
              lineRootId={mode === "all" ? null : viewRoot}
              mainRootId={mainRoot}
              centredId={selectedId != null ? viewRoot : null}
              selectedId={shownId}
              onSelect={(id) => select(id)}
              onOpen={(id) => select(id)}
              onLayout={onTreeLayout}
              insets={{ top: 0, right: isPhone ? 0 : PANEL_W + PANEL_GAP * 2, bottom: isPhone ? SHEET_PEEK : 0, left: 0 }}
              cameraRef={camera}
              onCamera={(k) => setZoomK(k)}
              label={wordFill(words.canvas.label, { tree: share.tree.name })}
            />
          )}
          {cover === "gone" && (
            <>
              {/* Interim view switch and zoom bar (Task 14 places them for good). */}
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", top: 10, left: railW + 10, right: 10, padding: 6, overflowX: "auto", pointerEvents: "none" }}>
                <div style={{ width: "max-content", pointerEvents: "auto" }}>
                  <SegmentedControl label={words.viewsLabel} value={mode} onChange={setMode}
                    options={VIEW_ORDER.map((v) => ({ value: v, label: words.views[v] }))} />
                </div>
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", left: railW + 16, bottom: isPhone ? SHEET_PEEK + 12 + 48 + 12 : 16 }}>
                <Legend audience={support?.full ? "member" : "redacted"} leluhur={mode === "ancestors"} presentation={isPhone ? "sheet" : "popover"} />
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", right: 16 + (isPhone ? 0 : PANEL_W + PANEL_GAP * 2), bottom: isPhone ? SHEET_PEEK + 12 : 16 }}>
                <ZoomBar camera={camera} k={zoomK} showReadout={bp !== "phone"} />
              </div>
            </>
          )}
        </div>
        {cover === "gone" &&
          (isPhone ? (
            <BottomSheet
              expanded={sheetExpanded}
              onExpandedChange={setSheetExpanded}
              label={t("tree.panelLabel")}
              expandLabel={t("tree.showPanel")}
              collapseLabel={t("tree.hidePanel")}
            >
              {panel}
            </BottomSheet>
          ) : (
            <aside className="ws-panel" aria-label={t("tree.panelLabel")}>{panel}</aside>
          ))}
      </main>

      {cover !== "gone" && (
        <ShareCover share={share} stats={stats} founders={founders} onOpen={leaveCover} leaving={cover === "leaving"} />
      )}

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        people={share.people}
        relationships={share.relationships}
        onPickPerson={(id) => {
          leaveCover();
          focus(id);
        }}
        placeholder={t("spub.searchPlaceholder")}
      />
    </div>
  );
}
