import { serverApiBase } from "./share-server";
import type { ArticleData, ArticleIndexRow, ArticleList } from "./blog";

/** Blog reads made by the Next server. Cached for a few minutes, so a new or
 * edited article shows up shortly without a deploy. Null when the API is
 * unreachable (the build runs without one). */
async function get<T>(path: string, revalidate = 300): Promise<{ ok: true; data: T } | { ok: false; status: number }> {
  try {
    const res = await fetch(`${serverApiBase()}${path}`, {
      next: { revalidate, tags: ["blog"] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, status: 0 };
  }
}

export async function fetchArticles(params: { kategori?: string; page?: number }): Promise<ArticleList | null> {
  const q = new URLSearchParams();
  if (params.kategori) q.set("kategori", params.kategori);
  if (params.page && params.page > 1) q.set("page", String(params.page));
  const res = await get<ArticleList>(`/blog/${q.size ? `?${q}` : ""}`);
  return res.ok ? res.data : null;
}

/** The article, "missing" when it isn't live, or null when the API is down. */
export async function fetchArticle(slug: string): Promise<ArticleData | "missing" | null> {
  if (!/^[-a-z0-9]{1,120}$/.test(slug)) return "missing";
  const res = await get<ArticleData>(`/blog/${slug}/`);
  if (res.ok) return res.data;
  return res.status === 404 ? "missing" : null;
}

export async function fetchArticleIndex(): Promise<ArticleIndexRow[]> {
  const res = await get<ArticleIndexRow[]>("/blog/index/", 900);
  return res.ok ? res.data : [];
}

/** Bytes of a blog image fetched server-side (for the share card), or null. */
export async function fetchImageDataUrl(path: string | null): Promise<string | null> {
  if (!path || !path.startsWith("/api/blog/images/")) return null;
  const origin = serverApiBase().replace(/\/api$/, "");
  try {
    const res = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(4000), redirect: "follow" });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !/^image\/(png|jpeg)/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}
