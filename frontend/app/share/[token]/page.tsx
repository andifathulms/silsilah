"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowRight, Eye, Lock, MousePointerClick, Search } from "lucide-react";
import { fetchPublicShare } from "@/lib/api";
import type { PublicPerson, PublicShare } from "@/lib/types";
import TreeView from "@/components/tree-view/TreeView";
import { useI18n } from "@/lib/i18n";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import LangToggle from "@/components/LangToggle";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import BottomSheet from "@/components/ui/BottomSheet";
import PublicProfile from "@/components/share/PublicProfile";
import CommandPalette from "@/components/tree-view/CommandPalette";
import { shareGraph } from "@/lib/share-family";

const PANEL_W = 340;
const PANEL_GAP = 12;
const SHEET_PEEK = 176;

/**
 * Anonymous, read-only view of a shared tree or branch. No auth: the token in
 * the URL is the capability. Living people are already redacted server-side.
 */
export default function PublicSharePage() {
  const params = useParams();
  const { t } = useI18n();
  const token = String(params.token);
  const isPhone = useMediaQuery(PHONE_QUERY);

  const [share, setShare] = useState<PublicShare | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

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

  useEffect(() => {
    fetchPublicShare(token)
      .then((s) => {
        setShare(s);
        // A link to one person (?p=<id>) opens on them.
        const asked = Number(new URLSearchParams(window.location.search).get("p"));
        const start = s.people.some((p) => p.id === asked) ? asked : s.root_person ?? s.people[0]?.id;
        if (start != null) setSelectedId(start);
        if (asked && start === asked) setFocusId(asked);
      })
      .catch((err) => setError(err.message));
  }, [token]);

  const graph = useMemo(
    () => (share ? shareGraph(share.people, share.relationships) : null),
    [share]
  );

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

  if (error)
    return (
      <div className="container join-wrap">
        <div className="card join-card">
          <div className="empty-icon"><Lock size={24} /></div>
          <p className="mb-0">{t("pub.invalidLink")}</p>
        </div>
      </div>
    );
  if (!share) return <div className="container muted">{t("common.loading")}</div>;

  const selected: PublicPerson | null =
    share.people.find((p) => p.id === selectedId) ?? null;

  const panel = (
    <>
      {selected && graph ? (
        <PublicProfile
          person={selected}
          graph={graph}
          treeName={share.tree.name}
          personUrl={personUrl(selected.id)}
          onSelect={focus}
        />
      ) : (
        <div className="panel-empty">
          <div className="empty-icon"><MousePointerClick size={24} /></div>
          <p className="muted mb-0">{t("pub.selectPerson")}</p>
        </div>
      )}
      <p className="ws-foot muted text-xs">
        {t("pub.madeWith")} <strong>Silsilah</strong> {t("pub.startFree")}
      </p>
    </>
  );

  return (
    <div className="workspace">
      <header className="topbar wide">
        <div className="topbar-inner">
          <div className="topbar-left">
            <a href="/login" className="brand brand-compact" aria-label="Silsilah">
              <Logo size={22} />
            </a>
            <div className="topbar-context">
              <h1 className="ws-title truncate">{share.tree.name}</h1>
              <span className="badge hide-sm">
                <Eye size={12} /> {t("pub.readonly")}
                {share.scope === "branch" ? t("pub.branch") : ""}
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
            <a href="/login" className="btn primary sm">
              {t("pub.buildYours")} <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </header>

      <main className="ws-body">
        <div className="ws-canvas">
          <TreeView
            people={share.people}
            relationships={share.relationships}
            variant="share"
            mainId={focusId ?? share.root_person}
            selectedId={selectedId}
            onSelect={select}
            insetRight={isPhone ? 0 : PANEL_W + PANEL_GAP * 2}
            insetBottom={isPhone ? SHEET_PEEK : 0}
          />
        </div>
        {isPhone ? (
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
        )}
      </main>
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        people={share.people}
        actions={[]}
        onPickPerson={focus}
        placeholder={t("spub.searchPlaceholder")}
      />
    </div>
  );
}
