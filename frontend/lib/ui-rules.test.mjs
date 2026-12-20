// lib/ui-rules.test.mjs: the visual rules of CONTRACTS §2.6, read from the source of app/, components/ and lib/.
// Legacy files warn until the phase that rewrites them (qa/enforce.mjs LEGACY_FILES); everything else fails.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isExempt, report } from "../qa/enforce.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const files = [];
(function walk(rel) {
  for (const e of readdirSync(join(ROOT, rel), { withFileTypes: true })) {
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { if (!["node_modules", ".next", "test-fixtures"].includes(e.name) && (rel || ["app", "components", "lib"].includes(e.name))) walk(p); }
    else if (rel && /\.(css|tsx?)$/.test(e.name) && !isExempt(p) && p !== "app/tokens-legacy.css") files.push(p);
  }
})("");

/** Same length, comments blanked, so line numbers stay right. */
const blank = (s) => s.replace(/[^\n]/g, " ");
const noCssComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank);
const noTsComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, (m, a) => a + blank(m.slice(a.length)));
const lineOf = (s, i) => s.slice(0, i).split("\n").length;

const MEDIA = new Set(["(min-width: 760px)", "(min-width: 1024px)", "(max-width: 759.98px)", "(max-width: 1023.98px)"]);
const LAYOUT = /\b(width|height|top|left|right|bottom|margin[\w-]*|padding[\w-]*|inset[\w-]*|clip-path|filter|d)\b/;
const LITERAL_TIME = /(?<![\w.-])\d*\.?\d+m?s\b|cubic-bezier\(/;
const OLD_GOLD = /#(c6a15b|b8893b|d9b871|a87b2f|e9d9b0|8a6a2c|a9761d|c2922e)\b/i;
const RADIUS_OK = /^(?:(?:var\(--r-(?:sm|md|lg|pill)\)|0|50%|inherit)(?:\s+|$|\s*\/\s*))+$/;

/** A shadow is none, var(--shadow-float), or rings and insets coloured with var(--…) and no blur (DECISIONS §5.4). */
function shadowOk(v) {
  if (/^(none|inherit|var\(--shadow-float\))$/.test(v)) return true;
  return v.split(/,(?![^(]*\))/).every((part) => {
    const nums = part.replace(/var\([^)]*\)|inset/g, "").trim().split(/\s+/).filter(Boolean);
    return /var\(--/.test(part) && nums.slice(0, 3).every((n) => /^0(px)?$/.test(n)) && nums.length <= 4;
  });
}

/** [rule, detail] for one CSS declaration. */
function cssDeclaration(prop, value, selector) {
  const out = [];
  const v = value.trim().replace(/\s*!important$/, "");
  if (/!important/.test(value)) out.push(["important", `${prop}: ${value.trim()}`]);
  if (prop === "text-transform" && /uppercase/.test(v)) out.push(["uppercase", selector]);
  if (prop === "letter-spacing" && !/\.code\b/.test(selector)) {
    const em = /^(-?[\d.]+)em$/.exec(v);
    if (em ? Number(em[1]) > 0.02 : !/^(0|normal|inherit|var\()/.test(v)) out.push(["tracking", `${selector} ${v}`]);
  }
  if (/(linear|radial|conic)-gradient\(/.test(v)) out.push(["gradient", `${selector} ${prop}`]);
  if (/var\(--(gold|brass)/.test(v) || OLD_GOLD.test(v) || /\.(gold|brass)\b/.test(selector)) out.push(["brass", `${selector} ${prop}: ${v}`]);
  if (prop === "font-style" && /italic|oblique/.test(v)) out.push(["italic", selector]);
  if (prop === "font" && /\b(italic|oblique)\b/.test(v)) out.push(["italic", selector]);
  if (prop === "font-size" || prop === "font") {
    const m = (prop === "font" ? /(?:^|\s)([\d.]+)(px|rem|em)(?:\/|\s)/ : /^([\d.]+)(px|rem|em)$/).exec(v);
    const px = m ? Number(m[1]) * (m[2] === "px" ? 1 : 16) : null;
    const control = /(^|[\s,>+~])(input|select|textarea|button)\b|\.(btn|input)\b/.test(selector.split(",").pop().trim().split(/\s+/).pop());
    if (px !== null && px < (control ? 16 : 14)) out.push(["font-size", `${selector} ${v}`]);
  }
  if (/^(transition|animation)(-(duration|delay|timing-function))?$/.test(prop) && LITERAL_TIME.test(v.replace(/\b0s\b|\b0ms\b/g, ""))) out.push(["motion-literal", `${selector} ${v}`]);
  if (prop === "transition" || prop === "transition-property") {
    for (const part of v.split(/,(?![^(]*\))/)) {
      const name = part.trim().split(/\s+/)[0];
      if (name === "stroke-dashoffset") out.push(["dashoffset", selector]);
      else if (name === "all" || LAYOUT.test(name)) out.push(["layout-animation", `${selector} ${name}`]);
    }
  }
  if ((prop === "animation" || prop === "animation-iteration-count") && /\binfinite\b/.test(v) && !/\b(skel|spin)\b/.test(v)) out.push(["loops", `${selector} ${v}`]);
  if (/^border(-(top|bottom|start|end)(-(left|right|start|end)))?-radius$/.test(prop) && !RADIUS_OK.test(v)) out.push(["radius", `${selector} ${v}`]);
  if (prop === "box-shadow" && !shadowOk(v)) out.push(["shadow", `${selector} ${v}`]);
  return out;
}

function scanCss(src) {
  const css = noCssComments(src);
  const hits = [];
  for (const m of css.matchAll(/@media([^{]+)\{/g)) {
    for (const w of m[1].matchAll(/\([^)]*\b(?:min|max)-width[^)]*\)|\([^)]*\bwidth\s*[<>][^)]*\)/g)) {
      if (!MEDIA.has(w[0].replace(/\s+/g, " "))) hits.push([lineOf(css, m.index), "media", w[0]]);
    }
  }
  const stack = [];
  let from = 0;
  const declare = (end) => {
    const raw = css.slice(from, end);
    const c = raw.indexOf(":");
    if (c < 0 || !stack.length) return;
    const prop = raw.slice(0, c).trim().toLowerCase();
    if (!/^[a-z-]+$/.test(prop) || prop.startsWith("--")) return;
    const selector = stack.filter((s) => !s.startsWith("@") || s.startsWith("@keyframes")).join(" ").replace(/\s+/g, " ");
    const line = lineOf(css, from + raw.length - raw.trimStart().length);
    if (stack.some((s) => s.startsWith("@keyframes"))) {
      if (prop === "stroke-dashoffset") hits.push([line, "dashoffset", selector]);
      else if (LAYOUT.test(prop) && /^(width|height|top|left|right|bottom|margin|padding|inset|clip-path|filter|d)/.test(prop)) hits.push([line, "layout-animation", `${selector} ${prop}`]);
    }
    for (const [rule, detail] of cssDeclaration(prop, raw.slice(c + 1), selector)) hits.push([line, rule, detail]);
  };
  let paren = 0, quote = "";
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (quote) { if (ch === quote && css[i - 1] !== "\\") quote = ""; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "(") paren++;
    else if (ch === ")") paren--;
    else if (paren) continue;
    else if (ch === "{") { stack.push(css.slice(from, i).trim()); from = i + 1; }
    else if (ch === ";") { declare(i); from = i + 1; }
    else if (ch === "}") { declare(i); stack.pop(); from = i + 1; }
  }
  return hits;
}

const COPY = /(^|\/)(i18n[\w-]*|landing-copy|legal-copy|tree-words|kin-words|format)\.tsx?$/;
function scanTs(src, file) {
  const ts = noTsComments(src);
  const hits = [];
  const each = (re, rule, detail = (m) => m[0].trim()) => {
    for (const m of ts.matchAll(re)) {
      const d = detail(m);
      if (d) hits.push([lineOf(ts, m.index), rule, d]);
    }
  };
  each(/\.toLocale(Date|Time)?String\(/g, "to-locale");
  each(/(linear|radial|conic)-gradient\(/g, "gradient");
  each(/var\(--(gold|brass)[\w-]*/g, "brass");
  each(/(?<![&\w/])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8}|[0-9a-fA-F]{3})(?![\w-])/g, "hex");
  each(/textTransform\s*:\s*["']uppercase/g, "uppercase");
  each(/fontStyle\s*:\s*["']italic/g, "italic");
  each(/letterSpacing\s*:\s*["']?([\d.]+)(em)?/g, "tracking", (m) => (Number(m[1]) > 0.02 ? m[0] : ""));
  each(/fontSize\s*:\s*["']?([\d.]+)(px|rem)?/g, "font-size", (m) => (Number(m[1]) * (m[2] === "rem" ? 16 : 1) < 14 ? m[0] : ""));
  each(/(?:transition|animation)\s*:[^\n;]*/g, "motion-literal", (m) => (LITERAL_TIME.test(m[0].replace(/\b0m?s\b/g, "")) ? m[0] : ""));
  each(/strokeDashoffset/g, "dashoffset");
  each(/borderRadius\s*:\s*(?:["'](?!var\(--r-|0["']|50%|inherit)[^"']*["']|[1-9]\d*)/g, "radius");
  each(/boxShadow\s*:\s*["'`]([^"'`]*)["'`]/g, "shadow", (m) => (shadowOk(m[1]) ? "" : m[0]));
  each(/from\s+["'](framer-motion|motion|motion\/[^"']+|gsap|animejs|react-spring|@react-spring\/[^"']+|lottie[\w-]*|aos)["']/g, "anim-lib");
  each(/\b(countUp|CountUp|useCountUp|AnimatedNumber)\b/g, "count-up");
  if (COPY.test(file)) each(/(?![©®™↑→↓←↔])\p{Extended_Pictographic}/gu, "emoji");
  return hits;
}

test("ui-rules: CONTRACTS §2.6", () => {
  const fails = [];
  for (const file of files.sort()) {
    const src = readFileSync(join(ROOT, file), "utf8");
    for (const [line, rule, detail] of file.endsWith(".css") ? scanCss(src) : scanTs(src, file)) {
      const bad = report("ui-rules", file, line, `${rule}: ${detail.slice(0, 120)}`);
      if (bad) fails.push(bad);
    }
  }
  assert.deepEqual(fails, []);
});

test("ui-rules: the scanner sees what it must see", () => {
  const css = (s) => scanCss(s).map((h) => h[1]);
  assert.deepEqual(css(".a { text-transform: uppercase; }"), ["uppercase"]);
  assert.deepEqual(css(".a { letter-spacing: 0.06em; }"), ["tracking"]);
  assert.deepEqual(css(".code { letter-spacing: 0.08em; }"), []);
  assert.deepEqual(css(".a { transition: opacity 0.2s ease; }"), ["motion-literal"]);
  assert.deepEqual(css(".a { transition: width var(--dur-move) var(--ease-move); }"), ["layout-animation"]);
  assert.deepEqual(css(".a { border-radius: 8px; }"), ["radius"]);
  assert.deepEqual(css(".a { border-radius: var(--r-lg) var(--r-lg) 0 0; }"), []);
  assert.deepEqual(css(".a { box-shadow: 0 2px 8px var(--ink); }"), ["shadow"]);
  assert.deepEqual(css(".a { box-shadow: 0 0 0 1.5px var(--focus), inset 0 0 0 2px var(--bg); }"), []);
  assert.deepEqual(css("@media (max-width: 640px) { .a { color: red; } }"), ["media"]);
  assert.deepEqual(css(".a { font: 600 13px/18px var(--font-sans); }"), ["font-size"]);
  assert.deepEqual(css(".b button { font-size: 14px; }"), ["font-size"]);
  assert.deepEqual(css("@keyframes x { to { height: 0; } }"), ["layout-animation"]);
  const ts = (s, f = "a.tsx") => scanTs(s, f).map((h) => h[1]);
  assert.deepEqual(ts('const c = "#175A3E"; // #fff in a comment'), ["hex"]);
  assert.deepEqual(ts('<a href="#main">x</a>'), []);
  assert.deepEqual(ts('const s = { borderRadius: 8 };'), ["radius"]);
  assert.deepEqual(ts('const id = { a: "Halo 🙏" };', "lib/i18n.tsx"), ["emoji"]);
  assert.ok(existsSync(join(ROOT, "app/tokens.css")));
});
