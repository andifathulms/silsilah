import test from "node:test";
import assert from "node:assert/strict";
import { editorEn, editorId } from "./i18n-editor.ts";

test("every editor string exists in both languages, with the same variables", () => {
  assert.deepEqual(Object.keys(editorEn).sort(), Object.keys(editorId).sort());
  const vars = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();
  for (const [k, v] of Object.entries(editorId)) {
    assert.ok(v.trim() && editorEn[k].trim(), k);
    assert.deepEqual(vars(editorEn[k]), vars(v), k);
  }
});
