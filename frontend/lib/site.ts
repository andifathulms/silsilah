/** Site-wide constants shared by server metadata and the landing page. */

/** Public origin used for canonical URLs, hreflang, sitemap and OG images.
 * Set NEXT_PUBLIC_SITE_URL in each environment. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/$/, "");

export const SITE_NAME = "Jejak Silsilah";
/** Home-screen label only (public/manifest.webmanifest). */
export const SITE_SHORT_NAME = "Silsilah";

/** The public example tree (DECISIONS §10 #18), a path like "/share/{token}". Empty until the owner supplies one: the
 * hero then links to "Lihat cara kerjanya". */
export const SHOWCASE_SHARE_PATH = process.env.NEXT_PUBLIC_SHOWCASE_SHARE_PATH ?? "";
