// tree-names: no name on the tree is drawn under 14 px on screen: at k 1 and up 14, between 0.9 and 1 14.4; below that
// the cards are gone and Ikhtisar's screen-space labels are 14 px (DECISIONS §4.6, §8.6, §12.5).
import { limit } from "../lib/dom.mjs";
export const scope = "page";
export async function run({ page }) {
  return limit(await page.evaluate(() => {
    const world = document.querySelector("[data-tree-world]");
    if (!world) return [];
    const { visible, name } = window.__qa;
    const out = [];
    if (world.getAttribute("data-zoom-level") === "ikhtisar") {
      for (const el of document.querySelectorAll(".ov-label")) {
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (visible(el) && Math.abs(px - 14) > 0.25) out.push(`${px} px label: ${name(el)}`);
      }
      return out;
    }
    for (const el of world.querySelectorAll("[data-node] .nm")) {
      if (!visible(el) || !el.offsetHeight) continue;
      const k = el.getBoundingClientRect().height / el.offsetHeight;
      const px = parseFloat(getComputedStyle(el).fontSize) * k;
      if (px < (k >= 0.999 ? 14 : 14.4) - 0.05) out.push(`${px.toFixed(1)} px at k ${k.toFixed(2)}: ${name(el)}`);
    }
    return out;
  }));
}
