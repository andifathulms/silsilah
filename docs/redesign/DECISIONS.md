# DECISIONS: the Silsilah design system ("Buku Terang")

Round 2, lead-designer synthesis. Every statement here is binding for the canvas builders (round 3) and the plan
writers (round 4). Where a direction, a judge or a spec file disagrees with this file, this file wins. §11
("Rulings on round 2") is part of this file and wins over every spec; §11.1 lists every spec section it voids, so
nobody needs `CRITIC.md` or a voided spec section to build. A change needs a new line in this file with a reason,
in the same change.

Companion files (same folder): `tokens.css` (the tokens and base classes, values only from this file),
`foundations.html` (rendered to `foundations-light.png` and `foundations-dark.png`), `synth/palette.py`
(re-runnable contrast check: `python3 -I synth/palette.py --md`, exits 1 on any failure; 164 pairs, 0 failures),
`synth/pairs.md` (its output), `synth/fonts/` (the measured font files).

Conventions: px are CSS px. "k" is the tree camera scale. "Coarse" means `(pointer: coarse)`. Indonesian UI copy is
quoted exactly; explanation is in English. "Members" means Owner and Editor of the tree (UI words "Pemilik" and
"Kontributor"); a Viewer is "Pembaca" (§11.16). "Redacted audiences" means Pembaca and public share links (§11.13).

---

## 1. Base and grafts

### 1.1 Scores

| Direction | Elders | Brand | Engineering | Total | Rank |
|---|---|---|---|---|---|
| A "Buku Turun-temurun" (family book, Literata names, pedigree glyphs) | 46 | 44 | 41 | 131 | 2 |
| **B "Pucuk Terang" (legibility-first, Atkinson, opens at k 1, Ikhtisar)** | **50** | 37 | **49** | **136** | **1** |
| C "Jalinan" (anyaman, terracotta knots, Labrada + Radio Canada) | 41 | 46 | 38 | 125 | 3 |

### 1.2 Decision

**Base: B.** Two of three judges rank it first and it has the highest total. It is the only direction that keeps
names at 14 px or more on screen at every zoom (it opens at k 1 and switches to an overview instead of shrinking
text), it preloads the least font data (34 KB), and its migration (aliased tokens, phased) is the one a
medium-effort agent can execute without judgement.

B's weaknesses are fixed by grafts, mostly from A, whose tree grammar the brand and engineering judges both prefer:

| # | Graft | From | Replaces in B | Why |
|---|---|---|---|---|
| G1 | "Angka" digits face: a 6.2 KB Literata subset (U+0025, U+0030-0039, U+00B1, U+2013), first in `--font-sans` | A | Atkinson digits (slashed zero) | All three judges: years must read "1940", never "194Ø". `.code` alone keeps Atkinson's slashed zero |
| G2 | Couple line = neutral "=" double rule with words for order and ending | A | B's 3 px Rimba couple line | Fixes B's path vs couple collision (2.06:1, hue only). Green on the canvas now means only "selected" and "path" |
| G3 | Deceased = double frame + full years + name in full ink, no symbol, no automatic "Alm." | A | B's toned fill alone (1.22 step) | A non-colour cue that works without dates; respectful (brand) |
| G4 | Generation rail "I / 1940-an" (Literata numeral + decade) | A | B's Atkinson rail | Reads as a family record; brand judge's strongest A moment |
| G5 | Share-cover founders line "H. Bapak Rahman = Hj. Ibu Siti" with the tree's own "=" | A | B's two founder cards | "The best single brand moment of all three" (brand) |
| G6 | Literata as the voice of headings, display, the person's name in the panel and profile, the cover, the blog body | A (limited) | B's Atkinson 700 headlines | Brand judge: B's sans-only voice "turns a family record into a form". Atkinson keeps every control, card and input |
| G7 | "Masih hidup" in the years slot of redacted living people | A | B's empty line | An empty line looks broken to an elder |
| G8 | Notice text names who and what: "1 usulan menunggu persetujuan Anda · Kirana, anak Citra, diusulkan oleh Budi" | A | B's generic count | Concrete words cut cognitive load |
| G9 | Motion rules: no overshoot, exit at most 2/3 of its enter, camera never moves while a finger is down, stagger at most 80 ms per row and 4 rows | A | B's 1.5 % overshoot allowance, 6 rows | Calm for unsteady hands |
| G10 | Touch rule: 48 px default on all pointers, 56 px phone primary; coarse targets measured on screen after the camera transform; nothing tappable on or over a line | A | B's 44 px context bar and fold pill | Elders |
| G11 | Phone sheet footer "Tambah keluarga untuk Ahmad" with a 2 x 2 grid of 48 px outline buttons | A | B's single sheet button | Elders; one entry point on phone |
| G12 | Stepped lanes for three or more spouses; per-union stem and order word | C | B's unrouted third spouse | Engineering: fixes tree.md finding 2 (no spouse chained to the next) |
| G13 | Camera offsets by the sheet detent; disabled actions carry their reason ("Ayah dan ibu sudah ada") | C | none | Selected person never hidden; nothing dead without a reason |
| G14 | Share-sheet lock note "Masih hidup. Tanggal lahir, foto, dan catatannya hanya terlihat oleh Pemilik dan Kontributor pohon ini." (wording amended, §11.13: Pembaca are family too and still get the redaction) | C | B's empty years | Explains redaction where elders look |
| G15 | All-pairs contrast script as a CI guard (`synth/palette.py` becomes `frontend/lib/palette.test.mjs`) | C | none | Measured contrast cannot regress |
| G16 | Landing kinship sentence, line 1 "Ketuk siapa saja. Dewi adalah bibi Citra, adik perempuan ayahnya." line 2 "Biasa dipanggil: Tante, Bibi" (amended, §11.14: the engine's formal term is "bibi", "Tante" is a call term) | C | none | Most persuasive proof (brand) |
| G17 | Share cover on solid Rimba with the family name in Literata | B + C | A's paper cover | Most forwardable from WhatsApp (brand) |
| G18 | The share tree follows the device's colour scheme; the cover stays light-on-Rimba | elders | B's light-only share | Night reading from WhatsApp without a toggle |

**Rejected outright:** C's coloured italic H1 phrase (a Vowvella device) and any italic on the landing or cover;
C's `stroke-dashoffset` drawing; C's reversed gender shapes; C's on-canvas "+ Tambah kerabat" tab; the anyaman
lattice; brass or gold anywhere in the UI (A's brass hairline included); A's continuous semantic-zoom formula
`16/k*0.8`; A's 13 px floor; A's 12 px gender glyph; the word "Eyang" in headline or section copy (use
"kakek-nenek"); C's terracotta second brand colour; initials on tree cards.

**Engineering binding fixes adopted as written:** `subsets: ["latin"]` only in every `next/font/google` call
(subsets is the preload list in Next 16, `font.md`:148); discrete zoom levels with hysteresis, no font size as a
function of k; rAF camera with no React commit during a pan; data-gated cues ship after their data; layout
constant changes update CLAUDE.md "Frontend notes" and the layout tests in the same commit; text never sits on
a graphics-only green.

---

## 2. Concept

**"Buku Terang"** (the clear book: the family book that everyone can read).

Jejak Silsilah is the family book that an aunt keeps up to date and the whole family opens from a WhatsApp
link: grandparents on a mid-range Android phone inside WhatsApp's browser, cousins on a laptop, the organiser on
either. Every screen must be readable at arm's length without zooming, and every line in the tree must say one
thing that a grandmother can name. The tree is set like a record, not drawn like a picture: square and circle,
the "=" of marriage, a double frame for those who have died, generations numbered in the margin, and plain
Indonesian words wherever a symbol could be misread. Colour is a calm forest green on a leaf-tinted page; it marks
the one next action and the person you are looking at, nothing else. Confidence comes from accuracy, care for the
dead and privacy for the living, not from decoration.

**Avoid:** genealogy-site clutter (hints, badges, DNA upsells); stock photos of smiling families; sepia
"old parchment" kitsch, torn paper, scrolls, wax seals, calligraphy; brass or gold; the banyan (beringin) or any
leafy tree drawing as a mark or motif; state, party or religious emblems (no crescent, cross, jasmine for death,
no automatic "Alm."); motifs tied to one ethnic group (batik, songket, wayang, anyaman lattices); gradient washes,
glow, glass, blur, 3D; italic display phrases; uppercase letter-spaced eyebrows; emoji; count-ups, confetti,
celebration; invented testimonials, member counts or ratings.

### 2.1 Principles

1. **Terbaca tanpa zoom (readable without zooming).** Body and inputs are 16 px, nothing is below 14 px, and a
   name in the tree is never drawn below 14 px on screen at any zoom. Reason: 64 % of today's sizes are 13 px or
   less, and tree names render at 7.8 px at the default fit (tree.md #1).
2. **Satu gambar, satu arti (one drawing, one meaning).** Every line, frame and glyph has exactly one meaning and
   one word in the legend. Dashed always means "not real yet" (a proposal or an empty slot). Reason: today "dashed"
   means four things and an ended marriage is never drawn (system.md 9.2).
3. **Bentuk dan kata dulu, warna ketiga (shape and word first, colour third).** Gender is a shape, death is a
   double frame and full years, a proposal is dashes + clock + "Usulan", an ended marriage is a break + "cerai
   2001". Colour only reinforces. Reason: today's gender hues are CIEDE2000 8.4 apart under protanopia.
4. **Satu tombol utama (one filled button per screen).** It is Rimba green; every other action is outline, text
   link or icon + word. Reason: the organiser must always see the next step on a busy canvas.
5. **Garis sebelum bayangan (borders before shadows).** Cards and controls separate from the page by a border of
   3:1 or more; one shadow exists, for floating layers. Reason: a light card on a light page is 1.12:1 and
   disappears on a cheap LCD in sunlight.
6. **Tumbuh, bukan melompat (it grows, it does not jump).** Motion shows where a change came from or went; the
   camera moves at most once per action and never under a finger. Reason: every save today jumps twice with no
   confirmation (capture-app.md #3).
7. **Jujur dan menjaga (honest and protective).** The landing shows the real renderer tagged "Contoh"; living
   people are redacted on the server and the page says so in words. Reason: CLAUDE.md privacy rules; shared
   taste rule 1.

---

## 3. Colour: "Rimba di Daun Muda" (forest ink on young-leaf paper)

The page is a pale young-leaf green (`#EDF1E7`), the ink is green-black, and one forest green ("Rimba",
`#175A3E`, the owner's green kept within 1 step of today's `#16563d`) carries every primary action, the selected
person and the highlighted path. A second, livelier green ("Pucuk", `#2E9150`) appears only inside the mark.
There is no gold, no brass and no second brand hue. It replaces today's forest + about 10 golds + three gradients.

Distinctness (CIEDE2000 of the page colour, `synth/de.py`): afmstudio paper 4.16, afmstudio sunk 3.73, Vowvella
porcelain 5.26, Vowvella paper 4.91, nusantara paper 7.46, Silsilah today 3.80. The leaf tint is what keeps the
page off the siblings' neutral and cream papers.

All ratios: WCAG 2.x, measured by `synth/palette.py` (164 pairs, both themes, 0 failures; the full list is in
§3.9). Text needs 4.5:1, UI graphics, control borders and tree lines need 3:1, descent and couple lines need
4.5:1 (sunlight margin, elders' graft).

### 3.1 Theme decision

- **Light is the designed-for theme.** Dark ("Teduh", night) stays for the signed-in app, with the toggle moved
  from the top bar into the account menu: row label "Tema", options in this order "Ikuti perangkat · Terang ·
  Gelap" (critic 23). "Tampilan" means the tree view only ("Tampilan: Garis keturunan"). Storage key stays
  `silsilah_theme` (`"light"`, `"dark"`, absent = follow the device), set before paint by the existing inline
  script in `app/layout.tsx`.
- **Always light:** the landing (`/`, `/en`), the blog, pricing and checkout, `/pay/*`, login, join, the legal
  routes (`/privasi`, `/ketentuan`, `/pengembalian-dana`, `/kontak`, `/en/privacy`, `/en/terms`, `/en/refunds`,
  `/en/contact`), the 404 page, the share **cover**, print (`.poster-sheet`, §11.22), OG images, emails. Their root
  element carries `data-theme="light"` (critic 29).
- **Follows the app theme:** every signed-in app route, `/akun` included (critic 29).
- **Follows the device, no toggle:** the share **tree** (after the cover). Its wrapper gets `data-theme` from
  `matchMedia('(prefers-color-scheme: dark)')` (inline script before paint, plus a change listener).
- Mechanism: `:root, [data-theme="light"]` declares the light tokens; `:root[data-theme="dark"],
  [data-theme="dark"]` declares the dark ones; a nested scope re-declares its own set. `color-scheme` follows.

### 3.2 Light tokens

| Token | Hex | Use | Measured |
|---|---|---|---|
| `--bg` | `#EDF1E7` | page, tree canvas | |
| `--surface` | `#FCFDF9` | cards, nodes, panel, inputs, sheets (always with a border) | 1.12 vs bg |
| `--surface-2` | `#E3E8DC` | sunk areas, segmented track, hover rows, skeleton | 1.09 vs bg |
| `--deceased-fill` | `#E3E8DC` | deceased node fill (equal to surface-2) | 1.22 vs surface |
| `--border` | `#D3D9CC` | dividers and hairlines only (decorative) | 1.41 on surface |
| `--border-control` | `#717A6E` | inputs, outline buttons, toggles, node edges, placeholder dashes | 4.36 surface · 3.89 bg · 3.58 surface-2 |
| `--line` | `#56635A` | tree descent and couple lines | 5.51 bg · 6.18 surface |
| `--frame-deceased` | `#6A7367` | both rings of the deceased double frame | 4.30 bg · 3.95 deceased fill |
| `--ink` | `#14201A` | text, names | 14.65 bg · 16.43 surface · 13.46 surface-2 · 13.78 accent-tint |
| `--ink-soft` | `#34433A` | secondary text, years, hover edge | 9.12 · 10.23 · 8.38 · 8.58 |
| `--muted` | `#535E56` | meta, hints, "Masih hidup", decades | 5.91 · 6.62 · 5.43 · 5.56 |
| `--placeholder` | `#5E685F` | input placeholder | 5.68 surface |
| `--accent` (Rimba) | `#175A3E` | the one filled button, selected edge, path, "Anda" tab, wordmark mark | 7.14 vs bg; white on it 8.18 |
| `--accent-hover` | `#0F4A32` | filled hover and pressed (darker in both themes) | white 10.26 |
| `--on-accent` | `#FFFFFF` | text and icons on accent | |
| `--accent-tint` | `#DCEDE1` | selected node fill, active segment, selected rows | ink 13.78 · link 5.68 |
| `--link` | `#17664A` | links (underlined 1 px, offset 3 px), active tab text | 6.04 bg · 6.77 surface · 5.55 surface-2 |
| `--focus` | `#17664A` | focus outline 3 px, offset 2 px | 6.04 bg · 6.77 surface · 5.68 accent-tint |
| `--path` | `#175A3E` | highlighted path line | 7.14 bg |
| `--selected-edge` | `#175A3E` | selected node edge | 7.14 bg · 6.71 on accent-tint |
| `--leaf` (Pucuk) | `#2E9150` | the mark's child diamond only; never text, never a line | 3.47 bg |
| `--deep` (Rimba-800) | `#123F2C` | share cover block, landing final band (solid, no gradient) | |
| `--on-deep` | `#F1F5EF` | text on deep; the light CTA fill on deep | 10.74 on deep |
| `--on-deep-soft` | `#C6D8CB` | secondary text on deep | 7.94 on deep |
| `--motif-on-deep` | `#C6D8CB` at 22 % opacity | the cover's line fragment (decorative, §6.3) | about 1.6:1, decoration only |

### 3.3 Dark tokens ("Teduh")

| Token | Hex | Measured |
|---|---|---|
| `--bg` | `#0F1511` | |
| `--surface` | `#162019` | 1.10 vs bg |
| `--surface-2` / `--deceased-fill` | `#1E2A22` | 1.24 vs bg |
| `--border` | `#2B372E` | 1.35 on surface (decorative) |
| `--border-control` | `#7B887D` | 4.51 surface · 4.98 bg · 4.02 surface-2 |
| `--line` | `#8C998F` | 6.22 bg |
| `--frame-deceased` | `#86938A` | 5.77 bg · 4.65 deceased fill |
| `--ink` | `#ECF1EC` | 16.17 bg · 14.63 surface · 13.03 surface-2 · 11.88 accent-tint |
| `--ink-soft` | `#C5CFC6` | 11.55 · 10.45 · 9.30 · 8.49 |
| `--muted` | `#9DA99F` | 7.58 · 6.86 · 6.11 · 5.57 |
| `--placeholder` | `#97A399` | 6.39 surface |
| `--accent` | `#2B8457` | 4.00 vs bg (3:1 needed); white on it 4.62 |
| `--accent-hover` | `#1F6E47` | white 6.21 (darker, not lighter) |
| `--on-accent` | `#FFFFFF` | |
| `--accent-tint` | `#1B3324` | ink 11.88 · link 7.40 |
| `--link` / `--focus` | `#7FD0A0` | 10.07 bg · 9.11 surface |
| `--path` / `--selected-edge` | `#62C281` | 8.41 bg |
| `--leaf` | `#62C281` | |
| `--deep` / `--on-deep` / `--on-deep-soft` | `#123F2C` / `#F1F5EF` / `#C6D8CB` | same as light (the cover is never dark) |

### 3.4 Status triples (text, tint, edge-and-icon)

Status is always icon + word + tint, never colour alone. A bad outcome (plan limit, rejected proposal, wrong join
code) is `info` or `pending`, never `danger`; `danger` is for system errors and destructive confirmations only.

| Status | Light text / tint / edge | Light measured | Dark text / tint / edge | Dark measured | Icon (lucide) + word |
|---|---|---|---|---|---|
| danger | `#A12E1E` / `#FBE9E4` / `#C2412B` | 6.11 on tint, 6.27 bg; edge 4.49 bg | `#F29A86` / `#3A1D17` / `#E0806A` | 7.12; edge 6.57 | `circle-alert` + "Gagal disimpan" (or the problem) |
| pending | `#8A5200` / `#FCEFD8` / `#A86800` | 5.62 on tint, 5.58 bg; edge 3.95 bg | `#F2BE68` / `#36290F` / `#D99A30` | 8.33; edge 7.59 | `clock` + "Menunggu persetujuan" / "Usulan" |
| success | `#3B6420` / `#E6EFDA` / `#5F7F43` | 5.85 on tint; edge 3.98 bg | `#AFCB8E` / `#22301A` / `#86A566` | 7.81; edge 6.68 | `check` + "Tersimpan" / "Disetujui" |
| info | `#24598A` / `#E3EDF6` / `#4F7799` | 6.17 on tint; edge 4.14 bg | `#93C1EC` / `#17283A` / `#6E9CC6` | 7.91; edge 6.37 | `info` + the message |
| toast (inverse) | text `#FFFFFF` on `#14201A`; icons ok `#7FD0A0`, error `#F08A70` | 16.78; 9.14; 6.85 | text `#14201A` on `#ECF1EC`; icons ok `#1F6A3A`, error `#B0412A` | 14.67; 5.77; 5.05 | |

Success `#3B6420` is a yellow leaf green and never fills a button; it cannot be mistaken for Rimba. Pending amber
appears only for proposals and waiting states; it never draws a solid line (§8).

### 3.5 Tree colours (canvas = `--bg`)

| Element | Light | vs canvas / own fill | Dark | Non-colour cue |
|---|---|---|---|---|
| Living node | fill `--surface`, edge 1.5 px `--border-control` | edge 3.89 | `#162019` / `#7B887D` 4.98 | single frame |
| Deceased node | fill `--deceased-fill`, outer 1.5 px + inner 1 px `--frame-deceased`, 2 px gap | 4.30 canvas, 3.95 fill | `#1E2A22` / `#86938A` 5.77, 4.65 | double frame + full years, name stays `--ink` (13.46) |
| Selected node | fill `--accent-tint`, edge 3 px `--selected-edge` (deceased keeps its fill) | 7.14 | `#1B3324` / `#62C281` 8.41 | heavier frame; panel opens |
| Focused node (keyboard) | outline 3 px `--focus`, offset 3 px | 6.04 | 10.07 | outline outside the frame |
| Centred node (view root) | as its state + `locate-fixed` 16 px icon in the state slot (right end of the years line), `--ink-soft` | icon 9.12 | | icon + sr "pusat tampilan" |
| "Anda" (share) | tab above the top edge: `--accent` fill, "Anda" `--on-accent` 14/700 + `user` icon | white 8.18 | `#2B8457` white 4.62 | the word "Anda" |
| Pending ghost | fill `--pending-tint`, edge 2 px dashed (6 4) `--pending-edge`, label `--pending` | edge 3.95; label 5.62 | `#36290F` / `#D99A30` 7.59 | dashes + `clock` + "Usulan" |
| Placeholder "belum diisi" | no fill, 1.5 px dashed (4 4) `--border-control`, text `--muted` | 3.89 | 4.98 | dashes + `plus` + "Ibu belum diisi" |
| Placeholder person (stored, `is_placeholder`) | as living: fill `--surface`, solid 1.5 px `--border-control`; name `--ink`; years line `circle-help` 16 + "Belum diketahui" `--muted` | 3.89; text 6.62 | 4.98 | icon + "Belum diketahui" (never dashed, §11.25) |
| Reference card ("sudah tampil") | full card size (184 x 76, 148 x 76 compact), fill `--bg`, solid 1.5 px `--border-control`, no gender glyph; name 16/700 `--ink-soft` (2-line clamp), second line `arrow-up-right` 16 + "sudah tampil" 14/500 `--muted` (§12.1) | 3.89; text 9.12 / 5.91 | 4.98; text 11.55 / 7.58 | the words (never dotted, §11.3) |
| Archived (only when "Tampilkan arsip" is on) | fill `--surface-2`, edge `--border-control` | 3.89 | | `archive` icon + "Diarsipkan" |
| Claimed | `user-check` 16 px in the state slot (right end of the years line), `--link` | 6.04 | `#7FD0A0` | icon + sr "Akun keluarga terhubung" |
| Gender glyph, male | square 24 (radius 3), fill `#DCE9EA`, edge 1.5 px `#2C5B62` | edge 7.39 surface, 6.06 deceased | `#1E3337` / `#A6D3DA` 10.32, 9.19 | square |
| Gender glyph, female | circle 24, fill `#F6E4DC`, edge 1.5 px `#8A4330` | 7.03, 5.76 | `#3A2620` / `#F0B9A4` 9.71, 8.64 | circle |
| Gender glyph, empty | diamond (square 17 rotated 45°, 24 across), fill `#E8EAE3`, edge 1.5 px `#535E56` | 6.62, 5.43 | `#242B26` / `#B4BDB5` 8.68, 7.72 | diamond, no hue |
| Line: descent | 2 px solid `--line` | 5.51 | `#8C998F` 6.22 | solid |
| Line: couple | "=" double rule `--line` | 5.51 | 6.22 | two rules |
| Line: co-parents (no marriage line) | 2 px solid `--line` bracket under the two cards (§8.3) | 5.51 | 6.22 | a single bracket, no "=" |
| Line: highlighted path | 3 px solid `--path`; a couple rule on the path turns `--path` | 7.14 | `#62C281` 8.41 | width 3 vs 2; selected frame |
| Line: pending | 2 px dashed (6 4) `--pending-edge` | 3.95 | 7.59 | dashes + "Usulan" chip |
| Line: placeholder | 1.5 px dashed (4 4) `--border-control` | 3.89 | 4.98 | dashes |
| Line chip | fill `--chip-bg` (= `--surface`), 1 px `--border`, text `--ink-soft` 14/600 (never `--ink`; critic 29) | text 10.23 | text 10.45 | the words |
| Fold pill | fill `--surface`, 1.5 px `--border-control`, text `--ink` | edge 3.89 | | "3 anak" |
| Generation rail | numeral `--ink-soft`, decade `--muted`, right rule `--border` | 9.12, 5.91 | | |

The highlighted path differs from the descent line by width (3 vs 2 px) and hue, and from the couple line by
form (single vs double). No other line is green. No line is ever dimmed below its 4.5:1 (no "fade the rest").

### 3.6 Gender in the panel, lists and forms

Panel avatar 64 px: male = square radius 10, female = circle, empty = square radius 10 on `#E8EAE3` with no hue.
Initials (Atkinson 22/700) in the edge colour on the tint (6.07 / 5.83 / 5.58), or the photo when the viewer may
see it. The facts line always gives the word: "Laki-laki", "Perempuan", "Jenis kelamin belum diisi". Lists and
rows use the 24 px glyph. Forms offer exactly two shape buttons, "Laki-laki" (square) and "Perempuan" (circle),
plus "Belum tahu" as a text option (gender is male, female or empty; CLAUDE.md).

### 3.7 Colour by area

App screens: page and canvas 70 %, surfaces 16 %, ink text 8 %, tree lines 3 %, Rimba 3 % or less (one button,
selection, path, mark), status inks 1 % or less and only when something is in that state, Pucuk under 0.2 %
(mark only). Landing first screen: the same, plus the deep band below the fold at most once per three screens.

### 3.8 Colour rules

1. **One filled button per screen, Rimba.** No other fill colour for actions. Destructive confirmation uses an
   outline button with `--danger` text and edge, never a red fill.
2. **Green on the canvas means "selected" or "path".** Nothing else on the tree is green.
3. **Text never sits on a graphics-only colour.** `--leaf`, `--pending-edge`, `--border-control`, `--line` are
   never backgrounds for text (white on `#2E9150` is 3.98).
4. **Hover goes darker in both themes**; hover changes colour only, never position or shadow.
5. **Pending is amber and dashed**, always with `clock` + a word; amber never draws a solid line.
6. **Deceased is never greyed out.** The name keeps `--ink`; the frame and the years carry the meaning.
7. **No gold, brass, gradients, glow, glass, blur, or opacity washes** over text. The only opacity colour is the
   cover's decorative line fragment (§6.3).
8. **Every new token pair is added to the contrast test** in the same change (`frontend/lib/palette.test.mjs`,
   generated from `synth/palette.py`); the test fails under 4.5 (text), 3.0 (graphics), 4.5 (tree lines).

### 3.9 Measured pairs (output of `synth/palette.py --md`)

| Theme | Pair | Foreground | Background | Ratio | Needs |
|---|---|---|---|---|---|
| light | ink text | `--ink` #14201A | `--bg` #EDF1E7 | 14.65 | 4.5 |
| light | ink text | `--ink` #14201A | `--surface` #FCFDF9 | 16.43 | 4.5 |
| light | ink text | `--ink` #14201A | `--surface-2` #E3E8DC | 13.46 | 4.5 |
| light | ink text | `--ink` #14201A | `--accent-tint` #DCEDE1 | 13.78 | 4.5 |
| light | ink-soft text | `--ink-soft` #34433A | `--bg` #EDF1E7 | 9.12 | 4.5 |
| light | ink-soft text | `--ink-soft` #34433A | `--surface` #FCFDF9 | 10.23 | 4.5 |
| light | ink-soft text | `--ink-soft` #34433A | `--surface-2` #E3E8DC | 8.38 | 4.5 |
| light | ink-soft text | `--ink-soft` #34433A | `--accent-tint` #DCEDE1 | 8.58 | 4.5 |
| light | muted text | `--muted` #535E56 | `--bg` #EDF1E7 | 5.91 | 4.5 |
| light | muted text | `--muted` #535E56 | `--surface` #FCFDF9 | 6.62 | 4.5 |
| light | muted text | `--muted` #535E56 | `--surface-2` #E3E8DC | 5.43 | 4.5 |
| light | muted text | `--muted` #535E56 | `--accent-tint` #DCEDE1 | 5.56 | 4.5 |
| light | input placeholder | `--placeholder` #5E685F | `--surface` #FCFDF9 | 5.68 | 4.5 |
| light | deceased name | `--ink` #14201A | `--deceased-fill` #E3E8DC | 13.46 | 4.5 |
| light | deceased years | `--ink-soft` #34433A | `--deceased-fill` #E3E8DC | 8.38 | 4.5 |
| light | pending ghost name | `--ink` #14201A | `--pending-tint` #FCEFD8 | 14.77 | 4.5 |
| light | fold pill / overview label text | `--ink` #14201A | `--chip-bg` #FCFDF9 | 16.43 | 4.5 |
| light | line chip text | `--ink-soft` #34433A | `--chip-bg` #FCFDF9 | 10.23 | 4.5 |
| light | link | `--link` #17664A | `--bg` #EDF1E7 | 6.04 | 4.5 |
| light | link | `--link` #17664A | `--surface` #FCFDF9 | 6.77 | 4.5 |
| light | link | `--link` #17664A | `--surface-2` #E3E8DC | 5.55 | 4.5 |
| light | link | `--link` #17664A | `--accent-tint` #DCEDE1 | 5.68 | 4.5 |
| light | filled button | `--on-accent` #FFFFFF | `--accent` #175A3E | 8.18 | 4.5 |
| light | filled button hover | `--on-accent` #FFFFFF | `--accent-hover` #0F4A32 | 10.26 | 4.5 |
| light | cover title/text | `--on-deep` #F1F5EF | `--deep` #123F2C | 10.74 | 4.5 |
| light | cover secondary | `--on-deep-soft` #C6D8CB | `--deep` #123F2C | 7.94 | 4.5 |
| light | light CTA on deep | `--deep` #123F2C | `--on-deep` #F1F5EF | 10.74 | 4.5 |
| light | danger text on tint | `--danger` #A12E1E | `--danger-tint` #FBE9E4 | 6.11 | 4.5 |
| light | danger text on bg | `--danger` #A12E1E | `--bg` #EDF1E7 | 6.27 | 4.5 |
| light | danger text on surface | `--danger` #A12E1E | `--surface` #FCFDF9 | 7.03 | 4.5 |
| light | danger border/icon on bg | `--danger-edge` #C2412B | `--bg` #EDF1E7 | 4.49 | 3.0 |
| light | danger border on tint | `--danger-edge` #C2412B | `--danger-tint` #FBE9E4 | 4.38 | 3.0 |
| light | pending text on tint | `--pending` #8A5200 | `--pending-tint` #FCEFD8 | 5.62 | 4.5 |
| light | pending text on bg | `--pending` #8A5200 | `--bg` #EDF1E7 | 5.58 | 4.5 |
| light | pending text on surface | `--pending` #8A5200 | `--surface` #FCFDF9 | 6.25 | 4.5 |
| light | pending border/icon on bg | `--pending-edge` #A86800 | `--bg` #EDF1E7 | 3.95 | 3.0 |
| light | pending border on tint | `--pending-edge` #A86800 | `--pending-tint` #FCEFD8 | 3.98 | 3.0 |
| light | success text on tint | `--success` #3B6420 | `--success-tint` #E6EFDA | 5.85 | 4.5 |
| light | success text on bg | `--success` #3B6420 | `--bg` #EDF1E7 | 6.05 | 4.5 |
| light | success text on surface | `--success` #3B6420 | `--surface` #FCFDF9 | 6.79 | 4.5 |
| light | success border/icon on bg | `--success-edge` #5F7F43 | `--bg` #EDF1E7 | 3.98 | 3.0 |
| light | success border on tint | `--success-edge` #5F7F43 | `--success-tint` #E6EFDA | 3.85 | 3.0 |
| light | info text on tint | `--info` #24598A | `--info-tint` #E3EDF6 | 6.17 | 4.5 |
| light | info text on bg | `--info` #24598A | `--bg` #EDF1E7 | 6.39 | 4.5 |
| light | info text on surface | `--info` #24598A | `--surface` #FCFDF9 | 7.16 | 4.5 |
| light | info border/icon on bg | `--info-edge` #4F7799 | `--bg` #EDF1E7 | 4.14 | 3.0 |
| light | info border on tint | `--info-edge` #4F7799 | `--info-tint` #E3EDF6 | 4.00 | 3.0 |
| light | male initials on tint (panel) | `--male-edge` #2C5B62 | `--male-tint` #DCE9EA | 6.07 | 4.5 |
| light | male glyph edge on living card | `--male-edge` #2C5B62 | `--surface` #FCFDF9 | 7.39 | 3.0 |
| light | male glyph edge on deceased card | `--male-edge` #2C5B62 | `--deceased-fill` #E3E8DC | 6.06 | 3.0 |
| light | female initials on tint (panel) | `--female-edge` #8A4330 | `--female-tint` #F6E4DC | 5.83 | 4.5 |
| light | female glyph edge on living card | `--female-edge` #8A4330 | `--surface` #FCFDF9 | 7.03 | 3.0 |
| light | female glyph edge on deceased card | `--female-edge` #8A4330 | `--deceased-fill` #E3E8DC | 5.76 | 3.0 |
| light | none initials on tint (panel) | `--none-edge` #535E56 | `--none-tint` #E8EAE3 | 5.58 | 4.5 |
| light | none glyph edge on living card | `--none-edge` #535E56 | `--surface` #FCFDF9 | 6.62 | 3.0 |
| light | none glyph edge on deceased card | `--none-edge` #535E56 | `--deceased-fill` #E3E8DC | 5.43 | 3.0 |
| light | toast text | `--toast-ink` #FFFFFF | `--toast-bg` #14201A | 16.78 | 4.5 |
| light | toast success icon | `--toast-ok` #7FD0A0 | `--toast-bg` #14201A | 9.14 | 3.0 |
| light | toast error icon | `--toast-err` #F08A70 | `--toast-bg` #14201A | 6.85 | 3.0 |
| light | control border | `--border-control` #717A6E | `--bg` #EDF1E7 | 3.89 | 3.0 |
| light | control border | `--border-control` #717A6E | `--surface` #FCFDF9 | 4.36 | 3.0 |
| light | control border | `--border-control` #717A6E | `--surface-2` #E3E8DC | 3.58 | 3.0 |
| light | node edge vs deceased fill | `--border-control` #717A6E | `--deceased-fill` #E3E8DC | 3.58 | 3.0 |
| light | living node edge vs canvas | `--border-control` #717A6E | `--bg` #EDF1E7 | 3.89 | 3.0 |
| light | descent/couple line vs canvas | `--line` #56635A | `--bg` #EDF1E7 | 5.51 | 4.5 |
| light | deceased outer frame vs canvas | `--frame-deceased` #6A7367 | `--bg` #EDF1E7 | 4.30 | 3.0 |
| light | deceased inner frame vs fill | `--frame-deceased` #6A7367 | `--deceased-fill` #E3E8DC | 3.95 | 3.0 |
| light | highlighted path vs canvas | `--path` #175A3E | `--bg` #EDF1E7 | 7.14 | 3.0 |
| light | selected edge vs canvas | `--selected-edge` #175A3E | `--bg` #EDF1E7 | 7.14 | 3.0 |
| light | selected edge vs its fill | `--selected-edge` #175A3E | `--accent-tint` #DCEDE1 | 6.71 | 3.0 |
| light | pending line vs canvas | `--pending-edge` #A86800 | `--bg` #EDF1E7 | 3.95 | 3.0 |
| light | placeholder dash vs canvas | `--border-control` #717A6E | `--bg` #EDF1E7 | 3.89 | 3.0 |
| light | focus ring | `--focus` #17664A | `--bg` #EDF1E7 | 6.04 | 3.0 |
| light | focus ring | `--focus` #17664A | `--surface` #FCFDF9 | 6.77 | 3.0 |
| light | focus ring | `--focus` #17664A | `--surface-2` #E3E8DC | 5.55 | 3.0 |
| light | focus ring | `--focus` #17664A | `--accent-tint` #DCEDE1 | 5.68 | 3.0 |
| light | filled button vs page | `--accent` #175A3E | `--bg` #EDF1E7 | 7.14 | 3.0 |
| light | filled button vs surface | `--accent` #175A3E | `--surface` #FCFDF9 | 8.00 | 3.0 |
| light | mark leaf vs page | `--leaf` #2E9150 | `--bg` #EDF1E7 | 3.47 | 3.0 |
| light | poster name/text | `--paper-ink` #14201A | `--paper` #FFFFFF | 16.78 | 4.5 |
| light | poster years/meta | `--paper-ink-muted` #535E56 | `--paper` #FFFFFF | 6.77 | 4.5 |
| light | poster tree line vs paper | `--paper-line` #56635A | `--paper` #FFFFFF | 6.31 | 4.5 |
| dark | ink text | `--ink` #ECF1EC | `--bg` #0F1511 | 16.17 | 4.5 |
| dark | ink text | `--ink` #ECF1EC | `--surface` #162019 | 14.63 | 4.5 |
| dark | ink text | `--ink` #ECF1EC | `--surface-2` #1E2A22 | 13.03 | 4.5 |
| dark | ink text | `--ink` #ECF1EC | `--accent-tint` #1B3324 | 11.88 | 4.5 |
| dark | ink-soft text | `--ink-soft` #C5CFC6 | `--bg` #0F1511 | 11.55 | 4.5 |
| dark | ink-soft text | `--ink-soft` #C5CFC6 | `--surface` #162019 | 10.45 | 4.5 |
| dark | ink-soft text | `--ink-soft` #C5CFC6 | `--surface-2` #1E2A22 | 9.30 | 4.5 |
| dark | ink-soft text | `--ink-soft` #C5CFC6 | `--accent-tint` #1B3324 | 8.49 | 4.5 |
| dark | muted text | `--muted` #9DA99F | `--bg` #0F1511 | 7.58 | 4.5 |
| dark | muted text | `--muted` #9DA99F | `--surface` #162019 | 6.86 | 4.5 |
| dark | muted text | `--muted` #9DA99F | `--surface-2` #1E2A22 | 6.11 | 4.5 |
| dark | muted text | `--muted` #9DA99F | `--accent-tint` #1B3324 | 5.57 | 4.5 |
| dark | input placeholder | `--placeholder` #97A399 | `--surface` #162019 | 6.39 | 4.5 |
| dark | deceased name | `--ink` #ECF1EC | `--deceased-fill` #1E2A22 | 13.03 | 4.5 |
| dark | deceased years | `--ink-soft` #C5CFC6 | `--deceased-fill` #1E2A22 | 9.30 | 4.5 |
| dark | pending ghost name | `--ink` #ECF1EC | `--pending-tint` #36290F | 12.40 | 4.5 |
| dark | fold pill / overview label text | `--ink` #ECF1EC | `--chip-bg` #162019 | 14.63 | 4.5 |
| dark | line chip text | `--ink-soft` #C5CFC6 | `--chip-bg` #162019 | 10.45 | 4.5 |
| dark | link | `--link` #7FD0A0 | `--bg` #0F1511 | 10.07 | 4.5 |
| dark | link | `--link` #7FD0A0 | `--surface` #162019 | 9.11 | 4.5 |
| dark | link | `--link` #7FD0A0 | `--surface-2` #1E2A22 | 8.11 | 4.5 |
| dark | link | `--link` #7FD0A0 | `--accent-tint` #1B3324 | 7.40 | 4.5 |
| dark | filled button | `--on-accent` #FFFFFF | `--accent` #2B8457 | 4.62 | 4.5 |
| dark | filled button hover | `--on-accent` #FFFFFF | `--accent-hover` #1F6E47 | 6.21 | 4.5 |
| dark | cover title/text | `--on-deep` #F1F5EF | `--deep` #123F2C | 10.74 | 4.5 |
| dark | cover secondary | `--on-deep-soft` #C6D8CB | `--deep` #123F2C | 7.94 | 4.5 |
| dark | light CTA on deep | `--deep` #123F2C | `--on-deep` #F1F5EF | 10.74 | 4.5 |
| dark | danger text on tint | `--danger` #F29A86 | `--danger-tint` #3A1D17 | 7.12 | 4.5 |
| dark | danger text on bg | `--danger` #F29A86 | `--bg` #0F1511 | 8.58 | 4.5 |
| dark | danger text on surface | `--danger` #F29A86 | `--surface` #162019 | 7.76 | 4.5 |
| dark | danger border/icon on bg | `--danger-edge` #E0806A | `--bg` #0F1511 | 6.57 | 3.0 |
| dark | danger border on tint | `--danger-edge` #E0806A | `--danger-tint` #3A1D17 | 5.46 | 3.0 |
| dark | pending text on tint | `--pending` #F2BE68 | `--pending-tint` #36290F | 8.33 | 4.5 |
| dark | pending text on bg | `--pending` #F2BE68 | `--bg` #0F1511 | 10.87 | 4.5 |
| dark | pending text on surface | `--pending` #F2BE68 | `--surface` #162019 | 9.84 | 4.5 |
| dark | pending border/icon on bg | `--pending-edge` #D99A30 | `--bg` #0F1511 | 7.59 | 3.0 |
| dark | pending border on tint | `--pending-edge` #D99A30 | `--pending-tint` #36290F | 5.82 | 3.0 |
| dark | success text on tint | `--success` #AFCB8E | `--success-tint` #22301A | 7.81 | 4.5 |
| dark | success text on bg | `--success` #AFCB8E | `--bg` #0F1511 | 10.35 | 4.5 |
| dark | success text on surface | `--success` #AFCB8E | `--surface` #162019 | 9.37 | 4.5 |
| dark | success border/icon on bg | `--success-edge` #86A566 | `--bg` #0F1511 | 6.68 | 3.0 |
| dark | success border on tint | `--success-edge` #86A566 | `--success-tint` #22301A | 5.04 | 3.0 |
| dark | info text on tint | `--info` #93C1EC | `--info-tint` #17283A | 7.91 | 4.5 |
| dark | info text on bg | `--info` #93C1EC | `--bg` #0F1511 | 9.76 | 4.5 |
| dark | info text on surface | `--info` #93C1EC | `--surface` #162019 | 8.83 | 4.5 |
| dark | info border/icon on bg | `--info-edge` #6E9CC6 | `--bg` #0F1511 | 6.37 | 3.0 |
| dark | info border on tint | `--info-edge` #6E9CC6 | `--info-tint` #17283A | 5.16 | 3.0 |
| dark | male initials on tint (panel) | `--male-edge` #A6D3DA | `--male-tint` #1E3337 | 8.18 | 4.5 |
| dark | male glyph edge on living card | `--male-edge` #A6D3DA | `--surface` #162019 | 10.32 | 3.0 |
| dark | male glyph edge on deceased card | `--male-edge` #A6D3DA | `--deceased-fill` #1E2A22 | 9.19 | 3.0 |
| dark | female initials on tint (panel) | `--female-edge` #F0B9A4 | `--female-tint` #3A2620 | 8.24 | 4.5 |
| dark | female glyph edge on living card | `--female-edge` #F0B9A4 | `--surface` #162019 | 9.71 | 3.0 |
| dark | female glyph edge on deceased card | `--female-edge` #F0B9A4 | `--deceased-fill` #1E2A22 | 8.64 | 3.0 |
| dark | none initials on tint (panel) | `--none-edge` #B4BDB5 | `--none-tint` #242B26 | 7.52 | 4.5 |
| dark | none glyph edge on living card | `--none-edge` #B4BDB5 | `--surface` #162019 | 8.68 | 3.0 |
| dark | none glyph edge on deceased card | `--none-edge` #B4BDB5 | `--deceased-fill` #1E2A22 | 7.72 | 3.0 |
| dark | toast text | `--toast-ink` #14201A | `--toast-bg` #ECF1EC | 14.67 | 4.5 |
| dark | toast success icon | `--toast-ok` #1F6A3A | `--toast-bg` #ECF1EC | 5.77 | 3.0 |
| dark | toast error icon | `--toast-err` #B0412A | `--toast-bg` #ECF1EC | 5.05 | 3.0 |
| dark | control border | `--border-control` #7B887D | `--bg` #0F1511 | 4.98 | 3.0 |
| dark | control border | `--border-control` #7B887D | `--surface` #162019 | 4.51 | 3.0 |
| dark | control border | `--border-control` #7B887D | `--surface-2` #1E2A22 | 4.02 | 3.0 |
| dark | node edge vs deceased fill | `--border-control` #7B887D | `--deceased-fill` #1E2A22 | 4.02 | 3.0 |
| dark | living node edge vs canvas | `--border-control` #7B887D | `--bg` #0F1511 | 4.98 | 3.0 |
| dark | descent/couple line vs canvas | `--line` #8C998F | `--bg` #0F1511 | 6.22 | 4.5 |
| dark | deceased outer frame vs canvas | `--frame-deceased` #86938A | `--bg` #0F1511 | 5.77 | 3.0 |
| dark | deceased inner frame vs fill | `--frame-deceased` #86938A | `--deceased-fill` #1E2A22 | 4.65 | 3.0 |
| dark | highlighted path vs canvas | `--path` #62C281 | `--bg` #0F1511 | 8.41 | 3.0 |
| dark | selected edge vs canvas | `--selected-edge` #62C281 | `--bg` #0F1511 | 8.41 | 3.0 |
| dark | selected edge vs its fill | `--selected-edge` #62C281 | `--accent-tint` #1B3324 | 6.18 | 3.0 |
| dark | pending line vs canvas | `--pending-edge` #D99A30 | `--bg` #0F1511 | 7.59 | 3.0 |
| dark | placeholder dash vs canvas | `--border-control` #7B887D | `--bg` #0F1511 | 4.98 | 3.0 |
| dark | focus ring | `--focus` #7FD0A0 | `--bg` #0F1511 | 10.07 | 3.0 |
| dark | focus ring | `--focus` #7FD0A0 | `--surface` #162019 | 9.11 | 3.0 |
| dark | focus ring | `--focus` #7FD0A0 | `--surface-2` #1E2A22 | 8.11 | 3.0 |
| dark | focus ring | `--focus` #7FD0A0 | `--accent-tint` #1B3324 | 7.40 | 3.0 |
| dark | filled button vs page | `--accent` #2B8457 | `--bg` #0F1511 | 4.00 | 3.0 |
| dark | filled button vs surface | `--accent` #2B8457 | `--surface` #162019 | 3.62 | 3.0 |
| dark | mark leaf vs page | `--leaf` #62C281 | `--bg` #0F1511 | 8.41 | 3.0 |
| dark | poster name/text | `--paper-ink` #14201A | `--paper` #FFFFFF | 16.78 | 4.5 |
| dark | poster years/meta | `--paper-ink-muted` #535E56 | `--paper` #FFFFFF | 6.77 | 4.5 |
| dark | poster tree line vs paper | `--paper-line` #56635A | `--paper` #FFFFFF | 6.31 | 4.5 |

The poster pairs are fixed light values (`.poster-sheet`, §11.22), identical in both themes, listed twice because
the script runs every pair per theme.

---

## 4. Typography

### 4.1 Families (verified on the Google Fonts css2 API and in Next 16's `font-data.json`, 13 Dec 2026)

| Face | Role | Axes and weights loaded | latin woff2 | Why |
|---|---|---|---|---|
| **Atkinson Hyperlegible Next** (Braille Institute, OFL) | every control, card, input, body, label, tree name, number | `wght` 400 to 700 (one variable file; styles normal only) | 34,024 B | Drawn for low vision: I l 1, O 0, rn m are unmistakable in "Ilham", "Lilis", "Nurul", "H.", "Hj.", "S.Pd.". Large x-height keeps 16 px names readable on a 184 px card. `tnum` present. Not used by any sibling, not an AI default |
| **Literata** (TypeTogether for Google Play Books, OFL) | display, H1, H2, the person's name in the panel, profile and sheet (24 px and up), share cover title and founders, wordmark, generation numerals, blog article body | `wght` 400 to 700, no `opsz` axis (the default text cut), normal only | 39,260 B | A reading serif made for cheap screens: open counters, large punctuation so "H.", "Hj." and "S.Pd." stay distinct. Gives the record its book voice without italic or ornament. No sibling uses it |
| **Angka** (Literata digits subset) | every digit, %, ±, en dash, everywhere except `.code` | `wght` 400 to 700, `tnum`/`pnum` kept | 3,648 B (`pyftsubset`) | Atkinson Next has no plain-zero alternate (its `zero` and `zero.tf` are both slashed, verified with fontTools: GSUB has only ccmp, frac, locl, pnum, tnum). Years must read "1940", "2005", "100%" |

Rejected: Fraunces and Inter (retired by the siblings, the commonest AI pair), Labrada and Radio Canada (C: an
italic file on the landing first screen, weaker legibility case), Literata's `opsz` axis (110 KB latin vs 39 KB).
Never: Plus Jakarta Sans, Instrument Serif, Newsreader, Hanken Grotesk, IBM Plex Mono, Public Sans, any italic file.

### 4.2 Loading (exact code for `frontend/app/layout.tsx`)

```ts
import { Atkinson_Hyperlegible_Next, Literata } from "next/font/google";
import localFont from "next/font/local";

// UI face. subsets is the PRELOAD list in Next 16 (font.md:148): latin only; latin-ext loads by unicode-range.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"], // Google serves one variable file for these four
  style: ["normal"],
  display: "swap",
  variable: "--font-atkinson",
  fallback: ["system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});

// Book face: headings, display, names at 24 px and up, the cover, blog body. Not preloaded.
const literata = Literata({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
  display: "swap",
  preload: false,
  variable: "--font-literata",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

// Plain-zero digits for every number (Literata subset). Build: see 4.3.
const angka = localFont({
  src: "./fonts/angka.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: true,
  variable: "--font-angka",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0025, U+0030-0039, U+00B1, U+2013" }],
});

// <html lang="id" className={`${atkinson.variable} ${literata.variable} ${angka.variable}`}>
```

Fonts on first paint: Atkinson 34.0 KB + Angka 3.6 KB = **37.6 KB preloaded** (today 188 KB). Literata 39.3 KB
loads on use; with it the share page carries 76.9 KB of fonts (budget: 80 KB, no italic file). latin-ext
(Atkinson 19.1 KB, Literata 32.3 KB) downloads only for a name that needs it.

Acceptance: the built HTML of `/`, `/share/<token>` and `/trees/<id>` has exactly two font preload links
(Atkinson latin, Angka) and no preload for latin-ext or Literata.

### 4.3 The Angka file

Build once and commit as `frontend/app/fonts/angka.woff2` (3,648 bytes):

```sh
# literata-latin.woff2 = the file Google serves for css2?family=Literata:wght@400..700 (latin block)
python3 -m fontTools.subset literata-latin.woff2 \
  --unicodes="U+0025,U+0030-0039,U+00B1,U+2013" --layout-features="tnum,pnum" \
  --flavor=woff2 --output-file=frontend/app/fonts/angka.woff2
```

The stacks (in `tokens.css`):

```css
--font-sans:  var(--font-angka), var(--font-atkinson), system-ui, "Segoe UI", Roboto, Arial, sans-serif;
--font-serif: var(--font-literata), Georgia, "Times New Roman", serif;
--font-code:  var(--font-atkinson), system-ui, sans-serif;   /* .code only: keeps the slashed zero */
```

`.code` (invite codes, tokens, order numbers) is the only opt-out. Acceptance test (`ui-rules.test.mjs`): render
"1940–2015 100%" in a tree card, the zoom bar, the panel and the share cover stats, and check with
`document.fonts` that the digits resolve to Angka; at 390 px no "Ø" appears in any screenshot.

### 4.4 Canvas (round 3) font link

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400..700&family=Literata:wght@400..700&display=swap" rel="stylesheet">
```

plus the Angka face from Google's `text=` subset (the same digits, served by Google; already in `tokens.css`):

```css
@font-face { font-family: "Angka"; font-style: normal; font-weight: 400 700; font-display: swap;
  src: url(https://fonts.gstatic.com/l/font?kit=or3aQ6P12-iJxAIgLa78DkrbXsDgk0oVDaDPYLanFLHpPf2TbBG_df3-vbgKBM6YoghO-spM8bAlMaeo1exPH5wrli6SzSnwsSaJCA&skey=e5398b3698d0752&v=v40) format("woff2");
  unicode-range: U+0025, U+0030-0039, U+00B1, U+2013; }
```

(Obtained from `css2?family=Literata:wght@400..700&text=0123456789%25±–`. If the kit URL ever stops answering,
request that URL again and paste the new `src`.) The canvas sets `--font-angka: "Angka"`, `--font-atkinson:
"Atkinson Hyperlegible Next"`, `--font-literata: "Literata"`.

### 4.5 Scale (`--t-*` tokens; one scale for app, landing, share and blog)

| Role (token) | Size / line height | Weight | Family | Tracking | Notes |
|---|---|---|---|---|---|
| display (`--t-display`) | `clamp(40px, 1.6rem + 2.8vw, 56px)` / 1.08 | 600 | Literata | -0.01em | landing H1, share cover title on desktop; `text-wrap: balance` |
| cover title (`--t-cover`) | 40/44 phone, 56/60 at ≥ 1024 | 600 | Literata | -0.01em | family name on the share cover |
| h1 (`--t-h1`) | 32/38 (28/34 under 760) | 600 | Literata | -0.005em | page titles, profile name |
| h2 (`--t-h2`) | 24/30 (22/28 under 760) | 600 | Literata | 0 | sections |
| panel name (`--t-name-lg`) | 24/30 | 600 | Literata | 0 | person name in panel, sheet, profile header; full name, no clamp |
| h3 (`--t-h3`) | 20/26 | 700 | Atkinson | 0 | card, dialog and sheet titles |
| lede (`--t-lede`) | 20/30 (18/28 under 760) | 400 | Atkinson | 0 | landing and share intro, max 60ch |
| body (`--t-body`) | 16/24 | 400 | Atkinson | 0 | app body, max 68ch |
| reading (`--t-read`) | 18/30 | 400 | Literata | 0 | blog article body, max 66ch |
| small (`--t-small`) | 14/20 | 400 | Atkinson | 0.005em | meta, help, captions; the floor |
| label (`--t-label`) | 14/20 | 600 | Atkinson | 0.005em | field and group labels, sentence case, never uppercase |
| button (`--t-button`) | 16/20 | 600 | Atkinson | 0 | every button size |
| input (`--t-input`) | 16/24 | 400 | Atkinson | 0 | never below 16 (iOS zoom) |
| node name (`--t-node`) | 16/20 | 700 | Atkinson | 0 | 2-line clamp on cards |
| node years (`--t-years`) | 14/18 | 500 | Atkinson (Angka digits) | 0.01em | tabular |
| line chip (`--t-chip`) | 14/18 | 600 | Atkinson | 0.005em | "ke-1 · cerai 2001" |
| overview label | 14/18 | 600 | Atkinson | 0 | Ikhtisar labels, constant on screen |
| generation numeral | 18/22 | 600 | Literata | 0.02em | "III" |
| generation decade | 14/18 | 400 | Atkinson | 0 | "1990-an" |
| founders line | 18/24 | 600 | Literata | 0 | "H. Bapak Rahman = Hj. Ibu Siti" |
| stat (`--t-stat`) | 32/36 | 700 | Atkinson (Angka digits) | -0.01em | cover "12 · 4 · 1940", tabular, no count-up |
| wordmark | 22/24 | 600 | Literata | -0.005em | "Jejak Silsilah" |
| code (`.code`) | 20/24 | 700 | Atkinson (slashed zero) | 0.08em | invite codes "K7L1-Q0R4", tabular |

Weights in use: Atkinson 400, 500 (years only), 600, 700; Literata 400 (blog body), 600. Nothing else.

### 4.6 Minimums

- 16 px: body, inputs, selects, textareas, buttons, tree names (on screen at k 1).
- 14 px: everything else, including avatar initials, count badges, `kbd`, chips, the zoom readout, captions,
  legal text, staff tables. No text below 14 px anywhere, in any theme or surface.
- Tree: no name is drawn below 14 px on screen at any zoom (§8.6). Acceptance: at the minimum zoom on a
  390 px viewport, every drawn name measures at least 14 px tall in `getBoundingClientRect` font metrics.

### 4.7 Numbers

`font-variant-numeric: lining-nums tabular-nums` on `.num`, `time`, node years, stats, prices, the zoom readout,
counts and tables. Formats: one module, `frontend/lib/format.ts` (spec-pages' `lib/dates.ts` content moves there,
keeping its fixed Indonesian and English month tables and its no-`toLocale*` rule; critic 15). The card strings
are the same as before; the panel strings are final:

| Case | Card years line | Panel |
|---|---|---|
| living, birth date exact | "lahir 1965" | "Lahir 2 November 1965 · 61 tahun" |
| living, birth year only | "lahir 1965" | "Lahir 1965 · 61 tahun" |
| deceased, both dates exact | "1940–2015" (en dash, no spaces) | "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75" |
| deceased, years only | "1940–2015" | "1940–2015 · usia 75" |
| approximate | "± 1943–2020" (± then one space) | "Lahir sekitar 1943 · Wafat 2020" (no age) |
| deceased, death year unknown | "1880–?" (sr "lahir 1880, tahun wafat belum diisi") | "Lahir 1880 · sudah wafat" |
| deceased, birth year unknown | "wafat 2015" | "Wafat 2015" |
| deceased, no year at all | "wafat, tahun belum diisi" in `--muted` | "Sudah wafat · tahun belum diisi" |
| living, redacted (Pembaca, share link) | "Masih hidup" in `--muted`; on share with "Anda" set, the relation word instead ("Sepupu Anda") | "Masih hidup" + lock note (§8.2) |
| members, living, no year at all | "tahun belum diisi" in `--muted` | "Tahun lahir belum diisi" |

A compact range never has spaces around the en dash ("1940–2015", never "1940 – 2015" or "1928 - 2005"); "±" is
always followed by exactly one space. Short forms "l. 1965", "w. 2015" are not used.

### 4.8 Long names and titles

- A name is rendered exactly as stored. The app never adds or removes a title ("H.", "Hj.", "Dr.", "Ir.",
  "Prof.", "KH.", "Alm.", "Almh."), never strips them in any render (landing demo included), and never uses
  small caps or italic for them.
- **Cards:** 2-line clamp (`-webkit-line-clamp: 2`), ellipsis "…", `overflow-wrap: anywhere` for single long
  words. An academic suffix after the first ", " (regex `/,\s*((?:[SMD]\.|Dr\.|Ir\.|Lc\.|A\.Md\.|Ph\.D\.)[\w.,\s]*)$/`)
  moves to the start of the years line: "S.Pd. · lahir 1968", only when that line still fits (§12.2); otherwise it
  stays at the end of the name, where the 2-line clamp may end it in "…" like any long name (§12.12). The full
  name is in `aria-label` and `title`.
- **Panel, profile, sheet, share sheet:** the full name, no clamp, `text-wrap: balance`.
- **Rows (lists):** 1 line with ellipsis, the meta right-aligned; full name in `title`.
- **Nicknames:** in quotes ("Mbah Kakung"), never italic.
- Test strings (fixtures): "H. Bapak Rahman", "Hj. Ibu Siti Rahmawati Nasution", "Prof. Dr. H. Muhammad Ilham
  Syafi'i, M.A.", "Dewi Rahman, S.Pd.", "Ni Luh Putu Ayu Kartika Sari".

---

## 5. Space, shape, elevation, targets, layout

### 5.1 Space scale (4-pt; `--s-1` to `--s-12`; no other spacing values in components)

| Token | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| px | 4 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64 | 80 | 96 |

Page padding: 20 under 760, 32 from 760, 48 from 1024. Panel padding 24 (20 on phones). Card padding 16
(20 on landing cards). Gap between adjacent touch targets 8 or more. Landing section gap 96 desktop, 64 phone.

### 5.2 Radii

`--r-sm` 6 (chips, tags, badges, line chips, Ikhtisar bars), `--r-md` 10 (buttons, inputs, tree cards, cards,
menus), `--r-lg` 16 (panel, dialogs, sheet top corners, landing frames), `--r-pill` 999 (fold pill, count badges,
segmented thumb). No other values, no literals.

### 5.3 Borders

- 1 px `--border` for dividers and hairlines (decorative).
- 1.5 px `--border-control` for every input, select, outline button, segmented control, checkbox, card that is
  interactive, tree node.
- 3 px `--selected-edge` for the selected node; 3 px `--focus` outline, 2 px offset, for keyboard focus on
  everything (`:focus-visible`), 3 px offset on tree nodes.
- Non-interactive cards (landing, staff stat cards): 1 px `--border`.

### 5.4 The single shadow

`--shadow-float: 0 12px 32px -12px rgb(20 32 26 / 0.28), 0 0 0 1px rgb(20 32 26 / 0.06);`
Only for floating layers: menu, popover, bottom sheet, dialog, toast, the canvas context bar and zoom bar.
Cards, panels and tree nodes have none. Dark theme: `--shadow-float: 0 0 0 1px #2B372E;` and floating layers
use `--surface-2` (one step lighter) instead of a shadow.

### 5.5 Control heights and touch targets

| Control | Height | Notes |
|---|---|---|
| Default (button, input, select, segmented, list row, tab) | 48 | all pointers |
| Dense (toolbar button, table row, staff filters) | 40 | only under `(pointer: fine)`; coarse pointers get 48 |
| Primary on phone, landing hero CTA, share cover CTA | 56 | full width under 760 |
| Icon button | 48 x 48 (40 x 40 under `pointer: fine`) | `aria-label` + tooltip; only close, zoom, search, menu |
| Checkbox, radio | 24 visual, 48 hit row | |
| Switch | 52 x 32 visual, 48 hit | |
| Person row (panel lists) | 56 | glyph 24, name 16/600, meta 14 |
| Tree controls (fold pill, context bar buttons, zoom, "Ke Anda", "Saya yang mana?") | 48 x 48 hit on coarse pointers, measured on screen after the camera transform | fold pill visual 32, hit 48 |

Nothing tappable sits on or over a tree line. Tree nodes are the only tappable things inside the drawing.

### 5.6 Breakpoints (three; shared by CSS and JS in `frontend/lib/breakpoints.ts`)

| Name | Min width | Changes |
|---|---|---|
| phone | 0 | compact cards, bottom sheet, 56 px primary, page padding 20 |
| tablet | 760 | full cards, the panel becomes a 400 px right drawer over the canvas, padding 32 |
| desktop | 1024 | docked 400 px panel, canvas context bar, generation rail with decades, padding 48 |

`@media (min-width: 760px)` and `(min-width: 1024px)` only. The 13 other breakpoints in today's CSS are removed.

### 5.7 Page widths (three)

| Token | Max width | Use |
|---|---|---|
| `--w-read` | 680 | blog article, forms, settings, legal, join, checkout |
| `--w-content` | 1120 | landing sections, trees list, pricing, profile, staff detail |
| `--w-wide` | 1360 | landing hero and nav, staff tables |

The tree workspace and the share tree are full-bleed.

### 5.8 z-index scale (`--z-*`)

canvas 0, canvas-chrome 10 (rail, zoom bar, context bar), panel 20, sticky 30 (top bar, notice row),
popover 40 (menus), overlay 50 (sheet, drawer backdrop), modal 60, confirm 70, toast 80.

---

## 6. Brand

### 6.1 Name

- The product is **"Jejak Silsilah"** everywhere it is named: wordmark, `<title>` template "%s · Jejak Silsilah",
  default title "Jejak Silsilah · Pohon keluarga besar Anda", manifest `name`, OG images, emails, footers, the
  share page, staff portal. Manifest `short_name` is "Silsilah" (home-screen label only).
- In running copy "silsilah" is the common noun ("silsilah keluarga"), never a stand-in for the product.
  `SITE_NAME` in `frontend/lib/site.ts` becomes "Jejak Silsilah". Domain: jejaksilsilah.id.
- `<html lang="id">` is the fallback; `/en` sets `lang="en"`.

### 6.2 The mark: "Tanda Keluarga"

A square (a man) and a circle (a woman), pedigree notation, joined by the "=" of marriage; one stem drops to a
filled diamond in Pucuk: the next generation, whoever they will be. It uses the tree's own grammar, so the logo
teaches the tree. No tree, leaf, religion or region.

Geometry, 32 x 32 grid (24 px and larger), strokes `--accent`, round caps and joins:

```svg
<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#175A3E" stroke-linecap="round" stroke-linejoin="round">
  <rect x="2" y="4" width="10" height="10" rx="1.5" stroke-width="2"/>
  <circle cx="25" cy="9" r="5" stroke-width="2"/>
  <path d="M13 7.5H19M13 10.5H19" stroke-width="1.5"/>
  <path d="M16 10.5V19" stroke-width="2"/>
  <path d="M16 19.5 21.5 25 16 30.5 10.5 25Z" fill="#2E9150" stroke="none"/>
</svg>
```

Small cut, 16 x 16 grid (favicon, sizes under 24 px): filled shapes, single bar.

```svg
<svg viewBox="0 0 16 16" width="16" height="16">
  <rect x="1" y="2" width="5" height="5" rx="0.75" fill="#175A3E"/>
  <circle cx="12.5" cy="4.5" r="2.5" fill="#175A3E"/>
  <path d="M6 4.5H10M8 4.5V9.5" stroke="#175A3E" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M8 9.5 11 12.5 8 15.5 5 12.5Z" fill="#2E9150"/>
</svg>
```

On `--deep` the strokes are `--on-deep` and the diamond `#62C281`. Never recolour it otherwise, rotate it,
outline the diamond, animate it, or put it in a circle badge.

**Wordmark:** the mark at 28 px, a 10 px gap, "Jejak Silsilah" in Literata 600 22/24, `--ink` (or `--on-deep`).
One lock-up, no tagline. Under 360 px wide the top bar shows the mark alone with `aria-label="Jejak Silsilah"`.

**Icons and favicons** (regenerated from the SVG above by `scripts/build_icons.py`): `icon.svg` (32 grid),
`favicon.ico` 16/32 (small cut), `apple-touch-icon.png` 180 (mark at 60 % on `#175A3E`, strokes `#F1F5EF`),
`icon-192.png` and `icon-512.png` (purpose "any", mark on a transparent background), `icon-512-maskable.png`
(mark at 56 % inside the 80 % safe zone on `#175A3E`). Manifest `background_color` `#EDF1E7`; `theme-color`
`#EDF1E7` (light) and `#0F1511` (dark) via two `<meta name="theme-color" media=...>`.

### 6.3 Motif: "Garis Keluarga" (one fragment of the tree's own lines)

No pattern and no texture anywhere. The only ornament is one fixed fragment of the tree's own drawing: a "="
couple rule, a stem, a family bar and three drops ending in a square, a circle and a diamond (the mark's grammar
at large size), 1.5 px strokes, drawn inline in SVG (`components/brand/GarisKeluarga.tsx`).

- **Strength:** on `--deep`, strokes `#C6D8CB` at 22 % opacity (about 1.6:1 against deep). On light surfaces
  (empty states, 404), `--line` at 18 % opacity. If it is the first thing you notice, it is too strong.
- **Allowed:** the top-right corner of the share cover (160 x 108 at top 16, right 16 on phones; 360 x 240 at
  top 24, right 24 from 1024 px; its left edge at least 24 px right of the wordmark), the landing final
  band, OG images, empty states, 404. At most once per screen.
- **Never:** under or within 24 px of text, on the tree canvas, animated, repeated as a tile, faded with a gradient
  or mask, coloured, enlarged past 360 px wide.

### 6.4 Icons

`lucide-react` stays (113 icons already in use), normalised: `strokeWidth={1.75}`, sizes 16 (inside chips and
next to 14 px text), 20 (default UI), 24 (empty states, phone nav); colour `currentColor`; always beside a visible
word, except close (`x`), zoom (`minus`, `plus`), search and the overflow menu, which carry `aria-label` and a
tooltip. Drawn in-house (one stroke family, 1.5 px, round caps): the three gender glyphs, the legend's line-kind
glyphs, the mark. No emoji anywhere in the UI. Fixed icon meanings: `clock` = pending, `check` = done,
`circle-alert` = error, `info` = info, `user-check` = claimed, `archive` = archived, `locate-fixed` = centred,
`lock` = hidden for privacy, `plus` = add, `arrow-up` Orang tua, `heart` Pasangan, `arrow-down` Anak,
`arrow-left-right` Saudara.

---

## 7. Motion: "Tumbuh" (grow)

Everything new grows from the line it belongs to; everything leaving returns to it; the camera moves once and
never under a finger. CSS first, no animation library; the tree camera and FLIP are plain JS writing `transform`
in `requestAnimationFrame`.

### 7.1 Tokens (`tokens.css`; never literal values in components)

| Token | Value | Use |
|---|---|---|
| `--dur-press` | 90ms | button press (scale 0.98) |
| `--dur-state` | 160ms | colour, border, background, selection ring, hover |
| `--dur-exit` | 160ms | menus, dialogs, toasts, panel, a person leaving |
| `--dur-enter` | 240ms | menus, dialogs, toasts, panel, a person arriving, one reveal row |
| `--dur-move` | 280ms | FLIP of nodes making room, sheet snap, expand a family |
| `--dur-view` | 320ms | view switch (Garis keturunan, Semua, Leluhur, Keturunan) |
| `--dur-camera` | 400ms | centring, fit ("Lihat semua") |
| `--stagger-row` | 80ms | per generation row on first reveal, at most 4 rows |
| `--stagger-item` | 30ms | children of an expanding family, at most 4, then the rest together |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | state changes, camera |
| `--ease-enter` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | things arriving, lines growing |
| `--ease-exit` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | things leaving |
| `--ease-move` | `cubic-bezier(0.65, 0, 0.35, 1)` | FLIP, view switch |

JS constants in `frontend/lib/motion.ts` (same values): `INERTIA_MAX_MS = 600`, `INERTIA_DECAY = 0.94` per
16.7 ms frame, `SAVE_SEQUENCE_MAX_MS = 600`, `prefersReducedMotion()`.

### 7.2 Rules (every screen)

1. **Only `transform`, `opacity` and colours animate** (`color`, `background-color`, `border-color`, `fill`,
   `stroke`, `outline-color`). Never width, height, top, left, margin, `stroke-dashoffset`, `clip-path`, filters.
2. **Base styles are the final state.** Enters run from `@starting-style` or a `data-enter` attribute removed
   after one frame; enter keyframes have only a `from`. Exit keyframes have only a `to`; the element is removed
   after `animationend` or after a timer of the token duration, whichever comes first (critic 29). If JS fails,
   everything is visible.
3. **Reduced motion is the final state at first paint**: durations and delays 0, iteration count 1, no stagger,
   no reveal, the camera jumps, inertia off. JS reads `prefersReducedMotion()`.
4. **Every enter has an exit of at most 2/3 its duration** (240 in, 160 out; 280 in, 180 out).
5. **No overshoot, no spring, no bounce.** Scale never goes above 1; entering scale starts at 0.96 or more.
6. **Lines grow by scaling straight segments from their origin**: a stem `scaleY` from the couple rule, a bar
   `scaleX` from the stem point outward, a drop `scaleY` from the bar (`transform-box: fill-box`).
7. **The camera moves at most once per user action**, in the same frame the FLIP starts, and **never while a
   finger or mouse button is down**; a new pointerdown stops it where it is.
8. **Direct manipulation is never eased**: pan, pinch and sheet drag follow the finger 1:1; release uses inertia
   (at most 600 ms, decay 0.94 per frame).
9. **A save sequence (FLIP, node, line) completes within 600 ms.**
10. **Stagger only by generation** (80 ms per row, 4 rows at most) or by birth order inside one family (30 ms,
    4 at most).
11. **No count-ups, no loops** except the skeleton shimmer (1.4 s linear, static under reduced motion) and a
    spinner for a true in-progress wait over 400 ms.
12. **One first-reveal per page per session** (landing hero, share tree), keyed in `sessionStorage`
    (`silsilah_reveal_<path>`). The H1, the lede, every button and the LCP element are opaque in the first frame.
13. **Hover changes colour only**; keyboard actions (Esc, Enter, ⌘K, arrow keys) are instant.
14. A new kind of motion is added to this section in the same change that introduces it.

### 7.3 What may move, by surface

| Surface | May move (ms, property) | Never |
|---|---|---|
| Landing | hero tree first reveal once per session (≤ 600 ms); menu open/close; FAQ disclosure icon rotate (160) | text, H1, buttons, stats, scroll-linked anything, parallax, section fade-ups |
| Tree workspace | camera, FLIP, node arrive/leave, fold/unfold, selection, panel content swap (opacity 120), context bar enter (240 translateY 8 + opacity), notice row enter (240), connector crossfade during a relayout (§7.4) | lines redrawing on every change (only new lines grow; changed lines crossfade, §7.4), anything while panning |
| Panel / sheet | sheet translateY (enter 280 `--ease-enter`, exit 180 `--ease-exit`), desktop panel translateX 24 + opacity (240 / 160) | height animation, content sliding |
| Dialogs, menus, toasts | dialog opacity + translateY 8 (240 / 160); menu opacity + translateY -4 (160 / 120); toast translateY 16 + opacity (240 / 160) | scale-up pops, shake |
| Share page | cover leaves: translateY -24 + opacity 200 `--ease-exit`; tree first reveal (≤ 600 ms) once per session, after the cover leaves, keyed `silsilah_reveal_/share/{token}` | the cover itself (static), count-ups on stats, looping hints |
| Forms | field error text opacity 160; save button state colour 160 | shaking fields |
| Blog, staff, billing | colour transitions only (the plan meter changes colour only, never its fill width) | everything else |

### 7.4 Tree motion

| Event | What moves | Duration | Curve | Reduced-motion end state |
|---|---|---|---|---|
| Centring on a person (tap a row, search result, "Ke Anda") | `.tree-world` transform translate; scale to 1 only if k < 0.9 | 400 | standard | camera at target at once |
| Selection | ring opacity 0 → 1; path stroke colour `--line` → `--path` | 160 | standard | selected |
| A person arriving (after save) | others FLIP to new positions (280, move) from t 0; the new drop `scaleY` 0 → 1 from the bar (200, enter) from t 0; the node opacity 0 → 1 + translateY 8 → 0 (240, enter) from t 120 | ends at 360 | see cells | final layout; toast "Budi ditambahkan · Urungkan" |
| A person leaving (archive, revert) | node opacity → 0 + scale 0.96 (160, exit); then others FLIP (280, move) | 440 | exit, move | final layout |
| Connectors during a relayout | at t 0 the new paths render at final geometry with opacity 0; the old paths are kept as a clone and fade 1 → 0 over `--dur-exit` (160); the new paths fade 0 → 1 over `--dur-enter` (240) from t 120; a family whose connectors keep their shape and only translate is wrapped in one `<g>` that gets the same FLIP transform as its cards instead | ends by 360, inside the 600 ms save budget | exit, enter | final paths, no clone |
| Family expanding ("3 anak" pill) | pill opacity → 0 (120); bar `scaleX` from the stem (200, enter); children opacity 0 → 1 + translateY -8 → 0 (280, enter), 30 ms apart by birth order, 4 at most; others FLIP (280) | ≤ 400 | enter, move | expanded |
| Family collapsing | children opacity → 0 + translateY → -6 (180, exit); pill opacity 0 → 1 (120) after; others FLIP (280) | ≤ 460 | exit, move | collapsed, pill shown |
| First reveal (landing hero, share tree) | row r: its lines grow (240, enter) at r x 80; its nodes opacity 0 → 1 + translateY 6 → 0 (240, enter) at r x 80 + 120; rows after the 4th go with the 4th | ≤ 600 | enter | drawn |
| Zoom buttons, double-tap | `.tree-world` scale about the target point | 240 | standard | jump |
| Pinch, wheel, pan | transform written per rAF, no transition, no React commit | live | none | same, no inertia |
| Zoom level switch (Baca ↔ Ikhtisar) | cards and bars cross-fade (opacity 160); overview labels opacity 160 | 160 | standard | switched |
| View switch | nodes present in both FLIP (320, move); leaving nodes opacity → 0 (160, exit); arriving opacity 0 → 1 (200, enter) from t 120; camera fit in the same frame (320, move) | 320 | move | new view |
| Ghost approved | fill and edge colour pending → living (240, standard); the dashed layer fades out while the solid layer fades in (opacity, 240); dashed line likewise; chip `check` "Disetujui" shows 4 s, then fades (160) | 240 | standard | real node; chip removed after 4 s without fade |
| Sheet detent change | sheet translateY | 280 | enter | at detent |

### 7.5 The landing hero moment

Once per session, after fonts are ready or at 300 ms, whichever comes first: the "Contoh · Keluarga Besar
Rahman" tree grows row by row (§7.4 first reveal, 4 rows, ≤ 600 ms total). The H1, lede, buttons and the frame
around the tree are static and opaque from the first frame; only lines and nodes inside the frame move. The final
state (also the no-JS, crawler and reduced-motion state) is fixed by §11.14: Citra is the centred person
(`locate-fixed` in her state slot), Dewi is the selected person (3 px selected edge + tint), and the path runs
Citra – Ahmad – the founders' couple rule – Dewi in `--path`; the selection and path colours are part of the final
state, not animated. Under the tree: line 1 "Ketuk siapa saja. Dewi adalah bibi Citra, adik perempuan ayahnya."
line 2 "Biasa dipanggil: Tante, Bibi". Then nothing moves until the visitor taps a person: the tapped person
becomes the selected person (selection 160 ms), the path and the sentence change (sentence by opacity 160 ms).
No "Putar ulang". Session key `silsilah_reveal_/`. Reduced motion: the tree is drawn at first paint.

### 7.6 Reduced motion (CSS, in `tokens.css`)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important; animation-delay: 0ms !important;
    animation-iteration-count: 1 !important; transition-duration: 0.01ms !important;
    transition-delay: 0ms !important; scroll-behavior: auto !important;
  }
}
```

These are the only `!important` declarations allowed in the codebase.

---

## 8. Tree visual language

### 8.1 Layout constants (`frontend/lib/tree-layout.ts`; change CLAUDE.md "Frontend notes" and the layout tests in the same commit)

| Constant | Today | Full card (≥ 760) | Compact card (< 760, share tree on phones, landing hero) |
|---|---|---|---|
| `NODE_W` x `NODE_H` | 184 x 64 | **184 x 76** | **148 x 76** |
| `COUPLE_GAP` (between spouses) | 14 | **40** (room for the "=" rule and the divorce break) | **32** |
| `BLOCK_GAP` (siblings) | 34 | 34 | **20** |
| `FAMILY_GAP` | 64 | 64 | **40** |
| `ROW_GAP` (between generations) | 72 | **80** (room for a 24 px chip on the stem) | 72 |
| `LANE_GAP` / `BAR_CLEARANCE` / `PAD` | 14 / 24 / 48 | unchanged | unchanged |
| `UNION_LANE_STEP` (new) | | **8** per extra non-adjacent union | 8 |

These numbers are not module constants: they are two presets passed to the engine (critic 13, lead A7, binding
for the canvas too):

```ts
export const GEOMETRY_FULL    = { nodeW: 184, nodeH: 76, coupleGap: 40, blockGap: 34, familyGap: 64, rowGap: 80,
                                  laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8 };
export const GEOMETRY_COMPACT = { nodeW: 148, nodeH: 76, coupleGap: 32, blockGap: 20, familyGap: 40, rowGap: 72,
                                  laneGap: 14, barClearance: 24, pad: 48, unionLaneStep: 8 };
computeTreeLayout(people, relationships, { geometry });   // and computePedigreeLayout(people, rels, focusId, { geometry })
```

Every literal in the engine (198, 64, 72, 14, ...) is derived from the preset. `TreeView` picks the preset from
`lib/breakpoints.ts`: compact below 760, on the share tree on phones and in the landing hero; full otherwise; it
re-lays out on a breakpoint change. §11.7 has the test rule. `computeTreeLayout`, `tidyLayout`,
`computePedigreeLayout`, lanes and folding keep their rules (CLAUDE.md), with spouse order and union routing as
§8.7 and §11.4 state.

### 8.2 Node anatomy

**Full card, 184 x 76** (radius 10, padding 9 top and bottom, 12 left and right):
- Column 1 (x 12): the gender glyph 24 x 24, top-aligned with the name's first line (y 9).
- Column 2 (x 44, width 128): name 16/20 Atkinson 700 `--ink`, 2 lines max (40 px); years line 14/18
  Atkinson 500 `--ink-soft` (Angka digits), one line, ellipsis.
- State slot: one 16 px icon at the right end of the years line (`user-check` claimed, `archive` archived,
  `locate-fixed` centred, `clock` pending edit on an existing person). Never a corner bubble over the border.
- A one-line name is top-aligned; the years line sits directly under it (the card height stays 76).

**Compact card, 148 x 76**: the same anatomy with padding 9 / 10, glyph at x 10, text column x 42, width 96.

**Overview bar (Ikhtisar), 184 x 28 or 148 x 28** in world units: radius 6, fill and edge of its state, no text
inside (labels are drawn on top in screen space, §8.6).

States (one or more; values in §3.5):

| State | Drawing | Words |
|---|---|---|
| living | single 1.5 px edge, surface fill | years line |
| deceased | double frame: 1.5 px outer + 1 px inner ring 2 px inside it (`box-shadow: inset 0 0 0 2px var(--deceased-fill), inset 0 0 0 3px var(--frame-deceased)`), deceased fill; name `--ink` | full years always ("1940–2015"; no year at all: "wafat, tahun belum diisi"); panel per §4.7 ("Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75", or "1940–2015 · usia 75" with years only). No symbol, no automatic "Alm." |
| living, redacted | as living | years line "Masih hidup" (`--muted`); on share with "Anda" set, the relation word replaces it ("Sepupu Anda"). Share sheet: `lock` + "Masih hidup. Tanggal lahir, foto, dan catatannya hanya terlihat oleh Pemilik dan Kontributor pohon ini." |
| selected | 3 px `--selected-edge` (1.5 px border + 1.5 px ring), fill `--accent-tint` (a deceased node keeps its fill and inner ring) | panel or sheet opens |
| focused | 3 px `--focus` outline, offset 3 px | |
| centred | `locate-fixed` 16 in the state slot | sr "pusat tampilan" |
| "Anda" (share) | tab 24 px tall above the top edge, left 12: `--accent` fill, `user` 16 + "Anda" 14/700 `--on-accent`, radius 6 6 0 0 | "Anda"; kinship in the sheet relative to it ("Kakek Anda") |
| pending ghost | 2 px dashed (6 4) `--pending-edge`, fill `--pending-tint` | years line replaced by `clock` 16 + "Usulan" 14/600 `--pending` |
| placeholder (empty slot) | 1.5 px dashed (4 4) `--border-control`, no fill, content centred | `plus` 16 + "Ayah belum diisi" / "Ibu belum diisi" 14 `--muted`; Leluhur only, members only |
| placeholder person (stored record, after K17) | a normal node: solid edge, surface fill, name `--ink` as stored ("Ayah Rizal") | years line replaced by `circle-help` 16 + "Belum diketahui" `--muted`; never dashed (§11.25) |
| reference card | full card size (184 x 76, 148 x 76 compact), 1.5 px solid `--border-control`, fill `--bg`, no gender glyph (§12.1) | name or "{a} & {b}" 16/700 `--ink-soft`, 2-line clamp; second line `arrow-up-right` 16 + "sudah tampil" 14/500 `--muted`; it is a node: tapping it selects that person and centres their real card (400 ms, §12.12). Never dotted (§11.3) |
| archived | `--surface-2` fill, solid edge | `archive` 16 + "Diarsipkan"; only with "Tampilkan arsip" |
| claimed | | `user-check` 16 in `--link` in the state slot; panel "Akun Citra terhubung" |
| hover (fine pointer) | edge `--ink-soft` | |
| pressed | scale 0.98, 90 ms | |

Tree cards never show photos or initials (photos are in the panel, sheet and profile; owner decision §10 #4).

### 8.3 Line kinds (all tree lines use `vector-effect: non-scaling-stroke`, so widths are on-screen px at every k)

| Kind | Stroke | Pattern | Colour | Chip (14/600, when shown, §8.4) | Who sees the cue (§11.13) | Data gate |
|---|---|---|---|---|---|---|
| descent (biological) | 2 | solid, square corners with today's rounded outer drops | `--line` | none | all | none |
| couple, current, side by side | "=": a 5 px `--line` stroke with a 2 px canvas-coloured stroke over it (two 1.5 px rules, 2 px apart), at card mid-height across the couple gap | double | `--line` | "ke-1", "ke-2" only when either partner has 2 or more marriages | all; for redacted audiences the order comes from the server's `marriage_rank` and is counted over visible marriages only | none |
| couple, not side by side (3rd and later spouse, §11.4) | the same "=" double rule drawn as a bracket **under** the card row: down from the spouse card's bottom centre and from the hub's spur (30 % of a card width from the hub's centre), across on its own lane, never through a card; first bracket lane 12 px below the cards, each further lane +8 (`unionLaneStep`), shorter brackets nearer the cards | double | `--line` (never gold) | "ke-n" on that union's stem, top 4 px below the bracket | all (as above) | none |
| couple, ended by death | "=" unbroken | double | `--line` | "hingga 2015" (with order: "ke-1 · hingga 2015"); the year is the deceased partner's death year, never the redacted edge's end date | all | none |
| couple, ended by divorce | "=" with a 10 px gap that starts 4 px from the stem toward the ex-spouse, two 45° ticks (1.5 px, 8 px long, 4 px apart) in the gap; the stem always leaves from solid rule | broken double | `--line` | "cerai 2001" ("ke-1 · cerai 2001") | Pemilik and Kontributor only. Redacted audiences: an ended marriage between two living people is omitted and its children hang from a co-parent bracket; any other ended marriage shows as a plain "=" with no reason (owner decision §10 #3 default) | after K2 (`end_reason` fix) |
| co-parents, no marriage line (lead A1) | solid 2 px bracket: a 12 px stub down from each parent's bottom centre, a horizontal join, the children's stem from its middle; no "=" | single solid | `--line` | none | all (members: two parents with no spouse edge; redacted audiences also: an omitted ended living marriage) | none |
| adopted (angkat) | 2 solid drop + open ring r 5 (2 px `--line`, fill `--bg`) centred on the drop 6 px below the bar | solid + ring | `--line` | "angkat" | Pemilik and Kontributor; redacted audiences see ordinary descent from the primary parent set only (§11.13) | none |
| raised (asuh) | 2.5 round dots every 6 px (`stroke-dasharray: 0 6`, round caps) | dotted | `--line` | "asuh" | Pemilik and Kontributor | after K4 (`nonbio_kind`); legend row hidden until then |
| twins (kembar) | the drops leave the bar from one point and splay 24 px apart at the cards | fork | `--line` | "kembar" | all | after K14 + K15 (`twin_group` and the engine's `twin` field via `/family/`) |
| pending (usulan) | 2 | dashed 6 4 | `--pending-edge` | `clock` 16 + "Usulan" | reviewers and the proposal's author | none |
| placeholder link (empty slot) | 1.5 | dashed 4 4 | `--border-control` | none | members, Leluhur only | none |
| reference card link (pedigree collapse, far cross child) | the reference card (§8.2) hangs on an ordinary descent drop | solid | `--line` | none (the card says "sudah tampil") | all | none |
| placeholder person (stored) | ordinary descent and couple lines; the node carries the cue (§8.2) | solid | `--line` | none | all | after K17 (`is_placeholder`) |
| secondary parents (birth and adoptive both in the tree) | **nothing drawn**: one place per person; the panel lists them (§8.7) | | | | Pemilik and Kontributor (panel) | none |
| highlighted path ("Jalur", §11.5) | 3 (a couple rule on the path keeps its form and turns `--path`) | solid | `--path` | none | all | none |

Rules: **dashed means "not real yet"** (a proposal or an empty slot) and nothing else; dotted means "raised";
a ring means "adopted"; a break with ticks means "divorced"; a single solid bracket under two cards means "parents
together, no marriage line". No line is dimmed or faded (no hover fading on any surface). No glyph appears without
its word in the legend, and every non-default line carries its word as a chip. Legend rows for gated cues stay
hidden until their commit ships (critic 28).

### 8.4 Chips and labels on lines

- Line chip: height 24, padding 0 8, radius 6, fill `--surface`, 1 px `--border`, text `--ink-soft` 14/600
  (pending chip: `--pending-tint`, `--pending` text, `clock` 16). Not interactive.
- Placement: a couple chip sits on that couple's stem with its top 4 px below the card row (for a childless couple,
  centred under the rule's midpoint, 4 px below the cards); a bracketed (not side-by-side) union's chip sits on that
  union's stem with its top 4 px below the bracket (childless: under the bracket's midpoint); a co-parent bracket
  has no chip; an adoption chip sits on the drop with its top 14 px
  below the bar (under the ring, whose centre is 6 px below the bar); a pending chip on the pending drop's midpoint.
- Shown at the Baca level (k ≥ 0.9) and, at any level, on the selected person's own lines. Hidden in Ikhtisar
  otherwise.
- Fold pill: "3 anak" (14/600 `--ink`, `chevron-down` 16), visual 32 tall, radius pill, `--surface` fill, 1.5 px
  `--border-control`, centred at the end of the family's stem; hit area 48 x 48 on coarse pointers. It is the only
  fold control on the canvas: there is no collapse chevron at a stem foot and no "+N" pill on a card edge
  (collapse = the panel action "Ciutkan anak" or key `F` for the selected person's families; hidden in-law
  families are named in the panel, §11.3).

### 8.5 One meaning per visual

| Visual | Meaning | Never also |
|---|---|---|
| square / circle / diamond glyph | man / woman / gender not filled | status, role |
| double frame | the person has died | archived, selected |
| 3 px green edge + tint | selected | Anda, centred |
| green 3 px line | the selected person's path | any relationship kind |
| "=" double rule (side by side or as a bracket under the row) | marriage (couple) | adoption, co-parents, any vertical line |
| single solid bracket under two cards | parents together, no marriage line | marriage |
| "{nama} · sudah tampil" card | this person is drawn in full elsewhere | a second person |
| `circle-help` + "Belum diketahui" | a stored person whose identity is unknown | an empty slot (dashed) |
| break + two ticks in "=" | divorced | death |
| open ring at the bar | adopted | anything else |
| dotted | raised (asuh) | pending, placeholder |
| dashed | not real yet (proposal amber, empty slot grey) | deceased, adopted, ended |
| amber | waiting for approval | warnings, money, premium |
| `locate-fixed` icon | centre of the view | selected |
| "Anda" tab | the visitor themselves | owner, claimed |

### 8.6 Semantic zoom (discrete levels, `data-zoom-level` on `.tree-world`)

| Level | Camera k | Enter at | Shows |
|---|---|---|---|
| `baca` (read) | 0.9 to 2.0 | k ≥ 0.95 when coming from Ikhtisar | full or compact cards, chips, generation rail (decades from 1024, §8.8) |
| `ikhtisar` (overview) | 0.2 to 0.9 | k ≤ 0.85 when coming from Baca | overview bars; screen-space labels 14/600 for, in priority order: selected, centred, "Anda", then people with children by number of descendants; a label is placed only if it overlaps no placed label; at most 40 labels; rail shows numerals only |

- **These two levels and every rule below bind on every tree surface**: workspace, share tree, landing hero and
  print preview (critic 4). There are no other levels of detail (no "name", "chip" or "dot" level, no shortened
  names such as "Ahmad R.", no counter-scaled font) and no name floor other than 14 px.
- **Opening frame:** the tree opens at **k = 1** with the start person's card centred horizontally and its centre
  at 40 % of the safe viewport's height (the canvas area between the top chrome and the sheet's peek top or the
  canvas bottom). Start person: the selected or centred person, else "Anda", else the founders' couple on a share
  link, else the tree's main root. Same on desktop and phone. It never opens at "fit all".
- The level attribute changes only at those crossings (±0.05 hysteresis). Font size is never a function of k:
  labels live in a screen-space overlay layer, positioned with `transform: translate()` in the same rAF as the
  camera. Pan and zoom cause no React commit; cards are `React.memo`.
- Tapping a bar in Ikhtisar centres it at k = 1 (400 ms). "Lihat semua" (`maximize`, the only fit control) fits
  the tree and lands in Ikhtisar when the fit k is under 0.9. When the fit k would be under 0.2 it stops at 0.2,
  centred on the tree's middle, and shows the toast "Pohon terlalu besar untuk ditampilkan sekaligus. Gunakan Cari
  untuk pindah ke seseorang." (critic 4).
- Lines keep a constant on-screen width at every k (`vector-effect: non-scaling-stroke`); a node's hit target is
  never below 48 x 48 screen px on coarse pointers: below that size on screen the hit area is padded, never the
  drawing (critic 4).
- Input: one-finger drag and mouse wheel pan; pinch and Ctrl/⌘ + wheel zoom about the pointer; double-tap zooms in
  one step about the tap point (240 ms) (owner default §10 #13).
- k limits: 0.2 to 2.0. Acceptance: on the 600-person harness fixture, no React commit during a pan, and every
  drawn name is at least 14 px on screen at every k.

### 8.7 Family structures (how each reads; fixture names for `lib/tree-layout.test.mjs`)

Spouse order and order key (critic 2, 29; lead A6). A single couple draws husband left, wife right (unknown
gender: lower id left). A person with k ≥ 2 unions (marriages and co-parent unions) is a hub: the hub stands in the
middle and the spouses stand in marriage order left to right, the first ⌈k/2⌉ to the hub's left; a spouse's own
other spouses stand on that spouse's outer side. Marriage order key: start date (precision-aware), then the
eldest child's birth date, then relationship id (spec-kinship D4, the engine's union order key); co-parent and
single unions sort after marriages with the same key. For redacted audiences the server's `marriage_rank` is used
before any date (§11.13). No stored marriage-order field exists or is added (spec-kinship §2.5).

| Structure | Drawing | Panel words |
|---|---|---|
| Remarriage in order (`remarriage`: Ahmad, Nadia 1990–2001 divorced, Rina from 2003) | "Nadia (ke-1) \| Ahmad \| Rina (ke-2)": Nadia left, Rina right, both side by side with Ahmad; each couple has its own stem, bar and children; chips "ke-1 · cerai 2001", "ke-2". Redacted audiences (both living, marriage ended): Ahmad–Nadia drawn as co-parents, no chip; Ahmad–Rina without an order chip (only one visible marriage) | "Pasangan, urut pernikahan": "Nadia · ke-1 · menikah 1990, bercerai 2001"; "Rina · ke-2 · menikah 2003" (members) |
| Three or more concurrent spouses (`polygamy3`: Hasan with Aminah, Fatma, Salmah) | "Aminah (ke-1) Fatma (ke-2) \| Hasan \| Salmah (ke-3)". Side-by-side unions (Fatma, Salmah) draw "=" between the two cards at mid-height. Aminah's union is not side by side: its "=" is a bracket under the card row on its own stepped lane (§8.3), never through a card and never from one spouse to another; its stem drops straight down from the bottom centre of Aminah's card; chip "ke-1" on that stem 4 px below the bracket. Each union: its own order chip, stem and bar | "Istri ke-1 · Aminah · sejak 1962", in marriage order, never alphabetical |
| Ended by death (`widowed`) | "=" unbroken, chip "hingga 2015" (the deceased partner's death year); the deceased partner has the double frame | "menikah 1962, sampai wafat 2015" |
| Unmarried co-parents (`coparents`) | adjacent like a couple (husband left), joined by the co-parent bracket (§8.3), no "=" and no chip | members, only when no spouse edge exists in the unredacted data: "Tidak tercatat menikah"; redacted audiences: no marriage wording for the pair (lead A1) |
| Adopted (`adopted`: Fajar) | ring + "angkat"; one place per person (no second line to birth parents) | "Anak angkat dari Ahmad dan Rina"; if birth parents exist: "Anak kandung dari …" |
| Secondary parents (`secondary`: birth and adoptive parents both in the tree) | the child hangs from the primary parent set only; nothing is drawn to the secondary parents (no dashed connector, no chip on the card); in Leluhur the secondary parents are omitted from the drawing | "Anak kandung dari Tono dan Sari" / "Diasuh oleh Bu Dewi" (members) |
| Raised, asuh (after K4) | dotted drop + "asuh" | "Diasuh oleh …" |
| Step-child | no line from the step-parent | step-parent's panel: "Anak tiri: Budi (anak Nadia)" (needs engine terms, round 4) |
| Half siblings (`halfsib`: Budi and Citra vs Eka) | they hang from different couples of the shared parent | chips in the panel "seayah" / "seibu", never "tiri" |
| Twins (after K14 + K15) | fork + "kembar" | "Kembar dengan Eka" |
| One known parent (`singleparent`) | the stem drops from the parent's bottom centre, no couple rule, no stub toward an empty side | "Ibu belum diisi" (members) |
| Missing parents in Leluhur (`pedigree-gaps`) | dashed placeholder cards, father left, mother right (members only; nothing on share links) | "Tambah ayah" |
| Placeholder person (`placeholder`, after K17) | a normal node, name as stored ("Ayah Rizal"), years line `circle-help` + "Belum diketahui" | "Belum diketahui siapa" |
| Deceased (`deceased`) | double frame, full years | "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75" (exact) or "1940–2015 · usia 75" (years only) |
| Pending proposal (`pending`: Kirana, child of Citra) | dashed amber card and drop, chip "Usulan"; never counted, folded or used for derived relations | "Diusulkan oleh Budi · menunggu persetujuan Dewi" |
| Pedigree collapse and far cross child (`cousins`) | the person is drawn in full once; every other place gets a reference card "{nama} · sudah tampil" | |
| Hidden in-law family (Garis keturunan, Keturunan) | nothing on the canvas | panel of the married-in person: "Keluarga Nadia: 6 orang tidak ditampilkan" + text link "Lihat keluarga Nadia" |
| Large sibship (`sibs12`), deep chain (`deep10`), wide (`wide600`), forest (`forest`) | layout rules of CLAUDE.md unchanged; folding as today (fold pill only, §8.4) | |

### 8.8 Generation rail

36 px wide below 1024 (phone and tablet), 64 px from 1024 (`--rail-w`; critic 10): a sticky column on the left of
the canvas that moves with y only, on every tree surface (workspace, share, Leluhur included). Each generation:
Roman numeral 18/22 Literata 600 `--ink-soft` ("I", "II", "III"), under it the decade 14/18 Atkinson `--muted`
("1940-an", from the median birth year of that row; omitted when no years are known). Below 1024 the rail shows the
numeral only. A 1 px `--border` rule on its right. In Ikhtisar: numerals only. Not tappable.

### 8.9 Legend ("Keterangan")

A button "Keterangan" (outline, 48, `info` icon) on every tree screen (workspace: bottom-left of the canvas;
share: in the chip row). It opens a sheet (phone) or a popover (desktop) listing, each with its drawn glyph:
"Garis keturunan", "Menikah", "Bercerai", "Pernikahan berakhir karena wafat", "Orang tua bersama, tanpa garis
pernikahan", "Anak angkat", "Anak asuh" (after K4), "Kembar" (after K14 + K15), "Sudah wafat (bingkai ganda)",
"Laki-laki kotak, perempuan bulat, belum diisi belah ketupat", "Usulan, menunggu persetujuan", "Belum diisi",
"Belum diketahui siapa" (after K17), "Sudah tampil di tempat lain", "Jalur orang terpilih". Entries for cues the
viewer cannot see (redacted audiences: "Bercerai", "Anak angkat", "Anak asuh"; non-members: "Belum diisi"), or
that are data-gated, are omitted. The neutral co-parent wording (lead A1) is used because the same drawing also
stands for an ended marriage omitted for redacted audiences. These labels replace every other legend label set
(spec-editor's "Garis kandung", "Garis angkat", "Pasangan", "Pernikahan berakhir", "Menunggu persetujuan";
critic 33).

---

## 9. Components (the primitives)

These are the primitives. Composites named in the specs (RelativeComposer, NameOrPerson, FamilyPreview,
PersonPicker, DateInput, PersonCombobox, Breadcrumb, PageHeader, ErrorState, StateScreen, ShareList, the
"Pohon · Daftar" switch, the Kotak masuk popover) are built only from them and add no new colours, sizes, radii,
shadows or motion (critic 26). Every component: focus ring 3 px `--focus` offset 2 px; a disabled state (opacity is never the only cue: the
edge turns `--border`, text `--muted`, and a disabled action that would surprise the user shows its reason, e.g.
"Ayah dan ibu sudah ada"); a loading state where it waits on the network. Classes in `tokens.css`; React in
`frontend/components/ui/`.

| # | Component | Sizes | Variants and states |
|---|---|---|---|
| 1 | Button | 48 (default), 40 (dense, fine pointer only), 56 (phone primary, hero, cover) | `filled` (one per screen, `--accent`), `outline` (1.5 px `--border-control`, `--ink`), `text` (link style), `danger` (outline, `--danger` text and edge); hover, pressed (scale 0.98), disabled, loading (spinner 16 after 400 ms, label stays) |
| 2 | IconButton | 48 x 48 (40 under fine pointer) | `aria-label` + tooltip; only close, zoom, search, menu |
| 3 | Field (Input, Textarea, Select) | 48 (textarea min 96) | label 14/600 above, help 14 below, error `circle-alert` + text in `--danger`; placeholder `--placeholder`; 16 px text |
| 4 | Checkbox, Radio, Switch | 24 visual, 48 row | checked uses `--accent`; switch 52 x 32 |
| 5 | Segmented control | 48 | track `--surface-2`, thumb `--surface` + 1.5 px `--border-control` (active text `--ink` 600); used for the workspace tree views "Garis keturunan · Semua · Leluhur · Keturunan" (on share they are in `⋯`) and the share "Pohon · Daftar" switch |
| 6 | Tabs | 48 | underline 3 px `--accent` on the active tab, text `--link` |
| 7 | Chip (filter, choice) | 40 visual, 48 hit | outline; selected = `--accent-tint` + `check` 16 |
| 8 | Tag / badge | 24 tall, 14/600 | neutral (`--surface-2`), status (tint + text), "Contoh" |
| 9 | Count badge | min 24 x 24, 14/700, pill | `--accent` fill + white for Usulan counts; never red |
| 10 | Status pill | 28 tall | icon + word + tint, the four statuses (§3.4) |
| 11 | Notice row | 48 tall, full width under the top bar | pending or info; one per screen, merges all items: "1 usulan menunggu persetujuan Anda · Kirana, anak Citra, diusulkan oleh Budi" + outline "Tinjau"; dismiss per session (`x`) |
| 12 | Toast | min 56, max width 480 | inverse (`--toast-bg`, `--toast-ink`); icon + text + optional action "Urungkan"; 6 s, 8 s when it carries "Urungkan", errors stay until closed; pauses on hover/focus (critic 30) |
| 13 | Dialog | width 560 (forms), 440 (confirm) | native `<dialog>`, title h3, sticky footer with the filled action right; enter opacity + translateY 8 only (no scale); below 760: full-height sheet instead |
| 14 | Bottom sheet | detents: peek 200 px, half 50 %, full 92 % of the viewport, for both the workspace and the share page | handle 4 x 40 in a 24 px zone; moves by translateY only; the camera keeps the selected node above the sheet (offset by the detent height); peek never covers more than 45 %; share peek content is laid out to 200 px |
| 15 | Menu / popover | rows 48 | keyboard model of today's `Menu.tsx`; on phones a menu opens as its own sheet |
| 16 | Card | padding 16 | 1 px `--border` (static) or 1.5 px `--border-control` (interactive); radius 10 |
| 17 | Person row | 56 | glyph 24 + name 16/600 + meta 14 right (tabular); tap selects and centres |
| 18 | Avatar (panel) | 64 | gender shape (§3.6), initials 22/700 or photo |
| 19 | Gender glyph | 24 (tree, rows), 16 (inline in text) | square, circle, diamond (§3.5) |
| 20 | Tree node | full 184 x 76, compact 148 x 76, bar 28 tall | states §8.2 |
| 21 | Line chip, fold pill | 24 / 32 (hit 48) | §8.4 |
| 22 | Context bar (desktop canvas) | 64 tall (buttons 48), centred on the canvas, its bottom 80 px above the canvas edge (§12.10; below 1280 no label) | "Tambah untuk Ahmad:" 14/600 + outline `arrow-up` "Orang tua", `heart` "Pasangan", `arrow-down` "Anak", `arrow-left-right` "Saudara"; appears when a person is selected (enter 240); the only add entry on the desktop canvas |
| 23 | Sheet add footer (phone) | 2 x 2 grid of 48 outline buttons, sticky in the sheet's half and full detents; at peek a single outline "Tambah keluarga" | title "Tambah keluarga untuk Ahmad"; disabled "Orang tua" shows "Ayah dan ibu sudah ada" as a 14 px second line |
| 24 | Zoom bar | 48 tall | `minus`, readout "100%" (56 wide, tabular; no readout below 760), `plus`, `maximize` "Lihat semua"; bottom-right (share phone: 12 px above the sheet's peek top); "Ke Anda" (`locate-fixed`) sits beside it only when a claimed or picked person exists; workspace placement and the below-1280 readout rule: §12.10 |
| 25 | Generation rail | 64 / 36 wide | §8.8 |
| 26 | Legend | sheet or popover | §8.9 |
| 27 | Search / palette | field 48 ("Cari nama…" + `⌘K` kbd 14; share phone sheet input "Ketik nama kerabat…") | results as person rows; palette *actions* are P2, search ships in phase 3 |
| 28 | Skeleton | shaped like the content | the opacity pulse of `tokens.css` (`@keyframes skel`, 1.4 s) is the only shimmer; no `background-position` or translateX highlight; static under reduced motion |
| 29 | Empty state | | `GarisKeluarga` fragment (light), h3, one sentence, one button |
| 30 | Wordmark / mark | 28 mark + 22 text | §6.2 |
| 31 | Share cover | phone first | §9.1 |
| 32 | Plan meter | 8 px bar (colour transition only, never width animation) + "38 dari 50 orang" | from 90 %: text `--pending` with `clock` + "Hampir penuh"; at 100 %: `lock` + "Penuh"; never red |
| 33 | RadioCard | min 48 tall, padding 16, radius 10 | 1.5 px `--border-control`; selected = 3 px `--selected-edge` + `check` 16 + "Dipilih" (critic 26) |
| 34 | ConfirmDialog | component 13 at the 440 confirm width | title h3, one sentence, outline "Batal" + the action on the right (filled; outline `danger` when destructive, never a red fill) |
| 35 | Lightbox | full screen | `--toast-bg` backdrop at full opacity, no blur; close `x` IconButton |

### 9.1 Share cover (binding layout, phone 390 x 844)

Top block on `--deep`, 360 tall: wordmark on deep (y 24); `GarisKeluarga` fragment top-right (§6.3); label
"Pohon keluarga" 14/600 `--on-deep-soft` (sentence case, no tracking); family name 40/44 Literata 600 `--on-deep`
("Keluarga Besar Rahman"); "Dibagikan oleh Dewi · Desember 2026" 16 `--on-deep-soft`. Below on `--bg`: three
stats in a row, 32/36 tabular ("12" orang, "4" generasi, "1940" sejak); "Berawal dari" 14/600 `--muted`; the
founders line "H. Bapak Rahman = Hj. Ibu Siti" (Literata 18/24, the "=" drawn as the tree's double rule, 20 x 7
px), each name's years under it 14 ("1940–2015", "± 1943–2020"); filled 56 "Lihat pohon keluarga" with
`arrow-right`; under it the text button "Saya yang mana?" (the second cover action; "Cari nama saya" is void);
`lock` 16 + "Tanggal lahir, foto, dan kontak kerabat yang masih hidup tidak ditampilkan." 14 `--muted` + text
button "Selengkapnya" (opens the privacy sheet, whose heading and bullets are spec-share §1.11's, unchanged). The cover
is static (no reveal); it leaves as §7.3 says. Rulings added by critic 7 (binding):

- **Look vs logic:** this section fixes the cover's look. spec-share's logic stays: server component, founders
  computed from `root_id`, no autofocus, "Lihat pohon keluarga" behaviour, deep links.
- **Founders with 2 or more spouses:** "H. Abdullah = Siti Aminah · Fatimah · Khadijah" (the root, the drawn "=",
  the spouses in marriage order separated by " · ", wrapping); more than 4 spouses: the first 4 then "+{n}
  lainnya"; with 3 or more spouses the years line under each name is omitted.
- **Share tree top bar** (phone 56, desktop 64, §11.8): family name, search, language, `⋯`. Under it one chip row:
  segmented "Pohon · Daftar" (the list view is the no-JS and screen-reader path), "Saya yang mana?" (48 outline;
  once picked it becomes "Ke Anda" with `locate-fixed`), "Keterangan". The four tree views ("Garis keturunan ·
  Semua · Leluhur · Keturunan") are in `⋯`, not in the chip row. `⋯` has no theme item (the share tree follows
  the device, G18).
- **Over the tree:** only the zoom bar (component 24: `minus`, `plus`, "Lihat semua"; no readout on phones) may
  float, bottom-right, 12 px above the sheet's peek top (phone) or 16 px from the canvas corner (desktop), because
  elders cannot rely on pinch. No minimap, no hint chips, no other floating control.
- **Living cards:** years line "Masih hidup"; when "Anda" is set, the relation word replaces it ("Sepupu Anda").
- **Hover (mouse, share and workspace):** the hovered card's edge turns `--ink-soft`; nothing else changes, no line
  or card fades (critic 34).
- **"Daftar" (ShareList):** kept; sentence-case sticky group headers "Generasi I · 1940-an · 2 orang"
  (`--t-label`); an adopted child's row says "anak angkat" (members only) with an ordinary solid rule, never dashed.
- **Desktop and tablet:** desktop ≥ 1024 = top bar 64 + canvas + docked 400 px panel; tablet 760–1023 = the phone
  layout with the 400 px right drawer instead of the sheet (critic 36).
- **Scope cut:** `FamilyOutline` and backend shape v2 are not in v1; the cover uses the `GarisKeluarga` fragment.
- **OG image** (1200 x 630, flat `--deep`, everything inside the centre 630 x 630): wordmark; label "Pohon
  keluarga" sentence case 22 px `--on-deep-soft`; family name Literata 600 `--on-deep`; stats line; founders line
  with the drawn "="; the fragment top-right. No brass, no uppercase kicker, digits in Literata (§11.21). The
  per-person card's label is "Mengenang" in sentence case and ships in P2.

### 9.2 Workspace chrome (binding sizes)

Top bar 64 from 1024 / 56 below, `--surface`, 1 px `--border` below: wordmark, tree switcher
("Keluarga Besar Rahman" + `chevron-down`), "12 orang" `--muted`, search 320 ("Cari nama…"), outline `inbox`
"Usulan" + count badge, outline "Undang" (owner and editors; only from 1024, below 1024 it is in `⋯`), outline `share-2`
"Bagikan", filled `plus` "Tambah orang", `⋯` menu (spec-editor §2.2 item 10's items plus "Anggota"), account menu ("Tema", language, sign out). One notice row under it. Panel docked right, 400 wide,
`--surface`, 1 px `--border` left, no shadow (tablet: the same 400 px as a right drawer; no `wide` breakpoint, no
minimap in v1); order: relation to the centred person (14/600 `--link`, "Anak H. Bapak Rahman"; the same relation
the path draws, §11.5), avatar 64 + name 24 Literata, facts 14 ("Lahir 2 November 1965 · 61 tahun · Anak ke-1
dari 2 · Laki-laki"), actions (outline `pencil` "Ubah", text "Buka profil", `ellipsis` menu), then person-row
groups in this order: "Orang tua", "Pasangan, urut pernikahan", "Anak" (grouped "dengan Nadia", "dengan Rina",
birth order inside), "Saudara" ("adik", "kakak", "seayah"). Rulings added by critic 5 and 21 (binding):

- **"Tambah orang"** (the one filled button) opens the RelativeComposer for the selected person with the relation
  chooser first; with nobody selected it opens a PersonPicker titled "Tambah keluarga untuk siapa?" and then the
  composer. "Tambah orang tanpa hubungan" lives only in `⋯`.
- **Add entry on the desktop canvas = the context bar only** (component 22, "Tambah untuk Ahmad:"). No add
  handles around the card, no filled "Tambah kerabat" in the panel, no [＋] on panel family rows. Panel family
  rows keep their rows; an empty group shows, to members only, "Belum ada" + text link "Tambah", which opens the
  same composer with that relation chosen.
- **Phone:** the sheet footer (component 23, "Tambah keluarga untuk Ahmad", 2 x 2 outline buttons; at peek one
  outline "Tambah keluarga"); detents per component 14.
- **Notice row** (component 11): one 48 px row; copy in the G8 style, e.g. "1 usulan menunggu persetujuan Anda ·
  Kirana, anak Citra, diusulkan oleh Budi" + outline "Tinjau"; priority order is spec-editor §2.6's table
  rewritten in this style. No floating notice chip.
- **"Usulan"** (count badge, component 9) opens the Kotak masuk popover (400 wide; phone: a sheet) listing every
  attention item (proposals, join requests, takeover, decisions on the author's own proposals); its last row is
  the link "Lihat semua usulan" to `/trees/{id}/usulan`. "Anggota" (in `⋯`) goes to `/trees/{id}/anggota`.
- **Canvas controls copy everywhere:** "Lihat semua" (`maximize`), "Ke Anda" (`locate-fixed`, only with a claimed
  or picked person), zoom `minus` / readout / `plus`. "Sesuaikan layar", "Pusatkan pada saya", "Kembali ke
  leluhur" are void.
- "Keterangan" (outline 48, `info`) sits bottom-left of the canvas (§8.9).

---

## 10. Owner decisions (the plan uses the default until the owner answers)

| # | Question | Default used by the plan | Alternatives |
|---|---|---|---|
| 1 | What does the UI call the product? | "Jejak Silsilah" everywhere; "Silsilah" only as the manifest short name | Keep "Silsilah" in the app and "Jejak Silsilah" only on the landing |
| 2 | Dark mode? | Keep it for the signed-in app (account menu row "Tema": "Ikuti perangkat · Terang · Gelap", default follows the device); the always-light list of §3.1 stays light; the share tree follows the device | Light only everywhere (afmstudio and nusantara precedent; halves QA) |
| 3 | What do Pembaca and public links see of marriages and adoptions? (model.md B15) | One rule for both redacted audiences (§11.13, lead A2): an ended marriage between two living people is omitted (their children hang from a co-parent bracket); other ended marriages show as a plain "=" with no reason; "hingga {tahun}" comes from the deceased partner's death year; a living child shows only the primary parent set, as ordinary descent; order uses the server's `marriage_rank` and `sibling_rank`, computed before redaction | (a) The earlier default: every marriage kept as a plain "=", divorce and adoption marks hidden, "hingga 2015" and order visible (draws a remarried living person as polygamous); (b) show divorce and adoption to everyone; (c) a per-tree setting "Tampilkan status pernikahan dan adopsi kepada Pembaca" |
| 4 | Photos on tree cards? | No: tree cards show the gender glyph only; photos in the panel, sheet and profile | A 32 px photo in place of the glyph when present and visible to the viewer (costs image loading on 500+ trees) |
| 5 | Foster ("asuh") and twins ("kembar") cues | Hidden until the data exists: "asuh" after commit K4 (`nonbio_kind`), "kembar" after K14 + K15 (`twin_group`, `/family/` twins); the plan orders those commits before the cues (phase 8) | Skip both cues in v1 |
| 6 | Gold and brass | Retired everywhere (owner badges, plan chips, couple lines, cover) | Keep one brass hairline on the share cover only |
| 7 | Landing H1 | "Buku silsilah keluarga Anda, kini bisa dibuka dari WhatsApp." (roman, `--ink`; EN "Your family's silsilah book, now opened from WhatsApp.") | "Silsilah keluarga besar, jelas dibaca dari kakek-nenek sampai cucu." |
| 8 | Icons | lucide-react normalised to 1.75 stroke, 16/20/24 | Draw an own set (about 60 icons, one week) like nusantara |
| 9 | Card size change (184 x 64 to 184 x 76, couple gap 14 to 40, row gap 72 to 80) makes deep trees about 10 % taller | Accept; folding threshold unchanged (1.5x the screen) | Keep 64 tall and drop the years line to 14/16 (rejected by the 14 px line-height floor) |
| 10 | Kinship words in the share sheet ("Kakek Anda") | Only terms the kinship engine produces today; step and in-law terms wait for engine work (the rule set is fixed by §11.15) | Ship them with the engine work in the same phase |
| 11 | Do placeholder persons (`is_placeholder`) count toward the Gratis 50? | Yes: a placeholder is a person (no change to `billing.entitlements`) | Do not count them |
| 12 | Role words in Indonesian UI | "Pemilik", "Kontributor", "Pembaca" everywhere, landing included (§11.16) | "Pemilik", "Editor", "Penonton" (today's words) |
| 13 | Mouse wheel on the tree | Wheel pans; Ctrl/⌘ + wheel zooms | Wheel zooms |
| 14 | Month-year date precision | Not in v1: the date input offers a full date or "Hanya tahun"; a partial date shows "Tulis tanggalnya juga, atau pilih 'Hanya tahun'." | Add month-year precision |
| 15 | Rujuk (a divorced couple remarries) | One marriage edge (its dates edited) | Two marriage edges |
| 16 | Join requests from share links | On by default (spec-share) | Off by default |
| 17 | Regional call terms ("Biasa dipanggil") | Only `umum` ships; the regional styles ship after a native-speaker check | Ship the regional tables now |
| 18 | Showcase tree in production (the landing's link to a real showcase tree) | Used once the owner provides one; fallback link "Lihat cara kerjanya" | No showcase link |
| 19 | Legal and payment values | Owner supplies every `{{OWNER_…}}` value; staging shows visible placeholders; the production build fails while any remains | none |
| 20 | "Pilihan kami" badge on the pricing card | Keep (neutral tag, component 8) | Drop it |
| 21 | Print offer eyebrow mentions "Natal" | No: "Untuk hari raya dan setiap reuni" | Name the holidays |
| 22 | Paguyuban self-serve purchase | Keep both buttons (self-serve and contact) | Contact only |
| 23 | Gratis relatives (Pembaca) proposing new people | No (out of this plan; a later change to `classify` with its own CLAUDE.md line, §11.27) | Yes |
| 24 | Seed titles (lead A3) | `seed_demo` stores the fictional titled founders "H. Bapak Rahman" and "Hj. Ibu Siti"; canvas boards and examples use these names; every other seeded name stays as the seed has it | Keep the untitled seed names and write the examples as "Bapak Rahman = Ibu Siti" |

---

## 11. Rulings on round 2 (binding)

The rulings below settle every issue of the round-2 completeness review (`CRITIC.md`, issues 1-39) and the lead's
adjustments A1-A7. They are written as rules with exact values and copy; the tags "(critic #N)" and "(lead A#)" are
for traceability only. Nobody needs `CRITIC.md` to build.

### 11.1 Precedence and the overrides table (critic 1)

- **Order:** `DECISIONS.md` (all sections, §11 included) > the specs > the judges and directions. A spec line binds
  only where this file is silent. Round 4 cites DECISIONS first and specs second.
- **spec-pages** (line 8) now reads: page structure and copy in that file bind only where DECISIONS.md is silent;
  components, sizes, tokens, motion and tree visuals always come from DECISIONS.md.
- **spec-structures** (line 6) now reads: its §2 binds only where DECISIONS.md §8 is silent.
- Each spec starts with the line "Binding order: DECISIONS.md (including §11) wins over this file." Every heading
  listed below carries "[VOID → DECISIONS §x]" or "[PARTLY VOID → DECISIONS §x: what]" in the spec itself.
- Placeholder token names used in any spec map through §11.2; a spec's own token value is never used.
- The engine prototype (`engine/`) is under separate review and is not marked; its rows below bind the round-4
  patch.

| Spec | Section (heading as it appears) | What is void | Replaced by |
|---|---|---|---|
| spec-editor | intro "How to read this file" (no heading) | "`{name}` = fullName without titles on cards"; "Status ... placeholder token" values | §4.8, §11.18; §11.2 |
| spec-editor | 2.1 Breakpoints and layout zones | 1280 `wide` breakpoint, 352/380 panel, floating inset panel with radius and shadow, minimap | §5.6, §9.2, §11.8 |
| spec-editor | 2.2 Top bar | "no filled button in the top bar" and "Tambah orang" moved to `⋯`; 56 px on desktop; 44 px targets; icon-only "Kotak masuk"; search placeholder "Cari orang atau tindakan"; plan chip "`--warn-ink` at ≥ 80 %"; theme row order | §9.2, §9 rows 27 and 32, §3.1, §11.9 |
| spec-editor | 2.3 Canvas chrome (floating, over the canvas) | legend labels ("Garis kandung", "Garis angkat", "Pasangan", "Pernikahan berakhir", "Sudah wafat" with "Alm.", "Menunggu persetujuan", hourglass), minimap, "Sesuaikan layar" / "Pusatkan pada saya" | §8.9, §9 row 24, §9.2 |
| spec-editor | 2.4 Search and command palette | placeholder "Cari orang atau tindakan"; palette actions in v1 | §9 row 27, §11.31 |
| spec-editor | 2.5 Person panel (desktop docked; phone bottom sheet) | panel width and floating style; the filled "Tambah kerabat" primary action rule; [＋] on every family row; peek 152 / 50 dvh / 100 dvh − 56; "Alm." life line; date strings "Alm. · 12 Mar 1940 – 2015", "12 Mar 1965 · usia 61" | §9.2, §9 row 14, §4.7, §11.18 |
| spec-editor | 2.6 Notices instead of banners | floating 44 px chip "{n} usulan menunggu Anda" (the priority table stays, rewritten in G8 style; the popover stays, opened by "Usulan") | §9.2 |
| spec-editor | 2.7 Primary action per context | rows 1-2 (filled panel action, handles) | §9.2 |
| spec-editor | 2.9 Wireframes | handles, floating panel, minimap, top bar without the filled button | §9.2 |
| spec-editor | 3.4 Camera formulas | the "fit all if readable" first-frame branch, the k_min formula `clamp(fitAllK * 0.9, 0.1, 0.5)`, phone k_full 0.86 | §8.6, §11.6 |
| spec-editor | 3.5 Semantic zoom (level of detail) | all of it (four LODs, 12 px floor, short names "Ahmad R."), except "lines keep constant screen width" and "hit targets never shrink", raised to 48 | §8.6, §11.6 |
| spec-editor | 3.7 Screen-space add handles | all | §9.2 (context bar, sheet footer) |
| spec-editor | 4.2 Add child | item 4 gender as segmented "Laki-laki · Perempuan" with tap-again-to-clear | §3.6 |
| spec-editor | 4.5 Mark as deceased | every "Alm."/"Almh." on the card, panel, toast; the AC "the card shows 'Alm.'" | §11.18 |
| spec-editor | 4.6 Edit details | item 2 gender segmented control | §3.6 |
| spec-editor | 5.2 Layout, desktop (inside the panel, 380 px; 352 at `desktop`) | the 380 / 352 widths | §9.2 (400) |
| spec-editor | 6.1 PersonPicker (and the shared matcher) | "Alm." in result rows | §11.18 |
| spec-editor | 6.5 Toasts and undo | 10 s / 5 s durations | §9 row 12 |
| spec-editor | 10. Motion catalogue | token values (120/200/320/200/360, `--dur-reveal` 600, `--dur-arrive` 1200, `--ease-calm`, `--ease-settle`), stagger 40 ms, 1.4 s sequences; rows 10.6 (`stroke-dashoffset`), 10.10 (dimming), 10.19 (check stroke draw), 10.22 (`background-position` shimmer); the arrive ring. Row 10.2's crossfade is kept as §7.4 | §7, §11.11 |
| spec-editor | 11.2 Card accessible names | "Almarhum {name}" | §11.18 |
| spec-editor | 11.4 Targets, text, contrast | 44 px targets; "deceased 'Alm.'"; hourglass | §5.5, §8.2, §11.18 |
| spec-editor | 13.3 Open questions for the owner | #1 (relationship privacy), #2 (placeholder count), #3 (role words) and the rest: answered | §10 #3, #11, #12; §11.13 |
| spec-share | 0. Conventions used in this spec | every token name and motion value listed there | §11.2, §7.1 |
| spec-share | 1.1 The WhatsApp preview card | brass dots, uppercase kickers "POHON KELUARGA", "SATU CABANG POHON KELUARGA", "MENGENANG", Atkinson digits | §9.1, §11.19, §11.21 |
| spec-share | 1.3 The cover | the look: full-bleed field, `FamilyOutline`, uppercase kickers, "BERAWAL DARI", avatar initials, italic brass "&", brass 52 px button, outline "Cari nama saya", inline stats, spaced years, shape v2 founder order (logic kept) | §9.1 |
| spec-share | 1.5 The tree on a phone at 390 px | items 1-2 (width-based LOD, 12 px floor, counter-scaled names, dots, opening frame w ≈ 170), item 4 (no "Masih hidup"; "1940 – 2015"), item 5 (stacked controls, "Kembali ke leluhur", minimap); ShareList uppercase headers and dashed adopted segment; 44 px switch | §8.6, §9.1, §9 row 24, §4.7 |
| spec-share | 1.6 Person sheet (phone) and person panel (desktop) | peek 152 / 88 dvh detents; dashed border on deceased chips; italic nickname | §9 row 14, §8.2, §4.8 |
| spec-share | 1.8.2 The engine: `frontend/lib/kin-path.ts` (replaces `kinStruct`; pure, no React) | steps 2-3 (blood before affinal; walking all parent edges) | §11.15 |
| spec-share | 1.11 Privacy statement | the cover line and profile notice wording; the last bullet (nulling only `end_reason` and `is_biological`) | §9.1, §8.2, §11.13 |
| spec-share | 1.13 Header and ⋯ menu (phone) | "Mode gelap / Mode terang" in `⋯` | §9.1 |
| spec-share | 2. Desktop layout of the share page (...) | tablet 768–1023 and the 420 px panel; opening frame fit; 44 px controls with home; minimap; hover fade to 0.55 | §9.1, §8.6, §11.8 |
| spec-share | 3.2 `/join/[code]`: steps | gender chips | §3.6 |
| spec-share | 5.3 Motion | the "arrival moment" (cover outline reveal, once per token via cookie) and the token values | §7.3, §11.11, §11.28 |
| spec-share | 8. Open questions for the owner | answered | §10 |
| spec-landing | intro token list (lines 11-17, no heading) | every placeholder token | §11.2 |
| spec-landing | 0. Decisions this spec makes (summary) | item 3's animation, H1 and sentence | §11.14 |
| spec-landing | 1.3 The three objections and where each is answered | O1's "penonton" / "editor" | §11.16 |
| spec-landing | 2.1 Order, anchors, nav labels and height budgets | header 56/72, `scroll-margin-top` 64, breakpoints 640/641/768/961 (ids and labels kept) | §11.8, §11.24 |
| spec-landing | 3.1 Header and navigation | header heights | §11.8 |
| spec-landing | 3.2 Hero | italic H1 "Pohon keluarga yang *dibangun bersama.*"; sentence "Dewi adalah bibi Citra. Biasa dipanggil: Tante / Bibi"; Dewi left of Ahmad; "[Rahman]═[Siti]"; "Anda" ring on Citra; "Putar ulang" | §11.14 |
| spec-landing | 3.6 Privacy (deep band) | "penonton", "editor" in the lede and point 2; eyebrows | §11.16, §11.19 |
| spec-landing | 3.7 Kinship terms and regional styles | the slash form "Tante / Bibi"; shipping regional styles before a native check | §11.16, §10 #17 |
| spec-landing | 3.9 Pricing | role words in the note bar; typed "1.000" and "Rp 10.000" | §11.16, §11.29 |
| spec-landing | 3.10 FAQ | Q1 and Q4 role words | §11.16 |
| spec-landing | 3.11 Final CTA (deep band) | second clause italic in `--brass` | §11.20 |
| spec-landing | 3.12 Footer | `/syarat`; the content-based link gating | §11.23 |
| spec-landing | 3.13 Phone dock (≤ 768 px only) | 768 | §11.8 (below 760) |
| spec-landing | 4. Hero animation (the one choreographed moment) and 4.1-4.4 | all: 1,600 ms, `stroke-dashoffset`, trail draw, 40 ms in-row stagger, key `js-hero-v1`, final state with "Anda", acceptance | §7.4, §7.5, §11.14, §11.28 |
| spec-landing | F8. Fonts | the "display italic" line | §4.1 |
| spec-landing | 6.2 OG / Twitter image (...) | node ringed in `--brass`, brass kicker, Atkinson digits | §11.20, §11.21 |
| spec-landing | 8. Dependencies and owner inputs | "`computeTreeLayout` size options" (now §8.1); the "500+" claim before K6 | §8.1, §11.26 |
| spec-landing | 9. Open questions (for DECISIONS.md / the owner) | answered (Q3 no; Q6 from the catalog) | §10, §11.27, §11.29 |
| spec-pages | line 8 (conventions) | "Where they disagree on page structure or copy, this file wins" | §11.1 |
| spec-pages | 0.1 One header family | 56 px everywhere; "Tampilan `Terang \| Gelap \| Otomatis`"; uppercase "STAF", "UANG", "KONTEN", "SISTEM"; `public` links `/#fitur` "Fitur", `/#harga`, `/#tanya`, `Menu.tsx` menu | §11.8, §3.1, §11.19, §11.24 |
| spec-pages | 0.2 Page widths and breakpoints | 640/1024/1280, 560/960/1200, padding 16/24/32, dialogs as sheets below 640 (class names kept and mapped) | §5.6, §5.7, §11.8 |
| spec-pages | 0.3 Buttons | sizes 36/44/52; `danger-primary` filled red | §5.5, §3.8, §9 rows 1 and 34 |
| spec-pages | 0.4 Selection controls | checkbox 20; 2 px tab underline; 2 px focus | §5.5, §9 rows 4 and 6 |
| spec-pages | 0.5 Dates, numbers and names (one family) | the module name `lib/dates.ts`; "l. 1965", "w. 2015", "±1920–1998"; its panel strings | §4.7, §11.17 |
| spec-pages | 0.7 Empty, loading and error patterns | translateX skeleton highlight | §9 row 28 |
| spec-pages | 0.8 Toasts, dialogs and sheets | 5 s / 8 s toasts; dialog `translateY(8px) scale(0.98)`; sheets below 640 | §9 rows 12-13 |
| spec-pages | 0.10 Page header (title block) | overline 13/12 px, 600, 0.08em, uppercase | §11.19 |
| spec-pages | 0.11 Motion summary for these pages | "Meter fill" `translateX` with `--dur-reveal`; `--dur-tap` | §7, §9 row 32, §11.11 |
| spec-pages | 1.1 Pohon saya: `/trees` (...) | brass Paguyuban chip and "You" line | §11.20 |
| spec-pages | 1.2 Person page: `/trees/[treeId]/person/[id]` — P1 (high) | brass relation chip, brass "Hubungan dengan Anda" edge, brass next Peringatan tile | §11.20 |
| spec-pages | 1.5 Paket & pembayaran (...) | brass "Paket Anda" tag | §11.20 |
| spec-pages | 1.8 Studio poster (print): (...) | "Klasik/Bersih" choice and its own poster values; "Natal" eyebrow | §11.22, §10 #21 |
| spec-pages | 1.14 New legal routes: privacy, terms, contact — P1 | the route set (refund page and EN routes added) | §11.23 |
| spec-pages | 4. Contracts with the other leads (must match their specs) | 640/1024/1280 for the workspace; `jejak:lastTrees`; "Usulan" goes straight to the route | §11.8, §11.28, §9.2 |
| spec-pages | 5. Open questions for the owner | answered | §10 |
| spec-structures | line 6 (intro) | "§2 below wins" | §11.1 |
| spec-structures | 2. Visual semantics (one meaning per mark) | "hidden below LOD `full`" and every LOD full/name/chip/dot mention in the file (they read Baca / Ikhtisar) | §8.4, §8.6 |
| spec-structures | 2.1 Lines and connectors | V1 corner radius; V2; V3 "//" at 60°; V4 colour, "s.d. {tahun}", "Ditinggal wafat"; V5 22 px disc; V6 legend label; V7 over-arc; V9 8 px ring; V10 ring + "asuh"; V11 geometry; V14 dashed stub; V15 reference chip; V17L 1.5 px | §8.3, §8.4, §8.9, §11.3, §11.4 |
| spec-structures | 2.2 Cards, badges and states | V12 keylines, photo `saturate(.35)`, "1928 - 2005", "Wafat"; V13 dash 6 4 and the stored placeholder person; V16 border; V17 1.5 px, hourglass, "Menunggu persetujuan" on the card; V18 opacity .35; V19 pill; V20 top-right icon; V23 chevron-up and 44 px hit; V24 "+N" pill; V25 120 x 64; V26 14 px labels | §8.2, §8.4, §8.8, §11.3, §11.25 |
| spec-structures | 2.3 Tokens this spec needs (values in DECISIONS.md) | all, including "couple stays gold-family" | §11.2, §11.20 |
| spec-structures | 2.4 Motion of these marks (...) | all (scale .92, 12 ms stagger, rAF `d` tween) | §7.4, §11.11 |
| spec-structures | 3.1 Geometry and couples | L1 numbers (184 x 64, COUPLE_GAP 24, LANE_GAP 20, compact 120 x 64) | §8.1, §11.7 |
| spec-structures | 3.2 Several spouses | L4 order, L6 over-arcs above the row (12 px lanes), L8 badge numerals | §8.7, §11.4 |
| spec-structures | 3.3 Which parents a child hangs from | L17 reference chips; L18 "+N" counts on the canvas | §8.7, §11.3 |
| spec-structures | 3.5 Horizontal placement | L33's 120 x 64 card size (the card is the preset's size) | §8.1 |
| spec-structures | 3.6 Leluhur | L38 drawing of secondary parents | §8.7 |
| spec-structures | 4.3 Panggilan by `Tree.kinship_style` (...) | slash form; regional rows before a native check | §11.16, §10 #17 |
| spec-structures | 6.1 Conflicts (this spec owns encodings; round 4 must update the others) | the ownership claim | §11.1 |
| spec-structures | 6.3 Open questions for the owner | answered | §10 |
| spec-kinship | intro token list (line 9, no heading) | placeholder tokens | §11.2 |
| spec-kinship | 2.4 S3: `Person.is_placeholder`. Decision: yes | "dashed `--placeholder-edge` style" | §11.25 |
| spec-kinship | 4.2 Rules: `redact_edges(edges, people, audience, self_id=None)` | the Viewer column of R2 and R3 (the Public column applies to Viewers too) and the bullet "Viewers are invited family and keep the edge" | §11.13 |
| spec-kinship | 4.3 RelationshipOut and where redaction runs | (amended) the payload adds `marriage_rank` and `sibling_rank` | §11.13 |
| spec-kinship | 4.4 Tests (...) | Viewer expectations for R2/R3 | §11.13 |
| spec-kinship | 8. Open questions and cross-spec points for `DECISIONS.md` | answered | §10, §11 |
| engine (not marked) | ENGINE.md "Additive" table and "Renderer patch"; `consumer-changes.patch` | gold brackets and "faded gold" ended couples; the marriage-number badge; dotted `unions`; dashed `secondary` connectors; "compact dotted card" refs; `extraParents` chips; module constants 184 x 64 / 14 / 72 and the literal 198 | §8.1, §8.3, §11.3, §11.4, §11.7 |

### 11.2 Token alias table (critic 9)

Every placeholder name in a spec means the token on the right. Only names declared in `tokens.css` may appear in
code: a lint test (`frontend/lib/tokens-lint.test.mjs`) fails on any `var(--x)` or custom property declaration
whose name is not in `tokens.css` (the next/font variables `--font-atkinson`, `--font-literata`, `--font-angka`
are declared there too).

| Spec placeholder | Token |
|---|---|
| `--accent-fill` | `--accent` |
| `--accent-text`, `--accent-link`, `--accent-ink` (spec-pages, spec-editor: green text) | `--link` |
| `--accent-ink` (spec-share: text on the filled button), `--on-accent` | `--on-accent` |
| `--ink-muted`, the colour of `--t-meta` | `--muted` |
| `--surface-raised`, `--surface-float` | `--float-surface` |
| `--surface-sunk` | `--surface-2` |
| `--surface-deceased` | `--deceased-fill` |
| `--border-strong`, `--line-strong`, `--node-border` | `--border-control` |
| `--line` (spec-pages: 1 px hairline) | `--border` |
| `--line-descent`, `--line-couple`, `--line-couple-ended`, `--line-adopted`, `--line-raised` | `--line` |
| `--line-highlight`, `--line-trail` | `--path` |
| `--line-pending` | `--pending-edge` |
| `--line-placeholder`, `--placeholder-edge`, `--placeholder-border` | `--border-control` (dashed 4 4) |
| `--focus-ring` | `--focus` |
| `--danger-ink`, `--danger-text` | `--danger` |
| `--pending-ink`, `--pending-text`, `--warn-ink` | `--pending` |
| `--success-ink` | `--success` |
| `--field`, `--brand-deep` | `--deep` |
| `--on-field` | `--on-deep` |
| `--on-field-muted`, `--on-deep-muted` | `--on-deep-soft` |
| `--surface-inverse` | `--toast-bg` |
| `--on-inverse` | `--toast-ink` |
| `--paper` (spec-landing: page), `--canvas` | `--bg` |
| `--paper`, `--paper-ink`, `--paper-line` (spec-pages: print) | `--paper`, `--paper-ink`, `--paper-line` inside `.poster-sheet` (plus `--paper-ink-muted`) |
| `--chip-bg` | `--chip-bg` (= `--surface`, now in `tokens.css`) |
| `--chip-anda`, `--node-you` | `--accent` |
| `--brass`, `--brass-fill`, `--brass-ink`, `--brass-text` | removed; replacements in §11.20 |
| `--font-display` | `--font-serif` |
| `--font-ui`, `--font-text` | `--font-sans` |
| `--t-lead`, `--text-lede` | `--t-lede` |
| `--text-*` (any) | the `--t-*` of the same role |
| `--t-meta`, `--text-ui` | `--t-small` |
| `--t-num` | `--t-stat` |
| `--radius-control`, `--radius-btn`, `--radius-card`, `--radius-chrome` | `--r-md` |
| `--radius-sheet`, `--radius-panel` | `--r-lg` |
| `--shadow-card`, `--shadow-raised`, `--shadow-panel` | none (borders only, §5.4) |
| `--shadow-chrome` | `--shadow-float` |
| `--topbar-h` | `--h-topbar` |
| `--tap` | `--h-control` |
| `--stroke-line` (2), `--stroke-strong` (3) | the `.line-*` classes of `tokens.css` (`.line-descent` 2, `.line-path` 3) |
| `--dur-tap` | `--dur-press` |
| `--ease-calm` | `--ease-standard` |
| `--ease-settle` | `--ease-enter` (no overshoot) |
| `--dur-reveal`, `--dur-arrive` | removed (§11.11) |

Print uses one poster style (spec-pages' "Klasik/Bersih" choice is void, §11.22).

### 11.3 Tree marks: conflicts settled and additions (critic 3, 28; lead A1)

§8.2-8.5 and §8.9 are the only tree vocabulary. The spec and engine variants are void: couple = "=" double rule
(not a single 2 px line); divorce = 10 px gap 4 px from the stem toward the ex-spouse with two 45° ticks (not "//"
at 60°); death-ended = plain "=" + chip "hingga 2015", legend "Pernikahan berakhir karena wafat" (no colour, not
"s.d.", not "Ditinggal wafat"); adopted = ring r 5 centred 6 px below the bar, chip 14 px below; raised = dotted
drop + "asuh"; deceased = 1.5 + 1 px rings 2 px apart, no photo on cards, "1940–2015"; pending = 2 px dashes
(6 4), `clock` + "Usulan" on the card ("Menunggu persetujuan" only in the panel and status pills); no line or card
is ever dimmed or faded; "Anda" = 24 px tab above the top edge; claimed = icon in the state slot; compact card
148 x 76; rail numerals 18 px Literata.

Additions (binding):
1. **Co-parents** (lead A1): solid 2 px `--line` bracket, a 12 px stub down from each parent's bottom centre, a
   horizontal join, the children's stem from its middle; no "=" and no chip. Legend "Orang tua bersama, tanpa
   garis pernikahan". Panel "Tidak tercatat menikah" only to Pemilik and Kontributor and only when no spouse edge
   exists in the unredacted data; redacted audiences see no marriage wording for the pair. Engine patch: the
   dotted `unions` rendering becomes this path.
2. **Secondary parents** (birth and adoptive both in the tree): nothing on the canvas; the engine keeps computing
   `Family.secondary` and `extraParents`, the renderer draws neither; Leluhur omits them; the panel says "Anak
   kandung dari Tono dan Sari" / "Diasuh oleh Bu Dewi".
3. **Reference card** (pedigree collapse, far cross child): full card size, two lines, as §12.1 (the 184 x 40
   one-line card is void: its words never fit). A couple: "{a} & {b}". It is a node: tapping it selects that person and
   centres their real card (400 ms, `--dur-camera`; §12.12). Never dotted. Legend "Sudah tampil di tempat lain".
4. **Unknown other parent:** no stub, no dashed circle on the canvas in Garis keturunan, Semua or Keturunan.
   Members see "Ibu belum diisi" / "Ayah belum diisi" in the panel; Leluhur keeps the dashed placeholder cards.
5. **Placeholder person:** §11.25.
6. **Nothing tappable on the drawing except nodes and the fold pill:** a hidden in-law family is named in the
   panel ("Keluarga Nadia: 6 orang tidak ditampilkan" + text link "Lihat keluarga Nadia"); collapse = the fold
   pill's own toggle for the selected person's families, the panel action "Ciutkan anak" and key `F`; no chevron.
7. **Data gates by commit** (critic 28): divorce mark after K2 (`end_reason` fix); "asuh" after K4 (`nonbio_kind`);
   "kembar" after K14 + K15 (`twin_group` and `/family/` twins, the engine's `twin` field); placeholder cue after
   K17 (`is_placeholder`). A gated legend row is hidden until its gate ships.
8. Acceptance: no rendered tree path uses any stroke colour other than `--line`, `--path`, `--pending-edge` or
   `--border-control`; no couple path uses anything but `--line` or `--path`.

### 11.4 Spouse order and union routing (critic 2, 29; lead A6)

- Order (engine rule M): the hub in the middle, spouses in marriage order left to right, the first ⌈k/2⌉ to the
  hub's left; a spouse's own other spouses on that spouse's outer side. Two spouses read "Nadia (ke-1) | Ahmad |
  Rina (ke-2)"; three read "Aminah (ke-1) Fatma (ke-2) | Hasan | Salmah (ke-3)". A single couple keeps husband
  left, wife right.
- Order key: start date (precision-aware), then the eldest child's birth date, then relationship id; co-parent
  and single unions after marriages with the same key; redacted audiences: the server's `marriage_rank` first
  (§11.13). No marriage-order field exists.
- A spouse who has other partners of their own stands at the outer end of their side, with those partners beyond
  them, even where marriage order alone would put them nearer the hub; the remaining spouses keep marriage order
  (e.g. "Salim | Khadijah | Aminah | Umar | Fatimah | Zainab"). Reason: a previous husband must never stand between
  co-wives. (lead A8, engine fix 2 question 1)
- An ended marriage with no start date and no children is ordered before every marriage that has not ended; several
  such marriages among themselves by end date, then relationship id. Reason: a marriage that has ended almost always
  came first; numbering it "ke-2" after the current wife misinforms. (lead A9, engine question 2)
- A couple married twice (rujuk) is one union with one number, taken from their first wedding; its chip reads
  "ke-1 · rujuk 2010" and the panel lists both weddings. Two stored spouse rows for one pair are merged into that
  one union (the latest row decides whether it has ended). (lead A10, engine question 3)
- Side-by-side unions: "=" at card mid-height across the couple gap; the stem from the gap's middle.
- Non-adjacent unions: the engine's bracket **under** the card row (`M x1 top V y H x2 V top`), drawn as the "="
  double rule (5 px `--line` with a 2 px `--bg` casing over it, which works on any path), never gold. The spouse
  with fewer marriages carries the stem: the bracket starts at that spouse's bottom centre and the stem continues
  straight down from it; the hub's spur sits 30 % of a card width from the hub's centre. Bracket lanes: the first
  12 px under the cards, each further lane `unionLaneStep` (8) lower, shorter brackets nearer the cards; bars start
  36 px below the last bracket. The order chip "ke-n" sits on that union's stem, its top 4 px below the bracket.
- Ended by death: plain "=" + "hingga 2015", never a faded colour.
- "ke-n" chips show only when a partner has 2 or more marriages visible to the audience; for redacted audiences n is
  renumbered over the visible marriages in `marriage_rank` order.
- Void: spec-structures L4, L6, L8, V5, V7; spec-share shape v2's alternating founder order; DECISIONS' earlier
  above-the-row lane.
- Acceptance: harness scenarios 04 and 02b report 0 couple-line-behind-cards and 0 stem-from-nonparent; the
  colour test of §11.3 item 8.

### 11.5 The path ("Jalur") (lead A4)

- Defined once: the line of kinship between the centred person (view root) and the selected person, drawn 3 px
  `--path` over its descent and couple segments (a couple rule on the path keeps its "=" form and turns `--path`).
- When the selected person is the centred person, or nobody is centred, the path is the selected person's ancestor
  line up to the topmost drawn ancestor. With nobody selected there is no path.
- The panel's first line (relation to the centred person, §9.2) states the same relation the path draws; the
  landing sentence (§11.14) and the share "Anda" kinship state it too, with "Anda" as the centred person.
- Legend "Jalur orang terpilih". Selection changes the path stroke colour `--line` → `--path` in 160 ms (§7.4).

### 11.6 Zoom and the opening frame (critic 4)

- §8.6 binds on every tree surface: workspace, share tree, landing hero, print preview. Two levels only (Baca,
  Ikhtisar). Every "LOD full/name/chip/dot" in the specs means Baca (full) or Ikhtisar (bar).
- Opening frame everywhere: k = 1, the start person's card centred horizontally with its centre at 40 % of the
  safe viewport's height (between the top chrome and the sheet's peek top or the canvas bottom).
- "Lihat semua" is the only fit; when the fit k is under 0.2 it stops at 0.2 and shows the toast "Pohon terlalu
  besar untuk ditampilkan sekaligus. Gunakan Cari untuk pindah ke seseorang."
- Kept from spec-editor §3.5: lines keep a constant screen width; node hit targets never shrink below 48 screen px
  (raised from 44).

### 11.7 Engine geometry API (critic 13; lead A7)

- `computeTreeLayout(people, relationships, { geometry })` and `computePedigreeLayout(people, relationships,
  focusId, { geometry })`, with `GEOMETRY_FULL = {nodeW 184, nodeH 76, coupleGap 40, blockGap 34, familyGap 64,
  rowGap 80, laneGap 14, barClearance 24, pad 48, unionLaneStep 8}` and `GEOMETRY_COMPACT = {148, 76, 32, 20, 40,
  72, laneGap 14, barClearance 24, pad 48, unionLaneStep 8}` (§8.1). Every literal (198, 64, 72, 14, ...) is
  derived from the preset.
- `TreeView` picks the preset from `lib/breakpoints.ts`: compact below 760, on the share tree on phones and in the
  landing hero; full otherwise; it re-lays out on a breakpoint change.
- The canvas boards (round 3) draw with these exact numbers.
- Tests run every fixture under both presets. spec-structures L1's numbers are void. The same commit updates
  CLAUDE.md "Frontend notes" ("34px apart; 64px between families" becomes per preset: 34/64 full, 20/40 compact).

### 11.8 Breakpoints, widths and sizes everywhere (critic 10, 36)

- Breakpoints 760 and 1024 only (`lib/breakpoints.ts` exports `TABLET = 760`, `DESKTOP = 1024`); widths
  `--w-read` 680, `--w-content` 1120, `--w-wide` 1360; page padding 20 / 32 / 48; buttons 40 (dense, fine pointer
  only) / 48 / 56; focus 3 px, offset 2; checkbox 24 visual; tab underline 3 px; dialogs become sheets below 760.
- Every header (app, public, focused, landing, share) is 64 from 1024 and 56 below; landing `scroll-margin-top` is
  80 from 1024 and 72 below. The landing phone dock shows below 760. The share tablet layout uses the 400 px right
  drawer.
- Generation rail 36 px below 1024, 64 px from 1024 (`--rail-w`).
- spec-pages §0.2 classes map: `.page-narrow` → `--w-read`, `.page-content` → `--w-content`, `.page-wide` →
  `--w-wide`.

### 11.9 Workspace chrome and entry points (critic 5, 21)

§9.2 and components 11, 14, 22-24 bind (top bar 64/56 with the filled "Tambah orang"; panel docked 400, tablet
drawer 400, no `wide` breakpoint, no minimap; detents peek 200 / half 50 % / full 92 % for workspace and share;
one 48 px notice row). spec-editor §2.2 elements that §9.2 does not name (save status, plan meter chip, "Akan
datang") keep spec-editor's placement, with 48 px targets and the component 32 thresholds (90 % "Hampir penuh",
100 % "Penuh"). Entry points:
- "Tambah orang" → RelativeComposer for the selected person, relation chooser first; nobody selected → PersonPicker
  "Tambah keluarga untuk siapa?" then the composer. "Tambah orang tanpa hubungan" only in `⋯`.
- Desktop canvas add entry = the context bar "Tambah untuk Ahmad:" only. Phone = the sheet footer "Tambah keluarga
  untuk Ahmad". Empty panel group (members): "Belum ada" + text link "Tambah".
- "Usulan" (count badge) → Kotak masuk popover (phone: sheet) → footer link "Lihat semua usulan" →
  `/trees/{id}/usulan`. "Anggota" in `⋯` → `/trees/{id}/anggota`. "Undang" outline only from 1024; below, in `⋯`.
- Notice row copy in the G8 style ("1 usulan menunggu persetujuan Anda · Kirana, anak Citra, diusulkan oleh Budi"
  + outline "Tinjau"), priorities from spec-editor §2.6.
- Controls copy: "Lihat semua", "Ke Anda", zoom `minus` / readout / `plus`.

### 11.10 Components added and component details (critic 26, 30)

- §9 is the primitive list; composites add no new colours, sizes, radii, shadows or motion. Added: RadioCard,
  ConfirmDialog, Lightbox (§9 rows 33-35).
- Destructive confirm: outline `danger`, never a filled red (`danger-primary` void).
- Toast: 6 s; 8 s with "Urungkan"; errors stay until closed.
- Plan meter: from 90 % `--pending` + `clock` + "Hampir penuh"; at 100 % `lock` + "Penuh"; never red; colour only.
- Dialog enter: opacity + translateY 8 only.
- Gender input everywhere (composer, edit view, join "Nama saya belum ada", onboarding): two shape buttons
  "Laki-laki" (square) and "Perempuan" (circle) plus the text option "Belum tahu" (§3.6).

### 11.11 Motion additions and token mapping (critic 6)

- Connectors during a relayout: §7.4 row (crossfade; translated families move as one `<g>` with the FLIP).
- Spec motion names: `--dur-tap` → `--dur-press`; `--ease-calm` → `--ease-standard`; `--ease-settle` →
  `--ease-enter` (no overshoot); `--dur-reveal` and `--dur-arrive` removed (no arrive ring; first reveals are built
  from `--dur-enter` and `--stagger-row`, ≤ 600 ms).
- Save status: the `check` icon swaps by opacity over `--dur-state` (160); no stroke drawing.
- Share arrival: one first reveal, of the share **tree** after the cover leaves, keyed `sessionStorage
  silsilah_reveal_/share/{token}`; the cover is static.
- Plan meter: colour only, no fill animation. Skeleton: the `tokens.css` opacity pulse (`@keyframes skel`) only.
- Void everywhere: `stroke-dashoffset` drawing, `d` tweening in rAF, hover dimming (.32, .35, .55), scale .92
  enters, scale on dialog enter (press scale 0.98 stays), 40 ms or 12 ms staggers, 1,600 ms sequences, "Putar ulang".

### 11.12 Share cover and share chrome (critic 7, 34, 36)

§9.1 binds for the look, spec-share for the logic. In short: cover per §9.1 with "Saya yang mana?" as a text
button under "Lihat pohon keluarga"; founders with 2+ spouses "H. Abdullah = Siti Aminah · Fatimah · Khadijah"
(more than 4: "+{n} lainnya"; 3+ spouses: no years lines); chip row "Pohon · Daftar" + "Saya yang mana?" / "Ke
Anda" + "Keterangan"; the four views in `⋯`; no theme item; only the zoom bar floats (bottom-right, 12 px above the
peek top); living cards "Masih hidup" or the relation word ("Sepupu Anda"); hover = edge `--ink-soft` only;
"Daftar" kept, adopted row "anak angkat" (members only) with a solid rule; tablet 400 px drawer; no minimap;
`FamilyOutline` and shape v2 cut; OG image per §9.1; per-person card "Mengenang" in P2.

### 11.13 Relationship privacy and ranks (critic 8; lead A1, A2)

Default of owner decision §10 #3 (the earlier default and "show to everyone" are its alternatives):
- **One rule for both redacted audiences** (Pembaca and public share links; the support view in a support session
  is Pembaca-level). spec-kinship §4.2 applies with its **Public** column to both: R1 (spouse dates of a living
  partner nulled), R2 (an ended marriage between two living people is **omitted**; their children hang from them
  as co-parents, §8.3), R3 (`end_reason` nulled on other spouse edges touching a living person), R4 (a living child
  keeps only the primary parent set, `is_biological`, `nonbio_kind`, dates and precisions nulled), R5 (non-living
  child unchanged); R6 for the Pembaca's own person (their own parent and spouse edges unredacted).
- What redacted audiences see: no divorce mark, no "cerai", no "angkat"/"asuh"; any kept ended marriage as a plain
  "="; a death-ended marriage with "hingga {tahun}", where the year is the deceased partner's `death_date` year
  (public for the deceased), never the redacted edge's end date.
- **Ranks before redaction:** `/graph/`, `/api/share/{token}/` and the support view add ranks computed on the
  **unredacted** data: `marriage_rank: {person_id: n}` on each spouse edge, and `sibling_rank` (1-based, per primary
  parent set) on each person. When R2 omits a marriage, the payload keeps a `coparents` entry `{person_a, person_b,
  marriage_rank}` with no dates, no reason and no wording, so the engine orders that union in its place. The engine
  takes the ranks through `options` and uses them before dates.
- Order chips for redacted audiences count visible marriages only (§11.4).
- Kinship words for redacted audiences are computed on the redacted graph (no "mantan" for an omitted marriage).
- Panel wording: members see "Tidak tercatat menikah" for co-parents only when no spouse edge exists in the
  unredacted data; redacted audiences see no marriage wording for that pair (lead A1).
- Test (replaces the critic's draft): the Demo Family share payload, with every living date nulled, orders Budi
  before Citra (sibling_rank), places Nadia left of Ahmad and Rina right (`coparents` rank 1, marriage rank 2), draws
  Ahmad–Nadia as co-parents with no chip, and shows no order chip on Ahmad–Rina.
- **Privacy copy, one set:** cover lock line "Tanggal lahir, foto, dan kontak kerabat yang masih hidup tidak
  ditampilkan." + text button "Selengkapnya"; sheet lock note "Masih hidup. Tanggal lahir, foto, dan catatannya
  hanya terlihat oleh Pemilik dan Kontributor pohon ini."; the privacy sheet is spec-share §1.11's heading and
  bullets unchanged. "Anggota keluarga" wording for who sees details is void.
- Void: spec-share §1.11's last bullet, spec-editor §13.3 #1, spec-kinship §4.2's Viewer column for R2 and R3.

### 11.14 Landing hero (critic 11; lead A5)

- H1: "Buku silsilah keluarga Anda, kini bisa dibuka dari WhatsApp." roman, `--ink` (EN "Your family's silsilah
  book, now opened from WhatsApp."); the owner may swap to the §10 #7 alternative. No italic phrase.
- The tree is "Contoh · Keluarga Besar Rahman" from the seed: compact cards (GEOMETRY_COMPACT), full stored names
  in a 2-line clamp ("H. Bapak Rahman", "Hj. Ibu Siti"); real engine order, so Dewi (Ahmad's younger sister) stands
  right of Ahmad. It is the engine's output rendered as static SVG/HTML on the server, with one small client
  island for tap selection. No "Anda" tab on the landing (that tab is share-only).
- Final state (also no-JS, crawlers, reduced motion): Citra is the centred person (`locate-fixed` in her state
  slot), Dewi is the selected person (3 px selected edge + tint), the path runs Citra – Ahmad – the founders'
  couple rule – Dewi in `--path` (§11.5). Under the tree, line 1 "Ketuk siapa saja. Dewi adalah bibi Citra, adik
  perempuan ayahnya." line 2 "Biasa dipanggil: Tante, Bibi". Both lines are generated at build time from the
  kinship engine on the fixture, so a wrong order or term fails the build.
- Tapping another person makes them the selected person; the path and the sentence change (sentence by opacity
  160 ms; Citra stays centred).
- Animation: §7.4 "First reveal" on four rows (≤ 600 ms), once per session (`silsilah_reveal_/`); the selection and
  path colours are part of the final state, not animated; no "Putar ulang".
- spec-landing F8's "display italic" line is void.

### 11.15 Kinship rule set (critic 12)

Kinship v2 follows spec-kinship §3.4: a direct spouse edge wins over blood (a man married to his cousin reads
"istri", with "· juga sepupu"); blood walks use biological and adoptive parent edges only; raised (asuh) relations
get their own `asuh` type ("bibi, juga ibu asuh"); any second relation shows as "· juga {label}", at most two
(spec-structures K36). `people/kinship/cases.json` is the single golden file for Python and TS; `kin-path.ts` reads
it in its tests. spec-share §1.8.2 steps 2-3 are void.

### 11.16 Roles and words (critic 14, 23, 33)

- Roles in every Indonesian string, landing included: "Pemilik", "Kontributor", "Pembaca" ("disembunyikan dari
  Pembaca dan tautan publik", "Pemilik, Kontributor atau Pembaca"). EN "Owner", "Editor", "Viewer". The reviewer in
  sentences is "admin". spec-pages' `register.test.ts` pattern also fails on "penonton" and on the bare word
  "editor" in ID strings.
- "Tema" is the theme row (account menu only, signed-in app), options "Ikuti perangkat · Terang · Gelap".
  "Tampilan" means the tree view everywhere ("Tampilan: Garis keturunan"). Share has no theme control.
- Copy sets: legend labels are §8.9's only; search placeholder "Cari nama…" (workspace, share desktop), inside the
  share phone search sheet "Ketik nama kerabat…"; a ghost card says "Usulan", the panel and status pills say
  "Menunggu persetujuan"; call terms always "Biasa dipanggil: Tante, Bibi" (comma, never a slash).

### 11.17 Formats (critic 15)

One module `frontend/lib/format.ts` (spec-pages' `dates.ts` content moved in, fixed month tables, no
`toLocale*`). Card strings: §4.7 (unchanged). Panel strings, final: living "Lahir 2 November 1965 · 61 tahun";
deceased both exact "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75"; deceased years only "1940–2015 · usia
75"; approximate "Lahir sekitar 1943 · Wafat 2020" (no age); deceased with no year at all: card "wafat, tahun
belum diisi". A compact range never has spaces; "±" is followed by one space. "l. 1965", "w. 2015", "1928 - 2005",
"1940 – 2015" and "±1920–1998" are void.

### 11.18 "Alm." and names as stored (critic 16)

- No automatic "Alm."/"Almh." anywhere: cards, panel, legend, toasts, search results, screen readers. The
  screen-reader name of a deceased person is "{name}, sudah wafat, {1940–2015}" (no years: "{name}, sudah wafat").
- `{name}` is the stored name everywhere, titles kept; cards clamp to 2 lines; no short names ("Ahmad R.").
- spec-editor §4.5 AC reads: "Saving with no date stores `death_date = null`; the card shows the double frame and
  'wafat, tahun belum diisi'."
- The composer may still parse a typed "Alm."/"Almh." prefix into `is_living = false` (spec-editor §4.2 item 3); it
  removes the prefix from the stored name only when the user confirms the chip "Hapus 'Alm.' dari nama".
- Landing and every sketch show the stored names ("H. Bapak Rahman", "Hj. Ibu Siti"), never "[Rahman]".

### 11.19 No uppercase, no tracking (critic 17)

All labels are sentence case, `--t-label` 14/600, `--muted` (on deep: `--on-deep-soft`), no letter-spacing:
"Pohon keluarga", "Berawal dari", "Generasi I · 1940-an · 2 orang", "Satu cabang pohon keluarga", "Mengenang", staff
tag "Staf", staff groups "Uang", "Konten", "Sistem". The `PageHeader` overline is `--t-label` (never 12 or 13 px).
`ui-rules.test.mjs` fails on any `text-transform: uppercase` and on `letter-spacing` above 0.02em outside `.code`.

### 11.20 Brass replacements (critic 18)

| Was (brass, gold or italic) | Now |
|---|---|
| Paguyuban, Keluarga, Warisan plan chips | neutral tag (component 8, `--surface-2` fill, the `.tag` style) |
| "Paket Anda" tag | status pill `success` with `check` |
| relation-to-me chip | `--accent-tint` fill, `--link` text, `user` icon 16 |
| "Hubungan dengan Anda" block (brass edge) | card with 1 px `--border` |
| the next Peringatan tile | 1.5 px `--border-control` + `clock` + "Berikutnya" |
| "You" line on `/trees` | `--ink-soft` text, no accent colour (lead completion) |
| landing final band second clause (italic brass) | roman, `--on-deep` |
| nicknames (italic) | in quotes, roman |
| landing OG "one node ringed in `--brass`" | dropped: no ringed node; the card follows the §9.1 OG rules (flat `--deep`, sentence case, Literata digits) |
| couple lines "gold-family", gold brackets, faded gold | `--line` only (engine patch `.link-couple`, `.link-mno` included) |

### 11.21 Digits in OG images and emails (critic 22)

- OG images (Satori) set every digit run in Literata: bundle `literata-600-latin.ttf` and pass it first for
  numeric spans; the facts line and all years are Literata 600.
- Emails use `Georgia, serif` for any line containing digits and the system sans otherwise; no web fonts.
- Acceptance: render both seeded share OG cards and assert that no slashed zero appears, by comparing the "0" glyph
  crop with Literata's "0".

### 11.22 Print and email visual language (critic 32)

- **Print:** one poster style. The tree language of §8 on white paper: `.poster-sheet` (always light,
  `color-scheme: light`, `data-theme="light"`) with `--paper #FFFFFF`, `--paper-ink #14201A`, `--paper-ink-muted
  #535E56`, `--paper-line #56635A` (tokens.css; measured 16.78 / 6.77 / 6.31 on paper). The "=" couple rule, double
  frame, chips and rail print as on screen; geometry `GEOMETRY_FULL`. The offer line is "Untuk hari raya dan setiap
  reuni" (§10 #21).
- **Emails:** one plain template: the wordmark as an image (PNG of the mark + "Jejak Silsilah"), body 16 px system
  sans, one `#175A3E` button with white text, no images of people, digits per §11.21.

### 11.23 Legal routes (critic 25)

Routes `/privasi`, `/ketentuan`, `/pengembalian-dana`, `/kontak` and `/en/privacy`, `/en/terms`, `/en/refunds`,
`/en/contact`. spec-pages §1.14 adds the refund page with `{{OWNER_REFUND_POLICY}}`. Gating: placeholders are
visible in staging; the production build fails on any remaining `{{OWNER_`; a footer link shows only in builds
where its page passes that check. All eight are indexable, always light, and listed in `app/sitemap.ts`.

### 11.24 Landing navigation (critic 24)

spec-landing's ids and labels bind: `how`, `family`, `privacy`, `pricing`, `faq`; nav "Cara kerja · Bersama
keluarga · Privasi · Harga · Tanya jawab · Blog". spec-pages' `public` header links to `/#how`, `/#pricing`, `/#faq`
with these labels (no "Fitur"). `SiteHeader` `public` is a server component whose menu is the landing's Popover-API
sheet (works without JS); the only client island is the auth-aware button pair. Acceptance: the landing JS budget
test (spec-landing F7) passes with the shared header.

### 11.25 Placeholder person (critic 3e, 27)

A stored `Person.is_placeholder` record is a normal node: solid edge, surface fill, the name in `--ink` as stored
("Ayah Rizal"), the years line replaced by `circle-help` 16 + "Belum diketahui" in `--muted`; legend "Belum
diketahui siapa". Never dashed (dashed stays "not real yet"). It counts as a person toward plan limits (no change
to `billing.entitlements`, §10 #11). Ships in phase 8, after commit K17. spec-kinship §2.4 "dashed" is void.

### 11.26 CLAUDE.md change commits (critic 31)

One docs commit at the end of phase 2 and one at the end of phase 8 update CLAUDE.md:
- Stack: the custom renderer, not `family-chart`.
- Frontend notes: geometry presets (34/64 full, 20/40 compact), Baca/Ikhtisar, fold-safety additions (recently
  edited people never auto-fold; `keepOpen`), `/graph/` + ETag instead of "Tree view should lazy-load", `/family/`
  for the panel, spouse order rule M and brackets.
- Key business logic: the kinship rule set, privacy audiences and ranks (§11.13), and BE-5 self-revert as an
  explicit exception to `can_review` (only with the commit that ships BE-5, §11.27).
- New-field checklist: + `DATA_FIELDS`, + `FIELD_LABELS`.
- A new section "UI, design and motion (every agent)" pointing to DESIGN.md.
spec-landing's "500+" claim is allowed only once K6 and the 600-person acceptance of §8.6 pass.

### 11.27 Product-rule changes held back (critic 35)

- Gratis relatives (Pembaca) proposing new people (spec-landing §9 Q3): **no**, out of this plan; `classify` keeps
  raising 403 for structural ops from Pembaca. A later "yes" is a separate backend change with its own CLAUDE.md line.
- BE-5 (an author reverts their own applied change for 15 minutes) ships only with the CLAUDE.md "Review rights"
  edit in the same commit.

### 11.28 Storage keys (critic 37)

Prefix `silsilah_` only: `silsilah_theme`, `silsilah_last_trees` (was `jejak:lastTrees`), `silsilah_reveal_/`
(landing hero, was `js-hero-v1`), `silsilah_reveal_/share/{token}` (share tree reveal, `sessionStorage`). The
existing cookie `silsilah_seen` is kept for "cover dismissed" only.

### 11.29 Catalog facts (critic 38)

"Untuk 1.000 keluarga pertama" and "Patungan mulai Rp 10.000" are interpolated from `lib/catalog.json`
(`warisan_cap`, `min_contribution`), never typed, like the prices (spec-landing F4). Today's values: 1000 and
10_000 (`billing/plans.py`).

### 11.30 Seed titles (critic 39; lead A3)

The plan seeds the fictional titles: `seed_demo` stores the founders as "H. Bapak Rahman" and "Hj. Ibu Siti". Canvas
boards, examples and screenshots use these titled names; every other seeded name stays as the seed has it
(Ahmad, Nadia, Rina, Budi, Citra, Eka, "Dewi Rahman", ...). The §4.8 title fixtures stay in the layout tests.

### 11.31 Build order (critic 19)

Each phase is one PR series with screenshots at 390 x 844 and 1440 x 900 and tests green.
0. **Foundations:** `tokens.css` and the alias lint (§11.2); fonts and Angka (§4.2-4.3); `lib/breakpoints.ts`,
   `lib/format.ts`, `lib/motion.ts`; primitives (§9 rows 1-19); Indonesian default and the "Anda"/role register
   (spec-pages §0.6, §0.9; §11.16); `humanizeError` and the client-side error codes; `palette.test.mjs` and
   `ui-rules.test.mjs`.
1. **Backend data safety:** K0-K2, K5 (with the ranks of §11.13), K6 `/graph/`, K1 error codes, K7-K13.
2. **Tree:** engine v2 + geometry presets (§11.7) + the §8 renderer (nodes, lines, chips, rail, legend,
   Baca/Ikhtisar) + camera (spec-editor §3 minus its voided parts) + relayout motion (§7.4). CLAUDE.md docs commit.
3. **Workspace:** top bar, notice row, panel, phone sheet, context bar and sheet footer (§9.2), Kotak masuk;
   search (palette actions are P2).
4. **Editor flows:** RelativeComposer and spec-editor §4-§7 (with K3/K4 when a flow needs precision or kind).
5. **Share, join, login:** spec-share with §9.1, §11.12 and §11.13.
6. **Landing, SEO, OG images, legal routes:** spec-landing with §11.14, §11.21, §11.23, §11.24.
7. **App pages P0/P1:** spec-pages §3 steps 1 and 3; the person page's Keluarga tab waits for K15.
8. **Data-gated cues:** K14-K19, then "asuh", "kembar" and the placeholder person cues (§11.3 item 7, §11.25).
   CLAUDE.md docs commit.
9. **P2 pages** (blog, staff, reunions), CLAUDE.md and DESIGN.md (§11.26).

Scope cuts that make it phaseable: no minimap; no `FamilyOutline` and no backend shape v2; no "Putar ulang"; the
per-person OG card is P2; command-palette *actions* are P2 (search stays in phase 3).

---

## 12. Rulings on round 3: the canvas reviews (binding)

Lead rulings on what the board builders, reviewers, the engine fix round 3 and the tree kit reported. Where these
differ from an earlier section, these win; the earlier lines are amended to point here.

### 12.1 Reference card (replaces the 184 x 40 one-line card)

Measured: a 184 x 40 card leaves 140 px for text, and even "Ahmad Rahman · sudah tampil" needs 198 px at 14/600, so
the words that give the card its meaning were always cut. A reference card is now a **full-size card**:
- Size: `nodeW x nodeH` (184 x 76 FULL, 148 x 76 COMPACT). The engine gives reference cards the normal node size;
  rows, drops and hit boxes are those of any card (no 48 px wrapper needed).
- Frame: 1.5 px solid `--border-control`, fill `--bg` (the canvas colour, so it reads as an outline beside real
  cards), radius 10. No gender glyph, no double frame, no state slot, never dashed or dotted.
- Line 1: the stored name, or "{a} & {b}" for a Leluhur couple, 16/700 `--ink-soft`, 2-line clamp.
- Line 2: `arrow-up-right` 16 + "sudah tampil" 14/500 `--muted`.
- `aria-label`: "{nama}, sudah tampil di tempat lain. Ketuk untuk menuju."; `title` the full name(s). A tap selects
  that person and centres their real card (400 ms, `--dur-camera`); the reference card itself is never selected
  (§12.12).
- Contrast: edge 3.89 light / 4.98 dark on `--bg`; name 9.12 / 11.55; "sudah tampil" 5.91 / 7.58.

### 12.2 The years line always fits (amends §4.7 and §4.8)

A card's years line is one line, measured with the real font (renderer: canvas `measureText` with the loaded face,
cached per string and preset; the canvas kit uses `docs/redesign/reference/kit/textmetrics.json`). Text column: FULL 128 px, COMPACT 96 px,
less 20 px when the state slot shows an icon. Build the full form; while it does not fit, apply in this order:
1. A moved academic suffix goes back to the end of the name, where the 2-line clamp may end it in "…" (§12.12:
   compact Dewi reads "Dewi" / "Rahman,…" over "lahir 1968").
2. A relation word drops " Anda": "Keponakan Anda" becomes "Keponakan" (panel, sheet and share sheet keep the
   full "Keponakan Anda").
3. "wafat, tahun belum diisi" becomes "wafat" (the double frame already says it; the panel keeps "Sudah wafat ·
   tahun belum diisi").
4. "tahun belum diisi" becomes "belum diisi".
5. Otherwise the text ends in "…"; the full text stays in `title` and `aria-label`.

### 12.3 The "Anda" tab never covers a line

FULL: `user` 16 + "Anda" (unchanged; the tab ends 12 px left of the drop that enters the card's top centre).
COMPACT: the word only, no icon, so the tab ends about 14 px left of the drop. No tab, chip or badge may cover a
connector.

### 12.4 Line crossings read as crossings

Where lines of two different families cross, the family drawn later carries a 2 px casing in the canvas colour on
each side of its strokes, so a crossing never reads as a junction. Lines of one family join without casing.
Families are drawn in engine order. The n09 case keeps the §11.3 a co-parent geometry; its one spur crossing is
drawn this way. The selected path stays whole at a crossing (§12.12).

### 12.5 Text at k 0.9 to 1

The 14 px floor binds at k = 1, where every tree opens. Between k 0.9 and 1 (still Baca, the reader zoomed out)
names stay at least 14.4 px, and years lines and chips may render down to 12.6 px. A board that draws a tree at
k 0.9 says so in its caption. dc-lite's small-text warning on such a tree is expected.

### 12.6 Engine items left open by fix round 3

- **Ended, undated marriages with children:** the order key is the eldest child's birth or the end date, whichever
  is earlier (A9 still moves the childless ones first).
- **n01** (three spouses who each have earlier partners, in one block) and **A8 with two such spouses on one side**
  (the second moves to the other side's end if free, else stays): known limits, documented in `ENGINE.md`, no
  special case.
- A rank given as one number per relationship applies to both partners; send the per-person form when a spouse
  has other marriages.

### 12.7 Interaction and component consistency

- **Disabled controls** never carry a k- hover class, and every hover rule in the helmet is scoped
  `:not(:disabled):not([aria-disabled="true"])`. In the app, hover and pressed styles never apply to disabled
  controls. A disabled control that shows a reason uses `aria-disabled="true"` and keeps its k- class and focus
  ring (§12.12).
- **Placeholders:** `::placeholder` is `--placeholder` (`#5E685F` light, `#97A399` Teduh), opacity 1.
- **Context bar:** a disabled action shows its reason as a visible second line inside the button ("Orang tua" over
  "Ayah dan ibu sudah ada"), never only in a tooltip.
- **Scrim** behind dialogs, sheets and drawers: `--scrim` = `rgb(20 32 26 / 0.4)` light, `rgb(0 0 0 / 0.6)` Teduh,
  no blur (z overlay 50). Lightbox keeps its own full backdrop (§9 row 35).
- **Toast** without an action: 16 px padding on both sides.
- **Zoom bar** inner buttons: radius 6 (on the scale).
- **RadioCard:** the hidden full-card input has `font-size: 16px`; the text line may be empty.
- **Tree card (Pohon saya) title:** Literata 600 22/28, two lines reserved on desktop.
- **Phone h1** is 28/34 on every page (§4.5); other phone h1 sizes in BOARDS are void.
- **Empty states:** a page or tab state is centred (StateScreen, motif allowed once); a section's state inside a
  card or a reading column is left-aligned. The person page's Catatan and Lini masa states are left-aligned
  everywhere.
- **Error states:** page level is StateScreen; section level is a 48 px tinted icon square, an h2 20/26 and an
  outline "Coba lagi" inside the section card. Both stay.
- **Public header:** the current section's link carries `aria-current="page"` and reads `--ink` 600 with a 2 px
  `--accent` underline, offset 6.
- **Measured pairs added:** `--ink-soft` on `--info-tint` 8.81 and on `--pending-tint` 9.18; `--link` on
  `--info-tint` 5.83; `--info` on `--info-tint` 6.17.

### 12.8 Composer preview (amends spec-editor §5.2)

At DECISIONS sizes, the FamilyPreview below the fields is not visible at 900 px without scrolling. The **preview
sentence** (spec-editor's "{nama} akan menjadi anak ke-{n} dari {ayah} & {ibu}." family of sentences) therefore sits in the sticky footer, directly above
the buttons, on desktop and phone: 14/20 `--ink-soft`, 2-line clamp, updated as the reader types (no motion).
An approval note joins it after " · " ("· Admin akan meninjau"). The diagram stays below the fields (desktop) or
behind the one-line caption (phone). Before a name is typed, the footer line reads "Tulis nama untuk melihat
pratinjau.".

### 12.9 Copy and fixture corrections

- Gabung "kode kedaluwarsa" uses a third fixture code, "RAHMA-5MX2TC" (Pembaca, label "Arisan Lebaran 2025",
  berlaku sampai 30 Juni 2025). "RAHMA-7K4PQ9" stays valid until 12 Januari 2027.
- Citra's success screen after joining without approval adds "Profil Anda menunggu pemeriksaan admin.": a claim
  always waits for the owner (`proposals.services.classify`).
- Masuk "Kirim ulang" disabled: the reason line reads "Tunggu 42 detik.", not a second "Kirim ulang".
- Merek's maskable safe-zone guide is `#C6D8CB` (`#717A6E` measures about 1.8:1 on `#175A3E`).
- Board sizes that outgrew BOARDS are accepted when under 8000 px (Fondasi 2880 wide; Merek, Composer, Kesalahan
  and the others as built). Half-size documentation thumbnails are allowed when captioned "shown at 50 %" and
  `aria-hidden`.

### 12.10 Controls at the bottom of the workspace canvas (amends §9 rows 22 and 24)

Measured: Keterangan (about 150), the context bar (about 680 with its label) and the zoom bar with "Ke Anda"
(about 410) need about 1,320 px in one row; the canvas beside the 400 px panel is 976 px at 1440 and 560 px at 1024.
- **Desktop, 1280 and wider:** one control row 16 px above the canvas edge: "Keterangan" at the left (16 px from
  the rail), the zoom bar at the right (16 px from the panel) with "Ke Anda" just left of it when it exists. The
  context bar is centred on the canvas (between the rail and the panel) with its bottom 80 px above the canvas edge,
  so it never overlaps that row. Its enter motion is unchanged (240, translateY 8 + opacity).
- **Desktop, 1024 to 1279:** the same places; the zoom bar drops its "100%" readout and the context bar drops its
  label "Tambah untuk Ahmad:" (the panel names the person; each button keeps `aria-label` "Tambah orang tua untuk
  Ahmad" etc.). Everything then fits a 560 px canvas.
- **Phone workspace:** the zoom bar sits bottom-right 12 px above the sheet's peek top, "Ke Anda" just left of it
  when it exists; "Keterangan" sits at the left one row above (12 px gap). Nothing else floats.
- **Share pages** are unchanged: Keterangan stays in the chip row (§11.12), only the zoom bar floats.

### 12.11 Fixture cleanups for the canvas

- The 600-person fixture (`wide600`) is labelled "Keluarga besar (contoh)" in tree switchers; counts show the real
  number ("601 orang"). Its generated first names follow the stored gender ("Putra" for men, "Putri" for women;
  the numbers stay).
- Garis keturunan includes **co-parents**: for every person in the line, their spouses and the other parent of
  each of their children (an unmarried co-parent, or an in-law whose marriage a public view hides as a co-parent
  link, §11.13 R2). Spouses' own parents and siblings stay out. This fixes `lib/lineage.ts` `lineageSet`, which
  follows spouse edges only, so on public share trees an in-law co-parent (Nadia) vanished and her children hung
  from one parent.

### 12.12 Rulings on the round-3 kit questions

Lead rulings on what the round-3 tree, component and verify agents asked. Where these differ from §12.1-§12.7,
these win.

- **A suffix that fits nowhere (amends §12.2 step 1).** When the name with its academic suffix needs more than its
  two lines, the card's normal 2-line clamp ends it in "…" like any long name. Nothing is dropped silently (§4.8:
  titles are never stripped). Measured: on COMPACT, "Dewi Rahman," alone is 106 px against 96, so compact Dewi
  reads "Dewi" / "Rahman,…" over "lahir 1968"; `title`, `aria-label`, the panel, the sheet and the profile show the
  full stored name. FULL cards are unchanged: "S.Pd. · lahir 1968" (104.6 px) fits 128.
- **Tapping a reference card (amends §12.1 and §11.3 item 3).** It does what tapping the real card does. The
  selection, the panel and the highlighted path move to that person, and in the same frame the camera centres the
  real card in one move (400 ms `--dur-camera`; at once under reduced motion). The reference card itself never
  shows the selected state. Renderer: call the normal select handler with the person's id, then `centerOn`.
- **The selected path at a crossing (extends §12.4).** Where a later family's line crosses a line of the selected
  path, the crossing piece of the path is redrawn on top with its own casing (the kit's "path patch"), so the
  selected path stays whole. Childless couples are first in engine order, so a family line that crosses a couple
  line is the one that carries the casing.
- **Chip metrics.** `textmetrics.json` `chip` is re-measured in the DOM with tabular figures, the same way as
  `years`. Collision checks use the new widths.
- **Disabled with a reason (amends §12.7).** A control that is disabled *and shows a reason* uses
  `aria-disabled="true"`, not the `disabled` attribute. It stays focusable and keeps its k- class and its focus
  ring; helmet v2 already removes hover and pressed styles. Its visible reason line is `aria-hidden` and referenced
  by `aria-describedby`, so it is read once. Activating it does nothing. Examples: the context bar's "Orang tua" /
  "Ayah dan ibu sudah ada", Masuk's "Kirim ulang" / "Tunggu 42 detik.", sheet and composer footer reasons. A
  disabled control with no reason uses `disabled` and carries no k- class. `fix-boards.mjs` never strips classes
  from `aria-disabled` elements; it reports a `disabled` control that has a reason line.
- **Hover on links:** the helmet's `a:hover` is scoped `a:not([aria-disabled="true"]):hover` like every other hover
  rule (§12.7); dc-lite's lint accepts that form of the `a` selector.
- **The placeholder rule is a page basic.** `input::placeholder, textarea::placeholder` setting only `color` and
  `opacity` belongs in the helmet beside `body` and `a`, because a pseudo-element cannot be styled inline.
  dc-lite's helmet lint accepts exactly those two selectors with those two properties, so boards carry no
  `W helmet-css` line for them.
- **Accepted as built:**
  - A close-only toast counts as "without an action": 16 px on both sides, close margin -16.
  - §12.8's footer line belongs to the composer (`composerFooter()`, desktop panel and phone sheet). The person
    sheet's 2x2 add footer has no preview line.
  - The share cover title keeps `--t-cover` (40/44 phone, 56/60 at 1024 and up). It is not a page h1, so §12.7's
    28/34 does not apply to it.
  - Centred empty states in Fondasi, Merek and Kit-gallery are component specimens.
  - The composer footer's empty hint "Tulis nama untuk melihat pratinjau." is `--muted` (a hint, like a
    placeholder); the preview sentence itself stays `--ink-soft` (§12.8).
  - The renderer's reference card: border plus padding 9 / 12 (as the kit), content centred, and a 1-line name
    clamp on cards shorter than 76 px (LEGACY 64), so nothing is clipped.
- **Folding follows drawn families (extends CLAUDE.md "in-laws fold with their partner").** Folding a person hides
  every family they head, a co-parent family with no marriage edge included: the renderer's fold walk
  (`hiddenFor` / `closed()` in TreeView) treats a child's drawn partner (`lineage.ts` `drawnParents`, the engine's
  rule P) like a spouse. Today it follows spouse edges only, so on a public link folding Ahmad hides Eka and Fajar
  but leaves Budi and Citra. A child drawn under an in-law and that in-law's own partner (harness gen2-7004) stays
  a documented limit.
- **Bottom controls by width (§12.10).** The 1280 rule is applied in JS (`lib/breakpoints.ts` `WIDE = 1280`), not
  as a third CSS breakpoint. Tablet (760-1023, drawer over a full-width canvas, no context bar) keeps the zoom
  readout: one row, Keterangan at the left, the zoom bar with "Ke Anda" at the right.
- **Scope of the app patch.** `consumer-changes.patch` covers the engine-coupled renderer changes only. The tree
  phase of the plan ports the §12.2 fit cascade (measured with canvas `measureText`), the §12.3 tab, and the §12.4
  casings and path patch from the kit's `tree-draw.mjs`, the reference implementation.

### 12.13 Rulings on the final kit check (binding)

- **A fold belongs to a family (refines §12.12 "Folding follows drawn families").** Folding hides a family's
  children and everything below them. The family's parents stay where they are, joined as before, with the "N anak"
  pill under the pair. The renderer gives the engine a stand-in child for every folded family, as the kit does, so a
  co-parent pair stays joined when its children are folded. Nobody is hidden for having no visible child: the
  "folded away" clause of the final kit check is void. In-laws (spouses and drawn co-parents with no parents in the
  tree) fold with their partner only when a fold above hides that partner. Folding Nadia on a public link therefore
  keeps Nadia beside Ahmad with "2 anak" under the pair; it never moves her card to the top row.
- **No islands in any line.** Garis keturunan walks ancestors only through the parents each child is drawn under
  (the engine's rule P), never through the birth parents of an adopted person. No line a viewer can open, by search
  or a family badge, draws a card unconnected to the rest. Measured on the harness: 0 islands, no default line
  changes, 162 of 7,455 openable lines change.
- **A group of options disabled for one reason** (Kekerabatan's regional call-term chips under "Menunggu pemeriksaan
  penutur asli."): the options use `disabled` and carry no k- class; the group carries the reason (the visible line,
  named in the group's `aria-describedby`). §12.12's aria-disabled rule is for single controls.
- **An unavailable link without a reason** is plain text (no `href`, `--muted`), not a disabled link. With a reason
  it follows §12.12 (`aria-disabled`, focusable, activation prevented).

### 12.14 Rulings on the §12.13 check (binding)

- **Folding hides every descendant.** Folding a family hides all of its descendants, whoever their other parent is.
  An in-law who has another visible partner stays, beside that partner; the children they had with the hidden line
  are the folded family's descendants, so they are hidden, and the fold above holds them (its pill opens them).
  Fixture 04: folding Haji Ismail hides Kamal and Kartini; Khadijah stays beside Salim. A child of the folded
  person's partner by someone else is not a descendant and stays (08: folding Bowo keeps Tika).
- **Keturunan includes co-parents** exactly as Garis keturunan does (§12.11): every descendant's spouses and drawn
  co-parents are in view; their own parents and siblings stay out. On a public link, Nadia stays beside Ahmad.
- **Pending children** (§8.7) are never counted in "N anak" and never hidden by a fold, in the kit and the app.
- **Automatic folding is deterministic and earns its place.** Candidates are taken in the engine's family order,
  with the person id as the last tie-break, never in the order people arrive from the API. A fold that does not make
  the tree narrower is not made (today Rahman on a 390 px phone folds Hana for nothing).
- **Fold pills never collide.** A folded family's stand-in child sits directly under its own parents, so its pill
  is on the family's own stem, 12 px below the pair, the co-parent join or the bracket. Where a pill would overlap
  another pill or cover another family's line, the later family's pill (engine order) moves down its own stem until
  it is clear. The app's tests run the kit's checks (a pill on a line or on a pill is an error).
- **The default line starts from a founder by birth.** When Garis keturunan picks its root, a person with no
  parents in the tree who has children by birth in the line is preferred over a spouse who married in (5 harness
  fixtures pick an in-law today).
- **Known limit, documented:** in Semua, when a folded family's only tie to the rest is a folded child's marriage
  into another branch, the rest of the tree can shift rows (1,021 of 7,543 single folds; the repo behaves the same).
  The anchor camera keeps the tapped person still, so the view does not jump.

### 12.15 Rulings on the §12.14 check (binding; the last tree rulings before the plan)

- **Automatic folds are recomputed when a fold opens.** Automatic folding keeps no folds hidden under another fold:
  when a fold opens, automatic folding runs again on the people that fold had hidden (never on anyone already in view), with the same rules (engine order, only
  folds that make the tree narrower). A tap therefore still opens one generation at a time where the tree is too
  wide, and nothing is folded that gains nothing once it is revealed (today 1,614 kept folds gain nothing).
- **Partners of protected people are never hidden by a fold.** The people fold safety keeps in view (the root
  couple, the centred person's line, recently edited people) keep their partners in view too, with the children they
  have together, even when a fold above would hide that partner as a descendant (harness r15: folding the root's
  wife's parents must not hide her or split the line).
- **A pending child whose other parent is hidden** stays under its visible parent (§8.7: pending children are never
  hidden by a fold).
- **Known limits, documented in ENGINE.md:** a folded family's stand-in child is not always directly under its
  parents (about a quarter of pills; the pill still sits on the family's own stem, so nothing collides), and in Semua
  automatic folding can split the drawing when a hidden descendant's spouse stays with their own parents (378 of 429
  auto-folded Semua views). Garis keturunan, the default view, is not affected by either.

### 12.16 Rulings on the part-1 board update (binding)

- **StateScreen titles are the page's h1:** 32/38 from 760 and 28/34 below (§4.5, §12.7). The 28/36 desktop titles
  in Kesalahan (F1, F4, F5, F7, F8) and Anggota F9 become 32/38, like Profil F7.
- **Tablists always have a name:** the kit's tabs recipe takes a `label` (its `aria-label`); every tablist on every
  board has one.
- **The legend's "Sudah tampil" glyph** takes the fill of the surface it sits on: `--surface` in a popover or card,
  `--bg` on the canvas or page background.
- **A refused or blocked composer shows the refusal in the footer line,** not a preview sentence: when the composer
  shows a refusal or a plan limit, the footer line states it in the alert's words and the primary button is
  aria-disabled with that reason (§12.12). Composer frame 10 then reads the refusal, not "Bud akan menjadi ayah
  kandung Nadia.".
- **Option rows with a reason** (dropdowns, merge lists) name their reason line in `aria-describedby`, inside a
  listbox with a name, as the update did on Composer frames 5 and 10 and Ubah's merge dialog.

### 12.17 Rulings on the finished boards (binding)

- **"Belum terhubung" has one form:** the share sheet shows an unconnected relation as Kekerabatan does (the full block
  with "Ada yang salah?"); Share-phone follows it.
- **Share top bar under 760:** family name, search and `⋯`; the language choice moves into `⋯`, so the name has room
  ("Keluarga Besar Rahman" fits at 390).
- **Legends list only what the viewer can see:** public and Pembaca legends omit "Usulan, menunggu persetujuan" and any
  mark that audience never sees (§11.13). The kit's legend recipe takes the audience.
- **Phone workspace "Ke Anda"** is icon-only (48 x 48, `locate-fixed`, `aria-label` "Ke Anda"), so it fits beside the
  zoom bar at 390 (§12.10).
- **After an add,** if the new card would be hidden (off the canvas, under the panel or the sheet), the camera moves
  once to show it; the selection stays on the person the add was made for (§7.2 rule 7).
- **First frames never cut a card or a chip:** hero and opening frames are framed so every card and chip in view is
  whole, even if the centred person then sits up to 40 px off centre (Landing-phone hero).
- **Every board fits 8000 px each way** (the canvas limit; BRIEF rule 37). Landing (9711 tall) and Gerak (8448) shrink
  without losing content: Landing collapses its FAQ answers (the first open) and tightens section rhythm within the
  space scale; Gerak lays its demos out more densely.
- **The fluid Landing board at 390 keeps the desktop lede;** Landing-phone is the reference for phone copy (the app
  shows spec-landing's shorter lede under 760). A caption on Landing says so.
- **Accepted as built:** Workspace's dense 40 px top bar controls (§5.5), the 2 x 2 pricing grid, Paket's amber full
  meter (never red), the 402 frame's filled button behind the scrim (the one-filled-button rule counts the top
  layer), Struktur tile 20's ten generations, the extra Kekerabatan crop T-K1b.

### 12.18 Rulings on the consistency pass (binding)

- **Landing on the canvas:** the page is 9108 px tall at 1440 after tightening, over the canvas's 8000 limit. The
  Landing board keeps the page as built and shows its first 8000 px; a continuation board, Landing-akhir.dc.html (a
  fluid page board with the last sections: the final band and the footer), shows the rest beside it. No content is
  cut from the page.
- **Masuk's desktop h1 is 32/38** (DECISIONS §4.5 wins over BOARDS §8.4).
- **Share sheet peek:** an unconnected relation shows its one-line form in the 200 px peek ("Belum terhubung" with
  "Ada yang salah?"); the full block appears from the half sheet. A sheet has one "Ada yang salah?", never two.
- **Gabung and Masuk keep "EN" in their phone headers** (focused pages with room for it; §12.17 is about the share bar).
- **Composer frames 9 and 10** keep the refusal in both the alert and the footer line (§12.16: the footer states it
  beside the disabled button).
- **The legend row "Pernikahan berakhir karena wafat"** carries the "hingga 2015" chip beside its glyph everywhere, as
  Keterangan draws it; the kit's legend recipe follows.
- **Pohon-saya's desktop "belum ada pohon" title is 32/38** (§12.16).
- **Paket's 402 frame:** the top bar's "Usulan" carries the count badge that its pending card implies.
- **Accepted:** Paket's stepper without a reason line (its value says why), Blog's 48/52 article titles (display),
  the Profil and Ubah timestamp placements (different components).

### 12.19 No printed products for now (owner, 20 Dec 2026; binding)

Jejak Silsilah does not print or ship. Families download the poster as a PDF and print it themselves; shipped prints may
come later. This overrides every earlier line about ordering prints (§11.22, §11.29, §10 #21, spec-pages §1.8,
spec-landing's print offer, the boards Paket 8-12 and the print row of Landing):

- The four print products (`poster_a2`, `poster_a1`, `poster_a1_framed`, `book`) stay in the catalog with
  `available: false` (`PRINTS_AVAILABLE = False` in `billing/plans.py`). The server already refuses an order for them.
- The poster studio stays whole; "Unduh PDF" is its one filled button. There is no "Pesan cetak", no order dialog and no
  address form. Orders that already exist stay visible, and `/staf/cetak` keeps working for them.
- The landing's print row keeps its place, its eyebrow and its poster, and offers the PDF: no prices, frames, books or
  shipping. No page names a print discount.
- Bringing prints back is its own piece of work: the constant, 07 Task 31, the landing copy, B14 and B15.
