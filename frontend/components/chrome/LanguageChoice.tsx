"use client";

import SegmentedControl from "@/components/ui/SegmentedControl";
import LanguageButton from "@/components/chrome/LanguageButton";
import { useI18n } from "@/lib/i18n";
import type { Locale } from "@/lib/locale";

/** The language row: "Indonesia | English" (`segmented`), or one 48 px button with the other language's code
 *  (`button`). Both write through lib/locale.ts, so every label changes at once. */
export default function LanguageChoice({ variant }: { variant: "segmented" | "button" }) {
  const { t, locale, setLocale } = useI18n();
  if (variant === "button") return <LanguageButton />;
  return (
    <div className="field">
      <span className="label" aria-hidden>{t("lang.label")}</span>
      <SegmentedControl<Locale>
        label={t("lang.label")}
        value={locale}
        onChange={setLocale}
        options={[
          { value: "id", label: t("lang.id") },
          { value: "en", label: t("lang.en") },
        ]}
      />
    </div>
  );
}
