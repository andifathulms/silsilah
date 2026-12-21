import test from "node:test";
import assert from "node:assert/strict";
import { defaultCoParent, familyOf, initialState, kindReasons } from "./composer.ts";
import { editorId } from "./i18n-editor.ts";

const t = (key, vars = {}) => {
  assert.ok(key in editorId, `missing key ${key}`);
  return editorId[key].replace(/\{(\w+)\}/g, (_, v) => {
    assert.ok(v in vars, `${key}: no value for {${v}}`);
    return String(vars[v]);
  });
};
// Keluarga Besar Rahman (BOARDS §1), the parts the composer needs.
const P = (id, name, gender, birth_date = null, x = {}) => ({ id, name, gender, birth_date, death_date: null, is_living: true, is_archived: false, title_prefix: "", title_suffix: "", birth_order: null, ...x });
const people = [
  P(1, "Bapak Rahman", "male", "1940-03-12", { title_prefix: "H.", is_living: false, death_date: "2015-06-01" }),
  P(2, "Ibu Siti", "female", "1943-01-01", { title_prefix: "Hj.", is_living: false, death_date: "2020-01-15" }),
  P(3, "Ahmad Rahman", "male", "1965-11-02"),
  P(4, "Dewi Rahman", "female", "1968-04-19", { title_suffix: "S.Pd." }),
  P(5, "Nadia", "female", "1967-02-10"),
  P(6, "Rina", "female", "1972-09-30"),
  P(7, "Budi", "male", "1992-01-05"),
  P(8, "Citra", "female", "1994-10-11"),
  P(9, "Eka", "female", "2005-12-01"),
  P(10, "Fajar", "male", "2008-05-14"),
  P(11, "Gita", "female", "1993-07-07"),
  P(12, "Hana", "female", "2020-02-20"),
];
let rid = 0;
const pc = (a, b, bio = true) => ({ id: ++rid, tree: 1, type: "parent_child", person_a: a, person_b: b, start_date: null, end_date: null, end_reason: "", is_biological: bio, nonbio_kind: bio ? "" : "adopted" });
const sp = (a, b, start_date, end_reason = "", end_date = null) => ({ id: ++rid, tree: 1, type: "spouse", person_a: a, person_b: b, start_date, end_date, end_reason, is_biological: true, nonbio_kind: "" });
const rels = [
  sp(1, 2, "1962-05-01", "death", "2015-06-01"), sp(3, 5, "1990-06-01", "divorce", "2001-03-15"), sp(3, 6, "2003-07-20"), sp(7, 11, "2018-11-11"),
  pc(1, 3), pc(2, 3), pc(1, 4), pc(2, 4), pc(3, 7), pc(5, 7), pc(3, 8), pc(5, 8), pc(3, 9), pc(6, 9), pc(3, 10, false), pc(6, 10, false), pc(7, 12), pc(11, 12),
];

test("three ongoing marriages: nothing is guessed", () => {
  const r = [sp(3, 5, "1990-06-01"), sp(3, 6, "2003-07-20"), sp(3, 11, "2010-01-01")];
  const s = initialState("child", familyOf(3, people, r));
  assert.equal(s.coParent, null);
  assert.deepEqual(defaultCoParent(familyOf(3, people, r), 5), { type: "person", id: 5 });
});
test("Ahmad already has both parents", () => {
  const f = familyOf(3, people, rels);
  assert.deepEqual(kindReasons(f, t), { parent: "Ayah dan ibu sudah ada" });
  assert.equal(initialState("parent", f).linkKind, "adopted");
  assert.deepEqual(kindReasons(familyOf(11, people, rels), t), {});
});
