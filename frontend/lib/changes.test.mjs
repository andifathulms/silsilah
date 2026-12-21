// lib/changes.ts: loadable by node --test (api.ts is imported only inside
// commit() and undoCommit()), the idempotency key (BE-6) and the link fields
// of K3 and K4.
import { test } from "node:test";
import assert from "node:assert/strict";

import { ChangeSet, newIdempotencyKey } from "./changes.ts";

const UUID4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("the module loads under node --test", () => {
  assert.equal(typeof ChangeSet, "function");
});

test("newIdempotencyKey gives a v4 UUID", () => {
  assert.match(newIdempotencyKey(), UUID4);
});

test("newIdempotencyKey works without crypto.randomUUID (no secure context)", () => {
  const c = globalThis.crypto;
  const own = Object.getOwnPropertyDescriptor(c, "randomUUID");
  const proto = Object.getPrototypeOf(c);
  const inherited = Object.getOwnPropertyDescriptor(proto, "randomUUID");
  if (own) delete c.randomUUID;
  if (inherited) delete proto.randomUUID;
  try {
    assert.equal(typeof c.randomUUID, "undefined");
    const keys = new Set(Array.from({ length: 50 }, () => newIdempotencyKey()));
    assert.equal(keys.size, 50);
    for (const key of keys) assert.match(key, UUID4);
  } finally {
    if (inherited) Object.defineProperty(proto, "randomUUID", inherited);
    if (own) Object.defineProperty(c, "randomUUID", own);
  }
  assert.equal(typeof c.randomUUID, "function");
});

test("link() sends a marriage date with its precision", () => {
  const set = new ChangeSet().link("spouse", 1, 2, { start_date: "1985-01-01", start_date_precision: "about" });
  assert.deepEqual(set.ops[0].payload, {
    type: "spouse",
    person_a: 1,
    person_b: 2,
    start_date: "1985-01-01",
    start_date_precision: "about",
  });
});

test("relink() keeps a raised parent's kind", () => {
  const rel = {
    id: 7, tree: 1, type: "parent_child", person_a: 3, person_b: 4,
    start_date: null, end_date: null, is_biological: false, nonbio_kind: "raised",
  };
  const { payload } = new ChangeSet().relink(rel).ops[0];
  assert.equal(payload.nonbio_kind, "raised");
  assert.equal(payload.is_biological, false);
  assert.equal(payload.start_date_precision, "exact");
});

test("updateRelationship() sends a link back to kandung with an empty kind, never null", () => {
  const rel = { id: 7, type: "parent_child", person_a: 1, person_b: 2, is_biological: false, nonbio_kind: "adopted", end_reason: "" };
  const ops = new ChangeSet().updateRelationship(rel, { is_biological: true, nonbio_kind: "" }).ops;
  assert.deepEqual(ops[0].payload, { relationship: 7, is_biological: true, nonbio_kind: "" });
});

test("updateRelationship() leaves out text fields that stay empty", () => {
  const rel = { id: 8, type: "spouse", person_a: 1, person_b: 2, end_reason: "", nonbio_kind: "" };
  assert.equal(new ChangeSet().updateRelationship(rel, { end_reason: "", nonbio_kind: "" }).ops.length, 0);
});
