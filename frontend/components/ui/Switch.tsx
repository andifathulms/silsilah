"use client";

import { useId } from "react";
import type { CheckboxProps } from "./Checkbox";

export interface SwitchProps extends CheckboxProps {
  /** Words for the two states, shown at the end of the row: ["Aktif", "Mati"]. */
  stateWords?: [on: string, off: string];
}

/** Row 4: 52 x 32 switch in a 48 px row; it acts at once, without a save button. */
export default function Switch({ checked, onChange, label, help, disabled = false, reason, stateWords }: SwitchProps) {
  const id = useId();
  const explained = disabled && !!reason;
  const note = explained ? reason : help;
  return (
    <label className={`choice${disabled ? " is-off" : ""}`}>
      <span className="choice-control">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled && !explained}
          aria-disabled={explained || undefined}
          aria-describedby={note ? id : undefined}
          onChange={(e) => !explained && onChange(e.target.checked)}
        />
        <span className="switch-knob" aria-hidden />
      </span>
      <span className="choice-words">
        <span>{label}</span>
        {note && <span className="reason" id={id} aria-hidden>{note}</span>}
      </span>
      {stateWords && <span className="reason choice-state" aria-hidden>{stateWords[checked ? 0 : 1]}</span>}
    </label>
  );
}
