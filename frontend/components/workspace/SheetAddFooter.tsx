"use client";

import { useId } from "react";
import { Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Detent } from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import type { RelativeKind } from "@/components/relationship-form/AddRelativeForm";
import AddButton, { ADD_KINDS } from "./AddButton";

export interface SheetAddFooterProps {
  personName: string;
  detent: Detent;
  onAdd: (kind: RelativeKind) => void;
  /** kind → why it is impossible ("Ayah dan ibu sudah ada"). */
  disabled?: Partial<Record<RelativeKind, string>>;
  /** kind → the plan's limit; the button works and opens the upgrade sheet. */
  locked?: Partial<Record<RelativeKind, string>>;
  /** "Tambah keluarga" at the peek raises the sheet to half, where the four buttons are. */
  onExpand: () => void;
  /** Beside "Tambah keluarga" at the peek (outline "Ubah"). */
  aside?: React.ReactNode;
}

/** The phone sheet's add footer (DECISIONS §9 row 23): one "Tambah keluarga" at the peek, the 2 x 2 grid from half up. */
export default function SheetAddFooter({ personName, detent, onAdd, disabled, locked, onExpand, aside }: SheetAddFooterProps) {
  const { t } = useI18n();
  const titleId = useId();
  if (detent === "peek") {
    return (
      <div className="ps-peek" data-testid="sheet-add-footer">
        <Button icon={Plus} onClick={onExpand}>{t("add.family")}</Button>
        {aside}
      </div>
    );
  }
  return (
    <div className="add-foot" data-testid="sheet-add-footer">
      <p id={titleId}>{t("add.familyFor", { name: personName })}</p>
      <div role="group" aria-labelledby={titleId}>
        {ADD_KINDS.map(({ kind }) => (
          <AddButton key={kind} kind={kind} personName={personName} onAdd={onAdd} reason={disabled?.[kind]} locked={locked?.[kind]} />
        ))}
      </div>
    </div>
  );
}
