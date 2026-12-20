// node sweep.mjs theme|keys|treekeys|names|motion|reflow|tree600 [row,row] : run in frontend/ while `npm run qa:stack` is up.
// Phase 10 only (docs/redesign/10-qa.md). It signs in to the seed accounts, opens pages and looks; it changes
// nothing. "LOOK" lines are findings to judge, "ok" lines need nothing. Files go to qa/out/sweep/ (gitignored).
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const require = createRequire(join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const WEB = process.env.WEB ?? "http://127.0.0.1:3200", API = process.env.API ?? "http://127.0.0.1:8200/api";
const OUT = join(process.cwd(), "qa/out/sweep");
mkdirSync(OUT, { recursive: true });
const [mode, only] = process.argv.slice(2);

const get = async (path, token) => {
  const r = await fetch(API + path, { headers: token ? { Authorization: `Token ${token}` } : {} });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
};
const token = {};
for (const user of ["demo", "budi", "citra", "gita", "staf"]) {
  const r = await fetch(`${API}/auth/login/`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: user, password: "demopass123" }),
  });
  if (!r.ok) throw new Error(`login ${user}: ${r.status}`);
  token[user] = (await r.json()).token;
}
const trees = await get("/trees/", token.demo);
const T = (trees.results ?? trees).find((t) => t.name === "Keluarga Besar Rahman").id;
const people = (await get(`/trees/${T}/graph/`, token.demo)).people;
const P = (name) => people.find((p) => p.name === name).id;
const A = P("Ahmad Rahman");

// [row, path, account, theme group]. "app" follows silsilah_theme, "device" the system, "light" is always light.
const ROWS = [
  ["trees", "/trees", "demo", "app"], ["trees-empty", "/trees", "gita", "app"], ["akun", "/akun", "demo", "app"],
  ["workspace", `/trees/${T}`, "demo", "app"], ["workspace-ahmad", `/trees/${T}?p=${A}`, "demo", "app"],
  ["workspace-budi", `/trees/${T}?p=${A}`, "budi", "app"], ["workspace-citra", `/trees/${T}?p=${A}`, "citra", "app"],
  ["person", `/trees/${T}/person/${A}`, "demo", "app"], ["person-keluarga", `/trees/${T}/person/${A}#keluarga`, "demo", "app"],
  ["person-lini-masa", `/trees/${T}/person/${A}#lini-masa`, "demo", "app"],
  ["person-kenangan", `/trees/${T}/person/${A}#kenangan`, "demo", "app"],
  ["person-riwayat", `/trees/${T}/person/${A}#riwayat`, "demo", "app"], ["person-citra", `/trees/${T}/person/${A}`, "citra", "app"],
  ["anggota", `/trees/${T}/anggota`, "demo", "app"], ["anggota-undangan", `/trees/${T}/anggota?tab=undangan`, "demo", "app"],
  ["anggota-pengaturan", `/trees/${T}/anggota?tab=pengaturan`, "demo", "app"], ["anggota-citra", `/trees/${T}/anggota`, "citra", "app"],
  ["usulan", `/trees/${T}/usulan`, "demo", "app"], ["usulan-budi", `/trees/${T}/usulan`, "budi", "app"],
  ["billing", `/trees/${T}/billing`, "demo", "app"], ["print", `/trees/${T}/print`, "demo", "app"],
  ["reunions", `/trees/${T}/reunions`, "demo", "app"],
  ["staf", "/staf", "staf", "app"], ["staf-pohon", "/staf/pohon", "staf", "app"], ["staf-bantuan", `/staf/bantuan/${T}`, "staf", "app"],
  ["share-tree", "/share/contoh-rahman", null, "device"], ["share-list", "/share/contoh-rahman?v=daftar", null, "device"],
  ["share-person", `/share/contoh-rahman?p=${A}`, null, "device"], ["share-cover", "/share/contoh-rahman", "cover", "light"],
  ["join", "/join", null, "light"], ["join-code", "/join/RAHMA7K4PQ9", null, "light"], ["login", "/login", null, "light"],
  ["login-register", "/login?mode=register", null, "light"], ["login-forgot", "/login/lupa", null, "light"],
  ["pay", "/pay/patungan-rahman", null, "light"], ["checkout", "/checkout/SIL-8F2KQ7", "demo", "light"],
  ["landing-id", "/", null, "light"], ["landing-en", "/en", null, "light"], ["blog", "/blog", null, "light"],
  ["legal-privasi", "/privasi", null, "light"], ["not-found", "/tidak-ada", null, "light"],
].filter(([id]) => !only || only.split(",").includes(id));

const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
const browser = await chromium.launch();
const open = async ([, path, as], size, { theme = "light", reduced = false } = {}) => {
  const phone = size === "phone";
  const ctx = await browser.newContext({
    viewport: SIZES[size], isMobile: phone, hasTouch: phone, colorScheme: theme, locale: "id-ID",
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  if (path.startsWith("/share/") && as !== "cover")
    await ctx.addCookies([{ name: "silsilah_seen", value: "contoh-rahman", domain: new URL(WEB).hostname, path: "/share" }]);
  await ctx.addInitScript(([tk, th]) => {
    if (tk) localStorage.setItem("silsilah_token", tk);
    localStorage.setItem("silsilah_theme", th);
  }, [token[as] ?? null, theme]);
  const page = await ctx.newPage();
  await page.goto(WEB + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return { page, close: () => ctx.close() };
};
let fails = 0;
const say = (ok, id, text) => { if (!ok) fails++; console.log(`${ok ? "ok  " : "LOOK"} ${id} ${text}`); };

if (mode === "theme") {
  // Every page with a dark theme stored and a dark device: themed pages are dark and readable, the others stay light.
  const axe = require.resolve("axe-core/axe.min.js");
  for (const row of ROWS) for (const size of ["phone", "desktop"]) {
    const { page, close } = await open(row, size, { theme: "dark" });
    const bg = await page.evaluate(() => {
      const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return el.closest("[data-theme]")?.dataset.theme ?? "light";
    });
    const want = row[3] === "light" ? "light" : "dark";
    say(bg === want, `${row[0]}.${size}`, `theme ${bg}, expected ${want}`);
    await page.addScriptTag({ path: axe });
    const v = await page.evaluate(async () => (await window.axe.run()).violations
      .filter((x) => x.impact === "serious" || x.impact === "critical")
      .flatMap((x) => x.nodes.slice(0, 3).map((n) => `${x.id} ${n.target.join(" ")}`)));
    say(!v.length, `${row[0]}.${size}`, `axe ${v.length ? v.join(" | ") : "clean"}`);
    await page.screenshot({ path: join(OUT, `${row[0]}.${size}.dark.png`) });
    await close();
  }
} else if (mode === "keys") {
  // Tab through each page: every stop has a name, is on screen, shows the focus ring, and Tab always moves on.
  for (const row of ROWS) {
    const { page, close } = await open(row, "desktop");
    const stops = [];
    let trap = false;
    for (let i = 0; i < 150; i++) {
      await page.keyboard.press("Tab");
      const s = await page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        window.__seen ??= new Map();
        const again = window.__seen.get(e) ?? 0;
        window.__seen.set(e, again + 1);
        const stuck = window.__last === e;
        window.__last = e;
        const c = getComputedStyle(e), r = e.getBoundingClientRect();
        const name = e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") && document.getElementById(e.getAttribute("aria-labelledby"))?.textContent)
          || e.labels?.[0]?.textContent || e.textContent || e.title || e.querySelector("[aria-label]")?.getAttribute("aria-label") || "";
        return {
          again, stuck, name: name.trim().replace(/\s+/g, " ").slice(0, 60), tag: e.tagName.toLowerCase(),
          ring: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 3,
          seen: r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth,
        };
      });
      if (s?.stuck) trap = true;
      if (!s || s.again) break;
      stops.push(s);
    }
    const bad = stops.filter((s) => !s.name || !s.ring || !s.seen);
    say(stops.length > 0 && !bad.length && !trap, row[0], `${stops.length} stops${trap ? ", Tab does not leave the last one" : ""}${bad.map((s) => `\n       ${s.tag} "${s.name}"${s.name ? "" : " no name"}${s.ring ? "" : " no ring"}${s.seen ? "" : " off screen"}`).join("")}`);
    writeFileSync(join(OUT, `${row[0]}.tab.txt`), stops.map((s) => `${s.tag}\t${s.name}`).join("\n") + "\n");
    await close();
  }
} else if (mode === "treekeys") {
  // The tree by keyboard alone (DECISIONS §9.2, spec-editor §8.1). Nothing is saved.
  const { page, close } = await open(["treekeys", `/trees/${T}?p=${A}`, "demo"], "desktop");
  const card = (id) => page.locator(`[data-node="${id}"]`);
  const focused = () => page.evaluate(() => Number(document.activeElement?.dataset?.node ?? 0));
  const pressed = () => page.evaluate(() => [...document.querySelectorAll('[data-node][aria-pressed="true"]')].map((e) => Number(e.dataset.node)));
  const layers = () => page.locator("dialog[open]").count();
  const until = async (fn) => { for (let i = 0; i < 40; i++) { if (await fn()) return true; await page.waitForTimeout(50); } return false; };
  const step = async (text, fn) => { let ok = false; try { ok = await fn(); } catch (e) { text += ` (${String(e).split("\n")[0]})`; } say(ok, "treekeys", text); };
  const founders = people.filter((p) => /Bapak Rahman|Ibu Siti/.test(p.name)).map((p) => p.id);
  await card(A).waitFor();
  await step("one card is the canvas's Tab stop", async () => (await page.locator('[data-node][tabindex="0"]').count()) === 1);
  await card(A).focus();
  await page.keyboard.press("ArrowUp");
  await step("Up goes to a parent and selects nobody", async () => founders.includes(await focused()) && (await pressed()).join() === String(A));
  const parent = await focused();
  await page.keyboard.press("Enter");
  await step("Enter selects the focused person", () => until(async () => (await pressed()).join() === String(parent)));
  await page.keyboard.press("ArrowDown");
  await step("Down goes to a child", async () => { const f = await focused(); return f !== parent && f !== 0; });
  await page.keyboard.press("Escape");
  await step("Escape clears the selection", () => until(async () => !(await pressed()).length));
  await card(A).focus(); await page.keyboard.press("Enter");
  for (const [key, what] of [["Control+k", "the search"], ["?", "the help"]]) {
    await card(A).focus(); await page.keyboard.press(key);
    await step(`${key} opens ${what}`, () => until(async () => (await layers()) === 1));
    await page.keyboard.press("Escape");
    await step(`Escape closes ${what} and keeps the selection`, () => until(async () => !(await layers()) && (await pressed()).join() === String(A)));
  }
  await card(A).focus(); await page.keyboard.press("i");
  await step("I opens the Kotak masuk", () => until(() => page.getByText("Lihat semua usulan").first().isVisible()));
  await page.keyboard.press("Escape");
  await card(A).focus(); await page.keyboard.press("2");
  await step("2 shows Semua", () => until(async () => (await page.getByRole("radio", { name: "Semua", exact: true }).getAttribute("aria-checked")) === "true"));
  await page.keyboard.press("1");
  await step("1 shows Garis keturunan", () => until(async () => (await page.getByRole("radio", { name: "Garis keturunan" }).getAttribute("aria-checked")) === "true"));
  const folds = () => page.locator("[data-fold]").count();
  await card(A).focus(); const n = await folds(); await page.keyboard.press("f");
  await step("F folds Ahmad's families", () => until(async () => (await folds()) > n));
  await card(A).focus(); await page.keyboard.press("f");
  await step("F opens them again", () => until(async () => (await folds()) === n));
  await card(A).focus(); await page.keyboard.press("a");
  await step("A opens the composer", () => until(() => page.locator('[data-testid="composer"]').isVisible()));
  await page.keyboard.press("Escape");
  await step("Escape closes the composer", () => until(async () => !(await page.locator('[data-testid="composer"]').count())));
  await close();
} else if (mode === "reflow") {
  // 360 px wide, and 1440 x 900 at 200 % browser zoom (720 x 450 CSS px): nothing scrolls sideways.
  for (const row of ROWS) for (const [size, vp] of [["360x740", { width: 360, height: 740 }], ["zoom200", { width: 720, height: 450 }]]) {
    const { page, close } = await open(row, size === "360x740" ? "phone" : "desktop");
    await page.setViewportSize(vp);
    const w = await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() =>
      ok([document.documentElement.scrollWidth, innerWidth])))));
    say(w[0] <= w[1], `${row[0]}.${size}`, w[0] <= w[1] ? "fits" : `${w[0]} px of content in ${w[1]} px`);
    await close();
  }
} else if (mode === "names") {
  // What a screen reader gets: the accessibility tree of each page, one file per page and size.
  for (const row of ROWS) for (const size of ["phone", "desktop"]) {
    const { page, close } = await open(row, size);
    const text = await page.locator("body").ariaSnapshot();
    writeFileSync(join(OUT, `${row[0]}.${size}.aria.txt`), text + "\n");
    const bare = text.split("\n").filter((l) => /^\s*- (button|link|textbox|combobox|img|tablist|dialog|checkbox|radio|switch)( \[[^\]]*\])*(:.*)?$/.test(l));
    say(!bare.length, `${row[0]}.${size}`, bare.length ? `without a name: ${bare.map((l) => l.trim()).join(" ")}` : `${text.split("\n").length} lines`);
    await close();
  }
} else if (mode === "motion") {
  // Reduced motion: no running animation, and nothing moves between 50 ms and 1.5 s after load.
  for (const row of ROWS) for (const size of ["phone", "desktop"]) {
    const { page, close } = await open(row, size, { reduced: true });
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running")
      .map((a) => `${a.animationName ?? a.transitionProperty} on ${a.effect?.target?.className || a.effect?.target?.tagName}`));
    const one = await page.screenshot();
    await page.waitForTimeout(1500);
    const two = await page.screenshot();
    say(!running.length && one.equals(two), `${row[0]}.${size}`, running.length ? running.join(" | ") : one.equals(two) ? "still" : "pixels changed");
    await close();
  }
} else if (mode === "tree600") {
  // DECISIONS §8.6 on the 600-person tree: frames and React commits during a 3 s drag at 4x CPU slowdown.
  const { page, close } = await open(["tree600", "/qa/tree?tree=uji9&audience=member&view=all&folds=none", "demo"], "desktop");
  const graph = await page.evaluate(() => performance.getEntriesByType("resource").filter((e) => e.name.endsWith("/graph/")).length);
  say(graph === 1, "tree600", `${graph} /graph/ request(s), expected 1`);
  const n = await page.evaluate(() => [Number(document.querySelector('[data-testid="qa-tree"]').dataset.layoutNodes), document.querySelectorAll("[data-node]").length]);
  say(n[0] > 200 && n[1] < n[0], "tree600", `${n[1]} cards drawn of ${n[0]}`);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => {
    const t = (window.__frames = []); let last = performance.now();
    const tick = (now) => { t.push(now - last); last = now; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const before = await page.evaluate(() => window.__silsilahQa.treeCommits);
  const box = await page.locator('[data-testid="tree-canvas"]').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy); await page.mouse.down();
  await page.evaluate(() => { window.__frames.length = 0; });
  const t0 = Date.now();
  for (let i = 0; Date.now() - t0 < 3000; i++) await page.mouse.move(cx + 300 * Math.sin(i / 20), cy + 120 * Math.sin(i / 33));
  const f = await page.evaluate(() => [...window.__frames]);
  const after = await page.evaluate(() => window.__silsilahQa.treeCommits);
  await page.mouse.up();
  const fps = f.length / (f.reduce((s, x) => s + x, 0) / 1000), p95 = [...f].sort((x, y) => x - y)[Math.floor(f.length * 0.95)];
  say(after === before, "tree600", `${after - before} React commits during the drag, expected 0`);
  say(fps >= 50, "tree600", `${fps.toFixed(0)} fps, 95th percentile frame ${p95.toFixed(1)} ms, longest ${Math.max(...f).toFixed(1)} ms`);
  await close();
} else throw new Error("mode: theme | keys | treekeys | names | motion | reflow | tree600");
await browser.close();
console.log(fails ? `${fails} to look at.` : "Nothing to look at.");
