# Silsilah (Jejak Silsilah): tree workspace and editor, UX specification

> Binding order: DECISIONS.md (including §11) wins over this file. Headings marked [VOID → DECISIONS §x] are replaced.

Round 2 (decide), role: editor and workspace UX lead. Status: binding for the plan writer, except where a
value is a placeholder token (`--accent-fill`, `--dur-move`, ...). Those values come from `docs/redesign/DECISIONS.md`.
Ground truth: `docs/redesign/audit/editor.md` (bugs B1-B47), `docs/redesign/audit/capture-app.md` (visual bugs V1-V36, measured
motion), `docs/redesign/audit/tree.md` (renderer, camera), `docs/redesign/audit/model.md` (write paths, S1-S6, V1-V5, D1-D9),
`docs/redesign/audit/playbook.md` (sibling patterns). Code paths are relative to the repo root.

How to read this file:
- Every flow has: entry points, desktop steps, phone steps, exact Indonesian copy, defaults, validation,
  role effects, undo, success feedback, motion tokens, acceptance criteria (checkable, prefixed **AC**).
- Copy in "double quotes" is final Indonesian UI text. `{name}` = the person's display name (`fullName`
  without titles on cards, with titles in panel headings). The register is **"Anda"** everywhere (B35).
- "Owner" below means anyone with `Tree.can_review` (owner, or backup admin after 60 days away).
- Write modes from `tree.my_write_mode`: `direct` (owner, editor with approval off), `trusted`,
  `propose` (editor, approval on), `null` (viewer, or editor over the plan's editor limit).
- Backend dependencies are tagged **[BE-n]** and listed in section 13 with the build order.
- Fixture people used in examples are the seeded fictional families (Demo Family: Bapak Rahman, Ibu Siti,
  Ahmad Rahman, Nadia, Rina, Budi, Citra, Eka, Fajar, Hana, Kirana; Uji 1-9 trees).

---

## 1. Principles for a flawless editor

1. **The family you just touched stays where your eyes are.** The camera never jumps after a save; the
   selected person keeps their screen position while the layout re-flows around them, and anything new
   arrives with motion next to the person it belongs to. Reason: the single biggest complaint in the
   audit (B1, capture-app finding 3) is losing your place after every save; trust in an editor comes from
   seeing cause and effect.
2. **Ask about the family, not about the database.** The composer speaks in relations ("anak dari Ahmad &
   Rina", "adik seayah", "istri ke-2, pernikahan pertama berakhir cerai") and builds the edges itself.
   Defaults follow the structure in front of the user and never guess across marriages (no "child of every
   spouse", no orphan siblings, no new child silently numbered eldest). Reason: B3, B4, B5 and the wrong
   "Saran hubungan" corrupt exactly the structures (poligami, cerai, turun ranjang, adopsi) this product
   promises on its landing page.
3. **Every change is visible, honest and reversible.** One toast per applied change with "Urungkan" for
   every role that applied it, a save status that only speaks when it is true, pending proposals drawn as
   ghosts, and errors in calm Indonesian sentences. Reason: B29-B31, B38-B40; families edit other people's
   memories and must be able to take back a slip without asking an admin.
4. **Show limits and permissions before the tap, never after.** If a plan limit, a role or approval mode
   changes what will happen, the control says so up front ("Kirim usulan", lock + "batas Gratis",
   "Hanya bisa menyarankan"). No role ever sees an action the server will refuse. Reason: B11, B30, B42.
5. **Phone first for reading, laptop-grade for building.** Pinch, two-finger pan, a three-snap sheet,
   44-48 px targets, 16 px inputs and the system Back gesture work on a mid-range Android inside the
   WhatsApp in-app browser; the laptop gets keyboard shortcuts, a palette and a docked panel. Neither is a
   shrunken copy of the other. Reason: B21-B27, V11-V15; most relatives arrive from a WhatsApp link.
6. **One layer at a time.** At most one modal layer plus one confirm on top; Escape and Back close only
   the top layer; unsaved work is never discarded without "Buang perubahan?". Reason: B15-B20.
7. **Calm motion that explains, then holds still.** Motion only answers "what changed, where did it go,
   did it save". CSS first, transform/opacity/colour only, final state at first paint under reduced
   motion, no loops except skeletons and real in-progress indicators. Reason: owner asked for "good
   animation"; the sibling projects' "gerak tenang" standard (playbook 2.1) is the shared house style.

---

## 2. Workspace anatomy

### 2.1 Breakpoints and layout zones [VOID → DECISIONS §5.6, §9.2, §11.8]

| Name | Width | Panel | Composer / editors | Canvas chrome |
|---|---|---|---|---|
| `phone` | < 760 px | Bottom sheet, 3 snaps | Full-height sheet | Floating, compact |
| `tablet` | 760-1023 px | Right drawer 360 px, overlays canvas, no scrim, closable | Inside the drawer | Floating |
| `desktop` | 1024-1279 px | Docked right, 352 px | Inside the panel (panel views) | Floating |
| `wide` | ≥ 1280 px | Docked right, 380 px | Inside the panel | Floating + minimap |

- Breakpoint state is decided **before first paint**: replace `useMediaQuery` returning `false` until
  mounted (`lib/useMediaQuery.ts`) with CSS-driven layout (container shows/hides via media queries) and a
  JS hook used only for behaviour. **AC:** loading the workspace on a 390 px viewport never renders the
  docked desktop panel, not even for one frame (record a performance trace; no layout with `.ws-panel`
  docked).
- The docked panel floats inset 12 px (top 12 below the top bar, right 12, bottom 12), radius
  `--radius-panel`, shadow `--shadow-panel`. The canvas still runs underneath the full width; the camera's
  **safe viewport** excludes the panel (see 3.1).
- Top bar height 56 px on every breakpoint (`--topbar-h`). Nothing else is full-width: no banners (2.6).

### 2.2 Top bar [PARTLY VOID → DECISIONS §9.2, §11.9: no-filled-button rule, "Tambah orang" in ⋯, 56 px desktop bar, 44 px targets, icon-only Kotak masuk, search placeholder, plan chip at 80 %]

Desktop and wide (left to right, 56 px tall, 16 px side padding, 8 px gaps):

| # | Element | Size | Copy / behaviour |
|---|---|---|---|
| 1 | Brand mark (links to `/trees`) | 32×32 in a 44×44 target | aria-label "Pohon saya" |
| 2 | Tree switcher button | max 320 px, 44 px tall, truncates with ellipsis | tree name in `--font-display` 18 px, chevron-down; menu lists trees with "{n} orang", current marked with a check + "(sedang dibuka)"; last item "Semua pohon saya". The name is **not** an `<h1>` inside the button: the page `<h1>` is visually hidden "Pohon {tree}" |
| 3 | Save status | auto width, 14 px | see 6.6; empty when idle and nothing saved yet this session |
| 4 | Plan meter chip | 32 px tall in 44 target | shown only on plans with limits: "45/50 orang · 3/4 generasi"; links to `/trees/{id}/billing`; turns `--warn-ink` at ≥ 80 % and adds a lock icon at 100 % (icon + text, not colour alone) |
| — | flexible space | | |
| 5 | Search field | 280 px (wide 320), 44 px | leading search icon, placeholder "Cari orang atau tindakan", trailing key cap "Ctrl K" on Windows/Linux/ChromeOS, "⌘ K" on macOS/iOS (detect via `navigator.userAgentData?.platform ?? navigator.platform`). Click opens the palette (8) |
| 6 | Kotak masuk | 44×44 icon button + count pill | icon `inbox`; count pill "{n}" when there are items; aria-label "Kotak masuk, {n} perlu perhatian". Replaces all banners (2.6) |
| 7 | Akan datang | 44×44 icon button | icon `calendar`; informational dot is **not** shown as a badge; menu as today (OnThisDay) |
| 8 | "Bagikan" | outlined button 44 px | share sheet (unchanged flow) |
| 9 | "Undang" | outlined button 44 px, owner and editors | opens the invite sheet (owned by the pages spec; entry lives here) |
| 10 | More `⋯` | 44×44 | menu: "Hubungkan dua orang" · "Tambah orang tanpa hubungan" · — · "Tempat & asal" · "Cetak" · "Impor & ekspor" (editors) · "Orang yang diarsipkan ({n})" (editors, only when n > 0) · "Reuni" · "Paket & pembayaran" · — · [owner] "Anggota & pengaturan" · "Ganti nama pohon" · "Hapus pohon" (danger, last) |
| 11 | Account avatar | 44×44 | menu: name/email, "Bahasa: Indonesia · English", "Tema: Terang · Gelap · Ikuti perangkat", "Pohon saya", "Keluar" |

There is **no filled button in the top bar**. The one filled button of the workspace screen is the
person panel's primary action (2.5). "Tambah orang" (an unconnected person) moves to `⋯` and the palette,
because a person without a relationship is the exception, not the main path.

Phone top bar (56 px): brand mark (44) · tree name button (flex, `--font-display` 17 px, truncates; minimum
96 px of name text visible, so on 360 px phones the plan chip and Akan datang move into `⋯`) · save status
icon (20 px glyph in 44 target, text only when failing: chip "Belum tersimpan") · search (44) · Kotak masuk
(44, count pill) · `⋯` (44, phone menu adds "Akan datang", "Bagikan", "Undang", plan usage row
"45/50 orang · 3/4 generasi · Gratis") · avatar (44). Fixes V29 (name truncated to "De…").

### 2.3 Canvas chrome (floating, over the canvas) [PARTLY VOID → DECISIONS §8.9, §9 row 24, §9.2: legend labels, minimap, control labels]

All chrome uses the same floating surface `--surface-float` (solid, **no blur/glass**), radius
`--radius-chrome`, shadow `--shadow-chrome`, 1 px `--border`. Insets: 16 px from canvas edges (12 on phone);
right inset adds the panel width on desktop; bottom inset adds the sheet's current snap height on phone.

| Element | Desktop / wide | Phone |
|---|---|---|
| View switcher | top-left: segmented "Garis keturunan · Semua · Leluhur · Keturunan", 44 px tall, 14 px labels. Hover/focus on an option shows a tooltip with one line (below) | top-left: one 44 px button "Tampilan: Garis keturunan" + chevron opening an action sheet with the four options and their one-line descriptions |
| Line pill | under the switcher, 8 px gap: "Garis keturunan {root}" + "Ganti" link; second line only when needed "{n} belum terhubung · Lihat semua" as its own 44 px button. Never wraps over cards: max-width = canvas width − 32 px − switcher width; text truncates (V11) | inside the "Tampilan" sheet, not on the canvas |
| Notice chip | top-centre, max 480 px, 44 px, one line (2.6) | top, under the top bar, full width − 24 px, 44 px |
| Controls | bottom-right horizontal group, 44 px tall buttons: "Ciutkan semua"/"Buka semua" (icon) · "−" · zoom % (read-only text, `aria-live="polite"`) · "+" · "Sesuaikan layar" (icon) · "Pusatkan pada saya" (icon `locate`, only when the user has a claimed person) · "Keterangan" (icon `info`) · "Pintasan keyboard" (icon `keyboard`, desktop only) | bottom-right vertical stack of 3: "+", "−", "Sesuaikan layar"; the rest in the canvas `⋯` (44) above them. Sits 12 px above the sheet's peek top |
| Minimap | bottom-left 184×120, only `wide`, > 10 visible nodes; toggle "Peta kecil" in Keterangan popover; never covers cards: the camera's safe viewport excludes it (V9) | none |
| Legend ("Keterangan") | popover 320 px wide from its button: rows with a drawn sample + label: "Garis kandung", "Garis angkat" (dashed), "Garis diasuh" (dotted), "Pasangan", "Pernikahan berakhir" (couple line with gap), "Sudah wafat" (card sample with "Alm."), "Menunggu persetujuan" (ghost sample with hourglass), "Belum diisi" (placeholder sample), "{n} anak" (fold pill sample). Visual encodings are owned by the tree spec; labels here are final | same content in a bottom sheet |

View-mode one-liners (tooltip and phone sheet):
- "Garis keturunan": "Satu garis keluarga dan pasangan-pasangannya. Cocok untuk pohon besar."
- "Semua": "Semua orang di pohon sekaligus."
- "Leluhur": "Orang tua, kakek-nenek, dan seterusnya dari orang yang dipilih."
- "Keturunan": "Anak, cucu, dan seterusnya dari orang yang dipilih."

### 2.4 Search and command palette [PARTLY VOID → DECISIONS §9 row 27, §11.31: placeholder "Cari orang atau tindakan", palette actions in v1]

- Opens with Ctrl/⌘+K, `/` (when focus is not in a text field), the top-bar search field, the phone
  search icon. Rendered in a native `<dialog>` with `showModal()` (top layer, inert background), so it can
  never sit behind another dialog (B19, V16). While another modal dialog is open, Ctrl/⌘+K does nothing.
- Desktop: 600 px wide, top at 12vh, input 56 px tall, 18 px text. Phone: full-screen sheet, input at the
  top, results list scrolls above the keyboard; no key caps shown on touch devices.
- Empty query: group "Anda" (the claimed person, "Lihat diri Anda"), group "Terakhir dibuka" (up to 5
  people selected this session), group "Tindakan" (context actions for the selection, section 8.2).
- Query: people first (max 8, PersonPicker matcher 6.1), then matching actions. Each person row shows
  name, nickname in quotes, years, disambiguator. Enter on a person = select and reveal on canvas (camera
  rule 3.4) and close.
- Empty result: "Tidak ada yang cocok untuk “{q}”. Coba ejaan lain, mis. ‘Ahmad’ atau ‘Achmad’."
- Close returns focus to the element that opened it. **AC:** "mbah uti", "achmad", "soekarno" (when a
  "Sukarno" exists) find the right people; opening the palette while "Tambah anak" is open is impossible;
  Escape closes only the palette.

### 2.5 Person panel (desktop docked; phone bottom sheet) [PARTLY VOID → DECISIONS §9.2, §9 row 14, §4.7, §11.18: width and floating style, filled "Tambah kerabat", [＋] rows, detents, "Alm.", date strings]

Panel has **views**, stacked like pages inside the panel (not modals): `person` (default), `composer`
(section 5), `edit` (Ubah detail, 4.6), `marriage` (4.15), `link` (4.18), `review` (7.2). A view
header is 56 px: back button "← {name}" (44 px) on the left, title, close ✕ (44) on the right. Switching
views: content cross-fades (`--dur-state`), no slide.

`person` view layout, desktop (380 px wide; 24 px padding; vertical rhythm 16 px):

```
┌──────────────────────────────────────────┐  y=0
│ [avatar 64]  H. Bapak Rahman          ✕  │  name --font-display 24/30, 2 lines max
│              “Mbah Kakung”               │  14 px muted
│              Alm. · 12 Mar 1940 – 2015   │  life line 16 px (always says wafat if deceased: V30)
│              Anak ke-1 dari 4 bersaudara │  14 px muted
│              [Kakek Anda · Mbah]         │  relation chip 32 px (only when claimed person exists)
│                                          │
│ [ Tambah kerabat ]  [ Ubah ]  [ ⋯ ]      │  y≈168: filled 48 px · outlined 48 px · icon 48
├──────────────────────────────────────────┤
│ 1 usulan untuk orang ini        Tinjau › │  pending strip 48 px (only when relevant; padded, V3/V4)
├──────────────────────────────────────────┤
│ Lahir      12 Maret 1940 · Klaten      ✎ │  quick facts: rows 48 px, tap value or ✎ to edit inline
│ Wafat      2015 · TPU Karet Bivak      ✎ │  (Wafat row only if deceased; "Tandai wafat" lives in ⋯)
│ Asal       Klaten                      ✎ │
├──────────────────────────────────────────┤
│ KELUARGA                                 │  section label 14 px caps-free, weight 600
│ Orang tua                          [＋]  │  row title 14 px + add icon button 44×44
│  (BR) Bapak Rahman  kandung        [✎]  │  chips 44 px tall, qualifier text after name
│  (IS) Ibu Siti      kandung        [✎]  │
│ Pasangan                           [＋]  │
│  (N) Nadia  ke-1 · 1990–2001 · cerai [✎] │
│  (R) Rina   ke-2 · menikah 2003      [✎] │
│ Anak                       [Urutkan][＋] │
│  Dengan Nadia                            │  group label 14 px muted (only if ≥ 2 co-parents)
│   1 (B) Budi 1992                    [✎] │  birth-order number + chip
│  Dengan Rina                             │
│   2 (C) Citra 1994                   [✎] │
│   3 (E) Eka 2005 · angkat            [✎] │
│ Saudara                    [Urutkan][＋] │
│  (DR) Dewi Rahman  adik kandung          │  no ✎ (derived); tap selects
│ Kakek-nenek · 4                        › │  disclosure 48 px
├──────────────────────────────────────────┤
│ Foto (6)                   Lihat semua › │
├──────────────────────────────────────────┤
│ [Ini saya]  (only living, unclaimed, user has no claim)            │
└──────────────────────────────────────────┘
```

Rules:
- **Primary action** (the one filled button): editors and owner: "Tambah kerabat" (opens the composer at
  the last kind used this session, else "Anak"). Viewers: "Sarankan koreksi" (filled; opens the edit view
  in suggestion mode, B42). Claimant on own person with no edit rights: "Ubah data saya". When the panel
  shows a review block (7.2) the review's "Setujui" becomes the filled button and "Tambah kerabat" turns
  outlined.
- "Ubah" (outlined) opens the `edit` view. `⋯` menu (editors): "Tandai wafat" / "Tandai masih hidup" ·
  "Ganti orang tua" · "Urutan lahir" · "Gabungkan duplikat…" · [owner] "Jadikan garis keturunan utama" /
  "Lepaskan sebagai garis utama" · "Buka profil lengkap" · — · "Arsipkan {name}" (danger) · [owner]
  "Hapus permanen" (danger). For `trusted` editors the archive item carries the hint "Perlu persetujuan
  admin". On phone the `⋯` opens a bottom action sheet, never a clipped dropdown (B24, V15).
- Family rows always exist for editors (even empty, with "Belum ada" muted text and the [＋]); for viewers
  empty rows are hidden.
- Chips are 44 px tall (avatar 28), name 16 px, qualifier 14 px muted: parents "kandung" / "angkat" /
  "diasuh"; spouses "ke-{n} · {start}–{end} · cerai" / "· cerai mati" / "· menikah {year}"; children
  "angkat"/"diasuh" + "Alm."; siblings "kakak/adik kandung", "kakak/adik seayah", "kakak/adik seibu",
  "saudara tiri" (step only), "kembar" (D3; fixes "tiri" for half-siblings, capture-app #12). When elder is
  unknown: "saudara kandung" / "saudara seayah" / "saudara seibu".
- Order: spouses by marriage order (D4), children by birth order within the anchor's numbering, grouped
  by co-parent when there are ≥ 2 co-parents (capture-app #14).
- Chip tap = select that person (camera rule 3.4). Chip `[✎]` (editors only, 44×44 hit, 20 px pencil
  glyph): spouse → `marriage` view; parent or child → `link` view. No global "Ubah" edit mode any more
  (V6).
- Relatives data: from the family endpoint **[BE-3]** (`GET /people/{id}/family/`, D1), refetched on
  `[personId, dataVersion]` with stale-while-revalidate: old rows stay visible, no skeleton on refetch;
  skeleton only on the very first load of a person with nothing cached (B2). If the fetch fails: row text
  "Keluarga belum bisa dimuat." + "Coba lagi" button (no infinite skeleton).
- "Saran hubungan" box: shown only under the rules of model B10: as a question "Apakah {X} juga ibu
  kandung {child}?" with buttons "Ya, ibu kandung" · "Ibu tiri" (no edge, dismisses) · "Bukan" (dismiss,
  remembered per tree in localStorage). "Mungkin orang yang sama dengan {X}" stays (lib/duplicates.ts),
  excluding siblings of the same parents with different birth years (reused names, editor.md 2.12).
- No-selection state (desktop): the panel collapses to a 56 px tab on the right edge "Pilih seseorang"
  instead of an empty 816 px card (V36); the canvas safe viewport grows accordingly.

Phone bottom sheet:
- Snaps: **peek** 152 px + `env(safe-area-inset-bottom)`; **half** 50 dvh; **full** 100 dvh − 56 px
  (top bar stays visible). Peek content: 20 px handle zone; avatar 44 + name (18 px, 1 line) + life line
  (14 px, 1 line); action row 48 px: "Tambah kerabat" (filled, flex) · "Ubah" (outlined) · `⋯` (44).
- Drag from the handle **and** the whole head area (not only the handle). Fling: release velocity
  > 0.5 px/ms moves one snap in that direction; otherwise snap to the nearest. Content follows the finger
  1:1 during drag. Scrim `--scrim` only at full (opacity animates with position from half to full).
- Selecting another person keeps the current snap, except: from peek, a double-tap on a card opens half.
- System Back (Android) and Escape: full → half → peek; at peek Back leaves the page as normal. Implement
  with one `history.pushState` entry while the sheet is above peek (and one per open dialog), popped on
  close.
- The toast and canvas controls sit above the sheet's current top edge + 12 px.
- No FAB (B25). The add path is the sheet's "Tambah kerabat"; an unconnected person is in `⋯`.

### 2.6 Notices instead of banners [PARTLY VOID → DECISIONS §9.2: floating notice chip; copy in G8 style]

All five banners (`page.tsx:632-689`) go. Their content goes to **Kotak masuk** (top bar) as list items,
and the single highest-priority one shows as the canvas **notice chip** (44 px, one line, never pushes
content, never covers the selected card: if the selected card's screen rect intersects it, the chip
hides until the card moves). Priority and copy:

| Priority | Who | Chip copy | Action |
|---|---|---|---|
| 1 | Backup admin, takeover available | "Admin tidak aktif {n} hari. Anda bisa mengambil alih." | "Lihat" |
| 2 | Reviewer with pending proposals | "{n} usulan menunggu Anda" | "Tinjau" |
| 3 | Owner with join requests | "{n} orang ingin bergabung" | "Tinjau" |
| 4 | Author with decisions not yet seen | "Usulan Anda disetujui" / "1 usulan Anda ditolak" | "Lihat" |
| 5 | Author with pending | "{n} usulan Anda menunggu admin" | "Lihat" |
| 6 | Editor over plan's editor limit | "Untuk sementara Anda hanya bisa menyarankan koreksi." | "Kenapa?" |
| 7 | Member with no claimed person, tree has ≥ 5 people | "Yang mana Anda di pohon ini?" | "Pilih" |

The chip has a ✕ "Tutup" (44 px); a dismissed chip stays hidden for the session (sessionStorage per
tree and item kind) and returns when its count changes. Kotak masuk lists all items in a 400 px popover
(desktop) / full sheet (phone), each 56 px with icon + text + action, plus "Akan datang" items are **not**
mixed in. **AC:** on a 390×844 phone with 2 pending proposals and 1 join request the canvas spans from
y = 56 to the sheet's peek top (≥ 600 px of 844), and no banner is rendered.

### 2.7 Primary action per context [PARTLY VOID → DECISIONS §9.2: rows 1-2]

| Context | Filled button | Where |
|---|---|---|
| Workspace, editor, person selected | "Tambah kerabat" | panel head / sheet peek |
| Workspace, viewer, person selected | "Sarankan koreksi" | panel head |
| Workspace, nobody selected, editor | none (panel tab "Pilih seseorang") | — |
| Empty tree, editor | "Mulai dari Anda" | onboarding card (9.1) |
| Composer | "Tambah anak" / "Tambah {n} anak" / "Tambah orang tua" / "Tambah pasangan" / "Tambah saudara"; proposing: "Kirim usulan" | sticky footer |
| Edit view | "Simpan perubahan" / "Kirim usulan" / viewer "Kirim saran" | sticky footer |
| Review block / Usulan card | "Setujui" | card actions |
| Confirm dialogs | the confirming action (danger style for destructive) | dialog footer |

### 2.8 Save status location

Desktop: right after the tree switcher in the top bar (item 3). Phone: icon next to the tree name, text
chip only when failing. States and timing in 6.6.

### 2.9 Wireframes [PARTLY VOID → DECISIONS §9.2: handles, floating panel, minimap, top bar without the filled button]

Desktop 1440×900, owner, Ahmad selected:

```
x=0                                                                                          1440
┌──────────────────────────────────────────────────────────────────────────────────────────────┐ y=0
│ ◇  Keluarga Rahman ▾   ✓ Tersimpan   12 orang   [⌕ Cari orang atau tindakan  Ctrl K] (▤2) (▦) │
│                                                     [Bagikan] [Undang] (⋯) (A)                 │ 56
├───────────────────────────────────────────────────────────────┬──────────────────────────────┤
│16 [Garis keturunan|Semua|Leluhur|Keturunan]   (2 usulan menunggu Anda · Tinjau ✕)  │ 12          │
│   [Garis keturunan Bapak Rahman · Ganti]                      │  PANEL 380×(900-56-24)       │
│                                                               │  person view (2.5)           │
│                    ┌─────┐──┌─────┐                           │                              │
│                    │ BR  │  │ IS  │      canvas, k=1.0        │                              │
│                    └──┬──┘  └─────┘                           │                              │
│              ┌────────┴─────────────┐                         │                              │
│        [＋ Orang tua]  (screen-space handles, 44 px)           │                              │
│ [＋ Saudara]┌─────┐[＋ Pasangan]                               │                              │
│             │ AR* │                                           │                              │
│             └─────┘                                           │                              │
│               [＋ Anak]                                        │                              │
│                                                               │                              │
│ ┌minimap 184×120┐          (toast area, bottom-centre)        │                              │
│ └───────────────┘    [⇕][−][100%][+][⤢][◎][i][⌨]  44 px      │                              │
└───────────────────────────────────────────────────────────────┴──────────────────────────────┘ 900
```

Phone 390×844, Ahmad selected, sheet at peek:

```
┌──────────────────────────────────────┐ 0
│ ◇ Keluarga Rahman ✓  (⌕)(▤2)(⋯)(A)  │ 56
├──────────────────────────────────────┤
│ (2 usulan menunggu Anda · Tinjau ✕) │ 68-112 notice chip (only if any)
│ [Tampilan: Garis keturunan ▾]        │ 124-168
│                                      │
│            canvas k=0.86             │
│        [＋ Orang tua]                 │
│ [＋ Saudara] [AR] [＋ Pasangan]        │
│          [＋ Anak]                    │
│                              [＋]     │ controls stack, 44 each
│                              [−]     │
│                              [⤢]     │ bottom = sheet top − 12
├──────────────── ─── ─────────────────┤ 692 (844−152)
│ (AR) Ahmad Rahman                    │
│      12 Mar 1965 · usia 61           │
│ [   Tambah kerabat   ] [Ubah] (⋯)    │ 48
└──────────────────────────────────────┘ 844 (+ safe area)
```

Canvas share of the phone screen: 56→692 = 636 px (75 %), versus 485 px (57 %) today.

---

## 3. Camera and canvas rules (binding)

Files: `frontend/components/tree-view/TreeView.tsx` (camera `:155, 497-702`), new
`frontend/components/tree-view/camera.ts` (pure functions + a small controller class), `globals.css`.

### 3.1 Terms

- `tf = {x, y, k}`: world → screen transform (`screen = world * k + (x, y)`).
- **Safe viewport**: the canvas rect minus insets: top = 16 px + height of floating chrome on that
  edge (view switcher + line pill + notice chip, measured with ResizeObserver), right = docked panel
  width + 24 (desktop) or drawer width when open (tablet), bottom = controls height + 16 (desktop) or the
  sheet's current top (phone), left = 16 (+ minimap 184 + 16 only for content that would sit under it).
  Every "make visible" and "centre" computation uses the safe viewport, never the raw canvas (V35, V9).
- **Margin** for "visible": 48 px inside the safe viewport (32 px on phone).

### 3.2 Transform pipeline (performance, binding)

- Keep `tf` in a `useRef`, not React state. Pointer, wheel and inertia handlers update the ref and call
  `schedule()`, which requests **one** `requestAnimationFrame` per frame; the frame callback writes
  `world.style.transform = translate3d(x px, y px, 0) scale(k)` and updates the screen-space overlay layer
  (add handles, notice-chip occlusion test, LOD attribute). No React render happens during a gesture.
- React state is updated only (a) when a gesture ends (debounced 120 ms) for consumers that need it
  (minimap viewport rect, zoom % text, URL), and (b) when the LOD level changes (3.5).
- Programmatic moves (fit, centre, minimal pan, zoom buttons) set a CSS transition on the world element:
  `transition: transform var(--dur-camera) var(--ease-calm)`, then write the target. They are
  **interruptible**: on any `pointerdown`/`wheel`/key pan during the transition, read the current matrix
  with `getComputedStyle(world).transform` (DOMMatrix), write it as the new `tf` with
  `transition: none`, and continue from there. Under reduced motion the transition is absent (final
  state).
- Cards and links are `React.memo`; hover and selection are expressed as `data-*` attributes on the world
  container plus per-card classes changed only for the cards involved (tree.md 2.11 item 15).
- Culling: with > 200 rendered nodes, cards and paths whose world rect lies outside the viewport + 1
  viewport of margin are not rendered (re-evaluated at gesture end and on LOD change, not per frame).
- **AC:** in the 600-person harness tree in "Semua", a 3-second pan on a Chrome desktop with 4× CPU
  throttling shows no React commit during the gesture (React Profiler) and ≥ 50 fps; on a Moto G-class
  Android ≥ 45 fps.

### 3.3 When the camera may move (and when it may not)

| Trigger | Camera behaviour |
|---|---|
| First open of a tree (or tree switch) | **Frame once** (3.4 "first frame"). Instant, no transition. |
| Data change after a save, refetch, poll, proposal decided | **Never re-frame.** Keep `tf`. Apply **anchor compensation** (below), then the **minimum reveal** for new people (3.4). |
| Layout change from fold/unfold, collapse/expand all | Anchor compensation on the fold's couple; "Ciutkan semua" then fits (`--dur-camera`) so nothing is stranded (V10). |
| View switch | Keep the selected person's screen position if they are in the new view (anchor compensation); otherwise frame the new view's root as in "first frame". Cards crossfade (10.4). |
| Window resize, panel open/close, sheet snap, rotation | Keep the **selected person's** screen position relative to the safe viewport's centre fraction; if nobody is selected, keep the world point at the old safe-viewport centre. No re-fit. |
| User selects a card (click/tap) | Minimal pan only if the card is not fully inside safe viewport − margin (3.4). Never re-centre a fully visible card (fixes the double-click miss, capture-app #20). |
| Keyboard step to another card | Minimal pan (same rule). |
| Palette / search / chip tap / "Lihat di pohon" | Select, then **centre** on the person at max(k, k_full) (3.4 "reveal"). |
| "Pusatkan pada saya", panel "Pusatkan di sini" | Centre at max(k, k_full). |
| "Sesuaikan layar" button, `0` key | Fit all visible nodes into the safe viewport, k ≤ 1.0, k ≥ k_min. |

**Anchor compensation** (the core of "never re-frame"): before applying a new layout, record the
anchor's world position `p0` (anchor = the selected person, else the person the edit was made on, else
the world point at the safe-viewport centre). After the layout is computed, read the anchor's new world
position `p1` and set `tf.x -= (p1.x − p0.x) * k`, `tf.y -= (p1.y − p0.y) * k` **in the same frame** as the
new card transforms are written, with no camera transition. Result: the anchor stays perfectly still on
screen while other cards slide (10.2).

### 3.4 Camera formulas [PARTLY VOID → DECISIONS §8.6, §11.6: fit-all first frame, k_min formula, phone k_full]

- **k limits**: `k_max = 2.0`. `k_min = clamp(fitAllK * 0.9, 0.1, 0.5)` (you can always zoom out a bit
  beyond "everything visible", but never to a meaningless speck in small trees).
- **First frame** (first open, tree switch): target person = `?p=` in the URL → `tree.my_person` (claimed)
  → `tree.main_root` → lineage root → none (B13). Compute `fitAllK` for the visible nodes in the safe
  viewport.
  - If `fitAllK ≥ k_full` (everything readable at full detail): fit all, k = min(fitAllK, 1.0).
  - Else: k = 1.0 on desktop/tablet, `k_full` on phone (cards 158 px wide on a 390 phone: two columns
    visible), centred on the target person at the safe viewport's centre horizontally and at 40 % of its
    height vertically (room for children below).
- **Minimal pan** (make a rect visible): given the target screen rect R and the safe viewport V minus
  margin, compute `dx` = 0 if R fits horizontally, else the smallest shift that brings R inside (left
  edge first if R is wider than V); same for `dy`. Animate with `--dur-camera`. Never changes k.
- **Minimum reveal after an add**: R = union of the anchor card and all new cards (after layout).
  1. If R ⊂ V − margin: no camera move.
  2. Else if R fits in V − margin at the current k: minimal pan.
  3. Else zoom out to `k' = max(fit(R), k_name)` (never below name-readable) around R's centre, then
     minimal pan; if R still does not fit at `k_name`, reveal the anchor + the **first** new card only.
  Camera move starts 0 ms after the layout commit, runs in parallel with the arrival animation (10.1).
- **Centre** (reveal a person): k' = max(k, k_full), place the card centre at (V.centreX, V.top + 0.4·V.h).
  Animated `--dur-camera`; if the travel distance is > 3 viewport widths, skip the animation (instant
  jump) and play the arrive ring (10.1) on the destination card instead (rule: "jumps are instant; the
  destination marks itself once").
- **Zoom buttons**: ×1.25 / ÷1.25 around the safe viewport centre, animated `--dur-camera`. Keys `+`/`=`
  and `-`/`_` do the same.
- **Fold safety**: auto-fold never folds a family containing (a) the selected person, (b) the selected
  person's parents, spouses and children, (c) any person created or modified in this tab in the last
  10 minutes, (d) the target of the current URL `?p=`. If a manual fold (user fold, localStorage) contains
  a person that becomes one of (a)-(c), that fold opens with the unfold animation. **AC:** adding a child
  to a person inside an auto-folded wide family shows the child on screen after save (capture-app #16,
  editor.md 2.4 [L]).
- URL: `?p={personId}` is replaced (not pushed) on selection; "Lihat di pohon" links from profiles use
  it, so Back from a profile returns to the same person and position (B13, capture-app #20). The camera
  is restored from sessionStorage `{treeId: {x,y,k,p}}` when returning within the session; otherwise
  first-frame rules.

### 3.5 Semantic zoom (level of detail) [PARTLY VOID → DECISIONS §8.6, §11.6: all except constant line width and hit targets (now 48 px)]

A name never renders below 12 px on screen. Card text sizes are in world px (set by DECISIONS/tree spec):
`--card-name-size` (proposed 16), `--card-sub-size` (proposed 14), `--chip-name-size` (proposed 24).
Thresholds are derived, not hard-coded:

| LOD | Condition (with 0.02 hysteresis) | Card renders |
|---|---|---|
| `full` | k ≥ k_full = 12 / card-sub-size (0.86) | avatar/photo, name (2 lines), sublabel (years, "Alm.", nickname), badges |
| `name` | k_name = 12 / card-name-size (0.75) ≤ k < k_full | name only (2 lines), no avatar, no sublabel; deceased keeps "Alm."/"Almh." prefix |
| `chip` | k_chip = 12 / chip-name-size (0.5) ≤ k < k_name | same card box, one line, the **short name** (first word + initial of the last: "Ahmad R.") at chip-name-size, centred; status shown by border style only plus the screen-space legend |
| `dot` | k < k_chip | card drawn as a 24×24 world-px rounded dot at the card's centre-top; no text. The **selected** person and the hovered/focused person get a screen-space label (14 px, `--surface-float`) above their dot |

- LOD is a single attribute `data-lod` on the world element; CSS switches the card content. It changes
  only at gesture end or programmatic move end (no flicker mid-pinch), and the change crossfades card
  content over `--dur-state`.
- Lines keep a constant **screen** width: stroke widths use `vector-effect: non-scaling-stroke`.
- Hit targets on the canvas never shrink below 44 screen px: when a card's screen height is < 44
  (`dot`), the hit area is an invisible 44×44 screen-px box centred on the dot.
- **AC:** at every zoom level from k_min to k_max, `getComputedStyle(nameEl).fontSize × k ≥ 12` for every
  rendered name (script check in the harness).

### 3.6 Input mapping

| Input | Action |
|---|---|
| One finger / mouse drag on empty canvas or on a card (after 6 px movement) | Pan. Under 6 px it is a tap/click. Pointer capture after the threshold. |
| Two fingers | Pinch-zoom around the **midpoint** and pan by the midpoint delta, simultaneously. Track pointers in a `Map<pointerId, {x,y}>`; when the second finger lands, re-base (no jump, B21); when one lifts, continue as a one-finger pan from the remaining finger. Canvas keeps `touch-action: none`; nothing else does. |
| Pan release | Inertia if release velocity > 0.3 px/ms (average over the last 80 ms): velocity decays with `v(t) = v0 · e^(−t/325ms)`, stop under 0.02 px/ms. Any pointerdown stops it. No inertia for zoom. Reduced motion: no inertia. |
| Double-tap (touch) on empty canvas | Zoom ×2 around the tap point, capped at k_max; if k ≥ 1.5 already, fit all. Animated `--dur-camera`. |
| Double-tap / double-click on a card | Select it and centre it at max(k, 1.0). **Does not navigate** away (old behaviour opened the profile). |
| Trackpad two-finger scroll (`wheel` without ctrlKey) | **Pan** by (−deltaX, −deltaY) (deltaMode 1 lines × 40 px; deltaMode 2 pages × viewport). Shift+wheel on a mouse pans horizontally. (B22) |
| Trackpad pinch / Ctrl+wheel / ⌘+wheel | Zoom around the cursor: `k' = k · exp(−deltaY · 0.01)` clamped. |
| Mouse wheel (no modifier) | Pans (same as trackpad). The shortcut help says "Ctrl + gulir untuk memperbesar". |
| Keyboard on a focused card | ↑ parent, ↓ child, ←/→ row neighbour, Home = claimed person ("Anda"), End = lineage root; Enter/Space select; Shift+Enter open profile. Minimal pan to keep the focused card visible. (Full table in 8.1.) |
| Keyboard with the canvas itself focused (no card) | Arrow keys pan 80 px, Shift+arrows 320 px; `+ − 0` zoom/fit. |
| Hover (mouse only) | Highlight family; uses `onPointerEnter` with `pointerType === "mouse"` so taps never dim the tree. |

### 3.7 Screen-space add handles [VOID → DECISIONS §9.2]

- Rendered in an overlay layer above the world (not scaled), positioned from the selected card's screen
  rect every frame the camera moves (inside the rAF writer).
- Four handles, editors only, around the selected card, 8 px outside its edges: "Orang tua" (top-centre),
  "Anak" (bottom-centre), "Pasangan" (right-middle), "Saudara" (left-middle). Each: 44 px tall, plus icon
  (one-stroke) + 14 px label, sentence case (no `text-transform: capitalize`, tree.md item 19),
  `--surface-float` fill with 1 px `--border-strong` and `--accent-ink` text (not filled: the panel holds
  the filled button).
- Hidden when: no edit right; LOD is `dot`; a gesture is in progress (fade out over `--dur-press`, back
  `--dur-state` after 150 ms idle); the composer is open (the composer shows its own preview).
- "Orang tua" handle is hidden when the person has 2 biological parents **and** 2 non-biological parents;
  with 2 biological parents it reads "Orang tua angkat" (B26). Plan-locked handles: lock icon + label
  "Orang tua · batas Gratis" in `--warn-ink` (text + icon, not colour alone); tapping opens the upgrade
  sheet.
- If a handle would fall outside the safe viewport, it is clamped inside it (stays reachable).
- **AC:** at k = 0.5 and k = 2.0 each handle measures 44 px tall on screen; no handle overlaps the
  selected card.

---

## 4. Editing flows

### 4.0 Contract shared by every flow

**Write path.** Every structural write builds one `ChangeSet` (`lib/changes.ts`) and calls `commit()`
(`POST /change-requests/`). New ops needed: `ChangeSet.link()` and `relink()` accept `end_reason`,
`start_date_precision`, `end_date_precision`, `nonbio_kind` **[BE-1, BE-2]**. Every submit carries an
`idempotency_key` (UUID per user action, reused on retry) **[BE-6]**.

**Outcome by write mode** (decided by the server; the UI predicts it from `my_write_mode` and labels the
submit button before the tap):

| Mode | Submit label | After success | Canvas | Undo |
|---|---|---|---|---|
| `direct` (owner; editor with approval off) | flow verb ("Tambah anak", "Simpan perubahan") | applied | real cards arrive (10.1) | toast "Urungkan" (self-revert, 15 min) **[BE-5]** |
| `trusted`, non-destructive op | flow verb | applied | real cards | toast "Urungkan" |
| `trusted`, destructive op (archive, unlink, merge, change parents) | "Kirim usulan" + helper "Menghapus atau memutus perlu persetujuan admin." | pending | ghost marks (7.3) | toast "Urungkan" = withdraw |
| `propose` | "Kirim usulan" | pending | ghost cards "Menunggu persetujuan" | toast "Urungkan" = withdraw |
| `null` (viewer; editor over plan limit) | structural flows not offered; field edits: "Kirim saran" | suggestion pending | ghost badge on the card | toast "Urungkan" = withdraw |

The proposing note field appears in every flow when the outcome is pending: label "Catatan untuk admin
(opsional)", placeholder "Sumbernya? mis. Kartu Keluarga, cerita Nenek", textarea 3 rows, 16 px. It is
rendered once per form (B32).

**Toasts** (6.5 for mechanics). Applied: "{Ringkasan}" + "Urungkan". Pending: "Diajukan untuk ditinjau:
{ringkasan}. Admin akan memeriksanya." + "Urungkan" (withdraw) and "Lihat" in the Kotak masuk entry, not in the toast (one
action per toast). Summaries per flow are given below.

**Data refresh** after commit: increment `dataVersion`, refetch the graph **[BE-4]** and pending change
requests in parallel (one request each; never the people list twice, B14). Until the response arrives the
composer/editor keeps its spinner; "Menyimpan…" appears in the save status only after 400 ms.

**Panel after success:** the panel returns from the composer/edit view to the `person` view of the
**anchor** (selection does not move to the new person). New chips in the family rows get the arrive tint
(10.1). The toast's summary names the new people; tapping a name in the panel selects them.

**Plan limits** are evaluated before the form opens and live while typing (7.5). A 402 from the server
is never shown inside a form: the form stays open and intact, the upgrade sheet opens on top (B30).

**Errors** are mapped by 6.7; the message appears in an inline alert at the top of the form footer area
(`role="alert"`), the form keeps every value, focus moves to the alert.

### 4.1 Add parents

Entry points: canvas handle "Orang tua" (top of the selected card); panel row "Orang tua" [＋]; Leluhur
placeholder "Ayah belum diisi" / "Ibu belum diisi" + "Isi" (44 px pill, pre-selects that side and focuses
its field); palette "Tambah orang tua untuk {name}"; shortcut `O` on a focused/selected card.

Composer kind `Orang tua` (section 5 for layout). Fields, top to bottom:
1. Status line (14 px muted): "Orang tua kandung {name}: {count}/2 · Orang tua angkat: {count}/2" (only
   counts > 0 shown after the first item).
2. "Jenis" segmented (44 px): "Kandung · Angkat · Diasuh". Default "Kandung" if fewer than 2 biological
   parents are recorded; else "Angkat".
3. Known parent of this kind (if any) as a read-only chip row: "Ayah: Bapak Rahman" with avatar, not a
   disabled input.
4. Missing side(s), each a NameOrPerson field (5.4): label "Ayah" / "Ibu" (from the known parent's gender
   when one parent is known; if the known parent's gender is empty: label "Orang tua lainnya" + segmented
   "Ayah · Ibu"). Under each field a toggle chip "Ayah sudah wafat" / "Ibu sudah wafat" (aria-pressed;
   the accessible names differ, fixes editor.md 7 "identical chips").
5. When two parents result (both new, or one new + one known): toggle "Mereka menikah" (switch, 44 px row,
   default on). With it on, a compact "Status pernikahan" segmented "Masih menikah · Bercerai · Ditinggal
   wafat" (default "Masih menikah"; auto "Ditinggal wafat" if either is marked wafat). (Model B11.)
6. Spouse suggestion when exactly one parent is known and that parent has exactly one spouse whose
   marriage started before the child's birth (or dates unknown): a question card "Apakah {spouse},
   {istri/suami} {parent}, juga {ibu/ayah} kandung {name}?" with "Ya" (fills the field with that existing
   person) and "Bukan" (dismiss). Never pre-filled silently (model B10).
7. Both biological parents recorded and Jenis = Kandung: the fields are replaced by the sentence
   "{name} sudah punya dua orang tua kandung: {a} & {b}." and two buttons "Tambah orang tua angkat" (switches
   Jenis) and "Ganti orang tua" (opens 4.8). The submit is hidden. (B26, capture-app #10.)

Defaults: gender is implied by the field (Ayah = male, Ibu = female). Lookalike detection on each name
(6.1) excludes the anchor's descendants and spouses (no cycle offers).

Preview sentence: "{Ayah} dan {Ibu} akan menjadi orang tua kandung {name}." / "{Ayah} akan menjadi ayah
angkat {name}." / with marriage off: "{Ayah} dan {Ibu} akan menjadi orang tua {name} (tidak tercatat
menikah)."

Ops: `createPerson` (or existing ref) per filled side; `link("parent_child", parent, anchor,
{is_biological, nonbio_kind})`; if married: `link("spouse", a, b, {end_reason, ...})`.

Validation (client, before submit): at least one name: "Tulis setidaknya satu nama."; ≤ 2 parents of the
chosen kind (V3): "{name} sudah punya dua orang tua kandung."; an existing person who is a descendant of
the anchor is not selectable (disabled row "Tidak bisa: keturunan {name}"). Generations pre-check (7.5).

Toast (applied): "{Ayah} dan {Ibu} ditambahkan sebagai orang tua {name}" / one: "{Ayah} ditambahkan
sebagai ayah {name}" + "Urungkan".

Phone: same composer in a full sheet; the two name fields stack; Next key on the keyboard moves Ayah →
Ibu; the Ibu field's Enter submits.

Motion: parents arrive from 12 px **above** their slot (`--dur-move`, `--ease-enter`), the anchor stays
still (anchor compensation), new links draw once (10.6).

**AC 4.1**
- [ ] From Rina (no parents) typing "Pak Darmo" + "Bu Darmi" and pressing Enter creates 2 people, 2
  parent links and 1 marriage in one change request; the camera does not re-frame; Rina does not move on
  screen.
- [ ] On Ahmad (2 biological parents) the canvas handle reads "Orang tua angkat"; the composer never
  shows a disabled input.
- [ ] With "Mereka menikah" off, no spouse edge is created.
- [ ] An editor in approval mode sees "Kirim usulan" before typing, and two ghost cards after.

### 4.2 Add child [PARTLY VOID → DECISIONS §3.6: gender segmented control]

Entry points: canvas handle "Anak"; panel row "Anak" [＋]; per co-parent group header in the panel
"Dengan Rina" → small "＋" (44) that opens the composer with Rina pre-selected; canvas fold pill context
menu "Tambah anak {a} & {b}"; palette "Tambah anak untuk {name}"; shortcut `A`.

Fields:
1. **"Orang tua lainnya"** (radio list, rows 56 px, one choice): one row per spouse of the anchor in
   marriage order: "{spouse} · menikah {year} – sekarang" / "{spouse} · {y1}–{y2} · cerai" / "· cerai
   mati"; then "Orang lain…" (expands a NameOrPerson field + toggle "Tandai menikah dengan {anchor}", default
   off); then "Belum diketahui".
   Default selection, in order: (a) the co-parent of the context the composer was opened from (couple
   handle, "Dengan Rina" group, fold pill of a couple); (b) if the anchor has exactly one marriage that
   has not ended → that spouse; (c) if the anchor has exactly one spouse at all → that spouse; (d) if the
   anchor has no spouse → "Belum diketahui"; (e) otherwise **no selection**: helper under the group "Pilih
   dari pernikahan mana anak ini." and the submit stays disabled until one is chosen. **Never** more than
   one co-parent (B3).
   While the anchor's family is loading, the group renders 2 skeleton rows and the submit is disabled
   (B7).
2. **"Hubungan dengan {anchor}"** segmented "Kandung · Angkat · Diasuh" (default "Kandung"). Applies to
   the edge(s) from the anchor and the chosen co-parent.
3. **"Nama anak"**: auto-growing textarea (1 → 8 rows), 16 px, placeholder "mis. Citra P". Helper text
   (not a placeholder, 14 px): "Satu nama per baris untuk menambah beberapa sekaligus. Tulis L atau P
   setelah nama, dan Alm./Almh. di depan nama bila sudah wafat." Parser `lib/quick-names.ts`, extended:
   "Alm." sets male + wafat (symmetry with "Almh."), "(L)/(P)", "- laki-laki/perempuan", "†".
4. One name: a row "Jenis kelamin" segmented "Laki-laki · Perempuan" (tap again clears) + toggle chip
   "Sudah wafat" + collapsed link "＋ Tanggal lahir" that reveals a DateInput (6.2).
5. Two or more names: the parsed list (rows 56 px): position "ke-{n}", name, segmented "L · P" (44 px
   each), toggle "Wafat", toggle "Kembar dengan atas" (row ≥ 2; needs **[BE-7]**, hidden otherwise), remove
   ✕ (44). Above the list: "{n} anak, sesuai urutan lahir dari atas." Editing chips in a row overrides the
   parsed value for that line only.
6. **"Urutan lahir"** line: "Ditambahkan sebagai anak ke-{n} (setelah {last})." + "Ubah" → select (44 px)
   "Paling tua" · "Setelah {child 1}" · … · "Paling muda" (default "Paling muda").
   Numbering rule (fixes B5): let C = the anchor's current children in display order (birth_order, then
   exact birth date, then id). If any child in C has a `birth_order`, or the user changed the position,
   the bundle writes `birth_order` 1..|C|+n for **all** of C plus the new children in the chosen order
   (`update_person` ops only for values that change). If none in C is numbered and the position is "Paling
   muda", no numbers are written and the new children are appended after C in display order (the
   tie-break id puts them last). Implement once as `planBirthOrder(existing, newCount, position)` in
   `lib/birth-order.ts` with unit tests for: none numbered, all numbered, mixed, insert in the middle,
   twins.
7. Lookalikes: under each typed name with ≥ 3 letters that matches an existing non-relative (6.1):
   info note "Mungkin orang yang sama: {name} ({years}) · {disambiguator}" with buttons "Pakai orang ini"
   and "Bukan". "Pakai orang ini" converts **that row only** into a link to the existing person (row tag
   "Sudah ada di pohon"); the other rows stay new (B6).

Preview sentences: one: "{child} akan menjadi anak ke-{n} dari {anchor} & {co}." · several: "{n} anak baru
dari {anchor} & {co}: anak ke-{a} sampai ke-{b}." · unknown co-parent: "{child} akan menjadi anak {anchor}
(orang tua lainnya belum diketahui)." · adopted: "{child} akan menjadi anak angkat {anchor} & {co}." ·
diasuh: "{child} akan tercatat diasuh oleh {anchor} & {co}."

Submit: "Tambah anak" / "Tambah {n} anak"; Enter in the single-line case submits; in the textarea Enter
adds a line and Ctrl/⌘+Enter submits (desktop footer hint "Ctrl + Enter untuk menyimpan") (B27).

Toast: "{Citra} ditambahkan sebagai anak {Ahmad} & {Rina}" / "3 anak ditambahkan untuk {Ahmad} &
{Rina}" + "Urungkan".

Motion: siblings slide apart (10.2), new cards arrive from 12 px above (from the parents' bar) with a 40 ms
stagger, max 4 then the rest together.

**AC 4.2**
- [ ] Ahmad (Nadia ended "cerai", Rina ongoing): the composer pre-selects Rina only; the created child has
  exactly 2 parent edges (Ahmad, Rina).
- [ ] H. Abdullah (Uji 1, 3 ongoing marriages) opened from the panel's generic "Tambah kerabat": no
  co-parent is selected and the submit is disabled until one is chosen.
- [ ] Adding "Andi L / Bunga P / Candra L" to a person with 2 unnumbered children yields display order
  old1, old2, Andi, Bunga, Candra, and birth positions 3, 4, 5.
- [ ] Clicking "Pakai orang ini" on one lookalike keeps the 2 other typed names and submits all three.
- [ ] The submit is disabled until the family has loaded (throttled network test).
- [ ] Adding 5 names at 48/50 people on Gratis disables the submit with the plan message before any
  request (7.5).

### 4.3 Add spouse

Entry: canvas handle "Pasangan"; panel row "Pasangan" [＋]; palette "Tambah pasangan untuk {name}"; `P`.

Fields:
1. "Nama pasangan": NameOrPerson field. Under it segmented "Suami · Istri" defaulting to the opposite of
   the anchor's gender (none when the anchor's gender is empty); toggle chip "Sudah wafat".
2. "Menikah": DateInput (6.2) with precision **[BE-1]**; optional.
3. "Status": segmented 3 options in one row (fixes V5): "Masih menikah · Bercerai · Ditinggal wafat".
   Default "Masih menikah"; switches automatically to "Ditinggal wafat" when "Sudah wafat" is on for
   either spouse (user can change it back). "Bercerai" reveals DateInput "Bercerai pada"; "Ditinggal
   wafat" reveals "Berakhir pada" pre-filled from the deceased spouse's death date when known, helper "Sama
   dengan tanggal wafat {name}."
4. **Other marriages** (only when the anchor has ≥ 1 marriage that has not ended): a block "Pernikahan
   {anchor} yang lain" with one row per such marriage: "{spouse} · menikah {year}" and a required
   segmented "Masih menikah · Bercerai · Ditinggal wafat" with **no default**, unless that spouse is
   deceased (then "Ditinggal wafat" pre-selected). Helper: "Apakah pernikahan dengan {spouse} masih
   berlangsung? Ini menentukan urutan dan status di pohon." Submit disabled until answered. Answers are
   written as `updateRelationship` ops in the same bundle (end_reason, end_date).
5. Gender side effect: if the anchor's gender is empty and the user picks "Istri"/"Suami", a helper
   shows "{anchor} akan dicatat sebagai laki-laki." and the bundle includes an explicit `update_person`
   op (visible and revertable; model B13).

Marriage order is computed (D4) and shown in the preview: "{Rina} akan menjadi istri ke-2 {Ahmad}.
Pernikahan dengan {Nadia}: bercerai."

Validation: same person already a spouse (V1): inline "{a} dan {b} sudah tercatat menikah. Kalau mereka
rujuk, ubah status pernikahannya menjadi ‘Masih menikah’." with button "Ubah pernikahan" (opens 4.15).
Direct line (V2): existing person picker disables ancestors/descendants with reason "Tidak bisa: satu
garis keturunan dengan {anchor}". Date order: "Tanggal berakhir lebih awal dari tanggal menikah."
(blocking only when both exact, else soft).

Toast: "{Rina} ditambahkan sebagai istri {Ahmad}" + "Urungkan".

Motion: the spouse arrives from 16 px on the side it is placed (left/right per layout), `--ease-enter`; the
couple line draws from the anchor outward.

**AC 4.3**
- [ ] Adding a 2nd spouse to Ahmad (Rina ongoing) forces a choice for "Pernikahan dengan Rina" before
  submit; choosing "Bercerai" writes end_reason "divorce" on that edge in the same change request.
- [ ] "Menikah: sekitar 1985" stores start_date 1985-01-01 + precision "about" and displays "± 1985".
- [ ] The status control is one row of three at 380 px and at 358 px (phone).
- [ ] Undoing the toast removes the spouse **and** restores the first marriage's previous status.

### 4.4 Add sibling

Entry: canvas handle "Saudara" (new, B26); panel row "Saudara" [＋]; palette "Tambah saudara untuk
{name}"; `S`.

Fields:
1. **"Jenis saudara"** segmented:
   - Anchor has 2 parents (A father, B mother): "Kandung · Seayah · Seibu" (default "Kandung"). Seayah = child
     of A only (+ optional other mother), Seibu = child of B only (+ optional other father).
   - Anchor has 1 known parent A: "Dari {A}" (only option, shown as text) + optional field "Orang tua
     lainnya" (NameOrPerson / "Belum diketahui", default "Belum diketahui"); helper "Orang tua {anchor}
     yang lain belum tercatat, jadi saudara ini dicatat sebagai anak {A}."
   - Anchor has no parents: info block (not an error): "{anchor} belum punya orang tua di pohon. Supaya
     saudaranya terhubung, kami tambahkan orang tua mereka juga." Two NameOrPerson fields "Ayah" and "Ibu",
     each with a third choice chip "Belum diketahui" (default for both). Choosing "Belum diketahui" creates
     a **placeholder person** **[BE-8]** labelled "Ayah {anchor}" / "Ibu {anchor}" (dashed card "belum
     diketahui"). Never an unconnected sibling (B4). If [BE-8] is not built yet, "Belum diketahui" is not
     offered and at least one parent name is required: "Tulis nama ayah atau ibu mereka, walau hanya nama
     panggilan."
2. "Nama saudara": textarea + parser + per-row chips, identical to 4.2 (multi-name with gender and wafat).
3. "Urutan": segmented "Kakak (lebih tua) · Adik (lebih muda) · Belum tahu" (default "Belum tahu"), then
   the exact position select as in 4.2 within the parents' children; numbering by `planBirthOrder` over
   the shared parents' children.

Preview: "{Rina} akan menjadi adik kandung {Ahmad}: anak {Bapak Rahman} & {Ibu Siti}." / "{Rina} akan
menjadi saudara seayah {Ahmad}: anak {Bapak Rahman} dengan ibu yang belum diketahui." / no parents:
"{Rina} dan {Ahmad} akan menjadi anak dari orang tua yang belum diketahui."

Existing-person mode (picking an existing person as sibling): if that person already has parents, block:
"{X} sudah punya orang tua ({names}). Untuk menjadikannya saudara {anchor}, gunakan ‘Ganti orang tua’." +
button (editor.md 2.5 existing-mode issue).

Toast: "{Rina} ditambahkan sebagai adik {Ahmad}" + "Urungkan".

**AC 4.4**
- [ ] Adding "Citra P" as a sibling of a person without parents never yields an unconnected card: either
  placeholder parents are created or the submit requires a parent name.
- [ ] "Seayah" on Ahmad creates exactly one parent edge (from Bapak Rahman) for the new sibling.
- [ ] The panel lists the new sibling as "adik seayah" (not "tiri").

### 4.5 Mark as deceased [PARTLY VOID → DECISIONS §11.18: every "Alm."/"Almh.", the AC]

Entry: panel `⋯` "Tandai wafat"; shortcut `W`; palette "Tandai {name} telah wafat"; in the edit view the
"Masih hidup" switch.

Desktop: panel view `wafat` (title "Tandai {name} telah wafat"); phone: half-height sheet.
Fields: "Tanggal wafat" DateInput (default precision chip "Tidak diketahui" selected, so an empty save is
honest); "Tempat wafat" (text); "Makam / TPU" (placeholder "mis. TPU Ngagel"); "Blok / baris / nomor"
(placeholder "Blok C-14"). Info line when the person has an ongoing marriage: "Pernikahan dengan {spouse}
akan tercatat berakhir karena wafat." (derived by D4; no edge write). Submit "Simpan" (filled); secondary
"Batal".

Ops: `updatePerson(is_living=false, death_date, death_date_precision, death_place, burial_*)`.
Toast: "{name} ditandai telah wafat" + "Urungkan". After save the panel life line reads "Alm. · {birth} –
{death}" (or "Almh."; neutral "Alm." when gender empty) and the panel shows the link "Hari peringatan ›"
when the death date is exact (7/40/100/1000 hari, Haul).

Reverse ("Tandai masih hidup"): a confirm dialog "Tandai {name} masih hidup?" body "Tanggal, tempat wafat
dan makam akan dihapus." buttons "Batal" / "Tandai masih hidup". Clears all death fields (B10).

Motion: card colour/border transition to the deceased style over `--dur-state`; "Alm." appears with the
LOD content crossfade.

**AC 4.5**
- [ ] Saving with no date stores `death_date = null` (never a fake date) and the card shows "Alm.".
- [ ] "Tandai masih hidup" on a person with a stored death date clears it; the card no longer shows years
  "1940 – 2015".
- [ ] Screen readers announce "Almarhum {name}" on the card (11.2).

### 4.6 Edit details [PARTLY VOID → DECISIONS §3.6: gender segmented control]

Entry: panel "Ubah" (outlined) → `edit` view; inline quick-fact rows (Lahir, Wafat, Asal) edit in place;
profile page "Ubah detail" keeps its inline card; palette "Ubah {name}"; `U`; viewer "Sarankan koreksi"
opens the same view in suggestion mode.

Desktop: the panel widens to 480 px while the `edit` view is open (panel slides its left edge,
transform-only animation of a wrapper: the panel content area is always 480 and is translated, so no
width animation; the canvas safe viewport updates once at the end). Phone: full sheet.

Structure (one scrolling column; title and footer sticky inside the panel/sheet, so content never shows
under the footer, V14):
1. "Nama" (required, `data-autofocus`), 16 px. Native validation bubble replaced by inline error "Nama
   wajib diisi."
2. "Jenis kelamin" segmented "Laki-laki · Perempuan" (tap again to clear; no third option).
3. "Masih hidup" switch (44 px row). Off reveals the death fields (as 4.5).
4. "Tanggal lahir" DateInput; "Tempat lahir".
5. Disclosure "Nama, gelar, dan urutan lahir" (summary shows filled values, e.g. "anak ke-3 · Mbah Uti"):
   Nama panggilan ("mis. Mbah Uti, Pak De Karto"), Anak ke- (number 1-30, 48 px stepper), Gelar di depan nama
   ("H., Hj., Raden, dr."), Gelar di belakang nama ("S.Pd., M.Sc."), Marga / fam, Nama lain ("Ejaan lama, nama
   kecil… pisahkan dengan koma").
6. Disclosure "Tempat dan makam": Kampung asal ("Asal-usul keluarga"), living → Domisili (helper "Hanya
   kontributor dan orang itu sendiri yang bisa melihat."), deceased → Tempat wafat, Makam / TPU, Blok /
   baris / nomor, Lokasi makam (lintang, bujur) with helper "Tempel dari aplikasi peta: tekan lama
   titiknya, lalu salin koordinatnya." and error "Tulis sebagai lintang, bujur, mis. -7.2891, 112.7589".
7. Disclosure "Agama dan suku" (helper "Opsional dan pribadi: hanya kontributor dan orang itu sendiri yang
   bisa melihat.").
8. "Foto profil": current photo 96 px + "Ganti foto" / "Hapus foto" (B46; `api.removeProfilePhoto`); upload
   uses a styled button, never the native "Choose File" (V26).
9. "Catatan" (textarea 4 rows).
10. Proposing note (4.0).
Footer (72 px, sticky): left note 14 px "Perubahan tercatat di riwayat" (proposing: "Admin akan meninjau
sebelum tampil untuk semua."), right "Batal" (outlined) + "Simpan perubahan" (filled; proposing "Kirim
usulan"; viewer "Kirim saran"). Disclosure open/close: height snaps, content fades (`--dur-state`).

Soft warnings (amber info, never blocking, under the relevant field): death before birth "Tanggal wafat
lebih awal dari tanggal lahir. Periksa lagi?"; future date "Tanggal ini belum terjadi."; parent age
"{parent} baru berusia {n} tahun saat {name} lahir. Benar?" (< 12) or "{mother} berusia {n} tahun saat
{name} lahir. Benar?" (> 55). Server V5 blocks only exact contradictions: "Tanggal wafat tidak boleh
sebelum tanggal lahir."

Inline quick-fact edit (panel rows): click/tap the value or ✎ → the row becomes a DateInput + place
input with "Simpan" (filled small, 44 px) and "Batal"; Enter saves, Escape cancels. Same ops.

Dirty guard: switching selection, closing the view, Escape or Back with unsaved changes → "Buang
perubahan?" (6.4).

Toast: "Perubahan pada {name} disimpan" + "Urungkan". Pending: standard.

**AC 4.6**
- [ ] Opening "Ubah" puts the caret in "Nama" (and on phone the keyboard opens).
- [ ] Switching the birth date chip Pasti → Hanya tahun → Pasti restores day and month (B8).
- [ ] Saving with day/month empty never stores precision "exact".
- [ ] No English fallback ("Failed to save") is reachable (6.7).
- [ ] With 2 sections open, nothing renders below the sticky footer (V14).

### 4.7 Archive and restore

Archive: panel `⋯` "Arsipkan {name}" (danger), `Delete`/`Backspace` on a focused card (desktop), palette.
No confirm; immediate commit. Toast: "{name} diarsipkan" + "Urungkan" (restores and reselects). For
`trusted`/`propose`: pending ("Usulan mengarsipkan {name} terkirim"), the card gets the pending badge.
Motion: card leaves (10.3), neighbours slide to close the gap after 120 ms. Selection moves to the
archived person's first parent, else first spouse, else nothing (panel tab).

Restore: top bar `⋯` "Orang yang diarsipkan ({n})" → dialog (desktop 560 px; phone sheet) "Orang yang
diarsipkan" with intro "Orang yang diarsipkan tidak tampil di pohon. Pulihkan untuk mengembalikannya
bersama hubungannya." Rows 64 px: avatar, name, years, "diarsipkan {when} oleh {user}", buttons
"Pulihkan" (outlined, first focusable, B20) and [owner] "Hapus permanen" (danger text button after it).
Restore → toast "{name} dipulihkan" + "Lihat" (selects and centres). Delete permanently → confirm
"Hapus {name} secara permanen?" body "Ini menghapus {name} dan semua hubungannya, dan tidak bisa
dibatalkan." buttons "Batal" (focused) / "Hapus permanen" (danger); then toast "{name} dihapus permanen"
(no undo).

**AC 4.7**
- [ ] Archive → Urungkan within 10 s restores the person, their links and their selection.
- [ ] The first focusable control in the archive dialog is a "Pulihkan" button.

### 4.8 Change parents

Entry: panel `⋯` "Ganti orang tua"; link view of a parent chip "Ganti orang tua"; palette.
Dialog (desktop 560 px modal; phone full sheet), title "Ganti orang tua {name}".
- Current: "Orang tua kandung saat ini: {a} & {b}." / "Orang tua angkat saat ini: {c}." / "{name} belum
  punya orang tua di pohon."
- "Jenis" segmented "Kandung · Angkat · Diasuh": the change applies to parents of this kind only; parents
  of other kinds are kept (model B22).
- "Pasangan orang tua" PersonPicker in couple mode: lists couples ("{a} & {b}", with years) and single
  people; search by either name; excludes {name}'s descendants and spouses, shown greyed with "Tidak bisa:
  keturunan {name}" in a collapsed "Tidak bisa dipilih ({n})" group.
- Or "Pilih dua orang" (link): two PersonPickers "Ayah" / "Ibu" + toggle "Mereka menikah".
- Helper (kept): "Anak dan pasangan {name} ikut pindah; tidak ada yang lain berubah."
- Submit "Pindahkan".
Ops: `unlink` old edges of that kind, `link` new ones with the same kind, optional spouse link.
Toast: "Orang tua {name} sekarang {a} & {b}" + "Urungkan".
Motion: the subtree moves as FLIP slide (10.2); the person stays anchored on screen, the rest slides.

**AC 4.8**
- [ ] In a 595-person tree the picker finds "Mansyur & …" by typing "mans" in < 100 ms and never renders a
  native select.
- [ ] A child with 2 bio + 2 adoptive parents keeps the adoptive ones when the bio parents are changed.
- [ ] The panel shows the new parents immediately after save (B2).

### 4.9 Birth order

Entry: panel row "Anak" "Urutkan" (≥ 2 children) and "Saudara" "Urutkan"; `⋯` "Urutan lahir".
Dialog "Urutan lahir" (desktop 520 px; phone full sheet), subtitle "Anak {name}" (or "{a} & {b}" when
opened from a couple). Intro (kept): "Geser anak-anak {name} sesuai urutan lahir, yang sulung paling atas.
Pohon mengikuti urutan ini."
Rows (64 px): drag grip button (44×44, `aria-label` "Pindahkan {child}"), number "{n}", avatar, name ·
year, mother/father label when ≥ 2 co-parents ("dari Rina"), "▲" and "▼" icon buttons (44×44, `aria-label`
"Naikkan {child}" / "Turunkan {child}", disabled at the ends **but never the first focus target**).
Between two rows: a 32 px tall separator holding a toggle "Kembar" (aria-label "{a} dan {b} kembar") **[BE-7]**.
Keyboard drag: focus a grip, Space/Enter picks up (live region: "{child} diangkat, posisi {n} dari {m}.
Gunakan panah atas atau bawah, lalu Spasi untuk meletakkan. Escape untuk batal."), arrows move (announce
"Posisi {n} dari {m}"), Space drops ("{child} diletakkan di posisi {n}."), Escape returns it.
Pointer drag: grip only (`touch-action: none` on the grip), the row lifts (scale 1.02, shadow token),
others move with FLIP `--dur-state`.
Initial focus: the first row's grip (B15 variant). Save "Simpan urutan" enabled when the order changed
**or** when no order is stored yet (then helper "Urutan ini belum pernah disimpan.").
Toast: "Urutan lahir anak {name} disimpan" + "Urungkan".
Canvas: children slide to their new positions (10.2).

**AC 4.9**
- [ ] Opening the dialog puts focus on the first grip; the whole reorder works with keyboard only.
- [ ] Twins marked with "Kembar" share a position number ("2 · 2") and stay adjacent on the canvas.

### 4.10 Twins

Twins are recorded either by identical exact birth dates (derived, D5) or by the "Kembar" toggle **[BE-7]**
(4.2 row toggle "Kembar dengan atas", 4.9 separator toggle). Display: sibling chips "kembar"; panel life line
"Anak ke-2 dari 4 bersaudara · kembar dengan {name}"; canvas twins adjacent with a shared drop (tree spec).
**AC:** two children with the same exact birth date and the same parents show "kembar" without any toggle.

### 4.11 Disconnect a relationship

Entry: `link` view (parent/child chip ✎) "Putuskan hubungan" (danger text button); `marriage` view
"Hapus pernikahan ini" (danger); profile page "Ubah hubungan".
No confirm (undo instead). Ops: `unlink(rel.id)`.
Toast copy by type: "{a} dan {b} tidak lagi tercatat sebagai orang tua dan anak" / "Pernikahan {a} dan
{b} dihapus dari pohon" + "Urungkan" (relink with **all** fields incl. end_reason and precision, B9).
If the disconnect leaves someone with no relationships: second sentence in the toast "{b} sekarang tidak
terhubung dengan siapa pun." Pending: "Usulan memutus hubungan terkirim".
The chip disappears from the panel at once (B2); a second disconnect of the same link is impossible (the
button disappears with the chip); if the server still answers "relationship not found", map to "Hubungan
ini sudah tidak ada." and refresh silently.
Motion: the link fades out (`--dur-exit`), cards slide to the new layout (10.2); a person who becomes
unconnected and leaves the current view fades out like 10.3.

**AC 4.11**
- [ ] Disconnecting then pressing Urungkan restores "cerai mati" exactly (end_reason preserved).
- [ ] No raw JSON or "Change 1:" text can appear in any toast.

### 4.12 Claim "Ini saya"

Entry: panel button "Ini saya" (outlined, 44 px, with `user-check` icon) shown only when: the person is
living, unclaimed, the user has no claimed person in this tree and no pending claim (B43). Notice chip
"Yang mana Anda di pohon ini?" → PersonPicker (living, unclaimed) → same action.
Tap → confirm sheet "Apakah ini Anda?" body "{name} akan terhubung ke akun Anda. Anda bisa memperbarui
data Anda sendiri, dan pohon akan menunjukkan hubungan setiap orang dengan Anda." buttons "Batal" / "Ya, ini
saya". Owner: applied → toast "Profil {name} sekarang terhubung ke akun Anda". Others: pending → panel
shows "Klaim Anda menunggu admin" (hourglass icon + text) and toast "Klaim terkirim. Admin akan memastikan
ini memang Anda."
Claimed state: panel head shows "Ini Anda" badge (icon + text); `⋯` gets "Lepaskan profil saya" → confirm
"Lepaskan profil ini dari akun Anda?" / "Batal" / "Lepaskan" → toast "Profil dilepas dari akun" +
"Urungkan".
Onboarding (9.1) claims automatically for the person who creates themselves.

### 4.13 Link two existing people

Entry: top bar `⋯` "Hubungkan dua orang"; palette "Hubungkan {name} dengan…"; panel row [＋] → composer
NameOrPerson picking an existing person (most common path; this dialog is for the rest).
Dialog "Hubungkan dua orang" (desktop 560; phone full sheet), built as a sentence so direction is never
ambiguous:
"[PersonPicker: {selected}]  adalah  [segmented: Orang tua · Anak · Pasangan]  dari  [PersonPicker]"
Then the kind fields: parent/child → "Kandung · Angkat · Diasuh"; spouse → "Menikah" DateInput, "Status"
segmented, end DateInput.
Live preview sentence: "{Ahmad} akan menjadi ayah angkat {Putri}." / "{Joko} dan {Tuti} akan tercatat
menikah (istri ke-2 Joko)."
Client validation before submit (graph-based): self "Pilih dua orang yang berbeda."; duplicate (both
orientations for spouse) "Mereka sudah terhubung seperti ini."; cycle "{a} tidak bisa menjadi orang tua
{b}, karena {b} sudah tercatat sebagai leluhur {a}."; >2 parents of a kind "{b} sudah punya dua orang tua
kandung."; direct-line spouse "{a} dan {b} satu garis keturunan langsung, jadi tidak bisa dicatat
menikah."
Labels are real `<label for>` (editor.md 7). Submit "Hubungkan" / "Kirim usulan". Toast "{a} dan {b}
dihubungkan" + "Urungkan" (B31).

### 4.14 Adoption, including biological parents in the tree

- Mark an existing child adopted: panel of the child → parent chip ✎ (or panel of the parent → child chip
  ✎) → `link` view "Hubungan {parent} dan {child}": segmented "Kandung · Angkat · Diasuh"; when the couple
  are both parents, a checkbox "Juga untuk {other parent}" (default on). Save → `updateRelationship
  (is_biological=false, nonbio_kind)` for 1-2 edges. Toast "{child} sekarang tercatat sebagai anak angkat
  {a} & {b}" + "Urungkan". 2 actions instead of ~17 (editor.md 9 #10).
- Add biological parents to an adopted child: composer `Orang tua`, Jenis "Kandung" (allowed while 2
  adoptive parents exist; status line shows both counts). Preview: "{Tono} dan {Sari} akan menjadi orang
  tua kandung {Putri}. {Putri} tetap tampil di bawah orang tua angkatnya."
- Display: panel parents row shows both groups with qualifiers ("angkat", "kandung"); life line "Anak
  angkat {a} & {b}"; canvas placement per D9 (under adoptive parents, with the secondary marker "Anak
  kandung dari {x} & {y}" owned by the tree spec).
- Privacy: adoption and divorce qualifiers follow the B15 decision (open question 1).
**AC:** Uji 4: making Putri adopted by Nur & Rahmat takes ≤ 3 taps from Putri's panel; her panel shows
"angkat" on Nur and Rahmat and "kandung" on Tono and Sari.

### 4.15 End a marriage (and edit marriage data)

Entry: spouse chip ✎ → `marriage` view (desktop panel view; phone half sheet). Title "Pernikahan {a} &
{b}". Fields: "Menikah" DateInput; "Status" segmented "Masih menikah · Bercerai · Ditinggal wafat";
"Berakhir pada" DateInput (shown when ended; pre-filled from the deceased spouse's death date for
"Ditinggal wafat"); consistency helper: choosing "Ditinggal wafat" while both are living shows "Tandai
siapa yang wafat:" with two toggle chips "{a} wafat" / "{b} wafat" that add an `update_person` op (optional).
Footer: "Hapus pernikahan ini" (danger text, left), "Batal", "Simpan".
Toast: "Pernikahan {a} & {b} diperbarui" + "Urungkan". Canvas: the couple line changes to the
ended-marriage style (colour/dash transition `--dur-state`); marriage order labels update.
**AC:** the end date cannot precede the start date when both are exact; status "Ditinggal wafat" with a
known death date pre-fills "Berakhir pada".

### 4.16 Merge duplicates

Keep `MergeForm` structure and copy (editor.md 2.12, 11). Changes:
- "Orang yang sama dengan": PersonPicker; impossible candidates (parent/child/ancestor, different claimed
  accounts) are listed disabled in "Tidak bisa digabung ({n})" with the reason (fixes "offered first,
  rejected later").
- Comparison layout: two columns side by side ("Data ini" | "Data salinan"), each a card (photo/initials,
  name, parents, "{n} hubungan keluarga", claimed account) with a "Pertahankan" radio card. Conflicts:
  one row per field, **values side by side** as two radio cards (min 160 px each, value text 16 px, wraps,
  never 0 px wide: fixes V1; radios use `accent-color: var(--accent-fill)`, V27). Phone: the two values stack
  as two full-width radio cards under the field label.
- Summary bullets and blocks unchanged; "Gabungkan" is the filled submit.
- Toast "{copy} digabungkan ke {kept}" + "Urungkan" for every role that applied it **[BE-5]**.
- Motion: the copy's card fades out (10.3); links re-route via 10.2; the kept person gets the arrive ring.
**AC:** in merge-desktop-compare the values "Ahmad Rahman" / "Budi" are visible at ≥ 16 px.

### 4.17 PersonPicker-driven entry inside the composer

See 5.4 NameOrPerson; covered by 4.1-4.4.

### 4.18 `link` view (parent/child chip ✎)

Title "Hubungan {parent} dan {child}". Content: segmented "Kandung · Angkat · Diasuh"; read-only line
"{child} anak ke-{n} dari {parent}"; buttons: "Ganti orang tua…" (→ 4.8), "Urutan lahir…" (→ 4.9),
"Putuskan hubungan" (danger text). Footer "Batal" / "Simpan" (enabled only when the kind changed).

### 4.19 GEDCOM import

Entry: top bar `⋯` "Impor & ekspor" → dialog "Impor & ekspor" (desktop 560; phone sheet).
- "Ekspor": "Unduh berkas GEDCOM" (outlined) + helper "Berkas standar silsilah. Bisa dibuka di aplikasi
  silsilah lain." (never gated by plan).
- "Impor": styled file button "Pilih berkas .ged" (no native "Choose File", V26) + helper "Impor menambah
  orang dan hubungan dari berkas GEDCOM." Target radio: "Ke pohon baru" (default; creates a tree named
  after the file) · "Ke pohon ini" (helper "Orang di berkas ditambahkan ke pohon ini. Orang yang sama tidak
  otomatis digabung; Anda bisa menggabungkannya nanti.").
- After choosing a file: **preview** **[BE-9]** (dry run): "{n} orang · {m} hubungan · {k} dilewati"
  and warnings: "Tanggal ‘sekitar’ dan ‘sebelum’ tetap dicatat apa adanya." / plan: "Paket Gratis memuat
  50 orang. Berkas ini berisi {n} orang." with "Lihat paket" (submit disabled). Submit "Impor {n} orang".
- Progress: true in-progress indicator (allowed loop) + "Mengimpor… jangan tutup halaman ini.".
- Result: dialog body "Selesai: {n} orang dan {m} hubungan diimpor. {k} baris dilewati." + "Lihat di
  pohon" (filled; opens the target tree framed by first-frame rules). Import into this tree is not
  undoable: the "Ke pohon ini" option shows "Impor tidak bisa diurungkan otomatis." before submit.
- Approval mode editors: the import section is replaced by "Impor hanya bisa dilakukan admin pohon." (no
  403 after the fact).

---

## 5. The relative composer (`RelativeComposer`)

Replaces `components/relationship-form/AddRelativeForm.tsx`; also powers onboarding (9.1) and the phone
"Tambah kerabat". New files: `components/relative-composer/{RelativeComposer, KindSwitch, CoParentField,
NamesField, BirthOrderField, NameOrPerson, FamilyPreview}.tsx`, logic in `lib/composer.ts` (pure: builds the
`ChangeSet` and the preview model from `{anchor, graph, kind, values}`; unit-tested).

### 5.1 Props and state

```ts
type Kind = "parent" | "child" | "spouse" | "sibling";
interface ComposerProps {
  treeId: number; anchorId: number; kind: Kind;
  context?: { coParentId?: number; side?: "father" | "mother"; position?: number };
  writeMode: WriteMode; entitlements: Entitlements;   // from tree
  onDone(result: { applied: boolean; createdIds: number[]; requestId: number }): void;
  onCancel(): void;
}
```
State machine: `loading` (family not loaded: skeleton rows, submit disabled) → `editing` (pristine) →
`dirty` → `submitting` (submit shows spinner after 400 ms; fields read-only; Escape disabled) → `done`
(close) | `error` (back to dirty with alert) | `blocked` (plan limit: submit replaced by "Lihat paket").

### 5.2 Layout, desktop (inside the panel, 380 px; 352 at `desktop`) [PARTLY VOID → DECISIONS §9.2: widths 380/352 (now 400)]

```
┌───────────────────────────────────────────┐
│ ← Ahmad Rahman                          ✕ │ 56  view header (back = person view)
│ Tambah kerabat untuk Ahmad Rahman          │ 20/28 --font-display
│ [Orang tua][Pasangan][  Anak  ][Saudara]  │ 44  KindSwitch (segmented, 4 equal, sliding thumb)
├───────────────────────────────────────────┤ scroll area starts
│ (kind fields, section 4.1-4.4)            │ 24 px padding, 16 px between fields
│                                           │
│ ┌ Pratinjau ───────────────────────────┐  │ FamilyPreview card, 1 px --border, radius
│ │   (A)──(R)                           │  │ diagram ≤ 160 px tall
│ │     ├────┬────┬─────┐                │  │
│ │    (B)  (C)  [Citra baru]            │  │
│ │ Citra akan menjadi anak ke-3 dari    │  │ caption 16 px, 2 lines max
│ │ Ahmad & Rina.                        │  │
│ └──────────────────────────────────────┘  │
│ (proposing note, plan notice)             │
├───────────────────────────────────────────┤ sticky footer 72 px
│ Ctrl + Enter untuk menyimpan [Batal][Tambah anak] │
└───────────────────────────────────────────┘
```
- The KindSwitch changes kind **keeping typed names** (a name typed under "Anak" carries to "Saudara").
- Initial focus (`data-autofocus`): the first name field of the kind (child/sibling: the names textarea;
  parent: the first empty side; spouse: "Nama pasangan"). For child with no co-parent default (4.2 case e)
  focus goes to the "Orang tua lainnya" group.
- The preview sits **below** the fields on desktop (visible without scrolling for single-name adds at 900
  px height); while the composer is open, the canvas also scrolls (minimal pan) to keep the anchor
  visible to the left of the panel.

### 5.3 Layout, phone (full sheet)

```
┌──────────────────────────────────────┐ top = 56 (top bar stays) or 24 when keyboard open
│ ✕  Tambah kerabat           (Ahmad)  │ 56 header: close left, avatar chip of the anchor right
│ [Orang tua][Pasangan][Anak][Saudara] │ 44 (segments 87 px each at 358)
│ Pratinjau (collapsed 1 line):         │ 44 row: "Anak ke-3 dari Ahmad & Rina ▾" (tap expands the diagram)
├──────────────────────────────────────┤
│ fields (scroll)                       │
├──────────────────────────────────────┤ sticky footer 72 px, sits on visualViewport bottom
│ [Batal]          [   Tambah anak   ] │ (moves above the keyboard)
└──────────────────────────────────────┘
```
- Footer position: `bottom: calc(100% - visualViewport.height - visualViewport.offsetTop)` via a CSS
  variable updated on `visualViewport` resize/scroll (rAF-throttled).
- The preview is a one-line caption by default on phone (the diagram expands on tap) so the fields stay
  above the keyboard.
- Swipe down on the header closes (dirty guard 6.4). Back closes (history entry).

### 5.4 NameOrPerson field

A text input (48 px, 16 px) that is also a combobox over existing people (PersonPicker matcher, 6.1):
- Typing shows a dropdown (max 5 rows, 56 px each) titled "Sudah ada di pohon?" listing matches with
  disambiguators, plus a last row "Tambah ‘{typed}’ sebagai orang baru" (default highlighted). Enter with
  no arrow movement = new person (typing a name and pressing Enter never links by accident).
- Choosing an existing person turns the input into a chip "{name} · {years}" with ✕ (44) to clear.
- Excluded people (would create a cycle, direct-line spouse, already linked) appear disabled with the
  reason (14 px): "Tidak bisa: keturunan {anchor}", "Sudah menjadi {relasi} {anchor}".
- In multi-line NamesField the same detection runs per line as a lookalike note (4.2 item 7).

### 5.5 FamilyPreview

Pure SVG, drawn from the preview model, no layout engine call: up to 3 rows (parents / anchor generation /
children), boxes 88×32 px with a 14 px one-line name (truncate with ellipsis, full name in `<title>`),
gaps 8 px; existing people in `--surface-2` with `--ink-muted` text; new people with a 1.5 px
`--accent-edge` border and a "Baru" tag (12 px is not allowed: tag text 14 px, box grows to 44 px tall for
new boxes); unknown people as dashed `--placeholder-edge` boxes "belum diketahui"; adoptive/diasuh links
dashed/dotted with the same legend semantics as the canvas. More than 5 children: show the 2 nearest to
the insertion point + "+{n}" box. Caption sentence (exact copy in 4.1-4.4) is the accessible description
(`aria-live="polite"`, updates debounced 300 ms after typing stops).
States: `empty` (no names typed: caption "Tulis nama untuk melihat pratinjau." and the diagram shows the
anchor's existing family only), `ok`, `warning` (caption prefixed with the warning icon and the soft
warning text), `blocked` (plan: caption "Paket Gratis hanya sampai 4 generasi. Ini akan menjadi generasi
ke-5." and the new boxes drawn with a lock icon).
Motion: new boxes fade in (`--dur-state`) as names are typed; no movement of existing boxes.

**AC 5**
- [ ] One component handles all four kinds; `AddRelativeForm.tsx` is deleted.
- [ ] Every submit produces exactly one change request (one `POST /change-requests/`).
- [ ] The preview caption equals the toast summary semantics (same people, same relation words).
- [ ] At 390×844 with the keyboard open, the submit button is visible without scrolling.

---

## 6. Shared components and system behaviour

### 6.1 PersonPicker (and the shared matcher) [PARTLY VOID → DECISIONS §11.18: "Alm." in result rows]

File: `components/ui/PersonPicker.tsx`, matcher `lib/person-search.ts` (also used by the palette, the
composer, Merge, ChangeParents, invite "Untuk siapa", share-link root, members).
- WAI-ARIA combobox: input `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`;
  listbox rows `role="option"`; group labels via `role="group"` + `aria-labelledby` (not plain divs).
- Input 48 px, 16 px text, leading search icon, clear ✕ (44). Desktop: dropdown 360 px max height, rows
  56 px. Phone: opens as a full sheet with the input at the top.
- Row content: avatar 32 · **name** (matched part in weight 600) · nickname "“Mbah Uti”" · years
  ("1940–2015", "lahir 1965", "Alm.") · disambiguator 14 px muted: "anak {a} & {b}" or "istri {x}" or
  "Anda" for the claimed person.
- Empty query: "Anda", then "Terakhir dipilih" (5), then the anchor's close family.
- Matching: normalise both query and fields: lowercase, strip diacritics and punctuation, old spelling
  `oe→u, dj→j, tj→c, nj→ny, sj→sy, ch→kh`, then `kh→h`, collapse doubled letters ("Muhammad" = "Muhamad"),
  `y` at word end ↔ `i`. Search over name, nickname, other_names, marga, title_prefix/suffix. Rank: full
  name prefix (0) < word prefix (1) < nickname/other name prefix (2) < substring (3); ties by fewer
  generations from the anchor, then name.
- Lookalike ("Mungkin orang yang sama"): a typed new name whose normalised form equals an existing
  person's normalised name or other name, **or** matches with ≤ 1 edit on names ≥ 6 letters, excluding
  the anchor's parents, spouses, children and siblings who already have the same name **and a different
  birth year** (reused names). Shown as info (not error): icon `users` + "Mungkin orang yang sama: {name}
  ({years}) · {disambiguator}" + "Pakai orang ini" / "Bukan".
- Performance: index built once per graph version (`useMemo`), ≤ 100 ms per keystroke at 600 people on a
  4× throttled CPU.

### 6.2 DateInput (with precision)

File: `components/ui/DateInput.tsx`, logic `lib/dates.ts`. Used by PersonForm, the composer, marriage,
wafat, proposal edit-approve (B38 area), onboarding.
Layout (desktop and phone):
```
Tanggal lahir
[ Tgl ][   Bulan   ▾ ][ Tahun ]          48 px tall; widths 64 / 152 / 96 (phone: 1fr 2fr 1.4fr)
(Pasti)(Sekitar)(Sebelum)(Sesudah)(Hanya tahun)(Tidak diketahui)   chips 44 px, wrap to 2 rows on phone (no horizontal scroll)
12 Maret 1965 · Pasti                    preview 14 px muted (or the helper/error)
```
- Tgl: `inputmode="numeric"`, 1-31, auto-advance after 2 digits or a typed separator. Bulan: a button that
  opens a 3×4 grid of month names (Januari … Desember; 44 px cells), also accepts typed "3", "mar",
  "maret"; arrow keys change month. Tahun: `inputmode="numeric"`, exactly 4 digits ("Tulis tahun 4 angka,
  mis. 1965."). Paste of a full date into any segment ("12-3-1965", "12/03/1965", "12.3.1965", "12 Maret
  1965", "1965-03-12", "sekitar 1943", "± 1943", "sebelum 1945", "sesudah 1950", "setelah 1950") fills all
  segments and the chip.
- Chips map to stored precision: Pasti = `exact`, Sekitar = `about`, Sebelum = `before`, Sesudah =
  `after`, Hanya tahun = `year`, Tidak diketahui = date `null`.
- Rules (B8, "never silently store 1 Januari"):
  1. "Pasti" requires day, month and year. If only a year is filled when the user leaves the control,
     the chip switches itself to "Hanya tahun" and the preview says "Hanya tahun yang diisi, jadi
     disimpan sebagai ‘Hanya tahun’." If month + year without day: helper "Tulis tanggalnya juga, atau
     pilih ‘Hanya tahun’." (save blocked for this field only).
  2. "Hanya tahun", "Sekitar", "Sebelum", "Sesudah" accept a year alone (stored as YYYY-01-01 with that
     precision) or a full date (stored as typed). Switching to "Hanya tahun" greys out day/month
     segments but **keeps their values**; switching back restores them.
  3. "Tidak diketahui" disables the segments (values kept until the form closes) and stores `null`.
  4. Display everywhere uses `formatDate(date, precision)`: "12 Maret 1965", "1965", "± 1965" (short) /
     "sekitar 1965" (long), "sebelum 1945", "sesudah 1950"; no `toLocaleDateString` and no UTC parsing
     (parse "YYYY-MM-DD" manually; B38).
- Era hint: the month grid and an optional year list ("Pilih tahun", a scrolling list) open near
  `hintYear` = the anchor's parents' birth year + 25 (child), anchor's birth year + 25 (spouse), anchor's
  birth year − 28 (parent), else the current year − 40. Never a 527-option select.
- Validation messages: "Tanggal tidak ada di kalender." (31 Februari), "Tulis tahun 4 angka, mis. 1965.",
  soft "Tanggal ini belum terjadi."
- Accessibility: the three segments are a `role="group"` labelled by the field label; each has its own
  label ("Tanggal", "Bulan", "Tahun"); chips are a radiogroup with arrow-key navigation.
**AC 6.2**
- [ ] Typing "1943" with "Sekitar" stores `1943-01-01` + `about` and displays "± 1943".
- [ ] Pasti → Hanya tahun → Pasti restores the day and month that were typed.
- [ ] No path stores precision `exact` with a day or month the user did not enter.
- [ ] Proposal cards display dates with their precision (B38).

### 6.3 Dialog system

Files: `components/ui/Dialog.tsx` (replaces `components/Modal.tsx`), `components/ui/Sheet.tsx`
(replaces `BottomSheet.tsx` for dialogs), `components/ui/ConfirmDialog.tsx`, `lib/layers.ts` (layer stack).

Three presentations, one API (`<Dialog kind="modal|panel|sheet">`, chosen by the caller per breakpoint):

| Presentation | Used for | Desktop | Phone |
|---|---|---|---|
| Panel view | composer, edit, marriage, link, wafat, review | inside the docked panel (2.5) | full sheet |
| Modal | merge, change parents, link two people, birth order, archive list, import/export, upgrade, members/settings (pages spec), share | centred `<dialog>` 480/560/640 px, max-height 85vh, body scrolls, header and footer sticky | full sheet (or auto-height sheet when content < 60 vh) |
| Confirm | destructive or irreversible confirmations, "Buang perubahan?" | `<dialog role="alertdialog">` 420 px | auto-height sheet |

Rules:
- Modals and sheets use native `<dialog>` + `showModal()` (top layer, background inert, focus contained).
  Panel views are not modal: the canvas stays interactive.
- **Initial focus**: the element with `data-autofocus`; else the first form field; never a tab, a
  disabled control or a destructive button (B15, B20). On phone, focusing a text field is done
  synchronously inside the tap handler that opens the dialog so the keyboard opens (iOS).
- **Escape** closes only the top layer (one listener on the layer stack, not one per dialog; B16).
  System Back does the same (history entry per layer).
- **Dirty guard**: a form registers `isDirty()`. Escape, Back, backdrop tap, swipe-down, ✕, "Batal", or
  selecting another card (panel views) on a dirty form opens Confirm: title "Buang perubahan?", body
  "Isian yang belum disimpan akan hilang.", buttons "Lanjut mengisi" (focused) / "Buang" (danger). Clean
  forms close at once. Backdrop tap on a clean modal closes it; on a dirty one it asks (B17).
- Focus returns to the invoking element on close (or to the panel's primary button if the invoker is
  gone). Close button `aria-label="Tutup"` (B36).
- Layer cap: one modal + one confirm. Opening a second modal replaces the first only via explicit
  navigation ("Ganti orang tua" from the link view closes the link view first).
- Upgrade sheet on top of a form: Escape closes only the upgrade sheet; the form is intact underneath.
- Motion: modal in = opacity 0→1 + scale .97→1 + translateY 8→0 (`--dur-move`, `--ease-enter`); out =
  opacity → 0 + scale .98 (`--dur-exit`, `--ease-exit`) using `transition-behavior: allow-discrete` and
  `@starting-style`; backdrop opacity 0 → `--scrim`. Sheet in = translateY 100%→0 (`--dur-move`,
  `--ease-settle`), out translateY → 100% (`--dur-exit`, `--ease-exit`). Reduced motion: none.
**AC 6.3**
- [ ] Opening "Tambah anak" puts the caret in the names field (desktop and iOS Safari, keyboard open).
- [ ] Tab never leaves an open modal; Escape on the upgrade sheet over a form returns to the form with
  every value intact.
- [ ] Tapping outside a dirty edit form asks "Buang perubahan?" and keeps the form by default.

### 6.4 Dirty guard

Specified inside 6.3 ("Dirty guard" bullet); the section number is kept because other sections cite it.

### 6.5 Toasts and undo [PARTLY VOID → DECISIONS §9 row 12: durations]

File: `components/ui/Feedback.tsx` (rewrite of the toast part).
- Position: desktop bottom-centre of the **canvas safe viewport** (not under the panel), 24 px above the
  controls row; phone above the sheet's current top + 12 px. Width ≤ 480 px (phone: full − 24 px).
- Height 56 px min, 16 px text, leading icon by tone (check / info / alert-triangle) **plus** the text
  carries the meaning (never colour alone).
- One action max ("Urungkan", "Lihat", "Coba lagi") as a 44 px text button + close ✕ (44).
- Duration: 10 s when it has an action, 5 s otherwise; paused while hovered, focused or touched; errors do
  not auto-dismiss. Success/info `role="status"`, errors `role="alert"`.
- Stack: max 2 visible, newest at the bottom; **only the newest undoable toast shows "Urungkan"**; when a
  newer undoable toast arrives, the older one loses its button (its undo remains in Kotak masuk →
  "Riwayat" for 15 min) (V19).
- Undo mechanics: every applied change request records `{requestId, summary, at}` in an undo stack
  (session). "Urungkan" and Ctrl/⌘+Z call `api.revertChangeRequest(requestId)` **[BE-5]** for applied
  requests, `withdraw` for pending ones. On success: toast "Dibatalkan: {summary}"; if the server reports
  a partial revert: "Sebagian dibatalkan. Beberapa data sudah diubah lagi sejak itu, jadi dibiarkan."
  Ctrl/⌘+Z only acts when focus is not in a text field and the newest undoable change is < 15 min old;
  otherwise toast "Tidak ada yang bisa diurungkan."
- Undo parity table (all must have it): add parent/child/spouse/sibling, link two people, disconnect,
  co-parent "Ya", edit details, mark deceased / living, marriage edit, birth order, change parents,
  archive, restore, merge, claim release, adoption change. Not undoable (say so before): delete
  permanently, GEDCOM import into this tree, tree deletion.
- Motion: in = translateY 12→0 + opacity (`--dur-state`, `--ease-enter`); out = opacity → 0 (`--dur-exit`).

### 6.6 Save status (honest)

States (top bar item 3; phone icon):
| State | When | Shows |
|---|---|---|
| idle | no write this session | nothing |
| saving | a commit is in flight **and** ≥ 400 ms have passed | in-progress spinner (allowed loop) + "Menyimpan…" |
| saved | server acknowledged | check icon drawn once (`--dur-reveal`) + "Tersimpan"; after 4 s the text stays in `--ink-muted` |
| retrying | a commit failed with a network/5xx error; the bundle is kept and retried with backoff 2 s, 4 s, 8 s, 16 s, then every 30 s and on the `online` event, with the same idempotency key **[BE-6]** | alert icon + "Belum tersimpan, mencoba lagi" (`--danger-ink`) + "Coba sekarang" (44 px text button) |
| offline | `navigator.onLine === false` or 3 consecutive network failures | wifi-off icon + "Tidak ada koneksi" |
- A commit that never shows "saving" (answered under 400 ms) goes straight to "Tersimpan".
- The composer/editor keeps its own spinner on the submit button and stays open until the server
  answers. On a network failure the form stays open with the alert "Tidak ada koneksi. Isian Anda masih
  di sini." and "Coba lagi"; nothing is closed optimistically, nothing is claimed saved.
- Leaving the page with a bundle in `retrying`: `beforeunload` prompt (browser default text).
- Phone: the icon swaps; the text chip appears only for retrying/offline.

### 6.7 Errors: server → calm Indonesian

`lib/api.ts` `request()`: never `JSON.stringify` a body for display, strip "Change N:" prefixes, parse
non-JSON bodies safely, map by `code` first **[BE-10]**, then by HTTP status, then by known English
messages (interim regex table in `lib/errors.ts`). Unknown → generic sentence + report to
`/api/client-errors/`.

| Source (code / status / current English) | Indonesian sentence | UI |
|---|---|---|
| `cycle` / "…already {b}'s parent or ancestor (this would create a cycle)" | "{a} tidak bisa menjadi orang tua {b}, karena {b} sudah tercatat sebagai leluhur {a}." | form alert |
| `duplicate_link` / "These two people are already connected this way." | "Mereka sudah terhubung seperti ini." | form alert |
| `self_link` / "A person cannot relate to themselves." | "Pilih dua orang yang berbeda." | form alert |
| `direct_line_spouse` (V2) | "{a} dan {b} satu garis keturunan langsung, jadi tidak bisa dicatat menikah." | form alert |
| `too_many_parents` (V3) | "{b} sudah punya dua orang tua {kandung/angkat}." | form alert |
| `date_order` (V5) | "Tanggal berakhir tidak boleh sebelum tanggal mulai." / "Tanggal wafat tidak boleh sebelum tanggal lahir." | field error |
| `not_found` relationship / "relationship not found." | "Hubungan ini sudah tidak ada. Mungkin baru saja diubah orang lain." + silent refresh | toast |
| `not_found` person / "person not found." | "{name} sudah tidak ada di pohon. Mungkin baru saja diarsipkan." + refresh | toast |
| `too_many_ops` / "Too many changes in one proposal." | "Terlalu banyak perubahan sekaligus (paling banyak 50). Simpan sebagian dulu." | form alert |
| `viewer_structural` / 403 "Viewers can suggest corrections…" | "Anda hanya bisa menyarankan koreksi di pohon ini." (should never be reachable: 7.4) | toast |
| `approval_required` 403 | (handled: the UI always uses change requests) "Perubahan Anda perlu disetujui admin." | toast |
| 403 "You aren't a member of this tree." | "Anda bukan anggota pohon ini lagi." + "Kembali ke Pohon saya" | full-page state |
| `claim_taken` / "Someone has already claimed this profile." | "Profil ini sudah diakui orang lain." | toast |
| "This is already your profile." | "Ini sudah profil Anda." | toast |
| "You've already claimed a profile in this tree." | "Anda sudah mengakui satu profil di pohon ini. Lepaskan dulu kalau ingin mengganti." | toast |
| "Your profile claim is already waiting for the admin." | "Klaim Anda masih menunggu admin." | toast |
| "This proposal is already {status}." | "Usulan ini sudah {disetujui/ditolak/ditarik}." + refresh | toast |
| "Someone else has to review your own proposal." | "Usulan Anda sendiri harus ditinjau admin lain." | toast |
| "Tell the contributor why." | "Tulis alasannya. Pengusul akan melihat alasan ini." | field error |
| "Only applied changes can be reverted." | "Perubahan ini belum diterapkan, jadi tidak bisa dikembalikan." | toast |
| 402 `plan_limit` (any `limit`) | no inline text; upgrade sheet opens (7.5) | sheet |
| 401 | redirect to `/login?next={current url}`; login page line "Sesi Anda berakhir. Silakan masuk lagi." Dirty form values are saved to sessionStorage and restored on return | redirect |
| 404 tree | "Pohon ini tidak ditemukan, atau Anda belum menjadi anggotanya." | full-page state |
| 413 / photo > 5 MB | "Ukuran foto paling besar 5 MB." | field error |
| 429 | "Terlalu sering dicoba. Tunggu sebentar, lalu coba lagi." | toast |
| 5xx / non-JSON body | "Server sedang bermasalah. Perubahan belum tersimpan; kami coba lagi." (enters `retrying`) | save status + form alert |
| network failure | "Tidak ada koneksi. Perubahan belum tersimpan." | save status + form alert |
| request > 15 s | "Koneksinya lambat. Masih mencoba menyimpan…" | save status |
| anything else | "Ada yang tidak beres. Perubahan belum tersimpan." + "Coba lagi" | form alert |

**AC 6.7:** a grep for `JSON.stringify(` in display paths and for the English fallbacks listed in B36
returns nothing; a forced cycle shows the Indonesian sentence with real names.

### 6.8 Indonesian as the default language

- Locale resolution (server, in `proxy.ts`, before render): stored user choice (cookie `lang`) → the
  landing the user came from (`/` sets `lang=id`, `/en` sets `lang=en` on its auth links) → `id`. Never
  English by default (B28). `<html lang>` is rendered from that cookie on the server.
- Document title on app pages: "{tree} · Jejak Silsilah" (no English marketing title).
- Every string in the workspace comes from `lib/i18n*.tsx` with `id` as the source language; a lint/test
  fails when an English literal is rendered in `app/trees/**` or `components/**` (allow-list for brand
  names).
- Register: "Anda" everywhere (rewrite the "kamu"/"-mu" strings listed in B35). Role names: "Pemilik",
  "Kontributor", "Pembaca" (replaces "Penonton"; open question 3).
- Backend labels shown raw today (places kinds, history field names, V24/V25) move to i18n keys.

---

## 7. Proposals, roles and plan limits

### 7.1 What each role sees (no action the server would refuse)

| Role / mode | Canvas handles | Panel primary | `⋯` items | Top bar | Notice |
|---|---|---|---|---|---|
| Owner (`direct`) | 4 handles | "Tambah kerabat" | all | Undang, Bagikan | reviewer items |
| Editor `direct` | 4 handles | "Tambah kerabat" | all but owner items | Undang, Bagikan | own decisions |
| Editor `trusted` | 4 handles | "Tambah kerabat" | destructive items hint "Perlu persetujuan admin" | same | same |
| Editor `propose` | 4 handles labelled the same; composer and forms say "Kirim usulan" before typing | "Tambah kerabat" | items that propose say so in a 14 px hint "Diajukan untuk ditinjau" | same + chip "Perlu persetujuan" next to the tree name (tooltip "Perubahan Anda ditinjau admin sebelum tampil.") | own pending/decisions |
| Editor over plan editor limit (`null`) | none | "Sarankan koreksi" | "Buka profil lengkap" only | chip "Hanya bisa menyarankan" | priority 6 notice once per session; "Kenapa?" opens: "Paket pohon ini belum termasuk kontributor, jadi untuk sementara Anda bisa menyarankan koreksi. Admin pohon bisa meningkatkan paket. Tidak ada data yang hilang." (B11) |
| Viewer | none | "Sarankan koreksi" | "Buka profil lengkap" | chip "Hanya melihat" | claim notice |
| Claimant on own person (any role) | as role | "Ubah data saya" (applied directly, `classify`) | as role | as role | — |

### 7.2 The author's pending items and inline owner review

- **Ghosts** (7.3) mark every pending item on the canvas.
- **Panel strip** (selected person has pending items): 48 px row inside the panel's padding (V3, V4):
  hourglass icon + "1 usulan untuk {name}" + "Tinjau ›" (reviewer) / "Lihat ›" (author).
- **Review block** (reviewer, panel `review` view; phone half sheet): compact ProposalCard: status line
  "Menunggu persetujuan" (icon + text), title ("Tambah anak Citra: Kirana"), meta "Dari {member name}
  (Kontributor) · {relative time}", context line for new people "Anak {Citra} & {Dimas}, adik {Joko}" (fixes
  "no context"), op rows (old struck → new, dates with precision), author note "Catatan dari {name}",
  thread. Actions: "Setujui" (filled) · "Tolak" (outlined danger) · `⋯` "Ubah lalu setujui", "Simpan sebagai
  versi lain", "Tanya dulu". Five buttons become two + menu.
- **Kotak masuk → Usulan** (dialog 640 px; phone full sheet): real `Tabs` "Menunggu ({n})" · "Riwayat" ·
  (authors) "Usulan saya". A person filter shows as a removable chip "Untuk {name} ✕" (B41). Card actions
  as above; "Lihat di pohon" (text button) closes the dialog and selects/centres the ghost.
- **Author actions**: "Ubah usulan" (opens the same form pre-filled; saves with `PATCH
  /change-requests/{id}/`, B39), "Tarik usulan" (confirm "Tarik usulan ini? Anda bisa mengirim ulang
  nanti." / "Batal" / "Tarik usulan"), "Balas" (not "Tanya dulu"), "Ingatkan admin lewat WhatsApp".
- **Decisions for authors** (B40): Kotak masuk lists "Usulan Anda disetujui: {title}" / "Usulan Anda
  ditolak: {title}. Alasan: {reason}" with an unseen count; seen-state stored per tree in localStorage
  (last seen timestamp); decided requests fetched with the existing list endpoint filtered by author.
  Poll pending/decided every 60 s while the tab is visible and on window focus.
- Rejection reason input: "Kenapa ditolak? Pengusul akan melihat alasan ini." (required).

### 7.3 Ghosts

- New person pending: ghost card (`--pending-tint` fill, 1.5 px dashed `--pending-edge`, hourglass icon,
  sublabel "Menunggu persetujuan" on its own line so it never truncates (V8)); its links dashed
  `--pending-edge`. Pending field edit on a real person: badge (20 px disc with count **and** hourglass)
  at the card's top-right, aria "1 usulan perubahan".
- Pending archive/unlink: the real card/link stays, with the hourglass badge and, on the link, a dashed
  overlay; panel strip explains "Usulan mengarsipkan {name} menunggu admin".
- Approved (seen on refetch): ghost → real in place (10.7), toast for the author "Usulan disetujui:
  {title}". Rejected/withdrawn: ghost leaves (10.3).

### 7.4 Revert

- Reviewers: Riwayat rows "Kembalikan" with the existing confirm copy (editor.md 2.18).
- Authors: their own applied requests are revertable for 15 min **[BE-5]** from the toast, Ctrl/⌘+Z, and
  Riwayat ("Urungkan" on their rows while < 15 min). After 15 min only reviewers can revert.

### 7.5 Plan limits shown before the user tries

Source of truth: `tree.entitlements` (from `billing.entitlements`; never hard-coded numbers in the UI).
- Top bar plan chip (2.2) and phone `⋯` usage row.
- Canvas handles lock when the action would exceed a limit (people: count at max; generations: adding a
  parent above the top generation or a child below the bottom one when the tree is at max generations,
  computed with `lib/generations.ts`).
- Composer, live: remaining people `r = max_people − people_count`. If the typed names need more than
  r new people: the submit is replaced by "Lihat paket" (outlined) and the plan notice in the form:
  "Paket Gratis memuat {max} orang. Sisa {r} tempat, Anda menulis {n} nama." Generations: preview state
  `blocked` (5.5) + notice "Paket Gratis sampai {g} generasi. Ini akan menjadi generasi ke-{g+1}." Both
  notices end with "Tidak ada data yang dihapus."
- A tree already over a limit (lapsed plan): editing existing people stays open; only growth is locked.
- Server 402 anyway (race): upgrade sheet on top, form intact.
- Upgrade sheet copy unchanged (editor.md 3.3, kept); buttons "Nanti saja" · "Patungan keluarga" ·
  "Lihat paket" (filled).
**AC 7:** an editor in approval mode, a viewer and an over-limit editor each see zero controls that lead
to a 403; a Gratis tree at 50 people shows locked handles before any tap.

---

## 8. Keyboard and command palette

### 8.1 Shortcuts (desktop)

Single-letter shortcuts are active only while focus is inside the canvas or the person panel and not in a
text field (WCAG 2.1.4 "active only on focus"). The help popover ("Pintasan keyboard", `?`) lists them.

| Key | Action | Copy in help |
|---|---|---|
| Ctrl/⌘ K, `/` | Open palette | "Cari orang atau tindakan" |
| ↑ / ↓ | Parent / child of the focused card | "Orang tua / anak" |
| ← / → | Neighbour in the same row | "Generasi yang sama" |
| Home | Go to "Anda" (claimed person) | "Ke diri Anda" |
| End | Go to the lineage root | "Ke leluhur garis ini" |
| Enter / Space | Select focused card (opens panel) | "Pilih orang" |
| Shift Enter | Open full profile | "Buka profil lengkap" |
| T | Tambah kerabat (composer, last kind) | "Tambah kerabat" |
| O / P / A / S | Composer: Orang tua / Pasangan / Anak / Saudara | "Tambah orang tua, pasangan, anak, saudara" |
| U | Ubah detail | "Ubah detail" |
| W | Tandai wafat | "Tandai wafat" |
| Delete / Backspace | Arsipkan (with undo) | "Arsipkan" |
| Ctrl/⌘ Z | Urungkan the newest own change (< 15 min) | "Urungkan" |
| C | Centre the selected person | "Pusatkan" |
| + / − | Zoom in / out | "Perbesar / perkecil" |
| 0 | Fit (Sesuaikan layar) | "Sesuaikan layar" |
| 1 / 2 / 3 / 4 | View: Garis keturunan / Semua / Leluhur / Keturunan | "Ganti tampilan" |
| F | Fold/unfold the focused couple's children | "Ciutkan / buka anak" |
| I | Kotak masuk | "Kotak masuk" |
| ? | Shortcut help | "Pintasan keyboard" |
| Esc | Close top layer; else clear selection | "Tutup" |
| Ctrl/⌘ Enter (in forms) | Submit | "Simpan" |
| Arrows (canvas focused, no card) | Pan 80 px (Shift: 320) | "Geser" |
Help footer line: "Seret untuk menggeser · Ctrl + gulir atau cubit untuk memperbesar · ketuk dua kali
untuk mendekat". Key caps show "Ctrl" or "⌘" by OS.

### 8.2 Palette commands

Group "Tindakan untuk {name}" (selection, editors): "Tambah anak untuk {name}" · "Tambah pasangan untuk
{name}" · "Tambah orang tua untuk {name}" · "Tambah saudara untuk {name}" · "Ubah {name}" · "Tandai {name}
telah wafat" / "Tandai {name} masih hidup" · "Ganti orang tua {name}" · "Urutan lahir anak {name}" ·
"Gabungkan {name} dengan…" · "Hubungkan {name} dengan…" · "Arsipkan {name}" · "Pusatkan pada {name}" ·
"Buka profil {name}". Viewers: "Sarankan koreksi untuk {name}", "Buka profil {name}".
Group "Pohon": "Tambah orang tanpa hubungan" · "Hubungkan dua orang" · "Kotak masuk" · "Usulan" · "Orang
yang diarsipkan" · "Impor & ekspor" · "Tempat & asal" · "Cetak" · "Reuni" · "Paket & pembayaran" · "Undang
keluarga" · "Bagikan pohon" · [owner] "Anggota & pengaturan" · "Ganti nama pohon".
Group "Tampilan": "Tampilan: Garis keturunan / Semua / Leluhur / Keturunan" · "Sesuaikan layar" ·
"Pusatkan pada saya" · "Ciutkan semua" / "Buka semua" · "Tema gelap" / "Tema terang" · "Bahasa: English".
Each action row shows its shortcut key cap on desktop. The preposition is "untuk" everywhere (editor.md
4.3).

---

## 9. States

### 9.1 First-run empty tree (onboarding that builds the first family)

Shown when the graph has loaded and the tree has 0 people, for editors and the owner. Viewers see: "Pohon
ini masih kosong. Pemilik pohon sedang menyiapkannya." (no call to action).
Layout: the canvas shows a faint outline of a 3-generation family (placeholder boxes in
`--placeholder-edge`, decorative, `aria-hidden`) and, centred in the safe viewport, a card 440 px wide
(phone: the full sheet at half snap) titled "Mari mulai dari Anda" with body "Tulis nama Anda, lalu orang
tua Anda. Pohon akan tumbuh di belakang kartu ini." and the steps below. The panel is hidden.
Steps (one at a time inside the card; "Langkah {i} dari {n}" where n counts only steps that will be shown):
1. "Siapa nama Anda?" Nama (data-autofocus) + "Jenis kelamin" segmented. Buttons "Lanjut" (filled) and text
   button "Saya mulai dari orang lain" (switches the person to "Siapa orang pertama di pohon ini?" with no
   claim). On save: create + **claim** (owner: applied) the person; the card appears behind with the
   arrive motion.
2. "Siapa orang tua Anda?" Ayah, Ibu (+ "sudah wafat" chips), toggle "Mereka menikah" (on). "Lewati" /
   "Lanjut".
3. "Siapa orang tua ayah Anda?" Kakek, Nenek (only if a father was given), chips "Sudah wafat" **default
   on** for grandparents (helper "Kami tandai sudah wafat; ubah kalau masih hidup."). "Lewati" / "Lanjut".
4. "Siapa orang tua ibu Anda?" (only if a mother was given), same.
5. "Saudara kandung Anda?" names textarea + parser (birth order: "Anda anak ke-berapa?" number field,
   optional). "Lewati" / "Selesai".
Done: "{n} orang, {g} generasi. Pohon Anda sudah berdiri." body "Pilih siapa saja di pohon untuk menambah
orang tua, pasangan, anak, atau saudara." buttons "Undang keluarga" (outlined) / "Lihat pohon saya"
(filled). (Fixes B34 promise.)
Rules: each step is one change request (undoable); approval-mode editors see the same steps with "Kirim
usulan" and the ghosts; plan limits checked per step; the camera uses minimum reveal after each step (no
re-frame); the card never covers the person it is talking about (on desktop it moves to the right side
of the safe viewport after step 1; on phone it is the sheet).
**AC 9.1:** creating a tree and finishing all steps yields a claimed "Anda", grandparents marked wafat,
the relation chips ("Ayah Anda") visible in the panel, ≤ 12 taps for 7 people.

### 9.2 Loading (tree-shaped skeleton)

- Never show the empty state or onboarding while loading (V21). From navigation until the graph
  arrives: top bar with the tree name from the trees-list cache (else a 160×20 skeleton bar), canvas
  skeleton = one couple (2 boxes at card size), a stem and bar, 3 children, 2 grandchildren under the
  middle child, centred in the safe viewport, boxes in `--skeleton` with the 1.4 s shimmer (allowed loop;
  under reduced motion a static fill), and the panel skeleton (avatar circle, 2 text bars, 4 chip rows).
  `aria-busy="true"` on the canvas, visually hidden live text "Memuat pohon…".
- When the graph arrives: skeleton fades out (`--dur-exit`), real cards fade in (`--dur-state`) with
  **no** staggered build-up (the reveal choreography belongs to the share page only).

### 9.3 Error (tree could not load)

Full canvas state, centred, 440 px: icon `alert-triangle`, title by case: 404/403 "Pohon ini tidak bisa
dibuka." body "Pohon ini tidak ditemukan, atau Anda belum menjadi anggotanya." button "Kembali ke Pohon
saya"; network/5xx "Pohon belum bisa dimuat." body "Periksa koneksi Anda, lalu coba lagi." button "Coba
lagi" (filled). Never the onboarding underneath; never raw text.

### 9.4 Offline

- Canvas, panel and search keep working on the loaded graph. Top bar shows "Tidak ada koneksi" (6.6).
- Opening a write form offline is allowed; the submit reads "Simpan" as usual; on submit offline the form
  stays open with "Tidak ada koneksi. Isian Anda masih di sini." + "Coba lagi". On `online`, a toast "Koneksi
  kembali." and any `retrying` bundle is sent.
- Photo uploads offline: disabled with helper "Butuh koneksi untuk mengunggah foto."

### 9.5 Read-only viewer

As 7.1. Canvas shows no handles, no fold-safety differences, chip "Hanya melihat". Living people are
redacted by the server (names visible); the panel shows "Detail pribadi disembunyikan." where redacted
fields would be (one line, not per field). "Sarankan koreksi" opens the edit view in suggestion mode:
title "Sarankan koreksi untuk {name}", footer "Kirim saran", helper "Admin akan meninjau saran Anda."

### 9.6 600-person tree

- Data: one graph request **[BE-4]** (no 100-item cap; model B1). Target: first cards ≤ 1.5 s after the
  response on a mid-range Android; layout ≤ 150 ms at 4× CPU throttle.
- Default view "Garis keturunan" with auto-fold; LOD + culling (3.2, 3.5); minimap drawn once to a
  `<canvas>` per layout version.
- Search is the main navigation: the palette's people results and Home/End keys.
- "Semua" view on > 300 people shows a notice chip "Pohon besar: {n} orang. Gunakan pencarian atau garis
  keturunan untuk lebih mudah." (dismissible), never a 15 % confetti row.
- **AC 9.6:** Uji 9 (595 people) loads all 595 people; pan stays ≥ 45 fps on the reference Android; every
  person is findable by name in the palette.

---

## 10. Motion catalogue [PARTLY VOID → DECISIONS §7, §11.11: token values, staggers, rows 10.6, 10.10, 10.19, 10.22, arrive ring]

Tokens (values in DECISIONS.md; proposed defaults from the sibling standard): `--dur-press` 120 ms,
`--dur-state` 200 ms, `--dur-move` 320 ms, `--dur-exit` 200 ms, `--dur-camera` 360 ms, `--dur-reveal`
600 ms, `--dur-arrive` 1200 ms; `--ease-calm` cubic-bezier(0.2,0,0,1), `--ease-enter`
cubic-bezier(0.05,0.7,0.1,1), `--ease-exit` cubic-bezier(0.3,0,0.8,0.15), `--ease-settle` (≤ 2.4 %
overshoot, sheets and switches only). Stagger 40 ms, max 4 items then the rest together; no sequence
longer than 1.4 s.

Implementation rules: card slots are positioned with `transform: translate(x, y)` (not left/top,
tree.md 2.12); a class `is-relayout` on the world element enables `transition: transform var(--dur-move)
var(--ease-calm)` on slots for 400 ms after a data/fold change only (never during initial render, gesture
or view switch). Links whose `d` changed crossfade (old path clone fades out `--dur-exit`, new path fades
in `--dur-state` after a 160 ms delay); links that are new draw once. Any new transition interrupts the
previous from its current value (CSS does this natively for transitions; for the arrive ring, restart by
removing/adding the class in the next frame). Reduced motion: global rule (playbook 2.1) = final state at
first paint; no inertia; camera jumps.

| # | What | Property | Duration | Curve | Trigger | Interruptible | Reduced motion end state |
|---|---|---|---|---|---|---|---|
| 10.1 | Person arriving (add, approved ghost from another user, restore) | opacity 0→1, transform translate(±12 px toward its relation: from above for children, from below for parents, from the anchor side for spouses and siblings) + scale .96→1 | `--dur-move`, start delay 120 ms (after neighbours begin to slide) | `--ease-enter` | commit applied, refetch shows new id | yes (a newer relayout retargets) | card in place, no ring |
| 10.1b | Arrive ring on new/changed card | `::after` ring opacity 0→1→0 and scale 1→1.04 | `--dur-arrive`, once | `--ease-calm` | same; also on "jump" reveals | yes | none |
| 10.1c | New chip in the panel | background `--accent-tint` → transparent | `--dur-arrive` | `--ease-calm` | same | yes | final colour |
| 10.2 | Re-layout (siblings make room, reorder, change parents, fold neighbours) | transform translate | `--dur-move` | `--ease-calm` | layout change with `is-relayout` | yes | final positions |
| 10.3 | Person leaving (archive, disconnect out of view, rejected ghost, merged copy) | opacity →0, scale →.96 | `--dur-exit`; neighbours start sliding 120 ms later | `--ease-exit` | commit applied | yes | removed |
| 10.4 | View switch | old cards opacity →0 (`--dur-exit`), new cards opacity 0→1 (`--dur-state`); anchor compensation keeps the selected person still | as listed | exit/enter | view change | yes | new view at once |
| 10.5 | Fold / unfold | fold: children opacity →0 + scale .9 toward the pill (transform-origin = pill centre), then pill fades in; unfold: reverse, children staggered 40 ms (max 4) | `--dur-state` | exit / enter | pill tap, F, collapse/expand all | yes | final |
| 10.6 | New lines drawing | `stroke-dashoffset` 1→0 with `pathLength=1` (paint-only exception shared with nusantara `.draw`; if DECISIONS forbids it, opacity 0→1) | `--dur-reveal` after 80 ms | `--ease-calm` | link created | yes | drawn |
| 10.7 | Ghost approved | border-colour and fill colour to real card values, dashed→solid (swap class mid-way at 50 %), hourglass and "Menunggu persetujuan" fade out, then 10.1b ring | `--dur-state` + ring | `--ease-calm` | refetch shows approval | yes | real card |
| 10.8 | Reorder in the birth-order dialog | rows transform translateY (FLIP) | `--dur-state` | `--ease-calm` | drag or ▲▼ | yes | final order |
| 10.9 | Selection ring | border colour + ring opacity 0→1 | `--dur-press` | `--ease-calm` | select | yes | selected style |
| 10.10 | Hover family highlight (mouse) | opacity of non-family to .32, link colour | `--dur-state` | `--ease-calm` | pointerenter (mouse) | yes | final |
| 10.11 | Camera pan/zoom/centre (programmatic) | world transform | `--dur-camera` (instant for > 3 viewport jumps + ring) | `--ease-calm` | 3.3 triggers | yes (reads current matrix) | jump |
| 10.12 | Camera gestures | world transform | none (follows input), inertia decay 325 ms τ | physics | pointer/wheel | always | no inertia |
| 10.13 | Add handles | opacity | out `--dur-press`, in `--dur-state` after 150 ms idle | calm | gesture start/end | yes | shown when idle |
| 10.14 | Docked panel first appearance | translateX 12→0 + opacity | `--dur-move` | `--ease-enter` | first selection | yes | shown |
| 10.15 | Panel view switch / person change | content opacity 0→1 (old content swapped instantly) | `--dur-state` | `--ease-calm` | view/selection change | yes | shown |
| 10.16 | Phone sheet snap | translateY | `--dur-move` | `--ease-settle` | release / programmatic | yes (finger takes over) | snapped |
| 10.17 | Dialog / sheet open-close | 6.3 | in `--dur-move`, out `--dur-exit` | enter / exit | open/close | yes | open/closed |
| 10.18 | Toast | 6.5 | in `--dur-state`, out `--dur-exit` | enter / exit | toast | yes | shown |
| 10.19 | Save status | text colour crossfade; check icon stroke draws once | `--dur-state`; check `--dur-reveal` | calm | state change | yes | final icon |
| 10.20 | Segmented thumb (KindSwitch, view switcher, chips) | thumb transform translateX | `--dur-state` | `--ease-settle` | selection | yes | final |
| 10.21 | LOD content change | card content opacity crossfade | `--dur-state` | calm | LOD change at gesture end | yes | final |
| 10.22 | Skeleton | shimmer background-position loop 1.4 s (allowed loop) | 1.4 s | linear | loading | n/a | static fill |
| 10.23 | Disclosure (edit view sections) | height snaps; content opacity 0→1 | `--dur-state` | calm | toggle | yes | open |
Never: count-ups, bounce, shake on error, confetti, loops besides 10.22 and true in-progress spinners,
animating width/height/top/left, blocking input during any animation.

**AC 10:** with motion on, after "Tambah 3 anak" a 4-frame capture (0/150/400/900 ms) shows siblings
sliding, new cards fading in from above, no camera jump, the anchor still; with
`prefers-reduced-motion: reduce` the 0 ms frame already shows the final layout.

---

## 11. Accessibility

### 11.1 Focus order (desktop workspace)

Skip link "Lewati ke pohon" (first Tab) → top bar left to right (2.2 order) → canvas chrome (view
switcher, line pill, notice chip) → canvas (one Tab stop: roving tabindex on the active card) → add
handles of the selected card (Tab order: Orang tua, Pasangan, Anak, Saudara) → fold pill/toggles of the
active card (separate buttons, **not nested** inside the card: fixes nested-interactive and the
`tabIndex=-1` toggles) → canvas controls → minimap toggle → panel (head, primary, Ubah, ⋯, rows) → toasts
region. Opening a panel view moves focus to its `data-autofocus` element; closing returns it.

### 11.2 Card accessible names [PARTLY VOID → DECISIONS §11.18: "Almarhum {name}"]

`aria-label` built by `cardLabel(person, ctx)`:
- Living: "{name}, {laki-laki|perempuan}, lahir {year}, anak ke-{n}, menikah dengan {spouse}" →
  "Ahmad Rahman, laki-laki, lahir 1965, anak ke-1, menikah dengan Rina".
- Deceased: "Almarhum Bapak Rahman, 1940 sampai 2015" / "Almarhumah Ibu Siti, sekitar 1943 sampai 2020".
- Pending: "{name}, menunggu persetujuan".
- Adopted: "…, anak angkat {a} dan {b}".
- Placeholder: "Ayah Ahmad, belum diketahui".
- Selected state via `aria-pressed="true"` (cards remain `role="button"`); the canvas wrapper is
  `role="group"` `aria-label="Pohon keluarga {tree}"` with `aria-describedby` pointing to visually hidden
  instructions "Gunakan panah untuk berpindah antar orang. Enter untuk memilih. Tanda tanya untuk daftar
  pintasan."
- Live region (polite): on selection "Dipilih: {name}, anak {a} dan {b}."; after a save the toast
  summary; on view switch "Tampilan: {view}, {n} orang."

### 11.3 Tree keyboard model

Roving tabindex (existing) + 8.1 keys. Moving focus never changes selection until Enter/Space (so screen
reader users can explore); with a mouse, click selects. Arrow navigation follows the visual layout; ↑ with
two parents goes to the parent nearest in x; ↓ with children goes to the child nearest in x. Focused card
gets the focus ring `--focus-ring` (3 px, ≥ 3:1 against canvas and card) in addition to selection.

### 11.4 Targets, text, contrast [PARTLY VOID → DECISIONS §5.5, §8.2, §11.18: 44 px targets, "Alm.", hourglass]

- All controls in the workspace ≥ 44×44 CSS px (48 for primary buttons and list rows); canvas hit areas
  ≥ 44 screen px at every zoom (3.5, 3.7).
- Inputs and body text 16 px (no iOS zoom, B23); UI text ≥ 14 px; nothing at 11-12 px (fold pills, badges,
  key caps included).
- Tree lines, card borders, control borders ≥ 3:1 (values in DECISIONS); status never by colour alone
  (deceased "Alm.", pending hourglass + text, adopted "angkat" text in panel and legend, gender also in the
  card label text for screen readers).
- 200 % text zoom: the panel and dialogs reflow to one column, no horizontal scroll at 1280 px window;
  the top bar collapses items into `⋯` (same rules as phone) when its contents overflow; canvas card text
  scales with the camera (users can zoom the canvas), so browser text zoom affects chrome and panel only.
- Toasts with actions pause on hover/focus (WCAG 2.2.1); undo via Ctrl/⌘+Z for keyboard users.
- Drag alternatives: birth order (▲▼ and keyboard drag), sheet (buttons "Perbesar panel" in the handle
  for screen readers: the handle is a button cycling snaps), canvas pan (keys).

---

## 12. Bug map and acceptance summary

### 12.1 editor.md section 8, every bug → fix location

| Bug | Fixed by |
|---|---|
| B1 camera re-frames after every save | 3.3 (never re-frame, anchor compensation), 3.4 minimum reveal |
| B2 panel relatives stale | 2.5 (refetch on dataVersion, stale-while-revalidate), 4.0 data refresh |
| B3 child defaults to all spouses | 4.2 item 1 (single co-parent, default rules) |
| B4 sibling with no parents orphaned | 4.4 item 1 (placeholder parents or required parent name) |
| B5 multi-add numbers new children first | 4.2 item 6 `planBirthOrder` |
| B6 lookalike link drops other names | 4.2 item 7, 5.4 |
| B7 submit before relatives load | 5.1 `loading` state, 4.2 item 1 |
| B8 precision toggle destroys data / fake 1 Januari | 6.2 rules 1-3 |
| B9 undo of disconnect drops end_reason | 4.0 (`relink` carries all fields), 4.11, [BE-1] |
| B10 "Tandai masih hidup" keeps death date | 4.5 reverse flow |
| B11 lapsed/Gratis editors get failing UI | 7.1 row `null` |
| B12 reversed duplicate spouse edges | 4.13 client check, [BE-11] V1 |
| B13 initial selection alphabetical; profile return resets | 3.4 first frame target order, `?p=` + session camera |
| B14 refetch everything, people twice | 4.0 data refresh, [BE-4] |
| B15 Modal steals focus from autoFocus | 6.3 initial focus |
| B16 Escape closes all stacked modals | 6.3 layer stack |
| B17 outside tap / Escape discards forms | 6.3 dirty guard |
| B18 no focus trap / inert | 6.3 native `<dialog>` |
| B19 palette behind modal; ⌘K on Windows | 2.4, 2.2 item 5 |
| B20 archived modal focuses delete first | 4.7 |
| B21 no pinch zoom | 3.6 two-finger |
| B22 trackpad scroll zooms | 3.6 wheel mapping |
| B23 iOS zoom on 15 px inputs | 11.4 (16 px) |
| B24 panel ⋯ clipped in sheet | 2.5 (action sheet on phone) |
| B25 FAB adds unconnected person | 2.5 (no FAB; "Tambah kerabat" in peek) |
| B26 no "+ Saudara"; "+ Orang tua" with 2 parents | 3.7 handles, 4.1 item 7 |
| B27 Enter never submits names | 4.2 submit rules |
| B28 app defaults to English | 6.8 |
| B29 raw/English errors | 6.7, [BE-10] |
| B30 plan-limit double messaging | 4.0, 7.5 |
| B31 no success toast / undo for adds and links | 4.0, 6.5 parity table |
| B32 duplicate proposal hint | 4.0 note rendered once |
| B33 wrong add-relative subtitle | 5.2 header copy |
| B34 guided done promises "+ saudara" | 9.1 done copy, 3.7 Saudara handle |
| B35 mixed kamu/Anda | 6.8 register |
| B36 English fallbacks | 6.7, 6.8 |
| B37 English spouseNth / shorthand hint | 6.8 (i18n pass; EN: "1st", "2nd"; EN hint "Add M or F after a name") |
| B38 proposal dates ignore precision, UTC | 6.2 rule 4, 7.2 |
| B39 authors can't edit pending | 7.2 author actions |
| B40 no decision notice | 7.2 decisions, 2.6 priority 4 |
| B41 hidden person filter | 7.2 filter chip |
| B42 viewers can't suggest from workspace | 2.5 primary for viewers, 9.5 |
| B43 "Ini saya" on deceased; unlink unconfirmed | 4.12 |
| B44 join decline icon-only, no note | pages spec (Kotak masuk item opens the join review: "Tolak" with optional note "Alasan (opsional)" + confirm) |
| B45 revoke/rename without error handling | 6.7 (every call through `request()` + toast), pages spec |
| B46 no photo removal | 4.6 item 8 |
| B47 approval toggle saves silently | pages spec (settings: toast "Pengaturan disimpan") |

Capture-app visual bugs owned here: V1 (4.16), V2 (canvas `overflow: hidden`, chrome above canvas;
2.3), V3/V4 (7.2 strip and review block padding), V5 (4.3 three-option segmented), V6 (2.5 no edit mode),
V7 (3.7), V8 (tree spec card + 7.3 sublabel line), V9 (2.3 safe viewport), V10 (3.3 collapse-all fits),
V11 (2.3 line pill), V12/V13 (5.3, 6.2 phone layout), V14 (4.6 sticky inside panel), V15 (2.5), V16 (2.4),
V19 (6.5), V20 (9.1), V21 (9.2), V26 (4.6, 4.19), V27 (4.16), V29 (2.2), V30 (2.5 life line), V35 (3.1),
V36 (2.5 panel tab).

### 12.2 Acceptance checklist index

Each flow's **AC** block above is part of its phase's definition of done: 2.1, 2.4, 2.6, 3.2, 3.4, 3.5,
3.7, 4.1-4.16, 5, 6.2, 6.3, 6.7, 7, 9.1, 9.6, 10. Global checks for every phase:
- [ ] No English string, raw JSON or "Change N:" visible in an Indonesian session.
- [ ] Every control ≥ 44 px; every input 16 px.
- [ ] Each screen has at most one filled button.
- [ ] Reduced motion shows final states at first paint.
- [ ] One `POST /change-requests/` per user action; every applied action has "Urungkan".
- [ ] The camera transform is unchanged by any save (except minimum reveal for new people).

---

## 13. Backend dependencies and build order

### 13.1 Backend items

| Id | Change | Model audit ref | Needed by |
|---|---|---|---|
| BE-1 | `Relationship.start_date_precision`, `end_date_precision`; `end_reason` accepted on create and kept on revert; `ChangeSet.link/relink` send them | S1, B2 | 4.3, 4.11, 4.15, 6.2 |
| BE-2 | `Relationship.nonbio_kind` ("" / adopted / raised) + V4 | S2 | 4.1, 4.2, 4.14 |
| BE-3 | `GET /people/{id}/family/` (D1 shape: kinds, sibling classes, elder, twins, marriage order/status) | D1, D3, D4, D5 | 2.5 panel |
| BE-4 | `GET /trees/{id}/graph/` unpaginated compact graph (redacted by role) | B1 | 4.0, 9.6 |
| BE-5 | Authors may revert their own applied change request for 15 min (`views.py:31-33`, `services.revert`) | editor 12.8 | 6.5 undo parity |
| BE-6 | `idempotency_key` on `POST /change-requests/` (unique per tree+author, 24 h) | — | 6.6 retry |
| BE-7 | `Person.twin_group` | S4 | 4.2 twin toggle, 4.9, 4.10 |
| BE-8 | `Person.is_placeholder` (+ excluded from search, claims, duplicates; billing count decision) | S3 | 4.4 no-parent siblings, 4.1 "tidak diketahui" |
| BE-9 | GEDCOM dry-run (`POST …/gedcom/?dry_run=1` → counts, warnings), PEDI/MARR/DIV/precision | B14 | 4.19 |
| BE-10 | Stable error `code`s on validation errors (table 6.7) | editor 12.4 | 6.7 |
| BE-11 | Validations V1-V5 in `Relationship.clean()` (+ report-only audit command first) | V1-V5 | 4.x validation |

### 13.2 Suggested phases (for round 4)

1. **Foundations**: tokens and motion utilities (from DECISIONS), dialog system (6.3), toast rewrite (6.5),
   error layer (6.7 client side), Indonesian default (6.8), 16 px inputs. BE-10, BE-4.
2. **Camera and canvas**: transform pipeline, inputs, LOD, safe viewport, handles, never-re-frame,
   transform-positioned slots, relayout motion (3, 10.1-10.13). Harness checks for LOD and fps.
3. **Panel and phone sheet**: panel views, quick facts, family rows (BE-3), notices/Kotak masuk replacing
   banners, phone sheet snaps and Back (2.5, 2.6).
4. **Composer**: `RelativeComposer`, NameOrPerson, PersonPicker, DateInput, `planBirthOrder`, preview
   (4.1-4.4, 5, 6.1, 6.2). BE-1, BE-2, BE-11.
5. **Remaining flows**: wafat, edit view, marriage, link view/adoption, change parents, birth order, merge,
   link two people, archive/restore, claim, GEDCOM (4.5-4.19). BE-5, BE-6, BE-7, BE-8, BE-9.
6. **Proposals and roles**: 7.1-7.5, ghosts motion, author editing, decisions.
7. **States and polish**: onboarding, skeleton, error, offline, 600-person checks, shortcuts and palette,
   accessibility audit (8, 9, 11), then the bug-map sweep (12).

### 13.3 Open questions for the owner [PARTLY VOID → DECISIONS §10, §11.13: answered]

1. Should divorce (`end_reason`) and adoption be hidden from anonymous share-link visitors and viewers
   for living people (model B15)? Default in this spec: shown to members, hidden on public links.
2. Do placeholder people ("Ayah Ahmad, belum diketahui") count toward the 50-person Gratis limit?
   Suggested: no (change only in `billing.entitlements`).
3. Rename the viewer role "Penonton" to "Pembaca" (or "Hanya melihat")?
4. Month-and-year dates ("Maret 1965") need a new precision value `month`; add it now or keep "Tulis
   tanggalnya juga, atau pilih ‘Hanya tahun’."?
5. Mouse wheel pans (Figma model) in this spec; some older laptop users expect wheel = zoom. Keep pan?
6. Rujuk (remarrying the same person) stays one marriage edge with status "Masih menikah" and a note;
   acceptable, or should marriages get periods?
