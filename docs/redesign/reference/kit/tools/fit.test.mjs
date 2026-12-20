// Unit tests for kit/tree-draw.mjs, round 3 (DECISIONS §12.1-§12.4):
//   node --test tools/fit.test.mjs        (from the kit folder; Node 22 or 25, no TypeScript involved)
// The years-line fit cascade (§12.2), the reference card (§12.1), the "Anda" tab (§12.3) and line crossings with
// casings (§12.4), static markup and live data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fitYearsLine, yearsTextWidth, nodeModel, renderNodeCard, andaTabRect, findCrossings, renderScene, renderSceneData,
  TEXT_COLUMN, PALETTE, METRICS,
} from '../tree-draw.mjs';

// The card name's visible lines, as the browser draws the name span (16/700, textmetrics "name"; breaks at spaces;
// -webkit-line-clamp: 2 ends line 2 in "…" when a third line would be needed, cutting characters until it fits).
const nameW = (s) => [...s].reduce((a, ch) => a + (METRICS.name[ch] ?? METRICS.name.n), 0);
function nameLines(name, column) {
  const lines = [];
  let cur = '';
  for (const word of String(name).split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (!cur || nameW(next) <= column) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  if (lines.length <= 2) return lines;
  let last = lines[1];
  while (last && nameW(last + '…') > column) last = [...last].slice(0, -1).join('');
  return [lines[0], last + '…'];
}

test('years width: per-character metrics plus 0.01em letter-spacing (0.14 px a character)', () => {
  const zero = { years: { n: 0 }, chip: { n: 0 } };
  assert.equal(yearsTextWidth('lahir 1985', { metrics: zero }), 1.4, 'letter-spacing counted once per character (10 x 0.14)');
  const one = { years: { n: 7 }, chip: { n: 8 } };
  assert.equal(yearsTextWidth('abc', { metrics: one }), 21.42);
  assert.ok(yearsTextWidth('lahir 1985') > 55 && yearsTextWidth('lahir 1985') < 70, 'kit/textmetrics.json: about 62 px');
  assert.ok(yearsTextWidth('Usulan', { weight: 600 }) > yearsTextWidth('Usulan'), 'weight 600 is measured with the 14/600 table');
});

test('§12.2 step 1: compact "Dewi Rahman, S.Pd." keeps ", S.Pd." in the name, years "lahir 1985"', () => {
  const f = fitYearsLine({ name: 'Dewi Rahman, S.Pd.', years: 'lahir 1985', preset: 'compact' });
  assert.equal(f.name, 'Dewi Rahman, S.Pd.');
  assert.equal(f.years, 'lahir 1985');
  assert.deepEqual(f.steps, [1]);
  assert.equal(f.avail, TEXT_COLUMN.compact);
});

test('§4.8 / §12.2: full keeps "S.Pd. · lahir 1985" (the suffix moves to the years line when it fits)', () => {
  const f = fitYearsLine({ name: 'Dewi Rahman, S.Pd.', years: 'lahir 1985', preset: 'full' });
  assert.equal(f.name, 'Dewi Rahman');
  assert.equal(f.years, 'S.Pd. · lahir 1985');
  assert.deepEqual(f.steps, []);
  assert.ok(f.width <= 128);
  // keepName: the suffix never moves
  assert.deepEqual([fitYearsLine({ name: 'Dewi Rahman, S.Pd.', years: 'lahir 1985', keepName: true }).name], ['Dewi Rahman, S.Pd.']);
});

test('§12.12: a suffix that fits nowhere: compact Dewi reads "Dewi" / "Rahman,…" over "lahir 1968"', () => {
  const n = { id: 'dewi', name: 'Dewi Rahman, S.Pd.', yearsLine: 'lahir 1968', gender: 'female', states: ['living'] };
  const m = nodeModel(n, { preset: 'compact' });
  // measured (textmetrics "name"): "Dewi Rahman," alone is 106 px and "Rahman, S.Pd." 108 px against the 96 px column,
  // so the name needs a third line and the normal 2-line clamp ends it in "…"
  assert.ok(nameW('Dewi Rahman,') > TEXT_COLUMN.compact && nameW('Rahman, S.Pd.') > TEXT_COLUMN.compact);
  assert.deepEqual([m.name, m.years, m.fit.steps], ['Dewi Rahman, S.Pd.', 'lahir 1968', [1]], 'step 1: the suffix goes back to the name; nothing is dropped');
  assert.deepEqual(nameLines(m.name, TEXT_COLUMN.compact), ['Dewi', 'Rahman,…']);
  assert.ok(m.nameStyle.includes('-webkit-line-clamp: 2') && m.nameStyle.includes('overflow: hidden'), 'the clamp is the card\'s normal one');
  // title and aria-label carry the full stored name (the panel, sheet and profile show it too)
  assert.equal(m.title, 'Dewi Rahman, S.Pd.');
  assert.equal(m.aria, 'Dewi Rahman, S.Pd., lahir 1968');
  const html = renderNodeCard(n, { preset: 'compact' });
  assert.ok(html.includes('aria-label="Dewi Rahman, S.Pd., lahir 1968"') && html.includes('title="Dewi Rahman, S.Pd."'));
  assert.ok(html.includes('>Dewi Rahman, S.Pd.</span>'), 'the card holds the whole name; only the clamp hides its end');
  // the other words a compact card can show for Dewi: the same two name lines
  for (const years of ['Bibi Anda', 'Masih hidup']) {
    const f = fitYearsLine({ name: 'Dewi Rahman, S.Pd.', years, preset: 'compact' });
    assert.deepEqual([f.name, f.years, nameLines(f.name, TEXT_COLUMN.compact)], ['Dewi Rahman, S.Pd.', years, ['Dewi', 'Rahman,…']], years);
  }
});

test('§12.12: FULL Dewi is unchanged: "Dewi Rahman" over "S.Pd. · lahir 1968" (the suffix fits the 128 px column)', () => {
  const n = { id: 'dewi', name: 'Dewi Rahman, S.Pd.', yearsLine: 'lahir 1968', gender: 'female', states: ['living'] };
  const m = nodeModel(n, { preset: 'full' });
  assert.deepEqual([m.name, m.years, m.fit.steps], ['Dewi Rahman', 'S.Pd. · lahir 1968', []]);
  assert.ok(m.fit.width <= TEXT_COLUMN.full, `${m.fit.width} <= 128`);
  assert.deepEqual(nameLines(m.name, TEXT_COLUMN.full), ['Dewi Rahman']);
  assert.equal(m.title, 'Dewi Rahman, S.Pd.');
  assert.equal(m.aria, 'Dewi Rahman, S.Pd., lahir 1968');
  // with an icon in the state slot (claimed, 108 px) the suffix stays in her name, on two whole lines
  const c = nodeModel({ ...n, states: ['living', 'claimed'] }, { preset: 'full' });
  assert.deepEqual([c.name, c.years, c.fit.steps], ['Dewi Rahman, S.Pd.', 'lahir 1968', [1]]);
  assert.deepEqual(nameLines(c.name, TEXT_COLUMN.full), ['Dewi Rahman,', 'S.Pd.']);
});

test('§12.12 + §4.8: a long name with a suffix on both presets: the clamp ends it in "…", the suffix is never dropped', () => {
  const name = "Prof. Dr. H. Muhammad Ilham Syafi'i, M.A.";
  const n = { id: 'long2', name, yearsLine: 'lahir 1965', gender: 'male', states: ['living'] };
  // FULL: "M.A. · lahir 1965" fits 128, so the suffix shows on the years line while the name itself clamps
  const f = nodeModel(n, { preset: 'full' });
  assert.deepEqual([f.name, f.years, f.fit.steps], ["Prof. Dr. H. Muhammad Ilham Syafi'i", 'M.A. · lahir 1965', []]);
  assert.deepEqual(nameLines(f.name, TEXT_COLUMN.full), ['Prof. Dr. H.', 'Muhammad…']);
  // COMPACT: "M.A. · lahir 1965" is wider than 96, so the suffix goes back to the name (step 1) and the clamp ends it in "…"
  const c = nodeModel(n, { preset: 'compact' });
  assert.deepEqual([c.name, c.years, c.fit.steps], [name, 'lahir 1965', [1]]);
  assert.deepEqual(nameLines(c.name, TEXT_COLUMN.compact), ['Prof. Dr. H.', 'Muhamma…']);
  for (const m of [f, c]) {
    assert.equal(m.title, name);
    assert.equal(m.aria, name + ', lahir 1965');
  }
  // every name with a suffix, every preset, slot or not, every years form: the card keeps the suffix, in the name or
  // at the start of the years line (§4.8: titles are never stripped); title is always the stored name
  const SUF = /,\s*((?:[SMD]\.|Dr\.|Ir\.|Lc\.|A\.Md\.|Ph\.D\.)[\w.,\s]*)$/;
  for (const stored of ['Dewi Rahman, S.Pd.', name, 'Kirana, S.Pd.'])
    for (const preset of ['full', 'compact'])
      for (const states of [['living'], ['living', 'claimed'], ['deceased'], ['living', 'redacted']])
        for (const yearsLine of ['lahir 1968', '1940–2015', 'wafat, tahun belum diisi', 'tahun belum diisi']) {
          const m = nodeModel({ id: 'x', name: stored, yearsLine, kinWord: states.includes('redacted') ? 'Keponakan Anda' : undefined, states }, { preset });
          const suffix = stored.match(SUF)[1];
          const kept = m.name === stored || (stored === m.name + ', ' + suffix && m.years.startsWith(suffix + ' · '));
          assert.ok(kept, `${stored} · ${preset} · ${states} · ${yearsLine}: "${m.name}" / "${m.years}"`);
          assert.ok(m.title.startsWith(stored), m.title);
        }
});

test('§12.12 chip metrics: "chip" is measured in the DOM with tabular figures, like "years"', () => {
  // tabular figures: every digit has one advance, the same in both 14 px weights (Angka's tabular digit)
  const digits = (k) => new Set([...'0123456789'].map((d) => METRICS[k][d]));
  assert.deepEqual([...digits('chip')], [...digits('years')]);
  assert.equal(digits('chip').size, 1);
  // the widest chip in the trees: the browser draws "ke-1 · hingga 1958" 140.27 px wide (14/600, letter-spacing
  // 0.005em, padding 8 + 8, border 1 + 1; measured in dc-lite's headless shell); the kit's box (layout.mjs chipW) is
  // at least that wide (the old canvas widths made it 134, 6.3 px short)
  const t = 'ke-1 · hingga 1958';
  const box = Math.ceil([...t].reduce((a, ch) => a + (METRICS.chip[ch] ?? METRICS.chip.n), 0) + [...t].length * 0.07 + 18);
  assert.ok(box >= 140.27, `${box}`);
});

test('§12.2 step 2: "Keponakan Anda" on a compact card becomes "Keponakan" (full keeps it)', () => {
  assert.deepEqual(fitYearsLine({ name: 'Hana', years: 'Keponakan Anda', preset: 'compact' }).years, 'Keponakan');
  assert.deepEqual(fitYearsLine({ name: 'Hana', years: 'Keponakan Anda', preset: 'compact' }).steps, [2]);
  assert.equal(fitYearsLine({ name: 'Hana', years: 'Keponakan Anda', preset: 'full' }).years, 'Keponakan Anda');
  // steps in order: a suffix first goes back to the name, then " Anda" drops
  const f = fitYearsLine({ name: 'Dewi Rahman, S.Pd.', years: 'Keponakan Anda', preset: 'compact' });
  assert.deepEqual([f.name, f.years, f.steps], ['Dewi Rahman, S.Pd.', 'Keponakan', [1, 2]]);
});

test('§12.2 step 3: "wafat, tahun belum diisi" becomes "wafat"', () => {
  for (const preset of ['full', 'compact']) {
    const f = fitYearsLine({ name: 'H. Bapak Rahman', years: 'wafat, tahun belum diisi', preset });
    assert.equal(f.years, 'wafat', preset);
    assert.deepEqual(f.steps, [3]);
  }
});

test('§12.2 step 4: "tahun belum diisi" on a compact card becomes "belum diisi"; full keeps it unless an icon shows', () => {
  assert.equal(fitYearsLine({ name: 'Gilang', years: 'tahun belum diisi', preset: 'compact' }).years, 'belum diisi');
  assert.equal(fitYearsLine({ name: 'Gilang', years: 'tahun belum diisi', preset: 'full' }).years, 'tahun belum diisi');
  const slot = fitYearsLine({ name: 'Dewi Rahman', years: 'tahun belum diisi', preset: 'full', slot: true });
  assert.deepEqual([slot.years, slot.avail], ['belum diisi', 108], 'the state slot takes 20 px');
  assert.equal(fitYearsLine({ name: 'X', years: 'Belum diketahui', preset: 'full', lead: true }).avail, 108, 'a lead icon takes 20 px');
});

test('§12.2 step 5: a long string ends in "…"; title and aria keep the full text', () => {
  const long = 'S.Pd. · ' + 'Saudara sepupu dua kali Anda';
  const f = fitYearsLine({ name: 'Ni Luh Putu Ayu', years: long, preset: 'compact' });
  assert.ok(f.ellipsis && f.years.endsWith('…'), f.years);
  assert.deepEqual(f.steps.slice(-1), [5]);
  assert.ok(f.width <= f.avail, `${f.width} <= ${f.avail}`);
  assert.equal(f.full.years, long);
  // the card keeps the full text in title and aria-label
  const n = { id: 'p', name: 'Ni Luh Putu Ayu', yearsLine: 'lahir 1965 di Denpasar, Bali, Indonesia', states: ['living'] };
  const m = nodeModel(n, { preset: 'compact' });
  assert.ok(m.years.endsWith('…'));
  assert.ok(m.title.includes('lahir 1965 di Denpasar, Bali, Indonesia'), m.title);
  assert.ok(m.aria.includes('lahir 1965 di Denpasar, Bali, Indonesia'), m.aria);
  const html = renderNodeCard(n, { preset: 'compact' });
  assert.ok(html.includes('title="Ni Luh Putu Ayu · lahir 1965 di Denpasar, Bali, Indonesia"'));
});

test('the cascade on cards: colours stay those of the full form (§4.7: "wafat" from "wafat, tahun belum diisi" stays muted)', () => {
  const m = nodeModel({ id: 'b', name: 'H. Bapak Rahman', yearsLine: 'wafat, tahun belum diisi', states: ['deceased'] }, { preset: 'full' });
  assert.equal(m.years, 'wafat');
  assert.equal(m.yearsColor, PALETTE.light.muted);
  assert.ok(m.aria.startsWith('H. Bapak Rahman, sudah wafat'));
  // a pending card keeps its academic suffix (it was lost before round 3)
  const p = nodeModel({ id: 'k', name: 'Kirana, S.Pd.', states: ['pending'] }, { preset: 'compact' });
  assert.equal(p.name + ' / ' + p.years, 'Kirana, S.Pd. / Usulan');
});

test('§12.1: a reference card is a full-size card: two lines, no glyph, no slot, fill = the canvas, aria and title', () => {
  for (const [preset, w] of [['full', 184], ['compact', 148]]) {
    const n = { id: 'ref:x', ref: 'darmo', name: 'Mbah Kakung & Mbah Putri', states: ['reference', 'selected', 'claimed'] };
    const m = nodeModel(n, { preset });
    assert.deepEqual([m.w, m.h], [w, 76]);
    assert.ok(m.noGlyph && !m.slot && !m.isSel, 'no glyph, no state slot, never the selected look');
    assert.equal(m.years, 'sudah tampil');
    assert.equal(m.lead.icon, 'arrow-up-right');
    assert.equal(m.nameColor, PALETTE.light.inkSoft);
    assert.equal(m.yearsColor, PALETTE.light.muted);
    assert.equal(m.aria, 'Mbah Kakung & Mbah Putri, sudah tampil di tempat lain. Ketuk untuk menuju.');
    assert.equal(m.title, 'Mbah Kakung & Mbah Putri');
    assert.ok(m.baseStyle.includes(`background: ${PALETTE.light.canvas};`) && m.baseStyle.includes(`border: 1.5px solid ${PALETTE.light.control};`) && m.baseStyle.includes('border-radius: 10px;'));
    assert.ok(!/dashed|dotted|inset/.test(m.baseStyle), 'never dashed, no double frame');
    const html = renderNodeCard(n, { preset, canvas: '#FFFFFF' });
    assert.ok(html.startsWith('<button') && !html.includes('height: 48px'), 'no 48 px wrapper');
    assert.ok(html.includes('background: #FFFFFF;'), 'fill follows the host canvas');
    assert.ok(html.includes('data-ref="darmo"'));
    assert.ok(html.includes('-webkit-line-clamp: 2') && html.includes('>sudah tampil</span>'));
    const dark = nodeModel(n, { preset, theme: 'dark' });
    assert.ok(dark.baseStyle.includes(`background: ${PALETTE.dark.canvas};`));
  }
});

test('§12.12 live data: a tap on a reference card selects the person it stands for; the card itself never looks selected', () => {
  const sc = { preset: 'full', viewport: { w: 600, h: 200 }, camera: { k: 1, tx: 0, ty: 0 }, segments: [], nodes: [
    { id: 'gita', name: 'Gita', yearsLine: 'lahir 1996', gender: 'female', states: ['living'], x: 20, y: 40 },
    { id: 'ref:gita', ref: 'gita', name: 'Gita', states: ['reference', 'selected'], x: 300, y: 40 },
  ] };
  const d = renderSceneData(sc);
  const [real, ref] = d.nodes;
  assert.deepEqual([ref.isRef, ref.selects, ref.ref], [true, 'gita', 'gita'], '`selects`: the id a tap selects (`ref` kept, same id)');
  assert.ok(!('selects' in real) && real.isRef === false);
  assert.equal(ref.selStyle, ref.style, 'the selected style never moves to a reference card');
  assert.ok(!ref.style.includes(PALETTE.light.sel), 'no selected ring even when the scene marks it selected');
  // the live pattern (README §7): the id a tap selects survives renderVals giving every item its element `ref` callback
  const items = d.nodes.map((n) => Object.assign({}, n, { ref: () => {}, pick: n.selects || n.id }));
  assert.deepEqual(items.map((x) => x.pick), ['gita', 'gita']);
  // static markup keeps the person in data-ref and says where the tap goes
  const html = renderNodeCard(sc.nodes[1], { preset: 'full' });
  assert.ok(html.includes('data-ref="gita"') && html.includes('aria-label="Gita, sudah tampil di tempat lain. Ketuk untuk menuju."'));
});

test('§12.3: the "Anda" tab: FULL user 16 + "Anda", COMPACT the word only; neither reaches the drop into the card', () => {
  const n = { id: 'citra', name: 'Citra', states: ['living', 'redacted', 'anda'] };
  const full = renderNodeCard(n, { preset: 'full' }), compact = renderNodeCard(n, { preset: 'compact' });
  const tab = (h) => h.match(/<span style="position: absolute;[^"]*">(.*?)Anda<\/span>/)[1];
  assert.ok(tab(full).includes('<svg'), 'FULL keeps the icon');
  assert.equal(tab(compact), '', 'COMPACT: the word only');
  for (const [preset, w] of [['full', 184], ['compact', 148]]) {
    const r = andaTabRect(preset);
    assert.ok(r.x + r.w <= w / 2 - 8, `${preset}: tab ends at ${r.x + r.w}, the drop at ${w / 2}`);
  }
  assert.equal(renderSceneData({ preset: 'compact', viewport: { w: 300, h: 200 }, nodes: [{ ...n, x: 0, y: 30 }], segments: [] }).nodes[0].tabIcon, false);
});

// two families crossing: family "a" (first in engine order) has a horizontal bar, family "b" a stem through it
const crossScene = (extra = {}) => ({
  preset: 'full', viewport: { w: 400, h: 300 }, camera: { k: 1, tx: 0, ty: 0 }, groups: ['a', 'b'], nodes: [],
  segments: [
    { id: 'b:a', kind: 'descent', group: 'a', x1: 50, y1: 100, x2: 250, y2: 100 },
    { id: 'd:a1', kind: 'descent', group: 'a', x1: 50, y1: 100, x2: 50, y2: 180 },
    { id: 's:b', kind: 'descent', group: 'b', x1: 150, y1: 40, x2: 150, y2: 160 },
    { id: 'c:b', kind: 'couple', group: 'b', x1: 120, y1: 40, x2: 180, y2: 40 },
  ],
  ...extra,
});

test('§12.4: crossings between families are found; the later family carries the casing; own junctions never count', () => {
  const c = findCrossings(crossScene().segments, ['a', 'b']);
  assert.deepEqual(c.map((x) => [x.late, x.early, x.x, x.y, x.kind]), [['s:b', 'b:a', 150, 100, 'cross']]);
  // engine order decides who is drawn later
  assert.equal(findCrossings(crossScene().segments, ['b', 'a'])[0].late, 'b:a');
  // one family: no crossing (its stem meets its own bar)
  assert.deepEqual(findCrossings(crossScene().segments.map((s) => ({ ...s, group: 'x' }))), []);
  // no group at all (hand-placed scenes): no casings
  assert.deepEqual(findCrossings(crossScene().segments.map(({ group, ...s }) => s)), []);
  // a line of one family ending on another's: a touch
  const t = findCrossings([{ id: 'p', group: 'a', x1: 0, y1: 0, x2: 100, y2: 0 }, { id: 'q', group: 'b', x1: 50, y1: 0, x2: 50, y2: 60 }], ['a', 'b']);
  assert.deepEqual(t.map((x) => x.kind), ['touch']);
});

test('§12.4 static: each family drawn as one group, its casings (canvas, width + 4) right before its own strokes', () => {
  const html = renderScene(crossScene(), { theme: 'light' });
  const svgs = [...html.matchAll(/<svg aria-hidden="true"[^>]*>(.*?)<\/svg>/g)].map((m) => m[1]);
  const kinds = svgs.map((b) => (b.includes(`stroke="${PALETTE.light.canvas}" stroke-width="6"`) ? 'casing' : 'line'));
  // family a: bar, drop; family b: casing of the stem, then the stem, then the couple ("=" last in its family)
  assert.deepEqual(kinds, ['line', 'line', 'casing', 'line', 'line']);
  assert.ok(svgs[4].includes('stroke-width="5"'), 'the "=" is drawn last in its family (its canvas stroke hides the stem top)');
  // the casing colour is the host canvas (renderScene canvas option; Teduh: its dark canvas)
  assert.ok(renderScene(crossScene(), { canvas: '#FFFFFF' }).includes('stroke="#FFFFFF" stroke-width="6"'));
  assert.ok(renderScene(crossScene(), { theme: 'dark' }).includes(`stroke="${PALETTE.dark.canvas}" stroke-width="6"`));
  // no crossing: the plain order, no casing at all
  const plain = crossScene();
  plain.segments = plain.segments.map((s) => (s.id === 's:b' ? { ...s, x1: 300, x2: 300 } : s));
  assert.ok(!renderScene(plain).includes('stroke-width="6"'));
});

test('§12.4 + §11.5: the path stays whole where a later family crosses it (a path patch on top)', () => {
  const sc = crossScene();
  sc.segments[0].onPath = true; // the earlier family's bar is on the selected path
  const html = renderScene(sc);
  const svgs = [...html.matchAll(/<svg aria-hidden="true"[^>]*>(.*?)<\/svg>/g)].map((m) => m[1]);
  // the last two: the patch's casing (path width 3 + 4) and the patch in the path colour, after every family
  assert.ok(svgs.at(-2).includes('stroke-width="7"') && svgs.at(-2).includes(PALETTE.light.canvas));
  assert.ok(svgs.at(-1).includes(`stroke="${PALETTE.light.path}" stroke-width="3"`));
  // the later line on the path too: no patch
  sc.segments[2].onPath = true;
  assert.equal([...renderScene(sc).matchAll(/<svg /g)].length, 5);
});

test('§12.4 live data: casings keyed "casing:<key>" in the line box, canvas colour, width + 4 off and on the path', () => {
  const d = renderSceneData(crossScene(), { theme: 'light' });
  const keys = d.lines.map((l) => l.key);
  assert.deepEqual(keys.slice(0, 5), ['b:a', 'd:a1', 'casing:s:b', 's:b', 'c:b']);
  const cas = d.lines.find((l) => l.key === 'casing:s:b'), stem = d.lines.find((l) => l.key === 's:b');
  assert.deepEqual([cas.left, cas.top, cas.w, cas.h], [stem.left, stem.top, stem.w, stem.h], 'same box: FLIP moves both alike');
  assert.deepEqual([cas.c1, cas.w1, cas.pc1, cas.pw1, cas.onPath, cas.of], [PALETTE.light.canvas, 6, PALETTE.light.canvas, 7, false, 's:b']);
  assert.deepEqual(d.cased, ['s:b']);
  // the possible path patch is there and invisible until the selection lists its keys
  const patch = d.lines.filter((l) => l.patch);
  assert.deepEqual(patch.map((l) => [l.key, l.c1]), [['casing:patch:b:a@s:b', 'transparent'], ['patch:b:a@s:b', 'transparent']]);
  assert.equal(patch[1].pc1, PALETTE.light.path);
});
