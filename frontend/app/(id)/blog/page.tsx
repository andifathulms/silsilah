import type { Metadata } from "next";
import Link from "next/link";
import ArticleCard from "@/components/blog/ArticleCard";
import { BlogCta, BlogFooter, BlogNav } from "@/components/blog/BlogChrome";
import { fetchArticles } from "@/lib/blog-server";

const TITLE = "Blog Jejak Silsilah: cerita keluarga, adat, dan menelusuri leluhur";
const DESCRIPTION =
  "Kisah keluarga, istilah kekerabatan Nusantara, cara menelusuri leluhur, dan panduan menyusun pohon keluarga bersama.";

type Search = Promise<{ kategori?: string; halaman?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { kategori, halaman } = await searchParams;
  // Filtered and later pages point search engines back at the main list.
  const filtered = Boolean(kategori) || Number(halaman) > 1;
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: {
      canonical: "/blog",
      types: { "application/rss+xml": [{ url: "/blog/rss.xml", title: "Blog Jejak Silsilah" }] },
    },
    robots: filtered ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", siteName: "Jejak Silsilah", url: "/blog", locale: "id_ID", title: TITLE, description: DESCRIPTION },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  };
}

/** /blog: the newest article large, the rest as cards, filtered by
 * category (?kategori=) and paged (?halaman=), all server-rendered. */
export default async function BlogPage({ searchParams }: { searchParams: Search }) {
  const { kategori = "", halaman } = await searchParams;
  const page = Math.max(1, Number(halaman) || 1);
  const data = await fetchArticles({ kategori, page });
  const category = data?.categories.find((c) => c.key === kategori)?.key ?? "";
  const total = data?.categories.reduce((n, c) => n + c.count, 0) ?? 0;
  const articles = data?.results ?? [];
  const showLead = !category && page === 1;
  const [lead, ...rest] = showLead ? articles : [null, ...articles];
  const href = (p: number) => {
    const q = new URLSearchParams();
    if (category) q.set("kategori", category);
    if (p > 1) q.set("halaman", String(p));
    return q.size ? `/blog?${q}` : "/blog";
  };

  return (
    <div className="lp bl-page" lang="id">
      <BlogNav />
      <header className="bl-header">
        <div className="lp-wrap bl-header-inner">
          <span className="eyebrow">Blog</span>
          <h1 className="lp-h1">Cerita keluarga, adat, dan <em>leluhur</em></h1>
          <p className="lp-lede">
            Cara menelusuri leluhur, makna istilah kekerabatan di Nusantara, kisah keluarga, dan panduan menyusun pohon
            keluarga bersama. Ditulis tim Jejak Silsilah.
          </p>
        </div>
      </header>

      <main id="isi" className="lp-wrap bl-main">
        {data && total > 0 && (
          <nav className="bl-filter" aria-label="Kategori">
            <Link href="/blog" className="bl-chip" aria-current={!category ? "page" : undefined}>
              Semua <span className="count">{total}</span>
            </Link>
            {data.categories.filter((c) => c.count).map((c) => (
              <Link key={c.key} href={`/blog?kategori=${c.key}`} className="bl-chip" aria-current={category === c.key ? "page" : undefined}>
                {c.label} <span className="count">{c.count}</span>
              </Link>
            ))}
          </nav>
        )}

        {!data && <p className="bl-empty">Blog tidak bisa dimuat. Coba muat ulang halaman sebentar lagi.</p>}
        {data && !articles.length && (
          <p className="bl-empty">
            Belum ada artikel di sini. Sementara itu, <Link href="/">lihat cara kerja Jejak Silsilah</Link>.
          </p>
        )}

        {lead && <ArticleCard a={lead} big />}
        {rest.length > 0 && (
          <div className="bl-grid">
            {rest.map((a) => a && <ArticleCard key={a.slug} a={a} />)}
          </div>
        )}

        {data && data.pages > 1 && (
          <nav className="bl-pages" aria-label="Halaman">
            {page > 1 && <Link className="btn" href={href(page - 1)} rel="prev">← Lebih baru</Link>}
            <span className="muted">Halaman {page} dari {data.pages}</span>
            {page < data.pages && <Link className="btn" href={href(page + 1)} rel="next">Lebih lama →</Link>}
          </nav>
        )}
      </main>
      <BlogCta />
      <BlogFooter />
    </div>
  );
}
