"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { LocateFixed, UserRound } from "lucide-react";
import Legend from "@/components/tree-view/Legend";
import ZoomBar from "@/components/tree-view/ZoomBar";
import BottomSheet, { type Detent } from "@/components/ui/BottomSheet";
import IconButton from "@/components/ui/IconButton";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useBreakpoint, type Breakpoint } from "@/lib/breakpoints";
import { familyTitle } from "@/lib/family-title";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { treeWords } from "@/lib/tree-words";
import type { PublicShare } from "@/lib/types";
import PublicProfile from "./PublicProfile";
import ShareList from "./ShareList";
import { useShare, type ShareListView } from "./ShareState";
import { TreeCanvasSkeleton } from "./TreeFrameSkeleton";

const TreeView = dynamic(() => import("@/components/tree-view/TreeView"), { ssr: false, loading: () => <TreeCanvasSkeleton /> });
const CommandPalette = dynamic(() => import("@/components/tree-view/CommandPalette"), { ssr: false });

type Insets = { top: number; right: number; bottom: number; left: number };
const INSETS: Record<Breakpoint, Insets> = {
  phone: { top: 16, right: 12, bottom: 212, left: 12 },
  tablet: { top: 16, right: 16, bottom: 80, left: 16 },
  desktop: { top: 16, right: 16, bottom: 80, left: 16 },
};
/** A tablet with the 400 px drawer open over the canvas. */
const INSETS_DRAWER: Insets = { top: 16, right: 416, bottom: 80, left: 16 };

/**
 * The frame under the top bar (05 Task 14; boards Share-phone frames 3-6, Share-desktop frames 2-3): the chip row, the
 * tree on phase 02's renderer, the zoom bar, and the person column (panel, drawer or sheet). Its own chunk: a cover
 * visit downloads it only when the visitor reaches for the cover's buttons (frame-code.ts).
 */
export default function ShareBody({ payload }: { payload: PublicShare }) {
  const { t, locale } = useI18n();
  const s = useShare();
  const bp = useBreakpoint();
  const tw = treeWords(locale);
  const [zoom, setZoom] = useState(1);
  const [detent, setDetent] = useState<Detent>("peek");
  const [pick, setPick] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const selected = s.selectedId != null && payload.people.some((p) => p.id === s.selectedId) ? s.selectedId : null;
  const drawer = bp === "tablet" && selected != null;

  // "Saya yang mana?": until 05 Task 18 the picker lives in the person's kinship card.
  useEffect(() => {
    if (s.sheet !== "picker") return;
    s.close();
    if (s.selectedId == null && s.mainRoot != null) s.select(s.mainRoot);
    setDetent("half");
    setPick((n) => n + 1);
  }, [s.sheet]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phone sheet: Escape and Back step down once; at the peek Back leaves the page (as the workspace, 03 B).
  useEffect(() => {
    if (bp !== "phone" || selected == null || detent === "peek") return;
    return pushLayer(() => setDetent(detent === "full" ? "half" : "peek"));
  }, [bp, selected, detent]);
  // Tablet drawer: Escape and Back close it.
  useEffect(() => {
    if (!drawer) return;
    return pushLayer(() => s.select(null));
  }, [drawer]); // eslint-disable-line react-hooks/exhaustive-deps
  // A first selection opens the sheet at its peek; another tap keeps the height.
  useEffect(() => {
    if (selected == null) setDetent("peek");
  }, [selected]);

  // "/" and Ctrl/⌘ + K open the search; Escape clears the selection when no layer is open (lib/layers.ts has it then).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        s.open("search");
      } else if (e.key === "Escape" && s.selectedId != null) {
        s.select(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s]);

  // The relation words on living cards, once a person is picked as "Anda" (kin words load with them).
  const [relationWords, setRelationWords] = useState<Map<number, string> | undefined>(undefined);
  useEffect(() => {
    if (s.me == null) return setRelationWords(undefined);
    let live = true;
    const me = s.me;
    void Promise.all([import("@/lib/kin-path"), import("@/lib/kin-words")]).then(([{ kinGraph, kinPath }, { kinCardWord }]) => {
      if (!live) return;
      const g = kinGraph(payload.people, payload.relationships);
      const map = new Map<number, string>();
      for (const p of payload.people) {
        if (!p.is_living) continue;
        const w = kinCardWord(kinPath(g, me, p.id), p, locale);
        if (w) map.set(p.id, w);
      }
      setRelationWords(map);
    });
    return () => {
      live = false;
    };
  }, [s.me, payload, locale]);

  const me = s.me;
  const anchor = me != null && (s.mode !== "lineage" || s.line.has(me)) ? me : s.selectedId != null ? s.viewRoot : null;
  const insets = drawer ? INSETS_DRAWER : INSETS[bp];
  const pohon = s.view === "pohon";
  const showMe = () => {
    if (me == null) return;
    if (pohon) return s.show(me);
    document.querySelector(`.sl [data-row="${me}"]`)?.scrollIntoView({ block: "center" });
  };

  const words = s.captions ? relationWords : undefined;
  const profile = (peek = false) =>
    selected != null && (
      <PublicProfile
        payload={payload}
        personId={selected}
        pick={pick}
        words={relationWords}
        peek={peek}
        onClose={() => s.select(null)}
        onSeePath={() => {
          setDetent("half");
          // The sheet has grown on the next frames: bring the kinship block up.
          window.setTimeout(() => document.querySelector(".person-sheet-kin, .kin-card")?.scrollIntoView({ block: "start" }), 50);
        }}
      />
    );
  const person = profile();

  return (
    <div className="share-body">
      <div className="share-chips" data-testid="share-chip-row">
        <SegmentedControl<ShareListView>
          label={t("view.label")}
          value={s.view}
          onChange={s.setView}
          options={[
            { value: "pohon", label: t("view.tree") },
            { value: "daftar", label: t("view.list") },
          ]}
        />
        {!s.support &&
          (me != null ? (
            <button type="button" className="btn" onClick={showMe}>
              <LocateFixed className="icon" aria-hidden />
              {tw.zoom.toMe}
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => s.open("picker")}>
              <UserRound className="icon" aria-hidden />
              {t("cover.whoAmI")}
            </button>
          ))}
        {pohon && (
          <Legend audience={s.support?.full ? "member" : "redacted"} leluhur={s.mode === "ancestors"} presentation={bp === "phone" ? "sheet" : "popover"} />
        )}
      </div>
      <div className="share-main">
        <div className="share-canvas">
          {!pohon && (
            <div className="sl-wrap">
              {/* Without JavaScript (or before the client takes over) the chosen person's profile stands above the list. */}
              {!mounted && selected != null && <section id="orang" className="sl-person">{person}</section>}
              <ShareList
                payload={payload}
                rootId={s.summary.root_id ?? s.mainRoot}
                locale={locale}
                members={!!s.support?.full}
                selectedId={selected}
                meId={me}
                onSelect={(id) => s.select(id)}
                words={words}
              />
            </div>
          )}
          {pohon && s.ready && (
            <TreeView
              people={payload.people}
              relationships={payload.relationships}
              coparents={payload.coparents ?? []}
              variant="share"
              privateMarks={!!s.support?.full}
              view={s.mode}
              lineRootId={s.mode === "all" ? null : s.viewRoot}
              mainRootId={s.summary.root_id}
              centredId={anchor}
              selectedId={selected}
              youId={me}
              onLayout={s.onTreeLayout}
              onSelect={(id) => s.select(id)}
              onOpen={(id) => s.select(id)}
              relationWords={words}
              insets={insets}
              cameraRef={s.camera}
              onCamera={(k) => setZoom(k)}
              label={familyTitle(s.summary.tree_name, locale)}
            />
          )}
          {pohon && !s.ready && <TreeCanvasSkeleton />}
          {pohon && (
            <div className={`share-zoom${drawer ? " is-drawer" : ""}`}>
              <ZoomBar camera={s.camera} k={zoom} showReadout={bp !== "phone"} />
            </div>
          )}
        </div>
        {bp === "desktop" && (
          <aside className="share-panel" data-testid="person-panel" aria-label={t("tree.panelLabel")}>
            {person || (
              <div className="share-pick">
                <h2>{t("panel.pickTitle")}</h2>
                <p>{t("panel.pickBody")}</p>
              </div>
            )}
          </aside>
        )}
        {drawer && (
          <aside className="share-panel is-drawer" data-testid="person-panel" aria-label={t("tree.panelLabel")}>
            <span className="share-drawer-close">
              <IconButton kind="close" label={t("common.close")} onClick={() => s.select(null)} />
            </span>
            {person}
          </aside>
        )}
      </div>
      {bp === "phone" && selected != null && (
        <BottomSheet detent={detent} onDetentChange={setDetent} label={t("tree.panelLabel")} testId="person-sheet">
          {profile(detent === "peek")}
        </BottomSheet>
      )}
      {s.sheet === "search" && (
        <CommandPalette
          open
          onClose={s.close}
          people={payload.people}
          relationships={payload.relationships}
          onPickPerson={(id) => {
            s.close();
            s.select(id, { centre: true });
          }}
          placeholder={t("spub.searchPlaceholder")}
          meId={me}
          selectedId={selected}
        />
      )}
    </div>
  );
}
