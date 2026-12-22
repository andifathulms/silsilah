// lib/errors.test.mjs: every code of CONTRACTS §6.4 has a sentence in both languages, and humanizeError picks it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ERROR_KEYS, fieldErrors, humanizeError, stripChangePrefix } from "./errors.ts";
import { loadDicts } from "../qa/dicts.mjs";

const dicts = loadDicts();
const tOf = (l) => (key, vars = {}) => {
  assert.ok(dicts[l][key], `${l}: no key ${key}`);
  return dicts[l][key].replace(/\{(\w+)\}/g, (_, k) => {
    assert.ok(vars[k] !== undefined, `${key}: no value for {${k}}`);
    return String(vars[k]);
  });
};
const t = tOf("id");
const api = (status, data = null, extra = {}) => ({
  status, data, message: "x", code: data?.code ?? null, params: data?.params ?? {}, fields: {}, ...extra,
});
const PARAMS = {
  cycle: { a: "Budi", b: "Ahmad Rahman" }, direct_line_spouse: { a: "Budi", b: "Hana" },
  too_many_parents: { child: "Hana", kind: "bio", kind_word: "kandung" },
  field_not_for_type: { field: "end_reason", type: "spouse" }, date_order: { field: "end_date" },
  file_too_large: { n: 10 },
};

test("errors: every code has a sentence without gaps, in both languages", () => {
  assert.equal(Object.keys(ERROR_KEYS).length, 32);
  for (const [code, key] of Object.entries(ERROR_KEYS)) {
    for (const l of ["id", "en"]) {
      assert.ok(dicts[l][key], `${l}: ${key}`);
      const s = humanizeError(api(400, { code, plan: "keluarga", params: PARAMS[code] }), tOf(l));
      assert.doesNotMatch(s, /[{}]|undefined/, code);
    }
  }
});

test("errors: variants by parameter and status", () => {
  assert.equal(humanizeError(api(400, { code: "cycle", params: PARAMS.cycle }), t),
    "Budi tidak bisa menjadi orang tua Ahmad Rahman, karena Ahmad Rahman sudah tercatat sebagai leluhur Budi.");
  assert.equal(humanizeError(api(400, { code: "too_many_parents", params: { child: "Hana", kind: "raised" } }), t), "Hana sudah punya empat orang tua asuh.");
  assert.equal(humanizeError(api(400, { code: "too_many_parents", params: { child: "Hana", kind: "adopted" } }), tOf("en")), "Hana already has two adoptive parents.");
  assert.equal(humanizeError(api(400, { code: "date_order", params: { field: "death_date" } }), t), "Tanggal wafat tidak boleh sebelum tanggal lahir.");
  assert.match(humanizeError(api(409, { code: "email_taken" }), t), /^Email Google ini/);
  assert.equal(humanizeError(api(402, { code: "plan_limit", plan: "gratis" }), t), "Batas paket Gratis tercapai.");
});

test("errors: status fallbacks", () => {
  const want = { 403: "error.forbidden", 404: "error.notFound", 409: "error.stale", 429: "error.rateLimited", 500: "error.unknown", 502: "error.unknown" };
  for (const [s, key] of Object.entries(want)) assert.equal(humanizeError(api(Number(s)), t), t(key));
  assert.equal(humanizeError(api(413), t), "Berkas terlalu besar (maks. 5 MB).");
  assert.equal(humanizeError(api(400, { name: ["x"] }, { fields: { name: ["x"] } }), t), t("error.form"));
  assert.equal(humanizeError(api(400, { non_field_errors: ["Invalid credentials."] }), t), t("error.invalid_credentials"));
  assert.equal(humanizeError(new TypeError("Failed to fetch"), t), t("error.network"));
  assert.equal(humanizeError("boom", t), t("error.unknown"));
});

test("errors: today's English messages", () => {
  const cases = {
    "Change 2: relationship not found.": "relationship_gone", "Change 1: person not found.": "person_gone",
    "Too many changes in one proposal.": "too_many_ops", "Viewers can suggest corrections to a person's details.": "viewer_structural",
    "You aren't a member of this tree.": "not_member", "Someone has already claimed this profile.": "claim_taken",
    "This is already your profile.": "claim_own", "You've already claimed a profile in this tree.": "claim_one",
    "Your profile claim is already waiting for the admin.": "claim_waiting", "This proposal is already approved.": "proposal_decided",
    "Someone else has to review your own proposal.": "review_own", "Tell the contributor why.": "reject_reason",
    "Only applied changes can be reverted.": "revert_unapplied",
  };
  for (const [detail, key] of Object.entries(cases)) {
    assert.equal(humanizeError(api(400, { detail }), t), t(`error.msg.${key}`), detail);
    assert.equal(humanizeError(api(400, { ops: [detail] }), t), t(`error.msg.${key}`), detail);
  }
  assert.equal(stripChangePrefix("Change 12: Pilih dua orang."), "Pilih dua orang.");
});

test("errors: fieldErrors maps codes and DRF messages", () => {
  const fields = {
    name: ["This field may not be blank."], note: ["Ensure this field has no more than 200 characters."],
    username: ["A user with that username already exists."], birth_date: ["Date has wrong format."], email: ["email_taken"],
  };
  assert.deepEqual(fieldErrors(api(400, fields, { fields }), t), {
    name: "Wajib diisi.", note: "Terlalu panjang (maks. 200 karakter).", username: "Sudah dipakai.",
    birth_date: "Format tidak sesuai.", email: t("error.email_taken"),
  });
  assert.deepEqual(fieldErrors(new Error("x"), t), {});
});
