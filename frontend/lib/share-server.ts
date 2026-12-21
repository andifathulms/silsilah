import { cache } from "react";
import { headers } from "next/headers";
import type { PublicShare, PublicShareSummary } from "./types";
import { DEFAULT_LOCALE, LOCALE_HEADER, isLocale, type Locale } from "./locale";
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

const TOKEN = /^[A-Za-z0-9_-]{8,64}$/;

type SummaryLookup = { summary: PublicShareSummary | null; problem: "gone" | "failed" | null };

/** One request per token and render, shared by metadata, page and preview image. */
const lookupSummary = cache(async (token: string): Promise<SummaryLookup> => {
  if (!TOKEN.test(token)) return { summary: null, problem: "gone" };
  try {
    const res = await fetch(`${serverApiBase()}/share/${token}/summary/`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) return { summary: (await res.json()) as PublicShareSummary, problem: null };
    return { summary: null, problem: res.status === 404 ? "gone" : "failed" };
  } catch {
    return { summary: null, problem: "failed" };
  }
});

/** Preview data for a share link, or null when it's gone or unreachable (getShareProblem says which). */
export const getShareSummary = cache(async (token: string): Promise<PublicShareSummary | null> => (await lookupSummary(token)).summary);

/** Why getShareSummary gave null: "gone" for a malformed token or a 404, "failed" for a timeout, a network error or
 * a server error; null when the link works. */
export const getShareProblem = cache(async (token: string): Promise<"gone" | "failed" | null> => (await lookupSummary(token)).problem);

/** The whole shared tree for the first render, or null when it can't be loaded in time (the client offers a retry). */
export const getSharePayload = cache(async (token: string): Promise<PublicShare | null> => {
  if (!TOKEN.test(token)) return null;
  try {
    const res = await fetch(`${serverApiBase()}/share/${token}/`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    return res.ok ? ((await res.json()) as PublicShare) : null;
  } catch {
    return null;
  }
});

/** The page's language as proxy.ts decided it (the `silsilah_locale` cookie or `?lang=`), for server components. */
export async function requestLocale(): Promise<Locale> {
  const value = (await headers()).get(LOCALE_HEADER);
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
