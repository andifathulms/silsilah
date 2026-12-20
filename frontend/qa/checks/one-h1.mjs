// one-h1: exactly one h1 that is rendered (a visually hidden one counts).
export const scope = "page";
export async function run({ page }) {
  const list = await page.evaluate(() => [...document.querySelectorAll("h1")].filter((h) => h.getClientRects().length).map((h) => h.textContent.trim().slice(0, 60)));
  return list.length === 1 ? [] : [`${list.length} h1 elements${list.length ? `: ${list.join(" | ")}` : ""}`];
}
