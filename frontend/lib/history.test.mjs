// Change requests and change-log rows as sentences (07 Task 13; spec-pages §1.2 "Riwayat tab"; BOARDS §6.3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FIELD_LABELS, fieldLabelKey } from "./changes.ts";
import { changesOf, formatValue, groupByDay, opChanges, personFeed, treeFeed } from "./history.ts";
import { loadDicts } from "../qa/dicts.mjs";

const dicts = loadDicts();
const tOf = (dict) => (k, v) => {
  assert.ok(k in dict, `missing key ${k}`);
  return dict[k].replace(/\{(\w+)\}/g, (_, n) => String(v?.[n] ?? `{${n}}`));
};
const t = tOf(dicts.id);
const NOW = new Date(2026, 11, 13, 15, 0, 0);
const iso = (d) => d.toISOString();
const ago = (h) => iso(new Date(NOW.getTime() - h * 3_600_000));

const dewi = { name: "Dewi", gender: "female" };
const budi = { name: "Budi", gender: "male" };
const op = (action, payload, x = {}) => ({
  id: Math.floor(Math.random() * 1e6), order: 0, action, payload, base: {}, temp_ref: "", target_person: null, target_name: null,
  original_payload: null, result_id: null, conflicts: [], ...x,
});
const cr = (id, ops, x = {}) => ({
  id, tree: 1, ops, names: { 1: "H. Bapak Rahman", 8: "Citra" }, status: "pending", is_mine: false, auto_applied: false, kind: "proposal",
  author: 2, author_username: "budi", author_name: "Budi", author_ref: budi, author_role: "editor", note: "", comments: [],
  created_at: ago(2), updated_at: ago(2), reviewed_at: null, reviewed_by_username: null, reviewed_by_ref: null, review_note: "",
  reverted_at: null, reverted_by_username: null, reverted_by_ref: null, ...x,
});
const log = (id, diff, at, x = {}) => ({ id, person: 1, changed_by: 1, changed_by_username: "demo", changed_by_ref: dewi, changed_at: at, diff, ...x });

const fieldsIn = (file, name) => {
  const src = readFileSync(fileURLToPath(new URL(`../../backend/${file}`, import.meta.url)), "utf8");
  const block = src.match(new RegExp(`${name} = \\[([\\s\\S]*?)\\]`))[1];
  return [...block.matchAll(/"(\w+)"/g)].map((m) => m[1]);
};

test("every field the server names has a label in both languages", () => {
  const names = [...fieldsIn("proposals/services.py", "PERSON_FIELDS"), ...fieldsIn("people/signals.py", "TRACKED_FIELDS")];
  assert.ok(names.length > 20);
  for (const f of names) {
    assert.ok(f in FIELD_LABELS, `no label for ${f}`);
    for (const d of [dicts.id, dicts.en]) assert.ok(fieldLabelKey(f) in d, `missing ${fieldLabelKey(f)}`);
  }
  assert.equal(fieldLabelKey("unknown_field"), "cr.field.other");
  assert.ok("cr.field.other" in dicts.id && "cr.field.other" in dicts.en);
});

test("the board's rows", () => {
  const added = personFeed([], [log(1, { birth_place: [null, "Klaten"] }, ago(30))], 1, t, "id");
  assert.equal(added[0].sentence, "Dewi menambahkan tempat lahir: Klaten");
  assert.deepEqual(added[0].lines, []);

  const date = personFeed([], [log(2, { birth_date: ["1940-01-01", "1940-03-12"], birth_date_precision: ["year", "exact"] }, ago(3))], 1, t, "id");
  assert.equal(date[0].sentence, "Dewi mengubah tanggal lahir");
  assert.deepEqual(date[0].lines, [{ label: "Tanggal lahir", from: "1940", to: "12 Maret 1940" }]);

  const died = personFeed([], [log(3, { is_living: [true, false], death_date: [null, "2015-06-01"] }, ago(30))], 1, t, "id");
  assert.equal(died[0].sentence, "Dewi menandai telah wafat · 1 Juni 2015");

  const pending = cr(5, [op("update_person", { birth_date: "1939-03-12" }, { target_person: 1, base: { birth_date: "1940-03-12" } })]);
  const feed = personFeed([pending], [], 1, t, "id");
  assert.equal(feed[0].sentence, "Budi mengusulkan: ubah tanggal lahir");
  assert.equal(feed[0].status, "pending");
});

test("an applied request and its own log row are one item; a log row without a request stays", () => {
  const applied = cr(6, [op("update_person", { birth_place: "Klaten" }, { target_person: 1, base: { birth_place: "" } })], {
    status: "approved", auto_applied: true, author_ref: dewi, created_at: ago(1), reviewed_at: ago(1),
  });
  const own = log(7, { birth_place: ["", "Klaten"] }, iso(new Date(new Date(ago(1)).getTime() + 2000)));
  const older = log(8, { nickname: [null, "Mbah Kakung"] }, ago(48));
  const feed = personFeed([applied], [own, older], 1, t, "id");
  assert.equal(feed.length, 2);
  assert.equal(feed[0].sentence, "Dewi menambahkan tempat lahir: Klaten");
  assert.equal(feed[0].request?.id, 6);
  assert.equal(feed[1].sentence, "Dewi menambahkan nama panggilan: Mbah Kakung");
  assert.equal(feed[1].status, "log");
});

test("merged changes: a precision with its date, the grave point, a precision alone", () => {
  assert.equal(changesOf({ birth_date: ["a", "b"], birth_date_precision: ["year", "exact"] }).length, 1);
  assert.equal(changesOf({ burial_lat: [null, "1"], burial_lng: [null, "2"] }).length, 1);
  const only = changesOf({ death_date_precision: ["exact", "about"] });
  assert.equal(only.length, 1);
  assert.equal(only[0].field, "death_date");
  const withDate = opChanges(op("update_person", { birth_date_precision: "about" }, { base: { birth_date: "1943-01-01", birth_date_precision: "year" } }));
  assert.equal(withDate.length, 1);
  assert.equal(formatValue("birth_date", withDate[0].from, withDate[0].fromPrecision, t, "id"), "1943");
  assert.equal(formatValue("birth_date", withDate[0].to, withDate[0].toPrecision, t, "id"), "sekitar 1943");
});

test("values in words", () => {
  assert.equal(formatValue("gender", "", undefined, t, "id"), "belum diisi");
  assert.equal(formatValue("gender", "female", undefined, t, "id"), "Perempuan");
  assert.equal(formatValue("is_living", false, undefined, t, "id"), "sudah wafat");
  assert.equal(formatValue("other_names", ["Siti Aminah", "Bu Siti"], undefined, t, "id"), "Siti Aminah, Bu Siti");
  assert.equal(formatValue("end_reason", "divorce", undefined, t, "id"), "cerai");
  assert.equal(formatValue("nonbio_kind", "raised", undefined, t, "id"), "asuh");
  assert.equal(formatValue("is_biological", true, undefined, t, "id"), "kandung");
  assert.equal(formatValue("notes", "", undefined, t, "id"), "(kosong)");
  assert.equal(formatValue("notes", "x".repeat(130), undefined, t, "id"), `${"x".repeat(120)}…`);
});

test("the tree feed and its days", () => {
  const approved = cr(10, [op("create_person", { name: "Kirana" }, { temp_ref: "new:1" }), op("create_relationship", { type: "parent_child", person_a: 8, person_b: "new:1" })], {
    status: "approved", reviewed_by_ref: dewi, reviewed_at: ago(0.2),
  });
  const auto = cr(11, [op("create_person", { name: "Hana" }, { temp_ref: "new:1" })], {
    status: "approved", auto_applied: true, author_ref: dewi, created_at: ago(26), reviewed_at: ago(26),
  });
  const rejected = cr(12, [op("archive_person", {}, { target_person: 1, target_name: "H. Bapak Rahman" })], {
    status: "rejected", reviewed_by_ref: dewi, reviewed_at: ago(1), review_note: "Tunggu akta kelahirannya dulu, ya.",
  });
  const gone = cr(13, [op("delete_relationship", {}, { base: { type: "spouse", person_a: 3, person_b: 5 } })], {
    status: "reverted", author_ref: null, author_name: null, author_username: null, reverted_by_ref: dewi, reverted_at: ago(0.5),
    names: { 3: "Ahmad Rahman", 5: "Nadia" },
  });
  const feed = treeFeed([auto, approved, rejected, gone], t, "id");
  assert.deepEqual(feed.map((i) => i.sentence), [
    "Dewi menyetujui: Tambah anak Citra: Kirana",
    "Dewi mengembalikan: Putuskan Ahmad Rahman dan Nadia",
    "Dewi menolak: Arsipkan H. Bapak Rahman",
    "Dewi menambahkan Hana",
  ]);
  assert.equal(feed[0].meta, "Diusulkan oleh Budi · 2 perubahan");
  assert.equal(feed[3].meta, "Ditambahkan langsung oleh Dewi · 1 perubahan");
  assert.equal(feed[2].reason, "Tunggu akta kelahirannya dulu, ya.");
  assert.equal(feed[1].meta, "Diusulkan oleh Seseorang · 1 perubahan");
  const days = groupByDay(feed, NOW, t, "id");
  assert.deepEqual(days.map((d) => d.label), ["Hari ini", "Kemarin"]);
  assert.equal(groupByDay([{ ...feed[0], at: iso(new Date(2026, 2, 12, 10)) }], NOW, t, "id")[0].label, "12 Maret 2026");

  for (const item of [...feed, ...personFeed([approved, rejected], [log(20, { gender: ["", "female"], burial_lat: [null, "1.5"] }, ago(5))], 1, t, "id")]) {
    const texts = [item.sentence, item.meta ?? "", item.reason ?? "", ...item.lines.flatMap((l) => [l.label, l.from ?? "", l.to ?? ""])];
    for (const s of texts) {
      assert.doesNotMatch(s, /[a-z]+_[a-z]+/);
      assert.doesNotMatch(s, /\d{4}-\d{2}-\d{2}/);
      assert.doesNotMatch(s, /undefined|null/);
    }
  }
});

test("English reads the same way", () => {
  const en = tOf(dicts.en);
  const feed = personFeed([], [log(1, { birth_place: [null, "Klaten"] }, ago(3))], 1, en, "en");
  assert.equal(feed[0].sentence, "Dewi added birth place: Klaten");
});
