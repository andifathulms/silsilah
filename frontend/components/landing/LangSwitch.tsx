"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { LANDING_PATH, type LandingLocale } from "@/lib/landing-copy";

/** EN/ID switch as real links (each language is its own indexable URL).
 * Clicking also saves the choice so the rest of the app follows it. */
export default function LangSwitch({ current }: { current: LandingLocale }) {
  const { setLocale } = useI18n();
  return (
    <nav className="lp-lang" aria-label="Language">
      {(["id", "en"] as const).map((l) => (
        <Link
          key={l}
          href={LANDING_PATH[l]}
          hrefLang={l}
          lang={l}
          aria-current={l === current ? "true" : undefined}
          onClick={() => setLocale(l)}
        >
          {l.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
