// The card cases of docs/redesign/reference/kit/tools/fit.test.mjs (DECISIONS §12.1-§12.3, §12.12), against
// tableMeasure (lib/textmetrics.ts). The kit's HTML assertions read the same values from cardModel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitYearsLine, yearsTextWidth, cardModel, andaTabRect, tableMeasure, TEXT_COLUMN } from "./card-fit.ts";
import { TEXT_METRICS } from "./textmetrics.ts";
import { treeWords } from "./tree-words.ts";

const W = treeWords("id");
const card = (n, preset) => cardModel({ name: n.name, yearsLine: n.yearsLine ?? "", states: n.states, kinWord: n.kinWord, preset }, W);
// The card name's visible lines, as the browser draws the name (16/700; breaks at spaces; a 2-line clamp ends
// line 2 in "…" when a third line would be needed).
const nameW = (s) => [...s].reduce((a, ch) => a + (TEXT_METRICS.name[ch] ?? TEXT_METRICS.name.n), 0);
function nameLines(name, column) {
  const lines = [];
  let cur = "";
  for (const word of String(name).split(" ")) {
    const next = cur ? cur + " " + word : word;
    if (!cur || nameW(next) <= column) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  if (lines.length <= 2) return lines;
  let last = lines[1];
  while (last && nameW(last + "…") > column) last = [...last].slice(0, -1).join("");
  return [lines[0], last + "…"];
}

test("years width: per-character metrics plus 0.01em letter-spacing (0.14 px a character)", () => {
  assert.ok(yearsTextWidth("lahir 1985") > 55 && yearsTextWidth("lahir 1985") < 70, "about 62 px");
  assert.equal(yearsTextWidth("lahir 1985"), tableMeasure("lahir 1985", 500));
  assert.ok(yearsTextWidth("Usulan", { weight: 600 }) > yearsTextWidth("Usulan"), "weight 600 uses the 14/600 table");
  // a measure built like tableMeasure on tables of zero and one width: letter-spacing once per character
  const table = (px) => (s) => [...s].length * (px + 0.14);
  assert.equal(yearsTextWidth("lahir 1985", { measure: table(0) }), 1.4);
  assert.equal(yearsTextWidth("abc", { measure: table(7) }), 21.42);
});

test('§12.2 step 1: compact "Dewi Rahman, S.Pd." keeps ", S.Pd." in the name, years "lahir 1985"', () => {
  const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "lahir 1985", preset: "compact" });
  assert.deepEqual([f.name, f.years, f.steps, f.avail], ["Dewi Rahman, S.Pd.", "lahir 1985", [1], TEXT_COLUMN.compact]);
});

test('§4.8 / §12.2: full keeps "S.Pd. · lahir 1985" (the suffix moves to the years line when it fits)', () => {
  const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "lahir 1985", preset: "full" });
  assert.deepEqual([f.name, f.years, f.steps], ["Dewi Rahman", "S.Pd. · lahir 1985", []]);
  assert.ok(f.width <= 128);
  assert.equal(fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "lahir 1985", keepName: true }).name, "Dewi Rahman, S.Pd.");
});

test('§12.12: a suffix that fits nowhere: compact Dewi reads "Dewi" / "Rahman,…" over "lahir 1968"', () => {
  const n = { name: "Dewi Rahman, S.Pd.", yearsLine: "lahir 1968", states: [] };
  const m = card(n, "compact");
  assert.ok(nameW("Dewi Rahman,") > TEXT_COLUMN.compact && nameW("Rahman, S.Pd.") > TEXT_COLUMN.compact);
  assert.deepEqual([m.name, m.years, m.fit.steps], ["Dewi Rahman, S.Pd.", "lahir 1968", [1]]);
  assert.deepEqual(nameLines(m.name, TEXT_COLUMN.compact), ["Dewi", "Rahman,…"]);
  assert.equal(m.nameCut, "Dewi Rahman", "the card breaks the line here, so the clamp leaves no comma");
  assert.equal(m.title, "Dewi Rahman, S.Pd.");
  assert.equal(m.aria, "Dewi Rahman, S.Pd., lahir 1968");
  for (const years of ["Bibi Anda", "Masih hidup"]) {
    const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years, preset: "compact" });
    assert.deepEqual([f.name, f.years, nameLines(f.name, TEXT_COLUMN.compact)], ["Dewi Rahman, S.Pd.", years, ["Dewi", "Rahman,…"]], years);
  }
});

test('§12.12: FULL Dewi is unchanged: "Dewi Rahman" over "S.Pd. · lahir 1968" (the suffix fits the 128 px column)', () => {
  const n = { name: "Dewi Rahman, S.Pd.", yearsLine: "lahir 1968", states: [] };
  const m = card(n, "full");
  assert.deepEqual([m.name, m.years, m.fit.steps], ["Dewi Rahman", "S.Pd. · lahir 1968", []]);
  assert.ok(m.fit.width <= TEXT_COLUMN.full);
  assert.deepEqual(nameLines(m.name, TEXT_COLUMN.full), ["Dewi Rahman"]);
  assert.deepEqual([m.title, m.aria], ["Dewi Rahman, S.Pd.", "Dewi Rahman, S.Pd., lahir 1968"]);
  const c = card({ ...n, states: ["claimed"] }, "full");
  assert.deepEqual([c.name, c.years, c.fit.steps], ["Dewi Rahman, S.Pd.", "lahir 1968", [1]]);
  assert.deepEqual(nameLines(c.name, TEXT_COLUMN.full), ["Dewi Rahman,", "S.Pd."]);
});

test("§12.12 + §4.8: a long name with a suffix on both presets: the clamp ends it in \"…\", the suffix is never dropped", () => {
  const name = "Prof. Dr. H. Muhammad Ilham Syafi'i, M.A.";
  const n = { name, yearsLine: "lahir 1965", states: [] };
  const f = card(n, "full");
  assert.deepEqual([f.name, f.years, f.fit.steps], ["Prof. Dr. H. Muhammad Ilham Syafi'i", "M.A. · lahir 1965", []]);
  assert.deepEqual(nameLines(f.name, TEXT_COLUMN.full), ["Prof. Dr. H.", "Muhammad…"]);
  const c = card(n, "compact");
  assert.deepEqual([c.name, c.years, c.fit.steps], [name, "lahir 1965", [1]]);
  assert.deepEqual(nameLines(c.name, TEXT_COLUMN.compact), ["Prof. Dr. H.", "Muhamma…"]);
  for (const m of [f, c]) assert.deepEqual([m.title, m.aria], [name, name + ", lahir 1965"]);
  const SUF = /,\s*((?:[SMD]\.|Dr\.|Ir\.|Lc\.|A\.Md\.|Ph\.D\.)[\w.,\s]*)$/;
  for (const stored of ["Dewi Rahman, S.Pd.", name, "Kirana, S.Pd."])
    for (const preset of ["full", "compact"])
      for (const states of [[], ["claimed"], ["deceased"], ["redacted"]])
        for (const yearsLine of ["lahir 1968", "1940–2015", "wafat, tahun belum diisi", "tahun belum diisi"]) {
          const m = cardModel({ name: stored, yearsLine, kinWord: states.includes("redacted") ? "Keponakan Anda" : undefined, states, preset }, W);
          const suffix = stored.match(SUF)[1];
          const kept = m.name === stored || (stored === m.name + ", " + suffix && m.years.startsWith(suffix + " · "));
          assert.ok(kept, `${stored} · ${preset} · ${states} · ${yearsLine}: "${m.name}" / "${m.years}"`);
          assert.ok(m.title.startsWith(stored), m.title);
        }
});

test('§12.12 chip metrics: "chip" is measured in the DOM with tabular figures, like "years"', () => {
  const digits = (k) => new Set([..."0123456789"].map((d) => TEXT_METRICS[k][d]));
  assert.deepEqual([...digits("chip")], [...digits("years")]);
  assert.equal(digits("chip").size, 1);
  const t = "ke-1 · hingga 1958";
  const box = Math.ceil([...t].reduce((a, ch) => a + (TEXT_METRICS.chip[ch] ?? TEXT_METRICS.chip.n), 0) + [...t].length * 0.07 + 18);
  assert.ok(box >= 140.27, `${box}`);
});

test('§12.2 step 2: "Keponakan Anda" on a compact card becomes "Keponakan" (full keeps it)', () => {
  assert.deepEqual([fitYearsLine({ name: "Hana", years: "Keponakan Anda", preset: "compact" }).years, fitYearsLine({ name: "Hana", years: "Keponakan Anda", preset: "compact" }).steps], ["Keponakan", [2]]);
  assert.equal(fitYearsLine({ name: "Hana", years: "Keponakan Anda", preset: "full" }).years, "Keponakan Anda");
  const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "Keponakan Anda", preset: "compact" });
  assert.deepEqual([f.name, f.years, f.steps], ["Dewi Rahman, S.Pd.", "Keponakan", [1, 2]]);
});

test('§12.2 step 3: "wafat, tahun belum diisi" becomes "wafat"', () => {
  for (const preset of ["full", "compact"]) {
    const f = fitYearsLine({ name: "H. Bapak Rahman", years: "wafat, tahun belum diisi", preset });
    assert.deepEqual([f.years, f.steps], ["wafat", [3]], preset);
  }
});

test('§12.2 step 4: "tahun belum diisi" on a compact card becomes "belum diisi"; full keeps it unless an icon shows', () => {
  assert.equal(fitYearsLine({ name: "Gilang", years: "tahun belum diisi", preset: "compact" }).years, "belum diisi");
  assert.equal(fitYearsLine({ name: "Gilang", years: "tahun belum diisi", preset: "full" }).years, "tahun belum diisi");
  const slot = fitYearsLine({ name: "Dewi Rahman", years: "tahun belum diisi", preset: "full", slot: true });
  assert.deepEqual([slot.years, slot.avail], ["belum diisi", 108]);
  assert.equal(fitYearsLine({ name: "X", years: "Belum diketahui", preset: "full", lead: true }).avail, 108);
});

test('§12.2 step 5: a long string ends in "…"; title and aria keep the full text', () => {
  const long = "S.Pd. · Saudara sepupu dua kali Anda";
  const f = fitYearsLine({ name: "Ni Luh Putu Ayu", years: long, preset: "compact" });
  assert.ok(f.ellipsis && f.years.endsWith("…"), f.years);
  assert.deepEqual(f.steps.slice(-1), [5]);
  assert.ok(f.width <= f.avail);
  assert.equal(f.full.years, long);
  const m = card({ name: "Ni Luh Putu Ayu", yearsLine: "lahir 1965 di Denpasar, Bali, Indonesia", states: [] }, "compact");
  assert.ok(m.years.endsWith("…"));
  assert.equal(m.title, "Ni Luh Putu Ayu · lahir 1965 di Denpasar, Bali, Indonesia");
  assert.ok(m.aria.includes("lahir 1965 di Denpasar, Bali, Indonesia"));
});

test("owner ruling 2026-12-21: the card's DOM keeps the whole years line; CSS cuts it, so the visible text is a run inside the aria-label", () => {
  const m = card({ name: "Ni Luh Putu Ayu", yearsLine: "lahir 1965 di Denpasar, Bali, Indonesia", states: [] }, "compact");
  assert.ok(m.years.endsWith("…"));
  assert.equal(m.yearsText, "lahir 1965 di Denpasar, Bali, Indonesia");
  const dewi = card({ name: "Dewi Rahman, S.Pd.", states: ["redacted", "claimed", "selected"] }, "compact");
  assert.equal(dewi.yearsText, "Masih hidup");
  const clean = (x) => x.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim();
  assert.ok(clean(dewi.aria).includes(clean(`${dewi.name} ${dewi.yearsText}`)), dewi.aria);
});

test('the cascade on cards: colours stay those of the full form (§4.7: "wafat" from "wafat, tahun belum diisi" stays muted)', () => {
  const m = card({ name: "H. Bapak Rahman", yearsLine: "wafat, tahun belum diisi", states: ["deceased"] }, "full");
  assert.deepEqual([m.years, m.yearsTone, m.frame], ["wafat", "muted", "deceased"]);
  assert.ok(m.aria.startsWith("H. Bapak Rahman, sudah wafat"));
  assert.equal(m.aria, "H. Bapak Rahman, sudah wafat");
  const p = card({ name: "Kirana, S.Pd.", states: ["pending"] }, "compact");
  assert.deepEqual([p.name + " / " + p.years, p.lead, p.yearsTone, p.yearsWeight], ["Kirana, S.Pd. / Usulan", "clock", "pending", 600]);
  const d = card({ name: "H. Bapak Rahman", yearsLine: "1940–2015", states: ["deceased"] }, "full");
  assert.equal(d.aria, "H. Bapak Rahman, 1940–2015, sudah wafat");
});

test("§12.1: a reference card is a full-size card: two lines, no glyph, no slot, fill = the canvas, aria and title", () => {
  for (const preset of ["full", "compact"]) {
    const m = card({ name: "Mbah Kakung & Mbah Putri", states: ["reference", "selected", "claimed"] }, preset);
    assert.deepEqual([m.glyph, m.slot, m.selected, m.frame], [false, null, false, "reference"]);
    assert.deepEqual([m.years, m.lead, m.leadTone, m.nameTone, m.yearsTone], ["sudah tampil", "arrow-up-right", "muted", "soft", "muted"]);
    assert.equal(m.aria, "Mbah Kakung & Mbah Putri, sudah tampil di tempat lain. Ketuk untuk menuju.");
    assert.equal(m.title, "Mbah Kakung & Mbah Putri");
    assert.equal(m.fit, null, "the name is not fitted: it keeps its 2-line clamp");
  }
});

test("§12.12 live data: a tap on a reference card selects the person it stands for; the card itself never looks selected", () => {
  const real = card({ name: "Gita", yearsLine: "lahir 1996", states: ["selected"] }, "full");
  const ref = card({ name: "Gita", states: ["reference", "selected"] }, "full");
  assert.deepEqual([real.selected, ref.selected], [true, false]);
  assert.equal(ref.aria, "Gita, sudah tampil di tempat lain. Ketuk untuk menuju.");
});

test('§12.3: the "Anda" tab: FULL user 16 + "Anda", COMPACT the word only; neither reaches the drop into the card', () => {
  const n = { name: "Citra", states: ["redacted", "anda"] };
  assert.deepEqual(card(n, "full").tab, { icon: true, word: "Anda" });
  assert.deepEqual(card(n, "compact").tab, { icon: false, word: "Anda" });
  assert.ok(card(n, "full").aria.startsWith("Anda: Citra"));
  for (const [preset, w] of [["full", 184], ["compact", 148]]) {
    const r = andaTabRect(preset);
    assert.ok(r.x + r.w <= w / 2 - 8, `${preset}: tab ends at ${r.x + r.w}, the drop at ${w / 2}`);
  }
});

test("spec-editor §11.2, §11.4 (owner ruling 2026-12-21): the gender word follows the visible text in the aria-label (the glyph's shape is the only visual cue)", () => {
  const m = (n) => cardModel(n, W);
  assert.equal(m({ name: "Ahmad Rahman", yearsLine: "lahir 1965", states: [], gender: "male", preset: "full" }).aria, "Ahmad Rahman, lahir 1965, laki-laki");
  assert.equal(m({ name: "Citra", yearsLine: "", states: ["redacted", "anda"], gender: "female", preset: "compact" }).aria, "Anda: Citra, masih hidup, perempuan");
  assert.equal(m({ name: "H. Bapak Rahman", yearsLine: "1940–2015", states: ["deceased", "claimed"], gender: "male", preset: "full" }).aria, "H. Bapak Rahman, 1940–2015, laki-laki, sudah wafat, Akun keluarga terhubung");
  assert.equal(m({ name: "Gita", yearsLine: "", states: ["reference"], gender: "female", preset: "full" }).aria, "Gita, sudah tampil di tempat lain. Ketuk untuk menuju.");
  assert.equal(m({ name: "Raka", yearsLine: "lahir 2001", states: [], gender: "", preset: "full" }).aria, "Raka, lahir 2001", "gender not filled: no word");
});
