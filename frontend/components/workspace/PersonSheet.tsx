"use client";

import { useEffect } from "react";
import { Pencil } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { fullName } from "@/lib/people";
import BottomSheet, { type Detent } from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import type { RelativeKind } from "@/lib/composer";
import { OpenView } from "./PersonPanel";
import PersonView from "./PersonView";
import SheetAddFooter from "./SheetAddFooter";
import ReviewView from "./views/ReviewView";
import type { WorkspaceState } from "./Workspace";

export interface PersonSheetProps {
  ws: WorkspaceState;
  detent: Detent;
  onDetentChange: (d: Detent) => void;
  onAdd: (kind: RelativeKind) => void;
  disabled?: Partial<Record<RelativeKind, string>>;
  locked?: Partial<Record<RelativeKind, string>>;
}

/** The phone person sheet (DECISIONS §9 rows 14, 23): the person view in a sheet with three stops, the add buttons at
 *  its foot. Not modal: the tree stays live above it. */
export default function PersonSheet({ ws, detent, onDetentChange, onAdd, disabled, locked }: PersonSheetProps) {
  const { t } = useI18n();
  const person = ws.selected!;
  const name = fullName(person);
  const ghost = person.id < 0;
  const writes = ws.tree?.my_write_mode != null;
  const mine = ws.tree?.my_person === person.id;

  // Escape and the phone's Back step down once; at the peek Back leaves the page.
  useEffect(() => {
    if (detent === "peek") return;
    return pushLayer(() => onDetentChange(detent === "full" ? "half" : "peek"));
  }, [detent, onDetentChange]);

  if (ws.panelView === "review") return <ReviewView ws={ws} phone detent={detent} onDetentChange={onDetentChange} />;

  const expand = () => {
    onDetentChange("half");
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[data-testid="sheet-add-footer"] button:not([aria-disabled="true"])')?.focus()
      )
    );
  };

  const footer = (d: Detent) => (
    <SheetAddFooter
      personName={name}
      detent={d}
      onAdd={onAdd}
      disabled={disabled}
      locked={locked}
      onExpand={expand}
      aside={<Button icon={Pencil} onClick={() => void ws.openView({ view: "edit" })}>{t("panel.edit")}</Button>}
    />
  );

  return (
    <BottomSheet
      detent={detent}
      onDetentChange={onDetentChange}
      label={t("panel.label", { name })}
      modal={false}
      testId="person-sheet"
      footer={detent !== "peek" && writes && !ghost ? footer(detent) : undefined}
    >
      <div className="ps" data-detent={detent}>
        <PersonView ws={ws} detent={ghost ? undefined : detent} />
        {detent === "peek" && !ghost && (writes ? footer("peek") : (
          <div className="ps-peek">
            {mine ? (
              <Button icon={Pencil} onClick={() => void ws.openView({ view: "edit", mode: "edit" })}>{t("panel.editMine")}</Button>
            ) : (
              <Button variant="filled" onClick={() => void ws.openView({ view: "edit", mode: "suggest" })}>{t("suggest.button")}</Button>
            )}
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}

/** Phone: the composer, edit, marriage and link views are full modal sheets over the person sheet (phase 04 Task 16
 *  step 3, "Values" 3); review stays in the person sheet. After a save it closes and the person sheet stands at half. */
export function ViewSheet({ ws }: { ws: WorkspaceState }) {
  const v = ws.viewState.view;
  if (v === "person" || v === "review") return null;
  return <OpenView ws={ws} phone />;
}
