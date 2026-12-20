"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MQ } from "@/lib/breakpoints";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { DUR } from "@/lib/motion";
import { useMediaQuery } from "@/lib/useMediaQuery";
import Dialog from "./Dialog";
import IconButton from "./IconButton";
import { useExit } from "./useExit";

export interface PopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  title?: string;
  width?: number;
  children: React.ReactNode;
}

const GAP = 8;
const EDGE = 16;

/** Row 15: a floating panel beside its button, not modal. Escape, Back, the close button or a click elsewhere close
 *  it. Below 760 px it opens as a sheet. */
export default function Popover({ open, onClose, anchorRef, title, width = 400, children }: PopoverProps) {
  const { t } = useI18n();
  const wide = useMediaQuery(MQ.tablet);
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  const shown = open && wide;
  const exit = useExit(shown, DUR.exit * 0.75);

  useLayoutEffect(() => {
    if (!exit.mounted) return setAt(null);
    if (!shown) return; // leaving: it stays where it is
    function place() {
      const a = anchorRef.current?.getBoundingClientRect();
      const box = ref.current;
      if (!a || !box) return;
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      const left = Math.min(Math.max(EDGE, a.right - w > EDGE ? a.right - w : a.left), window.innerWidth - w - EDGE);
      const below = a.bottom + GAP;
      const top = below + h <= window.innerHeight - EDGE ? below : Math.max(EDGE, a.top - GAP - h);
      setAt({ left, top });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [shown, exit.mounted, anchorRef]);

  useEffect(() => {
    if (!shown) return;
    const anchor = anchorRef.current;
    const box = ref.current;
    (box?.querySelector<HTMLElement>("[data-autofocus]") ?? box)?.focus({ preventScroll: true });
    const off = pushLayer(() => close.current());
    function onDown(e: PointerEvent) {
      const target = e.target as Node;
      if (!box?.contains(target) && !anchor?.contains(target)) close.current();
    }
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      off();
      document.removeEventListener("pointerdown", onDown, true);
      if (box?.contains(document.activeElement) || document.activeElement === document.body) anchor?.focus();
    };
  }, [shown, anchorRef]);

  if (!wide) return <Dialog open={open} onClose={onClose} title={title ?? ""} auto>{children}</Dialog>;
  if (!exit.mounted) return null;
  return createPortal(
    <div
      ref={ref}
      inert={exit.leaving}
      className={`popover float${exit.leaving ? " is-leaving" : ""}`}
      role="dialog"
      aria-labelledby={title ? titleId : undefined}
      tabIndex={-1}
      style={{ width, left: at?.left ?? 0, top: at?.top ?? 0, visibility: at ? "visible" : "hidden" }}
    >
      {title && (
        <div className="popover-head">
          <h2 id={titleId}>{title}</h2>
          <IconButton kind="close" label={t("common.close")} onClick={onClose} />
        </div>
      )}
      <div className="popover-body">{children}</div>
    </div>,
    document.body
  );
}
