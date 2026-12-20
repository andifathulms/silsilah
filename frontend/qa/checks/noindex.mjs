// noindex: every private path sends X-Robots-Tag; public pages do not (CLAUDE.md "Landing page & SEO", DECISIONS §11.23).
import { createRequire } from "node:module";
import { WEB } from "../stack.mjs";
export const scope = "site";
const WANT = "noindex, nofollow, noarchive";
const LEGAL = ["/privasi", "/ketentuan", "/pengembalian-dana", "/kontak", "/en/privacy", "/en/terms", "/en/refunds", "/en/contact"];
export async function run({ phase }) {
  const config = createRequire(import.meta.url)("../../next.config.js");
  const sources = (await config.headers()).filter((h) => h.headers.some((x) => x.key === "X-Robots-Tag")).map((h) => h.source);
  const required = ["/trees", "/trees/:path*", "/share/:path*", "/join", "/join/:path*", "/pay/:path*", "/checkout/:path*", "/login", "/staf", "/staf/:path*", "/qa", "/qa/:path*",
    ...(phase >= 5 ? ["/login/:path*"] : []), ...(phase >= 7 ? ["/akun"] : [])];
  const out = required.filter((r) => !sources.includes(r)).map((r) => `next.config.js NOINDEX_PATHS lacks ${r}`);
  const tag = async (path) => (await fetch(WEB + path, { redirect: "manual" })).headers.get("x-robots-tag");
  await Promise.all([
    ...sources.map(async (s) => {
      const path = s.replace("/:path*", "/qa-probe");
      const got = await tag(path);
      if (got !== WANT) out.push(`${path}: X-Robots-Tag is ${got}`);
    }),
    ...["/", "/en", "/blog", ...(phase >= 6 ? LEGAL : [])].map(async (path) => {
      const got = await tag(path);
      if (got) out.push(`${path}: public page sends X-Robots-Tag ${got}`);
    }),
  ]);
  return out;
}
