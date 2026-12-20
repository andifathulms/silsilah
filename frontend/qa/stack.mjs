// qa/stack.mjs: the QA backend and web server (CONTRACTS §9.3). `npm run qa:stack` starts them and keeps them running;
// qa/run.mjs starts them for one gate run. Own database file, own ports: never the developer's data.
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
export const BACKEND = fileURLToPath(new URL("../../backend/", import.meta.url));
export const OUT = fileURLToPath(new URL("./out/", import.meta.url));
export const WEB = "http://127.0.0.1:3200";
export const API = "http://127.0.0.1:8200/api";

export const PYTHON = process.env.QA_PYTHON || (existsSync(`${BACKEND}.venv/bin/python`) ? `${BACKEND}.venv/bin/python` : "python3");

/** Environment of every QA Django command: SQLite in backend/qa.sqlite3, console mail, no keys of any real service. */
export function djangoEnv() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/^((POSTGRES|AWS|S3|R2|EMAIL|MIDTRANS|GOOGLE|DJANGO|BANK|QRIS)_|USE_S3$)/.test(k)) delete env[k];
  return {
    ...env,
    SQLITE_PATH: "qa.sqlite3",
    POSTGRES_DB: "", // empty, not absent: python-dotenv never overrides a name that is set
    DJANGO_DEBUG: "true",
    DJANGO_ALLOWED_HOSTS: "127.0.0.1,localhost",
    CORS_ALLOWED_ORIGINS: WEB,
    FRONTEND_URL: WEB,
    PYTHONWARNINGS: "ignore",
  };
}
const webEnv = () => ({
  ...process.env,
  NEXT_PUBLIC_API_BASE: API,
  API_INTERNAL_URL: API,
  NEXT_PUBLIC_SITE_URL: WEB,
  NEXT_PUBLIC_QA: "1",
  NEXT_TELEMETRY_DISABLED: "1",
});

/** Run a command to its end: { code, text }. */
export function exec(cmd, args, options) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...options });
    let text = "";
    for (const s of [child.stdout, child.stderr]) s.setEncoding("utf8").on("data", (d) => { text += d; });
    child.on("error", (e) => resolve({ code: 127, text: `${text}${cmd}: ${e.message}` }));
    child.on("close", (code) => resolve({ code, text }));
  });
}
/** The same, but a failure throws with the last lines of the output. */
async function must(cmd, args, options) {
  const { code, text } = await exec(cmd, args, options);
  if (code !== 0) throw new Error(`${cmd} ${args.join(" ")} failed\n${text.split("\n").slice(-40).join("\n")}`);
  return text;
}

async function answers(url) {
  try {
    return (await fetch(url)).status < 500;
  } catch {
    return false;
  }
}
/** Wait until `url` answers; fails at once when the server behind it exits. */
async function until(url, child, name, log) {
  const end = Date.now() + 60_000;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error(`${name} stopped (exit ${child.exitCode})\n${log.text.slice(-3000)}`);
    if (await answers(url)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`${name} did not answer at ${url}\n${log.text.slice(-3000)}`);
}
function serve(cmd, args, options) {
  const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...options });
  const log = { text: "" };
  for (const s of [child.stdout, child.stderr]) s.on("data", (d) => { log.text = (log.text + d).slice(-200_000); });
  return [child, log];
}

/** `manage.py runserver` with a longer connection queue: its default of 10 resets connections when several QA visits
 *  load a page at once. */
const RUNSERVER = [
  "from django.core.servers.basehttp import WSGIServer",
  "from django.core.management import execute_from_command_line",
  "WSGIServer.request_queue_size = 128",
  "execute_from_command_line(['manage.py', 'runserver', '127.0.0.1:8200', '--noreload'])",
].join("\n");

/** Build, migrate, seed and start. Resolves to { stop(), buildLog }. `buildAfter`: the web build waits for it (the type
 *  check reads .next/types, which a build rewrites). */
export async function startStack({ say = console.log, buildAfter } = {}) {
  for (const [url, what] of [[`${API}/blog/`, "port 8200"], [WEB, "port 3200"]]) {
    if (await answers(url)) throw new Error(`${what} is already in use. Stop the QA stack that is running (npm run qa:stack), then try again.`);
  }
  mkdirSync(OUT, { recursive: true });

  say("QA stack: database, seed and web build");
  for (const f of ["qa.sqlite3", "qa.sqlite3-journal", "qa.sqlite3-wal", "qa.sqlite3-shm"]) rmSync(BACKEND + f, { force: true });
  const env = djangoEnv();
  const manage = (...args) => must(PYTHON, ["manage.py", ...args], { cwd: BACKEND, env });
  const database = async () => {
    await manage("migrate", "--verbosity", "0");
    await manage("seed_demo", "--fresh");
    if (existsSync(`${BACKEND}people/management/commands/seed_structures.py`)) await manage("seed_structures");
  };
  const build = async () => {
    await buildAfter;
    return must("npm", ["run", "build"], { cwd: FRONTEND, env: webEnv() });
  };
  const [buildLog] = await Promise.all([build(), database()]);
  writeFileSync(`${OUT}build.log`, buildLog);
  // The standalone server does not serve these two folders by itself (next.config.js `output`, output.md).
  const standalone = `${FRONTEND}.next/standalone/`;
  for (const [from, to] of [["public", "public"], [".next/static", ".next/static"]]) {
    rmSync(standalone + to, { recursive: true, force: true });
    cpSync(FRONTEND + from, standalone + to, { recursive: true });
  }

  say("QA stack: servers");
  const [api, apiLog] = serve(PYTHON, ["-c", RUNSERVER], { cwd: BACKEND, env: { ...env, DJANGO_SETTINGS_MODULE: "silsilah.settings" } });
  const [web, webLog] = serve(process.execPath, ["server.js"], { cwd: standalone, env: { ...webEnv(), PORT: "3200", HOSTNAME: "127.0.0.1" } });
  const stop = () => { api.kill(); web.kill(); };
  process.on("exit", stop);
  try {
    await Promise.all([until(`${API}/blog/`, api, "The QA backend", apiLog), until(WEB, web, "The QA web server", webLog)]);
  } catch (e) {
    stop();
    throw e;
  }
  return { stop, buildLog };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stack = await startStack();
  console.log(`\nRunning. Web ${WEB}  API ${API}\nAccounts: demo, budi, citra, gita, surya, staf; password demopass123. Ctrl+C stops it.`);
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { stack.stop(); process.exit(0); });
  setInterval(() => {}, 1 << 30);
}
