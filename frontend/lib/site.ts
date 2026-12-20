/** Site-wide constants shared by server metadata and the landing page. */

/** Public origin used for canonical URLs, hreflang, sitemap and OG images.
 * Set NEXT_PUBLIC_SITE_URL in each environment. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/$/, "");

export const SITE_NAME = "Jejak Silsilah";
/** Home-screen label only (public/manifest.webmanifest). */
export const SITE_SHORT_NAME = "Silsilah";

/** Fallback prices for when the catalog API is unreachable (and for the
 * server render). Keep in sync with backend/billing/plans.py, which is the
 * source of truth; the landing page swaps in live catalog prices on load. */
export const FALLBACK_PRICES = {
  keluarga_year: 249_000,
  keluarga_month: 29_000,
  warisan: 1_490_000,
  paguyuban_500_year: 2_500_000,
} as const;

export type PriceCode = keyof typeof FALLBACK_PRICES;
