// og: share pictures are 1200 x 630 PNGs of at most 150 KB on one flat ground, drawn with the bundled fonts: Literata
// first, so no digit has a slashed zero (DECISIONS §9.1, §11.21). A card is graded once its own file exists.
import { existsSync, readFileSync } from "node:fs";
import { FRONTEND, WEB } from "../stack.mjs";
import { inspect } from "../lib/image.mjs";
export const scope = "site";
const CARDS = [
  ["share", "/share/contoh-rahman", "share/[token]"], ["join", "/join/RAHMA7K4PQ9", "join/[token]"], ["pay", "/pay/patungan-rahman", "pay/[token]"],
  ["other", "/", ""], ["other", "/en", "en"], ["other", "/blog", "blog"],
];
const FILES = (dir) => ["(id)/", "(en)/", "(app)/", ""].map((g) => `${FRONTEND}app/${g}${dir ? `${dir}/` : ""}opengraph-image.tsx`)
  .concat(`${FRONTEND}app/(en)/opengraph-image.tsx`);
export async function run({ tool, phase }) {
  const out = [];
  await Promise.all(CARDS.map(async ([kind, path, dir]) => {
    if (!FILES(dir).some(existsSync)) return;
    const say = (detail) => out.push({ detail: `${path}: ${detail}`, kind });
    const html = await (await fetch(WEB + path)).text();
    const src = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
    if (!src) return say("no og:image");
    let res, buf;
    try {
      res = await fetch(src.replace(/&amp;/g, "&").replace(/^https?:\/\/[^/]+/, WEB));
      buf = Buffer.from(await res.arrayBuffer());
    } catch (e) {
      // The server broke off while drawing. Until phase 05 the usual reason is a font it could not get from Google.
      return say(`the picture broke off: ${e.cause?.message ?? e.message}`);
    }
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/png/.test(type)) return say(`og:image answered ${res.status} ${type}`);
    if (buf.length > 150 * 1024) say(`${Math.round(buf.length / 1024)} KB, the limit is 150 KB`);
    const img = await inspect(tool, buf);
    if (img.width !== 1200 || img.height !== 630) say(`${img.width} x ${img.height} px, expected 1200 x 630`);
    if (img.corners.includes(null) || new Set(img.corners).size > 1) say("the ground is not one flat colour");
  }));
  const lib = `${FRONTEND}lib/og-image.tsx`;
  const code = existsSync(lib) ? readFileSync(lib, "utf8") : "";
  if (/fonts\.(googleapis|gstatic)/.test(code)) out.push({ detail: "lib/og-image.tsx fetches fonts over the network", kind: "share" });
  const first = /og-fonts\/([\w-]+)\.ttf/.exec(code)?.[1];
  if (first !== "literata-600-latin") out.push({ detail: `lib/og-image.tsx passes ${first ?? "no bundled font"} first, expected literata-600-latin`, kind: "share" });
  return phase >= 0 ? out : [];
}
