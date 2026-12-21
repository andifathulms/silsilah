import { cache } from "react";
import { headers } from "next/headers";
import { serverApiBase } from "./share-server";
import type { JoinSummary } from "./types";

export type JoinLookup = { ok: true; summary: JoinSummary } | { ok: false; reason: "unknown" | "tooMany" | "failed" };

/** One lookup per render for the page, its metadata and its image. The visitor's address travels along: wrong codes are
 * counted per visitor, and without it every visitor would look like this server. */
export const getJoinSummary = cache(async (code: string): Promise<JoinLookup> => {
  if (!/^[A-Za-z0-9-]{6,40}$/.test(code)) return { ok: false, reason: "unknown" };
  const visitor = (await headers()).get("x-forwarded-for");
  try {
    const res = await fetch(`${serverApiBase()}/join/${encodeURIComponent(code)}/summary/`, {
      cache: "no-store", signal: AbortSignal.timeout(4000), headers: visitor ? { "X-Forwarded-For": visitor } : {},
    });
    if (res.ok) return { ok: true, summary: (await res.json()) as JoinSummary };
    return { ok: false, reason: res.status === 404 ? "unknown" : res.status === 429 ? "tooMany" : "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
});
