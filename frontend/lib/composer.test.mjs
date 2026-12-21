import test from "node:test";
import assert from "node:assert/strict";
import { buildComposerChanges, defaultCoParent, emptySlot, familyOf, initialState, kindReasons } from "./composer.ts";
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
const open = (id, kind, patch = {}, r = rels) => {
  const f = familyOf(id, people, r);
  const s = { ...initialState(kind, f), ...patch };
  return { f, s, ops: buildComposerChanges(s, f).ops };
};
const who = (name, x = {}) => ({ ...emptySlot(), name, ...x });

test("child: Rina is chosen, Gilang is the fifth, two parent links", () => {
  const { s, ops } = open(3, "child", { rows: [who("Gilang", { gender: "male" })] });
  assert.deepEqual(s.coParent, { type: "person", id: 6 });
  assert.deepEqual(ops.map((o) => o.action), ["create_person", "create_relationship", "create_relationship"]);
  assert.deepEqual(ops[1].payload, { type: "parent_child", person_a: 3, person_b: "new:1", is_biological: true });
});
test("several names: one bundle, numbers only when needed", () => {
  const { ops } = open(3, "child", { rows: [who("Gilang"), who("Laras"), who("Bima")] });
  assert.equal(ops.filter((o) => o.action === "update_person").length, 0);
  assert.equal(ops.length, 9);
  const first = open(3, "child", { rows: [who("Gilang")], position: 0 });
  assert.equal(first.ops.filter((o) => o.action === "update_person").length, 4);
});
test("three ongoing marriages: nothing is guessed", () => {
  const r = [sp(3, 5, "1990-06-01"), sp(3, 6, "2003-07-20"), sp(3, 11, "2010-01-01")];
  const { s } = open(3, "child", { rows: [who("Gilang")] }, r);
  assert.equal(s.coParent, null);
  assert.deepEqual(defaultCoParent(familyOf(3, people, r), 5), { type: "person", id: 5 });
});
test("unknown other parent, adopted and raised", () => {
  const a = open(3, "child", { rows: [who("Dimas")], linkKind: "adopted" });
  assert.equal(a.ops[1].payload.nonbio_kind, "adopted");
});
test("parents of Rina: two people, two links, one marriage", () => {
  const { ops } = open(6, "parent", { father: who("Pak Darmo", { gender: "male" }), mother: who("Bu Darmi", { gender: "female" }) });
  assert.deepEqual(ops.map((o) => `${o.action}:${o.payload.type ?? ""}`), ["create_person:", "create_person:", "create_relationship:parent_child", "create_relationship:parent_child", "create_relationship:spouse"]);
  const off = open(6, "parent", { father: who("Pak Darmo", { gender: "male" }), mother: who("Bu Darmi", { gender: "female" }), parentsMarried: false });
  assert.equal(off.ops.length, 4);
});
test("a typed Alm. stays in the name; wafat makes the marriage end by death", () => {
  const { ops } = open(11, "parent", { father: who("Alm. Harun", { gender: "male", deceased: true }) });
  assert.equal(ops[0].payload.is_living, false);
  const two = open(11, "parent", { father: who("Harun", { gender: "male", deceased: true }), mother: who("Sri", { gender: "female" }) });
  assert.equal(two.ops.at(-1).payload.end_reason, "death");
});
test("Ahmad already has both parents", () => {
  const f = familyOf(3, people, rels);
  assert.deepEqual(kindReasons(f, t), { parent: "Ayah dan ibu sudah ada" });
  assert.equal(initialState("parent", f).linkKind, "adopted");
  assert.deepEqual(kindReasons(familyOf(11, people, rels), t), {});
});
test("a third wife: Rina's marriage has to be answered first", () => {
  const rows = [who("Wulan", { gender: "female" })];
  const done = open(3, "spouse", { rows, otherMarriages: { 3: "divorce" }, marriageStart: { date: "2015-01-01", precision: "about" } });
  assert.deepEqual(done.ops[1].payload, { type: "spouse", person_a: 3, person_b: "new:1", start_date: "2015-01-01", start_date_precision: "about" });
  assert.deepEqual(done.ops[2].payload, { relationship: 3, end_reason: "divorce" });
});
test("Ditinggal wafat takes the date of death", () => {
  const { ops } = open(4, "spouse", { rows: [who("Joko", { gender: "male", deceased: true, death: { date: "2019-01-01", precision: "year" } })] });
  assert.deepEqual(ops[1].payload, { type: "spouse", person_a: 4, person_b: "new:1", end_reason: "death", end_date: "2019-01-01", end_date_precision: "year" });
});
test("sibling: seayah makes one parent link; no parents needs a name", () => {
  const { ops } = open(8, "sibling", { rows: [who("Rani", { gender: "female" })], siblingKind: "father", siblingAge: "younger" });
  assert.equal(ops.filter((o) => o.action === "create_relationship").length, 1);
  const mum = open(11, "sibling", { rows: [who("Sari")], mother: who("Bu Yati", { gender: "female" }) });
  assert.deepEqual(mum.ops.map((o) => o.action), ["create_person", "create_relationship", "create_person", "create_relationship"]);
});
