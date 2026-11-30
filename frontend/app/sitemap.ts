import type { MetadataRoute } from "next";
import { LANDING_PATH } from "@/lib/landing-copy";
import { SITE_URL } from "@/lib/site";

/** Only the public landing pages, each listing its other-language twin. */
export default function sitemap(): MetadataRoute.Sitemap {
  const abs = (path: string) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);
  const languages = { "id-ID": abs(LANDING_PATH.id), en: abs(LANDING_PATH.en) };
  return [
    { url: abs(LANDING_PATH.id), changeFrequency: "weekly", priority: 1, alternates: { languages } },
    { url: abs(LANDING_PATH.en), changeFrequency: "weekly", priority: 0.8, alternates: { languages } },
  ];
}
