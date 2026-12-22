// The life line fills itself from the tree (07 Task 25; BOARDS §1, Profil frame 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { lifeEvents } from "./life-events.ts";

const P = (id, name, gender, birth, more = {}) => ({
  id, tree: 0, name, gender, birth_date: birth, death_date: null, is_living: true, photo: null, notes: null, is_archived: false,
  created_at: "2026-01-01T00:00:00Z", title_prefix: "", title_suffix: "", birth_date_precision: "exact", death_date_precision: "exact", ...more,
});
// The Rahman fixture of BOARDS §1 (seed_demo).
const people = [
  P(1, "Bapak Rahman", "male", "1940-03-12", { title_prefix: "H.", is_living: false, death_date: "2015-06-01", birth_place: "Klaten", death_place: "Jakarta" }),
  P(2, "Ibu Siti", "female", "1943-01-01", { title_prefix: "Hj.", birth_date_precision: "about", is_living: false, death_date: "2020-01-15" }),
  P(3, "Ahmad Rahman", "male", "1965-11-02"),
  P(4, "Dewi Rahman", "female", "1968-04-19", { title_suffix: "S.Pd." }),
  P(5, "Nadia", "female", "1967-02-10"),
  P(6, "Rina", "female", "1972-09-30"),
  P(7, "Budi", "male", "1992-01-05"),
];
let n = 0;
const spouse = (a, b, start, end = null) => ({ id: ++n, type: "spouse", person_a: a, person_b: b, start_date: start, end_date: end, start_date_precision: "exact" });
const child = (p, c) => ({ id: ++n, type: "parent_child", person_a: p, person_b: c, start_date: null, end_date: null });
const rels = [
  spouse(1, 2, "1962-05-01", "2015-06-01"),
  child(1, 3), child(2, 3), child(1, 4), child(2, 4),
  spouse(3, 5, "1990-06-01", "2001-03-15"),
  spouse(3, 6, "2003-07-20"),
  child(3, 7), child(5, 7),
];
const titles = (rows) => rows.map((r) => (typeof r.title === "string" ? r.title : r.title.vars?.name ? `${r.title.key}:${r.title.vars.name}` : r.title.key));

test("H. Bapak Rahman: birth, marriage, two children, death, in that order", () => {
  const rows = lifeEvents(people[0], people, rels, []);
  assert.deepEqual(titles(rows), [
    "life.born",
    "life.married:Hj. Ibu Siti",
    "life.child:Ahmad Rahman",
    "life.child:Dewi Rahman, S.Pd.",
    "life.died",
  ]);
  assert.ok(rows.every((r) => r.auto));
  assert.equal(rows[0].place, "Klaten");
  assert.equal(rows[4].place, "Jakarta");
});

test("Ahmad: his father's death sits between the right rows; his mother's after it", () => {
  const rows = titles(lifeEvents(people[2], people, rels, []));
  assert.deepEqual(rows, [
    "life.born",
    "life.married:Nadia",
    "life.child:Budi",
    "life.married:Rina",
    "life.parentDiedM:H. Bapak Rahman",
    "life.parentDiedF:Hj. Ibu Siti",
  ]);
});

test("an `about` birth keeps its precision", () => {
  const rows = lifeEvents(people[1], people, rels, []);
  assert.equal(rows[0].key, "birth");
  assert.equal(rows[0].precision, "about");
  // Her husband died during her life: "Suami wafat".
  assert.ok(titles(rows).includes("life.spouseDiedM:H. Bapak Rahman"));
});

test("deaths before one's birth or after one's death are not one's own story", () => {
  const rows = titles(lifeEvents(people[6], people, rels, []));
  assert.ok(!rows.some((t) => t.startsWith("life.parentDied")));
});

test("manual events: by date, undated last; a stored birth on the same day replaces the automatic row", () => {
  const events = [
    { id: 1, person: 1, type: "education", type_display: "", title: "Lulus SR", date: "1952-06-01", place: "Klaten", description: "", created_at: "" },
    { id: 2, person: 1, type: "residence", type_display: "", title: "", date: null, place: "", description: "", created_at: "" },
    { id: 3, person: 1, type: "birth", type_display: "", title: "Lahir di rumah", date: "1940-03-12", place: "", description: "", created_at: "" },
  ];
  const rows = lifeEvents(people[0], people, rels, events);
  assert.deepEqual(titles(rows), [
    "Lahir di rumah",
    "Lulus SR",
    "life.married:Hj. Ibu Siti",
    "life.child:Ahmad Rahman",
    "life.child:Dewi Rahman, S.Pd.",
    "life.died",
    "event.residence",
  ]);
  assert.equal(rows[0].auto, false);
  assert.equal(rows[0].eventId, 3);
  assert.equal(rows[0].place, "Klaten");
});
