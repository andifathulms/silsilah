// budget-share: the share page loads at most 170 KB of JavaScript, gzipped (spec-share §5.4).
import { downloads, kb, total } from "../lib/budget.mjs";
export const scope = "site";
export async function run({ open, routes }) {
  const js = total((await downloads(open, "/share/{share}")).scripts);
  if (js <= 170 * 1024) return [];
  // A failure only once the rebuilt share page is under the gate (its row `share-cover`, phase 05).
  return [{ detail: `/share: ${kb(js)} of JavaScript, the limit is 170 KB`, level: routes.some((r) => r.id === "share-cover") ? undefined : "WARN" }];
}
