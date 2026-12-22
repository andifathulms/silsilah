import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard, { Byline } from "@/components/blog/ArticleCard";
import ArticleToc from "@/components/blog/ArticleToc";
import { BlogCta, BlogShell } from "@/components/blog/BlogChrome";
import ReadTracker from "@/components/blog/ReadTracker";
import ShareButtons from "@/components/blog/ShareButtons";
import ShareMenu from "@/components/blog/ShareMenu";
import Tag from "@/components/ui/Tag";
import { absoluteImage, articleUrl, updatedDate, type ArticleData } from "@/lib/blog";
import { fetchArticle } from "@/lib/blog-server";
import { COPY } from "@/lib/landing-copy";
import { buildKinRows } from "@/lib/landing-fixture";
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
      // The image is opengraph-image.tsx: the title on the flat brand card, no cover (BOARDS §12 G11).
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

/** Articles on "Adat & kekerabatan" end with the landing's kinship table: static, so the page carries none of the
 * tree's code (KinDemo no longer exists). Markup and classes of components/landing/KinshipSection.tsx. */
function KinshipBlock() {
  const s = COPY.id.kinship;
  return (
    <section className="card bl-kin" aria-labelledby="bl-kin-title">
      <Tag variant="contoh">Contoh</Tag>
      <h2 id="bl-kin-title" className="bl-h2">Coba: apa panggilan Anda untuk mereka?</h2>
      <p>Dilihat dari Citra, di Keluarga Besar Rahman.</p>
      {/* Explicit roles: below 760 the rows are grids, which would otherwise drop the table's semantics. */}
      <table className="ld-table ld-kin" role="table">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">{s.colPair}</th><th scope="col" role="columnheader">{s.colTerm}</th><th scope="col" role="columnheader">{s.colCall}</th></tr></thead>
        <tbody role="rowgroup">
          {buildKinRows("id", s.pair).map((r) => (
            <tr key={r.pair} role="row"><th scope="row" role="rowheader">{r.pair}</th><td role="cell">{r.term}</td><td role="cell" lang="id" className="ld-call">{r.call}</td></tr>
          ))}
        </tbody>
      </table>
      <a href="/" className="btn btn-text">Coba di pohon contoh</a>
    </section>
  );
}

/** /blog/<slug>: the whole article in the server HTML, so search engines and
 * link previews read what people read. */
export default async function ArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const a = await fetchArticle(slug);
  if (a === "missing") notFound();
  if (!a) {
    return (
      <BlogShell>
        <main id="isi" className="bl-main">
          <div className="bl-head">
            <h1 className="bl-h1">Artikel belum bisa dimuat</h1>
            <p className="bl-lede">Coba muat ulang halaman sebentar lagi.</p>
            <div><Link href="/blog" className="btn">Ke semua artikel</Link></div>
          </div>
        </main>
      </BlogShell>
    );
  }
  const sections = a.toc.filter((h) => h.level === 2);
  const updated = updatedDate(a);

  return (
    <BlogShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(a) }} />
      <ReadTracker slug={a.slug} />
      <main id="isi" className="bl-main">
        <article className="bl-article" aria-labelledby="bl-article-title">
          <header className="bl-article-head">
            <nav className="bl-crumbs" aria-label="Lokasi halaman">
              <ol>
                <li><Link href="/blog">Blog</Link><span aria-hidden="true">/</span></li>
                <li><Link href={`/blog?kategori=${a.category}`}>{a.category_label}</Link></li>
              </ol>
            </nav>
            <h1 id="bl-article-title" className="bl-h1">{a.title}</h1>
            {a.excerpt && <p className="bl-lede">{a.excerpt}</p>}
            <div className="bl-byrow">
              <Byline a={a} extra={updated ? <span>· Diperbarui {updated}</span> : null} />
              <ShareMenu slug={a.slug} title={a.title} />
            </div>
          </header>
          {a.cover && (
            <figure className="bl-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.cover} alt={a.cover_alt || ""} />
            </figure>
          )}
          <div className="bl-columns">
            {sections.length >= 2 && <ArticleToc toc={sections} />}
            <div className="bl-body">
              {/* Safe: rendered and escaped by the server (backend blog/markdown.py), never raw input. */}
              <div className="bl-prose" dangerouslySetInnerHTML={{ __html: a.html }} />
              <ShareButtons slug={a.slug} title={a.title} excerpt={a.excerpt} />
            </div>
          </div>
        </article>

        {a.category === "tradisi" && <KinshipBlock />}

        {a.related.length > 0 && (
          <section className="bl-related" aria-labelledby="bl-related-title">
            <h2 id="bl-related-title" className="bl-h2">Baca juga</h2>
            <div className="bl-grid">
              {a.related.slice(0, 3).map((r) => <ArticleCard key={r.slug} a={r} as="h3" />)}
            </div>
          </section>
        )}
        <BlogCta />
      </main>
    </BlogShell>
  );
}
