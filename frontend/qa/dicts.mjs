// qa/dicts.mjs: the i18n dictionaries as plain objects for node tests and the QA copy check. lib/i18n.tsx holds
// JSX, so it cannot be imported by node; this reads every `const <name>: Dict = { … }` in lib/i18n*.ts(x) as
// text and evaluates the object literal. "en" and "<x>En" are English, "id" and "<x>Id" Indonesian. A spread
// (`...KIN_WORDS.id`) evaluates to nothing.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LIB = fileURLToPath(new URL("../lib/", import.meta.url));

function literalAt(src, open) {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === "\\") i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
    if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i) + 1; continue; }
    if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return src.slice(open, i + 1);
  }
  throw new Error("qa/dicts.mjs: unclosed dictionary literal");
}
const scope = new Proxy({}, { has: () => true, get: (_, k) => (k === Symbol.unscopables ? undefined : {}) });
const evaluate = (text) => Function("scope", `with (scope) { return (${text}); }`)(scope);

/** { en, id, files }: merged in the order the app merges them (lib/i18n.tsx first, then the others by name). */
export function loadDicts() {
  const en = {}, id = {}, files = [];
  const names = readdirSync(LIB).filter((n) => /^i18n[\w-]*\.tsx?$/.test(n))
    .sort((a, b) => (a === "i18n.tsx" ? -1 : b === "i18n.tsx" ? 1 : a.localeCompare(b)));
  for (const file of names) {
    const src = readFileSync(LIB + file, "utf8");
    for (const m of src.matchAll(/(?:export\s+)?const\s+(\w+)\s*:\s*Dict\s*=\s*\{/g)) {
      const locale = m[1] === "en" || /En$/.test(m[1]) ? "en" : m[1] === "id" || /Id$/.test(m[1]) ? "id" : null;
      if (!locale) continue;
      Object.assign(locale === "en" ? en : id, evaluate(literalAt(src, m.index + m[0].length - 1)));
      files.push(`${file}:${m[1]}`);
    }
  }
  return { en, id, files };
}
