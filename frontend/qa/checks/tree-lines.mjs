// tree-lines: every line of the tree is drawn in a line token; couple lines only in --line or --path; nothing is faded
// (DECISIONS §11.3 item 8). The "=" gap and the crossing casings are drawn in --bg on purpose and pass.
import { limit } from "../lib/dom.mjs";
export const scope = "page";
export async function run({ page }) {
  return limit(await page.evaluate(() => {
    const world = document.querySelector("[data-tree-world]");
    if (!world) return [];
    const probe = document.createElement("i");
    world.append(probe);
    const rgb = Object.fromEntries(["line", "path", "pending-edge", "border-control"].map((t) => {
      probe.style.color = `var(--${t})`;
      return [getComputedStyle(probe).color, t];
    }));
    probe.remove();
    const faded = (el) => {
      for (let n = el; n && n !== world.parentElement; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 1) return true;
      return false;
    };
    const out = [];
    for (const el of document.querySelectorAll(".tree-svg path")) {
      const s = getComputedStyle(el);
      const cls = el.getAttribute("class") ?? "";
      if (/\bline-(couple-gap|casing)\b/.test(cls) || s.stroke === "none") continue;
      const token = rgb[s.stroke];
      if (!token) out.push(`${cls || "path"} drawn in ${s.stroke}, not a line token`);
      else if (/\bline-couple\b/.test(cls) && token !== "line" && token !== "path") out.push(`${cls} drawn in --${token}`);
      if (faded(el)) out.push(`${cls || "path"} has opacity below 1`);
    }
    for (const el of document.querySelectorAll("[data-node]")) if (faded(el)) out.push(`card ${el.getAttribute("data-node")} has opacity below 1`);
    return out;
  }));
}
