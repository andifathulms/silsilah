// lib/palette.test.mjs: every contrast pair of DECISIONS §3.9 and §12.7, measured from app/tokens.css.
// A new token pair is added here in the same change as the token (DECISIONS §3.8 rule 8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { report } from "../qa/enforce.mjs";

const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");
function block(re) {
  const m = re.exec(css);
  assert.ok(m, `app/tokens.css: no block ${re}`);
  const open = m.index + m[0].length - 1;
  return css.slice(open + 1, css.indexOf("}", open));
}
const decls = (body) => Object.fromEntries([...body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)].map((m) => [m[1], m[2].trim()]));
const poster = decls(block(/\.poster-sheet\s*\{/));
const THEMES = {
  light: { ...decls(block(/:root,\s*\[data-theme="light"\]\s*\{/)), ...poster },
  dark: { ...decls(block(/:root\[data-theme="dark"\],\s*\[data-theme="dark"\]\s*\{/)), ...poster },
};
function hex(theme, name, seen = []) {
  const v = THEMES[theme][name];
  assert.ok(v, `${theme}: --${name} is not declared in app/tokens.css`);
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(v);
  if (ref) return hex(theme, ref[1], [...seen, name]);
  assert.match(v, /^#[0-9a-f]{6}$/i, `${theme}: --${name} must resolve to #RRGGBB, got ${v}`);
  return v;
}
function lum(h) {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const P = [];
const txt = (f, b, w) => P.push([f, b, 4.5, w]);
const gfx = (f, b, w, m = 3.0) => P.push([f, b, m, w]);
for (const f of ["ink", "ink-soft", "muted"]) for (const b of ["bg", "surface", "surface-2", "accent-tint"]) txt(f, b, `${f} text`);
txt("placeholder", "surface", "input placeholder");
txt("ink", "deceased-fill", "deceased name"); txt("ink-soft", "deceased-fill", "deceased years");
txt("ink", "pending-tint", "pending ghost name"); txt("ink", "chip-bg", "fold pill / overview label text"); txt("ink-soft", "chip-bg", "line chip text");
for (const b of ["bg", "surface", "surface-2", "accent-tint"]) txt("link", b, "link");
txt("on-accent", "accent", "filled button"); txt("on-accent", "accent-hover", "filled button hover");
txt("on-deep", "deep", "cover title/text"); txt("on-deep-soft", "deep", "cover secondary"); txt("deep", "on-deep", "light CTA on deep");
for (const s of ["danger", "pending", "success", "info"]) {
  txt(s, `${s}-tint`, `${s} text on tint`); txt(s, "bg", `${s} text on bg`); txt(s, "surface", `${s} text on surface`);
  gfx(`${s}-edge`, "bg", `${s} border/icon on bg`); gfx(`${s}-edge`, `${s}-tint`, `${s} border on tint`);
}
for (const g of ["male", "female", "none"]) {
  txt(`${g}-edge`, `${g}-tint`, `${g} initials on tint (panel)`);
  gfx(`${g}-edge`, "surface", `${g} glyph edge on living card`); gfx(`${g}-edge`, "deceased-fill", `${g} glyph edge on deceased card`);
}
txt("toast-ink", "toast-bg", "toast text"); gfx("toast-ok", "toast-bg", "toast success icon"); gfx("toast-err", "toast-bg", "toast error icon");
for (const b of ["bg", "surface", "surface-2"]) gfx("border-control", b, "control border");
gfx("border-control", "deceased-fill", "node edge vs deceased fill");
gfx("border-control", "bg", "living node edge vs canvas");
gfx("line", "bg", "descent/couple line vs canvas", 4.5);
gfx("frame-deceased", "bg", "deceased outer frame vs canvas"); gfx("frame-deceased", "deceased-fill", "deceased inner frame vs fill");
gfx("path", "bg", "highlighted path vs canvas"); gfx("selected-edge", "bg", "selected edge vs canvas"); gfx("selected-edge", "accent-tint", "selected edge vs its fill");
gfx("pending-edge", "bg", "pending line vs canvas"); gfx("border-control", "bg", "placeholder dash vs canvas");
for (const b of ["bg", "surface", "surface-2", "accent-tint"]) gfx("focus", b, "focus ring");
gfx("accent", "bg", "filled button vs page"); gfx("accent", "surface", "filled button vs surface");
gfx("leaf", "bg", "mark leaf vs page");
txt("paper-ink", "paper", "poster name/text"); txt("paper-ink-muted", "paper", "poster years/meta"); gfx("paper-line", "paper", "poster tree line vs paper", 4.5);
// DECISIONS §12.7, measured pairs added in round 3
txt("ink-soft", "info-tint", "notice text on info tint"); txt("ink-soft", "pending-tint", "notice text on pending tint"); txt("link", "info-tint", "link on info tint");

test("palette: 85 pairs per theme meet their minimum", () => {
  assert.equal(P.length, 85);
  const fails = [];
  for (const theme of Object.keys(THEMES)) {
    for (const [f, b, min, what] of P) {
      const r = ratio(hex(theme, f), hex(theme, b));
      if (r < min) {
        const bad = report("palette", "app/tokens.css", 0, `${theme} ${what}: --${f} on --${b} = ${r.toFixed(2)} < ${min}`);
        if (bad) fails.push(bad);
      }
    }
  }
  assert.deepEqual(fails, []);
});
