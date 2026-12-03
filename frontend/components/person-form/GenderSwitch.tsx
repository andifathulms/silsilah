"use client";

import { useI18n } from "@/lib/i18n";

/** Laki-laki or Perempuan; left empty when not known. Tapping the chosen one
 * again clears it. There is no third option. */
export default function GenderSwitch({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: string;
  onChange: (v: "" | "male" | "female") => void;
}) {
  const { t } = useI18n();
  const v = (value || "").toLowerCase();
  const current = v.startsWith("m") ? "male" : v.startsWith("f") || v.startsWith("w") ? "female" : "";
  return (
    <div className="seg-switch" role="radiogroup" aria-label={t("form.gender")} id={id}>
      {(["male", "female"] as const).map((g) => (
        <button
          key={g}
          type="button"
          role="radio"
          aria-checked={current === g}
          className={current === g ? "on" : ""}
          onClick={() => onChange(current === g ? "" : g)}
        >
          {t(`gender.${g}`)}
        </button>
      ))}
    </div>
  );
}
