"use client";

import { useRef } from "react";
import type { LucideIcon } from "lucide-react";

export interface SegmentedControlProps<T extends string> {
  /** Name of the group for screen readers. */
  label: string;
  options: { value: T; label: string; icon?: LucideIcon; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
}

/** Row 5: one choice out of 2-4, all visible. One tab stop; arrows move and choose (WAI-ARIA radio group). */
export default function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    for (let n = 1; n <= options.length; n++) {
      const j = (i + step * n + options.length * n) % options.length;
      if (options[j].disabled) continue;
      onChange(options[j].value);
      refs.current[j]?.focus();
      return;
    }
  }
  // Nothing chosen yet: the first option that can be chosen takes the tab stop.
  const stop = options.some((o) => o.value === value) ? -1 : options.findIndex((o) => !o.disabled);
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || i === stop ? 0 : -1}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {o.icon && <o.icon className="icon" aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
