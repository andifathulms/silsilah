import { test } from "node:test";
import assert from "node:assert/strict";
import { guidedSteps, siblingNumbers } from "./guided.ts";

test("guided: both parents give five steps, a father alone four, none two", () => {
  assert.equal(guidedSteps("me", null, null).length, 5);
  assert.equal(guidedSteps("me", true, true).length, 5);
  assert.deepEqual(guidedSteps("me", true, false), ["first", "parents", "fatherParents", "siblings"]);
  assert.deepEqual(guidedSteps("other", false, false), ["first", "parents"]);
});

test("guided: from an ancestor, the ancestor, a spouse and the children", () => {
  assert.deepEqual(guidedSteps("elder", null, null), ["first", "spouse", "children"]);
});

test("guided: siblings typed eldest first, around the reader's own number", () => {
  assert.deepEqual(siblingNumbers(1, 2), [1]);
  assert.deepEqual(siblingNumbers(3, 2), [1, 3, 4]);
  assert.equal(siblingNumbers(2, null), null);
});
