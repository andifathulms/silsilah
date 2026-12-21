import test from "node:test";
import assert from "node:assert/strict";
import { authEn, authId } from "./i18n-auth.ts";

test("i18n-parity: auth.* has the same keys in both languages", () => {
  assert.deepEqual(Object.keys(authEn).sort(), Object.keys(authId).sort());
});
