// The composer's part of phase 08: parents nobody knows yet, and twins.
import test from "node:test";
import assert from "node:assert/strict";
import { buildComposerChanges, composerPreview, emptySlot, familyOf, initialState, twinRows } from "./composer.ts";
import { editorId } from "./i18n-editor.ts";

const t = (key, vars = {}) => {
  assert.ok(key in editorId, `missing key ${key}`);
  return editorId[key].replace(/\{(\w+)\}/g, (_, v) => String(vars[v]));
};
const P = (id, name, gender, x = {}) => ({ id, name, gender, birth_date: null, death_date: null, is_living: true, is_archived: false, title_prefix: "", title_suffix: "", birth_order: null, ...x });
const who = (name, x = {}) => ({ ...emptySlot("female"), name, ...x });
const people = [P(1, "Rizal", "male"), P(2, "Wati", "female"), P(3, "Agus", "male"), P(4, "Sulung", "male", { birth_order: 1 })];
const pc = (id, a, b) => ({ id, tree: 1, type: "parent_child", person_a: a, person_b: b, start_date: null, end_date: null, end_reason: "", is_biological: true, nonbio_kind: "" });
const rels = [pc(1, 2, 4), pc(2, 3, 4)];
const ctx = { t, proposing: false, ready: true, entitlements: null, peopleCount: 4 };
const make = (id, kind, patch, context = { unknownParents: true }) => {
  const f = familyOf(id, people, rels);
  const s = { ...initialState(kind, f, context), ...patch };
  return { s, f, ops: buildComposerChanges(s, f).ops, preview: composerPreview(s, f, ctx) };
};
const created = (ops) => ops.filter((o) => o.action === "create_person").map((o) => o.payload);

test("a sibling for someone without parents: both parents unknown, both stored", () => {
  const { ops, preview } = make(1, "sibling", { rows: [who("Rina")] });
  assert.deepEqual(created(ops).map((p) => [p.name, p.gender, p.is_placeholder ?? false]), [["Ayah Rizal", "male", true], ["Ibu Rizal", "female", true], ["Rina", "female", false]]);
  assert.equal(ops.filter((o) => o.action === "create_relationship").length, 4);
  assert.equal(preview.sentence, "Rina dan Rizal akan menjadi anak dari orang tua yang belum diketahui.");
  assert.equal(preview.reason, null);
});

test("a typed parent is known; the chip off and the field empty leaves that parent out", () => {
  const { s } = make(1, "sibling", {});
  const { ops } = make(1, "sibling", { rows: [who("Rina")], mother: { ...s.mother, name: "Bu Yati" }, father: { ...s.father, unknown: false }, parentsMarried: true });
  assert.deepEqual(created(ops).map((p) => [p.name, p.is_placeholder ?? false]), [["Bu Yati", false], ["Rina", false]]);
  const both = make(1, "sibling", { rows: [who("Rina")], mother: { ...s.mother, name: "Bu Yati" }, parentsMarried: true });
  assert.ok(both.ops.every((o) => o.payload?.type !== "spouse")); // nobody marries an unknown person by default
  assert.equal(make(1, "sibling", { rows: [who("Rina")] }, {}).preview.reason, "Tulis nama ayah atau ibu mereka, walau hanya nama panggilan.");
});

test("twins share the first one's number and one twin_group", () => {
  assert.deepEqual(twinRows([{}, { twin: true }, {}, { twin: true }, { twin: true }]), [[0, 1], [2, 3, 4]]);
  const rows = [who("Aqila"), who("Aqil", { twin: true }), who("Aqsa")];
  const { ops } = make(2, "child", { rows, coParent: { type: "person", id: 3 } });
  assert.deepEqual(created(ops).map((p) => [p.name, p.birth_order, p.twin_group ?? null]), [["Aqila", 2, 2], ["Aqil", 2, 2], ["Aqsa", 4, null]]);
  const raised = make(2, "child", { rows, linkKind: "raised", coParent: { type: "unknown" } });
  assert.ok(created(raised.ops).every((p) => p.twin_group === undefined));
});
