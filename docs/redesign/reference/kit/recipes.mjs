// kit/recipes.mjs: every primitive of DECISIONS §9 (rows 1-35) and the workspace chrome of §9.2, as inline-styled
// HTML with literal token values (light and Teduh dark). RECIPES.md and gallery/Kit-gallery.dc.html are generated
// from this file by tools/build-recipes.mjs; never edit those two by hand.
//
//   import * as K from '<kit>/recipes.mjs';
//   K.button({ variant: 'filled', size: 48, label: 'Tambah orang', icon: 'plus' })   -> HTML string
//   every function takes { theme: 'light' | 'dark' } (default light) and returns markup to paste into a board.
//
// Values: DECISIONS §3.2-3.4 (colour), §4.5 (type), §5 (space, radii, borders, shadow, heights), §6 (brand),
// §8.9 (legend), §9 (components), §9.1 (share cover), §9.2 (workspace chrome), §11.10 (component details).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { icon } from './icons.mjs';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const GLYPHS = JSON.parse(fs.readFileSync(path.join(KIT, 'glyphs.json'), 'utf8'));

export const SANS = "'Angka', 'Atkinson Hyperlegible Next', system-ui, 'Segoe UI', Roboto, Arial, sans-serif";
export const SERIF = "'Angka', 'Literata', Georgia, 'Times New Roman', serif";
export const CODE = "'Atkinson Hyperlegible Next', system-ui, sans-serif";

export const C = {
  light: {
    bg: '#EDF1E7', surface: '#FCFDF9', surface2: '#E3E8DC', border: '#D3D9CC', control: '#717A6E', line: '#56635A',
    ink: '#14201A', inkSoft: '#34433A', muted: '#535E56', placeholder: '#5E685F',
    accent: '#175A3E', accentHover: '#0F4A32', onAccent: '#FFFFFF', tint: '#DCEDE1', link: '#17664A', focus: '#17664A',
    float: '#FCFDF9', floatHover: '#E3E8DC', shadow: '0 12px 32px -12px rgb(20 32 26 / 0.28), 0 0 0 1px rgb(20 32 26 / 0.06)',
    danger: ['#A12E1E', '#FBE9E4', '#C2412B'], pending: ['#8A5200', '#FCEFD8', '#A86800'],
    success: ['#3B6420', '#E6EFDA', '#5F7F43'], info: ['#24598A', '#E3EDF6', '#4F7799'],
    toastBg: '#14201A', toastInk: '#FFFFFF', toastOk: '#7FD0A0', toastErr: '#F08A70',
    deep: '#123F2C', onDeep: '#F1F5EF', onDeepSoft: '#C6D8CB', leaf: '#2E9150',
    gender: { male: ['#DCE9EA', '#2C5B62'], female: ['#F6E4DC', '#8A4330'], empty: ['#E8EAE3', '#535E56'] },
    teduh: '',
  },
  dark: {
    bg: '#0F1511', surface: '#162019', surface2: '#1E2A22', border: '#2B372E', control: '#7B887D', line: '#8C998F',
    ink: '#ECF1EC', inkSoft: '#C5CFC6', muted: '#9DA99F', placeholder: '#97A399',
    accent: '#2B8457', accentHover: '#1F6E47', onAccent: '#FFFFFF', tint: '#1B3324', link: '#7FD0A0', focus: '#7FD0A0',
    float: '#1E2A22', floatHover: '#2B372E', shadow: '0 0 0 1px #2B372E',
    danger: ['#F29A86', '#3A1D17', '#E0806A'], pending: ['#F2BE68', '#36290F', '#D99A30'],
    success: ['#AFCB8E', '#22301A', '#86A566'], info: ['#93C1EC', '#17283A', '#6E9CC6'],
    toastBg: '#ECF1EC', toastInk: '#14201A', toastOk: '#1F6A3A', toastErr: '#B0412A',
    deep: '#123F2C', onDeep: '#F1F5EF', onDeepSoft: '#C6D8CB', leaf: '#62C281',
    gender: { male: ['#1E3337', '#A6D3DA'], female: ['#3A2620', '#F0B9A4'], empty: ['#242B26', '#B4BDB5'] },
    teduh: 'k-teduh',
  },
};
const P = (o) => C[(o && o.theme) || 'light'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugOf = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const ic = (name, size = 20, style = '') => icon(name, { size, style });
const FOCUS = (c) => `outline: 3px solid ${c.focus}; outline-offset: 2px;`;
export const glyph = (g, size = 24, theme = 'light') => GLYPHS.gender[theme][String(size)][{ male: 'm', female: 'f', empty: 'x' }[g] || 'x'];
/**
 * legendGlyph(kind, theme, fill): the drawn legend glyph (glyphs.json). fill (§12.16) is the surface the glyph sits on:
 * 'surface' (a card or sheet), 'float' (a popover), 'bg' (the canvas or page background) or a #hex. It replaces the
 * glyph's casing and ring fill (stored as --bg) and the "Sudah tampil" card fill (stored as --surface), so the small
 * card reads as a card on any surface. Without fill the stored glyph is returned unchanged.
 */
const FILLS = { surface: 'surface', float: 'float', popover: 'float', bg: 'bg', canvas: 'bg', page: 'bg' };
const fillHex = (fill, theme = 'light') => (FILLS[fill] ? C[theme][FILLS[fill]] : fill);
export const legendGlyph = (kind, theme = 'light', fill) => {
  const s = GLYPHS.legend[theme][kind];
  if (!fill) return s;
  const c = C[theme], hex = fillHex(fill, theme);
  return s.split(c.bg).join(hex).split(c.surface).join(hex);
};
export const LEGEND_LABELS = GLYPHS.legendLabels;

// ----------------------------------------------------------------------------------------------- 1. Button
/**
 * variant: filled | outline | text | danger | deep (light CTA on the deep band)
 * size: 48 (default) | 40 (dense, fine pointer only) | 56 (phone primary, hero, cover)
 * state: default | hover | pressed | focus | disabled | loading   (hover/pressed/focus are drawn static for
 * specimens; on a live board use state default and the k- class gives hover, pressed and focus)
 * reason: second line under a disabled action ("Ayah dan ibu sudah ada"). reasonId: the reason line's id (default
 * "why-" + the label, e.g. "why-orang-tua"; pass one when the label repeats on a board); the button names it in
 * aria-describedby and the line is aria-hidden (read once, as the description). reasonFit: the line pair sits inside
 * a fixed-height button (context bar: label 16/20 over reason 14/18 in 48) instead of growing it (sheet footer).
 * describedBy: the id of a reason line outside the button (composer footer), named in aria-describedby.
 * Disabled (§12.7, §12.12): without a reason the button gets `disabled` and no k- class; with a reason (reason or
 * describedBy) it gets aria-disabled="true" instead, stays focusable and keeps its k- class, so its focus ring
 * stays (helmet v2 gives it no hover or pressed look). Activating it must do nothing: give it no click handler.
 * href (a link styled as a button) when disabled (§12.13): without a reason it is plain text, a <span> with no href,
 * --muted, no k- class and not focusable (an unavailable link, not a disabled one); with a reason it is
 * <a role="link" tabindex="0" aria-disabled="true"> with no href (focusable, activation prevented: there is nothing
 * to follow), its k- class kept and the reason named in aria-describedby, as §12.12.
 */
export function button(o = {}) {
  const c = P(o), v = o.variant || 'outline', size = o.size || 48, st = o.state || 'default';
  const pad = v === 'text' ? 8 : size === 56 ? 24 : size === 40 ? 16 : 20;
  let bg = c.surface, bd = c.control, fg = c.ink, deco = 'none';
  if (v === 'filled') { bg = c.accent; bd = c.accent; fg = c.onAccent; }
  if (v === 'text') { bg = 'transparent'; bd = 'transparent'; fg = c.link; deco = 'underline'; }
  if (v === 'danger') { fg = c.danger[0]; bd = c.danger[2]; }
  if (v === 'deep') { bg = c.onDeep; bd = c.onDeep; fg = c.deep; }
  if (st === 'hover' || st === 'pressed') {
    if (v === 'filled') { bg = c.accentHover; bd = c.accentHover; }
    else if (v === 'text') fg = c.ink;
    else if (v === 'danger') { bg = c.danger[1]; bd = c.danger[0]; }
    else if (v === 'deep') { bg = c.onDeepSoft; bd = c.onDeepSoft; }
    else { bg = c.surface2; bd = c.inkSoft; }
  }
  const dis = st === 'disabled';
  const ariaDis = dis && !!(o.reason || o.describedBy); // disabled with a visible reason (§12.12)
  if (dis) { fg = c.muted; deco = 'none'; if (v === 'text') { bd = 'transparent'; } else { bd = c.border; bg = v === 'filled' ? c.surface2 : c.surface; } }
  const cls = { filled: 'k-btn-filled', outline: 'k-btn', text: 'k-btn-text', danger: 'k-btn-danger', deep: 'k-btn-deep' }[v];
  const plainText = !!o.href && dis && !ariaDis; // an unavailable link without a reason: plain text (§12.13)
  const linkOff = !!o.href && ariaDis; // an unavailable link with its reason: no href, focusable, aria-disabled (§12.12, §12.13)
  if (plainText) { bd = 'transparent'; bg = 'transparent'; deco = 'none'; }
  const tag = plainText ? 'span' : o.href ? 'a' : 'button';
  const why = o.reason ? o.reasonId || 'why-' + slugOf(o.label || 'Simpan') : null;
  const desc = [why, o.describedBy].filter(Boolean).join(' ');
  const attrs = (plainText ? '' : linkOff ? 'role="link" tabindex="0" aria-disabled="true"' : o.href ? `href="${o.href}"` : 'type="button"' + (dis ? (ariaDis ? ' aria-disabled="true"' : ' disabled') : ''))
    + (desc ? ` aria-describedby="${desc}"` : '') + (st === 'loading' ? ' aria-busy="true"' : '') + (o.attrs ? ' ' + o.attrs : '');
  const box = !o.reason ? `height: ${size}px; padding: 0 ${pad}px;` : o.reasonFit ? `height: ${size}px; padding: 0 16px 0 12px;` : `min-height: ${size}px; padding: 6px ${pad}px;`;
  const style = `box-sizing: border-box; ${box} margin: 0; flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 1.5px solid ${bd}; border-radius: 10px; background: ${bg}; color: ${fg}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 600; text-decoration: ${deco};${deco === 'underline' ? ' text-underline-offset: 3px; text-decoration-thickness: 1px;' : ''} white-space: nowrap; cursor: ${plainText ? 'default' : dis ? 'not-allowed' : 'pointer'};${o.full ? ' width: 100%;' : ''}${st === 'pressed' ? ' transform: scale(0.98);' : ''}${st === 'focus' ? ' ' + FOCUS(c) : ''}${o.style ? ' ' + o.style : ''}`;
  let inner = '';
  if (st === 'loading') inner += `<span class="k-spin" style="display: block; flex: none; width: 16px; height: 16px;">${ic('loader-circle', 16)}</span>`;
  else if (o.icon) inner += ic(o.icon, 20);
  const label = esc(o.label || 'Simpan');
  const pair = o.reasonFit ? 'display: flex; flex-direction: column; align-items: flex-start; min-width: 0; text-align: left;' : 'display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; white-space: normal; text-align: left;';
  inner += o.reason ? `<span style="${pair}"><span>${label}</span><span${why ? ` id="${why}" aria-hidden="true"` : ''} style="font-size: 14px; line-height: 18px; font-weight: 400; color: ${c.muted};">${esc(o.reason)}</span></span>` : label;
  if (o.iconRight) inner += ic(o.iconRight, 20);
  if (o.count != null) inner += countBadge({ theme: o.theme, n: o.count });
  return `<${tag}${attrs ? ' ' + attrs : ''}${dis && !ariaDis ? '' : ` class="${cls}"`} style="${style}">${inner}</${tag}>`;
}

// ----------------------------------------------------------------------------------------------- 2. IconButton
/**
 * Only close (x), zoom (minus, plus), search and the overflow menu (ellipsis). 48 x 48; 40 x 40 dense (fine pointer).
 * state: default | hover | focus | disabled (icon --muted, no k- class, e.g. "Perkecil" at the smallest zoom).
 */
export function iconButton(o = {}) {
  const c = P(o), s = o.size || 48, st = o.state || 'default', dis = st === 'disabled';
  const bg = st === 'hover' ? (o.inFloat ? c.floatHover : c.surface2) : 'transparent';
  const fg = dis ? c.muted : o.color || c.ink;
  return `<button type="button" aria-label="${esc(o.label || 'Tutup')}"${dis ? ' disabled' : ' class="k-icon"'} style="box-sizing: border-box; width: ${s}px; height: ${s}px; margin: 0; padding: 0; display: inline-grid; place-items: center; flex: none; border: 1.5px solid transparent; border-radius: 10px; background: ${bg}; color: ${fg}; cursor: ${dis ? 'not-allowed' : 'pointer'};${st === 'focus' ? ' ' + FOCUS(c) : ''}${o.style ? ' ' + o.style : ''}">${ic(o.icon || 'x', 20)}</button>`;
}

// ----------------------------------------------------------------------------------------------- 3. Field
/**
 * kind: input | textarea | select | search. state: default | hover | focus | filled | error | disabled.
 * id must be unique on the board. help: 14 px line under the field; error: replaces help.
 * Disabled (§12.7, §12.12): without a reason `disabled` and no k-field. reason (with state 'disabled'): the visible
 * line saying why it cannot be changed ("Diatur oleh akun Dewi."), in place of help; the field is then
 * aria-disabled="true" (and readonly, except a select), stays focusable, keeps k-field (its focus ring; helmet v2 gives
 * it no hover) and names the line in aria-describedby (the line is aria-hidden, read once). A select cannot be read-only:
 * a live board keeps its value.
 */
export function field(o = {}) {
  const c = P(o), st = o.state || 'default', id = o.id || 'f-nama', kind = o.kind || 'input';
  const err = st === 'error', dis = st === 'disabled';
  const why = dis && o.reason ? `${id}-d` : null; // disabled with a visible reason (§12.12)
  let bd = c.control;
  if (st === 'hover') bd = c.inkSoft;
  if (err) bd = c.danger[2];
  if (dis) bd = c.border;
  const focus = st === 'focus' ? ' ' + FOCUS(c) : '';
  const fg = dis ? c.muted : c.ink;
  const val = o.value != null ? o.value : '';
  const ph = o.placeholder || '';
  const labelHtml = o.label === false ? '' : `<label for="${id}" style="font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.inkSoft};">${esc(o.label || 'Nama lengkap')}</label>`;
  const base = `box-sizing: border-box; width: 100%; margin: 0; border: 1.5px solid ${bd}; border-radius: 10px; background: ${c.surface}; color: ${fg}; font-family: ${SANS}; font-size: 16px; line-height: 24px; font-weight: 400;${focus}`;
  const descId = (o.help || err || why) ? ` aria-describedby="${id}-d"` : '';
  const kf = dis && !why ? '' : ' class="k-field"'; // a disabled field carries no k- class (§12.7), unless it shows its reason (§12.12)
  const inv = err ? ' aria-invalid="true"' : '';
  const off = (ro) => (!dis ? '' : why ? ' aria-disabled="true"' + (ro ? ' readonly' : '') : ' disabled');
  let control;
  if (kind === 'textarea') {
    control = `<textarea id="${id}" rows="3" placeholder="${esc(ph)}"${descId}${inv}${off(true)}${kf} style="${base} display: block; min-height: 96px; padding: 12px 16px; resize: vertical;">${esc(val)}</textarea>`;
  } else if (kind === 'select') {
    const opts = (o.options || ['Laki-laki', 'Perempuan']).map((x) => `<option${x === val ? ' selected' : ''}>${esc(x)}</option>`).join('');
    control = `<span style="position: relative; display: block;"><select id="${id}"${descId}${inv}${off(false)}${kf} style="${base} display: block; height: 48px; padding: 0 44px 0 16px; appearance: none; -webkit-appearance: none; cursor: pointer;">${opts}</select><span style="position: absolute; right: 14px; top: 14px; color: ${c.inkSoft}; pointer-events: none;">${ic('chevron-down', 20)}</span></span>`;
  } else if (kind === 'search') {
    control = `<span style="position: relative; display: block;"><span style="position: absolute; left: 14px; top: 14px; color: ${c.inkSoft}; pointer-events: none;">${ic('search', 20)}</span><input id="${id}" type="search" value="${esc(val)}" placeholder="${esc(ph || 'Cari nama…')}"${descId}${off(true)}${kf} style="${base} display: block; height: 48px; padding: 0 ${o.kbd === false ? 16 : 64}px 0 44px;">${o.kbd === false ? '' : `<kbd style="position: absolute; right: 12px; top: 13px; box-sizing: border-box; height: 22px; padding: 0 6px; border: 1px solid ${c.control}; border-radius: 6px; font-family: ${SANS}; font-size: 14px; line-height: 20px; color: ${c.inkSoft}; background: ${c.surface};">⌘K</kbd>`}</span>`;
  } else {
    control = `<input id="${id}" type="${o.type || 'text'}" value="${esc(val)}" placeholder="${esc(ph)}"${descId}${inv}${off(true)}${kf} style="${base} display: block; height: 48px; padding: 0 16px;">`;
  }
  let below = '';
  if (err) below = `<p id="${id}-d" style="margin: 0; display: flex; align-items: center; gap: 8px; font-size: 14px; line-height: 20px; color: ${c.danger[0]};">${ic('circle-alert', 16)}${esc(o.error || 'Nama belum diisi.')}</p>`;
  else if (why) below = `<p id="${id}-d" aria-hidden="true" style="margin: 0; font-size: 14px; line-height: 20px; color: ${c.muted};">${esc(o.reason)}</p>`;
  else if (o.help) below = `<p id="${id}-d" style="margin: 0; font-size: 14px; line-height: 20px; color: ${c.muted};">${esc(o.help)}</p>`;
  return `<div style="display: flex; flex-direction: column; gap: 8px; width: ${o.width || '100%'};">${labelHtml}${control}${below}</div>`;
}

// ----------------------------------------------------------------------------------------------- 4. Checkbox, Radio, Switch
/**
 * kind: checkbox | radio | switch. 24 visual (switch 52 x 32) inside a 48 px label row. help: a 14 px line under the
 * label. Disabled (§12.7, §12.12): without a reason `disabled` and no k-field. reason (with state 'disabled'): the
 * visible line saying why ("Ada di paket Keluarga"), in place of help; the input is then aria-disabled="true", stays
 * focusable, keeps k-field (focus ring, no hover) and names the line in aria-describedby (the line is aria-hidden).
 * aria-disabled does not stop a click: a live board keeps the checked state.
 */
export function check(o = {}) {
  const c = P(o), kind = o.kind || 'checkbox', on = !!o.checked, dis = o.state === 'disabled', id = o.id || 'c-' + kind;
  const focus = o.state === 'focus' ? ' ' + FOCUS(c) : '';
  const why = dis && o.reason ? `${id}-d` : null; // disabled with a visible reason (§12.12)
  const kf = dis && !why ? '' : ' class="k-field"'; // a disabled control carries no k- class (§12.7), unless it shows its reason
  const off = !dis ? '' : why ? ` aria-disabled="true" aria-describedby="${why}"` : ' disabled';
  let box, mark = '';
  if (kind === 'switch') {
    const tbg = dis ? c.surface2 : on ? c.accent : c.surface, tbd = dis ? c.border : on ? c.accent : c.control;
    box = `<input id="${id}" type="checkbox" role="switch"${on ? ' checked' : ''}${off}${kf} style="box-sizing: border-box; appearance: none; -webkit-appearance: none; width: 52px; height: 32px; margin: 0; flex: none; font-size: 16px; border: 1.5px solid ${tbd}; border-radius: 999px; background: ${tbg}; cursor: pointer;${focus}">`;
    mark = `<span aria-hidden="true" style="position: absolute; top: ${on ? 4 : 6}px; left: ${on ? 24 : 6}px; width: ${on ? 24 : 20}px; height: ${on ? 24 : 20}px; border-radius: 999px; background: ${dis ? c.border : on ? c.onAccent : c.muted}; pointer-events: none;"></span>`;
    box = `<span style="position: relative; display: inline-flex; flex: none;">${box}${mark}</span>`;
  } else {
    const r = kind === 'radio' ? '999px' : '6px';
    const bg = dis ? c.surface2 : on && kind === 'checkbox' ? c.accent : c.surface;
    const bd = dis ? c.border : on ? c.accent : c.control;
    box = `<input id="${id}" type="${kind}"${o.group ? ` name="${o.group}"` : ''}${on ? ' checked' : ''}${off}${kf} style="box-sizing: border-box; appearance: none; -webkit-appearance: none; width: 24px; height: 24px; margin: 0; flex: none; font-size: 16px; border: ${kind === 'radio' && on ? 2 : 1.5}px solid ${bd}; border-radius: ${r}; background: ${bg}; cursor: pointer;${focus}">`;
    if (on && kind === 'checkbox') mark = `<span aria-hidden="true" style="position: absolute; left: 4px; top: 4px; color: ${c.onAccent}; pointer-events: none;">${ic('check', 16).replace('stroke-width="1.75"', 'stroke-width="2.5"')}</span>`;
    if (on && kind === 'radio') mark = `<span aria-hidden="true" style="position: absolute; left: 6px; top: 6px; width: 12px; height: 12px; border-radius: 999px; background: ${dis ? c.border : c.accent}; pointer-events: none;"></span>`;
    box = `<span style="position: relative; display: inline-flex; flex: none;">${box}${mark}</span>`;
  }
  const line = why ? `<span id="${why}" aria-hidden="true" style="font-size: 14px; line-height: 20px; color: ${c.muted};">${esc(o.reason)}</span>` : o.help ? `<span style="font-size: 14px; line-height: 20px; color: ${c.muted};">${esc(o.help)}</span>` : '';
  const label = `<span style="display: flex; flex-direction: column;"><span>${esc(o.label || 'Perubahan Kontributor perlu persetujuan saya')}</span>${line}</span>`;
  return `<label for="${id}" style="box-sizing: border-box; min-height: 48px; display: flex; align-items: center; gap: 12px; font-family: ${SANS}; font-size: 16px; line-height: 24px; color: ${dis ? c.muted : c.ink}; cursor: ${dis ? 'not-allowed' : 'pointer'};">${box}${label}</label>`;
}

// ----------------------------------------------------------------------------------------------- Option groups: one reason
/**
 * A group of options disabled for one reason (DECISIONS §12.13; Kekerabatan's regional chips over "Menunggu
 * pemeriksaan penutur asli."): the options keep `disabled` and carry no k- class (they are not focusable); the
 * group names one visible line in its aria-describedby. The line is not aria-hidden: no disabled option can take
 * focus, so the line stays in the reading order, and the group's description is read when focus enters it through
 * an enabled option. §12.12's aria-disabled rule is for single controls only.
 * groupReason(o, id) -> { describedBy: ' aria-describedby="…"' or '', line: '<p id=…>…</p>' or '' }
 */
function groupReason(o, id) {
  if (!o.reason) return { describedBy: '', line: '' };
  const c = P(o), rid = o.reasonId || id;
  return { describedBy: ` aria-describedby="${rid}"`, line: `<p id="${rid}" style="margin: 0; font-size: 14px; line-height: 20px; color: ${c.muted};">${esc(o.reason)}</p>` };
}
const withReason = (group, line, inline) => line ? `<div style="display: ${inline ? 'inline-flex' : 'flex'}; flex-direction: column; align-items: flex-start; gap: 8px; font-family: ${SANS};">${group}${line}</div>` : group;

// ----------------------------------------------------------------------------------------------- 5. Segmented control
/**
 * items: labels (or {label, disabled}); active: index; disabled: indices of disabled items (text --muted, no k-
 * class, §12.7). Track surface-2 (48 tall, pill), thumb surface + 1.5 control edge (pill), active text ink 600,
 * others ink-soft 600. Radii: §5.2 lists the segmented thumb as --r-pill (999).
 * reason (+ reasonId, default "seg-why"): the one reason the disabled items share, a 14/20 --muted line 8 under the
 * track, named in the group's aria-describedby (§12.13); the items stay `disabled` with no k- class.
 */
export function segmented(o = {}) {
  const c = P(o), items = o.items || ['Garis keturunan', 'Semua', 'Leluhur', 'Keturunan'], a = o.active ?? 0;
  const btns = items.map((x, i) => {
    const on = i === a, t = typeof x === 'object' ? x.label : x;
    const dis = (typeof x === 'object' && !!x.disabled) || (o.disabled || []).includes(i);
    return `<button type="button" aria-pressed="${on}"${dis ? ' disabled' : ' class="k-seg"'} style="box-sizing: border-box; height: 40px; margin: 0; padding: 0 16px; border: 1.5px solid ${on ? c.control : 'transparent'}; border-radius: 999px; background: ${on ? c.surface : 'transparent'}; color: ${dis ? c.muted : on ? c.ink : c.inkSoft}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 600; white-space: nowrap; cursor: ${dis ? 'not-allowed' : 'pointer'};${o.focusIndex === i ? ' ' + FOCUS(c) : ''}">${esc(t)}</button>`;
  }).join('');
  const r = groupReason(o, 'seg-why');
  return withReason(`<div role="group" aria-label="${esc(o.label || 'Tampilan')}"${r.describedBy} style="box-sizing: border-box; height: 48px; display: inline-flex; align-items: center; gap: 4px; padding: 4px; border-radius: 999px; background: ${c.surface2}; font-family: ${SANS};">${btns}</div>`, r.line, true);
}

// ----------------------------------------------------------------------------------------------- 6. Tabs
/**
 * items: labels (or {label, disabled}); active: index; disabled: indices (text --muted, no k- class, §12.7).
 * reason (+ reasonId, default "tab-why"): one reason the disabled tabs share, a 14/20 --muted line 8 under the rule,
 * named in the tablist's aria-describedby (§12.13).
 * label: the tablist's name, written as its aria-label ("Bagian profil"). Every tablist on a board has one (§12.16);
 * there is no default, so a tablist built without it stays unnamed and fix-boards reports it (tablist-unnamed).
 */
export function tabs(o = {}) {
  const c = P(o), items = o.items || ['Ringkasan', 'Keluarga', 'Cerita', 'Riwayat'], a = o.active ?? 0;
  const t = items.map((x, i) => {
    const on = i === a, lab = typeof x === 'object' ? x.label : x;
    const dis = (typeof x === 'object' && !!x.disabled) || (o.disabled || []).includes(i);
    return `<button type="button" role="tab" aria-selected="${on}"${dis ? ' disabled' : ' class="k-tab"'} style="box-sizing: border-box; height: 48px; margin: 0 0 -1px; padding: 0 16px; border: 0; border-bottom: 3px solid ${on ? c.accent : 'transparent'}; background: transparent; color: ${dis ? c.muted : on ? c.link : c.inkSoft}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 600; white-space: nowrap; cursor: ${dis ? 'not-allowed' : 'pointer'};">${esc(lab)}</button>`;
  }).join('');
  const r = groupReason(o, 'tab-why');
  return withReason(`<div role="tablist"${o.label ? ` aria-label="${esc(o.label)}"` : ''}${r.describedBy} style="display: flex; gap: 8px; border-bottom: 1px solid ${c.border};${r.line ? ' align-self: stretch;' : ''}">${t}</div>`, r.line);
}

// ----------------------------------------------------------------------------------------------- 7. Chip (filter, choice)
/** 40 visual inside a 48 hit button; outline; selected = accent-tint + check 16. Radius 6 (§5.2 "chips"). */
export function chip(o = {}) {
  const c = P(o), on = !!o.selected, dis = o.state === 'disabled';
  const bd = dis ? c.border : on ? c.accent : o.state === 'hover' ? c.inkSoft : c.control;
  const bg = on ? c.tint : o.state === 'hover' ? c.surface2 : c.surface;
  return `<button type="button" aria-pressed="${on}"${dis ? ' disabled' : ' class="k-chip"'} style="box-sizing: border-box; height: 48px; margin: 0; padding: 4px 0; border: 0; background: transparent; display: inline-flex; align-items: center; cursor: ${dis ? 'not-allowed' : 'pointer'}; font-family: ${SANS};${o.state === 'focus' ? ' ' + FOCUS(c) : ''}"><span style="box-sizing: border-box; height: 40px; display: inline-flex; align-items: center; gap: 8px; padding: 0 16px; border: 1.5px solid ${bd}; border-radius: 6px; background: ${bg}; color: ${dis ? c.muted : c.ink}; font-size: 14px; line-height: 18px; font-weight: 600; white-space: nowrap;">${on ? ic('check', 16) : ''}${esc(o.label || 'Masih hidup')}</span></button>`;
}

/**
 * A row of choice chips as one group: role="group" + aria-label (label), wrap, gap 8. items: labels or {label,
 * selected, disabled}. head: optional markup above the row (the section's h3 row). reason (+ reasonId, default
 * "chips-why"): the one reason the disabled chips share, the 14/20 --muted line under the row, named in the group's
 * aria-describedby (§12.13); the chips stay `disabled` with no k- class. As Kekerabatan's "Gaya sapaan".
 */
export function chipGroup(o = {}) {
  const items = o.items || ['Umum', 'Jawa', 'Sunda'];
  const chips = items.map((x) => typeof x === 'object' ? x : { label: x }).map((x) => chip({ theme: o.theme, label: x.label, selected: !!x.selected, state: x.disabled ? 'disabled' : x.state }));
  const r = groupReason(o, 'chips-why');
  const group = `<div role="group" aria-label="${esc(o.label || 'Gaya sapaan')}"${r.describedBy} style="display: flex; flex-wrap: wrap; gap: 8px;">${chips.join('')}</div>`;
  if (!o.head && !r.line) return group;
  return `<div style="display: flex; flex-direction: column; gap: 8px; font-family: ${SANS};">${o.head ? '\n  ' + o.head : ''}\n  ${group}${r.line ? '\n  ' + r.line : ''}\n</div>`;
}

// ----------------------------------------------------------------------------------------------- 8. Tag / badge
/** kind: neutral | contoh | owner (Bawaan · pemilik bisa ubah (#n)) | gate (Menyusul (tahap 8)) | pending | success | info | danger */
export function tag(o = {}) {
  const c = P(o), k = o.kind || 'neutral';
  if (k === 'owner' || k === 'gate') {
    // BOARDS §0.5: review tags next to captions (never inside an app screen)
    const txt = k === 'gate' ? esc(o.label || 'Menyusul (tahap 8)') : `Bawaan · pemilik bisa ubah<span style="font-weight: 400; color: ${c.muted};">&nbsp;(#${o.n || 3})</span>`;
    return `<span style="box-sizing: border-box; height: 24px; display: inline-flex; align-items: center; padding: 0 8px; border-radius: 6px; background: ${c.surface2}; border: 1px solid ${c.border}; font-family: ${SANS}; font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.inkSoft}; white-space: nowrap;">${txt}</span>`;
  }
  let bg = c.surface2, fg = c.inkSoft, ico = o.icon || null;
  if (k === 'contoh') { bg = c.surface2; fg = c.inkSoft; }
  if (c[k] && Array.isArray(c[k])) { fg = c[k][0]; bg = c[k][1]; ico = ico || { pending: 'clock', success: 'check', info: 'info', danger: 'circle-alert' }[k]; }
  return `<span style="box-sizing: border-box; height: 24px; display: inline-flex; align-items: center; gap: 4px; padding: 0 8px; border-radius: 6px; background: ${bg}; color: ${fg}; font-family: ${SANS}; font-size: 14px; line-height: 18px; font-weight: 600; white-space: nowrap;">${ico ? ic(ico, 16) : ''}${esc(o.label || (k === 'contoh' ? 'Contoh' : 'Keluarga'))}</span>`;
}

// ----------------------------------------------------------------------------------------------- 9. Count badge
export function countBadge(o = {}) {
  const c = P(o);
  return `<span style="box-sizing: border-box; min-width: 24px; height: 24px; padding: 0 6px; display: inline-grid; place-items: center; border-radius: 999px; background: ${c.accent}; color: ${c.onAccent}; font-family: ${SANS}; font-size: 14px; line-height: 18px; font-weight: 700; font-variant-numeric: lining-nums tabular-nums; text-decoration: none;">${esc(o.n ?? 2)}</span>`;
}

// ----------------------------------------------------------------------------------------------- 10. Status pill
/** status: danger | pending | success | info. Icon + word + tint + edge, 28 tall (§3.4). */
export function statusPill(o = {}) {
  const c = P(o), s = o.status || 'pending', [fg, bg, bd] = c[s];
  const ico = { danger: 'circle-alert', pending: 'clock', success: 'check', info: 'info' }[s];
  const word = o.label || { danger: 'Gagal disimpan', pending: 'Menunggu persetujuan', success: 'Disetujui', info: 'Disarankan' }[s];
  return `<span style="box-sizing: border-box; height: 28px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border-radius: 6px; border: 1px solid ${bd}; background: ${bg}; color: ${fg}; font-family: ${SANS}; font-size: 14px; line-height: 18px; font-weight: 600; white-space: nowrap;">${ic(ico, 16)}${esc(word)}</span>`;
}

// ----------------------------------------------------------------------------------------------- 11. Notice row
/** 48 tall, full width under the top bar, one per screen. kind: pending | info. pad: page padding (20 / 32 / 48). */
export function noticeRow(o = {}) {
  const c = P(o), k = o.kind || 'pending', [fg, bg, bd] = c[k], pad = o.pad ?? 48;
  const lead = o.lead || '2 usulan menunggu persetujuan Anda';
  const rest = o.rest || 'Kirana, anak Citra, dan tanggal lahir H. Bapak Rahman, diusulkan oleh Budi';
  return `<div role="status" style="box-sizing: border-box; min-height: 48px; width: 100%; display: flex; align-items: center; gap: 12px; padding: 4px ${Math.max(pad - 8, 8)}px 4px ${pad}px; background: ${bg}; border-bottom: 1px solid ${bd}; font-family: ${SANS}; font-size: 14px; line-height: 20px;">
  <span style="display: flex; color: ${fg};">${ic(k === 'pending' ? 'clock' : 'info', 20)}</span>
  <p style="margin: 0; flex: 1 1 auto; min-width: 0; color: ${fg}; font-weight: 600;">${esc(lead)}<span style="font-weight: 400; color: ${c.inkSoft};"> · ${esc(rest)}</span></p>
  ${button({ theme: o.theme, size: 40, label: o.action || 'Tinjau' })}
  ${iconButton({ theme: o.theme, size: 40, label: 'Tutup pemberitahuan', icon: 'x', color: c.inkSoft })}
</div>`;
}

// ----------------------------------------------------------------------------------------------- 12. Toast
/**
 * kind: ok | error | info. Inverse surface, min 56, max 480. With "Urungkan": 8 s; errors stay until closed (x).
 * action: false = no action. Padding 16 on both sides without an action (§12.7), 4px 8px 4px 16px with one; the close
 * button's negative right margin equals the right padding, so its 48 px target always ends at the toast's edge.
 */
export function toast(o = {}) {
  const c = P(o), k = o.kind || 'ok';
  const icoColor = k === 'error' ? c.toastErr : k === 'ok' ? c.toastOk : c.toastInk;
  const ico = k === 'error' ? 'circle-alert' : k === 'ok' ? 'check' : 'info';
  const text = o.text || (k === 'error' ? 'Gagal disimpan. Periksa koneksi, lalu coba lagi.' : 'Gilang ditambahkan');
  const action = o.action === false ? '' : `<button type="button" class="k-btn-text" style="box-sizing: border-box; height: 48px; margin: 0; padding: 0 8px; border: 0; background: transparent; color: ${c.toastInk}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; white-space: nowrap; cursor: pointer;"${o.onClick ? ` onClick="${o.onClick}"` : ''}>${esc(o.action || (k === 'error' ? 'Coba lagi' : 'Urungkan'))}</button>`;
  const close = k === 'error' || o.close ? `<button type="button" aria-label="Tutup" style="box-sizing: border-box; width: 48px; height: 48px; margin: 0 ${action ? -8 : -16}px 0 0; padding: 0; display: inline-grid; place-items: center; flex: none; border: 0; border-radius: 10px; background: transparent; color: ${c.toastInk}; cursor: pointer;">${ic('x', 20)}</button>` : '';
  const pad = action ? '4px 8px 4px 16px' : '4px 16px';
  return `<div role="status"${o.cls ? ` class="${o.cls}"` : ''} style="box-sizing: border-box; min-height: 56px; max-width: 480px; display: inline-flex; align-items: center; gap: 12px; padding: ${pad}; border-radius: 10px; background: ${c.toastBg}; color: ${c.toastInk}; box-shadow: ${c.shadow}; font-family: ${SANS}; font-size: 16px; line-height: 22px;${o.style ? ' ' + o.style : ''}">
  <span style="display: flex; color: ${icoColor};">${ic(ico, 20)}</span>
  <span style="flex: 1 1 auto; min-width: 0; padding: 8px 0;">${esc(text)}</span>${action}${close}
</div>`;
}

// ----------------------------------------------------------------------------------------------- Scrim (§12.7)
/**
 * The backdrop behind a dialog, a modal sheet or a drawer: --scrim, rgb(20 32 26 / 0.4) light, rgb(0 0 0 / 0.6)
 * Teduh, no blur, z overlay 50. A full-cover aria-hidden layer placed right before the dialog or sheet inside the
 * frame (position: relative). as: 'style' returns only the style string. The lightbox keeps its own full backdrop.
 */
export const SCRIM = { light: 'rgb(20 32 26 / 0.4)', dark: 'rgb(0 0 0 / 0.6)' };
export function scrim(o = {}) {
  const st = `position: absolute; inset: 0; z-index: 50; background: ${SCRIM[o.theme === 'dark' ? 'dark' : 'light']};`;
  if (o.as === 'style') return st;
  return `<div aria-hidden="true"${o.cls ? ` class="${o.cls}"` : ''} style="${st}${o.style ? ' ' + o.style : ''}"></div>`;
}

// ----------------------------------------------------------------------------------------------- 13 / 34. Dialog, ConfirmDialog
/**
 * width 560 (forms) or 440 (confirm). Title h3 20/26 700, body, footer with the action on the right.
 * destructive: outline danger action (never a red fill). Below 760 a form dialog becomes a full-height sheet.
 * backdrop: true returns the modal layer for a frame: scrim() + the dialog centred over it (z modal 60).
 */
export function dialog(o = {}) {
  const c = P(o), w = o.width || 560;
  const title = o.title || 'Ubah data Ahmad Rahman';
  const body = o.body || `<p style="margin: 0; font-size: 16px; line-height: 24px; color: ${c.inkSoft};">Isi dialog.</p>`;
  const act = o.destructive ? button({ theme: o.theme, variant: 'danger', label: o.action || 'Arsipkan', icon: o.actionIcon || 'archive' })
    : button({ theme: o.theme, variant: 'filled', label: o.action || 'Simpan' });
  const box = `<div role="dialog" aria-modal="true" aria-labelledby="${o.id || 'dlg'}-t" style="box-sizing: border-box; width: ${w}px; max-width: 100%; display: flex; flex-direction: column; border: 1px solid ${c.border}; border-radius: 16px; background: ${c.float}; box-shadow: ${c.shadow}; font-family: ${SANS}; color: ${c.ink}; overflow: hidden;">
  <div style="display: flex; align-items: flex-start; gap: 16px; padding: 20px 16px 0 24px;">
    <h3 id="${o.id || 'dlg'}-t" style="margin: 0; padding-top: 4px; flex: 1 1 auto; font-size: 20px; line-height: 26px; font-weight: 700;">${esc(title)}</h3>
    ${o.close === false ? '' : iconButton({ theme: o.theme, label: 'Tutup', icon: 'x', inFloat: true })}
  </div>
  <div style="display: flex; flex-direction: column; gap: 16px; padding: 16px 24px 24px;">${body}</div>
  <div style="display: flex; justify-content: flex-end; gap: 8px; padding: 16px 24px; border-top: 1px solid ${c.border};">${button({ theme: o.theme, label: o.cancel || 'Batal' })}${act}</div>
</div>`;
  if (!o.backdrop) return box;
  return `${scrim({ theme: o.theme })}<div style="position: absolute; inset: 0; z-index: 60; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 24px;">${box}</div>`;
}

// ----------------------------------------------------------------------------------------------- 14. Bottom sheet
/**
 * Phone 390. detent: peek (200) | half (422 = 50 % of 844) | full (776 = 92 %). Moves by translateY only.
 * content: inner HTML (scrolls in half/full); footer: sticky footer HTML (e.g. addFooter(), composerFooter()).
 * backdrop: true for a modal sheet (composer, menus as sheets, confirm on phone): scrim() first, the sheet above it.
 * The person sheet (peek, half) is not modal and has no scrim: the tree stays live behind it.
 */
export const SHEET = { peek: 200, half: 422, full: 776 };
export function sheet(o = {}) {
  const c = P(o), h = SHEET[o.detent || 'half'];
  return `${o.backdrop ? scrim({ theme: o.theme }) : ''}<div role="dialog"${o.backdrop ? ' aria-modal="true"' : ''} aria-label="${esc(o.label || 'Ahmad Rahman')}" style="position: absolute; left: 0; right: 0; bottom: 0;${o.backdrop ? ' z-index: 50;' : ''} box-sizing: border-box; height: ${h}px; display: flex; flex-direction: column; border: 1px solid ${c.border}; border-bottom: 0; border-radius: 16px 16px 0 0; background: ${c.float}; box-shadow: ${c.shadow}; font-family: ${SANS}; color: ${c.ink}; overflow: hidden;${o.cls ? '' : ''}"${o.cls ? ` class="${o.cls}"` : ''}>
  <div aria-hidden="true" style="flex: none; height: 24px; display: flex; align-items: center; justify-content: center;"><span style="display: block; width: 40px; height: 4px; border-radius: 2px; background: ${c.control};"></span></div>
  <div style="flex: 1 1 auto; min-height: 0; overflow: ${o.detent === 'peek' ? 'hidden' : 'auto'}; display: flex; flex-direction: column; gap: ${o.detent === 'peek' ? 4 : 16}px; padding: 0 20px ${o.detent === 'peek' ? 12 : 16}px;">${o.content || ''}</div>${o.footer || ''}
</div>`;
}

// ----------------------------------------------------------------------------------------------- 23. Sheet add footer (phone)
/**
 * 2 x 2 grid of 48 outline buttons (half and full detents); at peek: one outline "Tambah keluarga". A disabled
 * "Orang tua" shows its reason as a second line, also its aria-describedby (id `${id}-why`, default "add-why").
 */
export function addFooter(o = {}) {
  const c = P(o), who = o.who || 'Ahmad';
  if (o.peek) return `<div style="flex: none; padding: 0 20px 16px;">${button({ theme: o.theme, label: 'Tambah keluarga', icon: 'plus', full: true })}</div>`;
  const b = (icn, label, dis, reason) => button({ theme: o.theme, label, icon: icn, full: true, state: dis ? 'disabled' : 'default', reason: dis ? reason : null, reasonId: dis ? `${o.id || 'add'}-why` : null, style: `justify-content: flex-start; padding-left: 12px; padding-right: 12px;${dis ? '' : ' height: auto; min-height: 48px;'}` });
  return `<div style="flex: none; display: flex; flex-direction: column; gap: 12px; padding: 16px 20px 20px; border-top: 1px solid ${c.border}; background: ${c.float};">
  <p style="margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.inkSoft};">Tambah keluarga untuk ${esc(who)}</p>
  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;">${b('arrow-up', 'Orang tua', o.parentsFull !== false, 'Ayah dan ibu sudah ada')}${b('heart', 'Pasangan')}${b('arrow-down', 'Anak')}${b('arrow-left-right', 'Saudara')}</div>
</div>`;
}

// ----------------------------------------------------------------------------------------------- Composer footer (§12.8)
/**
 * The RelativeComposer's sticky footer: desktop (inside the 400 panel, surface) or phone (sheet, float surface).
 * preview: the preview sentence ("Gilang akan menjadi anak ke-5 dari Ahmad Rahman & Rina."), 14/20 --ink-soft, 2-line
 * clamp, aria-live polite, directly above the buttons; '' = no name typed yet: "Tulis nama untuk melihat pratinjau."
 * in --muted; not passed = no line (the footer of the Composer board as built). approval: a note joined after " · "
 * ("Admin akan meninjau"). hint (desktop): "Ctrl + Enter untuk menyimpan" left of the buttons (false = none); it fits
 * beside a submit up to "Kirim usulan" (about 140 px): pass hint: false with a longer one ("Tambah pasangan").
 * action: the filled submit ("Tambah anak", "Kirim usulan"); actionState 'disabled' + reason: the reason sits as a
 * 14 px line under the buttons (aria-hidden, id `${id}-why`, id default "komposer") and the submit names it in
 * aria-describedby; that submit is aria-disabled="true" and keeps its k- class (§12.12). Disabled with no reason:
 * `disabled`, no k- class.
 * Phone: the buttons are 56 and share the width (flex 1 1 0).
 */
export function composerFooter(o = {}) {
  const c = P(o), t = o.theme, phone = !!o.phone, id = o.id || 'komposer';
  const dis = o.actionState === 'disabled';
  const why = dis && o.reason ? `${id}-why` : null;
  const grow = phone ? ' flex: 1 1 0;' : '';
  const size = phone ? 56 : 48;
  const cancel = button({ theme: t, size, label: o.cancel || 'Batal', style: grow.trim() || undefined });
  const submit = button({ theme: t, size, variant: 'filled', label: o.action || 'Tambah anak', state: dis ? 'disabled' : 'default', describedBy: why || undefined, style: grow.trim() || undefined });
  let line = '';
  if (o.preview !== undefined && o.preview !== null && o.preview !== false) {
    const empty = o.preview === '';
    const txt = (empty ? 'Tulis nama untuk melihat pratinjau.' : o.preview) + (o.approval ? ` · ${o.approval}` : '');
    line = `<p aria-live="polite" style="margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; line-height: 20px; color: ${empty ? c.muted : c.inkSoft};">${esc(txt)}</p>`;
  }
  const reason = why ? `<p id="${why}" aria-hidden="true" style="margin: 0; font-size: 14px; line-height: 20px; color: ${c.muted}; text-align: right;">${esc(o.reason)}</p>` : '';
  if (phone) {
    const row = `<div style="display: flex; align-items: center; gap: 8px;">${cancel}${submit}</div>`;
    if (!line && !reason) return `<div style="flex: none; box-sizing: border-box; height: 72px; display: flex; align-items: center; gap: 8px; padding: 0 20px; border-top: 1px solid ${c.border}; background: ${c.float};">${cancel}${submit}</div>`;
    return `<div style="flex: none; box-sizing: border-box; min-height: 72px; display: flex; flex-direction: column; justify-content: center; gap: 8px; padding: 12px 20px 8px; border-top: 1px solid ${c.border}; background: ${c.float};">
  ${line}${row}${reason}
</div>`;
  }
  const hint = o.hint === false ? '<span style="flex: 1 1 auto;"></span>' : `<p style="margin: 0; flex: 1 1 auto; min-width: 0; font-size: 14px; line-height: 20px; color: ${c.muted};"><span style="white-space: nowrap;">Ctrl + Enter</span><br><span style="white-space: nowrap;">untuk menyimpan</span></p>`;
  return `<div style="flex: none; box-sizing: border-box; min-height: 72px; display: flex; flex-direction: column; justify-content: center; gap: 8px; padding: 12px 16px 12px 24px; border-top: 1px solid ${c.border}; background: ${c.surface};">
  ${line}<div style="display: flex; align-items: center; gap: 12px; min-height: 48px;">${hint}<div style="flex: none; display: flex; align-items: center; gap: 8px;">${cancel}${submit}</div></div>${reason}
</div>`;
}

// ----------------------------------------------------------------------------------------------- 15. Menu / popover
/** rows 48; items: [{icon, label, danger?, sep?, kbd?, checked?, disabled?}]. Menus radius 10; popovers 16 (title + close). A disabled row is --muted with no k- class. */
export function menu(o = {}) {
  const c = P(o);
  const items = o.items || [
    { icon: 'users', label: 'Anggota' }, { icon: 'printer', label: 'Cetak poster' }, { icon: 'file-down', label: 'Ekspor GEDCOM' },
    { sep: true }, { icon: 'user-plus', label: 'Tambah orang tanpa hubungan' }, { icon: 'archive', label: 'Tampilkan arsip' }, { icon: 'settings', label: 'Pengaturan pohon' },
  ];
  const rows = items.map((it, i) => it.sep ? `<div role="separator" style="height: 1px; margin: 4px 0; background: ${c.border};"></div>` :
    `<button type="button" role="menuitem${it.checked != null ? 'radio' : ''}"${it.checked != null ? ` aria-checked="${!!it.checked}"` : ''}${it.disabled ? ' disabled' : ' class="k-row"'} style="box-sizing: border-box; width: 100%; height: 48px; margin: 0; padding: 0 12px; display: flex; align-items: center; gap: 12px; border: 0; border-radius: 6px; background: ${o.hoverIndex === i ? c.floatHover : 'transparent'}; color: ${it.disabled ? c.muted : it.danger ? c.danger[0] : c.ink}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 400; text-align: left; cursor: ${it.disabled ? 'not-allowed' : 'pointer'};">${it.icon ? `<span style="display: flex; color: ${it.disabled ? c.muted : it.danger ? c.danger[0] : c.inkSoft};">${ic(it.icon, 20)}</span>` : ''}<span style="flex: 1 1 auto;">${esc(it.label)}</span>${it.checked ? `<span style="display: flex; color: ${c.link};">${ic('check', 20)}</span>` : ''}</button>`).join('\n  ');
  return `<div role="menu" aria-label="${esc(o.label || 'Menu lainnya')}" class="k-float${o.cls ? ' ' + o.cls : ''}" style="box-sizing: border-box; width: ${o.width || 320}px; padding: 8px; display: flex; flex-direction: column; border: 1px solid ${c.border}; border-radius: 10px; background: ${c.float}; box-shadow: ${c.shadow}; font-family: ${SANS};">
  ${rows}
</div>`;
}
export function popover(o = {}) {
  const c = P(o);
  return `<div role="dialog" aria-labelledby="${o.id || 'pop'}-t" class="k-float" style="box-sizing: border-box; width: ${o.width || 400}px; display: flex; flex-direction: column; border: 1px solid ${c.border}; border-radius: 16px; background: ${c.float}; box-shadow: ${c.shadow}; font-family: ${SANS}; color: ${c.ink};">
  <div style="display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 20px; border-bottom: 1px solid ${c.border};">
    <h3 id="${o.id || 'pop'}-t" style="margin: 0; flex: 1 1 auto; font-size: 20px; line-height: 26px; font-weight: 700;">${esc(o.title || 'Keterangan')}</h3>${iconButton({ theme: o.theme, size: o.dense ? 40 : 48, label: 'Tutup', icon: 'x', inFloat: true })}
  </div>
  <div style="display: flex; flex-direction: column; padding: ${o.pad ?? '12px 20px 16px'};">${o.content || ''}</div>${o.footer || ''}
</div>`;
}

// ----------------------------------------------------------------------------------------------- 26. Legend ("Keterangan")
/**
 * audience (§11.13, §12.17): member (Pemilik, Kontributor; default) | pembaca | public (share link) | redacted (either
 * of the last two). Members see every row; Pembaca and public legends list only what that audience can see, so they
 * lose "Bercerai", "Anak angkat", "Anak asuh", "Belum diisi" and "Usulan, menunggu persetujuan". Gated rows (asuh,
 * kembar, belum diketahui siapa) carry the "Menyusul (tahap 8)" tag only on review boards (gates: true); in the
 * shipped app they are hidden until their commit.
 * fill (§12.16): the surface the glyphs sit on, as legendGlyph: default 'float' (the popover). bare: true returns the
 * list alone (no popover chrome) for a phone sheet (fill 'surface') or a legend drawn on the canvas (fill 'bg').
 */
export function legend(o = {}) {
  const c = P(o), red = ['redacted', 'pembaca', 'public'].includes(o.audience), t = o.theme || 'light';
  const fill = fillHex(o.fill || 'float', t);
  const rows = [
    ['descent', 'Garis keturunan'], ['couple', 'Menikah'], ['divorce', 'Bercerai', 'member'], ['widowed', 'Pernikahan berakhir karena wafat'],
    ['coparent', 'Orang tua bersama, tanpa garis pernikahan'], ['adopted', 'Anak angkat', 'member'], ['raised', 'Anak asuh', 'member', 'gate'],
    ['twins', 'Kembar', null, 'gate'], ['deceased', 'Sudah wafat (bingkai ganda)'], ['gender', 'Laki-laki kotak, perempuan bulat, belum diisi belah ketupat'],
    ['pending', 'Usulan, menunggu persetujuan', 'member'], ['placeholder', 'Belum diisi', 'member'], ['placeholderPerson', 'Belum diketahui siapa', null, 'gate'],
    ['reference', 'Sudah tampil di tempat lain'], ['path', 'Jalur orang terpilih'],
  ].filter((r) => !(red && r[2] === 'member')).filter((r) => o.gates !== false || !r[3]);
  const g3 = `<span style="display: flex; gap: 4px; align-items: center; width: 48px; justify-content: center;">${glyph('male', 16, t)}${glyph('female', 16, t)}${glyph('empty', 16, t)}</span>`;
  const phGlyph = `<span style="display: flex; width: 48px; justify-content: center; color: ${c.muted};">${ic('circle-help', 16)}</span>`;
  const li = rows.map(([k, label, , gate]) => {
    const gl = k === 'gender' ? g3 : k === 'placeholderPerson' ? phGlyph : legendGlyph(k, t, fill); // casing, ring and "Sudah tampil" card fill take the surface under them (§12.16)
    // §12.18: the marriage ended by death carries its "hingga 2015" chip beside the glyph, as Keterangan draws it
    const chipW = k === 'widowed' ? `<span style="box-sizing: border-box; height: 24px; flex: none; display: inline-flex; align-items: center; padding: 0 8px; border-radius: 6px; background: ${c.surface}; border: 1px solid ${c.border}; font-size: 14px; line-height: 18px; font-weight: 600; color: ${c.inkSoft}; white-space: nowrap; font-variant-numeric: lining-nums tabular-nums;">hingga 2015</span>` : '';
    return `<li style="display: flex; align-items: center; gap: 12px; min-height: 36px;">${gl}${chipW}<span style="flex: 1 1 auto;${chipW ? ' min-width: 0; text-wrap: pretty;' : ''} font-size: 14px; line-height: 20px; color: ${c.ink};">${esc(label)}</span>${gate ? tag({ theme: o.theme, kind: 'gate' }) : ''}</li>`;
  }).join('\n    ');
  const ul = `<ul style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px;">\n    ${li}\n  </ul>`;
  if (o.bare) return ul.replace('list-style: none;', `list-style: none; font-family: ${SANS};`);
  return popover({ theme: o.theme, title: 'Keterangan', width: o.width || 400, id: 'legend', content: ul });
}

// ----------------------------------------------------------------------------------------------- 16. Card
/** padding 16, radius 10. interactive: 1.5 control edge (an <a> or <button>); static: 1 px border. */
export function card(o = {}) {
  const c = P(o), inter = !!o.interactive;
  const inner = o.content || `<h3 style="margin: 0; font-size: 20px; line-height: 26px; font-weight: 700; color: ${c.ink};">Keluarga Besar Rahman</h3><p style="margin: 0; font-size: 14px; line-height: 20px; color: ${c.muted};">12 orang · 4 generasi · Diubah 2 jam lalu</p>`;
  const st = `box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; padding: 16px; border: ${inter ? `1.5px solid ${o.state === 'hover' ? c.inkSoft : c.control}` : `1px solid ${c.border}`}; border-radius: 10px; background: ${inter && o.state === 'hover' ? c.surface2 : c.surface}; color: ${c.ink}; font-family: ${SANS}; text-decoration: none;${o.width ? ` width: ${o.width}px;` : ''}`;
  return inter ? `<a href="${o.href || '#'}" class="k-btn" style="${st}">${inner}</a>` : `<div style="${st}">${inner}</div>`;
}

// ----------------------------------------------------------------------------------------------- 18. Avatar (panel) 64
/** gender shape (§3.6), initials Atkinson 22/700 in the edge colour on the tint. Never a photo slot on boards. */
export function avatar(o = {}) {
  const c = P(o), g = o.gender || 'male', [fill, edge] = c.gender[g], s = o.size || 64;
  return `<span aria-hidden="true" style="box-sizing: border-box; width: ${s}px; height: ${s}px; flex: none; display: inline-grid; place-items: center; border: 1.5px solid ${edge}; border-radius: ${g === 'female' ? '999px' : '10px'}; background: ${fill}; color: ${edge}; font-family: ${SANS}; font-size: 22px; line-height: 24px; font-weight: 700;">${esc(o.initials || 'AR')}</span>`;
}

// ----------------------------------------------------------------------------------------------- 17. Person row
/**
 * 56 tall: glyph 24 + name 16/600 (1 line, ellipsis) + meta 14 right (tabular). Tap selects and centres.
 * state: default | hover | selected | focus | disabled (name --muted). A disabled row shows its reason in meta ("Tidak
 * bisa: keturunan Nadia"): it is aria-disabled="true", keeps k-row (focus ring, no hover) and names the meta in
 * aria-describedby (aria-hidden, id reasonId, default "why-" + the name); a disabled row without meta gets
 * `disabled` and no k- class (§12.12).
 */
export function personRow(o = {}) {
  const c = P(o), st = o.state || 'default', dis = st === 'disabled';
  const why = dis && o.meta ? o.reasonId || 'why-' + slugOf(o.name || 'Budi') : null;
  const bg = st === 'hover' ? c.surface2 : st === 'selected' ? c.tint : 'transparent';
  return `<button type="button"${why ? ` aria-disabled="true" aria-describedby="${why}" class="k-row"` : dis ? ' disabled' : ' class="k-row"'} title="${esc(o.name || 'Budi')}" style="box-sizing: border-box; width: 100%; height: 56px; margin: 0; padding: 0 12px; display: flex; align-items: center; gap: 12px; border: 0; border-radius: 10px; background: ${bg}; color: ${dis ? c.muted : c.ink}; font-family: ${SANS}; text-align: left; cursor: ${dis ? 'not-allowed' : 'pointer'};${st === 'focus' ? ' ' + FOCUS(c) : ''}">${glyph(o.gender || 'male', 24, o.theme || 'light')}<span style="flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 16px; line-height: 20px; font-weight: 600;">${esc(o.name || 'Budi')}</span>${o.meta ? `<span${why ? ` id="${why}" aria-hidden="true"` : ''} style="flex: none; font-size: 14px; line-height: 20px; color: ${o.metaColor || c.muted}; font-variant-numeric: lining-nums tabular-nums; white-space: nowrap;">${esc(o.meta)}</span>` : ''}${o.icon ? `<span style="display: flex; color: ${o.iconColor || c.link};">${ic(o.icon, 16)}</span>` : ''}</button>`;
}
/** A titled group of person rows (panel, sheet). sub: optional subgroup label inside ("dengan Nadia"). */
export function rowGroup(o = {}) {
  const c = P(o);
  const parts = (o.groups || [{ rows: o.rows || [] }]).map((g) => `${g.sub ? `<p style="margin: 8px 0 0 12px; font-size: 14px; line-height: 20px; color: ${c.muted};">${esc(g.sub)}</p>` : ''}${g.rows.map((r) => personRow(Object.assign({ theme: o.theme }, r))).join('')}`).join('');
  const empty = o.empty ? `<p style="margin: 0; padding: 0 12px; min-height: 48px; display: flex; align-items: center; gap: 8px; font-size: 16px; line-height: 24px; color: ${c.muted};">Belum ada <a href="#" style="color: ${c.link}; font-weight: 600;">Tambah</a></p>` : '';
  return `<section style="display: flex; flex-direction: column; gap: 0;${o.bleed ? ' margin: 0 -12px;' : ''}"><h4 style="margin: 0 0 4px 12px; font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.muted};">${esc(o.title || 'Anak')}</h4>${parts}${empty}</section>`;
}

// ----------------------------------------------------------------------------------------------- panel header (§9.2)
/** Docked panel (400, surface, 1 px border left, no shadow). Ahmad Rahman by default (BOARDS §1.2-1.3). */
export function panel(o = {}) {
  const c = P(o), t = o.theme;
  const head = `<div style="display: flex; flex-direction: column; gap: 12px;">
    <p style="margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.link};">${esc(o.relation || 'Ayah Citra')}</p>
    <div style="display: flex; align-items: center; gap: 16px;">${avatar({ theme: t, gender: o.gender || 'male', initials: o.initials || 'AR' })}<h2 style="margin: 0; font-family: ${SERIF}; font-size: 24px; line-height: 30px; font-weight: 600; color: ${c.ink}; text-wrap: balance;">${esc(o.name || 'Ahmad Rahman')}</h2></div>
    <p style="margin: 0; font-size: 14px; line-height: 20px; color: ${c.inkSoft}; font-variant-numeric: lining-nums tabular-nums;">${esc(o.facts || 'Lahir 2 November 1965 · 61 tahun · Anak ke-1 dari 2 · Laki-laki')}</p>
    <div style="display: flex; align-items: center; gap: 8px;">${button({ theme: t, size: 40, label: 'Ubah', icon: 'pencil' })}${button({ theme: t, size: 40, variant: 'text', label: 'Buka profil', href: '#' })}<span style="flex: 1 1 auto;"></span>${iconButton({ theme: t, size: 40, label: 'Tindakan lain untuk Ahmad Rahman', icon: 'ellipsis' })}</div>
  </div>`;
  const groups = o.groups || [
    { title: 'Orang tua', rows: [{ name: 'H. Bapak Rahman', meta: '1940–2015' }, { name: 'Hj. Ibu Siti', gender: 'female', meta: '± 1943–2020' }] },
    { title: 'Pasangan, urut pernikahan', rows: [{ name: 'Nadia', gender: 'female', meta: 'ke-1 · menikah 1990, bercerai 2001' }, { name: 'Rina', gender: 'female', meta: 'ke-2 · menikah 2003' }] },
    { title: 'Anak', groups: [{ sub: 'dengan Nadia', rows: [{ name: 'Budi', meta: 'lahir 1992' }, { name: 'Citra', gender: 'female', meta: 'lahir 1994' }] }, { sub: 'dengan Rina', rows: [{ name: 'Eka', gender: 'female', meta: 'lahir 2005' }, { name: 'Fajar', meta: 'anak angkat · lahir 2008' }] }] },
    { title: 'Saudara', rows: [{ name: 'Dewi Rahman, S.Pd.', gender: 'female', meta: 'adik' }] },
  ];
  return `<aside aria-label="${esc(o.name || 'Ahmad Rahman')}" style="box-sizing: border-box; width: 400px; ${o.height ? `height: ${o.height}px; ` : ''}display: flex; flex-direction: column; gap: 24px; padding: 24px; background: ${c.surface}; border-left: 1px solid ${c.border}; font-family: ${SANS}; color: ${c.ink}; overflow: hidden;">
  ${head}
  <div style="display: flex; flex-direction: column; gap: 16px; margin: 0 -12px;">${groups.map((g) => rowGroup(Object.assign({ theme: t }, g)).replace('margin: 0 0 4px;', 'margin: 0 0 4px 12px;')).join('')}</div>
</aside>`;
}

// ----------------------------------------------------------------------------------------------- 22. Context bar (desktop canvas)
/**
 * 64 tall (buttons 48), docked bottom-centre 16 px above the canvas edge. The only add entry on the desktop canvas.
 * parentsFull: "Orang tua" is disabled and shows its reason as a visible second line inside the 48 px button
 * (label 16/20 over reason 14/18 --muted, padding 0 16 0 12; §12.7, as Fondasi primitive 22), named again in
 * aria-describedby (id `${id}-why`; id default "ctx", unique per board). reason: the line (default "Ayah dan ibu
 * sudah ada"). Never a title tooltip only.
 */
export function contextBar(o = {}) {
  const c = P(o), t = o.theme, id = o.id || 'ctx';
  const parents = o.parentsFull
    ? button({ theme: t, label: 'Orang tua', icon: 'arrow-up', state: 'disabled', reason: o.reason || 'Ayah dan ibu sudah ada', reasonId: `${id}-why`, reasonFit: true })
    : button({ theme: t, label: 'Orang tua', icon: 'arrow-up' });
  return `<div role="toolbar" aria-label="Tambah keluarga untuk ${esc(o.who || 'Ahmad')}"${o.cls ? ` class="${o.cls}"` : ''} style="box-sizing: border-box; height: 64px; display: inline-flex; align-items: center; gap: 8px; padding: 0 8px 0 16px; border: 1.5px solid ${c.control}; border-radius: 16px; background: ${c.float}; box-shadow: ${c.shadow}; font-family: ${SANS};">
  <span style="margin-right: 8px; font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.inkSoft}; white-space: nowrap;">Tambah untuk ${esc(o.who || 'Ahmad')}:</span>
  ${parents}${button({ theme: t, label: 'Pasangan', icon: 'heart' })}${button({ theme: t, label: 'Anak', icon: 'arrow-down' })}${button({ theme: t, label: 'Saudara', icon: 'arrow-left-right' })}
</div>`;
}

// ----------------------------------------------------------------------------------------------- 24. Zoom bar
/**
 * 48 tall: minus, readout "100%" (56, tabular; none below 760), plus, maximize "Lihat semua". "Ke Anda" beside it.
 * Inner buttons radius 6 (§12.7). disabled: ['minus'] at the smallest zoom, ['plus'] at the largest (icon --muted,
 * no k- class).
 */
export function zoomBar(o = {}) {
  const c = P(o), t = o.theme, off = o.disabled || [];
  const ib = (icn, label) => { const dis = off.includes(icn); return `<button type="button" aria-label="${label}"${dis ? ' disabled' : ' class="k-icon"'} style="box-sizing: border-box; width: 48px; height: 46px; margin: 0; padding: 0; display: inline-grid; place-items: center; border: 0; border-radius: 6px; background: transparent; color: ${dis ? c.muted : c.ink}; cursor: ${dis ? 'not-allowed' : 'pointer'};">${ic(icn, 20)}</button>`; };
  const bar = `<div role="toolbar" aria-label="Perbesaran" style="box-sizing: border-box; height: 48px; display: inline-flex; align-items: center; border: 1.5px solid ${c.control}; border-radius: 10px; background: ${c.float}; box-shadow: ${c.shadow}; font-family: ${SANS};">
  ${ib('minus', 'Perkecil')}${o.readout === false ? '' : `<span aria-live="polite" style="width: 56px; text-align: center; font-size: 14px; line-height: 18px; font-weight: 600; color: ${c.ink}; font-variant-numeric: lining-nums tabular-nums;">${esc(o.k || '100%')}</span>`}${ib('plus', 'Perbesar')}<span aria-hidden="true" style="width: 1px; height: 24px; background: ${c.border};"></span><button type="button" class="k-btn-text" style="box-sizing: border-box; height: 46px; margin: 0; padding: 0 14px 0 12px; display: inline-flex; align-items: center; gap: 8px; border: 0; border-radius: 6px; background: transparent; color: ${c.ink}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 600; white-space: nowrap; cursor: pointer;">${ic('maximize', 20)}Lihat semua</button>
</div>`;
  const keAnda = o.keAnda ? button({ theme: t, label: 'Ke Anda', icon: 'locate-fixed', style: `background: ${c.float}; box-shadow: ${c.shadow};` }) : '';
  return `<div style="display: inline-flex; align-items: center; gap: 8px;">${keAnda}${bar}</div>`;
}

// ----------------------------------------------------------------------------------------------- 27. Search / palette
export function searchPalette(o = {}) {
  const c = P(o), t = o.theme;
  const rows = [{ name: 'Citra', gender: 'female', meta: 'lahir 1994' }, { name: 'Citra Rahman', gender: 'female', meta: 'lahir 1994' }];
  return `<div class="k-float" style="box-sizing: border-box; width: ${o.width || 400}px; display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid ${c.border}; border-radius: 16px; background: ${c.float}; box-shadow: ${c.shadow}; font-family: ${SANS};">
  ${field({ theme: t, kind: 'search', id: o.id || 'cari', label: false, value: 'Cit', state: 'focus' }).replace('<input ', '<input aria-label="Cari nama" ')}
  <p style="margin: 4px 0 0 12px; font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.muted};">2 orang</p>
  <div style="display: flex; flex-direction: column;">${rows.map((r, i) => personRow(Object.assign({ theme: t, state: i === 0 ? 'hover' : 'default' }, r)).replace(`background: ${c.surface2}`, `background: ${c.floatHover}`)).join('')}</div>
</div>`;
}

// ----------------------------------------------------------------------------------------------- 28. Skeleton
/** Shaped like the content; the k-skel opacity pulse (static under reduced motion). Example: two person rows. */
export function skeleton(o = {}) {
  const c = P(o);
  const bar = (w, h, r = 6) => `<span class="k-skel" style="position: relative; display: block; overflow: hidden; width: ${w}; height: ${h}px; border-radius: ${r}px; background: ${c.surface2};"></span>`;
  const row = `<div style="height: 56px; display: flex; align-items: center; gap: 12px; padding: 0 12px;">${bar('24px', 24, 6)}${bar('45%', 16)}<span style="flex: 1 1 auto;"></span>${bar('64px', 14)}</div>`;
  return `<div aria-busy="true" aria-label="Memuat" style="box-sizing: border-box; width: ${o.width || 352}px; display: flex; flex-direction: column;">${bar('120px', 14)}${row}${row}${row}</div>`;
}

// ----------------------------------------------------------------------------------------------- 6.3 GarisKeluarga, 29. Empty state
/**
 * The one ornament (§6.3): a "=" rule, a stem, a bar, three drops ending in a square, a circle and a diamond.
 * on: light (line #56635A at 18 %) | deep (#C6D8CB at 22 %). Sizes: 160 x 108 (cover phone), 360 x 240 (cover desktop,
 * final band), 240 x 160 (empty states). Decorative: aria-hidden; never within 24 px of text.
 */
export function garisKeluarga(o = {}) {
  const w = o.width || 240, h = Math.round(w * 2 / 3);
  const col = o.on === 'deep' ? '#C6D8CB' : o.theme === 'dark' ? '#8C998F' : '#56635A';
  const op = o.on === 'deep' ? 0.22 : 0.18;
  return `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 180 120" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="${op}" style="display: block; flex: none;${o.style ? ' ' + o.style : ''}"><path vector-effect="non-scaling-stroke" d="M24 8.25H156M24 11.75H156M90 12V52M24 52H156M24 52V82M90 52V82M156 52V80"></path><rect vector-effect="non-scaling-stroke" x="13" y="82" width="22" height="22" rx="2"></rect><circle vector-effect="non-scaling-stroke" cx="90" cy="93" r="11"></circle><path vector-effect="non-scaling-stroke" d="M156 80L169 93L156 106L143 93Z"></path></svg>`;
}
/**
 * align: 'center' (default): a page or tab state (StateScreen): the fragment (once per screen), h3, one sentence,
 * one button, centred. 'start': a section's state inside a card or a reading column (§12.7; the person page's
 * Catatan and Lini masa everywhere): left-aligned, no fragment, an optional first line 16/24 600 (title) over the
 * sentence 16/24 --ink-soft, the button below; it fills its column (width 100%) unless width is given.
 * title / text / action: false or '' leaves that part out.
 */
export function emptyState(o = {}) {
  const c = P(o), t = o.theme;
  if (o.align === 'start') {
    const title = o.title === undefined ? 'Belum ada peristiwa lain.' : o.title;
    const text = o.text === undefined ? 'Catat sekolah, pekerjaan, pindah rumah, atau naik haji agar kisahnya lengkap.' : o.text;
    const act = o.action === false || o.action === '' ? '' : `<div>${button({ theme: t, variant: o.variant || 'outline', size: o.size || 48, label: o.action || 'Tambah peristiwa', icon: o.actionIcon === undefined ? 'plus' : o.actionIcon })}</div>`;
    return `<div style="box-sizing: border-box; width: ${o.width ? o.width + 'px' : '100%'}; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; text-align: left; font-family: ${SANS};">
  <div style="display: flex; flex-direction: column; gap: 4px;">${title ? `<p style="margin: 0; font-size: 16px; line-height: 24px; font-weight: 600; color: ${c.ink};">${esc(title)}</p>` : ''}${text ? `<p style="margin: 0; font-size: 16px; line-height: 24px; color: ${c.inkSoft};">${esc(text)}</p>` : ''}</div>
  ${act}
</div>`;
  }
  return `<div style="box-sizing: border-box; width: ${o.width || 440}px; display: flex; flex-direction: column; align-items: center; gap: 24px; padding: 32px 24px; text-align: center; font-family: ${SANS};">
  ${garisKeluarga({ theme: t, width: 240 })}
  <div style="display: flex; flex-direction: column; gap: 8px; align-items: center;">
    <h3 style="margin: 0; font-size: 20px; line-height: 26px; font-weight: 700; color: ${c.ink};">${esc(o.title || 'Belum ada usulan')}</h3>
    <p style="margin: 0; max-width: 40ch; font-size: 16px; line-height: 24px; color: ${c.inkSoft};">${esc(o.text || 'Usulan dari Kontributor akan muncul di sini untuk Anda tinjau.')}</p>
  </div>
  ${button({ theme: t, variant: o.variant || 'outline', label: o.action || 'Kembali ke pohon', icon: o.actionIcon || null })}
</div>`;
}

// ----------------------------------------------------------------------------------------------- 30. Mark and wordmark (§6.2, exact SVG)
export function mark(o = {}) {
  const deep = o.on === 'deep', s = o.size || 32, dark = o.theme === 'dark';
  // light: --accent strokes, --leaf diamond; Teduh: the dark --accent #2B8457 and --leaf #62C281; on deep: --on-deep and #62C281
  const stroke = deep ? '#F1F5EF' : dark ? '#2B8457' : '#175A3E', dia = deep || dark ? '#62C281' : '#2E9150';
  if (s < 24) {
    return `<svg ${o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"'} viewBox="0 0 16 16" width="${s}" height="${s}" style="display: block; flex: none;"><rect x="1" y="2" width="5" height="5" rx="0.75" fill="${stroke}"></rect><circle cx="12.5" cy="4.5" r="2.5" fill="${stroke}"></circle><path d="M6 4.5H10M8 4.5V9.5" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round"></path><path d="M8 9.5 11 12.5 8 15.5 5 12.5Z" fill="${dia}"></path></svg>`;
  }
  return `<svg ${o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"'} viewBox="0 0 32 32" width="${s}" height="${s}" fill="none" stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round" style="display: block; flex: none;"><rect x="2" y="4" width="10" height="10" rx="1.5" stroke-width="2"></rect><circle cx="25" cy="9" r="5" stroke-width="2"></circle><path d="M13 7.5H19M13 10.5H19" stroke-width="1.5"></path><path d="M16 10.5V19" stroke-width="2"></path><path d="M16 19.5 21.5 25 16 30.5 10.5 25Z" fill="${dia}" stroke="none"></path></svg>`;
}
/** The one lock-up: mark 28, gap 10, "Jejak Silsilah" Literata 600 22/24. As a link home (href) or plain. */
export function wordmark(o = {}) {
  const deep = o.on === 'deep', col = deep ? '#F1F5EF' : o.theme === 'dark' ? '#ECF1EC' : '#14201A';
  const inner = `${mark({ on: o.on, size: 28, theme: o.theme })}<span style="font-family: ${SERIF}; font-size: 22px; line-height: 24px; font-weight: 600; letter-spacing: -0.005em; color: ${col}; white-space: nowrap;">Jejak Silsilah</span>`;
  const st = `flex: none; display: inline-flex; align-items: center; gap: 10px; min-height: 48px; text-decoration: none; color: ${col};`;
  return o.href === false ? `<span style="${st}">${inner}</span>` : `<a href="${o.href || '#'}" aria-label="Jejak Silsilah, beranda" style="${st}">${inner}</a>`;
}

// ----------------------------------------------------------------------------------------------- 32. Plan meter
/** 8 px bar + "38 dari 50 orang". From 90 %: pending text + clock "Hampir penuh"; 100 %: lock "Penuh". Never red. */
export function planMeter(o = {}) {
  const c = P(o), n = o.n ?? 38, max = o.max ?? 50, pct = Math.min(100, Math.round(n / max * 100));
  const warn = pct >= 90, full = pct >= 100;
  const fill = warn ? c.pending[2] : c.accent, txt = warn ? c.pending[0] : c.inkSoft;
  const state = full ? `<span style="display: inline-flex; align-items: center; gap: 4px; font-weight: 600;">${ic('lock', 16)}Penuh</span>` : warn ? `<span style="display: inline-flex; align-items: center; gap: 4px; font-weight: 600;">${ic('clock', 16)}Hampir penuh</span>` : '';
  return `<div style="box-sizing: border-box; width: ${o.width || 280}px; display: flex; flex-direction: column; gap: 8px; font-family: ${SANS};">
  <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 14px; line-height: 20px; color: ${txt}; font-variant-numeric: lining-nums tabular-nums;"><span>${n} dari ${max} orang</span>${state}</div>
  <div role="meter" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}" aria-label="Orang di pohon ini" style="height: 8px; border-radius: 999px; background: ${c.surface2}; overflow: hidden;"><div style="width: ${pct}%; height: 8px; border-radius: 999px; background: ${fill};"></div></div>
</div>`;
}

// ----------------------------------------------------------------------------------------------- 33. RadioCard
/**
 * The hidden full-card radio has font-size 16px (§12.7: no small input). text: the second line; '' (or null) gives
 * no second line (the default sample price shows only when text is not passed at all).
 */
export function radioCard(o = {}) {
  const c = P(o), on = !!o.selected;
  const text = o.text === undefined ? 'Rp 249.000 per tahun · setara Rp 20.750 per bulan' : o.text;
  return `<label style="position: relative; box-sizing: border-box; min-height: 48px; display: flex; align-items: flex-start; gap: 12px; padding: 16px; border: 1.5px solid ${on ? c.accent : c.control}; border-radius: 10px; background: ${c.surface}; box-shadow: ${on ? `0 0 0 1.5px ${c.accent}` : 'none'}; font-family: ${SANS}; color: ${c.ink}; cursor: pointer;${o.width ? ` width: ${o.width}px;` : ''}"><input type="radio" name="${o.group || 'rc'}"${on ? ' checked' : ''} style="position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; font-size: 16px; cursor: pointer;"><span style="flex: 1 1 auto; display: flex; flex-direction: column; gap: 4px;"><span style="font-size: 16px; line-height: 20px; font-weight: 600;">${esc(o.title || 'Keluarga · tahunan')}</span>${text ? `<span style="font-size: 14px; line-height: 20px; color: ${c.inkSoft}; font-variant-numeric: lining-nums tabular-nums;">${esc(text)}</span>` : ''}</span>${on ? `<span style="flex: none; display: inline-flex; align-items: center; gap: 4px; font-size: 14px; line-height: 20px; font-weight: 600; color: ${c.link};">${ic('check', 16)}Dipilih</span>` : ''}</label>`;
}

// ----------------------------------------------------------------------------------------------- 35. Lightbox
export function lightbox(o = {}) {
  return `<div role="dialog" aria-label="${esc(o.label || 'Pindaian dokumen')}" style="position: relative; box-sizing: border-box; width: ${o.width || 560}px; height: ${o.height || 360}px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 56px 64px 24px; background: #14201A; font-family: ${SANS};">
  <button type="button" aria-label="Tutup" style="position: absolute; top: 8px; right: 8px; box-sizing: border-box; width: 48px; height: 48px; margin: 0; padding: 0; display: grid; place-items: center; border: 0; border-radius: 10px; background: transparent; color: #FFFFFF; cursor: pointer;">${ic('x', 24)}</button>
  <div data-picture-slot="contain" style="width: 100%; flex: 1 1 auto; min-height: 0; background: #34433A; color: #FFFFFF; display: grid; place-items: center; font-size: 14px; line-height: 20px;">${esc(o.slot || 'Pindaian dokumen')}</div>
  <p style="margin: 0; font-size: 14px; line-height: 20px; color: #FFFFFF;">${esc(o.caption || '[KETERANGAN FOTO]')}</p>
</div>`;
}

// ----------------------------------------------------------------------------------------------- top bar (§9.2)
/**
 * Desktop 64 (dense 40 buttons, fine pointer): wordmark, tree switcher, "12 orang", search 320, "Usulan" + count,
 * "Undang" (owner/editors, from 1024), "Bagikan", the filled "Tambah orang", the overflow menu, the account menu.
 * Phone 56: the mark (wordmark under 360), tree switcher, search, overflow. role: pemilik | kontributor | pembaca.
 */
export function topBar(o = {}) {
  const c = P(o), t = o.theme, role = o.role || 'pemilik';
  if (o.phone) {
    return `<header style="box-sizing: border-box; height: 56px; width: 100%; display: flex; align-items: center; gap: 4px; padding: 0 4px 0 12px; background: ${c.surface}; border-bottom: 1px solid ${c.border}; font-family: ${SANS};">
  <a href="#" aria-label="Jejak Silsilah, beranda" style="display: inline-grid; place-items: center; width: 48px; height: 48px; flex: none;">${mark({ size: 28, theme: t })}</a>
  <button type="button" class="k-btn-text" style="box-sizing: border-box; height: 48px; min-width: 0; flex: 1 1 auto; margin: 0; padding: 0 8px; display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent; color: ${c.ink}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 700; cursor: pointer;"><span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${esc(o.tree || 'Keluarga Besar Rahman')}</span>${ic('chevron-down', 20)}</button>
  ${iconButton({ theme: t, label: 'Cari nama', icon: 'search' })}${iconButton({ theme: t, label: 'Menu lainnya', icon: 'ellipsis' })}
</header>`;
  }
  const editorish = role !== 'pembaca';
  return `<header style="box-sizing: border-box; height: 64px; width: 100%; display: flex; align-items: center; gap: 8px; padding: 0 16px 0 24px; background: ${c.surface}; border-bottom: 1px solid ${c.border}; font-family: ${SANS};">
  ${wordmark({ theme: t })}
  <span aria-hidden="true" style="flex: none; width: 1px; height: 24px; margin: 0 8px; background: ${c.border};"></span>
  <button type="button" class="k-btn-text" style="box-sizing: border-box; height: 40px; margin: 0; padding: 0 8px; flex: none; display: inline-flex; align-items: center; gap: 4px; border: 0; border-radius: 10px; background: transparent; color: ${c.ink}; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 700; white-space: nowrap; cursor: pointer;">${esc(o.tree || 'Keluarga Besar Rahman')}${ic('chevron-down', 20)}</button>
  <span style="flex: none; font-size: 14px; line-height: 20px; color: ${c.muted}; white-space: nowrap; font-variant-numeric: lining-nums tabular-nums;">${esc(o.count || '12 orang')}</span>
  <span style="flex: 1 1 24px;"></span>
  <div style="flex: 0 1 320px; min-width: 160px;">${field({ theme: t, kind: 'search', id: 'top-cari', label: false }).replace('<input ', '<input aria-label="Cari nama" ').replace(/height: 48px/g, 'height: 40px').replace(/top: 14px/g, 'top: 10px').replace('top: 13px', 'top: 9px')}</div>
  ${editorish ? button({ theme: t, size: 40, label: 'Usulan', icon: 'inbox', count: o.usulan ?? 2, style: 'padding: 0 10px 0 14px;' }) : ''}
  ${role === 'pemilik' || role === 'kontributor' ? button({ theme: t, size: 40, label: 'Undang', style: 'padding: 0 14px;' }) : ''}
  ${button({ theme: t, size: 40, label: 'Bagikan', icon: 'share-2', style: 'padding: 0 14px;' })}
  ${editorish ? button({ theme: t, size: 40, variant: 'filled', label: 'Tambah orang', icon: 'plus', style: 'padding: 0 14px;' }) : ''}
  ${iconButton({ theme: t, size: 40, label: 'Menu lainnya', icon: 'ellipsis' })}
  <button type="button" aria-label="Akun: ${esc(o.user || 'Dewi')}" class="k-icon" style="box-sizing: border-box; width: 40px; height: 40px; margin: 0; padding: 0; display: inline-grid; place-items: center; flex: none; border: 0; border-radius: 999px; background: transparent; cursor: pointer;">${avatar({ theme: t, gender: o.userGender || 'female', initials: (o.user || 'Dewi')[0], size: 32 }).replace('font-size: 22px; line-height: 24px', 'font-size: 14px; line-height: 18px')}</button>
</header>`;
}

// ----------------------------------------------------------------------------------------------- Public header link (§12.7)
/**
 * One link of the public header's nav (landing, blog, legal pages): 48 tall, 16/20 600, --ink-soft, padding 0 8.
 * current: the section the reader is on: aria-current="page", --ink 600 with a 2 px --accent underline, offset 6.
 * Put the links in <nav aria-label="Utama"> with gap 8 (as the Landing board does).
 */
export function publicNavLink(o = {}) {
  const c = P(o), cur = !!o.current;
  const deco = cur ? `text-decoration: underline; text-decoration-color: ${c.accent}; text-decoration-thickness: 2px; text-underline-offset: 6px;` : 'text-decoration: none;';
  return `<a href="${o.href || '#'}"${cur ? ' aria-current="page"' : ''} class="k-link" style="box-sizing: border-box; display: inline-flex; align-items: center; min-height: 48px; padding: 0 8px; font-family: ${SANS}; font-size: 16px; line-height: 20px; font-weight: 600; color: ${cur ? c.ink : c.inkSoft}; ${deco} white-space: nowrap;">${esc(o.label || 'Blog')}</a>`;
}

// ----------------------------------------------------------------------------------------------- 31. Share cover (§9.1, phone 390 x 844)
/** Static, always light. The deep block is 360 tall; everything below sits on --bg. */
export function shareCover(o = {}) {
  const frag = garisKeluarga({ on: 'deep', width: o.fragW || 148, style: `position: absolute; top: 16px; right: 16px;` });
  const eq = `<svg aria-hidden="true" width="20" height="7" viewBox="0 0 20 7" style="display: inline-block; vertical-align: middle; margin: 0 6px;"><path d="M0 1.25H20M0 5.75H20" stroke="#56635A" stroke-width="1.5"></path></svg>`;
  const stat = (n, w) => `<div style="display: flex; flex-direction: column; gap: 2px;"><span style="font-size: 32px; line-height: 36px; font-weight: 700; letter-spacing: -0.01em; color: #14201A; font-variant-numeric: lining-nums tabular-nums;">${n}</span><span style="font-size: 14px; line-height: 20px; color: #535E56;">${w}</span></div>`;
  return `<div data-theme="light" style="position: relative; box-sizing: border-box; width: 390px; height: 844px; display: flex; flex-direction: column; background: #EDF1E7; font-family: ${SANS}; color: #14201A; overflow: hidden;">
  <div style="position: relative; box-sizing: border-box; height: 360px; flex: none; display: flex; flex-direction: column; justify-content: space-between; padding: 12px 20px 32px; background: #123F2C;">
    ${frag}
    ${wordmark({ on: 'deep' })}
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <p style="margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; color: #C6D8CB;">Pohon keluarga</p>
      <h1 style="margin: 0; font-family: ${SERIF}; font-size: 40px; line-height: 44px; font-weight: 600; letter-spacing: -0.01em; color: #F1F5EF; text-wrap: balance;">Keluarga Besar Rahman</h1>
      <p style="margin: 0; font-size: 16px; line-height: 24px; color: #C6D8CB;">Dibagikan oleh Dewi · Desember 2026</p>
    </div>
  </div>
  <div style="flex: 1 1 auto; display: flex; flex-direction: column; gap: 24px; padding: 24px 20px 20px;">
    <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px;">${stat('12', 'orang')}${stat('4', 'generasi')}${stat('1940', 'sejak')}</div>
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <p style="margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; color: #535E56;">Berawal dari</p>
      <div style="display: flex; align-items: flex-start; flex-wrap: wrap; row-gap: 4px;">
        <span style="display: flex; flex-direction: column;"><span style="font-family: ${SERIF}; font-size: 18px; line-height: 24px; font-weight: 600;">H. Bapak Rahman</span><span style="font-size: 14px; line-height: 20px; color: #34433A; font-variant-numeric: lining-nums tabular-nums;">1940–2015</span></span>
        <span style="height: 24px; display: inline-flex; align-items: center;">${eq}</span>
        <span style="display: flex; flex-direction: column;"><span style="font-family: ${SERIF}; font-size: 18px; line-height: 24px; font-weight: 600;">Hj. Ibu Siti</span><span style="font-size: 14px; line-height: 20px; color: #34433A; font-variant-numeric: lining-nums tabular-nums;">± 1943–2020</span></span>
      </div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 4px;">
      ${button({ variant: 'filled', size: 56, label: 'Lihat pohon keluarga', iconRight: 'arrow-right', full: true, href: '#' })}
      ${button({ variant: 'text', label: 'Saya yang mana?', style: 'align-self: center;' })}
    </div>
    <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 0;">
      <p style="margin: 0; display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 20px; color: #535E56;"><span style="display: flex; padding-top: 2px;">${ic('lock', 16)}</span><span>Tanggal lahir, foto, dan kontak kerabat yang masih hidup tidak ditampilkan.</span></p>
      ${button({ variant: 'text', label: 'Selengkapnya', style: 'margin-left: 16px;' })}
    </div>
  </div>
</div>`;
}
