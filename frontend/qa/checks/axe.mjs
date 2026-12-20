// axe: no serious or critical accessibility violation, colour contrast included (WCAG 2.2 AA).
import { createRequire } from "node:module";
import { limit } from "../lib/dom.mjs";
export const scope = "page";
const SOURCE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
export async function run({ page }) {
  await page.addScriptTag({ path: SOURCE });
  const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ["violations"] }));
  return limit(violations.filter((v) => v.impact === "serious" || v.impact === "critical")
    .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} (${(n.any[0] ?? n.all[0] ?? n.none[0])?.message ?? v.help})`)));
}
