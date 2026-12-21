"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Lock, RotateCw, Search, Sprout } from "lucide-react";
import { ApiError, fetchPublicShare } from "@/lib/api";
import type { PublicPerson, PublicShare } from "@/lib/types";
import TreeView, { type TreeCameraHandle, type TreeViewMode } from "@/components/tree-view/TreeView";
import { treeWords, wordFill } from "@/lib/tree-words";
import Legend from "@/components/tree-view/Legend";
import ZoomBar from "@/components/tree-view/ZoomBar";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useBreakpoint } from "@/lib/breakpoints";
import { stamp } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import LangToggle from "@/components/LangToggle";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import BottomSheet from "@/components/ui/BottomSheet";
import CommandPalette from "@/components/tree-view/CommandPalette";
import { defaultRoot, familyGraph } from "@/lib/lineage";
import { shareGraph, treeStats } from "@/lib/share-family";
import PublicProfile from "./PublicProfile";
import ShareCover from "./ShareCover";
import KinshipCard from "./KinshipCard";

const VIEW_ORDER: TreeViewMode[] = ["lineage", "all", "ancestors", "descendants"];
const PANEL_W = 340;
const PANEL_GAP = 12;
const SHEET_PEEK = 176;

const coverKey = (token: string) => `silsilah_share_seen_${token}`;

/**
 * Anonymous, read-only view of a shared tree or branch. No auth: the token in
 * the URL is the capability. Living people are already redacted server-side.
 */
export default function ShareView({
  token,
  load,
  support,
}: {
  token: string;
  /** Where the tree comes from; the public share link by default. */
  load?: () => Promise<PublicShare & { expires_at?: string | null }>;
  /** Staff support view (/staf/bantuan): no cover, no sign-up prompts. */
  support?: { backHref: string; full?: boolean };
}) {
  const { t, locale } = useI18n();
  const words = treeWords(locale);
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [view, setView] = useState<TreeViewMode>("lineage");
  const cameraRef = useRef<TreeCameraHandle>(null);
  const [zoomK, setZoomK] = useState(1);
  const bp = useBreakpoint();
  /** The generation rail's width (DECISIONS §8.8): the interim controls keep clear of it. */
  const railW = bp === "desktop" ? 64 : 36;

  const [share, setShare] = useState<PublicShare | null>(null);
  // "gone": revoked or mistyped link; "failed": couldn't reach the server.
  const [error, setError] = useState<"gone" | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // "show" → cover up; "leaving" → fading out; "done" → tree only.
  const [cover, setCover] = useState<"show" | "leaving" | "done">("done");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    (load ? load() : fetchPublicShare(token))
      .then((s) => {
        setShare(s);
        const until = (s as { expires_at?: string }).expires_at;
        if (until) setExpiresAt(until);
        // A link to one person (?p=<id>) opens on them, without the cover.
        const asked = Number(new URLSearchParams(window.location.search).get("p"));
        const deep = s.people.some((p) => p.id === asked);
        const start = deep ? asked : s.root_person ?? s.main_root ?? s.people[0]?.id;
        if (start != null) setSelectedId(start);
        if (deep) setFocusId(asked);
        let seen = false;
        try {
          seen = window.localStorage.getItem(coverKey(token)) === "1";
        } catch {
          /* private mode: show the cover each time */
        }
        if (!support && !deep && !seen && s.people.length > 0) setCover("show");
      })
      .catch((err) =>
        setError(err instanceof ApiError && (err.status === 404 || err.status === 403) ? "gone" : "failed")
      );
  }, [token, attempt, load, !!support]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const graph = useMemo(() => (share ? shareGraph(share.people, share.relationships) : null), [share]);
  const stats = useMemo(() => (graph ? treeStats(graph) : null), [graph]);
  const founders = useMemo(() => {
    if (!share || !graph) return [];
    const root =
      share.root_person ?? share.main_root ?? defaultRoot(familyGraph(share.people, share.relationships));
    if (root == null) return [];
    return [root, ...(graph.spouses.get(root) ?? [])]
      .map((id) => graph.byId.get(id))
      .filter(Boolean) as PublicPerson[];
  }, [share, graph]);

  function openTree() {
    setCover("leaving");
    try {
      window.localStorage.setItem(coverKey(token), "1");
    } catch {
      /* per-visitor convenience only */
    }
    setTimeout(() => setCover("done"), 380);
  }

  // Keep the address on the person being read, so it can be copied or refreshed.
  function select(id: number) {
    setSelectedId(id);
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("p", String(id));
      window.history.replaceState(null, "", u);
    } catch {
      /* the address is a convenience only */
    }
  }
  /** Select and bring into view (relative chips, search). */
  function focus(id: number) {
    select(id);
    setFocusId(id);
  }
  const personUrl = (id: number) =>
    typeof window === "undefined" ? `/share/${token}?p=${id}` : `${window.location.origin}/share/${token}?p=${id}`;

  if (error && support)
    return (
      <div className="share-dead">
        <div className="share-dead-card">
          <h1 className="share-dead-title">Sesi bantuan belum dibuka atau sudah berakhir</h1>
          <p className="share-dead-body">Buka lagi dari halaman pohon, dengan alasannya.</p>
          <div className="share-dead-actions"><a className="btn primary" href={support.backHref}>Kembali ke pohon</a></div>
        </div>
      </div>
    );
  if (error) return <DeadLink kind={error} onRetry={() => setAttempt((n) => n + 1)} />;
  if (!share || !graph || !stats)
    return (
      <div className="share-loading" aria-busy="true">
        <Logo size={28} />
        <span className="muted">{t("common.loading")}</span>
      </div>
    );

  const selected: PublicPerson | null = share.people.find((p) => p.id === selectedId) ?? null;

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
        <p className="ws-foot share-foot text-xs">
          {t("pub.madeWith")} <strong>Jejak Silsilah</strong> {t("pub.startFree")}{" "}
          <a href="/">{t("spub.cta")} →</a>
        </p>
      )}
    </>
  );

  return (
    <div className="workspace share-page">
      <header className="topbar wide">
        <div className="topbar-inner">
          <div className="topbar-left">
            {support ? (
              <a href={support.backHref} className="btn ghost sm" aria-label="Kembali ke pohon"><ArrowLeft size={16} /></a>
            ) : (
              <a href="/" className="brand brand-compact" aria-label="Jejak Silsilah">
                <Logo size={22} />
              </a>
            )}
            <div className="share-head">
              <h1 className="share-title truncate">{share.tree.name}</h1>
              <span className="share-meta num">
                {support ? (
                  <span className="support-flag">
                    <Lock size={12} />{" "}
                    {support.full
                      ? "Superadmin · pohon lengkap · hanya lihat · tercatat di log"
                      : "Mode bantuan · hanya lihat · data orang hidup disamarkan"}
                    {expiresAt && ` · sampai ${stamp(expiresAt, "id", { wib: true })}`}
                  </span>
                ) : (
                  <>
                    {t("spub.meta", { people: stats.people, gens: stats.generations })}
                    <span className="hide-sm"> · {t("pub.readonly")}</span>
                  </>
                )}
              </span>
            </div>
          </div>
          <div className="topbar-right">
            <button className="ws-search" onClick={() => setSearchOpen(true)} aria-label={t("palette.label")}>
              <Search size={16} />
              <span className="hide-md">{t("spub.search")}</span>
              <kbd className="hide-md">⌘K</kbd>
            </button>
            <span className="hide-sm"><LangToggle /></span>
            <ThemeToggle />
            {!support && (
              <a href="/" className="share-cta hide-phone">
                {t("spub.cta")} <ArrowRight size={14} />
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="ws-body">
        <div className="ws-canvas">
          {cover === "done" && (
            <TreeView
              people={share.people}
              relationships={share.relationships}
              coparents={share.coparents ?? []}
              variant="share"
              privateMarks={false}
              view={view}
              mainRootId={share.root_person ?? share.main_root}
              centredId={focusId ?? share.root_person}
              selectedId={selectedId}
              onSelect={(id) => id != null && select(id)}
              insets={{ top: 0, right: isPhone ? 0 : PANEL_W + PANEL_GAP * 2, bottom: isPhone ? SHEET_PEEK : 0, left: 0 }}
              cameraRef={cameraRef}
              onCamera={(k) => setZoomK(k)}
              label={wordFill(words.canvas.label, { tree: share.tree.name })}
            />
          )}
          {cover === "done" && (
            <>
              {/* Interim view switch and zoom bar (phase 05 places them for good). */}
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", top: 10, left: railW + 10, right: 10, padding: 6, overflowX: "auto", pointerEvents: "none" }}>
                <div style={{ width: "max-content", pointerEvents: "auto" }}>
                  <SegmentedControl label={words.viewsLabel} value={view} onChange={setView}
                    options={VIEW_ORDER.map((v) => ({ value: v, label: words.views[v] }))} />
                </div>
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", left: railW + 16, bottom: isPhone ? SHEET_PEEK + 12 + 48 + 12 : 16 }}>
                <Legend audience="redacted" leluhur={view === "ancestors"} presentation={isPhone ? "sheet" : "popover"} />
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", right: 16 + (isPhone ? 0 : PANEL_W + PANEL_GAP * 2), bottom: isPhone ? SHEET_PEEK + 12 : 16 }}>
                <ZoomBar camera={cameraRef} k={zoomK} showReadout={bp !== "phone"} />
              </div>
            </>
          )}
        </div>
        {cover === "done" &&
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

      {cover !== "done" && (
        <ShareCover share={share} stats={stats} founders={founders} onOpen={openTree} leaving={cover === "leaving"} />
      )}

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        people={share.people}
        relationships={share.relationships}
        onPickPerson={(id) => {
          if (cover !== "done") openTree();
          focus(id);
        }}
        placeholder={t("spub.searchPlaceholder")}
      />
    </div>
  );
}

/** A revoked or mistyped link is still opened by a relative: tell them how
 * to get a working one, and where Jejak Silsilah is if they want their own. */
function DeadLink({ kind, onRetry }: { kind: "gone" | "failed"; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div className="share-dead">
      <a href="/" className="brand" aria-label="Jejak Silsilah"><Logo size={26} /></a>
      <div className="share-dead-card">
        <div className="share-dead-icon" aria-hidden>
          {kind === "gone" ? <Sprout size={26} /> : <RotateCw size={24} />}
        </div>
        <h1 className="share-dead-title">{kind === "gone" ? t("dead.title") : t("dead.failedTitle")}</h1>
        <p className="share-dead-body">{kind === "gone" ? t("dead.body") : t("dead.failedBody")}</p>
        <div className="share-dead-actions">
          {kind === "gone" ? (
            <>
              <a className="btn" href="/login">{t("dead.login")}</a>
              <a className="btn primary" href="/">{t("dead.start")}</a>
            </>
          ) : (
            <button type="button" className="primary" onClick={onRetry}>
              <RotateCw size={16} /> {t("dead.retry")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
