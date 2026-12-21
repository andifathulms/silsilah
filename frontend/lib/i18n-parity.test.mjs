import test from "node:test";
import assert from "node:assert/strict";
import { authEn, authId } from "./i18n-auth.ts";
import { joinEn, joinId } from "./i18n-join.ts";

test("i18n-parity: auth.* has the same keys in both languages", () => {
  assert.deepEqual(Object.keys(authEn).sort(), Object.keys(authId).sort());
});

test("i18n-parity: joinflow.* has the same keys in both languages", () => {
  assert.deepEqual(Object.keys(joinEn).sort(), Object.keys(joinId).sort());
  for (const k of Object.keys(joinId)) assert.ok(k.startsWith("joinflow."), k);
});
