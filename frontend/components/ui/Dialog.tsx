"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { DUR, prefersReducedMotion } from "@/lib/motion";
import Button from "./Button";
import IconButton from "./IconButton";

/** Sent on window when a dialog opens or is gone, so a toast can move into the top dialog (a modal makes everything
 *  outside itself inert). */
export const LAYERS_EVENT = "silsilah:layers";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** 560 for forms, 440 for a question, 640 only for merging duplicates. */
  width?: 640 | 560 | 440;
  /** Sticky; the filled action on the right. */
  footer?: React.ReactNode;
  /** Closing while this returns true first asks "Buang perubahan?" (spec-editor §6.3). */
  isDirty?: () => boolean;
  children: React.ReactNode;
}

/** Internal options for ConfirmDialog, Menu and Popover; pages use DialogProps only. */
interface InnerProps extends DialogProps {
  role?: "alertdialog";
  describedBy?: string;
  /** Below 760 only as tall as its content. */
  auto?: boolean;
  closeButton?: boolean;
}

const FIRST = "input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled)";

/** Row 13. A native <dialog>: top layer, focus kept inside, focus back to the opener on close. Below 760 px it is a
 *  sheet from the bottom. Escape, Back, the scrim and the close button all run the same `ask`. */
export default function Dialog({
  open, onClose, title, width = 560, footer, isDirty, children, role, describedBy, auto, closeButton = true,
}: InnerProps) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [shown, setShown] = useState(open);
  const [asking, setAsking] = useState(false);
  const latest = useRef({ onClose, isDirty });
  useEffect(() => {
    latest.current = { onClose, isDirty };
  });

  const ask = useCallback(() => {
    if (latest.current.isDirty?.()) setAsking(true);
    else latest.current.onClose();
  }, []);

  useEffect(() => {
    if (open) setShown(true);
  }, [open]);

  // Open: show, focus, register the layer.
  useEffect(() => {
    const el = ref.current;
    if (!open || !shown || !el) return;
    el.classList.remove("is-leaving");
    if (!el.open) el.showModal();
    const first = ["[data-autofocus]", FIRST, '[role="menuitem"]:not([aria-disabled="true"])']
      .map((q) => el.querySelector<HTMLElement>(q))
      .find(Boolean);
    (first ?? el).focus();
    window.dispatchEvent(new Event(LAYERS_EVENT));
    return pushLayer(ask);
  }, [open, shown, ask]);

  // Close: play the exit, then leave the top layer (which returns focus to the opener).
  useEffect(() => {
    const el = ref.current;
    if (open || !shown) return;
    setAsking(false);
    el?.classList.add("is-leaving");
    const phone = !window.matchMedia("(min-width: 760px)").matches;
    const wait = prefersReducedMotion() ? 0 : phone ? DUR.exit * 1.125 : DUR.exit;
    const id = setTimeout(() => {
      el?.close();
      setShown(false);
      window.dispatchEvent(new Event(LAYERS_EVENT));
    }, wait);
    return () => clearTimeout(id);
  }, [open, shown]);

  // Removed from the page while open: tell the toasts after the node is gone.
  useEffect(() => () => void setTimeout(() => window.dispatchEvent(new Event(LAYERS_EVENT)), 0), []);

  if (!shown) return null;
  return (
    <>
      <dialog
        ref={ref}
        className={`dialog${width === 440 ? " is-440" : width === 640 ? " is-640" : ""}${auto ? " is-auto" : ""}`}
        role={role}
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        onCancel={(e) => {
          if (e.target !== e.currentTarget) return;
          e.preventDefault(); // Android's back gesture arrives here
          ask();
        }}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) ask(); // the scrim
        }}
      >
        <div className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          {closeButton && <IconButton kind="close" label={t("common.close")} onClick={ask} />}
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </dialog>
      {asking && (
        <Dialog
          open
          role="alertdialog"
          width={440}
          closeButton={false}
          title={t("discard.title")}
          onClose={() => setAsking(false)}
          footer={
            <>
              <Button onClick={() => setAsking(false)} data-autofocus>{t("discard.keep")}</Button>
              <Button variant="danger" onClick={() => { setAsking(false); latest.current.onClose(); }}>{t("discard.confirm")}</Button>
            </>
          }
        >
          <p>{t("discard.body")}</p>
        </Dialog>
      )}
    </>
  );
}
