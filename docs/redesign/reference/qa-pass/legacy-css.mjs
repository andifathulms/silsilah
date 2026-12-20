// node legacy-css.mjs <css file> : run in frontend/. Which rules of a stylesheet can still match the source?
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const file = process.argv[2];
const words = new Map(); // token in a string literal -> files
const prefixes = new Set(); // "is-" of `is-${variant}`
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== "test-fixtures") walk(p); continue; }
    if (!/\.tsx?$/.test(e.name)) continue;
    const src = readFileSync(p, "utf8");
    for (const m of src.matchAll(/([\w-]+-)\$\{/g)) prefixes.add(m[1]);
    for (const re of [/"[^"\n]*"/g, /'[^'\n]*'/g, /`[^`]*`/g])
      for (const s of src.matchAll(re))
        for (const w of s[0].split(/[^\w-]+/)) if (w) (words.get(w) ?? words.set(w, new Set()).get(w)).add(p);
  }
};
["app", "components", "lib"].forEach(walk);
const used = (c) => words.has(c) || /^lucide/.test(c) /* written by lucide-react */ || [...prefixes].some((p) => c.startsWith(p));

const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const rules = [];
const parse = (from, to, at) => {
  let start = from;
  for (let i = from; i < to; i++) {
    if (css[i] === ";") { start = i + 1; continue; }
    if (css[i] !== "{") continue;
    let depth = 1, j = i + 1;
    for (; depth && j < to; j++) depth += css[j] === "{" ? 1 : css[j] === "}" ? -1 : 0;
    const raw = css.slice(start, i), head = raw.trim().replace(/\s+/g, " ");
    const line = css.slice(0, start + raw.length - raw.trimStart().length).split("\n").length;
    if (/^@(media|supports|layer|container)/.test(head)) parse(i + 1, j - 1, head);
    else rules.push({ line, head, at });
    i = j - 1; start = j;
  }
};
parse(0, css.length, "");
const groups = { DEAD: [], LIVE: [], ELEMENT: [], KEYFRAMES: [] };
for (const r of rules) {
  if (r.head.startsWith("@")) { groups.KEYFRAMES.push(`${r.line}\t${r.head}`); continue; }
  const live = r.head.split(/,(?![^(]*\))/).map((s) => s.trim())
    .map((s) => ({ s, classes: [...s.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((m) => m[1]) }))
    .filter((x) => x.classes.every(used));
  const where = r.at ? ` [${r.at}]` : "";
  if (!live.length) groups.DEAD.push(`${r.line}\t${r.head}${where}`);
  else if (live.some((x) => !x.classes.length)) groups.ELEMENT.push(`${r.line}\t${r.head}${where}`);
  else {
    const c = live[0].classes.map((k) => [k, words.get(k)]).sort((a, b) => (a[1]?.size ?? 0) - (b[1]?.size ?? 0))[0];
    groups.LIVE.push(`${r.line}\t${live.map((x) => x.s).join(", ")}${where}\t<- ${[...(c[1] ?? ["a template literal or lucide-react"])].slice(0, 4).join(" ")}`);
  }
}
for (const [k, v] of Object.entries(groups)) console.log(`${k} ${v.length}\n${v.join("\n")}\n`);
