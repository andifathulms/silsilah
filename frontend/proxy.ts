import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, LOCALE_HEADER, isLocale, type Locale } from "./lib/locale";

/** The Indonesian legal pages (CONTRACTS §8.3). */
const ID_PAGES = new Set(["/privasi", "/ketentuan", "/pengembalian-dana", "/kontak"]);

/** Next 16 "proxy" (formerly middleware; 01-app/03-api-reference/03-file-conventions/proxy.md). Decides the language of
 *  each page before it renders, so <html lang> and the first paint are right (CONTRACTS §7.1): the English landing is
 *  English, the Indonesian landing, the blog and the Indonesian legal pages are Indonesian, every other page follows
 *  ?lang=, then the cookie, then Indonesian. */
export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const asked = searchParams.get("lang");
  const saved = req.cookies.get(LOCALE_COOKIE)?.value;
  let lang: Locale = DEFAULT_LOCALE;
  if (pathname === "/en" || pathname.startsWith("/en/")) lang = "en";
  else if (pathname === "/" || pathname === "/blog" || pathname.startsWith("/blog/") || ID_PAGES.has(pathname)) lang = "id";
  else if (isLocale(asked)) lang = asked;
  else if (isLocale(saved)) lang = saved;

  const headers = new Headers(req.headers);
  headers.set(LOCALE_HEADER, lang);
  const res = NextResponse.next({ request: { headers } });
  if (isLocale(asked) && asked !== saved) {
    res.cookies.set(LOCALE_COOKIE, asked, { path: "/", maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: "lax" });
  }
  return res;
}

export const config = {
  // Skip Next internals and files with an extension (icons, images, robots.txt…).
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
