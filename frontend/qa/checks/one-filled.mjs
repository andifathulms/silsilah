// one-filled: at most one visible .btn-filled on one screen, at any scroll position, outside an open dialog or modal
// sheet (DECISIONS §3.8 rule 1).
export const scope = "page";
export async function run({ page }) {
  return page.evaluate(() => {
    const { visible, name } = window.__qa;
    const all = [...document.querySelectorAll(".btn-filled")].filter((el) => !el.closest('dialog[open], [aria-modal="true"]') && visible(el));
    const out = [];
    const bottom = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; ; y = Math.min(y + 200, bottom)) {
      window.scrollTo({ top: y, behavior: "instant" });
      const on = all.filter((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
      if (on.length > 1) { out.push(`${on.length} filled buttons on one screen at y ${y}: ${on.map(name).join(", ")}`); break; }
      if (y >= bottom) break;
    }
    window.scrollTo(0, 0);
    return out;
  });
}
