// Keluarga Besar Rahman (BOARDS §1.2, §1.3) as /graph/ sends it to an editor, with the pending Kirana as a ghost.
// The answers of /family/ for the same ids are in rahman-family.json.
export const nameOf = (p) => [p.title_prefix, p.name].filter(Boolean).join(" ") + (p.title_suffix ? `, ${p.title_suffix}` : "");
const P = (id, name, gender, birth, x = {}) => ({
  id, tree: 1, name, gender, birth_date: birth, death_date: null, is_living: true, photo: null, notes: "", is_archived: false,
  created_at: "2026-01-01T00:00:00Z", birth_date_precision: "exact", death_date_precision: "exact", ...x,
});
export const people = [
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
export const relationships = [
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
