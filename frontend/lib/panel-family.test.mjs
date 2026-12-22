// The person panel's words for Keluarga Besar Rahman (BOARDS §1.2, §1.3 and the panel table of §5.1). The answers of
// /family/ for these people, as an editor and as a public visitor, are in test-fixtures/rahman-family.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { panelFamily } from "./panel-family.ts";
import { kinGraph, kinPath } from "./kin-path.ts";
import { loadDicts } from "../qa/dicts.mjs";
import { nameOf, people, relationships } from "./test-fixtures/rahman-people.mjs";

const dict = loadDicts().id;
const families = JSON.parse(readFileSync(new URL("./test-fixtures/rahman-family.json", import.meta.url), "utf8"));
const t = (k, v) => {
  assert.ok(k in dict, `missing key ${k}`);
  return dict[k].replace(/\{(\w+)\}/g, (_, n) => String(v?.[n] ?? `{${n}}`));
};
const saved = (list) => list.filter((x) => !x._pending);
const view = (id, { audience = "full", ...x } = {}) => {
  const input = { person: people.find((p) => p.id === id), centredId: 1, people, relationships, editor: true, canReview: true, nameOf, t, locale: "id", today: "2026-12-13", family: families[audience][id], ...x };
  const g = kinGraph(saved(input.people), saved(input.relationships));
  return panelFamily({ kin: input.centredId == null ? null : kinPath(g, input.centredId, id), ...input });
};
const lines = (f, kind) =>
  f.groups.find((g) => g.kind === kind).sections.flatMap((s) => [...(s.label ? [`[${s.label}]`] : []), ...s.rows.map((r) => `${nameOf(r.person)} | ${r.meta}`)]);
const missing = (f) => f.groups[0].missing;

test("Ahmad: the panel of the Workspace board", () => {
  const f = view(3);
  assert.equal(f.relation, "Anak H. Bapak Rahman");
  assert.equal(f.facts, "Lahir 2 November 1965 · 61 tahun · Anak ke-1 dari 2 · Laki-laki");
  assert.equal(f.factsShort, "Lahir 2 November 1965 · 61 tahun · Anak ke-1 dari 2");
  assert.deepEqual(f.groups.map((g) => g.kind), ["parent", "spouse", "child", "sibling"]);
  assert.deepEqual(lines(f, "parent"), ["H. Bapak Rahman | 1940–2015", "Hj. Ibu Siti | ± 1943–2020"]);
  assert.deepEqual(lines(f, "spouse"), ["Nadia | ke-1 · menikah 1990, bercerai 2001", "Rina | ke-2 · menikah 2003"]);
  assert.deepEqual(lines(f, "child"), ["[dengan Nadia]", "Budi | lahir 1992", "Citra | lahir 1994", "[dengan Rina]", "Eka | lahir 2005", "Fajar | anak angkat · lahir 2008"]);
  assert.deepEqual(lines(f, "sibling"), ["Dewi Rahman, S.Pd. | adik"]);
  assert.deepEqual(missing(f), []);
});

test("the centred founder and his wife", () => {
  const f = view(1);
  assert.equal(f.centred, true);
  assert.equal(f.relation, null);
  assert.equal(f.facts, "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75 · Laki-laki");
  assert.deepEqual(lines(f, "spouse"), ["Hj. Ibu Siti | menikah 1962, sampai wafat 2015"]);
  assert.deepEqual(lines(f, "child"), ["Ahmad Rahman | lahir 1965", "Dewi Rahman, S.Pd. | lahir 1968"]);
  assert.equal(view(2).relation, "Istri H. Bapak Rahman");
  assert.equal(view(2).facts, "Lahir sekitar 1943 · Wafat 2020 · Perempuan");
});

test("relation words, in-laws included", () => {
  const first = (id, centredId = 1) => view(id, { centredId }).relation;
  assert.equal(first(2), "Istri H. Bapak Rahman");
  assert.equal(first(5), "Mantan menantu H. Bapak Rahman");
  assert.equal(first(6), "Menantu H. Bapak Rahman");
  assert.equal(first(7), "Cucu H. Bapak Rahman");
  assert.equal(first(11), "Cucu menantu H. Bapak Rahman");
  assert.equal(first(12), "Cicit H. Bapak Rahman");
  assert.equal(first(3, 12), "Kakek Hana");
  assert.equal(first(1, 12), "Kakek buyut Hana");
  assert.equal(first(4, 7), "Bibi Budi");
  assert.equal(first(7, 4), "Keponakan Dewi Rahman, S.Pd.");
  assert.equal(first(9, 8), "Adik seayah Citra");
  assert.equal(first(6, 8), "Ibu tiri Citra");
  assert.equal(first(8, 6), "Anak tiri Rina");
  assert.equal(first(11, 8), "Kakak ipar Citra");
  assert.equal(first(5, 3), "Mantan istri Ahmad Rahman");
  // A wife who is also a cousin (board Struktur, tile 17).
  const graph = kinGraph(saved(people), saved(relationships));
  const cousin = { ...kinPath(graph, 12, 7), up: 2, down: 2, signature: "U2 D2", also: null };
  assert.equal(view(6, { centredId: 3, kin: { ...kinPath(graph, 3, 6), also: cousin } }).relation, "Istri Ahmad Rahman · juga sepupu");
});

test("siblings: kandung first, then seayah, adoption for editors", () => {
  assert.deepEqual(lines(view(7), "sibling"), ["Citra | adik", "Eka | adik seayah", "Fajar | adik seayah · anak angkat"]);
  assert.deepEqual(lines(view(8), "sibling"), ["Budi | kakak", "Eka | adik seayah", "Fajar | adik seayah · anak angkat"]);
  assert.deepEqual(lines(view(9), "sibling"), ["Fajar | adik · anak angkat", "Budi | kakak seayah", "Citra | kakak seayah"]);
  assert.equal(view(8).facts, "Lahir 11 Oktober 1994 · 32 tahun · Perempuan");
});

test("missing parents, adoption, step-children and a pending child", () => {
  const notes = (f) => f.notes.map((n) => n.text);
  assert.deepEqual(missing(view(11)), ["Ayah belum diisi", "Ibu belum diisi"]);
  assert.deepEqual(missing(view(11, { editor: false })), []);
  assert.deepEqual(notes(view(10)), ["Anak angkat dari Ahmad Rahman dan Rina"]);
  assert.deepEqual(notes(view(10, { editor: false })), []);
  const rina = view(6).groups.find((g) => g.kind === "child");
  assert.deepEqual(rina.step, ["Anak tiri: Budi, Citra (anak Nadia)"]);
  assert.deepEqual(view(6, { editor: false }).groups.find((g) => g.kind === "child").step, []);
  assert.deepEqual(lines(view(8), "child"), ["Kirana | Usulan · menunggu persetujuan Anda"]);
  assert.deepEqual(lines(view(8, { canReview: false }), "child"), ["Kirana | Usulan · menunggu admin"]);
});

test("Pembaca: the redacted payload keeps order without years or private marks", () => {
  // What the server sends Citra: Ahmad and Nadia's ended marriage is a coparents entry, living dates are empty.
  const rank = { 3: 1, 4: 2, 7: 1, 8: 2, 9: 1, 10: 2, 12: 1 };
  const seen = saved(people).map((p) => (p.is_living ? { ...p, birth_date: null, sibling_rank: rank[p.id] ?? null, _private_redacted: true } : p));
  const rels = saved(relationships).filter((r) => r.end_reason !== "divorce").map((r) => (r.type === "parent_child" ? { ...r, is_biological: null } : { ...r, start_date: r.person_a === 1 ? r.start_date : null }));
  const look = (id, x = {}) => view(id, { audience: "public", person: seen.find((p) => p.id === id), people: seen, relationships: rels, editor: false, canReview: false, coparents: [{ person_a: 3, person_b: 5, marriage_rank: { 3: 1, 5: 1 } }], ...x });
  const f = look(3);
  assert.deepEqual(lines(f, "spouse"), ["Rina | "]);
  assert.deepEqual(lines(f, "child"), ["[dengan Nadia]", "Budi | Masih hidup", "Citra | Masih hidup", "[dengan Rina]", "Eka | Masih hidup", "Fajar | Masih hidup"]);
  assert.deepEqual(lines(f, "sibling"), ["Dewi Rahman, S.Pd. | adik"]);
  assert.deepEqual(lines(look(8), "sibling"), ["Budi | kakak", "Eka | saudara seayah", "Fajar | saudara seayah"]);
  assert.equal(look(5).relation, null); // once Ahmad's wife: not said, not guessed
  assert.ok(![3, 5, 6, 8, 10].some((id) => /cerai|angkat|mantan|belum diisi/i.test(JSON.stringify(look(id)))));
});

const none = { person: 20, primary_parents: [], parents: [], step_parents: [], spouses: [], children: [], step_children: [], siblings: [], position: null, twins: [], suggestions: { co_parents: [] }, also: {} };
const kid = (id) => ({ id, rel: 900 + id, kind: "bio", twin: false });

test("co-parents without a marriage, one known parent, twins, asuh, an unknown person", () => {
  const on = (family, x = {}) => view(3, { centredId: null, family: { ...none, ...family }, ...x });
  assert.deepEqual(lines(on({ children: [{ other_parent: 6, marriage: null, kind: "bio", items: [kid(9)] }, { other_parent: null, marriage: null, kind: "bio", items: [kid(7)] }] }), "child"),
    ["[dengan Rina · tidak tercatat menikah]", "Eka | lahir 2005", "[Orang tua lainnya belum diisi]", "Budi | lahir 1992"]);
  const known = { primary_parents: [4], parents: [{ id: 4, rel: 1, kind: "bio", role: "mother" }] };
  assert.deepEqual(missing(on(known)), ["Ayah belum diisi"]);
  assert.deepEqual(lines(on({ ...known, siblings: [{ id: 9, class: "one_parent_known", shared: [4], order: "younger", twin: false }] }), "sibling"), ["Eka | adik"]);
  assert.deepEqual(lines(on({ siblings: [{ id: 9, class: "full", shared: [1, 2], order: null, twin: true }, { id: 7, class: "step", shared: [], order: "older", twin: false }, { id: 8, class: "raised", shared: [4], order: "older", twin: false }] }), "sibling"),
    ["Eka | kembar", "Citra | saudara asuh", "Budi | saudara tiri"]);
  const raised = on({ twins: [9, 7, 8], primary_parents: [1], parents: [{ id: 1, rel: 1, kind: "bio", role: "father" }, { id: 4, rel: 2, kind: "raised", role: "mother" }] });
  assert.deepEqual(raised.notes.map((n) => n.text), ["Diasuh oleh Dewi Rahman, S.Pd.", "Kembar dengan Eka, Budi dan Citra"]);
  assert.deepEqual(lines(raised, "parent"), ["H. Bapak Rahman | 1940–2015", "Dewi Rahman, S.Pd. | orang tua asuh · lahir 1968"]);
  const unknown = view(3, { person: { ...people[2], is_placeholder: true }, centredId: null, family: none });
  assert.deepEqual(unknown.notes.map((n) => n.text), ["Belum diketahui siapa"]);
});

test("while /family/ loads, the head stands and the groups are empty", () => {
  const f = view(3, { family: null });
  assert.equal(f.relation, "Anak H. Bapak Rahman");
  assert.deepEqual([f.groups.map((g) => g.count), missing(f)], [[0, 0, 0, 0], []]);
});
