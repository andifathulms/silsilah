import { fetchArticleIndex } from "@/lib/blog-server";
import { articleUrl } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

export const revalidate = 900;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** /blog/rss.xml: the latest 30 articles. */
export async function GET() {
  const rows = (await fetchArticleIndex()).slice(0, 30);
  const items = rows
    .map((a) => {
      const link = articleUrl(a.slug);
      return (
        `<item><title>${esc(a.title)}</title><link>${esc(link)}</link><guid>${esc(link)}</guid>` +
        `<pubDate>${new Date(a.published_at).toUTCString()}</pubDate>` +
        `<category>${esc(a.category_label)}</category><description>${esc(a.description)}</description></item>`
      );
    })
    .join("");
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>` +
    `<title>Blog Jejak Silsilah</title><link>${SITE_URL}/blog</link>` +
    `<atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml"/>` +
    `<description>Cerita keluarga, adat dan kekerabatan, dan cara menelusuri leluhur.</description><language>id</language>` +
    `${items}</channel></rss>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" },
  });
}
