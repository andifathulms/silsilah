import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import ArticleCard from "@/components/blog/ArticleCard";
import { BlogCta, BlogShell } from "@/components/blog/BlogChrome";
import { fetchArticles } from "@/lib/blog-server";
import { SITE_NAME } from "@/lib/site";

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
    openGraph: { type: "website", siteName: SITE_NAME, url: "/blog", locale: "id_ID", title: TITLE, description: DESCRIPTION },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  };
}

/** A category filter: a link, so each category is its own address and works without JavaScript. */
function CategoryLink({ href, current, label, count }: { href: string; current: boolean; label: string; count: number }) {
  return (
    <Link href={href} className="bl-chip" aria-current={current ? "page" : undefined}>
      <span>
        {current && <Check size={16} strokeWidth={1.75} aria-hidden="true" />}
        {label} <small>{count}</small>
      </span>
    </Link>
  );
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
  const [lead, rest] = !category && page === 1 ? [articles[0], articles.slice(1)] : [undefined, articles];
  const href = (p: number) => {
    const q = new URLSearchParams();
    if (category) q.set("kategori", category);
    if (p > 1) q.set("halaman", String(p));
    return q.size ? `/blog?${q}` : "/blog";
  };

  return (
    <BlogShell>
      <main id="isi" className="bl-main">
        <header className="bl-head">
          <h1 className="bl-h1">Blog Jejak Silsilah</h1>
          <p className="bl-lede">Ditulis tim Jejak Silsilah.</p>
        </header>

        {data && total > 0 && (
          <nav className="bl-chips" aria-label="Kategori">
            <CategoryLink href="/blog" current={!category} label="Semua" count={total} />
            {data.categories.filter((c) => c.count > 0).map((c) => (
              <CategoryLink key={c.key} href={`/blog?kategori=${c.key}`} current={category === c.key} label={c.label} count={c.count} />
            ))}
          </nav>
        )}

        {!data && (
          <div className="card bl-state">
            <h2 className="bl-h2">Blog belum bisa dimuat</h2>
            <p>Coba muat ulang halaman sebentar lagi.</p>
          </div>
        )}
        {data && !articles.length && (
          <div className="card bl-state">
            <h2 className="bl-h2">Belum ada artikel di sini</h2>
            <p>Sementara itu, <a href="/#how">lihat cara kerja Jejak Silsilah</a>.</p>
          </div>
        )}

        {lead && <ArticleCard a={lead} lead />}
        {rest.length > 0 && (
          <div className="bl-grid">
            {rest.map((a) => <ArticleCard key={a.slug} a={a} />)}
          </div>
        )}

        {data && data.pages > 1 && (
          <nav className="bl-pages" aria-label="Halaman">
            {page > 1 && (
              <Link className="btn" href={href(page - 1)} rel="prev">
                <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" /> Lebih baru
              </Link>
            )}
            <span>Halaman {page} dari {data.pages}</span>
            {page < data.pages && (
              <Link className="btn" href={href(page + 1)} rel="next">
                Lebih lama <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            )}
          </nav>
        )}

        <BlogCta />
      </main>
    </BlogShell>
  );
}
