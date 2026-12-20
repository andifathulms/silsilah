// lib/locale.ts: the two languages and where the choice is kept (CONTRACTS §4.1, §7.1, §8.1). Indonesian is the
// default on every route. No React and no imports: proxy.ts, server components and node tests use it.

export type Locale = "id" | "en";
export const LOCALES = ["id", "en"] as const;
export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE = "silsilah_locale";
export const LOCALE_HEADER = "x-silsilah-lang";
export const LOCALE_COOKIE_MAX_AGE = 31_536_000; // one year, in seconds

export function isLocale(v: unknown): v is Locale {
  return v === "id" || v === "en";
}

/** Client only: remember the choice for the server (cookie) and other tabs (localStorage), and set <html lang>. */
export function writeLocale(l: Locale): void {
  if (typeof document === "undefined") return;
  document.cookie = `${LOCALE_COOKIE}=${l}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
  try {
    window.localStorage.setItem(LOCALE_COOKIE, l);
  } catch {
    /* storage blocked: the cookie is enough */
  }
  document.documentElement.lang = l;
}
