"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { DUR, prefersReducedMotion } from "@/lib/motion";

export type Detent = "peek" | "half" | "full";
const ORDER: Detent[] = ["peek", "half", "full"];
const PEEK = 200;

export interface BottomSheetProps {
  detent: Detent;
  onDetentChange: (d: Detent) => void;
  label: string;
  /** With a scrim and focus inside; the person sheet is not modal: the tree stays live behind it. */
  modal?: boolean;
  /** Modal sheets: Escape, Back and the scrim call this instead of going to "peek". */
  onClose?: () => void;
  footer?: React.ReactNode;
  testId?: string;
  children: React.ReactNode;
}

/** Today's two-position props, until phases 03 and 05 move their callers (CONTRACTS §5.1 row 14). */
interface LegacyProps {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  label: string;
  expandLabel: string;
  collapseLabel: string;
  children: React.ReactNode;
}

export default function BottomSheet(props: BottomSheetProps | LegacyProps) {
  return "detent" in props ? <DetentSheet {...props} /> : <LegacySheet {...props} />;
}

/** The visible height of a detent: 200 px (never over 45 %), 50 %, 92 % of the window (DECISIONS §9 row 14). */
function heightOf(d: Detent, vh: number): number {
  return d === "peek" ? Math.min(PEEK, vh * 0.45) : vh * (d === "half" ? 0.5 : 0.92);
}

/** Row 14. The sheet is always 92 % tall and moves by translateY only; `--sheet-top` tells toasts and canvas controls
 *  how much of the screen it covers. */
function DetentSheet({ detent, onDetentChange, label, modal = false, onClose, footer, testId, children }: BottomSheetProps) {
  const { t } = useI18n();
  const [vh, setVh] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ id: number; y: number; t: number; moved: boolean } | null>(null);
  const el = useRef<HTMLElement>(null);

  useEffect(() => {
    const update = () => setVh(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const height = heightOf(detent, vh);
  // The content keeps the taller height until a shrinking sheet has arrived, so nothing jumps on the way.
  const [inner, setInner] = useState(height);
  useEffect(() => {
    if (height >= inner) return setInner(height);
    const id = setTimeout(() => setInner(height), prefersReducedMotion() ? 0 : DUR.move);
    return () => clearTimeout(id);
  }, [height, inner]);

  // A modal sheet covers the page with its scrim; the sheet under it keeps telling where its top is.
  useEffect(() => {
    if (modal) return;
    document.documentElement.style.setProperty("--sheet-top", `${Math.round(height)}px`);
    return () => document.documentElement.style.setProperty("--sheet-top", "0px");
  }, [height, modal]);

  const closeRef = useRef<() => void>(() => {});
  useEffect(() => {
    closeRef.current = onClose ?? (() => onDetentChange("peek"));
  });
  const layered = modal || detent === "full";
  useEffect(() => {
    if (!layered) return;
    return pushLayer(() => closeRef.current());
  }, [layered]);
  useEffect(() => {
    if (!modal) return;
    const opener = document.activeElement as HTMLElement | null;
    const target = el.current?.querySelector<HTMLElement>("[data-autofocus], input, select, textarea, button, a[href]");
    (target ?? el.current)?.focus();
    return () => opener?.focus?.();
  }, [modal]);

  function step(dir: 1 | -1) {
    const next = ORDER[ORDER.indexOf(detent) + dir];
    if (next) onDetentChange(next);
  }
  const bind = {
    onPointerDown(e: React.PointerEvent) {
      const onHandle = (e.target as Element).closest(".detent-handle");
      if (!onHandle && detent !== "peek") return; // the content scrolls
      start.current = { id: e.pointerId, y: e.clientY, t: e.timeStamp, moved: false };
    },
    onPointerMove(e: React.PointerEvent) {
      const s = start.current;
      if (!s || s.id !== e.pointerId) return;
      const dy = e.clientY - s.y;
      if (!s.moved && Math.abs(dy) < 6) return;
      if (!s.moved) {
        s.moved = true;
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
      }
      setDrag(dy);
    },
    onPointerUp(e: React.PointerEvent) {
      const s = start.current;
      start.current = null;
      setDrag(null);
      if (!s) return;
      if (!s.moved) {
        if ((e.target as Element).closest(".detent-handle")) step(detent === "full" ? -1 : 1);
        return;
      }
      const dy = e.clientY - s.y;
      const speed = dy / Math.max(1, e.timeStamp - s.t); // px per ms
      const aim = height - dy - speed * 120;
      const near = ORDER.reduce((a, b) => (Math.abs(heightOf(b, vh) - aim) < Math.abs(heightOf(a, vh) - aim) ? b : a));
      if (near !== detent) onDetentChange(near);
      else if (modal && onClose && dy > 80) onClose();
    },
    onPointerCancel() {
      start.current = null;
      setDrag(null);
    },
  };

  const full = heightOf("full", vh);
  const shift = Math.max(0, full - height + (drag ?? 0));
  return (
    <>
      {modal && <div className="scrim" aria-hidden onClick={() => closeRef.current()} />}
      <aside
        ref={el}
        className={`sheet detent-sheet${modal ? " is-modal" : ""}${drag !== null ? " is-dragging" : ""}`}
        role={modal ? "dialog" : undefined}
        aria-modal={modal || undefined}
        aria-label={label}
        data-detent={detent}
        data-testid={testId}
        tabIndex={-1}
        style={{ transform: vh ? `translateY(${shift}px)` : "translateY(100%)" }}
        {...bind}
      >
        <div className="detent-handle" aria-hidden><span className="handle" /></div>
        <button type="button" className="btn btn-dense detent-key" onClick={() => step(detent === "full" ? -1 : 1)}>
          {t(detent === "full" ? "sheet.collapse" : "sheet.expand")}
        </button>
        <div className="detent-view" style={{ height: Math.max(0, Math.max(inner, drag !== null ? full : 0) - 24) }}>
          <div className="detent-body">{children}</div>
          {footer}
        </div>
      </aside>
    </>
  );
}

/**
 * Legacy: phone bottom sheet with two snap points: "peek" (header + primary action)
 * and "expanded". Drag the handle, or tap it, to switch.
 */
function LegacySheet({
  expanded,
  onExpandedChange,
  label,
  expandLabel,
  collapseLabel,
  children,
}: LegacyProps) {
  const start = useRef<{ y: number; t: number } | null>(null);
  const [dragY, setDragY] = useState(0);

  function onPointerDown(e: React.PointerEvent) {
    start.current = { y: e.clientY, t: Date.now() };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!start.current) return;
    setDragY(e.clientY - start.current.y);
  }
  function onPointerUp(e: React.PointerEvent) {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    const dt = Date.now() - start.current.t;
    start.current = null;
    setDragY(0);
    if (Math.abs(dy) < 6 && dt < 300) {
      onExpandedChange(!expanded); // a tap
    } else if (dy < -40) {
      onExpandedChange(true);
    } else if (dy > 40) {
      onExpandedChange(false);
    }
  }

  // While dragging, follow the finger (clamped so it can't fly off).
  const offset = start.current ? Math.max(-240, Math.min(240, dragY)) : 0;

  return (
    <aside
      className={`ws-panel sheet ${expanded ? "expanded" : ""} ${start.current ? "dragging" : ""}`}
      aria-label={label}
      style={offset ? { transform: `translateY(${offset}px)` } : undefined}
    >
      <button
        className="sheet-handle"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          start.current = null;
          setDragY(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onExpandedChange(!expanded);
          }
        }}
        aria-expanded={expanded}
        aria-label={expanded ? collapseLabel : expandLabel}
      >
        <span />
      </button>
      <div className="sheet-body">{children}</div>
    </aside>
  );
}
