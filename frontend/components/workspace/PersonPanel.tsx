"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { DUR } from "@/lib/motion";
import { fullName } from "@/lib/people";
import IconButton from "@/components/ui/IconButton";
import SearchField from "@/components/ui/SearchField";
import { useExit } from "@/components/ui/useExit";
import PersonView from "./PersonView";
import type { WorkspaceState } from "./Workspace";

/** What the panel shows (spec-editor §2.5). Phase 03 builds `person` and, for ghosts, today's review card. */
export type PanelView = "person" | "composer" | "edit" | "marriage" | "link" | "review";

/**
 * The person panel (DECISIONS §9.2): 400 px, docked from 1024 and always there; on tablets a drawer over the right of
 * the canvas, only with a selection, without a scrim (the canvas stays in use).
 */
export default function PersonPanel({ ws, drawer }: { ws: WorkspaceState; drawer: boolean }) {
  const { t } = useI18n();
  const el = useRef<HTMLElement>(null);
  const selected = ws.selected;
  const open = !drawer || selected != null;
  const exit = useExit(open, DUR.exit);

  // While leaving, the drawer keeps showing the person it showed.
  const last = useRef(ws);
  if (selected) last.current = ws;
  const shown = selected ? ws : last.current;

  // A new person starts at the top. Focus does not move on a plain selection.
  useEffect(() => {
    if (el.current) el.current.scrollTop = 0;
  }, [ws.selectedId]);

  // The drawer is a layer: Escape and Back close it; focus that was inside goes back to the canvas.
  const select = ws.select;
  useEffect(() => {
    if (!drawer || selected == null) return;
    return pushLayer(() => {
      const inside = el.current?.contains(document.activeElement);
      select(null);
      if (inside) document.getElementById("pohon")?.focus();
    });
  }, [drawer, selected == null, select]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!exit.mounted) return null;
  const name = shown.selected ? fullName(shown.selected) : "";
  return (
    <aside
      ref={el}
      className={`wk-panel${drawer ? " is-drawer" : ""}${exit.leaving ? " is-leaving" : ""}`}
      data-testid="person-panel"
      aria-label={name ? t("panel.label", { name }) : t("panel.pickTitle")}
      inert={exit.leaving || undefined}
    >
      {drawer && (
        <div className="wk-panel-head">
          <IconButton kind="close" label={t("common.close")} onClick={() => {
            select(null);
            document.getElementById("pohon")?.focus();
          }} />
        </div>
      )}
      {shown.selected ? (
        <PersonView ws={shown} />
      ) : (
        <div className="pv-pick">
          <h2>{t("panel.pickTitle")}</h2>
          <p>{t("panel.pickBody")}</p>
          <SearchField placeholder={t("search.placeholder")} onOpen={ws.openSearch} />
        </div>
      )}
    </aside>
  );
}
