# Capture: how the CURRENT tree renderer draws each family structure

Stage: capture-structures (read-only). Date: 2026-12-13.

- Screenshots (153 PNG files) are in `(the design session's scratch folder, not in the repo)/shots/current/structures/`. File names follow `<tree-id>-<view>[-<state>].png`, where the tree id is the database id (01 = Demo Family, 02 = Uji 1, …, 10 = Uji 9).
- Raw geometry: for every screenshot, `(the design session's scratch folder, not in the repo)/structs/geo/<same-name>.json` holds every card position, couple line and link path read from the DOM, and `<same-name>.txt` holds the automatic geometry check plus the side-panel text.
- Contact sheets used for review are in `(the design session's scratch folder, not in the repo)/structs/montage/`.
- Scripts are in `(the design session's scratch folder, not in the repo)/structs/`: `lib.py`, `run.py`, `analyze.py`, `zoom.py`, `big.py`, `zoom_search.py`, `perf.py`, `perf2.py`, `phone.py`, `phone_full.py`, `asis_views.py`.
- I looked at every one of the 153 PNGs: about 45 at full size and the rest in 2×2 contact sheets (each tile 720×450) or phone strips at 1:1. Wherever a sheet showed something worth checking, I opened the full-size file or a crop.

Repo paths below are relative to `the repo`.

---------------------------------------------------------------------------

## 0. TL;DR

The renderer is good at the "plain" cases: a monogamous family, one remarriage, a married-in spouse with no parents, a single parent, twins in the right birth order, a deceased infant and an unknown gender all render correctly. The pedigree view ("Leluhur") draws missing parents well, as dashed "Ayah belum diisi" / "Ibu belum diisi" boxes with an "Isi" button.

It is not flawless. In order of severity:

1. **Polygamy draws the wrong parents (FAIL).** In "Uji 1 · Poligami" the row reads `Siti Aminah | Abdullah | Fatimah | Umar | Khadijah`.
   - The third wife, Khadijah, is not beside her husband. The Abdullah = Khadijah couple line (410 px) runs *behind* Fatimah and Umar.
   - The stem for Khadijah's children (Zainab, Ali, Ibrahim) starts at world x = 959.75. That is exactly the Fatimah–Umar junction (gap 952.75–966.75), the same x as Fatimah+Umar's own stem.
   - Result: Zainab, Ali and Ibrahim read as children of Fatimah and her late first husband Umar.
   - In "Keturunan" for Abdullah the same stem drops out of the bottom of Fatimah's card and is highlighted green. Screenshots: `02-garis-zoom-polygamy-row.png`, `02-keturunan-abdullah-zoom-khadijah-stem.png`.
2. **A child with four parent edges floats free (FAIL).** This is an adopted child whose unmarried biological parents are also in the tree.
   - In "Semua" Putri's stem starts in empty space between Tono and Nur Fadilah, at world (499.5, 112). No line joins it to any of her four parents.
   - Tono and Sari, the unmarried biological parents, stand alone with no line at all.
   - "Leluhur" silently drops the biological parents (`.slice(0, 2)`).
   - Screenshots: `05-semua-zoom-four-parents.png`, `05-leluhur-putri-rahmawati.png`.
3. **The editor shows only the first 100 people and relationships (CRITICAL, data).** The lists are paginated and the frontend ignores the next pages.
   - Uji 8 (122 people) shows "100 orang" and "59 belum terhubung · lihat semua".
   - Uji 9 (595 people) shows one card, "Atmopranoto ± 1866 – 1933", and "99 belum terhubung · lihat semua". "Semua" there is 100 cards in a single row, 24,832 px wide, with no lines.
   - The side panel's relatives come from an unpaginated endpoint, so the panel contradicts the canvas. For example, Atmopranoto's panel lists a spouse and two children while the canvas shows him alone.
   - To judge the renderer itself, I also captured trees 9 and 10 with the list responses merged in the browser, which simulates the fix (`*-full-*` files).
4. **Two brothers who married sisters give crossing, parallel bars (FAIL in "Semua").** In Uji 3 the Harjo bar (y = 148, x 184→980) and the Karto bar (y = 162, x 382→881) run 14 px apart over 500 px. The Karto stem crosses the Harjo bar, and Tuti's drop crosses the Karto bar. Screenshot: `04-semua-zoom-crossing-bars.png`.
5. **Cousin marriage in "Leluhur" (FAIL).** The shared grandparents (Mbah Sastro & Mbah Sumi) are drawn once, above Bambang. Anton gets a dangling stem from (140, 80) going up into empty space, and the couple line Sastro = Sumi is emitted twice in the DOM. Screenshot: `07-leluhur-fikri-zoom-collapse.png`.
6. **No relationship cues on the canvas at all.**
   - Divorce, widowhood (`end_reason`), marriage order and marriage years are never drawn. Every couple line is the same 2 px gold `#c19a45`.
   - Adoption and fostering look identical: a dashed drop, `stroke-dasharray: 4 4`.
   - Twins and triplets, unknown parents and cousin marriage have no cue. Step-relations are not modelled.
7. **Selecting a parent merges the families visually.**
   - The add-handle row ("+ Orang Tua", "+ Pasangan", "+ Anak") sits 14–38 px under the selected card. The sibling bar is drawn at +36 px, so the handles cover the bar.
   - For a remarried person, both marriages' bars are highlighted green on the same y, and the gap between them is hidden under the handles, so the two families look like one (Ahmad, Ani, Budi, Dodi, Murti).
8. **The side panel misleads on the same structures.**
   - "Saran hubungan" offers to make every step-parent a parent, ignoring marriage dates and `end_reason`: "Tambahkan Abdullah sebagai orang tua" for Yusuf, "Tambahkan Sri sebagai orang tua" for Yanti, "Tambahkan Budi Santoso … / Ina Marlina sebagai orang tua" for Gita, and so on.
   - Relatives are listed alphabetically, not by birth or marriage order.
   - Half-siblings are labelled "tiri".
   - A spouse chip with a long note loses the spouse's *name* entirely: "U  ke-1 · 1946–1949 · cerai mati".
9. **Wide and deep trees cannot be read.**
   - "Sesuaikan layar" bottoms out at 15 % (`MIN_K`). Uji 8 is still 11,626 px wide after auto-fold (12,590 px fully expanded). Uji 9 expanded is 44,985 × 1,140 px.
   - The default desktop framing is 60–68 % for even 9–16-person trees, which renders names at 7.8–8.8 px.
   - On a 390 px phone even 11–12-person trees auto-fold their 4th generation (Hana, Fikri), and "Semua" fits at 21–40 %.
10. **600-person performance (dev build).**
    - First cards are painted 458–565 ms after navigation with full data, auto-folded to 38 cards.
    - After "Perluas semua" there are 595 cards and 6,996 DOM elements, and a drag updates the canvas only **14.5 times per second**: 90 pointer moves took 6.22 s, with frames up to 267–317 ms.
    - With 38 folded cards the same drag gives 49 updates/s.

Verdict per structure (details in §4):

| # | Structure | Where seeded | Verdict |
|---|---|---|---|
| 1 | Monogamous couple + children | Uji 5, Demo, Uji 6 | PASS (nits) |
| 2 | Remarriage after a spouse died | Uji 2 (Dodi), Uji 1 (Fatimah), Uji 3 (Joko), Uji 9 (Murti, Supomo) | PARTIAL |
| 3 | Divorce, both ex-spouses remarry (blended) | Uji 2 | PARTIAL |
| 4 | Polygamy, 3 concurrent wives + a wife's child from an earlier husband | Uji 1 | **FAIL** |
| 5 | Turun ranjang (widower marries late wife's sister) | Uji 3 | PARTIAL |
| 6 | Two brothers marry two sisters | Uji 3 | **FAIL** in Semua, PARTIAL in Garis |
| 7 | Unmarried parents (no spouse edge) | Uji 4 (Tono + Sari) | **FAIL** |
| 8 | Single known parent | Uji 7 (Ilham, Rizal) | PARTIAL |
| 9 | Person with no parents in tree | Demo (Gita), Uji 7 (Wahyu, Yuni, Hendro, Yanto) | PASS |
| 10 | Adopted child whose birth parents are also in tree | Uji 4 (Putri) | **FAIL** |
| 11 | Foster / raised child | Uji 4 (Rudi), Demo (Fajar, adopted) | PARTIAL |
| 12 | Step-child (spouse's child, no edge) | Uji 1 (Yusuf), Uji 2 (Hendra, Eko/Dian), Uji 7 (Bayu) | PARTIAL |
| 13 | Twins, triplets, birth order | Uji 5 | PARTIAL (order PASS, no cue) |
| 14 | Child who died in infancy | Uji 5 (Cahaya) | PASS (nits) |
| 15 | Cousin marriage (pedigree collapse) | Uji 6 | PARTIAL (Semua); **FAIL** (Leluhur) |
| 16 | Married-in spouse whose parents/siblings are in tree | Uji 6 (Wulan), Uji 3 (sisters) | PARTIAL |
| 17 | Very wide family (12 children) | Uji 8 | **FAIL** |
| 18 | Deep lineage (8 generations) | Uji 9 | **FAIL** as shipped; PARTIAL with full data |
| 19 | Unknown gender | Uji 7 (Ade) | PASS |
| 20 | ~600 people (performance) | Uji 9 | **FAIL** as shipped; PARTIAL with full data |

---------------------------------------------------------------------------

## 1. Method

- **Stack.** Local stack from `(the design session's scratch folder, not in the repo)/stack/STACK.md`: Next 16.4.6 `next dev` on :3100 and Django on :8100, database `silsilah_review`. Every server and the database stayed up for the whole run.
- **Browser.** Python Playwright 1.44 (sync API) driving the cached headless shell `chromium_headless_shell-1259` (Chromium 160.0.8195.19).
  - Locale `id-ID`, header `Accept-Language: id-ID,id;q=0.9`, `color_scheme` light.
  - Desktop 1440×900 and phone 390×844 (`is_mobile`, `has_touch`), device scale factor 1.
- **Sign-in.** Exactly as briefed:
  1. `POST /api/auth/login/` as `demo`.
  2. Open `http://localhost:3100/login` once.
  3. Run `localStorage.setItem('silsilah_token', …)`, plus `silsilah_locale = "id"` and `silsilah_theme = "light"`.
  4. Navigate.
  - Before each tree, any `silsilah_line_<id>` and `:folds` keys were removed, so every tree opened in its default state.
- **Waiting.** Before each screenshot: `networkidle` + `document.fonts.ready` + 750–900 ms for the 0.45 s camera transition. The Next dev badge was hidden with `nextjs-portal{display:none!important}`. The mouse was parked at (720, 2) before each shot so hover dimming never shows.
- **Per tree.**
  1. Default view as opened, then "Sesuaikan layar".
  2. "Semua" + fit.
  3. Each key person clicked in "Garis keturunan", or in "Semua" if they are not in the line, captured with the docked panel.
  4. "Leluhur" and "Keturunan" for the key people.
  5. Zooms on problem areas: wheel-zoom around the area, drag it to the middle, clip the canvas region.
  6. Phone captures of the default view and "Semua" + fit.
- **Selection.** Done with `element.click()` on the card. This is the same React handler as a real click, but it does not move the pointer. For the big trees I used the ⌘K palette (`Control+K`, type, Enter), which calls `focusPerson`. That centres the person and auto-unfolds their line.
- **Geometry check (`analyze.py`).** After every capture the page's DOM was read: every `.tree-node-slot` left/top (world coordinates), every `svg.tree-links > line` (couple lines) and every `svg.tree-links > g > path` (stem, bar and drops). The check compared this geometry with the API data and flagged:
  - cards that overlap;
  - couple lines that run behind another card;
  - stems that start under a card that is not a parent, or in empty space;
  - vertical/horizontal crossings between families, and stems crossing couple lines;
  - collinear bars;
  - children out of birth order;
  - spouse order versus marriage date;
  - children drawn on the same row as, or more than one row below, their parent;
  - ended marriages drawn like current ones.
  - Couple checks only count lines that are really in the DOM. For the paginated "as-is" views, edges the frontend never received are reported as "edge not loaded".
- **Read-only.**
  - No save or submit was performed. Only GETs were sent, and dialogs were never opened past the panel.
  - The only browser state changed was localStorage view state (line choice, folds) in throwaway contexts.
  - Nothing in the repo or in sibling repos was touched.
  - `git status` is unchanged: only the pre-existing `?? frontend/AGENTS.md`.
- **"Full data" simulation (trees 9 and 10).** `page.route` intercepts only `GET /api/trees/<id>/people/`, `…/people/?include_archived=1` and `…/relationships/`. It answers with every page merged into one array, read with the same token through the API's own `next` links. `unwrap()` accepts arrays, so the editor then receives what a fixed client would. This is a client-side simulation of the pagination fix. No server or database change was made. Files are tagged `-full-`; the shipped behaviour is tagged `-asis-`.

---------------------------------------------------------------------------

## 2. Renderer facts used in the judgements (with code references)

Geometry (world px, `frontend/lib/tree-layout.ts:4-12`):

| Constant | Value |
|---|---|
| `NODE_W` × `NODE_H` | 184 × 64 |
| `COUPLE_GAP` | 14 |
| `BLOCK_GAP` | 34 (between siblings) |
| `FAMILY_GAP` | 64 |
| `ROW_GAP` | 72 |
| `LANE_GAP` | 14 per extra bar lane |
| `BAR_CLEARANCE` | 24 |
| `PAD` | 48 |

A single-lane bar sits at the vertical middle of the gap: parent card bottom + 36.

Zoom and camera (`frontend/components/tree-view/TreeView.tsx`):

- Limits: `MIN_K 0.15`, `MAX_K 2.4` (`:123-124`).
- Fit = `min(viewW/width, viewH/height, 1)`, clamped (`:493-496`).
- Opening view `frameApp` (`:535-545`): if fit ≥ 0.6, fit all; otherwise zoom 0.65 anchored on the main line's founders near the top.
- Camera moves: `transform 0.45s cubic-bezier(0.16,1,0.3,1)` (`:846`).
- Clicking a card re-centres it at `k = max(k, 0.45)` (`centerOn`, `:589-604`).
- Cards and links never animate between layouts.

Styles (`frontend/app/globals.css`):

| Element | Style |
|---|---|
| Couple line `.link-couple` (`:679`) | `--link-couple #c19a45`, 2 px, solid |
| Parent links `.link-parent` (`:680`) | `--link-parent #c4bca9`, 1.5 px |
| Selected path (`:681`) | `--link-hi #1d7150`, 2.25 px |
| Adopted drop `.link-parent.adopted` (`:2197`) | `stroke-dasharray: 4 4` |
| Pending links (`:2195`) | `#9a5a00`, `5 4` dash |
| Pedigree ghost links (`:2397`) | `4 4` dash, opacity 0.7 |
| Card `.tree-node` (`:689-706`) | white, 1 px `#e6e2d8` border, radius 12 |
| Card name (`:767-777`) | 13 px / 600, 2-line clamp |
| Card sublabel (`:778`) | 12 px, `#696459`, `nowrap` + ellipsis |
| Avatar (`:719-723`) | 38 px, ring in `--person-male #3f7d68` / `--person-female #b0664c` / `--person-neutral #7d786c` |
| Deceased card `.tree-node.deceased` (`:709-710`) | background `#f2f0ea`, dashed `#d4cec0` border, avatar `saturate(0.35)` |
| Selected card (`:711-714`) | border `#2c9068` + 3 px 22 % ring |
| Fold toggle `.tree-node-toggle` (`:733-766`) | "−", 28 px hit area at the bottom centre of *every* card that has children, so both spouses get one |
| Add handles `.tree-adds` (`:2388`) | `top: calc(100% + 14px)`; each `.tree-add` is 24 px tall (32 px on coarse pointers, `:2401`). They occupy card bottom +14 … +38, which covers the single-lane bar at +36. |
| Pedigree placeholder `.tree-ghost` (`:2392`) | 1.5 px dashed `#d4cec0`, "Ayah belum diisi" / "Ibu belum diisi" + "+ Isi" |
| Fold pill `.tree-fold` (`:2692-2695`) | 26 px, gold `#f5ecd6` fill, `#e8d9ad` border, "{n} anak ▾", 12 px dashed connector |
| Family badge `.tree-node-family` (`:2479-2485`) | "+N" pill at the card's top-left (title "Lihat keluarga {name} (N)") |
| `.ws-canvas` (`:1392-1398`) and `.tree-canvas` (`:562-571`) | **no `overflow: hidden`** |

Cues the canvas can show today:

- deceased (grey dashed card);
- adopted (dashed drop; any `is_biological=false` edge, `tree-layout.ts:509-513, 538`);
- pending proposal (amber dashed card and line, badge count);
- missing parent (pedigree only);
- "+N" hidden relatives;
- "N anak" folded family.

Nothing else: no marriage end, order, years or reason; no twin/foster/step/unknown-parent/cousin cue. The sublabel is `nickname · lifespan` (`TreeView.tsx:1366-1379`). Titles ("H.", "Hj.") are not shown on cards, but they are shown in the panel ("H. Abdullah").

View modes (`.tree-focus`, top-left): "Garis keturunan" | "Semua" | "Leluhur" | "Keturunan".

- The line bar reads "Garis keturunan {name}". It can add "{n} belum terhubung · lihat semua" and "← Kembali ke {name}".
- "Leluhur" uses `computePedigreeLayout`. Father is on the left and mother on the right, only the first two parent edges are used (`tree-layout.ts:769`), and nothing folds.
- Auto-fold starts when the visible width exceeds 1.5 × the viewport (`TreeView.tsx:283, 328`). It folds generation levels ≥ 2 only (`:319`).

Default selection: `setSelectedId(... ppl[0]?.id)` (`frontend/app/trees/[treeId]/page.tsx:150-154`). People come sorted by name (`backend/people/models.py:79`, `ordering = ["name"]`), so the panel opens on the alphabetically first person, whoever that is.

Readable size at the zoom each tree opens with (card name 13 px × k, sublabel 12 px × k):

| Tree | Opens on line (bar text) | Desktop opening zoom | Semua + fit | Name / sublabel px at opening zoom | Panel opens on |
|---|---|---|---|---|---|
| 01 Demo Family | "Garis keturunan Bapak Rahman" | 92 % (fit) | 92 % | 12.0 / 11.0 | Ahmad Rahman |
| 02 Uji 1 · Poligami | "Garis keturunan Abdullah" | 60 % (fit) | 60 % | 7.8 / 7.2 | H. Abdullah |
| 03 Uji 2 · Cerai & menikah lagi | "Garis keturunan Ani Wulandari" (an in-law ex-wife) | 93 % | 93 % | 12.1 / 11.2 | Ani Wulandari |
| 04 Uji 3 · Turun ranjang & ipar | "Garis keturunan Pak Harjo" (in-law side; Joko and Slamet carry "+2") | 92 % | 95 % | 12.0 / 11.0 | Agung |
| 05 Uji 4 · Anak angkat | "Garis keturunan Rahmat Hidayat" (Putri carries "+2") | 100 % | 100 % | 13 / 12 | Alya |
| 06 Uji 5 · Kembar & urutan lahir | "Garis keturunan Agus Setiawan" | 68 % (fit) | 68 % | 8.8 / 8.2 | Agus Setiawan |
| 07 Uji 6 · Pernikahan sepupu | "Garis keturunan Mbah Sastro" (Wulan "+2") | 100 % | 100 % | 13 / 12 | Anton |
| 08 Uji 7 · Orang tua tidak lengkap | "Garis keturunan Suparman" | 65 % (fit would be 59 % → anchored on founders; Yanto/Salsa hidden under the panel) | 59 % | 8.5 / 7.8 | Ade |
| 09 Uji 8 as shipped | "Garis keturunan Mansyur" + "59 belum terhubung · lihat semua"; header "100 orang" | 65 % | 15 % (17,117 px world; does not fit) | 8.5 / 7.8 | Aditya Ramadhan (not on canvas) |
| 09 Uji 8 full data | "Garis keturunan Mansyur"; 16 fold pills, 79/122 cards | 65 % | 15 % (11,626 px; does not fit) | — | Aditya Ramadhan (folded away) |
| 10 Uji 9 as shipped | "Garis keturunan Atmopranoto" + "99 belum terhubung · lihat semua"; header "100 orang" | 100 % (one card) | 15 % (24,832 px, 100 cards in one row) | — | Abimanyu Syahputra (not on canvas) |
| 10 Uji 9 full data | "Garis keturunan Kromodiharjo"; 9 fold pills, 38/595 cards | 65 % | 20 % (5,392 px folded); expanded 44,985 × 1,140 px at 15 % | — | Abimanyu Syahputra (folded away) |

Phone (390×844): every tree opens at 65 %. "Semua" + fit gives 33 % (01), 22 % (02), 34 % (03), 35 % (04), 40 % (05), 25 % (06), 38 % (07) and 21 % (08); at those zooms names are 2.7–5.2 px.

---------------------------------------------------------------------------

## 3. Per tree: what each view drew

World coordinates are from the geo JSON (`x` = card left, card centre = x + 92).

### 3.1 Demo Family (tree 1, 12 people + 1 pending ghost)

- **Header and banners.** "Demo Family ▾", "12 orang", "Cari orang ⌘K", calendar "2", "Usulan 2", "Bagikan", "+ Tambah orang ▾".
  - Two banners take 97 px above the canvas: "1 orang menunggu untuk bergabung" + "Tinjau", and "2 usulan menunggu persetujuan Anda · terlama 11 menit yang lalu" + "Tinjau sekarang".
- **`01-garis-default.png` (92 %), same as `01-garis-fit`, `01-semua-fit` and `01-keturunan-bapak-rahman`.**
  - Row 1: Bapak Rahman ("Mbah Kakung · 19…", the sublabel cut before the dates) and Ibu Siti ("Mbah Uti · ± 1943…"). Both deceased (grey dashed). Bapak Rahman has an amber "1" pending-edit badge.
  - Row 2: Nadia | Ahmad Rahman | Rina … Dewi Rahman.
  - Row 3: Budi, Gita (married in), Citra (amber "1"), Eka, Fajar (dashed drop = adopted).
  - Row 4: Hana, and Kirana as a pending ghost (amber dashed card "Menunggu perse…", dashed amber line from Citra).
  - Ahmad's two marriages read correctly when Ahmad is *not* selected (`01-garis-zoom-ahmad-two-marriages.png`, 129 %). The Nadia–Ahmad stem leads to Budi and Citra; the Ahmad–Rina stem leads to Eka and Fajar; there is a clear 166 px gap between the two bars.
  - The divorce (Nadia, 1990–2001, ended) looks identical to the current marriage: both are gold 2 px lines.
- **Ahmad selected (`01-select-ahmad-rahman.png`, `01-keturunan-ahmad-rahman.png`).**
  - Both bars are on y = 148: Nadia+Ahmad 148→548, Ahmad+Rina 714.5→984. Both are highlighted `#1d7150`.
  - Ahmad's handles span about x 523–755, y 126–150, which covers the 548→714.5 gap. On screen it is one continuous green bar over four children.
- **Panel (Ahmad):** "Ahmad Rahman / Lahir 2 Nov 1965 · usia 61 · Anak ke-1 dari 2 bersaudara / Buka profil / KELUARGA INTI / Ubah / Orang tua: Bapak Rahman, Ibu Siti / Saudara: Dewi Rahman, Tambah saudara lagi, Urutkan / Pasangan: Nadia ke-1 · 1990–2001, Rina ke-2 · 2003– / Anak: Budi, Citra, Eka, Fajar / Ini saya". The ended marriage shows no reason, because `end_reason` is empty.
- **`01-select-fajar.png`.**
  - The canvas shows only the dashed drop.
  - Panel: "SARAN HUBUNGAN / Tambahkan Nadia sebagai orang tua (menikah dengan orang tua)". This is wrong: Nadia divorced Ahmad in 2001, and Fajar was born in 2008 and adopted by Ahmad and Rina.
  - "Saudara: Eka, Budi tiri, Citra tiri". Budi and Citra are half-siblings, not step-siblings.
  - No adoption tag anywhere.
- **`01-select-gita.png` (married in, no parents).** Nothing above her card. Panel "Orang tua: + Tambah orang tua". Handles sit on Hana's stem.
- **`01-select-hana.png`.** Hana centred. **The top row (Bapak Rahman, Ibu Siti) is painted over the two banners**, because the canvas is not clipped (crop checked).
- **`01-leluhur-hana.png` (85 %).** Budi (left) + Gita (right).
  - Above Budi: Ahmad Rahman + Nadia, with a 262 px couple line (normal for a pedigree), and above Ahmad, Bapak Rahman + Ibu Siti.
  - Above Nadia and Gita: dashed "Ayah belum diisi + Isi" / "Ibu belum diisi + Isi". Clean.
- **`01-leluhur-fajar.png` (100 %).** Ahmad Rahman + Rina; the stem's lower part is dashed (adopted). Clean.
- **Phone `01-phone-default.png` (65 %).**
  - The tree name is truncated to "De…".
  - The banners take about 130 px.
  - Budi and Gita are off-screen left; Citra is cut at the edge.
  - "1 anak" pills: Hana is auto-folded on a phone, and so is the pending Kirana.
  - A 52 px green "+" button, the zoom bar, and a 176 px bottom sheet.
  - `01-phone-semua-fit.png` is at 33 %.

### 3.2 Uji 1 · Poligami (tree 2, 15 people)

- **`02-garis-default.png` (60 %), same as `-garis-fit` and `-semua-fit`.**
  - Row 1 (x): Siti Aminah 372.75, Abdullah 570.75, Fatimah 768.75, **Umar 966.75**, Khadijah 1164.75.
  - Row 2: Ahmad (deceased), Aisyah, Hasan + Nur Aini, Yusuf, Zainab, Ali, Ibrahim. Row 3: Farhan, Nabila.
  - Couple lines in the DOM: 556.75→570.75 (Siti = Abdullah), 754.75→768.75 (Abdullah = Fatimah), 952.75→966.75 (Fatimah = Umar), **754.75→1164.75 (Abdullah = Khadijah, drawn behind Fatimah and Umar)**.
  - On screen there are gold segments in every gap, so Umar appears married to Khadijah.
  - Families:
    - Siti+Abdullah: stem 563.75 from y 80, bar y 148, to Ahmad and Aisyah.
    - Abdullah+Fatimah: stem 761.75, bar y 162, to Hasan.
    - Fatimah+Umar: stem 959.75 from the couple line (y 80), bar y 162, to Yusuf.
    - **Abdullah+Khadijah: stem 959.75 from y 112 (row bottom), bar y 148, 959.75→1638, to Zainab, Ali and Ibrahim.**
  - The two stems at x = 959.75 coincide, so all four children hang from the Fatimah–Umar junction (`02-garis-zoom-polygamy-row.png`, 106 %).
- **Wife order.** Siti Aminah (1942) left of Abdullah, Fatimah (1952) adjacent right, Khadijah (1956) beyond Umar. Fatimah's own husbands are reversed: Abdullah (1952) is on her left and Umar (1946) on her right.
- **Panel (H. Abdullah, "Mbah Haji", "± 1920 – 1990").**
  - Pasangan, in alphabetical order: "Fatimah ke-2 · 1952–", "Khadijah ke-3 · 1956–", "Siti Aminah ke-1 · 1942–".
  - Anak, alphabetical: Ahmad, Aisyah, Ali, Hasan, Ibrahim, Zainab. Birth order would be Ahmad 1944, Aisyah 1947, Hasan 1954, Zainab 1958, Ali 1960, Ibrahim 1963.
  - "1942–", "1952–" and "1956–" read as ongoing although both partners are dead.
- **`02-select-fatimah.png`.** The panel shows Abdullah as "Abdullah ke-2 · 1952–". **The second chip shows only "U  ke-1 · 1946–1949 · cerai mati": Umar's name is squeezed out** (crop `structs/crops/02-fatimah-panel.png`). Cause: the `.truncate` name has `min-width:0` and shrinks to 0 while the note keeps its width (`PersonDetailPanel.tsx:471-473`, `globals.css:438, 1184-1202`).
- **`02-select-yusuf.png`, `02-leluhur-yusuf.png`.** Umar + Fatimah → Yusuf (clean). Panel: "Tambahkan Abdullah sebagai orang tua (menikah dengan orang tua)", which would turn the stepfather into a father. "Saudara: Hasan tiri".
- **`02-keturunan-abdullah.png` (69 %) and zoom `02-keturunan-abdullah-zoom-khadijah-stem.png` (108 %).** Umar and Yusuf are hidden, and Khadijah stands next to Fatimah.
  - The Abdullah = Khadijah line (212 px) runs behind Fatimah.
  - **The Khadijah family stem leaves the bottom of Fatimah's card, through her "−" toggle, and is highlighted green.** Zainab and Ali read as Fatimah's children.
- **`02-keturunan-fatimah.png` (100 %).** Umar | Fatimah | Abdullah. Yusuf is under Umar–Fatimah; Hasan + Nur Aini are under Fatimah–Abdullah. Correct and clean.
- **`02-leluhur-farhan.png`.** Hasan + Nur Aini; Abdullah + Fatimah above Hasan; placeholders above Nur Aini. Clean.
- **Phone.** `02-phone-default.png` (65 %) shows only Siti Aminah, Abdullah and "Fatim…". `02-phone-semua-fit.png` is at 22 %.

### 3.3 Uji 2 · Cerai & menikah lagi (tree 3, 10 people)

- **`03-garis-default.png` (93 %), same as `-fit` and `-semua-fit`.** The line chosen is "Garis keturunan Ani Wulandari": she is counted as heading the most descendants, because spouses' children are counted.
  - Row 1 chain: Ina Marlina (deceased) | Dodi Hermawan | Ani Wulandari | Budi Santoso | Citra Dewi.
  - Row 2: Hendra Hermawan (Dodi+Ina; the name wraps to two lines), Gita Hermawan (Dodi+Ani), Eko Prasetyo and Dian Lestari (Ani+Budi), Fajar Santoso (Budi+Citra).
  - Each family has its own stem at its couple junction, with no crossings (`03-garis-zoom-blended.png`, 131 %).
  - Divorce (1985–1995, "divorce") and widowhood (1982–1990, "death") look like the current marriages.
  - Ani's husbands are in reverse chronological order on screen: Dodi (1998) left, Budi (1985) right.
- **`03-keturunan-ani-wulandari.png`.** Budi | Ani | Dodi. The order flips relative to "Semua", so the same person moves sides between views.
- **Selections (`03-select-*.png`).**
  - With Ani, Budi or Dodi selected, both of their families' bars light up on the same y, and the handles hide the gap.
  - Panel chips are truncated: Ani's shows "B…  ke-1 · 1985–1995 · cerai" and "Dodi Herma…  ke-2 · 1998–"; Budi's shows "A…  ke-1 · 1985–1995 · cerai"; Dodi's shows "(IM)  ke-1 · 1982–1990 · cerai mati" with Ina's name gone.
- **`03-select-gita-hermawan.png`.** "SARAN HUBUNGAN / Tambahkan Budi Santoso sebagai orang tua (menikah dengan orang tua) / Tambahkan Ina Marlina sebagai orang tua (menikah dengan orang tua)". Both are wrong: Budi divorced Ani in 1995, Ina died in 1990, and Gita was born in 2000. "Saudara: Dian Lestari tiri, Eko Prasetyo tiri, Hendra Hermawan tiri".
- **`03-leluhur-hendra-hermawan.png`.** Dodi + Ina (deceased) → Hendra. The panel suggests "Tambahkan Ani Wulandari sebagai orang tua" (stepmother).
- **Phone.** `03-phone-default.png` (65 %): Ani centred, Hendra and Fajar cut off. `03-phone-semua-fit.png` is at 34 %.

### 3.4 Uji 3 · Turun ranjang & ipar (tree 4, 13 people, kinship "jawa")

- **`04-garis-default.png` (92 %): "Garis keturunan Pak Harjo".**
  - Row 1: Bu Harjo | Pak Harjo. The woman is on the left because the order is alphabetical.
  - Row 2: Sri (deceased) | Joko "+2" | Tuti, then Slamet "+2" | Umi.
  - Row 3: Agung, Wati (Sri+Joko), Yanti (Joko+Tuti), Bagus (Slamet+Umi).
  - The Harjo bar runs across the tops of Joko and Slamet, who are not Harjo children, with no drops to them. It is readable but ambiguous.
- **`04-semua-fit.png` (95 %) and zoom `04-semua-zoom-crossing-bars.png` (120 %).**
  - Row 1: Bu Harjo 244.5 | Pak Harjo 442.5 … Mbah Karto 690.5 | Mbah Painem 888.5. The Harjo couple has the woman on the left; the Karto couple has the man on the left.
  - Harjo family: stem x 435.5, bar **y 148, x 184.07→980.07**, drops to Sri 176, Tuti 572 and Umi 988.
  - Karto family: stem x 881.5, bar **y 162, x 382.07→881.5**, drops to Joko 374 and Slamet 790.
  - Crossings: the Karto stem (x 881.5, y 80→162) crosses the Harjo bar, and Tuti's drop (x 572, y 148→198) crosses the Karto bar.
  - The two parallel lines 14 px apart over 500 px read as one thick line. You cannot tell by eye that Joko and Slamet belong to Karto.
- **Panels.**
  - Agung: "SARAN HUBUNGAN / Tambahkan Tuti sebagai orang tua (menikah dengan orang tua)" (wrong); "Saudara: Wati, Yanti tiri".
  - Yanti (`04-leluhur-yanti.png`): "Tambahkan Sri sebagai orang tua" (wrong: Sri died in 1980 and Yanti was born in 1984); "Saudara: Agung tiri, Wati tiri" (they are half-siblings and maternal cousins).
  - Joko: "Pasangan: (S)  ke-1 · 1970–1980 · cerai mati" (Sri's name gone), "Tuti ke-2 · 1982–".
- **`04-leluhur-yanti.png`, `04-leluhur-bagus.png`.** Pedigrees are correct: Joko or Slamet on the left with Karto + Painem above; Tuti or Umi on the right with Pak Harjo + Bu Harjo above (man on the left in the pedigree).
- **`04-keturunan-joko.png`** Sri | Joko | Tuti, clean. **`04-keturunan-mbah-karto.png`** and **`04-keturunan-pak-harjo.png`** are clean, but each hides the other grandparents.
- **Phone.** `04-phone-default.png`, `04-phone-semua-fit.png` (35 %).

### 3.5 Uji 4 · Anak angkat (tree 5, 9 people)

- **`05-garis-default.png` (100 %): "Garis keturunan Rahmat Hidayat".**
  - Nur Fadilah | Rahmat Hidayat at the top (woman on the left, alphabetical).
  - Dashed drops to Putri (with a "+2" badge for her hidden biological parents) and to Rudi. Putri + Andika → Alya, Raka. Clean.
  - Adopted (Putri) and foster (Rudi) look identical.
- **`05-semua-fit.png` (100 %) and zoom `05-semua-zoom-four-parents.png` (125 %).**
  - Row 1: Sari 48 | Tono 296 | Nur Fadilah 544 | Rahmat Hidayat 742. There is no line between Sari and Tono.
  - Putri's family path is `M 499.5 112 V 148 M 487.7 148 H 499.5` plus a dashed drop at x 479.7. The stem starts at the **bottom of row 1 in the 64 px gap between Tono (ends 480) and Nur Fadilah (starts 544)**. x = 499.5 is the mean of the four parents' centres.
  - Nothing connects Sari, Tono, Nur or Rahmat to it. The whole drop is dashed ("adopted"), although two of the four edges are biological.
  - Sari and Tono look like unrelated people. Only selecting Tono highlights the floating stem (`05-select-tono.png`).
- **`05-leluhur-putri-rahmawati.png`.** Only Rahmat Hidayat + Nur Fadilah (the first two edges), with a dashed lower stem. **Tono and Sari are dropped without any hint.**
- **`05-leluhur-alya.png`.** Andika (placeholders above) + Putri (adoptive parents above).
- **`05-keturunan-tono.png`.** Tono alone → Putri (solid line) + Andika → kids. There is no hint that Putri was adopted out.
- **Panels.**
  - Putri: "Orang tua: Nur Fadilah, Rahmat Hidayat, Sari, Tono", with no kandung/angkat tags.
  - Rudi: "Anak ke-2 dari 2 bersaudara", with no "anak asuh" tag. The foster note exists only in `notes`.
- **Phone.** `05-phone-default.png` (65 %: Alya selected but off-screen left), `05-phone-semua-fit.png` (40 %).

### 3.6 Uji 5 · Kembar & urutan lahir (tree 6, 9 people)

- **`06-garis-default.png` (68 %).** Agus Setiawan + Maya Anggraini → Rama, Shinta, Aqila, Aqil, Aqsa, Bima, Cahaya (deceased card "2012 – 2012").
  - This is **the correct birth order** although the ids are scrambled (`inMarriage`, `tree-layout.ts:279-293`).
  - There is no twin or triplet cue: each child has its own drop, with no shared fork and no "kembar" tag (`06-garis-zoom-twins-triplets.png`, 107 %).
  - With Agus selected, the handles sit on the sibling bar.
- **Panels.**
  - Agus: "Anak: Aqil, Aqila, Aqsa, Bima, Cahaya, Rama, Shinta" (alphabetical).
  - Cahaya: "2012 – 2012 · usia 0 · Anak ke-7 dari 7 bersaudara". "usia 0" for a baby who lived five days reads oddly.
  - Rama: "Anak ke-1 dari 7 bersaudara" (correct).
- **Other views.** `06-leluhur-rama.png` and `06-keturunan-agus-setiawan.png` are clean.
- **Phone.** `06-phone-default.png` shows 3 of 7 children; `06-phone-semua-fit.png` is at 25 %.

### 3.7 Uji 6 · Pernikahan sepupu (tree 7, 11 people)

- **`07-garis-default.png` (100 %): "Garis keturunan Mbah Sastro".** Sastro + Sumi → Anton + Lina, Bambang + Wulan ("+2"); Dimas + Eka → Fikri. Clean.
- **`07-semua-fit.png` (100 %).** Adds Bu Sumarni | Pak Darsono (woman on the left) above Wulan, with a short jog in their stem. No crossings. **No cue that Dimas and Eka are first cousins.**
- **`07-leluhur-fikri.png` (63 %) and zoom `07-leluhur-fikri-zoom-collapse.png` (110 %).**
  - Row 1 (x): placeholders 395/593 (for Lina), Mbah Sastro 841, Mbah Sumi 1039, Pak Darsono 1287, Bu Sumarni 1485.
  - Row 2: Anton 48, Lina 494, Bambang 940, Wulan 1386.
  - **Anton's family path is `M 140 80 V 148` + `M 140 148 V 184`, a stem up into empty space.** The space reserved above Anton (x 48–232) holds no card.
  - The couple line Sastro = Sumi (1025→1039, y 80) is in the DOM **twice**.
  - The pedigree collapse (the same grandparents through both lines) is not shown.
- **`07-keturunan-pak-darsono.png`.** Darsono's descendants include Fikri through Wulan. Clean.
- **`07-select-fikri.png`.** Fikri centred; the top row slides under the translucent top bar and the line bar.
- **Phone.** `07-phone-default.png` (65 %): Anton selected but off-screen; Fikri auto-folded into a "1 anak" pill. `07-phone-semua-fit.png` is at 38 %.

### 3.8 Uji 7 · Orang tua tidak lengkap (tree 8, 16 people, Gratis)

- **Header pill.** "16 orang · 3/4 generasi · Gratis", in gold. The other trees show just "N orang".
- **`08-garis-default.png` (65 %, anchored on the founders).** Yanto and Salsa are hidden under the panel. `08-garis-fit.png` and `08-semua-fit.png` are at 59 %.
  - Row 2: Lestari + Wahyu, Siti Rohmah, Teguh + Yuni, Hendro + Dewi + Yanto.
  - Row 3: Ayu, Ilham, Rizal, Ade (grey/neutral avatar), Bayu, Salsa.
  - The founders' bar passes over the in-laws (Wahyu, Yuni, Hendro) with no drops.
- **`08-semua-zoom-single-parents.png` (117 %).**
  - Ilham's drop leaves the bottom centre of Siti Rohmah's card; Rizal's leaves the bottom centre of Teguh's card. In both cases the "−" toggle sits exactly on the start of the line.
  - Ade's stem comes from the Teguh–Yuni junction. Correct, but there is no "ayah/ibu tidak diketahui" cue on the main canvas.
- **Leluhur.** These views do show missing parents.
  - `08-leluhur-ilham.png`: "Ayah belum diisi + Isi" + Siti Rohmah.
  - `08-leluhur-rizal.png`: Teguh + "Ibu belum diisi + Isi".
  - `08-leluhur-bayu.png`: Hendro (placeholders above) + Dewi.
  - `08-leluhur-ayu.png`: Wahyu (placeholders) + Lestari.
- **`08-keturunan-dewi.png`.** Hendro | Dewi | Yanto → Bayu | Salsa. The ended marriage (1996–2000, no reason) is not distinguished. With Dewi selected, the handles hide the gap between the two bars.
- **Panels.**
  - Rizal: "Tambahkan Yuni sebagai orang tua" (wrong: Rizal was born in 1998 and Teguh married Yuni in 2000); "Ade tiri".
  - Bayu: "Tambahkan Yanto sebagai orang tua" (stepfather); "Salsa tiri".
  - Dewi: "Hendro ke-1 · 1996–2000", "Yanto ke-2 · 2003–".
- **Phone.** `08-phone-default.png` (Ade selected at the right edge, cut off), `08-phone-semua-fit.png` (21 %).

### 3.9 Uji 8 · Keluarga lebar (tree 9, 122 people, 210 relationships)

- **As shipped.**
  - `09-asis-garis-default.png`: "100 orang", "Garis keturunan Mansyur", "59 belum terhubung · lihat semua", 41 cards. The panel is on "Aditya Ramadhan", who is not drawn.
  - `09-asis-garis-fit.png`: 20 %.
  - `09-asis-semua-fit.png`: 100 cards at 15 % in a 17,117 px-wide strip. Ten married pairs stand on the canvas with no couple line, because those edges were not on page 1.
  - `09-asis-keturunan-mulyono.png`: the canvas shows Mulyono + Sarmi → Bambang, Edi, Heru, but the panel lists "Anak: Bambang, Edi, Heru, Wiwik". The panel also says "Anak ke-7 dari 9 bersaudara" (it should be 12) while listing 11 siblings.
- **With full data.**
  - `09-full-garis-default.png` (65 %): "122 orang". Founders, plus only Mulyono + Sarmi among the 12 children visible. 16 fold pills ("2 anak", "3 anak"), 79 of 122 cards.
  - `09-full-garis-fit.png` / `09-full-semua-fit.png`: 15 %, still cut off at the right, with about 2 px text.
  - `09-full-garis-zoom32-founders.png`: 33 %. The founders' bar spans more than the whole canvas.
  - `09-full-semua-expanded-fit.png`: after "Perluas semua", 122 cards, 5 rows, 12,590 × 704 px, at 15 %.
  - No crossings anywhere: this tree is a forest, laid out by `tidyLayout`.
- **Search and selection.**
  - `09-full-search-qeela-ayuningtyas.png`: the line unfolds Ngatini+Supomo → Imam+Dwi Susanti → Galuh Kartika+Rendy Utomo → Qeela, Azka. Other families stay as pills.
  - `09-full-leluhur-qeela-ayuningtyas.png`: 5-generation pedigree at 77 %, 9 people + 6 placeholders. Correct.
  - `09-full-select-mansyur.png`: the panel lists 12 children alphabetically ("Dedi, Mulyono, Ngatini, …, Yanti"), not by birth order 1–12.
  - `09-full-select-dedi.png` / `09-full-search-dedi.png`: Dedi "Anak ke-12 dari 12 bersaudara" at 45 %.
  - `09-full-keturunan-soekardi.png`: Darmini | Soekardi → Yanto, Bayu at 100 %.
- **Phone.** `09-full-phone-default.png`: founders + one child at 65 %; the bottom sheet is for the folded-away Aditya Ramadhan.

### 3.10 Uji 9 · 600 orang (tree 10, 595 people, 958 relationships)

- **As shipped.**
  - `10-asis-garis-default.png` / `-fit`: one card, "Atmopranoto ± 1866 – 1933", plus "99 belum terhubung · lihat semua"; header "100 orang". The panel is "Abimanyu Syahputra / Lahir 5 Jun 2006 · usia 20".
  - `10-asis-semua-fit.png`: 100 unconnected cards in one row, 24,832 px wide, at 15 %. Not one relationship on page 1 joins two people on page 1.
  - `10-asis-leluhur-atmopranoto.png`: one card + two placeholders. `10-asis-keturunan-atmopranoto.png`: one card. The panel meanwhile lists "Pasangan: Tasmi, Anak: Notodimejo, Saminah".
- **With full data: the folded state.**
  - `10-full-garis-default.png` (65 %): "595 orang", "Garis keturunan Kromodiharjo". Kromodiharjo + Mbok Painem, Mujiyem + Parthosudarmo, four grandchild couples, and 9 fold pills ("3 anak", "4 anak", "2 anak", "5 anak", …). 38 of 595 cards drawn.
  - Elders without a birth date read "– 1932" or "– 1949".
  - `10-full-garis-fit.png` / `-semua-fit.png`: 20 %, unreadable.
- **Search, unfold and views.**
  - `10-full-search-kromodiharjo.png`: panel children alphabetical (Harjopranoto, Mujiyem, Parinem, Resodiharjo, Satinah, Tuginem). Birth order is Tuginem, Resodiharjo, Mujiyem, Satinah, Parinem, Harjopranoto.
  - `10-full-search-supomo-kurniawan.png`: Ngatini (deceased) | Supomo | Sumarni Ramadhani. Panel "(N)  ke-1 · 1950–1961 · cerai mati" (name gone), "Sumarni Ram…  ke-2 · 1963–".
  - `10-full-search-murti.png` and zoom `10-full-zoom-murti-remarriage.png` (102 %): Edi (deceased) | Murti | Arief.
    - The Edi+Murti stem at Murti's left junction leads to Ning Ramadhani and Tiara Rahayu; the Murti+Arief stem leads to Wisnu and Krisna.
    - With Murti selected, both bars are green on one y and the handles cover the gap, so it reads as one family of four.
    - Panel "(E)  ke-1 · 1973–1981 · cerai mati" (Edi's name gone).
  - `10-full-search-andi-nugroho.png` and zoom `10-full-zoom-andi-adopted.png`: dashed drop from Agus + Ratih Ayuningtyas. Ratih herself also has a dashed (adopted) drop from above.
  - `10-full-search-taufik-setiawan.png` (generation 8, 65 %): Anton Pratama (deceased) | Yayuk Susanti | Budi Santoso → Taufik, Anisa | Yulia, Rani. Panel "Tambahkan Budi Santoso sebagai orang tua" (stepfather); "Rani Pertiwi tiri, Yulia Lestari tiri".
  - `10-full-leluhur-taufik-setiawan.png` (40 %): an 8-row diagonal "staircase" from Taufik up to Kromodiharjo + Mbok Painem, with 12 placeholder boxes for in-laws' parents. Text is about 5 px.
  - `10-full-keturunan-harjopranoto.png` (100 %): Harjopranoto ("– 1946", panel "? – 1946 · Anak ke-6 dari 6 bersaudara") + Sumirah → two couples.
  - `10-full-semua-expanded-fit.png` / `10-perf-full-expanded.png`: 595 cards, 8 rows, 172 families, 44,985 × 1,140 px, at 15–20 %. No crossings (a forest).
- **Phone.** `10-full-phone-default.png`: founders + one child; the bottom sheet is for the folded-away Abimanyu Syahputra.

---------------------------------------------------------------------------

## 4. Verdict per structure

Each item gives the verdict, the evidence files, the defects, the root cause, and what "flawless" needs.

**1. Monogamous couple with children: PASS (nits).**
- **Evidence:** `06-garis-default.png`, `06-garis-zoom-twins-triplets.png`, `01-garis-zoom-ahmad-two-marriages.png` (founders), `07-semua-fit.png`.
- **What is right:** the stem leaves the middle of the 14 px couple gap, one bar spans exactly the children, and there are rounded drops.
- **Defects:**
  - The couple's sides follow alphabetical input order (`orderMembers` returns ≤2-member blocks unchanged, `tree-layout.ts:174`): "Bu Harjo | Pak Harjo", "Nur Fadilah | Rahmat Hidayat", "Bu Sumarni | Pak Darsono", "Darmini | Soekardi", while "Mbah Karto | Mbah Painem" has the man on the left. "Leluhur" always puts the father on the left, so positions change between views.
  - Both spouses carry a "−" toggle.
  - Selecting either parent puts the handle row over the bar.
  - With 7 children the tree fits at 68 % on desktop (8.8 px names) and 25 % on a phone.
- **Flawless needs:**
  - A fixed side convention, the same in every view.
  - One fold control per family, not per card.
  - Handles that never cover links.
  - Readable text at the opening zoom.

**2. Remarriage after a spouse died: PARTIAL.**
- **Evidence:** `03-garis-zoom-blended.png` (Ina † → Dodi → Ani), `02-keturunan-fatimah.png` (Umar † → Fatimah → Abdullah), `04-keturunan-joko.png` (Sri † → Joko → Tuti), `10-full-zoom-murti-remarriage.png` (Edi † → Murti → Arief).
- **What is right:** the hub stands between the spouses, the earlier marriage is on the left, and each marriage's children hang from their own junction. No crossings.
- **Missing or misleading:**
  - The ended marriage line is identical to the current one (gold 2 px solid). Death shows only as the late spouse's grey card.
  - No marriage order or years on the canvas.
  - Selecting the hub (Ahmad, Dodi, Murti) makes both bars green on the same y with the handle row covering the gap, so the children read as one family.
  - The panel chip for the late spouse can lose the name: "U ke-1 · 1946–1949 · cerai mati", "(S) …", "(IM) …", "(E) …", "(N) …".
  - In the polygamy tree, Fatimah's husbands appear in reverse order (Abdullah left, Umar right).
  - The Uji 1 panel lists spouses alphabetically.
- **Root causes:** `TreeView.tsx:855-875` (the couple `<line>` ignores `start_date`/`end_date`/`end_reason`); `globals.css:2388` (handles at +14…+38 cover a bar at +36); `PersonDetailPanel.tsx:180-193` (order only as a label; list in API name order).
- **Flawless needs:**
  - A distinct ended-marriage style: a broken or dashed couple line, a "cerai"/"wafat" mark and years on hover/tap.
  - Order numbers ("ke-1", "ke-2") on the couple lines.
  - Per-family highlight on selection, not per person.

**3. Divorce where both ex-spouses remarry (blended): PARTIAL.**
- **Evidence:** `03-garis-default.png`, `03-garis-zoom-blended.png`, `03-keturunan-ani-wulandari.png`, `03-select-*.png`, `03-select-gita-hermawan.png`.
- **What is right:** the 5-person chain Ina | Dodi | Ani | Budi | Citra keeps all four families separate with no crossings.
- **Defects:**
  - No divorce cue on the Ani = Budi line (1985–1995, "divorce").
  - Ani's husbands are in reverse chronological order in "Semua" (Dodi 1998 left, Budi 1985 right) but chronological in "Keturunan" (Budi left, Dodi right).
  - The tree opens on "Garis keturunan Ani Wulandari" (`pickRoot` counts spouses' descendants, `frontend/lib/lineage.ts:58-80`).
  - Selecting Ani, Budi or Dodi merges their families visually.
  - Panel chip names are truncated to "B…", "A…", "Dodi Herma…".
  - Half-siblings are labelled "tiri" (`lib/i18n.tsx:1019`: "panel.halfShort" = "tiri").
  - "Saran hubungan" suggests ex-spouses and late spouses as parents (Gita: Budi, Ina; Hendra: Ani), from `page.tsx:216-231`, which has no date or `end_reason` check.
- **Flawless needs:**
  - Stable spouse positions across views.
  - Explicit divorce styling.
  - Half/step labelling ("saudara seayah/seibu" vs "tiri").
  - Suggestions that respect marriage periods.

**4. Polygamy (3 concurrent wives, plus a wife with a child from an earlier husband): FAIL.**
- **Evidence:** `02-garis-default.png`, `02-garis-zoom-polygamy-row.png`, `02-keturunan-abdullah.png`, `02-keturunan-abdullah-zoom-khadijah-stem.png`, `02-select-fatimah.png`.
- **Overlaps / lines behind cards:** the Abdullah = Khadijah line (754.75→1164.75, 410 px) runs behind Fatimah and Umar. In "Keturunan" it runs behind Fatimah (212 px). The visible gold stubs make Umar look married to Khadijah, and Fatimah to Khadijah.
- **Misleading lines:**
  - The Abdullah+Khadijah stem starts at x 959.75, y 112, which is the Fatimah–Umar junction and the same x as their own stem. Zainab, Ali and Ibrahim, plus Yusuf, read as Fatimah + Umar's children.
  - In "Keturunan Abdullah" the stem drops from the bottom of Fatimah's card through her toggle and is highlighted green when Abdullah is selected.
- **Wrong order:** Umar, Fatimah's first husband, is wedged between wife 2 and wife 3. Fatimah's husbands are reversed. The panel lists wives alphabetically ("Fatimah ke-2", "Khadijah ke-3", "Siti Aminah ke-1") and children alphabetically.
- **Missing cues:** no wife order on the canvas; nothing says the marriages are concurrent; Umar's marriage ended by death shows nothing.
- **Panel:** "Tambahkan Abdullah sebagai orang tua" for the stepson Yusuf.
- **Root causes:**
  - `orderMembers` (`tree-layout.ts:173-195`) walks a single path through the block and appends missed spouses at the end (`:193`), so a hub can have at most two adjacent spouses.
  - A couple that is not adjacent gets its stem at the *mean of the two parents' centres* from the *bottom of the row* (`:527-533`, `:594`).
  - Couple lines are straight segments between card edges (`TreeView.tsx:859-861`), whatever is in between.
- **Flawless needs:**
  - A hub layout that keeps every spouse adjacent to the hub (spouses fanned left and right, or each extra spouse on a short tie line), with each wife's children directly under her own tie.
  - A previous husband placed on the far side of his wife, never between two co-wives.
  - Never route a couple line behind a card.
  - Number the wives ("istri ke-1/2/3") on the canvas.

**5. Turun ranjang (widower marries his late wife's sister): PARTIAL.**
- **Evidence:** `04-garis-default.png`, `04-semua-fit.png`, `04-keturunan-joko.png`, `04-leluhur-yanti.png`.
- **What is right:** Sri † | Joko | Tuti, with each marriage's children under its own junction.
- **Missing or misleading:**
  - Nothing marks that Sri and Tuti are sisters, beyond the shared Harjo bar in "Semua" (which crosses, see 6). The Sri–Joko line looks like a current marriage.
  - Panel: "Tambahkan Sri sebagai orang tua" for Yanti, who was born after Sri's death. "Agung tiri, Wati tiri" where they are half-siblings and maternal cousins.
  - Kinship style "jawa" changes nothing on the canvas.
- **Flawless needs:** an ended-by-death style, a sibling marker between the two wives, and kinship-aware labels.

**6. Two brothers marry two sisters (double in-laws): FAIL in "Semua", PARTIAL in "Garis keturunan".**
- **Evidence:** `04-semua-fit.png`, `04-semua-zoom-crossing-bars.png`, `04-garis-default.png`.
- **Crossings:**
  - Karto stem (x 881.5, y 80→162) × Harjo bar (y 148, 184→980).
  - Tuti drop (x 572, y 148→198) × Karto bar (y 162, 382→881.5).
  - The two bars run parallel 14 px apart for 500 px.
- **Misleading:** the Harjo bar passes over Joko and Slamet (who are not Harjo children) in both views. In "Semua", Joko and Slamet's parentage can only be found by tracing lines.
- **Garis keturunan:** the default line is the wives' family (Pak Harjo), and the brothers' parents are hidden behind "+2" badges.
- **Root causes:** the non-forest layout. A block with two parent blocks makes `isForest` false (`tree-layout.ts:448`), so the global 70-iteration barycenter runs instead of the tidy layout. Lanes (`:542-561`) only separate bars vertically.
- **Flawless needs:**
  - Group each sibling set under its own parents.
  - Route cross-family marriages with explicit "jembatan" (bridge) ties.
  - Ensure bars of different families never overlap horizontally in the same gap. If they must, colour them per family on hover/selection.

**7. Unmarried parents (two parents, no spouse edge): FAIL.**
- **Evidence:** `05-semua-fit.png`, `05-semua-zoom-four-parents.png`, `05-select-tono.png`, `05-keturunan-tono.png`.
- **Missing lines:** Tono and Sari stand apart (x 296 and 48) with no line between them and no line from either to Putri.
- **Misleading:** Putri's stem starts in empty space (world 499.5, 112), next to Tono's card edge.
- **Keturunan Tono:** Putri appears as Tono's child alone (Sari absent).
- **Root cause:** `familyKey` makes one family out of *all* of a child's parents (`tree-layout.ts:216-219`). A non-adjacent parent set gets the mean-x stem from the row bottom (`:533`, `:594`).
- **Flawless needs:** a "co-parents" tie (for example a thin dotted line or a small junction node between unmarried co-parents) with the child's stem from it. Never draw a stem that starts under no parent.

**8. A single known parent (other parent unknown): PARTIAL.**
- **Evidence:** `08-semua-zoom-single-parents.png`, `08-leluhur-ilham.png`, `08-leluhur-rizal.png`.
- **What is right:** the drop leaves the bottom centre of the known parent's card (Ilham ← Siti Rohmah; Rizal ← Teguh). Rizal (father only) and Ade (Teguh + Yuni) sit side by side with separate lines.
- **Defects:**
  - The "−" fold toggle sits exactly on the start of the line.
  - No "Ibu/Ayah tidak diketahui" cue in "Garis", "Semua" or "Keturunan". Only "Leluhur" shows the dashed "Ayah belum diisi + Isi" / "Ibu belum diisi + Isi" boxes, which works well.
  - Panel: "Tambahkan Yuni sebagai orang tua" for Rizal, who was born before the marriage.
- **Flawless needs:** an explicit unknown-parent stub (a small dashed half-couple marker) in every view, and a toggle placed off the line.

**9. Person with no parents in the tree (married-in or root): PASS.**
- **Evidence:** `01-select-gita.png`, `08-garis-default.png` (Wahyu, Yuni, Hendro, Yanto), `02-garis-default.png` (Nur Aini).
- Drawn as a spouse beside the partner, with no stray stub. The panel offers "+ Tambah orang tua", and "Leluhur" shows placeholders.
- **Nit:** the side of the in-law in the couple is alphabetical.
- **Flawless needs:** keep this, and add a subtle "masuk keluarga" (married-in) marker if wanted.

**10. Adopted child whose birth parents are also in the tree: FAIL.**
- **Evidence:** `05-semua-fit.png`, `05-semua-zoom-four-parents.png`, `05-leluhur-putri-rahmawati.png`, `05-select-putri-rahmawati.png`.
- **Defects:**
  - "Semua": one family with four parents, a floating stem from empty space, and the drop dashed as a whole although two edges are biological.
  - "Leluhur": shows only the first two edges (the adoptive parents) and silently omits Tono and Sari (`tree-layout.ts:769`, `.slice(0, 2)`).
  - "Garis": adoptive parents only, plus a "+2" badge (acceptable).
  - Panel: four parents with no "kandung" / "angkat" tags.
- **Flawless needs:**
  - Two separate parent links: a solid one to the adoptive couple, and a dotted "orang tua kandung" link to the birth parents, kept visually secondary.
  - In "Leluhur", a toggle or chip "Orang tua kandung" instead of a silent drop.
  - Tags in the panel.

**11. Foster or raised child: PARTIAL.**
- **Evidence:** `05-garis-default.png` (Rudi), `01-garis-default.png` / `01-leluhur-fajar.png` (Fajar, adopted).
- Foster children are stored like adoptions (`is_biological=false`), so the canvas draws the same dashed drop. The note "Anak asuh, tinggal bersama keluarga sejak 2004." is invisible on the canvas and in the panel. There is no "angkat" or "asuh" label anywhere.
- **Flawless needs:** distinct relation types (kandung / angkat / asuh / tiri) with a legend and labels on the drop or the card.

**12. Step-child (spouse's child, no parent edge): PARTIAL.**
- **Evidence:** `02-leluhur-yusuf.png`, `03-leluhur-hendra-hermawan.png`, `08-select-bayu.png`, `10-full-search-taufik-setiawan.png`.
- **What is right:** the step-child is drawn only under the real parents.
- **Defects:**
  - Nothing tells the reader that Abdullah is Yusuf's stepfather, Yanto is Bayu's, or Ani is Hendra's.
  - The panel actively proposes the wrong fix: "Tambahkan Abdullah / Yanto / Ani Wulandari / Budi Santoso sebagai orang tua (menikah dengan orang tua)".
- **Flawless needs:** a step relationship derived on read (shown in the panel as "anak tiri" / "ayah tiri"), and suggestions that exclude spouses whose marriage started after the birth or ended before it.

**13. Twins, triplets and birth order: PARTIAL.**
- **Evidence:** `06-garis-default.png`, `06-garis-zoom-twins-triplets.png`, `06-select-rama.png`.
- **What is right:** the order Rama, Shinta | Aqila, Aqil, Aqsa | Bima | Cahaya matches `birth_order` 1–7 despite scrambled ids. Uji 8's 12 children also follow `birth_order`.
- **Defects:**
  - No twin or triplet cue.
  - The panel's "Anak" and "Saudara" lists are alphabetical ("Aqil, Aqila, Aqsa, Bima, Cahaya, Rama, Shinta"; Mansyur's 12 children "Dedi, Mulyono, Ngatini, …"), contradicting the canvas.
- **Flawless needs:** a shared fork or "Kembar" / "Kembar tiga" badge for same-date siblings, and birth order in every list.

**14. Child who died in infancy: PASS (nits).**
- **Evidence:** `06-select-cahaya.png`.
- Grey dashed deceased card "2012 – 2012".
- **Nits:** the panel reads "2012 – 2012 · usia 0 · Anak ke-7 dari 7 bersaudara"; "usia 0" should read in days or months ("5 hari"). The card cannot show that she lived five days.
- **Flawless needs:** age in days/months for infants, and an optional gentle marker.

**15. Cousin marriage (pedigree collapse): PARTIAL in Garis/Semua; FAIL in Leluhur.**
- **Evidence:** `07-semua-fit.png`, `07-garis-default.png`, `07-leluhur-fikri.png`, `07-leluhur-fikri-zoom-collapse.png`.
- **Semua:** clean, but no cue that Dimas and Eka share grandparents.
- **Leluhur Fikri:**
  - Mbah Sastro and Mbah Sumi are drawn once, above Bambang.
  - Anton's stem `M 140 80 V 148 / V 184` goes up into empty space.
  - The couple line Sastro = Sumi is emitted twice.
  - A big empty slot sits above Anton.
- **Root cause:** `computePedigreeLayout` uses `used` (`tree-layout.ts:800-806`). The second placement of key `p70` overwrites the first in `place` (`:822-828`), and the family stem for Anton is still pushed because the keys exist (`:871-899`).
- **Flawless needs:** draw repeated ancestors once with a labelled link from the second position ("sama dengan ↗ Mbah Sastro & Mbah Sumi"), or duplicate them as "ghost" copies with a dashed outline. Show a "pernikahan sepupu" badge on the couple.

**16. Married-in spouse whose own parents and siblings are in the tree: PARTIAL.**
- **Evidence:** `07-semua-fit.png` (Wulan, clean jog from Darsono + Sumarni), `04-semua-fit.png` (three sisters, crossing), `07-garis-default.png` / `04-garis-default.png` ("+2" badges).
- Clean with one in-law family (Uji 6). With two interlinked families (Uji 3) the bars cross (see 6).
- The default line picked the wives' family in Uji 3 and the ex-wife in Uji 2.
- **Flawless needs:** the rules in 6, plus a default line that prefers the founding couple of the oldest generation, or the owner's pinned line, without counting spouses' children from other marriages.

**17. Very wide family (12 children, each with a spouse and children): FAIL.**
- **Evidence:** `09-asis-*.png`, `09-full-garis-default.png`, `09-full-garis-fit.png`, `09-full-garis-zoom32-founders.png`, `09-full-semua-expanded-fit.png`, `09-full-phone-default.png`.
- **As shipped:** 100 of 122 people, "59 belum terhubung · lihat semua", couples without lines, and a canvas that contradicts the panel.
- **With full data:**
  - At the opening 65 % you see the founders and one of 12 children.
  - The fit stops at 15 %, still cut off (11,626 px world, about 2 px text).
  - Auto-fold folds 16 grandchild families but never the founders' children (`TreeView.tsx:319`, levels ≥ 2 only).
  - Phone: founders + one child.
  - The panel lists the 12 children alphabetically.
- **Flawless needs:**
  - Load everything (follow `next`).
  - An overview that stays readable: semantic zoom (dots → initials → names), collapsing each child's family into a compact "keluarga Soekardi · 4" card, or a vertical/indented sibling list on phones.
  - A fit that shows the whole family at a readable level of detail rather than 15 % text.

**18. Deep lineage (8 or more generations): FAIL as shipped; PARTIAL with full data.**
- **Evidence:** `10-asis-garis-default.png`, `10-full-search-taufik-setiawan.png`, `10-full-leluhur-taufik-setiawan.png`, `10-full-semua-expanded-fit.png`.
- **As shipped:** one card.
- **With full data:**
  - Search unfolds Taufik's 8-generation line correctly. The view is centred on Taufik at 65 %; his ancestors run off the top of the screen.
  - "Leluhur" is an 8-row staircase at 40 % with 12 placeholder boxes (about 5 px text).
  - The full tree is 44,985 × 1,140 px.
  - Nothing tells the user which generation they are looking at (generation labels exist only on the share page, `TreeView.tsx:419-437`).
- **Flawless needs:**
  - Generation rail labels (I–VIII, decade) in the editor.
  - Breadcrumb of the visible line.
  - Collapsible placeholders ("6 orang tua belum diisi") in deep pedigrees.

**19. Person with unknown gender: PASS.**
- **Evidence:** `08-semua-zoom-single-parents.png` (Ade).
- Grey neutral avatar ring and initial (`--person-neutral #7d786c`). Placed normally.
- **Nit:** no textual cue (fine by CLAUDE.md's 2-value rule; empty is allowed).

**20. Large tree (~600 people), performance: FAIL as shipped; PARTIAL with full data.** Numbers in §6.
- **As shipped:** 100 of 595 people and no relationships between them.
- **With full data:** auto-fold keeps the first view at 38 cards and painted about 0.46–0.57 s after navigation. Once expanded ("Perluas semua"), dragging updates the canvas only 14.5 times per second, with frames up to 267–317 ms.
- **Root cause of the drag cost:**
  - Every `pointermove` calls `setTf` (`TreeView.tsx:693-694`), which re-renders the whole component.
  - 595 `TreeCard`s (not memoised, `:1240`) with inline closures (`:941-967`) and every SVG path are rebuilt on each frame.
  - No culling or virtualisation.
- **Flawless needs:**
  - Transform the world via a ref/`requestAnimationFrame` (no React state per frame).
  - Memoised cards.
  - Viewport culling.
  - Level-of-detail rendering below about 40 %.

---------------------------------------------------------------------------

## 5. Cross-cutting problems seen while capturing

1. **The panel opens on an arbitrary person.** It is the alphabetically first person (`page.tsx:152-154` + `models.py:79`): Ahmad Rahman, H. Abdullah, Ani Wulandari, Agung, Alya, Agus Setiawan, Anton, Ade, Aditya Ramadhan, Abimanyu Syahputra. In trees 9 and 10 that person is not on the canvas at all.
2. **The canvas is not clipped.** Cards paint over the proposal and join banners (`01-select-hana.png`) and slide under the translucent top bar (`07-select-fikri.png`, `10-full-search-taufik-setiawan.png`). Cause: `.ws-canvas` (`globals.css:1392-1398`) and `.tree-canvas` (`:562-571`) lack `overflow: hidden`.
3. **The add handles cover the sibling bar** and the junction gaps between remarriage bars, whenever a parent is selected (`globals.css:2388`; 24 px pills at +14…+38 versus the bar at +36). This is visible in `01-keturunan-ahmad-rahman.png`, `03-select-*.png`, `06-garis-zoom-twins-triplets.png` and `10-full-zoom-murti-remarriage.png`.
4. **Selection highlights per person, not per family.** All families containing the selected person turn `#1d7150` (`TreeView.tsx:883-884, 913-914`). For remarried people, separate families then read as one.
5. **Every card with children has its own "−" toggle,** so a couple has two. On single parents the toggle sits on the line start. On the deceased grey cards it adds noise.
6. **Sublabel truncation.** "Mbah Kakung · 19…", "Mbah Uti · ± 1943…" and "Mbah Haji · ± 192…" lose the dates even at 100–129 %. The pending ghost shows "Menunggu perse…". Cause: `.tree-node-sub` is `nowrap` + ellipsis inside a 184 px card.
7. **Relatives in the panel are alphabetical,** not in birth or marriage order, so the panel contradicts the canvas. Spouse chips lose names or truncate them.
8. **Positions change between views.** Ani's husbands swap sides between "Semua" and "Keturunan". The in-law side of a couple is alphabetical in the tree but father-left in "Leluhur". There is no layout animation, so switching views makes cards jump; only the camera animates (0.45 s).
9. **Default line choice** follows "most descendants including spouses' other children". Uji 2 opens on the ex-wife "Ani Wulandari"; Uji 3 opens on the in-law "Pak Harjo".
10. **The fit is unreadable.** At the opening zoom, 4 of 8 small trees render names at 7.7–8.8 px on a 1440 px desktop (60–68 %). On phones "Semua" + fit is 21–40 %.
11. **Phones hide even small trees.** Auto-fold triggers on 11–12-person trees: Hana in Demo Family and Fikri in Uji 6 become "1 anak" pills. The selected person is often off-screen (Anton, Ade, Alya). The tree area is about 260–360 px tall between the banners/line bar, the 176 px sheet, the 52 px button and the zoom bar.
12. **The minimap covers content** at the bottom-left (`01-garis-zoom-ahmad-two-marriages.png`, Hana's card). On very wide trees it is a 2–3 px strip.
13. **Duplicate API calls.** Every API call is made twice on load in dev: `/api/trees/10/`, `/people/`, `/relationships/` and so on. This is React StrictMode double effects in `next dev`; probably not in production, but worth checking.
14. **"Saran hubungan" is unsafe for every blended structure** (`page.tsx:216-231`), as listed in §4 (items 2, 3, 5, 8, 12).

---------------------------------------------------------------------------

## 6. Performance: Uji 9 (tree 10, 595 people), desktop 1440×900

**Method (`perf.py`, `perf2.py`).**

- **First paint:**
  - An init script sets a `MutationObserver` that records `performance.now()` when the first `.tree-node` enters the DOM, and again two `requestAnimationFrame`s later (first paint).
  - A `PerformanceObserver('longtask')` records long tasks.
  - The page is warmed once, then measured on a fresh navigation.
- **Full data:** answered from memory (pre-fetched), so no fetch overhead is added.
- **Panning:**
  - A scripted drag of 90–120 `mouse.move` steps, either as fast as possible or paced at 16 ms.
  - Meanwhile an in-page rAF loop records frame timestamps and the `.tree-world` transform string.
  - "Canvas updates/s" = number of distinct transforms ÷ wall time.
- **Caveats:**
  - `next dev` with the React development build, which is several times slower than a production build.
  - Headless Chromium on an Apple-silicon Mac.

| Scenario | Cards drawn / DOM elements | First card in DOM → painted (ms after navigation) | Long tasks during load | Pan result |
|---|---|---|---|---|
| As shipped (paginated), "Garis keturunan" | 1 / 275 | — → **318** | none | 60 fps, max frame 16.8 ms (nothing to draw) |
| Full data, "Garis keturunan", auto-folded (9 pills) | 38 / 683 | **442 → 458** (2nd run 544 → 565) | 95 ms @347, 77 ms @489 (2nd run 130 ms @414, 122 ms @608) | rAF 60 fps, p95 16.8 ms. 90 moves in 1.83 s = **49 canvas updates/s**, max frame 33 ms |
| Full data, switch to "Semua" (still folded) | 38 / 681 | switch = **156 ms** | — | — |
| Full data, "Semua" + "Perluas semua" (all expanded) | **595 / 6,996** (536 link groups) | expand = **389 ms** | 46 long tasks during the pans | 120 moves took 8.7 s: rAF "44 fps", p95 33 ms, **max 317 ms**, 10 frames > 50 ms, 9 > 100 ms. Paced test: 90 moves in **6.22 s = 14.5 canvas updates/s**, max frame **267 ms** |
| Hover sweep (60 moves) | 38 | — | — | 60 fps |

- **API timing (as shipped):** `/api/trees/10/people/` 79–148 ms, `/relationships/` 75–120 ms, `/api/trees/10/` 154–181 ms, all requested twice. After the first paint the panel requests `/people/730/relatives/` and `/media/`, also twice.
- **Interpretation:** loading is fine once the data is complete and the tree is folded. Full-tree interaction is not. The drag queue backs up, so the canvas lags 3–4 s behind a 1.5 s gesture. On a mid-range Android phone this will be far worse.
- **Folded-state screenshots:** `10-full-garis-default.png`, `10-perf-full-load.png`. Expanded: `10-perf-full-expanded.png`. As shipped: `10-perf-asis-load.png`.

---------------------------------------------------------------------------

## 7. Screenshot index

All files are in `(the design session's scratch folder, not in the repo)/shots/current/structures/`. Desktop is 1440×900 unless "phone" (390×844). "zoom" files are canvas-only clips.

**01 Demo Family**
- `01-garis-default` (92 %; Ahmad selected; banners)
- `01-garis-fit`, `01-semua-fit`, `01-keturunan-bapak-rahman` (same layout; Keturunan panel adds "1 usulan perubahan untuk orang ini · Lihat")
- `01-select-ahmad-rahman`
- `01-select-fajar` (wrong "Tambahkan Nadia" suggestion)
- `01-select-gita`
- `01-select-hana` (cards painted over the banners)
- `01-keturunan-ahmad-rahman` (two families merged by highlight + handles)
- `01-leluhur-hana`, `01-leluhur-fajar`
- `01-garis-zoom-ahmad-two-marriages` (129 %, clean when not selected)
- `01-phone-default`, `01-phone-semua-fit`

**02 Uji 1 · Poligami**
- `02-garis-default`, `02-garis-fit`, `02-semua-fit` (60 %)
- `02-garis-zoom-polygamy-row` (106 %, **wrong parentage**)
- `02-select-abdullah`
- `02-select-fatimah` (Umar chip without a name)
- `02-select-yusuf`
- `02-keturunan-abdullah`, `02-keturunan-abdullah-zoom-khadijah-stem` (108 %, **stem out of Fatimah's card**)
- `02-keturunan-fatimah`
- `02-leluhur-yusuf`, `02-leluhur-farhan`
- `02-phone-default`, `02-phone-semua-fit`

**03 Uji 2 · Cerai & menikah lagi**
- `03-garis-default`, `03-garis-fit`, `03-semua-fit`
- `03-garis-zoom-blended` (131 %)
- `03-select-ani-wulandari`, `03-select-budi-santoso`, `03-select-dodi-hermawan`, `03-select-gita-hermawan` (wrong suggestions)
- `03-keturunan-ani-wulandari`, `03-keturunan-budi-santoso`, `03-keturunan-dodi-hermawan`
- `03-leluhur-gita-hermawan`, `03-leluhur-hendra-hermawan`
- `03-phone-default`, `03-phone-semua-fit`

**04 Uji 3 · Turun ranjang & ipar**
- `04-garis-default`, `04-garis-fit`
- `04-semua-fit`, `04-semua-zoom-crossing-bars` (120 %, **crossing parallel bars**)
- `04-select-joko`, `04-select-tuti`, `04-select-yanti`, `04-select-bagus`
- `04-leluhur-yanti`, `04-leluhur-bagus`
- `04-keturunan-mbah-karto`, `04-keturunan-pak-harjo`, `04-keturunan-joko`
- `04-phone-default`, `04-phone-semua-fit`

**05 Uji 4 · Anak angkat**
- `05-garis-default`, `05-garis-fit`
- `05-semua-fit`, `05-semua-zoom-four-parents` (125 %, **floating stem**)
- `05-select-putri-rahmawati`, `05-select-rudi`, `05-select-tono`
- `05-leluhur-putri-rahmawati` (**birth parents dropped**), `05-leluhur-alya`
- `05-keturunan-rahmat-hidayat`, `05-keturunan-tono`
- `05-phone-default`, `05-phone-semua-fit`

**06 Uji 5 · Kembar & urutan lahir**
- `06-garis-default`, `06-garis-fit`, `06-semua-fit`
- `06-garis-zoom-twins-triplets` (107 %)
- `06-select-agus-setiawan`, `06-select-cahaya`, `06-select-rama`
- `06-leluhur-rama`, `06-keturunan-agus-setiawan`
- `06-phone-default`, `06-phone-semua-fit`

**07 Uji 6 · Pernikahan sepupu**
- `07-garis-default`, `07-garis-fit`, `07-semua-fit`
- `07-select-fikri`, `07-select-dimas`, `07-select-eka`
- `07-leluhur-fikri`, `07-leluhur-fikri-zoom-collapse` (110 %, **dangling stem**)
- `07-keturunan-mbah-sastro`, `07-keturunan-pak-darsono`
- `07-phone-default` (Fikri folded), `07-phone-semua-fit`

**08 Uji 7 · Orang tua tidak lengkap**
- `08-garis-default`, `08-garis-fit`, `08-semua-fit`
- `08-semua-zoom-single-parents` (117 %)
- `08-select-ilham`, `08-select-rizal`, `08-select-ade`, `08-select-bayu`, `08-select-yanto`, `08-select-wahyu`
- `08-leluhur-ilham`, `08-leluhur-rizal`, `08-leluhur-bayu`, `08-leluhur-ayu`
- `08-keturunan-dewi`, `08-keturunan-suparman`
- `08-phone-default`, `08-phone-semua-fit`

**09 Uji 8 · Keluarga lebar**
- As shipped: `09-asis-garis-default`, `09-asis-garis-fit`, `09-asis-semua-fit`, `09-asis-leluhur-mulyono`, `09-asis-keturunan-mulyono` (canvas lacks Wiwik that the panel lists)
- Full data: `09-full-garis-default` (folded), `09-full-garis-fit`, `09-full-semua-fit`, `09-full-semua-expanded-fit`, `09-full-garis-zoom32-founders`, `09-full-select-mansyur`, `09-full-select-dedi`, `09-full-search-dedi`, `09-full-search-qeela-ayuningtyas`, `09-full-leluhur-qeela-ayuningtyas`, `09-full-keturunan-mansyur`, `09-full-keturunan-soekardi`, `09-full-phone-default`

**10 Uji 9 · 600 orang**
- As shipped: `10-asis-garis-default`, `10-asis-garis-fit`, `10-asis-semua-fit`, `10-asis-leluhur-atmopranoto`, `10-asis-keturunan-atmopranoto`
- Full data: `10-full-garis-default` (**folded state**), `10-full-garis-fit`, `10-full-semua-fit`, `10-full-semua-expanded-fit`, `10-full-search-kromodiharjo`, `10-full-search-supomo-kurniawan`, `10-full-search-andi-nugroho`, `10-full-search-taufik-setiawan`, `10-full-search-murti`, `10-full-leluhur-taufik-setiawan`, `10-full-keturunan-harjopranoto`, `10-full-zoom-murti-remarriage`, `10-full-zoom-andi-adopted`, `10-full-phone-default`
- Performance: `10-perf-asis-load`, `10-perf-full-load`, `10-perf-full-semua`, `10-perf-full-expanded`

The failed run.py capture "09-full-select-qeela-ayuningtyas" was deleted: Qeela was folded and could not be clicked. `09-full-search-qeela-ayuningtyas.png` replaces it.

---------------------------------------------------------------------------

## 8. What a "flawless" renderer must pass

These are acceptance checks for the redesign, derived from the failures above.

1. Every spouse of a hub is adjacent to the hub, or joined by a tie that never passes behind a card. Each spouse's children descend from that spouse's own tie. A previous husband never sits between two co-wives.
2. No stem starts under a card that is not a parent, or in empty space. Every child's line touches each of its drawn parents, or a junction that visibly connects them.
3. Children with biological plus adoptive parents show both relations distinctly. "Leluhur" never drops parents silently.
4. Bars of different families never overlap horizontally in the same row gap, or are visually separable (per-family colour on hover/selection). Count of crossings in the 10 seeded trees = 0.
5. Repeated ancestors (cousin marriage) are drawn once with an explicit "same person" link. No dangling stems and no duplicate couple lines.
6. Canvas cues exist for:
   - ended marriage (divorce vs death), marriage order and years;
   - adopted vs foster vs step;
   - twins/triplets;
   - unknown parent;
   - cousin marriage;
   - deceased (keep the current calm style).
7. Selection highlights the selected person's own families distinctly from each other. Handles and toggles never cover links.
8. A couple's sides follow one convention in every view, and positions are stable when switching views. Layout changes animate.
9. All people and relationships load; the canvas and the panel agree. The panel lists relatives in birth and marriage order with full names, and its suggestions respect marriage dates and `end_reason`.
10. Readable at the opening view on a 1440 px desktop and a 390 px phone: name ≥ 11 px, or level-of-detail cards. A 12-children family and an 8-generation line are navigable without 15 % zoom.
11. 600 people: first view < 1 s, and dragging ≥ 50 canvas updates/s with all people expanded (production build).
