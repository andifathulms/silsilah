import { test } from "node:test";
import assert from "node:assert/strict";
import { familyTitle } from "./family-title.ts";

test("family-title: never says keluarga or pohon twice", () => {
  for (const [name, id, en] of [
    ["Keluarga Besar Rahman", "Pohon Keluarga Besar Rahman", "Keluarga Besar Rahman family tree"],
    ["  keluarga   Rahman ", "Pohon keluarga Rahman", "keluarga Rahman family tree"],
    ["Bani Darmo", "Pohon Keluarga Bani Darmo", "Bani Darmo · Family tree"],
    ["Pohon Trah Wiryo", "Pohon Trah Wiryo", "Pohon Trah Wiryo"],
    ["Silsilah Bani Darmo", "Silsilah Bani Darmo", "Silsilah Bani Darmo"],
    ["Pohonan", "Pohon Keluarga Pohonan", "Pohonan · Family tree"],
  ]) {
    assert.equal(familyTitle(name, "id"), id);
    assert.equal(familyTitle(name, "en"), en);
  }
});
