"use client";

import { Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface RadioCardGroupProps<T extends string | number> {
  label: string;
  name: string;
  options: { value: T; title: string; text?: string | null; meta?: string }[];
  value: T | null;
  onChange: (v: T) => void;
}

/** Row 33: whole cards as radio buttons. Selected = 3 px edge, a check and "Dipilih". */
export default function RadioCardGroup<T extends string | number>({ label, name, options, value, onChange }: RadioCardGroupProps<T>) {
  const { t } = useI18n();
  return (
    <fieldset className="radio-cards">
      <legend className="label">{label}</legend>
      {options.map((o) => (
        <label key={o.value} className="radio-card">
          <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span className="words">
            <span className="title">{o.title}</span>
            {o.text && <span className="text">{o.text}</span>}
            {o.meta && <span className="text">{o.meta}</span>}
          </span>
          {o.value === value && <span className="picked" aria-hidden><Check className="icon" />{t("status.selected")}</span>}
        </label>
      ))}
    </fieldset>
  );
}
