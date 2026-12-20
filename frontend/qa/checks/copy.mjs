// copy: an Indonesian page shows no raw key, JSON, English default or placeholder value (DECISIONS §11.16, §11.18).
import { loadDicts } from "../dicts.mjs";
import { limit } from "../lib/dom.mjs";
export const scope = "page";
const KEYS = new Set(Object.keys(loadDicts().id));
const BAD = [/\{"/, /\bChange \d+:/, /\bundefined\b/, /\bNaN\b/, /\[object Object\]/, /\bLoading\b/, /\bPenonton\b/i, /\bAlmh?\./];
export async function run({ page }) {
  if ((await page.getAttribute("html", "lang")) !== "id") return [];
  const text = await page.evaluate(() => document.body.innerText);
  const out = [];
  for (const line of text.split("\n")) {
    for (const re of BAD) if (re.test(line)) out.push(`"${line.trim().slice(0, 80)}" matches ${re}`);
    for (const word of line.match(/[a-z][\w]*(?:\.\w+)+/gi) ?? []) if (KEYS.has(word)) out.push(`raw i18n key ${word}`);
  }
  return limit(out);
}
