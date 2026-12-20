/** Which share covers this browser has already left, so the server can send the tree straight away (spec-share §1.2).
 * The cookie holds short hashes, never a token: a token opens a family's tree. */
export const SEEN_COOKIE = "silsilah_seen";
const MAX = 20;
const KEY = /^[0-9a-f]{10}$/;

/** The first 10 hex characters of the token's SHA-256, the same in Node and in the browser. Null where the browser
 * offers no crypto.subtle (a page that is not https): the cover then simply shows again. */
export async function tokenKey(token: string): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null;
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
  return Array.from(hash.slice(0, 5), (b) => b.toString(16).padStart(2, "0")).join("");
}
export const readSeen = (value: string | undefined | null): string[] => (value ?? "").split(",").filter((k) => KEY.test(k)).slice(0, MAX);
export const addSeen = (value: string | undefined | null, key: string): string => [key, ...readSeen(value).filter((k) => k !== key)].slice(0, MAX).join(",");
export const dropSeen = (value: string | undefined | null, key: string): string => readSeen(value).filter((k) => k !== key).join(",");

export function cookieValue(all: string, name: string): string | null {
  const hit = all.split("; ").find((c) => c.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}
/** Browser only: remember (or forget) that this link's cover was left. */
export async function markSeen(token: string, seen = true): Promise<void> {
  const key = await tokenKey(token);
  if (!key) return;
  const now = cookieValue(document.cookie, SEEN_COOKIE);
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SEEN_COOKIE}=${encodeURIComponent(seen ? addSeen(now, key) : dropSeen(now, key))}; Path=/share; Max-Age=31536000; SameSite=Lax${secure}`;
}
