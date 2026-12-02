import type { PublicShareSummary } from "./types";
import { SITE_URL } from "./site";

/**
 * The API as the Next server reaches it. In production the browser uses the
 * same-origin /api, but the web container calls fl-api directly
 * (API_INTERNAL_URL); locally the public base is already absolute.
 */
export function serverApiBase(): string {
  const internal = process.env.API_INTERNAL_URL;
  if (internal) return internal.replace(/\/$/, "");
  const pub = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";
  return /^https?:\/\//.test(pub) ? pub.replace(/\/$/, "") : `${SITE_URL}${pub}`;
}

/** Preview data for a share link, or null when it's gone or unreachable. */
export async function fetchShareSummary(token: string): Promise<PublicShareSummary | null> {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  try {
    const res = await fetch(`${serverApiBase()}/share/${token}/summary/`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    return res.ok ? ((await res.json()) as PublicShareSummary) : null;
  } catch {
    return null;
  }
}
