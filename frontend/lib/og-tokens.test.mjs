import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEEP, LEAF_ON_DEEP, ON_DEEP, ON_DEEP_SOFT } from "./og-tokens.ts";

const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");
/** The first declaration of `name` in `text`. */
const first = (text, name) => new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(text)?.[1];

test("og-tokens: the card colours equal app/tokens.css", () => {
  const dark = css.slice(css.indexOf('[data-theme="dark"]'));
  const same = (a, b) => assert.equal(String(a).toLowerCase(), String(b).toLowerCase());
  same(first(css, "--deep"), DEEP);
  same(first(css, "--on-deep"), ON_DEEP);
  same(first(css, "--on-deep-soft"), ON_DEEP_SOFT);
  same(first(dark.slice(dark.indexOf("{")), "--leaf"), LEAF_ON_DEEP);
});
