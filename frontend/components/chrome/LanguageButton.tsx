"use client";

import Button from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";
import type { Locale } from "@/lib/locale";

/** One 48 px button with the other language's code ("EN"): `LanguageChoice variant="button"`, in a file of its own so
 *  the focused header (and the error screen over the share page) does not bring the segmented control along. */
export default function LanguageButton() {
  const { t, locale, setLocale } = useI18n();
  const other: Locale = locale === "id" ? "en" : "id";
  return (
    <Button onClick={() => setLocale(other)} aria-label={`${other.toUpperCase()}, ${t(other === "en" ? "lang.toEn" : "lang.toId")}`}>
      {other.toUpperCase()}
    </Button>
  );
}
