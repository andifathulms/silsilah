import { API_BASE } from "./api-base";

/** After a deploy, a tab still running the old release asks for code files
 * that no longer exist. Reloading once fetches the new release. */
export function isStaleBuild(error: Error): boolean {
  const text = `${error?.name ?? ""} ${error?.message ?? ""}`;
  return /ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Importing a module script failed|failed to fetch dynamically/i.test(
    text
  );
}

const RELOAD_KEY = "silsilah_stale_reload";

/** Reload for a stale build, at most once a minute (so a real failure
 * can't loop). Returns true when it reloads. */
export function reloadForStaleBuild(error: Error): boolean {
  if (!isStaleBuild(error)) return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 60_000) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    /* storage blocked: still reload once */
  }
  window.location.reload();
  return true;
}

/** Tell the server what broke (shown to staff on /staf/sistem). Never throws. */
export function reportError(error: Error & { digest?: string }) {
  try {
    const body = JSON.stringify({
      message: `${error?.name ?? "Error"}: ${error?.message ?? ""}`.slice(0, 300),
      stack: (error?.stack ?? "").slice(0, 1500),
      digest: error?.digest ?? "",
      path: window.location.pathname,
    });
    const url = `${API_BASE}/client-errors/`;
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    else void fetch(url, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch {
    /* reporting must never break the error page */
  }
}
