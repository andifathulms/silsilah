// lib/theme.ts: light or dark ("Teduh"), one key, one rule for the always-light pages (DECISIONS §3.1,
// CONTRACTS §2.5). No imports.

export type ThemeChoice = "system" | "light" | "dark";
export const THEME_KEY = "silsilah_theme";

/** Pages that stay light whatever the stored choice says: the landing, blog, checkout, pay, login and join pages.
 *  A phase that adds an always-light route adds it here in the same commit. Used by THEME_SCRIPT too, so keep it a
 *  plain regular expression without flags. */
const ALWAYS_LIGHT = /^\/(en|blog|checkout|pay|login|join)(\/|$)|^\/$/;

export function isAlwaysLight(pathname: string): boolean {
  return ALWAYS_LIGHT.test(pathname);
}

export function readThemeChoice(): ThemeChoice {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

/** What <html data-theme> must be now for this choice and page. */
export function resolveTheme(c: ThemeChoice, pathname: string): "light" | "dark" {
  if (isAlwaysLight(pathname)) return "light";
  if (c !== "system") return c;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function setThemeChoice(c: ThemeChoice): void {
  try {
    if (c === "system") window.localStorage.removeItem(THEME_KEY);
    else window.localStorage.setItem(THEME_KEY, c);
  } catch {
    /* storage blocked: the choice lasts for this page */
  }
  document.documentElement.setAttribute("data-theme", resolveTheme(c, window.location.pathname));
}

/** Inline in <head>, before paint (node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md). */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}if(new RegExp(${JSON.stringify(
  ALWAYS_LIGHT.source
)}).test(location.pathname))t='light';else if(t!=='dark'&&t!=='light')t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t)})()`;
