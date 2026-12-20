"use client";

import { useId } from "react";
import { Check } from "lucide-react";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  help?: string;
  disabled?: boolean;
  /** Why it is disabled: replaces `help`; the box keeps focus and does nothing (DECISIONS §12.12). */
  reason?: string;
}

/** Row 4: 24 px box in a 48 px row; the whole row is the target. */
export default function Checkbox({ checked, onChange, label, help, disabled = false, reason }: CheckboxProps) {
  const id = useId();
  const explained = disabled && !!reason;
  const note = explained ? reason : help;
  return (
    <label className={`choice${disabled ? " is-off" : ""}`}>
      <span className="choice-control">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled && !explained}
          aria-disabled={explained || undefined}
          aria-describedby={note ? id : undefined}
          onChange={(e) => !explained && onChange(e.target.checked)}
        />
        <Check className="icon" aria-hidden />
      </span>
      <span className="choice-words">
        <span>{label}</span>
        {note && <span className="reason" id={id} aria-hidden>{note}</span>}
      </span>
    </label>
  );
}
