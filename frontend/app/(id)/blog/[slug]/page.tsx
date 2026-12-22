import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard from "@/components/blog/ArticleCard";
import ArticleToc from "@/components/blog/ArticleToc";
import { BlogCta, BlogFooter, BlogNav } from "@/components/blog/BlogChrome";
import ReadTracker from "@/components/blog/ReadTracker";
import ShareButtons from "@/components/blog/ShareButtons";
import { absoluteImage, articleDate, articleUrl, readers, type ArticleData } from "@/lib/blog";
import { fetchArticle } from "@/lib/blog-server";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const a = await fetchArticle(slug);
  if (!a || a === "missing") return { title: "Artikel tidak ditemukan", robots: { index: false } };
  return {
    title: { absolute: `${a.seo_title} · ${SITE_NAME}` },
    description: a.excerpt,
    authors: [{ name: a.author_name }],
    alternates: { canonical: `/blog/${a.slug}` },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      url: `/blog/${a.slug}`,
      locale: "id_ID",
      title: a.seo_title,
      description: a.excerpt,
      publishedTime: a.published_at ?? undefined,
      modifiedTime: a.updated_at ?? undefined,
      section: a.category_label,
      authors: [a.author_name],
      // The image is opengraph-image.tsx: the title on the brand card, with the cover.
    },
    twitter: { card: "summary_large_image", title: a.seo_title, description: a.excerpt },
  };
}

function jsonLd(a: ArticleData) {
  const url = articleUrl(a.slug);
  const cover = absoluteImage(a.cover);
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: a.title,
        description: a.excerpt,
        url,
        mainEntityOfPage: url,
        inLanguage: "id-ID",
        datePublished: a.published_at,
        dateModified: a.updated_at,
        articleSection: a.category_label,
        author: { "@type": a.author_name.startsWith("Tim ") ? "Organization" : "Person", name: a.author_name },
        publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon-192.png` },
        ...(cover ? { image: [cover] } : { image: [`${url}/opengraph-image`] }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: a.title, item: url },
        ],
      },
    ],
  };
  // JSON in a <script> must not be able to close the tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** /blog/<slug>: the whole article in the server HTML, so search engines and
 * link previews read what people read. */
export default async function ArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const a = await fetchArticle(slug);
  if (a === "missing") notFound();
  if (!a) {
    return (
      <div className="lp bl-page" lang="id">
        <BlogNav />
        <main id="isi" className="lp-wrap bl-missing">
          <h1 className="lp-h2">Artikel belum bisa dimuat</h1>
          <p className="lp-lede">Coba muat ulang halaman sebentar lagi.</p>
          <Link href="/blog" className="btn">Ke semua artikel</Link>
        </main>
        <BlogFooter />
      </div>
    );
  }
  const sections = a.toc.filter((h) => h.level === 2);

  return (
    <div className="lp bl-page" lang="id">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(a) }} />
      <ReadTracker slug={a.slug} />
      <BlogNav />
      <article className="bl-article">
        <header className="lp-wrap bl-article-head">
          <nav className="bl-crumbs" aria-label="Lokasi">
            <Link href="/blog">Blog</Link> / <Link href={`/blog?kategori=${a.category}`}>{a.category_label}</Link>
          </nav>
          <h1 className="bl-title">{a.title}</h1>
          {a.excerpt && <p className="lp-lede bl-standfirst">{a.excerpt}</p>}
          <p className="bl-meta">
            {a.author_name} · <time dateTime={a.published_at ?? undefined}>{articleDate(a.published_at)}</time> ·{" "}
            {a.reading_minutes} menit baca
            {a.views != null && <> · {readers(a.views)}</>}
          </p>
          <ShareButtons slug={a.slug} title={a.title} excerpt={a.excerpt} />
        </header>
        {a.cover && (
          <figure className="lp-wrap bl-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.cover} alt={a.cover_alt || ""} />
          </figure>
        )}
        <div className={`lp-wrap bl-body-wrap${sections.length >= 3 ? " with-toc" : ""}`}>
          {sections.length >= 3 && (
            <ArticleToc toc={sections}>
              <ShareButtons slug={a.slug} title={a.title} excerpt={a.excerpt} />
            </ArticleToc>
          )}
          <div className="bl-prose-wrap">
            {/* Safe: rendered and escaped by the server (backend blog/markdown.py), never raw input. */}
            <div className="bl-prose" dangerouslySetInnerHTML={{ __html: a.html }} />
            <div className="bl-share-end">
              <p>Bermanfaat? Bagikan ke grup keluarga, siapa tahu ada yang sedang menelusuri leluhur juga.</p>
              <ShareButtons slug={a.slug} title={a.title} excerpt={a.excerpt} variant="block" />
            </div>
          </div>
        </div>
      </article>

      {a.related.length > 0 && (
        <section className="lp-wrap bl-related" aria-labelledby="bl-related">
          <h2 id="bl-related" className="lp-h2">Baca juga</h2>
          <div className="bl-grid">
            {a.related.map((r) => <ArticleCard key={r.slug} a={r} />)}
          </div>
        </section>
      )}
      <BlogCta />
      <BlogFooter />
    </div>
  );
}
