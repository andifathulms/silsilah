// lib/motion.test.mjs: lib/motion.ts equals the motion tokens of app/tokens.css (DECISIONS §7.1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DUR, EASE, STAGGER_ITEM, STAGGER_ROW, easing, firstRevealThisSession, prefersReducedMotion } from "./motion.ts";

const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");
const ms = (name) => Number(new RegExp(`--${name}:\\s*(\\d+)ms`).exec(css)?.[1]);

test("motion: durations, staggers and curves are the tokens", () => {
  for (const [k, v] of Object.entries(DUR)) assert.equal(v, ms(`dur-${k}`), k);
  assert.equal(STAGGER_ROW, ms("stagger-row"));
  assert.equal(STAGGER_ITEM, ms("stagger-item"));
  for (const [k, v] of Object.entries(EASE)) {
    const m = new RegExp(`--ease-${k}:\\s*cubic-bezier\\(([^)]+)\\)`).exec(css);
    assert.deepEqual(m[1].split(",").map(Number), [...v], k);
  }
});

test("motion: easing() runs from 0 to 1, rises, never overshoots", () => {
  for (const name of Object.keys(EASE)) {
    const f = easing(name);
    assert.equal(f(0), 0);
    assert.equal(f(1), 1);
    let prev = 0;
    for (let i = 1; i <= 50; i++) {
      const y = f(i / 50);
      assert.ok(y >= prev - 1e-6 && y <= 1 + 1e-6, `${name} at ${i / 50}`);
      prev = y;
    }
  }
  assert.ok(Math.abs(easing("move")(0.5) - 0.5) < 1e-3);
});

test("motion: safe without a window", () => {
  assert.equal(prefersReducedMotion(), false);
  assert.equal(firstRevealThisSession("/"), false);
});
