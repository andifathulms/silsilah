import { test } from "node:test";
import assert from "node:assert/strict";
import { isRetryable, retryDelay, RETRY_EVENT } from "./save-retry.ts";

test("save-retry: 2, 4, 8, 16 s, then every 30 s", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(retryDelay), [2000, 4000, 8000, 16000, 30000, 30000]);
});

test("save-retry: only a request that may never have arrived is sent again", () => {
  for (const err of [new TypeError("Failed to fetch"), { status: 503 }, { status: 0 }]) assert.equal(isRetryable(err), true);
  for (const err of [{ status: 400 }, { status: 402 }, { status: 409 }, new Error("x"), null]) assert.equal(isRetryable(err), false);
});

test("save-retry: the top bar's event name", () => {
  assert.equal(RETRY_EVENT, "silsilah:save-retry");
});
