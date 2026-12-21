// The notice row and the badge (DECISIONS §9 row 11, §9.2; spec-editor §2.6; BOARDS §1.5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { inboxCount, notices, pickNotice } from "./notices.ts";
import { loadDicts } from "../qa/dicts.mjs";

const dict = loadDicts().id;
const t = (k, v) => {
  assert.ok(k in dict, `missing key ${k}`);
  return dict[k].replace(/\{(\w+)\}/g, (_, n) => String(v?.[n] ?? `{${n}}`));
};
const names = { 1: "H. Bapak Rahman", 8: "Citra" };
const op = (action, payload, x = {}) => ({ action, payload, base: {}, temp_ref: "", target_person: null, ...x });
const cr = (id, ops, x = {}) => ({ id, ops, names: {}, status: "pending", is_mine: false, author_name: "Budi", author_username: "budi", ...x });
const kirana = cr(1, [op("create_person", { name: "Kirana" }, { temp_ref: "new:1" }), op("create_relationship", { type: "parent_child", person_a: 8, person_b: "new:1" })]);
const bapak = cr(2, [op("update_person", { birth_date: "1939-03-12", birth_date_precision: "exact" }, { target_person: 1 })]);
const owner = { my_role: "owner", my_write_mode: "direct", my_can_review: true, owner_inactive_days: null, takeover_state: null, join_request_count: 0, my_person: 4, my_claim_pending: null };
const run = (x = {}) =>
  notices({ tree: owner, people: 12, pending: [], decisions: [], view: "lineage", nameOf: (id) => names[id] ?? null, titleOf: () => "Arsipkan Rina", t, ...x });
const text = (n) => [n.head, n.detail].filter(Boolean).join(" · ");

test("the owner's row, as the Workspace board writes it", () => {
  const [n] = run({ pending: [kirana, bapak] });
  assert.equal(text(n), "2 usulan menunggu persetujuan Anda · Kirana, anak Citra, dan tanggal lahir H. Bapak Rahman, diusulkan oleh Budi");
  assert.equal(n.tone, "pending");
  assert.equal(n.action, "Tinjau");
  assert.equal(text(run({ pending: [bapak] })[0]), "1 usulan menunggu persetujuan Anda · tanggal lahir H. Bapak Rahman, diusulkan oleh Budi");
  assert.equal(text(run({ pending: [kirana] })[0]), "1 usulan menunggu persetujuan Anda · Kirana, anak Citra, diusulkan oleh Budi");
});

test("more than two proposals, and more than one author", () => {
  const other = cr(3, [op("archive_person", {}, { target_person: 6 })], { author_name: "Citra" });
  assert.equal(run({ pending: [kirana, bapak, other] })[0].detail, "Kirana, anak Citra, tanggal lahir H. Bapak Rahman, dan 1 lainnya");
  assert.equal(run({ pending: [other] })[0].detail, "arsipkan Rina, diusulkan oleh Citra");
});

test("one row at a time, in the order of spec-editor §2.6", () => {
  const all = run({
    tree: { ...owner, my_person: null, takeover_state: "request", owner_inactive_days: 70, join_request_count: 1 },
    pending: [kirana],
    decisions: [cr(9, [], { status: "rejected", is_mine: true })],
    people: 600,
    view: "all",
  });
  assert.deepEqual(all.map((n) => n.kind), ["takeover", "review", "join", "decision", "claim", "bigTree"]);
  assert.equal(pickNotice(all, () => null).kind, "takeover");
  assert.equal(pickNotice(all, (k) => (k === "takeover" ? "1" : null)).kind, "review");
  // A dismissed notice comes back when its count changes.
  assert.equal(pickNotice(run({ pending: [kirana, bapak] }), () => "1").kind, "review");
  assert.equal(pickNotice(run({ pending: [kirana] }), () => "1"), null);
});

test("the contributor: own proposals, decisions, and no slot in the plan", () => {
  const budi = { ...owner, my_role: "editor", my_write_mode: "propose", my_can_review: false, my_person: 7 };
  const mine = [{ ...kirana, is_mine: true }, { ...bapak, is_mine: true }];
  assert.equal(text(run({ tree: budi, pending: mine })[0]), "2 usulan Anda menunggu admin");
  assert.equal(inboxCount(budi, mine, []), 2);
  assert.equal(inboxCount(owner, mine, []), 2);
  const decided = [cr(5, [], { status: "approved", is_mine: true }), cr(6, [], { status: "rejected", is_mine: true })];
  assert.equal(run({ tree: budi, decisions: decided })[0].head, "1 usulan Anda disetujui · 1 usulan Anda ditolak");
  assert.deepEqual(run({ tree: { ...budi, my_write_mode: null } }).map((n) => n.kind), ["suggestOnly"]);
});

test("claiming is offered from five people on, and not while a claim waits", () => {
  const citra = { ...owner, my_role: "viewer", my_write_mode: null, my_can_review: false, my_person: null };
  assert.deepEqual(run({ tree: citra }).map((n) => n.kind), ["claim"]);
  assert.deepEqual(run({ tree: citra, people: 4 }), []);
  assert.deepEqual(run({ tree: { ...citra, my_claim_pending: 3 } }), []);
});
