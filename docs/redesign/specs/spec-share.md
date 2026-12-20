# spec-share.md: share page, join flow, login (round 2, decide)

> Binding order: DECISIONS.md (including §11) wins over this file. Headings marked [VOID → DECISIONS §x] are replaced.

Owner of this spec: share and join lead. Status: decided, ready for the canvas (round 3) and the phased plan (round 4).
Scope: `/share/[token]` (phone and desktop), its WhatsApp preview and OG image, `/join`, `/join/[code]`, `/pay/[token]` metadata only, `/login` (sign in, register, password reset, Google), and the backend each of them needs.

## 0. Conventions used in this spec [PARTLY VOID → DECISIONS §11.2, §7.1: token names and motion values]

- **Visual values are tokens, not numbers**, where they are a design-system decision. The values come from `docs/redesign/DECISIONS.md` (parallel round-2 synthesis). Token names used here:
  - colour: `--field` (the deep green cover/OG field, flat, never a gradient), `--on-field` (cream text on field), `--on-field-muted` (secondary text on field, must be 4.5:1 on `--field`), `--brass` (fill on field), `--brass-ink` (text on `--brass`), `--bg`, `--surface`, `--surface-raised`, `--ink`, `--ink-muted`, `--accent-fill` (the one filled button on light surfaces), `--accent-ink` (text on it), `--accent-text` (green text/links), `--line-descent` (parent-child lines), `--line-couple`, `--line-trail` (the kinship path, brass family), `--line-dashed-adopt`, `--focus-ring`, `--danger-text`, `--pending-text`, `--pending-tint`.
  - type: `--font-display` (heritage serif), `--font-ui` (UI sans), `--t-meta` (14 px), `--t-body` (16 px), `--t-lead` (18 px), `--t-h3` (20 px), `--t-h2` (24 px), `--t-cover` (cover title), `--t-num` (cover numerals).
  - motion: `--dur-press` (120), `--dur-state` (200), `--dur-move` (320), `--dur-exit` (200), `--dur-reveal` (600), `--ease-enter`, `--ease-exit`, `--ease-move`. Only `transform`, `opacity` and colour properties animate. Base styles are the final state; `@media (prefers-reduced-motion: reduce)` shows the final state at first paint.
  - space/size: `--tap` = 48 px (preferred touch target; 44 px is the floor), `--radius-btn`, `--radius-card`, `--radius-sheet`.
- **Fixed numbers in this spec are product numbers** (px sizes for legibility floors, timings for budgets, limits), not taste. Legibility floors from the brief bind: body and inputs ≥ 16 px, UI text ≥ 14 px, names on screen never below 12 px, targets ≥ 44 px (48 preferred).
- **Brand string**: copy below writes the brand as **Jejak Silsilah** (the live domain is jejaksilsilah.id, the sender name is "Jejak Silsilah"). It must come from one constant, `SITE_NAME` in `frontend/lib/site.ts`, so a final naming call (see Open questions) is a one-line change; the visual wordmark is always the shared `<Wordmark/>` component from `docs/redesign/specs/spec-pages.md` §header (mark + name), never typed text. "Silsilah" alone is never used as the product name in UI copy.
- **Register**: "Anda" everywhere. No "kamu" or "-mu" on any surface in this spec.
- **Language**: Indonesian is the default on every route in this spec; English is opt-in. Every string below has an `id` and `en` value; keys live in `frontend/lib/i18n-share.ts` (share), `frontend/lib/i18n-join.ts` (new: join, moved out of `i18n.tsx`/`i18n-collab.ts`) and `frontend/lib/i18n-auth.ts` (new: login, register, reset).
- **Files**: paths are relative to the repo root (`frontend/…`, `backend/…`). "S/" means the design session's audit folder (not in the repo).
- **Fictional data only**: examples use the seeded families (Keluarga Rahman / Demo Family, Uji 1 · Poligami). "Dewi" is the seeded sharer.

Dependencies on other round-2 specs (do not duplicate, link):
- The tree canvas itself (card anatomy, lines, folding, gestures, FLIP) belongs to the tree spec. This spec states only what the **share variant** needs from it (§1.5) and the acceptance checks the share page runs.
- The global locale plumbing (cookie, `proxy.ts`, `I18nProvider` initial locale, `<html lang>`) and `humanizeError` belong to the system spec. This spec states the behaviour the share, join and login routes require (§1.10, §4.6).
- The kinship engine is specified here in full (§1.8), because the share answer is its main consumer; the members' panel and the backend calculator must adopt the same table.

---

## 1. The phone journey from a WhatsApp link

Reference device: 390 × 844 CSS px (visible area in WhatsApp's in-app browser about 390 × 700), and 360 × 800 for the low end (visible about 360 × 660). Network: "Slow 4G" (150 ms RTT, 1.6 Mbps down) with 4× CPU throttle.

### 1.1 The WhatsApp preview card [PARTLY VOID → DECISIONS §9.1, §11.19, §11.21: brass, uppercase kickers, digits]

**`familyTitle(name, locale)`**: new pure function in `frontend/lib/family-title.ts`, the only way any surface turns a tree name into a title.

| Tree name (as typed) | `id` result | `en` result |
|---|---|---|
| starts with "Pohon" or "Silsilah" (case-insensitive) | the name unchanged | the name unchanged |
| starts with "Keluarga " (case-insensitive) | `Pohon ` + name → "Pohon Keluarga Rahman" | name + ` family tree` → "Keluarga Rahman family tree" |
| anything else ("Bani Abdullah", "Trah Mbah Darmo", "Demo Family") | `Pohon Keluarga ` + name → "Pohon Keluarga Bani Abdullah" | name + ` · Family tree` |

Trim and collapse whitespace first. Used by: share metadata, share OG alt, `spub.waText`, `sharebtn.waText`, join metadata, pay metadata and `pay.for`. Acceptance: no rendered string anywhere contains "Keluarga Keluarga" (grep the rendered HTML of the 10 seeded trees, whose names include "Demo Family" and "Uji …", plus a unit table of the three rows above).

**Metadata** (`frontend/app/share/[token]/page.tsx`, `generateMetadata`). Always Indonesian (the preview is seen by the whole group, whatever one reader's language):

| Field | Whole-tree link | Branch link (`scope = "branch"`) |
|---|---|---|
| `title.absolute` / `og:title` | `{familyTitle}` → "Pohon Keluarga Rahman" | `Cabang {root name} · {familyTitle}` → "Cabang Ahmad Rahman · Pohon Keluarga Rahman" |
| `description` / `og:description` | `{n} orang · {g} generasi · sejak {y}. Lihat silsilahnya dan temukan bagaimana Anda bersaudara.` ("sejak {y}" omitted when null; "{g} generasi" omitted when 0) | same |
| `og:site_name` | `Jejak Silsilah` | same |
| `og:url` | `{SITE_URL}/share/{token}` (new; missing today) | same |
| `og:locale` | `id_ID` | same |
| `og:image:alt` | `Bagan {familyTitle}: {n} orang dalam {g} generasi` | same |
| `twitter:card` | `summary_large_image` | same |
| robots | `noindex, nofollow` (keep) | same |
| Dead link | title "Tautan pohon keluarga tidak aktif · Jejak Silsilah", description "Minta tautan terbaru di grup keluarga Anda." | same |

Length budget: title ≤ 60 characters (truncate the tree name with "…" before `familyTitle` if needed), description ≤ 155.

**OG image** (`frontend/app/share/[token]/opengraph-image.tsx`, rebuilt). 1200 × 630, PNG, ≤ 150 KB.
- Background: flat `--field` (resolve the token value to a hex constant in `frontend/lib/og-tokens.ts`, generated from the same source as the CSS tokens). **No radial gradient, no glow.**
- **Square-safe composition**: everything that carries meaning sits inside the centre 630 × 630 square (x 285 → 915), so WhatsApp's square thumbnail crop keeps it. Centred, top to bottom:
  1. the family outline (§1.3 `FamilyOutline`, same geometry as the cover), box 520 × 210 at y 56, lines `--line-descent`-on-field colour, founders as `--brass` dots, others `--on-field` dots
  2. kicker at y 300: "POHON KELUARGA" or "SATU CABANG POHON KELUARGA", `--font-ui` 600, 22 px, letter-spacing 0.14 em, `--brass`
  3. tree name at y 336: `--font-display` 600, centred, max width 600, 2 lines max, size 72 / 60 / 50 px for ≤ 18 / ≤ 30 / longer characters, `--on-field`
  4. facts line: "12 orang · 4 generasi · sejak 1940", `--font-ui` 500, 28 px, `--on-field-muted`
  5. at y 570, centred: the brand mark (16 px) + "jejaksilsilah.id", 22 px, `--on-field-muted`
- Fonts: **bundled static TTF subsets** in `frontend/lib/og-fonts/` (display 600 and UI 500/600, Latin + Latin-ext), read with `fs.readFile` at module scope. Remove the Google Fonts fetch from `lib/og-image.tsx` for every OG route (landing and blog too), so a slow Google response can never stick a fallback-font card in WhatsApp's cache. Keep `isFont` as a build-time assertion.
- Empty tree (0 people): outline area shows nothing; facts line reads "Pohon keluarga yang baru dimulai".
- Acceptance: render both seeded share links (Demo Family, Uji 1 · Poligami) and centre-crop to 630 × 630: kicker, full name and facts are fully inside; Uji 1's three wives are joined to Abdullah by couple lines (no floating dots).

**Per-person preview** (P2). A `?p={id}` link to a **deceased** person gets its own card: route handler `frontend/app/share/[token]/og/[personId]/route.tsx` (file-convention OG images cannot read query strings), referenced from `generateMetadata` when `searchParams.p` is set. Content: kicker "MENGENANG", the person's display name (title prefix + name), years "1940 – 2015", "dari {familyTitle}". Living people, or a person outside the link, fall back to the tree card. Title: `Mengenang {name} · {familyTitle}`. Backend: `GET /api/share/{token}/summary/?p={id}` adds `person: {name, title_prefix, born_year, died_year}` only when that person is inside the link and `is_living = false`.

### 1.2 First paint: server-rendered, never "Loading…"

Today: `SharePage` returns a client `ShareView` that paints a logo and "Loading…" (English), fetches `/api/share/{token}/`, then fades the cover in: cover at 3.6 s on a throttled phone (`docs/redesign/audit/capture-public.md` §8.6).

Decided architecture (`frontend/app/share/[token]/page.tsx`):

```
SharePage (server component)
├─ summary = await getShareSummary(token)          // React cache(); shared with generateMetadata and the OG route
├─ if !summary → <DeadLink kind="gone"/> (server-rendered, §1.12)
├─ seen = cookies().get("silsilah_seen") contains tokenKey(token)
├─ <ShareShell summary seen locale>               // server: header + cover (or tree frame when seen)
│    ├─ <ShareHeader/>                             // server HTML; islands: search button, language switch, ⋯ menu
│    ├─ {!seen && !searchParams.p && <ShareCover summary/>}   // server HTML, complete, no client JS needed to read it
│    └─ <Suspense fallback={<TreeFrameSkeleton/>}>
│          <ShareTreeData token view>              // server: awaits the full payload, streams it in the same response
│             <ShareView initial={payload} view>    // client: canvas, sheet, kinship, search
│                {view === "daftar" && <ShareList payload/>}   // server-rendered list (§1.5) passed as children: the no-JS path
│             </ShareView>
│       </Suspense>
```

- `getShareSummary` (rename of `fetchShareSummary` in `frontend/lib/share-server.ts`) is wrapped in React `cache()` so metadata, page and OG image make **one** API call per request. Timeout stays 4 s.
- The full payload (`/api/share/{token}/`) is fetched **on the server** inside the Suspense boundary and streamed after the cover HTML, so the phone makes no second round trip. The client `ShareView` receives it as the `initial` prop and does not fetch on mount (it still refetches on "Coba lagi").
- **Summary endpoint additions** (`backend/people/views.py` `PublicShareSummaryView`): `shared_at`, `root_id`, `founders` (§1.3), `kinship_style`, `tree_id`, `shape` v2 (§1.3), `allow_join` (§1.9). `shared_by` becomes the sharer's **display name** (first name, else nothing; never the username).
- **What renders without JavaScript**: the header (brand, family name, counts), the full cover (outline, counts, founders, privacy line), and the two cover actions as links: "Lihat pohon keluarga" is `<a href="?v=daftar">` and "Cari nama saya" is `<a href="?v=daftar#cari">`. With JS, both are intercepted (`preventDefault`) and open the canvas or the picker instead. The `?v=daftar` page is a complete server-rendered generation list (§1.5), so a visitor with JS off, a screen reader, or a failed hydration still reads the whole family.
- `silsilah_seen` cookie: set by the client when the cover is dismissed. Value: up to 20 comma-separated `tokenKey`s (first 10 characters of the token's SHA-256 hex), newest first; `Path=/share; Max-Age=31536000; SameSite=Lax`. Replaces `localStorage silsilah_share_seen_{token}`. When the server sees the key, it renders the tree frame directly (no cover flash for returning visitors). The ⋯ menu item "Tentang pohon ini" reopens the cover.
- Loading UI anywhere on this route is a skeleton in the final layout (header, a 3-row ghost of cards, the sheet peek), never a word. The only spinner-like loop allowed is the skeleton shimmer while the payload streams.

### 1.3 The cover [PARTLY VOID → DECISIONS §9.1: the whole look (logic kept)]

Component: `frontend/components/share/ShareCover.tsx`, rewritten as a **server component** (no `"use client"`, no hooks). Its two buttons are a tiny client island `CoverActions.tsx`. The cover is no longer a `role="dialog"` overlay on top of an unrendered tree: it is the first section of the page, and the canvas mounts below/behind it. Only one `h1` exists on the page: the cover title while the cover shows; the header's family name is a `p` until the cover is dismissed, then it is promoted (`h1` is rendered by the header when `seen`, otherwise by the cover).

**Phone layout (390 wide, top to bottom; field colour full-bleed `--field`, text `--on-field`):**

```
┌──────────────────────────────────────┐
│ ◆ Jejak Silsilah              [ EN ] │  56 px bar: mark+wordmark (link "/"), language switch 48×48
│                                      │
│        ●━━━━┳━━━━●                   │  FamilyOutline: height clamp(120px, 26vh, 210px),
│      ┏━━━━━━┻━━━━━━┓                 │  width 100% − 32 px, the real shape of THIS family
│      ●       ●     ●                 │
│    ┏━┻━┓   ┏━┻━┓                     │
│    ●   ●   ●   ●                     │
│                                      │
│ POHON KELUARGA                       │  --t-meta 14 px, 600, 0.14em, --brass
│ Keluarga Rahman                      │  --font-display, --t-cover (≥ 40 px on 390), max 2 lines, then "…"
│ Dibagikan oleh Dewi · Desember 2026  │  --t-meta, --on-field-muted
│ ──────────────────────────────────── │  1 px rule, --on-field at 20 % (decorative)
│ 12 orang   4 generasi   sejak 1940   │  numerals --font-display --t-num; words --font-ui 16 px
│                                      │
│ BERAWAL DARI                         │  --t-meta 600 0.14em --on-field-muted
│ (BR) H. Bapak Rahman  & (IS) Hj. Ibu │  avatars 44 px, names 16 px, years 14 px
│      1940 – 2015          ± 1943 –   │
│                                      │
│ [   Lihat pohon keluarga   →   ]     │  52 px, full width, filled --brass / --brass-ink (the one filled button)
│ [   ⌕  Cari nama saya          ]     │  48 px, full width, 1.5 px border --on-field at ≥ 3:1, text --on-field
│ 🔒 Nama semua kerabat terlihat.      │  lock line-icon 16 px; --t-meta; --on-field-muted (≥ 4.5:1)
│    Detail kerabat yang masih hidup   │
│    dirahasiakan. Selengkapnya        │  "Selengkapnya" = text button, 44 px tall hit area → privacy sheet (§1.11)
└──────────────────────────────────────┘
```

- Vertical rhythm: content block is bottom-aligned on phones (thumb zone), the outline takes the free space above. Below 680 px visible height, the outline shrinks to its 120 px minimum and the founders collapse to one line ("Berawal dari H. Bapak Rahman & Hj. Ibu Siti", avatars hidden).
- The stats are one inline row in reading order: **"12 orang · 4 generasi · sejak 1940"** (number then word; "sejak" before its year). The current column-reverse "1940 / sejak" is removed. Markup: `<p class="cover-stats">` with three `<span>`s, numerals wrapped in `<b class="num">`; no `dl` (it is a sentence, read as one by screen readers). Omit "sejak" when no deceased person has a birth year. Numbers never count up.
- **No autofocus** on any cover control (it painted a focus ring on load). Focus lands on the document; the first Tab stop is the brand link.
- The lock line is 14 px, not 12, and uses `--on-field-muted` measured ≥ 4.5:1 on `--field` (today 4.14:1 at 12 px fails).

**Founders** (`summary.founders`, computed on the server from `root_id`):
- `root_id` = `share.root_person` (branch link) → else `tree.main_root` if inside the link → else the top person with the most descendants (the rule already in `PublicShareSummaryView`). The client uses the same `root_id` for the initial selection, which fixes the arbitrary first panel ("Ahmad Rahman" instead of the founder; `docs/redesign/audit/capture-public.md` §8.2).
- `founders` = `[root, ...all spouses of root]`, spouses ordered by marriage `start_date` (nulls last), then id. Each item: `{id, name, title_prefix, gender, is_living, born_year (deceased only), died_year, born_approx, photo_url (deceased only)}`.
- **One spouse**: the pair row as drawn above, "&" in `--font-display` italic `--brass`.
- **Two or more spouses** (polygamy or remarriage): the root on the first line, then the label "bersama" (14 px, `--on-field-muted`) and the spouses as a wrapped row of chips (avatar 32 px + name 16 px), in marriage order. Never drop a spouse. More than 4 spouses: show 4 and "+{n} lainnya". Copy (id/en): `cover.with` "bersama" / "with".
- Avatar: deceased person with a photo → the photo (circle, 1.5 px `--on-field` 40 % ring); otherwise initials on `--field` raised one step. Never a gender colour alone; the initials carry identity.

**`FamilyOutline`** (`frontend/components/share/FamilyOutline.tsx`, pure SVG, no hooks; imported by the cover, the desktop cover, the join preview, the login hero and the OG image, so they all draw the same thing):
- Input: `shape` v2 from the summary. Output: an `<svg role="img" aria-label="Bagan garis keturunan: 4 generasi">` with one `<g class="gen" data-gen="n">` per generation row (used by the reveal, §5.3).
- Couples are drawn as a horizontal line between the two dots; children hang from the **midpoint of their parents' couple** when both parents are in the shape, otherwise from the one parent. Line style: parent-child 2 px `--line-descent` (on-field variant), couple 2.5 px `--brass` at 70 %. Dots: founders 9 px radius `--brass`; others 6 → 4 px by depth, `--on-field`. Adopted links are **not** distinguished in the outline (privacy: the outline is public in the OG image).
- Aspect: the SVG uses `preserveAspectRatio="xMidYMid meet"` with a viewBox of `0 0 1000 {rows × 160}`.

**Shape v2** (`backend/people/graph.py` `line_shape`, rewritten; output still contains no ids, names or dates):
```json
{"v": 2,
 "nodes": [[x, gen], ...],                    // x in 0..1, gen 0 = founders
 "couples": [[i, j], ...],                    // node indexes, same gen
 "families": [[i, j_or_-1, [k, ...]], ...]}   // parents (second may be -1) and their children's indexes
```
- Founders: the root and **all** its spouses on row 0, root first, spouses alternating right/left of the root in marriage order (first spouse right, second left, third right…), so each couple line is short and no spouse floats free (fixes Uji 1's three disconnected wives).
- For each descendant: their spouses that are inside the link are **not** added (keeps the outline a descent line, as today), but a child with two parents in the shape hangs from that couple.
- Children of a polygamous founder are grouped under the couple with their mother (family = `[root, wife, kids]`), groups ordered by the wife's position.
- Limits unchanged: `max_gens = 5`, `max_nodes = 160`; when truncated, add `"more": true` and the cover shows nothing extra (the counts already tell the size).
- Back-compat: the OG route and cover accept v1 (`edges`) until the backend ships; delete v1 handling after.
- Test: `backend/people/tests/test_graph_shape.py`: monogamous (Demo Family), poligami (Uji 1: 3 couples on row 0, each wife's children under her couple), single founder with no spouse, 600-person tree (≤ 160 nodes, ≤ 50 ms).

**Desktop cover (≥ 1024 px):** two columns in a 1200 px max container, vertically centred in the viewport: left 5/12 = the text block above (title `--t-cover` desktop step, stats, founders, both buttons side by side, filled first, each auto width ≥ 220 px); right 7/12 = `FamilyOutline` at up to 640 × 440. The empty right half and the 10 % "ghost tree" are removed.

### 1.4 From cover to tree

- "Lihat pohon keluarga" (or Enter on it) → set the `silsilah_seen` cookie → the cover leaves: `opacity 1 → 0` and `translateY(0 → -16px)`, `--dur-exit` `--ease-exit`; the canvas below is already mounted and laid out, so nothing else moves. Then the header family name becomes the `h1` and focus moves to the canvas region (`tabIndex=-1`, `aria-label="Pohon {familyTitle}"`).
- The canvas's opening frame (§1.5) is computed before the cover leaves, so the first frame after the cover is the final frame. **No second arrival animation** on the tree: the arrival moment of this page is the outline reveal on the cover (§5.3). Returning visitors (cookie set) get no arrival motion at all.
- If the payload has not streamed yet when the button is pressed (very slow network), the button shows a 16 px inline progress ring and the label "Menyiapkan pohon…", stays enabled, and the cover leaves as soon as `ShareView` mounts. No full-screen loader.
- "Cari nama saya" → the cover stays, and the "Yang mana Anda?" picker opens as a bottom sheet over it (§1.8). Choosing a name dismisses the cover and opens the tree **centred on that person** with the "Anda" marker (§1.8).
- `?p={id}` deep links skip the cover and open on that person (keep).

### 1.5 The tree on a phone at 390 px [PARTLY VOID → DECISIONS §8.6, §9.1, §9 row 24, §4.7: items 1, 2, 4, 5; uppercase list headers; dashed adopted segment]

**Decision: both, with a switch. "Pohon" (canvas with semantic zoom) is the default; "Daftar" (generation-by-generation list) is one tap away, is the no-JS and screen-reader path, and is server-rendered.** Reason: the canvas is the "wow" that sells the product and the shape that makes a family recognisable; the list is what a grandparent can read without pinching and what works in a broken in-app browser. Neither alone serves the whole audience.

**Switch**: a segmented control "Pohon | Daftar" (EN "Tree | List"), top-left of the content area, 44 px tall, each segment ≥ 88 px wide, line icons (tree / list) beside the labels, `role="radiogroup"`, selected segment marked by fill **and** a check-free weight change (600 vs 500), not colour alone. Persisted in `localStorage silsilah_share_view` ("pohon" | "daftar"); `?v=daftar` in the URL wins (server render). Switching on the client renders `ShareList` from the payload already in memory and updates the URL with `history.replaceState` (no server round trip).

**Share-variant requirements on the canvas** (`TreeView variant="share"`; the tree spec owns the implementation):
1. **No name is ever drawn below 12 px on screen.** Semantic zoom by on-screen card width `w = cardWidth × k`:
   - `w ≥ 150 px` → **full card**: avatar, name (up to 2 lines), sub-line.
   - `96 ≤ w < 150 px` → **name card**: no avatar, no sub-line; the short name (nickname, else first two words of the name) in a font counter-scaled to `max(12px, nameSize × k)` on screen, 1 line, ellipsis.
   - `w < 96 px` → **shape**: each person is a 16 px (screen) dot on the same lines; no text at all. A one-time hint chip at the top of the canvas: "Perbesar untuk melihat nama" (EN "Zoom in to see names"), dismissed by any zoom or after 4 s (opacity, `--dur-state`); not shown again on this device (`localStorage silsilah_share_hint_zoom`). Tapping a dot zooms to the full-card level centred on it (`--dur-move`, `--ease-move`).
   - Generation labels (Roman numeral + decade, e.g. "III · 1960-an") stay at 14 px on screen at every level and never overlap a card.
2. **Opening frame on a phone**: full-card level (`w` ≈ 170 px), the founders' couple centred horizontally, its top 24 px below the switch, so generation II is visible below it. Never "fit the whole tree" on a phone (that produced 5.9 px names).
3. **Default view mode**: the root's line ("Garis keturunan"), as today. The four-mode radiogroup ("Garis keturunan | Semua | Leluhur | Keturunan") and the "Garis keturunan {name}" pill are **hidden** on share. Their one useful choice moves into the ⋯ menu as "Tampilkan semua orang" / "Tampilkan garis utama saja" (EN "Show everyone" / "Show the main line only"). Once a visitor has picked themselves (§1.8), the ⋯ menu also offers "Tampilkan leluhur saya" (Leluhur mode rooted at "Anda").
4. **Cards on public links**: deceased → sub-line = years ("1940 – 2015", "± 1943 – 2020"). Living → **no "Masih hidup" sub-line** (it carried no information on 10 of 12 cards); the sub-line shows the relation to the visitor when "Anda" is set ("Sepupu Anda"), otherwise the name is vertically centred alone.
5. **Controls**: bottom-right, above the sheet peek: three 48 × 48 icon buttons stacked: "Perbesar" (+), "Perkecil" (−), "Kembali ke leluhur" (home). Each has an `aria-label` and a visible tooltip on long-press only. No zoom percentage on phones. The minimap stays hidden ≤ 640 px.
6. **Gestures**: one-finger pan, pinch zoom around the midpoint, double-tap to zoom in one level, tap a card to select it. Hover effects are mouse-only.
7. **Selection** moves the camera only when the selected card is outside the visible area (between header and sheet peek), easing it to the nearest edge plus 24 px, `--dur-move`. Selecting a visible card does not move the camera (today it recentres and can strand the tree mid-screen).

**`ShareList`** (`frontend/components/share/ShareList.tsx`, pure component, no hooks, rendered by the server for `?v=daftar` and by the client after a switch):

```
[ Pohon | Daftar ]                                     44 px
GENERASI I · 1940-an · 2 orang                         sticky 44 px header, --t-meta 600, --surface-raised
┌──────────────────────────────────────────────┐
│ (BR) H. Bapak Rahman          1940 – 2015    │  family block header: the couple (or single parent)
│ (IS) Hj. Ibu Siti           ± 1943 – 2020    │  rows 56 px min, name 16 px 600, years 14 px --ink-muted
│ │  Anak:                                     │  --t-meta --ink-muted
│ ├─ Ahmad Rahman · anak ke-1   Lihat keluarga↓│  child row 56 px; "Lihat keluarga ↓" link (44 px) when they have children
│ └─ Dewi Rahman  · anak ke-2                  │
└──────────────────────────────────────────────┘
GENERASI II · 1960-an · 4 orang
┌──────────────────────────────────────────────┐
│ (AR) Ahmad Rahman                            │
│ (N)  Nadia · istri ke-1 · cerai              │  marriage tags in words, never colour alone
│ │  Anak dari Nadia:                          │  children grouped per other parent when there are 2+ partners
│ ├─ Budi …                                    │
│ (R)  Rina · istri ke-2                       │
│ │  Anak dari Rina:                           │
│ └─ Fajar · anak angkat                       │  dashed left rule + the words "anak angkat"
└──────────────────────────────────────────────┘
```
- Built from the same `generationOf` and family grouping the canvas uses (`frontend/lib/share-family.ts`), so both views agree. Family blocks within a generation follow the canvas's left-to-right order.
- The left rule of each block is 2 px `--line-descent` (≥ 3:1 on `--surface`); adopted children's segment is dashed **and** labelled.
- Every row is a link `?p={id}` (works without JS: it opens the server-rendered person page section, see below); with JS it opens the person sheet.
- Without JS, `?v=daftar&p={id}` renders the person's profile (§1.6) as a server section at the top of the list with an anchor `#orang`.
- "Lihat keluarga ↓" scrolls to the child's own block (`#k-{id}`), with a 2 s `--surface-raised` → `--surface` colour fade on the target block (colour only; skipped under reduced motion).
- Long lists (500 people): render all rows (text is cheap; 500 rows ≈ 60 KB HTML before gzip); no virtualisation needed. Acceptance: Uji 8 (122 people) list view LCP ≤ 1.5 s throttled.

### 1.6 Person sheet (phone) and person panel (desktop) [PARTLY VOID → DECISIONS §9 row 14, §8.2, §4.8: detents, dashed deceased chips, italic nickname]

**Phone sheet** (`frontend/components/ui/BottomSheet.tsx`, existing, restyled): two snap points, **peek 152 px** and **expanded 88 dvh**. Handle row is a full-width 44 px button (`aria-expanded`, label "Tampilkan detail {name}" / "Sembunyikan detail"). Drag, tap on handle, or tap on the peek row toggles. Snap animation: `transform` only, `--dur-move` `--ease-move`, with no overshoot (the audit's 2.4 % settle is dropped; simpler and calmer).

**Peek content** (what a visitor sees without dragging):
```
━━━━  (handle)
(AR)  Ahmad Rahman                         [↗]   avatar 48; name --font-display 20 px 1 line; share icon button 48×48
      Masih hidup · Anak ke-1 dari 2             --t-meta --ink-muted
[⇄ Bagaimana saya bersaudara dengan Ahmad?]      48 px, outline button, full width
```
- When "Anda" is set and the selected person is someone else, the button row is replaced by the answer line: relation chip "Ayah Anda" (`--accent-text` on `--surface-raised`, 14 px 600, line icon) + text button "Lihat jalurnya" (expands the sheet to the kinship block).
- When the selected person **is** "Anda": "Ini Anda" chip + text button "Bukan saya" (clears the pick).

**Profile content order** (expanded sheet and desktop panel; `frontend/components/share/PublicProfile.tsx`):
1. **Header**: portrait 72 × 88 (photo only for deceased; initials otherwise), name `--font-display` `--t-h2`, nickname "“Mbah Haji”" italic 16 px, years or "Masih hidup", relation chip (if "Anda" set), birth position "Anak ke-2 dari 4 bersaudara" (from the corrected numbering scope, model spec B8), "Kampung asal: Pekalongan" (deceased only, from data).
2. **Kinship block** (§1.8), moved **up** from below the family chips.
3. **Perjalanan hidup** timeline (when ≥ 2 dated moments; living people's moments are redacted server-side, so it is effectively for the deceased). Show every marriage, not only the earliest ("Menikah dengan Abdullah · 1942"); precision marks kept ("± 1920").
4. **Facts** (`dl`): Lahir, Wafat, Dimakamkan, Kampung asal, Marga (deceased; living show only Marga).
5. **Keluarga** (chips 44 px tall, avatar 28, name 16 px; deceased chips get a dashed border **and** the years in the accessible name):
   - "Orang tua" (bio); "Orang tua angkat" (non-bio, when not redacted); "Ayah tiri" / "Ibu tiri" (a parent's spouse who is not a parent; heading by gender, "Orang tua tiri" when empty).
   - "Pasangan", ordered by marriage start then id (never alphabetical), each with words: "istri ke-1 · wafat 1990", "suami · cerai", "istri ke-2". Ordinals only when there are 2+ spouses. Status words come from `end_reason` (cerai / wafat), muted text, never red.
   - "Anak": grouped by the other parent when 2+ partners have children: sub-headings "Anak dari Siti Aminah (3)", "Anak dari Fatimah (2)", "Anak (orang tua lain belum diisi)" for children with one recorded parent. Adopted children carry the word "angkat".
   - "Saudara kandung" (both parents shared), "Saudara seayah" / "Saudara seibu" (one shared parent; side from that parent's gender; "Saudara satu orang tua" when the parent's gender is empty), "Saudara" (only one parent recorded for either: unknown, not "half"; model spec B6).
6. **Catatan** (deceased only), **Foto** (deceased only, 3-column grid, lightbox with swipe left/right and pinch zoom; keyboard arrows on desktop).
7. **Privacy notice** for living people (one line, §1.11 copy), with "Selengkapnya".
8. **Actions**: heading "Bagikan profil ini"; [Salin tautan] [Kirim lewat WhatsApp] as two outline buttons 48 px (WhatsApp line icon, no WhatsApp-green fill); then text button "Ada yang salah?" (§1.9).
9. **Ask card** (§1.9): "Ini keluarga Anda?" + the page's one filled button "Minta bergabung". Members see "Anda anggota pohon ini." + link "Buka di aplikasi →" instead.
10. **Footer**: "Dibuat dengan Jejak Silsilah · Buat pohon keluarga Anda, gratis →" (one link, the whole line after "·").

### 1.7 Search

- Trigger: header icon button 48 × 48 "Cari nama" on phones; on desktop a field-like button "Cari nama" + `⌘K` / `Ctrl K` key cap (`/` also opens it).
- **Phone**: a full-height sheet (slides up, `--dur-move`): input at the top (16 px+, `type="search"`, `enterkeyhint="search"`, placeholder "Ketik nama kerabat…", no autofocus delay tricks: focus on open is fine here because the user asked to search), a "Tutup" text button (48 px). No key caps (no "Esc", no "↵") on touch.
- Results: rows 56 px: avatar 32, name 16 px with the matched part in 600, sub-line 14 px = years for the deceased, otherwise the **disambiguator** "anak {Parent1} & {Parent2}" (first names; "anak {Parent1}" with one parent; "menantu {Parent-in-law}" for married-in people with no parents in the link; nothing when none). Nicknames match too ("Mbah Haji").
- Ranking: starts-with on any word, then contains; ties by generation then birth order. Max 20 results, then "Ketik lebih lengkap untuk mempersempit" (14 px).
- States: empty input → "Ketik minimal 2 huruf."; no match → "Tidak ada “{q}” di pohon ini. Coba nama panggilan atau ejaan lain." Results count announced in an `aria-live="polite"` region: "{n} nama ditemukan".
- Picking a result closes the sheet, switches to the person (canvas: camera eases to them; list: scrolls to the row) and selects them.
- Desktop palette: same ranking and rows, centred 560 px dialog, keyboard ↑↓ Enter Esc.

### 1.8 "Bagaimana saya bersaudara?" (the hook)

Today: buried below the family chips, blood-only (`kinStruct`), so every in-law reads "tidak punya hubungan darah dengan Anda", siblings are "saudara laki-laki", nothing is drawn on the tree (`docs/redesign/audit/pages.md` §2.1 E, `docs/redesign/audit/model.md` §4.4).

#### 1.8.1 Picking "Anda"

- Entry points: cover "Cari nama saya"; the sheet peek button "Bagaimana saya bersaudara dengan {name}?"; the kinship block in the profile; ⋯ menu "Saya yang mana?".
- Picker: bottom sheet on phones (expanded snap), 440 px dialog on desktop. `h2` "Yang mana Anda?"; hint (16 px) "Pilih nama Anda sekali. Setiap profil lalu menunjukkan hubungan Anda dengannya. Pilihan ini hanya tersimpan di perangkat ini."; search input (16 px, label above, not placeholder-as-label) "Nama Anda", placeholder "Ketik nama Anda…"; result rows exactly as §1.7 (with the "anak {Parent}" disambiguator, because living people have no years). Autofocus the input when the picker opens (the visitor just asked for it).
- States: under 2 characters "Ketik minimal 2 huruf."; no match "Nama Anda belum ada di pohon ini." + outline button "Minta ditambahkan ke pohon" (→ §1.9 join request with "Tambahkan saya"); "Batal" text button (48 px).
- Stored in `localStorage silsilah_share_me_{token}` (keep). Never sent to the server unless the visitor sends a join request.
- After a pick: picker closes; cover (if open) leaves; the canvas eases to frame "Anda" and the selected person (or "Anda" alone if picked from the cover); an `aria-live` message: "Anda memilih {name}. Ketuk siapa saja untuk melihat hubungan Anda."

#### 1.8.2 The engine: `frontend/lib/kin-path.ts` (replaces `kinStruct`; pure, no React) [PARTLY VOID → DECISIONS §11.15: steps 2-3]

```
kinPath(g: ShareGraph, me: number, other: number): KinResult
KinResult = {
  kind: "self" | "blood" | "affinal" | "none",
  path: number[],                 // person ids from me to other, inclusive
  hops: ("up" | "down" | "spouse")[],
  label: LabelKey + params,       // resolved by kinLabelId / kinLabelEn
  detail?: string,                // compositional sentence, §1.8.4
  also?: KinResult,               // a second relation (e.g. cousin marriage), at most one
  callTerm?: string               // "Biasa dipanggil", regional, §1.8.5
}
```
1. `me === other` → `self`.
2. **Blood**: lowest common ancestor exactly as today (`up = a`, `down = b`, minimise `a + b`, then `max(a, b)`), walking **all** parent edges, excluding archived people (already absent from share payloads). The path goes me → … → ancestor → … → other through the parent on the shortest side (when two parents qualify, prefer the bio parent, then the father, then the lower id).
3. **Affinal** (only if no blood relation, or to fill `also`): breadth-first search over up/down/spouse hops, at most **2 spouse hops** and **6 hops total**; choose fewest spouse hops, then fewest hops, then the path whose first hop is "up" (prefer my side). Classify the hop signature with the table below.
4. Neither → `none`.
5. `also`: if a blood result exists **and** an affinal path with a different label exists with ≤ the same number of hops (e.g. cousin marriage, turun ranjang), attach it.
6. Sibling order and side are computed per §1.8.3. Performance: ≤ 5 ms for a 600-person graph on a mid-range phone (memoise ancestor depths of "Anda").

#### 1.8.3 Labels (Indonesian is the source; English beside it)

Gender columns: laki-laki (M) / perempuan (F) / kosong (–). "Order" = older/younger than "Anda" (or than the linking person where stated): known when **both** people have `birth_order` within the same parent scope, else when both have a `birth_date` (on public links only the deceased have one), else unknown. Twins (same full birth date) → "kembar".

**Blood (a = generations up from Anda, b = down to them):**

| a, b | id M | id F | id – | en |
|---|---|---|---|---|
| 1, 0 | ayah | ibu | orang tua | father / mother / parent |
| 2, 0 | kakek | nenek | kakek atau nenek | grandfather / grandmother / grandparent |
| 3, 0 | kakek buyut | nenek buyut | buyut | great-grandfather / … |
| ≥ 4, 0 | leluhur ({a} generasi di atas Anda) | same | same | ancestor, {a} generations up |
| 0, 1 | anak laki-laki | anak perempuan | anak | son / daughter / child |
| 0, 2 | cucu laki-laki | cucu perempuan | cucu | grandson / granddaughter / grandchild |
| 0, 3 | cicit | cicit | cicit | great-grandchild |
| 0, ≥ 4 | keturunan ({b} generasi di bawah Anda) | same | same | descendant, {b} generations down |
| 1, 1 full, older | kakak laki-laki | kakak perempuan | kakak | older brother / older sister / older sibling |
| 1, 1 full, younger | adik laki-laki | adik perempuan | adik | younger brother / … |
| 1, 1 full, order unknown | saudara laki-laki | saudara perempuan | saudara kandung | brother / sister / sibling |
| 1, 1 twins | saudara kembar | saudara kembar | saudara kembar | twin |
| 1, 1 one shared parent | the full label + " seayah" (shared parent M) / " seibu" (F) / " satu orang tua" (–) → "kakak perempuan seibu" | | | + "(same father)" / "(same mother)" → "older half-sister (same mother)" |
| 1, 1 one parent recorded for either | full label, no qualifier (cannot tell full from half) | | | |
| 2, 1 | paman | bibi | paman atau bibi | uncle / aunt / aunt or uncle |
| 1, 2 | keponakan laki-laki | keponakan perempuan | keponakan | nephew / niece / niece or nephew |
| 2, 2 | sepupu | sepupu | sepupu | first cousin |
| 3, 3 | sepupu dua kali | same | same | second cousin |
| 4, 4 | sepupu tiga kali | same | same | third cousin |
| 3, 1 | kakek / nenek (+ detail "kakak/adik kakek Anda") | | | grand-uncle / grand-aunt |
| 1, 3 | cucu keponakan (+ detail "cucu kakak Anda") | | | grandnephew / grandniece |
| a > b ≥ 2 (removed, up) | `sepupu {ancestor word} Anda` with a − b = 1 → ayah/ibu, 2 → kakek/nenek (the person on the path) → "sepupu ayah Anda" | | | "your father's cousin" |
| b > a ≥ 2 (removed, down) | `{descendant word} sepupu Anda`, b − a = 1 → anak, 2 → cucu → "anak sepupu Anda" | | | "your cousin's son" |
| anything deeper | detail only: "{X} dan Anda sama-sama keturunan {ancestor name}." | | | "{X} and you both descend from {ancestor}." |

Adoption: when the **first** hop (Anda → parent) or **last** hop (→ child) of a blood path is a non-biological edge, append " angkat": "ayah angkat", "anak angkat" (EN "adoptive father", "adopted son"). Further hops carry no qualifier (families call an adopted child's child "cucu"). On public links non-bio flags of edges touching living people are redacted (§1.11), so this mostly appears for the deceased and for members.

**By marriage** (hop signature, U = up, D = down, S = spouse):

| Signature | id M | id F | id – | en |
|---|---|---|---|---|
| S | suami | istri | pasangan | husband / wife / spouse |
| S, marriage ended by divorce | mantan suami | mantan istri | mantan pasangan | former husband / … |
| S U | ayah mertua | ibu mertua | mertua | father-in-law / mother-in-law |
| D S | menantu laki-laki | menantu perempuan | menantu | son-in-law / daughter-in-law |
| U S (not my parent) | ayah tiri | ibu tiri | orang tua tiri | stepfather / stepmother / step-parent |
| S D (not my child) | anak tiri | anak tiri | anak tiri | stepson / stepdaughter / stepchild |
| U S D (no shared parent) | saudara tiri | saudara tiri | saudara tiri | stepbrother / stepsister / stepsibling |
| U D S (my sibling's spouse) | kakak ipar (if the sibling is older than Anda) / adik ipar (younger) / ipar (unknown) | same | same | brother-in-law / sister-in-law |
| S U D (my spouse's sibling) | kakak ipar (if older than my spouse) / adik ipar / ipar | same | same | brother-in-law / sister-in-law |
| S S (two wives of the same husband, **known** to overlap: both marriages have a `start_date`, neither has `end_reason` or `end_date`, and the data was not redacted) | madu | madu | madu | co-wife ("your husband's other wife") |
| S U D S | biras | biras | biras | "your spouse's sibling's husband/wife" |
| D S U | besan | besan | besan | "your child's father-in-law/mother-in-law" |
| U U D S (parent's sibling's spouse) | paman | bibi | paman atau bibi (+ detail "istri paman Anda, {name}") | uncle / aunt (by marriage) |
| S U U D, S U D D, … (spouse's blood relative) | `{blood label of them to my spouse} {suami/istri} Anda` → "sepupu istri Anda", "keponakan suami Anda" | | | "your wife's cousin" |
| … S (spouse of my blood relative) | `{suami/istri} {blood label} Anda` → "istri sepupu Anda", "suami keponakan Anda" | | | "your cousin's wife" |
| anything else within 2 spouse hops (including S S when overlap is not known: detail "Sama-sama pernah menikah dengan {name}.") | "{X} terhubung dengan Anda lewat pernikahan." (+ path line) | | | "{X} is related to you by marriage." |

Ordinal spouse wording ("istri ke-2") belongs to the profile (§1.6), not to kinship labels.

#### 1.8.4 The answer (kinship block in the profile; summary in the peek)

```
┌ Bagaimana saya bersaudara? ─────────────────────────┐   block, --surface-raised, radius --radius-card, no gold fill
│ Dewi Rahman adalah bibi Anda.                        │   --font-display --t-h3; the label in 600
│ Adik perempuan dari ayah Anda, Ahmad Rahman.         │   detail, 16 px --ink
│ Biasa dipanggil: Tante, Bibi                         │   16 px; only when it adds something
│ Jalur: Anda → ayah Anda, Ahmad Rahman →              │   path line, 14 px --ink-muted, each name a link (44 px row)
│        ayahnya, H. Bapak Rahman → putrinya, Dewi     │
│ Juga: istri sepupu Anda                              │   only when `also` exists
│ Anda: Citra · Bukan saya                             │   14 px; "Bukan saya" text button
│ ─────────────────────────────────────────────────── │
│ Ini keluarga Anda? Minta bergabung →                 │   text link to §1.9 (the filled button lives at the panel foot)
└──────────────────────────────────────────────────────┘
```
- **Detail line** (the compositional sentence under the answer; id / en), chosen by signature:
  - parent's sibling (2,1): "{Kakak/Adik} {laki-laki/perempuan} dari {ayah/ibu} Anda, {parent name}." (order of the uncle/aunt vs that parent; "Saudara … dari" when unknown) / "Your {father's/mother's} {older/younger} {brother/sister}, {parent name}."
  - sibling's child (1,2): "{Anak laki-laki/perempuan} dari {kakak/adik/saudara} Anda, {sibling name}." / "Your {sibling}'s {son/daughter}, {name}."
  - cousin (2,2): "{Anak} dari {paman/bibi} Anda, {name}." / "Your {uncle/aunt} {name}'s {son/daughter}."
  - grandparent's sibling (3,1): "{Kakak/Adik} dari {kakek/nenek} Anda, {name}." / "Your {grandfather's/grandmother's} {brother/sister}, {name}."
  - in-laws, step and by-marriage rows: "{Hop word chain}, {name}." built from the path, e.g. "Istri dari kakak Anda, Budi." / "Your brother Budi's wife."; "madu": "Sama-sama istri {shared spouse name}." / "Also married to {name}."
  - parent, child, spouse, grandparent, grandchild: no detail line (the path line is enough).
- Sentence templates: id `"{X} adalah {label} Anda."`, en `"{X} is your {label}."`; self id "Ini Anda sendiri." en "This is you."; none id "{X} belum terhubung dengan Anda di pohon ini. Mungkin ada hubungan yang belum dicatat." + text button "Ada yang salah?" (§1.9); en "{X} isn't connected to you in this tree yet. A link may be missing."
- `{X}` is the display name (nickname if present, else name).
- Path line hop words (id / en): first hop "ayah Anda / ibu Anda / orang tua Anda / anak Anda / suami Anda / istri Anda / pasangan Anda"; later hops "ayahnya / ibunya / orang tuanya / putranya / putrinya / anaknya / suaminya / istrinya / pasangannya" (EN "their father / mother / parent / son / daughter / child / husband / wife / spouse"). Each hop renders "{hop word}, {name}". Max 7 hops shown; longer paths show the first 3, "…", the last 3.
- The old CTA "Keluarga Anda belum punya pohon? Mulai gratis" moves: it is shown **only** for `none` answers, as the last line, because a related visitor should be asked to join, not to start elsewhere.

#### 1.8.5 "Biasa dipanggil" (regional call terms)

Uses `tree.kinship_style` (umum, jawa, sunda, batak, minang, bugis; existing setting). Shown only when the term is not already contained in the label. Single term when order/side is known, both joined with " / " when unknown (never the explanatory "(lebih tua dari orang tua)" text).

| Slot | umum | jawa | sunda | batak | minang | bugis |
|---|---|---|---|---|---|---|
| ayah / ibu | Ayah, Bapak / Ibu | Bapak, Rama / Ibu, Simbok | Bapa / Ema | Amang / Inang | Abak, Apak / Amak, Ande | Ambo' / Indo' |
| kakek / nenek | Kakek / Nenek | Mbah Kakung, Eyang Kakung / Mbah Putri, Eyang Putri | Aki / Nini | Ompung Doli / Ompung Boru | Inyiak, Angku / Nenek, Uci | Lato' / Nene' |
| buyut | Buyut | Mbah Buyut | Buyut | – | – | – |
| paman (older than the linking parent) | Om, Paman | Pakde | Uwa | father's side: Amangtua · mother's side: Tulang | father's side: Pak Tuo · mother's side: Mamak | Amure |
| paman (younger) | Om, Paman | Paklik | Mamang | father's side: Amanguda · mother's side: Tulang | father's side: Pak Etek · mother's side: Mamak | Amure |
| bibi (older) | Tante, Bibi | Bude | Uwa | father's side: Namboru · mother's side: Inangtua | Mak Tuo | Amure |
| bibi (younger) | Tante, Bibi | Bulik | Bibi | father's side: Namboru · mother's side: Inanguda | Etek | Amure |
| kakak laki-laki | Kak, Abang | Mas | Akang | Abang | Uda | – |
| kakak perempuan | Kak | Mbak | Teteh | Kakak | Uni | – |
| adik | Dik | Dik | – | – | Adiak | – |
| cucu | Cucu | Putu | Incu | Pahompu | Cucu | Eppo |
| cicit | Cicit | Buyut | Buyut | – | – | – |

- Side (father's / mother's) = the gender of the linking parent on the path. Order = the uncle/aunt vs that linking parent (by-marriage uncles/aunts take their spouse's order and side).
- Every regional cell not already in `frontend/lib/kinship.ts` today (the sibling rows, and the order/side splits) is marked `// verify` in code and listed in the plan's native-speaker review task. Do not ship a regional sibling term for "bugis" or "sunda adik" without that review (cells shown as "–" render nothing).

#### 1.8.6 On the tree: "Anda", the trail, and captions

- **"Anda" marker**: a pill above the top-left of the visitor's card: "Anda" (EN "You"), 14 px 600, `--accent-ink` on `--accent-fill`, 24 px tall, 8 px side padding, plus a 2 px `--accent-fill` outline on the card. Kept at 14 px screen size at every zoom level (in shape level it sits above the dot). Present in the list view as a tag after the name.
- **Trail**: when "Anda" is set and another person is selected, the links along `path` are drawn in `--line-trail` at 3 px (≥ 3:1 against the canvas background), and the path's cards get a 2 px `--line-trail` outline. Nothing else dims (dimming would push text below 4.5:1). Couple hops are drawn along the couple line. In the list view, path rows get a left `--line-trail` 3 px bar and the words "di jalur" in their accessible name.
- **Trail reveal** (a response to the tap, not an arrival): hop segments change colour from `--line-descent` to `--line-trail` in order from "Anda", each over `--dur-state`, start delays `i × min(90 ms, 700 ms / hops)` (whole trail ≤ 900 ms); then the relation chip in the peek fades in (`opacity`, `--dur-state`). Colour and opacity only. Reduced motion: final state immediately.
- **Camera**: frame the bounding box of the path at the largest zoom ≥ the name-card level that fits between header and sheet peek; if it does not fit, frame the selected person and the last 3 hops. `--dur-move` `--ease-move`.
- **Captions**: while "Anda" is set, card sub-lines show the short relation ("Sepupu", "Kakak ipar", "Bibi"); for deceased people "{relation} · {years}", truncating the years first. Computed once per "Anda" (memoised for all visible cards, ≤ 30 ms for 600 people). A ⋯ menu toggle "Sembunyikan hubungan di kartu" turns captions off (default on).
- Screen readers: each card's accessible name gains ", {relation} Anda" while "Anda" is set; selecting a person announces the answer sentence via the existing live region.

### 1.9 The asks

Rules: never a modal or interstitial on arrival; at most one filled button per screen; every ask is reachable by keyboard and has a text label.

#### A. "Gabung ke pohon ini" (a join request from the share link)

Shown when `summary.allow_join` is true and the visitor is not a member of the tree (membership is checked only when signed in: `GET /api/trees/{tree_id}/` → 200 means member). Places:
- the **ask card** at the panel foot (phone sheet and desktop panel): heading "Ini keluarga Anda?", body "Minta bergabung agar bisa melihat pohon ini di aplikasi dan ikut melengkapinya. Admin pohon memeriksa setiap permintaan.", filled button **"Minta bergabung"** (when "Anda" is set: "Minta bergabung sebagai {name}");
- the kinship block link "Ini keluarga Anda? Minta bergabung →";
- ⋯ menu "Minta bergabung".

Flow (sheet on phones, 480 px dialog on desktop; one filled button per step):
1. **Siapa Anda?** (skipped when "Anda" is already set; shows "Anda: {name} · Ganti"). Three radio cards (56 px min): "Saya ada di pohon ini" → the §1.8.1 picker; "Nama saya belum ada" → mini form (Nama lengkap, required; Jenis kelamin chips "Laki-laki" / "Perempuan", optional; "Anak dari" search, up to 2 people, optional; hint "Admin akan memeriksa sebelum Anda ditambahkan."); "Saya hanya ingin melihat" (no person).
2. **Pesan untuk admin (opsional)**: textarea, 300 characters, placeholder "mis. Saya cucu Mbah Darmo dari Bandung.", counter "{n}/300".
3. **Kirim**: signed in → filled "Kirim permintaan". Signed out → filled "Lanjut: daftar atau masuk" and the line "Setelah masuk, Anda kembali ke sini dan permintaan langsung terkirim." The draft is saved as `localStorage silsilah_pending_share_join = {token, tree_name, person, new_person, message}` and the visitor goes to `/login?mode=register&next=/share/{token}?gabung=1`. On return with `gabung=1`, the sheet reopens at step 3 with the draft and sends it on one tap (not automatically).
4. **Result**:
   - `pending` → hourglass line icon, `h2` "Permintaan terkirim", body "Admin {tree name} akan memeriksanya. Setelah disetujui, pohon ini muncul di Pohon saya.", outline "Ingatkan admin lewat WhatsApp" (prefilled "Halo, saya {user display name} baru minta bergabung ke {familyTitle} di Jejak Silsilah. Mohon diperiksa ya. {SITE_URL}/trees"), text button "Tutup".
   - already pending → same view, body "Anda sudah mengirim permintaan pada {tanggal}. Admin belum memeriksanya.", text button "Batalkan permintaan".
   - `member` → "Anda sudah anggota pohon ini." + "Buka di aplikasi" link to `/trees/{id}?p={selected}`.
   - 403 `join_closed` → "Tautan ini tidak menerima permintaan bergabung. Minta kode undangan di grup keluarga."
   - 429 → "Terlalu banyak permintaan. Coba lagi dalam satu jam."

Backend (new):
- `ShareLink.allow_join_requests = BooleanField(default=True)`: migration in `backend/people/migrations/` ("sharelink_allow_join_requests"). PATCH-able by the tree owner or the link's creator (same rule as DELETE). `ShareLinksPanel` gets a checkbox per link: "Izinkan permintaan bergabung lewat tautan ini".
- `JoinRequest.share_link = ForeignKey(ShareLink, null=True, blank=True, on_delete=SET_NULL, related_name="join_requests")` and `JoinRequest.message = CharField(max_length=300, blank=True)`: one migration in `backend/trees/migrations/` ("joinrequest_from_share_link").
- `POST /api/share/{token}/join-request/` (`IsAuthenticated`), body `{person?, new_person?: {name, gender, parents: [id, id?]}, message?}` → `trees/joining.py::request_from_share(share, user, person_id, new_person, message)`:
  - `allow_join_requests` false → 403 `{"code": "join_closed"}`.
  - user already has a role → `{"status": "member", "tree": id, "role": role}`.
  - `person` and `parents` must be inside `share.allowed_person_ids()`; `person` must pass `_usable_person`; `new_person` through `clean_new_person`, which must call `people.genders.normalize_gender` (fixes model spec B4).
  - Upsert the one pending `JoinRequest(tree, user, role="viewer", invitation=None, share_link, person, new_person, message)`; notify reviewers the same way invitation join requests are notified.
  - Rate limit 5 requests per user per hour (cache key `share-join:user:{id}`) → 429 `{"code": "too_many_requests"}`.
  - Response `{"status": "pending", "request": id, "created_at": iso}`.
- `GET /api/share/{token}/` and `/summary/` add `allow_join`.
- `joining.approve` already accepts `invitation=None` (it locks `of=("self",)` and `_grant` tolerates `inv=None`); add a test that approves a share-link request with `person` and one with `new_person`.
- Members' join-request list (`/api/trees/{id}/join-requests/` and its UI) shows the source and message: "Lewat tautan berbagi dari {creator display name}" and "Pesan: “…”".
- Role is always viewer here (never gated by plan: inviting viewers is never gated). The reviewer may raise it to editor on approval as today.

#### B. "Ada yang salah?" (a correction)

Text button (48 px) in the profile actions, in the `none` kinship answer, and in the ⋯ menu. Opens a sheet:
- `h2` "Ada yang salah atau kurang?"; sub "Tentang {name}. Tulis apa yang perlu diperbaiki, lalu kirim ke {sharer} atau ke grup keluarga lewat WhatsApp." (without a sharer name: "…kirim ke admin pohon atau ke grup keluarga lewat WhatsApp.")
- Optional chips (multi-select, 44 px): "Nama", "Tanggal", "Orang tua", "Pasangan", "Anak", "Foto", "Lainnya".
- Textarea (label "Apa yang perlu diperbaiki?", 16 px, 4 rows, 500 characters).
- Filled "Kirim lewat WhatsApp" → `https://wa.me/?text=` + encoded `Koreksi untuk {name} di {familyTitle}{ (chips)}: {text}\n{personUrl}`; outline "Salin pesan" (toast "Pesan tersalin").
- **Signed-in member**: the sheet instead says "Anda anggota pohon ini. Usulkan perbaikan langsung di aplikasi; admin akan memeriksanya." with filled "Usulkan di aplikasi" → `/trees/{id}?p={personId}&usul=1` (opens the person's suggestion form, so the normal proposals rules apply: viewer = suggestion, editor in approval mode = pending, owner = applied).
- **Signed-in non-member**: the WhatsApp form, plus the line "Ingin mengusulkan langsung? Minta bergabung dulu." (link to A).
- No anonymous write endpoint is added: structural writes and suggestions stay inside proposals, by members.

#### C. "Buat pohon keluarga Anda" (for everyone else)

- Desktop header: text link "Buat pohon keluarga Anda →" (not a button).
- Phone: the panel footer line "Dibuat dengan Jejak Silsilah · Buat pohon keluarga Anda, gratis →"; the `none` kinship answer; the dead-link page; ⋯ menu "Tentang Jejak Silsilah".
- Target: `/` (Indonesian landing) or `/en` when the UI language is English.

### 1.10 Language

- Server render in Indonesian unless the `silsilah_locale` cookie says `en` (cookie and `proxy.ts` behaviour defined by the system spec). `<html lang>` matches.
- **The switch is visible on phones**: header icon-size text button (48 × 48) showing the other language, "EN" (aria-label "Ganti bahasa ke English") or "ID" (aria-label "Switch language to Bahasa Indonesia"). It sets the cookie and localStorage, swaps client strings at once and calls `router.refresh()` so the server-rendered cover and list re-render. Also in the ⋯ menu as "Bahasa: Indonesia / English".
- Metadata and OG image stay Indonesian whatever the visitor's language.
- Names, notes, places and regional call terms are data and are never translated.

### 1.11 Privacy statement [PARTLY VOID → DECISIONS §9.1, §11.13: cover line, profile notice, last bullet]

Must state exactly what the server does (`backend/people/serializers.py`: `PRIVATE_LIVING_FIELDS = birth_date, photo, notes, birth_place, domicile`; `CONTACT_FIELDS` and `PRIVATE_ALWAYS_FIELDS = religion, ethnicity` are not in `PublicPersonSerializer`; living people's marriage dates are nulled in `PublicShareView`).
- Cover line: "Nama semua kerabat terlihat. Detail kerabat yang masih hidup dirahasiakan." + "Selengkapnya".
- Profile notice (living): "Tanggal lahir, foto, dan catatan kerabat yang masih hidup tidak ditampilkan di tautan ini." + "Selengkapnya".
- Privacy sheet `h2` "Yang terlihat di tautan ini":
  - "**Terlihat**: nama semua orang di pohon dan hubungan keluarganya, kampung asal dan marga, serta tanggal, foto, dan cerita kerabat yang sudah wafat."
  - "**Dirahasiakan untuk kerabat yang masih hidup**: tanggal dan tempat lahir, foto, catatan, domisili, tanggal pernikahan, status cerai, dan status anak angkat."
  - "**Tidak pernah ditampilkan**: nomor telepon, email, agama, dan suku."
  - "Pemilik pohon atau orang yang membagikan tautan ini bisa mencabutnya kapan saja. Halaman ini tidak muncul di mesin pencari."
  - text button "Mengerti".
- **Decision on model audit B15 (relationship privacy on public links)**: for every relationship touching a living person, `PublicShareView` also sets `end_reason = null` and `is_biological = null` (meaning "not stated"). The frontend treats `null` as a plain solid link with no "cerai"/"angkat" words. Reason: a living child's adoption or a living couple's divorce is the most sensitive fact in a family and the link is forwarded beyond the family. Members keep role-based access (model spec). Test: `backend/people/tests/test_share_privacy.py` asserts both fields are null for such edges and present for edges between two deceased people.

### 1.12 Dead and failed links

Server-rendered (no client fetch needed to show them), same layout as today (keep), copy in §5.1. "Coba lagi" is a plain link to the same URL so it works without JS. The brand link and both actions are ≥ 48 px. Metadata per §1.1.

### 1.13 Header and ⋯ menu (phone) [PARTLY VOID → DECISIONS §9.1: theme item]

```
┌──────────────────────────────────────────────┐
│ [◆] Keluarga Rahman                 [⌕][EN][⋯]│  56 px; mark 32 px link "/" (aria-label "Jejak Silsilah, beranda")
│     12 orang · 4 generasi                    │  name --font-display 18 px 1 line ellipsis; meta --t-meta
└──────────────────────────────────────────────┘
```
- Right side: Cari (48), language (48), ⋯ (48). The theme toggle leaves the header.
- ⋯ menu items (each 48 px row, line icon + label): "Saya yang mana?" (or "Saya bukan {name}" when set), "Tampilkan semua orang" / "Tampilkan garis utama saja", "Tampilkan leluhur saya" (when "Anda" set), "Sembunyikan hubungan di kartu" (when "Anda" set), "Salin tautan pohon", "Minta bergabung" (when allowed and not a member), "Ada yang salah?", "Tentang pohon ini" (reopens the cover), "Mode gelap" / "Mode terang", "Bahasa: Indonesia / English", "Tentang Jejak Silsilah".
- "Hanya-baca" is dropped from the meta line (the absence of edit controls says it; the privacy sheet explains it).

---

## 2. Desktop layout of the share page (≥ 1024 px; tablet 768–1023 uses the phone layout with a 420 px side panel instead of the sheet) [PARTLY VOID → DECISIONS §9.1, §8.6, §11.8: tablet 768/420, opening frame, controls, minimap, hover fade]

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ ◆ Jejak Silsilah │ Keluarga Rahman            [⌕ Cari nama  ⌘K] [⇄ Saya yang mana?] [ID|EN] [⋯] Buat pohon keluarga Anda → │ 64 px
│                  │ 12 orang · 4 generasi · sejak 1940                                                                     │
├──────────────────────────────────────────────────────────────────────┬───────────────────────┤
│ [Pohon | Daftar]                                                     │ PERSON PANEL 400 px   │
│  I   1940-an      (BR)━━━(IS)                                        │ header                │
│                     ┏━━━━┻━━━━┓                                      │ kinship block         │
│  II  1960-an     (AR)━(N) (R)   (DR)                                 │ timeline / facts      │
│                   …                                                  │ keluarga              │
│                                                                      │ actions               │
│                                                  [+][−][⌂][⛶]       │ ask card (filled)     │
│ [minimap 200×120]                                                    │ footer line           │
└──────────────────────────────────────────────────────────────────────┴───────────────────────┘
```
- Header 64 px, contents in one row: brand mark + wordmark (link "/"); a 1 px divider; family name (`--font-display` 20 px) over meta (`--t-meta`: "12 orang · 4 generasi · sejak 1940"); right: search field-button (240 px, "Cari nama" + key cap `⌘K` on macOS / `Ctrl K` elsewhere), outline button "Saya yang mana?" (or "Anda: Citra" chip with a × to clear), language segmented "ID | EN" (each 44 × 44), ⋯ menu (same items as phone minus duplicates), text link "Buat pohon keluarga Anda →".
- Panel: fixed 400 px on the right, full height below the header, its own scroll, `--surface`, 1 px left border. Never floating over the canvas (the floating 340 px card covered cards on narrow laptops). Canvas insets: right 400.
- Canvas: opening frame fits the root's line (Garis keturunan) at the largest zoom where every card is at the full-card level (`w ≥ 150`), otherwise the founders and two generations at full-card level. Empty bottom space is acceptable; never shrink to fit below the name-card level.
- Controls bottom-right of the canvas: + / − / home / fit, each 44 × 44, with the zoom percentage as text beside them on desktop. Minimap bottom-left 200 × 120, toggled by the ⋯ menu ("Tampilkan peta kecil").
- Keyboard: `/` or `⌘K` search; arrow keys move selection between related cards (tree spec); `Esc` closes sheets/dialogs; `?` opens the shortcut list.
- Desktop cover: §1.3 two-column layout, full viewport, until dismissed.
- Hover (mouse only): relatives of the hovered card stay full, others fade to 0.55 opacity **only for lines**, never cards (text stays ≥ 4.5:1).

---

## 3. Join flow

Routes: `/join` (type a code) and `/join/[code]` (a code from a link). Both become **server components** with client islands, both noindex (keep). Narrow shell: max 480 px, centred, top padding 24 px on phones, 10 vh on desktop; a 56 px header with the brand (link "/") and the language switch (48 × 48), on every device.

### 3.1 `/join`

```
◆ Jejak Silsilah                                  [EN]
Gabung ke pohon keluarga                          h1, --font-display --t-h2
Masukkan kode undangan dari keluarga Anda.        16 px
Kode undangan                                     label 16 px 600
[ DARMO-7K4PQ9                       ]            input 56 px, 20 px --font-ui tabular, letter-spacing 0.06em,
                                                  autocapitalize="characters", autocomplete="off", spellcheck=false
Biasanya dikirim admin keluarga lewat WhatsApp,   hint 14 px --ink-muted
bentuknya seperti DARMO-7K4PQ9.
[            Lanjut            ]                  filled, 48 px, full width; enabled at ≥ 6 letters/digits
Tidak punya kode? Minta tautan undangan            14 px, text; no link target (explanatory)
di grup keluarga Anda.
Kembali ke beranda                                text link: "/" when signed out; "Pohon saya" → /trees when signed in
```
- The input strips spaces, uppercases, and inserts the hyphen after the first group as typed. Pressing Enter submits.
- Errors (after submit, under the input, `--danger-text`, icon + words): 404 "Kode ini tidak ditemukan. Periksa ejaannya dengan orang yang mengirimnya."; 410 revoked "Kode ini sudah dibatalkan admin pohon. Minta kode baru."; expired "Kode ini sudah kedaluwarsa. Minta kode baru ke admin."; used up "Kode ini sudah habis dipakai. Minta kode baru ke admin."; 429 "Terlalu banyak kode yang salah. Coba lagi dalam satu jam, atau minta admin mengirim tautannya."
- Metadata: title "Gabung ke pohon keluarga · Jejak Silsilah", description "Masukkan kode undangan dari keluarga Anda untuk melihat dan ikut melengkapi pohon keluarga."

### 3.2 `/join/[code]`: steps [PARTLY VOID → DECISIONS §3.6: gender chips]

A three-step flow with a text step indicator above the card: "Langkah 1 dari 3 · Undangan", "Langkah 2 dari 3 · Akun", "Langkah 3 dari 3 · Siapa Anda". Three 8 px dots beside the text (done = filled, current = ring, next = outline), never colour alone. Signed-in visitors see step 2 as done: "Masuk sebagai {display name}. Bukan Anda? Ganti akun".

**Step 1 · Undangan (family preview)**, server-rendered from the preview endpoint:
```
ANDA DIUNDANG                                     kicker --t-meta 600 0.14em --accent-text
Keluarga Rahman                                   h1 --font-display --t-h2
┌ light variant of the cover ──────────────────┐  --surface-raised card, radius --radius-card
│  FamilyOutline (light: lines --line-descent) │  height 140
│  12 orang · 4 generasi · sejak 1940          │
│  Berawal dari H. Bapak Rahman & Hj. Ibu Siti │  names only, 16 px
└──────────────────────────────────────────────┘
Dewi Rahman mengundang Anda bergabung sebagai     16 px; inviter = display name, never the username
Pembaca.
Pembaca bisa melihat seluruh pohon dan            role in plain words (table below)
mengusulkan perbaikan.
Yang terjadi berikutnya:                          --t-meta 600
1. Daftar atau masuk (gratis).                    ordered list, 16 px
2. Pilih nama Anda di pohon, jika sudah ada.
3. Admin memeriksa, lalu pohon muncul di Pohon saya.   (line 3 only when needs_approval; else "Anda langsung bisa membuka pohonnya.")
[ Daftar atau masuk untuk bergabung ]             filled 48 px (signed out) | "Lanjut" (signed in)
```
Role in plain words (from the **effective** role, see backend):

| role | id | en |
|---|---|---|
| viewer | "Pembaca: bisa melihat seluruh pohon dan mengusulkan perbaikan." | "Viewer: can see the whole tree and suggest corrections." |
| editor, approval off | "Kontributor: bisa menambah dan memperbaiki data keluarga." | "Contributor: can add and correct family details." |
| editor, approval on | "Kontributor: bisa menambah dan memperbaiki data keluarga. Perubahan Anda diperiksa admin dulu." | "… Your changes are checked by the admin first." |
| editor, plan has no editor slot | "Pembaca (paket pohon ini belum mencakup kontributor): bisa melihat seluruh pohon dan mengusulkan perbaikan." | "Viewer (this tree's plan doesn't include contributors yet): …" |

"Penonton" is retired everywhere (also `role.viewer`, `codes.roleViewer`, `members.viewer` → "Pembaca"; English stays "Viewer", as in `docs/redesign/specs/spec-pages.md`).

**Step 2 · Akun** (signed out only): the button stores `localStorage silsilah_pending_invite = {"code", "tree_name"}` (JSON; read the legacy plain string too) and goes to `/login?mode=register&next=/join/{code}`. The login page shows the invite banner (§4.2). After sign-in or sign-up the visitor lands back on `/join/{code}` at step 3.

**Step 3 · Siapa Anda** (signed in; skipped when the invite is for a named person: then "Undangan ini untuk {name}. Ini Anda?" with filled "Ya, ini saya" and text button "Bukan saya").
```
Yang mana Anda?                                   h2
Pilih nama Anda supaya Anda bisa memperbarui      16 px
data Anda sendiri. Boleh dilewati.
Nama Anda                                         label
[ Ketik nama Anda…                    ]           input 16 px
(results)                                         rows 56 px: avatar 32, name 16, sub 14 = "anak Ahmad & Nadia" / years (deceased) / "sudah terhubung ke akun lain" (disabled)
○ Nama saya belum ada di pohon                    radio-like row 56 px → add-me panel replaces the search (never both)
○ Lewati, saya hanya ingin melihat
[ Minta bergabung ]  /  [ Gabung sekarang ]       filled; label by needs_approval
```
- Search feedback (aria-live polite, under the input): under 3 characters "Ketik minimal 3 huruf."; while waiting "Mencari…"; zero results "Tidak ada nama “{q}” di pohon ini. Coba nama panggilan atau ejaan lain, atau pilih “Nama saya belum ada di pohon”."; results "{n} nama ditemukan" (screen readers only).
- Add-me panel: "Nama lengkap Anda" (required), "Jenis kelamin" chips "Laki-laki" / "Perempuan" (optional; no third option), "Nama ayah atau ibu Anda" search (up to 2, chips with ×), hint "Anda akan ditambahkan sebagai anak dari {parents}. Admin memeriksa dulu." Link "Saya sudah ada di pohon" returns to the search.
- Card alignment: everything left-aligned (the mixed centred/left card is gone). One `h1` per page (the tree name in step 1, "Yang mana Anda?" is `h2`).

**Pending** (result `pending`, or the preview says the user already has a pending request):
```
⌛ (line icon in a 48 px --pending-tint circle)
Permintaan terkirim                               h1
Admin Keluarga Rahman akan memeriksanya.          16 px
Setelah disetujui, pohon ini muncul di Pohon saya.
Dikirim {13 Desember 2026}, sebagai {Citra}.      14 px --ink-muted
[ Ingatkan admin lewat WhatsApp ]                 outline 48 px
Ke Pohon saya                                     text link → /trees
Batalkan permintaan                               text button, confirm inline "Batalkan permintaan ini? [Ya, batalkan] [Tidak]"
```
**Success** (result `joined` or `member`): a short confirmation, then redirect after 1.2 s (or on tap): check line icon, h1 "Selamat datang di Keluarga Rahman", body "Anda bergabung sebagai Pembaca." (+ "Profil Anda menunggu pemeriksaan admin." when `claim_pending`; + "Paket pohon ini belum mencakup kontributor, jadi Anda bergabung sebagai Pembaca." when `downgraded`), filled "Buka pohon" → `/trees/{id}?p={person}`. Reduced motion or screen reader: no auto-redirect (the button is focused instead).

**Problem states** (preview `problem`): tree name as h1, then the reason sentence from §3.1 errors, and filled "Masukkan kode lain" → `/join`.

### 3.3 Backend for the join preview

`InvitationPreviewView` (`backend/trees/views.py`) response additions:
- `inviter_name`: `first_name` + " " + `last_name`, trimmed; else `""`. The `invited_by` username field is **removed** from the response.
- `effective_role`: the role after the plan check (`entitlements.check_editor_slot` dry run) and `approval_mode` (`"open" | "contributors"`).
- `family`: `{people, generations, since, shape, founders: [{name, title_prefix, years|null}]}`, computed by a shared helper extracted from `PublicShareSummaryView` (`people/share_summary.py::family_summary(tree, allowed_ids)`), with the whole tree as the allowed set. Founder years only for the deceased. A code holder may already search names in this tree, so founder names add nothing new; no living person's details are added.
- `my_request`: for a signed-in user with a pending request on this tree: `{id, created_at, person_name}`; else null. Fixes "the page offers to request again".
- `JoinPeopleView` results add `hint`: "anak {first names of up to 2 parents}" (or "" when none), for disambiguation; living people still get no years.

### 3.4 WhatsApp previews for `/join/[code]` and `/pay/[token]`

Both pages split into a server `page.tsx` (with `generateMetadata`) and a client component; both keep noindex.

**Rate limit caution**: the invite preview counts wrong guesses per IP. Server-side metadata calls come from the web container, so `generateMetadata` must forward the visitor's address: `x-forwarded-for` from `headers()` → request header `X-Forwarded-For`. A new `GET /api/join/{code}/summary/` returns only `{tree_name, inviter_name, people, generations, since, shape, usable}` and uses the same failure counter; on 404/410/429 the metadata falls back to the generic invite card. It shares the React `cache()`d fetch with the page.

| Route | `og:title` | `og:description` | image |
|---|---|---|---|
| `/join/{code}` usable | "{inviter} mengundang Anda ke {familyTitle}" (no inviter name: "Undangan ke {familyTitle}") | "{n} orang · {g} generasi. Ketuk untuk bergabung di Jejak Silsilah." | `/join/[code]/opengraph-image`: the share card layout (§1.1) with the kicker "UNDANGAN" |
| `/join/{code}` unusable or unknown | "Undangan pohon keluarga · Jejak Silsilah" | "Kode ini tidak bisa dipakai lagi. Minta kode baru ke admin keluarga." | the landing card |
| `/pay/{token}` open (data from `GET /api/patungan/{token}/`) | "Ayo patungan untuk {familyTitle}" | "{pct}% terkumpul dari Rp {target}. Paket {plan} untuk seluruh keluarga." (`Rp` with id-ID thousands dots; plan name localised, never "1 year") | `/pay/[token]/opengraph-image`: kicker "PATUNGAN", tree name, an 8 px-high progress bar drawn in `--brass` on `--on-field` 25 % with the words "{pct}% terkumpul" beside it (never the bar alone) |
| `/pay/{token}` funded | "Patungan {familyTitle} sudah terkumpul" | "Terima kasih. Paket {plan} sekarang aktif untuk seluruh keluarga." | same card, "Terkumpul" |
| `/pay/{token}` closed or invalid | "Patungan pohon keluarga · Jejak Silsilah" | "Patungan ini sudah ditutup." | the landing card |

All with `og:site_name` "Jejak Silsilah", `og:locale id_ID`, `og:url`, `twitter:card summary_large_image`.

---

## 4. Login, register and password reset

Routes (all under `/login`, so the existing noindex rule covers the page; **add `/login/:path*` to `NOINDEX_PATHS`** in `frontend/next.config.js` for the sub-routes): `/login` (tabs Masuk | Daftar; `?mode=register` opens Daftar), `/login/lupa` (request a reset), `/login/atur-ulang?uid=…&token=…` (set a new password). All accept `?next=` (validated: must start with "/" and not "//", else ignored).

### 4.1 Identity model changes (backend)

- **Sign in with email or username**: `LoginSerializer` takes `identifier` (keep accepting `username` for old clients). If it contains "@": find users by `email__iexact`, try `check_password` on each active one (legacy duplicates). Else: `username__iexact`. Wrong → 400 `{"code": "invalid_credentials"}`. Inactive → 403 `{"code": "inactive"}`.
- **Register asks for a name, email and password**: `RegisterSerializer` accepts `name` (stored whole in `first_name`, max 150; `last_name` empty), `email` (required for new accounts), `password` (min 8, Django password validators on). `username` becomes optional and is generated from the email with the existing `_username_from` (moved to `accounts/usernames.py`). Errors as codes: `{"email": [{"code": "email_taken"}]}`, `{"email": [{"code": "invalid"}]}`, `{"password": [{"code": "password_too_short" | "password_too_common" | "password_entirely_numeric"}]}`, `{"name": [{"code": "required"}]}`.
- **Display name** everywhere a person-facing name of a user is shown (share byline, invite, join requests, greetings, comments): `first_name` (+ `last_name`) if set, else the email's local part capitalised, never the raw username. Helper `accounts/display.py::display_name(user)` and the `UserSerializer` field `display_name`.
- **Email verified**: new `accounts.AccountProfile(user OneToOne, email_verified_at DateTimeField null)` (one migration). Set when a reset link is used (proves the address) and for Google sign-ins.
- **Google with an email that already has a password account**: keep the anti-pre-hijack rule for unverified addresses. If the existing account's `email_verified_at` is set and Google's `email_verified` claim is true, **link** (`GoogleIdentity`) and sign in. Otherwise keep 409 `email_taken`, now with the copy in §4.5 that points to the reset flow (which verifies the address, after which Google links on the next try).

### 4.2 `/login` layout

**Phone (single column, max 440 px):**
```
◆ Jejak Silsilah                                 [EN]    56 px header (brand link "/", language 48×48)
┌ invite banner (only with a pending invite/share join) ┐
│ ✉ Anda diundang ke Keluarga Rahman. Daftar atau masuk, │  --surface-raised, 16 px, line icon
│   lalu Anda kembali ke undangan.                       │
└────────────────────────────────────────────────────────┘
Masuk ke Jejak Silsilah   |  Buat akun                  h1 by tab, --font-display --t-h2
Lanjutkan menyusun pohon keluarga Anda.  |  Gratis, kurang dari satu menit.
[ Masuk | Daftar ]                                       role="tablist", each tab 48 px, aria-selected
[ G  Lanjutkan dengan Google                     ]       official GIS button, rectangular, width = column
──────────── atau dengan email ────────────
Email atau nama pengguna   (Daftar: Nama Anda, Email)    labels above inputs, 16 px
[                                         ]              inputs 48 px tall, 16 px text
Kata sandi                                 Lupa kata sandi?   (Masuk tab; text link, 44 px hit area)
[                                   (👁) ]              show/hide toggle 44×44, aria-pressed
Minimal 8 karakter.                                      hint (Daftar)
[                Masuk                    ]              the one filled button, 48 px
Punya kode undangan? Masukkan kode →                     14–16 px text link → /join
Ingin melihat contohnya? Lihat pohon keluarga contoh →   only when NEXT_PUBLIC_DEMO_SHARE_URL is set
```
- No `autoFocus` on phones (the keyboard hid the Google button). On desktop (pointer: fine), focus the first input.
- The "Pakai akun demo" autofill (`login/page.tsx` `useDemo`, username `demo` / password `demopass123`) is **removed from production builds**: render it only when `process.env.NEXT_PUBLIC_DEMO_LOGIN === "1"` (set in dev compose only). Production shows the "Lihat pohon keluarga contoh →" link to a real public share of a fictional family, when `NEXT_PUBLIC_DEMO_SHARE_URL` is set; otherwise nothing.
- Switching tabs: the extra fields slide/fade in (`opacity` + `translateY(4px)`, `--dur-state`); the form keeps typed values that both tabs share (email). The tab state is in the URL (`?mode=register`).
- Errors (§4.5) sit under their field (`aria-describedby`, `aria-invalid`), with a line icon and words in `--danger-text`; a form-level error sits above the filled button. Never raw JSON. The submit button shows an inline progress ring and "Memproses…" while busy.
- `enter()` after success: `next` if valid → else the pending share join (`/share/{token}?gabung=1`) → else the pending invite (`/join/{code}`) → else `/trees`.

**Desktop (≥ 1024 px):** the split stays: left half `--field` panel (flat, **no glow**, no gradient), right half the form column above (max 440 px, vertically centred). Left panel content: brand lockup, `h2` (the page `h1` is in the form) "Setiap keluarga punya cerita." + accent line "Mulailah menuliskan kisah keluarga Anda." in `--brass`, sub "Pohon keluarga yang hidup, disusun bersama kerabat: petakan generasi, simpan foto dan kenangan, dan temukan kembali hubungan keluarga.", three features (line icon 24 px + title + one line): "Setiap bentuk keluarga" / "Menikah lagi, poligami, anak angkat, saudara seayah atau seibu: tercatat apa adanya."; "Disusun bersama" / "Undang kerabat untuk melihat atau ikut mengisi. Admin memeriksa setiap perubahan."; "Privat sejak awal" / "Detail kerabat yang masih hidup tetap tersembunyi, kecuali untuk anggota yang Anda undang.", and a `FamilyOutline` of a fixed fictional shape (4 generations) at the bottom, `--on-field` 35 %. Foot line: "Untuk keluarga kecil hingga ratusan orang."

### 4.3 Google button

- `frontend/components/GoogleButton.tsx`: GIS `renderButton` with `type: "standard"`, `shape: "rectangular"`, `size: "large"`, `text: "continue_with"` (signin tab) / `"signup_with"` (daftar tab), `logo_alignment: "left"`, `width` = the column width in px (max 400), `locale` = UI language (`"id"` / `"en"`), `theme: "outline"` in light mode and `"filled_black"` in dark mode (re-render on theme change).
- **In-app browsers**: Google refuses sign-in inside embedded web views. Detect with `/; wv\)|FBAN|FBAV|Instagram|Line\/|WhatsApp/i.test(navigator.userAgent)` (best effort). When detected, replace the button with a notice block (`--surface-raised`, 16 px): "Masuk dengan Google tidak bisa dibuka dari dalam WhatsApp. Buka halaman ini di Chrome atau Safari, atau masuk dengan email di bawah." + on Android an outline button "Buka di Chrome" (`intent://{host}{path}{search}#Intent;scheme=https;package=com.android.chrome;end`), on other platforms an outline button "Salin tautan halaman" (toast "Tautan tersalin. Tempel di Safari atau Chrome."). The email form stays below in every case.
- When `GOOGLE_CLIENT_ID` is not configured (`GET /api/auth/google/` → `client_id: null`), the button and the "atau dengan email" divider are not rendered.

### 4.4 Password reset

Backend (`backend/accounts/`):
- `POST /api/auth/password-reset/` `{email}` → always **204** (never reveals whether an account exists). For each active user with that email: if the password is usable, send the reset email; if it is unusable (Google-only), send "Akun Anda memakai Masuk dengan Google" email instead. Throttle: 3 per email per hour and 10 per IP per hour (cache keys `pwreset:email:{sha1}`, `pwreset:ip:{ip}`); over the limit still answers 204 and sends nothing.
- Token: Django `default_token_generator` + `urlsafe_base64_encode(user.pk)`; `PASSWORD_RESET_TIMEOUT = 7200` (2 hours). Link: `{SITE_URL}/login/atur-ulang?uid={uid}&token={token}`.
- `GET /api/auth/password-reset/check/?uid&token` → 200 `{ok: true}` or 400 `{"code": "link_invalid"}` (expired, used, or malformed), so the page can say so before the visitor types.
- `POST /api/auth/password-reset/confirm/` `{uid, token, password}` → validates with Django's validators, sets the password, sets `AccountProfile.email_verified_at`, **deletes the user's existing auth tokens** (signs out other devices), creates a fresh token and returns `{token, user}` so the visitor is signed in at once. Errors: 400 `link_invalid`, 400 password codes as in §4.1.
- Email (plain text, `send_mail`, from `DEFAULT_FROM_EMAIL`), Indonesian, in `accounts/emails.py`:
  - Subject "Atur ulang kata sandi Jejak Silsilah"
  - Body: "Halo {display name},\n\nKami menerima permintaan untuk mengatur ulang kata sandi akun Jejak Silsilah Anda. Buka tautan ini dalam 2 jam:\n\n{link}\n\nJika Anda tidak memintanya, abaikan email ini. Kata sandi Anda tidak berubah.\n\nSalam,\nJejak Silsilah"
  - Google-only variant subject "Akun Anda memakai Masuk dengan Google", body "Halo {display name},\n\nAkun Jejak Silsilah dengan email ini dibuat lewat Google, jadi tidak memakai kata sandi. Buka {SITE_URL}/login lalu pilih \"Lanjutkan dengan Google\".\n\nSalam,\nJejak Silsilah"
- Tests: `backend/accounts/tests/test_password_reset.py` (204 for unknown email and no mail sent; mail sent for a known email; throttle; expired token 400; confirm signs out old tokens and returns a new one; Google-only variant; email login with `identifier`).

Frontend:
- `/login/lupa`: h1 "Lupa kata sandi?", body "Masukkan email akun Anda. Kami kirimkan tautan untuk membuat kata sandi baru.", label "Email", filled "Kirim tautan", text link "Kembali ke Masuk". After submit (always): check line icon, h1 "Periksa email Anda", body "Jika {email} terdaftar, tautan untuk mengatur ulang kata sandi sudah kami kirim. Tautan berlaku 2 jam. Periksa juga folder Spam.", outline "Kirim ulang" (disabled for 60 s with a visible countdown text "Kirim ulang dalam {s} detik"; the countdown is functional text, not decoration), text link "Kembali ke Masuk".
- `/login/atur-ulang`: on load calls `check`; invalid → h1 "Tautan sudah tidak berlaku", body "Tautan atur ulang hanya berlaku 2 jam dan sekali pakai. Minta tautan baru.", filled "Minta tautan baru" → `/login/lupa`. Valid → h1 "Buat kata sandi baru", fields "Kata sandi baru" (hint "Minimal 8 karakter.") and "Ulangi kata sandi baru", filled "Simpan dan masuk". Success → `/trees` with toast "Kata sandi baru tersimpan. Anda sudah masuk."
- "Lupa kata sandi?" link sits beside the password label on the Masuk tab.

### 4.5 Calm Indonesian errors (login, register, reset, join)

All come from `humanizeError(err, t)` (system spec) keyed by backend `code`, never by English `detail` text.

| Code / case | Where shown | id | en |
|---|---|---|---|
| `invalid_credentials` | form | "Email/nama pengguna atau kata sandi tidak cocok. Periksa lagi, atau atur ulang kata sandi." + link "Atur ulang kata sandi" | "That email/username and password don't match. Check them, or reset your password." |
| `inactive` | form | "Akun ini sedang dinonaktifkan. Hubungi admin Jejak Silsilah lewat email." | "This account is switched off. Contact Jejak Silsilah by email." |
| `email_taken` (register) | email field | "Email ini sudah terdaftar. Masuk saja, atau atur ulang kata sandi jika lupa." + links | "This email already has an account. Sign in, or reset your password." |
| `email_taken` (Google, 409) | form | "Email Google ini sudah dipakai akun yang masuk dengan kata sandi. Masuk dengan email dan kata sandi, atau atur ulang kata sandi lewat email; setelah itu Google bisa dipakai." | "This Google email already belongs to a password account. Sign in with your password, or reset it by email; after that Google will work." |
| `invalid` (email) | email field | "Format email belum benar, contoh: nama@gmail.com." | "That doesn't look like an email, e.g. name@gmail.com." |
| `required` | that field | "{Field} perlu diisi." | "{Field} is required." |
| `password_too_short` | password | "Kata sandi minimal 8 karakter." | "Use at least 8 characters." |
| `password_too_common` | password | "Kata sandi ini terlalu mudah ditebak. Coba gabungan kata yang Anda ingat." | "That password is too easy to guess." |
| `password_entirely_numeric` | password | "Kata sandi jangan hanya angka." | "Don't use only numbers." |
| passwords differ (client) | 2nd field | "Kedua kata sandi belum sama." | "The passwords don't match." |
| `link_invalid` | page | see §4.4 | "This link has expired or was already used." |
| Google failed (400) | form | "Masuk dengan Google gagal. Coba lagi, atau masuk dengan email." | "Google sign-in failed. Try again, or use your email." |
| network / 5xx | form | "Koneksi terputus atau server sedang sibuk. Coba lagi sebentar lagi." | "Connection lost or the server is busy. Try again shortly." |
| 401 on any page | redirect | to `/login?next={current path}`; the message and toast are defined once in `docs/redesign/specs/spec-pages.md` (`humanizeError` table); the login page shows it as its banner | same |

---

## 5. Copy, states, motion, performance, accessibility

### 5.1 String table (new or changed keys; everything not listed keeps its current text after the "Anda" register pass)

Share (`frontend/lib/i18n-share.ts`):

| Key | id | en |
|---|---|---|
| `brand.home` (aria) | Jejak Silsilah, beranda | Jejak Silsilah, home |
| `cover.kicker` | Pohon keluarga | Family tree |
| `cover.branch` | Satu cabang pohon keluarga | One branch of a family tree |
| `cover.sharedBy` | Dibagikan oleh {name} · {date} | Shared by {name} · {date} |
| `cover.sharedOn` | Dibagikan {date} | Shared {date} |
| `cover.stats` | {people} orang · {gens} generasi · sejak {since} | {people} people · {gens} generations · since {since} |
| `cover.statsNoSince` | {people} orang · {gens} generasi | {people} people · {gens} generations |
| `cover.from` | Berawal dari | It begins with |
| `cover.with` | bersama | with |
| `cover.more` | +{n} lainnya | +{n} more |
| `cover.open` | Lihat pohon keluarga | Open the family tree |
| `cover.opening` | Menyiapkan pohon… | Preparing the tree… |
| `cover.findMe` | Cari nama saya | Find my name |
| `cover.private` | Nama semua kerabat terlihat. Detail kerabat yang masih hidup dirahasiakan. | Everyone's name is visible. Details of living relatives are kept private. |
| `common.more` | Selengkapnya | Learn more |
| `view.tree` / `view.list` | Pohon / Daftar | Tree / List |
| `view.label` (aria) | Tampilan | View |
| `tree.zoomHint` | Perbesar untuk melihat nama | Zoom in to see names |
| `tree.zoomIn` / `tree.zoomOut` / `tree.home` | Perbesar / Perkecil / Kembali ke leluhur | Zoom in / Zoom out / Back to the founders |
| `tree.region` (aria) | Pohon {title} | {title} tree |
| `tree.srHint` | Untuk pembaca layar, tampilan Daftar lebih mudah. | For screen readers, the List view is easier. |
| `tree.skipToList` | Lewati ke daftar keluarga | Skip to the family list |
| `list.gen` | Generasi {roman} · {decade} · {n} orang | Generation {roman} · {decade} · {n} people |
| `list.children` | Anak | Children |
| `list.childrenOf` | Anak dari {name} | Children with {name} |
| `list.childrenOneParent` | Anak (orang tua lain belum diisi) | Children (other parent not recorded) |
| `list.seeFamily` | Lihat keluarga | See their family |
| `list.childN` | anak ke-{n} | child {n} |
| `rel.spouseNth` | {istri/suami} ke-{n} | {n}{ord} {wife/husband} |
| `rel.ended.divorce` / `rel.ended.death` | cerai / wafat {year} | divorced / widowed {year} |
| `rel.adopted` | anak angkat | adopted |
| `panel.parentsBio` / `panel.parentsNonbio` | Orang tua / Orang tua angkat | Parents / Adoptive parents |
| `panel.stepFather` / `panel.stepMother` / `panel.stepParents` | Ayah tiri / Ibu tiri / Orang tua tiri | Stepfather / Stepmother / Step-parents |
| `panel.siblingsFull` | Saudara kandung | Brothers and sisters |
| `panel.siblingsPaternal` / `panel.siblingsMaternal` / `panel.siblingsOneParent` | Saudara seayah / Saudara seibu / Saudara satu orang tua | Half-siblings (same father) / (same mother) / Half-siblings |
| `panel.siblingsUnknown` | Saudara | Siblings |
| `spub.private` | Tanggal lahir, foto, dan catatan kerabat yang masih hidup tidak ditampilkan di tautan ini. | Birth dates, photos and notes of living relatives aren't shown on this link. |
| `spub.shareThis` | Bagikan profil ini | Share this profile |
| `spub.copy` / `spub.copied` | Salin tautan / Tautan tersalin | Copy link / Link copied |
| `spub.whatsapp` | Kirim lewat WhatsApp | Send on WhatsApp |
| `spub.waText` | {name} di {familyTitle}: {url} | {name} in the {familyTitle}: {url} |
| `spub.search` | Cari nama | Find a name |
| `spub.searchPlaceholder` | Ketik nama kerabat… | Type a relative's name… |
| `search.min` | Ketik minimal 2 huruf. | Type at least 2 letters. |
| `search.none` | Tidak ada “{q}” di pohon ini. Coba nama panggilan atau ejaan lain. | No “{q}” in this tree. Try a nickname or another spelling. |
| `search.count` (sr) | {n} nama ditemukan | {n} names found |
| `search.narrow` | Ketik lebih lengkap untuk mempersempit | Type more to narrow it down |
| `search.close` | Tutup | Close |
| `who.childOf` | anak {names} | child of {names} |
| `who.inLawOf` | menantu {name} | {name}'s son- or daughter-in-law |
| `kin.ask` | Bagaimana saya bersaudara dengan {name}? | How am I related to {name}? |
| `kin.blockTitle` | Bagaimana saya bersaudara? | How are we related? |
| `kin.whoAreYou` | Yang mana Anda? | Which one is you? |
| `kin.pickHint` | Pilih nama Anda sekali. Setiap profil lalu menunjukkan hubungan Anda dengannya. Pilihan ini hanya tersimpan di perangkat ini. | Pick your name once. Every profile then shows how you're related. This choice stays on this device only. |
| `kin.nameLabel` / `kin.typeName` | Nama Anda / Ketik nama Anda… | Your name / Type your name… |
| `kin.notFound` | Nama Anda belum ada di pohon ini. | Your name isn't in this tree yet. |
| `kin.askAdd` | Minta ditambahkan ke pohon | Ask to be added |
| `kin.picked` (live) | Anda memilih {name}. Ketuk siapa saja untuk melihat hubungan Anda. | You picked {name}. Tap anyone to see how you're related. |
| `kin.answer` | {other} adalah {label} Anda. | {other} is your {label}. |
| `kin.self` | Ini Anda sendiri. | This is you. |
| `kin.none` | {other} belum terhubung dengan Anda di pohon ini. Mungkin ada hubungan yang belum dicatat. | {other} isn't connected to you in this tree yet. A link may be missing. |
| `kin.byMarriage` | {other} terhubung dengan Anda lewat pernikahan. | {other} is related to you by marriage. |
| `kin.sameAncestor` | {other} dan Anda sama-sama keturunan {ancestor}. | {other} and you both descend from {ancestor}. |
| `kin.called` | Biasa dipanggil: {term} | Usually called: {term} |
| `kin.path` | Jalur: | Path: |
| `kin.also` | Juga: {label} Anda | Also: your {label} |
| `kin.asYou` | Anda: {name} | You: {name} |
| `kin.notMe` | Bukan saya | Not me |
| `kin.isYou` | Ini Anda | This is you |
| `kin.seePath` | Lihat jalurnya | See the path |
| `kin.youTag` | Anda | You |
| `kin.cta` (only for `none`) | Keluarga Anda belum punya pohon? Buat gratis → | Does your family have a tree yet? Start one free → |
| `ask.title` | Ini keluarga Anda? | Is this your family? |
| `ask.body` | Minta bergabung agar bisa melihat pohon ini di aplikasi dan ikut melengkapinya. Admin pohon memeriksa setiap permintaan. | Ask to join to see this tree in the app and help complete it. The tree's admin checks every request. |
| `ask.button` / `ask.buttonAs` | Minta bergabung / Minta bergabung sebagai {name} | Ask to join / Ask to join as {name} |
| `ask.inline` | Ini keluarga Anda? Minta bergabung → | Is this your family? Ask to join → |
| `ask.member` / `ask.open` | Anda anggota pohon ini. / Buka di aplikasi → | You're a member of this tree. / Open in the app → |
| `sjoin.sheetTitle` | Minta bergabung ke {familyTitle} | Ask to join the {familyTitle} |
| `sjoin.who` | Siapa Anda di pohon ini? | Who are you in this tree? |
| `sjoin.inTree` / `sjoin.notInTree` / `sjoin.justLook` | Saya ada di pohon ini / Nama saya belum ada / Saya hanya ingin melihat | I'm in this tree / My name isn't there yet / I only want to look |
| `sjoin.message` / `sjoin.messagePh` | Pesan untuk admin (opsional) / mis. Saya cucu Mbah Darmo dari Bandung. | Message for the admin (optional) / e.g. I'm Grandpa Darmo's grandchild from Bandung. |
| `sjoin.send` / `sjoin.signInFirst` | Kirim permintaan / Lanjut: daftar atau masuk | Send request / Next: sign up or sign in |
| `sjoin.signInNote` | Setelah masuk, Anda kembali ke sini dan permintaan langsung terkirim. | After signing in you come back here and the request is sent. |
| `sjoin.sent` / `sjoin.sentBody` | Permintaan terkirim / Admin {tree} akan memeriksanya. Setelah disetujui, pohon ini muncul di Pohon saya. | Request sent / {tree}'s admin will check it. Once approved, the tree appears in My trees. |
| `sjoin.already` | Anda sudah mengirim permintaan pada {date}. Admin belum memeriksanya. | You sent a request on {date}. The admin hasn't checked it yet. |
| `sjoin.remind` / `sjoin.cancel` | Ingatkan admin lewat WhatsApp / Batalkan permintaan | Remind the admin on WhatsApp / Cancel request |
| `sjoin.closed` | Tautan ini tidak menerima permintaan bergabung. Minta kode undangan di grup keluarga. | This link doesn't take join requests. Ask for an invite code in the family group. |
| `sjoin.tooMany` | Terlalu banyak permintaan. Coba lagi dalam satu jam. | Too many requests. Try again in an hour. |
| `fix.title` | Ada yang salah atau kurang? | Something wrong or missing? |
| `fix.sub` | Tentang {name}. Tulis apa yang perlu diperbaiki, lalu kirim ke {sharer} atau ke grup keluarga lewat WhatsApp. | About {name}. Write what needs fixing, then send it to {sharer} or the family group on WhatsApp. |
| `fix.subNoSharer` | Tentang {name}. Tulis apa yang perlu diperbaiki, lalu kirim ke admin pohon atau ke grup keluarga lewat WhatsApp. | About {name}. Write what needs fixing, then send it to the tree's admin or the family group on WhatsApp. |
| `fix.chips` | Nama · Tanggal · Orang tua · Pasangan · Anak · Foto · Lainnya | Name · Dates · Parents · Spouse · Children · Photo · Other |
| `fix.label` | Apa yang perlu diperbaiki? | What needs fixing? |
| `fix.send` / `fix.copy` / `fix.copied` | Kirim lewat WhatsApp / Salin pesan / Pesan tersalin | Send on WhatsApp / Copy message / Message copied |
| `fix.waText` | Koreksi untuk {name} di {familyTitle}{chips}: {text}\n{url} | Correction for {name} in the {familyTitle}{chips}: {text}\n{url} |
| `fix.member` / `fix.memberBtn` | Anda anggota pohon ini. Usulkan perbaikan langsung di aplikasi; admin akan memeriksanya. / Usulkan di aplikasi | You're a member. Suggest the fix in the app; the admin will check it. / Suggest in the app |
| `fix.joinFirst` | Ingin mengusulkan langsung? Minta bergabung dulu. | Want to suggest it directly? Ask to join first. |
| `pub.footer` | Dibuat dengan Jejak Silsilah · Buat pohon keluarga Anda, gratis → | Made with Jejak Silsilah · Make your family's tree, free → |
| `spub.cta` (desktop header) | Buat pohon keluarga Anda | Make your family's tree |
| `menu.label` (aria) | Menu lainnya | More |
| `menu.whoAmI` / `menu.notMe` | Saya yang mana? / Saya bukan {name} | Which one am I? / I'm not {name} |
| `menu.showAll` / `menu.showLine` | Tampilkan semua orang / Tampilkan garis utama saja | Show everyone / Show the main line only |
| `menu.myAncestors` | Tampilkan leluhur saya | Show my ancestors |
| `menu.hideCaptions` / `menu.showCaptions` | Sembunyikan hubungan di kartu / Tampilkan hubungan di kartu | Hide relations on cards / Show relations on cards |
| `menu.copyTree` | Salin tautan pohon | Copy the tree link |
| `menu.aboutTree` | Tentang pohon ini | About this tree |
| `menu.dark` / `menu.light` | Mode gelap / Mode terang | Dark mode / Light mode |
| `menu.lang` | Bahasa: Indonesia / English | Language: Indonesia / English |
| `menu.about` | Tentang Jejak Silsilah | About Jejak Silsilah |
| `menu.minimap` | Tampilkan peta kecil | Show the mini map |
| `lang.toEn` / `lang.toId` (aria) | Ganti bahasa ke English | Switch language to Bahasa Indonesia |
| `privacy.title` | Yang terlihat di tautan ini | What this link shows |
| `privacy.visible` | Terlihat: nama semua orang di pohon dan hubungan keluarganya, kampung asal dan marga, serta tanggal, foto, dan cerita kerabat yang sudah wafat. | Visible: everyone's name and family links, home village and marga, and the dates, photos and stories of relatives who have died. |
| `privacy.hidden` | Dirahasiakan untuk kerabat yang masih hidup: tanggal dan tempat lahir, foto, catatan, domisili, tanggal pernikahan, status cerai, dan status anak angkat. | Kept private for living relatives: birth date and place, photos, notes, where they live, marriage dates, divorces and adoptions. |
| `privacy.never` | Tidak pernah ditampilkan: nomor telepon, email, agama, dan suku. | Never shown: phone numbers, email, religion and ethnicity. |
| `privacy.revoke` | Pemilik pohon atau orang yang membagikan tautan ini bisa mencabutnya kapan saja. Halaman ini tidak muncul di mesin pencari. | The tree's owner or whoever shared this link can turn it off at any time. This page doesn't appear in search engines. |
| `privacy.ok` | Mengerti | Got it |
| `dead.title` / `dead.body` | Tautan ini sudah tidak aktif / Pemilik pohon mungkin sudah membuat tautan baru. Minta tautan terbaru di grup keluarga Anda. | This link isn't active any more / Whoever shared it may have made a new one. Ask your family group for the latest link. |
| `dead.login` / `dead.start` | Masuk / Buat pohon keluarga sendiri | Sign in / Start your own family tree |
| `dead.failedTitle` / `dead.failedBody` / `dead.retry` | Pohon belum bisa dimuat / Periksa koneksi Anda, lalu coba lagi. / Coba lagi | The tree didn't load / Check your connection and try again. / Try again |
| `sharebtn.waText` | Ini {familyTitle} kita. Lihat siapa saja keluarga kita dan bagaimana kita bersaudara: {url} | Here's our {familyTitle}. See who's who and how we're related: {url} |
| `sharebtn.preview` | Begini tampilannya di WhatsApp | This is how it looks on WhatsApp |
| `links.allowJoin` | Izinkan permintaan bergabung lewat tautan ini | Allow join requests through this link |
| `links.includeAncestors` | {root} beserta leluhurnya | {root} and their ancestors |

The Bagikan modal (`ShareButton.tsx`) gains a preview of the real OG card (`<img src="/share/{token}/opengraph-image">`, 100 % width, radius `--radius-card`, alt `og:image:alt`) under the title "Begini tampilannya di WhatsApp". `ShareLinksPanel` fixes "{root} + kakek-nenek" → `links.includeAncestors` and replaces the every-person `<select>` with the search picker of §1.7.

Join and auth strings are written in full in §3 and §4 (keys under `joinflow.*` in `i18n-join.ts` and `auth.*` in `i18n-auth.ts`; the share-link join sheet uses `sjoin.*` so it never collides with the old `join.*` keys, which are deleted after the move); the English versions follow the same sentences: "You're invited" / "{name} invited you to join as a Viewer." / "What happens next:" / "1. Sign up or sign in (free). 2. Pick your name in the tree, if it's there. 3. The admin checks, then the tree appears in My trees." / "Which one is you?" / "Type at least 3 letters." / "Searching…" / "No “{q}” in this tree. Try a nickname or another spelling, or choose “My name isn't in the tree”." / "Request sent" / "Welcome to {tree}" / "Sign in to Jejak Silsilah" / "Create an account" / "Keep building your family tree." / "Free, in under a minute." / "Continue with Google" / "or with email" / "Email or username" / "Your name" / "Password" / "Forgot your password?" / "At least 8 characters." / "Have an invite code? Enter it →" / "Want to see an example? View a sample family tree →" / "Enter your account's email. We'll send a link to make a new password." / "Send link" / "Check your email" / "If {email} has an account, we've sent a reset link. It works for 2 hours. Check your Spam folder too." / "Resend in {s} seconds" / "Make a new password" / "Repeat the new password" / "Save and sign in" / "This link no longer works" / "Reset links work once and for 2 hours. Ask for a new one."

### 5.2 States checklist (every one is designed and gets a mockup in round 3)

| Surface | States |
|---|---|
| Share route | cover (first visit) · cover, polygamous founders · cover, branch link · cover, no deceased (no "sejak") · cover, 1-person tree · tree frame streaming (skeleton) · tree (Pohon) · tree at name-card level · tree at shape level + hint · list (Daftar) · list without JS · person sheet peek · expanded (living) · expanded (deceased with photos) · lightbox · search open / empty / no match · picker open / no match · "Anda" set + answer (blood, ipar, mertua, tiri, none, double) · trail mid-reveal · ask card (signed out / pending / member) · join sheet steps 1–4 + errors · correction sheet (anonymous / member) · privacy sheet · ⋯ menu · dead link · failed load · dark mode · English |
| Join | `/join` empty / typed / each error · step 1 signed out / signed in · for-person invite · step 3 search: <3 chars / searching / results / none · add-me panel · pending · already pending · success · downgraded · problem (revoked/expired/used up) · 429 |
| Login | Masuk / Daftar / invite banner / share-join banner · field errors · form error · busy · Google in-app notice (Android, iOS) · no Google configured · `/login/lupa` before/after · `/login/atur-ulang` valid / invalid / mismatch / success · session-ended banner |

### 5.3 Motion [PARTLY VOID → DECISIONS §7.3, §11.11: arrival moment, token values]

**The arrival moment (once per token)**: the cover's `FamilyOutline` reveals generation by generation. Each `<g class="gen">` goes from `opacity: 0; transform: translateY(6px)` to its base state over `--dur-state` with `--ease-enter`, start delay `gen × 90 ms` (5 generations max → last starts at 360 ms, ends ≤ 560 ms ≤ `--dur-reveal`). The text block does not animate. Implementation: CSS only, keyed by a class `.reveal` that the **server** adds when the `silsilah_seen` cookie lacks this token; the base CSS (without `.reveal`) is the final state, so no-JS and reduced-motion visitors see the finished outline at first paint (`@media (prefers-reduced-motion: reduce) { .reveal .gen { animation: none } }`). No count-ups, no loops.

**Other motion on these routes (responses to the visitor, not arrivals):**

| Moment | Properties | Duration / easing |
|---|---|---|
| Button press | `transform: scale(.98)` | `--dur-press` |
| Cover leaves | `opacity` 1 → 0, `translateY(-16px)` | `--dur-exit`, `--ease-exit` |
| Sheet snap / open / close | `transform: translateY` | open `--dur-move` `--ease-move`; close `--dur-exit` `--ease-exit` |
| Dialog (desktop) | `opacity` + `scale(.98 → 1)` | `--dur-state` `--ease-enter` |
| Camera moves (search pick, home, path framing) | canvas `transform` (rAF tween) | `--dur-move` `--ease-move` |
| Semantic zoom level change | card content cross-fade (`opacity`) | `--dur-state` |
| Kinship trail | link stroke colour, then chip `opacity` | per §1.8.6, ≤ 900 ms total |
| "Lihat keluarga ↓" target | background colour | 2 s fade, colour only |
| Tab switch (login) | `opacity` + `translateY(4px)` | `--dur-state` |
| Join step change | `opacity` + `translateX(8px)` | `--dur-state` |
| Toasts | `opacity` + `translateY(8px)` | in `--dur-state`, out `--dur-exit` |
| Skeleton shimmer while the payload streams | `opacity` pulse | the only loop; stops when data arrives |

Removed: `coverIn` 500 ms (the cover is server HTML at final state), the share-variant `genIn` per-row tree reveal and `linkDraw` (the arrival moment lives on the cover only; returning visitors get none), `fadeInUp` on the join and login cards, the sheet overshoot. Reduced motion: every transition above resolves to its final state at once, except camera moves, which jump.

### 5.4 Performance

Budgets (production build, `next build && next start` behind the local API, Playwright Chromium with CDP `Network.emulateNetworkConditions` latency 150 ms / down 1.6 Mbps / up 750 kbps and `Emulation.setCPUThrottlingRate` 4, viewport 390 × 844, cold cache, median of 5 runs):

| Metric | Budget | Today |
|---|---|---|
| Share: LCP (the cover title) | ≤ 1 500 ms | 3 596 ms (cover) |
| Share: FCP | ≤ 1 200 ms | 940 ms (but it painted "Loading…") |
| Share: canvas interactive after "Lihat pohon keluarga" (payload streamed) | ≤ 3 500 ms from navigation | n/a |
| Share: CLS | ≤ 0.02 | n/a |
| Share: JS for the route, gzip | ≤ 170 KB (today 214 KB) | 214 KB |
| Share: fonts on first paint | ≤ 2 files, ≤ 90 KB total, `font-display: swap`, preloaded subset of the display face | 188 KB |
| Share list `?v=daftar`, Uji 8 (122 people) | LCP ≤ 1 500 ms, works with JS disabled | n/a |
| Join `/join/{code}`: LCP (tree name) | ≤ 1 500 ms, server-rendered | 424–460 ms FCP of an empty card |
| Login: LCP | ≤ 1 200 ms | n/a |
| OG image render | ≤ 800 ms, ≤ 150 KB, no network font fetch | 0.6 s with Google fetch |
| Kinship: `kinPath` + captions for 600 people | ≤ 30 ms on 4× CPU throttle | n/a |

Techniques (required): server-rendered cover from the cached summary; payload streamed in the same response (§1.2); `TreeView` and the canvas code split with `next/dynamic` behind the cover (the cover needs none of it); `lucide-react` icons imported per icon; no client fetch on mount; the `silsilah_seen` cookie avoids a cover flash; images below the fold `loading="lazy"`; deceased portraits served at 2× their display size.

Measurement script: `frontend/scripts/perf-share.mjs` (new, Playwright from the machine's existing install; prints the table above for `/share/{demo token}`, `/share/{uji8 token}?v=daftar`, `/join/DEMOF-SETUJU`, `/login`). Acceptance = every row within budget.

### 5.5 Accessibility (WCAG 2.2 AA)

- One `h1` per view (§1.3); headings in order; landmarks: `header`, `main` (canvas + list), `aside` (panel) / `dialog` (sheet expanded behaves as a non-modal region; the picker, join, correction and privacy sheets are modal dialogs with focus trap and `Esc`).
- Contrast: every text pair on `--field` and on light surfaces ≥ 4.5:1, verified with `docs/redesign/reference/palette/palette.py` against the final token values; tree lines, the trail, control borders, the dashed adoption line and the "Anda" outline ≥ 3:1 against the canvas background. Disabled buttons keep ≥ 3:1 borders and use words ("Lanjut" disabled shows the hint "Masukkan kode yang lengkap").
- Status is never colour alone: cerai/wafat/angkat/pending/"di jalur"/selected tab all have words or a shape change.
- Targets ≥ 44 px everywhere on these routes (48 preferred and used for all primary controls); spacing between adjacent targets ≥ 8 px.
- Inputs and body text ≥ 16 px (no iOS zoom); UI text ≥ 14 px; names on the canvas ≥ 12 px on screen (§1.5).
- Focus: visible `--focus-ring` (2 px + 2 px offset) on every control, including canvas cards; focus is never moved on page load; after the cover leaves, focus goes to the canvas region; sheets return focus to their trigger.
- Screen readers: the canvas has `role="application"` only while a card is focused (tree spec), plus the skip link "Lewati ke daftar keluarga"; the list view is the complete, linear equivalent; live regions announce search counts, the picked "Anda", and kinship answers.
- `lang` attribute matches the UI language; Indonesian names inside English UI are not marked up.
- Forms: labels above fields (never placeholder-only), `autocomplete` (`username`, `email`, `current-password`, `new-password`, `name`), errors linked by `aria-describedby`, `aria-invalid`.
- Zoom: the page works at 200 % browser zoom and with Android font scale 1.3 (no clipped buttons; cover scrolls if needed).

---

## 6. Fix list mapped to the audit

Priority: P0 = ships first (broken or wrong for the main audience); P1 = the redesign; P2 = after.

| # | Audit finding (source) | Fix (this spec) | Files | P |
|---|---|---|---|---|
| F1 | Share preview doubles "Keluarga" (`pages.md` §0.3, §5) | `familyTitle()` everywhere (§1.1) | `frontend/lib/family-title.ts` (new), `app/share/[token]/page.tsx`, `opengraph-image.tsx`, `lib/i18n-share.ts` (`spub.waText`, `sharebtn.waText`), `app/pay/[token]/page.tsx` | P0 |
| F2 | Share page client-only, "Loading…" in English, cover at 3.6 s (`pages.md` §0.4; `capture-public.md` §8.6) | Server cover from cached summary; payload streamed; skeleton only (§1.2) | `app/share/[token]/page.tsx`, `lib/share-server.ts`, `components/share/ShareView.tsx`, `ShareCover.tsx`, new `ShareShell.tsx`, `ShareHeader.tsx`, `CoverActions.tsx`, `TreeFrameSkeleton.tsx` | P0 |
| F3 | Fresh visitors get English; language switch hidden on phones (`pages.md` §0.1, §2.1 B) | Indonesian SSR default + visible header switch (§1.10) | `components/share/ShareHeader.tsx`, `components/LangToggle.tsx`, `proxy.ts` + `lib/i18n.tsx` (system spec) | P0 |
| F4 | Kinship answers wrong for in-laws; no kakak/adik; "tiri" misused (`pages.md` §2.1 E, §1.2; `model.md` §4.4, B7) | `kin-path.ts` with the full label table; seayah/seibu; tiri only for step (§1.8.2–1.8.3) | `frontend/lib/kin-path.ts` (new), `lib/kinship.ts` (labels, regional), `lib/i18n.tsx` (`rel.*`, `panel.half*`), `components/share/KinshipCard.tsx`; backend mirror `backend/people/relationship_utils.py` (model spec) | P0 |
| F5 | Kinship hook buried below family chips (`pages.md` §2.1 E1) | Cover "Cari nama saya", peek button, block moved up (§1.6, §1.8.1) | `ShareCover.tsx`, `CoverActions.tsx`, `PublicProfile.tsx`, `ShareView.tsx` | P0 |
| F6 | Cover drops the 2nd and 3rd wives (`capture-public.md` §8.1) | All spouses, "bersama" chips (§1.3) | `ShareCover.tsx`; summary `founders` in `backend/people/views.py` | P0 |
| F7 | OG outline shows poligami wives disconnected; gradient background; Google font fetch can stick a fallback (`capture-public.md` §10; `pages.md` §1.5) | Shape v2, flat field, bundled fonts, square-safe layout (§1.1, §1.3) | `backend/people/graph.py`, `frontend/app/share/[token]/opengraph-image.tsx`, `lib/og-image.tsx`, `lib/og-fonts/` (new), `lib/og-tokens.ts` (new), `components/share/FamilyOutline.tsx` (new) | P0 |
| F8 | Login shows raw JSON errors (`pages.md` §0.2, §2.3) | Error codes + `humanizeError` copy (§4.5) | `backend/accounts/serializers.py`, `views.py`; `frontend/lib/api.ts`, `lib/errors.ts` (system spec), `app/login/page.tsx` | P0 |
| F9 | No password reset (`pages.md` §0.9) | Reset endpoints, email, two pages (§4.4) | `backend/accounts/views.py`, `urls.py`, `emails.py` (new), `models.py` (`AccountProfile`), migration; `frontend/app/login/lupa/page.tsx`, `app/login/atur-ulang/page.tsx` (new); `next.config.js` (`/login/:path*` noindex) | P0 |
| F10 | Demo autofill ships in production (`pages.md` §2.3) | Dev-only flag; sample-share link in prod (§4.2) | `app/login/page.tsx`, `.env` docs, `docker-compose.yml` (dev env only) | P0 |
| F11 | Username-only login; no display name (`pages.md` §2.3) | Email-or-username login; register with name + email; `display_name` (§4.1) | `backend/accounts/serializers.py`, `display.py` (new), `usernames.py` (new); `frontend/app/login/page.tsx`, `lib/api.ts` | P0 |
| F12 | `/join/[token]` and `/pay/[token]` have no metadata, so previews are the English root title (`pages.md` §1.1, §2.2, §2.8) | Server `page.tsx` + `generateMetadata` + OG images; forwarded IP for the rate limit (§3.4) | `app/join/[token]/page.tsx` (split: `JoinFlow.tsx` client), `app/join/[token]/opengraph-image.tsx` (new), `app/pay/[token]/page.tsx` (split), `app/pay/[token]/opengraph-image.tsx` (new); `backend/trees/views.py` (join summary), `trees/urls.py` | P0 |
| F13 | Inviter shown by username; "Penonton"; "Kamu diundang" (`pages.md` §2.2, §1.2) | `inviter_name`; "Pembaca"; "Anda" copy (§3.2–3.3) | `backend/trees/views.py`; `frontend/lib/i18n-join.ts` (new), `lib/i18n.tsx`, `lib/i18n-collab.ts` | P0 |
| F14 | No path from the share page into *this* tree (`pages.md` §2.1 F) | Share-link join request (§1.9 A) | `backend/trees/joining.py`, `trees/models.py` + migration, `people/models.py` + migration, `people/views.py`, `people/urls.py`; `components/share/JoinSheet.tsx` (new), `ShareLinksPanel.tsx`, members' join-request list | P1 |
| F15 | "Ada yang salah?" missing (`pages.md` §2.1 F) | WhatsApp correction sheet; members → app suggestion (§1.9 B) | `components/share/FixSheet.tsx` (new); `app/trees/[treeId]/page.tsx` reads `?p=&usul=1` | P1 |
| F16 | Phone tree unreadable (5.9–8.1 px names); mode switch is jargon; rail overlaps cards (`capture-public.md` §8.2; `pages.md` §2.1 C) | Semantic zoom, opening frame, Pohon/Daftar switch, modes into ⋯ (§1.5) | `components/tree-view/TreeView.tsx` (share variant props; tree spec), `components/share/ShareList.tsx` (new), `ShareView.tsx` | P1 |
| F17 | Default selected person is arbitrary (`capture-public.md` §8.2) | `root_id` from the summary (§1.3) | `backend/people/views.py`, `components/share/ShareView.tsx` | P0 |
| F18 | Living cards all say "Masih hidup" (`capture-public.md` §8.2) | Sub-line = relation or nothing (§1.5 item 4) | `TreeView.tsx` share variant | P1 |
| F19 | Profile merges half/full siblings; no spouse order/status; children not grouped; no step-parents; adoption untagged (`pages.md` §2.1 D, §4) | Profile family section (§1.6 item 5) | `components/share/PublicProfile.tsx`, `lib/share-family.ts` | P1 |
| F20 | Cover stats inverted "1940 / sejak"; 12 px lock line fails contrast; autofocus ring (`capture-public.md` §8.1; `pages.md` §7) | Inline stats sentence; 14 px ≥ 4.5:1; no autofocus (§1.3) | `ShareCover.tsx`, `globals.css` share-cover block | P0 |
| F21 | Two `h1`s on the share page (`pages.md` §2.1 B) | One `h1` rule (§1.3) | `ShareHeader.tsx`, `ShareCover.tsx` | P1 |
| F22 | Search palette shows "Esc"/"↵" on touch; same-name hits indistinguishable (`capture-public.md` §8.5; `pages.md` §2.1 E5) | Phone search sheet; "anak {parents}" disambiguator (§1.7) | `components/tree-view/CommandPalette.tsx` (desktop), `components/share/SearchSheet.tsx` (new), `lib/share-family.ts` (`whoHint`) | P1 |
| F23 | Lightbox has no swipe/pinch (`pages.md` §2.1 D) | Swipe + pinch (§1.6 item 6) | `PublicProfile.tsx` (lightbox) | P2 |
| F24 | Share footer mixes "-mu"/"Anda", two CTAs (`pages.md` §2.1 D, §5) | One-line footer (§1.6 item 10) | `ShareView.tsx`, `lib/i18n-share.ts` | P0 |
| F25 | Relationship privacy on public links undecided (`model.md` B15) | Null `end_reason` and `is_biological` on edges touching the living (§1.11) | `backend/people/views.py` `PublicShareView`, test | P0 |
| F26 | Join search gives no feedback; two modes visible at once; mixed alignment; no `h1`; preview doesn't know about a pending request (`pages.md` §2.2; `capture-public.md` §7) | Step 3 states; add-me replaces search; left-aligned; `my_request` (§3.2–3.3) | `app/join/[token]/JoinFlow.tsx`, `backend/trees/views.py`, `trees/joining.py` (`people_matching` hint) | P0 |
| F27 | Join "add me" keeps gender "other" (`model.md` B4) | `normalize_gender` in `clean_new_person` (§1.9 A) | `backend/trees/joining.py` | P0 |
| F28 | "Ke beranda" sends signed-out visitors to login (`pages.md` §2.2) | "/" when signed out (§3.1) | `app/join/page.tsx`, `components/join/CodeEntry.tsx` | P0 |
| F29 | Inputs 15 px trigger iOS zoom; autofocus opens the keyboard over Google (`pages.md` §1.4, §2.3) | 16 px inputs; no autofocus on phones (§4.2, §5.5) | `globals.css` (system spec), `app/login/page.tsx`, `KinshipCard.tsx` | P0 |
| F30 | Google button pill/white in dark mode; blocked in WhatsApp web views (`pages.md` §1.6, §2.3) | Rectangular, themed, in-app notice + "Buka di Chrome" (§4.3) | `components/GoogleButton.tsx` | P1 |
| F31 | Google sign-in refused for an existing email with no way forward (`backend/accounts/views.py:97-105`) | Link when the address is verified; reset path otherwise (§4.1, §4.5) | `backend/accounts/views.py`, `models.py` | P1 |
| F32 | Login segmented tabs lack `role="tab"`; invite context not shown (`pages.md` §2.3) | Tablist; invite / share-join banner (§4.2) | `app/login/page.tsx` | P1 |
| F33 | Bagikan modal: no preview of the WhatsApp card; branch rows say "+ kakek-nenek"; unsearchable root `<select>` (`pages.md` §2.1 H) | OG preview image; `links.includeAncestors`; search picker (§5.1) | `components/share/ShareButton.tsx`, `ShareLinksPanel.tsx` | P1 |
| F34 | Support banner gold text 2.54:1 (`pages.md` §2.1 I) | `--pending-text` on `--pending-tint` (≥ 4.5:1) with a lock icon | `ShareView.tsx`, `globals.css` `.support-flag` | P1 |
| F35 | Per-person preview for `?p=` (`pages.md` §2.1 D) | Deceased-only "Mengenang" card (§1.1) | `app/share/[token]/og/[personId]/route.tsx` (new), summary `?p=` | P2 |
| F36 | Branded 404 missing (`pages.md` §0.9) | Not in this spec's routes, but the share/join dead states reuse the same component; system spec owns `app/not-found.tsx` | – | – |

---

## 7. Acceptance checks for round 4's plan

Each phase in the plan must end with these, run against the local stack (`S/stack/STACK.md`), using only fictional seeded data:

1. **Preview**: the server HTML of `/share/{Demo Family token}` has `<title>Pohon Keluarga Demo Family</title>`; a test fixture tree named "Keluarga Rahman" gives "Pohon Keluarga Rahman"; no page in the 10 seeded trees contains "Keluarga Keluarga". `og:url`, `og:site_name` "Jejak Silsilah", the description template, and an OG PNG ≤ 150 KB are present.
2. **Square crop**: Playwright crops both OG images to the centre 630 × 630; an OCR-free check compares the text bounding boxes reported by a debug render (`?debug=1` draws boxes) to the safe square.
3. **First paint**: with JS disabled, `/share/{token}` shows the cover title, counts, founders and privacy line; `?v=daftar` shows every person of Uji 8 (122 rows).
4. **No "Loading"**: the server HTML of `/share/{token}` contains neither "Loading" nor "Memuat".
5. **Perf table** of §5.4 within budget via `frontend/scripts/perf-share.mjs`.
6. **Kinship table test**: `frontend/scripts/kin-check.mjs` (Node 25 runs the TS directly, like S/harness) loads the seeded structures (Demo Family, Uji 1 poligami, Uji 3 turun ranjang & ipar, Uji 4 anak angkat, Uji 5 kembar, Uji 6 sepupu) from fixtures and asserts the answers. Demo Family rows (verified against the seeded share payload: Citra and Budi are Ahmad & Nadia's children, Eka is Ahmad & Rina's, Fajar is Ahmad & Rina's adopted son, Gita is Budi's wife, Hana their daughter, Dewi Rahman is Ahmad's younger sister by `birth_order` 2 vs 1; no birth order among Budi, Citra, Eka):
   - Citra → Eka: "saudara perempuan seayah" (order unknown, one shared parent, father)
   - Citra → Budi: "saudara laki-laki" (full, order unknown)
   - Citra → Rina: "ibu tiri"
   - Citra → Gita: "ipar" (order between Budi and Citra unknown)
   - Citra → Hana: "keponakan perempuan"
   - Citra → Dewi Rahman: "bibi", detail "Adik perempuan dari ayah Anda, Ahmad Rahman.", "Biasa dipanggil: Tante, Bibi" (umum); with `kinship_style = jawa`: "Biasa dipanggil: Bulik"
   - Citra → Bapak Rahman: "kakek"; Gita → Ahmad Rahman: "ayah mertua"; Ahmad Rahman → Gita: "menantu perempuan"; Nadia → Rina: "Rina terhubung dengan Anda lewat pernikahan." + "Sama-sama pernah menikah dengan Ahmad Rahman." (overlap not known, so never "madu"); Uji 1 Siti Aminah → Fatimah on a members' graph with dated, unended marriages: "madu"
   - Citra → Fajar on the public link (adoption redacted because both are living): "saudara laki-laki seayah"; on a members' graph with `is_biological = false`: the same label (adoption qualifies only the first or last hop), and Ahmad → Fajar: "anak angkat"
   - Uji 1, Uji 3, Uji 5 and Uji 6 rows are generated from their fixtures (stepmother, seayah/seibu, ipar after turun ranjang, kembar, cousin marriage with `also`), reviewed once by a person, and checked into `frontend/scripts/kin-cases.json`.
7. **Privacy**: `test_share_privacy.py` (§1.11) and a grep of the share JSON for a living person's `birth_date`, `photo`, `notes`, `birth_place`, `domicile`, `end_reason`, `is_biological` (all null).
8. **Join**: Playwright: `/join/DEMOF-SETUJU` signed out shows the family preview, inviter display name "Dewi Rahman", role "Pembaca…"; sign in as `citra` shows the pending state (her seeded pending request) instead of offering to request again; a zero-result search shows the empty-state sentence.
9. **Share-link join**: as `kerabat` (viewer, member) the ask card says "Anda anggota pohon ini."; as `citra` the request returns `pending`; owner `demo` approves it through the existing endpoint; the person is linked.
10. **Login**: wrong password shows the `invalid_credentials` sentence; `citra@…` email login works; reset request for an unknown email returns 204 and sends nothing (console mail backend); a valid reset link signs in and invalidates the old token; demo autofill absent when `NEXT_PUBLIC_DEMO_LOGIN` is unset.
11. **Accessibility**: axe-core (Playwright injection) on cover, tree, list, sheet, join steps and login: zero serious/critical; keyboard-only walkthrough of cover → picker → answer → join sheet; `docs/redesign/reference/palette/palette.py` on the final token pairs used here.
12. **Language**: with no cookie, every route in this spec renders Indonesian on the server; the phone header switch flips cover and list to English after `router.refresh()`.

---

## 8. Open questions for the owner [PARTLY VOID → DECISIONS §10: answered]

1. **Brand name in UI**: the domain and email sender say "Jejak Silsilah", the code and an earlier note say the brand stays "Silsilah". This spec writes "Jejak Silsilah" through one constant (`SITE_NAME`). Confirm, or keep "Silsilah" (a one-line change).
2. **Adoption and divorce on public links** (§1.11): this spec hides them for edges touching a living person. Confirm; the alternative is to show them, which some families would not want forwarded beyond the family.
3. **Join requests from share links default on** (§1.9 A): any holder of the link can ask to join; the admin still approves each one. Confirm the default (on), or make it opt-in per link.
4. **Regional terms** (§1.8.5): the new sibling terms and the older/younger and father's/mother's-side splits need a native-speaker check per region before release (Jawa, Sunda, Batak, Minang, Bugis). Who reviews?
5. **Sample family for "Lihat pohon keluarga contoh"** on the login page: a public share of a fictional family must exist in production; which tree, and who owns it?
