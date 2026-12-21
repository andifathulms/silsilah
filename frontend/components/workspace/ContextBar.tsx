"use client";

import { useI18n } from "@/lib/i18n";
import type { RelativeKind } from "@/components/relationship-form/AddRelativeForm";
import AddButton, { ADD_KINDS } from "./AddButton";

export interface ContextBarProps {
  personName: string;
  /** False from 1024 to 1279: the panel names the person (DECISIONS §12.10). */
  showLabel: boolean;
  onAdd: (kind: RelativeKind) => void;
  /** kind → why it is impossible ("Ayah dan ibu sudah ada"). */
  disabled?: Partial<Record<RelativeKind, string>>;
  /** kind → the plan's limit; the button works and opens the upgrade sheet. */
  locked?: Partial<Record<RelativeKind, string>>;
}

/** The one add entry on the desktop canvas (DECISIONS §9 row 22, §9.2): "Tambah untuk Ahmad Rahman:" and four buttons. It
 *  enters once; another selection only changes the name. */
export default function ContextBar({ personName, showLabel, onAdd, disabled, locked }: ContextBarProps) {
  const { t } = useI18n();
  return (
    <div
      role="toolbar"
      data-testid="context-bar"
      aria-label={t("add.familyFor", { name: personName })}
      className={"ctx-bar anim-pop-in" + (showLabel ? "" : " is-compact")}
    >
      {showLabel && <span className="label">{t("add.for", { name: personName })}</span>}
      {ADD_KINDS.map(({ kind }) => (
        <AddButton key={kind} kind={kind} personName={personName} onAdd={onAdd} reason={disabled?.[kind]} locked={locked?.[kind]} />
      ))}
    </div>
  );
}
