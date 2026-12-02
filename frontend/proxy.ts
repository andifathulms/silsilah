import { NextResponse, type NextRequest } from "next/server";

/** Next 16 "proxy" (formerly middleware). Tells the root layout which language a page is in, so <html lang> is
 * right in the server-rendered HTML. Indonesian landing at "/", English at
 * "/en"; the blog is Indonesian; app pages keep the app's default ("en", switched on the client). */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const lang = pathname === "/" || pathname === "/blog" || pathname.startsWith("/blog/") ? "id" : "en";
  const headers = new Headers(req.headers);
  headers.set("x-silsilah-lang", lang);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Skip Next internals and files with an extension (icons, images, robots.txt…).
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
