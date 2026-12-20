// budget-landing: "/" loads at most 175 KB of JavaScript and 20 KB of CSS, its islands at most 10 KB, nothing of the
// dictionaries; "/" and "/en" are static and cacheable (spec-landing F6, F7).
import { loadDicts } from "../dicts.mjs";
import { downloads, kb, total } from "../lib/budget.mjs";
export const scope = "site";
const dict = loadDicts().id;
/** Three long dictionary sentences: a chunk that holds one holds the dictionary. */
const MARKERS = Object.values(dict).filter((v) => typeof v === "string" && /^[A-Z][\w ,.]+$/.test(v)).sort((a, b) => b.length - a.length).slice(0, 3);
export async function run({ open, buildLog }) {
  const [home, bare] = [await downloads(open, "/"), await downloads(open, "/tidak-ada")];
  const out = [];
  const js = total(home.scripts), css = total(home.styles);
  if (js > 175 * 1024) out.push(`/: ${kb(js)} of JavaScript, the limit is 175 KB`);
  if (css > 20 * 1024) out.push(`/: ${kb(css)} of CSS, the limit is 20 KB`);
  const islands = [...home.scripts].filter(([u]) => !bare.scripts.has(u)).reduce((n, [, f]) => n + f.bytes, 0);
  if (islands > 10 * 1024) out.push(`/: ${kb(islands)} of JavaScript only the landing needs (its islands), the limit is 10 KB`);
  const dicts = [...home.scripts].filter(([, f]) => MARKERS.some((m) => f.text.includes(m)));
  if (dicts.length) out.push(`/: loads the i18n dictionaries (${dicts.map(([u]) => u.split("/").pop()).join(", ")})`);
  for (const path of ["/", "/en"]) {
    if (!new RegExp(`^[\\s┌├└]*○\\s+${path.replace("/", "\\/")}(\\s|$)`, "m").test(buildLog)) out.push(`${path} is not static (○) in the build output`);
  }
  if (/no-store/.test(home.headers["cache-control"] ?? "")) out.push(`/: Cache-Control is ${home.headers["cache-control"]}`);
  return out;
}
