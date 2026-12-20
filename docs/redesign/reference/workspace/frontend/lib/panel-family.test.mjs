// The person panel's words for Keluarga Besar Rahman (BOARDS §1.2, §1.3 and the panel table of §5.1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { panelFamily } from "./panel-family.ts";
import { loadDicts } from "../qa/dicts.mjs";

const dict = loadDicts().id;
const t = (k, v) => {
  assert.ok(k in dict, `missing key ${k}`);
  return dict[k].replace(/\{(\w+)\}/g, (_, n) => String(v?.[n] ?? `{${n}}`));
};
const nameOf = (p) => [p.title_prefix, p.name].filter(Boolean).join(" ") + (p.title_suffix ? `, ${p.title_suffix}` : "");
const P = (id, name, gender, birth, x = {}) => ({
  id, tree: 1, name, gender, birth_date: birth, death_date: null, is_living: true, photo: null, notes: "", is_archived: false,
  created_at: "2026-01-01T00:00:00Z", birth_date_precision: "exact", death_date_precision: "exact", ...x,
});
const people = [
  P(1, "Bapak Rahman", "male", "1940-03-12", { title_prefix: "H.", is_living: false, death_date: "2015-06-01" }),
  P(2, "Ibu Siti", "female", "1943-01-01", { title_prefix: "Hj.", is_living: false, death_date: "2020-01-15", birth_date_precision: "about" }),
  P(3, "Ahmad Rahman", "male", "1965-11-02", { birth_order: 1 }),
  P(4, "Dewi Rahman", "female", "1968-04-19", { title_suffix: "S.Pd.", birth_order: 2 }),
  P(5, "Nadia", "female", "1967-02-10"),
  P(6, "Rina", "female", "1972-09-30"),
  P(7, "Budi", "male", "1992-01-05"),
  P(8, "Citra", "female", "1994-10-11"),
  P(9, "Eka", "female", "2005-12-01"),
  P(10, "Fajar", "male", "2008-05-14"),
  P(11, "Gita", "female", "1993-07-07"),
  P(12, "Hana", "female", "2020-02-20"),
  P(-1, "Kirana", "female", "2021-03-14", { _pending: 41 }),
];
let rid = 0;
const spouse = (a, b, start, x = {}) => ({ id: ++rid, tree: 1, type: "spouse", person_a: a, person_b: b, start_date: start, end_date: null, end_reason: "", is_biological: true, ...x });
const child = (a, b, x = {}) => ({ id: ++rid, tree: 1, type: "parent_child", person_a: a, person_b: b, start_date: null, end_date: null, is_biological: true, ...x });
const relationships = [
  spouse(1, 2, "1962-05-01", { end_date: "2015-06-01", end_reason: "death" }),
  spouse(3, 6, "2003-07-20"),
  spouse(3, 5, "1990-06-01", { end_date: "2001-03-15", end_reason: "divorce" }),
  spouse(7, 11, "2018-11-11"),
  ...[3, 4].flatMap((c) => [child(1, c), child(2, c)]),
  ...[7, 8].flatMap((c) => [child(3, c), child(5, c)]),
  child(3, 9), child(6, 9), child(3, 10, { is_biological: false }), child(6, 10, { is_biological: false }),
  child(7, 12), child(11, 12),
  child(8, -1, { _pending: 41 }),
];
const view = (id, x = {}) =>
  panelFamily({ person: people.find((p) => p.id === id), centredId: 1, people, relationships, editor: true, canReview: true, nameOf, t, locale: "id", today: "2026-12-13", ...x });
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

test("relation words down the line, and no guess for in-laws", () => {
  assert.equal(view(7).relation, "Cucu H. Bapak Rahman");
  assert.equal(view(12).relation, "Cicit H. Bapak Rahman");
  for (const id of [5, 6, 11]) assert.equal(view(id).relation, null);
  assert.equal(view(3, { centredId: 12 }).relation, "Kakek Hana");
  assert.equal(view(1, { centredId: 12 }).relation, "Buyut Hana");
  assert.equal(view(4, { centredId: 7 }).relation, "Bibi Budi");
  assert.equal(view(7, { centredId: 4 }).relation, "Keponakan Dewi Rahman, S.Pd.");
  assert.equal(view(9, { centredId: 8 }).relation, "Adik seayah Citra");
});

test("siblings: kandung first, then seayah, adoption for editors", () => {
  assert.deepEqual(lines(view(7), "sibling"), ["Citra | adik", "Eka | adik seayah", "Fajar | adik seayah · anak angkat"]);
  assert.deepEqual(lines(view(8), "sibling"), ["Budi | kakak", "Eka | adik seayah", "Fajar | adik seayah · anak angkat"]);
  assert.deepEqual(lines(view(9), "sibling"), ["Fajar | adik · anak angkat", "Budi | kakak seayah", "Citra | kakak seayah"]);
  assert.equal(view(8).facts, "Lahir 11 Oktober 1994 · 32 tahun · Perempuan");
});

test("missing parents, adoption and a pending child", () => {
  assert.deepEqual(missing(view(11)), ["Ayah belum diisi", "Ibu belum diisi"]);
  assert.deepEqual(missing(view(11, { editor: false })), []);
  assert.deepEqual(missing(view(-1)), []);
  assert.equal(view(10).adopted, "Anak angkat dari Ahmad Rahman dan Rina");
  assert.equal(view(10, { editor: false }).adopted, null);
  assert.deepEqual(lines(view(8), "child"), ["Kirana | Usulan · menunggu persetujuan Anda"]);
  assert.deepEqual(lines(view(8, { canReview: false }), "child"), ["Kirana | Usulan · menunggu admin"]);
});

test("Pembaca: the redacted payload keeps order without years or private marks", () => {
  // What /graph/ sends Citra: Ahmad and Nadia's ended marriage is a coparents entry, living dates are empty.
  const rank = { 3: 1, 4: 2, 7: 1, 8: 2, 9: 1, 10: 2, 12: 1 };
  const seen = people.filter((p) => p.id > 0).map((p) => (p.is_living ? { ...p, birth_date: null, birth_order: p.birth_order ?? null, sibling_rank: rank[p.id] ?? null, _private_redacted: true } : p));
  const rels = relationships.filter((r) => r.end_reason !== "divorce" && !r._pending).map((r) => (r.type === "parent_child" ? { ...r, is_biological: true } : { ...r, start_date: r.person_a === 1 ? r.start_date : null }));
  const f = panelFamily({ person: seen[2], centredId: 1, people: seen, relationships: rels, coparents: [{ person_a: 3, person_b: 5, marriage_rank: { 3: 1, 5: 1 } }], editor: false, canReview: false, nameOf, t, locale: "id", today: "2026-12-13" });
  assert.deepEqual(lines(f, "spouse"), ["Rina | "]);
  assert.deepEqual(lines(f, "child"), ["[dengan Nadia]", "Budi | Masih hidup", "Citra | Masih hidup", "[dengan Rina]", "Eka | Masih hidup", "Fajar | Masih hidup"]);
  assert.deepEqual(lines(f, "sibling"), ["Dewi Rahman, S.Pd. | adik"]);
  assert.ok(!JSON.stringify(f).includes("cerai"));
});

test("co-parents without a marriage, and one known parent", () => {
  const rels = [child(3, 9), child(6, 9), child(3, 7)];
  const f = panelFamily({ person: people[2], centredId: null, people, relationships: rels, editor: true, canReview: true, nameOf, t, locale: "id", today: "2026-12-13" });
  assert.deepEqual(lines(f, "child"), ["[dengan Rina · tidak tercatat menikah]", "Eka | lahir 2005", "[Orang tua lainnya belum diisi]", "Budi | lahir 1992"]);
  const g = panelFamily({ person: people[6], centredId: null, people, relationships: rels, editor: true, canReview: true, nameOf, t, locale: "id", today: "2026-12-13" });
  assert.deepEqual(g.groups[0].missing, ["Ibu belum diisi"]);
  // Only one parent known for Budi: nobody can say Eka is "seayah".
  assert.deepEqual(lines(g, "sibling"), ["Eka | adik"]);
});
