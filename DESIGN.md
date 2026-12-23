---
name: Jejak Silsilah
description: The design system "Buku Terang" (the clear book), binding for every screen, e-mail, print and preview image.
tokens: frontend/app/tokens.css
---

# Design System: Jejak Silsilah

This file is the binding standard for everything a person sees in this repo. It wins over taste. If a change needs
something this file does not allow, change this file in the same commit and say why. The values live in
`frontend/app/tokens.css`; the hexes and numbers below are the same values, and the two change together.

Conventions: px are CSS px; `k` is the tree camera's scale; "phone" is under 760 px, "tablet" 760 to 1023, "desktop"
from 1024; "coarse" means `(pointer: coarse)`. UI copy is quoted exactly in Indonesian. "Members" are the Pemilik and
Kontributor of a tree; "redacted audiences" are the Pembaca and anyone on a public share link.

## 1. Overview

**Creative north star: "Buku Terang", the clear book.**

Jejak Silsilah is the family book that an aunt keeps up to date and the whole family opens from a WhatsApp link:
grandparents on a mid-range Android phone, cousins on a laptop. Every screen is readable at arm's length without
zooming, and every line in the tree says one thing that a grandmother can name. The tree is set like a record, not
drawn like a picture: square and circle, the "=" of marriage, a double frame for those who have died, generations
numbered in the margin, and plain Indonesian words wherever a symbol could be misread. Colour is a calm forest green on
a leaf-tinted page; it marks the one next action and the person you are looking at. Confidence comes from accuracy,
care for the dead and privacy for the living, not from decoration.

### Principles

1. **Terbaca tanpa zoom (readable without zooming).** Body and inputs are 16 px and nothing is below 14 px. A name in
   the tree is never drawn below 14 px on screen, at any zoom.
2. **Satu gambar, satu arti (one drawing, one meaning).** Every line, frame and glyph has exactly one meaning and one
   word in the legend. Dashed always means "not real yet": a proposal or an empty slot.
3. **Bentuk dan kata dulu, warna ketiga (shape and word first, colour third).** Gender is a shape, death is a double
   frame with full years, a proposal is dashes, a clock and "Usulan", a divorce is a break and "cerai 2001". Colour
   only reinforces.
4. **Satu tombol utama (one filled button per screen).** It is Rimba green. Every other action is an outline, a text
   link or an icon with a word.
5. **Garis sebelum bayangan (borders before shadows).** Cards and controls stand off the page by a border of 3:1 or
   more. One shadow exists, for floating layers.
6. **Tumbuh, bukan melompat (it grows, it does not jump).** Motion shows where a change came from or went. The camera
   moves at most once per action and never under a finger.
7. **Jujur dan menjaga (honest and protective).** The landing shows the real renderer, tagged "Contoh". Living people
   are redacted on the server, and the page says so in words.

## 2. Colors

**"Rimba di Daun Muda": forest ink on young-leaf paper.** The page is a pale leaf green, the ink is green-black, and
one forest green ("Rimba") carries every primary action, the selected person and the highlighted path. A livelier green
("Pucuk") appears only inside the mark. There is no gold, no brass and no second brand hue.

### Tokens

Contrast is WCAG 2.x and measured. Text needs 4.5:1, controls and graphics 3:1, descent and couple lines 4.5:1.

| Token | Light | Dark ("Teduh") | Use | Measured (light · dark) |
|---|---|---|---|---|
| `--bg` | `#EDF1E7` | `#0F1511` | page, tree canvas | |
| `--surface` | `#FCFDF9` | `#162019` | cards, nodes, panel, inputs, sheets; always bordered | 1.12 · 1.10 on bg |
| `--surface-2` | `#E3E8DC` | `#1E2A22` | sunk areas, tracks, hovered rows, skeleton | 1.09 · 1.24 on bg |
| `--deceased-fill` | `#E3E8DC` | `#1E2A22` | the fill of a deceased person's card | 1.22 on surface |
| `--border` | `#D3D9CC` | `#2B372E` | dividers and hairlines only | decorative |
| `--border-control` | `#717A6E` | `#7B887D` | inputs, outline buttons, toggles, card edges, empty-slot dashes | 3.89 · 4.98 on bg |
| `--line` | `#56635A` | `#8C998F` | descent and couple lines | 5.51 · 6.22 on bg |
| `--frame-deceased` | `#6A7367` | `#86938A` | both rings of the double frame | 4.30 · 5.77 on bg |
| `--ink` | `#14201A` | `#ECF1EC` | text, names | 14.65 · 16.17 on bg |
| `--ink-soft` | `#34433A` | `#C5CFC6` | secondary text, years, hover edge | 9.12 · 11.55 on bg |
| `--muted` | `#535E56` | `#9DA99F` | meta, hints, "Masih hidup" | 5.91 · 7.58 on bg |
| `--placeholder` | `#5E685F` | `#97A399` | input placeholder, opacity 1 | 5.68 · 6.39 on surface |
| `--accent` (Rimba) | `#175A3E` | `#2B8457` | the one filled button, the "Anda" tab, count badges | white on it 8.18 · 4.62 |
| `--accent-hover` | `#0F4A32` | `#1F6E47` | filled, hovered or pressed | white on it 10.26 · 6.21 |
| `--on-accent` | `#FFFFFF` | `#FFFFFF` | text and icons on accent | |
| `--accent-tint` | `#DCEDE1` | `#1B3324` | selected card, active choice, selected row | ink on it 13.78 · 11.88 |
| `--link` | `#17664A` | `#7FD0A0` | links, active tab text | 6.04 · 10.07 on bg |
| `--focus` | `#17664A` | `#7FD0A0` | focus outline | 6.04 · 10.07 on bg |
| `--path`, `--selected-edge` | `#175A3E` | `#62C281` | highlighted path; edge of the selected card | 7.14 · 8.41 on bg |
| `--leaf` (Pucuk) | `#2E9150` | `#62C281` | the mark's diamond, nothing else | 3.47 · 8.41 on bg |
| `--deep` | `#123F2C` | `#123F2C` | share cover, landing final band, OG images; solid | |
| `--on-deep` | `#F1F5EF` | `#F1F5EF` | text on deep; the fill of the light button on deep | 10.74 on deep |
| `--on-deep-soft` | `#C6D8CB` | `#C6D8CB` | secondary text on deep | 7.94 on deep |
| `--scrim` | `rgb(20 32 26 / 0.4)` | `rgb(0 0 0 / 0.6)` | behind dialogs, sheets and drawers; no blur | |

Two more names follow others: `--float-surface` is `--surface` in light and `--surface-2` in dark; `--chip-bg` is
`--surface`. Print has its own fixed four inside `.poster-sheet`: `--paper` `#FFFFFF`, `--paper-ink` `#14201A` (16.78),
`--paper-ink-muted` `#535E56` (6.77), `--paper-line` `#56635A` (6.31).

### Status

Always icon, word and tint together, never colour alone.

| Status (`--x`, `--x-tint`, `--x-edge`) | Light text / tint / edge | Dark text / tint / edge | Icon and word |
|---|---|---|---|
| `danger` | `#A12E1E` / `#FBE9E4` / `#C2412B` | `#F29A86` / `#3A1D17` / `#E0806A` | `circle-alert` + "Gagal disimpan", or the problem |
| `pending` | `#8A5200` / `#FCEFD8` / `#A86800` | `#F2BE68` / `#36290F` / `#D99A30` | `clock` + "Menunggu persetujuan" or "Usulan" |
| `success` | `#3B6420` / `#E6EFDA` / `#5F7F43` | `#AFCB8E` / `#22301A` / `#86A566` | `check` + "Tersimpan" or "Disetujui" |
| `info` | `#24598A` / `#E3EDF6` / `#4F7799` | `#93C1EC` / `#17283A` / `#6E9CC6` | `info` + the message |

The toast is inverse: `--toast-bg` `#14201A`, `--toast-ink` `#FFFFFF`, `--toast-ok` `#7FD0A0`, `--toast-err` `#F08A70`;
in dark `#ECF1EC`, `#14201A`, `#1F6A3A`, `#B0412A`.

### Gender

A shape first, then a tint and an edge (`--male-*`, `--female-*`, `--none-*`).

| Gender | Shape | Light tint / edge | Dark tint / edge |
|---|---|---|---|
| male | square, 24 px, radius 3 | `#DCE9EA` / `#2C5B62` | `#1E3337` / `#A6D3DA` |
| female | circle, 24 px | `#F6E4DC` / `#8A4330` | `#3A2620` / `#F0B9A4` |
| not filled | diamond, 24 px across | `#E8EAE3` / `#535E56` | `#242B26` / `#B4BDB5` |

The panel's facts line always gives the word: "Laki-laki", "Perempuan" or "Jenis kelamin belum diisi". Forms offer two
shape buttons, "Laki-laki" and "Perempuan", and the text option "Belum tahu". There is no third gender option.

### Themes

- **Light is the theme we design for.** Dark stays for the signed-in app. The choice is the account menu's row "Tema":
  "Ikuti perangkat · Terang · Gelap" (`silsilah_theme` = `light`, `dark` or absent).
- **Always light** (`data-theme="light"` on the root element): the landing, the blog, pricing, checkout, pay, login,
  join, the legal pages, the 404, the share cover, print, OG images and e-mails.
- **Follows the app:** every signed-in route. **Follows the device, with no control:** the share tree after its cover.

### Named rules

1. **The One Button Rule.** One filled button per screen, in Rimba. A dialog or modal sheet counts on its own. A
   destructive confirmation is an outline button with `--danger` text and `--danger-edge`, never a red fill.
2. **The Green Line Rule.** Green on the tree canvas means "selected" or "path" (the "Anda" tab is a word on the same
   green). No relationship line is green.
3. **The Graphics-Only Rule.** Text never sits on `--leaf`, `--pending-edge`, `--border-control` or `--line`.
4. **The Darker Hover Rule.** A filled button goes darker on hover in both themes. Hover changes colour only, never
   position or shadow, and a disabled control never reacts.
5. **The Amber Rule.** Amber means "waiting for approval", with `clock` and a word. On the tree it is always dashed,
   never a solid line. Its one other use is a plan close to its limit ("Hampir penuh").
6. **The Respect Rule.** A deceased person is never greyed out: the name keeps `--ink`; the frame and years carry it.
7. **The No-Blame Rule.** A plan limit, a rejected proposal and a wrong join code are `info` or `pending`. `danger` is
   for system errors, field errors and destructive confirmations.
8. **The Flat Rule.** No gradients, glow, glass, blur or opacity washes. The only opacity colours are the scrim and the
   motif of §7.
9. **The Measured Rule.** A new token pair is added to `frontend/lib/palette.test.mjs` in the same change.

## 3. Typography

| Face | Role | Loaded |
|---|---|---|
| **Atkinson Hyperlegible Next** (`--font-sans`) | every control, card, input, label, body text and tree name | 400 to 700, roman, latin, preloaded |
| **Literata** (`--font-serif`) | display, h1, h2, a person's name at 24 px, the share cover, the wordmark, generation numerals, the blog's article body | 400 to 700, roman, latin, not preloaded |
| **Angka** (first in `--font-sans`) | every digit, "%", "±" and the en dash | a 3,648-byte Literata subset, `frontend/app/fonts/angka.woff2`, preloaded |

Angka exists because Atkinson slashes its zero and a year must read "1940". Only `.code` (`--font-code`: invite codes,
tokens, order numbers) keeps the slashed zero. `frontend/app/fonts.ts` is the only file that calls a `next/font`
loader: two preloads per page, `subsets: ["latin"]`, no italic file, no third family.

### Hierarchy

One scale for the app, the landing, the share page and the blog. Tokens are `--t-{role}` and `--lh-{role}`.

| Role | Size / line height | Weight, face | Use |
|---|---|---|---|
| `display` | `clamp(40px, 1.6rem + 2.8vw, 56px)` / 1.08 | 600 Literata, -0.01em | landing H1 |
| `cover` | 40/44, 56/60 from 1024 | 600 Literata, -0.01em | family name on the share cover |
| `h1` | 32/38, 28/34 under 760 | 600 Literata, -0.005em | page titles, state-screen titles |
| `h2` | 24/30, 22/28 under 760 | 600 Literata | sections |
| `name-lg` | 24/30 | 600 Literata | the person's name in panel, sheet, profile; never clamped |
| `h3` | 20/26 | 700 Atkinson | card, dialog and sheet titles |
| `lede` | 20/30, 18/28 under 760 | 400 Atkinson | intros, 60ch at most |
| `body` | 16/24 | 400 Atkinson | 68ch at most |
| `read` | 18/30 | 400 Literata | blog article body, 66ch at most |
| `small` | 14/20 | 400 Atkinson, 0.005em | meta, help, captions |
| `label` | 14/20 | 600 Atkinson, 0.005em | field and group labels, sentence case |
| `button` | 16/20 | 600 Atkinson | every button size |
| `input` | 16/24 | 400 Atkinson | never smaller (iOS zooms) |
| `node` | 16/20 | 700 Atkinson | names on tree cards, two lines at most |
| `years` | 14/18 | 500 Atkinson, 0.01em | the years line |
| `chip` | 14/18 | 600 Atkinson, 0.005em | chips on lines, Ikhtisar labels |
| `gen` | 18/22 | 600 Literata, 0.02em | generation numerals |
| `stat` | 32/36 | 700 Atkinson, -0.01em | the cover's three numbers |
| `wordmark` | 22/24 | 600 Literata, -0.005em | "Jejak Silsilah" |
| `code` | 20/24 | 700 Atkinson, 0.08em | `.code` only |

### Named rules

1. **The Fourteen Rule.** 16 px for body, inputs, buttons and tree names; 14 px for everything else, `kbd`, badges,
   legal text and staff tables included. Nothing is smaller, on any surface. (In a tree zoomed out to k 0.9, years and
   chips may render at 12.6 px; names never go under 14.)
2. **Four weights.** Atkinson 400, 500 (years only), 600 and 700. Literata 400 (blog body) and 600.
3. **Tabular numbers.** Every date, count, price and readout uses `lining-nums tabular-nums` (`.num`, `<time>`).
4. **Balance.** Headings and full names use `text-wrap: balance`.
5. **No uppercase, no italics, no tracked labels.** Tracking stays at 0.02em or less outside `.code`.

## 4. Layout

- **Space**, the only values in components: `--s-1` to `--s-12` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96.
- **Page padding** (`--page-pad`): 20, 32 from 760, 48 from 1024. Panels 24 (20 on phones), cards 16 (20 on the
  landing). Adjacent touch targets are at least 8 apart. Landing sections are 96 apart, 64 on phones.
- **Breakpoints:** 760 and 1024, and no others in CSS (`frontend/lib/breakpoints.ts`). `WIDE` (1280) exists in JS only,
  for the controls at the bottom of the workspace canvas.
- **Widths:** `--w-read` 680 (articles, forms, settings, legal, join, checkout), `--w-content` 1120 (landing sections,
  trees list, pricing, profile, staff detail), `--w-wide` 1360 (landing hero and nav, staff tables), `--w-panel` 400.
  The workspace and the share tree are full-bleed.
- **Headers** are 64 from 1024 and 56 below (`--h-topbar`), on every surface.
- **Heights:** controls, list rows and tabs 48; dense controls 40, only under `(pointer: fine)`; the primary action on
  phones, the landing hero and the share cover 56, full width under 760; person rows 56.
- **Touch targets** are at least 48 x 48 on coarse pointers. Inside the tree they are measured on screen, after the
  camera's scale. Nothing tappable sits on or over a tree line; only people and the fold pill can be tapped.
- **z-index** comes from `--z-*`: canvas 0, canvas chrome 10, panel 20, sticky 30, popover 40, overlay 50, modal 60,
  confirm 70, toast 80.
- **No layout shift.** Skeletons have the shape of what replaces them; selection, saving and messages move nothing
  else.

| Surface | Phone | Tablet | Desktop |
|---|---|---|---|
| Workspace | canvas, bottom sheet | canvas, 400 px drawer from the right | canvas, docked 400 px panel on the right |
| Share tree | canvas, chip row, bottom sheet | the phone layout with the 400 px drawer | canvas, docked 400 px panel |
| Dialogs | full-height sheet | 560 (forms) or 440 (confirm) | the same |

**Controls on the workspace canvas.** From 1280: "Keterangan" 16 px from the rail, the zoom bar 16 px from the panel
with "Ke Anda" to its left, both 16 px above the canvas edge; the context bar centred with its bottom 80 px above the
edge. From 1024 to 1279 the zoom bar drops its readout and the context bar its label. On tablets: one row, with the
readout, no context bar. On phones the zoom bar sits 12 px above the sheet's peek, without a readout, and "Keterangan"
one row above, at the left, on share pages too: their chip row stays one row at 390 px. From 760 the share page keeps
"Keterangan" in the chip row and only the zoom bar floats.

## 5. Elevation and depth

- **Flat by default.** Cards, panels and tree cards have no shadow. Depth is a border and the step from `--bg` to
  `--surface`.
- **The single shadow**, `--shadow-float`: `0 12px 32px -12px rgb(20 32 26 / 0.28), 0 0 0 1px rgb(20 32 26 / 0.06)`.
  Only for layers that float: menu, popover, sheet, dialog, toast, context bar, zoom bar.
- **In dark** the shadow becomes a ring, `0 0 0 1px #2B372E`, and floating layers use `--float-surface`, one step
  lighter.
- **Borders:** 1 px `--border` for dividers and cards that do nothing; 1.5 px `--border-control` for inputs, outline
  buttons, interactive cards and tree cards; 3 px `--selected-edge` for the selected card.

## 6. Shapes

- `--r-sm` 6: tags, choice chips, line chips, status pills, Ikhtisar bars, the zoom bar's inner buttons.
- `--r-md` 10: buttons, inputs, cards, tree cards, menus, toasts.
- `--r-lg` 16: panel, dialogs, popovers, the sheet's top corners, the context bar, landing frames.
- `--r-pill` 999: the fold pill, count badges, the segmented control's thumb.
- No other radius in components. Circles are for women's glyphs and avatars, radio buttons and the adoption ring.

## 7. The mark and the "Garis Keluarga" motif

**The mark, "Tanda Keluarga"** (`components/brand/Mark.tsx`): a square and a circle joined by "=", and one stem down to
a diamond in Pucuk, the next generation. It uses the tree's own grammar. Strokes are `--accent`; on `--deep` they are
`--on-deep` and the diamond is `#62C281`. Under 24 px the small cut is used: filled shapes, one bar. Never recolour it
otherwise, rotate it, outline the diamond, animate it or put it in a circle. `frontend/scripts/build_icons.py` makes
every icon file from it.

**The wordmark** (`components/brand/Wordmark.tsx`): the mark at 28 px, a 10 px gap, "Jejak Silsilah" in Literata 600
22/24, `--ink` or `--on-deep`. One lock-up, no tagline. Under 360 px wide the mark stands alone, named for screen
readers.

**The motif, "Garis Keluarga"** (`components/brand/GarisKeluarga.tsx`): one fixed fragment of the tree's own lines, a
"=" rule, a stem, a family bar and three drops to a square, a circle and a diamond, in 1.5 px strokes.

- Strength: `#C6D8CB` at 22 % on `--deep`; `--line` at 18 % on light. If you notice it first, it is too strong.
- Allowed: the top-right corner of the share cover (160 x 108, 16 px in; 360 x 240, 24 px in, from 1024), the landing's
  final band, OG images, page-level empty states (240 x 160) and the 404. Once per screen at most.
- Never: under or within 24 px of text, on the tree canvas, animated, tiled, faded, coloured, or wider than 360 px.

There is no other ornament: no pattern, texture, illustration or stock photo.

## 8. Icons

- `lucide-react`, stroke 1.75, `currentColor`. 16 px inside chips and beside 14 px text, 20 by default, 24 in empty
  states.
- An icon always stands beside a visible word. The exceptions carry an `aria-label` and a tooltip: close, zoom, search,
  the overflow and phone menus, and "Ke Anda" on phones.
- Drawn in-house, one 1.5 px stroke family: the gender glyphs, the legend's line glyphs, the mark.
- One meaning each: `clock` pending, `check` done, `circle-alert` error, `info` information, `user-check` claimed,
  `archive` archived, `locate-fixed` centre of the view, `lock` hidden for privacy or plan full, `circle-help` unknown
  person, `plus` add, `arrow-up` Orang tua, `heart` Pasangan, `arrow-down` Anak, `arrow-left-right` Saudara.
- No emoji in the UI, in copy files or in e-mails.

## 9. Components

Build screens from these. A composite adds no colour, size, radius, shadow or motion of its own. Paths are under
`frontend/components/`; base classes come from `app/tokens.css` and `app/ui.css`. `/qa` (QA builds only) shows every
primitive in every state; a new primitive is added there in the same commit.

| Component | File | Rule |
|---|---|---|
| Button | `ui/Button.tsx` | 48, 40 or 56; filled, outline, text, danger, deep (`--on-deep` fill on `--deep`). Spinner after 400 ms, the label stays |
| IconButton | `ui/IconButton.tsx` | 48 (40 fine pointer); close, zoom, search, more, menu only |
| Field | `ui/Field.tsx` | label above, help below, error = `circle-alert` + text; textarea at least 96 |
| Checkbox, Radio, Switch | `ui/Checkbox.tsx`, `Radio.tsx`, `Switch.tsx` | 24 visual (switch 52 x 32) in a 48 row |
| SegmentedControl | `ui/SegmentedControl.tsx` | 48; tree views, "Pohon · Daftar", "Tema" |
| Tabs | `ui/Tabs.tsx` | 48; 3 px `--accent` underline; every tablist has a name |
| Chip | `ui/Chip.tsx` | 40 visual, 48 hit; selected = `--accent-tint` + `check` |
| Tag, StatusPill | `ui/Tag.tsx`, `StatusPill.tsx` | 24 and 28 tall; plan names are neutral tags; "Contoh" is a tag |
| CountBadge | `ui/CountBadge.tsx` | 24 px pill, `--accent`, white 14/700; never red |
| NoticeRow | `ui/NoticeRow.tsx` | one 48 px row under the top bar; says who and what; "Tinjau"; dismissible per session |
| Toast | `ui/Feedback.tsx` | 6 s, 8 s with "Urungkan"; errors stay until closed; pauses on hover and focus |
| Dialog, ConfirmDialog | `ui/Dialog.tsx`, `ConfirmDialog.tsx` | native `<dialog>`, sticky footer, action at the right; one-sentence confirm with "Batal" |
| BottomSheet | `ui/BottomSheet.tsx` | peek 200 px, half 50 %, full 92 %; the camera keeps the selected person above it |
| Menu, Popover | `ui/Menu.tsx`, `Popover.tsx` | rows 48; a sheet on phones |
| Card, RadioCard | `ui/Card.tsx`, `RadioCard.tsx` | 1 px static, 1.5 px interactive; chosen = 3 px edge + `check` "Dipilih" |
| PersonRow | `ui/PersonRow.tsx` | 56; glyph, name 16/600 on one line, meta at the right |
| Avatar, GenderGlyph | `ui/Avatar.tsx`, `GenderGlyph.tsx` | 64 in the gender's shape, photo or initials; glyph 24 or 16 |
| PersonPicker, DateInput, GenderChoice | `ui/…` | the only person search field, date field and gender field |
| Skeleton, EmptyState, ErrorState, StateScreen | `ui/states/…` | a page state is centred with the motif; a section state is left-aligned |
| PageHeader, DateText | `ui/PageHeader.tsx`, `DateText.tsx` | the page's one `h1`, with an optional sentence-case overline; every date |
| Lightbox | `ui/Lightbox.tsx` | full screen, opaque `--toast-bg`, no blur |
| SearchField | `ui/SearchField.tsx` | "Cari nama…" with ⌘K; "Ketik nama kerabat…" in the share page's phone sheet |
| TreeView, TreeScene | `tree-view/TreeView.tsx`, `TreeScene.tsx` | the interactive tree; the static, server-safe drawing (landing, print) |
| TreeCard, LineChip, FoldPill | `tree-view/…` | §11 |
| GenerationRail, Legend, ZoomBar | `tree-view/…` | §11; the zoom bar is 48 tall: minus, readout 56 wide, plus, "Lihat semua" |
| ContextBar | `workspace/ContextBar.tsx` | "Tambah untuk Ahmad:" + four outline buttons; the only add entry on the desktop canvas |
| SheetAddFooter | `workspace/SheetAddFooter.tsx` | phone: "Tambah keluarga untuk Ahmad", 2 x 2 outline buttons; one button at peek |
| RelativeComposer | `relative-composer/RelativeComposer.tsx` | adding family; the sentence of what will happen sits above its buttons |
| SiteHeader | `chrome/SiteHeader.tsx` | `focused`, `public`, `app` |
| PlanMeter, PlanCompare | `billing/…` | 8 px bar + "38 dari 50 orang"; from 90 % "Hampir penuh", at 100 % `lock` "Penuh"; never red |
| ShareCover | `share/ShareCover.tsx` | 360 px `--deep` block: name, sharer, then three numbers, founders, one filled 56 px button |

**States every component has:**

- **Focus:** `:focus-visible` outline 3 px `--focus`, offset 2 px (3 px on tree cards).
- **Disabled:** edge `--border`, text `--muted`, no hover. When there is a reason, use `aria-disabled="true"`, keep it
  focusable and show the reason as a visible second line ("Ayah dan ibu sudah ada"), linked by `aria-describedby`.
  Without a reason use `disabled`. A link that leads nowhere is plain `--muted` text.
- **Pressed:** scale 0.98 in 90 ms. **Loading:** only after 400 ms.
- **Error:** text comes from `humanizeError` (`frontend/lib/errors.ts`); raw server text is never shown. A section
  fails alone, with "Coba lagi", and never blanks the page.

## 10. Motion: "Tumbuh" (it grows)

Everything new grows from the line it belongs to; everything leaving returns to it; the camera moves once and never
under a finger. CSS first, no animation library; the tree camera and the moves of cards are plain JS writing
`transform` in `requestAnimationFrame`.

**Tokens** (`tokens.css`; the same numbers for JS in `frontend/lib/motion.ts`): `--dur-press` 90, `--dur-state` 160,
`--dur-exit` 160, `--dur-enter` 240, `--dur-move` 280, `--dur-view` 320, `--dur-camera` 400 ms; `--stagger-row` 80,
`--stagger-item` 30 ms; `--ease-standard` `cubic-bezier(0.2, 0, 0, 1)` for state and camera, `--ease-enter`
`cubic-bezier(0.05, 0.7, 0.1, 1)` for arriving, `--ease-exit` `cubic-bezier(0.3, 0, 0.8, 0.15)` for leaving,
`--ease-move` `cubic-bezier(0.65, 0, 0.35, 1)` for making room.

| Name | What moves | Where |
|---|---|---|
| State | colour, border, fill; 160 standard | hover, selection, save status, everywhere |
| Press | scale 0.98; 90 | buttons, tree cards |
| Layer | opacity with translateY 8 (dialog, context bar), 16 (toast), -4 (menu); in 240, out 160 (menu 160, 120) | dialogs, toasts, menus, context bar, notice row |
| Sheet | translateY; in 280 enter, out 180 exit; follows the finger 1:1 | phone sheets |
| Drawer | translateX 24 + opacity; 240, 160 | the desktop and tablet panel |
| Content swap | opacity 120 | panel views |
| Camera | one translate to the person; scale to 1 only when k < 0.9; 400 standard | a tapped row, a search result, "Ke Anda", "Lihat semua" |
| Zoom step | scale about the point; 240 standard | zoom buttons, double-tap |
| Person arrives | others make room 280 move; the new drop grows 200; the card fades in with translateY 8, 240 from 120 ms | after a save |
| Person leaves | opacity, scale to 0.96; 160 exit; then the others close up 280 | archive, revert |
| Lines relayout | old lines fade out 160; new lines fade in 240 from 120 ms; a family that only shifts moves with its cards | every relayout |
| Family opens | pill out 120; bar grows 200; children in 280 with translateY -8, 30 ms apart | the fold pill |
| Family folds | children out 180 with translateY -6; pill in 120; others 280 | the fold pill, "Ciutkan anak" |
| View switch | shared cards move 320; others leave 160, arrive 200 from 120 ms; the camera fits in the same 320 | the four tree views |
| Baca to Ikhtisar | cross-fade 160 | the zoom level change |
| Proposal approved | amber to living colours, dashed to solid; 240; "Disetujui" for 4 s | a ghost card |
| First reveal | row by row, 80 ms apart: lines grow 240, then cards fade in 240 from 120 ms; 600 in all | landing hero, share tree after its cover |
| Cover leaves | translateY -24 + opacity; 200 exit | share page |
| Skeleton | opacity pulse, 1.4 s | loading, and the only loop besides a spinner |

**Rules**

1. Only `transform`, `opacity` and colours animate. Never width, height, position, margin, `stroke-dashoffset`,
   `clip-path`, filters or a path's `d`.
2. Base styles are the final state. An enter has only a `from`, an exit only a `to`. Without JS everything is visible.
3. Reduced motion shows the final state at first paint: no stagger, no reveal, no inertia, and the camera jumps.
4. An exit takes at most 2/3 of its enter (the menu's 160 in, 120 out is the one exception).
5. No overshoot, spring or bounce. Scale never goes above 1 and never starts under 0.96.
6. Lines grow by scaling a straight piece from its origin: stem and drop `scaleY`, bar `scaleX`.
7. The camera moves at most once per action, in the frame the cards start to move, and stops on pointer down. After an
   add it moves only when the new card would be hidden; the selection stays where it was.
8. Pan, pinch and sheet drags follow the finger 1:1; release has inertia of at most 600 ms (0.94 per frame).
9. A save sequence ends within 600 ms.
10. Stagger only by generation (4 rows at most) or birth order (4 children at most); the rest go together.
11. No count-ups, parallax, scroll-linked effects, shaking fields, section fade-ups, celebration or replay.
12. One first reveal per page per session (`silsilah_reveal_{path}` in `sessionStorage`). The H1, the lede, every
    button and the cover are opaque in the first frame.
13. Keyboard actions are instant.
14. The blog, staff and billing pages have colour transitions only. The plan meter's bar never animates its width.
15. A new kind of motion is added to this section in the change that introduces it.

## 11. The family tree

One vocabulary on every tree surface: workspace, share page, landing hero and print. Code:
`frontend/lib/tree-layout.ts` (positions), `lib/tree-lines.ts`, `lib/card-fit.ts`, `lib/tree-words.ts` (every word) and
`components/tree-view/`.

### 11.1 Geometry

| Preset | Card | Couple gap | Siblings | Families | Rows | Used |
|---|---|---|---|---|---|---|
| `GEOMETRY_FULL` | 184 x 76 | 40 | 34 | 64 | 80 | from 760, and print |
| `GEOMETRY_COMPACT` | 148 x 76 | 32 | 20 | 40 | 72 | under 760, and the landing hero |

Both: lane gap 14, bar clearance 24, padding 48, union lane step 8. Every distance in the engine comes from its preset.

### 11.2 Cards

Glyph 24 at the left; the name 16/20 in two lines at most; one years line; one 16 px icon at the right end of the years
line (pending edit before centred before claimed before archived). Cards never show photos or initials.

| State | Drawing | Words |
|---|---|---|
| living | `--surface`, 1.5 px `--border-control` | "lahir 1965" |
| deceased | `--deceased-fill`, double frame: 1.5 px outer, 2 px gap, 1 px inner ring | "1940–2015"; "wafat, tahun belum diisi" |
| living, redacted | as living | "Masih hidup"; with "Anda" set, "Sepupu Anda" |
| selected | 3 px `--selected-edge`, `--accent-tint`; a deceased card keeps its fill and inner ring | |
| centred | `locate-fixed` in the icon slot | "pusat tampilan" (screen reader) |
| "Anda" (share only) | tab 24 px tall above the top edge, `--accent`; icon on full cards only | "Anda" |
| claimed | `user-check`, `--link` | "Akun keluarga terhubung" (screen reader) |
| proposal | 2 px dashed (6 4) `--pending-edge`, `--pending-tint` | `clock` "Usulan" |
| empty slot (Leluhur, members) | 1.5 px dashed (4 4), no fill | `plus` "Ayah belum diisi", "Ibu belum diisi" |
| stored unknown person | a normal card | `circle-help` "Belum diketahui" |
| already drawn elsewhere | a full-size card on `--bg`, solid edge, no glyph | the name, `arrow-up-right` "sudah tampil" |
| archived (when shown) | `--surface-2` | `archive` "Diarsipkan" |

**The years line always fits.** When it is too long, in this order: an academic suffix goes back to the name; " Anda"
is dropped from a relation word; "wafat, tahun belum diisi" becomes "wafat"; "tahun belum diisi" becomes "belum diisi";
then "…". A suffix that does not fit the name's two lines either gives way with its comma: "Dewi Rahman…", never
"Rahman,…". The full text stays in `title` and `aria-label`. Tapping an "already drawn" card selects that person and
centres their real card in one move; it never looks selected itself.

### 11.3 Lines

Constant width on screen at every zoom. A non-default line carries its word as a chip (24 px, radius 6).

| Line | Drawing | Chip |
|---|---|---|
| descent | 2 px solid `--line`: stem, family bar, drops | |
| couple | "=", two 1.5 px rules 2 px apart, at mid-height between the cards | "ke-1", "ke-2" when either has 2 or more marriages |
| couple, not side by side | the same "=" as a bracket under the row, first lane 12 px below the cards, then 8 px each | "ke-n" |
| ended by death | "=" unbroken | "hingga 2015" |
| divorced | a 10 px gap in the "=" with two 45° ticks | "cerai 2001" |
| married again to the same person | one couple, one number | "ke-1 · rujuk 2010" |
| parents together, no marriage line | one solid 2 px bracket under the two cards, no "=" | |
| adopted | solid drop with an open ring, radius 5, 6 px below the bar | "angkat" |
| raised | round dots every 6 px | "asuh" |
| twins | drops leave the bar from one point | "kembar" |
| proposal | 2 px dashed (6 4) `--pending-edge` | `clock` "Usulan" |
| empty slot | 1.5 px dashed (4 4) `--border-control` | |
| path ("Jalur") | 3 px `--path`; a couple keeps its "=" in `--path` | |

1. Dashed is "not real yet", dotted is "raised", a ring is "adopted", a break with ticks is "divorced". Nothing else.
2. No line or card is ever dimmed or faded.
3. Where two families cross, the later one has a 2 px casing in the canvas colour on each side, so a crossing never
   reads as a junction. The selected path stays whole at a crossing.
4. No tab, chip or pill covers a line that is not its own.
5. The path runs from the centred person to the selected one; with nobody else centred, up to the topmost ancestor. The
   panel's relation line says the same thing in words.

### 11.4 Structure

- Husband left, wife right. With two or more marriages the shared person stands in the middle and the spouses in
  marriage order from left to right, the first half (rounded up) at the left: "Nadia (ke-1) | Ahmad | Rina (ke-2)".
- Children stand in birth order under their own parents' bar. Half siblings hang from different couples; say "seayah"
  or "seibu", never "tiri".
- One place per person. An adopted child hangs from the adoptive parents; the panel names the birth parents.
- A proposal is never counted, folded or used to derive a relation.

### 11.5 Zoom, opening and folding

- **Two levels.** Baca (k 0.9 to 2): cards. Ikhtisar (k 0.2 to 0.9): bars 28 px tall, which the lines run on to meet,
  with at most 40 labels in 14/600 at a constant screen size. They switch at 0.85 and 0.95. Font size is never a
  function of k. Who gets a label, in order: the selected, centred and "Anda" people, then people with children (most
  descendants first), then everyone else top to bottom, left to right; a label is drawn only where it overlaps no
  other label, pill or chip.
- **Every tree opens at k 1** with the start person 40 % down the free canvas, moved by up to 40 px so that no card or
  chip is cut. When the tree is cut on one side while the other side of the canvas is empty, it opens moved into the
  empty side, by no more than what is cut. It never opens at "fit all". Start: the selected or centred person, else
  "Anda", else the founders (share page) or the tree's main root.
- "Lihat semua" is the only fit. Drag and wheel pan; pinch and Ctrl/⌘ + wheel zoom; double-tap zooms in one step.
- A pan causes no React commit, also with 600 people.
- **The fold pill** ("3 anak", 32 px, hit 48) is the only fold control on the canvas. It sits on the family's own stem
  and never touches another pill or line. Folding hides all descendants of that family; the parents stay.
- A tree wider than 1.5 screens folds from the youngest generation up, only where that makes it narrower. The top two
  generations, the centred person's line and recently edited people stay in view, with their partners. A viewer's own
  folds are kept per tree and turn automatic folding off.

### 11.6 Rail and legend

- **Generation rail:** 64 px (36 under 1024), numeral "III" and decade "1990-an"; numerals only on phones, tablets and
  in Ikhtisar. It follows vertical movement only and cannot be tapped.
- **Legend ("Keterangan"):** on every tree screen; a popover, or a sheet on phones. Every glyph and line has one row
  with one word, and it lists only what this viewer can see.

### 11.7 What redacted audiences see

Pembaca and public links get the same rules, applied on the server before the data leaves it.

- Living people: no birth date, photo or notes; the card says "Masih hidup". Their names are visible.
- An ended marriage between two living people is left out: their children hang from the "parents together" bracket,
  with no comment. Any other ended marriage is a plain "=".
- A Pembaca who has claimed their own person sees that person's own parent and spouse links in full.
- No divorce, adoption or asuh mark, no proposals and no empty slots. A living child shows one set of parents as
  ordinary descent.
- The lock note: "Masih hidup. Tanggal lahir, foto, dan catatannya hanya terlihat oleh Pemilik dan Kontributor pohon
  ini."

### 11.8 Print, preview images and e-mail

- **Print:** one poster style, this same tree language in the full geometry on white (`.poster-sheet`), always light.
- **OG images** (`frontend/lib/og-image.tsx`): 1200 x 630, flat `--deep`, everything inside the centre 630 x 630,
  digits in Literata. The share card carries the wordmark, "Pohon keluarga", the family's name, the counts, the
  founders joined by the drawn "=" and the motif.
- **E-mail:** one plain template: the wordmark as an image, 16 px system sans, one `#175A3E` button with white text, no
  pictures of people. Lines with digits use `Georgia, serif`.

## 12. Accessibility

- WCAG 2.2 AA in both themes. Status, gender and death are never told by colour alone.
- Each page has one `h1` and a skip link to its content; on the workspace it reads "Lewati ke pohon".
- The canvas is one Tab stop with roving focus; fold pills are stops of their own. Arrow keys move between people,
  Enter selects, Esc closes the top layer. Moving the focus never changes the selection.
- A card's spoken name is the full stored name, the gender, then its state: "H. Bapak Rahman, laki-laki, sudah wafat,
  1940–2015".
- Closing a layer returns focus to what opened it. Every drag has a button or key alternative.
- The share page has a list view, "Daftar", that works without JS.
- At 200 % text size, panels and dialogs reflow to one column.

## 13. Do's and don'ts

**Do**

- Use the tokens, base classes and components above; a new value needs a new line here first.
- Design the phone first, at 390 x 844 in WhatsApp's in-app browser, then 1440 x 900, and look at both themes.
- Give every symbol its word, and every disabled action that may surprise its reason.
- Show the real renderer when you show a tree, and tag examples "Contoh". A picture of the app holds no picture of a
  button: an action in it is a neutral tag.
- On phones, fold the landing's reference sections (who may do what, why families start) like the questions.
- Say who and what: "1 usulan menunggu persetujuan Anda · Kirana, anak Citra, diusulkan oleh Budi".
- Offer "Urungkan" after a change that can be undone, instead of asking first.
- Use only the fictional Rahman family in examples, fixtures and screenshots.

**Don't**

- Don't use gold, brass, gradients, glow, glass, blur, 3D, sepia "parchment", torn paper, scrolls, seals or
  calligraphy.
- Don't draw a leafy or banyan tree as a mark, or use motifs tied to one ethnic group (batik, songket, wayang,
  anyaman).
- Don't use state, party or religious emblems, and no symbol for death beyond the double frame.
- Don't invent testimonials, member counts or ratings, or use stock photos of smiling families.
- Don't add hint chips on the tree, a minimap, upsell badges, confetti or count-ups.
- Don't dim what is not selected, and don't use red for a limit, a rejection or the dead.
- Don't write literal colours, sizes, radii, durations or curves in components.

## 14. Copy

Indonesian first; English is a faithful translation. Strings live in the i18n files, `lib/tree-words.ts`,
`lib/kin-words.ts`, `lib/landing-copy.ts` and `lib/legal-copy.ts`.

1. **"Anda", always, with a capital.** Never "kamu" or "-mu". Prefer a verb without a pronoun: "Tambahkan orang tua".
2. **Specific and calm.** Say what happened and what to do next. No slang, no blame. "Tidak ada koneksi internet.
   Periksa sinyal atau Wi-Fi, lalu coba lagi."
3. **Roles:** "Pemilik", "Kontributor", "Pembaca" (EN "Owner", "Editor", "Viewer"). Never "penonton" or "editor" in
   Indonesian. In a sentence, the reviewer is "admin".
4. **One word per thing:** a change waiting is "Usulan" on the card and "Menunggu persetujuan" in pills and the panel;
   "Tema" is light or dark, "Tampilan" is the tree view: "Garis keturunan", "Semua", "Leluhur", "Keturunan".
5. **Sentence case everywhere.** No uppercase labels and no letter-spaced kickers.
6. **Names exactly as stored,** titles included ("H.", "Hj.", "Dr.", "S.Pd."). The app never adds, shortens or removes
   one, and never adds "Alm." or "Almh.". Cards clamp at two lines; panel, sheet and profile show the whole name.
   Nicknames are in quotes: "Mbah Kakung".
7. **The dead** are "sudah wafat" or "wafat 2015", without euphemism or symbol. **Divorce** is "cerai 2001" or
   "bercerai", shown to members only. **Adoption** is "angkat", with "anak kandung dari …" in the panel for members.
8. **Kinship** states the relation, then the call terms: "Biasa dipanggil: Tante, Bibi", with a comma, never a slash.
   An unknown relation is "Belum terhubung", with "Ada yang salah?".
9. **Dates** come from `frontend/lib/format.ts`, never `toLocale*`. Card: "lahir 1965", "1940–2015", "± 1943–2020",
   "1880–?", "wafat 2015". Panel: "Lahir 2 November 1965 · 61 tahun", "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia
   75", "Lahir sekitar 1943 · Wafat 2020". The en dash has no spaces around it; "±" has one after it.
10. **The product is "Jejak Silsilah"** everywhere; "Silsilah" alone is only the home-screen name. In running text
    "silsilah" is the common noun.
11. **Prices and limits** are read from `frontend/lib/catalog.json`, never typed.
12. **Separators:** a middle dot with spaces joins facts ("12 orang · 4 generasi"). Avoid long dashes in sentences.

## 15. How it is kept

`npm test` in `frontend/` checks contrast, declared tokens, forbidden styles (`lib/ui-rules.test.mjs`), the register
and the date formats. `npm run qa` checks every route in a browser: text size, targets, one filled button, axe, themes,
reduced motion and the tree's lines. If a check fails, fix the code, or change this file and the check together, with a
reason. Never loosen a check to pass.
