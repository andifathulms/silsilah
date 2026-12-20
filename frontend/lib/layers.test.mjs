// lib/layers.test.mjs: Escape and Back close the top layer only (spec-editor §6.3), against a small fake history.
import { test } from "node:test";
import assert from "node:assert/strict";

const entries = [{ state: { n: 0 }, path: "/trees" }, { state: { n: 1 }, path: "/trees/1" }];
let at = 1;
const on = { keydown: [], popstate: [] };
const location = { get pathname() { return entries[at].path; } };
const fire = (type, extra = {}) => {
  let stopped = false;
  const e = { preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped = true; }, ...extra };
  for (const f of on[type]) if (!stopped) f(e);
  return stopped;
};
const history = {
  get state() { return entries[at].state; },
  pushState(state) { entries.splice(at + 1, Infinity, { state, path: entries[at].path }); at++; },
  back() { if (at > 0) { at--; fire("popstate"); } },
};
globalThis.window = { history, location, addEventListener: (t, f) => on[t].push(f) };
globalThis.document = { addEventListener: (t, f) => on[t].push(f) };
const { pushLayer, topLayer } = await import("./layers.ts");
const tick = () => new Promise((r) => setTimeout(r, 1));

test("layers: Escape closes only the top layer", () => {
  const log = [];
  const a = pushLayer(() => { log.push("a"); a(); });
  const b = pushLayer(() => { log.push("b"); b(); });
  fire("keydown", { key: "Escape" });
  assert.deepEqual(log, ["b"]);
  fire("keydown", { key: "Escape" });
  assert.deepEqual(log, ["b", "a"]);
  assert.equal(topLayer(), null);
});

test("layers: Back after a button close leaves the page in one press", () => {
  assert.equal(entries.length, 4); // two left-over entries
  history.back();
  assert.equal(location.pathname, "/trees");
});

test("layers: Back closes the open layer and stays on the page; a refusal keeps the layer and its entry", async () => {
  at = 1; entries.length = 2;
  let dirty = true, closed = 0;
  const off = pushLayer(() => { if (!dirty) { closed++; off(); } });
  history.back();
  await tick();
  assert.equal(closed, 0);
  assert.equal(history.state.silsilahDepth, 1);
  dirty = false;
  history.back();
  await tick();
  assert.equal(closed, 1);
  assert.equal(location.pathname, "/trees/1");
  assert.equal(history.state.silsilahDepth, undefined);
});

test("layers: a layer mounted twice (React StrictMode) adds one entry", () => {
  assert.equal(history.state.silsilahDepth, undefined);
  const off1 = pushLayer(() => {});
  off1();
  const off2 = pushLayer(() => {});
  assert.equal(history.state.silsilahDepth, 1);
  assert.equal(entries.length, 3);
  off2();
});
