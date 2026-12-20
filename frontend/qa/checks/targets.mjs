// targets: every visible interactive element takes a touch of 48 x 48 (phone) or a click of 40 x 40 (desktop), its
// ::before hit area and its label included; links inside running text are excepted (DECISIONS §5.5). A target smaller
// than that is probed: the middle and the four corners of the square must land on it.
import { limit } from "../lib/dom.mjs";
export const scope = "page";
export async function run({ page, viewport }) {
  const problems = await page.evaluate((size) => {
    const { root, visible, name } = window.__qa;
    const out = [];
    const list = root().querySelectorAll(
      'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role^=menuitem], [role=radio], [role=checkbox], [role=switch], [role=option], [tabindex="0"]:not([role=tabpanel])'
    );
    for (const el of list) {
      if (el.disabled || !visible(el)) continue;
      if (el.matches("a") && getComputedStyle(el).display === "inline") {
        const block = el.parentElement.closest("p, li, dd, td, div, span, label") ?? el.parentElement;
        if (block.textContent.trim().length > el.textContent.trim().length + 2) continue;
      }
      const target = /^(checkbox|radio)$/.test(el.type) ? el.closest("label") ?? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) ?? el : el;
      let r = target.getBoundingClientRect();
      if (r.width >= size - 0.5 && r.height >= size - 0.5) continue;
      target.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      r = target.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, h = size / 2 - 1;
      const hit = (x, y) => {
        const at = document.elementFromPoint(x, y);
        return !!at && target.contains(at);
      };
      if (![[0, 0], [-h, -h], [h, -h], [-h, h], [h, h]].every(([dx, dy]) => hit(cx + dx, cy + dy))) {
        out.push(`${Math.round(r.width)} x ${Math.round(r.height)} px, needs ${size}: ${name(el)}`);
      }
    }
    return out;
  }, viewport.name === "phone" ? 48 : 40);
  await page.evaluate(() => window.scrollTo(0, 0));
  return limit(problems);
}
