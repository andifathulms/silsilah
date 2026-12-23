import Link from "next/link";
import Tag from "@/components/ui/Tag";
import { articleDate, readers, type ArticleCardData } from "@/lib/blog";
import BlogCoverFallback from "./BlogCoverFallback";

/** Author, day, reading time and (above the public threshold) readers. No part breaks inside; the "·" between two parts
 * is drawn by CSS and never starts or ends a line. `extra` adds parts at the end ("Diperbarui …"). */
export function Byline({ a, extra }: { a: ArticleCardData; extra?: React.ReactNode }) {
  const count = readers(a.views);
  return (
    <p className="bl-byline">
      <span>{a.author_name}</span>
      <span><time dateTime={a.published_at ?? undefined}>{articleDate(a.published_at)}</time></span>
      <span>{a.reading_minutes} menit baca</span>
      {count && <span>{count}</span>}
      {extra}
    </p>
  );
}

/** One article as a card: the whole card is one link (one tab stop). Its name is its whole text, category first: a name
 * of the title alone would not start with the card's visible text (owner ruling 21 Dec, WCAG 2.5.3). `lead`: the newest
 * article on the first page of the index; `as`: h2 on the index, h3 under "Baca juga". */
export default function ArticleCard({ a, lead = false, as: Title = "h2" }: { a: ArticleCardData; lead?: boolean; as?: "h2" | "h3" }) {
  return (
    <article>
      <Link href={`/blog/${a.slug}`} className={`bl-card${lead ? " is-lead" : ""}`}>
        <div className="bl-card-cover">
          {a.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.cover} alt="" loading={lead ? undefined : "lazy"} />
          ) : (
            <BlogCoverFallback label={a.category_label} />
          )}
        </div>
        <div className="bl-card-text">
          {a.cover && <Tag>{a.category_label}</Tag>}
          <Title className="bl-card-title">{a.title}</Title>
          {a.excerpt && <p className="bl-card-excerpt">{a.excerpt}</p>}
          <Byline a={a} />
        </div>
      </Link>
    </article>
  );
}
