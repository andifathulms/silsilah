// qa/lib/budget.mjs: what one cold visit downloads from our own origin, gzip -9, in bytes.
import { gzipSync } from "node:zlib";
import { WEB } from "../stack.mjs";

/** { scripts: Map(url → { bytes, text }), styles: Map(…), html, headers } of a page. */
export async function downloads(open, path) {
  const files = [];
  const { page, response, close } = await open({ id: path, path, as: null }, { viewport: "phone", theme: "L", onPage: (p) => p.on("response", (r) => files.push(r)) });
  try {
    const scripts = new Map(), styles = new Map();
    await Promise.all(files.map(async (r) => {
      const type = r.request().resourceType();
      if (!r.url().startsWith(WEB) || !r.ok() || (type !== "script" && type !== "stylesheet")) return;
      const body = await r.body();
      (type === "script" ? scripts : styles).set(r.url(), { bytes: gzipSync(body, { level: 9 }).length, text: body.toString("utf8") });
    }));
    return { scripts, styles, html: await page.content(), headers: response.headers() };
  } finally {
    await close();
  }
}
export const total = (m) => [...m.values()].reduce((n, f) => n + f.bytes, 0);
export const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
