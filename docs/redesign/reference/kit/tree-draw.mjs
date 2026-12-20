// kit/tree-draw.mjs: turn a positioned tree scene into inline-styled canvas markup (or plain data).
// Every value is a literal from DECISIONS §3.3, §3.5, §4.5, §8.2-8.8 (light and Teduh dark).
// No layout engine: positions come in the scene (TREE-STYLE.md documents the scene format).
//
//   import { renderScene, renderNodeCard, renderSceneData } from '<kit>/tree-draw.mjs';
//   renderScene(scene, { theme: 'light' | 'dark' })   -> HTML string (static boards; literal markup)
//   renderNodeCard(node, { theme, preset, position })  -> HTML string for one card
//   renderSceneData(scene, { theme })                  -> { host, world, lines[], nodes[], chips[], pills[], rail, bars[], labels[] }
//                                                         plain data for <sc-for> in interactive boards
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICON_NODES } from './icons.mjs';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const GLYPHS = JSON.parse(fs.readFileSync(path.join(KIT, 'glyphs.json'), 'utf8'));
// Per-character advance widths of the kit's UI stack (Angka digits + Atkinson Hyperlegible Next), measured in the
// headless shell by tools/measure-text.py: "years" = 14/500 and "chip" = 14/600 in the DOM with tabular figures
// (DECISIONS §12.2, §12.12), "name" = 16/700 (canvas); no letter-spacing in any of them.
export const METRICS = JSON.parse(fs.readFileSync(path.join(KIT, 'textmetrics.json'), 'utf8'));

// ------------------------------------------------------------------ palettes (literal tokens)
export const PALETTE = {
  light: {
    canvas: '#EDF1E7', surface: '#FCFDF9', surface2: '#E3E8DC', deceasedFill: '#E3E8DC', border: '#D3D9CC',
    control: '#717A6E', line: '#56635A', frame: '#6A7367', ink: '#14201A', inkSoft: '#34433A', muted: '#535E56',
    accent: '#175A3E', onAccent: '#FFFFFF', tint: '#DCEDE1', link: '#17664A', focus: '#17664A', path: '#175A3E',
    sel: '#175A3E', pending: '#8A5200', pendingTint: '#FCEFD8', pendingEdge: '#A86800', success: '#3B6420',
    successTint: '#E6EFDA', successEdge: '#5F7F43',
    gender: { male: ['#DCE9EA', '#2C5B62'], female: ['#F6E4DC', '#8A4330'], empty: ['#E8EAE3', '#535E56'] },
  },
  dark: {
    canvas: '#0F1511', surface: '#162019', surface2: '#1E2A22', deceasedFill: '#1E2A22', border: '#2B372E',
    control: '#7B887D', line: '#8C998F', frame: '#86938A', ink: '#ECF1EC', inkSoft: '#C5CFC6', muted: '#9DA99F',
    accent: '#2B8457', onAccent: '#FFFFFF', tint: '#1B3324', link: '#7FD0A0', focus: '#7FD0A0', path: '#62C281',
    sel: '#62C281', pending: '#F2BE68', pendingTint: '#36290F', pendingEdge: '#D99A30', success: '#AFCB8E',
    successTint: '#22301A', successEdge: '#86A566',
    gender: { male: ['#1E3337', '#A6D3DA'], female: ['#3A2620', '#F0B9A4'], empty: ['#242B26', '#B4BDB5'] },
  },
};
export const GEOMETRY = {
  full: { nodeW: 184, nodeH: 76, coupleGap: 40, blockGap: 34, familyGap: 64, rowGap: 80, laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8, padX: 12, padY: 9 },
  compact: { nodeW: 148, nodeH: 76, coupleGap: 32, blockGap: 20, familyGap: 40, rowGap: 72, laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8, padX: 10, padY: 9 },
};
export const SANS = "'Angka', 'Atkinson Hyperlegible Next', system-ui, 'Segoe UI', Roboto, Arial, sans-serif";
export const SERIF = "'Angka', 'Literata', Georgia, 'Times New Roman', serif";
const SUFFIX_RE = /,\s*((?:[SMD]\.|Dr\.|Ir\.|Lc\.|A\.Md\.|Ph\.D\.)[\w.,\s]*)$/;

// ------------------------------------------------------------------ helpers
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const px = (n) => (Math.round(n * 100) / 100) + 'px';
const r2 = (n) => Math.round(n * 100) / 100;
const css = (pairs) => pairs.filter((p) => p && p[1] !== undefined && p[1] !== null && p[1] !== false).map(([k, v]) => k + ': ' + v).join('; ') + ';';

/** One lucide icon as a single path "d" (circle, line, polyline, polygon, rect, ellipse converted). */
export function iconD(name) {
  const nodes = ICON_NODES[name];
  if (!nodes) throw new Error('kit icon not found: ' + name);
  const n = (v) => Number(v);
  return nodes.map(([tag, a]) => {
    if (tag === 'path') return a.d;
    if (tag === 'circle') { const cx = n(a.cx), cy = n(a.cy), r = n(a.r); return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }
    if (tag === 'ellipse') { const cx = n(a.cx), cy = n(a.cy), rx = n(a.rx), ry = n(a.ry); return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`; }
    if (tag === 'line') return `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`;
    if (tag === 'polyline' || tag === 'polygon') { const p = a.points.trim().split(/[\s,]+/); let d = ''; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + p[i] + ' ' + p[i + 1]; return d + (tag === 'polygon' ? 'Z' : ''); }
    if (tag === 'rect') {
      const x = n(a.x || 0), y = n(a.y || 0), w = n(a.width), h = n(a.height), rx = n(a.rx || a.ry || 0);
      if (!rx) return `M${x} ${y}h${w}v${h}h${-w}Z`;
      return `M${x + rx} ${y}h${w - 2 * rx}a${rx} ${rx} 0 0 1 ${rx} ${rx}v${h - 2 * rx}a${rx} ${rx} 0 0 1 ${-rx} ${rx}h${-(w - 2 * rx)}a${rx} ${rx} 0 0 1 ${-rx} ${-rx}v${-(h - 2 * rx)}a${rx} ${rx} 0 0 1 ${rx} ${-rx}Z`;
    }
    throw new Error('icon element ' + tag);
  }).join('');
}
function iconSvg(name, size, color, extra = '') {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="display: block; flex: none;${extra ? ' ' + extra : ''}"><path d="${iconD(name)}"></path></svg>`;
}
function genderKey(g) { return g === 'male' || g === 'm' ? 'male' : g === 'female' || g === 'f' ? 'female' : 'empty'; }
function glyphSvg(g, size, theme) {
  const k = { male: 'm', female: 'f', empty: 'x' }[genderKey(g)];
  return GLYPHS.gender[theme][size][k];
}

// ------------------------------------------------------------------ years line fit (DECISIONS §12.2)
const has = (node, s) => (node.states || []).includes(s);
/** The years line's letter-spacing: 0.01em at 14 px (Chrome adds it after every character, the last one too). */
export const YEARS_LETTER_SPACING = 0.14;
/** Text column of a card's name and years line (DECISIONS §8.2): FULL 128 px, COMPACT 96 px. */
export const TEXT_COLUMN = { full: 128, compact: 96 };
/** An icon in the years line (state slot or lead icon) takes 16 px + a 4 px gap. */
export const YEARS_ICON = 20;

/** Width in px of a string set in the years-line style: 14 px, weight 500 (textmetrics "years") or 600
 * ("chip", e.g. "Usulan"), letter-spacing 0.01em included. Pure: metrics default to kit/textmetrics.json. */
export function yearsTextWidth(s, { weight = 500, metrics = METRICS } = {}) {
  const t = metrics[weight >= 600 ? 'chip' : 'years'];
  let w = 0;
  for (const ch of String(s)) w += (t[ch] ?? t.n) + YEARS_LETTER_SPACING;
  return Math.round(w * 100) / 100;
}

/**
 * DECISIONS §12.2: a card's years line is one line that always fits its text column (FULL 128, COMPACT 96; less 20
 * when the state slot shows an icon, less 20 when a lead icon shows). Builds the full form (an academic suffix after
 * ", " moves to the start of the years line, §4.8), then, while the line does not fit, applies in this order:
 *   1. the moved academic suffix goes back to the end of the name (which keeps its 2-line clamp; when the name then
 *      needs a third line, the clamp ends it in "…": compact "Dewi" / "Rahman,…", §12.12; nothing is dropped);
 *   2. a relation word drops " Anda" ("Keponakan Anda" -> "Keponakan");
 *   3. "wafat, tahun belum diisi" -> "wafat";
 *   4. "tahun belum diisi" -> "belum diisi";
 *   5. the text is cut and ends in "…" (the full text stays in `title` and `aria-label`).
 * Pure function. In: { name (as stored), years (the card string of §4.7, or the word that replaces it: "Masih hidup",
 * "Keponakan Anda", "Usulan", …), preset | column, slot, lead, keepName, weight, metrics }.
 * Out: { name, years, steps: [applied step numbers], step (the last), ellipsis, avail, width, full: { name, years } }.
 */
export function fitYearsLine({ name = '', years = '', preset = 'full', column, slot = false, lead = false, keepName = false, weight = 500, metrics = METRICS } = {}) {
  const avail = (column ?? TEXT_COLUMN[preset] ?? TEXT_COLUMN.full) - (slot ? YEARS_ICON : 0) - (lead ? YEARS_ICON : 0);
  const width = (s) => yearsTextWidth(s, { weight, metrics });
  const fits = (s) => width(s) <= avail + 0.01;
  const sm = keepName ? null : String(name).match(SUFFIX_RE);
  let outName = name, out = years;
  if (sm) { outName = name.slice(0, sm.index); out = sm[1].trim() + (years ? ' · ' + years : ''); }
  const steps = [];
  if (!fits(out) && sm) { outName = name; out = years; steps.push(1); }
  if (!fits(out) && / Anda$/.test(out)) { out = out.replace(/ Anda$/, ''); steps.push(2); }
  if (!fits(out) && out === 'wafat, tahun belum diisi') { out = 'wafat'; steps.push(3); }
  if (!fits(out) && out === 'tahun belum diisi') { out = 'belum diisi'; steps.push(4); }
  let ellipsis = false;
  if (!fits(out)) {
    const chars = [...out];
    let n = chars.length, cut = '';
    for (; n > 0; n--) { cut = chars.slice(0, n).join('').replace(/[\s·,]+$/, ''); if (fits(cut + '…')) break; }
    out = (n > 0 ? cut : '') + '…';
    ellipsis = true;
    steps.push(5);
  }
  return { name: outName, years: out, steps, step: steps.length ? steps[steps.length - 1] : 0, ellipsis, avail, width: width(out), full: { name, years } };
}

// ------------------------------------------------------------------ node model
/** Everything a card needs, as literal style strings and content. Shared by the HTML and data writers.
 * opts: theme, preset, canvas (the host's canvas colour: a reference card's fill). */
export function nodeModel(node, opts = {}) {
  const theme = opts.theme || 'light';
  const P = PALETTE[theme];
  const canvas = opts.canvas || P.canvas;
  const preset = node.preset || opts.preset || 'full';
  const G = GEOMETRY[preset];
  const isRef = has(node, 'reference');
  const isPh = has(node, 'placeholder');
  const isPend = !isRef && has(node, 'pending');
  const isDec = !isRef && has(node, 'deceased');
  const isSel = !isRef && has(node, 'selected'); // the selection never moves to a reference card (§12.1)
  const isArch = !isRef && has(node, 'archived');
  const w = node.w || G.nodeW;
  const h = node.h || G.nodeH; // §12.1: a reference card is a full-size card too

  // the card's years words before the fit cascade (DECISIONS §4.7, §8.2)
  const fullName = node.fullName || node.name || '';
  let base = node.yearsLine || '';
  let yearsColor = P.inkSoft, yearsWeight = 500, nameColor = P.ink;
  if (has(node, 'redacted')) { base = node.kinWord || 'Masih hidup'; if (!node.kinWord) yearsColor = P.muted; }
  if (/belum diisi/.test(base)) yearsColor = P.muted;
  if (isArch) base = 'Diarsipkan';
  let lead = null; // icon before the years text
  if (isPend) { lead = { icon: 'clock', color: P.pending }; base = 'Usulan'; yearsColor = P.pending; yearsWeight = 600; }
  if (!isRef && has(node, 'placeholderPerson')) { lead = { icon: 'circle-help', color: P.muted }; base = 'Belum diketahui'; yearsColor = P.muted; }
  // state slot: one 16 px icon at the right end of the years line (never on a reference card)
  let slot = null;
  if (isRef || isPh) slot = null;
  else if (has(node, 'pendingEdit')) slot = { icon: 'clock', color: P.pending, sr: 'usulan perubahan menunggu' };
  else if (has(node, 'centred')) slot = { icon: 'locate-fixed', color: P.inkSoft, sr: 'pusat tampilan' };
  else if (has(node, 'claimed')) slot = { icon: 'user-check', color: P.link, sr: 'Akun keluarga terhubung' };
  else if (isArch) slot = { icon: 'archive', color: P.inkSoft, sr: 'diarsipkan' };

  // name and years line: the fit cascade (§12.2); a reference card: the name, then arrow-up-right + "sudah tampil" (§12.1)
  let name = node.name || '', years = base, fit = null;
  if (isRef) { years = 'sudah tampil'; lead = { icon: 'arrow-up-right', color: P.muted }; yearsColor = P.muted; nameColor = P.inkSoft; }
  else if (!isPh) {
    fit = fitYearsLine({ name, years: base, column: w - 2 * G.padX - 32, slot: !!slot, lead: !!lead, keepName: !!node.keepName, weight: yearsWeight });
    name = fit.name; years = fit.years;
  }

  // frame
  let bw = 1.5, bstyle = 'solid', bcolor = P.control, bg = P.surface, shadow = [];
  if (isRef) bg = canvas; // an outline on the canvas colour beside the real cards (§12.1)
  if (isArch) bg = P.surface2;
  if (isDec) { bg = P.deceasedFill; bcolor = P.frame; shadow.push(`inset 0 0 0 2px ${P.deceasedFill}`, `inset 0 0 0 3px ${P.frame}`); }
  if (isPend) { bw = 2; bstyle = 'dashed'; bcolor = P.pendingEdge; bg = P.pendingTint; }
  if (isPh) { bstyle = 'dashed'; bg = 'transparent'; }
  if (has(node, 'hover') && !isSel) bcolor = P.inkSoft;
  if (isSel) {
    if (!isDec && !isPend) bg = P.tint;
    if (!isPend) bcolor = P.sel;
    shadow.unshift(`0 0 0 1.5px ${P.sel}`);
  }
  const padY = r2(G.padY - bw), padX = r2(G.padX - bw);
  // aria and title: always the full words (§4.8, §12.2 step 5)
  let aria = fullName;
  if (isPh) aria = node.name;
  else if (isRef) aria = (node.name || '') + ', sudah tampil di tempat lain. Ketuk untuk menuju.';
  else if (isDec) aria = fullName + ', sudah wafat' + (node.yearsLine && !/belum diisi/.test(node.yearsLine) ? ', ' + node.yearsLine : '');
  else if (isPend) aria = fullName + ', usulan, menunggu persetujuan';
  else if (has(node, 'redacted')) aria = fullName + ', ' + (node.kinWord || 'masih hidup');
  else if (!isRef && has(node, 'placeholderPerson')) aria = fullName + ', belum diketahui';
  else if (node.yearsLine) aria = fullName + ', ' + node.yearsLine;
  if (slot) aria += ', ' + slot.sr;
  if (has(node, 'anda')) aria = 'Anda: ' + aria;
  const title = fit && fit.ellipsis ? fullName + ' · ' + fit.full.years : (isPh ? node.name : fullName);
  // the "Anda" tab (§12.3): FULL user 16 + "Anda"; COMPACT the word only, so it never covers the drop into the card
  const tabIcon = preset !== 'compact';

  const base2 = [
    ['box-sizing', 'border-box'], ['width', px(w)], ['height', px(h)], ['margin', '0'],
    ['padding', isPh ? `0 ${px(padX)}` : `${px(padY)} ${px(padX)}`],
    ['display', 'flex'], ['gap', isPh ? '4px' : '8px'],
    ['align-items', isPh ? 'center' : 'flex-start'], ['justify-content', isPh ? 'center' : 'flex-start'],
    ['text-align', 'left'], ['background', bg], ['border', `${bw}px ${bstyle} ${bcolor}`], ['border-radius', '10px'],
    ['box-shadow', shadow.length ? shadow.join(', ') : null], ['color', P.ink], ['font-family', SANS],
    ['outline', has(node, 'focused') ? `3px solid ${P.focus}` : null], ['outline-offset', has(node, 'focused') ? '3px' : null],
    ['transform', has(node, 'pressed') ? 'scale(0.98)' : null], ['cursor', 'pointer'],
  ];
  return {
    id: node.id, theme, preset, w, h, isRef, isPh, isPend, isDec, isSel, P, G,
    name, fullName, years, yearsColor, yearsWeight, nameColor, lead, slot, aria, title, bw, fit,
    gender: genderKey(node.gender), noGlyph: isRef || isPh,
    anda: has(node, 'anda'), tabIcon, placeholderLabel: isPh ? node.name : null,
    baseStyle: css(base2),
    // selected variant (interactive boards switch to it from state)
    nameStyle: css([['display', '-webkit-box'], ['-webkit-line-clamp', '2'], ['-webkit-box-orient', 'vertical'], ['overflow', 'hidden'],
      ['overflow-wrap', 'anywhere'], ['font-size', '16px'], ['line-height', '20px'], ['font-weight', '700'], ['color', nameColor]]),
    yearsStyle: css([['display', 'flex'], ['align-items', 'center'], ['gap', '4px'], ['min-width', '0'], ['font-size', '14px'], ['line-height', '18px'],
      ['font-weight', String(yearsWeight)], ['letter-spacing', '0.01em'], ['color', yearsColor], ['font-variant-numeric', 'lining-nums tabular-nums'], ['white-space', 'nowrap']]),
    yearsTextStyle: 'overflow: hidden; text-overflow: ellipsis; min-width: 0;',
    textColStyle: 'display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto;',
    tabStyle: css([['position', 'absolute'], ['left', px(12 - bw)], ['top', px(-24 - bw)], ['height', '24px'], ['box-sizing', 'border-box'],
      ['display', 'inline-flex'], ['align-items', 'center'], ['gap', '4px'], ['padding', '0 8px'], ['background', P.accent], ['color', P.onAccent],
      ['border-radius', '6px 6px 0 0'], ['font-size', '14px'], ['line-height', '18px'], ['font-weight', '700'], ['white-space', 'nowrap']]),
    phTextStyle: css([['font-size', '14px'], ['line-height', '18px'], ['font-weight', '400'], ['color', P.muted], ['white-space', 'nowrap']]),
  };
}

/** The "Anda" tab's rectangle relative to its card's top-left (§8.2, §12.3): left 12, 24 tall above the top edge;
 * FULL user 16 + "Anda", COMPACT the word only. Width from the metrics (14/700 is measured as 14/600 + 2 %). */
export function andaTabRect(preset = 'full') {
  const word = (yearsTextWidth('Anda', { weight: 600 }) - 4 * YEARS_LETTER_SPACING) * 1.02; // no letter-spacing on the tab
  const w = Math.ceil(8 + (preset === 'compact' ? 0 : 16 + 4) + word + 8);
  return { x: 12, y: -24, w, h: 24 };
}

function nodeInner(m) {
  const P = m.P, out = [];
  if (m.anda) out.push(`<span style="${m.tabStyle}">${m.tabIcon ? iconSvg('user', 16, P.onAccent) : ''}Anda</span>`);
  if (m.isPh) {
    out.push(iconSvg('plus', 16, P.muted), `<span style="${m.phTextStyle}">${esc(m.placeholderLabel)}</span>`);
    return out.join('');
  }
  if (!m.noGlyph) out.push(glyphSvg(m.gender, 24, m.theme));
  const yrs = [];
  if (m.lead) yrs.push(iconSvg(m.lead.icon, 16, m.lead.color));
  yrs.push(`<span style="${m.yearsTextStyle}">${esc(m.years)}</span>`);
  if (m.slot) yrs.push(iconSvg(m.slot.icon, 16, m.slot.color, 'margin-left: auto;'));
  out.push(`<span style="${m.textColStyle}"><span style="${m.nameStyle}">${esc(m.name)}</span><span style="${m.yearsStyle}">${yrs.join('')}</span></span>`);
  return out.join('');
}

/**
 * One tree card as a real <button>. opts: theme, preset, canvas, position ('absolute' with node.x/y | 'relative'),
 * offset {x, y} added to node.x/y, extraClass (default "k-node" or "k-node-d" for dark), attrs (string).
 * A reference card is a card of the normal size (DECISIONS §12.1): its own button, no wrapper.
 */
export function renderNodeCard(node, opts = {}) {
  const m = nodeModel(node, opts);
  const pos = opts.position || 'absolute';
  const ox = (opts.offset && opts.offset.x) || 0, oy = (opts.offset && opts.offset.y) || 0;
  const cls = opts.extraClass !== undefined ? opts.extraClass : (m.theme === 'dark' ? 'k-node-d' : 'k-node');
  const place = pos === 'absolute' ? `position: absolute; left: ${px((node.x || 0) + ox)}; top: ${px((node.y || 0) + oy)}; ` : 'position: relative; ';
  const attrs = `type="button" data-node="${esc(node.id || '')}"${m.isRef && node.ref ? ` data-ref="${esc(node.ref)}"` : ''} aria-label="${esc(m.aria)}" title="${esc(m.title)}"${cls ? ` class="${cls}"` : ''}${opts.attrs ? ' ' + opts.attrs : ''}`;
  return `<button ${attrs} style="${place}${m.baseStyle}">${nodeInner(m)}</button>`;
}

// ------------------------------------------------------------------ line model
const LINE_KINDS = ['descent', 'couple', 'coupleDivorced', 'coupleCoparent', 'adoptedDrop', 'raisedDrop', 'twinFork', 'pending', 'placeholderLink', 'path'];

function strokeOf(seg, P) {
  const onPath = seg.kind === 'path' || seg.onPath;
  switch (seg.kind) {
    case 'couple': case 'coupleDivorced':
      return { double: true, color: onPath ? P.path : P.line, sw: 5, cap: 'butt' };
    case 'pending': return { color: P.pendingEdge, sw: 2, dash: '6 4', cap: 'butt' };
    case 'placeholderLink': return { color: P.control, sw: 1.5, dash: '4 4', cap: 'butt' };
    case 'raisedDrop': return { color: onPath ? P.path : P.line, sw: 2.5, dash: '0 6', cap: 'round' };
    default: return { color: onPath ? P.path : P.line, sw: onPath ? 3 : 2, cap: 'square' };
  }
}

/** Screen-space geometry and paths for one segment. cam = {k, tx, ty}. */
export function segModel(seg, opts = {}) {
  const theme = opts.theme || 'light';
  const P = PALETTE[theme];
  const canvas = opts.canvas || P.canvas;
  const cam = opts.camera || { k: 1, tx: 0, ty: 0 };
  if (!LINE_KINDS.includes(seg.kind)) throw new Error('unknown segment kind ' + seg.kind);
  const S = (x, y) => [x * cam.k + cam.tx, y * cam.k + cam.ty];
  const st = strokeOf(seg, P);
  const paths = [];
  let left, top, w, h, origin = null, grow = null;

  if (seg.points) {
    // polyline (brackets, rounded outer drops): one svg, mitred or rounded corners
    const pts = seg.points.map(([x, y]) => S(x, y));
    const padd = Math.max(4, st.sw / 2 + (seg.kind === 'adoptedDrop' ? 7 : 1));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    left = Math.min(...xs) - padd; top = Math.min(...ys) - padd;
    w = Math.max(...xs) - Math.min(...xs) + 2 * padd; h = Math.max(...ys) - Math.min(...ys) + 2 * padd;
    const L = pts.map(([x, y]) => [r2(x - left), r2(y - top)]);
    const rad = seg.r || 0;
    let d = `M${L[0][0]} ${L[0][1]}`;
    for (let i = 1; i < L.length; i++) {
      const [x, y] = L[i];
      if (rad && i < L.length - 1) {
        const [px0, py0] = L[i - 1], [nx, ny] = L[i + 1];
        const dx1 = Math.sign(x - px0), dy1 = Math.sign(y - py0), dx2 = Math.sign(nx - x), dy2 = Math.sign(ny - y);
        d += `L${r2(x - dx1 * rad)} ${r2(y - dy1 * rad)}Q${x} ${y} ${r2(x + dx2 * rad)} ${r2(y + dy2 * rad)}`;
      } else d += `L${x} ${y}`;
    }
    const cap = st.cap === 'square' ? 'butt' : st.cap;
    paths.push({ d, stroke: st.color, sw: st.sw, dash: st.dash || null, cap, join: rad ? 'round' : 'miter', fill: 'none' });
    if (st.double) paths.push({ d, stroke: canvas, sw: 2, dash: null, cap: 'butt', join: 'miter', fill: 'none' });
  } else {
    const [x1, y1] = S(seg.x1, seg.y1), [x2, y2] = S(seg.x2, seg.y2);
    const horiz = Math.abs(y1 - y2) < 0.01, vert = Math.abs(x1 - x2) < 0.01;
    const ext = st.cap === 'square' ? st.sw / 2 : 0; // square caps fill the corners where a bar meets a drop
    if (horiz) {
      const a = Math.min(x1, x2), b = Math.max(x1, x2), len = b - a;
      const T = 8;
      left = a - ext; top = y1 - T / 2; w = len + 2 * ext; h = T;
      let d = `M0 ${T / 2}H${r2(len + 2 * ext)}`;
      if (seg.kind === 'coupleDivorced') {
        // 10 px gap starting 4 px from the stem toward the ex-spouse; two 45° ticks (1.5 px, 8 px long, 4 px apart)
        const stem = (seg.stemX !== undefined ? seg.stemX * cam.k + cam.tx : (a + b) / 2) - a;
        const g0 = seg.exSide === 'right' ? stem + 4 : stem - 14, g1 = g0 + 10;
        d = `M0 4H${r2(g0)}M${r2(g1)} 4H${r2(len)}`;
        paths.push({ d, stroke: st.color, sw: 5, cap: 'butt', fill: 'none' });
        paths.push({ d, stroke: canvas, sw: 2, cap: 'butt', fill: 'none' });
        const gc = g0 + 5, o = 2.83;
        const t = `M${r2(gc - 2 - o)} ${r2(4 + o)}L${r2(gc - 2 + o)} ${r2(4 - o)}M${r2(gc + 2 - o)} ${r2(4 + o)}L${r2(gc + 2 + o)} ${r2(4 - o)}`;
        paths.push({ d: t, stroke: P.line, sw: 1.5, cap: 'round', fill: 'none', tick: true });
      } else {
        paths.push({ d, stroke: st.color, sw: st.sw, dash: st.dash || null, cap: st.cap === 'square' ? 'butt' : st.cap, fill: 'none' });
        if (st.double) paths.push({ d, stroke: canvas, sw: 2, cap: 'butt', fill: 'none' });
      }
      grow = 'x';
      const ox = seg.growFrom !== undefined ? seg.growFrom * cam.k + cam.tx - left : w / 2;
      origin = `${r2(ox)}px 50%`;
    } else if (vert) {
      const a = Math.min(y1, y2), b = Math.max(y1, y2), len = b - a;
      const T = seg.kind === 'adoptedDrop' ? 16 : 8;
      left = x1 - T / 2; top = a - ext; w = T; h = len + 2 * ext;
      const d = `M${T / 2} 0V${r2(len + 2 * ext)}`;
      paths.push({ d, stroke: st.color, sw: st.sw, dash: st.dash || null, cap: st.cap === 'square' ? 'butt' : st.cap, fill: 'none' });
      if (st.double) paths.push({ d, stroke: canvas, sw: 2, cap: 'butt', fill: 'none' });
      if (seg.kind === 'adoptedDrop' && seg.ring !== false) {
        // open ring r 5 (2 px line colour, canvas fill) centred on the drop 6 px below the bar (y1 = the bar)
        const cy = r2(ext + 6 * cam.k);
        paths.push({ d: `M${T / 2 - 5} ${cy}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0`, stroke: st.color, sw: 2, cap: 'butt', fill: canvas });
      }
      grow = 'y'; origin = '50% 0';
    } else {
      // diagonal (twin fork): its own bounding box
      const pad = 4;
      left = Math.min(x1, x2) - pad; top = Math.min(y1, y2) - pad;
      w = Math.abs(x2 - x1) + 2 * pad; h = Math.abs(y2 - y1) + 2 * pad;
      paths.push({ d: `M${r2(x1 - left)} ${r2(y1 - top)}L${r2(x2 - left)} ${r2(y2 - top)}`, stroke: st.color, sw: st.sw, cap: 'round', fill: 'none' });
      grow = null;
    }
  }
  return {
    key: seg.id || `${seg.kind}:${r2(left)},${r2(top)},${r2(w)},${r2(h)}`,
    kind: seg.kind, onPath: !!(seg.kind === 'path' || seg.onPath), group: seg.group || null,
    left: r2(left), top: r2(top), w: r2(w), h: r2(h), paths, origin, grow,
    label: seg.label || null,
  };
}

/**
 * The casing of a line (DECISIONS §12.4): its own path(s) in the host's canvas colour, stroke width + 4 (2 px on each
 * side), solid, drawn right before its family's strokes so a line of an earlier family that it crosses is cut on both
 * sides of it. Same box as the line (FLIP moves both alike); `width` overrides the stroke (a line on the path: 3 + 4).
 */
export function casingModel(m, canvas, width) {
  const main = m.paths.filter((p) => p.stroke !== canvas && !p.tick);
  const paths = main.slice(0, 1).map((p) => ({ d: p.d, stroke: canvas, sw: width ?? p.sw + 4, dash: null, cap: p.cap === 'round' ? 'round' : p.cap === 'square' ? 'square' : 'butt', join: p.join || null, fill: 'none' }));
  return { ...m, key: 'casing:' + m.key, kind: 'casing', of: m.key, onPath: false, paths, label: null };
}

/** The straight pieces of a segment, in world px: [x1, y1, x2, y2] each. */
export function segmentPieces(s) {
  if (s.points) { const out = []; for (let i = 1; i < s.points.length; i++) out.push([...s.points[i - 1], ...s.points[i]]); return out; }
  return [[s.x1, s.y1, s.x2, s.y2]];
}
/** Where two pieces meet: a crossing (inside both) or a touch (an end of one inside the other); null otherwise.
 * End-to-end contact and parallel pieces are not counted. tol: px. */
function meet(p, q, tol = 0.75) {
  const [x1, y1, x2, y2] = p, [x3, y3, x4, y4] = q;
  const Lp = Math.hypot(x2 - x1, y2 - y1), Lq = Math.hypot(x4 - x3, y4 - y3);
  if (Lp < 0.01 || Lq < 0.01) return null;
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < 1e-9 * Lp * Lq) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  const tp = tol / Lp, tq = tol / Lq;
  if (t < -tp || t > 1 + tp || u < -tq || u > 1 + tq) return null;
  const endP = t < tp || t > 1 - tp, endQ = u < tq || u > 1 - tq;
  if (endP && endQ) return null;
  return { x: r2(x1 + t * (x2 - x1)), y: r2(y1 + t * (y2 - y1)), kind: endP || endQ ? 'touch' : 'cross' };
}
/**
 * Lines of two different families that cross (or one ends on the other), DECISIONS §12.4. A segment's family is its
 * `group` (no group: one family for all, so hand-placed scenes never get casings); families are drawn in `groups`
 * order (the engine's order; default: first appearance in `segments`). Returns
 * [{ early, late, x, y, kind }]: `late` is the line of the family drawn later, which carries the casing.
 */
export function findCrossings(segments, groups) {
  const order = new Map((groups || []).map((g, i) => [g, i]));
  for (const s of segments) { const g = s.group ?? ''; if (!order.has(g)) order.set(g, order.size); }
  const items = segments.map((s, i) => {
    const pieces = segmentPieces(s);
    const xs = pieces.flatMap((p) => [p[0], p[2]]), ys = pieces.flatMap((p) => [p[1], p[3]]);
    return { s, i, g: s.group ?? '', pieces, box: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1] };
  });
  // a coarse grid on the boxes keeps big trees fast
  const C = 256, cells = new Map();
  for (const it of items) for (let cx = Math.floor(it.box[0] / C); cx <= Math.floor(it.box[2] / C); cx++) for (let cy = Math.floor(it.box[1] / C); cy <= Math.floor(it.box[3] / C); cy++) {
    const k = cx + ',' + cy; (cells.get(k) ?? cells.set(k, []).get(k)).push(it);
  }
  const seen = new Set(), out = [];
  for (const list of cells.values()) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
    const A = list[a], B = list[b];
    if (A.g === B.g) continue;
    const pk = A.i < B.i ? A.i + ':' + B.i : B.i + ':' + A.i;
    if (seen.has(pk)) continue;
    seen.add(pk);
    if (A.box[0] > B.box[2] || B.box[0] > A.box[2] || A.box[1] > B.box[3] || B.box[1] > A.box[3]) continue;
    for (const p of A.pieces) for (const q of B.pieces) {
      const hit = meet(p, q);
      if (!hit) continue;
      const [early, late] = order.get(A.g) < order.get(B.g) || (order.get(A.g) === order.get(B.g) && A.i < B.i) ? [A, B] : [B, A];
      out.push({ early: early.s.id, late: late.s.id, earlyGroup: early.g, lateGroup: late.g, x: hit.x, y: hit.y, kind: hit.kind });
    }
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

function segSvg(m) {
  const a11y = m.label ? `role="img" aria-label="${esc(m.label)}"` : 'aria-hidden="true"';
  const body = m.paths.map((p) => `<path d="${p.d}" fill="${p.fill || 'none'}" stroke="${p.stroke}" stroke-width="${p.sw}"${p.dash ? ` stroke-dasharray="${p.dash}"` : ''} stroke-linecap="${p.cap || 'butt'}"${p.join ? ` stroke-linejoin="${p.join}"` : ''}></path>`).join('');
  return `<svg ${a11y} width="${m.w}" height="${m.h}" viewBox="0 0 ${m.w} ${m.h}" style="position: absolute; left: ${px(m.left)}; top: ${px(m.top)}; width: ${px(m.w)}; height: ${px(m.h)}; overflow: visible;">${body}</svg>`;
}

// ------------------------------------------------------------------ chips, pills, rail, overview
function chipModel(c, P) {
  const kind = c.kind || 'line';
  const fill = kind === 'pending' ? P.pendingTint : kind === 'success' ? P.successTint : P.surface;
  const edge = kind === 'pending' ? P.pendingEdge : kind === 'success' ? P.successEdge : P.border;
  const ink = kind === 'pending' ? P.pending : kind === 'success' ? P.success : P.inkSoft;
  const icon = kind === 'pending' ? 'clock' : kind === 'success' ? 'check' : null;
  const centre = c.anchor !== 'left';
  return {
    key: c.id || `chip:${c.x},${c.y}`, text: c.text, icon, iconColor: ink,
    style: css([['position', 'absolute'], ['left', px(c.x)], ['top', px(c.y)], ['transform', centre ? 'translateX(-50%)' : null],
      ['box-sizing', 'border-box'], ['height', '24px'], ['display', 'inline-flex'], ['align-items', 'center'], ['gap', '4px'], ['padding', '0 8px'],
      ['border-radius', '6px'], ['background', fill], ['border', `1px solid ${edge}`], ['color', ink], ['font-family', SANS],
      ['font-size', '14px'], ['line-height', '18px'], ['font-weight', '600'], ['letter-spacing', '0.005em'], ['white-space', 'nowrap'],
      ['font-variant-numeric', 'lining-nums tabular-nums']]),
  };
}
function chipHtml(m) {
  return `<div style="${m.style}">${m.icon ? iconSvg(m.icon, 16, m.iconColor) : ''}${esc(m.text)}</div>`;
}
function pillModel(p, P, theme) {
  return {
    key: p.id || `pill:${p.x},${p.y}`, text: p.text, label: p.label || `${p.text}, buka`,
    cls: theme === 'dark' ? 'k-pill-d' : 'k-pill',
    style: css([['position', 'absolute'], ['left', px(p.x)], ['top', px(p.y)], ['transform', 'translate(-50%, -50%)'], ['box-sizing', 'border-box'],
      ['height', '48px'], ['margin', '0'], ['padding', '0'], ['border', '0'], ['background', 'transparent'], ['display', 'flex'], ['align-items', 'center'],
      ['cursor', 'pointer'], ['font-family', SANS]]),
    innerStyle: css([['box-sizing', 'border-box'], ['height', '32px'], ['display', 'inline-flex'], ['align-items', 'center'], ['gap', '4px'], ['padding', '0 12px'],
      ['border-radius', '999px'], ['background', P.surface], ['border', `1.5px solid ${p.hover ? P.inkSoft : P.control}`], ['color', P.ink],
      ['font-size', '14px'], ['line-height', '18px'], ['font-weight', '600'], ['white-space', 'nowrap'], ['font-variant-numeric', 'lining-nums tabular-nums']]),
    iconColor: P.ink,
  };
}
function pillHtml(m) {
  return `<button type="button" class="${m.cls}" aria-label="${esc(m.label)}" style="${m.style}"><span style="${m.innerStyle}">${esc(m.text)}${iconSvg('chevron-down', 16, m.iconColor)}</span></button>`;
}
function railModel(rail, P, cam, hostH, level) {
  const wide = (rail.width || 64) >= 64 && level !== 'ikhtisar';
  const W = rail.width || 64;
  return {
    style: css([['position', 'absolute'], ['left', '0px'], ['top', '0px'], ['width', px(W)], ['height', px(rail.height || hostH)], ['box-sizing', 'border-box'],
      ['background', P.canvas], ['border-right', `1px solid ${P.border}`]]),
    rows: rail.rows.map((r, i) => {
      const cy = r.y * cam.k + cam.ty;
      const showDec = wide && r.decade;
      const hh = showDec ? 40 : 22;
      return {
        key: 'rail:' + i, numeral: r.numeral, decade: showDec ? r.decade : '',
        style: css([['position', 'absolute'], ['left', '0px'], ['top', px(cy - hh / 2)], ['width', px(W - 1)], ['display', 'flex'], ['flex-direction', 'column'], ['align-items', 'center']]),
        numStyle: css([['font-family', SERIF], ['font-size', '18px'], ['line-height', '22px'], ['font-weight', '600'], ['letter-spacing', '0.02em'], ['color', P.inkSoft]]),
        decStyle: css([['font-family', SANS], ['font-size', '14px'], ['line-height', '18px'], ['font-weight', '400'], ['color', P.muted], ['font-variant-numeric', 'lining-nums tabular-nums']]),
      };
    }),
  };
}
function railHtml(m) {
  return `<div aria-hidden="true" style="${m.style}">` + m.rows.map((r) =>
    `<div style="${r.style}"><span style="${r.numStyle}">${esc(r.numeral)}</span>${r.decade ? `<span style="${r.decStyle}">${esc(r.decade)}</span>` : ''}</div>`).join('') + '</div>';
}
function barModel(b, P, cam) {
  const st = b.states || [];
  let fill = P.surface, edge = `1.5px solid ${P.control}`;
  if (st.includes('deceased')) { fill = P.deceasedFill; edge = `1.5px solid ${P.frame}`; }
  if (st.includes('pending')) { fill = P.pendingTint; edge = `2px dashed ${P.pendingEdge}`; }
  if (st.includes('selected')) { fill = st.includes('deceased') ? P.deceasedFill : P.tint; edge = `3px solid ${P.sel}`; }
  const w = (b.w || 184) * cam.k, h = (b.h || 28) * cam.k;
  return {
    key: 'bar:' + (b.id || `${b.x},${b.y}`), id: b.id || null,
    style: css([['position', 'absolute'], ['left', px(b.x * cam.k + cam.tx)], ['top', px(b.y * cam.k + cam.ty)], ['width', px(w)], ['height', px(h)],
      ['box-sizing', 'border-box'], ['margin', '0'], ['padding', '0'], ['border-radius', '6px'], ['background', fill], ['border', edge], ['cursor', 'pointer']]),
    aria: b.label || b.name || '',
  };
}
function labelModel(l, P) {
  return {
    key: 'label:' + (l.id || `${l.x},${l.y}`), text: l.text,
    style: css([['position', 'absolute'], ['left', px(l.x)], ['top', px(l.y)], ['transform', l.anchor === 'left' ? null : 'translateX(-50%)'],
      ['box-sizing', 'border-box'], ['padding', '2px 6px'], ['border-radius', '6px'], ['background', P.surface], ['border', `1px solid ${P.border}`],
      ['font-family', SANS], ['font-size', '14px'], ['line-height', '18px'], ['font-weight', '600'], ['color', P.ink], ['white-space', 'nowrap'], ['pointer-events', 'none']]),
  };
}

// ------------------------------------------------------------------ scene
function prep(scene, opts) {
  const theme = opts.theme || scene.theme || 'light';
  const P = PALETTE[theme];
  const cam = Object.assign({ k: 1, tx: 0, ty: 0 }, scene.camera || {}, opts.camera || {});
  const vw = (scene.viewport && scene.viewport.w) || opts.width || 800;
  const vh = (scene.viewport && scene.viewport.h) || opts.height || 600;
  const level = scene.level || 'baca';
  const preset = scene.preset || opts.preset || 'full';
  // draw order inside a family: ordinary lines, path lines, couples, couples on the path (the "=" rule's canvas
  // stroke hides the stem's top)
  const rank = (s) => (s.kind === 'couple' || s.kind === 'coupleDivorced' ? 2 : 0) + (s.kind === 'path' || s.onPath ? 1 : 0);
  const all = scene.segments || [];
  // DECISIONS §12.4: where lines of two families cross, families are drawn one after the other in engine order
  // (scene.groups; segment.group), each with the casings of its crossing lines right before its own strokes. A scene
  // without crossings keeps the plain order (identical pixels: casings only ever show where lines cross).
  const crossings = findCrossings(all, scene.groups);
  const cased = new Set(crossings.map((c) => c.late));
  let segs;
  if (crossings.length) {
    const order = new Map((scene.groups || []).map((g, i) => [g, i]));
    for (const s of all) { const g = s.group ?? ''; if (!order.has(g)) order.set(g, order.size); }
    segs = all.map((s, i) => [s, i]).sort((a, b) => order.get(a[0].group ?? '') - order.get(b[0].group ?? '') || rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  } else segs = all.map((s, i) => [s, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  return { theme, P, cam, vw, vh, level, preset, segs, crossings, cased, canvas: opts.canvas || scene.canvas || P.canvas };
}
const isOnPath = (s) => !!s && (s.kind === 'path' || !!s.onPath);
/** A short piece of the earlier family's line at a crossing, drawn on top when that line is on the selected path and
 * the later one is not (the path stays whole, §11.5; the later line is then cut on both sides of the path instead).
 * Half-length in screen px: the later line's casing half-width + 2. */
function patchSeg(c, cr, segById, onPath) {
  const A = segById.get(cr.early), B = segById.get(cr.late);
  const piece = segmentPieces(A).find(([x1, y1, x2, y2]) => Math.abs((x2 - x1) * (cr.y - y1) - (y2 - y1) * (cr.x - x1)) < 0.5 * Math.hypot(x2 - x1, y2 - y1) + 0.01 &&
    cr.x >= Math.min(x1, x2) - 0.8 && cr.x <= Math.max(x1, x2) + 0.8 && cr.y >= Math.min(y1, y2) - 0.8 && cr.y <= Math.max(y1, y2) + 0.8);
  if (!piece) return null;
  const [x1, y1, x2, y2] = piece, L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const bw = strokeOf(B, PALETTE.light).sw;
  const hl = Math.min((bw + 4) / 2 + 2, L) / (c.cam.k || 1);
  const t0 = Math.max(0, (cr.x - x1) * ux + (cr.y - y1) * uy - hl), t1 = Math.min(L, (cr.x - x1) * ux + (cr.y - y1) * uy + hl);
  const kind = A.kind === 'couple' || A.kind === 'coupleDivorced' ? 'couple' : A.kind === 'raisedDrop' || A.kind === 'pending' || A.kind === 'placeholderLink' ? A.kind : 'descent';
  return { id: `patch:${cr.early}@${cr.late}`, kind, onPath, group: A.group ?? '', x1: r2(x1 + ux * t0), y1: r2(y1 + uy * t0), x2: r2(x1 + ux * t1), y2: r2(y1 + uy * t1) };
}
/** The lines in draw order with the casings in place: [{ s, m, casing, patch }]. Static (live false): a crossing whose
 * earlier line is on the path and later line is not gets a path patch at the end. Live: every crossing gets a patch
 * that stays invisible (transparent) until the selection puts its earlier line on the path and not its later one
 * (toData lists the patch keys in the selection table). */
function lineRuns(c, lineOpts, live = false) {
  const out = [];
  for (let i = 0; i < c.segs.length;) {
    const g = c.segs[i].group ?? '';
    let j = i;
    while (j < c.segs.length && (c.segs[j].group ?? '') === g) j++;
    const run = c.segs.slice(i, j).map((s) => ({ s, m: segModel(s, lineOpts) }));
    for (const r of run) if (c.cased.has(r.s.id)) out.push({ s: r.s, m: casingModel(r.m, c.canvas), casing: true });
    for (const r of run) out.push({ s: r.s, m: r.m, casing: false });
    i = j;
  }
  const segById = new Map(c.segs.map((s) => [s.id, s]));
  const done = new Set();
  for (const cr of c.crossings) {
    const key = cr.early + '@' + cr.late;
    if (done.has(key) || cr.kind !== 'cross') continue;
    done.add(key);
    const A = segById.get(cr.early), B = segById.get(cr.late);
    if (!live && !(isOnPath(A) && !isOnPath(B))) continue;
    const ps = patchSeg(c, cr, segById, true);
    if (!ps) continue;
    const m = segModel(ps, lineOpts);
    out.push({ s: ps, m: casingModel(m, c.canvas), casing: true, patch: key });
    if (live && m.paths.length > 1) {
      // live: the "=" of a couple patch as two items, so each switches by its own slot 1 (boards recolour slot 1 only)
      out.push({ s: ps, m: { ...m, paths: [m.paths[0]] }, casing: false, patch: key });
      out.push({ s: ps, m: { ...m, key: 'patch-inner:' + key, paths: [m.paths[1]] }, casing: false, patch: key, inner: true });
    } else out.push({ s: ps, m, casing: false, patch: key });
  }
  return out;
}

/** Static markup for a whole scene: host div, lines, world layer (cards, chips, pills), rail, overview labels. */
export function renderScene(scene, opts = {}) {
  const c = prep(scene, opts);
  const { P, cam, theme } = c;
  const out = [];
  const lineOpts = { theme, camera: cam, canvas: c.canvas };
  for (const r of lineRuns(c, lineOpts, false)) out.push(segSvg(r.m));
  if (c.level === 'ikhtisar') {
    for (const b of scene.overview?.bars || []) { const m = barModel(b, P, cam); out.push(`<button type="button" aria-label="${esc(m.aria)}" class="${theme === 'dark' ? 'k-node-d' : 'k-node'}" style="${m.style}"></button>`); }
  } else {
    // k = 1: cards are written straight in screen px (camera translation added); otherwise a scaled world layer
    const identity = cam.k === 1;
    const off = identity ? { x: cam.tx, y: cam.ty } : { x: 0, y: 0 };
    const world = [];
    for (const n of scene.nodes || []) world.push(renderNodeCard(n, { theme, preset: n.preset || c.preset, canvas: c.canvas, position: 'absolute', offset: off }));
    for (const ch of scene.chips || []) world.push(chipHtml(chipModel(Object.assign({}, ch, { x: ch.x + off.x, y: ch.y + off.y }), P)));
    for (const p of scene.foldPills || []) world.push(pillHtml(pillModel(Object.assign({}, p, { x: p.x + off.x, y: p.y + off.y }), P, theme)));
    if (identity) {
      out.push(world.join('\n'));
    } else {
      out.push(`<div style="position: absolute; left: ${px(cam.tx)}; top: ${px(cam.ty)}; width: 0px; height: 0px; transform: scale(${cam.k}); transform-origin: 0 0;">${world.join('')}</div>`);
    }
  }
  if (scene.rail) out.push(railHtml(railModel(scene.rail, P, cam, c.vh, c.level)));
  for (const l of scene.overview?.labels || []) out.push(`<div style="${labelModel(l, P).style}">${esc(l.text)}</div>`);
  if (opts.host === false) return out.join('\n');
  const hostStyle = css([['position', 'relative'], ['width', px(c.vw)], ['height', px(c.vh)], ['overflow', 'hidden'], ['background', c.canvas]]) + (opts.hostStyle ? ' ' + opts.hostStyle : '');
  const label = opts.label || scene.label || 'Pohon keluarga';
  return `<div role="group" aria-label="${esc(label)}" style="${hostStyle}">\n${out.join('\n')}\n</div>`;
}

/**
 * Plain data for interactive boards (feed to <sc-for>; see README "Live trees").
 * Every item has a stable key. Nodes carry both `style` and `selStyle` (selected variant) so renderVals can
 * switch selection from state without recomputing; lines carry `pc1`/`pw1` (stroke on the path).
 */
export function renderSceneData(scene, opts = {}) {
  const c = prep(scene, opts);
  const { P, cam, theme } = c;
  const lineOpts = { theme, camera: cam, canvas: c.canvas };
  // stroke width of a line off and on the path (§8.3, §11.5): couples 5 either way, dashed kinds keep theirs, others 3 on the path
  const offWidth = (s) => strokeOf(Object.assign({}, s, { kind: s.kind === 'path' ? 'descent' : s.kind, onPath: false }), P).sw;
  const onWidth = (s) => (s.kind === 'pending' || s.kind === 'placeholderLink' ? offWidth(s) : strokeOf(Object.assign({}, s, { onPath: true }), P).sw);
  const lines = lineRuns(c, lineOpts, true).map(({ s, m, casing, patch, inner }) => {
    const p = m.paths, slot = (i, f) => (p[i] ? p[i][f] ?? null : null);
    const pathSt = strokeOf(Object.assign({}, s, { onPath: true }), P);
    const line = {
      key: m.key, kind: m.kind, group: m.group, onPath: m.onPath, left: m.left, top: m.top, w: m.w, h: m.h, vb: `0 0 ${m.w} ${m.h}`,
      style: `position: absolute; left: ${px(m.left)}; top: ${px(m.top)}; width: ${px(m.w)}; height: ${px(m.h)}; overflow: visible; transform-origin: ${m.origin || '50% 50%'};`,
      grow: m.grow, origin: m.origin,
      d1: slot(0, 'd'), c1: slot(0, 'stroke'), w1: slot(0, 'sw'), dash1: slot(0, 'dash'), cap1: slot(0, 'cap') || 'butt', f1: slot(0, 'fill') || 'none',
      d2: slot(1, 'd'), c2: slot(1, 'stroke'), w2: slot(1, 'sw'), cap2: slot(1, 'cap') || 'butt', f2: slot(1, 'fill') || 'none',
      d3: slot(2, 'd'), c3: slot(2, 'stroke'), w3: slot(2, 'sw'), cap3: slot(2, 'cap') || 'butt', f3: slot(2, 'fill') || 'none',
      pc1: pathSt.color, pw1: p[0] ? onWidth(s) : null,
    };
    if (casing) {
      // a casing (§12.4): key "casing:<line key>", the line's own box (so FLIP and the crossfade treat it like its line);
      // always the canvas colour; width = the line's width + 4, off the path and on it (boards recolour by key: the
      // selection table lists "casing:<key>" next to <key>). onPath false: boards keep their base stroke = c1, w1.
      Object.assign(line, { of: m.of, onPath: false, c1: c.canvas, w1: offWidth(s) + 4, pc1: c.canvas, pw1: onWidth(s) + 4 });
    }
    if (patch) {
      // a path patch (see lineRuns): transparent until the selection table lists its key; then canvas (its casing and
      // the "=" inner stroke) or the path colour (its stroke)
      Object.assign(line, { patch, onPath: false, c1: 'transparent', pc1: casing || inner ? c.canvas : pathSt.color, pw1: casing ? onWidth(s) + 4 : inner ? 2 : onWidth(s) });
    }
    return line;
  });
  const nodes = (scene.nodes || []).map((n) => {
    const m = nodeModel(n, { theme, preset: n.preset || c.preset, canvas: c.canvas });
    const ms = nodeModel(Object.assign({}, n, { states: Array.from(new Set([...(n.states || []), 'selected'])) }), { theme, preset: n.preset || c.preset, canvas: c.canvas });
    const x = cam.k === 1 ? r2(n.x + cam.tx) : n.x, y = cam.k === 1 ? r2(n.y + cam.ty) : n.y; // k != 1: world coords inside data.world
    const place = `position: absolute; left: ${px(x)}; top: ${px(y)}; `;
    const [gFill, gEdge] = P.gender[m.gender];
    return {
      key: n.id, id: n.id, x, y, w: m.w, h: m.h,
      style: place + m.baseStyle, selStyle: place + ms.baseStyle,
      aria: m.aria, title: m.title, name: m.name, years: m.years, yearsColor: m.yearsColor, yearsWeight: m.yearsWeight, nameColor: m.nameColor,
      nameStyle: m.nameStyle, yearsStyle: m.yearsStyle, yearsTextStyle: m.yearsTextStyle, textColStyle: m.textColStyle,
      glyph: !m.noGlyph, gMale: !m.noGlyph && m.gender === 'male', gFemale: !m.noGlyph && m.gender === 'female', gEmpty: !m.noGlyph && m.gender === 'empty',
      gFill, gEdge,
      lead: m.lead ? { d: iconD(m.lead.icon), color: m.lead.color } : null,
      slot: m.slot ? { d: iconD(m.slot.icon), color: m.slot.color } : null,
      anda: m.anda, tabIcon: m.anda && m.tabIcon, tabStyle: m.tabStyle, userD: iconD('user'),
      // a reference card (§12.1, §12.12): a tap selects the person it stands for, as a tap on their real card does,
      // and the camera centres that real card; `selects` = that person's id (`ref`, the same id, is kept for older
      // boards; renderVals usually overwrites an item's `ref` with its element callback, `selects` never collides)
      isRef: m.isRef, ...(m.isRef ? { ref: n.ref ?? null, selects: n.ref ?? null } : {}),
      cls: theme === 'dark' ? 'k-node-d' : 'k-node',
    };
  });
  return {
    theme,
    host: { w: c.vw, h: c.vh, style: css([['position', 'relative'], ['width', px(c.vw)], ['height', px(c.vh)], ['overflow', 'hidden'], ['background', c.canvas]]) },
    lines, nodes,
    // §12.4: the crossings found (world px) and the keys of the lines that carry a casing ("casing:<key>" in lines)
    crossings: c.crossings, cased: [...c.cased],
    world: cam.k === 1 ? null : { style: `position: absolute; left: ${px(cam.tx)}; top: ${px(cam.ty)}; width: 0px; height: 0px; transform: scale(${cam.k}); transform-origin: 0 0;` },
    chips: (scene.chips || []).map((ch) => { const cx = cam.k === 1 ? r2(ch.x + cam.tx) : ch.x, cy = cam.k === 1 ? r2(ch.y + cam.ty) : ch.y; const m = chipModel(Object.assign({}, ch, { x: cx, y: cy }), P); return { key: m.key, x: cx, y: cy, centred: ch.anchor !== 'left', style: m.style, text: m.text, icon: m.icon ? { d: iconD(m.icon), color: m.iconColor } : null }; }),
    pills: (scene.foldPills || []).map((p) => { const m = pillModel(cam.k === 1 ? Object.assign({}, p, { x: p.x + cam.tx, y: p.y + cam.ty }) : p, P, theme); return { key: m.key, style: m.style, innerStyle: m.innerStyle, text: m.text, label: m.label, chevD: iconD('chevron-down'), color: m.iconColor, cls: m.cls }; }),
    rail: scene.rail ? railModel(scene.rail, P, cam, c.vh, c.level) : null,
    bars: c.level === 'ikhtisar' ? (scene.overview?.bars || []).map((b) => barModel(b, P, cam)) : [],
    labels: (scene.overview?.labels || []).map((l) => labelModel(l, P)),
  };
}

export const KIT_TREE_VERSION = 1;
