"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface Props {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Wider card for content-heavy panels (members, share links). */
  size?: "md" | "lg";
}

export default function Modal({ title, subtitle, onClose, children, size = "md" }: Props) {
  const { t } = useI18n();
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  // Rendered into <body>: a dialog opened from inside the top bar would
  // otherwise be pinned to the bar (its backdrop-filter makes it the
  // containing block for fixed elements) and hang off the top of the screen.
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  // Keep the latest onClose without re-running the focus effect on every
  // render (an inline arrow would pull focus back to the first field).
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!host) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeRef.current();
    }
    document.addEventListener("keydown", onKey);
    // Move focus into the dialog and restore it on close.
    const prev = document.activeElement as HTMLElement | null;
    const first = cardRef.current?.querySelector<HTMLElement>(
      "input, select, textarea, button:not(.modal-close)"
    );
    (first ?? cardRef.current)?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [host]);

  if (!host) return null;
  return createPortal(
    <div className="modal-overlay" onMouseDown={onClose}>
      <div
        ref={cardRef}
        className={`modal-card ${size === "lg" ? "lg" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div className="grow">
            <h3 id={titleId} className="modal-title">{title}</h3>
            {subtitle && <p className="modal-sub">{subtitle}</p>}
          </div>
          <button className="icon-btn sm ghost modal-close" onClick={onClose} aria-label={t("common.close")}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    host
  );
}
