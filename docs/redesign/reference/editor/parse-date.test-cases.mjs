// Append to frontend/lib/format.test.mjs (phase 04 Task 8) and add parseDateInput, parseMonth, isoDate to its
// import from "./format.ts". Not runnable on its own.

test("parseDateInput: every pasted spelling", () => {
  const exact = { date: "1965-03-12", precision: "exact" };
  for (const s of ["12-3-1965", "12/03/1965", "12.3.1965", "12 Maret 1965", "12 mar 1965", "1965-03-12", " 12  Maret 1965 "])
    assert.deepEqual(parseDateInput(s), exact, s);
  assert.deepEqual(parseDateInput("sekitar 1943"), { date: "1943-01-01", precision: "about" });
  assert.deepEqual(parseDateInput("± 1943"), { date: "1943-01-01", precision: "about" });
  assert.deepEqual(parseDateInput("sebelum 1945"), { date: "1945-01-01", precision: "before" });
  assert.deepEqual(parseDateInput("sesudah 1950"), { date: "1950-01-01", precision: "after" });
  assert.deepEqual(parseDateInput("setelah 1950"), { date: "1950-01-01", precision: "after" });
  assert.deepEqual(parseDateInput("1943"), { date: "1943-01-01", precision: "year" });
  for (const s of ["", "31 Februari 2001", "12-13-1965", "Maret 1965", "12 Maret", "65", "abc"]) assert.equal(parseDateInput(s), null, s);
});
test("parseMonth and isoDate", () => {
  assert.equal(parseMonth("agustus"), 8); assert.equal(parseMonth("Agt"), 8); assert.equal(parseMonth("13"), null); assert.equal(parseMonth("ma"), null);
  assert.equal(isoDate(2000, 2, 29), "2000-02-29"); assert.equal(isoDate(1900, 2, 29), null);
});
