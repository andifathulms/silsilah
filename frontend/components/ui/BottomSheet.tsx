"use client";

import { useRef, useState } from "react";

interface Props {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  label: string;
  expandLabel: string;
  collapseLabel: string;
  children: React.ReactNode;
}

/**
 * Phone bottom sheet with two snap points: "peek" (header + primary action)
 * and "expanded". Drag the handle, or tap it, to switch.
 */
export default function BottomSheet({
  expanded,
  onExpandedChange,
  label,
  expandLabel,
  collapseLabel,
  children,
}: Props) {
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
