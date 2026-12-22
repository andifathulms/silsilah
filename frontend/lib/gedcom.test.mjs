import test from "node:test";
import assert from "node:assert/strict";
import { countGedcomPeople, treeNameFromFile } from "./gedcom.ts";

test("gedcom: counts people records, CRLF included", () => {
  const text = ["0 HEAD", "0 @I1@ INDI", "1 NAME Ahmad", "0 @I2@ INDI", "0 @I3@ INDI", "0 @F1@ FAM", "0 TRLR"].join("\r\n");
  assert.equal(countGedcomPeople(text), 3);
  assert.equal(countGedcomPeople("halo"), 0);
});

test("gedcom: a tree name from the file name", () => {
  assert.equal(treeNameFromFile("keluarga_rahman-2024.ged"), "keluarga rahman 2024");
  assert.equal(treeNameFromFile(".ged"), "");
});
