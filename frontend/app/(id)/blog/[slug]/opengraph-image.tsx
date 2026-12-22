import { fetchArticle } from "@/lib/blog-server";
import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og-image";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Artikel di blog Jejak Silsilah";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await fetchArticle(slug);
  if (!a || a === "missing") return ogCard({ label: "Blog", title: "Blog Jejak Silsilah" });
  return ogCard({ label: `Blog · ${a.category_label}`, title: a.title, titleLines: 3, foot: a.author_name });
}
