# Silsilah: capture and critique of the signed-in app (dashboard, tree workspace, every editing surface), as it is today

Stage: "capture-app" (read and report only). Date: 13 Dec 2026, WITA afternoon.
Repo: `the repo` (below `$REPO`; frontend = `frontend`). Commit `06f6167` (main).
Scratch: `(the design session's scratch folder, not in the repo)` (below `$S`).
Screenshots: `$(round-1 screenshot, not in the repo)` (253 PNG). Capture scripts: `$S/capture-app/` (`h.py` harness + `c01`–`c23` scripts). Raw measurements (computed styles, DOM text, running animations per frame): `$S/capture-app/log/*.json`.

Every claim in this report comes from a screenshot I looked at, a computed style or DOM read in a real Chromium, or a line of code I opened to explain what I saw. Code references are `file:line` relative to `$REPO`. Where a finding repeats something the static audits already found (`$docs/redesign/audit/editor.md`, `tree.md`, `system.md`, `pages.md`), I say so and add the runtime evidence; new findings are marked **NEW**.

---------------------------------------------------------------------------

## 0. Method (so later agents can reproduce or extend)

- Browser: Python Playwright 1.44 (sync API) driving the cached Chromium headless shell 160.0.8195.19 (`~/Library/Caches/ms-playwright/chromium_headless_shell-1259/...`). Locale `id-ID`, `Accept-Language: id-ID,id;q=0.9`, timezone Asia/Jakarta.
- Viewports: desktop 1440×900, phone 390×844 (`is_mobile`, `has_touch`, Android Chrome UA). Device scale factor 1 for every capture. Detail crops were enlarged afterwards with PIL (`*-2x.png`).
- Sign-in exactly as briefed: `POST http://localhost:8100/api/auth/login/` → token → open `http://localhost:3100/login` once → `localStorage.silsilah_token = token`, `silsilah_locale = "id"`, `silsilah_theme = light|dark` → navigate. The Next dev badge is hidden with `nextjs-portal{display:none!important}`. Each shot waits for network idle + `document.fonts.ready` + 0.6–1.8 s.
- Motion: for clicks I took screenshots at ~0, 150, 400 (and 900, 1600) ms after the action (real offsets logged, usually within ±40 ms) and read `document.getAnimations()` (running/pending only) at those moments. Animation names and durations in §4 are measured, as are transition easings; for keyframe animations `getTiming()` reports `linear`, so their timing function is quoted from the CSS.
- Safety: in the seeded trees I only opened dialogs, typed into fields and cancelled (Batal/Escape). The only saves happened in my own throwaway tree "Uji Coba Edit" (tree id 11, Gratis), created through the UI, edited end to end, then **deleted through the UI** ("Hapus pohon" + typed name) at the end, so `/trees` is back to the 10 seeded trees (verified with `GET /api/trees/`). No repo file was touched.
- Language note: the in-app UI is English unless `localStorage.silsilah_locale` is set; all shots use `id` except `workspace-phone-default-locale.png`, which shows what a first-time Indonesian visitor gets (English, see §2.1).

---------------------------------------------------------------------------

## 1. The 20 findings that matter most (ranked)

1. **The tree text is unreadable at the default zoom on anything bigger than a nuclear family.** The workspace auto-fits (`frameApp`, `frontend/components/tree-view/TreeView.tsx:535-545`: fit if ≥ 60 %, else 65 %), so card names (13 px CSS, `.tree-node-name`) render at **7.8 px** on Uji 1 (60 %), **8.5 px** on Uji 8 (65 %) and on every phone tree (65–68 %). Subtitles (12 px) render at 7–7.8 px and are truncated ("Mbah Kakung · 19…"). Measured with `getComputedStyle` × the world matrix. Screens: `tree-desktop-uji1.png`, `tree-desktop-uji8.png`, `workspace-phone.png`, `tree-phone-uji1.png`.
2. **Big trees break completely (100-item page cap).** Uji 8 (122 people) shows "100 orang" and "59 belum terhubung · lihat semua"; "Semua" then lays 100 people out as one confetti row at **15 %** zoom (names 1.9 px). Uji 9 (595 people) shows a single card plus "99 belum terhubung · lihat semua". The API answers `count 595`, page of 100, `next …?page=2` and the client never follows `next` (`frontend/lib/api.ts:139-142`). Screens: `tree-desktop-uji8.png`, `tree-desktop-uji8-semua.png`, `tree-desktop-uji9.png`.
3. **Every save makes the canvas jump twice, with no animation and usually no confirmation.** After "Tambah 3 orang": at ~150 ms the dialog is gone and the new cards pop in at the old camera; at ~400 ms the camera snaps to a new position (`style.transition: none`, `TreeView.tsx:547-552` re-frames on any `people`/`relationships` change with `setAnimate(false)`). Adds (spouse, children, sibling, guided steps) show **no toast at all**; edits show "Perubahan disimpan". Frames: `flow-desktop-children-save-{0,150,400,900}ms.png`.
4. **The person panel shows stale family after structural edits** (runtime proof of editor.md B2). After the guided start created Rudi's parents, the canvas shows them but the panel still says "Orang tua · ＋ Tambah orang tua" (`guided-desktop-after.png`). After "Putuskan hubungan" on Candra the toast says "Rudi Hartono dan Candra tidak lagi terhubung" but the panel still lists Candra under Anak (`flow-desktop-disconnect-after.png`). Cause: relatives refetch only on person id change (`frontend/components/person-detail/PersonDetailPanel.tsx:146-152`).
5. **NEW: Merge duplicates hides the values the user must choose between.** In "Datanya berbeda di sini. Pilih yang benar:" each option shows only a radio button; the value text ("Ahmad Rahman" / "Budi", "2 Nov 1965" / "5 Jan 1992") has **0 px width**. The global `input { width: 100% }` (`frontend/app/globals.css:324-336`) applies to the radio and `.merge-choice input { flex-shrink: 0 }` (`globals.css:2801`) stops it shrinking, so the radio is 133 px wide and the `<span class="truncate">` gets nothing (`frontend/components/relationship-form/MergeForm.tsx:251-262`). Screen: `merge-desktop-compare.png`.
6. **NEW: Tree cards draw over the amber banners.** When the camera centres a low card (selecting the ghost "Kirana"), the top row (Bapak Rahman, Ibu Siti) renders on top of both banners at y 75–133. `.ws-canvas` (`globals.css:1392-1398`) and `.tree-canvas` (`globals.css:562-571`, `z-index: 1`) never clip. Screen: `panel-desktop-ghost.png`.
7. **NEW: The ghost-proposal panel and the "1 usulan perubahan untuk orang ini" strip have no inner padding.** "ORANG YANG DIUSULKAN" is clipped at the panel's left edge, the card runs edge to edge, "Perempuan" breaks as "Peremp/uan" and "14 Mar 2021" wraps (`.panel-proposal { display:grid; gap:.6rem }` with no padding, `globals.css:2200`, rendered at `frontend/app/trees/[treeId]/page.tsx:472-483`). The strip's "Lihat" collides with the panel close icon at (1385–1410, 187) (`page.tsx:486-496`, `.ws-panel-close` absolute at `globals.css:1449`). Screens: `panel-desktop-ghost.png`, `panel-desktop-more-menu.png`.
8. **Dialogs focus the wrong control and the palette opens behind modals** (runtime proof of editor.md B15/B19). Add-parent/spouse/child/sibling focus the "Orang baru" tab, not the name field (`document.activeElement = BUTTON.active "Orang baru"`); "Urutan lahir" leaves focus on the panel's "Urutkan" button behind the overlay; ⌘K while "Tambah orang" is open opens the palette **under** the modal (element on top of the palette input = `H3.modal-title`), then one Escape closes both. Screen: `palette-desktop-over-modal.png`.
9. **The canvas "+" handles sit on the family lines and are tiny.** "＋ Orang Tua / ＋ Pasangan / ＋ Anak" are 24 px CSS pills (11 px/650 text) placed 14 px under the card (`.tree-adds`, `globals.css:2388`), i.e. exactly on the sibling bus line; "Orang Tua" is offered below the card although parents go above. On screen they are 22 px tall at 92 % and **21–22 px tall on the phone** (the 32 px coarse-pointer size, `globals.css:2401`, is scaled by the 65 % zoom). There is no "＋ Saudara" handle. Screens: `workspace-desktop-handles-2x.png`, `flow-phone-unfolded.png`.
10. **"＋ Orang tua" on someone who already has both parents opens a dead end**: two disabled inputs ("Bapak Rahman", "Ibu Siti") and a disabled "Tambah orang tua", no explanation (`add-parent-desktop-full-parents.png`).
11. **Wrong family-structure suggestions, one tap from corrupting data.** Uji 3 (turun ranjang): Agung's panel proposes "SARAN HUBUNGAN · Tambahkan **Tuti** sebagai orang tua (menikah dengan orang tua)": Tuti is his stepmother and aunt. Uji 2 (divorce/remarriage): Eko is offered "Tambahkan Citra Dewi sebagai orang tua" and "Tambahkan Dodi Hermawan sebagai orang tua" (stepparents). Uji 1 (polygamy): Aisyah is offered her father's other wives Fatimah and Khadijah; Hasan is offered Siti Aminah, Khadijah **and Umar** (his mother's late first husband); Yusuf is offered his stepfather Abdullah. Demo Family: Eka and Fajar are offered Nadia (their father's ex-wife). Uji 7: Bayu is offered his stepfather Yanto. Logic: any spouse of a parent who is not a parent (`page.tsx:214-231`). Screens: `tree-desktop-uji3.png`, `panel-desktop-uji2-eko.png`, `panel-desktop-uji1-aisyah.png`, `tree-desktop-uji7-bayu.png`.
12. **Half-siblings are labelled "tiri" (step).** "Yanti tiri" (Uji 3), "Fajar Santoso tiri", "Gita Hermawan tiri" (Uji 2), "Rizal tiri" (Uji 7), "Candra tiri" (my tree). `panel.halfShort` = "tiri" (`frontend/lib/i18n.tsx:1019`), used for `siblings_half` (`PersonDetailPanel.tsx:346`). Indonesian: half = "seayah"/"seibu"; "tiri" = step.
13. **Adoption is invisible in the panel.** Uji 4: Putri's "Orang tua" row lists four people (Nur Fadilah, Rahmat Hidayat, Sari, Tono) with no "angkat"/"kandung" mark; the only cue anywhere is a dashed drop line on the canvas (`panel-desktop-uji4-putri.png`).
14. **Spouses and children are listed alphabetically while the "ke-n" labels follow marriage order.** H. Abdullah: "Fatimah ke-2 · 1952–", "Khadijah ke-3 · 1956–", "Siti Aminah ke-1 · 1942–"; children "Ahmad, Aisyah, Ali, Hasan, Ibrahim, Zainab" instead of birth order. `spouseOrder` is computed only for the label (`PersonDetailPanel.tsx:180-195`); chips keep API order (`ordering = ["name"]`). Screen: `tree-desktop-uji1.png`.
15. **Phone: the panel's "⋯" menu is clipped to one item in the peeked sheet** (measured: menu y 782–1068, sheet y 668–844, 1 of 7 items visible). Screen: `sheet-phone-peek-menu.png`.
16. **Phone: the canvas gets ~57 % of the screen, the selected person is often off-screen or folded away.** With two banners the canvas spans y 183–668 (485 of 844 px). In my 9-person tree the phone auto-folded Rudi's children into "2 anak" while the sheet showed "Andi", who was inside the fold (`flow-phone-start.png`). The tree name collapses to "De…" / "Uji …".
17. **Phone forms overflow.** Spouse form: the action row clips "Tambah detail" to "mbah detail" at the left edge (`flow-phone-spouse-form.png`). "Tambah orang": the year select reads "Tahur" (grid `0.8fr 1.6fr 1fr`, `globals.css:2811`), precision chips wrap, the sticky footer note wraps to three lines and content shows below the sticky footer (`add-person-phone.png`). Inputs are 15 px (iOS zoom on focus).
18. **The app speaks English to first-time Indonesian visitors** and leaks English/raw strings inside the Indonesian UI: workspace with no stored locale = "1 person is waiting to join", "Family line · Everyone · Ancestors · Descendants", `<html lang="en">` (`workspace-phone-default-locale.png`); Places shows "Bapak Rahman · Birth / Home village / Death / Grave" (`places-desktop.png`, labels come from `backend/people/views.py:505`); profile "Riwayat" shows raw keys `nickname`, `burial_lat`, `birth_place`, `title_prefix` and raw values `male`, `1940-03-12` (`person-desktop-history.png`); file inputs read "Choose File / No file chosen"; the document title on every app page is "Silsilah: Your family's story, beautifully mapped".
19. **Collapse-all strands the user.** "Ciutkan semua" at 144 % folds everything into the root couple but leaves the camera where it was: the remaining couple is pushed under the view switcher, the "2 anak" pill is half off-screen, the canvas is empty and the panel still shows the (now hidden) Ahmad (`controls-desktop-collapsed.png`). The re-frame effect deliberately ignores folds (`TreeView.tsx:547-549` comment).
20. **Navigation loses your place.** Back from a profile resets selection to the alphabetically first person and the camera to the default (Eka selected → back → Ahmad, camera `translate(0px,112px)`); "Lihat di pohon" links to `/trees/1` with no person. Double-click to open a profile only works on an already selected card: the first click starts a 450 ms camera glide that moves the card from (626,560) to (453,449), so the second click lands on empty canvas.

---------------------------------------------------------------------------

## 2. Cross-cutting observations (measured)

### 2.1 Language and copy
- No stored locale → whole app English, `<html lang="en">` on every in-app route (measured `document.documentElement.lang = "en"` even with `silsilah_locale=id`; only the visible strings switch). Phone screenshot without a stored locale: banners "1 person is waiting to join · Review", "2 proposals are waiting for your approval · Review now", view switch "Family line · Everyone · Ancestors · Descendants", sheet "Born 2 Nov 1965 · age 61 · Child 1 of 2" (`workspace-phone-default-locale.png`).
- `<title>` on every app page: "Silsilah: Your family's story, beautifully mapped" (English).
- Register is mixed inside single flows: dashboard "Pohon keluarga **kamu**", onboarding "Mari tanam pohon**mu**" / "mulai dari diri**mu** sendiri", dialog subtitle "Cukup nama saja — **kamu** bisa menghubungkannya kapan saja." vs guided "Siapa nama **Anda**?", banner "persetujuan **Anda**", menu "Ini saya".
- The add-relative dialogs all reuse the "Tambah orang" subtitle "Cukup nama saja — kamu bisa menghubungkannya kapan saja." even though the person is being connected right there (`page.tsx:1041-1045`).
- Canvas handle says "Orang **T**ua", the panel says "Orang tua".
- The greeting uses the username: "SELAMAT SIANG, DEMO" (`frontend/app/trees/page.tsx:44`), avatar "D", account menu "demo / demo@example.com" although the account has first name "Dewi".

### 2.2 Typography (computed)
| Element | Family / size / weight / extra | Where |
|---|---|---|
| Dashboard h1 "Pohon keluarga kamu" | Fraunces 44 px / 500, line-height 50.6 px, letter-spacing −0.66 px, #1b1f1a | `dashboard-desktop.png` |
| Eyebrow "SELAMAT SIANG, DEMO" | Inter 12 px / 600, +1.44 px tracking, uppercase, #8a6420 (4.9:1 on #f6f5f0) | |
| Dashboard card title | Fraunces ≈22 px (`--t-xl`), wraps to 2 lines on 5 of 10 cards | |
| Body | Inter 16 px, #1b1f1a on #f6f5f0 | |
| Buttons | Inter 15 px / 550, height 39.6 px, radius 8 px; primary #16563d / white | |
| Top bar | 57 px tall incl. 1 px border, rgba(255,255,255,.86) + blur | |
| Banner text | Inter 13 px; bold part 13 px / 600 #9a5a00; banner 48.7 px tall each | |
| View switch buttons | Inter 13 px / 550, 30 px tall, active #e4efe8 bg / #16563d text | |
| Line pill | Inter 12 px, 30 px tall, radius 999 | |
| Tree card | 184×64 CSS, radius 12, padding 0 12 0 9.6 | |
| Card name / sub | Inter 13 px / 600, line-height 15.6 · Inter 12 px #696459 | ×0.60–0.92 zoom on screen |
| Card avatar | 38 px CSS circle, initials 13 px / 600, gender colour #3f7d68 / #b0664c | |
| Panel name | Fraunces 22 px / 500 | |
| Panel life line | Inter 13 px #696459 | |
| Panel section label "KELUARGA INTI" | Inter 12 px / 600 uppercase #696459 | |
| Panel row label (Orang tua…) | Inter 13 px #696459 | |
| Person chips | 28 px tall, Inter 13 px / 500; note 12 px #696459 | |
| "＋ Tambah …" pills | 30 px tall, 13 px / 500 #1d7150, dashed #d4cec0 border | |
| Modal title | **Inter** 18 px / 600 (not the display serif) | every dialog |
| Inputs | 15 px, 42.8 px tall, border #d4cec0, radius 8 | |
| Field labels | 13 px / 550 #454b43 | |
| Precision chips | 13 px, 32 px tall, pill | |
| Proposal card title | Fraunces ≈15–16 px | `proposals-desktop.png` |
| Profile h1 | Fraunces 28 px / 500 | `person-desktop-overview.png` |
| Profile card headings ("Catatan", "Makam"…) | Inter ≈18 px / 600 | |

Observations: the serif is reserved for names and page titles, which is good; but modal titles, profile card headings and the panel section labels are Inter, so the hierarchy inside dialogs is flat (title 18 px vs body 13–15 px). The UI leans heavily on 11–13 px text (system.md counted 64 % of sizes ≤ 13 px); in the tree that becomes 7–9 px because of zoom.

### 2.3 Colour (computed, light theme)
- Page #f6f5f0 with a 20 px dot grid on the canvas; surfaces #ffffff; inset #f2f0ea; borders #e6e2d8 / #d4cec0.
- Brand fills: primary #16563d (hover #1d7150); links #1d7150; tints #e4efe8.
- Brass/gold: #8a6420 text (eyebrows, "Pemilik", plan badges), #c19a45 couple lines and timeline dots, #f5ecd6 fold pills and plan badges.
- Pending/amber: #9a5a00 on #fff3dc with #e9c37a borders (banners, "Usulan" button, ghost cards, pending badges).
- Gender: male #3f7d68, female #b0664c, used only on avatar rings/initials and minimap blocks.
- Tree lines: parent lines #c4bca9 1.5 px (1.73:1 on #f6f5f0, system.md), couple ticks #c19a45, highlighted family #1d7150 2.25 px.
- Deceased card: fill #f2f0ea, dashed #d4cec0, avatar `saturate(.35)`; on the canvas this is nearly the same as a living card (≈1.04:1 card vs canvas, system.md).
- The palette is coherent and warm; the problems are contrast of graphics (lines, deceased, placeholders) and too many meanings carried by "dashed" (deceased card, ghost card, adopted line, "belum diisi" placeholder, "＋ Tambah" pills, claim strip, new-tree tile).

### 2.4 Spacing and layout constants (measured)
- Workspace: top bar 57 px; each banner 48.7 px (two = 97 px on desktop; on the phone the second wraps its button → about 126 px for both); canvas below.
- Docked panel 340 px wide, inset 12 px, radius 16, `--shadow-lg`; canvas inset right = 364 px.
- Card gaps (CSS): couple 14, siblings 34, families 64, generation rows 72 + 14 per extra lane (`frontend/lib/tree-layout.ts:4-12`).
- Floating chrome: view switch at (14,168) 353×38; line pill at (14,212); controls bottom-right 230×40 with 32×32 buttons; minimap bottom-left 182×95.
- Modals: max-width 480 (lg 640), top at 8 vh (72 px at 900 px), radius 16, overlay rgba(14,22,18,.45) + 3 px blur; whole overlay scrolls (title scrolls away in long forms).
- Toasts: bottom centre, min-height 44, radius 12, ink #1b1f1a with #f6f5f0 text; stacked toasts all take the widest width with the × right after the text (ragged).

### 2.5 Motion: see §4 for the full measured table.

### 2.6 Accessibility (runtime)
- Focus ring on tree cards is clear (double green ring) and arrow keys move between relatives (`canvas-desktop-keyboard-focus.png`); arrow-key focus also *selects*, which re-centres the camera on every key press.
- Wrong initial focus in 5 dialogs; palette behind modal; Escape closes all stacked layers (see §1 #8).
- Archived list focuses the destructive "Hapus permanen: Rina" trash button first (`archived-desktop.png`, measured activeElement).
- Modal close button `aria-label="Close"` (English) on every dialog (`frontend/components/Modal.tsx:64`).
- Touch targets on the phone (on-screen px): canvas handles 62×22, fold pill 51×18, card collapse toggles ≈17×17 (26 px CSS × 0.65), chip ✕ 24×24 (21 px wide for Nadia), zoom buttons 32×32, view-switch buttons 30 px tall.
- Deceased state has no text in the panel when there are no dates: Karto Wiryo after "Tandai telah wafat" shows only the name, no "Alm."/"Telah wafat" (`flow-desktop-deceased-after.png`).
- Past "Peringatan" tiles are faded with `opacity: .6`: the gold "7 hari" label becomes 2.29:1 and the date 4.09:1 (computed from `#8a6420`/`#1b1f1a` on `#f2f0ea` at 60 % over white).

---------------------------------------------------------------------------
## 3. Surface by surface

Format per surface: what it shows (exact copy) → hierarchy · clarity · typography · colour · spacing · motion · phone · accessibility · concrete visual bugs. Screens are in `$(round-1 screenshot, not in the repo)`.

### 3.1 Dashboard `/trees` (`dashboard-desktop.png`, `dashboard-desktop-full.png`, `dashboard-phone.png`, `dashboard-phone-full.png`, `dashboard-desktop-dark.png`)

What it shows: top bar (logo "Silsilah", language toggle "EN | ID", moon icon, avatar "D" + "demo" + chevron). Eyebrow "SELAMAT SIANG, DEMO". H1 "Pohon keluarga kamu". Sub "Setiap pohon adalah ruang privat untuk satu keluarga. Buka untuk terus menumbuhkannya, atau tanam yang baru di bawah." Primary "＋ Pohon baru" (right). Grid of 10 cards, 4 per row at 1440 (272×243 px each, radius 16, padding 20), newest first (Uji 9 … Demo Family), then a dashed tile "＋ Tanam pohon baru". Below: "Punya kode undangan?" with a monospace input (placeholder "DARMO-7K4PQ9") and a disabled-looking "Lanjut". Card anatomy: 4 initials bubbles + "+591" counter, serif tree name, plan badge ("Paguyuban 2000" gold, "Warisan"/"Keluarga" green; none for Gratis), "595 orang · 8 generasi", footer "Pemilik" (gold) and a people icon with the member count.

- Hierarchy: the greeting block is calm and well set; but every card has the same weight, there is no "continue where you left off", no last-edited time, no sort/search (10 trees already need it), and nothing tells the owner that Demo Family has **2 pending proposals and 1 join request** (the API returns `pending_count`/`join_request_count`; `TreeCard`, `frontend/app/trees/page.tsx:118-172`, ignores them).
- Clarity: the initials bubbles ("A AF AW AR +591") carry no meaning for a family member; they are random people's initials. "Pemilik" is the only role ever shown here; member count "1" next to an icon has no label.
- Typography: Fraunces h1 44 px/500 looks premium; card names in serif wrap to two lines on half the cards ("Uji 7 · Orang tua / tidak lengkap"), so badges and meta lines do not align across a row.
- Colour: warm cream page, white cards with a 1 px shadow `0 1px 2px rgba(20,30,24,.06)`; plan badge gold vs green is the only colour coding.
- Spacing: cards are tall (243 px) for little content; the "+ Pohon baru" button aligns with the paragraph's bottom, not with the h1.
- Motion: none on load (no skeleton seen at this speed; code has a 3-card skeleton), card hover only.
- Phone: one card per row, ~218 px each → 2 cards above the fold, page 2969 px tall; the invite-code entry ("Punya kode undangan?") is at the very bottom; the language and theme toggles move into the avatar menu.
- Accessibility: whole card is one link; fine. Initials bubbles are `aria-hidden`.
- Visual bugs: the 34 px initials bubbles overlap by 8 px (`.faces .avatar { margin-left: -8px }`, `globals.css:801-809`), so two-letter initials are cut by the next bubble ("AW(", "AR(", "MS(" visible in the 3× crop `dashboard-desktop-faces-3x.png`); "+591" touches the bubble edge.

### 3.2 Workspace shell (`workspace-desktop.png`, `topbar-desktop-*.png`)

Top bar left → right at 1440: logo + "Silsilah", tree switcher "Demo Family ⌄", pill "12 orang" (or on Gratis the gold PlanMeter "16 orang · 3/4 generasi · Gratis"); search "Cari orang ⌘K" (239×40, #f2f0ea fill); calendar icon with gold count "2" (Akan datang); amber "Usulan 2"; "Bagikan"; split primary "＋ Tambah orang | ⌄"; "⋯"; avatar.

- Two amber banners under the bar, full width, 48.7 px each: "**1 orang menunggu untuk bergabung**" [Tinjau] and "**2 usulan menunggu persetujuan Anda** · terlama 8 menit yang lalu" [Tinjau sekarang]. Together 97 px of a 843 px tall workspace (11.5 %), duplicating the amber "Usulan 2" button right above them.
- "⋯" menu (`topbar-desktop-more-menu.png`): "Tempat · Cetak · Impor & ekspor · Reuni · Paket & pembayaran [Keluarga] | Anggota · Ganti nama pohon | Hapus pohon" (red). "Anggota" (invite family, the core growth action) is buried here. Visual bug: "Paket & pembayaran" wraps to two lines because of the "Keluarga" hint.
- Split menu (`topbar-desktop-add-menu.png`): "Tambah orang", "Hubungkan dua orang".
- Tree switcher (`topbar-desktop-tree-switcher.png`): plain list of 10 names that wrap ("Uji 7 · Orang tua tidak / lengkap"), no counts, no plan, current tree not marked, last item "Semua pohon saya".
- Occasions (`topbar-desktop-occasions.png`): "AKAN DATANG · Budi — Ulang tahun dalam 23 hari · berusia 34 · Ibu Siti — Mengenang dalam 33 hari · 6 tahun lalu". The count badge is gold like a notification although it is informational.
- Account menu (`topbar-desktop-account-menu.png`): "demo / demo@example.com", "EN | ID", moon, "Pohon saya", "Keluar" (red). No account settings (name, password, photo).
- Phone top bar (`workspace-phone.png`): logo, "De…" (tree name truncated to 2 letters), square search icon, calendar "2", amber inbox "2", share icon, "⋯", avatar. "Tambah orang" is hidden (FAB instead). PlanMeter hidden ≤ 820 px.
- Loading: for 100–290 ms on localhost the canvas shows the false empty state "Belum ada orang. Tambahkan seseorang untuk memulai pohon." with the tree name "…" and avatar "?", and the top-bar buttons pop in afterwards, shifting the search field (`onboarding-desktop-0ms.png` vs `-150ms`). Measured first card at 280 ms (Demo), 306 ms (Uji 8), 411 ms (Uji 9). On a phone network this lie lasts seconds.

### 3.3 Canvas, cards and lines (Demo Family default `workspace-desktop.png`; detail `workspace-desktop-handles-2x.png`)

Default state: auto-zoom 92 %, view "Garis keturunan", pill "Garis keturunan Bapak Rahman", selected = alphabetically first person ("Ahmad Rahman", `page.tsx:152-154`), the tree's founders centred near the top.

- Cards (184×64 CSS): avatar circle with initials in gender colour, name, sublabel. Sublabels truncate at 104 px text width: "Mbah Kakung · 19…", "Mbah Uti · ± 1943…", "Menunggu perse…". Every card that has children in view (both spouses) carries a 28 px "−" collapse button centred on its bottom border, sitting on the line below (visual noise on most cards, 26×26 on screen at 92 %).
- Deceased (Bapak Rahman, Ibu Siti): #f2f0ea fill, dashed #d4cec0 border, desaturated avatar; no "Alm./Almh." or † text. In dark theme almost indistinguishable from living cards (`workspace-desktop-dark.png`).
- Pending edit badge: 20 px amber disc "1" at the card's top-right (Bapak Rahman, Citra).
- Ghost card (pending "Kirana"): #fff3dc fill, dashed #9a5a00 border, sublabel "Menunggu persetujuan" (truncated), joined by a dashed amber drop.
- In-law badge "👥 +1/+2" (`.tree-node-family`) on a card whose own family is hidden in this view (Joko/Slamet in Uji 3, Dewi Lestari in my tree): 11 px, no label, cryptic.
- Couples: two cards 14 px apart joined by a short gold tick (#c19a45) at mid-height; children hang from a stem under the tick to a bus. For a man with two wives the wives sit left and right (Nadia | Ahmad | Rina) with one bus per couple.
- Lines: unrelated families in #c4bca9 (low contrast), the selected person's families in #1d7150 2.25 px.
- Adopted child (Fajar): dashed drop only; no label.
- Selection: green border #2c9068 + 22 % ring; the camera glides 450 ms to centre the clicked card.
- Hover (`workspace-desktop-hover.png`): non-relatives fade to ≈30 % opacity (nodes 180 ms, links 150 ms); the hovered person's family lines turn green. No tooltip, no card lift.
- "+" handles: three dark-green pills under the selected card; at 92 % they are 22 px tall with 10 px text and sit on the sibling bus and over the drop lines (see 2× crop). "Orang Tua" is below the card.
- Minimap (`minimap-desktop.png`): 182×95, cream with gender-coloured blocks, selected block dark green, viewport drawn as two gold vertical edges; no lines. It overlaps tree content (Hana's card hides behind it in `panel-desktop-more-menu.png`).
- Controls (`controls-desktop.png`): collapse/expand all, −, "92%", +, fit, keyboard. 32×32 buttons; zoom text 12 px #696459.
- Keyboard help (`controls-desktop-shortcuts.png`): "PINTASAN KEYBOARD · ↑ ↓ Orang tua / anak · ← → Generasi yang sama · Enter Pilih orang · ⇧ Enter Buka profil · + − 0 Perbesar / perkecil / pas · ⌘ K Cari orang · Seret untuk geser · gulir atau cubit untuk perbesar · klik ganda seseorang untuk membuka profilnya". "cubit" (pinch) is not supported on touch; the ⌘ glyph is shown on every OS.
- Input behaviour measured: mouse wheel *without* Ctrl zooms (92 → 82 % for one vertical notch, 82 → 73 % for one horizontal notch), so trackpad two-finger scrolling zooms instead of panning; dragging pans instantly; canvas `touch-action: none` (no pinch on phones).
- Folds: the "N anak" pill (gold #f5ecd6, 26 px CSS) appears under a couple when folded; on the phone at 65 % it is 51×18 px (`fold-pill-phone-2x.png`). Unfolding has no animation (children pop in).

Structure test trees (desktop default views):
- Uji 1 Poligami (`tree-desktop-uji1.png`): 60 % zoom, text 7.8 px. Top row "Siti Aminah · Abdullah · Fatimah · Umar · Khadijah": Fatimah's late first husband Umar sits between Fatimah and Khadijah, so Khadijah's tick and Umar are adjacent and read as a couple. Yusuf (Umar + Fatimah) stands among Abdullah's children. 70 % of the canvas below the tree is empty.
- Uji 2 Cerai (`tree-desktop-uji2.png`): 93 %, line of Ani Wulandari; Eko's panel suggests both stepparents as parents (§1 #11).
- Uji 3 Turun ranjang (`tree-desktop-uji3.png`): default line is "Pak Harjo" (the sisters' father), the brothers' parents are hidden behind "+2" badges; row "Sri (†) · Joko · Tuti · Slamet · Umi": Tuti and Slamet sit ≈33 px apart (the 34 px sibling gap at 92 %) with no tick between them, which reads as a couple. Yanti's drop starts at the Joko–Tuti tick and elbows around.
- Uji 4 Anak angkat (`tree-desktop-uji4.png`): Nur + Rahmat with dashed drops to Putri and Rudi; Putri's birth parents (Tono, Sari) are not drawn, only a "👥 +2" badge on her card.
- Uji 6 Sepupu (`tree-desktop-uji6.png`): 100 % zoom, renders the line of Mbah Sastro.
- Uji 8 / Uji 9: broken by the 100-item cap (§1 #2).
- Gratis tree Uji 7 (`workspace-desktop-gratis.png`): gold PlanMeter in the top bar; Ade (no gender) gets a neutral avatar; "Rizal tiri".

### 3.4 View modes (`view-desktop-garis.png`, `-semua.png`, `-leluhur.png`, `-leluhur-hana.png`, `-keturunan.png`)

- "Garis keturunan" (lineage): the main line plus spouses; others summarised as "N belum terhubung · lihat semua".
- "Semua": on Demo Family identical to the line view except the pill disappears; on Uji 8 it collapses to 15 %.
- "Leluhur" (pedigree, `computePedigreeLayout`): Ahmad + two parents at 100 % (3 cards, minimap hidden). For Hana: Hana ← Budi (left) & Gita (right); Budi ← Ahmad & Nadia; Ahmad ← Bapak Rahman & Ibu Siti; missing parents of Nadia and Gita appear as dashed boxes "Ayah belum diisi [＋ Isi]" / "Ibu belum diisi [＋ Isi]" (11 px text at 85 %). Spouses in the pedigree are joined by long thin gold lines across empty space (Ahmad → Nadia ~220 px, Budi → Gita ~330 px) that look like unrelated rules. No placeholders above Bapak Rahman / Ibu Siti.
- "Keturunan" (descendants of the selected person): for Bapak Rahman identical to the line view.
- Switching modes: only the segmented button colours transition (150 ms); the tree swaps instantly; the camera glides 450 ms only when the frame changes (Leluhur), otherwise jumps. Nothing explains what each mode means; for a 12-person tree three of the four modes look the same.

### 3.5 Person panel, desktop (`workspace-desktop.png`, `panel-desktop-deceased.png`, `panel-desktop-editmode.png`, `panel-desktop-more-menu.png`, `panel-desktop-ghost.png`, `flow-desktop-archive-after.png`)

Head: 56 px avatar, Fraunces 22 px name (with title, "H. Bapak Rahman"), italic nickname "“Mbah Kakung”", life line "Lahir 2 Nov 1965 · usia 61 · Anak ke-1 dari 2 bersaudara" or "1940 – 2015 · usia 75", "Buka profil ›", crosshair (Pusatkan di sini), "⋯". Then "KELUARGA INTI ... Ubah", rows "Orang tua / Saudara / Pasangan / Anak" with chips and dashed "＋ Tambah … (lagi)" pills and "⇅ Urutkan", "Kakek-nenek · N ›", and the "Ini saya" claim strip.

- Hierarchy: there is no primary action. Editing a person's details takes "⋯ → Ubah detail"; the most visible controls are four to six dashed pills of equal weight ("＋ Tambah … (lagi)", "⇅ Urutkan").
- Clarity: "ke-1 · 1990–2001" on Nadia says nothing about why it ended; "Nadia" and "Rina" are not marked as ex/current; children of different mothers are mixed in one alphabetical row; "tiri" is wrong for half-siblings.
- "⋯" menu (`panel-desktop-more-menu.png`): "Ubah detail · Ganti orang tua · Gabungkan duplikat… · Jadikan garis keturunan utama · Tandai masih hidup | Arsipkan orang · Hapus permanen" (last two red).
- Edit mode ("Ubah" → "Selesai", `panel-desktop-editmode.png`): chips gain ✎ (spouses) and ✕; visual bug: Nadia's chip truncates the name to "**N..**" because the note "ke-1 · 1990–2001" and two 21 px icons take the width.
- "Ini saya" is offered on deceased ancestors (Bapak Rahman 1940–2015).
- Empty state after archiving the selected person (`flow-desktop-archive-after.png`): a full-height 340 px panel with a mouse-pointer icon and "Pilih seseorang di pohon untuk melihat detail dan kerabatnya."
- Motion: the panel slides in once (panelIn 220 ms); switching person swaps content instantly and shows a 1.4 s shimmer skeleton for relatives.
- Visual bugs: pending strip "1 usulan perubahan untuk orang ini · Lihat" overlaps the close icon; ghost panel unpadded and clipped (§1 #7); in the deceased case with no dates the life line is empty.

### 3.6 Add-relative dialogs (desktop: `add-parent-desktop.png`, `add-parent-desktop-full-parents.png`, `add-spouse-desktop.png`, `add-spouse-desktop-existing.png`, `add-child-desktop.png`, `add-child-desktop-several.png`, `add-sibling-desktop.png`, `add-person-desktop.png`; phone: `add-child-phone.png`, `add-child-phone-several.png`, `flow-phone-spouse-form.png`, `add-person-phone.png`; dark `add-child-desktop-dark-several.png`)

Shared frame: 480 px card at y 72, title Inter 18 px/600 "Tambah orang tua|pasangan|anak|saudara", subtitle "Cukup nama saja — kamu bisa menghubungkannya kapan saja.", intro "Menambahkan **anak** untuk **Ahmad Rahman**.", segmented "Orang baru | Orang yang ada" (focused on open).

- Parent (Rina, no parents): two inputs "Ayah" / "Ibu" side by side, each with a "Sudah wafat" chip; "Batal", "Tambah orang tua" (disabled until typed). With both parents present: two disabled inputs and a disabled submit, no explanation (dead end).
- Spouse: "Nama *", chips "Suami | Istri" (pre-selected opposite gender) + "Sudah wafat"; actions "Tambah detail" (ghost), "Batal", "Tambah pasangan". No marriage date, no status, nothing about existing marriages (Ahmad already has two). "Orang yang ada" shows one unsearchable select "Pilih seseorang yang sudah ada di pohon" listing everyone A–Z, submit "Hubungkan sebagai pasangan".
- Child: grey box "JUGA ANAK DARI" with a checkbox per spouse, **both Nadia and Rina pre-ticked** (the ended marriage included), labels crammed ("☑ Nadia ☑ Rina" 8 px apart, no years/status); textarea "Nama" placeholder "Satu nama per baris untuk menambah beberapa sekaligus"; tip "Tips: tulis L atau P setelah nama untuk laki-laki/perempuan, dan Alm./Almh. di depan nama bila sudah wafat."; chips "Laki-laki · Perempuan · Sudah wafat".
- Several names (typed "Kirana P / Alm. Bayu / Cahya L / Dimas"): hint "4 orang, ditambahkan sesuai urutan ini sebagai urutan lahir." and a numbered list with per-row chips "L · P · Wafat" (parsed correctly: Kirana P, Bayu Wafat, Cahya L); submit "Tambah 4 orang". The textarea and the parsed list both stay on screen (the names appear twice). "Alm. Bayu" set Wafat but not L, while "Almh." sets P (`frontend/lib/quick-names.ts:25-29`; asymmetric: Almarhum is also gendered). Dialog grows to 752 px.
- Sibling: info box "Akan berbagi orang tua: **Bapak Rahman & Ibu Siti**." No choice of kandung / seayah / seibu.
- "Tambah orang" (unconnected person, top bar / FAB): full PersonForm with sticky footer "Perubahan tercatat di riwayat · Batal · Tambah orang"; focus correctly in "Nama *".
- Motion: overlay fadeIn 160 ms + card dialogIn 200 ms (8 px rise, .98 scale); close is instant (no exit animation).
- Phone: centred 358 px card at y 68 (not a bottom sheet); L/P/Wafat chips ≈26 px; the spouse form's action row overflows and clips "Tambah detail" to "mbah detail"; "Tambah orang" is 943 px tall in an 844 px screen, "Tahun" select clipped to "Tahur", "Setelah" wraps alone, footer note wraps to three lines, content visible under the sticky footer; inputs 15 px.
- Accessibility: wrong initial focus (tab instead of the name field); single-name chips and the "Orang baru" segmented control have no pressed state for AT (editor.md).

### 3.7 Edit person ("Ubah detail", `edit-person-desktop-1..3.png`, `edit-person-desktop-dark.png`)

Bapak Rahman (deceased, rich data): title "Ubah detail", subtitle "Bapak Rahman" (not "H. Bapak Rahman"). Fields in order: "Nama *"; "Jenis kelamin" segmented "Laki-laki | Perempuan" (40 px) and switch "Masih hidup"; "Tanggal lahir" chips "Pasti · Tahun saja · Sekitar · Sebelum · Setelah" + selects "12 ⌄ · Maret ⌄ · 1940 ⌄" (year list 2026 → 1500); "Tanggal wafat" same; three collapsible bordered cards (auto-open when filled): "Nama, gelar, dan urutan lahir — Mbah Kakung · H." (Nama panggilan "mis. Mbah Uti, Pak De Karto", Anak ke-, Gelar di depan nama "H., Hj., Raden, dr.", Gelar di belakang nama "S.Pd., M.Sc.", Marga / fam, Nama lain "Ejaan lama, nama kecil… pisahkan dengan koma"), "Tempat dan makam — Klaten · TPU Karet Bivak" (Tempat lahir, Kampung asal "Asal-usul keluarga", Tempat wafat, Makam / TPU "mis. TPU Ngagel", Blok / baris / nomor "Blok C-14", Lokasi makam (lintang, bujur) "-6.207900, 106.809800" + hint "Tempel dari aplikasi peta: tekan lama titiknya, lalu salin koordinatnya."), "Agama dan suku — belum diisi" (Agama, Suku "Jawa, Batak, Minang…", hint "Opsional dan pribadi: hanya kontributor dan orang itu sendiri yang bisa melihat."); "Catatan"; sticky footer "Perubahan tercatat di riwayat · Batal · Simpan perubahan".

- Hierarchy: good grouping and culturally rich (gelar, marga, makam, kampung asal); but it is one long scrolling overlay (1790 px with all sections open) whose title scrolls away, cards inside a card.
- Clarity: three selects for a date and a 527-year list make the most common edit (a birth date) cost 6 clicks; no live preview of the result ("12 Maret 1940 · Pasti").
- Visual bug: content bleeds below the sticky footer (inputs and "Catatan" visible under the footer in shots 1–2) because the overlay, not the card, scrolls.
- Motion: none beyond open; `<details>` open/close is instant.
- Dark: renders correctly.

### 3.8 Marriage ("Pernikahan", `marriage-desktop.png`, `marriage-desktop-cerai.png`, `flow-desktop-marriage-form.png`)

Reached only via panel "Ubah" → ✎ on a spouse chip. Title "Pernikahan", muted line "Ahmad Rahman & Nadia" inside the body, "Tanggal menikah" native date input (shows "01/06/1990"), status segmented "Masih menikah · Cerai · Pasangan wafat", "Berakhir pada" native date ("15/03/2001"), "Batal · Simpan".
- Visual bug **NEW**: the 3-option status control wraps into two rows ("Masih menikah | Cerai" / "Pasangan wafat") because `.segmented` is a fixed 2-column grid (`globals.css:1851-1860`, used at `frontend/components/relationship-form/MarriageForm.tsx:58`).
- Exact dates only (no "Tahun saja"/"Sekitar"), a different date control from PersonForm; no link back to the spouse's death date.
- After save: toast "Perubahan disimpan"; the panel chip updates ("Dewi Lestari 2010–").

### 3.9 Change parents ("Ganti orang tua", `change-parents-desktop.png`)

"Orang tua Ahmad Rahman saat ini Bapak Rahman & Ibu Siti." · select "Anak dari" (focused) listing 13 options: "Bapak Rahman & Ibu Siti, **Budi & Gita**, Hanya Bapak Rahman, **Hanya Budi, Hanya Citra**, Hanya Dewi Rahman, **Hanya Eka, Hanya Fajar**, Hanya Gita, **Hanya Hana**, Hanya Ibu Siti, Hanya Nadia, Hanya Rina" (bold = Ahmad's own descendants or their spouses: impossible choices) · hint "Anak dan pasangan Ahmad Rahman ikut pindah; tidak ada yang lain berubah." · "Batal · Pindahkan". On a 595-person tree this select has ~600+ options.

### 3.10 Birth order ("Urutan lahir", `birth-order-desktop.png`, `flow-desktop-order-form.png`)

Subtitle "Ahmad Rahman"; intro "Geser anak-anak Ahmad Rahman sesuai urutan lahir, yang sulung paling atas. Pohon mengikuti urutan ini."; rows with grip, green number, avatar, "Budi · 1992", ▲ ▼ (`aria-label` "Naikkan Andi" / "Turunkan Andi"); "Batal · Simpan urutan".
- Children of both mothers are mixed with no mother shown; twins cannot share a rank.
- Focus stays on the panel's "Urutkan" button behind the overlay (measured).
- "Simpan urutan" is enabled before any change when no `birth_order` is stored.

### 3.11 Merge duplicates ("Gabungkan duplikat", `merge-desktop.png`, `merge-desktop-compare.png`, `merge-desktop-radios-2x.png`, `merge-desktop-compare-bottom.png`)

Intro "Pakai ini kalau Ahmad Rahman tercatat dua kali di pohon. Tidak ada yang hilang: hubungan keluarga, foto dan cerita dari salinannya pindah ke satu data." · select "Orang yang sama dengan" (unsearchable; lists Ahmad's own son Budi) · after picking: "Data mana yang dipertahankan?" two cards (avatar, name, "Anak Bapak Rahman & Ibu Siti", "8 hubungan keluarga", tag "Dipertahankan" (filled green) / "Diarsipkan" (grey), the non-kept card at 75 % opacity) · "Datanya berbeda di sini. Pilih yang benar:" rows "Nama", "Tanggal lahir" · bullets "Hubungan keluarga, foto dan cerita milik Budi ikut dipindahkan." / "Lalu Budi diarsipkan. Bisa dibatalkan dari riwayat perubahan." · grey warning "Setelah digabung, Ahmad Rahman punya 3 orang tua (Bapak Rahman, Ibu Siti, Nadia). Periksa lagi, atau perbaiki lewat "Ganti orang tua"." · red block "Keduanya tercatat sebagai orang tua dan anak, jadi tidak mungkin orang yang sama." · "Batal · Gabungkan" (disabled).
- The structure is the best in the app (comparison cards, explicit consequences, safety blocks). Keep it.
- **NEW bug**: the conflict values are invisible (0 px span, §1 #5); the radios also use the browser's default blue because `accent-color` is set only for `.check input[type=checkbox]` and `.print-option input` (`globals.css:918-922, 2127`).
- Impossible candidates (a parent/child) are offered first and only rejected after selection.

### 3.12 Connect two people ("Hubungkan", `connect-desktop.png`)

Subtitle "Orang tua → anak, atau pasangan. Arah penting untuk orang tua-anak." · "Jenis hubungan" select "Orang tua → Anak | Pasangan" · "Orang tua" select (pre-filled with the selected person) · "Anak" select "Pilih…" · checkbox "Kandung (hapus centang untuk adopsi)" · "Batal · Tambah hubungan". Two unsearchable A–Z selects; this is the only place where adoption can be set.

### 3.13 Command palette (`palette-desktop-meta.png`, `palette-desktop-ctrl.png`, `palette-desktop-query.png`, `palette-desktop-nickname.png`, `palette-desktop-over-modal.png`, `palette-phone.png`)

- Opens with **Meta+K, Control+K and "/"** (all three verified). 560 px card at 12 vh, input 16 px / 55 px tall "Cari orang, atau ketik tindakan…" + "Esc" key cap; motion fadeIn 160 ms + dialogIn 160 ms.
- Empty query shows only "TINDAKAN": "Tambah orang · Hubungkan · Tambah orang tua ke Ahmad Rahman · Tambah saudara ke Ahmad Rahman · Tambah pasangan ke Ahmad Rahman · Tambah anak ke Ahmad Rahman · Tempat & asal · Cetak · Anggota · Bagikan" (the last item, "Bagikan", is cut at the bottom of the list). No recent people, no "Saya".
- "ci" → "ORANG · Citra 1994 –". "mbah" → no people (nicknames "Mbah Kakung", "Mbah Uti" are not searched) and only the actions.
- Over an open modal: the palette renders **behind** the modal, keyboard focus moves into it, so typing goes into an invisible field; one Escape then closes both layers (measured: after Escape `modal-card` and the combobox are both gone).
- Copy "Tambah anak **ke** Ahmad Rahman" vs the dialog's "untuk".
- Phone: same card full width minus 16 px; shows the "Esc" key cap and ↵ hint, which mean nothing on a phone.

### 3.14 Proposals ("Usulan", `proposals-desktop.png`, `proposals-desktop-2.png`, `proposals-desktop-history.png`, `proposals-desktop-dark.png`, ghost in panel `panel-desktop-ghost.png`)

640 px modal "Usulan" / "Perubahan yang menunggu admin, dan semua yang sudah diterapkan di pohon ini." · segmented "Menunggu | Riwayat" · amber-bordered cards: status "Menunggu persetujuan" (amber 12 px), serif title "Ubah data Bapak Rahman", meta "Dari editor (Kontributor) · 14 menit yang lalu · 1 perubahan", diff row "UBAH · Tanggal lahir · ~~12 Mar 1940~~ → 12 Mar 1939" (red strike tint → green tint), note box "Catatan dari editor · Menurut cerita Bu Dewi, Bapak lahir setahun lebih awal." with a gold left rule, actions "✓ Setujui" (primary) · "✎ Ubah lalu setujui" · "Simpan sebagai versi lain" · "Tanya dulu" · "✕ Tolak" (red text) wrapping to a second row. Second card "Tambah anak Citra: Kirana": "ORANG BARU · Nama Kirana · Jenis kelamin Perempuan · Tanggal lahir 14 Mar 2021 · HUBUNGAN · Citra orang tua dari Kirana" + note "Dari Kartu Keluarga Citra".
- Clear diff language and a strong review model. Weak spots: five buttons per card, four of them identical outlines; the author is a username ("editor"); the new person has no context (who is the other parent? where in the tree?); "Riwayat" shows "Belum ada perubahan yang tercatat." for a tree with a populated change log (the seed wrote `PersonChangeLog` rows, not change requests), so the two "histories" (proposal history vs person change log) disagree.
- The same card rendered in the 340 px panel breaks (§1 #7).

### 3.15 Members ("Anggota", `members-desktop.png`, `members-desktop-2.png`, `members-desktop-3.png`, `members-desktop-new-code.png`)

640 px modal "Anggota" / "Undang kerabat sebagai kontributor atau penonton." In order:
1. Amber card "Menunggu bergabung (1)": "citra · mengaku sebagai Citra · kode DEMOF-SETUJU · 14 menit yang lalu", role select "Penonton", "✓ Setujui", red icon-only "✕".
2. Member rows on grey cards: "editor · editor@example.com · ☐ Tepercaya · Kontributor ⌄ · [remove icon]", "demo · demo@example.com · Pemilik", "kerabat · kerabat@example.com · Penonton ⌄ · [remove icon]". Members are not linked to their person in the tree.
3. "Kode undangan" + "＋ Buat kode": rows with the code in green monospace bold ("DEMOF-SETUJU"), label ("Keluarga besar (perlu persetujuan)"), meta ("Penonton · dipakai 1× · sampai 12 Jan 2027 · perlu konfirmasi"), "Salin pesan WhatsApp", expand ⤢, red ✕. New-code form (not submitted): "Penonton | Kontributor", hint "Melihat pohon dan bisa menyarankan koreksi. Data kerabat yang masih hidup tetap pribadi.", "Untuk siapa (opsional)" "Siapa saja di keluarga", "Catatan (opsional)" "mis. untuk keluarga Pakde", "Bisa dipakai" "Tanpa batas", "Berlaku" "30 hari", "Saya konfirmasi setiap orang sebelum bergabung".
4. "Atau undang lewat email": input placeholder "relative@example.com" (English), role select, "Undang".
5. "Pengaturan pohon": "☑ Perubahan kontributor perlu persetujuan saya" + two explanations, "Admin cadangan" select "Tidak ada" + long explanation, "Panggilan keluarga" select "Umum (Indonesia)" + "Ditampilkan di samping hubungan, mis. Eyang atau Ompung. Tiap keluarga bisa berbeda, jadi anggap sebagai panduan."
- One 1670 px scrolling modal holds five different jobs (approve joins, manage roles, invite by code, invite by email, tree settings). Inviting on WhatsApp is copy-only. Tree settings are not where anyone would look for them.

### 3.16 Sharing ("Bagikan pohon" sheet `share-desktop.png`; "Bagikan" links panel `share-links-desktop.png`)

- Top-bar "Bagikan": "Bagikan pohon" / "Siapa pun yang punya tautan bisa melihat pohon ini tanpa masuk. Detail kerabat yang masih hidup tetap dirahasiakan." · URL in a monospace box wrapping over two lines · primary "Kirim ke WhatsApp" (WhatsApp glyph) + "Salin tautan" · links "Tampilkan kode QR" and "Tautan cabang & pencabutan". Simple and good; no preview of the share card the family will see.
- Links panel (palette "Bagikan" or "Tautan cabang & pencabutan"): "Bagikan" / "Buat tautan hanya-baca — untuk seluruh pohon atau satu cabang." · existing link card (badge "seluruh pohon", "Salin tautan", red "Cabut", monospace URL) · "Buat tautan publik hanya-baca" select "Seluruh pohon | Satu cabang" · "Buat tautan". Two different dialogs titled "Bagikan pohon" and "Bagikan" for one job.

### 3.17 Other dialogs and feedback

- Places "Tempat & asal" (`places-desktop.png`): cards per place with a gold bar and count badge, chips "Bapak Rahman · **Birth**", "· **Home village**", "· **Death**", "· **Grave**" (English kind labels from `backend/people/views.py:505` etc., rendered raw at `frontend/components/places/PlacesPanel.tsx:41`).
- Import & export (`data-desktop.png`): "Pindahkan pohon ini masuk atau keluar dengan GEDCOM — standar silsilah." · "Ekspor … Unduh GEDCOM" · "Impor … " with a native file input "Choose File / No file chosen" (English, unstyled).
- Rename (`rename-desktop.png`): "Ganti nama pohon · Nama pohon · Batal · Simpan".
- Archived list (`archived-desktop.png`): "Orang yang diarsipkan / Orang yang dihapus dari pohon. Pulihkan siapa pun untuk mengembalikannya." row "Rina" with a red trash icon (focused first) and "Pulihkan".
- Delete tree (`delete-tree-desktop.png`, `-typed.png`, `-after.png`): alertdialog with red warning icon, "Hapus Uji Coba Edit?", "Ini menghapus permanen 11 orang, 15 hubungan, serta semua foto, cerita, dan riwayatnya — untuk semua orang di pohon ini. Tindakan ini tidak bisa dibatalkan.", "Untuk konfirmasi, ketik **Uji Coba Edit**", input (focused), "Batal · Hapus pohon" (red). Then `/trees` with toast "“Uji Coba Edit” telah dihapus". Good pattern. The count "11 orang" includes the archived person while the header said "10 orang".
- Upgrade sheet (`upgrade-sheet-desktop.png`, from the locked handle "🔒 Orang Tua · batas Gratis"): "Telusuri keluarga lebih jauh" · lock icon "Pohon gratis sampai 4 generasi. Tingkatkan paket untuk menelusuri sampai buyut dan seterusnya. Tidak ada data yang dihapus." · "Semua yang sudah ada di pohon tetap aman. Paket Keluarga berlaku untuk seluruh pohon, dan kerabat bisa ikut patungan." · "Nanti saja · Patungan keluarga · Lihat paket". Kind and clear; the gold locked handle on the canvas is a good affordance.
- Toasts (`toast-desktop.png`, `flow-desktop-disconnect-after.png`): ink pill 44 px, 15 px text, green check for success, "Urungkan" outlined button, ×. They stack bottom-centre (three at once in my flow) on top of the zoom controls, each lives 6 s, and two "Urungkan" buttons on screen are ambiguous (I clicked the first and undid the *older* "Karto Wiryo ditandai telah wafat" instead of the disconnect).

### 3.18 Dark theme (`workspace-desktop-dark.png`, `workspace-desktop-dark-deceased.png`, `edit-person-desktop-dark.png`, `add-child-desktop-dark-several.png`, `proposals-desktop-dark.png`, `dashboard-desktop-dark.png`)

Computed: page #0f1411, cards and panel #171e1a, selected border #5fb38a, highlighted lines #7cc6a1, couple ticks #b8954a, banners #33260f with #f0b45a bold text, primary fill #23764f. Everything renders; no broken surfaces seen. Problems: unhighlighted parent lines #45534a on #0f1411 = 2.29:1; deceased cards differ from living ones only by a faint dashed border; the minimap's cream block becomes olive; the amber "Usulan" button and the two banners still dominate.

### 3.19 Phone workspace (`workspace-phone.png`, `sheet-phone-peek.png`, `sheet-phone-peek-menu.png`, `sheet-phone-expanded.png`, `sheet-phone-expanded-bottom.png`, `add-child-phone*.png`, `add-person-phone.png`, `palette-phone.png`, `topbar-phone-more-menu.png`, `flow-phone-*.png`, `tree-phone-uji1.png`, `tree-phone-uji8.png`, `tree-phone-uji3.png`)

- Layout (Demo Family): top bar 57 px → banners to y 183 ("1 orang menunggu untuk bergabung [Tinjau]", "2 usulan menunggu persetujuan Anda" with "Tinjau sekarang" wrapped below) → view switch + line pill → tree (65 %) → FAB 52×52 at bottom 240 px → zoom bar → bottom sheet peek 176 px (radius 22 top). Canvas visible: y 183–668 = 485 px (57 %).
- Tree at 65 %: names 8.5 px; selected Ahmad flush against the left edge; Citra half cut; Nadia, Budi, Gita off-screen left; two automatic "1 anak" fold pills in a 12-person tree.
- Sheet peek: avatar 44, "Ahmad Rahman", "Lahir 2 Nov 1965 · usia 61 · Anak ke-1 dari 2 bersaudara", "Buka profil ›", crosshair, "⋯"; "KELUARGA INTI … Ubah" cut at the bottom edge; all "＋ Tambah" pills hidden until expanded. "⋯" opens a menu clipped to one item.
- Sheet expanded: 542 px (82 %), no scrim, banners still visible above; panel content identical to desktop.
- FAB opens "Tambah orang" (an unconnected person), not "add a relative of the selected person".
- Forms: see §3.6 (clipped "Tambah detail", "Tahur", 943 px form).
- Structure trees on the phone: Uji 1 – Fatimah and Aisyah cut at the edges, tree name "Uji …"; Uji 8 – the two-line pill "Garis keturunan Mansyur / 59 belum terhubung · lihat semua" **covers the founders' cards** (visual bug, `.tree-line` at `globals.css:2486-2490` wraps with `max-width: calc(100% - 32px)`); Uji 3 – the sheet opens on Agung (alphabetically first) whose card is off-screen, with the wrong-parent suggestion box at the bottom of the peek.
- Throwaway tree on the phone: the sheet showed "Andi" while Andi was inside an automatic "2 anak" fold; unfolding is instant (no motion); after adding a spouse the camera re-framed from 68 % to 65 %, the new spouse pushed Bunga off the right edge, and there was no toast.

### 3.20 Person profile `/trees/1/person/1` (`person-desktop-overview.png`, `-overview-full.png`, `-family.png`, `-timeline.png`, `-photos.png`, `-stories.png`, `-heritage.png`, `-history.png`; phone `person-phone-overview.png`, `-overview-full.png`, `-family.png`)

- Top bar breadcrumb "Silsilah · Pohon saya / Demo Family / Bapak Rahman". Left sticky card: 262×163 initials block "BR" (Fraunces, grey gradient) with a 34 px camera button, h1 "H. Bapak Rahman" (Fraunces 28/500), "“Mbah Kakung”", "1940 – 2015 · usia 75", dashed "Ini saya", facts table (Jenis kelamin Laki-laki · Lahir 12 Mar 1940 · Wafat 1 Jun 2015 · Tempat lahir Klaten · Kampung asal Klaten · Tempat wafat Jakarta · Status Telah wafat), "✎ Ubah detail" (primary), tree icon ("Lihat di pohon"), "⋯".
- Tabs (correct WAI-ARIA): "Ringkasan · Keluarga 3 · Lini masa · Foto · Kisah · Warisan · Riwayat".
- Ringkasan: cards "Catatan" ("Belum ada catatan. Tambah catatan"), "Makam" ("TPU Karet Bivak · Blok AA1 No. 14" + "Arahkan ke makam"), "Peringatan" ("Haul ke-12 · 14 Syakban 1448 H (≈ 22 Jan 2027)", tiles 7 hari 7 Jun 2015 / 40 hari 10 Jul 2015 / 100 hari 8 Sep 2015 / 1000 hari 24 Feb 2018 at opacity .6, note "Dihitung dengan hari wafat sebagai hari pertama. Tanggal Hijriah adalah perkiraan dan bisa bergeser sehari sesuai penetapan setempat."), "Sumber dan versi lain" (+ "Tambah sumber atau versi"), "Keluarga · Lihat semua". Culturally excellent content; faded past tiles fail contrast (2.29:1 labels).
- Keluarga tab: card "Keluarga" with "Ubah hubungan" floating on its own row at the right (misaligned with the heading), rows "Pasangan: Ibu Siti", "Anak: Ahmad Rahman, Dewi Rahman"; "Kalkulator hubungan" with an A–Z select.
- Lini masa: "Lahir 12 Mar 1940 · Wafat 1 Jun 2015 · ＋ Tambah peristiwa hidup".
- Foto: "Belum ada foto. Tambahkan di bawah untuk memulai album." + native "Choose File / No file chosen", caption "Keterangan, mis. Pernikahan 1962", date dd/mm/yyyy, "Unggah".
- Kisah: textarea "Bagikan kenangan atau kisah tentang Bapak Rahman…" + disabled "Kirim kenangan".
- Warisan: "CERITA · Merantau dari Klaten ke Jakarta · demo · Tahun 1962 Bapak berangkat naik kereta dengan satu koper dan alamat seorang paman." + trash icon + "＋ Tambah warisan".
- Riwayat: the pending proposal card, then "Riwayat perubahan" with "demo · 13/12/2026, 13.29.12" and diff lines whose labels are raw keys (`nickname`, `burial_lat`, `burial_lng`, `birth_place`, `burial_plot`, `death_place`, `burial_place`, `origin_place`, `title_prefix`) and raw values (`male`, `1940-03-12`, `2015-06-01`); arrow columns do not align (`ChangeLog`, `frontend/app/trees/[treeId]/person/[id]/page.tsx:51-81`, unmapped keys fall through `FIELD_KEYS[field] ? … : field`, values via `String()`, time via `toLocaleString()` without the app locale).
- Phone: card stacks on top (photo 96 px + name beside it), tabs scroll horizontally with "Foto" cut and no fade cue; content otherwise fine.
- Navigation: back to the tree loses the selection and camera (§1 #20).

### 3.21 Billing, print, reunions

- Billing `/trees/1/billing` (`billing-desktop.png`, `-full.png`, Gratis `billing-desktop-gratis*.png`, phone `billing-phone.png`): "PAKET SAAT INI · Keluarga · Aktif hingga 13 Des 2027" with meters "Orang 12 / Tanpa batas", "Kontributor 1 / Tanpa batas", "Penyimpanan foto 0 KB / 20.0 GB" (bars drawn even for unlimited); "Pilih paket untuk pohon ini / Satu pembayaran untuk seluruh keluarga. Penonton dan kontributor tidak pernah membayar."; "Tahunan [gratis 2 bulan] | Bulanan"; three plan cards Keluarga (outlined green, tag "Paket saat ini", **still "Bayar sekarang"**), Warisan "Rp 1.490.000 sekali bayar · Tersisa 999 dari 1.000", Paguyuban "Rp 2.500.000 / tahun" with a size select; each with "Patungan dengan keluarga"; footer "Selalu gratis di semua paket: mengundang penonton, privasi kerabat yang masih hidup, dan ekspor data (GEDCOM)."; "Riwayat pembayaran · Belum ada pembayaran." Clean and readable.
- Print `/trees/1/print` (`print-desktop.png`, `-full.png`, `print-phone.png`): toolbar "← Kembali · Tips: pilih “Simpan sebagai PDF” di dialog cetak untuk kenang-kenangan. · Cetak / Simpan PDF · Pesan cetak"; sheet "POHON KELUARGA · Demo Family · 12 orang · dibuat 13 Desember 2026", gold rule, the same app cards with truncated subtitles ("Mbah Kakung · 19…") and the tree off-centre. **NEW**: this page throws a hydration error ("Hydration failed because the server rendered text didn't match the client" + "Encountered a script tag while rendering React component"); cause `new Date().toLocaleDateString(undefined, …)` in render (`frontend/app/trees/[treeId]/print/page.tsx:52-56`, server locale ≠ client). On the phone the tree is cut at the left edge of the sheet. It also uses the 100-item lists, so a big tree prints partially.
- Reunions: Demo Family (Keluarga) shows the locked card "Reuni adalah bagian dari paket Paguyuban · Rencanakan acara, kumpulkan RSVP beserta jumlah tamu untuk konsumsi, dan simpan semua reuni di satu tempat untuk seluruh paguyuban. · Lihat paket" (`reunions-desktop.png`); Uji 9 (Paguyuban) shows "Rencanakan reuni" and the empty state "Belum ada reuni mendatang · Rencanakan acara berikutnya dan bagikan ke keluarga." (`reunions-desktop-paguyuban.png`, `reunions-phone.png`).

### 3.22 Empty tree, guided start and the end-to-end editing run (throwaway tree "Uji Coba Edit")

- New tree (`newtree-desktop-modal.png`, `newtree-desktop-typed.png`): "Tanam pohon baru / Beri nama — bisa diganti nanti. · Nama pohon · Batal · Buat pohon", focus in the field, Enter submits; navigation to `/trees/11` in 351 ms.
- Empty tree (`onboarding-desktop.png`): sprout tile, "Mari tanam pohonmu", "Cara termudah adalah mulai dari dirimu sendiri. Lalu tambahkan orang tuamu, dan berkembang dari sana.", primary "Mulai dengan beberapa pertanyaan", ghost "Mulai dari dirimu", white card "1. Tambahkan dirimu · 2. Pilih dirimu, lalu + Orang tua / + Pasangan · 3. Undang kerabat untuk membantu mengisi". Top bar already shows "Usulan" and "Bagikan" for an empty tree.
- Guided start (`guided-desktop-step1..4.png`, `-done.png`, `-after.png`): a 420 px floating card fixed bottom-right (z 40): "LANGKAH 1 DARI 4 · Siapa nama Anda? · Nama * · Laki-laki · Perempuan · Saya isi sendiri · Lanjut" → "Siapa orang tua Anda? · Ayah · Ibu · Lewati · Lanjut" → "Siapa orang tua ayah Anda? · Kakek · Nenek" → "Siapa orang tua ibu Anda?" → "Tiga generasi, selesai · Pilih siapa saja untuk menambah saudara, anak, atau pasangan lewat tombol + di kartunya. · Lihat pohon saya".
  - While step 1 is open the onboarding hero and its "Mulai dengan beberapa pertanyaan" button stay in the middle of the screen (two competing calls to action).
  - From step 2 the card covers the lower part of the docked panel and the zoom controls ("fit" and "keyboard" hidden).
  - No "Sudah wafat" for parents or grandparents (grandparents born ~1920s are created living); "me" is not claimed ("Ini saya" still offered afterwards); no toasts; the panel stays stale (Rudi "Orang tua · ＋ Tambah orang tua" after his parents exist).
  - The done text promises "+ saudara" on the card; the canvas has no sibling handle.
- Feedback after each save (frames `flow-desktop-*-save-{0,150,400,900,1600}ms.png`): at 0 ms the submit reads "Menyimpan…"; by 150 ms the dialog has vanished (no exit animation) and the new card(s) are already in place at the old camera; by 400 ms the camera has snapped (no transition) to a new frame; the new person becomes selected. Camera transforms logged: spouse `translate(200px,14.5px)` → `translate(249.5px,112px)`; children → `translate(180px,112px)`; sibling `translate(81px,14.5px)` → `translate(130.5px,112px)`; edit date and marriage also re-framed. Toasts: none for adds, "Perubahan disimpan" for edits, "Karto Wiryo ditandai telah wafat [Urungkan]", "Rudi Hartono dan Candra tidak lagi terhubung [Urungkan]", "Rina diarsipkan [Urungkan]".
- After disconnecting Candra from Rudi, Candra vanished from the line view without any hint (Dewi got a "👥 +1" badge), while the panel still listed her as Rudi's child.
- Generation limit: after the children were added the tree hit "4/4 generasi"; the canvas handle turned gold "🔒 Anak · batas Gratis" / "🔒 Orang Tua · batas Gratis" and opens the upgrade sheet (good); the PlanMeter grew and truncated the tree name to "Uji C…".

---------------------------------------------------------------------------

## 4. Motion, as measured (what actually moves today)

Measured with `document.getAnimations()` (running only) at ~0/150/400/900 ms after each action; logs in `$S/capture-app/log/frames-*.json`. CSS animations report `linear` per-effect easing in `getTiming()`; their real timing function (from the CSS) is given in brackets.

| Interaction | What moves | Duration / easing | Missing |
|---|---|---|---|
| Hover a card | non-relatives fade (node opacity), relative lines recolour (stroke, stroke-width, opacity) | nodes 180 ms, links 150 ms, `cubic-bezier(0.4,0,0.2,1)` | no lift/tooltip on the hovered card |
| Click / arrow-key select a card | camera glides to centre it; selection border/ring | `transform` 450 ms `cubic-bezier(0.16,1,0.3,1)`; border/box-shadow 150 ms | panel content swaps instantly, then a 1400 ms shimmer skeleton (relatives refetch) every time |
| View switch (Garis/Semua/Leluhur/Keturunan) | segmented button colours | 150 ms | tree swaps instantly; camera glides 450 ms only when the frame changes (Leluhur), otherwise no transition |
| Zoom buttons / fit | camera | 450 ms (code: `setAnimate(true)`) | — |
| Wheel / drag | camera | none (`transition: none`) | wheel zooms instead of panning |
| Collapse all / "N anak" unfold | nothing | — | children pop in/out; camera not adjusted |
| Open any dialog | overlay `fadeIn` + card `dialogIn` (8 px rise, 0.98 → 1) | 160 ms + 200 ms [`cubic-bezier(0.16,1,0.3,1)`] | no exit animation: dialogs vanish |
| Palette | `fadeIn` + `dialogIn` | 160 ms + 160 ms | no exit |
| Docked panel | `panelIn` (12 px slide + fade) on first mount only | 220 ms [ease-out] | no cross-fade between people |
| Phone sheet | `sheetIn` on mount; height between peek/expanded | 240 ms; 280 ms ease-out | no fling, no scrim |
| Save (add/edit/link) | toast `toastIn` (10 px rise) when a toast exists | 220 ms | new cards appear with no transition; camera snaps (`setAnimate(false)`, `TreeView.tsx:547-552`); removed cards vanish; nothing marks what changed |
| Guided start steps | camera glide after step 2 | 450 ms | new cards pop |
| Buttons | press scale 0.98 | 80 ms (code) | — |

Net effect: motion exists for navigation (camera, hover, dialogs), and none exists for the thing users care about most, i.e. seeing *what changed in the family* after a save. Two consecutive jumps (layout pop at ~150 ms, camera snap at ~400 ms) make the result hard to follow (`flow-desktop-children-save-*`).

---------------------------------------------------------------------------

## 5. Clicks and fields per task (measured in the throwaway tree, desktop, owner)

Counts = deliberate pointer actions (a native select = 2: open + pick). Typing is counted as fields.

| # | Task | Clicks | Fields | Dialogs | What the user sees after |
|---|---|---|---|---|---|
| 1 | Create a tree | 2 (＋ Pohon baru, Buat pohon) | 1 | 1 | `/trees/11` in 351 ms; 100–290 ms of "Belum ada orang…", then onboarding |
| 2 | Add yourself via guided start | 3 (Mulai dengan beberapa pertanyaan, Laki-laki, Lanjut) | 1 | floating card | card appears; no toast; not claimed as "me" |
| 3 | Both parents (step 2) | 2 (Ibu field, Lanjut; Ayah is auto-focused) | 2 | — | cards appear, camera glides; panel stays "＋ Tambah orang tua" (stale) |
| 4 | Father's parents (step 3) | 2 | 2 | — | — |
| 5 | Skip mother's side + finish | 2 (Lewati, Lihat pohon saya) | 0 | — | guided total: 5 people, **9 clicks, 5 fields** (focus lands in the first field of each step) |
| 6 | Add a spouse (canvas handle) | 3 (＋ Pasangan, click into Nama because focus is on the tab, Tambah pasangan) (+1 to select the person first) | 1 | 1 | no toast; new spouse selected; camera snaps |
| 7 | Give that marriage a date | 4 (Ubah, ✎ on the chip, date field, Simpan) + full dd/mm/yyyy typing | 1 | 1 | toast "Perubahan disimpan"; camera snaps |
| 8 | Add 3 children at once ("Andi L / Bunga P / Candra L") | 4 (select, ＋ Anak, click textarea, Tambah 3 orang) | 1 | 1 | no toast; Andi selected; two jumps |
| 9 | Add a sibling ("Rina P") | 4 (select, ＋ Tambah saudara in panel, textarea, Tambah saudara) | 1 | 1 | no toast; Rina selected |
| 10 | Set a birth date | 10 (select, ⋯, Ubah detail, day 2, month 2, year 2, Simpan perubahan) | 3 | 1 | toast; camera snaps |
| 11 | Mark deceased (no date) | 3 (select, ⋯, Tandai telah wafat) | 0 | 0 | toast + Urungkan; card greys; panel shows no "wafat" text |
| 12 | Disconnect a child | 3 (select, Ubah, ✕) | 0 | 0 | toast + Urungkan; child vanishes from the line view; panel still lists the child |
| 13 | Archive a person | 3 (select, ⋯, Arsipkan orang) | 0 | 0 | toast + Urungkan; panel blank state |
| 14 | Delete the tree | 3 (⋯, Hapus pohon, Hapus pohon) | 1 (type the name) | 1 | `/trees` + toast "“Uji Coba Edit” telah dihapus" |
| 15 | Phone: add a spouse to the selected person | 4 (unfold "2 anak" 51×18, ＋ Pasangan 62×22, Nama, Tambah pasangan) | 1 | 1 | no toast; zoom 68 → 65 %; neighbour pushed off-screen |
| 16 | Invite a relative by code (counted, not submitted) | ≈6 (⋯, Anggota, scroll, ＋ Buat kode, Buat kode, Salin pesan WhatsApp) + app switch | 0–2 | 1 | copy only, no WhatsApp deep link |

The fastest real paths (spouse 3, children 4) are fine in count; the friction is the focus fix, the missing confirmation, the camera snap, and the hidden second step for marriage data. Editing a date (10) and inviting (≈6 inside a 1670 px modal) are the slow ones.

---------------------------------------------------------------------------

## 6. Concrete visual bugs (numbered, for the plan writers)

| ID | Bug | Screen | Cause (file:line) |
|---|---|---|---|
| V1 | Merge conflict values invisible; only radios visible | `merge-desktop-radios-2x.png` | `globals.css:324-336` (`input{width:100%}`) + `:2801` (`flex-shrink:0`); `MergeForm.tsx:251-262` |
| V2 | Tree cards render over the amber banners when panned up | `panel-desktop-ghost.png` | `.ws-canvas` `globals.css:1392-1398` and `.tree-canvas` `:562-571` (no `overflow:hidden`, `z-index:1`) |
| V3 | Ghost-proposal panel unpadded: eyebrow clipped, "Peremp/uan", dates wrap | `panel-desktop-ghost.png` | `.panel-proposal` `globals.css:2200`; `page.tsx:472-483` |
| V4 | "1 usulan perubahan untuk orang ini · Lihat" collides with the panel close icon | `panel-desktop-more-menu.png` | `page.tsx:486-496`; `.ws-panel-close` `globals.css:1449` |
| V5 | Marriage status control wraps 2 + 1 | `marriage-desktop-segmented-2x.png` | `.segmented` 2-col grid `globals.css:1851-1860`; `MarriageForm.tsx:58` |
| V6 | Edit-mode spouse chip truncates the name to "N.." | `panel-desktop-editmode-chip-2x.png` | chip with note + two 21–24 px icons, `PersonDetailPanel.tsx:464-494` |
| V7 | "+" handles sit on the sibling bus/drops; "Orang Tua" placed under the card | `workspace-desktop-handles-2x.png` | `.tree-adds { top: calc(100% + 14px) }` `globals.css:2388`; `TreeView.tsx:1194-1234` |
| V8 | Card sublabels truncated at 104 px ("Mbah Kakung · 19…", "Menunggu perse…"); a "−" toggle on the bottom edge of every parent's card | `workspace-desktop.png` | card 184 px, `.tree-node-toggle` `globals.css:733-764` |
| V9 | Minimap covers tree cards (Hana hidden) | `panel-desktop-more-menu.png` | `.tree-minimap` `globals.css:660` (no canvas inset) |
| V10 | Collapse-all leaves the camera; content stranded under chrome, panel shows a hidden person | `controls-desktop-collapsed.png` | `TreeView.tsx:547-552` (re-frame ignores folds) |
| V11 | Phone: wrapped line pill covers the founders (Uji 8) | `tree-phone-uji8.png` | `.tree-line` `globals.css:2486-2490` |
| V12 | Phone spouse dialog clips "Tambah detail" to "mbah detail" | `flow-phone-spouse-form.png` | `.form-actions` `globals.css:1730` (no wrap); `AddRelativeForm.tsx:414-427` |
| V13 | Phone "Tambah orang": "Tahur", "Setelah" alone on a row, 3-line footer note | `add-person-phone.png` | `.pf-date-selects` `globals.css:2811`; `.pf-actions` `:2744` |
| V14 | Long forms show content under the sticky footer | `edit-person-desktop-1.png`, `-2.png`, `add-person-phone.png` | sticky footer inside a card that does not scroll; overlay scrolls (`globals.css:1689-1715, 2744`) |
| V15 | Phone sheet "⋯" menu clipped to one item | `sheet-phone-peek-menu.png` | `.ws-panel.sheet { overflow:hidden }` `globals.css:1456-1470`; `PersonDetailPanel.tsx:229` |
| V16 | ⌘K palette opens behind an open modal | `palette-desktop-over-modal.png` | `page.tsx:177-179`; palette rendered inline |
| V17 | Dashboard initials bubbles cut each other's second letter | `dashboard-desktop-faces-3x.png` | `.faces .avatar { margin-left:-8px }` `globals.css:801-809` |
| V18 | "Paket & pembayaran" wraps in the top-bar menu | `topbar-desktop-more-menu.png` | menu item hint ("Keluarga") steals width |
| V19 | Toast stack covers the zoom controls; ragged × positions; two "Urungkan" at once | `flow-desktop-disconnect-after.png` | toasts container `globals.css:1940-1960` |
| V20 | Guided float covers panel and zoom controls; onboarding hero + its CTA stay visible behind step 1 | `guided-desktop-step1-filled.png`, `guided-desktop-step2.png` | `.guided-float` `globals.css:2415-2419`; `page.tsx:693-711, 811-822` |
| V21 | False empty state while loading ("Belum ada orang…", title "…", avatar "?") | `onboarding-desktop-0ms.png` | `page.tsx:693` + `TreeView.tsx:836` |
| V22 | Print: hydration error, tree off-centre, truncated subtitles, cut on phone | `print-desktop.png`, `print-phone.png` | `print/page.tsx:52-56` |
| V23 | Profile "Keluarga": "Ubah hubungan" sits alone on a row under the heading | `person-desktop-family.png` | profile family card header |
| V24 | Profile "Riwayat": raw keys/values, misaligned arrow column | `person-desktop-history.png` | `person/[id]/page.tsx:51-81` |
| V25 | Places: English kind labels | `places-desktop.png` | `backend/people/views.py:505` (and siblings), `PlacesPanel.tsx:41` |
| V26 | Native file inputs "Choose File / No file chosen" | `person-desktop-photos.png`, `data-desktop.png` | unstyled `<input type=file>` |
| V27 | Native radios in browser blue inside a green UI | `merge-desktop-radios-2x.png` | `accent-color` only on `.check input[type=checkbox]` `globals.css:918-922` and `.print-option input` `:2127` |
| V28 | Phone profile tabs overflow with no scroll cue ("Foto" cut) | `person-phone-overview.png` | tablist `overflow-x:auto`, scrollWidth 616 vs 358 |
| V29 | Phone tree name truncated to "De…" / "Uji …" | `workspace-phone.png`, `tree-phone-uji1.png` | top bar crumbs |
| V30 | Deceased person without dates: panel and card show no deceased text | `flow-desktop-deceased-after.png` | life line builder `PersonDetailPanel.tsx:84-93` |
| V31 | Past "Peringatan" tiles at opacity .6 (labels 2.29:1) | `person-desktop-overview.png` | `.remember-days li.past` |
| V32 | Billing: current plan still says "Bayar sekarang"; meters drawn for "Tanpa batas" | `billing-desktop-full.png` | billing page |
| V33 | Dashboard rows misalign when names wrap (badges and meta shift) | `dashboard-desktop.png` | card content flow |
| V34 | Pedigree: long thin gold spouse rules across empty space; a dangling stem above Anton in the cousin-marriage pedigree | `view-desktop-leluhur-hana.png`, `tree-desktop-uji6-leluhur-fikri.png` | `computePedigreeLayout` (`lib/tree-layout.ts:746-904`) |
| V35 | Cards end up under the docked panel (Cahaya after auto-fit in Uji 5; Khadijah after selecting Aisyah in Uji 1) | `tree-desktop-uji5.png`, `panel-desktop-uji1-aisyah.png` | fit/centre width vs panel inset |
| V36 | Empty panel = 340×816 blank card with a mouse icon | `flow-desktop-archive-after.png` | `page.tsx:532-537` |

---------------------------------------------------------------------------

## 7. Family structures as the current UI shows them (seeded trees)

| Structure | Tree | Canvas | Panel | Verdict |
|---|---|---|---|---|
| Two marriages, the first ended (Ahmad: Nadia 1990–2001, Rina 2003–) | Demo | Nadia · Ahmad · Rina, one bus per couple, good | "Nadia ke-1 · 1990–2001", "Rina ke-2 · 2003–"; no "cerai"/"berakhir" because `end_reason` is empty; ex and current look the same | New child defaults to **both** wives ("JUGA ANAK DARI ☑ Nadia ☑ Rina") |
| Half siblings (Eka, Fajar vs Budi, Citra) | Demo | separate buses, good | "Budi **tiri**", "Citra **tiri**"; "Anak ke-1 dari 2 bersaudara" counts only one mother's children; both Eka and Fajar get "SARAN HUBUNGAN · Tambahkan **Nadia** sebagai orang tua" (their father's ex-wife) | wrong term + wrong suggestion, in the repo's own demo data |
| Adopted child (Fajar) | Demo | dashed drop | nothing | adoption invisible in text |
| Married-in spouse, no parents (Gita) | Demo | fine | "＋ Tambah orang tua" | fine |
| Pending child (Kirana) | Demo | amber dashed ghost + dashed drop | proposal card (layout broken in the panel) | strong concept |
| Polygamy: 3 concurrent wives + a wife's late first husband | Uji 1 | "Siti Aminah · Abdullah · Fatimah · Umar · Khadijah": Umar between two of Abdullah's wives; Yusuf (Umar's son) among Abdullah's children; 60 % zoom | wives alphabetical with "ke-2/ke-3/ke-1"; Aisyah offered "Tambahkan Fatimah / Khadijah sebagai orang tua", Hasan offered Siti Aminah, Khadijah and Umar, Yusuf offered Abdullah; every half-sibling "tiri" (`panel-desktop-uji1-aisyah.png`) | adjacency reads wrong; order wrong; stepmothers offered as mothers |
| Divorce, both remarry, a widower | Uji 2 | default line of Ani Wulandari | Eko: "Tambahkan Citra Dewi…" and "Tambahkan Dodi Hermawan… sebagai orang tua"; "Fajar Santoso tiri", "Gita Hermawan tiri" | stepparents offered as parents |
| Turun ranjang + two brothers × three sisters | Uji 3 | default line "Pak Harjo" (wife's father); brothers' parents behind "+2"; Tuti and Slamet adjacent without a tick (reads as a couple) | Agung: "Tambahkan Tuti sebagai orang tua"; "Yanti tiri" | wrong suggestion; ambiguous adjacency |
| Adopted with known birth parents + foster child | Uji 4 | adoptive couple with dashed drops; birth parents not drawn in the line view | Putri: 4 parents with no kandung/angkat label; Rudi (foster) counted as a sibling | ambiguous |
| Twins, triplets, infant death, scrambled ids | Uji 5 | children in correct birth order (Rama, Shinta, Aqila, Aqil, Aqsa, Bima, Cahaya); no twin/triplet grouping; "Cahaya 2012 – 2012" greyed and half hidden under the panel | children alphabetical (Aqil, Aqila, Aqsa, Bima, Cahaya, Rama, Shinta) | canvas right, panel wrong |
| First-cousin marriage (pedigree collapse) | Uji 6 | "Semua" at 100 % fine; Fikri's "Leluhur" draws Mbah Sastro & Sumi once above Bambang and a stem to nothing above Anton; Lina's parents as "belum diisi"; 63 % | "Kakek-nenek · 4" | collapse not shown, dangling line |
| Single parent; stepfather without an edge; no-gender person | Uji 7 (Gratis) | Ilham pedigree "Ayah belum diisi [＋ Isi]" (good); Ade neutral avatar | Bayu: "Tambahkan **Yanto** sebagai orang tua" (stepfather); "Salsa tiri" | wrong suggestion again |
| Wide (12 children) / deep (8 generations) | Uji 8 / Uji 9 | broken by the 100-item cap | panel opens on an off-screen alphabetically-first person | unusable |

The wrong-suggestion pattern appears in 4 of the 8 hand-built structure trees (Uji 1, 2, 3, 7) and in the demo tree itself, always in the most prominent box at the top of the panel: the rule "a spouse of your parent who is not your parent is probably your missing parent" (`page.tsx:214-231`) fires exactly in remarriage, polygamy and turun ranjang, which are common in Indonesian families.

---------------------------------------------------------------------------

## 8. What already works well (keep it)

- The warm evergreen + brass palette, Fraunces for names/titles and Inter for UI: calm, culturally neutral, reads as "heritage" without kitsch. The user likes the green; it carries well into dark mode.
- Copy with real cultural depth: "Mari tanam pohonmu", "Tiga generasi, selesai", "Tips: tulis L atau P setelah nama…", "Alm./Almh.", precision chips "Pasti · Tahun saja · Sekitar · Sebelum · Setelah", "Haul ke-12 · 14 Syakban 1448 H", "7/40/100/1000 hari", "Arahkan ke makam", "Kampung asal", "Gelar di depan nama", "Panggilan keluarga: Jawa/Sunda/Batak Toba/Minangkabau/Bugis", "Sumbernya? mis. Kartu Keluarga, cerita Nenek".
- Several-names-at-once with per-row L/P/Wafat chips and shorthand parsing: genuinely fast.
- Proposal review cards (diff with strike → green, author note, "Ubah lalu setujui", "Simpan sebagai versi lain") and ghost people on the canvas.
- Merge dialog structure and safety blocks; type-to-confirm tree deletion; undo toasts on reversible actions.
- Gold locked handle "🔒 Anak · batas Gratis" + the kind upgrade sheet ("Tidak ada data yang dihapus.").
- Keyboard tree navigation with a clear double focus ring; correct ARIA tabs on the profile page.
- The share sheet (one primary "Kirim ke WhatsApp").
- Leluhur placeholders "Ayah belum diisi / Ibu belum diisi · ＋ Isi".
- Hover highlighting of a person's family lines.

---------------------------------------------------------------------------

## 9. Implications for the redesign (from what I saw, not a plan)

1. Readability floor on the canvas: never open below ~85 % on desktop / ~80 % on phones; show one generation band fully and let people pan; larger card type (name ≥ 14 px at 100 %); full sublabels (two lines) instead of truncation.
2. One feedback grammar for every save: keep the camera, animate the inserted cards into their slots (FLIP), draw new lines once, pulse the changed card, and always toast with "Urungkan" (one toast at a time, above the zoom bar/sheet).
3. Panel = live and the editing hub: re-derive relatives from the loaded edges on every change; visible primary "Ubah"; marriage/adoption/half-sibling meta as text on chips ("cerai 2001", "angkat", "seayah"); spouses in marriage order, children in birth order (grouped by mother when several).
4. Relative composer that understands structures: child → choose which marriage (default the current one), "Kandung/Angkat"; spouse → status of earlier marriages; sibling → "Kandung/Seayah/Seibu"; never suggest a step-parent as a parent (ask "Ibu tiri?" instead).
5. Canvas affordances placed by meaning: "＋ Orang tua" above the card, "＋ Pasangan" beside, "＋ Anak" below, "＋ Saudara" at the side; 44 px touch targets on phones; no handles on lines; no "−" on every card (fold control only on couples with children).
6. Chrome that never covers the tree: clip the canvas, inset the fit by panel/minimap/controls, merge the two banners and the "Usulan" button into one inbox control, keep the line pill to one line.
7. Phone-native: bottom-sheet dialogs with sticky actions above the keyboard, 16 px inputs, menus as action sheets, pinch-zoom, two-finger pan, contextual FAB ("＋ Kerabat Ahmad"), and the selected person always visible above the sheet.
8. Indonesian by default and one voice ("Anda"); no raw keys/English from the backend.
9. Fix the 100-item cap before any visual work is judged on Uji 8/9.

---------------------------------------------------------------------------

## 10. Screenshot index (`$(round-1 screenshot, not in the repo)`, 1440×900 or 390×844, DSF 1)

Dashboard: `dashboard-desktop.png`, `dashboard-desktop-full.png`, `dashboard-desktop-faces-3x.png`, `dashboard-desktop-dark.png`, `dashboard-phone.png`, `dashboard-phone-full.png`, `newtree-desktop-modal.png`, `newtree-desktop-typed.png`, `newtree-desktop-open-{0,150,400}ms.png`.

Workspace default + chrome: `workspace-desktop.png`, `workspace-desktop-handles.png`, `workspace-desktop-handles-2x.png`, `workspace-desktop-hover.png`, `workspace-desktop-hover-{0,150,400}ms.png`, `topbar-desktop-more-menu.png`, `topbar-desktop-add-menu.png`, `topbar-desktop-tree-switcher.png`, `topbar-desktop-occasions.png`, `topbar-desktop-account-menu.png`, `controls-desktop.png`, `controls-desktop-shortcuts.png`, `controls-desktop-zoomed-in.png`, `controls-desktop-collapsed.png`, `controls-desktop-fit.png`, `minimap-desktop.png`, `canvas-desktop-keyboard-focus.png`, `motion-desktop-select-{0,150,400}ms.png`, `workspace-desktop-gratis.png`, `workspace-desktop-gratis-full.png`.

View modes: `view-desktop-garis.png`, `view-desktop-semua.png`, `view-desktop-leluhur.png`, `view-desktop-leluhur-hana.png`, `view-desktop-keturunan.png` (Bapak Rahman selected), switch frames `view-desktop-{semua,leluhur,garis}-switch-{0,150,400}ms.png`, `view-desktop-garis-reclick-switch-{0,150,400}ms.png` (re-click of the active "Garis keturunan").

Structure trees: `tree-desktop-uji1.png`, `-uji2.png`, `-uji3.png`, `-uji4.png`, `-uji5.png`, `-uji6.png`, `-uji6-leluhur-fikri.png`, `-uji6-semua.png`, `-uji7-bayu.png`, `-uji7-leluhur-ilham.png`, `-uji8.png`, `-uji8-semua.png`, `-uji9.png`; `panel-desktop-uji2-eko.png`, `panel-desktop-uji4-putri.png`; phone `tree-phone-uji1.png`, `tree-phone-uji3.png`, `tree-phone-uji8.png`.

Panel: `panel-desktop-deceased.png`, `panel-desktop-more-menu.png`, `panel-desktop-editmode.png`, `panel-desktop-editmode-chip-2x.png`, `panel-desktop-ghost.png`, `panel-desktop-uji1-aisyah.png` (wrong "Saran hubungan"; Khadijah's card under the panel).

Add / edit forms: `add-parent-desktop.png`, `add-parent-desktop-full-parents.png`, `add-parent-desktop-open-{0,150,400}ms.png`, `add-spouse-desktop.png`, `add-spouse-desktop-existing.png`, `add-child-desktop.png`, `add-child-desktop-several.png`, `add-child-desktop-related-name-no-lookalike.png` ("Citra" typed; no lookalike box because Citra is already a child), `add-child-desktop-dark-several.png`, `add-sibling-desktop.png`, `add-person-desktop.png`, `edit-person-desktop-1.png`, `-2.png`, `-3.png`, `edit-person-desktop-dark.png`, `marriage-desktop.png`, `marriage-desktop-cerai.png`, `marriage-desktop-segmented-2x.png`, `change-parents-desktop.png`, `birth-order-desktop.png`, `merge-desktop.png`, `merge-desktop-compare.png`, `merge-desktop-compare-bottom.png`, `merge-desktop-radios-2x.png`, `connect-desktop.png`.

Palette, proposals, members, sharing, misc dialogs: `palette-desktop-meta.png`, `palette-desktop-meta-open-{0,150,400}ms.png`, `palette-desktop-ctrl.png`, `palette-desktop-query.png`, `palette-desktop-nickname.png`, `palette-desktop-over-modal.png`, `proposals-desktop.png`, `proposals-desktop-2.png`, `proposals-desktop-history.png`, `proposals-desktop-dark.png`, `members-desktop.png`, `members-desktop-2.png`, `members-desktop-3.png`, `members-desktop-new-code.png`, `share-desktop.png`, `share-links-desktop.png`, `places-desktop.png`, `data-desktop.png`, `rename-desktop.png`, `archived-desktop.png`, `upgrade-sheet-desktop.png`, `delete-tree-desktop.png`, `delete-tree-desktop-typed.png`, `delete-tree-desktop-after.png`, `toast-desktop.png`.

Dark: `workspace-desktop-dark.png`, `workspace-desktop-dark-deceased.png`, `edit-person-desktop-dark.png`, `add-child-desktop-dark-several.png`, `proposals-desktop-dark.png`, `dashboard-desktop-dark.png`.

Phone workspace: `workspace-phone.png`, `workspace-phone-default-locale.png` (English first visit), `sheet-phone-peek.png`, `sheet-phone-peek-menu.png`, `sheet-phone-expanded.png`, `sheet-phone-expanded-bottom.png`, `add-child-phone.png`, `add-child-phone-several.png`, `add-person-phone.png`, `palette-phone.png`, `topbar-phone-more-menu.png`, `fold-pill-phone-2x.png`.

Onboarding and the throwaway-tree run: `onboarding-desktop.png`, `onboarding-desktop-{0,150,400,1200}ms.png`, `guided-desktop-open-{0,150,400}ms.png`, `guided-desktop-step1.png`, `-step1-filled.png`, `-step1-save-{0,150,400,900}ms.png`, `-step2.png`, `-step2-filled.png`, `-step2-save-*.png`, `-step3.png`, `-step3-save-*.png`, `-step4.png`, `-done.png`, `-after.png`; `flow-desktop-spouse-form.png`, `-spouse-save-{0,150,400,900,1600}ms.png`, `-spouse-after.png`, `flow-desktop-children-form.png`, `-children-save-*.png`, `-children-after.png`, `flow-desktop-sibling-form.png`, `-sibling-save-*.png`, `-sibling-after.png`, `flow-desktop-edit-date.png`, `-edit-save-*.png`, `-edit-after.png`, `flow-desktop-deceased-{0,150,400,900}ms.png`, `-deceased-after.png`, `flow-desktop-marriage-form.png`, `-marriage-save-*.png`, `-marriage-after.png`, `flow-desktop-disconnect-{0,150,400,900}ms.png`, `-disconnect-after.png`, `-disconnect-undone.png` (undo hit the older toast), `flow-desktop-order-form.png`, `flow-desktop-archive-after.png`, `flow-desktop-final.png`; phone `flow-phone-start.png`, `flow-phone-unfold-{0,150,400}ms.png`, `flow-phone-unfolded.png`, `flow-phone-spouse-form.png`, `flow-phone-spouse-save-{0,150,400,900}ms.png`, `flow-phone-spouse-after.png`.

Profile and other pages: `person-desktop-overview.png`, `-overview-full.png`, `-family.png`, `-timeline.png`, `-photos.png`, `-stories.png`, `-heritage.png`, `-history.png`, `person-phone-overview.png`, `-overview-full.png`, `-family.png`, `billing-desktop.png`, `-full.png`, `billing-desktop-gratis.png`, `-full.png`, `billing-phone.png`, `print-desktop.png`, `-full.png`, `print-phone.png`, `reunions-desktop.png`, `-full.png`, `reunions-desktop-paguyuban.png`, `-full.png`, `reunions-phone.png`.

---------------------------------------------------------------------------

## 11. Reproduction

- Harness: `$S/capture-app/h.py` (`Session(phone=False, theme="light", user="demo", locale="id")`, `.go()`, `.shot()`, `.styles()`, `.animations()`, `.frames(name, action, times)`).
- Scripts in order: `c01_dashboard.py`, `c02_ws_default.py`, `c03_ws_hover.py`, `c04_addrel.py`, `c05_edit.py`/`c05b_edit.py`, `c06_forms.py`, `c07_palette.py`, `c08_panels.py`, `c09_views.py`, `c10_views2.py`, `c11_wide.py`, `c12_dark.py`, `c13_phone.py`, `c14_person.py`, `c15_pages.py`, `c16_new_tree.py` (creates "Uji Coba Edit"; refuses if it exists), `c17_guided.py`, `c18_edit_flows.py`, `c19_edit_flows2.py`, `c20_more.py`, `c21_phone_flow.py`, `c22_final_delete.py` (deletes the throwaway tree via the UI), `c23_structures.py`. Run with `python3 <script>` from `$S/capture-app`. Scripts 16–22 write to the database (only to the throwaway tree); everything else is read-only.
- Logs: `$S/capture-app/log/*.json` (DOM text, computed styles, frame timings, animations).
- Stack state after this stage: servers still running, `silsilah_review` has the 10 seeded trees exactly as listed in `$S/stack/STACK.md` (my tree id 11 deleted; tree ids of later creations will continue from 12). Seeded data untouched (no saves in trees 1–10). Repo working tree untouched.
