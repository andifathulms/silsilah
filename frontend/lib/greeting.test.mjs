// lib/greeting.test.mjs: the edges of every part of the day (07 Task 10).
import { test } from "node:test";
import assert from "node:assert/strict";
import { greetingKey } from "./greeting.ts";

test("greeting: each part of the day starts and ends where spec-pages §1.1 says", () => {
  const cases = [
    [3, 59, "malam"],
    [4, 0, "pagi"],
    [10, 59, "pagi"],
    [11, 0, "siang"],
    [14, 59, "siang"],
    [15, 0, "sore"],
    [18, 29, "sore"],
    [18, 30, "malam"],
    [0, 0, "malam"],
    [23, 59, "malam"],
  ];
  for (const [h, m, want] of cases) assert.equal(greetingKey(h, m), want, `${h}:${String(m).padStart(2, "0")}`);
});
