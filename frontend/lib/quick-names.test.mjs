import test from "node:test";
import assert from "node:assert/strict";
import { parseQuickName } from "./quick-names.ts";

const q = (line, name, bare, prefix, gender, deceased) =>
  assert.deepEqual(parseQuickName(line), { name, bare, prefix, gender, deceased });

test("gender markers at the end", () => q("Ahmad L", "Ahmad", "Ahmad", "", "male", false));
test("gender marker in brackets", () => q("Siti (P)", "Siti", "Siti", "", "female", false));
test("gender marker as a word", () => q("Budi - laki-laki", "Budi", "Budi", "", "male", false));
test("Alm. is read and kept in the name", () => q("Alm. Ahmad", "Alm. Ahmad", "Ahmad", "Alm.", "male", true));
test("Almh. says a woman", () => q("Almh. Siti", "Almh. Siti", "Siti", "Almh.", "female", true));
test("an explicit marker wins over Alm.", () => q("Alm. Harun P", "Alm. Harun", "Harun", "Alm.", "female", true));
test("† is a mark, not a word", () => q("Ahmad †", "Ahmad", "Ahmad", "", "", true));
test("a trailing (almh) stays as typed", () => q("Siti Aminah (almh)", "Siti Aminah (almh)", "Siti Aminah", "(almh)", "female", true));
test("names that only contain the letters are untouched", () => {
  q("Alma", "Alma", "Alma", "", "", false);
  q("Paul", "Paul", "Paul", "", "", false);
});
test("an empty line", () => q("", "", "", "", "", false));
test("Alm. with a gender marker", () => q("Alm. Ahmad L", "Alm. Ahmad", "Ahmad", "Alm.", "male", true));
