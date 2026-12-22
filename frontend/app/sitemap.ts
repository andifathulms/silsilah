import type { MetadataRoute } from "next";
import { fetchArticleIndex } from "@/lib/blog-server";
import { LANDING_PATH } from "@/lib/landing-copy";
import { LEGAL_PAGES } from "@/lib/legal";
import { SITE_URL } from "@/lib/site";

// Rebuilt every 15 minutes, so a newly published article is listed without a deploy.
export const revalidate = 900;

const BUILT = new Date().toISOString();

/** The public landing pages (each listing its other-language twin), the blog
 * and every live article. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const abs = (path: string) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);
  const languages = { "id-ID": abs(LANDING_PATH.id), en: abs(LANDING_PATH.en) };
  const articles = await fetchArticleIndex();
  const newest = articles.reduce<string | undefined>((m, a) => (!m || a.updated_at > m ? a.updated_at : m), undefined);
  return [
    { url: abs(LANDING_PATH.id), lastModified: BUILT, changeFrequency: "weekly", priority: 1, alternates: { languages } },
    { url: abs(LANDING_PATH.en), lastModified: BUILT, changeFrequency: "weekly", priority: 0.8, alternates: { languages } },
    ...LEGAL_PAGES.flatMap(({ route }) =>
      (["id", "en"] as const).map((l) => ({
        url: abs(route[l]),
        changeFrequency: "yearly" as const,
        priority: 0.3,
        alternates: { languages: { "id-ID": abs(route.id), en: abs(route.en) } },
      })),
    ),
    { url: `${SITE_URL}/blog`, changeFrequency: "daily", priority: 0.7, ...(newest ? { lastModified: newest } : {}) },
    ...articles.map((a) => ({
      url: `${SITE_URL}/blog/${a.slug}`,
      lastModified: a.updated_at,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
