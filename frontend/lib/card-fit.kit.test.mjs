// The ports of Tasks 6 and 7 against the kit itself (docs/redesign/reference/kit/tree-draw.mjs, the reference
// implementation of DECISIONS §12.1-§12.4): the same output on a fixed corpus. A change on either side fails here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitYearsLine, cardModel, andaTabRect } from "./card-fit.ts";
import { layoutSegments, findCrossings } from "./tree-lines.ts";
import { treeWords } from "./tree-words.ts";
import { computeTreeLayout, GEOMETRY_FULL, GEOMETRY_COMPACT } from "./tree-layout.ts";
import { scenarios } from "./test-fixtures/scenarios.mjs";

const KIT = await import("../../docs/redesign/reference/kit/tree-draw.mjs");
const W = treeWords("id");
const NAMES = ["Dewi Rahman, S.Pd.", "Prof. Dr. H. Muhammad Ilham Syafi'i, M.A.", "Kirana, S.Pd.", "H. Bapak Rahman", "Hj. Ibu Siti", "Ahmad Rahman", "Ni Luh Putu Ayu", "Citra", "Gita", "Raden Mas Bagus Wicaksono Adiningrat", "Ir. Bambang, M.T.", "Siti Nurhaliza, A.Md.", "Ayah Rizal", "Mbah Kakung & Mbah Putri"];
const YEARS = ["lahir 1985", "1940–2015", "± 1943–2020", "wafat, tahun belum diisi", "tahun belum diisi", "wafat 2015", "1880–?", "lahir 1965 di Denpasar, Bali, Indonesia", "", "Keponakan Anda", "Masih hidup", "Saudara sepupu dua kali Anda"];
const STATES = [[], ["deceased"], ["redacted"], ["pending"], ["claimed"], ["centred"], ["pendingEdit"], ["archived"], ["anda"], ["redacted", "anda"], ["reference"], ["reference", "selected"], ["selected"], ["deceased", "claimed"], ["placeholderPerson"]];

test("fitYearsLine and andaTabRect equal the kit's on 2,688 cases (names x years lines x preset x slot x lead x weight)", () => {
  let n = 0;
  for (const name of NAMES) for (const years of YEARS) for (const preset of ["full", "compact"]) for (const slot of [false, true]) for (const lead of [false, true]) for (const weight of [500, 600]) {
    n++;
    assert.deepEqual(fitYearsLine({ name, years, preset, slot, lead, weight }), KIT.fitYearsLine({ name, years, preset, slot, lead, weight }), `${name} / ${years} / ${preset} ${slot} ${lead} ${weight}`);
  }
  assert.equal(n, 2688);
  for (const preset of ["full", "compact"]) assert.deepEqual(andaTabRect(preset), KIT.andaTabRect(preset), preset);
});

test("cardModel says what the kit's nodeModel says: name, years, aria-label, title, icons, glyph, tab, selected", () => {
  let n = 0;
  for (const name of NAMES) for (const yearsLine of YEARS) for (const preset of ["full", "compact"]) for (const states of STATES) for (const kinWord of [undefined, "Bibi Anda", "Saudara sepupu dua kali Anda"]) {
    if (kinWord && !states.includes("redacted")) continue;
    n++;
    const k = KIT.nodeModel({ id: "x", name, yearsLine, states, kinWord }, { preset });
    const c = cardModel({ name, yearsLine, states, kinWord, preset }, W);
    // Owner ruling 2026-12-21: a deceased card names its years before "sudah wafat" (the visible text first).
    const was = `${name}, sudah wafat, ${yearsLine}`;
    const kitAria = yearsLine && k.aria.startsWith(was) ? `${name}, ${yearsLine}, sudah wafat` + k.aria.slice(was.length) : k.aria;
    const kit = { name: k.name, years: k.years, aria: kitAria, title: k.title, lead: k.lead?.icon ?? null, slot: k.slot?.icon ?? null, glyph: !k.noGlyph, tab: k.anda && !k.isRef ? k.tabIcon : null, selected: k.isSel };
    const port = { name: c.name, years: c.years, aria: c.aria, title: c.title, lead: c.lead, slot: c.slot?.icon ?? null, glyph: c.glyph, tab: c.tab ? c.tab.icon : null, selected: c.selected };
    assert.deepEqual(port, kit, `${name} / ${yearsLine} / ${preset} / ${states} / ${kinWord}`);
  }
  assert.equal(n, 6384);
});

test("findCrossings equals the kit's on every fixture's segments (FULL and COMPACT)", () => {
  let total = 0;
  for (const sc of scenarios.filter((s) => !s.big)) {
    const f = sc.build();
    for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
      const { segments, groups } = layoutSegments(computeTreeLayout(f.people, f.rels, { geometry }), { privateMarks: true });
      const ours = findCrossings(segments, groups);
      total += ours.length;
      assert.deepEqual(ours, KIT.findCrossings(segments, groups), sc.id);
    }
  }
  assert.ok(total > 0);
});
