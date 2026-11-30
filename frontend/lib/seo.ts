import type { Metadata } from "next";
import { LANDING, LANDING_PATH, type LandingLocale } from "./landing-copy";
import { SITE_NAME } from "./site";

const OG_LOCALE: Record<LandingLocale, string> = { id: "id_ID", en: "en_US" };

/** Full metadata for one language of the landing page: canonical URL,
 * hreflang alternates, Open Graph and Twitter cards. */
export function landingMetadata(locale: LandingLocale): Metadata {
  const m = LANDING[locale].meta;
  const other: LandingLocale = locale === "id" ? "en" : "id";
  return {
    title: { absolute: m.title },
    description: m.description,
    alternates: {
      canonical: LANDING_PATH[locale],
      languages: {
        "id-ID": LANDING_PATH.id,
        en: LANDING_PATH.en,
        "x-default": LANDING_PATH.id,
      },
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: LANDING_PATH[locale],
      locale: OG_LOCALE[locale],
      alternateLocale: [OG_LOCALE[other]],
      title: m.title,
      description: m.description,
    },
    twitter: {
      card: "summary_large_image",
      title: m.title,
      description: m.description,
    },
  };
}
