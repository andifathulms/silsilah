import type { Metadata } from "next";
import ShareView from "@/components/share/ShareView";
import { fetchShareSummary } from "@/lib/share-server";
import { SITE_NAME } from "@/lib/site";

type Params = { params: Promise<{ token: string }> };

/**
 * The link preview is what most of the family sees first (in WhatsApp), so
 * it names the family and its size. Indonesian, like the people sharing it.
 * The page itself stays noindex (next.config.js).
 */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  const s = await fetchShareSummary(token);
  if (!s) return { title: { absolute: SITE_NAME }, robots: { index: false, follow: false } };
  const title = `Pohon Keluarga ${s.tree_name}`;
  const facts = [`${s.people} orang`, s.generations ? `${s.generations} generasi` : "", s.since ? `sejak ${s.since}` : ""]
    .filter(Boolean)
    .join(" · ");
  const description = `${facts}. Lihat siapa saja keluarga kita di ${SITE_NAME}.`;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, locale: "id_ID" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharePage({ params }: Params) {
  const { token } = await params;
  return <ShareView token={token} />;
}
