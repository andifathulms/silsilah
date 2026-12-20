// reduced-motion: with prefers-reduced-motion the page is final at first paint: the picture 50 ms after load equals the
// one at 1500 ms (DECISIONS §7.2 rule 3). Opens its own page, so it also sees what plays only once per session.
import { pixelDiff } from "../lib/image.mjs";
export const scope = "route";
export async function run({ open, route, tool }) {
  const { page, close } = await open(route, { viewport: "phone", theme: "L", reducedMotion: "reduce" });
  try {
    await page.waitForTimeout(50);
    const a = await page.screenshot();
    await page.waitForTimeout(1450);
    const b = await page.screenshot();
    if (a.equals(b)) return [];
    const share = await pixelDiff(tool, a, b);
    return share > 0.001 ? [`${(share * 100).toFixed(2)} % of the pixels change between 50 ms and 1500 ms`] : [];
  } finally {
    await close();
  }
}
