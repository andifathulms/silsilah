import test from "node:test";
import assert from "node:assert/strict";
import { displayOrder, naturalPosition, planBirthOrder } from "./birth-order.ts";
const c = (id, birth_order = null, birth_date = null) => ({ id, birth_order, birth_date });

test("display order: numbers take their place, then dates, then id", () => {
  assert.deepEqual(displayOrder([c(1), c(2, 1), c(3, null, "1990-01-01")]).map((x) => x.id), [2, 3, 1]);
  assert.deepEqual(displayOrder([c(1, 3), c(2), c(3)]).map((x) => x.id), [2, 3, 1]);
});
test("none numbered, added last: no numbers written", () => {
  assert.deepEqual(planBirthOrder([c(1), c(2)], 3, 2), { created: [null, null, null], updates: [], first: 3 });
});
test("all numbered, added last", () => {
  assert.deepEqual(planBirthOrder([c(1, 1), c(2, 2)], 2, 2), { created: [3, 4], updates: [], first: 3 });
});
test("mixed: everyone gets a number, only changes are sent", () => {
  assert.deepEqual(planBirthOrder([c(1, 1), c(2)], 1, 2), { created: [3], updates: [{ id: 2, birth_order: 2 }], first: 3 });
});
test("insert in the middle and at the top", () => {
  assert.deepEqual(planBirthOrder([c(1), c(2)], 1, 1), { created: [2], updates: [{ id: 1, birth_order: 1 }, { id: 2, birth_order: 3 }], first: 2 });
  assert.deepEqual(planBirthOrder([c(1, 1)], 2, 0), { created: [1, 2], updates: [{ id: 1, birth_order: 3 }], first: 1 });
});
test("twins share a number and keep sharing it", () => {
  assert.deepEqual(planBirthOrder([c(1, 1), c(2, 1)], 1, 2), { created: [3], updates: [], first: 3 });
  assert.deepEqual(planBirthOrder([c(1, 1), c(2, 1)], 1, 0), { created: [1], updates: [{ id: 1, birth_order: 2 }, { id: 2, birth_order: 2 }], first: 1 });
});
test("a birth date puts the child where the tree will draw it", () => {
  const C = [c(1, null, "1990-01-01"), c(2, null, "1995-01-01"), c(3)];
  assert.equal(naturalPosition(C, null), 3);
  assert.equal(naturalPosition(C, "1992-05-05"), 1);
  assert.equal(naturalPosition(C, "2001-05-05"), 2);
  assert.equal(naturalPosition([c(1), c(2)], "2001-05-05"), 2);
  assert.deepEqual(planBirthOrder(C, 1, 1, 1), { created: [null], updates: [], first: 2 });
});
