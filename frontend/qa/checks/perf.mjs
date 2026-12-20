// perf (never fails): LCP, CLS, blocking time and first paint on a slow phone: CPU / 4, 1.6 Mbps down, 750 kbps up,
// 150 ms round trip, median of three cold visits (spec-share §5.4, spec-landing §7). Runs last and alone.
export const scope = "site";
export const alone = true;
const PAGES = [
  ["/", { lcp: 2500, cls: 0.05, tbt: 200 }], ["/share/{share}", { lcp: 1500, fcp: 1200, cls: 0.02 }],
  ["/join/RAHMA7K4PQ9", { lcp: 1500 }], ["/login", { lcp: 1200 }],
];
const UNIT = { lcp: " ms", fcp: " ms", tbt: " ms", cls: "" };
export async function run({ open }) {
  const out = [];
  for (const [path, want] of PAGES) {
    const runs = [];
    for (let i = 0; i < 3; i++) {
      const { page, close } = await open({ id: path, path, as: null }, {
        viewport: "phone", theme: "L",
        onPage: async (p, context) => {
          await p.addInitScript(() => {
            const m = (window.__perf = { lcp: 0, cls: 0, tbt: 0, fcp: 0 });
            const on = (type, f) => new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type, buffered: true });
            on("largest-contentful-paint", (e) => { m.lcp = e.startTime; });
            on("layout-shift", (e) => { if (!e.hadRecentInput) m.cls += e.value; });
            on("longtask", (e) => { m.tbt += Math.max(0, e.duration - 50); });
            on("paint", (e) => { if (e.name === "first-contentful-paint") m.fcp = e.startTime; });
          });
          const cdp = await context.newCDPSession(p);
          await cdp.send("Network.enable");
          await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        },
      });
      runs.push(await page.evaluate(() => window.__perf));
      await close();
    }
    for (const [k, max] of Object.entries(want)) {
      const got = runs.map((r) => r[k]).sort((a, b) => a - b)[1];
      if (got > max) out.push(`${path}: ${k.toUpperCase()} ${k === "cls" ? got.toFixed(3) : Math.round(got)}${UNIT[k]}, the target is ${max}${UNIT[k]}`);
    }
  }
  return out;
}
