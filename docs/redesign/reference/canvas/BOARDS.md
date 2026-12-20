# BOARDS: round-3 canvas board plan (Jejak Silsilah, "Buku Terang")

Who reads this: the nine builder agents of round 3 (batches B1-B9) and the lead who assembles the canvas.
Each builder reads only: §0, §1, its own batch section (§2-§10), the DECISIONS.md sections its section lists,
`wf2/tokens.css`, `design-type/BRIEF.md`, `wf3/ASSETS.md` and the kit README (`docs/redesign/reference/kit/README.md`).
Spec sections are listed per board for extra detail only; never read a heading marked [VOID ...].

Paths: `S` = `(the design session's scratch folder, not in the repo)`. DECISIONS = `docs/redesign/DECISIONS.md`.

Binding order: DECISIONS.md (§11 included) > this file > the specs. Where this file had to choose because
DECISIONS is silent, the choice is listed in §12 ("Gaps and choices") and the board section says so.

---

## 0. Global rules (every builder)

### 0.1 Canvas pages and fixed board order

`order` in canvas.json is exactly this list (back to front); `Main.dc.html` is first.

| # | File | Page id | Page name | Batch |
|---|---|---|---|---|
| 1 | Main.dc.html | arah | Arah desain | B1 |
| 2 | Fondasi.dc.html | arah | Arah desain | B1 |
| 3 | Gerak.dc.html | arah | Arah desain | B2 |
| 4 | Merek.dc.html | arah | Arah desain | B1 |
| 5 | Landing.dc.html | depan | Halaman depan | B3 |
| 6 | Landing-phone.dc.html | depan | Halaman depan | B3 |
| 7 | OG.dc.html | depan | Halaman depan | B3 |
| 8 | Workspace.dc.html | editor | Editor | B4 |
| 9 | Workspace-phone.dc.html | editor | Editor | B4 |
| 10 | Composer.dc.html | editor | Editor | B5 |
| 11 | Ubah.dc.html | editor | Editor | B5 |
| 12 | Usulan.dc.html | editor | Editor | B5 |
| 13 | Mulai.dc.html | editor | Editor | B5 |
| 14 | Struktur.dc.html | struktur | Struktur keluarga | B6 |
| 15 | Keterangan.dc.html | struktur | Struktur keluarga | B6 |
| 16 | Kekerabatan.dc.html | struktur | Struktur keluarga | B6 |
| 17 | Zoom.dc.html | struktur | Struktur keluarga | B6 |
| 18 | Share-phone.dc.html | bagikan | Bagikan & gabung | B7 |
| 19 | Share-desktop.dc.html | bagikan | Bagikan & gabung | B7 |
| 20 | Gabung.dc.html | bagikan | Bagikan & gabung | B7 |
| 21 | Masuk.dc.html | bagikan | Bagikan & gabung | B7 |
| 22 | Pohon-saya.dc.html | lain | Halaman lain | B8 |
| 23 | Profil.dc.html | lain | Halaman lain | B8 |
| 24 | Paket.dc.html | lain | Halaman lain | B9 |
| 25 | Anggota.dc.html | lain | Halaman lain | B8 |
| 26 | Kesalahan.dc.html | lain | Halaman lain | B8 |
| 27 | Blog.dc.html | lain | Halaman lain | B9 |
| 28 | Staf.dc.html | lain | Halaman lain | B9 |

`pages` = `[{"id":"arah","name":"Arah desain"},{"id":"depan","name":"Halaman depan"},{"id":"editor","name":"Editor"},{"id":"struktur","name":"Struktur keluarga"},{"id":"bagikan","name":"Bagikan & gabung"},{"id":"lain","name":"Halaman lain"}]`.
Canvas title: "Jejak Silsilah · Usulan desain ulang". `launch`: `{"view":"canvas","page":"arah"}`.
Do not add boards. If a board needs a child component (`dc-import`), the child is listed in canvas.json too
(BRIEF 22, 40); tell the lead its file name and size in your report. Prefer not to use children.

Where builders write: `S/wf3/root/project/<File>` (the canvas root), unless the lead's batch prompt names
another folder. Never write canvas.json: the lead owns it (§11). Render every board locally with
`S/dc-lite/render.py` and look at the PNG before reporting.

### 0.2 Board kinds and frames

- **Documentation boards** (Main, Fondasi, Gerak, Merek): fixed root 1440 wide, height as built, root
  `background: #EDF1E7`, page padding 64. `<html lang="en">`; every Indonesian UI specimen sits in an element
  with `lang="id"`.
- **PAGE board** (Landing only): fluid root per BRIEF 29-31 and 65, `"expand":"fill"`, w 1440 in canvas.json,
  h = its real height at 1440.
- **Frame boards** (all others): fixed root, `background: #E3E8DC` (`--surface-2`, a neutral "table" behind the
  frames), padding 64, frames laid out in rows with gap 48 between frames and 96 between frame rows.
  `<html lang="id">`.
- **Desktop frame:** 1440 x 900, a `div` with 1 px `#D3D9CC` border, radius 10, `overflow: hidden`, holding the
  screen exactly as the browser viewport shows it. A screen taller than the viewport may be drawn as a
  **full-page frame** 1440 x H (H = the real page height); its caption ends "· seluruh halaman".
- **Phone frame:** 390 x 844, a `div` with 1 px `#D3D9CC` border, radius 28, `overflow: hidden`, the screen at
  390 css px. No status bar, no notch, no home indicator, no fake keyboard (BRIEF 60). When a keyboard would be
  open, show the layout as it is with the keyboard and write "Papan ketik terbuka" in the caption instead.
  Full-page phone frames 390 x H are allowed ("· seluruh halaman").
- **Crop frame:** for a component state (a panel view, a dialog, a popover), a frame of the component's own size
  plus 24 px of its surrounding screen on each side, same border, radius 10.
- **Single-screen boards** (Workspace 1440 x 900, Workspace-phone 390 x 844): the root IS the frame (border and
  radius on the root); the canvas name strip is the caption.
- Light theme unless the caption says "Tema gelap". Dark frames set the Teduh values of DECISIONS §3.3 inline.

### 0.3 Captions

Above every frame: one line, 14/20 Atkinson 600, `#535E56` (`--muted`), sentence case, no letter-spacing,
8 px above the frame, format `{who} · {where} · {state}`, e.g. "Pembaca · tampilan HP · lembar setengah",
"Pemilik · desktop · Usulan disetujui", "Pengunjung tautan · desktop · seluruh halaman". Captions are in
Indonesian (they are part of the review vocabulary). A frame row may have one row label above it in 20/26
Atkinson 700 `#14201A` ("Status kosong", "Kesalahan"), 24 px above the captions.

### 0.4 Sticky notes (canvas notes, not board content)

- Explanation and rationale never go on a frame (BRIEF 64). Each board section lists 2-4 sticky notes. The
  lead's script (§11) reads them from this file and places them as canvas.json sticky notes: no `kind`, `w` 360,
  no `fill` (default), `page` = the board's page, under the board. Builders do not draw them; a builder who
  finds a note wrong for what it built proposes the new text in its report.
- Text: plain English, 1-3 sentences, at most 60 words, starting with the thing it is about, citing the audit
  finding as "(audit: file §x)". Example: "Couple line: today a remarried man looks married to both wives at once
  and an ended marriage is not drawn (audit: tree.md 9.2). Now each marriage has its own '=' rule, order chip and
  'cerai 2001'."
- The documentation boards (Main, Fondasi, Gerak, Merek) are the one place where English explanation is board
  content: the lead's inventory asks for it.

### 0.5 Owner-decision and data-gate tags

- **Owner decision:** wherever a frame shows a default from DECISIONS §10, put a small neutral tag right of
  that frame's caption: height 24, padding 0 8, radius 6, fill `#E3E8DC`, 1 px `#D3D9CC`, text 14/20 Atkinson 600
  `#34433A`: "Bawaan · pemilik bisa ubah" then a 14 px 400 `#535E56` span " (#3)" with the §10 row number.
  Never inside the app screen. On documentation boards the same tag sits next to the specimen.
- **Data gate:** a cue that ships after its data commit (asuh, kembar, placeholder person) gets the same tag
  style with the text "Menyusul (tahap 8)". The divorce mark (K2, phase 1) needs no tag.
- Main.dc.html lists every §10 row with its default; other boards tag only the rows they show.
- Exception: the Landing PAGE board has no captions and must look like the real page, so it carries no tags;
  its owner decisions (#7, #17, #18, #20, #21, #22) are named in its sticky notes.

### 0.6 Fonts, assets, network

- Helmet: the one Google Fonts css2 link of `S/wf3/ASSETS.md`
  (`https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400..700&family=Literata:wght@400..700&display=swap`)
  and the Angka `@font-face` from ASSETS.md with `src: url(/_blob/dec4500d125a5276c7dcb0f63e7251f3)`. Never the
  fonts.gstatic kit URL of DECISIONS §4.4 / tokens.css (ASSETS.md overrides it).
- Stacks, written inline as literals: sans `"Angka", "Atkinson Hyperlegible Next", system-ui, "Segoe UI",
  Roboto, Arial, sans-serif`; serif `"Literata", Georgia, "Times New Roman", serif`; code (invite codes only)
  `"Atkinson Hyperlegible Next", system-ui, sans-serif`. A line of Literata text that contains digits keeps the
  serif stack (Literata digits are the Angka digits).
- Token values are written inline as literal values (BRIEF 18); take them from tokens.css / DECISIONS §3-§5. Only
  live state values are holes. tokens.css classes cannot be used (the helmet holds page basics only).
- Icons: lucide shapes drawn as inline stroke SVG, `stroke-width` 1.75, `stroke="currentColor"`, sizes 16 / 20 /
  24, always beside a visible word except close, zoom, search and the overflow menu (DECISIONS §6.4). The mark
  and gender glyphs: DECISIONS §6.2 and §3.5. No emoji.
- Photos: there are no real photos. A person's photo slot in the panel or profile is drawn as the gender-shape
  avatar with initials (DECISIONS §3.6), never a picture slot. Picture slots (`data-picture-slot`) only for a
  blog cover and a reunion/heritage scan where the owner would supply a real image.

### 0.7 Hard rules for every frame (from DECISIONS; reviewers check these on every board)

1. One filled button per screen (Rimba `#175A3E`, white text); everything else outline, text or icon + word.
2. Text 14 px or more everywhere; body, inputs and buttons 16 px; tree names 16/20 700 at k 1 and never below
   14 px on screen.
3. Targets 48 px (40 dense only for fine pointers on desktop; 56 for the phone primary, hero CTA, cover CTA).
4. No gradients, glow, glass, blur, gold or brass, italic, uppercase or letter-spaced labels (only `.code`),
   emoji, invented testimonials, counts, ratings or stats, banyan or leafy tree drawings.
5. Status = icon + word + tint, never colour alone; amber only for proposals and waiting.
6. Gender is male, female or empty: square, circle, diamond; forms offer "Laki-laki" (square) and "Perempuan"
   (circle) plus the text option "Belum tahu".
7. Role words: "Pemilik", "Kontributor", "Pembaca"; the reviewer in sentences is "admin". Never "penonton",
   never the bare word "editor" in Indonesian copy. Theme row "Tema" ("Ikuti perangkat · Terang · Gelap");
   "Tampilan" means the tree view.
8. Names exactly as stored, titles kept, no automatic "Alm."; formats of DECISIONS §4.7 ("1940–2015" with an en
   dash and no spaces, "± 1943–2020", "lahir 1965", "Masih hidup"); call terms with a comma ("Tante, Bibi").
9. Living people are redacted for Pembaca and public links (names stay); see §1.4 for exactly what each
   audience sees.
10. Every number, price and limit comes from §1.6; a fact the plan does not have is a visible placeholder
    like "[HARGA]".

### 0.8 Trees on boards (the kit)

Builders never hand-place tree nodes or lines. Every tree on a board is produced by the kit in `S/wf3/kit/`
(read its README for the call). Each board section gives its trees as **tree requests** in this format:

`T-id: fixture · view · preset · k · viewport w x h · start · selected · centred · audience · level · extras`

- fixture: a key of §1.5; view: `lineage` (Garis keturunan), `all` (Semua), `ancestors` (Leluhur, of the start
  person), `descendants` (Keturunan, of the start person); preset: `FULL` or `COMPACT` (DECISIONS §8.1, §11.7);
  k: camera scale; viewport: the canvas area the tree is drawn into (after chrome); start: the person centred
  at 40 % of the viewport height (DECISIONS §8.6 opening frame) unless the request says `fit`; audience:
  `member` (Pemilik/Kontributor), `pembaca`, `public` (share link, no Anda), `public+anda:{name}`;
  level: `baca` or `ikhtisar`; extras: `fold:{family}`, `ghost:{name}`, `rail`, `chips:on|off`,
  `hover:{name}`, `focus:{name}`.
- If the kit cannot produce a request (missing fixture, missing state), do not draw it by hand: leave a
  visible placeholder box of the viewport size with the text "[POHON: T-id]" and report it.
- The kit's output is the truth for positions. The ASCII sketches in this file show intent only.

---

## 1. Fixtures (the only data any board may show)

All data is fictional and comes from `backend/people/management/commands/seed_demo.py`, with the founders'
titles stored in the name (lead A3, DECISIONS §11.30). "Today" on every board is **13 Desember 2026**; ages are
computed on that date.

### 1.1 The tree "Keluarga Besar Rahman"

- Tree name "Keluarga Besar Rahman"; share and OG title via `familyTitle`: "Pohon Keluarga Besar Rahman".
- Plan: Keluarga · 1 tahun, "Aktif hingga 13 Desember 2027". Approval mode on ("Perubahan Kontributor perlu
  persetujuan saya"). Kinship style "Umum". Public share link on, shared by Dewi, "Desember 2026".
- Counts: **12 orang · 4 generasi · sejak 1940** (Kirana is pending and never counted).
- Rail: I "1940-an", II "1960-an", III "1990-an", IV "2020-an".

### 1.2 People (stored names, exactly)

| # | Name (as stored, displayed) | Gender | Born | Died | Card years line (member) | Notes |
|---|---|---|---|---|---|---|
| 1 | H. Bapak Rahman | male | 12 Maret 1940 (exact) | 1 Juni 2015 (exact) | "1940–2015" | nickname "Mbah Kakung"; lahir Klaten, kampung asal Klaten, wafat Jakarta, makam TPU Karet Bivak, Blok AA1 No. 14; heritage story "Merantau dari Klaten ke Jakarta" ("Tahun 1962 Bapak berangkat naik kereta dengan satu koper dan alamat seorang paman.") |
| 2 | Hj. Ibu Siti | female | sekitar 1943 (about) | 15 Januari 2020 | "± 1943–2020" | nickname "Mbah Uti"; other name "Siti Aminah" |
| 3 | Ahmad Rahman | male | 2 November 1965 | | "lahir 1965" | anak ke-1 dari 2; 61 tahun |
| 4 | Dewi Rahman, S.Pd. | female | 19 April 1968 | | "S.Pd. · lahir 1968" (card name line "Dewi Rahman") | anak ke-2 dari 2; 58 tahun; claimed by Dewi's account |
| 5 | Nadia | female | 10 Februari 1967 | | "lahir 1967" | 59 tahun |
| 6 | Rina | female | 30 September 1972 | | "lahir 1972" | 54 tahun |
| 7 | Budi | male | 5 Januari 1992 | | "lahir 1992" | 34 tahun; claimed by Budi's account |
| 8 | Citra | female | 11 Oktober 1994 | | "lahir 1994" | 32 tahun; claimed by Citra's account |
| 9 | Eka | female | 1 Desember 2005 | | "lahir 2005" | 21 tahun |
| 10 | Fajar | male | 14 Mei 2008 | | "lahir 2008" | 18 tahun; adopted |
| 11 | Gita | female | 7 Juli 1993 | | "lahir 1993" | 33 tahun; no parents in the tree (married in) |
| 12 | Hana | female | 20 Februari 2020 | | "lahir 2020" | 6 tahun |
| P | Kirana (pending proposal) | female | 14 Maret 2021 | | `clock` + "Usulan" | child of Citra only; proposed by Budi |

Panel strings (DECISIONS §4.7): H. Bapak Rahman "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75"; Hj. Ibu
Siti "Lahir sekitar 1943 · Wafat 2020"; Ahmad "Lahir 2 November 1965 · 61 tahun · Anak ke-1 dari 2 ·
Laki-laki"; Dewi "Lahir 19 April 1968 · 58 tahun · Anak ke-2 dari 2 · Perempuan"; Citra "Lahir 11 Oktober 1994
· 32 tahun · Perempuan"; Budi "Lahir 5 Januari 1992 · 34 tahun · Laki-laki".
Screen-reader name of a deceased card: "H. Bapak Rahman, sudah wafat, 1940–2015".

### 1.3 Relationships

| Edge | Data | Member drawing / words |
|---|---|---|
| H. Bapak Rahman = Hj. Ibu Siti | menikah 1 Mei 1962; ended by his death | "=" unbroken, chip "hingga 2015"; panel "menikah 1962, sampai wafat 2015" |
| founders → Ahmad Rahman, Dewi Rahman, S.Pd. | biological; birth order 1, 2 | Dewi stands right of Ahmad's block (engine order) |
| Ahmad Rahman = Nadia | menikah 1 Juni 1990, bercerai 15 Maret 2001 | Nadia left of Ahmad; "=" with break + ticks; chip "ke-1 · cerai 2001"; panel "Nadia · ke-1 · menikah 1990, bercerai 2001" |
| Ahmad Rahman = Rina | menikah 20 Juli 2003, ongoing | Rina right of Ahmad; chip "ke-2"; panel "Rina · ke-2 · menikah 2003" |
| Ahmad + Nadia → Budi, Citra | biological | full siblings |
| Ahmad + Rina → Eka | biological | Eka is "seayah" to Budi and Citra |
| Ahmad + Rina → Fajar | adopted (`is_biological` false) | ring + chip "angkat"; panel "Anak angkat dari Ahmad Rahman dan Rina" |
| Budi = Gita | menikah 11 November 2018 | single couple: Budi left, Gita right; no order chip |
| Budi + Gita → Hana | biological | |
| Citra → Kirana | pending (`create_person` + `create_relationship`) | dashed amber card and drop, chip `clock` "Usulan"; one known parent, stem from Citra's bottom centre |

Panel order for Ahmad (members): "Orang tua": H. Bapak Rahman, Hj. Ibu Siti · "Pasangan, urut pernikahan":
"Nadia · ke-1 · menikah 1990, bercerai 2001", "Rina · ke-2 · menikah 2003" · "Anak": group "dengan Nadia":
Budi, Citra; group "dengan Rina": Eka, Fajar ("anak angkat") · "Saudara": Dewi Rahman, S.Pd. ("adik").
Rina's panel: "Anak tiri: Budi, Citra (anak Nadia)". Gita's panel (members): "Ayah belum diisi", "Ibu belum diisi".

### 1.4 Audiences (who sees what; DECISIONS §8.3, §11.13)

| Audience | Who on the canvas | Living cards | Ahmad–Nadia | Ahmad–Rina | Fajar | Kirana ghost |
|---|---|---|---|---|---|---|
| member, reviewer | Dewi (Pemilik) | "lahir 1965" etc. | break + "ke-1 · cerai 2001" | "ke-2" | ring + "angkat" | shown |
| member, author | Budi (Kontributor, approval mode) | as above | as above | as above | as above | shown (his own proposal) |
| pembaca | Citra (Pembaca) | "Masih hidup" (`--muted`) | co-parent bracket, no chip, no wording | plain "=", no order chip | ordinary descent from Ahmad + Rina, no ring, no chip | not shown |
| public | anonymous share visitor | "Masih hidup"; with Anda set the relation word ("Bibi Anda") | as pembaca | as pembaca | as pembaca | not shown |

Deceased people show full years to everyone. Founders' "hingga 2015" shows to everyone. Order on redacted views
comes from the server ranks (Nadia rank 1 left, Rina rank 2 right; Budi before Citra). This is owner decision
§10 #3: every redacted frame carries the tag "Bawaan · pemilik bisa ubah (#3)".

### 1.5 Accounts, claims, proposals, invites

| Account (display name) | Role | Claimed person | Email (fictional) |
|---|---|---|---|
| Dewi | Pemilik | Dewi Rahman, S.Pd. ("Akun Dewi terhubung") | dewi@example.com |
| Budi | Kontributor (not "Tepercaya"; approval mode on) | Budi | budi@example.com |
| Citra | Pembaca | Citra ("Akun Citra terhubung") | citra@example.com |
| Gita | join request pending (code "untuk Gita") | asks to be Gita | gita@example.com |

Backup admin ("Admin cadangan"): Budi.

Pending proposals (both by Budi, both waiting for Dewi):
1. "Tambah anak Citra: Kirana" (create Kirana, female, lahir 14 Maret 2021; link Citra → Kirana); note
   "Dari Kartu Keluarga Citra".
2. "Ubah data H. Bapak Rahman": Tanggal lahir "12 Maret 1940" → "12 Maret 1939"; note "Menurut cerita Bu Dewi,
   Bapak lahir setahun lebih awal." H. Bapak Rahman's card carries `clock` in its state slot (§12 G3).

Notice row (Dewi, both pending): "2 usulan menunggu persetujuan Anda · Kirana, anak Citra, dan tanggal lahir
H. Bapak Rahman, diusulkan oleh Budi" + outline "Tinjau". After Kirana is approved: "1 usulan menunggu
persetujuan Anda · tanggal lahir H. Bapak Rahman, diusulkan oleh Budi".

Invite codes (format of `trees/models.py`: five letters of the tree word + "-" + six of
"ABCDEFGHJKMNPQRSTUVWXYZ23456789"):
- "RAHMA-7K4PQ9": Pembaca, label "Grup WhatsApp keluarga", dipakai 3 dari tanpa batas, berlaku sampai
  12 Januari 2027, tanpa konfirmasi.
- "RAHMA-H3NW2D": Kontributor, label "untuk Gita", untuk Gita, dipakai 1 dari 1, berlaku sampai
  20 Desember 2026, perlu konfirmasi. Its use created Gita's join request.
- "RAHMA-5MX2TC": Pembaca, label "Arisan Lebaran 2025", dipakai 12 dari tanpa batas, berlaku sampai
  30 Juni 2025 (kedaluwarsa; DECISIONS §12.9). Only the Gabung "kode kedaluwarsa" frame uses it.

Join request (Anggota board): "Gita · mengaku sebagai Gita (istri Budi) · kode RAHMA-H3NW2D · 14 menit lalu",
role "Kontributor".

Kinship from Citra (centred person / "Anda"), engine v2 words (spec-kinship §3.4; see §12 G7 for the in-law
and step gate):

| Person | Formal word | Detail ("…nya") | "Biasa dipanggil" (umum) |
|---|---|---|---|
| H. Bapak Rahman | kakek | ayah dari ayahnya | Kakek |
| Hj. Ibu Siti | nenek | ibu dari ayahnya | Nenek |
| Ahmad Rahman | ayah | | Ayah, Bapak |
| Nadia | ibu | | Ibu |
| Rina | ibu tiri (gated, §12 G7) | istri ayahnya | |
| Dewi Rahman, S.Pd. | bibi | adik perempuan ayahnya | Tante, Bibi |
| Budi | kakak laki-laki | | Kak, Abang |
| Eka | adik perempuan seayah | | Dik |
| Fajar | adik laki-laki seayah (anak angkat ayahnya) | | Dik |
| Gita | kakak ipar (gated, §12 G7) | istri kakaknya | |
| Hana | keponakan | anak perempuan kakaknya | |

### 1.6 Catalog numbers (from `backend/billing/plans.py`; no `catalog.json` exists yet, §12 G1)

| Item | Value shown |
|---|---|
| Gratis | Rp 0, "selamanya"; hingga 50 orang, 4 generasi, tanpa Kontributor, foto profil saja (tanpa galeri), penyimpanan 100 MB |
| Keluarga tahunan | Rp 249.000 per tahun; "setara Rp 20.750 per bulan"; "Tahunan · hemat 28%" |
| Keluarga bulanan | Rp 29.000 per bulan |
| Keluarga entitlements | orang dan generasi tanpa batas, Kontributor tanpa batas, galeri 20 GB, poster dan buku tanpa tanda air |
| Warisan | Rp 1.490.000 sekali bayar; "Untuk 1.000 keluarga pertama" |
| Paguyuban | mulai Rp 2.500.000 per tahun: "Hingga 500 orang · Rp 2.500.000", "Hingga 2.000 orang · Rp 3.500.000", "Tanpa batas · Rp 5.000.000"; reuni dan RSVP; nama paguyuban di cetakan dan halaman bagikan; diskon cetak 15% (20% untuk Tanpa batas); penyimpanan 50 GB hingga 250 GB |
| Patungan | mulai Rp 10.000 per orang |
| Cetak | Poster A2 Rp 149.000 · Poster A1 Rp 249.000 · Poster A1 berbingkai Rp 349.000 · Buku silsilah, sampul keras Rp 175.000 per buku, diskon 10% mulai 25 buku |
| Unknown to the plan | payment methods "[CARA BAYAR]", shipping "[ONGKOS KIRIM]", delivery "[PERKIRAAN TIBA]", bank "[BANK]", "[NOMOR REKENING]", "[ATAS NAMA]", contact "[EMAIL]", "[WHATSAPP]", legal text "[TEKS HUKUM]" |

### 1.7 Structure fixtures (kit keys)

The kit README is authoritative for the exact keys. If a key below is missing, the kit owner adds it from the
listed source; names containing "(alm.)" in the harness are shown without it (never an automatic "Alm.").

| Key | Source | Content |
|---|---|---|
| `rahman` | §1.2-1.3 | the canonical tree (remarriage, divorce, widowed, adopted, halfsib, step-child, married-in, pending Kirana) |
| `rahman+gilang` | `rahman` + one person | Gilang, male, no birth date (card "tahun belum diisi"), biological child of Ahmad Rahman + Rina, anak ke-5 of Ahmad Rahman, after Fajar (the add-child demo; 13 orang) |
| `rahman-hero` | `rahman` subset (landing hero, spec-landing §3.2) | 9 people: the founders, Ahmad Rahman, Nadia, Dewi Rahman, S.Pd., Budi, Gita, Citra, Hana (no Rina, Eka, Fajar, Kirana); Ahmad Rahman = Nadia keeps its divorce |
| `rahman-v-remarriage` | `rahman` subset | Ahmad Rahman, Nadia, Rina, Budi, Citra, Eka |
| `rahman-v-adopted` | `rahman` subset | Ahmad Rahman, Rina, Eka, Fajar |
| `rahman-v-halfsib` | `rahman` subset | Ahmad Rahman, Nadia, Rina, Citra, Eka |
| `rahman+dup` | `rahman` + one person | "Citra Rahman", female, lahir 1994 (year only), child of Nadia only: a duplicate of Citra (Ubah board: archive, restore, merge) |
| `onboard-1`, `onboard-2`, `onboard-3` | onboarding steps | 1: Dewi Rahman (female, no dates); 2: + H. Bapak Rahman = Hj. Ibu Siti as her parents, both deceased, no dates; 3: + Ahmad Rahman (male, no dates) as her older brother |
| `rahman-approved` | `rahman` | Kirana approved (a real child of Citra; 13 orang) |
| `polygamy3` | DECISIONS §8.7 | Hasan (male, lahir 1938) married Aminah (lahir 1940, menikah 1962), Fatma (lahir 1945, menikah 1968), Salmah (lahir 1950, menikah 1975), all ongoing; children Aminah: Yusuf 1963, Zahra 1966; Fatma: Ilyas 1970; Salmah: Rahmat 1977, Nur 1980. Order "Aminah (ke-1) Fatma (ke-2) \| Hasan \| Salmah (ke-3)"; Aminah's union is the bracket under the row |
| `polygamy4` | harness `04-polygamy-4-wives` | Haji Umar with Aminah, Khadijah, Fatimah, Zainab (4 brackets/lanes) + Khadijah's earlier husband Salim (death-ended) and their son Rahmat |
| `coparents` | harness `07-unmarried-parents` | Rudi + Maya (no spouse edge) → Kevin; Rudi = Lina → Laras, Mira |
| `singleparent` | harness `08-single-parent` | Sari → Tika (father unknown); Sari = Bowo → Umi, Vino |
| `asuh` | harness `11-foster-raised` | a raised (asuh) child of a single foster mother (gated) |
| `twins` | harness `13-twins-triplets` | twins and triplets (gated) |
| `cousins` | harness `15-cousin-marriage`, Leluhur of Cinta | Ali = Bunga (first cousins) → Cinta, Dafa; Mbah Kakung & Mbah Putri reached twice: reference card "Mbah Kakung & Mbah Putri · sudah tampil" |
| `placeholder` | new (gated, K17) | Rizal (male, lahir 1985); mother Wati (lahir 1960); father a stored placeholder person "Ayah Rizal" (`is_placeholder`) |
| `sibs12` | harness `17-very-wide` | 12 children, each married with 2-3 children |
| `deep10` | harness `18-deep-lineage` | 9 generations (rail I-IX) |
| `forest` | harness `20-two-founder-families` | two founder families joined by one marriage (Keturunan forest, tidyLayout) |
| `wide600` | harness bench (600 people) | names as generated by the harness |
| `node-states` | kit single-node renders | one card per state of DECISIONS §8.2 (living, deceased exact, deceased approximate "± 1943–2020", "1880–?", "wafat 2015", "wafat, tahun belum diisi", living redacted "Masih hidup", selected, focused, centred, Anda, pending ghost, placeholder "Ibu belum diisi", placeholder person, reference card, archived, claimed, hover; gender male, female, empty; full and compact; long names "Prof. Dr. H. Muhammad Ilham Syafi'i, M.A.", "Ni Luh Putu Ayu Kartika Sari") |

### 1.8 Other fictional data

- Dewi's other trees (Pohon saya): "Bani Darmo" (Kontributor, Paguyuban 2000, 595 orang · 8 generasi,
  "Diubah kemarin", "Anda: Dewi Rahman"); "Trah Wiryo" (Pembaca, Gratis, 38 orang · 4 generasi,
  "Belum memilih diri Anda di pohon ini", "Diubah 5 hari lalu").
- Keluarga Besar Rahman card: Keluarga, Pemilik, "Anda: Dewi Rahman, S.Pd.", `clock` "2 usulan", `user-plus`
  "1 ingin bergabung", "Diubah 2 jam lalu".
- Week strip "Minggu ini di keluarga" (Pohon saya): no fixture birthday, wedding day or death day falls within
  7 days of 13 Desember 2026, so the strip is **hidden** on every frame (its own rule: hidden when empty). Never
  move a fixture date to fill it; a sticky note describes it instead.
- Blog (category names from `blog/models.py`): "Kisah keluarga", "Adat & kekerabatan", "Menelusuri leluhur",
  "Panduan Silsilah". Articles are placeholders: titles "[JUDUL ARTIKEL]", excerpts "[RINGKASAN]", byline
  "Tim Jejak Silsilah · [TANGGAL] · [n] menit baca"; covers are picture slots "Sampul artikel". One worked
  example article may use the product's own heritage story only if the lead provides text; otherwise
  placeholders.
- Staff: KPI values are "[n]" placeholders; the tree list shows the three trees of this section with their
  fixture counts; the support session opens "Keluarga Besar Rahman".

Additional fixture facts used by the landing privacy comparison (fictional, consistent everywhere): Nadia
lahir di Bandung; catatan "Pindah ke Surabaya, 1990"; telepon "0812-0000-0000". Patungan (Paket and OG
boards): Dewi opened "Patungan Keluarga · 1 tahun" for next year's renewal of Keluarga Besar Rahman,
target Rp 249.000, "Rp 150.000 dari Rp 249.000 terkumpul", "2 orang ikut · dibuat 3 hari lalu" (Dewi
Rp 100.000 · 3 hari lalu; Budi Rp 50.000 · kemarin), message "Yuk jaga pohon keluarga kita bersama."
Order id format "SIL-8F2KQ7" (fictional).

---

## 2. Batch B1 "arah": Main, Fondasi, Merek

Read for this batch: DECISIONS §1.2, §2, §3 (all), §4 (all), §5 (all), §6 (all), §7.1-7.2, §8.2-8.5, §8.9,
§9 (rows 1-35), §10, §11.19, §11.20; `S/wf2/foundations.html` and its PNGs (`foundations-light.png`,
`foundations-dark.png`) as the starting specimen set (re-draw them as DC markup; do not embed the PNGs).

### 2.1 Main.dc.html

- Page `arah` · 1440 x about 3600 · not interactive · documentation board, `<html lang="en">`.
- Purpose: the owner's entry point: what the canvas is, the concept and the lead's opinion, the 10 biggest
  changes, the owner decisions, the map.

Content top to bottom (English text unless quoted; quoted Indonesian in `lang="id"` spans):

1. **Header** (height 200): mark 28 + wordmark "Jejak Silsilah" (Literata 600 22/24 `#14201A`), then H1
   "Baca dulu" (Literata 600 56/60), sub "Read this first · redesign proposal, round 3 · 13 December 2026"
   (Atkinson 20/30 `#34433A`).
2. **What this canvas is** (H2 "What this canvas is", Literata 600 32/38; body 18/28, max 68ch):
   "This canvas is the full redesign proposal for Jejak Silsilah, drawn as screens. Every family tree on it is
   drawn by the real layout engine with the new rules; nothing is hand-placed. The family is the fictional
   Keluarga Besar Rahman from the seed. Nothing here is built yet: the plan that builds it comes after your
   review." Second paragraph: "Screens are in light theme unless a caption says 'Tema gelap'. Captions above
   each frame say who is looking and where ('Pembaca · tampilan HP'). Notes under each board explain,
   in English, what changes and why."
3. **How to review** (H2 "How to review"): an ordered list, 16/24, each item one line:
   1. "Go page by page in the order of the page list: Arah desain, Halaman depan, Editor, Struktur keluarga,
      Bagikan & gabung, Halaman lain."
   2. "Read the notes under each board: each one says what changes, why, and which audit finding it fixes."
   3. "A grey tag 'Bawaan · pemilik bisa ubah (#n)' marks a default you can change: see decision n in the table
      below."
   4. "A tag 'Menyusul (tahap 8)' marks a mark that needs new data first; it is designed now and ships later."
   5. "Leave a comment on any frame to ask for a change. Option names stay the same between rounds."
4. **The concept** (H2 "Buku Terang · the clear book"): one paragraph, 18/28: "Jejak Silsilah is the family
   book that an aunt keeps up to date and the whole family opens from a WhatsApp link. Every screen must be
   readable at arm's length without zooming, and every line in the tree must say one thing a grandmother can
   name. The tree is set like a record, not drawn like a picture: square and circle, the '=' of marriage, a
   double frame for those who have died, generations numbered in the margin, and plain Indonesian words
   wherever a symbol could be misread. Colour marks only the one next action and the person you are looking
   at." Under it the 7 principles as a 2-column list, each an Indonesian name in `lang="id"` 16/600 + one
   English line (DECISIONS §2.1: "Terbaca tanpa zoom", "Satu gambar, satu arti", "Bentuk dan kata dulu, warna
   ketiga", "Satu tombol utama", "Garis sebelum bayangan", "Tumbuh, bukan melompat", "Jujur dan menjaga").
5. **The lead's opinion** (H2 "Our opinion, in four parts"): a 2 x 2 grid of cards (1 px `#D3D9CC`, radius 10,
   padding 24, `#FCFDF9`), each: H3 (Atkinson 700 20/26), 3-5 short paragraphs, one specimen strip.
   - **Palette: "Rimba di Daun Muda".** Points: Rimba `#175A3E` is kept within one step of today's `#16563d`,
     so the family keeps the green it knows; it now means only the next action, the selected person and the
     path. The page is young-leaf `#EDF1E7`, which keeps us off the cream and neutral papers of the sister
     products (CIEDE2000 3.7-7.5 apart). No gold or brass, no gradients: today there are about ten golds and
     three gradients. Status is always icon + word + tint. Every pair is measured: 164 pairs, both themes, 0
     failures. Specimen: 8 swatches in a row (bg, surface, ink, ink-soft, muted, accent, deep, leaf) with
     name, hex, and ratio vs bg, plus a filled "Tambah orang" button and a selected node (kit `node-states`).
   - **Type: Atkinson Hyperlegible Next + Literata + Angka.** Points: Atkinson Hyperlegible Next for every
     control, card, input and tree name: it was drawn for low vision, so "Ilham", "Lilis", "H.", "Hj." never
     blur. Literata, a reading serif made for cheap screens, gives headings, the person's name in the panel and
     the share cover their book voice, without italic. "Angka" is a 3.6 KB set of Literata digits, so years
     read "1940", never a slashed zero. They replace Fraunces + Inter; fonts on first paint drop from 188 KB
     to 37.6 KB. Specimen: "H. Bapak Rahman" Literata 600 24/30; "Hj. Ibu Siti · ± 1943–2020" Atkinson 16/24
     with Angka; "Dewi Rahman, S.Pd." Atkinson 700 16/20 on a full card (kit `node-states`).
   - **Motion: "Tumbuh".** Points: everything new grows from the line it belongs to; everything leaving
     returns to it. Calm: no overshoot, exits are at most two thirds of their enter, at most 600 ms for a save.
     The camera moves once per action and never while a finger is down. Reduced motion shows the final state
     at first paint. Today every save jumps twice with no confirmation. Specimen: a static 3-step strip
     (before / growing / after) of a child arriving under Ahmad Rahman & Rina, with "Gilang ditambahkan sebagai
     anak Ahmad Rahman & Rina · Urungkan" as the toast; link text "See it move on the board Gerak".
   - **The tree language.** Points: shape and word first, colour third: square, circle, diamond for gender;
     "=" for marriage with words for order and ending ("ke-1 · cerai 2001", "hingga 2015"); a double frame
     and full years for those who died, never an automatic "Alm."; dashed means only "not real yet". Names are
     never drawn below 14 px: the tree opens at 100 % and switches to an overview instead of shrinking text.
     Specimen: tree T-M1 (below).
6. **What changes most** (H2 "The 10 biggest changes"): a table (BRIEF H rules) with columns "#", "Area",
   "Today (audit finding)", "Proposed", "See it on". Rows, exactly:

   | # | Area | Today (audit finding) | Proposed | See it on |
   |---|---|---|---|---|
   | 1 | Tree names | Names render at 7.8 px at the default fit (tree.md #1) | Opens at 100 %; names 16 px, never below 14; an overview level instead of shrinking | Zoom, Workspace |
   | 2 | Text size | 64 % of type sizes are 13 px or less (system.md) | 14 px floor, 16 px body and inputs, one type scale | Fondasi |
   | 3 | Marriages | An ended marriage is never drawn; "dashed" means four things (system.md 9.2) | "=" rule per marriage, order and ending in words, one meaning per drawing | Struktur, Keterangan |
   | 4 | Several spouses | A third spouse is not routed and spouses chain to each other (tree.md finding 2) | Marriage order around the person, brackets under the row, "ke-n" chips | Struktur |
   | 5 | Gender | Two hues 8.4 apart under protanopia (system.md) | Square, circle, diamond; the word in the panel | Fondasi, Struktur |
   | 6 | Saving | Every save jumps twice with no confirmation (capture-app.md #3) | The family makes room, the line grows, the person arrives; toast with "Urungkan" | Gerak, Workspace |
   | 7 | Adding people | Four add handles, a filled panel button and banners compete (editor.md) | One context bar on desktop, one sheet footer on phone, one notice row | Workspace, Composer |
   | 8 | Half siblings and in-laws | Half siblings read "tiri"; in-laws read "tidak punya hubungan darah" (capture-app.md #12, model.md) | "seayah", "seibu", "kakak ipar", the relation sentence with its path | Kekerabatan, Share |
   | 9 | Privacy of marriages | Divorce and adoption of living people reach public links (model.md B15) | One rule for Pembaca and public links, decided on the server | Share, Struktur |
   | 10 | Brand | About ten golds, three gradients, a glow and 188 KB of preloaded fonts (system.md) | One green, no gold, a mark made of the tree's own grammar, 37.6 KB of fonts | Merek, Fondasi |

7. **Decisions for you** (H2 "Decisions for you (the plan uses the default until you answer)"): a table with
   columns "#", "Question", "Default (used now)", "Alternatives", one row per DECISIONS §10 row 1-24, text
   copied from §10 and shortened to at most 2 lines per cell. Row 3 default must read: "One rule for Pembaca
   and public links: an ended marriage between two living people is left out (their children hang from a
   co-parent bracket); other ended marriages show as a plain '='; 'hingga {tahun}' from the partner's death
   year; order from server ranks." Its alternatives: "(a) the earlier default: every marriage as a plain '=',
   divorce and adoption hidden; (b) show divorce and adoption to everyone; (c) a per-tree setting."
8. **Map of this canvas** (H2 "Where things are"): 6 rows, one per page: page name in Indonesian (16/600),
   then its boards as a comma list of file stems, then one English line (e.g. "Halaman depan: Landing,
   Landing-phone, OG · the landing page at 1440 and 390, and the WhatsApp preview cards").

Tree requests:
- `T-M1: rahman · all · FULL · k 1 · 1220 x 420 · start Ahmad Rahman · selected Ahmad Rahman · centred
  H. Bapak Rahman · member · baca · chips:on` (rows I-II and the top of III visible; a crop is fine).

Sticky notes:
- "Main board: this canvas replaces round-2's text specs with screens you can click. The tree drawings come
  from the layout engine itself, so what you approve here is what the plan will build."
- "Decisions table: each row has a default the plan will use if you say nothing. The tag 'Bawaan · pemilik
  bisa ubah (#n)' on other boards points back to row n."

Acceptance:
- All 24 owner-decision rows present; row 3 states the A2 default; no row invented.
- The 10-change table has 10 rows, each citing an audit file.
- Every Indonesian word on the board sits in a `lang="id"` element.
- No gold, no gradient, no italic; H2s in Literata 600, body in Atkinson; no text under 14 px.

### 2.2 Fondasi.dc.html

- Page `arah` · 1440 x about 4600 · not interactive · documentation board, `<html lang="en">`, specimens in
  `lang="id"`.
- Purpose: the whole system in one board: colour, type, space, and every primitive in its states.

Content top to bottom:
1. **Title** "Fondasi" (Literata 600 48/56) + sub "Colour, type, space and the 35 primitives. Values are the
   tokens of tokens.css; nothing else is used."
2. **Colour, light** (H2 "Warna · Terang"): a grid of swatch cards (4 per row, 280 x 132): swatch 280 x 64,
   then token name (14/600 Atkinson, code-like but in the sans stack), hex (14), use (14 `#535E56`), measured
   ratio (14). All 23 tokens of DECISIONS §3.2 in its order.
3. **Colour, dark "Teduh"** (H2 "Warna · Gelap (Teduh)"): a 1312 x 520 dark panel (`#0F1511`) holding the same
   swatch grid for §3.3, plus a specimen row on dark: a tree card living, deceased and selected (kit
   `node-states`, dark), a filled button "Tambah orang", an outline button "Ubah", a status pill pending, and a
   toast (dark toast is `#ECF1EC` with `#14201A` text). Tag "Bawaan · pemilik bisa ubah (#2)" beside the H2.
4. **Status** (H2 "Status · ikon + kata + warna"): 4 status pills (28 tall) for danger "Gagal disimpan"
   (`circle-alert`), pending "Menunggu persetujuan" (`clock`), success "Tersimpan" (`check`), info "Tautan
   disalin" (`info`), in light and dark; a notice row specimen (48, pending) "1 usulan menunggu persetujuan
   Anda · Kirana, anak Citra, diusulkan oleh Budi" + outline "Tinjau"; a toast "Gilang ditambahkan sebagai
   anak Ahmad Rahman & Rina" + "Urungkan" and an error toast "Gagal disimpan. Coba lagi." Each with its
   measured ratios from §3.4 in 14 px under it.
5. **Tree colours** (H2 "Warna pohon"): kit `node-states` row (full cards) with a label under each: "Hidup",
   "Sudah wafat", "Masih hidup (disembunyikan)", "Terpilih", "Fokus papan ketik", "Pusat tampilan", "Anda",
   "Usulan", "Belum diisi", "Belum diketahui" (tag "Menyusul (tahap 8)"), "Sudah tampil", "Diarsipkan",
   "Akun terhubung"; then the line kinds as legend glyph rows (the §8.9 legend list, glyph 48 x 24 + label),
   with stroke, colour token and measured ratio. Gated rows ("Anak asuh", "Kembar", "Belum diketahui siapa")
   carry "Menyusul (tahap 8)".
6. **Measured pairs** (H2 "Kontras terukur"): a table of 20 rows chosen from §3.9 (ink on bg/surface, muted on
   bg/surface, accent vs bg, white on accent, link on bg, line vs bg, border-control vs surface, frame-deceased
   vs bg, pending text on tint, danger on tint, success on tint, info on tint, on-deep on deep, on-deep-soft on
   deep, and the dark equivalents of ink, accent, path). Columns "Pair", "Foreground", "Background", "Ratio",
   "Needs".
7. **Type** (H2 "Huruf"): one row per role of §4.5 (21 rows): left 320 px meta (role, token, size/line,
   weight, family) in 14 px, right the specimen in the real style. Specimen texts: display "Buku silsilah
   keluarga Anda, kini bisa dibuka dari WhatsApp."; cover "Keluarga Besar Rahman"; h1 "Paket & pembayaran";
   h2 "Pasangan, urut pernikahan"; panel name "Dewi Rahman, S.Pd."; h3 "Tambah keluarga untuk Ahmad Rahman";
   lede "Catat keluarga besar dengan benar, lalu bagikan lewat WhatsApp."; body "Lahir 2 November 1965 · 61
   tahun · Anak ke-1 dari 2 · Laki-laki"; reading "Tahun 1962 Bapak berangkat naik kereta dengan satu koper dan
   alamat seorang paman."; small "Diubah 2 jam lalu"; label "Nama anak"; button "Tambah anak"; input
   "Gilang"; node name "H. Bapak Rahman"; node years "1940–2015"; chip "ke-1 · cerai 2001"; overview label
   "Ahmad Rahman"; generation numeral "III"; decade "1990-an"; founders "H. Bapak Rahman = Hj. Ibu Siti"
   (with the drawn "=", 20 x 7); stat "12 · 4 · 1940"; wordmark "Jejak Silsilah"; code "RAHMA-7K4PQ9" (the
   only slashed-zero face). Under the table: the long-name rules of §4.8 with the 5 test strings on full cards
   (kit `node-states`).
8. **Numbers** (H2 "Angka dan tanggal"): the §4.7 table as a 3-column table "Kasus", "Kartu", "Panel", all 10
   rows, with the strings exactly as §4.7.
9. **Space, radii, borders, shadow** (H2 "Jarak, sudut, garis, bayangan"): the 12 space steps as bars
   (width = value) with labels; radii 6 / 10 / 16 / 999 as squares; borders 1 px decorative, 1.5 px control,
   3 px selected, 3 px focus with 2 px offset; the single shadow on a floating card "Menu" (and "dark: a 1 px
   ring and --surface-2"); control heights 40 / 48 / 56 as three buttons; breakpoints 0 / 760 / 1024 and page
   widths 680 / 1120 / 1360 as a scaled ruler; z-index scale as a stacked list.
10. **Primitives** (H2 "Komponen dasar · 35"): one card per DECISIONS §9 row 1-35, in a 3-column grid
    (each 416 wide, height as needed), title "{#} {name}" (16/700) + sizes line (14) + the specimens in
    their states, each state labelled under it (14 `#535E56`, Indonesian state words: "Biasa", "Disorot",
    "Ditekan", "Fokus", "Nonaktif", "Memuat", "Terpilih", "Galat"). Required states and copy:
    - 1 Button: filled "Tambah orang" (biasa, disorot `#0F4A32`, ditekan scale 0.98 noted, fokus, nonaktif,
      memuat with spinner after 400 ms and the label kept); outline "Ubah"; text "Buka profil"; danger outline
      "Hapus hubungan"; sizes 40 / 48 / 56.
    - 2 IconButton: `x` "Tutup", `minus`, `plus`, `search`, `ellipsis` (48, and 40 for fine pointer).
    - 3 Field: "Nama anak" with value, with placeholder "mis. Citra", help "Satu nama per baris untuk menambah
      beberapa sekaligus.", error `circle-alert` "Tulis setidaknya satu nama.", disabled; textarea; select
      "Peran" = "Pembaca".
    - 4 Checkbox, Radio, Switch: "Saya konfirmasi setiap orang sebelum bergabung" (checked), radio "Rina ·
      menikah 2003 – sekarang", switch "Perubahan Kontributor perlu persetujuan saya" on/off.
    - 5 Segmented: "Garis keturunan · Semua · Leluhur · Keturunan" and "Pohon · Daftar".
    - 6 Tabs: "Ringkasan · Keluarga 7 · Lini masa · Kenangan · Riwayat".
    - 7 Chip: "Nama", "Tanggal" (selected with `check`), "Orang tua".
    - 8 Tag: neutral "Keluarga", status "Usulan", "Contoh", "Pilihan kami".
    - 9 Count badge "2" on "Usulan".
    - 10 Status pill: the four of item 4.
    - 11 Notice row (as item 4).
    - 12 Toast: info, with "Urungkan", error.
    - 13 Dialog (560): title "Ubah pernikahan", body fields, footer "Batal" + filled "Simpan perubahan".
    - 14 Bottom sheet: three mini phones (peek 200 / half / full 92 %), handle.
    - 15 Menu: rows "Ubah", "Buka profil", "Ciutkan anak", "Arsipkan Ahmad Rahman" (danger text).
    - 16 Card: static and interactive.
    - 17 Person row: "Budi · lahir 1992" with male glyph; "Hj. Ibu Siti · ± 1943–2020".
    - 18 Avatar 64: male "AR", female "DR", empty "G" (diamond row: square radius 10 on `#E8EAE3`).
    - 19 Gender glyph 24 and 16: square, circle, diamond.
    - 20 Tree node: full and compact, from kit `node-states` (living, deceased, selected, pending).
    - 21 Line chip "ke-1 · cerai 2001", pending chip `clock` "Usulan", fold pill "3 anak" `chevron-down`.
    - 22 Context bar: "Tambah untuk Ahmad Rahman:" + "Orang tua" (nonaktif, second line "Ayah dan ibu sudah
      ada"), "Pasangan", "Anak", "Saudara".
    - 23 Sheet add footer: "Tambah keluarga untuk Ahmad Rahman" + 2 x 2 grid, and the peek form "Tambah
      keluarga".
    - 24 Zoom bar: `minus`, "100%", `plus`, `maximize` "Lihat semua"; "Ke Anda" beside it.
    - 25 Generation rail: "I 1940-an", "II 1960-an", "III 1990-an", "IV 2020-an" (64) and numerals only (36).
    - 26 Legend: a 3-row excerpt (full list on Keterangan).
    - 27 Search: "Cari nama…" + kbd "⌘K"; results "Citra · anak Ahmad Rahman & Nadia".
    - 28 Skeleton: a card-shaped skeleton (static on the board; the pulse lives on Gerak).
    - 29 Empty state: Garis Keluarga fragment, h3 "Belum ada kode aktif", one sentence "Buat undangan, lalu
      kirim lewat WhatsApp ke grup keluarga.", one outline button "Buat undangan".
    - 30 Wordmark / mark (28 + 22).
    - 31 Share cover: a 195 x 422 half-scale thumbnail of the cover (full one on Share-phone).
    - 32 Plan meter: "38 dari 50 orang" (normal), "46 dari 50 orang" (`clock` "Hampir penuh"), "50 dari 50
      orang" (`lock` "Penuh"); never red.
    - 33 RadioCard: "Pembaca" selected ("Dipilih" + `check`), "Kontributor".
    - 34 ConfirmDialog (440): "Hapus hubungan ini?" body "Budi tidak lagi tercatat sebagai anak Nadia. Orang-orangnya tetap ada." "Batal" + outline danger "Hapus hubungan".
    - 35 Lightbox: a dark (`#14201A`) full frame thumbnail with `x` "Tutup" and a picture slot "Foto".

Tree requests: none beyond kit `node-states` (light and dark, full and compact).

Sticky notes:
- "Borders before shadows: today a light card on a light page is 1.12:1 and disappears in sunlight. Every card
  and control now has a 3:1 edge; the one shadow is for floating layers only (audit: system.md)."
- "Digits: Atkinson's zero is slashed, so years read '194Ø'. The Angka face (Literata digits, 3.6 KB) sets every
  number except invite codes (DECISIONS G1)."
- "Fourteen pixels is the floor everywhere, including chips, badges and legal text; today 64 % of sizes are
  13 px or less (audit: system.md)."

Acceptance:
- Every token of §3.2 and §3.3, every type role of §4.5, every primitive 1-35 is present with its listed states.
- The dark panel uses only §3.3 values; status pills show icon + word in both themes.
- No text under 14 px (including state labels and ratios). Only the Button card shows the filled variant in
  several states; every other specimen shows at most one filled button.

### 2.3 Merek.dc.html

- Page `arah` · 1440 x about 2700 · not interactive · documentation board, `<html lang="en">`.
- Purpose: the mark, the wordmark, the motif, icons, app icons and the do/don't rules.

Content top to bottom:
1. Title "Merek" + sub "The mark is the tree's own grammar: a man, a woman, the '=' of marriage, and the next
   generation."
2. **The mark** (H2 "Tanda Keluarga"): the 32 grid mark (DECISIONS §6.2 SVG, exact) at 32, 64, 128 and 256
   px; the 128 one on a light 32 x 32 grid with stroke widths labelled ("2 px", "1.5 px rule"); the 16 cut at
   16, 32 and 64 px; a caption line each "32 grid: 24 px and up", "16 grid: favicon, under 24 px".
3. **Wordmark** (H2 "Lock-up"): light on `#EDF1E7`, on `#FCFDF9`, and on `--deep` `#123F2C` (strokes
   `#F1F5EF`, diamond `#62C281`, text `#F1F5EF`); mark-only version for under 360 px with its aria label
   "Jejak Silsilah"; clear space = the height of the square (rule shown with dimension lines drawn as plain
   1 px rules); one lock-up, no tagline.
4. **Name rules** (H2 "Nama"): "Jejak Silsilah" everywhere; manifest short name "Silsilah"; title template
   "%s · Jejak Silsilah", default "Jejak Silsilah · Pohon keluarga besar Anda". Tag "Bawaan · pemilik bisa
   ubah (#1)".
5. **Garis Keluarga motif** (H2 "Garis Keluarga"): the fragment (the "=" rule, a stem, a bar and three drops
   ending in square, circle, diamond; 1.5 px strokes) at its two sizes (160 x 108 and 360 x 240); then the
   five allowed places as small crops: share cover corner (on deep, `#C6D8CB` at 22 %), landing final band,
   OG card, an empty state (`#56635A` at 18 %), the 404 page; then the never-list as text: "never under text
   or within 24 px of it, on the tree canvas, animated, tiled, faded, coloured, wider than 360 px".
6. **Icons** (H2 "Ikon"): lucide normalised (stroke 1.75) at 16 / 20 / 24, each with its fixed meaning word
   under it: `clock` "Menunggu", `check` "Selesai", `circle-alert` "Galat", `info` "Info", `user-check` "Akun
   terhubung", `archive` "Diarsipkan", `locate-fixed` "Pusat tampilan", `lock` "Disembunyikan", `plus`
   "Tambah", `arrow-up` "Orang tua", `heart` "Pasangan", `arrow-down` "Anak", `arrow-left-right` "Saudara",
   `x` "Tutup", `minus` "Perkecil", `maximize` "Lihat semua", `search` "Cari", `ellipsis` "Lainnya",
   `inbox` "Usulan", `share-2` "Bagikan", `pencil` "Ubah", `arrow-up-right` "Sudah tampil", `circle-help`
   "Belum diketahui", `user` "Anda". In-house glyphs: the three gender glyphs (24 and 16) and the 13 legend
   line glyphs. Tag "Bawaan · pemilik bisa ubah (#8)".
7. **App icons** (H2 "Ikon aplikasi"): `apple-touch-icon` 180 (mark at 60 % on `#175A3E`, strokes
   `#F1F5EF`), `icon-192` and `icon-512` (transparent), `icon-512-maskable` (mark at 56 % inside a dashed
   80 % safe-zone guide drawn as a 1 px `#717A6E` circle outline, labelled "zona aman 80 %"), favicon 16 and 32
   (small cut); a home-screen mock row: three 60 x 60 tiles with the label "Silsilah" 14 px under the icon;
   `theme-color` swatches `#EDF1E7` (terang) and `#0F1511` (gelap).
8. **Do / don't** (H2 "Boleh / jangan"): 8 pairs of small tiles, each tile 300 x 180 with the word "Boleh" +
   `check` or "Jangan" + `x` (icon + word, not colour alone): mark in Rimba vs recoloured gold; upright vs
   rotated; filled Pucuk diamond vs outlined diamond; static vs "dianimasikan" (shown as three motion ghost
   frames); plain vs inside a circle badge; motif in a corner vs motif behind text; one fragment vs tiled
   pattern; the share cover without a banyan vs a leafy tree drawing (drawn as a generic leaf outline, struck).

Tree requests: none.

Sticky notes:
- "Mark: a square (man) and a circle (woman) joined by '=', with one stem to a Pucuk diamond for the next
  generation. It teaches the tree's grammar and avoids the banyan, leaves, religion and region (DECISIONS §6.2)."
- "Motif: the only ornament is one fragment of the tree's own lines, at about 1.6:1 so it never competes with
  text. Today's gradients and glows go (audit: landing.md)."

Acceptance:
- Mark SVGs are character-for-character the DECISIONS §6.2 paths and colours; no other mark variant.
- The motif appears only in the five allowed places plus its specimen; never under text.
- Every icon specimen has a word beside or under it; no emoji; no gold anywhere.

---

## 3. Batch B2 "motion": Gerak

Read for this batch: DECISIONS §7 (all), §8.2-8.4, §8.6, §9 rows 12-15 and 22-24, §11.11, §11.14; BRIEF
B (holes, events) and K 99; spec-editor §10 "Motion catalogue" (lines 1569-1622) only for the row names (its
values are void).

### 3.1 Gerak.dc.html

- Page `arah` · 1440 x about 3600 · **is_interactive** · documentation board, `<html lang="en">`, specimens in
  `lang="id"`.
- Purpose: every motion of "Tumbuh" playable, with its tokens, so the owner can judge calm vs lively.

How motion works on this board (BRIEF A6, B18, K99):
- No `@keyframes` and no animation library. Every demo animates with inline `transition` declarations on
  `transform`, `opacity` and colours only, and a `phase` value in `state` that the "Putar" handler changes.
  Durations and curves are the literal token values of DECISIONS §7.1 (e.g. `transition: transform 280ms
  cubic-bezier(0.65, 0, 0.35, 1)`).
- "Putar" (outline button 48, `play` icon + word) resets the demo to its start state with transitions off
  (one render), then on the next frame (`setTimeout(…, 30)`) sets the end state with transitions on; staged
  steps use further timeouts at the token offsets (e.g. t 120). Base markup is the final state, so with
  scripts off every demo shows its end.
- A board-level switch at the top, "Gerak dikurangi" (Switch, off by default), sets every duration and delay to
  0 ms (holes on the `transition` values), so each demo jumps to its final state; under each demo a 14 px line
  "Gerak dikurangi: {final state in words}".
- No loops: the skeleton pulse demo plays 3 cycles on "Putar" and stops (the real one loops; a note says so).
- Each demo card (1312 wide, 1 px `#D3D9CC`, radius 16, `#FCFDF9`, padding 24): left column 360 (title H3 in
  English + the Indonesian event name in `lang="id"`, the token line, e.g. "--dur-move 280ms ·
  --ease-move", one sentence on what moves and what never moves, the reduced-motion line, "Putar"); right
  column the stage (a canvas-coloured `#EDF1E7` box with 1 px border, radius 10).

Content top to bottom:
1. Title "Gerak · Tumbuh" + sub "Everything new grows from the line it belongs to. The camera moves once and
   never under a finger." + the "Gerak dikurangi" switch.
2. **Tokens** (H2 "Token"): the 13 rows of §7.1 as a table ("Token", "Nilai", "Dipakai untuk"), plus the
   §7.1 JS constants line; then the 14 rules of §7.2 as a numbered list (English, short); then the §7.3 table
   ("Surface", "May move", "Never").
3. **Demos** (H2 "Coba sendiri"), one card each, in this order:

| # | Demo (EN / ID) | Stage content | What plays (exact, from §7.4 / §9) | Final state |
|---|---|---|---|---|
| D1 | Selection / "Memilih orang" | T-G1 | tap target toggles selected Ahmad Rahman ↔ Dewi Rahman, S.Pd.: ring opacity 0→1 and path stroke `#56635A`→`#175A3E`, 160 ms standard. The stage cards are real `button`s; tapping a card plays it too | selected + path drawn |
| D2 | A person arriving / "Orang baru tiba" | T-G2a → T-G2b | others FLIP to new positions 280 move from t 0; Gilang's drop scaleY 0→1 from the bar 200 enter (`transform-origin` top); Gilang's card opacity 0→1 + translateY 8→0, 240 enter from t 120; then the toast "Gilang ditambahkan sebagai anak Ahmad Rahman & Rina" + "Urungkan" enters translateY 16→0 + opacity 240. "Urungkan" in the toast plays the leaving motion: card opacity→0 + scale 0.96, 160 exit, then FLIP 280 | Gilang in place, toast shown (8 s note) |
| D3 | Expand and collapse a family / "Membuka '3 anak'" | T-G3a (folded, pill "3 anak") ↔ T-G3b (open) | expand: pill opacity→0 120; bar scaleX from the stem 200 enter; Eka, Fajar, Gilang opacity 0→1 + translateY -8→0, 280 enter, 30 ms apart in birth order; others FLIP 280. Collapse (second "Putar" or tap "Ciutkan anak"): children opacity→0 + translateY→-6, 180 exit; pill back 120 after; FLIP 280 | open |
| D4 | View switch / "Ganti tampilan" | T-G4a (Garis keturunan) ↔ T-G4b (Leluhur of Citra) + a segmented "Garis keturunan · Leluhur" above the stage | nodes in both views FLIP 320 move; leaving nodes opacity→0 160 exit; arriving opacity 0→1 200 enter from t 120; camera fit in the same frame 320 | Leluhur drawn |
| D5 | Zoom level switch / "Baca ↔ Ikhtisar" | T-G5a (k 1 Baca) ↔ T-G5b (k 0.6 Ikhtisar) + zoom bar `minus` "100%" `plus` | camera scale 240 standard (a transform on the world group); at the crossing, cards and bars cross-fade 160 and the screen-space labels fade in 160; the readout changes "100%"→"60%" | Ikhtisar with labels |
| D6 | Sheet detents / "Lembar HP" | a 390 x 640 phone crop with the tree behind and the person sheet for Ahmad Rahman | buttons "Intip", "Setengah", "Penuh" move the sheet by translateY only, 280 enter; the camera offsets so Ahmad stays above the sheet (one camera move, 400 standard) | half |
| D7 | Dialog, menu, toast / "Dialog, menu, pesan" | three small stages | dialog "Ubah pernikahan": opacity + translateY 8, in 240 enter, out 160 exit (no scale); menu (rows "Ubah", "Buka profil", "Ciutkan anak"): opacity + translateY -4, in 160, out 120; toast: translateY 16 + opacity, in 240, out 160. Each stage has "Buka" / "Tutup" | open |
| D8 | First reveal / "Pertama kali tampil" | T-G8 (compact, like the landing hero) | row r: lines grow at r x 80 ms (scaleY / scaleX from their origin, 240 enter), nodes opacity 0→1 + translateY 6→0 at r x 80 + 120; 4 rows, all done by 600 ms. Note: "once per session (sessionStorage `silsilah_reveal_/`); the H1, text and buttons never move" | drawn |
| D9 | Ghost approved / "Usulan disetujui" | T-G9a (Kirana ghost) → T-G9b (Kirana real) | fill and edge colour pending→living 240 standard; the dashed layer fades out while the solid layer fades in (opacity 240); the dashed drop likewise; chip `check` "Disetujui" appears and fades after 4 s (160) | Kirana solid, chip gone |
| D10 | Press and hover / "Tekan" | filled "Tambah orang", outline "Ubah", a tree card | press scale 0.98 over 90 ms on pointerdown (state), back on pointerup; hover colour only, 160 (edge `#34433A` on the card) | rest |
| D11 | Camera centring / "Ke Anda" | T-G11 (k 1, Citra off-screen) + "Ke Anda" button | the world translates 400 standard so Citra is centred at 40 % height; a pointerdown on the stage stops it where it is | Citra centred |
| D12 | Save status / "Menyimpan" | the top-bar status slot | after 400 ms: spinner + "Menyimpan…" (a true in-progress state, 3 turns then stop on the board); then `check` swaps in by opacity 160 + "Tersimpan" | "Tersimpan" |

Interactions (state machine per demo): `phase ∈ {start, playing, end}`; "Putar" → start (no transition) →
playing (timeouts at the listed offsets) → end; D1, D4, D5, D6, D7 also toggle back on a second press; D2's
"Urungkan" goes end → leaving → start. The "Gerak dikurangi" switch forces every transition to 0 ms and
every demo straight to its end state.

Tree requests (all `member`, light):
- `T-G1: rahman · lineage · FULL · k 1 · 900 x 360 · start Ahmad Rahman · selected Ahmad Rahman / Dewi Rahman, S.Pd. (two renders) · centred H. Bapak Rahman · member · baca` (rows I-II).
- `T-G2a: rahman · lineage · FULL · k 1 · 900 x 420 · start Ahmad Rahman · selected Ahmad Rahman · centred H. Bapak Rahman · member · baca` and `T-G2b`: the same on `rahman+gilang` (same camera; the kit's `layoutShift` keeps Ahmad still).
- `T-G3a: rahman+gilang · lineage · FULL · k 1 · 900 x 420 · start Ahmad Rahman · selected Ahmad Rahman · member · baca · fold:{Ahmad Rahman+Rina}` (pill "3 anak") and `T-G3b` unfolded.
- `T-G4a: rahman · lineage · FULL · k 0.9 · 900 x 480 · start Citra · selected Citra · member · baca`; `T-G4b: rahman · ancestors(Citra) · FULL · k 0.9 · 900 x 480 · start Citra · selected Citra · member · baca` (Nadia's parents dashed "Ayah belum diisi", "Ibu belum diisi").
- `T-G5a: rahman · all · FULL · k 1 · 900 x 480 · start Ahmad Rahman · selected Ahmad Rahman · member · baca`; `T-G5b`: same at k 0.6 · ikhtisar.
- `T-G6: rahman · lineage · COMPACT · k 1 · 390 x 640 · start Ahmad Rahman · selected Ahmad Rahman · member · baca · rail` (rail 36, numerals only).
- `T-G8: rahman-hero · lineage · COMPACT · k 1 · 640 x 560 · whole tree · selected Dewi Rahman, S.Pd. · centred Citra · member · baca` (the landing hero tree, see §4.1).
- `T-G9a: rahman · lineage · FULL · k 1 · 900 x 360 · start Citra · selected Kirana · member · baca · ghost:Kirana`; `T-G9b: rahman-approved` same camera.
- `T-G11: rahman · all · FULL · k 1 · 900 x 420 · start H. Bapak Rahman · centred Citra · member · baca` and the same with start Citra.

Sticky notes:
- "Saving: today every save re-frames the camera twice and nothing confirms it (audit: capture-app.md #3).
  Now the family makes room, the new line grows from the bar, the person arrives, and a toast offers
  'Urungkan', all within 600 ms."
- "Calm by rule: no overshoot or bounce, exits are two thirds of their enter, the camera never moves while a
  finger is down, and reduced motion shows the end state at once (DECISIONS §7.2)."
- "Removed for good: line drawing with stroke-dashoffset, hover dimming of the rest of the tree, count-ups and
  the 'Putar ulang' replay on the landing (DECISIONS §11.11)."

Acceptance:
- 12 demos, each with "Putar", its token line and a reduced-motion line; all work in the local render.
- Only transform, opacity and colour properties carry transitions (grep the board for `transition:` values).
- With "Gerak dikurangi" on, every demo ends at once; with scripts off, every stage shows its final state.
- Toast, ghost and card copy exactly as written above; filled buttons appear only inside specimens (the D7
  dialog footer "Simpan perubahan" and D10's "Tambah orang"); "Putar" is always outline.

---

## 4. Batch B3 "landing": Landing, Landing-phone, OG

Read for this batch: DECISIONS §2, §3.1-3.2, §3.8, §4.5-4.8, §5.1, §5.5-5.7, §6.2-6.3, §7.3, §7.5, §8.2-8.4,
§8.6, §9 rows 1, 5, 8, 30, §9.1 (OG bullet), §10 rows 7, 17, 18, 20, 21, 22, §11.8, §11.14, §11.16, §11.19-11.21,
§11.23, §11.24, §11.29. Spec (extra detail; DECISIONS and this section win): spec-landing §2.2-2.3 (lines
93-138), §3.1 (144-229, minus header heights and the theme rows), §3.3-3.12 (382-1133, minus the voided parts
listed in DECISIONS §11.1), §3.13 (1134-1155), §6.1 (1414-1437).

Changes this section makes to spec-landing, binding for the board (each is also a §12 gap/choice):
- No theme control anywhere on the landing (always light, DECISIONS §3.1): the menu sheet's "Tema" row and the
  footer "Tema gelap" switch are removed.
- No scroll-triggered motion in any section (DECISIONS §7.3 allows only the hero reveal, the menu and the FAQ
  icon): spec motions for How, Family, Privacy, Structures are dropped; the pricing switch changes colour only
  (160) and the two prices swap without animation.
- Role words: "Pembaca" for "penonton", "Kontributor" for "editor"; the privacy cards read "Dilihat Pemilik dan
  Kontributor" / "Dilihat Pembaca dan lewat tautan" (not "pengelola").
- Structures: 4 vignettes drawn by the kit at the Baca level (not 5 tiny box drawings): "Lima generasi" is
  dropped because a 5-row chain cannot be drawn at k ≥ 0.9 in a card; the Gratis 4-generation fact stays in
  pricing and FAQ.
- Kinship section: no regional style switch (§10 #17: only "Umum" ships); the table shows "Umum" only.
- Footer legal routes `/privasi`, `/ketentuan`, `/pengembalian-dana`, `/kontak` (DECISIONS §11.23).

### 4.1 Landing.dc.html

- Page `depan` · PAGE, `"expand":"fill"`, w 1440 · h about 7000 (its real height at 1440; report it) ·
  **is_interactive** (hero tap, pricing switch, FAQ disclosures, menu not needed at 1440).
- Purpose: the full landing as crawlers and visitors get it, Indonesian, light, one filled button per screen.
- Layout: fluid root (BRIEF 29-31): sections in a `max-width: 1360px` (hero, header) or `1120px` (others)
  container with side padding 48 (32 from 760, 20 under 760), grids `repeat(auto-fit, minmax(min(…px, 100%),
  1fr))`. Section gap 96. Anchored sections have `id`s `top`, `how`, `family`, `privacy`, `kinship`,
  `heritage`, `print`, `pricing`, `faq`.

Content top to bottom (exact copy):

1. **Header** (64, `#FCFDF9`, 1 px `#D3D9CC` bottom): mark 28 + "Jejak Silsilah"; nav (16/600, 48 tall hit
   areas, 24 apart) "Cara kerja" `#how` · "Bersama keluarga" `#family` · "Privasi" `#privacy` · "Harga"
   `#pricing` · "Tanya jawab" `#faq` · "Blog" `/blog`; right: segmented "ID | EN" (ID selected, 48), text button
   "Masuk", outline "Mulai gratis". A visually hidden first link "Langsung ke isi".
2. **Hero** (`id="top"`, min-height 688 px, two columns `minmax(0,1fr) 640px`, gap 64, vertically centred):
   - label "Aplikasi silsilah keluarga · buatan Indonesia" (14/20 600 `#535E56`, sentence case)
   - H1 (Literata 600, `clamp(40px, 1.6rem + 2.8vw, 56px)`/1.08, `text-wrap: balance`, `#14201A`, roman):
     "Buku silsilah keluarga Anda, kini bisa dibuka dari WhatsApp."
   - lede (Atkinson 20/30 `#34433A`, max 60ch): "Catat keluarga besar dengan benar, termasuk pernikahan kedua
     dan anak angkat, lalu bagikan lewat WhatsApp. Data kerabat yang masih hidup tetap privat."
   - row: filled 56 "Buat pohon keluarga, gratis" + `arrow-right` (the screen's one filled button); text link
     48 "Lihat cara kerjanya" + `arrow-down` → `#how` (§10 #18 fallback: no showcase tree yet).
   - trust line 14/20: `check` 16 + "Gratis hingga 50 orang · 4 generasi · tanpa kartu"
   - text link 16: "Punya kode undangan? Gabung di sini" → `/join`
   - **hero tree card** (640 wide, radius 16, 1 px `#D3D9CC`, fill `#EDF1E7`): top row (48): tag "Contoh"
     (component 8) + 14/600 `#535E56` "Keluarga Besar Rahman"; the tree **T-L1** (640 x 560); bottom strip
     (`#FCFDF9`, 1 px `#D3D9CC` top, padding 16 20, `aria-live="polite"`): line 1 (Atkinson 600 16/24
     `#14201A`) and line 2 (16/24 `#34433A`), heights fixed for 2 + 1 lines so nothing jumps.
   - The card's `aria-label`: "Contoh pohon keluarga Rahman, dilihat dari Citra. Ketuk seseorang untuk melihat
     hubungannya dengan Citra."
   - Interaction: every card in T-L1 is a `button`; tapping one makes it the selected person (selection 160),
     redraws the path (kit render for that selection) and swaps the two lines (opacity 160). Citra stays
     centred. Default (also no-JS and reduced motion): Dewi selected. Lines per selected person:

     | Selected | Line 1 | Line 2 |
     |---|---|---|
     | Dewi Rahman, S.Pd. (default) | "Ketuk siapa saja. Dewi adalah bibi Citra, adik perempuan ayahnya." | "Biasa dipanggil: Tante, Bibi" |
     | H. Bapak Rahman | "Ketuk siapa saja. H. Bapak Rahman adalah kakek Citra, ayah dari ayahnya." | "Biasa dipanggil: Kakek" |
     | Hj. Ibu Siti | "Ketuk siapa saja. Hj. Ibu Siti adalah nenek Citra, ibu dari ayahnya." | "Biasa dipanggil: Nenek" |
     | Ahmad Rahman | "Ketuk siapa saja. Ahmad Rahman adalah ayah Citra." | "Biasa dipanggil: Ayah, Bapak" |
     | Nadia | "Ketuk siapa saja. Nadia adalah ibu Citra." | "Biasa dipanggil: Ibu" |
     | Budi | "Ketuk siapa saja. Budi adalah kakak laki-laki Citra." | "Biasa dipanggil: Kak, Abang" |
     | Gita | "Ketuk siapa saja. Gita adalah kakak ipar Citra, istri kakaknya." | (empty line, height kept) |
     | Hana | "Ketuk siapa saja. Hana adalah keponakan Citra, anak perempuan kakaknya." | (empty) |
     | Citra | "Ini Citra, pusat tampilan ini. Ketuk kerabat lain untuk melihat hubungannya." | (empty) |

     (These are the strings the kinship engine must produce at build time, DECISIONS §11.14; see §12 G7.)
3. **Structures** (`id` none; H2 Literata 600 32/38): label "Contoh" tag right of the H2; H2 "Bisa mencatat
   yang tak muat di bagan kertas."; lede "Keluarga nyata jarang serapi bagan sekolah. Begini Jejak Silsilah
   menggambarnya." Then a 2 x 2 grid (`minmax(min(520px,100%),1fr)`, gap 24) of cards (`#FCFDF9`, 1 px
   `#D3D9CC`, radius 16, padding 20): drawing box (fill `#EDF1E7`, radius 10, height 300) with the kit tree,
   then H3 and caption (16/24):
   - "Pernikahan kedua" · T-L2 · "Anak dari setiap pernikahan tetap di bawah kedua orang tuanya. Urutan dan
     akhir pernikahan tertulis di garisnya: ke-1 · cerai 2001, ke-2."
   - "Anak angkat" · T-L3 · "Cincin kecil dan kata angkat menandai anak angkat. Ia tetap anak keluarga ini, di
     satu tempat saja."
   - "Saudara seayah" · T-L4 · "Citra dan Eka satu ayah, beda ibu. Jejak Silsilah menyebut mereka saudara
     seayah, bukan saudara tiri."
   - "Orang tua belum diketahui" · T-L5 · "Yang belum diketahui ditandai belum diisi, bukan ditebak. Siapa pun
     yang tahu bisa melengkapinya nanti."
4. **How it works** (`id="how"`): label "Cara kerja"; H2 "Tiga generasi pertama dalam sepuluh menit."; 3
   columns (gap 32), each: a fragment card (200 tall, `#FCFDF9`, 1 px `#D3D9CC`, radius 10, tag "Contoh",
   `aria-hidden` with a visually hidden sentence), a step number in a 32 px circle (1.5 px `#717A6E`,
   Literata 600 18 digits), time 14/600 `#535E56`, title H3, body 16/24:
   1. fragment: "Langkah 2 dari 4" (14 `#535E56`), "Siapa orang tua Anda?" (h3), field "Ayah" value "Ahmad
      Rahman", field "Ibu" value "Nadia", inert outline "Lanjut". Time "2 menit"; title "Tambahkan diri Anda
      dan orang tua"; body "Lalu kakek dan nenek. Cukup nama; tanggal dan foto bisa menyusul. Beberapa nama
      bisa diketik sekaligus." Hidden sentence "Contoh: langkah mengisi orang tua".
   2. fragment: a neutral link-preview card: thumbnail 96 x 96 (the share OG card of §4.3 at 8 % scale: a
      `#123F2C` square with "Keluarga Besar Rahman" is too small to read, so draw only the mark on deep),
      title 16/600 "Pohon Keluarga Besar Rahman", description 14 "12 orang · 4 generasi · sejak 1940. Lihat
      silsilahnya dan temukan bagaimana Anda bersaudara.", domain 14 `#535E56` "jejaksilsilah.id". No
      WhatsApp colours or logo. Time "1 menit"; title "Bagikan ke grup WhatsApp"; body "Kirim tautan lihat saja
      atau kode undangan. Tautan langsung terbuka di ponsel, tanpa memasang aplikasi dan tanpa akun." Hidden
      "Contoh: pratinjau tautan di WhatsApp".
   3. fragment: status pill pending `clock` "Menunggu persetujuan"; "Budi mengusulkan perubahan" (16/600);
      "Tanggal lahir H. Bapak Rahman: 12 Maret 1940 → 12 Maret 1939"; note 14 "Menurut cerita Bu Dewi, Bapak
      lahir setahun lebih awal."; inert outline danger "Tolak" and inert outline "Setujui". Time "Seminggu ke
      depan"; title "Kerabat ikut melengkapi"; body "Kerabat menandai dirinya dengan "Ini saya" dan menyarankan
      koreksi; Anda yang menyetujui. Dengan paket Keluarga, mereka juga bisa menambah cabangnya sendiri."
      Hidden "Contoh: usulan perubahan yang menunggu persetujuan".
5. **Together with the family** (`id="family"`): label "Bersama keluarga"; H2 "Satu orang memulai, seluruh
   keluarga ikut."; lede "Undang kerabat lewat tautan atau kode. Siapa pun bisa melihat dan membantu; Anda yang
   memutuskan apa yang masuk ke pohon." Then 2 columns 7fr / 5fr:
   - left: table (BRIEF H) caption "Siapa bisa apa", columns "", "Gratis", "Keluarga" (visually hidden "dan
     Warisan, Paguyuban"); rows (cell = icon + word; `check` "Bisa", `minus` + text):
     "Melihat pohon, juga tanpa akun" · Bisa · Bisa; "Menandai diri dengan "Ini saya" dan memperbarui profil
     sendiri" · Bisa · Bisa; "Menyarankan koreksi data" · Bisa · Bisa; "Menulis kenangan tentang kerabat yang
     telah wafat" · Bisa · Bisa; "Menambah orang dan cabang" · "Hanya Pemilik" · "Kerabat sebagai Kontributor,
     dengan persetujuan Anda"; "Galeri foto, dokumen dan rekaman suara" · "Foto profil saja" · "Bisa, 20 GB".
   - right, two fragments (tag "Contoh"): invite code card: title "Kode undangan", code "RAHMA-7K4PQ9" (code
     style 20/24 700, letter-spacing 0.08em, slashed-zero face), hint "Bacakan kodenya, atau minta kerabat
     memindai QR dengan kamera ponsel.", a 96 x 96 neutral QR placeholder (a 6 x 6 grid of `#14201A` and
     `#FCFDF9` squares in a fixed pattern) with tag "Contoh", inert outline "Tampilkan besar"; history card:
     title "Riwayat", rows "Dewi menambahkan Hana · 2 hari lalu" and "Dewi mengubah tanggal lahir
     Gita · kemarin", each with an inert text button "Kembalikan".
   - under both, 3 points in a row (icon 24 + bold lead + sentence): `users` **"Untuk orang tua."** "Tautan dari
     WhatsApp langsung terbuka di ponsel. Tak perlu memasang aplikasi atau membuat akun untuk melihat.
     Tulisannya berbahasa Indonesia."; `shield-check` **"Tak ada yang hilang."** "Setiap perubahan tercatat:
     siapa, apa dan kapan. Perubahan bisa dikembalikan, dan data ganda bisa digabungkan."; `user-cog` **"Admin
     cadangan."** "Tunjuk satu orang cadangan. Jika Anda tidak aktif 60 hari, ia bisa meninjau usulan; setelah
     180 hari, ia bisa mengambil alih pohon."
6. **Privacy** (`id="privacy"`, full-width band `#123F2C`, text `#F1F5EF`, secondary `#C6D8CB`; padding 96
   0): label "Privat sejak awal" (14/600 `#C6D8CB`); H2 "Data keluarga Anda tetap di dalam keluarga."; lede
   "Untuk kerabat yang masih hidup, tanggal dan tempat lahir, tempat tinggal, foto, catatan dan kontak
   disembunyikan dari Pembaca dan tautan publik. Penyaringan terjadi di server kami, sebelum data sampai ke
   layar siapa pun." Points (icon `#C6D8CB` + bold + sentence): `eye` **"Nama tetap terlihat."** "Supaya
   keluarga saling mengenali, nama tampil di tautan publik. Tautan bisa Anda matikan kapan saja.";
   `user-check` **"Anda yang menentukan peran."** "Pemilik, Kontributor atau Pembaca, untuk setiap orang yang
   Anda undang."; `ban` **"Tanpa iklan, selamanya."** "Kami tidak menjual data keluarga atau memakainya untuk
   iklan."; `download` **"Data Anda milik Anda."** "Ekspor seluruh pohon sebagai GEDCOM kapan saja, di paket
   apa pun." Right column: two cards side by side (`#FCFDF9`, radius 10, text `#14201A`), tag "Contoh" under
   them; left "Dilihat Pemilik dan Kontributor": avatar 64 female circle "N", rows (label 14 `#535E56` above
   value 16): "Nama" "Nadia", "Lahir" "10 Februari 1967", "Tempat lahir" "Bandung", "Catatan" "Pindah ke
   Surabaya, 1990", "Telepon" "0812-0000-0000"; right "Dilihat Pembaca dan lewat tautan": a 64 px tile with
   `lock` + "Foto disembunyikan", "Nama" "Nadia", then each other value replaced by `lock` 16 + "Privat".
   `role="img"` + aria-label "Perbandingan: Pemilik dan Kontributor melihat semua data Nadia; Pembaca dan
   pengunjung tautan hanya melihat namanya."
7. **Kinship** (`id="kinship"`): label "Kita ini saudara apa?"; H2 "Tahu sebutan untuk setiap orang."; lede
   "Pilih dua orang di pohon, dan Jejak Silsilah menyebut hubungannya, lengkap dengan panggilan yang biasa
   dipakai."; small "Tiap keluarga bisa berbeda; anggap sebagai panduan."; text link "Coba di contoh pohon" +
   `arrow-up` → `#top`. Right: table "Contoh" with columns "Hubungan", "Sebutan", "Biasa dipanggil"; rows:
   "H. Bapak Rahman bagi Citra" · "kakek" · "Kakek"; "Hj. Ibu Siti bagi Citra" · "nenek" · "Nenek"; "Dewi bagi
   Citra" · "bibi" · "Tante, Bibi"; "Budi bagi Citra" · "kakak laki-laki" · "Kak, Abang"; "Citra bagi H. Bapak
   Rahman" · "cucu perempuan" · "Cucu". The "Biasa dipanggil" column in Literata 600 20/26 `#14201A` (not
   green: green is for actions).
8. **Heritage and print** (`id="heritage"`): label "Kenapa keluarga mulai"; H2 "Saat ini sejarah keluarga Anda
   tersimpan di tiga tempat, dan tak satu pun bertahan lama."; 3 cards, each: problem title (H3), body, risk
   line (`minus` + 14/600), a 1 px rule, answer (icon 24 + bold title + body), fragment (tag "Contoh"):
   - "Ingatan para sesepuh" / "Nenek tahu sepupu mana menikah dengan siapa, dan dari mana keluarga berasal.
     Belum ada yang menuliskannya." / "Hilang dalam satu generasi" → `mic` **"Simpan suara dan ceritanya."**
     "Rekam sesepuh bercerita, atau tuliskan kisah, resep dan pusaka keluarga di profilnya. Rekaman suara
     tersedia di paket Keluarga." Fragment: tag "Cerita", title "Merantau dari Klaten ke Jakarta", "pada H.
     Bapak Rahman", first line of the seeded story.
   - "Grup WhatsApp" / "Foto lama dikirim menjelang Lebaran, semua bertanya "ini siapa?", lalu seminggu kemudian
     tenggelam di bawah ratusan pesan." / "Hilang tertimbun obrolan" → `image` **"Foto tinggal di profil
     orangnya."** "Jawaban "ini siapa?" tercatat sekali, untuk seterusnya. Kerabat bisa menulis kenangan
     tentang yang telah wafat." Fragment: Kenangan "Bapak selalu membawa oleh-oleh dari Klaten setiap
     Lebaran." · "Dewi".
   - "Sekotak foto cetak" / "Foto pernikahan, bagan tulisan tangan dari reuni dulu, beberapa nama di balik
     foto. Hanya satu salinan, di satu rumah." / "Hilang karena banjir atau pindahan" → `file-text` **"Pindai,
     lalu catat sumbernya."** "Simpan pindaian foto dan dokumen. Bila keluarga berbeda ingatan, simpan versi
     lain berdampingan dengan sumbernya." Fragment "Sumber dan versi lain": "Tanggal lahir: 12 Maret 1940 ·
     Sumber: KTP" and "Versi lain: 1939 · Menurut cerita Bu Dewi".
   Then "Juga ada" (H3) as a 2 x 2 list (icon + 16): `calendar` "Peringatan 7, 40, 100 dan 1000 hari, serta
   perkiraan haul"; `cake` "Ulang tahun dan hari peringatan yang akan datang"; `map-pin` "Tempat asal dan
   perantauan keluarga"; `file-down` "Impor dan ekspor GEDCOM".
   Then the print row (`id="print"`): left a poster mock (280 x 396, white `#FFFFFF` paper with a 1 px
   `#D3D9CC` edge, title "Keluarga Besar Rahman" Literata 600 20, "4 generasi · 12 orang" 14, the tree T-L6,
   footer 14 "Dibuat dengan Jejak Silsilah · jejaksilsilah.id"); right: label "Untuk hari raya dan setiap
   reuni" (tag "Bawaan · pemilik bisa ubah (#21)" is a sticky, not on the page), H3 "Bawa pohonnya ke acara
   kumpul keluarga.", body "Poster untuk ruang tamu orang tua Anda, atau buku silsilah untuk setiap rumah.
   Dicetak langsung dari pohon Anda, jadi selalu versi terbaru.", price rows (16, digits tabular): "Poster A2
   · Rp 149.000", "Poster A1 · Rp 249.000", "Poster A1 berbingkai · Rp 349.000", "Buku silsilah, sampul keras
   · Rp 175.000 per buku · diskon 10% mulai 25 buku"; text link "Mulai dari pohon keluarga" + `arrow-right`.
9. **Pricing** (`id="pricing"`): label "Harga"; H2 "Satu paket untuk seluruh keluarga."; lede "Hanya pemilik
   pohon yang membayar. Kerabat bisa ikut patungan, mulai Rp 10.000." Then 4 cards (`repeat(auto-fit,
   minmax(min(250px,100%),1fr))`, gap 16, rows aligned with `grid-template-rows: subgrid` over name / tag /
   price / unit / sub / features / CTA; `#FCFDF9`, 1.5 px `#717A6E` for Keluarga, 1 px `#D3D9CC` for the
   others, radius 16, padding 24). Amount Literata 600 32/36; unit always its own line:
   - **Gratis**: tag line "Untuk memulai pohon"; "Rp 0"; "selamanya"; features (`check` 16 + 16/24): "Hingga
     50 orang, 4 generasi" · "Kerabat melihat tanpa batas dan menyarankan koreksi" · "Foto profil untuk setiap
     orang" · "Privasi, serta impor dan ekspor GEDCOM"; outline "Mulai gratis".
   - **Keluarga**: tag "Pilihan kami" (neutral, component 8) beside the name; tag line "Untuk penjaga silsilah
     keluarga"; segmented (48) "Tahunan · hemat 28%" | "Bulanan" (state `cycle`, default Tahunan); yearly:
     "Rp 249.000" / "per tahun" / "setara Rp 20.750 per bulan"; monthly: "Rp 29.000" / "per bulan" / "Berhenti
     kapan saja; tidak ada yang dihapus."; features: "Orang dan generasi tanpa batas" · "Kerabat ikut mengisi
     sebagai Kontributor, dengan persetujuan Anda" · "Galeri foto, dokumen dan rekaman suara (20 GB)" ·
     "Poster dan buku resolusi tinggi tanpa tanda air"; **filled** "Pilih Keluarga" (the pricing screen's one
     filled button).
   - **Warisan**: "Sekali bayar, seumur hidup"; "Rp 1.490.000"; "sekali bayar"; "Untuk 1.000 keluarga
     pertama"; features "Semua isi paket Keluarga" · "Tanpa perpanjangan"; outline "Pilih Warisan".
   - **Paguyuban**: "Untuk trah, bani atau marga"; "mulai Rp 2.500.000"; "per tahun"; mini table "Hingga 500
     orang · Rp 2.500.000", "Hingga 2.000 orang · Rp 3.500.000", "Tanpa batas · Rp 5.000.000"; features "Reuni
     dan daftar hadir (RSVP)" · "Nama paguyuban di cetakan dan halaman bagikan" · "Diskon cetak 15% (20% untuk
     Tanpa batas)" · "Penyimpanan 50 GB hingga 250 GB"; outline "Pilih Paguyuban" + text link "atau hubungi
     kami".
   Under the cards: note bar (1 px `#D3D9CC`, radius 10, padding 16): `lock` + **"Selalu gratis di setiap
   paket:"** "mengundang kerabat sebagai Pembaca, perlindungan privasi, dan ekspor GEDCOM. Jika paket berakhir,
   tidak ada yang dihapus; pohon tetap bisa disunting, hanya tidak bisa melebihi batas Gratis."; two notes:
   `hand-coins` **"Patungan."** "Pemilik membagikan tautan pembayaran; kerabat ikut membayar mulai Rp 10.000
   sampai paket terbayar."; `credit-card` **"Cara bayar."** "[CARA BAYAR]".
10. **FAQ** (`id="faq"`): 2 columns 4fr / 8fr; left label "Tanya jawab", H2 "Pertanyaan yang sering
    diajukan.", text link "Belum terjawab? Hubungi kami" → `/kontak`; right 7 disclosures (rows ≥ 56, question
    18/26 600, `plus` icon right that rotates 45° over 160 when open; answer 16/24, opacity 160; height snaps),
    the first open (state `open` = index set). Questions and answers exactly spec-landing §3.10 items 1-7 with
    these replacements: Q1 "dengan Pembaca tanpa batas" (for "penonton"); Q2 "kerabat juga bisa menambah
    sebagai Kontributor, dengan persetujuan Anda"; Q4 "disembunyikan dari Pembaca dan tautan publik"; numbers
    50, 4 and Rp 10.000 as in §1.6. Item 8 (payment) omitted until the owner states the method.
11. **Final band** (full-width `#123F2C`, centred, padding 96 0; the Garis Keluarga fragment 360 x 240 at the
    top-right, `#C6D8CB` at 22 %, at least 24 px from any text): label "Mulai minggu ini" (`#C6D8CB`); H2
    (Literata 600 40/44 `#F1F5EF`, roman) "Tuliskan sekarang, selagi mereka yang mengingat masih ada."; sub
    "Tiga generasi pertama hanya butuh sepuluh menit." (`#C6D8CB` 18/28); light filled 56 "Buat pohon keluarga,
    gratis" (fill `#F1F5EF`, text `#123F2C`, `arrow-right`); text link `#F1F5EF` underlined "Punya kode
    undangan? Gabung di sini".
12. **Footer** (`#FCFDF9`, 1 px `#D3D9CC` top): about column (mark + wordmark, "Aplikasi silsilah keluarga
    online, dibuat di Indonesia.", "jejaksilsilah.id"); "Produk": "Cara kerja", "Harga", "Cetak poster &
    buku", "Paguyuban", "Blog"; "Bantuan": "Tanya jawab", "Punya kode undangan?", "Masuk", "Buat akun",
    "Kontak"; "Legal": "Kebijakan privasi" `/privasi`, "Syarat dan ketentuan" `/ketentuan`, "Kebijakan
    pengembalian dana" `/pengembalian-dana`; "Bahasa": "Indonesia", "English". Link rows ≥ 48 tall. Bottom row
    (1 px rule): "© 2026 Jejak Silsilah · Setiap keluarga punya cerita."

Interactions (state machine): `heroSel` ∈ the 9 hero names (default "Dewi"), tap card → set; `cycle` ∈
{tahunan, bulanan}; `faqOpen` = set of open items (default {1}). No other state. Base render = defaults.

Tree requests:
- `T-L1: rahman-hero · lineage · COMPACT · k 1 · 640 x 560 · whole tree centred in the box (it fits at k 1) ·
  selected Dewi Rahman, S.Pd. (and one render per hero person for the tap states) · centred Citra · member ·
  baca · chips:on`. Expected: the path Citra – Ahmad Rahman – the founders' "=" – Dewi in 3 px `#175A3E`,
  `locate-fixed` in Citra's state slot, Dewi's 3 px selected edge + `#DCEDE1` fill; Ahmad = Nadia with the
  divorce break and "cerai 2001" (member view; only one marriage drawn, so no "ke-n").
- `T-L2: rahman-v-remarriage · all · COMPACT · k 0.9 · 512 x 300 · whole subset · selected none · member ·
  baca · chips:on` (Nadia | Ahmad Rahman | Rina with "ke-1 · cerai 2001" and "ke-2"; Budi, Citra; Eka).
- `T-L3: rahman-v-adopted · all · COMPACT · k 0.9 · 512 x 300 · selected none · member · baca` (Ahmad Rahman =
  Rina; Eka; Fajar with ring + "angkat").
- `T-L4: rahman-v-halfsib · all · COMPACT · k 0.9 · 512 x 300 · selected Eka · centred Citra · member · baca`
  (path Citra – Ahmad Rahman – Eka).
- `T-L5: rahman · ancestors(Gita) · COMPACT · k 0.9 · 512 x 300 · selected Gita · member · baca` (two dashed
  placeholders "Ayah belum diisi", "Ibu belum diisi" above Gita).
- `T-L6: rahman · all · FULL · k fit (about 0.17) · 248 x 300 · ikhtisar · member` (the poster mock: bars and
  at most a few non-overlapping 14 px labels; on white `#FFFFFF` with `#56635A` lines).

Sticky notes:
- "Hero: today the hero is an illustration (KinDemo) with stripped names (audit: landing.md). Now it is the real
  renderer on the seeded family, tagged 'Contoh': Citra is the centre, Dewi is picked, the path and the
  sentence say how they are related. Tap anyone to change it."
- "H1 is owner decision #7 (default shown; the alternative is 'Silsilah keluarga besar, jelas dibaca dari
  kakek-nenek sampai cucu.'). The secondary link is 'Lihat cara kerjanya' until you give us a showcase tree
  (#18)."
- "Pricing: every number comes from plans.py; 'Pilihan kami' is #20, the Paguyuban self-serve button is #22,
  and the print line 'Untuk hari raya dan setiap reuni' is #21. No count-ups, no gold, one filled button."
- "Kinship section: only the 'Umum' call terms ship until a native speaker checks the regional ones (#17);
  the five-style switch returns then."

Acceptance:
- One filled button visible per screen (hero CTA; Keluarga CTA in pricing; final band CTA): check at 1440 x 900
  windows down the page.
- Every price and limit equals §1.6; no "penonton", no bare "editor", no "Natal", no italic, no uppercase.
- The hero's default state shows the A5 final state and the two exact lines; tapping each of the 9 people
  shows its row of the table.
- All tree drawings are kit output; names ≥ 14 px on screen (k 0.9 compact gives 14.4 px names).
- The page reflows at 390 px without broken headlines (BRIEF 65); grids collapse to one column.

### 4.9 Landing-akhir.dc.html

- Page `depan` · a PAGE board (fluid root, "expand":"fill") · 1440 x its real height · not interactive. The
  continuation of Landing.dc.html (DECISIONS §12.18): the page is 9108 px tall at 1440 and the canvas limit is 8000,
  so the Landing board shows the first 8000 px and this board shows the sections that do not fit (the final band and
  the footer at least), with the same markup, generated by the same builder.

Sticky notes:
- "The end of the landing page. The page is 9108 px tall; the canvas shows at most 8000 px per board, so its last
  sections continue here. Nothing is cut from the page itself."

### 4.2 Landing-phone.dc.html

- Page `depan` · fixed root, w 1832 x h about 5000 (four phone-width columns: the page in two parts, then two
  state frames; the canvas limit is 8000 px, so the long page is split) · not interactive (the interactive
  version is the PAGE board at 1440; this board shows the phone layout as drawn).
- Purpose: the landing at 390 x 844 as a grandparent's cousin sees it from WhatsApp, plus the menu sheet and
  the dock.

Frames:
1. "Pengunjung · HP · seluruh halaman, bagian 1" (390 x about 4600: header to the end of "Bersama keluarga")
   and "Pengunjung · HP · seluruh halaman, bagian 2" (390 x about 4600: "Privasi" to the footer), side by side:
   every section of §4.1 in phone layout, top to bottom, with these phone rules (spec-landing phone wireframes, DECISIONS sizes):
   - header 56: mark 28 + "Jejak Silsilah" (Literata 600 18), text button "Masuk", button `menu` + "Menu" (48).
   - hero within the first 844 px: label "Aplikasi silsilah keluarga Indonesia" (one line), H1 40/44
     (3 lines), lede 18/28, filled 56 full-width CTA, text link "Lihat cara kerjanya", trust line; the invite
     line is hidden in the hero (it is in the menu and footer); the hero tree card full width (350) with
     T-LP1 (350 x 400) and the two lines under it. The card's bottom must be ≤ 844 from the top (measure and
     report; if it does not fit, shorten the tree box first, never the text).
   - structures: one column; each vignette drawing 350 x 220 with T-LP2..5 (Ikhtisar at the fit k, the
     subject person selected so its chips show).
   - how: vertical list with a 32 px number rail; fragments under each title, max 150 tall.
   - family: the table as a 3-column grid (label 50 %, Gratis 25 %, Keluarga 25 %), rows ≥ 56, 14 px cells;
     then the invite fragment; points as a list; the history fragment hidden.
   - privacy: copy first; the two comparison cards side by side (171 px each, gap 12), labels above values.
   - kinship: the table as 5 stacked rows (pair 14 `#535E56` on top, then "kakek" 16 and "Kakek" Literata 20
     side by side).
   - heritage: problem/answer cards stacked, fragments hidden; "Juga ada" a 1-column list of 48 px rows;
     print: poster mock 160 wide beside the H3, prices as 4 rows below.
   - pricing: Gratis and Keluarga full cards; Warisan and Paguyuban compact with a closed `<details>` "Lihat isi
     paket"; notes as a 3-row list.
   - FAQ one column (rows ≥ 56, question 18/26), first item open; final band; footer in 2 columns (Produk |
     Bantuan, then Legal | Bahasa), link rows ≥ 48.
   - page padding-bottom 64 (room for the dock, which is drawn in frame 3, not here).
2. "Pengunjung · HP · menu terbuka" (390 x 844): the hero behind, the menu bottom sheet (top radius 16,
   handle zone): header row "Menu" + `x` "Tutup"; rows 56: "Cara kerja", "Bersama keluarga", "Privasi",
   "Harga", "Tanya jawab", "Blog" (each with `chevron-right`); a rule; `key-round` "Punya kode undangan?";
   a rule; "Bahasa" + segmented "Indonesia | English"; a rule; outline "Masuk" + filled "Mulai gratis" (the
   sheet's one filled button; the hero CTA behind is covered by the sheet's scrim `rgb(20 32 26 / 0.4)` so
   only one filled button is visible). No "Tema" row.
3. "Pengunjung · HP · setelah hero, dok bawah" (390 x 844): the page scrolled to "Cara kerja", the dock 64 at
   the bottom (`#FCFDF9`, 1 px `#D3D9CC` top): "Gratis hingga 50 orang" 14/600 + filled 48 "Mulai gratis".

Tree requests:
- `T-LP1: rahman-hero · lineage · COMPACT · k 0.9 · 350 x 400 · start = midpoint of Citra and Dewi Rahman, S.Pd.
  (both in view) · selected Dewi Rahman, S.Pd. · centred Citra · member · baca` (the tree is clipped by the card
  edges; see §12 G9).
- `T-LP2..T-LP5`: as T-L2..T-L5 at `k fit · 350 x 220 · ikhtisar · selected {Ahmad Rahman | Fajar | Eka | Gita}
  · chips on the selected person's lines`.

Sticky notes:
- "Phone first screen: H1, CTA and the answered tree fit in 844 px; today the hero alone is 1,189 px tall
  (audit: capture-public.md §4)."
- "Phone navigation: 'Masuk' stays visible and a 'Menu' sheet holds the sections, the invite code and the
  language; there is no theme control because the landing is always light (DECISIONS §3.1)."

Acceptance:
- Frame 1's hero card ends at or above y 844; one filled button visible in each 844 px window of frame 1
  (the dock is not drawn in frame 1).
- Text ≥ 14 px, body 16+, rows ≥ 48; no horizontal scrolling anywhere.

### 4.3 OG.dc.html

- Page `depan` · fixed root, w 1328 x h about 4560 (six 1200 x 630 cards stacked, captions above, padding 64)
  · not interactive.
- Purpose: what WhatsApp shows when a link is pasted; each card must work cropped to its centre 630 x 630
  (x 285-915).

Rules for every card (DECISIONS §9.1 OG bullet, §11.21): flat `#123F2C`, nothing meaningful outside the
centre square, sentence-case labels 22 px `#C6D8CB`, titles Literata 600 `#F1F5EF`, every digit run in
Literata, the Garis Keluarga fragment top-right of the 1200 card (decorative, may fall outside the square),
the mark in its deep colours. Draw a 1 px dashed `#C6D8CB` guide of the 630 square **outside** the card (an
annotation layer on the board, not in the card), labelled "Potongan persegi WhatsApp".

Cards (captions in §0.3 format):
1. "Halaman depan · kartu pratinjau": mark 48 + "Jejak Silsilah" (Literata 600 40); H1 text "Buku silsilah
   keluarga Anda, kini bisa dibuka dari WhatsApp." (Literata 600 52/58, centred, max 3 lines); "jejaksilsilah.id"
   24 `#C6D8CB`.
2. "Tautan pohon keluarga · kartu pratinjau": wordmark 32; label "Pohon keluarga"; "Keluarga Besar Rahman"
   (Literata 600 60/64, 2 lines max); stats line "12 orang · 4 generasi · sejak 1940" (Literata 600 28
   `#C6D8CB`); "Berawal dari" 22 `#C6D8CB`; founders line "H. Bapak Rahman = Hj. Ibu Siti" (Literata 600 28,
   the "=" drawn as the tree's double rule, 28 x 10); mark 16 + "jejaksilsilah.id" 22.
3. "Undangan · kartu pratinjau": label "Undangan"; "Keluarga Besar Rahman"; "Dewi mengundang Anda"
   (24); stats line; domain.
4. "Patungan · kartu pratinjau": label "Patungan keluarga"; "Keluarga Besar Rahman"; a 8 px bar (track
   `#C6D8CB` at 25 %, fill `#F1F5EF`, radius 999, 520 wide) with the words beside it "Rp 150.000 dari
   Rp 249.000 terkumpul" (Literata 600 24); "Paket Keluarga · 1 tahun untuk seluruh keluarga" 22.
5. "Artikel blog · kartu pratinjau": label "Blog · Panduan Silsilah"; title "[JUDUL ARTIKEL]" (Literata 600
   56/60, 3 lines max); "Tim Jejak Silsilah" 22; domain. (No cover image on the card: §12 G11.)
6. "Mengenang · kartu pratinjau (P2)": label "Mengenang"; "H. Bapak Rahman" (Literata 600 64); "1940–2015"
   (Literata 600 32); "dari Pohon Keluarga Besar Rahman" 22 `#C6D8CB`. Caption carries the tag "P2" (neutral
   tag, text "Tahap P2").

Tree requests: none (no mini trees on OG cards: nodes without readable names are not drawn).

Sticky notes:
- "Preview cards: today they use brass dots, uppercase kickers and Atkinson digits that read '194Ø' (audit:
  capture-public.md §0.7). Now: flat deep green, sentence case, Literata digits, everything inside the square
  WhatsApp crops to."
- "Per-person 'Mengenang' card ships in P2 and only for people who have died."

Acceptance:
- Six cards exactly 1200 x 630; all text inside x 315-885, y 40-590; no uppercase; no gold; digits in Literata.

---

## 5. Batch B4 "workspace": Workspace, Workspace-phone (the centrepiece)

Read for this batch: DECISIONS §3.4-3.6, §4.6-4.8, §5.4-5.8, §7 (all), §8 (all), §9 (all rows, §9.2), §11.3-11.6,
§11.9-11.11, §11.16-11.18. Spec (extra detail): spec-editor §2.3 view one-liners (lines 123-127), §2.4 search
(129-145, minus the void placeholder), §2.5 panel rules (194-241, minus the void parts), §2.6 priority table
(249-263), §3.1-3.3 camera (343-396), §3.6 input (456-471), §4.2 add child (595-666, gender is shape buttons),
§5.3 phone composer (1095-1113), §6.5 toasts (1264-1288, durations from DECISIONS), §6.6 save status
(1289-1305), §7.2-7.3 review and ghosts (1377-1410).

Rules this batch applies where DECISIONS is silent (§12): the top bar's filled "Tambah orang" turns outline
while a panel form view (composer, edit, review) is open, so the form's submit is the one filled button (G2);
the state slot shows one icon by priority `clock` > `locate-fixed` > `user-check` > `archive` (G3); the panel's
first line for the centred person reads "Pusat tampilan" (G4); the desktop composer is a panel view in the
docked 400 px panel, not a modal (G5).

### 5.1 Workspace.dc.html

- Page `editor` · fixed root 1440 x 900 (the root is the frame: 1 px `#D3D9CC`, radius 10) · **is_interactive**.
- Viewer: Dewi (Pemilik, reviewer; claimed person Dewi Rahman, S.Pd.). Tree "Keluarga Besar Rahman", view "Garis keturunan".
- Purpose: the editor as the owner meets it every day, with every core interaction working.

Layout at rest (state S0):
1. **Top bar** (y 0-64, `#FCFDF9`, 1 px `#D3D9CC` bottom, padding 0 16, gap 8), left to right: mark 28 +
   "Jejak Silsilah" (link "Pohon saya"); tree switcher button (48) "Keluarga Besar Rahman" (Literata 600 18) +
   `chevron-down`; "12 orang" 14 `#535E56`; save status slot (empty at rest); flexible space; search field
   (48, 320 wide, `search` icon, placeholder "Cari nama…", kbd "⌘K" 14); outline `inbox` "Usulan" + count
   badge "2" (24, `#175A3E` fill, white 14/700); outline "Undang"; outline `share-2` "Bagikan"; filled `plus`
   "Tambah orang"; IconButton `ellipsis` (aria "Menu lainnya"); account button 48 (avatar circle "D",
   female tint). If the row overflows 1440, shrink the search field first (to 240), then drop the kbd hint;
   never drop a named control (§12 G6).
2. **Notice row** (y 64-112, full width, `#FCEFD8`, 1 px `#A86800` bottom, padding 0 16): `clock` 20
   `#8A5200` + "2 usulan menunggu persetujuan Anda · Kirana, anak Citra, dan tanggal lahir H. Bapak Rahman,
   diusulkan oleh Budi" (16 `#8A5200`, one line, ellipsis) + outline 40 "Tinjau" + IconButton `x` "Tutup".
3. **Canvas** (x 0-1040, y 112-900, fill `#EDF1E7`): generation rail 64 wide on the left (`I 1940-an` … `IV
   2020-an`, 1 px `#D3D9CC` right rule); the tree T-W1 in the rest (976 x 788). Floating chrome (float
   surface `#FCFDF9`, 1 px `#D3D9CC`, radius 10, the single shadow):
   - top-left (16 px inset from the rail): segmented "Garis keturunan · Semua · Leluhur · Keturunan" (48);
     "Garis keturunan" active.
   - bottom-left (16 inset): outline 48 `info` "Keterangan".
   - bottom-right (16 inset): zoom bar 48: `minus` (aria "Perkecil"), readout "100%" (56 wide, tabular),
     `plus` (aria "Perbesar"), `maximize` "Lihat semua"; beside it outline 48 `locate-fixed` "Ke Anda"
     (Dewi has a claimed person).
   - bottom-centre (16 px above the canvas bottom, 64 tall, buttons 48): context bar "Tambah untuk Ahmad
     Rahman:" (14/600) + outline `arrow-up` "Orang tua" **disabled** with a second line 14 "Ayah dan ibu sudah
     ada" + outline `heart` "Pasangan" + outline `arrow-down` "Anak" + outline `arrow-left-right` "Saudara".
4. **Panel** (x 1040-1440, y 112-900, `#FCFDF9`, 1 px `#D3D9CC` left, padding 24, scrolls), for Ahmad Rahman:
   - first line 14/600 `#17664A`: "Anak H. Bapak Rahman"
   - avatar 64 (male: square radius 10, fill `#DCE9EA`, edge `#2C5B62`, "AR" 22/700 `#2C5B62`) + name
     "Ahmad Rahman" (Literata 600 24/30)
   - facts 14/20 `#34433A`: "Lahir 2 November 1965 · 61 tahun · Anak ke-1 dari 2 · Laki-laki"
   - actions row: outline `pencil` "Ubah", text "Buka profil", IconButton `ellipsis` (aria "Pilihan untuk
     Ahmad Rahman")
   - groups (label 14/600 `#535E56`, person rows 56: glyph 24, name 16/600, meta 14 right):
     "Orang tua": H. Bapak Rahman "1940–2015"; Hj. Ibu Siti "± 1943–2020".
     "Pasangan, urut pernikahan": Nadia "ke-1 · menikah 1990, bercerai 2001"; Rina "ke-2 · menikah 2003".
     "Anak": sub-label "dengan Nadia": Budi "lahir 1992", Citra "lahir 1994"; sub-label "dengan Rina": Eka
     "lahir 2005", Fajar "anak angkat · lahir 2008".
     "Saudara": Dewi Rahman, S.Pd. "adik".
5. No toast at rest.

Tree at rest: `T-W1` (below): Ahmad Rahman selected (3 px edge + tint) and centred at 40 % of the canvas
height; H. Bapak Rahman is the view root: his state slot shows `clock` (pending edit) by the G3 priority;
Budi + Gita's family is folded into the pill "1 anak" (a fold the viewer made earlier); Kirana's ghost hangs
dashed from Citra with the chip `clock` "Usulan"; the path (A4) runs from H. Bapak Rahman along the founders'
"=" and stem to Ahmad Rahman in 3 px `#175A3E`.

Panel first lines (relation to the centred H. Bapak Rahman; see §12 G7 for in-law words) and facts, used when
another person is tapped:

| Tapped | First line | Facts line | Groups (members) |
|---|---|---|---|
| H. Bapak Rahman | "Pusat tampilan" (+ `locate-fixed` 16) | "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75 · Laki-laki"; pending strip 48 "1 usulan untuk H. Bapak Rahman" + "Tinjau" | Pasangan: Hj. Ibu Siti "menikah 1962, sampai wafat 2015"; Anak: Ahmad Rahman, Dewi Rahman, S.Pd. |
| Hj. Ibu Siti | "Istri H. Bapak Rahman" | "Lahir sekitar 1943 · Wafat 2020 · Perempuan" | Pasangan: H. Bapak Rahman; Anak: as above |
| Dewi Rahman, S.Pd. | "Anak H. Bapak Rahman" | "Lahir 19 April 1968 · 58 tahun · Anak ke-2 dari 2 · Perempuan" + "Akun Dewi terhubung" | Orang tua; Pasangan: "Belum ada" + text link "Tambah"; Anak: "Belum ada" + "Tambah"; Saudara: Ahmad Rahman "kakak" |
| Nadia | "Mantan menantu H. Bapak Rahman" | "Lahir 10 Februari 1967 · 59 tahun · Perempuan" | Orang tua: "Ayah belum diisi", "Ibu belum diisi"; Pasangan: Ahmad Rahman "ke-1 · menikah 1990, bercerai 2001"; Anak: Budi, Citra |
| Rina | "Menantu H. Bapak Rahman" | "Lahir 30 September 1972 · 54 tahun · Perempuan" | Pasangan: Ahmad Rahman "menikah 2003"; Anak: Eka, Fajar "anak angkat"; "Anak tiri: Budi, Citra (anak Nadia)" |
| Budi | "Cucu H. Bapak Rahman" | "Lahir 5 Januari 1992 · 34 tahun · Laki-laki" + "Akun Budi terhubung" | Orang tua; Pasangan: Gita "menikah 2018"; Anak: Hana (folded: the group shows "1 anak disembunyikan di pohon" + text link "Tampilkan"); Saudara: Citra "adik", Eka "adik seayah", Fajar "adik seayah · anak angkat" |
| Citra | "Cucu H. Bapak Rahman" | "Lahir 11 Oktober 1994 · 32 tahun · Perempuan" + "Akun Citra terhubung" | Anak: Kirana row with `clock` "Usulan · menunggu persetujuan Anda"; Saudara: Budi "kakak", Eka "adik seayah", Fajar "adik seayah · anak angkat" |
| Eka | "Cucu H. Bapak Rahman" | "Lahir 1 Desember 2005 · 21 tahun · Perempuan" | Saudara: Fajar "adik", Budi "kakak seayah", Citra "kakak seayah" |
| Fajar | "Cucu H. Bapak Rahman" | "Lahir 14 Mei 2008 · 18 tahun · Laki-laki" + "Anak angkat dari Ahmad Rahman dan Rina" | Saudara: Eka "kakak", Budi, Citra "kakak seayah" |
| Gita | "Cucu menantu H. Bapak Rahman" | "Lahir 7 Juli 1993 · 33 tahun · Perempuan" | Orang tua: "Ayah belum diisi", "Ibu belum diisi"; Pasangan: Budi; Anak: Hana |
| Hana | "Cicit H. Bapak Rahman" | "Lahir 20 Februari 2020 · 6 tahun · Perempuan" | Orang tua: Budi, Gita |
| Kirana (ghost) | "Usulan · anak Citra" | the review view of S5 | |

Interactions (state machine; every transition uses the DECISIONS §7.4 motion and values of the Gerak board):
- **S0 → select(X)** (tap any card): X becomes selected (ring 160, path recolours 160 per A4 between H. Bapak
  Rahman and X; X = H. Bapak Rahman → no path segments), panel content swaps (opacity 120) to X's row of the
  table, context bar label "Tambah untuk {X}:" (for a deceased X the bar still shows; "Orang tua" disabled
  with its reason when both parents exist). The camera does not move if X is visible; if X is outside the
  safe viewport it centres (400). Hover on a card (fine pointer): edge `#34433A` only.
- **Fold pill "1 anak"** (tap): family expanding motion; Hana appears; the pill is gone. With Budi selected,
  the panel ⋯ menu offers "Ciutkan anak" → family collapsing motion, pill back.
- **Context bar "Anak"** (Ahmad selected) → **S1 composer** (panel view, cross-fade 120): view header 56
  (`chevron-left` "Ahmad Rahman" back, title, `x` "Tutup"); title h3 "Tambah keluarga untuk Ahmad Rahman";
  segmented "Orang tua · Pasangan · Anak · Saudara" ("Anak" active); fields:
  - "Orang tua lainnya" radio rows 56: "Nadia · 1990–2001 · cerai", "Rina · menikah 2003 – sekarang"
    (**selected** by default), "Orang lain…", "Belum diketahui".
  - "Hubungan dengan Ahmad Rahman" segmented "Kandung · Angkat · Diasuh" ("Kandung"); "Diasuh" carries
    nothing special on this board.
  - "Nama anak" textarea (16, value "Gilang", caret after it), help 14 "Satu nama per baris untuk menambah
    beberapa sekaligus."
  - "Jenis kelamin": two shape buttons 48 "Laki-laki" (square glyph, **selected**: 3 px `#175A3E` edge +
    `check` 16) and "Perempuan" (circle glyph) + text button "Belum tahu".
  - toggle chip "Sudah wafat" (off); text link `plus` "Tanggal lahir".
  - "Urutan lahir": "Ditambahkan sebagai anak ke-5 (setelah Fajar)." + text "Ubah".
  - Pratinjau card (1 px `#D3D9CC`, radius 10): a FamilyPreview diagram drawn by hand per BRIEF G (boxes 88 x
    44, 14 px names; Ahmad Rahman "=" Rina on top; Eka, Fajar and a new box "Gilang" with tag "Baru" below;
    existing boxes `#E3E8DC` with `#34433A` text, the new box 1.5 px `#175A3E` edge); caption 16 "Gilang akan
    menjadi anak ke-5 dari Ahmad Rahman & Rina."
  - sticky footer 72: 14 `#535E56` "Ctrl + Enter untuk menyimpan", outline "Batal", **filled** "Tambah anak".
  - While S1 is open the top bar's "Tambah orang" is outline (G2); the canvas stays live; the context bar
    hides.
- **S1 → "Batal"** → S0 (clean form closes at once). **"Tambah anak"** → **S2 saved**: the panel returns to
  Ahmad's person view (opacity 120) with Gilang added under "dengan Rina" ("lahir 2011" is not set, so meta
  "tahun belum diisi"); the tree switches from T-W1 to T-W1b with the arrival motion (FLIP 280, Gilang's drop
  scaleY 200, card opacity + translateY 240 from t 120); top bar "13 orang"; save status `check` "Tersimpan"
  (opacity 160); toast (bottom-centre of the canvas, 24 above the context bar, inverse `#14201A`, white
  16/24, `check` `#7FD0A0`, max 480): "Gilang ditambahkan sebagai anak Ahmad Rahman & Rina" + text button
  "Urungkan" + `x` "Tutup". The camera does not move (Ahmad stays where he was).
- **S2 → "Urungkan"** → leaving motion (Gilang opacity → 0 + scale 0.96 160, then FLIP 280) back to T-W1;
  toast "Dibatalkan: Gilang ditambahkan sebagai anak Ahmad Rahman & Rina"; "12 orang".
- **View switch** (any state without an open form): "Semua" → T-W2; "Leluhur" → T-W3 (Leluhur of Citra; Citra
  becomes selected and centred); "Keturunan" → T-W4 (Keturunan of Ahmad Rahman; Ahmad selected); "Garis
  keturunan" → T-W1. View-switch motion, camera fit in the same frame.
- **Zoom**: `minus` → k 0.6 Ikhtisar (T-W5: bars + screen-space labels; readout "60%"; chips hidden except the
  selected person's lines; the rail shows numerals only); `plus` → back to k 1 Baca ("100%"); "Lihat semua"
  → T-W6 (fit; lands in Ikhtisar because the fit k is under 0.9; readout shows the fit percentage from the
  kit). Cross-fade 160 at the level crossing; camera 240.
- **"Usulan"** (top bar) → **S4 Kotak masuk popover** (400 wide under the button, rows 56, float surface):
  title h3 "Kotak masuk"; row 1 `clock` "Tambah anak Citra: Kirana" / 14 "Diusulkan oleh Budi · 2 jam lalu" +
  outline 40 "Tinjau"; row 2 `clock` "Ubah data H. Bapak Rahman" / "Tanggal lahir · diusulkan oleh Budi ·
  2 jam lalu" + "Tinjau"; row 3 `user-plus` "Gita ingin bergabung sebagai Kontributor" / "Lewat kode untuk
  Gita · 14 menit lalu" + "Tinjau" (to Anggota); last row text link "Lihat semua usulan". Esc or a tap outside
  closes (menu exit 120).
- **S4 → "Tinjau" (row 1)** → **S5 review**: Kirana's ghost becomes selected (camera centres it, 400), the panel
  shows the review view: status pill pending `clock` "Menunggu persetujuan"; title h3 "Tambah anak Citra:
  Kirana"; meta 14 "Dari Budi (Kontributor) · 2 jam lalu"; context 16 "Anak Citra · orang tua lainnya belum
  diisi"; op rows: "Nama: Kirana", "Jenis kelamin: Perempuan", "Lahir: 14 Maret 2021"; note block "Catatan
  dari Budi: Dari Kartu Keluarga Citra"; actions: **filled** "Setujui", outline danger "Tolak", IconButton
  `ellipsis` (menu "Ubah lalu setujui", "Simpan sebagai versi lain", "Tanya dulu"). Top bar "Tambah orang"
  outline (G2).
- **S5 → "Setujui"** → **S6 approved**: ghost approved motion (T-W1 → T-W1c, colour pending → living 240, dashed
  layer fades out, solid in; chip `check` "Disetujui" for 4 s then fades 160); badge "1"; notice row "1 usulan
  menunggu persetujuan Anda · tanggal lahir H. Bapak Rahman, diusulkan oleh Budi"; "13 orang"; toast
  "Disetujui: Tambah anak Citra: Kirana" + "Urungkan"; the panel shows Kirana's person view (first line
  "Cicit H. Bapak Rahman"; facts "Lahir 14 Maret 2021 · 5 tahun · Perempuan"; Orang tua: Citra + "Ayah belum
  diisi"). "Tolak" opens a ConfirmDialog (440): title "Tolak usulan ini?", field "Kenapa ditolak? Pengusul akan
  melihat alasan ini." (required), outline "Batal" + outline danger "Tolak usulan" (no filled red).
- **"Keterangan"** → **S7 legend popover** (400 wide above the button): title h3 "Keterangan"; rows 48 (drawn
  glyph 48 x 24 + label 16): "Garis keturunan", "Menikah", "Bercerai", "Pernikahan berakhir karena wafat",
  "Orang tua bersama, tanpa garis pernikahan", "Anak angkat", "Sudah wafat (bingkai ganda)", "Laki-laki
  kotak, perempuan bulat, belum diisi belah ketupat", "Usulan, menunggu persetujuan", "Belum diisi", "Sudah
  tampil di tempat lain", "Jalur orang terpilih". (Gated rows hidden; same glyphs as Keterangan.dc.html.)
- **Search** (field click or ⌘K) → **S8 palette** (native-dialog look, 600 wide, top 108, input 56 18 px
  "Cari nama…"): empty query shows group "Anda" (Dewi Rahman, S.Pd. "Lihat diri Anda") and group "Terakhir
  dibuka" (Ahmad Rahman); typing "cit" (prefilled demo button "Ketik 'cit'") shows the row "Citra · lahir
  1994 · anak Ahmad Rahman & Nadia" (match "Cit" in 600); Enter or tap → closes, selects Citra, camera centres
  (400). Empty-result string: "Tidak ada yang cocok untuk “{q}”. Coba ejaan lain, mis. ‘Ahmad’ atau ‘Achmad’."
- **"Ke Anda"** → centres and selects Dewi Rahman, S.Pd. (400).
- Esc closes the top layer only.

Tree requests (light, member; viewport 976 x 788 to the right of the rail unless stated):
- `T-W1: rahman · lineage · FULL · k 1 · start Ahmad Rahman · selected Ahmad Rahman · centred H. Bapak Rahman ·
  member · baca · fold:{Budi+Gita} · ghost:Kirana · rail · chips:on` (+ one render per tapped person of the
  table, same camera, for the selection states; + fold open).
- `T-W1b: rahman+gilang` same camera (Ahmad still); `T-W1c: rahman-approved` same camera, Kirana selected.
- `T-W2: rahman · all · FULL · k fit if ≥ 0.9 else k 1 · start Ahmad Rahman · selected Ahmad Rahman · member ·
  baca`.
- `T-W3: rahman · ancestors(Citra) · FULL · k 1 · start Citra · selected Citra · member · baca` (dashed
  "Ayah belum diisi" / "Ibu belum diisi" above Nadia).
- `T-W4: rahman · descendants(Ahmad Rahman) · FULL · k 1 · start Ahmad Rahman · selected Ahmad Rahman · member
  · baca`.
- `T-W5: T-W1 at k 0.6 · ikhtisar` and `T-W6: T-W1 at the fit k · ikhtisar`.

Sticky notes:
- "Adding: today four handles around the card, a filled panel button and the top bar all add people, and every
  save jumps the camera twice (audit: editor.md, capture-app.md #3). Now one context bar on the canvas, a
  composer beside the tree with a live preview, and the new person grows in place with 'Urungkan'."
- "Banners: five stacked banners become one 48 px notice row that names who and what ('Kirana, anak Citra,
  diusulkan oleh Budi'), and the 'Usulan' inbox (audit: editor.md, spec-editor §2.6)."
- "Readable at 100 %: the tree opens at k 1 with the selected person at 40 % height; zooming out switches to
  an overview with 14 px labels instead of shrinking names (audit: tree.md #1)."
- "One filled button: 'Tambah orang' in the top bar, which turns outline while a form in the panel is open so
  the form's own action is the only filled one (choice G2)."

Acceptance:
- At rest exactly one filled button ("Tambah orang"); in S1 and S5 exactly one ("Tambah anak", "Setujui").
- All 12 listed interactions work in the local render, each with its DECISIONS §7.4 duration.
- No text below 14 px; every control 48 (40 only for the dense "Tinjau" in the 48 px notice row); the
  disabled "Orang tua" shows its reason.
- The panel's first line always states the same relation the path draws (A4).

### 5.2 Workspace-phone.dc.html

- Page `editor` · fixed root 390 x 844 (the root is the frame: 1 px `#D3D9CC`, radius 28) · **is_interactive**.
- Viewer: Dewi (Pemilik). Same tree and data as 5.1, compact cards.
- Purpose: the same editor one-handed on a mid-range Android.

Layout at rest (P0):
1. **Top bar** 56 (`#FCFDF9`, 1 px `#D3D9CC` bottom): mark 28 (link "Pohon saya", aria "Jejak Silsilah"); tree
   name button (flex, Literata 600 17, ellipsis, min 96 px of text) "Keluarga Besar Rahman" + `chevron-down`;
   IconButton `search` (aria "Cari"); IconButton `ellipsis` (aria "Menu lainnya"; its sheet lists "Usulan (2)",
   "Undang", "Bagikan", "Tambah orang tanpa hubungan", "Anggota", "Tema", "Bahasa", "Keluar"). On the phone the
   "Usulan" button lives in `⋯` and the notice row (§12 G6).
2. **Notice row** 48 (pending): `clock` + "2 usulan menunggu persetujuan Anda · Kirana…" (ellipsis) + outline 40
   "Tinjau".
3. **Canvas** y 104 to the sheet's peek top (844 - 200 = 644): rail 36 (numerals only); tree T-WP1; floating:
   top-left outline 48 "Tampilan: Garis keturunan" + `chevron-down`; bottom-left outline 48 `info`
   "Keterangan"; bottom-right zoom bar (`minus`, `plus`, `maximize` "Lihat semua"; no readout) 12 px above the
   peek top; "Ke Anda" (`locate-fixed`) beside it.
4. **Sheet at peek** (200 tall, top radius 16, `#FCFDF9`, the single shadow): handle 4 x 40 in a 24 px zone;
   first line 14/600 `#17664A` "Anak H. Bapak Rahman"; name "Ahmad Rahman" (Literata 600 24/30); facts 14
   "Lahir 2 November 1965 · 61 tahun · Anak ke-1 dari 2"; a single outline 48 `plus` "Tambah keluarga"
   (full width) and outline 48 `pencil` "Ubah" side by side.
5. No filled button at rest (the phone top bar has none; §12 G6).

Detents (component 14): peek 200, half 422 (50 %), full 776 (92 %). In half and full the sheet shows the
person view of 5.1 (groups as rows 56) and, sticky at the bottom, the add footer: title 14/600 "Tambah keluarga
untuk Ahmad Rahman" + a 2 x 2 grid of outline 48 buttons: `arrow-up` "Orang tua" (disabled, second line 14
"Ayah dan ibu sudah ada"), `heart` "Pasangan", `arrow-down` "Anak", `arrow-left-right` "Saudara".

Interactions:
- Handle tap or drag (buttons on the board stand in for drag): peek → half → full → half → peek; sheet
  translateY 280 enter; the camera offsets once (400) so the selected card stays above the sheet's top.
- Tap a card → selected (ring 160), sheet content swaps (opacity 120), detent kept.
- Search → **P1 search sheet** (full, 92 %): input 48 "Cari nama…" with `x` "Tutup"; prefilled-demo button
  "Ketik 'cit'"; result row "Citra · lahir 1994 · anak Ahmad Rahman & Nadia"; tap → sheet closes, camera
  centres Citra (400), Citra selected, person sheet at peek.
- Footer "Anak" (half detent) → **P2 composer sheet** (full height sheet over everything, top 56 kept): header
  56: `x` "Tutup" left, title "Tambah keluarga", anchor chip right "Ahmad Rahman" (glyph + name); segmented
  "Orang tua · Pasangan · Anak · Saudara" (87 px each); collapsed preview row 48 "Anak ke-5 dari Ahmad Rahman
  & Rina" + `chevron-down` (tap expands the FamilyPreview); fields as S1 of 5.1 stacked (radio rows 56, name
  "Gilang", shape buttons, "Belum tahu", "Sudah wafat", "Tanggal lahir"); sticky footer 72: outline "Batal"
  and **filled** "Tambah anak" (each flex 1). Caption-free: this board is one screen.
- "Tambah anak" → **P3 saved**: the sheet closes (exit 180), the person sheet returns at half, the tree switches
  to T-WP1b with the arrival motion, toast 12 px above the sheet top: "Gilang ditambahkan sebagai anak Ahmad
  Rahman & Rina" + "Urungkan"; "Urungkan" reverses as on desktop.
- "Tinjau" in the notice row → the review sheet (half) with the S5 content of 5.1; "Setujui" (filled) →
  ghost approved motion on T-WP1c.

Tree requests (viewport 354 x 540 right of the rail; COMPACT):
- `T-WP1: rahman · lineage · COMPACT · k 1 · start Ahmad Rahman · selected Ahmad Rahman · centred H. Bapak
  Rahman · member · baca · fold:{Budi+Gita} · ghost:Kirana · rail` (+ renders for sheet offsets at half and
  full: the camera keeps Ahmad above the sheet top; + Citra selected).
- `T-WP1b: rahman+gilang` same camera; `T-WP1c: rahman-approved`, Kirana selected.

Sticky notes:
- "Phone adding: no floating '+' and no handles; the sheet footer 'Tambah keluarga untuk Ahmad Rahman' has four
  48 px buttons, and a disabled one says why ('Ayah dan ibu sudah ada') (DECISIONS G11, G13)."
- "The sheet never hides the person you picked: the camera moves once to keep them above it at every detent
  (peek 200, half 50 %, full 92 %)."

Acceptance:
- At rest no filled button; in P2 one ("Tambah anak"); in the review sheet one ("Setujui").
- Peek covers ≤ 45 % of the screen; every target ≥ 48 px measured on screen; names ≥ 14 px (compact at k 1 is
  16 px).
- Keyboard-open state is not drawn (no fake keyboard).

---

## 6. Batch B5 "flows": Composer, Ubah, Usulan, Mulai

Read for this batch: DECISIONS §3.4, §3.6, §4.7-4.8, §5.5, §7.2-7.4, §8.2, §9 (rows 1-19, 27-29, 32-34, §9.2),
§10 rows 3, 11, 14, 15, 23, §11.9-11.10, §11.16-11.18, §11.27. Spec (extra detail): spec-editor §4.0-4.16
(lines 495-1010; gender is always shape buttons + "Belum tahu"; no "Alm."), §5 composer (1042-1146, panel
width 400), §6.1-6.3 and §6.5-6.7 (1151-1347), §7 (1363-1436), §9.1-9.4 (1492-1547); spec-pages §1.4 Usulan
(650-689), §0.7 humanizeError table (227-243).

Frame conventions for this batch: desktop panel views are **crop frames 448 x 836** (the 400 x 788 panel plus
24 px of canvas on each side; the panel's left 24 px shows the canvas); dialogs are crop frames of the dialog
plus 24 px; phone states are 390 x 844 frames. Every frame is light, viewer Dewi (Pemilik) unless the
caption says otherwise. Each frame has exactly one filled button or none. The FamilyPreview mini diagram is
hand-drawn per BRIEF G (boxes 88 x 44, 14 px names, existing boxes `#E3E8DC` + `#34433A` text, new boxes 1.5 px
`#175A3E` edge + tag "Baru", unknown boxes 1.5 px dashed `#717A6E` "belum diketahui"); it is not a tree
surface, so the kit is not used for it.

### 6.1 Composer.dc.html

- Page `editor` · about 2100 x 5000 (five rows of four frames) · not interactive (the interactive composer lives on Workspace).
- Purpose: every state of the RelativeComposer, desktop panel view and phone sheet.

Row 1 "Memulai" (desktop crop frames):
1. "Pemilik · desktop · tidak ada yang dipilih": the panel view "Tambah keluarga untuk siapa?" (h3), a
   PersonPicker field 48 (`search`, placeholder "Cari nama…"), groups "Anda" (Dewi Rahman, S.Pd.) and
   "Terakhir dipilih" (Ahmad Rahman, Citra) as person rows 56; footer outline "Batal" only. Under the picker
   a text link "Tambah orang tanpa hubungan" is **not** shown (it lives only in `⋯`).
2. "Pemilik · desktop · pilih hubungan": anchor Ahmad Rahman; h3 "Tambah keluarga untuk Ahmad Rahman"; four
   RadioCards (min 72): `arrow-up` "Orang tua" **disabled** with "Ayah dan ibu sudah ada" (14, `#535E56`),
   `heart` "Pasangan" "Istri atau suami Ahmad Rahman", `arrow-down` "Anak" "Anak kandung, angkat, atau
   asuh", `arrow-left-right` "Saudara" "Kakak atau adik Ahmad Rahman"; footer outline "Batal" + filled
   "Lanjut" (disabled until one is chosen; this frame: "Anak" chosen, "Lanjut" enabled).
3. "Pemilik · desktop · anak, nama baru": the S1 composer of Workspace §5.1 exactly (Gilang, Rina selected,
   Kandung, Laki-laki, preview "Gilang akan menjadi anak ke-5 dari Ahmad Rahman & Rina.").
4. "Pemilik · desktop · beberapa nama": "Nama anak" with three lines "Gilang L", "Laras P", "Bima"; above the
   parsed list "3 anak, sesuai urutan lahir dari atas."; rows 56: "ke-5 Gilang" (Laki-laki selected), "ke-6
   Laras" (Perempuan selected), "ke-7 Bima" (no shape selected, "Belum tahu" text active), each with a
   toggle "Wafat" and `x`; submit filled "Tambah 3 anak"; preview "3 anak baru dari Ahmad Rahman & Rina: anak
   ke-5 sampai ke-7."

Row 2 "Orang yang sudah ada, tanggal, wafat":
5. "Pemilik · desktop · orang yang sudah ada": anchor Rina, kind Orang tua, "Ayah" field typed "Ahmad" with
   the dropdown "Sudah ada di pohon?": row "Ahmad Rahman · lahir 1965" disabled with "Sudah menjadi suami
   Rina", last row highlighted "Tambah ‘Ahmad’ sebagai orang baru"; status line "Orang tua kandung Rina: 0/2".
6. "Pemilik · desktop · tanggal lahir": Gilang with "Tanggal lahir" open: segments Tgl "3", Bulan "Agustus",
   Tahun "2011"; precision chips (48, wrapping) "Pasti" (selected), "Sekitar", "Sebelum", "Sesudah", "Hanya
   tahun", "Tidak diketahui"; preview line 14 "3 Agustus 2011 · Pasti". Tag "Bawaan · pemilik bisa ubah
   (#14)".
7. "Pemilik · desktop · hanya tahun": Tahun "2011" only, day and month empty and dimmed; chip "Hanya tahun"
   selected by itself; line "Hanya tahun yang diisi, jadi disimpan sebagai ‘Hanya tahun’."; and a second
   date field "Tanggal menikah" (kind Pasangan, anchor Dewi Rahman, S.Pd.) with Bulan "Juni" + Tahun "1995"
   and the helper error "Tulis tanggalnya juga, atau pilih ‘Hanya tahun’." (save blocked for that field).
8. "Pemilik · desktop · sudah wafat": kind Orang tua for Gita: "Ayah" typed "Alm. Harun"; chip button "Hapus
   ‘Alm.’ dari nama" shown under the field; toggle "Ayah sudah wafat" on (pressed); "Tanggal wafat" DateInput
   with "Tidak diketahui" selected; "Ibu" empty; preview "Harun akan menjadi ayah kandung Gita." Toggle "Mereka
   menikah" hidden (only one parent).

Row 3 "Peringatan dan batas":
9. "Pemilik · desktop · mungkin orang yang sama": anchor Dewi Rahman, S.Pd., kind Anak, name "Fajar"; info
   note (info triple, `users` icon) "Mungkin orang yang sama: Fajar (lahir 2008) · anak angkat Ahmad Rahman &
   Rina" + outline 40 "Pakai orang ini" + text "Bukan"; submit still "Tambah anak".
10. "Pemilik · desktop · tidak bisa (siklus)": anchor Nadia, kind Orang tua, "Ayah" typed "Bud": dropdown row
    "Budi · lahir 1992" disabled "Tidak bisa: keturunan Nadia"; and the form alert (danger triple,
    `circle-alert`, `role="alert"`) shown above the footer for a server refusal: "Budi tidak bisa menjadi
    orang tua Nadia, karena Nadia sudah tercatat sebagai leluhur Budi."
11. "Pemilik · desktop · batas paket (bila pohon memakai paket Gratis)": anchor Hana, kind Anak, name "Raka";
    preview state blocked: the new box with `lock` 16, caption "Paket Gratis hanya sampai 4 generasi. Ini akan
    menjadi generasi ke-5."; plan notice (info triple) "Paket Gratis sampai 4 generasi. Ini akan menjadi
    generasi ke-5. Tidak ada data yang dihapus."; the submit is replaced by outline "Lihat paket" (no filled
    button in this frame).
12. "Pemilik · desktop · 402 dari server": dialog 560 over the intact composer (scrim `rgb(20 32 26 / 0.4)`):
    title h3 "Telusuri keluarga lebih jauh"; body "Pohon gratis sampai 4 generasi. Tingkatkan paket untuk
    menelusuri sampai buyut dan seterusnya. Tidak ada data yang dihapus."; line 14 "Semua yang sudah ada di
    pohon tetap aman. Paket Keluarga berlaku untuk seluruh pohon, dan kerabat bisa ikut patungan."; footer
    text "Nanti saja" · outline "Patungan keluarga" · filled "Lihat paket".

Row 4 "Mode persetujuan dan tombol nonaktif":
13. "Kontributor (Budi) · desktop · mode persetujuan": anchor Citra, kind Anak, name "Kirana", Perempuan,
    lahir 14 Maret 2021; notice (pending triple, `clock`) at the top "Perubahan Anda diperiksa admin dulu.";
    field "Catatan untuk admin (opsional)" (textarea 3 rows, placeholder "Sumbernya? mis. Kartu Keluarga, cerita
    Nenek", value "Dari Kartu Keluarga Citra"); footer note 14 "Admin akan meninjau sebelum tampil untuk
    semua."; filled "Kirim usulan".
14. "Pemilik · desktop · pasangan, pernikahan lain": anchor Ahmad Rahman, kind Pasangan, name "Wulan" (new
    person), "Istri" selected under the field; "Menikah" DateInput empty; "Status" segmented "Masih menikah ·
    Bercerai · Ditinggal wafat" ("Masih menikah"); block "Pernikahan Ahmad Rahman yang lain": row "Rina ·
    menikah 2003" with the same segmented and **no default**, helper "Apakah pernikahan dengan Rina masih
    berlangsung? Ini menentukan urutan dan status di pohon."; filled "Tambah pasangan" **disabled** with the
    reason line under it "Jawab dulu status pernikahan dengan Rina."; preview "Wulan akan menjadi istri ke-3
    Ahmad Rahman."
15. "Pemilik · desktop · saudara": anchor Citra, kind Saudara; "Jenis saudara" segmented "Kandung · Seayah ·
    Seibu" ("Seayah"); name "Rani"; "Urutan" segmented "Kakak (lebih tua) · Adik (lebih muda) · Belum tahu"
    ("Adik (lebih muda)"); preview "Rani akan menjadi adik seayah Citra: anak Ahmad Rahman dengan ibu yang
    belum diketahui."; filled "Tambah saudara".
16. "Pembaca (Citra) · desktop · tidak bisa menambah": the panel for Ahmad Rahman as Citra sees it: no
    context bar, no add footer; filled "Sarankan koreksi" in the actions; a 14 px line under it "Anda bisa
    menyarankan koreksi. Admin akan meninjau saran Anda." (structural adds are not offered to Pembaca, §10
    #23 default: tag "Bawaan · pemilik bisa ubah (#23)").

Row 5 "HP" (phone frames 390 x 844):
17. "Pemilik · HP · komposer anak": the P2 sheet of Workspace-phone §5.2 (header `x` "Tambah keluarga" +
    chip "Ahmad Rahman"; segmented; collapsed preview "Anak ke-5 dari Ahmad Rahman & Rina"; fields; sticky
    footer outline "Batal" + filled "Tambah anak").
18. "Pemilik · HP · pratinjau dibuka": the same with the preview expanded (diagram 350 wide) and the fields
    below.
19. "Pemilik · HP · tanggal": the DateInput on phone (segments 1fr 2fr 1.4fr; chips wrap to 2 rows).
20. "Pemilik · HP · buang perubahan?": ConfirmDialog as a bottom sheet: title "Buang perubahan?", body "Isian
    yang belum disimpan akan hilang.", outline "Lanjut mengisi" (focused) and outline danger "Buang".

Tree requests: none (the composer shows FamilyPreview, hand-drawn per the frame conventions above).

Sticky notes:
- "One composer for parents, spouses, children and siblings replaces AddRelativeForm: it keeps typed names when
  you switch kind and shows the family sentence before you save (audit: editor.md 9; spec-editor §5)."
- "Gender is two shapes plus 'Belum tahu', never a third option and never a toggle you tap again to clear
  (DECISIONS §3.6)."
- "Nothing is disabled without a reason: 'Ayah dan ibu sudah ada', 'Tidak bisa: keturunan Nadia', 'Jawab dulu
  status pernikahan dengan Rina' (DECISIONS G13)."
- "Plan limits are said before you try, calmly, in amber-free info style; a 402 never shows as an error inside
  the form (audit: editor.md B30)."

Acceptance:
- 20 frames; every frame one filled button or none; disabled controls carry reasons.
- No "Alm." added by the app (frame 8 shows the user's typed prefix and the offer to remove it).
- All dates in §4.7 / spec-editor §6.2 formats; no slashed zero outside codes.

### 6.2 Ubah.dc.html

- Page `editor` · about 2400 x 3400 · not interactive.
- Purpose: editing existing data: a person, a marriage, archive and restore, merge, undo, removing a
  relationship, and the history.

Frames:
1. "Pemilik · desktop · ubah data Ahmad Rahman" (panel crop): view header "← Ahmad Rahman", h3 "Ubah data
   Ahmad Rahman"; "Nama" "Ahmad Rahman"; "Jenis kelamin" shape buttons ("Laki-laki" selected) + "Belum tahu";
   switch row "Masih hidup" (on); "Tanggal lahir" 2 / November / 1965 "Pasti"; "Tempat lahir" (empty,
   placeholder "mis. Klaten"); disclosure rows "Nama, gelar, dan urutan lahir" (summary 14 "anak ke-1"),
   "Tempat dan makam", "Agama dan suku"; "Foto profil": avatar 64 "AR" + outline "Ganti foto"; "Catatan"
   textarea; sticky footer: note 14 "Perubahan tercatat di riwayat", outline "Batal", filled "Simpan
   perubahan".
2. "Pemilik · desktop · disclosure dibuka": the "Nama, gelar, dan urutan lahir" disclosure of H. Bapak Rahman:
   "Nama panggilan" "Mbah Kakung", "Anak ke-" stepper (empty), "Gelar di depan nama" "H.", "Gelar di belakang
   nama" (empty), "Marga / fam" (empty), "Nama lain" (empty); "Tempat dan makam": "Kampung asal" "Klaten",
   "Tempat wafat" "Jakarta", "Makam / TPU" "TPU Karet Bivak", "Blok / baris / nomor" "Blok AA1 No. 14".
3. "Pemilik · desktop · ubah pernikahan (cerai)": h3 "Pernikahan Ahmad Rahman & Nadia"; "Menikah" 1 / Juni /
   1990 "Pasti"; "Status" segmented "Masih menikah · Bercerai · Ditinggal wafat" ("Bercerai"); "Berakhir pada"
   15 / Maret / 2001 "Pasti"; footer: danger text button "Hapus pernikahan ini" (left), outline "Batal",
   filled "Simpan".
4. "Pemilik · desktop · ubah pernikahan (wafat)": h3 "Pernikahan H. Bapak Rahman & Hj. Ibu Siti"; "Menikah" 1 /
   Mei / 1962; "Status" "Ditinggal wafat"; "Berakhir pada" 1 / Juni / 2015 with helper "Sama dengan tanggal
   wafat H. Bapak Rahman."; footer as 3. Tag "Bawaan · pemilik bisa ubah (#15)" (rujuk = one edge).
5. "Pemilik · desktop · hapus hubungan?" (dialog crop, 440): ConfirmDialog title "Hapus hubungan ini?", body
   "Budi tidak lagi tercatat sebagai anak Nadia. Orang-orangnya tetap ada di pohon.", outline "Batal" and
   outline danger "Hapus hubungan" (no red fill). Opened from the link view (frame 6).
6. "Pemilik · desktop · hubungan orang tua dan anak" (panel crop): h3 "Hubungan Nadia dan Budi"; segmented
   "Kandung · Angkat · Diasuh" ("Kandung"); line "Budi anak ke-1 dari Nadia"; outline "Ganti orang tua…",
   outline "Urutan lahir…"; danger text "Putuskan hubungan"; footer outline "Batal" + filled "Simpan"
   (disabled: nothing changed; reason 14 "Belum ada yang diubah.").
7. "Pemilik · desktop · arsipkan dan urungkan" (canvas crop 1040 x 600 with the toast): after "Arsipkan Citra
   Rahman" in the panel menu, the duplicate card has left; toast "Citra Rahman diarsipkan" + "Urungkan".
   (Fixture `rahman+dup`: a duplicate "Citra Rahman", female, lahir 1994 (hanya tahun), child of Nadia only.)
8. "Pemilik · desktop · orang yang diarsipkan" (dialog 560): title "Orang yang diarsipkan"; intro "Orang yang
   diarsipkan tidak tampil di pohon. Pulihkan untuk mengembalikannya bersama hubungannya."; row 64: female
   glyph, "Citra Rahman · 1994", 14 "diarsipkan hari ini oleh Dewi", outline "Pulihkan" + danger text
   "Hapus permanen"; footer outline "Tutup". No filled button (restore is per row).
9. "Pemilik · desktop · gabungkan" (dialog 640): title "Gabungkan data ganda"; "Orang yang sama dengan"
   PersonPicker chip "Citra Rahman · 1994"; two columns "Data ini" | "Data salinan" as cards (glyph,
   "Citra" / "Citra Rahman", "anak Ahmad Rahman & Nadia" / "anak Nadia", "3 hubungan keluarga" / "1 hubungan
   keluarga", "Akun Citra terhubung" / "Belum terhubung"); conflict rows, values side by side as RadioCards
   (min 160, 16 px): "Nama": "Citra" (selected, "Dipilih") | "Citra Rahman"; "Tanggal lahir": "11 Oktober 1994"
   (selected) | "1994"; summary 16 "Semua hubungan, foto, dan cerita dari Citra Rahman pindah ke Citra. Citra
   Rahman lalu diarsipkan; Anda bisa mengurungkannya."; disabled group "Tidak bisa digabung (1)": "Budi ·
   kakak Citra" reason "Tidak bisa: saudara Citra"; footer outline "Batal" + filled "Gabungkan". Then a toast
   frame "Citra Rahman digabungkan ke Citra" + "Urungkan".
10. "Pemilik · desktop · urungkan dan riwayat" (panel crop): the "Riwayat" view of H. Bapak Rahman (opened from
    the panel `⋯` "Riwayat"), grouped by day: "Hari ini": `clock` "Budi mengusulkan: ubah tanggal lahir" ·
    status pill "Menunggu persetujuan" · text button "Lihat usulan"; "Kemarin": "Dewi menambahkan
    tempat lahir: Klaten"; "10 Desember 2026": "Dewi mengubah tanggal lahir" + second line "1940 → 12
    Maret 1940" + text button "Kembalikan"; "9 Desember 2026": "Dewi menandai telah wafat · 1 Juni 2015".
    Times 14 `#535E56` right ("2 jam lalu", "kemarin").
11. "Pemilik · desktop · kembalikan perubahan?" (dialog 440): title "Kembalikan perubahan ini?", body "Orang
    yang ditambahkan akan diarsipkan, hubungan yang dibuat dihapus, dan data yang diubah kembali ke nilai
    lama, kecuali sudah diubah lagi oleh orang lain.", outline "Batal" + filled "Kembalikan".
12. "Pemilik · HP · ubah data (lembar penuh)": frame 1 on phone (full sheet, sticky footer above the bottom).

Sticky notes:
- "Every change can be undone: the toast's 'Urungkan' (8 s), Ctrl/⌘ Z, and 'Kembalikan' in Riwayat; delete
  permanently is the one exception and says so (spec-editor §6.5)."
- "Destructive actions confirm with an outline red button, never a red fill, and the safe choice is focused
  (DECISIONS §3.8, component 34)."
- "History reads as sentences ('Dewi menambahkan tempat lahir: Klaten'), never raw field keys or ISO
  dates (audit: capture-app.md §3.20)."

Acceptance:
- 12 frames plus the merge toast; danger only as outline or text; one filled button or none per frame.
- The merge values are 16 px and never squeezed; dates in §4.7 formats.

### 6.3 Usulan.dc.html

- Page `editor` · about 3100 x 3600 · not interactive.
- Purpose: proposals end to end: inbox, the Usulan page, review actions, what a Kontributor and a Pembaca see,
  "Ini saya" claims, join requests.

Frames:
1. "Pemilik · desktop · Kotak masuk" (crop 448 x 420): the S4 popover of Workspace §5.1.
2. "Pemilik · desktop · halaman Usulan" (1440 x 900, top bar of §5.1 with "Usulan" active; no notice row
   here): breadcrumb 14 "Pohon saya / Keluarga Besar Rahman / Usulan"; h1 (Literata 600 32/38) "Usulan"; sub
   "Perubahan dari kerabat yang menunggu persetujuan, dan semua yang sudah diterapkan."; segmented "Menunggu
   (2) | Riwayat"; select "Urutkan: Terlama dulu"; two cards (1 px `#D3D9CC`, radius 10, padding 20, max 1120):
   - card A: line 14 `clock` "Menunggu persetujuan · dari Budi (Kontributor) · 2 jam lalu · 2 perubahan";
     title 18/600 "Tambah anak Citra: Kirana"; a mini ghost card (kit `node-states` pending, full) and the
     sentence "Hubungan: Citra → Kirana (anak)"; note block (1 px `#D3D9CC` left-free card, `#E3E8DC` fill)
     "Catatan dari Budi: Dari Kartu Keluarga Citra"; text button "Lihat di pohon"; action row: outline danger
     "Tolak" (left), outline "Tanya dulu", outline "Ubah lalu setujui", IconButton `ellipsis`, and outline
     `check` "Setujui" (600) at the right. The page has no filled button (many equal decisions).
   - card B: "Ubah data H. Bapak Rahman"; diff row "Tanggal lahir" · old "12 Maret 1940" (strikethrough, on
     `#E3E8DC`) `arrow-right` new "12 Maret 1939" (on `#E6EFDA`, `#3B6420` text); note "Catatan dari Budi:
     Menurut cerita Bu Dewi, Bapak lahir setahun lebih awal."; same action row; the `⋯` menu open showing
     "Simpan sebagai versi lain" with its helper 14 "Jangan ubah data saat ini; simpan usulan ini di sampingnya
     dengan catatan sebagai sumber."
3. "Pemilik · desktop · tanya dulu" (card crop): card A with the thread open: composer label "Pertanyaan untuk
   Budi", textarea value "Ayah Kirana siapa? Bisa ditambahkan sekalian?", outline "Kirim".
4. "Pemilik · desktop · tolak usulan?" (dialog 440): title "Tolak usulan ini?"; field "Alasan (dilihat
   pengusul)" required, value "Tunggu akta kelahirannya dulu, ya."; outline "Batal" + outline danger "Tolak
   usulan".
5. "Pemilik · desktop · riwayat" (page crop 1440 x 640): segmented on "Riwayat"; filter chips "Semua ·
   Diterapkan · Ditolak · Dikembalikan · Versi lain"; feed grouped "Hari ini" / "Kemarin": "Dewi
   menyetujui: Tambah anak Citra: Kirana" (status pill success `check` "Disetujui") + text "Kembalikan";
   "Dewi menambahkan Hana" + "Kembalikan"; empty-filter note not shown.
6. "Kontributor (Budi) · desktop · mode persetujuan" (1440 x 900): the workspace as Budi sees it: top bar with
   chip next to the tree name `clock` "Perlu persetujuan" (tooltip "Perubahan Anda ditinjau admin sebelum
   tampil."), "Usulan" badge "2"; notice row (pending) "2 usulan Anda menunggu admin" + outline "Lihat"; the
   tree T-U1 with the Kirana ghost and `clock` on H. Bapak Rahman; panel for Kirana: status pill "Menunggu
   persetujuan", "Diusulkan oleh Anda · 2 jam lalu", outline "Ubah usulan", outline danger "Tarik usulan", text
   "Ingatkan admin lewat WhatsApp"; the top bar's filled "Tambah orang" (Budi is a Kontributor; his adds become
   proposals).
7. "Kontributor (Budi) · desktop · tarik usulan?" (dialog 440): "Tarik usulan ini?" / "Anda bisa mengirim ulang
   nanti." / outline "Batal" + outline danger "Tarik usulan".
8. "Kontributor (Budi) · desktop · keputusan" (crop): Kotak masuk with "Usulan Anda disetujui: Tambah anak
   Citra: Kirana" (`check`) and "Usulan Anda ditolak: Ubah data H. Bapak Rahman. Alasan: Tunggu akta
   kelahirannya dulu, ya." (`info`, not danger).
9. "Pembaca (Citra) · desktop · sarankan koreksi" (panel crop): h3 "Sarankan koreksi untuk H. Bapak Rahman";
   helper "Admin akan meninjau saran Anda."; fields Nama, Tanggal lahir (DateInput), Tempat lahir, Catatan
   untuk admin; footer outline "Batal" + filled "Kirim saran". Tag "Bawaan · pemilik bisa ubah (#23)".
10. "Pembaca (Citra) · desktop · tanpa usulan terlihat" (canvas crop 1040 x 600): the tree T-U2 as Citra sees
    it: no Kirana ghost, living cards "Masih hidup", Ahmad–Nadia as co-parents, top bar chip "Hanya melihat".
    Tag "Bawaan · pemilik bisa ubah (#3)".
11. "Anggota tanpa profil · desktop · ini saya" (sheet/dialog 440): title "Apakah ini Anda?", body "Gita akan
    terhubung ke akun Anda. Anda bisa memperbarui data Anda sendiri, dan pohon akan menunjukkan hubungan setiap
    orang dengan Anda.", outline "Batal" + filled "Ya, ini saya". Viewer: Gita's account after joining.
12. "Anggota (Gita) · desktop · klaim menunggu" (panel crop): Gita's panel with `clock` "Klaim Anda menunggu
    admin" and toast "Klaim terkirim. Admin akan memastikan ini memang Anda."
13. "Pemilik · desktop · permintaan bergabung" (page crop of `/trees/{id}/anggota`, 1440 x 600): the pending
    card (pending tint) "Gita · mengaku sebagai Gita (istri Budi)", 14 "kode RAHMA-H3NW2D · 14 menit lalu",
    "Peran" select "Kontributor", outline danger "Tolak", outline "Setujui". (The full Anggota page is on
    Anggota.dc.html.)
14. "Pemilik · HP · tinjau usulan" (390 x 844): the review sheet at half over the tree: card A's content with
    filled "Setujui" full width (56), then a row outline danger "Tolak", outline "Tanya dulu", IconButton
    `ellipsis`.

Tree requests:
- `T-U1: rahman · lineage · FULL · k 1 · 976 x 788 · start Citra · selected Kirana · centred H. Bapak Rahman ·
  member · baca · ghost:Kirana · rail`.
- `T-U2: rahman · lineage · FULL · k 1 · 976 x 552 · start Ahmad Rahman · selected none · pembaca · baca ·
  rail`.

Sticky notes:
- "Usulan gets its own page (/trees/{id}/usulan) that emails and WhatsApp reminders can open; five buttons per
  card become 'Setujui' plus three and a menu (audit: pages.md, proposals-desktop.png)."
- "Kontributor in approval mode: their additions appear at once as dashed amber 'Usulan' cards that only they
  and the admin see; Pembaca never see pending data (CLAUDE.md proposals)."
- "A rejection is not an error: it arrives as information with the admin's reason, never in red (DECISIONS
  §3.4)."

Acceptance:
- 14 frames; diff rows readable without colour (strike + arrow); no danger fill anywhere.
- Kontributor and Pembaca frames show exactly what their role allows (no control that leads to a 403).

### 6.4 Mulai.dc.html

- Page `editor` · about 3400 x 5200 · not interactive. Frames 2-6 are canvas crops 1088 x 836 ("· area kanvas"),
  three per row; frames 1, 8 and 10 are full 1440 x 900; frames 11-17 are crops of their component.
- Purpose: the first minutes (create a tree, the first family), loading, empty states and the workspace errors.

Row 1 "Memulai pohon" (desktop 1440 x 900 frames unless noted):
1. "Pemilik baru · desktop · buat pohon" (dialog 560 over Pohon saya's empty state): title "Buat pohon baru";
   subtitle "Nama bisa diganti kapan saja."; label "Nama pohon"; chips "Keluarga · Bani · Trah · Marga"
   (none selected); input value "Keluarga Besar Rahman"; helper "Biasanya nama keluarga besar atau nama
   leluhur."; "Mulai dari" RadioCards: "Diri saya" (selected) "Disarankan. Anda, lalu orang tua dan
   kakek-nenek." · "Leluhur tertua yang saya ketahui" "Untuk menyusun keturunan dari satu leluhur, mis. Bani
   atau Trah."; footer outline "Batal" + filled "Buat pohon".
2. "Pemilik baru · desktop · langkah 1": the empty canvas with the Garis Keluarga fragment (360 x 240,
   `#56635A` at 18 %, `aria-hidden`, top-right, at least 24 px from the card; no dashed boxes, because dashed
   means a proposal or an empty slot) and a centred card 440: title "Mari mulai dari Anda", body "Tulis nama Anda, lalu orang
   tua Anda. Pohon akan tumbuh di belakang kartu ini.", "Langkah 1 dari 5", h3 "Siapa nama Anda?", field "Nama"
   value "Dewi Rahman", "Jenis kelamin" shape buttons ("Perempuan" selected) + "Belum tahu", filled "Lanjut",
   text button "Saya mulai dari orang lain".
3. "Pemilik baru · desktop · langkah 2": Dewi's card now on the canvas (T-O1); the step card moved to the right
   of the safe viewport: "Langkah 2 dari 5", h3 "Siapa orang tua Anda?", "Ayah" "H. Bapak Rahman" + chip
   "Ayah sudah wafat" (pressed), "Ibu" "Hj. Ibu Siti" + chip "Ibu sudah wafat" (pressed), switch "Mereka menikah"
   (on); outline "Lewati" + filled "Lanjut".
4. "Pemilik baru · desktop · langkah 3": T-O2 (Dewi + parents); "Langkah 3 dari 5", h3 "Siapa orang tua ayah
   Anda?", "Kakek" and "Nenek" empty, chips "Sudah wafat" on by default, helper "Kami tandai sudah wafat; ubah
   kalau masih hidup."; outline "Lewati" + filled "Lanjut".
5. "Pemilik baru · desktop · langkah 5": "Langkah 5 dari 5", h3 "Saudara kandung Anda?", textarea value "Ahmad
   Rahman L", parsed row "Ahmad Rahman · Laki-laki"; field "Anda anak ke-berapa?" value "2"; outline "Lewati" +
   filled "Selesai".
6. "Pemilik baru · desktop · selesai": T-O3 (4 people) and the card: h3 "4 orang, 2 generasi. Pohon Anda sudah
   berdiri.", body "Pilih siapa saja di pohon untuk menambah orang tua, pasangan, anak, atau saudara.", outline
   "Undang keluarga" + filled "Lihat pohon saya".
7. "Pemilik baru · HP · langkah 2" (390 x 844): the step as the sheet at half over the canvas.

Row 2 "Memuat dan kosong":
8. "Pemilik · desktop · memuat": top bar with the tree name, canvas skeleton (one couple at card size, a stem
   and bar, 3 children, 2 grandchildren under the middle child, `#E3E8DC` boxes, static on the board; a 14 px
   note under the frame caption "Denyut 1,4 detik; diam bila gerak dikurangi"), panel skeleton (avatar, 2 text
   bars, 4 row bars). No onboarding, no empty state.
9. "Pembaca · desktop · pohon masih kosong": centred state (Garis Keluarga fragment `#56635A` at 18 %, h3
   "Pohon ini masih kosong", "Pemilik pohon sedang menyiapkannya."), no button.
10. "Pemilik · desktop · tidak ada yang dipilih": the workspace with nobody selected: no context bar, no path;
    the panel shows h3 "Pilih seseorang" + "Ketuk kartu di pohon untuk melihat keluarganya." + PersonPicker
    "Cari nama…"; top bar filled "Tambah orang" (opens the picker "Tambah keluarga untuk siapa?").
11. "Pemilik · desktop · pencarian kosong" (palette crop 600): query "Achmat", text "Tidak ada yang cocok untuk
    “Achmat”. Coba ejaan lain, mis. ‘Ahmad’ atau ‘Achmad’."
12. "Pemilik · desktop · grup kosong" (panel crop): Dewi Rahman, S.Pd.'s panel: "Pasangan" "Belum ada" + text
    link "Tambah"; "Anak" "Belum ada" + "Tambah".

Row 3 "Kesalahan di ruang kerja":
13. "Pemilik · desktop · tanpa koneksi": save status `wifi-off` "Tidak ada koneksi" in the top bar; the composer
    (panel crop) with the form alert "Tidak ada koneksi. Isian Anda masih di sini." + outline "Coba lagi"; and a
    toast crop "Koneksi kembali."
14. "Pemilik · desktop · gagal disimpan": save status `circle-alert` (danger) "Belum tersimpan, mencoba lagi" +
    text button "Coba sekarang"; the form alert "Server sedang bermasalah. Perubahan belum tersimpan; kami coba
    lagi."
15. "Kontributor (Budi) · desktop · perlu persetujuan (403)": a dialog 440 after "Impor GEDCOM": title
    "Perubahan Anda perlu disetujui admin", body "Kirim sebagai usulan? Admin akan memeriksanya sebelum tampil
    di pohon.", outline "Batal" + filled "Kirim usulan".
16. "Pemilik · desktop · batas paket (402, bila pohon memakai paket Gratis)": the upgrade dialog for people:
    title "Pohon Anda makin besar", body "Pohon ini sudah mencapai batas 50 orang pada paket Gratis. Tingkatkan
    paket untuk terus menambah kerabat. Tidak ada data yang dihapus.", the safe line, "Nanti saja" · outline
    "Patungan keluarga" · filled "Lihat paket"; and a second crop for a Kontributor: body adds "Hanya pemilik
    pohon yang bisa mengganti paket. Semua anggota ikut menikmatinya." with outline "Kabari pemilik lewat
    WhatsApp" and no "Lihat paket".
17. "Pemilik · desktop · pohon tidak bisa dimuat": full canvas state 440 centred: `circle-alert` 24, h3 "Pohon
    belum bisa dimuat.", "Periksa koneksi Anda, lalu coba lagi.", filled "Coba lagi"; and the 404/403 variant:
    "Pohon ini tidak bisa dibuka." / "Pohon ini tidak ditemukan, atau Anda belum menjadi anggotanya." / outline
    "Kembali ke Pohon saya".

Tree requests:
- `T-O1: onboard-1 (Dewi Rahman only) · all · FULL · k 1 · 1040 x 788 · start Dewi Rahman · selected Dewi Rahman
  · member · baca`; `T-O2: onboard-2 (+ H. Bapak Rahman = Hj. Ibu Siti, both deceased, no dates)`; `T-O3:
  onboard-3 (+ Ahmad Rahman as older brother)`. These are subsets of `rahman` without dates ("wafat, tahun
  belum diisi" on the parents' cards; "tahun belum diisi" on the living).

Sticky notes:
- "First run: the tree grows behind the step card, one step at a time, and the person who starts is linked to
  their account at once; today 'Ini saya' is still offered afterwards (audit: capture-app.md §3.22)."
- "Loading never shows the empty tree or onboarding by mistake; the skeleton has the tree's shape (audit:
  editor.md V21)."
- "Errors speak calm Indonesian and keep what you typed; nothing is closed or claimed saved until the server
  answers (spec-editor §6.6-6.7)."

Acceptance:
- 17 frames; one filled button or none per frame; no raw English, no braces, no error codes on screen.
- The step counter counts only steps that will be shown ("dari 5" with both parents given).

---

## 7. Batch B6 "structures": Struktur, Keterangan, Kekerabatan, Zoom

Read for this batch: DECISIONS §3.5-3.6, §4.7-4.8, §8 (all), §9 rows 19-26, §10 rows 3, 5, 10, 17, §11.3-11.6,
§11.13, §11.15, §11.16, §11.25. Spec (extra detail): spec-structures §1 catalogue entries for the listed
structures (lines 58-645; their drawings are void where DECISIONS §8 differs, their panel words help), §4.2
term set (900-947), §4.4 sentences (967-974); spec-kinship §3.4 (905-1028) and §6.4 (1315-1372); spec-share
§1.8.3-1.8.6 (301-415, slash form void, comma form "Tante, Bibi").

### 7.1 Struktur.dc.html

- Page `struktur` · 3200 x about 7600 · not interactive.
- Purpose: every family structure the engine handles, drawn by the engine, with its panel words and who sees
  which cue: the proof that the tree "handles every family structure".
- Layout: two columns of tiles (each 1504 wide; tiles marked "lebar" span both columns, 3072). A tile
  (`#FCFDF9`, 1 px `#D3D9CC`, radius 16, padding 24): header row = H3 (Atkinson 700 20/26) + fixture line 14
  `#535E56` ("Data contoh: {key}"); body = the drawing box (fill `#EDF1E7`, radius 10) on the left and a
  440 px words column on the right with two blocks: "Kata di panel" (person rows and lines exactly as the
  panel shows them) and "Siapa melihat tanda ini" (one line per audience, role words). Tags per §0.5 in the
  header row.

Tiles (tree requests are FULL, `member`, `baca`, `chips:on` unless stated; viewport = the drawing box):

| # | Title | Tree request | Kata di panel | Siapa melihat tanda ini |
|---|---|---|---|---|
| 1 | "Menikah lagi" | `T-S1: rahman-v-remarriage · all · k 1 · 1000 x 400 · selected Ahmad Rahman` | Ahmad Rahman, "Pasangan, urut pernikahan": "Nadia · ke-1 · menikah 1990, bercerai 2001"; "Rina · ke-2 · menikah 2003" | "Pemilik dan Kontributor: '=' putus + 'ke-1 · cerai 2001', 'ke-2'." "Pembaca dan tautan publik: lihat ubin 13." |
| 2 | "Tiga istri" (lebar) | `T-S2: polygamy3 · all · k 1 · 2000 x 460 · selected Hasan` | Hasan: "Istri ke-1 · Aminah · sejak 1962"; "Istri ke-2 · Fatma · sejak 1968"; "Istri ke-3 · Salmah · sejak 1975" (marriage order, never alphabetical) | "Semua: urutan 'ke-1', 'ke-2', 'ke-3'. Untuk Pembaca dan tautan publik urutannya dari server." |
| 3 | "Empat istri dan suami terdahulu" (lebar) | `T-S3: polygamy4 · all · k 1 · 2400 x 520 · selected Haji Umar` | Haji Umar (wafat 2000): "Istri ke-1 · Aminah · menikah 1955, sampai wafat 2000" … "Istri ke-4 · Zainab · menikah 1970, sampai wafat 2000"; Khadijah: "Suami ke-1 · Salim · menikah 1954, sampai wafat 1958", "Suami ke-2 · Haji Umar · menikah 1960, sampai wafat 2000" | "Semua." (Brackets sit under the row on their own lanes; never through a card.) |
| 4 | "Ditinggal wafat" | `T-S4: rahman · all (rows I-II) · k 1 · 1000 x 360 · selected H. Bapak Rahman` | "Hj. Ibu Siti · menikah 1962, sampai wafat 2015" | "Semua: 'hingga 2015' dari tahun wafat H. Bapak Rahman." |
| 5 | "Bercerai" | `T-S5: rahman-v-remarriage · all · k 2 · 1000 x 300 · start the Ahmad Rahman–Nadia gap · selected Nadia` (a close-up of the break and the two ticks) | Nadia: "Ahmad Rahman · ke-1 · menikah 1990, bercerai 2001" | "Pemilik dan Kontributor saja." |
| 6 | "Anak angkat" | `T-S6: rahman-v-adopted · all · k 1 · 1000 x 360 · selected Fajar` | Fajar: "Anak angkat dari Ahmad Rahman dan Rina" | "Pemilik dan Kontributor: cincin + 'angkat'. Pembaca dan tautan publik: garis biasa." |
| 7 | "Anak asuh" (tag "Menyusul (tahap 8)") | `T-S7: asuh · all · k 1 · 1000 x 360 · selected the raised child` | "Diasuh oleh" + the foster mother's name from the kit fixture | "Pemilik dan Kontributor." |
| 8 | "Kembar" (tag "Menyusul (tahap 8)") | `T-S8: twins · all · k 1 · 1000 x 360 · selected one twin` | "Kembar dengan" + the twin's name from the kit fixture | "Semua." |
| 9 | "Saudara seayah dan seibu" | `T-S9: rahman-v-halfsib · all · k 1 · 1000 x 400 · selected Citra · centred Citra` | Citra, "Saudara": Budi "kakak"; Eka "adik seayah"; Fajar "adik seayah · anak angkat" | "Semua melihat 'seayah'; 'anak angkat' hanya Pemilik dan Kontributor. Tidak pernah 'tiri'." |
| 10 | "Anak tiri (hanya di panel)" | `T-S10: rahman-v-remarriage · all · k 1 · 1000 x 400 · selected Rina` | Rina: "Anak tiri: Budi, Citra (anak Nadia)" | "Pemilik dan Kontributor (setelah mesin kekerabatan v2, §12 G7). Tidak ada garis dari orang tua tiri." |
| 11 | "Hanya satu orang tua tercatat" | `T-S11: singleparent · all · k 1 · 1000 x 400 · selected Tika` | Tika: "Ayah belum diisi" | "'Ayah belum diisi' hanya Pemilik dan Kontributor; garisnya untuk semua." |
| 12 | "Orang tua tanpa garis pernikahan" | `T-S12: coparents · all · k 1 · 1000 x 400 · selected Kevin` | Rudi (members): "Maya · Tidak tercatat menikah" | "Semua melihat kurung tunggal; kata 'Tidak tercatat menikah' hanya Pemilik dan Kontributor." |
| 13 | "Pernikahan berakhir, tampilan Pembaca" (tag #3) | `T-S13: rahman · all · k 1 · 1000 x 560 · selected Ahmad Rahman · pembaca` | Ahmad Rahman as Citra sees him: "Masih hidup"; "Pasangan": Rina; "Anak": Budi, Citra, Eka, Fajar (no "angkat") | "Pembaca dan tautan publik: pernikahan Ahmad Rahman dan Nadia (keduanya masih hidup, sudah berakhir) tidak ditampilkan; anak-anaknya menggantung dari kurung orang tua bersama; tanpa 'ke-n'." |
| 14 | "Leluhur dan yang belum diisi" | `T-S14: rahman · ancestors(Hana) · k 1 · 1000 x 640 · selected Hana` | Gita: "Ayah belum diisi", "Ibu belum diisi" + text link "Tambah ayah" | "Kotak putus-putus hanya Pemilik dan Kontributor, hanya di Leluhur; tidak ada di tautan berbagi." |
| 15 | "Tanda di kartu" (lebar) | kit `node-states` row (full cards): deceased "1940–2015", approximate "± 1943–2020", "1880–?", "wafat 2015", "wafat, tahun belum diisi", living "lahir 1965", redacted "Masih hidup", gender empty (diamond), archived "Diarsipkan", claimed (`user-check`) | panel strings beside each (§4.7): "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75", "Lahir sekitar 1943 · Wafat 2020", "Lahir 1880 · sudah wafat", "Wafat 2015", "Sudah wafat · tahun belum diisi", "Jenis kelamin belum diisi", "Akun Citra terhubung" | "Bingkai ganda dan tahun untuk semua. 'Diarsipkan' hanya dengan 'Tampilkan arsip'." |
| 16 | "Usulan menunggu" | `T-S16: rahman · all · k 1 · 1000 x 400 · start Citra · selected Kirana · ghost:Kirana` | Kirana: "Diusulkan oleh Budi · menunggu persetujuan Dewi" | "Admin (Pemilik) dan pengusulnya saja; tidak pernah dihitung, dilipat, atau dipakai untuk hubungan." |
| 17 | "Leluhur yang sama dua kali" | `T-S17: cousins · ancestors(Cinta) · k 1 · 1000 x 640 · selected Cinta` (the reference card "Mbah Kakung & Mbah Putri · sudah tampil") | Bunga: "Istri Ali · juga sepupu" | "Semua. Mengetuk kartu 'sudah tampil' memusatkan kartu lengkapnya." |
| 18 | "Belum diketahui siapa" (tag "Menyusul (tahap 8)") | `T-S18: placeholder · all · k 1 · 1000 x 400 · selected Ayah Rizal` | "Ayah Rizal · Belum diketahui siapa" | "Semua. Tidak putus-putus: ia orang yang tersimpan." |
| 19 | "Dua belas anak, dilipat" (lebar) | `T-S19a: sibs12 · lineage · k 1 · 1400 x 420 · auto-fold (pill "12 anak")` and `T-S19b: sibs12 · lineage · k fit · 1500 x 420 · ikhtisar · unfolded` | the parent's panel "Anak (12)" with "Ciutkan anak" | "Semua. Satu-satunya kontrol lipat di kanvas adalah pil '12 anak'." |
| 20 | "Garis sembilan generasi" | `T-S20: deep10 · lineage · k fit · 1000 x 900 · ikhtisar · rail` (numerals I-IX) | | "Semua." |
| 21 | "Dua keluarga pendiri" (lebar) | `T-S21: forest · descendants (both founders) · k 1 · 2400 x 560 · tidy` | | "Semua." |

Sticky notes:
- "Every drawing here is the engine's output under the new rules, not a sketch: spouse order around the person,
  brackets under the row for the third spouse and later, one place per person (audit: tree.md findings 2-4)."
- "Privacy for marriages: for Pembaca and public links an ended marriage between two living people is left out
  and their children hang from a plain co-parent bracket; this is owner decision #3's default (tile 13)."
- "Gated marks (asuh, kembar, 'Belum diketahui siapa') are designed now and switch on in phase 8, after the
  data they need exists; until then their legend rows stay hidden (DECISIONS §11.3 item 7)."

Acceptance:
- 21 tiles; every drawing is kit output; every tile has both word blocks; no Alm.; no "tiri" for half siblings.
- No line colour other than `#56635A`, `#175A3E`, `#A86800`, `#717A6E` (DECISIONS §11.3 item 8).

### 7.2 Keterangan.dc.html

- Page `struktur` · about 2500 x 2100 · not interactive.
- Purpose: the legend as people meet it (phone sheet, desktop popover) and the "one drawing, one meaning" table.

Legend rows (DECISIONS §8.9; each row 48: glyph 48 x 24 drawn as one inline SVG icon + label 16/24):
"Garis keturunan" (2 px vertical line), "Menikah" (the "=" rule), "Bercerai" ("=" with the gap and two ticks),
"Pernikahan berakhir karena wafat" ("=" unbroken + a 14 px chip "hingga 2015" beside the glyph), "Orang tua
bersama, tanpa garis pernikahan" (the bracket), "Anak angkat" (drop + open ring), "Anak asuh" (dotted drop;
tag "Menyusul (tahap 8)"), "Kembar" (fork; tag "Menyusul (tahap 8)"), "Sudah wafat (bingkai ganda)" (a 32 x 20
double-framed box), "Laki-laki kotak, perempuan bulat, belum diisi belah ketupat" (three 16 px glyphs), "Usulan,
menunggu persetujuan" (dashed amber box + `clock`), "Belum diisi" (dashed grey box + `plus`), "Belum diketahui
siapa" (solid box + `circle-help`; tag "Menyusul (tahap 8)"), "Sudah tampil di tempat lain" (box + `arrow-up-right`),
"Jalur orang terpilih" (3 px `#175A3E` line).

Frames:
1. "Pemilik · HP · Keterangan" (390 x 844): the share-style sheet at full over the workspace tree: title h3
   "Keterangan" + `x` "Tutup"; all rows except the gated ones (gated rows are drawn **outside** the frame in a
   side list labelled "Menyusul (tahap 8)", so the frame shows the real v1 legend).
2. "Pembaca · HP · Keterangan" (390 x 844): the same without "Bercerai", "Anak angkat", "Anak asuh", "Belum
   diisi"; tag "Bawaan · pemilik bisa ubah (#3)".
3. "Pemilik · desktop · Keterangan" (crop 1088 x 836 of the workspace canvas): the popover 400 above the
   "Keterangan" button, bottom-left.
4. "Pengunjung tautan · desktop · Keterangan" (crop of the share desktop): the popover opened from the chip
   row's "Keterangan" (same rows as frame 2).
5. **Table "Satu gambar, satu arti"** (1312 wide, BRIEF H table, not a frame): columns "Gambar" (the glyph),
   "Artinya", "Tidak pernah berarti"; the 16 rows of DECISIONS §8.5, words in Indonesian (e.g. "kotak / bulat /
   belah ketupat" · "laki-laki / perempuan / belum diisi" · "status, peran"; "putus-putus" · "belum nyata:
   usulan (kuning tua) atau tempat kosong (abu-abu)" · "sudah wafat, angkat, berakhir").

Tree requests:
- `T-K0a: rahman · lineage · COMPACT · k 1 · 354 x 540 · start Ahmad Rahman · member · baca · rail` (behind
  frame 1); `T-K0b`: same as `pembaca`; `T-K0c: rahman · lineage · FULL · k 1 · 1040 x 788 · start Ahmad
  Rahman · member · baca`.

Sticky notes:
- "Legend: today 'dashed' means four different things and several marks have no word (audit: system.md 9.2).
  Now every line, frame and glyph has one meaning and one label, and each audience sees only the rows it can
  meet on its tree."
- "The co-parent row reads 'Orang tua bersama, tanpa garis pernikahan' (neutral) because the same bracket also
  stands for an ended marriage hidden from Pembaca (lead A1)."

Acceptance:
- Labels exactly as DECISIONS §8.9 (no "Garis kandung", "Pasangan", "Menunggu persetujuan" as a legend label).
- Frame 2 and 4 omit the four rows; gated rows never appear inside a frame.

### 7.3 Kekerabatan.dc.html

- Page `struktur` · about 2600 x 2900 · not interactive.
- Purpose: the kinship words: what the panel line says, the sentences, the call terms, the half / step / in-law
  words, double relations and the share "Anda" words.

Sections (each a card 1 px `#D3D9CC`, radius 16, padding 24; H2 Literata 600 24/30):
1. **"Baris pertama panel"**: a 2-column table "Orang terpilih" / "Baris pertama (pusat: H. Bapak Rahman)" with
   the 12 rows of Workspace §5.1's table ("Pusat tampilan", "Istri H. Bapak Rahman", "Anak H. Bapak Rahman",
   "Mantan menantu H. Bapak Rahman", "Menantu H. Bapak Rahman", "Cucu H. Bapak Rahman", "Cucu menantu H. Bapak
   Rahman", "Cicit H. Bapak Rahman"), and beside it a panel crop (448 x 300) for Dewi showing "Anak H. Bapak
   Rahman" 14/600 `#17664A` above the name. Line under the table: "Baris ini selalu sama dengan jalur yang
   digambar di pohon." (Literal UI copy is the rows; that line is a board annotation in 14 `#535E56`.)
2. **"Kalimat hubungan"**: the 9 hero rows of Landing §4.1 (Citra as the centre), each as the two-line block it
   is on the landing (line 1 600, line 2 400).
3. **"Bagaimana saya bersaudara?" (tautan berbagi)**: a phone crop (390 x 600) of the share sheet, Citra picked
   as "Anda", Dewi selected: block title "Bagaimana saya bersaudara?"; "Dewi Rahman, S.Pd. adalah bibi Anda."
   (Literata 600 20/26, "bibi" 700); "Adik perempuan dari ayah Anda, Ahmad Rahman." (16); "Biasa dipanggil:
   Tante, Bibi" (16); "Jalur: Anda → ayah Anda, Ahmad Rahman → ayahnya, H. Bapak Rahman → putrinya, Dewi Rahman,
   S.Pd." (14 `#535E56`, each name a link row 48); "Anda: Citra · Bukan saya" (14, "Bukan saya" a text button).
   A second crop: Gita selected with today's engine (§10 #10 default): "Gita belum terhubung dengan Anda di pohon
   ini. Mungkin ada hubungan yang belum dicatat." + text button "Ada yang salah?"; tag "Bawaan · pemilik bisa
   ubah (#10)".
4. **"Biasa dipanggil (Umum)"**: table "Hubungan" / "Biasa dipanggil": ayah "Ayah, Bapak"; ibu "Ibu"; kakek
   "Kakek"; nenek "Nenek"; buyut "Buyut"; paman "Om, Paman"; bibi "Tante, Bibi"; kakak laki-laki "Kak, Abang";
   kakak perempuan "Kak"; adik "Dik"; cucu "Cucu"; cicit "Cicit". Under it: "Gaya daerah (Jawa, Sunda, Batak
   Toba, Minangkabau, Bugis)" as a greyed list with tag "Bawaan · pemilik bisa ubah (#17)" and the 14 px line
   "Menunggu pemeriksaan penutur asli." (annotation).
5. **"Seayah, seibu, tiri, ipar"**: a glossary of rules, each with a Rahman example sentence:
   - "seayah / seibu: satu orang tua yang sama, dari jenis kelamin orang tua itu." "Eka adalah adik seayah Citra."
   - "saudara satu orang tua: bila jenis kelamin orang tua itu belum diisi."
   - "tiri: hanya untuk pasangan orang tua dan anak-anaknya, tidak pernah untuk saudara seayah atau seibu."
     "Rina adalah ibu tiri Citra." / "Citra adalah anak tiri Rina."
   - "ipar, mertua, menantu: lewat pernikahan." "Gita adalah kakak ipar Citra." / "Nadia adalah ibu mertua
     Gita." / "Gita adalah menantu Nadia."
   - "angkat: anak dan orang tua angkat; terlihat oleh Pemilik dan Kontributor." "Fajar adalah anak angkat
     Ahmad Rahman."
   The tiri and ipar/mertua rows carry the tag "Bawaan · pemilik bisa ubah (#10)" (they reach the share sheet
   only with the engine work).
6. **"· juga …"**: rule "Satu orang bisa punya dua hubungan; yang kedua ditulis '· juga …', paling banyak dua."
   Examples from `cousins`: "Bunga adalah istri Ali · juga sepupu" (spouse wins over blood); and the panel row as
   drawn: person row "Bunga · istri · juga sepupu".
7. **"Kata 'Anda' di kartu"**: tree T-K1 (phone crop 390 x 560): Citra with the "Anda" tab; living cards' years
   lines replaced by the relation word: Ahmad Rahman "Ayah Anda", Nadia "Ibu Anda", Dewi "Bibi Anda", Budi "Kakak
   Anda", Hana "Keponakan Anda"; Gita "Masih hidup" (in-law words wait, #10); deceased founders keep
   "1940–2015", "± 1943–2020".

Tree requests:
- `T-K1: rahman-hero · lineage · COMPACT · k 1 · 390 x 560 · start Citra · selected Dewi Rahman, S.Pd. · public+anda:Citra · baca`.

Sticky notes:
- "Half siblings: today the panel calls them 'tiri' and in-laws read 'tidak punya hubungan darah' (audit:
  capture-app.md #12, model.md 4.4). Now 'seayah' or 'seibu' from the shared parent, and 'tiri' only for a
  parent's spouse."
- "Call terms are written with a comma ('Tante, Bibi'); only the Umum set ships until a native speaker checks
  the regional ones (#17)."
- "The share sheet uses only words the engine can prove; until the in-law and step work ships, an in-law says
  'belum terhubung' rather than guess (#10)."

Acceptance:
- Every sentence uses stored names; comma call terms; "tiri" appears only in step rows.
- The panel first-line table matches Workspace §5.1 exactly.

### 7.4 Zoom.dc.html

- Page `struktur` · about 3100 x 3400 · not interactive.
- Purpose: show that names are never drawn small: Baca vs Ikhtisar on a 600-person tree, "Lihat semua", and the
  opening frame rule.

Frames:
1. "Pemilik · desktop · Baca (100%)" (1440 x 900): the workspace (top bar, notice row absent, canvas, panel) on
   `wide600`, T-Z1; zoom readout "100%".
2. "Pemilik · desktop · Ikhtisar (40%)" (1440 x 900): T-Z2: bars 184 x 28 world (no text inside), screen-space
   labels 14/600 for at most 40 people (selected first, then people with the most descendants), rail numerals
   only, fold pills; readout "40%".
3. "Pemilik · desktop · Lihat semua" (1440 x 900): T-Z3 at k 0.2 centred on the tree's middle; toast "Pohon
   terlalu besar untuk ditampilkan sekaligus. Gunakan Cari untuk pindah ke seseorang."; readout "20%".
4. "Pemilik · HP · Baca" (390 x 844) T-Z4 and 5. "Pemilik · HP · Ikhtisar" (390 x 844) T-Z5 with the person
   sheet at peek.
6. **Rules diagram** (1312 x 520, BRIEF G: separately placed cards and line segments, 14 px labels): a k axis
   from 0.2 to 2.0 with two bands "Ikhtisar 0,2–0,9" and "Baca 0,9–2,0", the hysteresis marks "turun di 0,85" and
   "naik di 0,95"; under it three card specimens drawn by the kit at k 1 (name 16 px), k 0.9 (14,4 px) and the
   Ikhtisar bar with its 14 px label; a line "Nama tidak pernah di bawah 14 px di layar."
7. **Opening frame diagram** (1312 x 520): a desktop viewport outline and a phone viewport outline, each with the
   safe area (between the top chrome and the canvas bottom or the sheet's peek top), the start card centred
   horizontally with its centre at 40 % of the safe height (dimension labels "40 %"), text "Selalu dibuka di
   100 %, berpusat pada orang terpilih (atau Anda, atau pendiri di tautan berbagi). Tidak pernah 'lihat
   semua'."

Tree requests:
- `T-Z1: wide600 · lineage · FULL · k 1 · 976 x 836 · start {the kit's chosen mid-tree person} · selected same ·
  member · baca · rail`.
- `T-Z2: same at k 0.4 · ikhtisar`; `T-Z3: wide600 · all · k 0.2 · ikhtisar`.
- `T-Z4: wide600 · lineage · COMPACT · k 1 · 354 x 540 · rail`; `T-Z5: same at k 0.5 · ikhtisar`.
- `T-Z6: node-states` at k 1, k 0.9 and the Ikhtisar bar.

Sticky notes:
- "Today the tree opens at 'fit all' and names render at 7.8 px (audit: tree.md #1). Now it opens at 100 %; zooming
  out past 90 % switches to an overview with 14 px labels instead of shrinking text."
- "On 600 people: no React work while panning, every drawn name at least 14 px, and Search is the way to jump
  (DECISIONS §8.6)."

Acceptance:
- No name below 14 px in any frame (labels in Ikhtisar are 14/600 screen size); ≤ 40 labels and none overlap.
- The 20 % frame shows the toast exactly; the diagrams use only straight segments per BRIEF G.

---

## 8. Batch B7 "share": Share-phone, Share-desktop, Gabung, Masuk

Read for this batch: DECISIONS §3.1, §3.4, §4.7, §6.3, §7.3, §8.2, §8.6, §8.9, §9 rows 1, 5, 11-14, 17, 24, 27,
§9.1 (all), §10 rows 3, 10, 16, §11.12, §11.13, §11.15, §11.16, §11.19, §11.28. Spec (extra detail): spec-share
§1.2 (75-103), §1.4 (171-177, the cover now leaves by translateY -24 + opacity 200), §1.5 ShareList
(198-226, sentence-case headers, solid rules), §1.6 profile order (242-256), §1.7 search (258-266), §1.8.1
picker (272-278), §1.8.4 answer (359-384), §1.9 A-C asks (417-469), §1.11 privacy sheet bullets (483-488, the
heading and 4 bullets only), §1.12 dead links (491-493), §2 desktop (509-532, minus its void parts), §3 join
(536-625), §4.2-4.5 login (666-740).

Rules this batch applies where DECISIONS is silent (§12): the share chip row wraps to two lines at 390 (G8);
on the share page "Ke Anda" lives only in the chip row, not beside the zoom bar (G10); the desktop cover layout
below is this plan's (G12); the desktop login side panel is `#E3E8DC`, not `--deep` (G13).

### 8.1 Share-phone.dc.html

- Page `bagikan` · about 4100 x 1060 (nine phone frames in a row, captions above) · **is_interactive** (frame 1
  only).
- Viewer: an anonymous relative who opened the link from WhatsApp (public audience). The share tree follows
  the device theme; frames are light (one dark frame is optional and not required).
- Purpose: the main selling surface: cover, tree, person sheet, "Saya yang mana?", list view, privacy sheet.

Frames:
1. "Pengunjung tautan · HP · sampul → pohon" (interactive): starts on the cover (frame 2's content); states and
   transitions below.
2. "Pengunjung tautan · HP · sampul" (static): DECISIONS §9.1 exactly: top block `#123F2C`, 360 tall: wordmark on
   deep at y 24 (mark strokes `#F1F5EF`, diamond `#62C281`, text `#F1F5EF`); Garis Keluarga 160 x 108 at top 16,
   right 16 (`#C6D8CB` at 22 %); label "Pohon keluarga" 14/600 `#C6D8CB`; "Keluarga Besar Rahman" Literata 600
   40/44 `#F1F5EF`; "Dibagikan oleh Dewi · Desember 2026" 16 `#C6D8CB`. Below on `#EDF1E7` (padding 20): stats
   row of three (32/36 700 tabular + 14 label): "12" "orang", "4" "generasi", "1940" "sejak"; "Berawal dari"
   14/600 `#535E56`; founders line "H. Bapak Rahman = Hj. Ibu Siti" (Literata 600 18/24, the "=" drawn as the
   double rule 20 x 7), years 14 under each name "1940–2015", "± 1943–2020"; filled 56 full width "Lihat pohon
   keluarga" + `arrow-right`; text button 48 "Saya yang mana?"; `lock` 16 + "Tanggal lahir, foto, dan kontak
   kerabat yang masih hidup tidak ditampilkan." 14 `#535E56` + text button "Selengkapnya". Static; no reveal.
3. "Pengunjung tautan · HP · pohon": top bar 56 (`#FCFDF9`): mark 28 (link "/", aria "Jejak Silsilah,
   beranda"); "Keluarga Besar Rahman" Literata 600 18/24 one line + "12 orang · 4 generasi" 14/18 `#535E56`;
   IconButton `search` (aria "Cari nama"); text button 48 "EN" (aria "Ganti bahasa ke English"); IconButton
   `ellipsis`. Chip row (padding 8 12, wraps, gap 8): segmented "Pohon · Daftar" ("Pohon"), outline "Saya yang
   mana?", then on the second line outline `info` "Keterangan". Canvas below to the frame bottom, rail 36,
   tree T-SP3; zoom bar bottom-right 16 from the bottom (`minus`, `plus`, `maximize` "Lihat semua", no
   readout); nobody selected, so no sheet. Living cards "Masih hidup"; Ahmad Rahman–Nadia as co-parents; tag
   "Bawaan · pemilik bisa ubah (#3)".
4. "Pengunjung tautan · HP · lembar orang (setengah)": Ahmad Rahman selected (T-SP4), the sheet at half (422):
   handle; avatar 64 male "AR" (no photo: living); name "Ahmad Rahman" Literata 600 24/30; 14 "Masih hidup · Anak
   ke-1 dari 2"; outline 48 full width `arrow-left-right` "Bagaimana saya bersaudara dengan Ahmad Rahman?" (2
   lines allowed, then 64 tall); the lock note (`lock` 16, 14/20 `#535E56`): "Masih hidup. Tanggal lahir, foto,
   dan catatannya hanya terlihat oleh Pemilik dan Kontributor pohon ini." + text button "Selengkapnya";
   "Keluarga": "Orang tua": H. Bapak Rahman "1940–2015", Hj. Ibu Siti "± 1943–2020"; "Pasangan": Rina (no order,
   no date); "Anak": "Anak dari Nadia (2)": Budi, Citra; "Anak dari Rina (2)": Eka, Fajar (no "angkat");
   "Saudara kandung": Dewi Rahman, S.Pd.; (below the fold of the sheet, scrolled content) "Bagikan profil ini":
   outline "Salin tautan", outline `message-circle` "Kirim lewat WhatsApp"; text button "Ada yang salah?"; ask
   card "Ini keluarga Anda?" + "Minta bergabung agar bisa melihat pohon ini di aplikasi dan ikut melengkapinya.
   Admin pohon memeriksa setiap permintaan." + filled "Minta bergabung"; footer 14 "Dibuat dengan Jejak Silsilah
   · Buat pohon keluarga Anda, gratis". Zoom bar 12 px above the sheet's top. Show the sheet scrolled so the
   lock note and the first family rows are in view; the ask card is drawn in frame 4b below if it does not fit
   (a second 390 x 844 frame "· lembar penuh, digulir").
5. "Pengunjung tautan · HP · Saya yang mana?": the picker sheet (full 92 %): h2 "Yang mana Anda?"; hint 16
   "Pilih nama Anda sekali. Setiap profil lalu menunjukkan hubungan Anda dengannya. Pilihan ini hanya tersimpan
   di perangkat ini."; label "Nama Anda"; input 48 value "Cit" (placeholder "Ketik nama Anda…"); result row 56:
   female glyph, "Citra" (match "Cit" in 600), 14 "anak Ahmad Rahman & Nadia"; live text (visually hidden) "1
   nama ditemukan"; text button "Batal". The keyboard is not drawn (caption "Papan ketik terbuka").
6. "Pengunjung tautan · HP · Anda = Citra": T-SP6: "Anda" tab on Citra's card; living cards' years lines show
   the relation ("Ayah Anda", "Ibu Anda", "Bibi Anda", "Kakak Anda", "Keponakan Anda"; Gita and Rina "Masih
   hidup", tag "(#10)"); Dewi selected, path Citra → Ahmad Rahman → founders → Dewi; chip row "Ke Anda"
   (`locate-fixed`) instead of "Saya yang mana?"; sheet at peek (200): "Dewi Rahman, S.Pd." Literata 24; a
   relation chip 32 (`#DCEDE1` fill, `#17664A` text, `user` 16) "Bibi Anda" + text button "Lihat jalurnya".
7. "Pengunjung tautan · HP · Daftar": segmented "Daftar" active; ShareList: sticky header (`--t-label`,
   `#FCFDF9` band) "Generasi I · 1940-an · 2 orang"; block (1 px `#D3D9CC` card, 2 px `#56635A` left rule for the
   children list): rows 56 "H. Bapak Rahman · 1940–2015", "Hj. Ibu Siti · ± 1943–2020"; 14 "Anak:"; "Ahmad Rahman
   · anak ke-1" + text link "Lihat keluarga" + `arrow-down`; "Dewi Rahman, S.Pd. · anak ke-2"; header "Generasi
   II · 1960-an · 4 orang"; block Ahmad Rahman ("Masih hidup"): "Nadia" ("Masih hidup"), 14 "Anak dari Nadia:",
   Budi, Citra; "Rina", "Anak dari Rina:", Eka, Fajar (no "anak angkat": members only). Every row is a link.
8. "Pengunjung tautan · HP · privasi": the privacy sheet: h2 "Yang terlihat di tautan ini"; bullets (16/24, bold
   lead): "**Terlihat**: nama semua orang di pohon dan hubungan keluarganya, kampung asal dan marga, serta
   tanggal, foto, dan cerita kerabat yang sudah wafat."; "**Dirahasiakan untuk kerabat yang masih hidup**:
   tanggal dan tempat lahir, foto, catatan, domisili, tanggal pernikahan, status cerai, dan status anak
   angkat."; "**Tidak pernah ditampilkan**: nomor telepon, email, agama, dan suku."; "Pemilik pohon atau orang
   yang membagikan tautan ini bisa mencabutnya kapan saja. Halaman ini tidak muncul di mesin pencari."; outline
   48 "Mengerti".

Interactions (frame 1):
- `C` cover → tap "Lihat pohon keluarga" → the cover leaves (translateY 0 → -24 + opacity 1 → 0, 200 ms
  `cubic-bezier(0.3, 0, 0.8, 0.15)`), the tree (frame 3 state) is already laid out underneath; then the first
  reveal of the tree (rows grow, ≤ 600 ms; skipped when "Gerak dikurangi" would apply: the board has no switch, so
  it always plays once per "Lihat pohon keluarga").
- `C` → "Saya yang mana?" → picker (frame 5 state) over the cover; picking "Citra" → cover leaves, tree opens on
  Citra with "Anda" (frame 6 state without Dewi selected; camera at k 1 on Citra).
- `T` tree → tap a card → sheet at peek for that person (Ahmad Rahman, Dewi, Citra are pre-rendered; other cards
  select with the peek showing name + "Masih hidup" or the years); tap the peek → half.
- `T` → chip "Saya yang mana?" → picker → "Citra" → `A` (frame 6 state); then tap Dewi → path + "Bibi Anda".
- "Keterangan" → the legend sheet (public rows: no "Bercerai", "Anak angkat", "Anak asuh", "Belum diisi").
- `x` / "Batal" / scrim tap closes the top layer. A small text button above the frame (outside it) "Mulai lagi"
  resets to the cover (board control, not app UI).

Tree requests (COMPACT, `public` unless stated, rail 36):
- `T-SP3: rahman · lineage · COMPACT · k 1 · 354 x 680 · start = the founders' couple · selected none · public ·
  baca` (+ first-reveal row order).
- `T-SP4: same · 354 x 308 (above the half sheet) · selected Ahmad Rahman` (camera offset by the detent).
- `T-SP6: rahman · lineage · COMPACT · k 1 · 354 x 520 · start Citra · selected Dewi Rahman, S.Pd. ·
  public+anda:Citra · baca` (+ Citra-only state for the cover pick, and Ahmad selected).

Sticky notes:
- "Cover: today it is a paper card with uppercase brass kickers and a '1940 – 2015' with spaces (audit:
  capture-public.md §0). Now solid deep green with the family name in Literata, the founders joined by the
  tree's own '=', and one action: 'Lihat pohon keluarga'."
- "Tree on a phone: today the link opens at 'fit all' with 5.9 px names (audit: capture-public.md §1.5). Now it
  opens at 100 % on the founders, names 16 px, and 'Saya yang mana?' turns every card into 'Bibi Anda',
  'Kakak Anda'."
- "Privacy in words where elders look: 'Masih hidup' on the card and the lock note in the sheet; one rule for
  Pembaca and public links (#3)."

Acceptance:
- Frame 2 matches DECISIONS §9.1 element by element; one filled button per frame (cover: "Lihat pohon keluarga";
  sheet: "Minta bergabung"; others none).
- No divorce, adoption or marriage-date words anywhere on the board; Gita and Rina never get guessed relation
  words.
- Interactive frame plays cover → tree → sheet → picker → Anda without dead ends.

### 8.2 Share-desktop.dc.html

- Page `bagikan` · about 3088 x 2400 · not interactive.
- Purpose: the same link on a laptop: cover and tree with the docked 400 panel, plus the tablet drawer.

Frames:
1. "Pengunjung tautan · desktop · sampul" (1440 x 900): top block `#123F2C` full width, 420 tall: wordmark at
   48 / 32; Garis Keluarga 360 x 240 at top 24, right 24; centred column 680: label "Pohon keluarga" 14/600
   `#C6D8CB`, "Keluarga Besar Rahman" Literata 600 56/60, "Dibagikan oleh Dewi · Desember 2026" 18/28. Below on
   `#EDF1E7`, the same 680 column centred: stats row (32/36), "Berawal dari", founders line with years, filled
   56 "Lihat pohon keluarga" (auto width, min 320), text button "Saya yang mana?", the lock line + "Selengkapnya".
   (Layout choice §12 G12.)
2. "Pengunjung tautan · desktop · pohon dan panel" (1440 x 900): top bar 64 (`#FCFDF9`, 1 px bottom): mark 28 +
   "Jejak Silsilah" (link "/"), a 1 px divider, "Keluarga Besar Rahman" Literata 600 20/26 over "12 orang · 4
   generasi · sejak 1940" 14; right: search field-button 240 "Cari nama…" + kbd "⌘K", segmented "ID | EN",
   IconButton `ellipsis`, text link "Buat pohon keluarga Anda" + `arrow-right`. Chip row (56, `#EDF1E7`): segmented
   "Pohon · Daftar", outline `locate-fixed` "Ke Anda" (Citra picked), outline `info` "Keterangan". Canvas
   (x 0-1040): rail 64 with decades, tree T-SD2; zoom bar bottom-right 16 px from the corner (`minus`, "100%",
   `plus`, `maximize` "Lihat semua"). Panel 400 docked right (`#FCFDF9`, 1 px left), scrolls: avatar 64 female
   "DR"; "Dewi Rahman, S.Pd." Literata 600 24/30; 14 "Masih hidup · Anak ke-2 dari 2"; relation chip "Bibi Anda";
   kinship block (`#E3E8DC` card, radius 10, padding 16): "Dewi Rahman, S.Pd. adalah bibi Anda." (Literata 600
   20/26), "Adik perempuan dari ayah Anda, Ahmad Rahman.", "Biasa dipanggil: Tante, Bibi", "Jalur: Anda → ayah Anda,
   Ahmad Rahman → ayahnya, H. Bapak Rahman → putrinya, Dewi Rahman, S.Pd." (14), "Anda: Citra · Bukan saya";
   lock note; "Keluarga": Orang tua, "Saudara kandung": Ahmad Rahman; "Bagikan profil ini" (two outlines), "Ada
   yang salah?"; ask card with filled "Minta bergabung sebagai Citra"; footer line. Hover note: none drawn.
3. "Pengunjung tautan · tablet · laci 400" (820 x 1180, radius 16 frame): the phone layout (top bar 56, chip row
   on one line at 820) with the 400 px right drawer over the canvas showing frame 2's panel content; scrim none
   (the drawer is beside, the canvas left of it stays live).
4. "Pengunjung tautan · desktop · tautan tidak aktif" (1440 x 640 crop): dead link state: mark, h1 "Tautan ini
   sudah tidak aktif", body "Minta tautan terbaru di grup keluarga Anda.", outline "Buat pohon keluarga Anda".
   (Copy per spec-share §5.1 dead-link keys when present; else these.)

Tree requests:
- `T-SD2: rahman · lineage · FULL · k 1 · 976 x 780 · start Dewi Rahman, S.Pd. · selected Dewi Rahman, S.Pd. ·
  public+anda:Citra · baca · rail`.
- `T-SD3: rahman · lineage · COMPACT · k 1 · 420 x 1060 (canvas left of the drawer) · start Dewi Rahman, S.Pd. ·
  public+anda:Citra · rail`.

Sticky notes:
- "Desktop: the panel is docked, never a floating card over the tree (today the 340 px card covered cards on
  narrow laptops, audit: capture-public.md §2). No minimap, no hover fading."
- "Only the zoom bar floats over the tree; every other control sits in the top bar or the chip row (DECISIONS
  §9.1)."

Acceptance:
- One filled button per frame ("Lihat pohon keluarga"; "Minta bergabung sebagai Citra").
- The kinship block's sentence, detail, call terms and path match §1.5 / Kekerabatan exactly.

### 8.3 Gabung.dc.html

- Page `bagikan` · about 2270 x 2000 (two rows of five phone frames) · not interactive.
- Purpose: joining with a code on a phone, every step and every refusal, calm and never red.

All frames: header 56 (mark + "Jejak Silsilah" link "/", text button "EN" 48); content column max 480, padding
20; one filled 56 full-width button per frame at most; errors use the info triple (`info` icon + `#24598A` text
on `#E3EDF6`), never danger (DECISIONS §3.4).

Row 1:
1. "Calon anggota · HP · masukkan kode": h1 (Literata 600 24/30) "Gabung ke pohon keluarga"; "Masukkan kode
   undangan dari keluarga Anda."; label 16/600 "Kode undangan"; input 56 (code face 20/24 700, letter-spacing
   0.08em) value "RAHMA-7K4PQ9"; hint 14 "Biasanya dikirim admin keluarga lewat WhatsApp, bentuknya seperti
   RAHMA-7K4PQ9."; filled "Lanjut"; 14 "Tidak punya kode? Minta tautan undangan di grup keluarga Anda."; text link
   "Kembali ke beranda".
2. "Calon anggota · HP · undangan": step line 14 "Langkah 1 dari 3 · Undangan" + three 8 px dots (done =
   filled, current = ring, next = outline); label "Anda diundang"; h1 "Keluarga Besar Rahman"; card (`#FCFDF9`,
   1 px `#D3D9CC`): "12 orang · 4 generasi · sejak 1940", "Berawal dari" + founders line "H. Bapak Rahman = Hj. Ibu
   Siti" (drawn "="); "Dewi mengundang Anda bergabung sebagai Pembaca."; "Pembaca: bisa melihat seluruh pohon dan
   mengusulkan perbaikan."; 14/600 "Yang terjadi berikutnya:"; ordered list "Daftar atau masuk (gratis).",
   "Pilih nama Anda di pohon, jika sudah ada.", "Anda langsung bisa membuka pohonnya."; filled "Daftar atau masuk
   untuk bergabung".
3. "Citra · HP · yang mana Anda?": step "Langkah 3 dari 3 · Siapa Anda"; 14 "Masuk sebagai Citra. Bukan Anda?" +
   text button "Ganti akun"; h2 "Yang mana Anda?"; "Pilih nama Anda supaya Anda bisa memperbarui data Anda sendiri.
   Boleh dilewati."; label "Nama Anda"; input "Cit"; result row (radio) "Citra · anak Ahmad Rahman & Nadia"
   (selected); radio rows "Nama saya belum ada di pohon", "Lewati, saya hanya ingin melihat"; filled "Gabung
   sekarang".
4. "Calon anggota · HP · nama saya belum ada": the add-me panel instead of the search: "Nama lengkap Anda" value
   "Laila"; "Jenis kelamin (opsional)" shape buttons "Laki-laki", "Perempuan" (selected) + "Belum tahu"; "Nama
   ayah atau ibu Anda" search with chip "Budi" + `x`; hint "Anda akan ditambahkan sebagai anak dari Budi. Admin
   memeriksa dulu."; text link "Saya sudah ada di pohon"; filled "Minta bergabung".
5. "Gita · HP · undangan untuk Gita": code RAHMA-H3NW2D (Kontributor, needs approval): step 3; "Undangan ini untuk
   Gita. Ini Anda?"; role line "Kontributor: bisa menambah dan memperbaiki data keluarga. Perubahan Anda diperiksa
   admin dulu."; filled "Ya, ini saya"; text button "Bukan saya".

Row 2:
6. "Gita · HP · menunggu": `clock` 24 in a 48 `#FCEFD8` circle; h1 "Permintaan terkirim"; "Admin Keluarga Besar
   Rahman akan memeriksanya. Setelah disetujui, pohon ini muncul di Pohon saya."; 14 `#535E56` "Dikirim 13
   Desember 2026, sebagai Gita."; outline "Ingatkan admin lewat WhatsApp"; text link "Ke Pohon saya"; text button
   "Batalkan permintaan".
7. "Citra · HP · berhasil": `check` 24 in a 48 `#E6EFDA` circle; h1 "Selamat datang di Keluarga Besar Rahman";
   "Anda bergabung sebagai Pembaca."; filled "Buka pohon".
8. "Calon anggota · HP · kode kedaluwarsa": frame 1 with the info note under the input "Kode ini sudah kedaluwarsa.
   Minta kode baru ke admin."; "Lanjut" enabled (they may try another code).
9. "Calon anggota · HP · kode habis dipakai": problem state of the preview: h1 "Keluarga Besar Rahman", info note
   "Kode ini sudah habis dipakai. Minta kode baru ke admin.", filled "Masukkan kode lain".
10. "Calon anggota · HP · terlalu banyak salah": frame 1 with value "RAHMA-7K4PQ8", info note "Terlalu banyak kode
    yang salah. Coba lagi dalam satu jam, atau minta admin mengirim tautannya."; "Lanjut" disabled with the
    reason line 14 "Coba lagi dalam satu jam." (10 wrong guesses per hour, `trees/joining.py`).

Sticky notes:
- "Joining: the preview shows the family, who invited you and what your role allows, in words, before any
  account; today it shows the inviter's username (audit: pages.md §2)."
- "A wrong, expired or used-up code is information, not an error: calm blue, what to do next, never red
  (DECISIONS §3.4)."

Acceptance:
- 10 frames; no uppercase kicker ("Anda diundang" is sentence case); no danger colour; role words exact.

### 8.4 Masuk.dc.html

- Page `bagikan` · about 3088 x 2100 · not interactive · always light.
- Purpose: sign in and sign up with email or Google, desktop and phone, with the errors people actually hit.

Frames:
1. "Tamu · desktop · Masuk" (1440 x 900): two halves. Left (720, `#E3E8DC`, padding 64): mark + wordmark; h2
   (Literata 600 32/38) "Setiap keluarga punya cerita."; line (Literata 400 20/30 `#34433A`, roman) "Mulailah
   menuliskan kisah keluarga Anda."; sub 16 "Pohon keluarga yang hidup, disusun bersama kerabat: petakan generasi,
   simpan foto dan kenangan, dan temukan kembali hubungan keluarga."; three features (icon 24 + 16/600 title +
   16 line): `git-fork` "Setiap bentuk keluarga" / "Menikah lagi, poligami, anak angkat, saudara seayah atau
   seibu: tercatat apa adanya."; `users` "Disusun bersama" / "Undang kerabat untuk melihat atau ikut mengisi. Admin
   memeriksa setiap perubahan."; `lock` "Privat sejak awal" / "Detail kerabat yang masih hidup tetap tersembunyi,
   kecuali untuk anggota yang Anda undang."; foot 14 "Untuk keluarga kecil hingga ratusan orang." Right (form
   column 440, vertically centred, on `#EDF1E7`): h1 Literata 600 28/34 "Masuk ke Jejak Silsilah"; sub "Lanjutkan
   menyusun pohon keluarga Anda."; tabs "Masuk | Daftar" (48, underline 3 px `#175A3E` on "Masuk"); a neutral
   outline 48 button standing in for Google's own button: "Lanjutkan dengan Google" (the real GIS button renders
   here; the board draws the words only, no Google logo); divider "atau dengan email" 14; label "Email atau nama
   pengguna" + input 48; label row "Kata sandi" + text link "Lupa kata sandi?"; input 48 with a text button
   "Tampilkan" inside it; filled 48 "Masuk"; text link "Punya kode undangan? Masukkan kode".
2. "Tamu · desktop · Daftar" (1440 x 900): same left half; right: h1 "Buat akun"; sub "Gratis, kurang dari satu
   menit."; tab "Daftar" active; outline "Daftar dengan Google"; divider; "Nama Anda", "Email", "Kata sandi" (hint
   "Minimal 8 karakter."); filled "Buat akun".
3. "Tamu · HP · Masuk dengan undangan" (390 x 844): header 56 (mark + wordmark, "EN"); invite banner (`#E3EDF6`
   card, `mail` 20): "Anda diundang ke Keluarga Besar Rahman. Daftar atau masuk, lalu Anda kembali ke undangan.";
   h1 "Masuk ke Jejak Silsilah"; tabs; Google stand-in; divider; fields; filled "Masuk". No autofocus.
4. "Tamu · HP · Daftar dengan galat": tab "Daftar"; "Email" value "citra@example.com" with the field error
   (DECISIONS §9 row 3: `circle-alert` + `#A12E1E` text under the field) "Email ini sudah terdaftar. Masuk saja,
   atau atur ulang kata sandi jika lupa." + text links "Masuk" and "Atur ulang kata sandi"; "Kata sandi" with the
   field error "Kata sandi minimal 8 karakter."; filled "Buat akun".
5. "Tamu · HP · di dalam WhatsApp": the Google button replaced by a notice (`#E3EDF6`): "Masuk dengan Google tidak
   bisa dibuka dari dalam WhatsApp. Buka halaman ini di Chrome atau Safari, atau masuk dengan email di bawah." +
   outline "Buka di Chrome"; the email form below.
6. "Tamu · HP · kata sandi salah": form note above "Masuk" (info triple): "Email/nama pengguna atau kata sandi tidak
   cocok. Periksa lagi, atau atur ulang kata sandi." + text link "Atur ulang kata sandi".
7. "Tamu · HP · lupa kata sandi": h1 "Lupa kata sandi?"; "Masukkan email akun Anda. Kami kirimkan tautan untuk
   membuat kata sandi baru."; "Email"; filled "Kirim tautan"; text link "Kembali ke Masuk".
8. "Tamu · HP · periksa email": `check` icon; h1 "Periksa email Anda"; "Jika citra@example.com terdaftar, tautan
   untuk mengatur ulang kata sandi sudah kami kirim. Tautan berlaku 2 jam. Periksa juga folder Spam."; outline
   "Kirim ulang" disabled with 14 "Kirim ulang dalam 42 detik"; text link "Kembali ke Masuk".

Sticky notes:
- "Login opens in Indonesian and asks for a name, so relatives see 'Dewi', never a username (audit: pages.md §2;
  spec-share §4.1)."
- "Inside WhatsApp's browser Google refuses sign-in; we say so and offer Chrome instead of a broken button."
- "The left panel is a calm grey-green, not the deep green of the share cover, to keep deep green for the
  cover and the landing's last band (choice G13)."

Acceptance:
- Always light; one filled button per frame; no demo-account autofill; no Google logo drawn; field errors under
  their fields with icon + words.

---

## 9. Batch B8 "pages-a": Pohon-saya, Profil, Anggota, Kesalahan

Read for this batch: DECISIONS §3.4, §4.5-4.8, §5.5-5.7, §6.3, §9 rows 1-17, 29, 32-34, §10 rows 3, 12, 16,
§11.16, §11.19, §11.20, §11.28. Spec (extra detail; DECISIONS wins): spec-pages §0.6 register (164-212), §0.7
empty/error (214-245), §1.1 Pohon saya (302-412), §1.2 person page (415-592), §1.3 Anggota (594-647), §1.12
states (1020-1048), §1.15 akun (1106-1117).

App header for these pages (desktop 64, phone 56; `#FCFDF9`, 1 px bottom): mark 28 + "Jejak Silsilah" (link
"Pohon saya"); a breadcrumb in the page, not the header; right: account button (avatar circle "D" + "Dewi" +
`chevron-down`; menu "Akun saya", "Tema" row "Ikuti perangkat · Terang · Gelap", "Bahasa", "Keluar"). Page
widths: `--w-content` 1120 (Pohon saya, Profil, Anggota) with padding 48. The account display name is "Dewi".

### 9.1 Pohon-saya.dc.html

- Page `lain` · about 3100 x 3800 · not interactive.
- Purpose: a member's home: back into a tree in one tap, see what needs them, start or join a tree.

Frames:
1. "Dewi · desktop · seluruh halaman" (1440 x about 1300): greeting 16 `#535E56` "Selamat sore, Dewi"; h1
   (Literata 600 32/38) "Pohon keluarga Anda"; sub "Setiap pohon adalah ruang privat untuk satu keluarga.";
   outline `plus` "Buat pohon baru" right-aligned with the h1 (the page has no filled button: every action is
   one of several equals). "Perlu perhatian" (h2 20/26 Atkinson 700) card with rows 56 (icon + sentence + outline
   40 button): `clock` "2 usulan menunggu persetujuan Anda · Keluarga Besar Rahman" + "Tinjau"; `user-plus` "1
   orang ingin bergabung · Keluarga Besar Rahman" + "Tinjau"; `clock` "Usulan Anda di Bani Darmo menunggu admin"
   + "Lihat". Cards grid (3 columns, gap 16; each a link card 1.5 px `#717A6E`, radius 10, padding 20): title
   Literata 600 22/28 with 2 lines reserved; meta "{n} orang · {g} generasi"; row tag + role; "Anda" line
   (`#34433A`); attention row; footer "Diubah …" + IconButton `ellipsis` (aria "Pilihan untuk {pohon}"):
   - "Keluarga Besar Rahman" · "12 orang · 4 generasi" · tag "Keluarga" + "Pemilik" · "Anda: Dewi Rahman, S.Pd."
     · `clock` "2 usulan" · `user-plus` "1 ingin bergabung" · "Diubah 2 jam lalu"
   - "Bani Darmo" · "595 orang · 8 generasi" · tag "Paguyuban 2000" + "Kontributor" · "Anda: Dewi Rahman" (her own
     record in that tree, stored without the suffix) · "Diubah kemarin"
   - "Trah Wiryo" · "38 orang · 4 generasi" · tag "Gratis" + "Pembaca" · "Belum memilih diri Anda di pohon ini"
     (`#535E56`) · "Diubah 5 hari lalu"
   Then "Punya kode undangan?" card (max 560): "Ketik kode dari kerabat, mis. RAHMA-7K4PQ9." + input 48 (code
   face) + outline "Gabung". ("Minggu ini di keluarga" is hidden: no fixture date within 7 days, §1.8.)
2. "Dewi · desktop · menu kartu" (crop 480 x 360): the card's `⋯` menu: "Buka pohon", "Bagikan", "Undang
   kerabat", "Paket & pembayaran", "Cetak poster".
3. "Gita · desktop · belum ada pohon" (1440 x 900): greeting "Selamat sore, Gita"; empty state centred (max
   560): Garis Keluarga fragment 360 x 240 (`#56635A` at 18 %); h2 Literata 600 28/34 "Mulai pohon keluarga
   pertama Anda"; "Mulai dari diri Anda, lalu orang tua dan kakek-nenek. Kerabat bisa ikut mengisi nanti.";
   filled 56 "Buat pohon keluarga"; ordered list "Beri nama pohon", "Isi tiga generasi: Anda, orang tua,
   kakek-nenek", "Undang kerabat lewat WhatsApp"; divider "atau"; "Punya kode undangan dari kerabat?" + input +
   outline "Gabung".
4. "Dewi · desktop · memuat" (crop 1440 x 600): skeleton greeting lines + 3 skeleton cards (static).
5. "Dewi · HP · seluruh halaman" (390 x about 1750): one column, same order; "Buat pohon baru" outline full
   width under the subtitle; cards full width (content height).
6. "Gita · HP · belum ada pohon" (390 x 844): the code entry first (she arrived with a code), then the empty
   state.
7. "Dewi · desktop · galat" (crop 1440 x 500): ErrorState page variant: `circle-alert` "Daftar pohon gagal
   dimuat." + "Tidak ada koneksi internet. Periksa sinyal atau Wi-Fi, lalu coba lagi." + outline "Coba lagi".

Sticky notes:
- "Cards now say what needs you (2 usulan, 1 ingin bergabung) and who you are in each tree; today the counts
  are hidden and a stack of random initials is clipped (audit: capture-app.md §3.1)."
- "Plan chips are neutral grey tags, never gold (DECISIONS §11.20); the 'Anda' line is plain ink-soft text."
- "A relative arriving with a code finds the code field first on the phone, not 2,969 px down (audit:
  pages.md §2.4)."

Acceptance:
- Meta lines of the three cards align at the same y; no uppercase greeting; "Buat pohon baru" (not "Tanam").
- No invented occasions; one filled button or none per frame.

### 9.2 Profil.dc.html

- Page `lain` · about 3100 x 4200 · not interactive.
- Purpose: one person's full story for members, with the structure view of their family.

Frames:
1. "Budi (Kontributor) · desktop · H. Bapak Rahman, Ringkasan" (1440 x about 1600, seluruh halaman):
   breadcrumb 14 "Pohon saya / Keluarga Besar Rahman / H. Bapak Rahman"; two columns `320px minmax(0,1fr)` gap 32.
   Aside: photo box 272 x 340 (`#E3E8DC`, radius 10, initials "BR" Atkinson 700 48 `#34433A`; no photo exists);
   outline 48 `camera` "Ganti foto"; h1 Literata 600 32/38 "H. Bapak Rahman"; "“Mbah Kakung”" 16 `#535E56`
   roman; life line 16 "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75"; relation chip (`#DCEDE1`, `#17664A`,
   `user` 16) "Kakek Anda"; facts `dl` 14/16: "Lahir" "12 Maret 1940 · Klaten", "Wafat" "1 Juni 2015 · Jakarta",
   "Kampung asal" "Klaten", "Makam" "TPU Karet Bivak · Blok AA1 No. 14"; filled "Usulkan perubahan" + 14 helper
   "Perubahan dikirim ke admin untuk disetujui."; outline "Lihat di pohon"; IconButton `ellipsis` (menu
   "Kalkulator hubungan", "Riwayat perubahan"). Pending notice under the aside's buttons (pending triple):
   `clock` "1 usulan perubahan untuk orang ini menunggu admin" + text "Lihat".
   Main: tabs (48, 3 px `#175A3E` underline, active text `#17664A`) "Ringkasan · Keluarga 3 · Lini masa · Kenangan
   · Riwayat"; cards (max 680): "Hubungan dengan Anda" (1 px `#D3D9CC`): "H. Bapak Rahman adalah kakek Anda.",
   path "Anda → ayah Anda, Ahmad Rahman → ayahnya, H. Bapak Rahman", "Biasa dipanggil: Kakek"; "Catatan": "Belum
   ada catatan." + outline 40 "Tambah catatan"; "Makam": "TPU Karet Bivak · Blok AA1 No. 14" + outline "Arahkan
   ke makam"; "Peringatan": tiles "7 hari", "40 hari", "100 hari", "1000 hari" (each `check` + "sudah lewat",
   full-contrast text) and "Haul ke-12" (1.5 px `#717A6E`, `clock` + "Berikutnya", "[TANGGAL HIJRIAH] ·
   perkiraan [TANGGAL]"); "Sumber dan versi lain": "Tanggal lahir: 12 Maret 1940 · Sumber: KTP" and "Versi lain:
   1939 · Menurut cerita Bu Dewi"; "Keluarga": chips Hj. Ibu Siti, Ahmad Rahman, Dewi Rahman, S.Pd. + text link
   "Lihat semua".
2. "Budi · desktop · Ahmad Rahman, tab Keluarga" (1440 x about 1500): aside for Ahmad Rahman (living; Budi is a
   member: "Lahir 2 November 1965 · 61 tahun", chip "Ayah Anda"); tab "Keluarga 9" active: "Hubungan dengan
   Anda": "Ahmad Rahman adalah ayah Anda."; "Orang tua": rows 56 (glyph 40 initials, name, years, label right)
   H. Bapak Rahman "1940–2015" "Ayah"; Hj. Ibu Siti "± 1943–2020" "Ibu". "Pasangan · urutan pernikahan": card
   "1 · Istri ke-1": Nadia "lahir 1967", "Menikah 1 Juni 1990 · Cerai 15 Maret 2001", "Anak dari pernikahan ini
   (2)": Budi 1992 · Citra 1994; card "2 · Istri ke-2": Rina "lahir 1972", "Menikah 20 Juli 2003 · Masih
   menikah", "Anak dari pernikahan ini (2)": Eka 2005 · Fajar 2008 + tag "angkat". "Saudara": "Adik · Dewi
   Rahman, S.Pd. 1968". "Cucu (1)": Hana. Disclosure (closed) "Keluarga karena pernikahan (1)". Card "Bandingkan
   dengan orang lain": PersonCombobox "Pilih seseorang", segmented "Dengan saya | Dengan orang lain". Section-end
   text buttons "Tambah orang tua", "Tambah pasangan", "Tambah anak", "Tambah saudara" (they propose, since Budi
   is in approval mode). Filled "Usulkan perubahan" in the aside.
3. "Budi · desktop · Lini masa" (crop 1440 x 700): auto rows with tag "otomatis": `star` "Lahir"
   "12 Maret 1940 · Klaten"; `heart` "Menikah dengan Hj. Ibu Siti" "1 Mei 1962"; `users` "Anak lahir: Ahmad Rahman"
   "2 November 1965"; "Anak lahir: Dewi Rahman, S.Pd." "19 April 1968"; `flower` "Wafat" "1 Juni 2015 · Jakarta";
   then the empty helper "Belum ada peristiwa lain. Catat sekolah, pekerjaan, pindah rumah, atau naik haji agar
   kisahnya lengkap." + outline "Tambah peristiwa".
4. "Budi · desktop · Kenangan" (crop 1440 x 800): h2 "Foto": empty state "Belum ada foto." + outline "Tambah
   foto"; h2 "Warisan keluarga": card tag "Cerita", "Merantau dari Klaten ke Jakarta", "Tahun 1962 Bapak berangkat
   naik kereta dengan satu koper dan alamat seorang paman.", 14 "Ditulis oleh Dewi"; h2 "Kisah dari keluarga":
   row avatar "D" + "Dewi" + "3 hari lalu" + "Bapak selalu membawa oleh-oleh dari Klaten setiap Lebaran."; composer
   label "Tulis kenangan tentang H. Bapak Rahman" + outline "Kirim".
5. "Citra (Pembaca) · HP · Ahmad Rahman" (390 x about 1300, seluruh halaman): header "‹ Keluarga Besar Rahman" +
   avatar; hero: photo box 88 x 110 initials "AR"; h1 Literata 600 26/32 "Ahmad Rahman"; 16 "Masih hidup"; chip
   "Ayah Anda"; one line `lock` 16 "Detail pribadi disembunyikan."; filled 56 full width "Sarankan koreksi";
   outline "Lihat di pohon", outline "Semua detail (2)", IconButton `ellipsis`; sticky tabs (scrolling, active in
   view); Ringkasan: "Hubungan dengan Anda": "Ahmad Rahman adalah ayah Anda."; "Keluarga" chips. No marriage
   dates or divorce words (Pembaca). Tag "Bawaan · pemilik bisa ubah (#3)".
6. "Budi · HP · Riwayat" (390 x 844): the H. Bapak Rahman feed of Ubah frame 10, phone width.
7. "Budi · desktop · orang tidak ditemukan" (crop 1440 x 500): ErrorState "Orang ini tidak ada di pohon" /
   "Mungkin sudah diarsipkan atau digabungkan dengan data lain." / filled "Kembali ke pohon".

Sticky notes:
- "The family tab shows every structure in words: wives in marriage order with each one's children inside her
  card, 'angkat' and 'seayah' tags, step and in-law groups; today the family is a flat list with 'tiri' for half
  siblings (audit: pages.md §1.2)."
- "Seven tabs become five, and on the phone the tabs sit within the first screen; 'Semua detail' opens the
  long facts list in place (audit: pages.md §2.5)."

Acceptance:
- Exactly one h1 per frame (the person's name); one filled button per frame.
- All dates in §4.7 formats; no ISO dates; no raw field keys; no gold relation chip.

### 9.3 Anggota.dc.html

- Page `lain` · about 3100 x 3300 · not interactive.
- Purpose: members and roles, invite codes, share links, join requests and the backup admin, on one page.

Frames:
1. "Dewi · desktop · Anggota" (1440 x about 1100): breadcrumb "Pohon saya / Keluarga Besar Rahman / Anggota";
   h1 "Anggota"; sub "Undang kerabat sebagai Kontributor atau Pembaca."; filled `plus` "Undang kerabat" (the
   page's one filled button); tabs "Anggota (3) · Undangan (2) · Pengaturan". "Menunggu bergabung (1)" card
   (`#FCEFD8` tint, 1 px `#A86800`): avatar "G", "Gita · mengaku sebagai Gita (istri Budi)", 14 "kode RAHMA-H3NW2D
   · 14 menit lalu", select "Peran" = "Kontributor", outline danger "Tolak", outline "Setujui". Member rows 64:
   "Dewi (Anda)" · "Pemilik" · "di pohon: Dewi Rahman, S.Pd."; "Budi" + 14 "budi@example.com" · select
   "Kontributor" · switch "Tepercaya" (off) · "di pohon: Budi" · `ellipsis`; "Citra" + "citra@example.com" ·
   select "Pembaca" · "di pohon: Citra" · `ellipsis`.
2. "Dewi · desktop · Undangan" (1440 x 900): code cards (1 px `#D3D9CC`, radius 10): code "RAHMA-7K4PQ9" (code
   face 20/24 700, letter-spacing 0.08em), "Grup WhatsApp keluarga", 14 "Pembaca · dipakai 3 dari tanpa batas ·
   berlaku sampai 12 Januari 2027"; outline `message-circle` "Kirim lewat WhatsApp", text "Salin pesan", outline
   `qr-code` "Tampilkan besar", IconButton `ellipsis` (menu "Batalkan kode"); code "RAHMA-H3NW2D", "untuk Gita",
   "Kontributor · dipakai 1 dari 1 · berlaku sampai 20 Desember 2026 · perlu konfirmasi". Then "Tautan berbagi"
   card: "Seluruh pohon · dibuat oleh Dewi · 3 Desember 2026"; checkbox "Izinkan permintaan bergabung lewat tautan
   ini" (checked; tag "Bawaan · pemilik bisa ubah (#16)"); outline "Salin tautan"; danger text "Cabut tautan".
   Then "Undang lewat email": "Email kerabat" input, select "Peran" = "Pembaca", outline "Undang", helper "Yang
   sudah punya akun langsung ditambahkan. Yang belum akan menerima email berisi kode undangan sekali pakai."
3. "Dewi · desktop · Pengaturan" (1440 x 900): cards: "Persetujuan perubahan" with switch "Perubahan Kontributor
   perlu persetujuan saya" (on) + helper "Kontributor mengirim usulan. Anda menyetujui, mengubah, atau menolaknya
   sebelum tampil."; "Admin cadangan" select "Budi" + helper "Pilih salah satu Kontributor. Jika Anda tidak
   membuka pohon ini, admin cadangan bisa meninjau usulan setelah 60 hari dan meminta mengambil alih setelah 180
   hari. Anda akan mendapat email dan 7 hari untuk kembali."; "Panggilan keluarga" select "Umum (Indonesia)" +
   helper "Ditampilkan di samping hubungan, mis. Kakek atau Tante. Tiap keluarga bisa berbeda, jadi anggap
   sebagai panduan." (tag "(#17)"); toast crop "Pengaturan disimpan".
4. "Dewi · HP · undang kerabat, langkah 1" (390 x 844 sheet): h3 "Undang kerabat"; "Undang sebagai" RadioCards
   "Pembaca" (selected: 3 px edge + `check` "Dipilih") "Melihat pohon dan bisa menyarankan koreksi. Data kerabat
   yang masih hidup tetap terlindungi." and "Kontributor" "Ikut mengisi pohon bersama Anda, sesuai pengaturan
   persetujuan."; "Untuk siapa (opsional)" combobox + helper "Pilih jika undangan ini untuk orang tertentu di
   pohon."; disclosure (closed) "Pengaturan lain"; footer outline "Batal" + filled "Buat undangan".
5. "Dewi · HP · undang kerabat, pengaturan lain" (390 x 844): the disclosure open: "Bisa dipakai" select "20×",
   "Berlaku" select "30 hari", checkbox "Saya konfirmasi setiap orang sebelum bergabung" (on), "Catatan
   (opsional)" placeholder "mis. untuk keluarga Pakde".
6. "Dewi · HP · undangan siap" (390 x 844): big code "RAHMA-7K4PQ9"; a 180 px QR placeholder (fixed 9 x 9 square
   pattern, tag "Contoh"); the message preview (`#E3E8DC` card, 16/24): "Halo! Saya mengajak Anda bergabung ke
   pohon keluarga "Keluarga Besar Rahman" di Jejak Silsilah sebagai Pembaca." / "Buka tautan ini: [TAUTAN]" /
   "Atau ketik kode RAHMA-7K4PQ9 di jejaksilsilah.id/join"; filled `message-circle` "Kirim lewat WhatsApp",
   outline "Salin pesan", text "Selesai".
7. "Budi (admin cadangan) · desktop · ambil alih, bila Dewi tidak aktif 180 hari" (crop 1440 x 600): notice row
   (pending) "Admin sudah tidak aktif selama 180 hari. Anda bisa meminta mengambil alih pohon ini." + outline
   "Minta ambil alih"; dialog 440 "Minta mengambil alih pohon ini?" / "Kami akan mengirim email ke admin. Jika
   admin tidak membuka pohon dalam 7 hari, Anda bisa menjadi admin. Tidak ada yang kehilangan akses dan tidak ada
   data yang dihapus." / outline "Batal" + filled "Minta ambil alih".
8. "Dewi · desktop · keluarkan anggota?" (dialog 440): "Keluarkan Citra?" / "Dia tidak bisa membuka pohon lagi.
   Semua yang sudah dia tambahkan tetap ada." / outline "Batal" + outline danger "Keluarkan".
9. "Citra (Pembaca) · desktop · bukan pemilik" (crop 1440 x 500): ErrorState "Hanya pemilik pohon yang mengatur
   anggota." / "Minta kode undangan kepada pemilik pohon jika ada kerabat yang ingin bergabung." / outline
   "Kembali ke pohon".

Sticky notes:
- "Members move from a modal that scrolls past one screen and floats on phones to their own page with three
  tabs (audit: pages.md, members-desktop.png)."
- "Role words are 'Pemilik', 'Kontributor', 'Pembaca' everywhere, the landing included (#12); 'Penonton' is
  retired."
- "Join requests from share links are on by default and switchable per link (#16)."

Acceptance:
- One filled button per frame; destructive actions outline danger; codes in the code face only.

### 9.4 Kesalahan.dc.html

- Page `lain` · about 3100 x 3900 · not interactive.
- Purpose: 404, offline, server error, the stale-build reload, access states and the empty states, all calm.

StateScreen layout (DECISIONS §9 row 29 + spec-pages §1.12): inside `--w-read` 680, placed 12 % below the
header: Garis Keluarga fragment (360 x 240 max, `#56635A` at 18 %) or none, h1 Literata 600 28/36, body 18/28
`#34433A` (max 52ch), actions (one filled + text links).

Frames:
1. "Pengunjung · desktop · 404" (1440 x 900, public header of the landing): fragment; "Halaman tidak ditemukan";
   "Tautan ini mungkin salah ketik, sudah dipindahkan, atau dihapus."; filled "Ke beranda"; text links "Buka
   Pohon saya", "Baca blog". Always light.
2. "Pengunjung · HP · 404" (390 x 844).
3. "Anggota · HP · tanpa koneksi" (390 x 844): `wifi-off` 24; "Tidak ada koneksi internet"; "Periksa sinyal atau
   Wi-Fi Anda, lalu coba lagi."; filled "Coba lagi".
4. "Anggota · desktop · gangguan server" (1440 x 900, focused header): "Maaf, halaman ini gagal dimuat"; "Kami
   sudah mencatat masalahnya. Data keluarga Anda aman."; filled "Coba lagi"; text link "Ke Pohon saya".
5. "Anggota · desktop · versi baru" (1440 x 900): "Memuat versi terbaru…"; "Jejak Silsilah baru saja
   diperbarui."; a 16 px spinner (a true in-progress state; static on the board); no buttons (it reloads itself
   once).
6. "Anggota · HP · belum punya akses" (390 x 844): "Anda belum punya akses ke pohon ini"; "Minta kode undangan
   kepada pemilik pohon."; filled "Ke Pohon saya"; text link "Punya kode? Gabung".
7. "Anggota · desktop · pohon tidak ditemukan" (1440 x 900): "Pohon tidak ditemukan"; "Mungkin pohon ini sudah
   dihapus oleh pemiliknya."; filled "Ke Pohon saya".
8. "Pengunjung · desktop · artikel tidak ditemukan" (crop 1440 x 600): "Halaman tidak ditemukan"; "Artikel ini
   tidak ditemukan atau belum terbit."; filled "Ke beranda".
9. **Empty states** (a grid of 8 crop cards, 640 x 320 each, each with its section heading above in 14/600
   `#535E56`): "Catatan": "Belum ada catatan." + outline "Tambah catatan"; "Undangan": h3 "Belum ada kode aktif."
   + "Buat undangan, lalu kirim lewat WhatsApp ke grup keluarga." + outline "Buat undangan"; "Anggota": "Baru Anda
   di pohon ini." + "Undang kerabat agar mereka bisa melihat dan ikut mengisi."; "Usulan": "Tidak ada yang
   menunggu." + "Usulan dari Kontributor akan muncul di sini. Anda juga mendapat email setiap ada yang baru.";
   "Riwayat": "Belum ada perubahan yang tercatat." + "Setiap perubahan di pohon ini akan tercatat di sini dan bisa
   dikembalikan."; "Lini masa": "Belum ada peristiwa lain." + "Catat sekolah, pekerjaan, pindah rumah, atau naik
   haji agar kisahnya lengkap." + outline "Tambah peristiwa"; "Kisah": "Belum ada kisah." + "Bagikan kenangan
   tentang H. Bapak Rahman untuk anak cucu."; "Poster": "Pohon ini belum punya orang." + outline "Buka pohon". The
   fragment appears only on the page-level states (frames 1-7), not on section cards (once per screen). No dashed
   borders on any empty state.

Sticky notes:
- "There is no 404 page today; a bad link shows a blank or the app shell (audit: pages.md §1.12). Now every dead
  end says what happened and offers one way forward, in Indonesian, and the word 'galat' is gone."
- "A stale build after a deploy reloads itself once with 'Memuat versi terbaru…' instead of an error (CLAUDE.md
  backoffice notes)."

Acceptance:
- One h1 per frame; one filled button or none; no raw English; the motif at most once per frame.

---

## 10. Batch B9 "pages-b": Paket, Blog, Staf

Read for this batch: DECISIONS §3.4, §4.5-4.7, §5.7, §6.3, §7.3 (billing row: colour only), §9 rows 1-16, 29, 32-35,
§10 rows 20, 21, 22, §11.10, §11.19-11.22, §11.29. Spec (extra detail): spec-pages §1.5 billing (692-772), §1.6
/pay (776-819), §1.7 checkout (823-855), §1.8 print studio (858-922, one poster style, no "Natal"), §1.11 blog
(996-1016), §1.13 staff (1052-1069); CLAUDE.md "Backoffice (/staf)" for what staff may see.

### 10.1 Paket.dc.html

- Page `lain` · about 3100 x 5200 · not interactive.
- Purpose: the in-app plan page, the meter, the 402 dialog, the plan comparison, paying (with patungan), and
  ordering a printed poster.

Frames:
1. "Dewi · desktop · Paket & pembayaran · seluruh halaman" (1440 x about 2000): breadcrumb "Pohon saya /
   Keluarga Besar Rahman / Paket & pembayaran"; h1 "Paket & pembayaran"; sub "Satu pembayaran untuk seluruh
   keluarga. Pembaca dan Kontributor tidak pernah membayar."
   - "Paket saat ini" card: "Keluarga" (Literata 600 28/34) + status pill success `check` "Paket Anda"; "Aktif
     hingga 13 Desember 2027"; meters (label 16/600 · value · bar 8 px only for finite limits): "Orang" "12 · tanpa
     batas"; "Generasi" "4 · tanpa batas"; "Kontributor" "1 · tanpa batas"; "Penyimpanan" "[TERPAKAI] dari 20 GB"
     + bar (track `#E3E8DC`, fill `#175A3E`, width per the value; placeholder width 10 %).
   - "Patungan yang berjalan" card: "Patungan Keluarga · 1 tahun" · "Rp 150.000 dari Rp 249.000 terkumpul" + bar
     (60 %) · 14 "2 orang ikut · dibuat 3 hari lalu" · outline `message-circle` "Bagikan ke WhatsApp", text "Salin
     tautan", IconButton `ellipsis` (menu "Batalkan patungan").
   - h2 "Pilih paket" + segmented (aria "Cara bayar") "Tahunan · hemat 28%" | "Bulanan" (§12 G14).
   - PlanCompare: 4 columns "Gratis", "Keluarga", "Warisan", "Paguyuban"; price lines "Rp 0 · selamanya", "Rp
     249.000 / tahun", "Rp 1.490.000 sekali bayar" + 14 "Tersisa [n] dari 1.000 keluarga", "mulai Rp 2.500.000 /
     tahun" + select "Hingga 500 orang"; rows (text + `check` / `minus` icons, never colour alone), exactly
     spec-pages §1.5's table: "Orang", "Generasi", "Kontributor yang ikut mengisi", "Galeri foto, dokumen &
     rekaman", "Poster & buku tanpa tanda air", "Reuni & RSVP", "Nama paguyuban di hasil cetak", "Diskon buku
     cetak", "Masa berlaku" with the §1.6 values. Keluarga column: status pill "Paket Anda" + **filled**
     "Perpanjang"; Warisan: outline "Bayar sekarang" + text `users` "Patungan dengan keluarga"; Paguyuban: outline
     "Bayar sekarang", text "Patungan dengan keluarga", text "Tanya dulu lewat WhatsApp" (tag "(#22)"); Gratis: no
     button. Tag "Pilihan kami" is landing-only (not here).
   - Note: `check` "Selalu gratis di semua paket: mengundang Pembaca, perlindungan privasi kerabat yang masih
     hidup, dan ekspor data (GEDCOM). Jika paket berakhir, tidak ada data yang dihapus."
   - h2 "Riwayat pembayaran": table headers "Tanggal", "Keterangan", "Jumlah", "Status"; rows "13 Desember 2026" ·
     "Keluarga · 1 tahun" + 14 "SIL-8F2KQ7" + copy button (aria "Salin ID pesanan") · "Rp 249.000" · `check`
     "Lunas"; "10 Desember 2026" · "Patungan · Dewi" · "Rp 100.000" · `check` "Lunas"; "12 Desember 2026" ·
     "Patungan · Budi" · "Rp 50.000" · `check` "Lunas".
2. "Pemilik · desktop · paket Gratis (bila pohon ini memakai Gratis)" (crop 1440 x 640): "Gratis" + "Gratis
   selamanya"; meters "Orang" "12 dari 50" (bar 24 %), "Generasi" "4 dari 4" + `lock` "Penuh" (bar full, colour
   unchanged, never red) + helper "Pohon tidak bisa ditambah ke atas atau ke bawah. Data yang ada tetap bisa
   diubah.", "Kontributor" `lock` "Tidak termasuk di Gratis" (no bar), "Penyimpanan" "[TERPAKAI] dari 100 MB",
   "Galeri foto" `lock` "Tidak termasuk di Gratis".
3. "Pemilik · desktop · batas paket (402)" (1440 x 900): the workspace behind a scrim `rgb(20 32 26 / 0.4)` and
   the dialog 560: "Telusuri keluarga lebih jauh" / "Pohon gratis sampai 4 generasi. Tingkatkan paket untuk
   menelusuri sampai buyut dan seterusnya. Tidak ada data yang dihapus." / 14 "Semua yang sudah ada di pohon tetap
   aman. Paket Keluarga berlaku untuk seluruh pohon, dan kerabat bisa ikut patungan." / text "Nanti saja" ·
   outline "Patungan keluarga" · filled "Lihat paket". Plus a crop of the non-owner version (Budi): "Hanya pemilik
   pohon yang bisa mengganti paket. Semua anggota ikut menikmatinya." + outline `message-circle` "Kabari pemilik
   lewat WhatsApp" + outline "Ikut patungan" (a patungan is open) and no "Lihat paket".
4. "Budi · desktop · bukan pemilik" (crop 1440 x 500): the usage card visible, PlanCompare without pay buttons,
   the notice "Hanya pemilik pohon yang bisa mengganti paket. Semua anggota ikut menikmatinya." with outline
   "Kabari pemilik lewat WhatsApp" and outline "Ikut patungan".
5. "Dewi · desktop · buat patungan" (dialog 560): "Patungan Keluarga · 1 tahun"; amount "Rp 249.000" (Literata
   600 28); textarea "Pesan untuk kerabat (opsional)" value "Yuk jaga pohon keluarga kita bersama."; outline
   "Batal" + filled "Buat tautan patungan".
6. "Kerabat · HP · ikut patungan" (390 x about 1550, seluruh halaman; focused header "Jejak Silsilah" + "EN"):
   `hand-heart` 24 in a 48 `#DCEDE1` tile; label "Patungan keluarga"; h1 "Keluarga Besar Rahman"; "Paket Keluarga ·
   1 tahun untuk seluruh keluarga"; quote "“Yuk jaga pohon keluarga kita bersama.”" + 14 "Dewi"; "Rp 150.000 dari
   Rp 249.000 terkumpul" (Literata digits via Angka) + bar 12 px (60 %); "2 orang sudah ikut"; card "Yang didapat
   keluarga": `check` "Orang dan generasi tanpa batas", "Kerabat bisa ikut mengisi pohon", "Galeri foto &
   rekaman 20 GB"; form: "Nama Anda" input; checkbox "Tampilkan sebagai “Tanpa nama”"; "Email (opsional, untuk
   bukti bayar)"; "Jumlah" chips "Rp 25.000", "Rp 50.000" (selected), "Sisanya Rp 99.000"; input "50.000"; helper
   "Minimal Rp 10.000, atau sisa kekurangannya."; filled 56 "Patungan Rp 50.000"; `lock` 14 "Hanya nama dan jumlah
   patungan Anda yang terlihat oleh keluarga."; label "Yang sudah patungan": "Dewi · Rp 100.000 · 3 hari lalu",
   "Budi · Rp 50.000 · kemarin".
7. "Kerabat · HP · menunggu pembayaran" (390 x about 1250): `clock` 24; h1 "Menunggu pembayaran"; "Halaman ini
   diperbarui otomatis setelah pembayaran kami terima." + an 8 px dot + "Memeriksa…" (static on the board); card
   "Rincian": "Keluarga Besar Rahman", "Patungan · Keluarga · 1 tahun", "Jumlah" "Rp 50.000" + outline 40 "Salin
   jumlah", "ID pesanan" "SIL-8F2KQ7" + outline 40 "Salin"; card "Cara membayar": "Bank" "[BANK]", "Nomor
   rekening" "[NOMOR REKENING]" + "Salin", "Atas nama" "[ATAS NAMA]", "Jumlah tepat" "Rp 50.000" + "Salin",
   "Berita transfer" "SIL-8F2KQ7" + "Salin", a 240 x 240 box "[QRIS]"; "Sudah transfer?" + outline `message-circle`
   "Kabari kami lewat WhatsApp"; text link "Kembali". No filled button while waiting.
8. "Dewi · desktop · studio poster" (1440 x 900): h1 "Poster pohon keluarga"; sub "Atur isi dan ukuran, lalu unduh
   PDF atau pesan versi cetak."; actions outline "Unduh PDF" + filled "Pesan cetak". Options column 340: "Isi
   poster" radios "Seluruh pohon" (selected), "Keturunan dari" + combobox, "Leluhur dari" + combobox; "Generasi"
   stepper `minus` "Semua (4)" `plus` (aria "Kurangi generasi" / "Tambah generasi"); "Ukuran kertas" RadioCards
   with scaled paper outlines "A4 · 21 × 29,7 cm", "A3 · 29,7 × 42 cm", "A2 · 42 × 59,4 cm" (selected), "A1 · 59,4
   × 84,1 cm"; "Arah" segmented "Otomatis · Mendatar · Tegak"; "Judul" "Keluarga Besar Rahman"; "Subjudul"
   placeholder "mis. Bani Rahman · 1940–2026"; "Tampilkan" checkboxes "Tahun lahir–wafat" (on), "Foto" (off,
   disabled, helper "Belum ada foto di pohon ini."), "Nama panggilan" (off), "Kode QR ke halaman berbagi" (on).
   Preview (rest of the width, `#E3E8DC` backdrop): the paper A2 landscape (aspect 594/420, `#FFFFFF`, 1 px
   `#D3D9CC`; no drop shadow other than the single float shadow), title "Keluarga Besar Rahman" Literata 600, the
   tree T-P1, footer 14 "Dibuat dengan Jejak Silsilah · jejaksilsilah.id · 13 Desember 2026" + a QR placeholder;
   under the paper 14 "A2 · 42 × 59,4 cm · mendatar" and `check` "Nama tercetak [n] pt · mudah dibaca". No style
   choice (one poster style, DECISIONS §11.22); no watermark (Keluarga has hd export).
9. "Dewi · HP · pesan cetak, langkah 1" (390 x 844 sheet): "Langkah 1 dari 3" + h3 "Pilih cetakan"; RadioCards
   "Poster A2 · 42 × 59,4 cm" "Rp 149.000" (selected), "Poster A1 · 59,4 × 84,1 cm" "Rp 249.000", "Poster A1
   berbingkai" "Rp 349.000", "Buku silsilah, sampul keras" "Rp 175.000" + 14 "Diskon 10% mulai 25 buku"; "Jumlah"
   stepper "1"; "Total" "Rp 149.000"; footer outline "Batal" + filled "Lanjut".
10. "Dewi · HP · pesan cetak, langkah 2": "Langkah 2 dari 3" + h3 "Alamat pengiriman"; fields "Nama penerima",
    "Nomor WhatsApp" (placeholder "08…"), "Alamat lengkap" (helper "Jalan, nomor rumah, RT/RW"), "Kelurahan/Desa",
    "Kecamatan", "Kota/Kabupaten", "Provinsi" (select), "Kode pos", "Catatan untuk kurir (opsional)"; lines "Ongkos
    kirim: [ONGKOS KIRIM]", "Perkiraan tiba: [PERKIRAAN TIBA]"; footer outline "Kembali" + filled "Lanjut".
11. "Dewi · HP · pesan cetak, langkah 3": "Langkah 3 dari 3" + h3 "Periksa & bayar"; summary "Poster A2 · mendatar
    · Seluruh pohon · 4 generasi"; address block "[ALAMAT]"; "Total" "Rp 149.000 + [ONGKOS KIRIM]"; footer outline
    "Kembali" + filled "Bayar Rp 149.000".
12. "Dewi · desktop · pesanan cetak Anda" (crop 1440 x 360): rows "1× Poster A2 · [KOTA]" + status pill `clock`
    "Menunggu pembayaran"; "1× Poster A1 berbingkai · [KOTA]" + `printer` "Sedang dicetak"; "1× Buku silsilah ·
    [KOTA]" + `truck` "Dikirim · resi [NOMOR RESI]".

Tree requests:
- `T-P1: rahman · all · FULL · k fit to the paper preview (about 0.5) · ikhtisar · member · paper colours`
  (white paper, `#14201A` labels, `#56635A` lines; the print-preview surface follows §8.6 too).

Sticky notes:
- "Today a Gratis tree shows 'Kontributor 0 / Tanpa batas' and a 6 % bar for unlimited storage (audit: pages.md
  §1.5, billing/page.tsx:312). Now: unlimited shows no bar, a feature not in the plan says so with a lock, and
  nothing ever turns red."
- "The meter changes colour only, never animates its width (DECISIONS §7.3); 'Hampir penuh' from 90 % and
  'Penuh' at 100 % carry the state in words."
- "One poster style on white paper with the same tree language as the screen (DECISIONS §11.22); the 'Klasik /
  Bersih' choice is dropped."

Acceptance:
- Every price equals §1.6; product names in Indonesian; one filled button per frame; no "Natal", no gold "Paket
  Anda" tag (it is a success pill).

### 10.2 Blog.dc.html

- Page `lain` · about 3950 x 3100 (four frames in a row) · not interactive.
- Purpose: the blog index and an article, desktop and phone, always light, with the landing's header and footer.

Article content (the only worked example; everything else is placeholders, §1.8). Caption tag "Contoh artikel":
- Category "Panduan Silsilah"; h1 "Cara mencatat pernikahan kedua di pohon keluarga"; excerpt "Banyak keluarga
  punya kakek, ayah, atau paman yang menikah lebih dari sekali. Begini mencatatnya supaya setiap anak tetap di
  bawah kedua orang tuanya."; byline "Tim Jejak Silsilah · 13 Desember 2026 · 3 menit baca" (each segment
  nowrap; no reader count: under the threshold of 20).
- Body (Literata 400 18/30, max 66ch):
  - "Di bagan kertas, pernikahan kedua sering digambar berdempetan, sehingga anak dari pernikahan pertama dan
    kedua tercampur. Di Jejak Silsilah, setiap pernikahan punya garisnya sendiri."
  - h2 "Tambahkan pasangan kedua"
  - "Pilih orangnya di pohon, lalu ketuk Pasangan. Tulis nama pasangan barunya dan tanggal menikah bila tahu.
    Jejak Silsilah akan menanyakan status pernikahan yang pertama: masih menikah, bercerai, atau ditinggal wafat."
  - "Jawaban itu menentukan urutan dan tanda di pohon. Pada contoh Keluarga Besar Rahman, Ahmad Rahman menikah
    dengan Nadia pada 1990 dan bercerai pada 2001, lalu menikah dengan Rina pada 2003. Di pohon tertulis ke-1 ·
    cerai 2001 dan ke-2."
  - a figure: the kit tree T-B1 in a `#EDF1E7` box (radius 10) with caption 14 "Contoh: setiap pernikahan punya
    garis, urutan, dan anaknya sendiri."
  - h2 "Anak tetap di bawah kedua orang tuanya"
  - "Saat menambah anak, pilih dari pernikahan mana anak itu lahir. Budi dan Citra menggantung dari garis Ahmad
    Rahman dan Nadia; Eka dari garis Ahmad Rahman dan Rina. Di panel, Eka tercatat sebagai adik seayah Citra,
    bukan saudara tiri."
  - "Yang masih hidup tetap terlindungi: di tautan berbagi, pernikahan yang sudah berakhir antara dua orang yang
    masih hidup tidak ditampilkan."

Frames:
1. "Pembaca blog · desktop · indeks · seluruh halaman" (1440 x about 1800): landing header (§4.1 item 1); h1
   Literata 600 48/52 "Blog Jejak Silsilah"; lede "Ditulis tim Jejak Silsilah."; category chips (single-select
   links, 40 visual / 48 hit): "Semua" (selected: `#DCEDE1` + `check`), "Kisah keluarga", "Adat & kekerabatan",
   "Menelusuri leluhur", "Panduan Silsilah" (counts "[n]" after each); featured card (picture slot "Sampul
   artikel" 16:9, tag "Panduan Silsilah", the worked article's title, excerpt, byline); grid of 6 cards
   (`repeat(auto-fit, minmax(min(320px,100%),1fr))`): one more with a picture slot, the others with the
   typographic fallback cover (a `#DCEDE1` field with the category name in Literata 600 28 `#14201A`; no motif:
   the Garis Keluarga is not allowed on blog covers), titles "[JUDUL ARTIKEL]", excerpts "[RINGKASAN]", bylines
   "Tim Jejak Silsilah · [TANGGAL] · [n] menit baca"; CTA band (`#FCFDF9` card, 1 px border): h2 "Mulai pohon
   keluarga Anda", "Undang keluarga lewat WhatsApp, isi cabang masing-masing, dan simpan cerita leluhur untuk anak
   cucu. Gratis untuk 50 orang dan 4 generasi.", filled "Buat pohon keluarga, gratis"; landing footer.
2. "Pembaca blog · desktop · artikel · seluruh halaman" (1440 x about 2600): breadcrumb "Blog / Panduan
   Silsilah"; h1 Literata 600 48/52; byline; one outline `share-2` "Bagikan" in the byline row (a menu: "WhatsApp",
   "Facebook", "X", "Telegram", "Salin tautan"); cover picture slot 800 wide 16:9 with alt text field note; a
   two-column body: TOC 240 (14/600 "Daftar isi", links "Tambahkan pasangan kedua", "Anak tetap di bawah kedua
   orang tuanya", the current one marked by a 3 px `#175A3E` left bar + `#17664A` text) and the 680 prose
   column; end box "Bagikan artikel ini": five outline buttons with words "WhatsApp", "Facebook", "X", "Telegram",
   "Salin tautan" (`currentColor` icons, no brand fills); "Baca juga" (3 cards with placeholders); the CTA band
   with its filled button; footer.
3. "Pembaca blog · HP · indeks" (390 x about 1900): header 56 with "Masuk" + "Menu"; chips in one horizontal
   scrolling row (the one allowed horizontal scroller, spec-pages §1.11); cards one column.
4. "Pembaca blog · HP · artikel" (390 x about 3000): h1 Literata 600 34/40; body 18/30; TOC hidden; share end box
   as a 2-column grid of the five buttons.

Tree requests:
- `T-B1: rahman-v-remarriage · all · COMPACT · k 0.9 · 640 x 300 · member · baca · chips:on`.

Sticky notes:
- "Blog keeps what works (server-rendered, RSS, sitemap, the reader threshold) and drops the glow header, the
  brand-coloured share buttons (white on Telegram blue is 3.02:1) and the 'two dots and a cross' cover
  placeholder (audit: capture-public.md §9)."
- "Article titles and texts are placeholders except one worked example written only from what the product does."

Acceptance:
- No icon-only share buttons; no motif on covers; body 18/30 Literata; text ≥ 14 px; one filled button per
  1440 x 900 window.

### 10.3 Staf.dc.html

- Page `lain` · about 3088 x 1600 (two desktop frames, a dialog crop below) · not interactive.
- Purpose: the backoffice overview and the "Buka untuk bantuan" support view: counts only, redacted inside.

Frames:
1. "Staf · desktop · Ringkasan" (1440 x 900): sidebar 240 (`#FCFDF9`, 1 px right): mark + "Jejak Silsilah" + tag
   "Staf"; nav rows 48 (icon 16 + label): "Ringkasan" (active: `#DCEDE1` fill + `#17664A` text), "Pengguna",
   "Pohon"; group label 14/600 `#535E56` "Uang": "Pembayaran" (count badge "[n]"), "Pesanan cetak" ("[n]"), "Paket
   & langganan"; "Konten": "Blog"; "Sistem": "Sistem & log"; bottom "Ke aplikasi". Content (padding 48): h1
   Literata 600 28/36 "Ringkasan"; segmented "7 hari · 30 hari · 90 hari"; 4 KPI tiles (1 px `#D3D9CC`, radius 10):
   "Pengguna baru", "Pohon aktif", "Orang ditambahkan", "Pendapatan" each with "[n]" (Atkinson 700 32/36 tabular;
   "Rp [n]" for revenue) and a delta line 14 `#535E56` "sebelumnya [n]" + `minus` "sama" (words carry direction);
   "Perlu Anda" card: rows 56: `check` "Tidak ada transfer menunggu" (no button); "Pesanan cetak untuk diproduksi ·
   [n]" + outline 40 "Buka"; "Paket berakhir dalam 30 hari · [n]" + "Buka"; "Pemilik tidak aktif 60 hari · [n]" +
   "Buka"; table "Pohon terbaru" (headers "Pohon", "Pemilik", "Orang", "Paket", "Diubah", ""): "Keluarga Besar
   Rahman" · "Dewi" · "12" · "Keluarga" · "2 jam lalu" · outline 40 "Buka untuk bantuan"; "Bani Darmo" · "[PEMILIK]"
   · "595" · "Paguyuban 2000" · "kemarin" · "Buka untuk bantuan"; "Trah Wiryo" · "[PEMILIK]" · "38" · "Gratis" · "5
   hari lalu" · "Buka untuk bantuan". No person names from inside any tree.
2. "Staf · desktop · alasan bantuan" (dialog 440 crop): h3 "Buka untuk bantuan"; field "Alasan" value "Pemilik minta
   dibantu memperbaiki urutan anak."; 14 "Sesi 30 menit, tampilan Pembaca. Tercatat di log."; outline "Batal" +
   filled "Buka sesi".
3. "Staf · desktop · sesi bantuan, Keluarga Besar Rahman" (1440 x 900): the sidebar; a notice row (pending triple)
   `clock` "Sesi bantuan · Keluarga Besar Rahman · tampilan Pembaca · sisa 28 menit" + outline 40 "Akhiri sesi";
   14 line "Alasan: Pemilik minta dibantu memperbaiki urutan anak."; the read-only tree T-ST1 (Pembaca view:
   "Masih hidup" cards, co-parent bracket, no ghost, no add controls, no context bar) and a 400 panel for Ahmad
   Rahman: "Masih hidup · Anak ke-1 dari 2", the lock note, family rows; no edit buttons; zoom bar and
   "Keterangan" only.

Tree requests:
- `T-ST1: rahman · lineage · FULL · k 1 · 800 x 740 · start Ahmad Rahman · selected Ahmad Rahman · pembaca · baca ·
  rail`.

Sticky notes:
- "Staff see counts and metadata only; looking inside a tree takes a written reason and opens a 30-minute
  Pembaca-level session that is logged (CLAUDE.md backoffice)."
- "Group labels are sentence case ('Uang', 'Konten', 'Sistem'), not uppercase, and the gold scheduled-state
  pill becomes the pending pair with a clock (audit: capture-public.md §11)."

Acceptance:
- No KPI number invented (all "[n]"); no tree member names except inside the support session; one filled button per
  frame or none.

---

## 11. Canvas skeleton (lead only)

The index is generated, not hand-written: `python3 -I S/wf3/layout.py` reads this file and writes
`S/wf3/canvas.skeleton.json` (28 boards, 9 title1 notes, 74 sticky notes). Copy it to `project/canvas.json`
when publishing (BRIEF I: send canvas.json together with Main.dc.html first, then the rest in `order`).

Layout rules (BRIEF D 36-48):
- Each page has its own coordinates from (0, 0). Rows per page as below; a row always holds 2 or more boards, so
  every title1 titles several boards.
  - arah: "Arah desain" = Main, Fondasi, Gerak, Merek.
  - depan: "Halaman depan" = Landing, Landing-phone, OG.
  - editor: "Ruang kerja" = Workspace, Workspace-phone; "Menambah dan mengubah" = Composer, Ubah, Usulan, Mulai.
  - struktur: "Struktur keluarga" = Struktur, Keterangan, Kekerabatan, Zoom.
  - bagikan: "Tautan berbagi" = Share-phone, Share-desktop; "Gabung dan masuk" = Gabung, Masuk.
  - lain: "Pohon, profil, paket" = Pohon-saya, Profil, Paket; "Anggota, kesalahan, blog, staf" = Anggota,
    Kesalahan, Blog, Staf.
- Boards in a row: x from 0, 80 px apart; all share the row's top y.
- title1 note: `{"x":0,"y":rowTop-300,"text":row title,"kind":"title1","maxW":row width,"page":…}` (300 ≥ 223).
- Sticky notes: `{"x","y","w":360,"text","page"}`, no `kind`, no `fill`; under their own board, starting 40 px
  below the row's bottom, in 400 px columns that fit inside the board's width (at least one column), 520 px per
  line (a sticky may grow to 480). The band height is the tallest stack in the row.
- Next row's title sits 120 px below the band; its boards 300 px below that title.
- Landing.dc.html carries `"expand":"fill"`; Gerak, Landing, Workspace, Workspace-phone and Share-phone carry
  `"is_interactive": true`. No other optional keys.
- `w`, `h` must stay within 40-8000 (the script asserts it; Landing-phone is split into columns for this reason).

Recomputing when builders change heights:
1. Each builder reports its boards' final `w x h` (the root size; for Landing the real page height at 1440).
2. The lead writes them into `S/wf3/sizes.json` as `{"File.dc.html": [w, h], …}` and reruns `layout.py`. Rows,
   titles and sticky bands move automatically; nothing is hand-placed.
3. If a builder adds a child component, add it to `SIZES`, `ORDER` (right after its importer) and the importer's
   row in `ROWS`, then rerun.
4. If a sticky note changes, edit it in this file (the script reads "Sticky notes:" lists) and rerun.
5. On an index that already exists on the canvas, keep every key the script does not write (BRIEF 48): merge
   instead of overwrite if the owner has added notes.

The skeleton as generated now (sticky texts replaced by a pointer; the real file has them verbatim):

```json
{"v":3,"createdOnFiles":{"v": 1, "at": "2026-12-13T13:34:06Z"},"title":"Jejak Silsilah · Usulan desain ulang","launch":{"view": "canvas", "page": "arah"},
 "pages":[{"id": "arah", "name": "Arah desain"}, {"id": "depan", "name": "Halaman depan"}, {"id": "editor", "name": "Editor"}, {"id": "struktur", "name": "Struktur keluarga"}, {"id": "bagikan", "name": "Bagikan & gabung"}, {"id": "lain", "name": "Halaman lain"}],
 "boards":{
  "Main.dc.html":{"x": 0, "y": 300, "w": 1440, "h": 3600, "title": "Baca dulu", "page": "arah"},
  "Fondasi.dc.html":{"x": 1520, "y": 300, "w": 1440, "h": 4600, "title": "Fondasi", "page": "arah"},
  "Gerak.dc.html":{"x": 3040, "y": 300, "w": 1440, "h": 3600, "title": "Gerak · Tumbuh", "page": "arah", "is_interactive": true},
  "Merek.dc.html":{"x": 4560, "y": 300, "w": 1440, "h": 2700, "title": "Merek", "page": "arah"},
  "Landing.dc.html":{"x": 0, "y": 300, "w": 1440, "h": 7000, "title": "Halaman depan · 1440", "page": "depan", "expand": "fill", "is_interactive": true},
  "Landing-phone.dc.html":{"x": 1520, "y": 300, "w": 1832, "h": 5000, "title": "Halaman depan · HP", "page": "depan"},
  "OG.dc.html":{"x": 3432, "y": 300, "w": 1328, "h": 4560, "title": "Kartu pratinjau", "page": "depan"},
  "Workspace.dc.html":{"x": 0, "y": 300, "w": 1440, "h": 900, "title": "Ruang kerja · desktop", "page": "editor", "is_interactive": true},
  "Workspace-phone.dc.html":{"x": 1520, "y": 300, "w": 390, "h": 844, "title": "Ruang kerja · HP", "page": "editor", "is_interactive": true},
  "Composer.dc.html":{"x": 0, "y": 2700, "w": 2100, "h": 5000, "title": "Tambah keluarga", "page": "editor"},
  "Ubah.dc.html":{"x": 2180, "y": 2700, "w": 2400, "h": 3400, "title": "Mengubah data", "page": "editor"},
  "Usulan.dc.html":{"x": 4660, "y": 2700, "w": 3100, "h": 3600, "title": "Usulan", "page": "editor"},
  "Mulai.dc.html":{"x": 7840, "y": 2700, "w": 3400, "h": 5200, "title": "Mulai, memuat, kesalahan", "page": "editor"},
  "Struktur.dc.html":{"x": 0, "y": 300, "w": 3200, "h": 7600, "title": "Galeri struktur keluarga", "page": "struktur"},
  "Keterangan.dc.html":{"x": 3280, "y": 300, "w": 2500, "h": 2100, "title": "Keterangan", "page": "struktur"},
  "Kekerabatan.dc.html":{"x": 5860, "y": 300, "w": 2600, "h": 2900, "title": "Kata kekerabatan", "page": "struktur"},
  "Zoom.dc.html":{"x": 8540, "y": 300, "w": 3100, "h": 3400, "title": "Baca dan Ikhtisar", "page": "struktur"},
  "Share-phone.dc.html":{"x": 0, "y": 300, "w": 4100, "h": 1060, "title": "Tautan berbagi · HP", "page": "bagikan", "is_interactive": true},
  "Share-desktop.dc.html":{"x": 4180, "y": 300, "w": 3088, "h": 2400, "title": "Tautan berbagi · desktop", "page": "bagikan"},
  "Gabung.dc.html":{"x": 0, "y": 3680, "w": 2270, "h": 2000, "title": "Gabung dengan kode", "page": "bagikan"},
  "Masuk.dc.html":{"x": 2350, "y": 3680, "w": 3088, "h": 2100, "title": "Masuk dan daftar", "page": "bagikan"},
  "Pohon-saya.dc.html":{"x": 0, "y": 300, "w": 3100, "h": 3800, "title": "Pohon saya", "page": "lain"},
  "Profil.dc.html":{"x": 3180, "y": 300, "w": 3100, "h": 4200, "title": "Profil orang", "page": "lain"},
  "Paket.dc.html":{"x": 6360, "y": 300, "w": 3100, "h": 5200, "title": "Paket, pembayaran, cetak", "page": "lain"},
  "Anggota.dc.html":{"x": 0, "y": 6480, "w": 3100, "h": 3300, "title": "Anggota dan undangan", "page": "lain"},
  "Kesalahan.dc.html":{"x": 3180, "y": 6480, "w": 3100, "h": 3900, "title": "Kesalahan dan kosong", "page": "lain"},
  "Blog.dc.html":{"x": 6360, "y": 6480, "w": 3950, "h": 3100, "title": "Blog", "page": "lain"},
  "Staf.dc.html":{"x": 10390, "y": 6480, "w": 3088, "h": 1600, "title": "Staf", "page": "lain"}
 },
 "order":["Main.dc.html", "Fondasi.dc.html", "Gerak.dc.html", "Merek.dc.html", "Landing.dc.html", "Landing-phone.dc.html", "OG.dc.html", "Workspace.dc.html", "Workspace-phone.dc.html", "Composer.dc.html", "Ubah.dc.html", "Usulan.dc.html", "Mulai.dc.html", "Struktur.dc.html", "Keterangan.dc.html", "Kekerabatan.dc.html", "Zoom.dc.html", "Share-phone.dc.html", "Share-desktop.dc.html", "Gabung.dc.html", "Masuk.dc.html", "Pohon-saya.dc.html", "Profil.dc.html", "Paket.dc.html", "Anggota.dc.html", "Kesalahan.dc.html", "Blog.dc.html", "Staf.dc.html"],
 "notes":{
  "s-main-1":{"x": 0, "y": 3940, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "arah"},
  "s-main-2":{"x": 400, "y": 3940, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "arah"},
  "s-fondasi-1":{"x": 1520, "y": 4940, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "arah"},
  "s-fondasi-2":{"x": 1920, "y": 4940, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "arah"},
  "s-fondasi-3":{"x": 2320, "y": 4940, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "arah"},
  "s-gerak-1":{"x": 3040, "y": 3940, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "arah"},
  "s-gerak-2":{"x": 3440, "y": 3940, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "arah"},
  "s-gerak-3":{"x": 3840, "y": 3940, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "arah"},
  "s-merek-1":{"x": 4560, "y": 3040, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "arah"},
  "s-merek-2":{"x": 4960, "y": 3040, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "arah"},
  "t-arah-1":{"x": 0, "y": 0, "text": "Arah desain", "kind": "title1", "maxW": 6000, "page": "arah"},
  "s-landing-1":{"x": 0, "y": 7340, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "depan"},
  "s-landing-2":{"x": 400, "y": 7340, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "depan"},
  "s-landing-3":{"x": 800, "y": 7340, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "depan"},
  "s-landing-4":{"x": 0, "y": 7860, "w": 360, "text": "<sticky 4 of this board in BOARDS.md>", "page": "depan"},
  "s-landing-phone-1":{"x": 1520, "y": 5340, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "depan"},
  "s-landing-phone-2":{"x": 1920, "y": 5340, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "depan"},
  "s-og-1":{"x": 3432, "y": 4900, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "depan"},
  "s-og-2":{"x": 3832, "y": 4900, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "depan"},
  "t-depan-1":{"x": 0, "y": 0, "text": "Halaman depan", "kind": "title1", "maxW": 4760, "page": "depan"},
  "s-workspace-1":{"x": 0, "y": 1240, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "editor"},
  "s-workspace-2":{"x": 400, "y": 1240, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "editor"},
  "s-workspace-3":{"x": 800, "y": 1240, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "editor"},
  "s-workspace-4":{"x": 0, "y": 1760, "w": 360, "text": "<sticky 4 of this board in BOARDS.md>", "page": "editor"},
  "s-workspace-phone-1":{"x": 1520, "y": 1184, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "editor"},
  "s-workspace-phone-2":{"x": 1520, "y": 1704, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "editor"},
  "t-editor-1":{"x": 0, "y": 0, "text": "Ruang kerja", "kind": "title1", "maxW": 1910, "page": "editor"},
  "s-composer-1":{"x": 0, "y": 7740, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "editor"},
  "s-composer-2":{"x": 400, "y": 7740, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "editor"},
  "s-composer-3":{"x": 800, "y": 7740, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "editor"},
  "s-composer-4":{"x": 1200, "y": 7740, "w": 360, "text": "<sticky 4 of this board in BOARDS.md>", "page": "editor"},
  "s-ubah-1":{"x": 2180, "y": 6140, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "editor"},
  "s-ubah-2":{"x": 2580, "y": 6140, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "editor"},
  "s-ubah-3":{"x": 2980, "y": 6140, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "editor"},
  "s-usulan-1":{"x": 4660, "y": 6340, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "editor"},
  "s-usulan-2":{"x": 5060, "y": 6340, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "editor"},
  "s-usulan-3":{"x": 5460, "y": 6340, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "editor"},
  "s-mulai-1":{"x": 7840, "y": 7940, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "editor"},
  "s-mulai-2":{"x": 8240, "y": 7940, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "editor"},
  "s-mulai-3":{"x": 8640, "y": 7940, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "editor"},
  "t-editor-2":{"x": 0, "y": 2400, "text": "Menambah dan mengubah", "kind": "title1", "maxW": 11240, "page": "editor"},
  "s-struktur-1":{"x": 0, "y": 7940, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "struktur"},
  "s-struktur-2":{"x": 400, "y": 7940, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "struktur"},
  "s-struktur-3":{"x": 800, "y": 7940, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "struktur"},
  "s-keterangan-1":{"x": 3280, "y": 2440, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "struktur"},
  "s-keterangan-2":{"x": 3680, "y": 2440, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "struktur"},
  "s-kekerabatan-1":{"x": 5860, "y": 3240, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "struktur"},
  "s-kekerabatan-2":{"x": 6260, "y": 3240, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "struktur"},
  "s-kekerabatan-3":{"x": 6660, "y": 3240, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "struktur"},
  "s-zoom-1":{"x": 8540, "y": 3740, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "struktur"},
  "s-zoom-2":{"x": 8940, "y": 3740, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "struktur"},
  "t-struktur-1":{"x": 0, "y": 0, "text": "Struktur keluarga", "kind": "title1", "maxW": 11640, "page": "struktur"},
  "s-share-phone-1":{"x": 0, "y": 1400, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "bagikan"},
  "s-share-phone-2":{"x": 400, "y": 1400, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "bagikan"},
  "s-share-phone-3":{"x": 800, "y": 1400, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "bagikan"},
  "s-share-desktop-1":{"x": 4180, "y": 2740, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "bagikan"},
  "s-share-desktop-2":{"x": 4580, "y": 2740, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "bagikan"},
  "t-bagikan-1":{"x": 0, "y": 0, "text": "Tautan berbagi", "kind": "title1", "maxW": 7268, "page": "bagikan"},
  "s-gabung-1":{"x": 0, "y": 5720, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "bagikan"},
  "s-gabung-2":{"x": 400, "y": 5720, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "bagikan"},
  "s-masuk-1":{"x": 2350, "y": 5820, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "bagikan"},
  "s-masuk-2":{"x": 2750, "y": 5820, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "bagikan"},
  "s-masuk-3":{"x": 3150, "y": 5820, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "bagikan"},
  "t-bagikan-2":{"x": 0, "y": 3380, "text": "Gabung dan masuk", "kind": "title1", "maxW": 5438, "page": "bagikan"},
  "s-pohon-saya-1":{"x": 0, "y": 4140, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "lain"},
  "s-pohon-saya-2":{"x": 400, "y": 4140, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "lain"},
  "s-pohon-saya-3":{"x": 800, "y": 4140, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "lain"},
  "s-profil-1":{"x": 3180, "y": 4540, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "lain"},
  "s-profil-2":{"x": 3580, "y": 4540, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "lain"},
  "s-paket-1":{"x": 6360, "y": 5540, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "lain"},
  "s-paket-2":{"x": 6760, "y": 5540, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "lain"},
  "s-paket-3":{"x": 7160, "y": 5540, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "lain"},
  "t-lain-1":{"x": 0, "y": 0, "text": "Pohon, profil, paket", "kind": "title1", "maxW": 9460, "page": "lain"},
  "s-anggota-1":{"x": 0, "y": 9820, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "lain"},
  "s-anggota-2":{"x": 400, "y": 9820, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "lain"},
  "s-anggota-3":{"x": 800, "y": 9820, "w": 360, "text": "<sticky 3 of this board in BOARDS.md>", "page": "lain"},
  "s-kesalahan-1":{"x": 3180, "y": 10420, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "lain"},
  "s-kesalahan-2":{"x": 3580, "y": 10420, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "lain"},
  "s-blog-1":{"x": 6360, "y": 9620, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "lain"},
  "s-blog-2":{"x": 6760, "y": 9620, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "lain"},
  "s-staf-1":{"x": 10390, "y": 8120, "w": 360, "text": "<sticky 1 of this board in BOARDS.md>", "page": "lain"},
  "s-staf-2":{"x": 10790, "y": 8120, "w": 360, "text": "<sticky 2 of this board in BOARDS.md>", "page": "lain"},
  "t-lain-2":{"x": 0, "y": 6180, "text": "Anggota, kesalahan, blog, staf", "kind": "title1", "maxW": 13478, "page": "lain"}
 },
 "designSystems":[]}
```

---

## 12. Gaps in DECISIONS and the choices this plan made

Each item: where DECISIONS (or the inputs) was silent or in tension, and what the boards do. The lead may
overrule any of them; the boards named are the ones to change.

| # | Gap | Choice | Boards |
|---|---|---|---|
| G1 | `frontend/lib/catalog.json` does not exist (DECISIONS §11.29 and spec-landing F4 assume it) | All numbers come from `backend/billing/plans.py` as listed in §1.6; facts the catalog lacks are placeholders | Landing, Paket, Blog |
| G2 | One filled button per screen vs the top bar's filled "Tambah orang" plus a form's filled submit in the panel | While a panel form view (composer, edit, review) is open, "Tambah orang" renders outline | Workspace, Composer, Ubah, Usulan |
| G3 | The state slot holds one icon, but the view root can also have a pending edit (H. Bapak Rahman) | Priority `clock` > `locate-fixed` > `user-check` > `archive`; the screen-reader text keeps all states | Workspace, Struktur |
| G4 | Panel first line when the selected person is the centred person | "Pusat tampilan" + `locate-fixed` 16 | Workspace, Kekerabatan |
| G5 | The inventory says "composer dialog"; DECISIONS §11.1 keeps spec-editor §5.2 (composer inside the 400 px panel) | Desktop composer = panel view in the docked panel (canvas stays live); phone = full sheet | Workspace, Composer |
| G6 | DECISIONS §9.2 top bar items do not fit 1440 at the stated sizes with every item; phone top bar has no room for "Usulan" and icon-only is not allowed for it | Desktop: the search field shrinks first (min 240), then the kbd hint goes. Phone: "Usulan (2)" is in `⋯` and the notice row carries the count | Workspace, Workspace-phone |
| G7 | Kinship words: §10 #10 default limits the share sheet to today's engine terms; §11.15 fixes the v2 rule set; member panels and the landing are not covered | Boards show v2 words for blood relations everywhere (kakak, adik, seayah, keponakan); in-law and step words ("kakak ipar", "ibu tiri", "menantu", "mantan menantu", "cucu menantu") appear in member panels and the landing hero, tagged as engine work; the share sheet says "belum terhubung" for in-laws. "Mantan menantu" and "cucu menantu" are this plan's words and need the engine's confirmation | Landing, Workspace, Kekerabatan, Share |
| G8 | The share chip row ("Pohon · Daftar", "Saya yang mana?", "Keterangan") does not fit one line at 390 with 48 px controls | It wraps to two lines (BRIEF 31: toolbars wrap); one line from 760 | Share-phone |
| G9 | The landing hero on a phone cannot show the whole fixture at the Baca level, and the opening-frame rule would centre the selected person only | Phone hero at k 0.9 (names 14.4 px) centred between Citra and Dewi so the A5 path is in view; the tree is clipped by the card | Landing-phone |
| G10 | "Ke Anda" is both beside the zoom bar (§9 row 24) and in the share chip row (§9.1) | On the share page it lives only in the chip row; the workspace keeps it beside the zoom bar | Share-phone, Share-desktop |
| G11 | Blog OG: spec keeps the article cover; DECISIONS OG rules are flat deep with text | Text-only deep card (no cover); a cover would be cropped in the square | OG |
| G12 | DECISIONS §9.1 fixes the cover on phones only | Desktop cover: deep band 420 tall full width, then a centred 680 column on the page colour | Share-desktop |
| G13 | Login's desktop side panel: spec uses `--field` (deep) with an outline drawing; DECISIONS limits `--deep` and the motif to other places | Side panel `#E3E8DC`, text only, no motif | Masuk |
| G14 | Billing cycle label: spec-pages "hemat 2 bulan" vs the landing's computed "hemat 28%" | "Tahunan · hemat 28%" everywhere (one computed value) | Landing, Paket |
| G15 | spec-landing conflicts with DECISIONS: theme controls on an always-light page, scroll-triggered section motion, tiny box vignettes, the regional style switch, "pengelola" | Removed or replaced as listed at the top of §4; the structures section has 4 Baca-level vignettes ("Lima generasi" dropped) | Landing, Landing-phone |
| G16 | Hero tree audience is not stated (member or public) | Member view (birth years shown, the divorce mark visible), because it demonstrates the editor; the share boards show the public view | Landing |
| G17 | Removing a relationship: the inventory asks for a confirm; spec-editor §4.11 says no confirm, undo instead | ConfirmDialog with an outline danger button, plus the undo toast after | Ubah |
| G18 | Diff colours: spec-pages puts the old value on a danger tint; DECISIONS §3.4 keeps danger for errors | Old value struck through on `#E3E8DC`, new value on the success tint; both readable without colour | Usulan |
| G19 | Field validation vs outcomes: §9 row 3 (field error in danger) vs §3.4 (bad outcomes are info) | Field validation (email taken, password too short, required) = danger field style; outcomes (wrong password, wrong or expired code, rejected proposal, plan limit) = info | Masuk, Gabung, Composer, Usulan |
| G20 | The seed's tree is "Demo Family" with users `demo` and `editor`; DECISIONS examples use "Keluarga Besar Rahman", "Dibagikan oleh Dewi", "diusulkan oleh Budi" | Canvas tree "Keluarga Besar Rahman"; accounts Dewi (Pemilik), Budi (Kontributor), Citra (Pembaca), Gita (join request) with claims; the plan must seed these (tree name, first names, claims, Gita's join request) alongside A3's titles | all |
| G21 | Fixture facts the seed lacks | Added, fictional, used consistently: Nadia's birthplace, note and phone; the patungan; order id; Gilang (add demo); "Citra Rahman" (duplicate demo); the "1939 · Menurut cerita Bu Dewi" alternative; history rows; names Wulan, Rani, Laila, Harun, Raka in form demos; one worked blog article | Landing, Paket, Ubah, Composer, Gabung, Blog |
| G22 | The 8000 px board limit vs a 390 px landing page about 9000 px long | Landing-phone shows the page in two side-by-side parts | Landing-phone |
| G23 | spec-editor widens the panel to 480 for the edit view; DECISIONS docks 400 | 400 everywhere | Ubah |
| G24 | Blog share buttons are icon-only in spec-pages; DECISIONS §6.4 forbids icon-only there | One outline "Bagikan" with a menu in the byline; the end box has five worded buttons | Blog |
| G25 | Blog fallback cover uses the motif in spec-pages; DECISIONS §6.3 does not allow it there | Category name only on `#DCEDE1` | Blog |
| G26 | Desktop panel with nobody selected (spec: a 56 px tab "Pilih seseorang"; DECISIONS: docked 400) | The 400 panel shows "Pilih seseorang" + a person search | Mulai |
| G27 | Upgrade-sheet copy is not in DECISIONS | Today's Indonesian strings from `i18n-collab.ts` ("Telusuri keluarga lebih jauh", "Pohon Anda makin besar", "Nanti saja", "Patungan keluarga", "Lihat paket"), em dashes removed, "penonton" replaced | Composer, Mulai, Paket |
| G28 | The fold pill on a 12-person tree never appears by the auto rule | Budi + Gita's family is shown folded as the viewer's own saved fold | Workspace, Workspace-phone |
| G29 | Landing pricing: spec features the Keluarga card with a 2 px green border; DECISIONS keeps green for the action, selection and path | 1.5 px control border + neutral "Pilihan kami" tag; the filled "Pilih Keluarga" marks it | Landing |
| G30 | OG inventory has 4 cards; join and patungan links also get previews (spec-share §3.4) | Added "Undangan" and "Patungan" cards (6 total) | OG |
| G31 | Staff KPI values would be invented stats | All KPI values "[n]" | Staf |
| G32 | Main/Fondasi/Gerak/Merek carry rationale on the board, which BRIEF 64 reserves for replies | Kept, because the lead's inventory asks for these documentation boards; all other rationale is in sticky notes | arah page |
| G33 | Share tree with nobody selected: DECISIONS places the zoom bar 12 px above the sheet's peek, but there is no sheet yet | Zoom bar 16 px from the bottom until a person is selected | Share-phone |
| G34 | Pembaca adding people (§10 #23) and the panel's "Sarankan koreksi" | Default "no": Pembaca see only "Sarankan koreksi" (filled) and no add controls; tagged #23 | Composer, Usulan |
