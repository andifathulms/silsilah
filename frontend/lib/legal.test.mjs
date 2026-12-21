import test from "node:test";
import assert from "node:assert/strict";
import { LEGAL, OWNER } from "./legal-copy.ts";
import { LEGAL_PAGES, legalReady, legalRoute } from "./legal.ts";

const flat = (v) => (typeof v === "string" ? [v] : Object.values(v).flatMap(flat));

test("eight routes, the four pairs of DECISIONS §11.23", () => {
  assert.deepEqual(LEGAL_PAGES.map((p) => [p.route.id, p.route.en]), [
    ["/privasi", "/en/privacy"], ["/ketentuan", "/en/terms"], ["/pengembalian-dana", "/en/refunds"], ["/kontak", "/en/contact"],
  ]);
  assert.equal(legalRoute("refunds", "en"), "/en/refunds");
});

test("a page is ready exactly when none of its text is a placeholder", () => {
  const open = flat(OWNER).some((s) => s.includes("{{OWNER_"));
  for (const p of LEGAL_PAGES) if (!open) assert.equal(legalReady(p.slug), true, p.slug);
  for (const p of LEGAL_PAGES) if (JSON.stringify(LEGAL[p.slug]).includes("{{OWNER_")) assert.equal(legalReady(p.slug), false, p.slug);
});

test("both languages have the same sections; Indonesian uses the role words of §11.16", () => {
  for (const [slug, d] of Object.entries(LEGAL)) {
    assert.equal(d.id.sections.length, d.en.sections.length, slug);
    const ids = d.id.sections.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, slug);
    for (const s of flat(d.id)) assert.ok(!/penonton|\beditor\b|\bkamu\b/i.test(s), s);
  }
});
