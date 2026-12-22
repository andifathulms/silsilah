"use client";

import { useId } from "react";
import { ArrowDown, ArrowLeftRight, ArrowUp, Heart, Lock, type LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { RelativeKind } from "@/lib/composer";

/** The four add entries, in this order everywhere (DECISIONS §9 rows 22, 23). */
export const ADD_KINDS: { kind: RelativeKind; icon: LucideIcon }[] = [
  { kind: "parent", icon: ArrowUp },
  { kind: "spouse", icon: Heart },
  { kind: "child", icon: ArrowDown },
  { kind: "sibling", icon: ArrowLeftRight },
];

export interface AddButtonProps {
  kind: RelativeKind;
  /** The person the bar or footer adds for; named by the surrounding group. */
  personName: string;
  onAdd: (kind: RelativeKind) => void;
  /** The action is impossible: shown as a second line; the button keeps focus and does nothing (§12.12). */
  reason?: string;
  /** The plan's limit: shown as a second line with `lock`; the button works and opens the upgrade sheet (§3.4). */
  locked?: string;
}

/**
 * One add entry of the context bar and the sheet's add footer. Its name is its visible word; the person comes from the
 * bar's or the footer's group name ("Tambah keluarga untuk Ahmad Rahman"), as the kit's contextBar and addFooter
 * recipes do. An aria-label "Tambah orang tua untuk …" would not start with the visible text, and with a reason line
 * would not contain it (owner ruling 2026-12-21, WCAG 2.5.3, axe label-content-name-mismatch).
 */
export default function AddButton({ kind, onAdd, reason, locked }: AddButtonProps) {
  const { t } = useI18n();
  const id = useId();
  const Icon = ADD_KINDS.find((k) => k.kind === kind)!.icon;
  const word = t(`add.${kind}`);
  const line = reason ?? locked;
  return (
    <button
      type="button"
      className={`btn add-btn${line ? " has-reason" : ""}`}
      aria-disabled={reason ? true : undefined}
      aria-describedby={line ? id : undefined}
      onClick={reason ? undefined : () => onAdd(kind)}
    >
      {locked ? <Lock className="icon" size={20} aria-hidden /> : <Icon className="icon" size={20} aria-hidden />}
      <span className="words">
        {word}
        {line && <span className="reason" id={id} aria-hidden="true">{line}</span>}
      </span>
    </button>
  );
}
