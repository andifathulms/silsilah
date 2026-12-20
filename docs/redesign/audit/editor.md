# Silsilah (Jejak Silsilah) — Tree workspace & editing-flows audit

Auditor scope: the tree workspace (`/trees/[treeId]`) and every editing flow reachable from it, plus the
pieces of the person profile page (`/trees/[treeId]/person/[id]`) that the workspace hands off to.
Read-only static audit of the code at commit `06f6167` (branch `main`). Nothing was run; every claim below
comes from reading the code. Each finding is marked:

- **[C]** confirmed in code (deterministic from the source).
- **[L]** likely (depends on browser/runtime behaviour I could not execute, e.g. iOS zoom, clipping).

All paths are relative to `` unless absolute.
Frontend = `frontend/`, backend = `backend/`. Line numbers are 1-indexed.

---

## 0. Executive summary

The editing model underneath is strong and unusually well thought out for Indonesian families: one
`ChangeSet` bundle per user action, server-decided apply-vs-proposal, ghost proposals drawn on the canvas,
quick-name shorthand (`Alm.`, `L`/`P`), lookalike detection, merge with conflict resolution, kind plan-limit
sheets, kinship regional terms, remembrance days. Keep all of it.

What stops the editor from feeling "flawless" is the layer around that model:

1. **Every save throws the camera back to the start and leaves the panel stale.** `TreeView` re-frames on
   any data change (`frontend/components/tree-view/TreeView.tsx:549-553`); the person panel only refetches
   relatives when the selected id changes (`frontend/components/person-detail/PersonDetailPanel.tsx:146-152`),
   so a disconnected spouse or changed parents stay visible until you click someone else. There is no
   success toast or undo for adds and links.
2. **The add-relative form gets family structure wrong by default.** A new child is made a child of *every*
   spouse (`AddRelativeForm.tsx:70`); a sibling added to someone with no parents becomes an unconnected
   orphan (`AddRelativeForm.tsx:166-168`); "several names at once" numbers new children 1..n ahead of
   existing unnumbered siblings (`AddRelativeForm.tsx:206-207`); adoption can only be set by unlinking and
   relinking through "Hubungkan dua orang" (~17 clicks).
3. **Phones are second-class.** No pinch-zoom on the canvas (`touch-action: none`, single-pointer pan only),
   15px inputs (iOS auto-zoom), the panel's `⋯` menu is clipped inside the 176px sheet peek, the FAB creates
   an *unconnected* person, 24-32px touch targets throughout.
4. **Dialogs leak.** Modal steals focus from the intended field (`Modal.tsx:37-40`), Escape closes every
   stacked modal at once, outside-tap discards long forms, no focus trap.
5. **Language.** The app UI defaults to **English** for anyone who never pressed the language switch
   (`lib/i18n.tsx:1293`, `proxy.ts:7-9`), backend errors are English with a "Change 1:" prefix or raw JSON
   (`lib/api.ts:127-130`), and the Indonesian copy mixes "kamu" and "Anda".

Section 12 lists the 12 highest-leverage changes, each with files, behaviour and acceptance criteria.

---

## 1. Workspace anatomy (what exists today)

File: `frontend/app/trees/[treeId]/page.tsx` (1102 lines, one client component `TreePage` + `RenameForm`).

### 1.1 Layout constants
- `PANEL_W = 340` px, `PANEL_GAP = 12` px (`page.tsx:69-70`). Docked panel CSS `.ws-panel` is 340px wide,
  inset 12px top/right/bottom, radius 16px, `--shadow-lg`, enters with `panelIn` 0.22s (`globals.css:1431-1448`).
- `SHEET_PEEK = 176` px (`page.tsx:72`). Phone sheet `.ws-panel.sheet` height 176px, expanded 82%,
  radius 22px top, `transition: height 0.28s var(--ease-out)` (`globals.css:1456-1473`).
- Phone breakpoint `PHONE_QUERY = "(max-width: 760px)"` (`lib/useMediaQuery.ts:20`); `compact` =
  `(max-width: 820px)` (`page.tsx:96`). `useMediaQuery` returns `false` until mounted, so phones first
  render the desktop layout for one frame [C].
- Canvas: `.ws-canvas` dot grid 20px, `--canvas-dot` (`globals.css:1392-1398`). Node cards 64px tall
  (`.tree-node`, `globals.css:689-706`), `NODE_W/NODE_H` from `lib/tree-layout.ts`.
- The renderer is Silsilah's own (`TreeView.tsx:127-133` "no third-party charting"); `package.json` has no
  `family-chart`. CLAUDE.md's "family-chart as default" note is out of date.

### 1.2 Top bar (`TopBar wide`, `components/TopBar.tsx:47-111`)
Left: logo + "Silsilah" word (word hidden ≤1024px), `TreeSwitcher` (tree name as `<h1>` inside a menu
button, `TreeSwitcher.tsx:24`), `PlanMeter` chip (hidden ≤820px, `PlanMeter.tsx:28,32`).
Right (`page.tsx:547-624`), in order:
1. Search button `.ws-search` — label "Cari orang", `<kbd>⌘K</kbd>` (hidden ≤1024px; always "⌘K" even on Windows).
2. `OnThisDay` occasions dropdown.
3. "Usulan" button (only `canReview || pending.length > 0`), amber when pending, count badge.
4. `ShareButton` (editors) — one-tap whole-tree link, WhatsApp/copy/QR.
5. Split button "＋ Tambah orang" + ▾ ("Cara lain menambah" → "Tambah orang", "Hubungkan dua orang"),
   hidden ≤760px (`.hide-phone`).
6. `⋯` "Lainnya" menu: [compact] Hubungkan dua orang · Tempat · Cetak · Impor & ekspor (editors) ·
   Orang yang diarsipkan (editors, only when any) · Reuni · Paket & pembayaran (hint = plan name) ·
   [owner] Anggota · Ganti nama pohon · Hapus pohon (danger).
7. Account avatar menu (language + theme toggles live here on the workspace, `TopBar.tsx:93-96`).

### 1.3 Banners under the bar (`page.tsx:632-689`) — up to five stack, each a full-width `.cr-banner`
(amber tint, `globals.css:2173-2179`):
- Backup reviewing: "Admin belum membuka pohon ini selama {n} hari. Sebagai admin cadangan, Anda bisa meninjau usulan."
- Takeover: "Admin sudah tidak aktif selama {n} hari. Anda bisa meminta mengambil alih pohon ini." [Minta ambil alih] / "Permintaan ambil alih terkirim…" / "Masa pemberitahuan sudah lewat tanpa tanggapan dari admin." [Jadi admin]
- Join requests (owner): "**1 orang menunggu untuk bergabung**" [Tinjau]
- Pending for reviewer: "**{n} usulan menunggu persetujuan Anda** · terlama {when}" [Tinjau sekarang]
- Mine pending (non-reviewer): "{n} usulan Anda menunggu persetujuan admin" [Lihat]

On a phone three banners take ~120px of a ~600px canvas.

### 1.4 Canvas chrome (`TreeView.tsx`)
- Focus switch top-left (`.tree-focus`, `TreeView.tsx:1042-1068`): "Garis keturunan · Semua · Leluhur · Keturunan" (30px buttons).
- Lineage bar at top 58px (`.tree-line`, `TreeView.tsx:1070-1084`): "← Kembali ke {name}", "Garis keturunan {name}", "{n} belum terhubung · lihat semua".
- Controls bottom-right (`TreeView.tsx:1086-1143`): collapse/expand all, −, "{k}%", +, fit, keyboard help (hidden ≤820px). Buttons 32×32.
- Minimap bottom-left for >10 nodes and width >640 (`TreeView.tsx:579, 1145-1185`), 168×108.
- Selected card shows "＋ Orang tua · ＋ Pasangan · ＋ Anak" handles in one row 14px under the card
  (`AddHandles`, `TreeView.tsx:1194-1234`; `.tree-add` 24px tall, 32px on coarse pointers, `globals.css:2378-2401`).
  **No "＋ Saudara" handle.**
- Leluhur (pedigree) placeholders: dashed box "Ayah belum diisi" / "Ibu belum diisi" + pill "＋ Isi" (26px) (`TreeView.tsx:979-1003`).
- Folded families: gold pill "{n} anak ⌄" under the couple (26px) (`TreeView.tsx:1004-1022`).
- Ghost (pending) nodes: amber dashed card, sublabel "Menunggu persetujuan" (`globals.css:2182-2187`); pending-edit count badge top-right of a real card (`.tree-node-pending`).

### 1.5 Person panel (`components/person-detail/PersonDetailPanel.tsx`)
Head (`:198-286`): avatar 56px (44px in sheet), `fullName` (titles), nickname in quotes, life line
("Lahir 2 Nov 1965 · usia 61" / "1940 – 2015 · usia 75") + "Anak ke-2 dari 4 bersaudara", relation-to-me
chip ("Sepupu Anda · Mbak"), row: "Buka profil ›" link, crosshair "Pusatkan di sini", `⋯` "Tindakan lain".
`⋯` menu (editors only): Ubah detail · Ganti orang tua · Gabungkan duplikat… · [owner] Jadikan garis keturunan
utama / Lepaskan sebagai garis utama · Tandai telah wafat / Tandai masih hidup · — · Arsipkan orang (danger) ·
[owner] Hapus permanen (danger).
Suggestions box (gold, `:294-319`): "SARAN HUBUNGAN" with chips "Mungkin orang yang sama dengan **X** Gabungkan →"
and "Tambahkan **X** sebagai orang tua (menikah dengan orang tua)".
"KELUARGA INTI" (`:321-384`) with "Ubah" toggle (edit mode): four fixed rows Orang tua · Saudara · Pasangan · Anak.
Each row: person chips (avatar 22px + name + note: "tiri" for half siblings, "ke-1 · 1960–1995 · cerai" for spouses),
a dashed pill "＋ Tambah {kind}" / "＋ Tambah {kind} lagi", and "⇅ Urutkan" for children (≥2) / siblings.
In edit mode chips get ✎ (spouse only, "Ubah pernikahan") and ✕ ("Putuskan hubungan ini").
"Kakek-nenek · {n}" disclosure (`:386-400`). Photos strip (6 thumbs, "Lihat semua") (`:402-417`).
Then `ClaimStrip` ("Ini saya") below the panel (`page.tsx:530`).
There is **no visible primary action** in the panel even though the header comment says "identity, one primary
action" (`:96-101`); `.pd-actions` CSS exists but is unused (`globals.css:1610-1611`).

---

## 2. Inventory of every editing task (current flow)

Notation: **Entry** = where it starts; **Steps**; **Fields**; **Validation**; **Success**; **Failure**; **Undo**; **Issues**.
All structural writes go `ChangeSet` → `commit()` → `POST /api/trees/{id}/change-requests/`
(`lib/changes.ts:64-170`); `result.applied === false` means it became a proposal (HTTP 202) and the page shows
the toast "Usulan terkirim, menunggu persetujuan admin" with [Lihat] (`page.tsx:289-297`). After every commit
the page calls `reload()` which refetches 5 endpoints (`getTree`, `listPeople`, `listRelationships`,
`listPeople(archived)`, `listChangeRequests(pending)`) — the people list is downloaded twice (`page.tsx:136-160`).

### 2.1 Add the first person (empty tree)
- **Entry**: empty canvas onboarding (`page.tsx:693-711`), only when `loaded && people.length === 0`.
  Copy: Sprout icon, title "Mari tanam pohonmu", text "Cara termudah adalah mulai dari dirimu sendiri. Lalu
  tambahkan orang tuamu, dan berkembang dari sana.", primary "Mulai dengan beberapa pertanyaan", ghost
  "Mulai dari dirimu", numbered list "Tambahkan dirimu / Pilih dirimu, lalu + Orang tua / + Pasangan / Undang
  kerabat untuk membantu mengisi". Viewers see "Belum ada orang. Tambahkan seseorang untuk memulai pohon."
  (tells a viewer to do something they can't).
- **Path A — Guided start** (`components/onboarding/GuidedStart.tsx`), shown in a floating card bottom-right
  (`.guided-float`, fixed, width `min(420px, 100vw-32px)`, z-index 40, `globals.css:2415-2419`), `role="dialog"`
  (non-modal, no Escape, no close button).
  - Step 1 "Langkah 1 dari 4" — "Siapa nama Anda?": Nama * (required) + chips "Laki-laki / Perempuan"
    (no `aria-pressed`, `:123-129`); buttons "Saya isi sendiri" (ends) / "Lanjut". Saves immediately and the
    person appears behind.
  - Step 2 "Siapa orang tua Anda?": Ayah, Ibu (both optional) → creates both, links both, marries them
    (`:45-53`). "Lewati" / "Lanjut".
  - Step 3 "Siapa orang tua ayah Anda?" (Kakek, Nenek) — only if a father was given; Step 4 mother's side.
  - Done: "Tiga generasi, selesai" / "Pilih siapa saja untuk menambah saudara, anak, atau pasangan lewat tombol
    + di kartunya." / [Lihat pohon saya].
  - **Issues**: [C] the "me" person is **not claimed** as the user's profile ("Ini saya"), so `relToMe` chips and
    `tree.my_person` stay empty until the user finds the claim strip (`GuidedStart.tsx:63-68`). [C] Grandparents
    are created living (no "Sudah wafat" chip; model default `is_living=True`), so 1920s ancestors are treated as
    living by privacy redaction and drawn as living cards. [C] The done copy promises "+ saudara" on the card but
    the canvas handles are only Orang tua/Pasangan/Anak (`TreeView.tsx:1210`). [C] No plan-limit or
    approval-mode handling: for a proposing editor `res.refs` is empty, `me` stays null, and steps 2-4 silently
    do nothing (`GuidedStart.tsx:66-75`). [L] On phones the float overlaps the bottom sheet and FAB once the first
    person exists. Step counter says "dari 4" even when sides are skipped.
- **Path B — "Mulai dari dirimu"** opens the full `PersonForm` in a Modal "Tambah orang" / "Cukup nama saja —
  kamu bisa menghubungkannya kapan saja." (`page.tsx:791-809`). On success `focusPerson(id)` (centres it). No
  toast. Not claimed as "me" either.

### 2.2 Add parent(s)
- **Entry**: canvas handle "＋ Orang tua" on the selected card; panel row "＋ Tambah orang tua" (hidden when the
  person already has 2 parents, `PersonDetailPanel.tsx:352`); Leluhur placeholder "＋ Isi" (pre-selects the side);
  palette "Tambah orang tua ke {name}".
- Pre-check: `requestAdd` (`page.tsx:257-271`) opens the UpgradeSheet instead of the form when the plan's people or
  generation limit would be exceeded (`addBlockedBy`, `page.tsx:245-253`, uses `lib/generations.ts:52-56`).
- **Form** (`AddRelativeForm.tsx`, kind `parent`), Modal title "Tambah orang tua", subtitle (reused, wrong here)
  "Cukup nama saja — kamu bisa menghubungkannya kapan saja." (`page.tsx:1041-1045`). Intro "Menambahkan
  **orang tua** untuk **Ahmad**." Segmented "Orang baru / Orang yang ada".
  - Quick mode: two fields "Ayah" and "Ibu" side by side (stack ≤520px), each with a "Sudah wafat" chip
    (`aria-pressed`, but both chips are labelled identically — no "Ayah"/"Ibu" in the accessible name)
    (`:281-309`). A parent already recorded shows as a **disabled input** with their name (`:285-299`).
    Gender is implied (Ayah = male, Ibu = female). Both → married to each other; one new + one existing lone
    parent → married to the lone parent (`:200-201`).
  - Existing mode: one `<select>` "Pilih seseorang yang sudah ada di pohon" of everyone not already a parent
    (`:448-477`); submit "Hubungkan sebagai orang tua". Does **not** marry the lone parent (unlike quick mode).
- **Validation**: needs ≥1 name ("Tulis setidaknya satu nama."); server cycle check (`backend/people/models.py:250-280`).
- **Success**: modal closes, reload, the first new parent becomes selected (unless started from a placeholder).
  No toast.
- **Failure**: red `.error` box inside the form with the raw server message, e.g. "Change 2: Ahmad can't be a
  parent of Budi, because Budi is already Ahmad's parent or ancestor (this would create a cycle)."
  (`services.py:294-305` + `people/models.py:272-276`). English.
- **Undo**: none in UI (reviewers can "Kembalikan" from Usulan → Riwayat).
- **Issues**: [C] canvas "＋ Orang tua" is offered even when both parents exist; the form then shows two disabled
  inputs and a disabled submit — a dead end (`TreeView.tsx:1210`, `AddRelativeForm.tsx:285-307`). [C] With one
  parent of unknown gender, both inputs show and filling both creates 3 parents. [C] No adoptive-parent option.
  [C] Lookalike suggestions can propose the anchor's own descendant as a parent (cycle error on click).

### 2.3 Add spouse (first and second marriage)
- **Entry**: canvas "＋ Pasangan", panel "＋ Tambah pasangan" / "＋ Tambah pasangan lagi", palette.
- **Form** kind `spouse`: one "Nama *" input; chips read "Suami / Istri" and start on the opposite of the anchor's
  gender (`AddRelativeForm.tsx:51-53, 390-399`; the server also fills the other gender, `people/models.py:289-299`);
  "Sudah wafat" chip; "Tambah detail" switches to the full PersonForm; "Orang yang ada" links an existing person.
- **No marriage date, no status** in the add flow. To record them: panel "Keluarga inti" → "Ubah" (toggle) → ✎ on
  the spouse chip → MarriageForm (§2.8). The ✎ is only visible in that edit mode (`PersonDetailPanel.tsx:475-484`).
- **Second marriage**: just add another spouse. Order in the panel = `start_date` ascending, unknown dates last
  ("9999") (`PersonDetailPanel.tsx:181-186`), labelled "ke-1", "ke-2" (`panel.spouseNth`; English shows just "1",
  "2"). Nothing asks whether the first marriage ended (cerai / cerai mati) or is concurrent (poligami).
- **Success**: no toast; the new spouse becomes selected. **Undo**: none.
- **Issues**: [C] the next child added to this person defaults to being a child of **all** spouses (§2.4).
  [C] Remarrying the same person after divorce ("rujuk") cannot be represented (one spouse edge per pair).
  [C] The server's duplicate-link check is direction-sensitive for spouse edges, so "Hubungkan dua orang" with the
  two people swapped can create a duplicate spouse edge (`backend/proposals/services.py:381-384`).

### 2.4 Add children, including several names at once
- **Entry**: canvas "＋ Anak", panel "＋ Tambah anak", palette.
- **Form** kind `child` (`AddRelativeForm.tsx`):
  - "Juga anak dari" box with a checkbox per spouse (`:234-245`) — **all checked by default** (`:70`
    `setCoParentIds(new Set(r.spouses.map((s) => s.id)))`).
  - Names textarea "Nama", placeholder "Satu nama per baris untuk menambah beberapa sekaligus" (placeholder
    contrast 3.44:1), hint "Tips: tulis L atau P setelah nama untuk laki-laki/perempuan, dan Alm./Almh. di depan
    nama bila sudah wafat." The parser (`lib/quick-names.ts:19-47`) understands "Ahmad L", "Siti (P)",
    "Budi - laki-laki", "Alm. Ahmad", "Almh. Siti" (also sets female), "Ahmad †".
  - One name: chips "Laki-laki / Perempuan / Sudah wafat" (no `aria-pressed`, `:392-403`).
  - Two+ names: hint "{n} orang, ditambahkan sesuai urutan ini sebagai urutan lahir." and an ordered list with
    per-row chips "L", "P", "Wafat" (`aria-pressed`, `aria-label` "Ahmad: Laki-laki") (`:321-359`); submit
    "Tambah {n} orang". birth_order is assigned `start + i + 1` where `start = max(existing birth_order)`
    (`:204-219`).
  - Lookalikes (`:134-147, 371-385`): typing ≥3 chars that match an existing non-related name shows "Sudah ada
    di pohon: **Siti Aminah** (1940 – 2015) [Hubungkan orang ini]" (max 3, amber box).
- **Validation**: ≥1 name; server limits (people count for the whole bundle, generations).
- **Success**: closes, reload, selects the first new child. No toast. **Undo**: none.
- **Issues**:
  - [C] Co-parent default = every spouse → for a remarried or polygamous person the child is silently linked to
    both wives/husbands unless the user unticks one (`:70`).
  - [C] Birth-order numbering bug: when existing children have no `birth_order`, `start` is 0, the new ones get
    1..n and the layout/BirthOrderForm/panel splice numbered children ahead of unnumbered ones
    (`lib/tree-layout.ts:278-292`, `BirthOrderForm.tsx:11-19`, `lib/share-family.ts:40-41`) → newly added children
    appear as the **eldest**. Same for siblings (anchor has no number).
  - [C] Clicking "Hubungkan orang ini" on one lookalike submits only that link and closes the dialog; the other
    typed names are lost (`:227-232, 379`).
  - [C] Race: submit is enabled before `getRelatives` returns (`:65-75, 419`); a fast submit links the child to the
    anchor only (co-parents not loaded yet).
  - [C] Enter inserts a newline (textarea); there is no ⌘/Ctrl+Enter submit.
  - [C] No "anak angkat" (adopted) or "anak tiri" option.
  - [C] Pre-check uses `people.length >= max_people`, so adding 5 names at 48/50 passes the client check and
    fails as a whole on the server (402).
  - [L] In wide auto-folded trees the new child can land inside a folded family and be invisible after save.

### 2.5 Add sibling
- **Entry**: panel row "＋ Tambah saudara"; palette "Tambah saudara ke {name}". **Not on the canvas** (no handle).
- **Form** kind `sibling`: same multi-name textarea; info box "Akan berbagi orang tua: **Budi & Siti**." or,
  without parents, "{name} belum punya orang tua yang tercatat, jadi saudara ini tidak akan terhubung. Tambahkan
  orang tua ke {name} dulu." (`:247-259`).
- **Issues**: [C] with no parents the submit stays enabled and creates an **unconnected** person (`:166-168`);
  the warning is the only guard. [C] Always links to **all** of the anchor's parents — a half-sibling (seayah/seibu)
  can't be added here; the user must add a child to the shared parent and untick the other, or add then "Ganti
  orang tua". [C] Existing mode links the anchor's parents to someone who may already have parents (3-4 parents,
  no warning). [C] Copy "Akan berbagi orang tua:" is identical for one and two parents (`i18n.tsx:1091-1092`).

### 2.6 Edit a person (all fields)
- **Entry**: panel `⋯` → "Ubah detail" (Modal over the canvas, `page.tsx:824-839`); the profile page "Ubah detail"
  button (inline card, `person/[id]/page.tsx:354-404`; deep link `?edit=1`). Viewers on the profile page get
  "Sarankan koreksi" (suggestion) — **not available in the workspace panel**.
- **Form** (`components/person-form/PersonForm.tsx`), Modal title "Ubah detail", subtitle = name, submit
  "Simpan perubahan":
  - "Nama *" (required, `autoFocus`).
  - "Jenis kelamin": segmented "Laki-laki | Perempuan", tap again to clear (`GenderSwitch.tsx`, 40px).
  - "Masih hidup" switch (38×22 track).
  - "Tanggal lahir": precision chips "Pasti · Tahun saja · Sekitar · Sebelum · Setelah" (32px) then three selects
    "Tgl / Bulan / Tahun" (exact) or one "Tahun" select (`:345-454`). Year list = current year down to **1500**
    (527 options, `:335, 376`). Partial date → "Pilih tanggal, bulan dan tahunnya, atau pilih "Tahun saja" di atas."
    and submit disabled.
  - "Tanggal wafat" (same control) only when not living.
  - `<details>` "Nama, gelar, dan urutan lahir" (summary shows "anak ke-3 · Mbah Uti"): Nama panggilan
    ("mis. Mbah Uti, Pak De Karto"), Anak ke- (1-30), Gelar di depan nama ("H., Hj., Raden, dr."), Gelar di
    belakang nama ("S.Pd., M.Sc."), Marga / fam, Nama lain ("Ejaan lama, nama kecil… pisahkan dengan koma").
  - `<details>` "Tempat dan makam": Tempat lahir, Kampung asal ("Asal-usul keluarga"); living → Domisili ("Hanya
    kontributor dan orang itu sendiri yang bisa melihat."); deceased → Tempat wafat, Makam / TPU ("mis. TPU
    Ngagel"), Blok / baris / nomor ("Blok C-14"), Lokasi makam (lintang, bujur) ("-7.2891, 112.7589", hint "Tempel
    dari aplikasi peta: tekan lama titiknya, lalu salin koordinatnya.", error "Tulis sebagai lintang, bujur, mis.
    -7.2891, 112.7589").
  - `<details>` "Agama dan suku": Agama, Suku ("Jawa, Batak, Minang…"), hint "Opsional dan pribadi: hanya
    kontributor dan orang itu sendiri yang bisa melihat."
  - Catatan (textarea 4 rows).
  - Proposing: "Catatan untuk admin (opsional)", placeholder "Sumbernya? mis. Kartu Keluarga, cerita Nenek".
  - Sticky footer (`.pf-actions`, `globals.css:2744`): note "Perubahan tercatat di riwayat" (or the proposal hint),
    [Batal] [Simpan perubahan / Kirim usulan] with spinner.
- **Validation**: name required (native browser bubble, in the browser's language), partial dates, coordinate
  format. No death-before-birth, future-date or parent/child age sanity checks — server has none either
  (`backend/people/serializers.py`).
- **Success**: toast "Perubahan disimpan" (no undo). **Failure**: red box, raw server text; fallback "Failed to save"
  (English, `:124`).
- **Issues**: [C] switching precision to "Tahun saja" wipes day/month, and back to "Pasti" re-fills **1 Januari**
  (`:416-424`) → a silent fake-exact date. [C] The proposal hint "Perubahan Anda dikirim ke admin pohon untuk
  disetujui sebelum tampil untuk semua." is printed twice (`:307` and `:313`). [C] Unsaved edits are discarded on
  Escape or a tap outside the card (`Modal.tsx:31-34, 49`). [C] `autoFocus` on the name field is fine here (it is
  the first focusable). [L] 15px inputs trigger iOS Safari zoom on focus (`globals.css:324-336`).

### 2.7 Record a death
- **Quick path**: panel `⋯` → "Tandai telah wafat" (`page.tsx:320-339`): flips `is_living` only. Toast "{name}
  ditandai telah wafat" + [Urungkan]. No date, place or grave asked.
- **Full path**: `⋯` → Ubah detail → switch "Masih hidup" off → "Tanggal wafat" appears → "Tempat dan makam".
- **Issues**: [C] the reverse quick action "Tandai masih hidup" keeps any stored death date, so the card shows
  "1940 – 2015" while the panel says living (`page.tsx:324`, `lib/people.ts:49-55`). [C] No "Wafat" mini-flow
  (date + place + makam) even though the profile page then computes 7/40/100/1000 hari and Haul from an exact
  death date (`ProfileCards.tsx:41-72`) — the payoff exists, the entry is buried.

### 2.8 Record marriage and divorce dates
- **Entry**: panel "Keluarga inti" → "Ubah" → ✎ on a spouse chip ("Ubah pernikahan") (`PersonDetailPanel.tsx:475-484`).
  Also at link time through "Hubungkan dua orang" (type Pasangan: "Menikah", "Berakhir (cerai/wafat)").
- **Form** `MarriageForm.tsx`: Modal "Pernikahan", muted line "Siti & Ahmad"; "Tanggal menikah" (native
  `<input type="date">`); radio segmented "Masih menikah · Cerai · Pasangan wafat"; "Berakhir pada" (native date) when
  ended; [Batal] [Simpan / Kirim usulan].
- **Success**: toast "Perubahan disimpan". Panel chip shows "ke-1 · 1960–1995 · cerai" or "· cerai mati".
- **Issues**: [C] exact dates only (no "Tahun saja"/"Sekitar" — most old marriages are known by year), and a
  different date control from PersonForm. [C] No end ≥ start check. [C] "Pasangan wafat" is not cross-checked with
  either spouse's `is_living`. [C] "Hubungkan dua orang" stores an end date without `end_reason` (server ignores
  `end_reason` on create, `services.py:372-380`), and `ChangeSet.relink` (Undo of disconnect) drops `end_reason`
  (`lib/changes.ts:123-129`) → undoing a disconnect turns "cerai mati" into "cerai"/blank.

### 2.9 Mark a child adopted
- **Only path**: "Hubungkan dua orang" (`RelationshipForm.tsx`) with type "Orang tua → Anak" and unticking
  "Kandung (hapus centang untuk adopsi)". Since the child is usually already linked as biological, the user must first
  disconnect (panel "Ubah" → ✕ → "Selesai"), then link again — once per adoptive parent.
- `ChangeSet.updateRelationship` supports `is_biological` and the server allows it (`services.py:67`,
  `lib/changes.ts:131-146`), but **no UI calls it** (grep: only ChangeParentsForm and RelationshipForm touch
  `is_biological`).
- **Display**: dashed drop line on the canvas (`.link-parent.adopted`, `globals.css:2197`). Nothing in the panel, the
  profile, or the chips says "angkat".
- **Cost**: ~17 clicks and 6 unsearchable selects for two adoptive parents; the child is parentless in between and the
  camera re-frames four times.

### 2.10 Change parents
- **Entry**: `⋯` → "Ganti orang tua" (`ChangeParentsForm.tsx`). Copy: "Orang tua {name} saat ini {parents}." /
  "{name} belum punya orang tua di pohon."; one select "Anak dari" listing every couple in the tree ("A & B", A-Z) then
  "Hanya {name}" for **every person** in the tree (`:37-54`); hint "Anak dan pasangan {name} ikut pindah; tidak ada
  yang lain berubah."; submit "Pindahkan". Keeps the first current edge's `is_biological`.
- **Success**: toast "Orang tua diganti". **Undo**: none.
- **Issues**: [C] a 500-person tree yields a select of ~500 + couples, unsearchable. [C] It includes the child's own
  descendants and spouses (server then rejects with the English cycle message). [C] Can't choose two unmarried people
  as parents, can't set adoption. [C] Panel stays stale afterwards (§8 B2).

### 2.11 Birth order
- **Entry**: panel "⇅ Urutkan" in the Anak row (≥2 children) or Saudara row (≥1 sibling and known parents).
- **Form** `BirthOrderForm.tsx`: Modal "Urutan lahir", subtitle "Ahmad & Siti", intro "Geser anak-anak {name} sesuai
  urutan lahir, yang sulung paling atas. Pohon mengikuti urutan ini." Rows: grip handle (34×40, pointer drag,
  `touch-action: none`), number, avatar, name · year, ▲ ▼ (30px icon buttons). Children of every marriage are listed
  together. Save "Simpan urutan" enabled only when changed; writes `birth_order` 1..n for all.
- **Success**: toast "Urutan lahir disimpan". **Undo**: none.
- **Issues**: [C] the first focusable is the disabled ▲ of row 1, so `Modal` focus fails and keyboard focus stays
  behind the overlay (`BirthOrderForm.tsx:131` + `Modal.tsx:37-40`). [C] Drag handle is `aria-hidden` (arrows cover
  keyboard use — fine). [C] No twins (ranks are unique). [C] No reorder animation beyond `.lifted` scale 1.01.

### 2.12 Merge duplicates
- **Entry**: suggestion chip "Mungkin orang yang sama dengan **X** Gabungkan →" (same normalised name + a shared
  relative, `lib/duplicates.ts:30-41`), or `⋯` → "Gabungkan duplikat…".
- **Form** `MergeForm.tsx`: intro "Pakai ini kalau {name} tercatat dua kali di pohon. Tidak ada yang hilang: hubungan
  keluarga, foto dan cerita dari salinannya pindah ke satu data."; select "Orang yang sama dengan" (optgroups
  "Kemungkinan sama" / "Semua orang"); "Data mana yang dipertahankan?" two radio cards (photo/initials, "Anak
  {names}" / "Belum ada orang tua", "{n} hubungan keluarga", claimed account, tag "Dipertahankan"/"Diarsipkan";
  default keeps the claimed one, else the one with more links); "Datanya berbeda di sini. Pilih yang benar:" one row
  per conflicting field (+ photo choice); summary bullets "Diisi dari salinan: …", "Hubungan keluarga, foto dan cerita
  milik {name} ikut dipindahkan.", "Lalu {name} diarsipkan. Bisa dibatalkan dari riwayat perubahan."; warnings
  "Setelah digabung, {name} punya {n} orang tua (…)…", blocks "Kedua data terhubung ke akun yang berbeda…" and
  "Keduanya tercatat sebagai orang tua dan anak, jadi tidak mungkin orang yang sama."
- **Success**: focuses the kept person, toast "Digabungkan ke {name}" + [Urungkan] (reviewers only — revert API).
- **Issues**: [C] other-person select unsearchable. [C] Duplicate heuristic flags same-named siblings (a deceased
  infant's name reused — common) as duplicates. [C] Panel stale if the kept person was already selected.
  Overall this is the best-designed form in the app — keep its structure.

### 2.13 Archive, restore, delete forever
- **Archive**: `⋯` → "Arsipkan orang" (danger) → immediate, toast "{name} diarsipkan" + [Urungkan] (restores and
  reselects) (`page.tsx:376-389`). Also on the profile page `⋯`.
- **Restore**: top-bar `⋯` → "Orang yang diarsipkan" (item only appears when there are archived people,
  `page.tsx:604-608`) → Modal "Orang yang diarsipkan" / "Orang yang dihapus dari pohon. Pulihkan siapa pun untuk
  mengembalikannya." → rows with [trash icon: Hapus permanen] (owner) and [Pulihkan] (`page.tsx:954-982`). No toast on restore.
- **Delete forever** (owner): panel `⋯` → "Hapus permanen" or the trash icon in the archive list → confirm dialog
  "Hapus {name} secara permanen?" / "Hapus {name} secara permanen? Ini menghapus mereka dan semua hubungannya, dan
  tidak bisa dibatalkan." [Hapus permanen] (danger). Bypasses proposals (direct DELETE). No toast after.
- **Issues**: [C] in the archive modal the first focusable control is the destructive trash button (`page.tsx:964-976`).
  [C] For trusted editors archive silently becomes a proposal (destructive ops always need the owner,
  `services.py:147-148`, `proposals/models.py:98`) — the menu label gives no hint.

### 2.14 Disconnect a relationship
- **Entry**: panel "Ubah" (edit mode) → ✕ on a chip (24×24) (`PersonDetailPanel.tsx:485-494`); profile page
  "Ubah hubungan" → ✕ ("Ketuk ✕ untuk memutus hubungan.").
- Immediate; toast "{a} dan {b} tidak lagi terhubung" + [Urungkan] (relink) (`page.tsx:391-413`).
- **Issues**: [C] the panel's `relatives` are not refetched, so the ✕'d chip **stays visible** after success
  (`PersonDetailPanel.tsx:146-152`); tapping ✕ again sends the same unlink and the server answers
  `{"ops": ["Change 1: relationship not found."]}`, which the toast shows as raw JSON (`lib/api.ts:127-130`,
  `services.py:274`). [C] Undo loses `end_reason`.

### 2.15 Link existing people
- **"Hubungkan dua orang"** (`RelationshipForm.tsx`; split-button ▾, `⋯` on compact, palette "Hubungkan"): Modal
  "Hubungkan" / "Orang tua → anak, atau pasangan. Arah penting untuk orang tua-anak."; selects "Jenis hubungan"
  (Orang tua → Anak / Pasangan), "Orang tua"/"Orang 1", "Anak"/"Orang 2" (all people, A-Z), checkbox "Kandung (hapus
  centang untuk adopsi)" or dates "Menikah" / "Berakhir (cerai/wafat)"; submit "Tambah hubungan".
  [C] Labels are not associated with controls (`:79, 89, 103, 133, 141`). [C] No proposing note / "Kirim usulan"
  label. [C] **No success toast** when applied (`page.tsx:944-949`). [C] Errors "Pilih kedua orang.",
  "Seseorang tidak bisa berhubungan dengan dirinya sendiri.", server text otherwise; fallback "Failed to save".
- **Co-parent suggestion** "Tambahkan X sebagai orang tua (menikah dengan orang tua)" → one tap, immediate,
  no toast, no undo (`page.tsx:299-306`).
- **AddRelativeForm "Orang yang ada"** (§2.2-2.5) and lookalike "Hubungkan orang ini".

### 2.16 Claim "Ini saya"
- `ClaimStrip.tsx`, rendered **below** the panel (`page.tsx:530`; margin 0.75rem, `globals.css:1608`) and on the
  profile page. States: dashed "Ini saya" (UserCheck icon) (title "Hubungkan orang ini ke akun Anda supaya Anda bisa memperbarui
  data Anda sendiri."), "Klaim Anda menunggu admin" (Hourglass icon), "Ini Anda" (BadgeCheck icon) + [Lepaskan], "Akun: {name}" (BadgeCheck icon) + [Lepaskan] for
  reviewers.
- Tap → `POST …/claim/` → toast "Klaim terkirim. Admin akan memastikan ini memang Anda." or (owner) "Profil ini
  sekarang terhubung ke akun Anda". Unlink → immediate, toast "Profil dilepas dari akun".
- **Issues**: [C] offered on **deceased** people and ancestors (no `is_living` check, `ClaimStrip.tsx:81`). [C] Unlink
  has no confirmation and no undo. [C] On phones it is at the very bottom of the expanded sheet. [C] Guided start and
  "Mulai dari dirimu" never claim automatically.

### 2.17 Profile photo
- Only on the profile page: 34px camera button on the photo (`ProfilePhotoButton.tsx`, `person/[id]/page.tsx:266-268`,
  shown for owner, self, or editors with a write mode). Accepts `image/*` ≤5 MB ("Ukuran foto maksimal 5 MB."), toast
  "Foto tersimpan".
- **Issues**: [C] not available from the workspace panel (the panel avatar is static). [C] No crop/preview (dearguest
  uses `react-easy-crop`). [C] **No way to remove** a photo — `api.removeProfilePhoto` exists (`lib/api.ts:450-451`)
  but nothing calls it.

### 2.18 Proposals (Usulan)
Components: `ProposalsPanel.tsx` (Modal "Usulan" / "Perubahan yang menunggu admin, dan semua yang sudah
diterapkan di pohon ini."), `ProposalCard.tsx`, ghost panel (`page.tsx:472-483`).
- **Pending**: tab "Menunggu" (segmented, `role="tab"` but no tabpanel/arrow keys). Card: status "Menunggu
  persetujuan" (· "Saran koreksi" for viewer suggestions), title e.g. "Tambah anak Rina: Kirana" / "Ubah data
  Ahmad" / "Gabungkan X ke Y" / "{user} mengaku sebagai {name}", meta "Dari {user} (Kontributor) · 3 jam lalu ·
  2 perubahan"; op rows (kind label + fields old→new with strike/green, "Diubah admin sebelum disetujui. Usulan
  semula: …", conflict "Data ini sudah diubah orang lain setelah usulan dibuat. Periksa sebelum menyetujui.");
  author note "Catatan dari {name}"; thread.
- **Reviewer actions**: [Setujui] (toast "Disetujui: {title}"), [Ubah lalu setujui] → inline inputs → [Simpan &
  setujui], [Simpan sebagai versi lain] (update-only, fact fields; title "Jangan ubah data saat ini; simpan usulan ini
  di sampingnya dengan catatan sebagai sumber."), [chat icon: Tanya dulu], [Tolak] → "Kenapa ditolak? Pengusul akan melihat
  alasan ini." (required) → [Tolak usulan].
- **Author actions**: [Tarik usulan] (no confirm; toast "Usulan ditarik"), [chat icon: Tanya dulu], [Ingatkan admin via
  WhatsApp] (wa.me with "Halo, saya mengirim usulan di pohon keluarga "{tree}" di Silsilah: {title}. Mohon ditinjau ya.
  {link}").
- **History** tab "Riwayat": approved/auto ("Diterapkan")/rejected/withdrawn/stale/reverted/alternative; reviewers get
  [Kembalikan] with confirm "Kembalikan perubahan ini?" / "Orang yang ditambahkan akan diarsipkan, hubungan yang
  dibuat dihapus, dan data yang diubah kembali ke nilai lama, kecuali sudah diubah lagi oleh orang lain." → toast
  "Perubahan dikembalikan" or "Dikembalikan. Beberapa data sudah diubah lagi sejak itu, jadi dibiarkan."
- **Comments**: author and reviewer only (`canDiscuss`), input placeholder "Tulis pertanyaan atau balasan…" [Kirim].
- **Issues**: [C] dates are formatted with `toLocaleDateString` ignoring precision, so "Tahun saja 1965" reads
  "1 Jan 1965" (`ProposalCard.tsx:78-83`), and `new Date("1965-01-01")` is UTC (shows 31 Dec for users west of UTC).
  [C] Precision fields render as separate rows labelled "Tanggal lahir" twice (`i18n-collab.ts:707-708`). [C] Edit-
  approve uses native date inputs and a precision `<select>` (`:455-462, 490-493`). [C] The author sees "Tanya dulu"
  ("ask first") for their own proposal. [C] Authors cannot edit a pending proposal although the backend supports PATCH
  (`backend/proposals/views.py:88-92`, `services.replace_ops`) — only withdraw + resend. [C] No in-app signal when an
  author's proposal is approved/rejected (emails only go to owners, `backend/proposals/notify.py`). [C] When opened from
  "1 usulan perubahan untuk orang ini", the list is filtered by person with no visible chip and no way to clear it
  (`ProposalsPanel.tsx:64`). [C] Stale reasons and many errors are English ("A person in this proposal was deleted.").
  [C] Only reviewers can revert (`views.py:31-33`), so a direct editor (approval off) has no undo for their own adds.

### 2.19 Invitations, members, settings (`components/members/*`, Modal "Anggota" lg 640px)
Order inside one long modal: JoinRequests → LockedFeature (Gratis) → member rows → divider → Kode undangan →
divider → "Atau undang lewat email" → divider → "Pengaturan pohon" (approval, backup admin, kinship style).
- **Join requests** (`JoinRequests.tsx`): "Menunggu bergabung {n}", rows "{user} · mengaku sebagai {name}" / "tambahkan
  sebagai {name}, anak {parents}", meta "kode {code} · saat ini {role} · 2 hari lalu", warning "Profil itu sudah dimiliki
  orang lain…", role select + [Setujui] + [✕] decline (icon-only, **no confirm, no note** although the API takes one).
  Toasts "{name} sudah bergabung" / "{name} bergabung sebagai penonton (paket belum termasuk kontributor)" / "Permintaan
  {name} ditolak".
- **Members**: avatar initial, username, "email · bergabung lewat {code} · date", "Tepercaya" checkbox (editors, approval
  on), role select (Penonton/Kontributor, "Kontributor · berbayar" disabled on Gratis), [UserMinus] remove → confirm
  "Keluarkan {name} dari pohon?" / "Dia tidak bisa membuka pohon lagi. Semua yang sudah dia tambahkan tetap ada." Role and
  trusted changes save silently (no toast). Members are not linked to their person in the tree.
- **Kode undangan** (`InviteCodes.tsx`): "Kerabat mengetik kode di 'Punya kode undangan?', atau membuka tautannya."
  [＋ Buat kode] → form: role segmented (Penonton/Kontributor), hint per role, "Untuk siapa (opsional)" select (unclaimed
  people, unsearchable), "Catatan (opsional)" ("mis. untuk keluarga Pakde"), "Bisa dipakai" (1×/5×/20×/Tanpa batas),
  "Berlaku" (7/30/90 hari/Tanpa batas waktu), "Saya konfirmasi setiap orang sebelum bergabung". Defaults: viewer = unlimited
  uses, 30 days, no approval; editor = 1 use, 7 days, approval (`:17-20`). After create, a nested Modal shows the big code,
  QR (220px) and "Bacakan kodenya, atau minta kerabat memindai QR dengan kamera ponsel." Rows: code, label, meta "Penonton ·
  dipakai 2 dari 5 · sampai 12 Jan 2027 · perlu konfirmasi · untuk {name}", [Salin pesan WhatsApp] [⤢] [X icon: Batalkan kode]
  (confirm "Batalkan {code}?").
  [C] Only **copy** for WhatsApp (no wa.me deep link, unlike ShareButton). [C] Escape in the nested big-code modal closes
  both modals (two document listeners). [C] `revoke` has no try/catch (`:121`).
- **Email invite**: unlabeled email input (placeholder "relative@example.com"), role select labelled with the heading text,
  [Undang] (Send icon); toasts "Kode undangan {code} dikirim ke {email}" / "Email tidak terkirim. Bagikan kode {code} sendiri." /
  "{name} sudah punya akun dan langsung ditambahkan". English fallbacks "Failed to load members", "Invite failed"
  (`MembersPanel.tsx:45, 74`).
- **Settings**: "Perubahan kontributor perlu persetujuan saya" checkbox with hints ("Kontributor mengirim usulan. Anda
  menyetujui, mengubah, atau menolaknya sebelum tampil." / "Kontributor langsung mengubah pohon. Semua perubahan tetap
  tercatat dan bisa Anda kembalikan." / "Tambahan dan perubahan dari kontributor tepercaya langsung diterapkan. Menghapus
  orang atau hubungan tetap perlu Anda."), "Admin cadangan" select, "Panggilan keluarga" select (Umum/Jawa/Sunda/Batak
  Toba/Minangkabau/Bugis). Saved silently; the key `approval.saved` ("Tersimpan") exists but is unused.
- **Share links** (`ShareLinksPanel.tsx`, `⋯`/palette "Bagikan" for owner; "Atur tautan" from the share sheet): list with
  badges "cabang"/"seluruh pohon", root name "+ kakek-nenek" (mislabel: it includes all ancestors), [Salin tautan], [Cabut]
  (confirm). Create form: unlabeled scope select, "Orang akar (cabang = orang ini + keturunannya)" select, "Sertakan juga
  leluhur". English strings "Failed to load links", "Failed to create link", `window.prompt("Copy this link:")`.
  [C] Labels unassociated (`:133, 143`). [C] Revoke without try/catch (`:87`). [C] "Belum ada tautan berbagi aktif." shows
  while loading.

### 2.20 Tree-level edits
- Rename (`page.tsx:984-996, 1067-1102`): "Nama pohon" input, [Simpan]. [C] No try/catch → a failure leaves the
  dialog open with no message; no success toast.
- Delete tree: confirm "Hapus {name}?" / "Ini menghapus permanen {people} orang, {rels} hubungan, serta semua foto, cerita,
  dan riwayatnya — untuk semua orang di pohon ini. Tindakan ini tidak bisa dibatalkan." + type the tree name. Good.
- Pin main line (owner, panel `⋯`): toast "Pohon sekarang dibuka pada garis keturunan {name}".

---

## 3. How approval mode, viewer suggestions and plan limits surface

### 3.1 Roles and write modes
`tree.my_role` (owner/editor/viewer) and `tree.my_write_mode` (`direct` | `trusted` | `propose` | `null`, from
`backend/proposals/services.py:101-113` via `trees/serializers.py:273-277`). The workspace uses:
`canEdit = my_role === "owner" || my_role === "editor"` (`page.tsx:129`) and `proposing = my_write_mode === "propose"` (`:132`).

| Who | What they see in the workspace | What actually happens |
|---|---|---|
| Owner | Full UI, "Simpan" labels | Applied; revertable |
| Editor, approval off (`direct`) | Full UI | Applied; **cannot revert** own change (revert is reviewer-only) |
| Editor, trusted | Full UI, "Simpan" labels | Adds/edits applied; archive/unlink/merge silently become proposals (toast after) |
| Editor, approval on (`propose`) | Note field + "Kirim usulan" in PersonForm, AddRelativeForm, Merge, Order, ChangeParents, Marriage | Pending + ghosts; **RelationshipForm, toggle living, archive, unlink, restore, co-parent chip show no proposal affordance** |
| Editor on a lapsed/Gratis plan (`null`) | **Full edit UI** (`canEdit` true, `proposing` false) | Structural writes fail with 403 "Viewers can suggest corrections to a person's details." (English); field edits silently become suggestions (`services.py:140-144`) — [C] bug |
| Viewer | Panel without `⋯` or add rows; can claim "Ini saya" | "Sarankan koreksi" exists **only on the profile page** (`person/[id]/page.tsx:104, 362`) |
| Claimant editing own profile | Profile page only | Applied directly (`classify`, `services.py:135-138`) |

### 3.2 Proposal surfaces
Banner (owner "Tinjau sekarang", author "Lihat"), top-bar "Usulan" button with count, ghost nodes with "Menunggu
persetujuan", dashed amber links, edit-count badge on real cards, panel strip "1 usulan perubahan untuk orang ini
[Lihat]", ghost selected → panel shows the ProposalCard under "ORANG YANG DIUSULKAN". Toast after submit "Usulan
terkirim, menunggu persetujuan admin" [Lihat]. Field edits by the same author stack into one open proposal server-side
(`_merge_into_open_edit`, `services.py:539-562`) without telling the user.

### 3.3 Plan limits (402 `plan_limit`)
- Client pre-check before opening an add form (`page.tsx:245-271`, generations via `lib/generations.ts`).
- Canvas handles turn gold with a lock icon and "· batas Gratis" (`TreeView.tsx:1210-1231`, `.tree-add.locked`); Leluhur "Isi" pill
  locks too.
- Any 402 from the server dispatches `silsilah:plan-limit` (`lib/api.ts:89, 131-133`) → global `UpgradeSheet` Modal
  (`components/billing/UpgradeSheet.tsx`): titles "Telusuri keluarga lebih jauh" (generations), "Pohon Anda makin besar"
  (people), "Mengedit pohon bersama" (editors), "Simpan foto, dokumen, dan suara" (gallery), else "Ini bagian dari paket
  berbayar"; reason line with a lock icon, e.g. "Pohon gratis sampai {n} generasi. Tingkatkan paket untuk menelusuri sampai buyut dan
  seterusnya. Tidak ada data yang dihapus."; reassurance "Semua yang sudah ada di pohon tetap aman. Paket Keluarga berlaku
  untuk seluruh pohon, dan kerabat bisa ikut patungan."; buttons [Nanti saja] [Patungan keluarga] [Lihat paket].
- `PlanMeter` chip "45/50 orang · 3/4 generasi · Gratis" turns gold near (80%) / at the limit, links to billing; **hidden ≤820px**,
  so phone users only meet limits when blocked.
- Members: `LockedFeature` row "Kerabat bergabung gratis sebagai penonton dan bisa menyarankan koreksi. Agar mereka bisa ikut
  mengedit, tingkatkan paket pohon. [Lihat paket]"; role options "Kontributor · berbayar".
- [C] Gaps: "Tambah orang" (split button, FAB, palette) has **no pre-check** (`page.tsx:574, 578, 774, 442`); forms catch the
  402 themselves and show the English server sentence ("Gratis allows up to 50 people in a tree. Upgrade the tree's plan to add
  more — nobody's data is removed.") in their red box **while** the UpgradeSheet opens on top (double message, two stacked modals,
  Escape closes both).

---

## 4. Keyboard support and the command palette

### 4.1 Global
- `⌘K` / `Ctrl+K` toggles the palette from anywhere, even while a Modal is open (`page.tsx:177-179`); the palette is rendered
  inline (not portaled) with the same z-index as `.modal-overlay` (100), so it opens **behind** an open Modal [L].
- `/` opens the palette when not typing and no `dialog` state is set (`page.tsx:180-183`).
- Hint chip shows "⌘K" on every OS (`page.tsx:552`).

### 4.2 Canvas (`TreeView.tsx:747-808`)
Roving tabindex (one tab stop: active node or first, `:811-812`). Keys on a node: ↑ nearest parent, ↓ nearest child, ←/→
neighbour in the same row, Enter/Space select, Shift+Enter open profile; on the canvas: `+`/`=` zoom in, `-`/`_` zoom out, `0`
fit; Escape closes the shortcuts popover. Shortcut help popover (`:1128-1141`) lists these plus "⌘ K Cari orang", hidden ≤820px.
After a keyboard step the new node receives focus (`:646-652`). The "+" handles, placeholders and fold pills are tabbable buttons
after the node.
Missing: any key to add a relative (P/S/C/B), edit (E), mark deceased, archive (Delete), undo (⌘Z), centre on me, toggle the
panel, switch view mode, or open the proposals inbox. Nested buttons in cards (`.tree-node-toggle`, `.tree-node-family`) are
`tabIndex=-1` and unreachable by keyboard.

### 4.3 Command palette (`components/tree-view/CommandPalette.tsx`)
- Placeholder "Cari orang, atau ketik tindakan…", `<kbd>Esc</kbd>`; groups "ORANG" (max 8 hits) and "TINDAKAN"; empty
  "Tidak ada yang cocok untuk “{q}”."; ↑/↓ wrap, Enter run, Escape close; `role="combobox"` + `aria-activedescendant` +
  listbox (group headers are plain divs inside the listbox).
- People search (`:48-61`): lower-cased `name` only — prefix of full name (0), prefix of a word (1), substring (2). **Does not
  search nickname, other_names, marga or titles**, no spelling normalisation (Ahmad/Achmad/Akhmad, Soekarno/Sukarno,
  Djoko/Joko, Tjipto/Cipto — "Ejaan lama" is even suggested as an `other_names` use in PersonForm). Empty query shows no
  people (no recents, no "Saya").
- Actions (`page.tsx:439-466`): editors "Tambah orang", "Hubungkan" (≥2 people), with a selection "Tambah orang tua/saudara/
  pasangan/anak ke {name}"; everyone with people "Tempat & asal", "Cetak"; owner "Anggota", "Bagikan". Missing: Ubah detail,
  Tandai wafat, Arsipkan, Ganti orang tua, Gabungkan, Urutkan, Usulan, Orang yang diarsipkan, Impor & ekspor, Reuni, Paket,
  Ganti nama, Pusatkan pada saya, view modes, language/theme.
- Copy "Tambah anak ke Ahmad" uses "ke" ("to") while the form says "Menambahkan anak untuk Ahmad" ("untuk") — pick "untuk".
- No focus trap; focus is not returned to the trigger on close.

### 4.4 Dialogs and menus
- `Modal` (`components/Modal.tsx`): Escape closes (document listener), focus moved to the first `input, select, textarea,
  button:not(.modal-close)` (overrides component `autoFocus`, see §8 B4), focus restored on unmount, no Tab trap, page behind
  not `inert`, Enter submits forms.
- `ConfirmDialog` (`components/ui/Feedback.tsx:129-209`): `role="alertdialog"`, focus to Cancel (or the type-to-confirm input),
  Escape in capture phase closes only it; no focus return, no trap, body not `aria-describedby`.
- `Menu` (`components/ui/Menu.tsx`): good — arrows, Home/End, Escape returns focus, Tab closes, first item focused on open.
- `Tabs` (`components/ui/Tabs.tsx`): correct WAI-ARIA tabs (used on the profile page, not in ProposalsPanel).

---

## 5. Phone behaviour (≤760px)

- **Bottom sheet** (`components/ui/BottomSheet.tsx`, `globals.css:1456-1494`): two snap points, peek 176px and expanded 82%.
  Only the 22px-tall full-width handle is draggable; tap toggles; a drag of >40px up/down snaps; no velocity/fling; offset
  clamped ±240px; no scrim when expanded; no Escape; selecting a node never changes the snap. In peek the body is
  `overflow: hidden`, so the "Keluarga inti" rows and all "＋ Tambah" pills are below the fold — the user must expand first.
- **Peek content**: handle, avatar 44px, name 18px, life line, relation chip, "Buka profil ›", crosshair, `⋯`.
  [L] The `⋯` menu opens downward inside `.ws-panel.sheet { overflow: hidden }` with ~50px left before the sheet edge → the
  menu is clipped to about one item in peek (`PersonDetailPanel.tsx:229`, `Menu.tsx:105-111`, `globals.css:1466, 1490, 1631-1646`).
- **FAB** 52×52 (radius 16) at `bottom: 240px` right 16px, only when the sheet is not expanded (`page.tsx:770-780`). It opens
  "Tambah orang" — an **unconnected** person — rather than adding a relative to the selected person.
- **Top bar**: icons for search, occasions, proposals (if any), share, `⋯`, avatar; tree name truncated; no add button
  (split button hidden); PlanMeter hidden.
- **Canvas gestures** (`TreeView.tsx:654-702`, `globals.css:562-571`): one-finger pan only. `touch-action: none` disables native
  pinch and there is no multi-pointer handling, so **pinch-to-zoom does not work** and a second finger resets the drag origin
  (jumpy pan). Zoom is only via the 32px − / + buttons. Double-tap opens the full profile page (navigation away) [L].
- **Desktop trackpads**: every non-ctrl wheel event zooms by ×1.12 (`:666`), so a two-finger scroll zooms violently instead of
  panning; horizontal scroll is ignored.
- **Forms on phones**: centred card in a scrolling overlay with 8vh top padding (`globals.css:1689-1716`); `field-row` stacks
  ≤520px; PersonForm has a sticky footer, the other forms don't; inputs are 15px (`globals.css:324-336`) → [L] iOS Safari zooms
  the page on focus; Modal focuses after a passive effect, so [L] iOS doesn't open the keyboard and the user taps the field anyway;
  native selects for dates (year wheel from 2026 down to 1500); a tap on the overlay discards the form.
- **Toasts** sit bottom-centre (`bottom: 20px + safe-area`, z-index 200, `globals.css:1934-1960`) over the sheet's peek for 6s.
- **Touch targets** (CSS px): `.person-chip-x` 24 · `.tree-add` 24 (32 coarse) · `.tree-ghost-add` 26 · `.tree-fold` 26 · `.pd-edit`
  26 · `.chip-btn.sm` 28 · `.person-chip-main` 28 · `.toast-close` 28 · `button.sm` 30 · `.icon-btn.sm` 30 · `.chip-btn` 30 ·
  `.pd-add` 30 · `.tree-focus button` 30 · `.toast-action` 30 · `.tree-ctrl` 32 · `.chip-choice button` 32 · `.ws-actions` 36 ·
  `.menu-item` 36 · `button` 38 · `.seg-switch button` 40. All pass WCAG 2.5.8 (24px) but most miss the 44px comfort size an older
  audience on phones needs.

---

## 6. Loading, empty and error states

| Where | Loading | Empty | Error |
|---|---|---|---|
| Workspace first load | **None**: `TreeView` renders with `[]` and shows "Belum ada orang. Tambahkan seseorang untuk memulai pohon." until data arrives (`page.tsx:693` + `TreeView.tsx:836`); title "…" | Onboarding (§2.1) | Red banner with raw message (e.g. "Not found.", "Invalid token.") **plus** the empty onboarding underneath; no retry; an expired token is not redirected to login because `isAuthenticated()` only checks that a token string exists (`frontend/lib/auth.ts:19-21`, `page.tsx:155-168`) |
| Panel (no selection) | — | "Pilih seseorang di pohon untuk melihat detail dan kerabatnya." with a mouse-pointer icon (desktop metaphor on phones) | — |
| Panel relatives | 3 shimmer bars, `aria-label="Memuat kerabat…"` on a role-less div | Rows hidden; viewers "Belum ada hubungan — hubungkan orang ini dengan yang lain." | Silent (`catch(() => setRelatives(null))` → skeleton forever) |
| Initial selection | — | — | Selects the alphabetically first person (`ordering = ["name"]`, `backend/people/models.py:79`; `page.tsx:152-154`), not "me" or the main line |
| AddRelativeForm | Co-parent and sibling boxes appear late; submit enabled meanwhile (race) | "Tidak ada orang yang memenuhi syarat — semua sudah terhubung atau ini orangnya." | Red box raw text; fallback "Tidak bisa membuat hubungan itu." |
| Proposals | One 120px shimmer card | "Tidak ada yang menunggu. Usulan dari kontributor akan muncul di sini." (written for owners, shown to authors too) / "Belum ada perubahan yang tercatat." | Raw text |
| Members / codes / share links | None (lists pop in) | "Belum ada kode aktif." / "Belum ada tautan berbagi aktif." (shown during load) | English fallbacks |
| Network offline | — | — | Raw "Failed to fetch" / "Load failed"; a 502 HTML page makes `JSON.parse` throw "Unexpected token <" (`lib/api.ts:123-124`) |

After an edit: the dialog closes, then the old tree stays on screen while 5 requests run, then the canvas jumps (re-frame) and
the new card pops in with no transition; the panel may be stale (§8 B1-B2).

---

## 7. Accessibility

- **Dialog focus**: moved in [C], restored [C], **not trapped** [C], background not inert [C], wrong target when the first
  focusable isn't the intended field (AddRelativeForm → "Orang baru" tab; BirthOrderForm → disabled ▲ so focus stays behind)
  [C], close button `aria-label="Close"` in English (`Modal.tsx:64`) [C]. ConfirmDialog and palette don't return focus [C].
- **Labels**: unassociated `<label>`s in RelationshipForm (`:79, 89, 103, 133, 141`) and ShareLinksPanel (`:133, 143`); scope select
  unlabeled; members email input unlabeled, role select labelled "Atau undang lewat email" (`MembersPanel.tsx:286-298`); two identical
  "Sudah wafat" chips for Ayah/Ibu; PersonForm gender `span.label-like id` unused by GenderSwitch (has its own `aria-label` — OK).
- **State semantics**: missing `aria-pressed` on AddRelativeForm single chips (`:392-403`) and GuidedStart chips (`:125`); segmented
  "Orang baru / Orang yang ada" has no role/state (`:267-274`); ProposalsPanel tabs without tabpanels/arrow keys (`:68-75`);
  `.pd-skeleton` aria-label without role (`PersonDetailPanel.tsx:331`).
- **Tree cards**: `role="button"` + `aria-pressed` + label "name, sublabel" (`TreeView.tsx:1302-1311`) — good; but nested buttons
  inside a role=button (anti-pattern) and **"wafat" is never announced** when there is no death year (sublabel only has dates).
- **Colour/shape-only cues**: gender = avatar ring colour only (male `#3f7d68` 4.83:1, female `#b0664c` 4.33:1 on white);
  deceased = dashed border `#d4cec0` (1.57:1 on white) + `--surface-2` fill (≈1.13:1 vs white) + desaturated avatar — nearly
  invisible for low vision; "dashed" also means pending (amber), adopted (line), missing-parent placeholder and ghost couples
  (`globals.css:709, 2182-2197, 2392, 2397`) — one visual cue, four meanings; adoption has no text anywhere.
- **Contrast of graphics** (WCAG 1.4.11 needs 3:1 for meaning-bearing graphics): parent-child lines `#c4bca9` on `#f6f5f0` =
  **1.73:1** (dark theme `#45534a` on `#0f1411` = 2.29:1); couple lines `#c19a45` = 2.41:1; card border `#e6e2d8` on bg = 1.18:1.
  Text is fine: muted `#696459` on bg 5.39:1, pending `#9a5a00` on tint 4.98:1, white on `#16563d` 8.63:1; placeholder `#8f8a7e`
  3.44:1 (the multi-name instruction lives in a placeholder).
- **Toasts**: one `role="status" aria-live="polite"` region for all tones (errors should be `role="alert"`); auto-dismiss 6000ms
  even with an Undo action, no pause on hover/focus (WCAG 2.2.1) (`Feedback.tsx:54-63, 85`).
- **Language**: `<html lang>` comes from `proxy.ts` ("en" for every app page) and `setLocale` only updates it on an explicit switch
  (`lib/i18n.tsx:1311`), so Indonesian UI is read by screen readers with English rules.
- **Headings**: tree name is an `<h1>` inside a `<button>` (`TreeSwitcher.tsx:24`).
- **Good**: global focus ring (`--ring` 3px), `prefers-reduced-motion` kill switch (`globals.css:557-559`, also beats the inline
  transform transition via `!important`), Menu, Tabs, keyboard tree navigation, `aria-live` zoom %, `aria-busy` on the PersonForm save button.

---

## 8. Concrete bugs and rough edges (file:line)

Severity: **H** breaks data or the core loop, **M** visible friction/inconsistency, **L** polish.

### State & data
- **B1 [H][C] Camera re-frames after every save.** `TreeView.tsx:549-553` runs `frameApp()` whenever `people`/`relationships`
  change; `page.tsx:196-203` creates new arrays on every `reload()`. Result: big trees jump back to the founders at 65% (or fit-all)
  after each add/edit/toggle, with no animation; added relatives are not re-centred (only `addPerson` calls `focusPerson`).
- **B2 [H][C] Panel relatives go stale.** `PersonDetailPanel.tsx:146-152` fetches only on `[treeId, person.id]`. After
  disconnect, change parents, merge-into-self, birth order, co-parent link, or a pending→approved change on the selected person,
  the rows show old data; re-tapping ✕ produces a raw JSON error (`services.py:274`, `api.ts:127-130`).
- **B3 [H][C] Child defaults to all spouses.** `AddRelativeForm.tsx:70`.
- **B4 [H][C] Sibling with no parents creates an orphan.** `AddRelativeForm.tsx:166-168, 414-428`.
- **B5 [H][C] Multi-add birth order puts new children first.** `AddRelativeForm.tsx:206-207` vs `lib/tree-layout.ts:278-292`.
- **B6 [M][C] Lookalike link drops the other typed names.** `AddRelativeForm.tsx:227-232, 379`.
- **B7 [M][C] Submit before relatives load.** `AddRelativeForm.tsx:65-75, 419`.
- **B8 [M][C] Date precision toggle destroys data / fakes "1 Januari".** `PersonForm.tsx:416-424`.
- **B9 [M][C] Undo of disconnect drops `end_reason`.** `lib/changes.ts:123-129`; create ignores `end_reason` (`services.py:372-380`).
- **B10 [M][C] "Tandai masih hidup" keeps the death date.** `page.tsx:324` + `lib/people.ts:49-55`.
- **B11 [H][C] Lapsed/Gratis editors get a full editing UI that fails.** `page.tsx:129-132` ignore `my_write_mode === null`.
- **B12 [M][C] Duplicate spouse edges possible in reverse order.** `backend/proposals/services.py:381-384`.
- **B13 [M][C] Initial selection = alphabetical first person.** `page.tsx:152-154`; returning from a profile resets selection and camera (`person/[id]/page.tsx:365`).
- **B14 [M][C] Every edit refetches everything, people twice.** `page.tsx:138-144`.

### Dialogs, focus, keyboard
- **B15 [H][C] Modal steals focus from `autoFocus`.** `Modal.tsx:37-40` (passive effect runs after children's autoFocus). Affects the
  most common dialog (add relative) and BirthOrderForm.
- **B16 [M][C] Escape closes all stacked modals.** `Modal.tsx:31-34` (each Modal adds its own document listener): UpgradeSheet over a
  form, BigCode over Members.
- **B17 [M][C] Outside tap / Escape discards unsaved forms.** `Modal.tsx:49`.
- **B18 [M][C] No focus trap / inert.** `Modal.tsx`, `Feedback.tsx:160-207`, `CommandPalette.tsx:112-186`.
- **B19 [L][C] Palette can open behind a modal; "⌘K" shown on Windows.** `page.tsx:177-179, 552`.
- **B20 [L][C] Archived modal focuses "Hapus permanen" first.** `page.tsx:964-976`.

### Phone & input
- **B21 [H][C] No pinch zoom; second finger jumps the pan.** `TreeView.tsx:679-702`, `globals.css:568`.
- **B22 [M][C] Trackpad two-finger scroll zooms.** `TreeView.tsx:666`.
- **B23 [M][L] iOS zoom on focus (15px inputs).** `globals.css:324-336` (`--t-md` = 0.9375rem).
- **B24 [M][L] Panel `⋯` clipped in sheet peek.** `PersonDetailPanel.tsx:229`, `globals.css:1466, 1490`.
- **B25 [M][C] Phone FAB adds an unconnected person.** `page.tsx:770-780`.
- **B26 [M][C] No "＋ Saudara" canvas handle; "＋ Orang tua" offered when 2 parents exist.** `TreeView.tsx:1210`.
- **B27 [L][C] Enter in the names textarea never submits.** `AddRelativeForm.tsx:313-320`.

### Errors & copy
- **B28 [H][C] App defaults to English.** `lib/i18n.tsx:1293-1302`, `proxy.ts:7-9`, `components/landing/AuthLinks.tsx` (no locale handoff).
- **B29 [H][C] Raw/English errors.** `lib/api.ts:126-135` (`detail || JSON.stringify(data)`), backend messages in
  `services.py`, `people/models.py:272-276`, `entitlements.py:94-100, 123-129`; "Change N:" prefix (`services.py:305`).
- **B30 [M][C] Plan-limit double messaging.** Forms `setError(err.message)` on 402 while UpgradeSheet opens (`AddRelativeForm.tsx:180-183`,
  `PersonForm.tsx:123-125`, `MergeForm.tsx:184-187`, …).
- **B31 [M][C] Missing success toasts / undo for adds and links.** `page.tsx:299-306, 944-949, 1054-1059`.
- **B32 [L][C] Duplicate proposal hint in PersonForm.** `PersonForm.tsx:307, 313`.
- **B33 [L][C] Add-relative subtitle reuses "Cukup nama saja — kamu bisa menghubungkannya kapan saja."** `page.tsx:1043`.
- **B34 [L][C] Guided done copy promises "+ saudara".** `i18n-collab.ts:937`.
- **B35 [M][C] Mixed register "kamu"/"Anda".** e.g. `i18n.tsx:687` "Pohon keluarga kamu", `:944` "kamu bisa", vs `i18n-collab.ts:611`
  "persetujuan Anda", `:927` "Siapa nama Anda?", `i18n.tsx:1024-1025` "Ini Anda", "{label} Anda".
- **B36 [L][C] English fallbacks.** `PersonForm.tsx:124` "Failed to save", `RelationshipForm.tsx:67`, `MembersPanel.tsx:45, 74`,
  `ShareLinksPanel.tsx:40, 64, 75`, `page.tsx:156` "Failed to load tree", `Modal.tsx:64` "Close".
- **B37 [L][C] English "panel.spouseNth" is just "{n}"; English shorthand hint talks about L/P.** `i18n-collab.ts:400, 334`.

### Proposals & roles
- **B38 [M][C] Proposal dates ignore precision; UTC parse.** `ProposalCard.tsx:78-83`.
- **B39 [M][C] Authors can't edit pending proposals (backend ready).** `views.py:88-92`; no API wrapper in `lib/api.ts`.
- **B40 [M][C] No in-app decision notice for authors.** banners only for pending (`page.tsx:680-689`).
- **B41 [L][C] Hidden person filter in proposals.** `ProposalsPanel.tsx:64`.
- **B42 [M][C] Viewers can't suggest from the workspace.** `page.tsx:511` (`onEdit` only for `canEdit`).
- **B43 [M][C] "Ini saya" offered on deceased people; unlink unconfirmed.** `ClaimStrip.tsx:52-64, 81`.
- **B44 [L][C] Join decline: icon-only, no confirm, no note.** `JoinRequests.tsx:95-104`.
- **B45 [L][C] Revoke/rename without error handling.** `InviteCodes.tsx:121`, `ShareLinksPanel.tsx:87`, `page.tsx:989-993`.
- **B46 [L][C] No photo removal UI.** `lib/api.ts:450` unused.
- **B47 [L][C] Approval toggle has no confirmation of save.** `MembersPanel.tsx:108-118`; `approval.saved` unused.

---

## 9. Friction scorecard (8 most common tasks + 2 outliers)

Counts are deliberate pointer actions (click/tap, including opening a select and picking an option as 2) and fields filled,
desktop with approval off, no plan limit, current code. "Focus fix" = the extra click forced by B15.

| # | Task | Current clicks | Fields | Dialogs | Main friction | Target |
|---|---|---|---|---|---|---|
| 1 | Add one child | 5 (select card, ＋ Anak, focus fix, gender chip, Tambah anak) | 1 | 1 | Focus lands on "Orang baru"; Enter doesn't submit; co-parent pre-ticked for all spouses; no toast; camera jumps | 3 (＋ Anak, type "Citra P", Enter) + toast with Urungkan |
| 2 | Add 4 children at once | 4 with shorthand, 8 with chips | 1 | 1 | Birth order bug (B5); co-parent default; lookalike drops others | 3, correct order continuing after existing children |
| 3 | Add both parents | 4-6 (select, ＋ Orang tua, focus fix, [wafat ×2], submit) | 2 | 1 | Focus fix; identical wafat chips | 3 |
| 4 | Add spouse + marriage year | 9 (select, ＋ Pasangan, focus fix, submit, Ubah, ✎, date picker ~2, Simpan) | 2 | 2 | Marriage meta hidden behind edit mode; exact dates only | 4 in one sheet (name, "Menikah ± 1985", status) |
| 5 | Edit a birth date | 10 (select, ⋯, Ubah detail, day ×2, month ×2, year ×2 with long scroll, Simpan) | 3 | 1 | "Ubah detail" hidden in ⋯; 3 selects; year list from 2026 | 4 (Ubah, type "12-3-1965", Simpan) or inline edit in the panel |
| 6 | Record a death with date and grave | 12 (select, ⋯, Ubah detail, switch, day/month/year ×6, open "Tempat dan makam", type makam, Simpan) | 5 | 1 | Quick action records no date; data spread over sections | 5 via "Tandai wafat" mini-sheet (date, place, makam) |
| 7 | Invite a relative on WhatsApp (owner) | 7 + app switch (⋯, Anggota, scroll, Buat kode, Buat kode, Salin pesan WhatsApp, close) | 0-2 | 2 | Buried in the Members modal; copy-only; Esc closes both modals | 3 ("Undang" in top bar → role → "Kirim lewat WhatsApp" deep link) |
| 8 | Approve a pending proposal | 3 (Tinjau sekarang, Setujui, close) | 0 | 1 | Fine; ghost→real has no motion; precision mis-shown | 2 + node "settles" animation |
| 9 | Second marriage after divorce | ~14 (add spouse 4, edit first marriage: Ubah, ✎, Cerai, end date, Simpan, edit second date 4) | 4 | 3 | Nothing asks about the first marriage; next children default to both spouses | 6 in one composer ("Pernikahan dengan Siti: Cerai · 1990") |
| 10 | Mark an existing child adopted (2 parents) | ~17 (Ubah, ✕, ✕, Selesai, then ×2: ▾, Hubungkan dua orang, parent select 2, child select 2, untick Kandung, submit) | 6 selects | 2+ | Only path is unlink + relink; unsearchable selects; child temporarily parentless | 2 (child chip ✎ → "Anak angkat" toggle) |

Phone adds ~1 tap per task (expand sheet or dismiss keyboard) and the iOS zoom correction (B23).

---

## 10. Family-structure coverage (what the editor can express)

The landing page promises "Pernikahan kedua, Adopsi, Saudara tiri, Orang tua tak diketahui, Lima generasi atau lebih"
(`lib/landing-copy.ts:245`, also `:208, 217`). The editor today:

| Structure (common in Indonesian families) | Model | Can a family member enter it? | Current path | Display | Gap to close |
|---|---|---|---|---|---|
| Two-parent family | ✓ | Easy | ＋ Orang tua (both) | family bar | — |
| One known parent / unknown parent | ✓ | Easy | add one parent | "belum diisi" placeholders only in Leluhur | explicit "Ayah/Ibu tidak diketahui" marker; siblings need parents |
| Remarriage after death (cerai mati) | ✓ `end_reason` | Hard (2 dialogs, hidden ✎) | §2.3 + §2.8 | "ke-1 · cerai mati" | ask on 2nd spouse; child co-parent default |
| Remarriage after divorce | ✓ | Hard | same | "· cerai" | same |
| Concurrent marriages (poligami) | ✓ | Possible | same | ke-n order by date | "masih menikah" for both; co-parent choice per child |
| Remarry the same person (rujuk) | ✗ (one edge per pair) | No | — | — | marriage periods on one edge |
| Turun ranjang (deceased spouse's sibling) | ✓ | Possible | Orang yang ada | — | — |
| Adopted child (anak angkat) | ✓ `is_biological=false` | Very hard (~17 clicks) | §2.9 | dashed drop only | toggle on link; option in add form; badge text |
| Stepchild / step-parent (anak tiri, ibu tiri) | derivable | n/a | — | not listed in panel | derived "Anak tiri"/"Orang tua tiri" rows (landing already uses "ibu tiri") |
| Half-siblings (seayah / seibu) | derived | Indirect | add child to the shared parent, untick the other | chip note "tiri" | "Saudara: Kandung · Seayah · Seibu" in the sibling form; note "seayah"/"seibu" |
| Foster / ward (anak asuh) | ✗ | No | — | — | optional third link kind or a note |
| Twins (kembar) | ✗ | No (unique ranks) | — | — | allow equal birth order / "kembar" flag |
| Children outside marriage | ✓ | Possible | untick spouse | — | co-parent suggestion may wrongly propose the spouse |
| Cousin marriage / pedigree collapse | ✓ | Possible | Orang yang ada (long select) | layout handles once | searchable picker; kinship hint |
| Same name reused for a later sibling | ✓ | Possible | — | — | duplicate detector false positive |
| Large sibships (10+) | ✓ | Easy | multi-name | — | birth-order bug |
| Unknown gender (old ancestors) | ✓ | Easy | — | neutral ring | — |
| Titles, marga, nicknames, old spellings | ✓ | Easy | PersonForm | nickname on card | search ignores them |
| Grandparents known, parent unknown | ✓ | Awkward | must invent a parent person | — | "orang tua belum diketahui" placeholder person |

---

## 11. What is genuinely good and must be kept

Architecture and behaviour:
- `ChangeSet` → one bundle per action, server decides apply vs proposal (`lib/changes.ts`); the UI builds writes the same way for
  every role. Keep the single write path.
- Ghost proposals on the canvas with negative ids (`lib/proposals.ts:17-90`), pending-edit badges, "Ubah lalu setujui",
  "Simpan sebagai versi lain", conflict notes, revert with partial-skip reporting.
- Undo-instead-of-confirm for reversible actions (philosophy stated in `components/ui/Feedback.tsx:7-11`), confirm with typed name
  for tree deletion.
- Client-side plan pre-check with lock affordances where the limit is met, plus the kind UpgradeSheet ("never an error").
- Quick-name parser (`lib/quick-names.ts`), multi-name add with per-row L/P/Wafat, lookalike detection, spouse gender auto-opposite.
- Merge form structure and its safety rules (`MergeForm.tsx`).
- Birth-order editor with drag + arrows.
- Date precision model (`exact/year/about/before/after`) and its display ("± 1943", "sekitar 1943").
- Keyboard tree navigation with roving tabindex, `Menu` and `Tabs` a11y, focus ring, reduced-motion rule, dark theme tokens.
- Cultural depth: kinship styles (Jawa, Sunda, Batak Toba, Minangkabau, Bugis), "Sepupu Anda" chip, Haul and 7/40/100/1000 hari,
  grave directions, marga/gelar fields, "Kartu Keluarga" source prompt, invite codes with QR for reunions, backup admin.
- Evergreen + brass palette tokens (`globals.css:8-110`): `--accent-fill #16563d`, `--forest-600 #1d7150`, `--gold-500 #c19a45`,
  `--bg #f6f5f0`; Fraunces display + Inter body (`app/layout.tsx:9-20`).

Copy that works (keep verbatim or near):
- "Sumbernya? mis. Kartu Keluarga, cerita Nenek" — proposal note placeholder.
- "Tips: tulis L atau P setelah nama untuk laki-laki/perempuan, dan Alm./Almh. di depan nama bila sudah wafat."
- "{n} orang, ditambahkan sesuai urutan ini sebagai urutan lahir."
- "Sudah ada di pohon:" … "Hubungkan orang ini"
- "Mungkin orang yang sama dengan {X}" … "Gabungkan"
- "Pakai ini kalau {name} tercatat dua kali di pohon. Tidak ada yang hilang: hubungan keluarga, foto dan cerita dari salinannya
  pindah ke satu data."
- "Datanya berbeda di sini. Pilih yang benar:" · "Keduanya tercatat sebagai orang tua dan anak, jadi tidak mungkin orang yang sama."
- "Geser anak-anak {name} sesuai urutan lahir, yang sulung paling atas. Pohon mengikuti urutan ini."
- "Anak dan pasangan {name} ikut pindah; tidak ada yang lain berubah."
- "Ayah belum diisi" / "Ibu belum diisi" + "Isi"
- "Tambahkan {X} sebagai orang tua (menikah dengan orang tua)"
- "Data ini sudah diubah orang lain setelah usulan dibuat. Periksa sebelum menyetujui."
- "Kenapa ditolak? Pengusul akan melihat alasan ini."
- "Semua yang sudah ada di pohon tetap aman. Paket Keluarga berlaku untuk seluruh pohon, dan kerabat bisa ikut patungan." + "Nanti saja"
- "Pohon ini sudah mencapai batas {n} orang pada paket gratis. Tidak ada data yang dihapus — tingkatkan paket untuk terus menambah kerabat."
- "Bacakan kodenya, atau minta kerabat memindai QR dengan kamera ponsel."
- "Saya konfirmasi setiap orang sebelum bergabung"
- "Siapa nama Anda?" · "Siapa orang tua Anda?" · "Saya isi sendiri" · "Tiga generasi, selesai"
- Precision chips "Pasti · Tahun saja · Sekitar · Sebelum · Setelah"; "Pilih tanggal, bulan dan tahunnya, atau pilih "Tahun saja" di atas."
- "Tempel dari aplikasi peta: tekan lama titiknya, lalu salin koordinatnya."
- "mis. Mbah Uti, Pak De Karto" · "Ejaan lama, nama kecil… pisahkan dengan koma"
- "Opsional dan pribadi: hanya kontributor dan orang itu sendiri yang bisa melihat."
- "Perubahan tercatat di riwayat"
- "Usulan terkirim, menunggu persetujuan admin" [Lihat]
- "Anak ke-{n} dari {of} bersaudara" · "{label} Anda"

---

## 12. The 12 highest-leverage changes to make the editor flawless

Ordered by impact on the core loop (add → see it → trust it). Each lists files to touch and acceptance criteria a plan
writer can turn into tasks.

### 12.1 Stable camera and live data after every edit
- Frame only on first load, tree switch, rotation, or "Sesuaikan layar"; never on data change (`TreeView.tsx:549-553`). After a
  commit, keep the transform and call `ensureVisible(changedId)`; play a one-time "arrive" ring on the changed card.
- Optimistic insert: show the new person(s) as a soft placeholder at the computed slot as soon as the user submits; replace with real
  ids from `result.refs` (`lib/changes.ts:158-170`).
- Panel refetch on data change: add a `dataVersion` prop (bumped in `reload()`) to the relatives effect
  (`PersonDetailPanel.tsx:146-152`), or derive rows locally with `relativesOf` (`lib/share-family.ts:55-78`) and reconcile.
- Default selection: `tree.my_person` → `tree.main_root` → none (`page.tsx:152-154`); keep selection and camera in the URL
  (`?p=123`) so "Lihat di pohon" from a profile returns to the same spot.
- Cheaper reload: one request for people incl. archived (filter client-side) instead of two (`page.tsx:138-144`).
- **Accept**: in a 300-person tree, adding a grandchild keeps zoom/pan, the new card appears within 300ms of submit and the panel
  lists it without reselecting; disconnecting a spouse removes the chip immediately; no double-unlink error is possible.

### 12.2 Relative composer v2 — family structures by design
One component replacing `AddRelativeForm` (and powering GuidedStart and the phone FAB):
- **Anak**: "Dari pasangan" radio list (each spouse with years) + "Orang tua lain / belum diketahui"; default = the only spouse, or
  the marriage still active / most recent — never all (`AddRelativeForm.tsx:70`). "Hubungan": Kandung · Angkat (→ `is_biological=false`).
- **Saudara**: "Kandung · Seayah · Seibu"; when the anchor has no parents, offer "Buat orang tua yang belum diketahui" (creates an
  unnamed placeholder couple) instead of creating an orphan (`:166-168`).
- **Orang tua**: known parent shown as a chip, not a disabled input; "Kandung · Angkat"; when 2 parents exist the canvas handle reads
  "＋ Orang tua angkat" or hides (`TreeView.tsx:1210`).
- **Pasangan**: name, Suami/Istri auto, "Menikah" date with precision, status "Masih menikah · Cerai · Pasangan wafat"; adding a second
  spouse asks "Pernikahan dengan {first}: Masih menikah · Cerai · Cerai mati".
- Multi-name: keep textarea + shorthand + chips; ⌘/Ctrl+Enter submits; birth order continues after existing children (number them all
  if none are numbered; fix `:206-207`); lookalike "Hubungkan" links that one and keeps the remaining names as new people.
- Disable submit (show the option skeleton) until relatives load (`:65-75`).
- Add "＋ Saudara" to the canvas handles.
- GuidedStart uses the same composer: auto-claim "me", "Sudah wafat" for grandparents, optional "Saudara Anda?" step, honest done copy.
- Backend: accept `end_reason` on `create_relationship` (`services.py:372-380`), make the duplicate check direction-agnostic for spouses
  (`:381-384`).
- **Accept**: a remarried man's new child is linked only to the chosen wife; adding "Citra P" as a sibling to someone without parents
  never yields an unconnected card; adding 3 children after 2 unnumbered ones yields order 3-5.

### 12.3 One searchable PersonPicker everywhere
- Combobox with type-ahead over name, nickname, other_names, marga and titles, with old-spelling normalisation
  (oe→u, dj→j, tj→c, sj→sy, nj→ny, ch→kh) and disambiguators ("Ahmad · 1950– · anak Budi & Siti", "Anda").
- Replace every person `<select>`: `RelationshipForm.tsx:90-114`, `AddRelativeForm.tsx:461-466`, `ChangeParentsForm.tsx:89-94`
  (filter descendants client-side), `MergeForm.tsx:223-233`, `ShareLinksPanel.tsx:144-154`, `InviteCodes.tsx:166-174`,
  `MembersPanel.tsx:177-188`.
- Same matcher in the command palette (`CommandPalette.tsx:48-61`), with "Saya" and recent people on an empty query.
- **Accept**: "mbah uti", "achmad" and "soekarno" find the right people; no select in the editor has more than ~20 options.

### 12.4 Humane, Indonesian error layer
- Backend: add stable `code`s to validation errors (`cycle`, `duplicate_link`, `not_found`, `stale`, `self_link`, `claim_taken`,
  `viewer_structural`) next to the English text (`services.py`, `people/models.py:250-280`).
- Frontend `request()` (`lib/api.ts:126-135`): map codes/statuses to Indonesian copy, never `JSON.stringify`, strip "Change N:", handle
  non-JSON bodies, `401` → re-login with return URL, offline → "Tidak ada koneksi. Perubahan belum tersimpan." with retry.
- Forms ignore 402 (the UpgradeSheet speaks) — `AddRelativeForm.tsx:180-183`, `PersonForm.tsx:123-125`, `MergeForm.tsx:184-187`,
  `BirthOrderForm.tsx:99-102`, `ChangeParentsForm.tsx:74-77`, `MarriageForm.tsx:45-48`.
- Copy examples: cycle → "{a} tidak bisa menjadi orang tua {b}, karena {b} sudah tercatat sebagai leluhur {a}."; duplicate → "Mereka
  sudah terhubung seperti ini."; stale → "Data yang diubah usulan ini sudah tidak ada."
- **Accept**: no English or JSON ever reaches an Indonesian user from the workspace.

### 12.5 Indonesian-first language and one voice
- Default locale: stored choice → the landing language the user came from (pass `?lang=` or a cookie from `AuthLinks`) →
  `navigator.language`/Accept-Language → `id` (`lib/i18n.tsx:1291-1302`, `proxy.ts:7-9`). Set `<html lang>` on mount.
- One register: "Anda" for an audience that includes grandparents (or "kamu" everywhere — decide once); rewrite
  `i18n.tsx:687, 709, 944, 953-957, 990` ("kamu", "-mu") against `i18n-collab.ts:611-646, 927-930` ("Anda") etc.
- Fix strings: "Tambah {kind} untuk {name}" (`i18n.tsx:974`), add-relative subtitle (`page.tsx:1043`), half-sibling note "seayah"/"seibu"
  (keep "tiri" for step relations), "Pembaca" or "Hanya melihat" instead of "Penonton" (`i18n.tsx:701`) — test with users.
- **Accept**: a first visit from `/` → Daftar → tree shows Indonesian everywhere; screen readers announce Indonesian.

### 12.6 Phone-native canvas and forms
- Canvas gestures: track pointers; two fingers = pinch-zoom around the midpoint + pan; one finger = pan; trackpad wheel without ctrl =
  pan, with ctrl/⌘ or pinch = zoom (`TreeView.tsx:654-702`).
- Inputs ≥16px on phones (`globals.css:324-336`).
- Dialogs become bottom sheets on phones (full width, rounded top, sticky actions above the keyboard via `visualViewport`), no
  outside-tap dismiss when dirty.
- Sheet: three snaps (peek ~120px showing name + "＋ Tambah kerabat" + "Ubah", half 50%, full 90%), drag from the whole header, velocity
  fling, scrim at full, Escape/back collapses (`components/ui/BottomSheet.tsx`). Menus inside the sheet open as an action sheet or
  portal (`Menu.tsx`) so nothing clips (B24).
- FAB becomes contextual: "＋ Kerabat {name}" opening the composer for the selected person (`page.tsx:770-780`).
- Touch targets ≥44px for all editor controls (chip ✕, add pills, handles, toasts); toasts sit above the sheet.
- Show plan usage on phones (in the `⋯` sheet or the panel footer).
- **Accept**: on a 360×780 Android and an iPhone SE, every task in §9 can be finished one-handed without page zoom.

### 12.7 A real dialog system
- Prefer native `<dialog>` + `showModal()` (top layer, inert background, Escape) or implement: focus trap, `inert` siblings, a dialog stack
  so Escape closes only the top one (`Modal.tsx:29-45`), focus the element marked `data-autofocus` (or the component's autoFocus) instead of
  "first input/button" (`:37-40`), focus return everywhere (ConfirmDialog, palette), localized close label (`:64`).
- Unsaved-changes guard: dirty forms ask "Buang perubahan?" on Escape/outside tap.
- Portal the command palette and make ⌘K inert while another dialog is open.
- **Accept**: opening "Tambah anak" puts the caret in the names field; Escape on the upgrade sheet returns to the form intact; Tab never
  leaves an open dialog.

### 12.8 Undo and feedback parity
- Every applied change gets the same toast: "{Ringkasan} · Urungkan" — "Citra ditambahkan sebagai anak Ahmad", "Ahmad & Siti dihubungkan",
  "Urutan lahir disimpan", etc. (`page.tsx:299-306, 944-949, 1054-1059`).
- Backend: let the author revert their own auto-applied request for 15 minutes (`backend/proposals/views.py:31-33`, `services.revert`); then
  Undo is one generic call (`api.revertChangeRequest`) for any action.
- Toasts: 8-10s when they carry an action, pause on hover/focus, errors `role="alert"` (`Feedback.tsx:54-63, 85`).
- `relink` carries `end_reason` (`lib/changes.ts:123-129`); toggle living back clears the death date (or asks) (`page.tsx:320-339`).
- **Accept**: any edit made in the last 15 minutes can be undone from its toast or from "Riwayat" by its author.

### 12.9 The panel becomes the editing hub
- Visible primary "Ubah" button (and "Sarankan koreksi" for viewers, "Ubah data saya" for the claimant) in the head
  (`PersonDetailPanel.tsx:216-278`, reuse `.pd-actions`).
- Inline quick facts (Lahir · Wafat · Tempat) editable in place; avatar tap → upload / replace / remove photo (`ProfilePhotoButton`,
  `api.removeProfilePhoto`).
- Relationship chips always expose their meta and actions to editors without a global "Ubah" mode: spouse chip ✎ opens the marriage sheet,
  child/parent chip ✎ opens a link sheet (Kandung/Angkat, putuskan). Show "angkat", "seayah/seibu", "cerai mati" as text on chips.
- "Tandai wafat" opens a mini-sheet (tanggal wafat with precision, tempat wafat, makam) and links to the Haul/peringatan card.
- Hide "Ini saya" on deceased people; confirm "Lepaskan" (`ClaimStrip.tsx:52-64, 81`).
- Consolidate the five banners into one "Perlu perhatian" inbox chip in the top bar (`page.tsx:632-689`).
- **Accept**: tasks 4, 5, 6, 10 of §9 are reachable without opening `⋯` and each takes ≤5 actions.

### 12.10 Dates the way families remember them, plus sanity checks
- One date control used everywhere (PersonForm, MarriageForm, proposal edit `ProposalCard.tsx:490-493`, RelationshipForm): a text field that
  accepts "12-3-1965", "12/03/1965", "1965", "± 1943", "sekitar 1943", "sebelum 1945" with a live preview ("12 Maret 1965 · Pasti"), plus the
  precision chips; a year picker that opens near the parents' era instead of 2026→1500 (`PersonForm.tsx:335, 376`).
- Precision changes never discard day/month (`PersonForm.tsx:416-424`).
- Soft warnings (never blocking): wafat before lahir, future dates, child born before a parent turned 12 or after a mother turned 55,
  marriage before 12, death before a child's birth by >1 year. Server-side the same checks as warnings (`backend/people/serializers.py`).
- Proposals show dates with their precision (`ProposalCard.tsx:70-85`) and merge precision into the date row.
- **Accept**: entering "± 1943" takes one field; switching precision back and forth leaves the original date intact.

### 12.11 Proposals and roles, completed
- Lapsed/Gratis editors (`my_write_mode === null`) get the viewer's suggestion UI with an explanation and the editors upsell
  (`page.tsx:129-132`).
- Proposal affordances on every structural action for proposing editors (RelationshipForm, toggles, archive, restore) and a heads-up for
  trusted editors on destructive actions.
- Authors can edit pending proposals (wire `PATCH /change-requests/{id}/`, `views.py:88-92`); in-app notice "Usulan Anda disetujui" /
  "ditolak: {alasan}" with a badge until seen; "Balas" label for authors; visible person-filter chip; use `Tabs` (`ProposalsPanel.tsx:68-75`).
- Approve animation: the ghost card's dashed amber border settles into a solid card in place (no camera jump).
- Join requests: confirm decline with an optional note (`JoinRequests.tsx:95-104`); invite codes get "Kirim lewat WhatsApp" (wa.me) next to
  copy (`InviteCodes.tsx:277-289`); an "Undang" entry in the top bar for owners.
- **Accept**: no role ever sees an action that the server will refuse.

### 12.12 Motion and state language ("gerak tenang", shared with the sibling projects)
- Adopt the motion tokens already written for nusantara-academy (`~/Documents/Project/nusantara-academy/DESIGN.md` §5):
  `--dur-press 120ms`, `--dur-state 200ms`, `--dur-move 320ms`, `--dur-exit 200ms`, `--dur-reveal 600ms`, `--ease cubic-bezier(0.2,0,0,1)`,
  enter `cubic-bezier(0.05,0.7,0.1,1)`, exit `cubic-bezier(0.3,0,0.8,0.15)`; CSS first, transform/opacity only, once, reduced motion = final
  state. Today Silsilah has `--ease cubic-bezier(0.4,0,0.2,1)` and `--ease-out cubic-bezier(0.16,1,0.3,1)` (`globals.css:108-109`) and an inline
  450ms camera transition (`TreeView.tsx:846`).
- Tree edits: switch node slots from `left/top` (`TreeView.tsx:935-940`) to `transform: translate()` so a FLIP transition can slide siblings
  apart when a child is inserted (320ms), new cards fade+scale from 0.96 (200ms), new links draw once (`pathLength=1`, reuse the share
  page's `linkDraw`, `globals.css:2588-2600`), removed cards fade out (200ms), the camera glides 320ms ease-out, the "arrive" ring plays once.
- Panel and sheets: content cross-fades on selection change (no slide), sheet snaps with a ≤2.4% settle, dialogs rise 8px (exists:
  `dialogIn`), toasts slide 10px (exists).
- Distinct visual encodings: deceased = solid border + small "Alm."/"Almh." or † text in the sublabel + muted fill with ≥3:1 edge; pending =
  amber dashed + "Menunggu persetujuan"; adopted = dashed line + "angkat" label on the drop and chip; missing parent = dotted outline with
  "belum diisi". Raise tree line contrast to ≥3:1 (parent lines `#c4bca9` is 1.73:1 today).
- **Accept**: with motion on, every structural change is visually traceable (what moved, what's new); with reduced motion, the final layout
  appears instantly; no two states share the same visual cue.

---

## 13. Appendix

### 13.1 Key file index (editor)
- Workspace page: `frontend/app/trees/[treeId]/page.tsx`
- Canvas: `frontend/components/tree-view/TreeView.tsx`, layout `frontend/lib/tree-layout.ts`, lines/folds `frontend/lib/lineage.ts`
- Panel: `frontend/components/person-detail/PersonDetailPanel.tsx`, `ProfileCards.tsx`, `ProfilePhotoButton.tsx`
- Forms: `frontend/components/person-form/PersonForm.tsx`, `GenderSwitch.tsx`; `frontend/components/relationship-form/{AddRelativeForm,
  RelationshipForm, MarriageForm, ChangeParentsForm, BirthOrderForm, MergeForm}.tsx`; onboarding `frontend/components/onboarding/GuidedStart.tsx`
- Proposals: `frontend/components/proposals/{ProposalsPanel, ProposalCard, ClaimStrip}.tsx`, `frontend/lib/proposals.ts`
- Members: `frontend/components/members/{MembersPanel, InviteCodes, JoinRequests}.tsx`; share `frontend/components/share/{ShareButton,
  ShareLinksPanel}.tsx`; billing `frontend/components/billing/{UpgradeSheet, PlanMeter, LockedFeature}.tsx`
- Shell/UI: `frontend/components/{TopBar, Modal}.tsx`, `frontend/components/ui/{BottomSheet, Menu, Tabs, Feedback}.tsx`,
  `frontend/components/tree-view/{CommandPalette, TreeSwitcher}.tsx`
- Logic: `frontend/lib/{changes, api, quick-names, duplicates, generations, people, share-family, i18n, i18n-collab, useMediaQuery}.ts(x)`
- Styles: `frontend/app/globals.css` (single 2844-line stylesheet; tokens at 8-174)
- Backend write path: `backend/proposals/services.py` (classify 116-149, apply_ops 312-432, revert 705+), `backend/proposals/views.py`,
  cycle check `backend/people/models.py:250-280`, limits `backend/billing/entitlements.py`

### 13.2 Constraints a redesign must respect
- Every structural write goes through `POST /change-requests/` and only `proposals.services.apply_ops` writes (CLAUDE.md). The composer and
  inline edits must still build a `ChangeSet`.
- New Person fields must be added to `PERSON_FIELDS` in `frontend/lib/changes.ts:15-40` and `backend/proposals/services.py:35-64`, and to the
  changelog `TRACKED_FIELDS`.
- Gender is `male`, `female` or empty only (`backend/people/genders.py`); no third option in UI.
- Plan limits are enforced server-side; the UI only displays them (`billing.entitlements`); never gate privacy, inviting viewers or GEDCOM export.
- Privacy redaction is server-side (`_private_redacted`); don't rely on hiding fields in the UI.
- Next.js 16.4.6 / React 19.3.1, no animation or UI library installed (only `lucide-react`, `qrcode`); `frontend/AGENTS.md` says this Next
  version differs from training data — read `frontend/node_modules/next/dist/docs/` before using new APIs.

### 13.3 Current motion inventory
`menuIn` 140ms, `dialogIn` 160-200ms, `fadeIn` 160ms, `panelIn` 220ms, `sheetIn` 240ms + height 280ms, `toastIn` 220ms, button press scale 0.98
over 80ms, camera transform 450ms `cubic-bezier(0.16,1,0.3,1)` (programmatic moves only; wheel/drag are instant), hover dimming 150-180ms, share
page one-time reveal (`genIn` 420ms, `linkDraw` 400ms), skeleton shimmer 1.4s. Nothing animates when the tree's layout changes.
