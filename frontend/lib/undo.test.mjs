import test from "node:test";
import assert from "node:assert/strict";
import { dropUndo, newestUndoable, pushUndo } from "./undo.ts";
import { UNDO_WINDOW_MS } from "./changes.ts";

const MIN = 60 * 1000;
const entry = (id, at, status = "approved") => ({ request: { id, status }, summary: `s${id}`, at });

test("undo: newest last, one entry per request", () => {
  let s = [];
  s = pushUndo(s, entry(1, 0));
  s = pushUndo(s, entry(2, 1));
  s = pushUndo(s, entry(1, 2));
  assert.deepEqual(s.map((e) => e.request.id), [2, 1]);
});

test("undo: at most 20 entries, the oldest go first", () => {
  let s = [];
  for (let i = 1; i <= 25; i++) s = pushUndo(s, entry(i, i));
  assert.equal(s.length, 20);
  assert.equal(s[0].request.id, 6);
  assert.equal(s[19].request.id, 25);
});

test("undo: an applied change can be taken back for 15 minutes", () => {
  assert.equal(UNDO_WINDOW_MS, 15 * MIN);
  const s = [entry(1, 0)];
  assert.equal(newestUndoable(s, 14 * MIN + 59 * 1000)?.request.id, 1);
  assert.equal(newestUndoable(s, 15 * MIN + 1000), null);
});

test("undo: a pending change can be withdrawn at any age", () => {
  const s = [entry(1, 0, "pending"), entry(2, 0)];
  assert.equal(newestUndoable(s, 2 * 60 * MIN)?.request.id, 1);
  assert.equal(newestUndoable(s, 5 * MIN)?.request.id, 2);
});

test("undo: dropUndo removes one request", () => {
  const s = [entry(1, 0), entry(2, 0), entry(3, 0)];
  assert.deepEqual(dropUndo(s, 2).map((e) => e.request.id), [1, 3]);
  assert.equal(newestUndoable(dropUndo(s, 3), 0)?.request.id, 2);
});
