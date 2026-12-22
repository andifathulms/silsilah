// The blog's small functions (09 Task 2): dates in WIB, reader counts, share links. No Intl date formats.
import assert from "node:assert/strict";
import { test } from "node:test";
import { articleDate, readers, updatedDate } from "./blog.ts";
import { shareHref } from "./blog-share.ts";

test("articleDate: the publishing day in WIB", () => {
  assert.equal(articleDate("2026-12-12T18:30:00Z"), "13 Desember 2026");
  assert.equal(articleDate("2026-12-13T01:00:00Z"), "13 Desember 2026");
  assert.equal(articleDate(null), "");
  assert.equal(articleDate("bukan tanggal"), "");
});

test("readers: plain below 1000, rb above, empty under the public threshold", () => {
  assert.equal(readers(134), "134 pembaca");
  assert.equal(readers(1234), "1,2 rb pembaca");
  assert.equal(readers(0), "0 pembaca");
  assert.equal(readers(null), "");
});

test("updatedDate: only when the text changed more than a day after publishing", () => {
  const published_at = "2026-12-13T01:00:00Z";
  assert.equal(updatedDate({ published_at, updated_at: "2026-12-14T00:00:00Z" }), "");
  assert.equal(updatedDate({ published_at, updated_at: "2026-12-15T03:00:00Z" }), "15 Desember 2026");
  assert.equal(updatedDate({ published_at: null, updated_at: "2026-12-15T03:00:00Z" }), "");
  assert.equal(updatedDate({ published_at, updated_at: null }), "");
});

test("shareHref: the channel's address with the tagged article link", () => {
  const href = shareHref("a", "Judul & isi", "whatsapp");
  assert.ok(href.startsWith("https://wa.me/?text="), href);
  assert.ok(href.includes("utm_source%3Dwhatsapp"), href);
  assert.ok(href.includes("Judul%20%26%20isi"), href);
  assert.ok(shareHref("a", "b", "facebook").startsWith("https://www.facebook.com/sharer/sharer.php?u="));
});
