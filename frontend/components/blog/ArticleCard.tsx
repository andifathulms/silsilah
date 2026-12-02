import Link from "next/link";
import { articleDate, readers, type ArticleCardData } from "@/lib/blog";

/** One article as a card: cover, category, title, excerpt, date, reading time. */
export default function ArticleCard({ a, big = false }: { a: ArticleCardData; big?: boolean }) {
  return (
    <article className={`bl-card${big ? " big" : ""}`}>
      <Link href={`/blog/${a.slug}`} className="bl-card-cover" tabIndex={-1} aria-hidden="true">
        {a.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={a.cover} alt="" loading="lazy" />
        ) : (
          <span className="bl-card-blank" />
        )}
      </Link>
      <div className="bl-card-text">
        <span className="eyebrow">{a.category_label}</span>
        <h3><Link href={`/blog/${a.slug}`}>{a.title}</Link></h3>
        <p className="bl-card-excerpt">{a.excerpt}</p>
        <p className="bl-meta">
          {articleDate(a.published_at)} · {a.reading_minutes} menit baca
          {a.views != null && ` · ${readers(a.views)}`}
        </p>
      </div>
    </article>
  );
}
