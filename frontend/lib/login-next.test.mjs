import test from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "../app/(app)/login/next.ts";

test("login-next: safeNext keeps paths on this site only", () => {
  assert.equal(safeNext("/trees/3?p=4"), "/trees/3?p=4");
  for (const bad of ["//x", "/\\x", "https://x", undefined, ["/trees"], ""]) assert.equal(safeNext(bad), null);
});
