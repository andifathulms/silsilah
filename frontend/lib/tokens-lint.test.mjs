// lib/tokens-lint.test.mjs: every custom property used or declared in app/, components/ and lib/ is a token of
// app/tokens.css (DECISIONS §11.2), or, until phase 10, a legacy alias (app/tokens-legacy.css) or a LEGACY_LOCAL name.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGACY_LOCAL, isExempt, phaseFromEnv, report } from "../qa/enforce.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SKIP = new Set(["node_modules", ".next", "test-fixtures"]);
export function sourceFiles(exts = /\.(css|tsx?)$/) {
  const out = [];
  const walk = (rel) => {
    for (const e of readdirSync(join(ROOT, rel), { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(p);
      else if (exts.test(e.name) && !e.name.endsWith(".test.mjs")) out.push(p);
    }
  };
  for (const top of ["app", "components", "lib"]) walk(top);
  return out.sort();
}
const declared = (rel) =>
  existsSync(join(ROOT, rel)) ? new Set([...readFileSync(join(ROOT, rel), "utf8").matchAll(/(--[a-zA-Z][\w-]*)\s*:/g)].map((m) => m[1])) : new Set();

test("tokens: every custom property is declared in app/tokens.css", () => {
  const phase = phaseFromEnv();
  const TOKENS = declared("app/tokens.css");
  const LEGACY = declared("app/tokens-legacy.css");
  const allowed = (name) =>
    TOKENS.has(name) ||
    (LEGACY.has(name) && (phase === null || phase < 10)) ||
    (name in LEGACY_LOCAL && (phase === null || phase < LEGACY_LOCAL[name]));
  const fails = [];
  for (const file of sourceFiles()) {
    if (isExempt(file) || file === "app/tokens-legacy.css") continue;
    const lines = readFileSync(join(ROOT, file), "utf8").split("\n");
    const re = file.endsWith(".css") ? /var\(\s*(--[a-zA-Z][\w-]*)|(?:^|[\s;{])(--[a-zA-Z][\w-]*)\s*:/g : /(?:var\(\s*|["'`])(--[a-zA-Z][\w-]*)/g;
    lines.forEach((text, i) => {
      for (const m of text.matchAll(re)) {
        const name = m[1] ?? m[2];
        if (!allowed(name)) {
          const bad = report("tokens", file, i + 1, `${name} is not a token`, phase);
          if (bad) fails.push(bad);
        }
      }
    });
  }
  assert.deepEqual(fails, []);
});
