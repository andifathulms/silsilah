import { cache } from "react";
import { serverApiBase } from "./share-server";
import type { Patungan, PaymentStatus } from "./types";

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

/** A checkout's public status, for the page's header; null when unknown or unreachable. */
export const getPayment = cache(async (orderId: string): Promise<PaymentStatus | null> => {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(orderId)) return null;
  try {
    const res = await fetch(`${serverApiBase()}/payments/${encodeURIComponent(orderId)}/`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    return res.ok ? ((await res.json()) as PaymentStatus) : null;
  } catch {
    return null;
  }
});
