// qa/run.mjs: `npm run qa`, the whole gate (CONTRACTS §9.3). Last line "Gate passed." (exit 0) or "Gate failed." (exit 1).
//
//   QA_PHASE=3 npm run qa                                  everything
//   QA_PHASE=3 npm run qa -- --only workspace,share-cover  these rows only, no tests, no site checks (while working)
//   QA_PHASE=3 npm run qa -- --before [--only …]           screenshots only, into qa/out/before/
//   QA_PHASE=3 npm run qa -- --copy-shots [--before] --only <rows>   no checks: the last run's shots → docs/redesign/shots/
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ENFORCE_FROM, RUNS_FROM, browserLevel, phaseFromEnv } from "./enforce.mjs";
import { RAHMAN, call, resolvePath, tokenFor, treeId } from "./fixture.mjs";
import { inject } from "./lib/dom.mjs";
import { cropJpeg } from "./lib/image.mjs";
import { ROUTES } from "./routes.mjs";
import { BACKEND, FRONTEND, OUT, PYTHON, WEB, djangoEnv, exec, startStack } from "./stack.mjs";

const VIEWPORTS = {
  phone: { name: "phone", width: 390, height: 844, mobile: true },
  desktop: { name: "desktop", width: 1440, height: 900, mobile: false },
};
const PAGE_CHECKS = ["boot", "text-size", "targets", "one-filled", "axe", "one-h1", "copy", "tree-lines", "tree-names", "tree-commits"];
const ROUTE_CHECKS = ["reduced-motion"];
const SITE_CHECKS = ["theme", "fonts", "noindex", "budget-share", "budget-landing", "og", "perf"];
const THEME = { L: "light", D: "dark" };
const PARALLEL = 4;

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const only = flag("--only") ? (args[args.indexOf("--only") + 1] ?? "").split(",").filter(Boolean) : null;
const phase = phaseFromEnv();
if (phase === null) fail("QA_PHASE is required: QA_PHASE=3 npm run qa");
for (const id of only ?? []) if (!ROUTES.some((r) => r.id === id)) fail(`no row "${id}" in qa/routes.mjs`);

function fail(message) {
  console.error(message);
  console.log("Gate failed.");
  process.exit(1);
}

/** PASS / WARN / FAIL lines of this run. */
const results = [];
const add = (level, check, where, detail = "") => results.push({ level, check, where, detail });

const { chromium } = await import("playwright").catch(() => fail("Playwright is missing: run `npm ci`."));
async function launch() {
  try {
    return await chromium.launch();
  } catch (e) {
    return fail(/Executable doesn't exist/.test(e.message) ? "No browser yet: run `npx playwright install chromium` once, then try again." : e.message);
  }
}

if (flag("--copy-shots")) await copyShots();
else await gate();

async function gate() {
  const shotsOnly = flag("--before");
  const rows = ROUTES.filter((r) => (only ? only.includes(r.id) : shotsOnly || r.from <= phase));
  const shots = `${OUT}${shotsOnly ? "before" : "shots"}/`;
  mkdirSync(shots, { recursive: true }); // never emptied: a run overwrites the pictures of its own rows only

  // The tests run while the stack is being built; only the type check goes before the web build, because both use
  // .next/types. The browser starts when everything is done.
  const steps = !shotsOnly && !only ? staticSteps() : {};
  const [stack] = await Promise.all([startStack({ buildAfter: steps.types }).catch((e) => fail(e.message)), steps.all]);
  const browser = await launch();
  const toolContext = await browser.newContext();
  const tool = await toolContext.newPage(); // a blank page for picture work
  const open = opener(browser);
  try {
    const modules = Object.fromEntries(await Promise.all(Object.keys(ENFORCE_FROM)
      .filter((id) => existsSync(fileURLToPath(new URL(`./checks/${id}.mjs`, import.meta.url))))
      .map(async (id) => [id, await import(`./checks/${id}.mjs`)])));

    const jobs = [];
    for (const route of rows) {
      for (const viewport of ["phone", "desktop"]) {
        for (const theme of route.themes) jobs.push(() => visit({ route, viewport, theme, shots, shotsOnly, modules, open }));
      }
      if (!shotsOnly) for (const id of ROUTE_CHECKS) if (!route.skip?.includes(id)) jobs.push(() => grade(id, route.id, modules[id].run({ open, route, tool })));
    }
    console.log(`QA: ${rows.length} rows, ${jobs.length} visits`);
    await pool(jobs, PARALLEL);

    if (!shotsOnly && !only) {
      const context = { open, tool, phase, routes: ROUTES, buildLog: stack.buildLog };
      const active = SITE_CHECKS.filter((id) => phase >= (RUNS_FROM[id] ?? 0));
      const [together, alone] = [active.filter((id) => !modules[id].alone), active.filter((id) => modules[id].alone)];
      console.log(`QA: site checks ${active.join(", ")}`);
      await pool(together.map((id) => () => grade(id, "site", modules[id].run(context))), 3);
      for (const id of alone) await grade(id, "site", modules[id].run(context));
    }
  } finally {
    await browser.close();
    stack.stop();
  }
  if (shotsOnly) {
    console.log(`Screenshots of ${rows.length} rows in frontend/qa/out/before/`);
    process.exit(results.some((r) => r.level === "FAIL") ? 1 : 0);
  }
  finish();
}

// --- steps 1-3: static tests, types, backend ------------------------------------------------------------------------

/** Starts steps 1-3 at once: { types, all }, promises. */
function staticSteps() {
  const step = async (check, where, cmd, cmdArgs, options) => {
    console.log(`QA: ${cmd} ${cmdArgs.join(" ")}`);
    const { code, text } = await exec(cmd, cmdArgs, options);
    for (const m of text.matchAll(/^QA-WARN ([\w-]+) (.+)$/gm)) add("WARN", m[1], "static", m[2]);
    if (code === 0) return add("PASS", check, where);
    writeFileSync(`${OUT}${check}.log`, text);
    const tail = text.split("\n").filter((l) => /^✖|AssertionError|error TS|^(FAIL|ERROR):|^\s+\+ /.test(l)).slice(0, 30).join("\n    ");
    add("FAIL", check, where, `${tail || text.slice(-1500)}\n    (all of it: frontend/qa/out/${check}.log)`);
  };
  mkdirSync(OUT, { recursive: true });
  const env = { ...process.env, QA_PHASE: String(phase) };
  const django = { cwd: BACKEND, env: djangoEnv() };
  const types = step("typecheck", "npm run typecheck", "npm", ["run", "typecheck"], { cwd: FRONTEND, env });
  const all = Promise.all([
    types,
    step("tests", "npm test", "npm", ["test"], { cwd: FRONTEND, env }),
    step("migrations", "backend", PYTHON, ["manage.py", "makemigrations", "--check", "--dry-run"], django),
    step("backend", "manage.py test", PYTHON, ["manage.py", "test"], django),
  ]);
  return { types, all };
}

// --- visits -----------------------------------------------------------------------------------------------------------

/** Opens a route in a fresh context, ready to look at: loaded, idle, fonts in, steps done. */
function opener(browser) {
  return async (route, { viewport, theme, reducedMotion, colorScheme, onPage } = {}) => {
    const v = VIEWPORTS[viewport];
    const dark = theme === "D";
    const shareTree = route.path.startsWith("/share"); // follows the device, not the stored choice
    const context = await browser.newContext({
      viewport: { width: v.width, height: v.height }, isMobile: v.mobile, hasTouch: v.mobile, deviceScaleFactor: 1,
      locale: "id-ID", timezoneId: "Asia/Jakarta", reducedMotion: reducedMotion ?? "no-preference",
      colorScheme: colorScheme ?? (dark && shareTree ? "dark" : "light"),
    });
    const token = route.as ? await tokenFor(route.as) : null;
    await context.addInitScript(([t, d]) => {
      if (t && !sessionStorage.getItem("qa-signed-in")) {
        localStorage.setItem("silsilah_token", t);
        sessionStorage.setItem("qa-signed-in", "1");
      }
      if (d) localStorage.setItem("silsilah_theme", "dark");
    }, [token, dark]);
    await route.before?.({ context, call, treeId, RAHMAN });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    const events = [];
    page.on("pageerror", (e) => events.push(`page error: ${e.message.split("\n")[0]}`));
    page.on("requestfailed", (r) => { if (r.url().includes("/_next/") && r.failure()?.errorText !== "net::ERR_ABORTED") events.push(`failed request ${r.url().replace(WEB, "")}`); });
    page.on("response", (r) => { if (r.url().includes("/_next/") && r.status() >= 400) events.push(`${r.status()} for ${r.url().replace(WEB, "")}`); });
    await onPage?.(page, context);
    const response = await page.goto(WEB + (await resolvePath(route.path)), { waitUntil: "networkidle", timeout: 45_000 });
    await page.evaluate(() => document.fonts.ready);
    if (route.steps) await route.steps(page, { viewport });
    return { page, response, status: response?.status() ?? 0, events, close: () => context.close() };
  };
}

async function visit({ route, viewport, theme, shots, shotsOnly, modules, open }) {
  const where = `${route.id} ${viewport} ${THEME[theme]}`;
  let opened;
  try {
    opened = await open(route, { viewport, theme });
    const { page, status, events } = opened;
    await settled(page);
    await page.screenshot({ path: `${shots}${route.id}.${viewport}.${THEME[theme]}.png`, fullPage: true });
    if (shotsOnly) return;
    await inject(page);
    for (const id of PAGE_CHECKS) {
      if (route.skip?.includes(id)) continue;
      await grade(id, where, modules[id].run({ page, route, status, events, viewport: VIEWPORTS[viewport] }));
    }
  } catch (e) {
    add("FAIL", "boot", where, e.message.split("\n").slice(0, 4).join(" "));
  } finally {
    await opened?.close();
  }
}
/** Entrances are over: no finite animation is still running. */
function settled(page) {
  return page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 3000)),
  ]).then(() => {}));
}

/** Records one check: no problem = PASS; a problem may carry its own level or og card kind. */
async function grade(check, where, running) {
  let problems;
  try {
    problems = await running;
  } catch (e) {
    problems = [`the check itself failed: ${e.message.split("\n")[0]}${e.cause ? ` (${e.cause.message})` : ""}`];
  }
  if (!problems.length) return add("PASS", check, where);
  for (const p of problems) {
    const detail = typeof p === "string" ? p : p.detail;
    add(p.level ?? browserLevel(check, phase, p.kind), check, where, detail);
  }
}
async function pool(jobs, size) {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: size }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await job();
  }));
}

// --- report -------------------------------------------------------------------------------------------------------------

function finish() {
  const order = { FAIL: 0, WARN: 1, PASS: 2 };
  const list = [...results].sort((a, b) => order[a.level] - order[b.level] || a.check.localeCompare(b.check) || a.where.localeCompare(b.where));
  const count = (l) => list.filter((r) => r.level === l).length;
  const failed = count("FAIL") > 0;
  const last = failed ? "Gate failed." : "Gate passed.";
  const summary = `Phase ${phase}: ${count("PASS")} passed, ${count("WARN")} warnings, ${count("FAIL")} failures${only ? ` (only ${only.join(", ")}: not a full gate)` : ""}`;

  for (const r of list) if (r.level === "FAIL" || (r.level === "WARN" && r.where !== "static")) console.log(`${r.level}  ${r.check}  ${r.where}  ${r.detail}`);
  const quiet = list.filter((r) => r.level === "WARN" && r.where === "static").length;
  if (quiet) console.log(`WARN  ${quiet} static warnings in legacy files (frontend/qa/out/report.md)`);
  console.log(summary);

  const cell = (s) => s.replace(/\|/g, "\\|").replace(/\n\s*/g, "<br>");
  const table = (rows) => rows.length ? ["| | Check | Where | Detail |", "|---|---|---|---|", ...rows.map((r) => `| ${r.level} | ${r.check} | ${r.where} | ${cell(r.detail)} |`)].join("\n") : "None.";
  const byFile = new Map(); // legacy warnings: one line per file and check, so the PR description stays readable
  for (const r of list) if (r.level === "WARN" && r.where === "static") { const k = `${r.check} in ${r.detail.split(":")[0]}`; byFile.set(k, (byFile.get(k) ?? 0) + 1); }
  writeFileSync(`${OUT}report.md`, [
    `## QA gate, phase ${phase}`, "", `**${last}** ${summary}`, "",
    "### Failures", table(list.filter((r) => r.level === "FAIL")), "",
    "### Warnings", table(list.filter((r) => r.level === "WARN" && r.where !== "static")), "",
    "### Legacy files (warn until the phase that rewrites them)", ...(byFile.size ? [...byFile].map(([k, n]) => `- ${n} x ${k}`) : ["None."]), "",
    "### Passed", [...new Set(list.filter((r) => r.level === "PASS").map((r) => r.check))].map((c) => `${c} (${list.filter((r) => r.level === "PASS" && r.check === c).length})`).join(", "), "",
  ].join("\n"));
  writeFileSync(`${OUT}report.json`, JSON.stringify({ phase, only, passed: !failed, results: list }, null, 1));
  console.log(last);
  process.exit(failed ? 1 : 0);
}

// --- --copy-shots ---------------------------------------------------------------------------------------------------------

async function copyShots() {
  if (!only) fail("--copy-shots needs --only <rows>: the rows this phase changed");
  const before = flag("--before");
  const from = `${OUT}${before ? "before" : "shots"}/`;
  const folder = fileURLToPath(new URL(`../../docs/redesign/shots/${String(phase).padStart(2, "0")}/`, import.meta.url));
  const to = before ? `${folder}before/` : folder;
  mkdirSync(to, { recursive: true });
  const browser = await launch();
  const page = await browser.newPage();
  for (const id of only) {
    for (const v of Object.values(VIEWPORTS)) {
      const name = `${id}.${v.name}.light`;
      if (!existsSync(`${from}${name}.png`)) { console.log(`no ${before ? "before-" : ""}shot of ${id} (${v.name}): run the gate first`); continue; }
      writeFileSync(`${to}${name}.jpg`, await cropJpeg(page, readFileSync(`${from}${name}.png`), v.width, v.height));
      console.log(`docs/redesign/shots/${to.slice(folder.length - 3)}${name}.jpg`);
    }
  }
  await browser.close();
  const size = (dir) => readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(`${dir}${e.name}/`) : statSync(`${dir}${e.name}`).size), 0);
  const mb = size(folder) / 1024 / 1024;
  console.log(`${mb > 2 ? "WARN  " : ""}docs/redesign/shots/${String(phase).padStart(2, "0")}/ is ${mb.toFixed(2)} MB${mb > 2 ? ", the target is under 2 MB" : ""}`);
  process.exit(0);
}
