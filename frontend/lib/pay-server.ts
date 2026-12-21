import { cache } from "react";
import { serverApiBase } from "./share-server";
import type { Patungan } from "./types";

/** A patungan for the page's metadata and its preview image, once per render; null when it is unknown or unreachable. */
export const getPatungan = cache(async (token: string): Promise<Patungan | null> => {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(token)) return null;
  try {
    const res = await fetch(`${serverApiBase()}/patungan/${encodeURIComponent(token)}/`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    return res.ok ? ((await res.json()) as Patungan) : null;
  } catch {
    return null;
  }
});
