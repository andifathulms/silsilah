"use client";

import { useId } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface RadioCardGroupProps<T extends string | number> {
  label: string;
  name: string;
  /** `icon` 20 at the left; `disabled` with a `reason`: the card keeps focus, its text is the reason (§12.12). */
  options: { value: T; title: string; text?: string | null; meta?: string; icon?: LucideIcon; disabled?: boolean; reason?: string }[];
  value: T | null;
  onChange: (v: T) => void;
}

/** Row 33: whole cards as radio buttons. Selected = 3 px edge, a check and "Dipilih". */
export default function RadioCardGroup<T extends string | number>({ label, name, options, value, onChange }: RadioCardGroupProps<T>) {
  const { t } = useI18n();
  const uid = useId();
  return (
    <fieldset className="radio-cards">
      <legend className="label">{label}</legend>
      {options.map((o) => {
        const explained = !!o.disabled && !!o.reason;
        const why = `${uid}-${o.value}-why`;
        const Icon = o.icon;
        return (
          <label key={o.value} className={`radio-card${o.disabled ? " is-off" : ""}`}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={o.value === value}
              disabled={o.disabled && !explained}
              aria-disabled={explained || undefined}
              aria-describedby={explained ? why : undefined}
              onChange={() => !o.disabled && onChange(o.value)}
            />
            {Icon && <Icon className="radio-card-icon" size={20} aria-hidden />}
            <span className="words">
              <span className="title">{o.title}</span>
              {explained ? (
                <span className="text" id={why} aria-hidden>{o.reason}</span>
              ) : (
                o.text && <span className="text">{o.text}</span>
              )}
              {o.meta && <span className="text">{o.meta}</span>}
            </span>
            {o.value === value && <span className="picked" aria-hidden><Check className="icon" />{t("status.selected")}</span>}
          </label>
        );
      })}
    </fieldset>
  );
}
