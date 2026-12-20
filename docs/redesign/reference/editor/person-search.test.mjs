import test from "node:test";
import assert from "node:assert/strict";
import { buildPersonIndex, disambiguator, lookalikes, normalizeName, reach, searchPeople } from "./person-search.ts";

const P = (id, name, x = {}) => ({ id, name, gender: "", is_living: true, birth_date: null, death_date: null, is_archived: false, ...x });
const pc = (id, a, b) => ({ id, type: "parent_child", person_a: a, person_b: b, is_biological: true });
const sp = (id, a, b) => ({ id, type: "spouse", person_a: a, person_b: b });
const people = [
  P(1, "Bapak Rahman", { title_prefix: "H.", nickname: "Mbah Kakung", birth_date: "1940-03-12" }),
  P(2, "Ibu Siti", { title_prefix: "Hj." }),
  P(3, "Ahmad Rahman", { birth_date: "1965-11-02" }),
  P(4, "Dewi Rahman", { title_suffix: "S.Pd.", birth_date: "1968-04-19" }),
  P(5, "Rina", { birth_date: "1972-09-30" }),
  P(6, "Fajar", { birth_date: "2008-05-14" }),
  P(7, "Citra", { birth_date: "1994-10-11", other_names: ["Citra Ayu"] }),
  P(8, "Citra Rahman", { is_archived: true }),
  P(-1000, "Kirana"),
];
const rels = [sp(1, 1, 2), pc(2, 1, 3), pc(3, 2, 3), pc(4, 1, 4), pc(5, 2, 4), sp(6, 3, 5), pc(7, 3, 6), pc(8, 5, 6), pc(9, 3, 7)];
const index = buildPersonIndex(people, rels);
const ids = (m) => m.map((x) => x.person.id);

test("old and new spellings meet", () => {
  for (const [a, b] of [["Achmad", "Ahmad"], ["Soekarno", "Sukarno"], ["Muhammad", "Muhamad"], ["Djoko", "Joko"], ["Tjipto", "Cipto"], ["Sjafi'i", "Syafi’i"], ["Siti Khadidjah", "Siti Hadijah"], ["Rudy", "Rudi"], ["Nur", "Noer"]])
    assert.equal(normalizeName(a), normalizeName(b), `${a} / ${b}`);
});
test("rank: full-name prefix, word prefix, nickname, inside", () => {
  assert.deepEqual(ids(searchPeople(index, "achmad")), [3]);
  assert.deepEqual(ids(searchPeople(index, "rah")).sort(), [1, 3, 4]);
  assert.deepEqual(ids(searchPeople(index, "mbah")), [1]);
  assert.equal(searchPeople(index, "mbah")[0].rank, 2);
  assert.equal(searchPeople(index, "h. bapak")[0].person.id, 1);
  assert.equal(searchPeople(index, "jar")[0].rank, 3);
});
test("ties go to the people nearest the anchor", () => {
  assert.deepEqual(ids(searchPeople(index, "rahman", { anchorId: 7 })), [3, 1, 4]);
});
test("archived and pending people are never offered", () => {
  assert.deepEqual(ids(searchPeople(index, "citra")), [7]);
  assert.deepEqual(searchPeople(index, "kirana"), []);
  assert.deepEqual(searchPeople(index, "  "), []);
});
test("lookalikes: same name or one letter off, never the anchor's own family", () => {
  assert.deepEqual(ids(lookalikes(index, "Fajar", 4)), [6]); // Dewi adds "Fajar": her nephew
  assert.deepEqual(ids(lookalikes(index, "Fajar", 3)), []); // already Ahmad's child
  assert.deepEqual(ids(lookalikes(index, "Ahmad Rahmn", 6)), []); // Fajar: Ahmad is his father
  assert.deepEqual(ids(lookalikes(index, "Achmad Rahmn", 5)), []); // Rina: her husband
  assert.deepEqual(ids(lookalikes(index, "Dewi Rahmn", 5)), [4]);
  assert.deepEqual(ids(lookalikes(index, "Fa", 4)), []);
});
test("disambiguator and reach", () => {
  assert.deepEqual(disambiguator(index, 6), { kind: "child", names: ["Ahmad Rahman", "Rina"] });
  assert.deepEqual(disambiguator(index, 5), { kind: "spouse", names: ["Ahmad Rahman"] });
  assert.deepEqual([...reach(index.children, 1)].sort(), [3, 4, 6, 7]);
});
test("600 people: one search under 25 ms here (100 ms at 4x CPU)", () => {
  const many = Array.from({ length: 600 }, (_, i) => P(i + 1, `Putra ${i}.${i % 7}`, { nickname: `Uti ${i}` }));
  const big = buildPersonIndex(many, many.slice(1).map((p, i) => pc(i + 1, Math.ceil(p.id / 3), p.id)));
  const t0 = performance.now();
  searchPeople(big, "putra 5", { anchorId: 1 });
  assert.ok(performance.now() - t0 < 25);
});
