"use client";

import { useEffect, useState } from "react";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useI18n } from "@/lib/i18n";
import { readThemeChoice, setThemeChoice, type ThemeChoice as Choice } from "@/lib/theme";

/** The "Tema" row (DECISIONS §11.16): "Ikuti perangkat · Terang · Gelap", applied at once, no reload. */
export default function ThemeChoice() {
  const { t } = useI18n();
  const [choice, setChoice] = useState<Choice>("system");
  useEffect(() => setChoice(readThemeChoice()), []);
  return (
    <div className="field">
      <span className="label" aria-hidden>{t("theme.label")}</span>
      <SegmentedControl<Choice>
        label={t("theme.label")}
        value={choice}
        onChange={(c) => {
          setThemeChoice(c);
          setChoice(c);
        }}
        options={[
          { value: "system", label: t("theme.system") },
          { value: "light", label: t("theme.light") },
          { value: "dark", label: t("theme.dark") },
        ]}
      />
    </div>
  );
}
