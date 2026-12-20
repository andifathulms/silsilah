// node shot-diff.mjs <dir before> <dir after> : run in frontend/. Pixels that differ between two sets of PNG screenshots.
import { createRequire } from "node:module";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const [a, b] = process.argv.slice(2);
const uri = (f) => "data:image/png;base64," + readFileSync(f).toString("base64");
const browser = await chromium.launch();
const page = await browser.newPage();
let bad = 0;
for (const f of readdirSync(a).filter((n) => n.endsWith(".png")).sort()) {
  if (!existsSync(join(b, f))) { console.log(`MISSING ${f}`); bad++; continue; }
  if (readFileSync(join(a, f)).equals(readFileSync(join(b, f)))) continue;
  const r = await page.evaluate(async ([u, v]) => {
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const [p, q] = await Promise.all([load(u), load(v)]);
    if (p.width !== q.width || p.height !== q.height) return { size: `${p.width}x${p.height} -> ${q.width}x${q.height}` };
    const px = (i) => { const c = new OffscreenCanvas(i.width, i.height), x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
    const [m, n] = [px(p), px(q)];
    let count = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < m.length; i += 4) {
      if (Math.max(Math.abs(m[i] - n[i]), Math.abs(m[i + 1] - n[i + 1]), Math.abs(m[i + 2] - n[i + 2])) < 4) continue;
      const k = i / 4, x = k % p.width, y = (k - x) / p.width;
      count++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return { count, box: `${x0},${y0} - ${x1},${y1}` };
  }, [uri(join(a, f)), uri(join(b, f))]);
  if (r.size || r.count) { bad++; console.log(`DIFF ${f} ${r.size ?? `${r.count} px in ${r.box}`}`); }
}
await browser.close();
console.log(bad ? `${bad} files differ.` : "No differences.");
process.exit(bad ? 1 : 0);
