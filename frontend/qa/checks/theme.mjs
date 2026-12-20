// theme: with "dark" stored, always-light pages stay light and app pages turn dark; the share tree follows the device
// (CONTRACTS §2.5). Runs on fixed addresses from phase 00 on, whatever the rows of qa/routes.mjs say.
export const scope = "site";
const LIGHT = ["/", "/en", "/blog", "/login", "/join", "/pay/patungan-rahman", "/checkout/SIL-8F2KQ7"];
export async function run({ open, phase }) {
  const one = async (path, as, want, options = {}) => {
    const { page, close } = await open({ id: path, path, as }, { viewport: "desktop", theme: "D", ...options });
    try {
      const got = await page.evaluate(() => {
        const inner = document.querySelector('[data-testid="share-tree"], [data-testid="tree-canvas"]')?.closest("[data-theme]");
        return (inner ?? document.documentElement).getAttribute("data-theme");
      });
      return got === want ? [] : [`${path}: data-theme is "${got}", expected "${want}"`];
    } finally {
      await close();
    }
  };
  const jobs = LIGHT.map((p) => one(p, p.startsWith("/checkout") ? "demo" : null, "light"));
  jobs.push(one("/trees", "demo", "dark"));
  if (phase >= 5) jobs.push(one("/share/{share}?p={person:Ahmad Rahman}", null, "dark", { theme: "L", colorScheme: "dark" }));
  return (await Promise.all(jobs)).flat();
}
