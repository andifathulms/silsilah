import { test } from "node:test";
import assert from "node:assert/strict";
import { addSeen, cookieValue, dropSeen, readSeen, tokenKey } from "./share-seen.ts";

test("share-seen: the key is a hash, not the token", async () => {
  assert.equal(await tokenKey("contoh-rahman"), "bd055a446a");
});
test("share-seen: newest first, no doubles, at most 20, junk ignored", () => {
  const k = (n) => n.toString(16).padStart(10, "0");
  assert.equal(addSeen("", k(1)), k(1));
  assert.equal(addSeen(`${k(1)},${k(2)}`, k(2)), `${k(2)},${k(1)}`);
  assert.deepEqual(readSeen(`x,<script>,${k(3)},`), [k(3)]);
  const many = Array.from({ length: 25 }, (_, i) => k(i)).reduce((v, key) => addSeen(v, key), "");
  assert.equal(readSeen(many).length, 20);
  assert.equal(readSeen(many)[0], k(24));
  assert.equal(dropSeen(many, k(24)).split(",").length, 19);
  assert.equal(cookieValue("a=1; silsilah_seen=0000000001%2C0000000002", "silsilah_seen"), "0000000001,0000000002");
});
