"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { DUR } from "@/lib/motion";
import { fullName } from "@/lib/people";
import RelativeComposer, { type RelativeComposerProps } from "@/components/relative-composer/RelativeComposer";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import PersonPicker, { usePersonIndex } from "@/components/ui/PersonPicker";
import SearchField from "@/components/ui/SearchField";
import { useExit } from "@/components/ui/useExit";
import PersonView from "./PersonView";
import EditView from "./views/EditView";
import LinkView from "./views/LinkView";
import MarriageView from "./views/MarriageView";
import ReviewView from "./views/ReviewView";
import ViewHeader from "./views/ViewHeader";
import type { WorkspaceState } from "./Workspace";

/** What the panel shows (spec-editor §2.5). Phase 03 builds `person` and, for ghosts, today's review card. */
export type PanelView = "person" | "composer" | "edit" | "marriage" | "link" | "review";

/**
 * The person panel (DECISIONS §9.2): 400 px, docked from 1024 and always there; on tablets a drawer over the right of
 * the canvas, only with a selection, without a scrim (the canvas stays in use). An open view (the composer) takes the
 * place of the person view, the content swapping by opacity only.
 */
export default function PersonPanel({ ws, drawer }: { ws: WorkspaceState; drawer: boolean }) {
  const { t } = useI18n();
  const el = useRef<HTMLElement>(null);
  const selected = ws.selected;
  const viewOpen = ws.panelView !== "person";
  const open = !drawer || selected != null || viewOpen;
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
      className={`wk-panel${drawer ? " is-drawer" : ""}${exit.leaving ? " is-leaving" : ""}${viewOpen ? " has-view" : ""}`}
      data-testid="person-panel"
      aria-label={name ? t("panel.label", { name }) : t("panel.pickTitle")}
      inert={exit.leaving || undefined}
    >
      {viewOpen ? (
        <OpenView ws={ws} phone={false} />
      ) : (
        <>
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
        </>
      )}
    </aside>
  );
}

/** The open view of the panel (desktop) or its full sheet (phone). */
export function OpenView({ ws, phone }: { ws: WorkspaceState; phone: boolean }) {
  switch (ws.panelView) {
    case "review":
      return <ReviewView ws={ws} phone={phone} />;
    case "composer":
      return <ComposerView ws={ws} phone={phone} />;
    case "edit":
      return <EditView ws={ws} phone={phone} />;
    case "marriage":
      return <MarriageView key={ws.viewState.relationshipId} ws={ws} phone={phone} />;
    case "link":
      return <LinkView key={ws.viewState.relationshipId} ws={ws} phone={phone} />;
    default:
      return null;
  }
}

/** The composer view of the panel (desktop) or its full sheet (phone): "untuk siapa?" first when nobody is chosen. */
export function ComposerView({ ws, phone }: { ws: WorkspaceState; phone: boolean }) {
  const index = usePersonIndex(ws.people, ws.relationships);
  const v = ws.viewState;
  const close = () => void ws.closeView();
  if (v.anchorId == null) return <WhoFor ws={ws} phone={phone} />;
  const anchor = ws.people.find((p) => p.id === v.anchorId) ?? null;
  const composer = (
    <RelativeComposer
      key={`${v.anchorId}-${v.kind ?? "choose"}`}
      preselect={v.preselect}
      treeId={ws.treeId}
      anchorId={v.anchorId}
      kind={v.kind}
      context={v.context}
      people={ws.people}
      relationships={ws.relationships}
      index={index}
      writeMode={ws.tree?.my_write_mode ?? null}
      entitlements={ws.tree?.entitlements}
      planName={ws.tree?.plan?.name}
      peopleCount={ws.people.length}
      ready={ws.status === "ready"}
      phone={phone}
      isOwner={ws.isOwner}
      initial={v.draft as RelativeComposerProps["initial"]}
      onSubmit={async (changes, summary, note, onRetrying) => {
        await ws.saveChanges(changes, { summary, note, onRetrying });
      }}
      onDirty={ws.setViewDirty}
      onCancel={close}
      onChangeParents={async (id: number) => {
        if (!(await ws.closeView())) return;
        ws.select(id, { centre: true });
        ws.openDialog("changeParents");
      }}
      onEditMarriage={(relId: number) => void ws.openView({ view: "marriage", relationshipId: relId })}
    />
  );
  if (phone) return composer;
  return (
    <div className="wk-view wk-swap" key={`composer-${v.anchorId}`}>
      <ViewHeader backLabel={anchor ? fullName(anchor) : undefined} onBack={close} onClose={close} />
      {composer}
    </div>
  );
}

/** "Tambah keluarga untuk siapa?" (BOARDS Composer 1): choose the person, then the composer goes on with them. */
function WhoFor({ ws, phone }: { ws: WorkspaceState; phone: boolean }) {
  const { t } = useI18n();
  const close = () => void ws.closeView();
  const pick = (id: number | null) => {
    if (id == null) return;
    const { kind, context } = ws.viewState;
    ws.select(id);
    void ws.openView({ view: "composer", anchorId: id, kind, context });
  };
  const foot = (
    <div className={`rc-foot${phone ? " is-phone" : ""}`}>
      <div className="rc-foot-row">
        <span className="rc-hint" />
        <div className="rc-foot-buttons">
          <Button size={phone ? 56 : 48} onClick={close}>{t("common.cancel")}</Button>
        </div>
      </div>
    </div>
  );
  const body = (
    <div className={`wk-whofor${phone ? " is-phone" : ""}`}>
      <div className="rc-scroll">
        <h3 className="h3 rc-title">{t("composer.whoFor")}</h3>
        <PersonPicker
          inline
          hideLabel
          autoFocus={!phone}
          label={t("composer.whoFor")}
          people={ws.people}
          relationships={ws.relationships}
          value={null}
          onChange={pick}
          recent={ws.recent}
          youId={ws.tree?.my_person ?? null}
        />
      </div>
      {!phone && foot}
    </div>
  );
  if (phone)
    return (
      <BottomSheet detent="full" onDetentChange={(d) => d !== "full" && close()} label={t("composer.whoFor")} modal onClose={close} footer={foot}>
        {body}
      </BottomSheet>
    );
  return (
    <div className="wk-view wk-swap">
      <ViewHeader onBack={close} onClose={close} />
      {body}
    </div>
  );
}
