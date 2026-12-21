// app/login/next.ts: where a visitor goes after signing in (spec-share §4.2). Plain TypeScript: login-next.test.mjs
// imports it.

/** Field codes of the auth endpoints (CONTRACTS §6.3) → their sentence; anything else reads as "{field} perlu diisi." */
export const FIELD_KEY: Record<string, string> = {
  email_taken: "error.email_taken",
  invalid: "error.auth.email_invalid",
  password_too_short: "error.password_too_short",
  password_too_common: "error.password_too_common",
  password_entirely_numeric: "error.password_entirely_numeric",
};

/** A path on this site, or null: "/trees/3", never "//evil.example" or "https:…". */
export function safeNext(v: string | string[] | undefined): string | null {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : null;
}

/** The parsed object of a stored JSON value, or null. */
function readJson(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Where a visitor who was sent to sign in wanted to go. The share join wins: it was started last. */
export function pendingPath(): string | null {
  const share = readJson(window.localStorage.getItem("silsilah_pending_share_join"));
  if (share && typeof share.token === "string") return `/share/${share.token}?gabung=1`;
  const raw = window.localStorage.getItem("silsilah_pending_invite");
  const invite = readJson(raw);
  const code = invite ? invite.code : raw; // before phase 05 the key held the bare code
  return typeof code === "string" && code ? `/join/${encodeURIComponent(code)}` : null;
}

/** The family a waiting invitation or share join leads to: its name, "" when only a bare code is stored, null when
 *  nothing waits. */
export function pendingTreeName(): string | null {
  for (const key of ["silsilah_pending_share_join", "silsilah_pending_invite"]) {
    const raw = window.localStorage.getItem(key);
    if (!raw) continue;
    const v = readJson(raw);
    return v && typeof v.tree_name === "string" ? v.tree_name : "";
  }
  return null;
}
