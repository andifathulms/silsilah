// Where the API is, and where its media is: a module of its own, so pages that only show pictures or report errors
// (the share page, the error screens) do not load the whole client of lib/api.ts.

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

/** The server serves media at the site root (e.g. /media/...), not under
 * /api — resolve a returned relative image path against the API origin. */
export function mediaUrl(path: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const origin = API_BASE.replace(/\/api\/?$/, "");
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}
