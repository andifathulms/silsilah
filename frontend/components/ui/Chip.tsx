"use client";

import { useId } from "react";
import { Check, type LucideIcon } from "lucide-react";

export interface ChipProps {
  selected?: boolean;
  onClick?: () => void;
  icon?: LucideIcon;
  count?: number;
  disabled?: boolean;
  /** Why it is disabled: a line beside the chip; the chip stays focusable and does nothing (DECISIONS §12.12). */
  reason?: string;
  children: React.ReactNode;
}

/** Row 7: a filter or a choice. 40 px to look at, 48 px to touch. Selected adds a check, never colour alone. */
export default function Chip({ selected = false, onClick, icon: Icon, count, disabled, reason, children }: ChipProps) {
  const reasonId = useId();
  const explained = !!disabled && !!reason;
  return (
    <button
      type="button"
      className={explained ? "chip-hit has-reason" : "chip-hit"}
      aria-pressed={selected}
      disabled={disabled && !explained}
      aria-disabled={explained || undefined}
      aria-describedby={explained ? reasonId : undefined}
      onClick={explained ? undefined : onClick}
    >
      <span className="chip">
        {selected ? <Check className="icon" aria-hidden /> : Icon && <Icon className="icon" aria-hidden />}
        {children}
        {count != null && <span className="n">{count}</span>}
      </span>
      {explained && <span className="reason" id={reasonId} aria-hidden>{reason}</span>}
    </button>
  );
}

export interface ChipGroupProps<T extends string | number> {
  label: string;
  multiple?: boolean;
  options: { value: T; label: string; count?: number; disabled?: boolean }[];
  value: T[];
  onChange: (v: T[]) => void;
}

/** A wrapping row of chips under one name. Single choice keeps exactly one selected. */
export function ChipGroup<T extends string | number>({ label, multiple = false, options, value, onChange }: ChipGroupProps<T>) {
  return (
    <div className="chip-group" role="group" aria-label={label}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <Chip
            key={o.value}
            selected={on}
            count={o.count}
            disabled={o.disabled}
            onClick={() => onChange(!multiple ? [o.value] : on ? value.filter((v) => v !== o.value) : [...value, o.value])}
          >
            {o.label}
          </Chip>
        );
      })}
    </div>
  );
}
