// qa/lib/dom.mjs: helpers the page checks share. `inPage` runs in the browser: keep it free of outside names.

/** Adds window.__qa: the visible elements of the layer a person can reach (the top dialog when one is open). */
export async function inject(page) {
  await page.evaluate(() => {
    const root = () => {
      const open = document.querySelectorAll('dialog[open], [aria-modal="true"]');
      return open[open.length - 1] ?? document.body;
    };
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 2 || r.height <= 2 || el.closest("[inert]")) return false; // 2 px: visually hidden text
      for (let n = el; n instanceof Element; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return n !== el && Number(s.opacity) !== 0;
      }
      return true;
    };
    const name = (el) => {
      const cls = typeof el.className === "string" && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}` : "";
      const text = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 40);
      return `${el.tagName.toLowerCase()}${cls}${text ? ` "${text}"` : ""}`;
    };
    window.__qa = { root, visible, name };
  });
}
/** At most `n` details, so one systematic problem does not flood the report. */
export function limit(list, n = 12) {
  const unique = [...new Set(list)];
  return unique.length > n ? [...unique.slice(0, n), `… and ${unique.length - n} more`] : unique;
}
