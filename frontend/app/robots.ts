import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Signed-in app pages aren't worth crawling. /share, /join and /login stay
 * crawlable on purpose: they carry an X-Robots-Tag noindex header (see
 * next.config.js), and a crawler has to fetch a page to see that. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/trees/", "/pay/", "/checkout/", "/staf/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
