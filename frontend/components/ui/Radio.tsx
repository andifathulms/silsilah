"use client";

import { useId } from "react";

export interface RadioGroupProps<T extends string | number> {
  label: string;
  options: { value: T; label: string; help?: string; disabled?: boolean; reason?: string }[];
  value: T | null;
  onChange: (v: T) => void;
}

/** Row 4: a named group of radio rows. Arrow keys are the browser's own. */
export default function RadioGroup<T extends string | number>({ label, options, value, onChange }: RadioGroupProps<T>) {
  const name = useId();
  return (
    <fieldset className="radio-group">
      <legend className="label">{label}</legend>
      {options.map((o) => {
        const explained = !!o.disabled && !!o.reason;
        const note = explained ? o.reason : o.help;
        const id = `${name}-${o.value}`;
        return (
          <label key={o.value} className={`choice${o.disabled ? " is-off" : ""}`}>
            <span className="choice-control">
              <input
                type="radio"
                name={name}
                checked={o.value === value}
                disabled={o.disabled && !explained}
                aria-disabled={explained || undefined}
                aria-describedby={note ? id : undefined}
                onChange={() => !explained && onChange(o.value)}
              />
              <span className="choice-dot" aria-hidden />
            </span>
            <span className="choice-words">
              <span>{o.label}</span>
              {note && <span className="reason" id={id} aria-hidden>{note}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
