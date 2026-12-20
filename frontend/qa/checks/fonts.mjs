// fonts: exactly two font preloads (Atkinson latin and Angka), none for Literata or latin-ext, and digits drawn by the
// Angka face (DECISIONS §4.2, §4.3).
export const scope = "site";
const PAGES = [["/", null], ["/share/{share}", null], ["/trees/{tree}", "demo"]];
export async function run({ open }) {
  const one = async ([path, as]) => {
    const { page, close } = await open({ id: path, path, as }, { viewport: "desktop", theme: "L" });
    try {
      const got = await page.evaluate(async () => {
        const faces = [];
        for (const sheet of document.styleSheets) {
          for (const r of sheet.cssRules) {
            if (r instanceof CSSFontFaceRule) {
              const src = /url\("?([^")]+)/.exec(r.style.getPropertyValue("src"))?.[1];
              if (src) faces.push({ url: new URL(src, sheet.href ?? location.href).pathname, family: r.style.getPropertyValue("font-family").replace(/["']/g, ""), range: r.style.getPropertyValue("unicode-range") });
            }
          }
        }
        const probe = document.createElement("span");
        probe.textContent = "1940–2015 100%";
        document.body.append(probe);
        await document.fonts.ready;
        const family = getComputedStyle(probe).fontFamily.split(",")[0].replace(/["']/g, "").trim();
        probe.remove();
        return {
          preloads: [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => new URL(l.href).pathname),
          faces, family,
          loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "")),
        };
      });
      const isAngka = (f) => /U\+0*25\b/i.test(f.range) && /U\+0*30-0*39/i.test(f.range) && /U\+0*2013/i.test(f.range) && !/U\+0*0-0*FF/i.test(f.range);
      const kind = got.preloads.map((p) => {
        const f = got.faces.find((x) => x.url === p);
        return !f ? `unknown (${p})` : isAngka(f) ? "Angka" : `${f.family} ${/U\+0*0-0*FF/i.test(f.range) ? "latin" : f.range.slice(0, 24)}`;
      }).sort();
      const out = [];
      if (kind.length !== 2 || kind[0] !== "Angka" || !/^atkinson.*latin$/i.test(kind[1].replace(/_/g, ""))) out.push(`${path}: font preloads are [${kind.join("; ")}], expected Angka and Atkinson latin`);
      const angka = got.faces.find(isAngka);
      if (!angka || got.family !== angka.family) out.push(`${path}: digits use "${got.family}" first, not the Angka face`);
      else if (!got.loaded.includes(angka.family)) out.push(`${path}: the Angka face did not load`);
      return out;
    } finally {
      await close();
    }
  };
  return (await Promise.all(PAGES.map(one))).flat();
}
