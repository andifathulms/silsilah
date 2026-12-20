import { num } from "./format";
import { SITE_URL } from "./site";

/** The blog's shapes (backend/blog/services.py) and helpers shared by the
 * server pages, the client widgets and the staff editor. */
export interface ArticleCardData {
  slug: string;
  title: string;
  category: string;
  category_label: string;
  excerpt: string;
  cover: string | null;
  cover_alt: string;
  published_at: string | null;
  updated_at: string | null;
  reading_minutes: number;
  author_name: string;
  /** Null until the article reaches the public threshold. */
  views: number | null;
}

export interface TocEntry {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface ArticleData extends ArticleCardData {
  html: string;
  toc: TocEntry[];
  seo_title: string;
  related: ArticleCardData[];
}

export interface ArticleList {
  count: number;
  page: number;
  pages: number;
  results: ArticleCardData[];
  categories: { key: string; label: string; count: number }[];
}

export interface ArticleIndexRow {
  slug: string;
  title: string;
  updated_at: string;
  published_at: string;
  description: string;
  category_label: string;
}

/** The API's public base as the browser sees it. */
export const PUBLIC_API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api").replace(/\/$/, "");

/** Absolute address of a blog image path (/api/blog/images/<id>/) for link
 * previews and feeds: the API's origin when it lives elsewhere (dev), the
 * site itself in production (same-origin /api). */
export function absoluteImage(path: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const origin = /^https?:\/\//.test(PUBLIC_API_BASE) ? new URL(PUBLIC_API_BASE).origin : SITE_URL;
  return `${origin}${path}`;
}

export const articleUrl = (slug: string) => `${SITE_URL}/blog/${slug}`;

/** The publishing day in WIB, where articles are written ("29 November 2026"). */
const DAY = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
export const articleDate = (iso: string | null) => (iso ? DAY.format(new Date(iso)) : "");

const COMPACT = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });
/** "120 pembaca", "1,2 rb pembaca"; empty below the public threshold. */
export const readers = (n: number | null) =>
  n == null ? "" : `${n < 1000 ? num(n) : COMPACT.format(n)} pembaca`;
