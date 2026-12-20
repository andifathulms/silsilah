// text-size: no visible text under 14 px; inputs, selects, textareas and buttons 16 px, read on the control itself, so
// the 14 px tree text inside a fold pill or an overview bar passes (DECISIONS §4.6, §8.4). Cards inside the scaled tree
// world are the business of `tree-names`.
import { limit } from "../lib/dom.mjs";
export const scope = "page";
export async function run({ page }) {
  return limit(await page.evaluate(() => {
    const { root, visible, name } = window.__qa;
    const out = [];
    const walk = document.createTreeWalker(root(), NodeFilter.SHOW_TEXT);
    const seen = new Set();
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement;
      if (!walk.currentNode.nodeValue.trim() || seen.has(el) || el.closest("script, style, noscript, option")) continue;
      seen.add(el);
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 13.99 && visible(el)) out.push(`${px} px: ${name(el)}`);
    }
    for (const el of root().querySelectorAll("input, select, textarea, button")) {
      if (el.type === "hidden" || !visible(el)) continue;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 15.99) out.push(`${px} px control: ${name(el)}`);
    }
    return out;
  }));
}
