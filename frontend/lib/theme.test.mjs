// lib/theme.test.mjs: which pages are always light (CONTRACTS §2.5), and that the inline script agrees.
import { test } from "node:test";
import assert from "node:assert/strict";
import { THEME_SCRIPT, isAlwaysLight } from "./theme.ts";

const LIGHT = ["/", "/en", "/blog", "/blog/a-b", "/checkout/SIL-1", "/pay/x", "/login", "/login/lupa", "/join", "/join/X"];
const APP = ["/trees", "/trees/1/billing", "/share/x", "/staf", "/qa", "/english", "/blogs"];

function run(pathname, stored, deviceDark) {
  let theme;
  const scope = {
    localStorage: { getItem: () => stored },
    location: { pathname },
    window: { matchMedia: true },
    matchMedia: () => ({ matches: deviceDark }),
    document: { documentElement: { setAttribute: (_, v) => { theme = v; } } },
  };
  Function(...Object.keys(scope), THEME_SCRIPT)(...Object.values(scope));
  return theme;
}

test("theme: always-light pages ignore the stored choice and the device", () => {
  for (const p of LIGHT) {
    assert.equal(isAlwaysLight(p), true, p);
    assert.equal(run(p, "dark", true), "light", p);
  }
});

test("theme: app pages follow the choice, then the device", () => {
  for (const p of APP) {
    assert.equal(isAlwaysLight(p), false, p);
    assert.equal(run(p, "dark", false), "dark", p);
    assert.equal(run(p, "light", true), "light", p);
    assert.equal(run(p, null, true), "dark", p);
    assert.equal(run(p, null, false), "light", p);
  }
});
