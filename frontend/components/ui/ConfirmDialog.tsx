"use client";

import { useId } from "react";
import { useI18n } from "@/lib/i18n";
import Button from "./Button";
import Dialog from "./Dialog";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** One sentence on what happens (a node only for the typed confirmation of useFeedback().confirm). */
  body: React.ReactNode;
  confirmLabel: string;
  /** Default "Batal"; "Lanjut mengisi" for the dirty guard. */
  cancelLabel?: string;
  /** Outline danger, never a red fill (DECISIONS §3.8, §11.10). */
  danger?: boolean;
  /** Blocks the action until something else is true, e.g. a typed name. */
  disabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Row 34: "Batal" has the focus (the field, when something must be typed first), the action stands on the right. */
export default function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, danger, disabled, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useI18n();
  const id = useId();
  return (
    <Dialog
      open={open}
      role="alertdialog"
      describedBy={id}
      width={440}
      closeButton={false}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button onClick={onCancel} data-autofocus={!disabled || undefined}>{cancelLabel ?? t("common.cancel")}</Button>
          <Button variant={danger ? "danger" : "filled"} disabled={disabled} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div id={id}>{typeof body === "string" ? <p className="mb-0">{body}</p> : body}</div>
    </Dialog>
  );
}
