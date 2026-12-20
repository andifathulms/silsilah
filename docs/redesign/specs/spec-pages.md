# spec-pages.md: App pages (round 2, decide)

> Binding order: DECISIONS.md (including §11) wins over this file. Headings marked [VOID → DECISIONS §x] are replaced.

Scope: every route except the landing (`/`, `/en`), the tree workspace (`/trees/[treeId]`) and share/join/login (`/share/[token]`, `/join`, `/join/[token]`, `/login`). Those belong to other leads; this spec only states what they must share with these pages (the header family, widths, buttons, dates, register, states).

Inputs used: `docs/redesign/audit/pages.md` §0-§1, §2.4-§2.14, §3; `docs/redesign/audit/capture-app.md` §3.1, §3.20-§3.22; `docs/redesign/audit/capture-public.md` §9, §11; `docs/redesign/audit/system.md` §5.8, §6, §7, §8; `docs/redesign/audit/model.md` §3.3-§3.4 (D1, D3, D4, S1, S2); the screenshots named in the task; and the code paths quoted in each section (verified against the repo on 13 Dec 2026).

Conventions in this file:
- **Visual tokens are placeholders.** `--accent-fill`, `--on-accent`, `--accent-ink`, `--accent-tint`, `--brass-fill`, `--brass-ink`, `--bg`, `--surface`, `--surface-2`, `--surface-inverse`, `--on-inverse`, `--ink`, `--ink-muted`, `--line`, `--line-strong`, `--focus-ring`, `--pending-ink`, `--pending-tint`, `--danger-ink`, `--danger-tint`, `--success-ink`, `--success-tint`, `--line-descent`, `--line-couple`, `--paper`, `--paper-ink`, `--paper-line`, `--font-display`, `--font-ui`, `--font-text`, `--radius-control`, `--radius-card`, `--radius-sheet`, `--shadow-raised`. Motion: `--dur-tap`, `--dur-state`, `--dur-move`, `--dur-exit`, `--dur-reveal`, `--ease-standard`, `--ease-enter`, `--ease-exit`. The design synthesis fixes their values in `docs/redesign/DECISIONS.md`; where DECISIONS.md and this file disagree on a value, DECISIONS.md wins. Page structure and copy in this file bind only where DECISIONS.md is silent; components, sizes, tokens, motion and tree visuals always come from DECISIONS.md.
- **Brand name** in copy below is "Jejak Silsilah" (the live brand). If DECISIONS.md decides otherwise, replace the string everywhere it appears in this file; the wordmark is always the `<Wordmark/>` component, never typed text.
- **Copy** is the exact Indonesian string to ship. `{x}` are interpolations. `{{OWNER_…}}` are values only the owner can supply; ship them as visible placeholders in staging and block production deploy until they are filled (a test greps for `{{OWNER_`).
- **EN**: every new key also gets an English value in the `en` dictionary. Translate literally, "Anda" → "you", sentence case, same length budget. Key EN strings are given where wording matters.
- **File paths** are relative to the repo root (`frontend/…`, `backend/…`).
- **ASCII sketches**: symbols such as `⧗` (clock), `⊕` (user-plus), `✓`, `●`, `(pin)`, `(lock)`, `(alert)`, `(cake)` stand for one-stroke line icons from the icon set; no emoji ships in the UI.
- **Priorities**: P0 = broken or misleading today, ship first; P1 = the redesign; P2 = later.

---

## 0. The page system

Every page below is built from these parts and nothing else. New CSS goes into the component that owns it (CSS module or a clearly named block in `frontend/app/globals.css`); a page never defines its own header, width, button size, date format or empty state.

### 0.1 One header family [PARTLY VOID → DECISIONS §11.8, §3.1, §11.19, §11.24: 56 px everywhere, "Tampilan" theme row, uppercase staff labels, public links]

One component, `frontend/components/chrome/SiteHeader.tsx`, with three variants, plus the staff sidebar. It replaces `components/TopBar.tsx` (app pages), `.center-head` (pay, checkout), the blog's `lp-nav` (via the landing lead, who adopts the `public` variant), `.print-toolbar`'s brand-less bar, and gives `not-found` / `error` a header.

Shared by all variants:
- Height **56 px** at every width. Background `--surface`, bottom border 1 px `--line`. No blur, no translucency (the current `rgba(255,255,255,.86)` + blur goes).
- Sticky (`position: sticky; top: 0; z-index: 30`) on app and public pages; static on focused pages.
- Inner row aligned to the page width of the page below it (§0.2): header content edges = page content edges. Horizontal padding = page padding (§0.2).
- Left: `<Wordmark/>` (mark + "Jejak Silsilah") linking to `/trees` when signed in, `/` otherwise. Below 640 px, when the header also shows a context (tree name or back link), only the mark shows (24 px mark inside a 44×44 link, `aria-label="Jejak Silsilah, ke beranda"`).
- Every interactive element is at least 44×44 (icon 20 px, stroke from DECISIONS.md).
- Focus ring `--focus-ring`, 2 px, offset 2 px.

**Variant `app`** (signed-in pages: `/trees`, person, billing, print, reunions, members, usulan, account, checkout when signed in):
- Left: Wordmark, then the context:
  - `/trees`: no context.
  - Tree sub-pages, ≥1024: breadcrumb `Pohon saya / {nama pohon} / {halaman}` (`<nav aria-label="Lokasi halaman">`, separators are `/` in `--ink-muted`, current page `aria-current="page"` in `--ink` weight 600; the tree name links to `/trees/{id}`, truncates at 24 characters with an ellipsis and a `title`).
  - Tree sub-pages, <1024: a back link `‹ {nama pohon}` (chevron-left icon + the tree name, one line, truncated; 44 px tall) to `/trees/{id}` (for the person page: `/trees/{id}?p={personId}`, see §1.2).
- Right: one account button: avatar 32 px (photo of `my_person` if set, else initial on `--accent-tint`) + first name (≥640 only) + chevron-down. `aria-label="Akun: {nama}"`. Opens a menu (`components/ui/Menu.tsx`), items in this order:
  1. Header block (not a button): display name (16/600) and email (14, `--ink-muted`).
  2. `Pohon saya` (icon home) → `/trees`
  3. `Akun saya` (icon user) → `/akun` (new, §1.15)
  4. `Bahasa` row with an inline SegmentedControl `Indonesia | English` (saves cookie + localStorage, see §0.9).
  5. `Tampilan` row with SegmentedControl `Terang | Gelap | Otomatis` (only if DECISIONS.md keeps dark mode; otherwise omit the row).
  6. `Backoffice` (icon gauge) → `/staf` (staff only)
  7. divider, `Keluar` (icon log-out, `--danger-ink`).
- No language toggle or theme toggle in the bar itself at any width (today they are in the bar at ≥821 px).

**Variant `public`** (blog, legal pages, 404 when signed out; the landing lead uses the same variant):
- Left: Wordmark. ≥1024: text links `Fitur` (`/#fitur`), `Harga` (`/#harga`), `Blog` (`/blog`), 44 px tall, 15 px/500, current section `aria-current` underlined 2 px `--accent-fill`.
- Right, signed out: `Masuk` (quiet button, ≥640 only) and `Mulai gratis` (primary, md). Signed in: `Buka pohon saya` (primary, md) instead of both. Auth state is read on the client (`NavAuth` keeps working that way); the server HTML renders the signed-out pair.
- <1024: a `Menu` icon button (icon menu, `aria-label="Buka menu"`, `aria-expanded`) at the far right, after `Mulai gratis`. It opens a sheet (§0.8) with: `Fitur`, `Harga`, `Blog`, `Tanya jawab` (`/#tanya`), divider, `Masuk` (signed out) / `Pohon saya` (signed in), divider, `Bahasa` SegmentedControl `Indonesia | English`, `Tampilan` (if dark mode is kept). Rows 52 px, 17 px text.

**Variant `focused`** (pay, checkout, 404/error when the user's state is unknown):
- Left: Wordmark (full, never mark-only). Right: `Bahasa` as a quiet text button showing the other language (`English` when the page is ID, `Indonesia` when EN), which switches language in place. For checkout when signed in: a quiet link `Tutup` (icon x) → `/trees/{treeId}/billing` instead of the language button.
- Not sticky. No nav links, no account menu (patungan payers have no account).

**Staff sidebar** (`app/staf/(shell)/layout.tsx`, light touch, §1.13):
- ≥1024: sidebar 240 px wide (today 232), full height, `--surface-inverse`-family dark green defined by DECISIONS.md. Top: `<Wordmark tone="inverse"/>` + tag `STAF`. Groups and items unchanged (Ringkasan, Pengguna, Pohon; UANG: Pembayaran, Pesanan cetak, Paket & langganan; KONTEN: Blog; SISTEM: Sistem & log). Bottom: `{nama} · superadmin|staf`, `← Ke aplikasi`, theme control.
- <1024: the sidebar is replaced by a 56 px top bar (inverse colours): Wordmark + `STAF` left, current page title centre-left, `Menu` icon button right. `Menu` opens a left sheet (85% width, max 320) containing the full sidebar, including `← Ke aplikasi` and the theme control (today both are unreachable on phones, `staff.css:250-259`).

Acceptance:
- `grep -rn "TopBar\b" frontend/app frontend/components` returns nothing after the migration (TopBar is deleted or re-exported from SiteHeader for one release, then deleted).
- At 360, 640, 1024 and 1440 px, the header's first and last interactive elements line up (±1 px) with the page content's left and right edges on `/trees`, a person page and billing.
- On every page in scope, language can be changed without scrolling: in the account menu (app), the menu sheet (public) or the header (focused).

### 0.2 Page widths and breakpoints [VOID → DECISIONS §5.6, §5.7, §11.8 (class names kept, mapped)]

Three page widths (CSS custom properties on `:root`, used through three classes):

| Class | Max content width | Used by |
|---|---|---|
| `.page-narrow` | 560 px | pay, checkout, 404/error, account (`/akun`) |
| `.page-content` | 960 px | billing, members, usulan, reunions, legal pages (prose column 680 inside), blog article (prose column 680 inside; head 800) |
| `.page-wide` | 1200 px | `/trees`, person page, print studio, blog index, staff pages |

- All three are centred, with horizontal padding **16 px** below 640, **24 px** from 640, **32 px** from 1024. Top padding 24 px phones, 32 px from 1024. Bottom padding 64 px (plus `env(safe-area-inset-bottom)` when a sticky action bar exists).
- Gaps between page sections: 24 px phones, 32 px from 1024. Inside cards: 16 px phones, 24 px from 640.
- Space scale (only these values): 4, 8, 12, 16, 24, 32, 48, 64.

Three breakpoints (min-width, mobile-first):

| Name | Min width | Meaning |
|---|---|---|
| `sm` | 640 px | large phone landscape / small tablet: two-column grids allowed, dialogs stop being sheets |
| `md` | 1024 px | laptop: sidebars, breadcrumbs, inline nav, sticky asides |
| `lg` | 1280 px | wide: 4-column card grids, 3-column plan comparison with Gratis column visible |

Mapping of today's 13 max-width breakpoints (`docs/redesign/audit/system.md` §5.8): 420/480/520/560 → below `sm`; 640/720/760/820/900/960/1000 → `sm`–`md`; 1024/1100 → `md`. JS: `PHONE_QUERY` (760) and `compact` (820) become one exported `lib/breakpoints.ts` with `SM = 640, MD = 1024, LG = 1280` and a `useBreakpoint()` hook built on `useMediaQuery`. The utility hiders `.hide-md/.hide-sm/.hide-phone` are replaced by `.below-sm-hidden`, `.below-md-hidden`, `.from-sm-hidden`, `.from-md-hidden` with no `!important`. The workspace lead must use the same three values (coordinate through DECISIONS.md).

Acceptance: `grep -E "@media[^{]*max-width: ?(420|480|520|560|720|760|820|900|960|1000|1100)px" frontend/app/*.css frontend/components -r` returns nothing for files touched by this spec.

### 0.3 Buttons [PARTLY VOID → DECISIONS §5.5, §3.8: sizes 36/44/52, `danger-primary`]

One component `frontend/components/ui/Button.tsx` (renders `<button>` or Next `<Link>`), replacing `button.sm`, `.btn.lg`, `.auth-submit`, `.pay-submit`, `.share-cover-go` sizes in the pages in scope.

Sizes (visual height; hit area never below 44):

| Size | Height | Text | Icon | Horizontal padding | Use |
|---|---|---|---|---|---|
| `sm` | 36 px, hit area extended to 44 by a transparent `::before` | 14 px/600 | 16 | 12 | dense rows on ≥1024 only (tables, card action rows) |
| `md` (default) | 44 px | 16 px/600 | 20 | 16 | everything else |
| `lg` | 52 px | 17 px/600 | 20 | 20 | the one primary action on focused pages (pay, checkout), phone sticky action bars, empty-state primary |

Kinds:

| Kind | Look | Rule |
|---|---|---|
| `primary` | filled `--accent-fill`, text `--on-accent` | **one per screen** (a dialog or sheet is its own screen; the page behind it does not count) |
| `secondary` | `--surface` fill, 1 px `--line-strong` border (3:1 against the surface), text `--accent-ink` | any number |
| `quiet` | no fill, no border, text `--accent-ink`, underline on hover | links that look like actions, tertiary actions |
| `danger` | secondary shape with `--danger-ink` text and border | destructive actions on pages |
| `danger-primary` | filled danger | only as the confirm button inside a ConfirmDialog |
| `icon` | 44×44 square, icon 20, `aria-label` required (type-enforced) | toolbar and row actions |

States: hover = fill/border colour shift (`--dur-state`, colour only); pressed = `transform: scale(0.98)` (`--dur-tap`); focus-visible = `--focus-ring`; disabled = `--surface-2` fill, `--ink-muted` text, `aria-disabled` and a reason in a tooltip or helper text when the reason isn't obvious; busy = the label stays, a 16 px spinner replaces the leading icon (or is added before the label), width is locked to the idle width, `aria-busy="true"`, clicks ignored. Never show "…" as a label (billing does today).

Order of buttons in a row: secondary/cancel first, primary last (`[Batal] [Simpan]`), on every page and dialog, at every width. Phones: when a row has 2 buttons in a sheet footer, each is `flex: 1`, size `lg`.

Acceptance: a Playwright check on each page in scope counts elements with the `primary` class that are visible and not inside an open dialog: ≤ 1. Every visible `button, a[role=button], [role=tab], [role=radio], input[type=checkbox] + label` has a bounding box (or hit area) ≥ 44×44 at 360 px width.

### 0.4 Selection controls [PARTLY VOID → DECISIONS §5.5, §9: checkbox 20, 2 px tabs, 2 px focus]

Four components, nothing else (they replace `.segmented`, `.seg-switch`, `.st-seg`, `.st-tabs`, `.bl-chip` selection, `.chip-btn`, `.chip-choice`, RSVP buttons):

| Component | When | Semantics | Selected look (never colour alone) |
|---|---|---|---|
| `SegmentedControl` | 2–4 mutually exclusive options that change a view or a value immediately (billing cycle, RSVP, language, Menunggu/Riwayat) | `role="radiogroup"` with `role="radio"` buttons, arrow keys move, `aria-label` = the question ("Cara bayar", "Jawaban Anda") | `--surface` thumb on a `--surface-2` track, text weight 600 vs 500, and a check icon (16) before the selected label when the options are answers (RSVP) |
| `Tabs` | switching between sections of one page (person page, members page) | WAI-ARIA tabs with panels, URL-synced (hash or `?tab=`) | 2 px underline `--accent-fill` + weight 600 + `--ink` vs `--ink-muted` |
| `ChipGroup` | filters (blog categories, staff filters, places) single- or multi-select | buttons with `aria-pressed` (not `role="tab"`, fixing `Filters` in staff) | filled `--accent-tint` + 1 px `--accent-fill` border + leading check icon (16) |
| `RadioCard` | choosing a thing with a description and/or a price (plans, paper sizes, invite roles, print products) | native `<input type="radio">` inside a `<label>` card | 2 px `--accent-fill` border + filled radio dot + "Dipilih" visually hidden text |

Plus the natives, restyled: `Checkbox` (20 px box, 44 px row), `Switch` (only for settings that save immediately, e.g. "Perubahan kontributor perlu persetujuan saya"; label left, switch right, state word "Aktif"/"Nonaktif" visible next to it), `Select` (native `<select>` only for ≤ 12 fixed options; chevron icon is an inline SVG using `currentColor`, fixing the light-only data-URI chevron), `PersonCombobox` (search-as-you-type over people, replacing every all-people `<select>`: `RelationshipCalculator.tsx:55-69`, `ShareLinksPanel.tsx:144-154`, invite "Untuk siapa"; each option shows name, years and a parent hint "anak Ahmad & Nadia" so same-name people differ).

Inputs: font-size **16 px** at every width (fixes iOS zoom, `globals.css:324-336`), height 48 px, label always visible above (never placeholder-as-label), helper text 14 px below, error text 14 px `--danger-ink` with an alert icon and `aria-describedby`.

### 0.5 Dates, numbers and names (one family) [PARTLY VOID → DECISIONS §4.7, §11.17: `lib/dates.ts` name, short forms, spacing, panel strings]

One module `frontend/lib/dates.ts` (pure, no `toLocale*` calls in render, so server and client match; this also fixes the print page hydration error, `print/page.tsx:52-56`). One component `frontend/components/ui/DateText.tsx` wraps it with `<time dateTime>`.

Month names are a fixed table, not Intl: ID `Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des` (short) and `Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember` (long); EN `Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec` / full names.

| Function | Input | ID output | EN output | Used for |
|---|---|---|---|---|
| `day(date, precision)` | person/event date + `exact/year/about/before/after` | `2 Nov 1965` · `1931` · `sekitar 1943` · `sebelum 1950` · `setelah 1950` | `2 Nov 1965` · `1931` · `about 1943` · `before 1950` · `after 1950` | facts, timeline, history values, gallery captions |
| `dayLong(date)` | exact date | `2 November 1965` | `2 November 1965` | blog bylines, legal "berlaku sejak" |
| `event(datetime)` | reunion start | `Sabtu, 12 April 2027 · 10.00` | `Saturday, 12 April 2027 · 10:00` | reunions |
| `lifespan(person)` | birth/death + precisions + living | deceased `1940–2015`; approximate years get `±`: `±1920–1998`; living `l. 1965`; death only `w. 2015`; nothing known → empty | `1940–2015`, `±1920–1998`, `b. 1965`, `d. 2015` | cards, chips, comboboxes, poster |
| `lifeLine(person)` | full | living: `Lahir 2 Nov 1965 · usia 61`; deceased: `12 Mar 1940 – 1 Jun 2015 · usia 75`; approximate: `sekitar 1920 – 1998` (no age) | same in EN (`aged 61`) | person hero |
| `relative(ts, now)` | timestamps | `baru saja` (<1 min) · `{n} menit lalu` · `{n} jam lalu` · `kemarin` · `{n} hari lalu` (<7) · then `day()` without year when same year (`2 Nov`), with year otherwise | `just now`, `{n} min ago`, `{n} h ago`, `yesterday`, `{n} days ago` | history, comments, proposals, dashboard "Diubah" |
| `stamp(ts)` | timestamps where exact time matters | `13 Des 2026, 13.29` | `13 Dec 2026, 13:29` | payments, orders, staff (staff appends ` WIB` and formats in Asia/Jakarta) |

Rules:
- The en dash in ranges has no spaces in compact form (`1940–2015`) and spaces in the long form (`12 Mar 1940 – 1 Jun 2015`).
- Age is shown only when both ends are exact or year-precision; never for `about/before/after`.
- Numbers: `Intl.NumberFormat("id-ID")` is allowed for numbers (no hydration risk with a fixed locale): `1.490.000`, money `Rp 1.490.000` (`lib/money.ts` stays), bytes `2,3 MB`.
- Names: everywhere a user is named (greeting, comments, history, proposals, invitations, claims, facts author), show `displayName(user)` = `first_name` (+ `last_name`) → else the name of their claimed person in this tree → else `username`. Never uppercase a name (the dashboard eyebrow does today).
- Replace: `ChangeLog` `toLocaleString()` (`person/[id]/page.tsx:62`), `Comments` `toLocaleDateString()`, print `toLocaleDateString(undefined, …)`, `MediaGallery` raw ISO `event_date` (`:113`), `LifeTimeline` birth/death `formatDate()` ignoring precision (`:119`). `formatDate`/`formatPersonDate` in `lib/people.ts` become thin re-exports of `dates.day` for one release.

Acceptance: `grep -rn "toLocaleDateString\|toLocaleString\|toLocaleTimeString" frontend/app frontend/components` returns nothing; unit tests in `frontend/lib/dates.test.ts` cover every row above including `sekitar 1943`, `±1920–1998`, `l. 1965`, `kemarin`, and a fixed `now`.

### 0.6 Register: "Anda", decided once

Decision: **"Anda" everywhere** (app, share, join, pay, emails, landing, blog). The audience runs from grandparents to grandchildren; elders read "kamu" from an app as overfamiliar, and the newest surfaces (collab, share, backend emails) already use "Anda". Warmth comes from sentences, names and the greeting, not the pronoun. Prefer imperative verbs with no pronoun ("Tambahkan orang tua", not "Tambahkan orang tuamu"). Capitalise "Anda" always.

Files to change (verified by `grep -nE "\b[Kk]amu\b|[a-z]{3,}mu\b"`; only these two files contain the "kamu" register; `i18n-collab.ts`, `i18n-share.ts`, components, staff and `backend/**` already use "Anda"):

`frontend/lib/i18n.tsx` (ID dictionary), every line below:

| Line | Key | New ID copy |
|---|---|---|
| 644 | `brand.gloss` | `kisah keluarga Anda` |
| 651 | `login.gloss` | `Jejak Silsilah · kisah keluarga Anda` |
| 653 | `login.heroAccent` | `Mulailah menuliskan kisah keluarga Anda.` |
| 661 | `login.f3x` | `Detail kerabat yang masih hidup tetap tersembunyi, kecuali Anda memilih membagikannya.` |
| 664 | `login.createAccount` | `Buat akun Anda` |
| 665 | `login.subLogin` | `Lanjutkan menyusun pohon keluarga Anda.` |
| 687 | `home.title` | `Pohon keluarga Anda` |
| 709 | `home.emptyText` (the "di atas" bug) | `Mulai dari diri Anda, lalu orang tua dan kakek-nenek. Kerabat bisa ikut mengisi nanti.` |
| 782 | `reunion.areYouComing` | `Anda datang?` |
| 800 | `printorder.sub` | `Dicetak dan dikirim oleh mitra percetakan kami, selalu dari versi terbaru pohon Anda.` |
| 806 | `printorder.note.book` | `Kami menyusun tata letak buku dari pohon Anda dan mengirim contohnya untuk Anda setujui sebelum dicetak.` |
| 818 | `printorder.thanks` | `Terima kasih atas pesanan Anda! Kami kabari lewat WhatsApp saat pesanan dikirim.` |
| 821 | `printorder.yourOrders` | `Pesanan cetak Anda` |
| 910 | `pay.yourName` | `Nama Anda` |
| 920 | `pay.privacy` | `Hanya nama dan jumlah patungan Anda yang terlihat oleh keluarga.` |
| 935 | `share.revokeBody` | `Siapa pun yang memakai tautan ini langsung kehilangan akses. Anda bisa membuat tautan baru kapan saja.` |
| 944 | `tree.addPersonSub` | `Cukup nama saja. Hubungannya bisa diatur kapan saja.` |
| 951 | `tree.placesSub` | `Tempat keluarga Anda lahir, tinggal, menikah, dan merantau.` |
| 953 | `tree.onboardTitle` | `Mari mulai pohon Anda` |
| 954 | `tree.onboardText` | `Cara termudah: mulai dari diri Anda sendiri, lalu tambahkan orang tua, dan lanjutkan dari sana.` |
| 955 | `tree.startSelf` | `Mulai dari diri saya` |
| 956 | `tree.step1` | `Tambahkan diri Anda` |
| 957 | `tree.step2` | `Pilih kartu Anda, lalu + Orang tua atau + Pasangan` |
| 960 | `tree.addFirstEmpty` | `Tambahkan orang pertama untuk mulai menyusun pohon ini.` |
| 990 | `person.privacyHidden` | `Beberapa detail disembunyikan karena orang ini masih hidup dan Anda melihat sebagai Pembaca.` |
| 1013 | `panel.privacyNote` | `Beberapa detail kerabat yang masih hidup disembunyikan untuk Pembaca.` |
| 1140 | `media.privacyHidden` | `Foto orang yang masih hidup hanya terlihat oleh Kontributor dan Pemilik.` |
| 1163 | `timeline.privacyHidden` | `Lini masa orang yang masih hidup hanya terlihat oleh Kontributor dan Pemilik.` |
| 1241 | `join.invited` | `Anda diundang` |
| 1242 | `join.invitedBy` | `{who} mengundang Anda` |
| 1243 | `join.invitedGeneric` | `Anda mendapat undangan` |
| 1261 | `pub.buildYours` | `Buat pohon keluarga Anda` |
| 1267 | `pub.startFree` | `— mulai pohon keluarga Anda, gratis.` |

`frontend/lib/landing-copy.ts`: about 29 "-mu"/"kamu" forms (e.g. line 350 `Untuk memulai pohonmu` → `Untuk memulai pohon Anda`). The landing lead owns the wording; the register rule binds them. Test: `frontend/lib/register.test.ts` fails if `/\b[Kk]amu\b|(keluarga|pohon|milik|jumlah|pesanan|akun|diri|orang tua)mu\b|mengundangmu/` matches any ID string in `i18n.tsx`, `i18n-collab.ts`, `i18n-share.ts`, `landing-copy.ts`.

Role words, decided with the register (in `i18n.tsx` and `i18n-collab.ts`): `role.viewer`, `members.viewer`, `codes.roleViewer` "Penonton" → **"Pembaca"** (EN stays "Viewer"); `role.editor` stays **"Kontributor"**; `role.owner` stays **"Pemilik"**. In sentences, the reviewer is "admin" (as in a WhatsApp group admin; existing copy "menunggu persetujuan admin" stays). Also replace "penonton" inside sentences: `tree.membersSub` → `Undang kerabat sebagai Kontributor atau Pembaca.`, `billing` sub → `Satu pembayaran untuk seluruh keluarga. Pembaca dan Kontributor tidak pernah membayar.`, `joinreq.approvedViewer` → `{name} bergabung sebagai Pembaca (paket ini belum termasuk Kontributor)`, `members.editorsLocked` → `Kerabat bergabung gratis sebagai Pembaca dan bisa menyarankan koreksi. Agar mereka ikut mengisi, tingkatkan paket pohon.`

Other literal fixes owned here: `panel.halfShort` "tiri" → computed `seayah`/`seibu` (§1.2), `panel.halfSiblings` "Saudara tiri" → `Saudara seayah/seibu` heading `Saudara satu orang tua`; greeting adds `Selamat sore` (§1.1); "galat" removed from errors (§1.12).

### 0.7 Empty, loading and error patterns [PARTLY VOID → DECISIONS §9 row 28: translateX highlight]

Three components in `frontend/components/ui/states/`, used by every page in scope; they replace `.empty-state`, `.bl-empty`, `.bo-empty`, `.st-empty`, the bare `<p className="muted">` empties, the raw `.error` boxes and swallowed errors.

**`EmptyState`** (`variant="section" | "page"`):
- Anatomy: icon 24 px in a 48 px `--accent-tint` rounded square (section) or a line illustration 160×120 (page; drawings per DECISIONS.md brand line style) · title 18 px/600 (section) or display 24 px (page) · one sentence why/what next, 16 px `--ink-muted`, max 2 lines · at most one action (secondary in a section; primary only if the page has no other primary).
- Never a dashed border (dashed means pending/placeholder in the tree).
- Copy is given per page in §1.

**`Skeleton`**: grey blocks shaped like the final layout (same heights and gaps), `--surface-2`, shimmer allowed (a loop is permitted for skeletons): a `transform: translateX` highlight, 1.4 s, linear. Shown only if loading takes > 300 ms (a timer in state, not a CSS delay, so reduced motion doesn't flash). Visually hidden live text `Memuat…`.

**`ErrorState`** (`variant="section" | "page"`): alert-triangle icon + title + human message from `humanizeError` + actions `[Coba lagi]` (secondary, re-runs the load) and, for page variant, `[Ke Pohon saya]` or a contextual back link. Sections fail alone: a failed gallery never blanks the person page.

**`humanizeError(err, t)`** in `frontend/lib/errors.ts`, used by every `catch` in scope. `lib/api.ts` `request()` keeps throwing `ApiError` but with `status`, `code` and `fields` parsed; it never stringifies JSON into a message (`api.ts:123-128`). Mapping (ID / EN):

| Condition | Message ID | EN | Extra behaviour |
|---|---|---|---|
| network failure / `navigator.onLine === false` | `Tidak ada koneksi internet. Periksa sinyal atau Wi-Fi, lalu coba lagi.` | `No internet connection. Check your signal or Wi-Fi and try again.` | |
| 400 with field errors | under each field: the field message mapped from DRF codes (`required` → `Wajib diisi.`, `invalid` → `Format tidak sesuai.`, `max_length` → `Terlalu panjang (maks. {n} karakter).`, `unique` → `Sudah dipakai.`); form-level: `Periksa kembali isian yang ditandai.` | `Check the highlighted fields.` | field errors attach via `aria-describedby` |
| 401 | (no message) | | redirect to `/login?next={current path}`; after login a toast `Sesi Anda berakhir. Silakan lanjutkan.` |
| 402 `plan_limit` / `generations` | `Batas paket {plan} tercapai.` | `Your {plan} plan limit is reached.` | opens `UpgradeSheet` (non-owners: see §1.5) |
| 403 `approval_required` | `Perubahan Anda perlu disetujui admin. Kirim sebagai usulan?` | | offers the proposal path |
| 403 other | `Anda tidak punya akses untuk ini.` | `You don't have access to this.` | |
| 404 | `Data ini tidak ditemukan. Mungkin sudah dihapus atau diarsipkan.` | `This wasn't found. It may have been removed or archived.` | |
| 409 | `Data ini baru saja diubah orang lain. Muat ulang untuk melihat versi terbaru.` | | |
| 413 | `Berkas terlalu besar (maks. {n} MB).` | | |
| 429 | `Terlalu banyak percobaan. Coba lagi dalam beberapa menit.` | | |
| 5xx / unknown | `Maaf, ada gangguan di server kami. Coba lagi sebentar lagi.` | `Sorry, something went wrong on our side. Try again shortly.` | reported via `lib/report-error.ts` |

Backend support (same PR): DRF message text is never shown, so `LANGUAGE_CODE` stays; the frontend maps status codes and DRF error codes. Error payloads that the UI branches on must carry a `code` (`plan_limit`, `generations`, `approval_required` already do).

Acceptance: `grep -rn "JSON.stringify(data)" frontend/lib/api.ts` is gone; on `/login` a wrong password shows no braces; every `.catch(() => {})` in scope (`reunions/page.tsx:37`, print `Promise.all` at `:39-47`) is replaced by `ErrorState`.

### 0.8 Toasts, dialogs and sheets [PARTLY VOID → DECISIONS §9 rows 12-13: durations, dialog scale, sheets below 640]

**Toast** (`components/ui/Feedback.tsx` keeps the API, restyled):
- Position: bottom centre, 16 px above the safe area (and above a sticky action bar if present), max width 480 px, full width minus 32 px on phones.
- Look: `--surface-inverse` with `--on-inverse` text, radius `--radius-control`, leading icon per tone (check-circle success, alert-triangle error, info info); the tone is also in the icon shape, never colour alone. Error icon colour must reach 3:1 on the toast surface in both themes (fixes the 2.10:1 dark error icon).
- One at a time; a new toast replaces the current one. Duration 5 s; 8 s when it carries an action (`Urungkan`, `Lihat`); errors stay until closed or replaced. Close button 44×44 `aria-label="Tutup pemberitahuan"`. Hover/focus pauses the timer.
- `role="status"` (success/info), `role="alert"` (error).
- Motion: enter `translateY(8px)`→0 + opacity, `--dur-state`, `--ease-enter`; exit opacity only, `--dur-exit`, `--ease-exit`.
- Toasts confirm; they never carry the only copy of an error that belongs to a form field.

**Dialog vs sheet** (one component `components/ui/Dialog.tsx` built on native `<dialog>` + `showModal()`, replacing `components/Modal.tsx`; `components/ui/BottomSheet.tsx` stays for the workspace's non-modal person sheet):
- Below 640 px every dialog renders as a **bottom sheet**: full width, top radius `--radius-sheet`, a 4×36 px grab bar (decorative), max height 92dvh, body scrolls, footer sticky with the buttons (`[Batal] [Primary]`, each `flex:1`, size `lg`), padding-bottom `env(safe-area-inset-bottom)`.
- From 640 px: centred dialog, widths `sm` 440 (confirms), `md` 560 (default forms), `lg` 720 (comparison, print order). Top offset 10vh, max height 80vh.
- Content longer than about two phone screens is a page, not a dialog: members and Usulan become routes (§1.3, §1.4).
- Header: title 20 px/600 (`--font-ui`) + optional one-line subtitle; close icon button 44×44 `aria-label="Tutup"` (fixes English "Close", `Modal.tsx:64`).
- Escape and scrim tap close (except while busy); focus returns to the opener.
- `ConfirmDialog` replaces every `window.confirm` / `window.prompt` (staff blog `[id]/page.tsx:171`, `ShareLinksPanel.tsx:75`).
- Motion: sheet `translateY(100%)`→0, dialog `translateY(8px) scale(0.98)`→none + opacity; enter `--dur-move` `--ease-enter`; exit `--dur-exit` `--ease-exit`; scrim opacity 0→0.4 over `--dur-move`. Implemented with `@starting-style` + `transition-behavior: allow-discrete` on `[open]`.

**Reduced motion**: one global rule (owned by DECISIONS.md) sets durations to 0; every pattern above must look final at first paint with it on.

### 0.9 Language default (affects every page here)

- Default locale **id** on every route (today `"en"`, `lib/i18n.tsx:1292-1302`, `proxy.ts:8`). English only when the user picks it (`/en` landing or the Bahasa control) or the `silsilah_locale` cookie says `en`.
- The choice is written to a cookie `silsilah_locale` (1 year, `SameSite=Lax`) and localStorage; `proxy.ts` reads the cookie so SSR `<html lang>` and the first paint match.
- `/pay/[token]` and `/checkout/[orderId]` get server `generateMetadata` in Indonesian (§1.6, §1.7).

### 0.10 Page header (title block) [PARTLY VOID → DECISIONS §11.19: uppercase 12/13 px overline]

One component `PageHeader` for every non-immersive page in scope: optional overline (13 px phones / 12 px from 640, 600, letter-spacing 0.08em, uppercase, `--brass-ink` for brand moments or `--ink-muted` for structure: the single "Overline" style replacing the ~10 micro-label variants), title `h1` in `--font-display` **28 px phones / 36 px from 1024**, weight per DECISIONS.md, one-line-preferred subtitle 16 px `--ink-muted` (max 2 lines, max-width 60ch), actions slot (right-aligned from 640 and top-aligned with the title's first line; below 640 they wrap under the subtitle).

Acceptance: every page in scope has exactly one `h1`, produced by `PageHeader` (person page: the person's name in the hero is the `h1`).

### 0.11 Motion summary for these pages [PARTLY VOID → DECISIONS §7, §11.11: meter fill animation, `--dur-tap`]

Only `transform`, `opacity` and colour animate. Allowed moments (all using the tokens):

| Moment | Motion | Tokens |
|---|---|---|
| Card/row hover | border and text colour | `--dur-state`, `--ease-standard` |
| Press | `scale(0.98)` | `--dur-tap` |
| Dialog/sheet/menu in/out | §0.8 | `--dur-move` / `--dur-exit` |
| Tab change | indicator `translateX` + panel content opacity 0→1 (no slide) | `--dur-state` |
| Newly created item (tree card, comment, timeline row) | once: `translateY(8px)`→0 + opacity | `--dur-state`, `--ease-enter` |
| Meter fill | once per value change on this device (`useSeenValue`): inner fill `translateX(-100%+v)` inside a clipped track | `--dur-reveal`, `--ease-enter` |
| Disclosure | height snaps; content opacity 0→1 | `--dur-state` |
| Toast | §0.8 | |

Never: count-ups, loops (except skeleton shimmer and a true in-progress spinner), route transitions, shared-element transitions, lift-on-hover with shadow animation, parallax, animating scarcity (Warisan counter), celebration effects (patungan "Target tercapai" is static).

---
## 1. Pages

Each page: purpose · layout (desktop ≥1024 and phone 360–639; tablet follows phone below 640 and desktop's structure from 640 unless stated) · copy · states · motion · fixes mapped to audit findings with files · acceptance.

### 1.1 Pohon saya: `/trees` (`frontend/app/trees/page.tsx`) — P1 (copy bugs P0) [PARTLY VOID → DECISIONS §11.20: brass chip and "You" line]

**Purpose.** A member's home: get back into a tree in one tap, see what needs them (proposals, join requests, family occasions), start a tree, enter an invite code. Returning members are the main audience; first-timers get the empty state.

**Desktop (`.page-wide`, header `app`):**
```
┌ SiteHeader(app) ─────────────────────────────────────────────────────────────┐
│ [mark] Jejak Silsilah                                         (R) Rina  v    │
└──────────────────────────────────────────────────────────────────────────────┘
  Selamat sore, Rina                                       
  Pohon keluarga Anda (h1)                                  [+ Buat pohon baru] (secondary)
  Setiap pohon adalah ruang privat untuk satu keluarga.

  ┌ Perlu perhatian (only if any) ───────────────────────────────────────────┐
  │ ⧗ 2 usulan menunggu persetujuan Anda · Keluarga Rahman        [Tinjau]   │
  │ ⊕ 1 orang ingin bergabung · Keluarga Rahman                   [Tinjau]   │
  │ ⧗ Permintaan Anda bergabung ke Bani Darmo menunggu admin  [Ingatkan via WhatsApp] │
  └──────────────────────────────────────────────────────────────────────────┘

  ┌ card ──────────────┐ ┌ card ──────────────┐ ┌ card ──────────────┐ (≥1280: 4 per row;
  │ Keluarga Rahman    │ │ Bani Darmo         │ │ Trah Wiryo         │  1024–1279: 3; 640–1023: 2)
  │ (2 lines reserved) │ │                    │ │                    │
  │ 12 orang · 3 gen.  │ │ 595 orang · 8 gen. │ │ ...                │
  │ [Keluarga] Pemilik │ │ [Paguyuban] Kontri.│ │ [Gratis] Pembaca   │
  │ Anda: Rina         │ │ Belum memilih diri │ │                    │
  │ ⧗ 2 usulan  ⊕ 1    │ │                    │ │                    │
  │ Diubah 2 hari lalu ⋯│ │ Diubah kemarin   ⋯ │ │ ...              ⋯ │
  └────────────────────┘ └────────────────────┘ └────────────────────┘

  Minggu ini di keluarga (h2, only if any occasions within 7 days)
  ┌──────────────────────────────────────────────────────────────────────────┐
  │ (cake) Ulang tahun · Besok      Dewi Rahman genap 58 tahun   [Kirim ucapan] │
  │ (heart) Hari jadi · 3 hari lagi  Ahmad Rahman, 25 tahun       [Kirim ucapan] │
  │ (flower) Mengenang · Hari ini   11 tahun wafatnya H. Bapak Rahman   [Lihat] │
  └──────────────────────────────────────────────────────────────────────────┘

  ┌ Punya kode undangan? ────────────────────────────┐   (max 560, left-aligned)
  │ Ketik kode dari kerabat, mis. RAHMAN-7K4PQ9.      │
  │ [ KODE UNDANGAN              ] [Gabung]           │
  └───────────────────────────────────────────────────┘
```

**Phone:** same order, one column: greeting + h1 + subtitle; `[+ Buat pohon baru]` (secondary, full width) under the subtitle; "Perlu perhatian" list; cards full width (no fixed min-height; content-sized); "Minggu ini di keluarga"; code entry. The code entry moves **above** the cards when the user has 0 or 1 tree (invited relatives arrive with a code; today it sits at the very bottom, 2969 px down).

**Card anatomy (`components/trees/TreeCard.tsx`, new file extracted from `page.tsx:118-172`):**
- Whole card is one `<Link>` to `/trees/{id}`; the ⋯ menu button (44×44, `aria-label="Pilihan untuk {nama pohon}"`) is a sibling positioned over the card's bottom-right corner, not nested inside the link.
- Title: `--font-display` 22 px, 2-line clamp, **2 lines of height reserved** so meta rows align across a row (fixes ragged rows, capture-app §3.1).
- Meta line: `{people_count} orang · {generation_count} generasi`.
- Plan chip + role, one row: plan chip for every plan including `Gratis` (neutral `--surface-2` chip), `Keluarga`/`Warisan` (`--accent-tint`), `Paguyuban …` (`--brass` tint); then role word `Pemilik` / `Kontributor` / `Pembaca` in `--ink-muted` 14 px (not gold; gold is reserved for "you" moments).
- "You" line (brass, 14 px): `Anda: {nama orang}` when `my_person` is set; `Belum memilih diri Anda di pohon ini` (quiet, `--ink-muted`) otherwise. Shown for every role, owners included; it nudges the claim.
- Attention row (only if non-zero, reviewers only): `⧗ {pending_count} usulan` (icon clock, `--pending-ink`), `⊕ {join_request_count} ingin bergabung` (icon user-plus). Icon + number + word, never a coloured dot alone.
- Footer: `Diubah {relative(last_activity_at)}` in `--ink-muted` 14 px.
- Removed: the faces stack (random initials, clipped at -8 px overlap; capture-app §3.1) and the bare member-count icon.
- ⋯ menu: `Buka pohon` · `Bagikan` (→ `/trees/{id}?panel=bagikan`, the workspace lead opens its share panel from this param) · `Undang kerabat` (→ `/trees/{id}/anggota?tab=undangan`) · `Paket & pembayaran` (owner) · `Cetak poster` (→ `/trees/{id}/print`).
- Order: the tree opened most recently on this device first (`localStorage["jejak:lastTrees"]`, an id list written by the workspace on open), then by `last_activity_at` desc.
- Backend: add `last_activity_at` to the tree list serializer (`backend/trees/serializers.py`): `Max` of the tree's `ChangeRequest.created_at` and `Tree.created_at`, as an annotation in the list queryset (one query, no N+1).

**"Perlu perhatian"** (`components/trees/NeedsYou.tsx`): built from the tree list (`pending_count`, `join_request_count`, `my_can_review`) and `MyJoinRequests` (restyled, same data). Max 5 rows, then `Lihat {n} lainnya`. Rows are 56 px, icon + sentence + one secondary `sm`/`md` button:
- `{n} usulan menunggu persetujuan Anda · {pohon}` → `[Tinjau]` → `/trees/{id}/usulan`
- `1 usulan menunggu persetujuan Anda · {pohon}` (singular)
- `{n} orang ingin bergabung · {pohon}` → `[Tinjau]` → `/trees/{id}/anggota`
- `Permintaan Anda bergabung ke {pohon} menunggu admin · dikirim {relative}` → `[Ingatkan via WhatsApp]` (existing WA reminder)
- `Usulan Anda di {pohon} menunggu admin` (for proposers) → `[Lihat]` → `/trees/{id}/usulan`

**"Minggu ini di keluarga"** (`components/trees/WeekInFamily.tsx`): calls `api.onThisDay(treeId)` for at most the first 3 trees in the order above, merges, keeps `days_until <= 7`, sorts by `days_until`, max 5 rows, then `Lihat semua` → the tree's occasions menu. Rows: icon (cake for birthday, heart for anniversary, flower for memorial; DECISIONS.md may swap icons) + kind + when (`Hari ini`, `Besok`, `{n} hari lagi`) + sentence:
- birthday: `{nama} genap {turning} tahun` (living only; the API already filters)
- anniversary: `Hari jadi pernikahan {nama}, {years} tahun`
- memorial: `{years_ago} tahun wafatnya {nama}` → button `[Lihat]` → person page `#ringkasan` (Peringatan card)
- birthday/anniversary button `[Kirim ucapan]` opens `https://wa.me/?text=` with `Selamat ulang tahun, {nama}! Semoga sehat dan bahagia selalu.` / `Selamat hari jadi pernikahan ke-{years}, {nama}!` (the user picks the chat, usually the family group; no phone number needed). Row shows the tree name as a second line when more than one tree contributes.
- Hidden entirely when empty (no empty state for this optional strip).

**Greeting** (`page.tsx:34-36`): sentence case, not uppercase, `--ink-muted` 16 px above the h1: `Selamat pagi` 04:00–10:59, `Selamat siang` 11:00–14:59, `Selamat sore` 15:00–18:29, `Selamat malam` 18:30–03:59 (device time) + `, {displayName}`. Computed after mount (avoid hydration mismatch): render `Selamat datang, {nama}` on the server and swap on the client without animation. If there's no first name: `Selamat sore` with no name (never the username in uppercase).

**Empty state (no trees)** — replaces "Belum ada pohon … di atas" (copy bug, `page.tsx:48,70-76`):
```
        [line illustration: three linked nodes]
        Mulai pohon keluarga pertama Anda           (display 28)
        Mulai dari diri Anda, lalu orang tua dan kakek-nenek.
        Kerabat bisa ikut mengisi nanti.
        [ Buat pohon keluarga ]  (primary, lg)
        1  Beri nama pohon
        2  Isi tiga generasi: Anda, orang tua, kakek-nenek
        3  Undang kerabat lewat WhatsApp
        ───────── atau ─────────
        Punya kode undangan dari kerabat?
        [ KODE UNDANGAN ] [Gabung]
```

**Create tree** (dialog `md` / sheet on phones; replaces "Tanam pohon baru"):
- Title `Buat pohon baru`; subtitle `Nama bisa diganti kapan saja.`
- Field label `Nama pohon`; helper chips above the input (ChipGroup single, not selected by default): `Keluarga` · `Bani` · `Trah` · `Marga`. Tapping a chip replaces the first word of the input if it is one of the four, else prefixes `{chip} ` and puts the caret at the end. Placeholder `mis. Keluarga Rahman`. Helper `Biasanya nama keluarga besar atau nama leluhur.`
- Second field `Mulai dari` (RadioCard, 2 options, default first): `Diri saya` — `Disarankan. Anda, lalu orang tua dan kakek-nenek.` · `Leluhur tertua yang saya ketahui` — `Untuk menyusun keturunan dari satu leluhur, mis. Bani atau Trah.`
- Buttons `[Batal] [Buat pohon]`. Enter submits. Busy: spinner in the button.
- Validation: empty → under the field `Isi nama pohon dulu.`; > 200 chars → `Terlalu panjang (maks. 200 karakter).`
- Server-side normalisation (`backend/trees/serializers.py` create): strip whitespace, collapse internal spaces. The share title fix ("Pohon Keluarga Keluarga …", pages §0.3) belongs to the share lead; this dialog only avoids new doubles by suggesting the prefixes.
- Success: navigate to `/trees/{id}?mulai=saya` or `?mulai=leluhur`; the workspace lead's guided start reads `mulai`. No toast (the page change is the feedback). Back on `/trees` later, the new card plays the once-only entry motion.

**Onboarding contract with the workspace lead:** `?mulai=saya` opens the guided start at "Siapa nama Anda?" and, on finish, the created "me" person is claimed for the creator (today "Ini saya" is still offered afterwards, capture-app §3.22); `?mulai=leluhur` opens it at "Siapa leluhur tertua yang Anda ketahui?". The dashboard does nothing else for onboarding.

**States:** loading = 3 skeleton cards in the grid (desktop) / 2 (phone) + skeleton greeting lines; error = `ErrorState` page variant `Daftar pohon gagal dimuat.` + `[Coba lagi]`; one `api.me()` call shared through a `useMe()` context (fixes duplicate calls in TopBar and page).

**Motion:** card hover = border `--line` → `--line-strong` and title → `--accent-ink` (`--dur-state`); press `scale(0.98)`; new card once (`--dur-state`, `--ease-enter`). No lift (colour-only hover stays the rule).

**Fixes → audit:** "di atas" copy bug (pages §2.4) · uppercase username greeting · "Selamat siang" until 18:00 · hidden `pending_count`/`join_request_count` (capture-app §3.1) · faces clipped and meaningless · duplicate `api.me()` · "Penonton" · "Tanam pohon baru" → "Buat pohon baru" · no naming helper · code entry at the bottom on phones · no occasions on the page members open most.

**Acceptance:**
- At 1440×900 with the 10 seeded trees, every card in a row has its meta line at the same y (±1 px).
- A tree with `pending_count=2` shows `2 usulan` with an icon on its card and a row in "Perlu perhatian".
- With 0 trees, the page contains no "di atas" and the code entry is visible within the first 900 px on a 360×800 viewport.
- `Selamat sore` shows at 16:00 device time; no uppercase username anywhere.

---

### 1.2 Person page: `/trees/[treeId]/person/[id]` — P1 (high) [PARTLY VOID → DECISIONS §11.20: brass relation chip, edge, tile]

File: `frontend/app/trees/[treeId]/person/[id]/page.tsx` (681 lines) is split into `components/person-page/` (`PersonHero.tsx`, `FactsList.tsx`, `FamilyTab.tsx`, `MemoriesTab.tsx`, `HistoryFeed.tsx`), with the page as the data shell.

**Purpose.** One person's full story for members: who they are, how they fit in the family (every structure: remarriage, polygamy, divorce, adoption, raised children, step and half relations, twins), what happened in their life, the family's memories of them, and what changed. Owners/trusted editors edit; editors in approval mode propose; viewers suggest; a claimant edits their own record.

**Sections (5 tabs, down from 7):**

| Tab (hash) | Label | Contains | Old hashes that redirect here |
|---|---|---|---|
| `#ringkasan` | Ringkasan | Catatan, Kontak, Makam, Peringatan, Sumber & versi lain, Keluarga summary | `#overview` |
| `#keluarga` | Keluarga `{n}` | Hubungan dengan Anda, the structured family (below), calculator | `#family` |
| `#lini-masa` | Lini masa | timeline with auto events | `#timeline` |
| `#kenangan` | Kenangan | Foto, Warisan keluarga, Kisah dari keluarga (comments) — three sub-sections with their own h2 and anchors `#foto`, `#warisan`, `#kisah` | `#photos`, `#heritage`, `#stories` |
| `#riwayat` | Riwayat | one human-readable feed of proposals and changes | `#history` |

Tabs are the `Tabs` component (§0.4). Below 640 the tab list scrolls horizontally; the active tab is scrolled into view on load; an 24 px edge fade (`mask-image`, functional overflow cue, not decoration) shows on the side that has more tabs. Sticky under the header (top 56).

**Desktop (`.page-wide`):** two columns `320px minmax(0,1fr)`, gap 32.
```
┌ SiteHeader(app): [mark] Jejak Silsilah  Pohon saya / Keluarga Rahman / H. Bapak Rahman   (R) Rina v ┐
  ┌ aside (sticky top 80) ┐   Ringkasan | Keluarga 7 | Lini masa | Kenangan | Riwayat
  │ [photo 4:5, 272 wide]  │   ─────────────────────────────────────────────────────
  │ (camera 44 btn)        │   ┌ Hubungan dengan Anda (brass edge) ────────────────┐
  │ H. Bapak Rahman (h1)   │   │ H. Bapak Rahman adalah kakek Anda.                 │
  │ "Mbah Kakung"          │   │ Anda → Ahmad Rahman (ayah) → H. Bapak Rahman       │
  │ 12 Mar 1940 – 1 Jun 2015 · usia 75                                             │
  │ [Kakek Anda] (brass chip)                                                       │
  │ ── facts (dl) ──        │   └───────────────────────────────────────────────────┘
  │ Lahir   12 Mar 1940 ·Pasti                                                      │
  │ Wafat   1 Jun 2015     │   ... tab content ...
  │ Tempat lahir Klaten    │
  │ ...                     │
  │ [✎ Ubah detail] primary │
  │ [Lihat di pohon] [⋯]   │
  └─────────────────────────┘
```

**Phone:**
```
┌ ‹ Keluarga Rahman                     (R) v ┐
│ ┌──────┐ H. Bapak Rahman (h1, display 26)    │
│ │photo │ "Mbah Kakung"                        │
│ │88×110│ 1940–2015 · usia 75                  │
│ └──────┘ [Kakek Anda]                         │
│ [Klaten] [Kampung asal Klaten] [Telah wafat]  │  ← up to 3 fact chips
│ [ Ubah detail (primary, full) ]               │
│ [Lihat di pohon] [Semua detail (9)] [⋯]        │
├──────────────────────────────────────────────┤
│ Ringkasan  Keluarga 7  Lini masa  Kenan… ▸    │  sticky tabs
│ ...                                           │
```
- "Semua detail ({n})" is a disclosure that reveals the full facts `dl` in place (height snaps, content fades, `--dur-state`). This puts the tabs within the first screen (today the 10+ row facts list pushes them below, pages §2.5).
- Fact chips (max 3, in this priority): `Lahir di {tempat}` / `Kampung asal {tempat}` / `Domisili {tempat}` / `Marga {marga}` / `Anak ke-{n}` / `Telah wafat` (for the deceased when no death date).

**Hero rules (both sizes):**
- Name `h1` = `fullName()` with titles. Nickname below in quotes, `--ink-muted`, italic only if DECISIONS.md's display face has a real italic.
- Life line = `dates.lifeLine()` (§0.5).
- Photo: 4:5, `object-fit: cover`, `object-position` from a stored focal point if present (P2); no photo → initials on `--surface-2` (no gender-tinted gradient; gender is not shown with colour alone). Camera button 44×44 `aria-label="Ganti foto"`.
- Relation-to-me chip (`--brass-ink` text on brass tint, icon path): `{label} Anda` from `GET /api/trees/{id}/people/{pid}/relationship-to/{my_person}/` (exists, `api.ts:343`). Shown only when the viewer has `my_person`. When the viewer *is* this person: chip `Ini Anda`. When no claim: quiet link `Ini saya?` that opens the claim flow (`ClaimStrip` stays the mechanism; its dashed box style goes; it becomes a one-line row).
- Primary action by write mode (`tree.my_write_mode`, claim):
  - owner/trusted/direct: `Ubah detail` (primary)
  - propose (editor in approval mode): `Usulkan perubahan` (primary); helper under the buttons: `Perubahan dikirim ke admin untuk disetujui.`
  - viewer: `Sarankan koreksi` (primary)
  - claimant on own record: `Ubah data saya` (primary)
- Secondary: `Lihat di pohon` (secondary, tree icon + label at all widths; the icon-only variant goes) → `/trees/{id}?p={personId}` (the workspace lead selects and centres `p`; fixes lost selection, pages §1.7). ⋯ menu: `Kalkulator hubungan` (jumps to `#keluarga` and focuses the combobox) · `Riwayat perubahan` (`#riwayat`) · `Arsipkan orang` (danger, editors).
- Pending proposals for this person: a pending-tone notice under the hero `⧗ 1 usulan perubahan untuk orang ini menunggu admin` + `[Lihat]` → `#riwayat`.

**Ringkasan tab:** cards in one column (max 680 wide inside the column), in this order; each card hides when empty and the viewer can't add, otherwise shows its section empty state:
1. `Catatan` — empty: `Belum ada catatan.` + `[Tambah catatan]` (secondary sm) for writers.
2. `Kontak` (claimant-controlled visibility, unchanged behaviour) — `[Kirim pesan WhatsApp]` secondary.
3. `Makam` — place, block/plot, `[Arahkan ke makam]` (opens maps). Keep.
4. `Peringatan` — keep the 7/40/100/1000 hari tiles and Haul with Hijri date; **past tiles** keep full-contrast text and get a check icon + "sudah lewat" visually (today opacity .6 → 2.29:1 fails); the next upcoming tile gets a brass 2 px border + `Berikutnya` overline.
5. `Sumber & versi lain` (`FactsPanel`) — keep; author shows `displayName`; alternative values for date fields use the date-with-precision control, not free text.
6. `Keluarga` summary — parents, spouses, children as chips with photos (initials only when no photo) + `[Lihat semua]` → `#keluarga`.

**Keluarga tab (the structure view; `components/person-page/FamilyTab.tsx`).** Data: the derived family endpoint `GET /api/trees/{id}/people/{pid}/family/` defined in `docs/redesign/audit/model.md` §3.3 D1 (with D3 sibling classes, D4 marriage order/status, S2 `nonbio_kind`). It is built by the model/editor lead's backend phase; this tab must not ship before it (no frontend graph walk, per CLAUDE.md "Person detail panel calls the derived endpoints"). Until then the current `RelativeLinks` stays.

Layout (desktop and phone are the same single column; groups are `<section>` with an h3 overline):
```
┌ Hubungan dengan Anda ─────────────────────────────────────────────┐  (only with my_person)
│ H. Bapak Rahman adalah kakek Anda.                                 │
│ Anda → Ahmad Rahman (ayah Anda) → H. Bapak Rahman (ayah dari ayah Anda) │
│ Biasa dipanggil: Mbah Kakung · Jawa                                │
└───────────────────────────────────────────────────────────────────┘
ORANG TUA
 [photo] Karto Wiryo         1910–1975                 Ayah
 [photo] Sumirah             ±1915–1990                Ibu
 [photo] Ngadiyem            1920–2001                 Ibu tiri · istri ke-2 Karto Wiryo
 [photo] Pak Darmo           1912–1980                 Ayah angkat           (tag: angkat)

PASANGAN · urutan pernikahan                     (ordinal shown only when 2+)
 ┌ 1 ─ Istri ke-1 ───────────────────────────────────────────────────┐
 │ [photo] Ibu Siti   ±1943–2010                                      │
 │ Menikah sekitar 1962 · Hingga Ibu Siti wafat, 2010                 │
 │ Anak dari pernikahan ini (3)                                        │
 │   Ahmad Rahman 1965 · Dewi Rahman 1968 · Fajar 1975 (angkat)        │
 └───────────────────────────────────────────────────────────────────┘
 ┌ 2 ─ Istri ke-2 ───────────────────────────────────────────────────┐
 │ [photo] Ngatini    l. 1950                                         │
 │ Menikah 2012 · Masih menikah                                        │
 │ Anak dari pernikahan ini: belum ada                                 │
 └───────────────────────────────────────────────────────────────────┘
 Anak dengan pasangan yang belum tercatat (1)
   Sari 1980                                     [Tambahkan ibu/ayahnya]

ANAK TIRI  (children of a spouse who are not this person's children)
   Rudi 1985 · anak Ngatini

SAUDARA                                   (sorted elder → younger)
 Kakak   Sri Wahyuni 1936 · kandung
 Adik    Bambang 1944 · seayah  (ibu: Ngadiyem)
 Adik    Tono 1944 · seayah · kembar dengan Bambang
 Saudara tiri   Joko 1946 · anak Ngadiyem dari pernikahan lain
 Saudara angkat Wati 1950 · angkat

KAKEK-NENEK            dari ayah: ... · dari ibu: ...
CUCU (n)               chips
KELUARGA KARENA PERNIKAHAN  (disclosure, closed by default)
 Mertua · Menantu · Ipar · Besan · Biras    (each a row of chips)
```
Rules:
- **Parent rows:** label from `kind` + gender: `Ayah`/`Ibu`/`Orang tua` (bio, no tag) · `Ayah angkat`/`Ibu angkat` (`adopted`, tag `angkat`) · `Ayah asuh`/`Ibu asuh` (`raised`, tag `diasuh`) · `Ayah tiri`/`Ibu tiri` (step, with second line `{suami|istri} ke-{n} {nama orang tua}` when that parent has 2+ spouses, else `{suami|istri} {nama}`). Unknown second parent for a child with one parent: a quiet row `Ayah belum diisi` / `Ibu belum diisi` / `Orang tua lain belum diisi` with `[Tambahkan]` (writers) — dashed outline per the tree's placeholder convention.
- **Spouses** ordered by D4 `order`; label `Istri ke-{n}` (this person male, spouse female), `Suami ke-{n}` (female/male), `Pasangan ke-{n}` (otherwise); the ordinal row appears only when the person has 2+ spouses (a single spouse is just `Istri`/`Suami`/`Pasangan`). Status line from D4 `status` with S1 precision: ongoing `Menikah {day(start)} · Masih menikah` (if spouse living) · divorced `Menikah {start} · Cerai {end}` · widowed `Menikah {start} · Hingga {nama} wafat{, end year}`. Unknown dates: `Tanggal menikah belum diisi`. No judgement words for concurrent marriages (no "poligami" label); order and dates tell the story.
- **Children grouped by the other parent** (`children[].other_parent`): inside each spouse card; then `Anak dengan pasangan yang belum tercatat ({n})` for children whose other parent is unknown or not a spouse (unmarried parents show the other parent's name: `Anak dengan {nama} ({n})`). Child rows: photo/initials, name, `lifespan`, tags `angkat` / `diasuh` / `kembar` / `wafat saat bayi` (D6). Children inside a group sorted by birth order, then birth date.
- **Step-children** group appears only if any.
- **Siblings** from D3: rows labelled `Kakak` / `Adik` from `elder` (else `Saudara`), plus `sulung`/`bungsu` as tags on the eldest/youngest of the full set; class tags: `kandung` (only shown when the list mixes classes), `seayah` / `seibu` (half, from the shared parent's gender; replaces "tiri", pages §1.2, model B7), `saudara tiri` (step), `angkat`, `diasuh`, `kembar` (`kembar tiga` for 3). Half rows add the other parent in a second line `ibu: {nama}` / `ayah: {nama}`.
- **Grandparents** split by side (`dari ayah` / `dari ibu`), with regional terms when `tree.kinship_style` resolves (e.g. `Mbah Kakung · Jawa`).
- **In-laws** behind a disclosure `Keluarga karena pernikahan ({n})`, each group a chip row: `Mertua`, `Menantu`, `Ipar`, `Besan`, `Biras`.
- Tags are text chips (14 px, `--surface-2`, 1 px `--line`), never colour alone. A person may carry two descriptors (turun ranjang: `Bibi · juga ibu tiri`), shown as `{label} · juga {label2}` from D2 `alternatives`.
- Every row is a link to that person's page (`/trees/{id}/person/{pid}`), 56 px tall, photo 40 px.
- Edit affordances (writers only): `Ubah hubungan` per row via ⋯ (opens the workspace lead's relationship forms in a dialog on this page: `Ubah tanggal & status pernikahan`, `Ubah jenis hubungan (kandung/angkat/diasuh)`, `Putuskan hubungan`), plus section-end quiet buttons `+ Tambah orang tua`, `+ Tambah pasangan`, `+ Tambah anak`, `+ Tambah saudara`. All writes go through proposals (`lib/changes.ts`), toasts with `[Urungkan]` as today.
- **Calculator** at the end: card `Bandingkan dengan orang lain`, `PersonCombobox` label `Pilih seseorang`, defaulting the other side to the viewer's `my_person` (`Saya`) with a SegmentedControl `Dengan saya | Dengan orang lain`. Answer card: `{A} adalah {label} {B}.` + path line `A → X (ayah) → B` + regional term line. Direction is always stated with both names in the sentence.

**Lini masa tab (`components/timeline/LifeTimeline.tsx`):**
- Auto events (not editable, marked with a small `otomatis` tag): `Lahir` (precision-aware via `dates.day`; fixes "1 Jan 1943" for "sekitar 1943", pages §2.6), `Menikah dengan {nama}` per spouse with a start date, `Anak lahir: {nama}` per child with a birth date, `{Ayah|Ibu} wafat` (parents' death dates), `{Suami|Istri} wafat`, `Wafat`. All auto rows are listed, in date order (no collapsing).
- Manual events keep the 10 icons. Each row: icon 20 in a 40 px circle (border `--line-strong`), `{label}` 16/600, date line `{day()} · {place}`, description.
- Add form: visible labels `Jenis peristiwa`, `Tanggal` (date-with-precision control), `Judul`, `Tempat`, `Catatan (opsional)`; buttons `[Batal] [Tambah peristiwa]` (fixes the flipped order).
- Empty (no events beyond birth): section empty state `Belum ada peristiwa lain.` / `Catat sekolah, pekerjaan, pindah rumah, atau naik haji agar kisahnya lengkap.` + `[Tambah peristiwa]` (writers).
- Redacted: `timeline.privacyHidden` (new copy §0.6) in a notice with a lock icon.

**Kenangan tab:** three sections, each with h2 and anchor:
1. `Foto` (`MediaGallery`, §1.10).
2. `Warisan keluarga` (`HeritagePanel`, §1.10).
3. `Kisah dari keluarga` (`Comments`): rows with avatar, `displayName`, `relative()` time, body; delete (icon button `aria-label="Hapus kisah"`) only for the author and the owner (fixes trash shown to all, `Comments.tsx:85-87`). Composer: textarea label `Tulis kenangan tentang {nama}`, placeholder none, button `[Kirim]`. Empty: `Belum ada kisah.` / `Bagikan kenangan tentang {nama} untuk anak cucu.` For living people where posting is off (`canPost`, `page.tsx:502`): notice `Kisah dari keluarga dibuka untuk kerabat yang telah wafat.`

**Riwayat tab (`components/person-page/HistoryFeed.tsx`)** — replaces `ProposalsPanel` + `ChangeLog` (`page.tsx:51-81`) on this page with one feed, newest first, grouped by day (`Hari ini`, `Kemarin`, `{day()}`):
```
Hari ini
  (R) Rina mengubah tanggal lahir                                  3 jam lalu
      12 Mar 1940 → sekitar 1939
  (E) Eko mengusulkan: tambah anak Kirana          ⧗ Menunggu admin  [Lihat usulan]
Kemarin
  (R) Rina menambahkan tempat lahir: Klaten
  (R) Rina menandai telah wafat · 1 Jun 2015                       [Kembalikan]
```
- Sentence templates (`lib/history.ts`): add → `{aktor} menambahkan {field}: {value}`; change → `{aktor} mengubah {field}` + second line `{old} → {new}`; clear → `{aktor} menghapus {field}` + `{old}`; living false → `{aktor} menandai telah wafat`; living true → `{aktor} menandai masih hidup`; proposals use `cr.title*` keys with `mengusulkan` and the status chip.
- Field labels: one map `FIELD_LABELS` in `frontend/lib/changes.ts` covering every `PERSON_FIELDS` entry (`backend/proposals/services.py:35-64`): `name` Nama · `gender` Jenis kelamin · `birth_date`+`birth_date_precision` Tanggal lahir (merged into one change) · `death_date`+`death_date_precision` Tanggal wafat · `is_living` Status hidup · `notes` Catatan · `nickname` Nama panggilan · `title_prefix` Gelar depan · `title_suffix` Gelar belakang · `marga` Marga · `other_names` Nama lain · `birth_order` Anak ke- · `birth_place` Tempat lahir · `death_place` Tempat wafat · `origin_place` Kampung asal · `domicile` Domisili · `burial_place` Makam · `burial_plot` Blok makam · `burial_lat`+`burial_lng` Titik lokasi makam (merged; value shown as `diperbarui`, never coordinates) · `phone` Nomor WhatsApp · `email` Email · `contact_visibility` Siapa yang bisa melihat kontak · `religion` Agama · `ethnicity` Suku · `photo` Foto profil (`diganti`). Unknown keys: `Data lain` (never the raw key; capture-app §3.20). A unit test asserts every `PERSON_FIELDS` and `TRACKED_FIELDS` key has a label.
- Values: dates via `dates.day` with precision; gender `Laki-laki`/`Perempuan`/`belum diisi`; booleans as words; empty `(kosong)`; long text truncated to 120 characters with `Selengkapnya`.
- Actor `displayName`; avatar initial. Time `relative()` with `stamp()` in `title`.
- Revert: `[Kembalikan]` (quiet) on applied entries for reviewers, opening the existing revert confirm (`cr.revertTitle`).
- Pending/viewer suggestions keep `ProposalCard` actions when expanded (`[Lihat usulan]` opens it inline).
- Empty: `Belum ada perubahan.` / `Setiap perubahan pada {nama} akan tercatat di sini.`

**States:** page loading = hero skeleton + tab bar + 2 card skeletons; person not found / archived (404) = `ErrorState` page variant: `Orang ini tidak ada di pohon` / `Mungkin sudah diarsipkan atau digabungkan dengan data lain.` / `[Kembali ke pohon]` (primary) `[Lihat yang diarsipkan]` (quiet, editors; → `/trees/{id}?panel=arsip`); 403 = `Anda tidak punya akses ke pohon ini.`; section errors are local.

**Data load (NFR 500+ people):** stop loading the whole tree's relationships for one person (`api.listRelationships(treeId)` in `page.tsx:131`) once the family endpoint exists; the calculator's people list loads lazily on first combobox focus (search endpoint `GET /people/?q=` if present, else the cached list).

**Motion:** tab change (§0.11); disclosure; history rows appear without animation; the relation chip doesn't animate.

**Fixes → audit:** unreadable history (pages §2.5, capture-app §3.20) · long phone hero · 7 tabs with no overflow cue · flattened family (no order/status/grouping/adoption tags, "tiri" for half siblings, no step/in-laws, no relation-to-me) · chips without photos · calculator select · "Lihat di pohon" loses the person · raw error box, no 404 · timeline precision bug · past remembrance tiles at 2.29:1 · comment trash for everyone · whole-tree relationship load.

**Acceptance:**
- On a 360×800 viewport, the tab bar's top is ≤ 520 px from the top of the page for a person with 13 filled facts.
- The History feed for seeded "Bapak Rahman" contains no string matching `/[a-z]+_[a-z]+/` (raw keys) and no ISO date `\d{4}-\d{2}-\d{2}`.
- On the seeded polygamy tree (Uji 1) the husband's page shows `Istri ke-1`, `Istri ke-2` … with each wife's children inside her card; on Uji 4 (adoption) the adopted child carries `angkat`; on Uji 2 (divorce & remarriage) the first spouse shows `Cerai`; half siblings never say "tiri".
- `/trees/{id}/person/{pid}#photos` lands on `#kenangan` scrolled to `#foto`.

---
### 1.3 Anggota & undangan: new route `/trees/[treeId]/anggota` — P1

Today: an owner-only `lg` modal inside the workspace (`MembersPanel.tsx` 315 lines, `InviteCodes.tsx` 329, `JoinRequests.tsx` 110; opened from `page.tsx:616` and the join-request banner `:662`). It holds four jobs (requests, members, codes, settings) in one scrolling modal over the tree (`members-desktop.png`), and on phones it is a floating card. Decision: **a page**, `frontend/app/trees/[treeId]/anggota/page.tsx`, reusing the three components restyled. The workspace menu item `Anggota`, the banner `[Tinjau]`, the dashboard rows and emails link here. The workspace modal is removed.

**Who:** owner (everything); the backup admin while `my_can_review` (only "Menunggu bergabung"); everyone else gets `ErrorState` `Hanya pemilik pohon yang mengatur anggota.` / `Minta kode undangan kepada pemilik pohon jika ada kerabat yang ingin bergabung.` + `[Kembali ke pohon]`.

**Layout (`.page-content`, header `app`, breadcrumb `Pohon saya / {pohon} / Anggota`):**
```
Anggota (h1)                                                    [+ Undang kerabat] (primary)
Undang kerabat sebagai Kontributor atau Pembaca.
Tabs: Anggota (4) | Undangan (3) | Pengaturan
── Anggota tab ───────────────────────────────────────────────────────────────
┌ Menunggu bergabung (1) — pending tint card ───────────────────────────────┐
│ (C) Citra · mengaku sebagai Citra (anak Ahmad & Nadia)                     │
│     kode DEMOF-SETUJU · 14 menit lalu                                      │
│     Peran [Pembaca v]            [Tolak] (danger) [Setujui] (secondary)    │
└───────────────────────────────────────────────────────────────────────────┘
(D) Rina (Anda)            Pemilik                   di pohon: Rina Rahman
(E) Eko                    [Kontributor v] [Tepercaya ○] di pohon: Eko · ⋯
    eko@example.com
(K) Kerabat                [Pembaca v]                Belum memilih profil · ⋯
```
- Phone: each member is a stacked row: avatar + name + email (owner sees emails; 14 px muted), then the role Select full width, then the Tepercaya switch row, then `di pohon: {nama}`. ⋯ holds `Keluarkan dari pohon` (danger → ConfirmDialog `Keluarkan {nama}?` / `members.removeBody` / `[Batal] [Keluarkan]`).
- The page's one primary is `Undang kerabat`. Join-request `Setujui` is secondary (there may be several).
- Role Select options: `Pembaca`, `Kontributor` (disabled with `(perlu paket Keluarga)` when the plan has no editor slot; under the list a notice with lock icon: `members.editorsLocked` new copy + `[Lihat paket]`).
- `Tepercaya` switch only when approval mode is on; helper `approval.trustedHint`.
- Member name = `displayName`; `Anda` marker for self; `di pohon: {claimed person}` links to that person page.

**Undangan tab** (`InviteCodes`): list of active codes as cards: code (mono, 20 px, letter-spacing 0.04em), label/for-whom line, meta `{role} · dipakai {used} dari {max} · berlaku sampai {day()} · perlu konfirmasi`; actions `[Kirim lewat WhatsApp]` (secondary, WA icon), `[Salin pesan]` (quiet), `[QR]` (icon button `aria-label="Tampilkan kode besar dan QR"`), ⋯ `Batalkan kode` (danger confirm `codes.revokeTitle`/`codes.revokeBody`). Old codes behind `codes.showOld`. Below: `Undang lewat email` (existing flow): field `Email kerabat`, Select `Peran`, button `[Undang]` secondary, helper `members.emailHint`.

**Invite sheet** (`[+ Undang kerabat]`, dialog `md` / sheet) — two steps in one sheet:
1. `Undang sebagai` RadioCard: `Pembaca` — `Melihat pohon dan bisa menyarankan koreksi. Data kerabat yang masih hidup tetap terlindungi.` · `Kontributor` — `Ikut mengisi pohon bersama Anda, sesuai pengaturan persetujuan.` (disabled card with lock + `Perlu paket Keluarga` on Gratis). `Untuk siapa (opsional)` PersonCombobox, helper `Pilih jika undangan ini untuk orang tertentu di pohon.`. Disclosure `Pengaturan lain`: `Bisa dipakai` (Select 1×, 5×, 20×, Tanpa batas; default 20× without person, 1× with person), `Berlaku` (Select 7 hari, 30 hari, 90 hari, Tanpa batas waktu; default 30), Checkbox `Saya konfirmasi setiap orang sebelum bergabung` (default on), `Catatan (opsional)` placeholder `mis. untuk keluarga Pakde`. Footer `[Batal] [Buat undangan]`.
2. Result (same sheet): big code, QR (180 px), `[Kirim lewat WhatsApp]` (primary in this sheet), `[Salin pesan]`, `[Selesai]` quiet. WhatsApp text (replaces `codes.waText`):
   ```
   Halo! Saya mengajak Anda bergabung ke pohon keluarga "{pohon}" di Jejak Silsilah sebagai {peran}.

   Buka tautan ini: {link}
   Atau ketik kode {kode} di jejaksilsilah.id/join
   ```

**Pengaturan tab** (moved from `MembersPanel` "Pengaturan pohon"), each a card with a Switch or Select that saves immediately with a toast `Pengaturan disimpan`:
- `Persetujuan perubahan` — Switch label `Perubahan Kontributor perlu persetujuan saya`, helper `approval.onHint` / `approval.offHint` depending on state.
- `Admin cadangan` — Select of editors + `Tidak ada`, helper `backup.hint`.
- `Panggilan keluarga` — Select of kinship styles, helper `kin.settingHint`.
- Danger zone stays in the workspace (rename/delete), not here.

**States:** loading skeleton rows; join requests empty → the card is absent; members empty (only owner) → section empty state `Baru Anda di pohon ini.` / `Undang kerabat agar mereka bisa melihat dan ikut mengisi.` (no extra button; the header primary is the action); codes empty → `Belum ada kode aktif.` / `Buat undangan, lalu kirim lewat WhatsApp ke grup keluarga.`

**Backend:** none beyond the existing endpoints. `backend/proposals/notify.py` join-request emails link to `{FRONTEND_URL}/trees/{id}/anggota` (today `tree_url`, `:11-12`).

**Motion:** tabs (§0.11); a newly created code card once (`--dur-state`).

**Fixes → audit:** members modal that scrolls past one screen and floats on phones · "Penonton" · English EN-only toasts · editors' lock without explanation · WA invite text. **Acceptance:** at 360 px the invite flow (open sheet → create → WhatsApp) needs no horizontal scroll and every control is ≥44 px; the page has one primary button; workspace has no `dialog === "members"` branch.

---

### 1.4 Usulan: new route `/trees/[treeId]/usulan` — P1

Today: an `lg` modal (`ProposalsPanel.tsx` + `ProposalCard.tsx` 506 lines) with `Menunggu | Riwayat`; each pending card has up to five buttons in a wrapping row (`proposals-desktop.png`); emails link to the tree root (`notify.py:33`). Decision: **a page** `frontend/app/trees/[treeId]/usulan/page.tsx` (deep-linkable from emails, WhatsApp reminders and the dashboard), plus the person page's Riwayat feed (§1.2) for one person. The workspace's `Usulan (2)` button navigates here; the workspace keeps drawing pending ghosts in the tree (tree lead).

**Who:** reviewers (`my_can_review`) see everything with actions; proposers see `Usulan Anda` (their own, with `Tarik usulan` and `Ingatkan admin via WhatsApp`); viewers see their suggestions.

**Layout (`.page-content`):**
```
Usulan (h1)
Perubahan dari kerabat yang menunggu persetujuan, dan semua yang sudah diterapkan.
[ Menunggu (2) | Riwayat ]          (SegmentedControl, left)      Urutkan: Terlama dulu v
┌ card ─────────────────────────────────────────────────────────────────────┐
│ ⧗ Menunggu persetujuan · dari Eko (Kontributor) · 14 menit lalu · 1 perubahan │
│ Ubah data H. Bapak Rahman                       (title 18/600)              │
│ Tanggal lahir      12 Mar 1940  →  12 Mar 1939                              │
│ ┃ Catatan dari Eko: Menurut cerita Bu Dewi, Bapak lahir setahun lebih awal.  │
│ [Lihat di pohon] (quiet)                                                    │
│ ─────────────────────────────────────────────────────────────────────────── │
│ [Tolak]  [Tanya dulu]  [Ubah lalu setujui]  [⋯]            [Setujui]        │
└───────────────────────────────────────────────────────────────────────────┘
```
- Action row: `Setujui` is **secondary with a check icon and weight 600**, right-aligned (the page has many cards, so no card gets the single filled button; the page's primary is none: the review queue is a list of equal decisions). `Tolak` danger (left), `Tanya dulu` secondary, `Ubah lalu setujui` secondary, ⋯ menu: `Simpan sebagai versi lain` (`cr.keepAlternative`, with `cr.keepHint` as menu helper). On phones the row becomes: `[Setujui]` full width (size lg, secondary-strong), then `[Tolak] [Tanya dulu] [⋯]` (each flex 1); `Ubah lalu setujui` moves into ⋯.
- Diff rendering: old value in `--danger-tint` with strikethrough **and** the word arrow; new value in `--success-tint`; both also readable without colour (strike + arrow). Dates via `dates.day`; field labels from `FIELD_LABELS` (§1.2).
- New-person ops show the ghost person as a mini card (name, gender word, lifespan) + `Hubungan: {orang tua} → {nama}` sentence (`orang tua dari` stays).
- `Lihat di pohon` → `/trees/{id}?p={personId}&usulan={crId}` (tree lead highlights the ghost).
- Conflict (`cr.conflict`) as a pending notice inside the card with alert icon.
- `Tanya dulu` opens the comment thread inline (existing `comments` endpoint); composer label `Pertanyaan untuk {pengusul}`.
- Reject: ConfirmDialog `Tolak usulan ini?` with required textarea `Alasan (dilihat pengusul)`; `[Batal] [Tolak usulan]` (danger-primary).
- Sort Select: `Terlama dulu` (default, fairness) / `Terbaru dulu`.

**Riwayat:** same human feed style as the person page (§1.2), across the tree, grouped by day; filter ChipGroup `Semua · Diterapkan · Ditolak · Dikembalikan · Versi lain`; each entry `[Kembalikan]` for reviewers (existing revert confirm). Empty: `Belum ada perubahan yang tercatat.` / `Setiap perubahan di pohon ini akan tercatat di sini dan bisa dikembalikan.`

**Menunggu empty:** reviewer `Tidak ada yang menunggu.` / `Usulan dari Kontributor akan muncul di sini. Anda juga mendapat email setiap ada yang baru.`; proposer `Usulan Anda sudah ditinjau semua.` + `[Lihat riwayat]`.

**After an action:** the card leaves the list (opacity out `--dur-exit`, the list snaps closed), toast `Disetujui: {title}` / `Usulan ditolak` with `[Urungkan]` only where the backend supports revert (approve → revert).

**Backend:** `backend/proposals/notify.py:33` "Tinjau di:" link → `{FRONTEND_URL}/trees/{id}/usulan`; `cr.whatsappText` link → same URL.

**Fixes → audit:** five-button rows, modal-only access, email links to the root, English EN-only keys. **Acceptance:** a pending card at 360 px wraps into at most 2 button rows; the email body's link opens the page with the proposal visible; diff lines contain no ISO dates.

---

### 1.5 Paket & pembayaran (billing, pricing, patungan management): `/trees/[treeId]/billing` — P1 (meter bug P0) [PARTLY VOID → DECISIONS §11.20: brass "Paket Anda" tag]

File: `frontend/app/trees/[treeId]/billing/page.tsx` + new `components/billing/{UsageCard,PlanCompare,PatunganList,PaymentHistory}.tsx`. Pricing is **one shared component** `PlanCompare` fed only by `GET /billing/catalog/` (`api.catalog()`, prices and entitlements from `backend/billing/plans.py`), used here and by the landing's pricing section (the landing lead decides placement; its server fallback prices stay in `components/landing/Pricing.tsx` until the catalog arrives). No separate `/harga` route.

**Layout (`.page-content`, breadcrumb `Pohon saya / {pohon} / Paket & pembayaran`):**
```
Paket & pembayaran (h1)
Satu pembayaran untuk seluruh keluarga. Pembaca dan Kontributor tidak pernah membayar.

┌ Paket saat ini ───────────────────────────────────────────────────────────┐
│ Gratis                                    (display 28)   [Gratis] chip     │
│ Gratis selamanya                                                           │
│ Orang        32 dari 50          ███████████░░░░░░  (bar)                  │
│ Generasi      4 dari 4  · Penuh  ████████████████  (bar, (alert) icon + "Penuh") │
│ Kontributor  Tidak termasuk di Gratis  (lock)                                   │
│ Penyimpanan  2,3 MB dari 100 MB  █░░░░░░░░ · Galeri foto: tidak termasuk (lock)  │
└───────────────────────────────────────────────────────────────────────────┘
┌ Patungan yang berjalan (owner, only if any) ──────────────────────────────┐
│ Keluarga · 1 tahun   Rp 150.000 dari Rp 249.000 terkumpul  ████████░░░   │
│ 4 orang ikut · dibuat 3 hari lalu                                         │
│ [Bagikan ke WhatsApp] [Salin tautan] [⋯ Batalkan patungan]                │
└───────────────────────────────────────────────────────────────────────────┘
Pilih paket (h2)                          [ Tahunan · hemat 2 bulan | Bulanan ]
┌ Gratis ────┐┌ Keluarga ─────┐┌ Warisan ──────┐┌ Paguyuban ──────┐
│ Paket Anda ││ Rp 249.000    ││ Rp 1.490.000  ││ mulai Rp 2.500.000│
│ Rp 0       ││ /tahun        ││ sekali bayar  ││ /tahun  [ukuran v]│
│ rows...    ││ rows...       ││ rows...       ││ rows...           │
│            ││ [Bayar]       ││ [Bayar]       ││ [Bayar]           │
│            ││ Patungan      ││ Patungan      ││ Tanya via WA      │
└────────────┘└───────────────┘└───────────────┘└──────────────────┘
✓ Selalu gratis di semua paket: mengundang Pembaca, perlindungan privasi kerabat yang masih hidup, dan ekspor data (GEDCOM). Jika paket berakhir, tidak ada data yang dihapus.

Riwayat pembayaran (h2, owner)
 Tanggal        Keterangan                         Jumlah        Status
 13 Des 2026    Keluarga · 1 tahun                 Rp 249.000    ✓ Lunas
```

**Usage card (`UsageCard`)**, one row per meter: label (16/600) · value text · bar. Rules (fixes the P0 "Kontributor 0 / Tanpa batas" on Gratis, `billing/page.tsx:312,319,330`, and the missing generations meter):
- Limit `null` (unlimited): text `{used} · tanpa batas`, **no bar**.
- Limit `0` or feature off (`max_editors=0`, `gallery=false`): text `Tidak termasuk di {paket}` + lock icon, no bar.
- Finite limit: text `{used} dari {max}` + bar (8 px, radius full, track `--surface-2`, fill `--accent-fill`). ≥80%: fill `--pending-fill` + text suffix ` · Hampir penuh` with clock icon. ≥100%: fill `--danger-fill` + ` · Penuh` with alert icon. The words carry the state, not the colour.
- Meters, in order: `Orang` (`people_count`/`max_people`), `Generasi` (`generation_count`/`max_generations`; helper under it when full: `Pohon tidak bisa ditambah ke atas atau ke bawah. Data yang ada tetap bisa diubah.`), `Kontributor` (editors count/`max_editors`), `Penyimpanan` (`formatBytes(used)`/`storage_mb`), plus `Galeri foto` as a feature line when `gallery=false`.
- Paid plans' line under the name: `Aktif hingga {day()}` (`plan_expires_at`), `Seumur hidup, tanpa perpanjangan` (Warisan), `Gratis selamanya` (Gratis). Expiring within 30 days: pending notice `Paket berakhir {relative/day}. Perpanjang agar Kontributor tetap bisa mengisi. Tidak ada data yang dihapus.` + `[Perpanjang]`.
- Fill motion `--dur-reveal` once per changed value (§0.11).

**PlanCompare** (4 columns ≥1280; ≥1024 3 columns with Gratis as a compact first row "Paket Anda sekarang: Gratis" above; <1024 stacked cards, current plan first):
- Columns: `Gratis`, `Keluarga`, `Warisan`, `Paguyuban`. The current plan's column carries a tag `Paket Anda` (brass) and its button reads `Paket Anda saat ini` (disabled-looking secondary, not "Bayar sekarang", fixes capture-app §3.21). For Keluarga holders the Keluarga column button reads `Perpanjang` (adds a year).
- Price line: `Rp 249.000 / tahun` or `Rp 29.000 / bulan` per the cycle control; Warisan `Rp 1.490.000 sekali bayar` + scarcity line `Tersisa {n} dari 1.000 keluarga` (static number, never animated); Paguyuban size Select `Hingga 500 orang` / `Hingga 2.000 orang` / `Tanpa batas orang` with price updating.
- Rows (all values from catalog entitlements; text, with check / dash icons; no colour-only cells):

| Row | Gratis | Keluarga | Warisan | Paguyuban |
|---|---|---|---|---|
| Orang | Hingga 50 | Tanpa batas | Tanpa batas | Hingga 500 / 2.000 / Tanpa batas |
| Generasi | Hingga 4 | Tanpa batas | Tanpa batas | Tanpa batas |
| Kontributor yang ikut mengisi | — | Tanpa batas | Tanpa batas | Tanpa batas |
| Galeri foto, dokumen & rekaman | Foto profil saja | 20 GB | 20 GB | 50 / 100 / 250 GB |
| Poster & buku tanpa watermark | — | ✓ | ✓ | ✓ |
| Reuni & RSVP | — | — | — | ✓ |
| Nama paguyuban di hasil cetak | — | — | — | ✓ |
| Diskon buku cetak | — | — | — | 15% / 15% / 20% |
| Masa berlaku | Selamanya | 1 tahun / 1 bulan | Seumur hidup | 1 tahun |

  The numbers in the table are rendered from the catalog; the table above is the expected output with today's `plans.py` (a test renders `PlanCompare` with a fixture of today's catalog and snapshots these strings).
- Buttons per paid column (owner only): `[Bayar sekarang]` (Keluarga column: primary, the page's one filled button; Warisan and Paguyuban: secondary) + quiet `Patungan dengan keluarga` (people icon). Paguyuban adds quiet `Tanya dulu lewat WhatsApp` → `https://wa.me/{{OWNER_WA}}?text=Halo, saya ingin bertanya tentang paket Paguyuban untuk pohon "{pohon}".` (uses the unused `billing.paguyubanCta`).
- Cycle control: SegmentedControl `aria-label="Cara bayar"` options `Tahunan` (+ tag `hemat 2 bulan`) / `Bulanan` (fixes the radiogroup labelled "Tahunan").

**Non-owners** (today a dead end `Hanya pemilik…`, pages §2.7): usage card visible; PlanCompare visible without pay buttons; a notice `Hanya pemilik pohon yang bisa mengganti paket. Semua anggota ikut menikmatinya.` with two actions: `[Kabari pemilik lewat WhatsApp]` (secondary; text `Halo, pohon keluarga "{pohon}" sudah mencapai batas paket Gratis ({batas}). Bisa ditingkatkan ke paket Keluarga? {link billing}`) and, when a patungan is open, `[Ikut patungan]` → `/pay/{token}`. `UpgradeSheet` (`components/billing/UpgradeSheet.tsx:43-60`) shows the same two actions to non-owners instead of sending them to billing.

**Patungan (owner)**:
- Start: `Patungan dengan keluarga` opens a dialog: title `Patungan {produk}` (Indonesian product name, see below), amount `Rp 249.000` (display 28), textarea `Pesan untuk kerabat (opsional)` with placeholder `Yuk jaga pohon keluarga kita bersama, patungan seikhlasnya.`, `[Batal] [Buat tautan patungan]`. Result: `[Bagikan ke WhatsApp]` (primary in the dialog) + `[Salin tautan]`. WA text: `Ayo patungan untuk pohon keluarga "{pohon}" di Jejak Silsilah. Terkumpul {raised} dari {target}. Ikut di sini: {link}`.
- Running list as in the ASCII: product, progress (`Rp X dari Rp Y terkumpul`, bar), `{n} orang ikut · dibuat {relative}`, actions; cancel confirm `Batalkan patungan ini?` / `Dana yang sudah masuk tetap tercatat. Hubungi kami untuk pengembalian.` (owner to confirm refund policy: `{{OWNER_REFUND_POLICY}}` appended).

**Product names in Indonesian** (fixes English names in titles, rows and history, pages §1.1): change `backend/billing/plans.py` `Product.name` values: `Keluarga · 1 tahun`, `Keluarga · 1 bulan`, `Warisan · seumur hidup`, `Paguyuban 500 · 1 tahun`, `Paguyuban 2000 · 1 tahun`, `Paguyuban Plus · 1 tahun`, `Poster pohon keluarga · A2`, `Poster pohon keluarga · A1`, `Poster pohon keluarga · A1 berbingkai`, `Buku silsilah · sampul keras`; book `note` → `Kami menyusun tata letak dan mengirim contoh untuk disetujui dulu.`. Frontend shows `productLabel(code, locale)` from `frontend/lib/products.ts` (ID and EN names keyed by product code) wherever a product appears, falling back to the stored `description` for unknown codes. A data migration `billing/00xx_indonesian_descriptions.py` rewrites existing `Payment.description` prefixes from the old English names to the new ones (string replace on the known 10 names; reversible).

**History (`PaymentHistory`)**: ≥640 a table with headers `Tanggal`, `Keterangan`, `Jumlah`, `Status`; <640 stacked rows (date + status on line 1, description line 2, amount line 3 right-aligned). Status chips with icon + word: `Lunas` (check), `Menunggu pembayaran` (clock, links to checkout), `Gagal` (x), `Kedaluwarsa` (clock-off). Order id in a 14 px muted second line with copy icon button `aria-label="Salin ID pesanan"`.

**States:** loading = usage skeleton + 3 plan skeletons; error = `ErrorState` `Paket gagal dimuat.` (replaces "Failed to load billing", `:42`); busy pay buttons show spinner, not "…".

**Fixes → audit:** P0 unlimited-contributor bug; no generations meter; 6% bar for unlimited; no Gratis column; "Bayar sekarang" on the current plan; English product names; Paguyuban CTA unused; non-owner dead end; radiogroup label; "…" busy; headerless history table.

**Acceptance:** on a Gratis tree the page shows `Kontributor` `Tidak termasuk di Gratis` and a `Generasi` meter `{n} dari 4`; on Demo Family (Keluarga) the Keluarga column button reads `Perpanjang` or `Paket Anda saat ini` per the rule, never `Bayar sekarang`; `grep -n "1 year\|poster ·\|Family" backend/billing/plans.py` finds no English product names; one filled button visible.

---

### 1.6 Patungan payer page: `/pay/[token]` — P1 (metadata P0)

File: `frontend/app/pay/[token]/page.tsx` becomes a server component (metadata + first paint) wrapping a client form `components/billing/PayForm.tsx`. Header `focused`. Width `.page-narrow`.

**Purpose:** a relative without an account, arriving from the family WhatsApp group on a mid-range Android, chips in. Trust and speed matter more than anything.

**Metadata** (`generateMetadata`, server fetch `GET /patungan/{token}/` via `API_INTERNAL_URL`): title `Ayo patungan untuk {pohon} · {persen}% terkumpul`; description `{pesan pembuat, else: Bantu aktifkan paket {produk} untuk seluruh keluarga.} Terkumpul Rp {raised} dari Rp {target}.`; OG image `app/pay/[token]/opengraph-image.tsx` (1200×630): wordmark, `Patungan keluarga`, tree name (display), a progress bar and `Rp 150.000 dari Rp 249.000`. Not found → title `Tautan patungan tidak ditemukan`. Route stays noindex (`next.config.js` already has `/pay/:path*`).

**Layout (phone first; desktop is the same 560 column):**
```
[focused header: Jejak Silsilah                         English]
 (hand-heart icon 48 in accent-tint tile)
 PATUNGAN KELUARGA                      (overline)
 Keluarga Rahman (h1)                    ← no "untuk pohon keluarga" prefix (fixes doubling)
 Paket Keluarga · 1 tahun untuk seluruh keluarga
 "Yuk jaga pohon keluarga kita bersama."  — Rina   (quote, creator displayName)
 Rp 150.000 dari Rp 249.000 terkumpul    ████████████░░░░░  (bar 12 px)
 4 orang sudah ikut
 ┌ Yang didapat keluarga ──────────────────────────┐
 │ ✓ Orang dan generasi tanpa batas                 │
 │ ✓ Kerabat bisa ikut mengisi pohon                │
 │ ✓ Galeri foto & rekaman 20 GB                    │
 │ [Lihat pohonnya] (quiet; only if a share link exists) │
 └──────────────────────────────────────────────────┘
 Nama Anda              [                      ]
 [ ] Tampilkan sebagai "Tanpa nama"
 Email (opsional, untuk bukti bayar) [            ]
 Jumlah  [Rp 25.000] [Rp 50.000] [Rp 100.000] [Sisanya Rp 99.000]   (ChipGroup single)
         [ Rp  50.000                ] (text input, inputmode=numeric, formatted)
         Minimal Rp 10.000, atau sisa kekurangannya.
 [  Patungan Rp 50.000  ]  (primary, lg, full width)
 (lock) Hanya nama dan jumlah patungan Anda yang terlihat oleh keluarga.
 YANG SUDAH PATUNGAN
 Dewi · Rp 50.000 · 2 hari lalu
 Tanpa nama · Rp 25.000 · kemarin
```
- Benefit bullets come from the product's plan entitlements via `PlanCompare`'s row formatter (3 rows: people/generations, contributors, storage).
- Amount input: `type="text" inputmode="numeric"`, displays `50.000` with thousand dots as the user types, value parsed digits-only. No native `min`/`max` validation; validation in JS with the message under the field.
- **Last-contribution bug** (`:36,124-138`): when `remaining < MIN_CONTRIBUTION`, the only valid amount is `remaining`; the chips collapse to one `Sisanya Rp {remaining}` and the input is prefilled and read-only. Backend `billing/serializers.py:54` accepts `amount == remaining` even if below `MIN_CONTRIBUTION` (validator change + test).
- Anonymous: backend adds `Payment.payer_anonymous = BooleanField(default=False)` (migration `billing/00xx_payment_payer_anonymous.py`); the public contributors list returns `"Tanpa nama"` as the name for those rows; the owner's billing page also shows `Tanpa nama`. The name field stays required (for the receipt email) unless anonymous is checked, then optional.
- States: funded `Target tercapai. Terima kasih!` / `Paket sudah aktif untuk seluruh keluarga.` (static, check-circle icon, no confetti); closed `Patungan ini sudah ditutup.` / `Hubungi {pembuat} jika ada pertanyaan.`; not found = `ErrorState` page variant `Tautan patungan tidak ditemukan` / `Mungkin tautannya terpotong atau patungan sudah dibatalkan. Minta tautan baru dari keluarga.` + `[Ke beranda]`; network error at submit → message under the button.
- After `Patungan Rp …` the browser goes to the payment provider (unchanged) and returns to `/checkout/{order}`.

**Fixes → audit:** English preview, English product eyebrow, doubled "keluarga", no benefits, no sharer, no anonymous option, last-contribution bug, unformatted number input, bare not-found, "kamu" register. **Acceptance:** fetching `/pay/{token}` HTML (no JS) contains `<title>Ayo patungan untuk` and an `og:image`; with remaining Rp 5.000 the form submits Rp 5.000 successfully (backend test + Playwright).

---

### 1.7 Checkout: `/checkout/[orderId]` — P1

File `frontend/app/checkout/[orderId]/page.tsx`; header `focused` (with `Tutup` → billing when signed in); `.page-narrow`. Server `generateMetadata`: title `Pembayaran {order_id}`, noindex (already).

**Layout:**
```
 (status icon 48)  Menunggu pembayaran (h1)
 Halaman ini diperbarui otomatis setelah pembayaran kami terima.   ● Memeriksa…  (dot only while pending)
 ┌ Rincian ─────────────────────────────────────────┐
 │ Keluarga Rahman                                   │
 │ Keluarga · 1 tahun                                │
 │ Jumlah              Rp 249.000   [Salin jumlah]   │
 │ ID pesanan          SIL-8F2K…    [Salin]          │
 └───────────────────────────────────────────────────┘
 ┌ Cara membayar (manual transfer only) ─────────────┐
 │ Bank            {{OWNER_BANK_NAME}}               │
 │ Nomor rekening  {{OWNER_BANK_ACCOUNT}}  [Salin]   │
 │ Atas nama       {{OWNER_BANK_HOLDER}}             │
 │ Jumlah tepat    Rp 249.000              [Salin]   │
 │ Berita transfer SIL-8F2K…               [Salin]   │
 │ [QRIS image 240×240, if configured]               │
 │ Sudah transfer? [Kabari kami lewat WhatsApp]      │
 └───────────────────────────────────────────────────┘
 [Kembali ke paket] (quiet)
```
- Status triad keeps its copy (`Pembayaran diterima` / `Terima kasih! Paket sudah aktif.`; `Menunggu pembayaran`; `Pembayaran tidak berhasil` / `Tidak ada dana yang ditarik. Silakan coba lagi.` + `[Coba bayar lagi]` primary → billing). Paid: primary `[Buka pohon]` → `/trees/{id}`.
- Copy buttons: icon button `aria-label="Salin {field}"` (fixes the wrong "Salin tautan" label) → toast `{field} disalin`.
- "Memeriksa…" indicator: a 8 px `--accent-fill` dot with opacity pulse (a true in-progress loop, allowed) only while pending and polling (every 4 s, unchanged). Reduced motion: static dot.
- Backend: replace the single English `BANK_TRANSFER_INSTRUCTIONS` (`settings.py:210-214`) with `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `QRIS_IMAGE_URL`, `PAYMENT_WHATSAPP` env vars; the checkout API returns `manual: {bank, account_number, holder, qris_url, whatsapp}` (empty strings when unset); `BANK_TRANSFER_INSTRUCTIONS` stays as an optional free-text note rendered under the fields, default empty. WhatsApp text: `Halo, saya sudah transfer Rp {jumlah} untuk pesanan {order_id} ({pohon}).`
- Dev box (`Mode pengembang`) unchanged, shown only when the API says so.
- Not found → `ErrorState` `Pesanan tidak ditemukan` / `Periksa tautan dari email atau buka Paket & pembayaran.` (replaces "Not found").

**Acceptance:** each manual field has its own copy button; no English text on the page in ID locale; `aria-label` of the order-id copy button contains "ID pesanan".

---
### 1.8 Studio poster (print): `/trees/[treeId]/print` + `components/print/OrderPrintForm.tsx` — P1 (dark-mode and hydration bugs P0) [PARTLY VOID → DECISIONS §11.22, §10 #21: "Klasik/Bersih", poster values, "Natal"]

Today: a toolbar, then whatever `TreeView chrome={false}` fits in 70vh on a white `.print-sheet` (`globals.css:1331-1339`) whose text uses theme tokens (1.18:1 in dark mode, prints near-white text), a hydration error from `toLocaleDateString(undefined, …)` in render (`print/page.tsx:52-56`), no loading/error handling (`:39-47`), and the tree cut at the sheet's left edge on phones (`print-desktop.png`, `print-phone.png`). Decision: a **poster studio**: options + a proportional preview of the exact paper, one static SVG renderer for both screen preview and print.

**Files:** `app/trees/[treeId]/print/page.tsx` (shell), new `components/print/PosterStudio.tsx`, `PosterOptions.tsx`, `PosterSheet.tsx` (pure SVG/HTML render of one paper), `poster-options.ts` (types, defaults, URL (de)serialisation, size math). The tree geometry comes from the tree lead's layout functions (`lib/tree-layout.ts` `computeTreeLayout` for `Keturunan`/`Semua`, `computePedigreeLayout` for `Leluhur`); the poster never re-implements layout. Cards on the poster are a print variant of the tree card (name, years, optional photo; no buttons, no handles) drawn with `--paper*` tokens.

**Layout desktop (`.page-wide`, header `app`, breadcrumb `Pohon saya / {pohon} / Poster`):**
```
Poster pohon keluarga (h1)                                     [Pesan cetak] [Unduh PDF]
Atur isi dan ukuran, lalu unduh PDF atau pesan versi cetak.
┌ options (340, sticky) ──────┐  ┌ preview (rest) ──────────────────────────────────┐
│ Isi poster                   │  │  surface-2 backdrop                               │
│ (•) Seluruh pohon            │  │   ┌ paper (exact aspect, drop shadow) ─────────┐  │
│ ( ) Keturunan dari [person v]│  │   │       KELUARGA RAHMAN                       │  │
│ ( ) Leluhur dari   [person v]│  │   │   Bani Rahman · 1940–2026                   │  │
│ Generasi  [−] Semua (5) [+]  │  │   │      [tree svg scaled to fit]               │  │
│ Ukuran kertas                │  │   │                                             │  │
│ [A4][A3][A2][A1]  (RadioCard)│  │   │ Jejak Silsilah · jejaksilsilah.id   [QR]    │  │
│ Arah  [Otomatis|Mendatar|Tegak]│ │   └─────────────────────────────────────────────┘  │
│ Judul    [Keluarga Rahman  ] │  │  A2 · 42 × 59,4 cm · mendatar                      │
│ Subjudul [Bani Rahman…     ] │  │  Nama tercetak 9 pt · mudah dibaca  ✓              │
│ Tampilkan                    │  └────────────────────────────────────────────────────┘
│ [x] Tahun lahir–wafat        │
│ [x] Foto                     │
│ [ ] Nama panggilan           │
│ [x] Kode QR ke halaman berbagi│
│ Gaya  [Klasik | Bersih]      │
└──────────────────────────────┘
```

**Phone:** preview first (paper thumbnail full width, pinch-zoom allowed on the preview only), the size/readability line under it, then `[Atur poster]` (secondary, full width) opening a sheet with the same options; sticky bottom bar `[Pesan cetak] [Unduh PDF]` (each flex 1, lg).

**Options (defaults first):**
- `Isi poster`: `Seluruh pohon` · `Keturunan dari {orang}` (PersonCombobox, default `tree.main_root` or the lineage root) · `Leluhur dari {orang}` (default the viewer's `my_person`).
- `Generasi`: stepper 1 … max, label `Semua ({n})` at max. `aria-label`s `Kurangi generasi` / `Tambah generasi`.
- `Ukuran kertas` (RadioCard, each card shows a scaled outline of the paper): `A4` 21 × 29,7 cm · `A3` 29,7 × 42 cm · `A2` 42 × 59,4 cm · `A1` 59,4 × 84,1 cm. Default: the smallest size where names print ≥ 7 pt, capped at A2.
- `Arah`: `Otomatis` (picks the orientation that gives the larger scale) · `Mendatar` · `Tegak`.
- `Judul` (default tree name), `Subjudul` (default empty; placeholder `mis. Bani Rahman · 1940–2026`), max 80 characters each.
- `Tampilkan`: `Tahun lahir–wafat` (on), `Foto` (on if the tree has ≥1 photo), `Nama panggilan` (off), `Kode QR ke halaman berbagi` (on only if a share link exists; otherwise disabled with helper `Buat tautan berbagi dulu di pohon.`).
- `Gaya`: `Klasik` (paper `--paper` cream, display face title) · `Bersih` (white, UI face title). Final colours from DECISIONS.md `--paper*`.
- Options live in the URL query (`?isi=keturunan&dari=12&gen=4&ukuran=a2&arah=auto&judul=…&sub=…&tahun=1&foto=1&panggilan=0&qr=1&gaya=klasik`) so reloads and orders keep them.

**Size math (`poster-options.ts`, unit-tested):** printable area = paper minus 10 mm margins on each side, minus a 28 mm title band and an 14 mm footer band. `scale_mm_per_px = min(printW / layoutW, printH / layoutH)`. Printed name size in pt = `cardNamePx × scale_mm_per_px × 72 / 25.4`. Readability line: ≥ 7 pt `Nama tercetak {n} pt · mudah dibaca` (check icon); 5–6.9 pt `Nama tercetak {n} pt · kecil, pilih kertas lebih besar atau kurangi generasi` (alert icon, pending tone); < 5 pt `Terlalu kecil untuk dibaca. Pilih kertas lebih besar atau kurangi generasi.` (danger tone) and `Pesan cetak` is disabled with that reason as helper. Large trees: no pagination; the user narrows `Isi`/`Generasi` (the poster also renders past the 100-item list limit: it must fetch all people and relationships for the chosen scope, fixing partial prints).

**Paper is theme-proof:** `.poster-sheet { color-scheme: light; }` and every colour inside uses `--paper`, `--paper-ink`, `--paper-ink-muted`, `--paper-line`, `--paper-line-couple` (DECISIONS.md), never `--ink`/`--surface`. `@media print`: hide everything except `.poster-sheet`, force the paper tokens, `print-color-adjust: exact`.

**Unduh PDF:** sets a dynamic `<style>@page { size: {A2} {landscape|portrait}; margin: 0 }</style>` and calls `window.print()`; the helper under the buttons: `Di jendela cetak, pilih "Simpan sebagai PDF".` In in-app browsers (UA contains `WhatsApp`, `FBAN`, `FBAV`, `Instagram`, `Line/` or Android `; wv)`), printing usually doesn't work: show a notice instead of calling print: `Untuk mengunduh PDF, buka halaman ini di Chrome atau Safari.` + `[Salin tautan halaman]`.

**Watermark** (rule kept: free exports only, never ordered prints): when `entitlements.hd_export` is false, the sheet shows `Jejak Silsilah · Gratis` three times at −24°, 7% `--paper-ink`, and a line under the buttons `Poster di paket Gratis memakai watermark tipis. Hasil Pesan cetak tidak pernah memakai watermark.` + `[Lihat paket]` (owner).

**Footer of the poster:** left `Dibuat dengan Jejak Silsilah · jejaksilsilah.id · {day(today)}` (fixed-table date: fixes hydration), right the QR (22 mm) when on. Paguyuban plans with `branding`: left text becomes `{nama pohon} · dibuat dengan Jejak Silsilah`.

**Order (Pesan cetak)** — dialog `lg` / sheet, 3 steps with a step indicator `Langkah {n} dari 3` (text, not dots only):
1. `Pilih cetakan` (RadioCard): `Poster A2 · 42 × 59,4 cm` Rp 149.000 · `Poster A1 · 59,4 × 84,1 cm` Rp 249.000 · `Poster A1 berbingkai` Rp 349.000 · `Buku silsilah, sampul keras` Rp 175.000 (`Diskon 10% mulai 25 buku`). Prices from the catalog. Poster products show a mini preview of the current poster options at that size and the readability line for that size; choosing a size different from the studio's updates the studio's `ukuran` too. Book: note `Kami menyusun tata letak dan mengirim contoh untuk Anda setujui sebelum dicetak.` `Jumlah` stepper; `Total` from the server quote (`−10%` tag when bulk).
2. `Alamat pengiriman`: `Nama penerima`, `Nomor WhatsApp` (`inputmode="tel"`, placeholder `08…`), `Alamat lengkap` (textarea, helper `Jalan, nomor rumah, RT/RW`), `Kelurahan/Desa`, `Kecamatan`, `Kota/Kabupaten`, `Provinsi` (Select of the 38 provinces), `Kode pos` (`inputmode="numeric"`, 5 digits), `Catatan untuk kurir (opsional)`. Below: `Ongkos kirim: {{OWNER_SHIPPING_RULE}}` and `Perkiraan tiba: {{OWNER_DELIVERY_ESTIMATE}}`.
3. `Periksa & bayar`: summary (product, options summary `A2 · mendatar · Keturunan dari H. Bapak Rahman · 5 generasi`, address block, total) + `[Kembali] [Bayar Rp {total}]` → checkout.
- Backend: `PrintOrder` gets `province`, `district` (kecamatan), `village` (kelurahan/desa) CharFields (blank=True) and `options = JSONField(default=dict)` (the poster query as a dict) in one migration `billing/00xx_printorder_address_options.py`; the staff print-order page shows them. Only `billing.services` changes order state (unchanged).

**My orders list** (`Pesanan cetak Anda`, below the studio on desktop, under `[Atur poster]` on phones): rows `1× Poster A2 · Jakarta` + status chip with icon + word: `Menunggu pembayaran` (clock; links to checkout) · `Dibayar · menunggu dicetak` (check) · `Sedang dicetak` (printer) · `Dikirim · resi {nomor}` (truck; resi copyable) · `Dibatalkan` (x). Fixes `paid` and `in_production` sharing the pending style (`:107`).

**States:** loading = options skeleton + paper skeleton at the default aspect; error = `ErrorState` `Data pohon gagal dimuat untuk poster.`; empty tree = section empty state `Pohon ini belum punya orang.` + `[Buka pohon]`.

**Motion:** changing size/orientation re-renders the paper with a crossfade of the SVG (opacity, `--dur-state`); no zoom animation.

**Acceptance:** with dark mode on, every text inside `.poster-sheet` has ≥4.5:1 against the paper (automated contrast check on the rendered sheet); the console shows no hydration warning; at A2 landscape the paper box's aspect ratio is 594/420 ±0.5%; on Uji 9 (595 people) `Seluruh pohon` on A4 reports `Terlalu kecil` and disables `Pesan cetak`; no tree card is cut at the sheet edge at 360 px.

---

### 1.9 Reuni (Paguyuban): `/trees/[treeId]/reunions` — P2 (cheap wins P1)

File `frontend/app/trees/[treeId]/reunions/page.tsx`; `.page-content`; breadcrumb `… / Reuni`. Backend already supports edit (`reunions/views.py:65` `patch`).

**Layout:**
```
Reuni (h1)                                                 [+ Rencanakan reuni] (primary)
Rencanakan acara keluarga, mis. halal bihalal, arisan, atau reuni trah tahunan, dan lihat siapa yang datang.
┌ card ──────────────────────────────────────────────────────────────────────┐
│ ┌APR┐  Halal bihalal Bani Rahman (h2 22)                         [⋯]       │
│ │12 │  Sabtu, 12 April 2027 · 10.00                                        │
│ └───┘  (pin) Rumah Pakde Darmo, Klaten  [Buka peta]                            │
│ Bawa makanan untuk arisan; narahubung Dewi.                                 │
│ 34 orang diperkirakan hadir, termasuk tamu · 20 datang · 5 mungkin · 3 tidak bisa │
│ Anda datang?  [✓ Datang | Mungkin | Tidak bisa]   Membawa tamu [−] 2 [+]    │
│ [Bagikan ke WhatsApp] [Tambah ke kalender v]                               │
│ ▸ Siapa yang datang (25)                                                   │
└────────────────────────────────────────────────────────────────────────────┘
REUNI SEBELUMNYA
 Nov 2026 · Arisan keluarga · 18 menjawab datang
```
- ⋯ (creator/owner): `Ubah reuni` (opens the form prefilled; `PATCH`), `Hapus reuni` (danger confirm `Hapus {judul}?` / `Jawaban kehadiran ikut terhapus.`).
- RSVP: SegmentedControl `aria-label="Jawaban Anda"`, check icon on the selected option, saves on change with toast `Jawaban disimpan`.
- Guest stepper: buttons `aria-label="Kurangi tamu"` / `"Tambah tamu"` (fixes "−"/"+"), 44 px; the count saves 600 ms after the last tap (timer in state; one request), fixing a request per tap.
- `Bagikan ke WhatsApp` text: `{judul}\n{event(starts_at)}\n{tempat}\n\nKonfirmasi kehadiran di Jejak Silsilah: {link reuni}` where link = `/trees/{id}/reunions#r{rid}`.
- `Tambah ke kalender` menu: `Google Calendar` (template URL `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=…&location=…&details=…`), `Unduh file kalender (.ics)` (generated client-side, `DTSTART` in UTC, 3-hour default duration).
- `Buka peta` → `https://www.google.com/maps/search/?api=1&query={tempat}`.
- Past reunions: `{n} menjawab datang` (was "{n} hadir" from the estimate).
- Form fields (dialog md / sheet): `Judul` (placeholder `mis. Halal bihalal Bani Rahman`), `Tanggal`, `Jam` (default 10.00), `Tempat`, `Keterangan` (placeholder `Apa yang perlu dibawa, pakaian, arisan, narahubung…`). `[Batal] [Simpan reuni]`.
- Locked (not Paguyuban): `EmptyState` page variant `Reuni ada di paket Paguyuban` / `Rencanakan acara, kumpulkan jawaban hadir beserta jumlah tamu untuk konsumsi, dan simpan semua reuni di satu tempat.` + owner `[Lihat paket]` / others the "Kabari pemilik" action (§1.5).
- Empty (Paguyuban, none upcoming): `Belum ada reuni mendatang` / `Rencanakan acara berikutnya dan bagikan ke grup keluarga.` (no second button; header primary is the action).
- Error: `ErrorState` (replaces the swallowed `load().catch(() => {})`, `:37`).
- Not in this phase: adult/child split, branch grouping, reminders (need backend).

**Acceptance:** tapping `+` five times quickly sends one request; the ICS opens in Google Calendar with the right local time; no `aria-label` is a bare symbol.

---

### 1.10 Panels: Galeri (Foto), Warisan, Lini masa, Tempat, Kalkulator

**Foto (`components/media/MediaGallery.tsx`) — P1.**
- Grid: `repeat(auto-fill, minmax(112px, 1fr))` phones / `minmax(160px, 1fr)` from 640, gap 8, square tiles radius `--radius-control`. The **first tile** is `+ Tambah foto` (solid 1 px `--line-strong` border, not dashed; plus icon and label) for writers with gallery entitlement.
- Upload: file input `multiple accept="image/*"`, hidden behind the tile (label for=). Each chosen file: client-side resize (longest edge 2048 px, JPEG quality 0.85, via `createImageBitmap` + canvas; skip if already smaller), then upload with a per-file progress tile (thin bar at the tile bottom, real progress via XHR `upload.onprogress`; this is a true in-progress indicator). After upload a small sheet asks `Keterangan (opsional)` placeholder `mis. Pernikahan 1962` and `Tanggal peristiwa` (date-with-precision) with `[Lewati] [Simpan]`. Fixes the 5 MB hard fail and native "Choose file" (pages §2.6; also applies to `ProfilePhotoButton.tsx:27-30`: resize instead of rejecting).
- Tap a photo → shared `components/ui/Lightbox.tsx` (one component for app and share page; created by whichever lead lands first): full-screen dark backdrop, swipe left/right, pinch zoom, caption + `dates.day(event_date)` + uploader `displayName`, close 44 px `aria-label="Tutup foto"`, delete (writers) in a ⋯ menu with confirm.
- `alt` = caption or `Foto {nama}` (never "photo").
- Delete on tiles: no hover-only ✕; delete lives in the lightbox ⋯ (touch and mouse identical).
- Locked (Gratis): the add tile becomes a locked tile (lock icon) `Galeri foto ada di paket Keluarga` + `[Lihat paket]` (owner) / `[Kabari pemilik]` (others). Existing photos stay visible (never delete data on lapse).
- Redacted: notice with lock icon, new copy `media.privacyHidden` (§0.6).
- Empty (writer): only the add tile + text `Belum ada foto. Tambahkan foto lama keluarga agar kisahnya hidup.`; empty (reader): `Belum ada foto.`
- Errors: per-file tile turns into `Gagal diunggah` + `[Coba lagi]` (no "Upload failed").

**Warisan keluarga (`components/heritage/HeritagePanel.tsx`) — P2 (recorder P1 if cheap).**
- Groups by kind with overline (`Rekaman suara`, `Cerita`, `Resep`, `Pusaka`) and icon; items as cards: title 18/600, meta `{day(date)} · {displayName}`, body (`Selengkapnya` after 6 lines).
- Audio: a custom player (play/pause 44 px button, `currentTime / duration` in `m:ss`, a seek bar `<input type="range">` styled, 44 px tall hit area); no waveform (no extra decoding work on low-end Android).
- Recorder: `[● Rekam suara]` (secondary) using `MediaRecorder` (`audio/webm` or `audio/mp4` on iOS): states `Siap merekam` → `Merekam… 0:42` (red dot + timer text; the dot may pulse, a true in-progress loop) with `[Berhenti]` → preview player + `Judul` + `[Buang] [Simpan rekaman]`. Hidden where `MediaRecorder` is unsupported (file upload remains). Paid-only like file uploads today; on Gratis the button shows a lock and `Rekaman suara ada di paket Keluarga`.
- Add form keeps the culturally exact hints (`mis. Mbah bercerita tentang merantau ke Jakarta`, `mis. Rendang buatan Nenek`, `mis. Keris peninggalan Kakek`). Kind choice is RadioCard (4 cards with icons), not a select with a disabled option.
- Empty: `Belum ada warisan keluarga.` / `Simpan cerita, resep, rekaman suara, atau benda pusaka tentang {nama}.`

**Lini masa** — specified in §1.2 (precision, auto events, form labels, button order).

**Tempat & asal (`components/places/PlacesPanel.tsx`, opened from the workspace) — P2, with the label bug P1.**
- Backend `people/views.py:492,504-507` returns `kind` **codes** instead of English display strings: event types as stored (`birth`, `marriage`, `death`, `education`, `career`, `residence`, `immigration`, `military`, `religious`, `other`) and person fields as `birth`, `origin`, `death`, `burial`. Frontend labels (ID): `lahir`, `menikah`, `wafat`, `pendidikan`, `pekerjaan`, `tinggal`, `merantau`, `dinas militer`, `keagamaan`, `peristiwa lain`, `kampung asal`, `dimakamkan`.
- Rows: place name (18/600) + `{count} orang` (text, not a badge alone), a data bar (6 px, `--accent-fill`, proportional to the largest count; no gold gradient), chips `{nama} · {label}` (up to 8, then `+{n} lainnya` expanding), each chip links to the person.
- Filter ChipGroup above: `Semua · Lahir · Kampung asal · Merantau · Dimakamkan`.
- Empty: `Belum ada tempat.` / `Isi tempat lahir, kampung asal, atau peristiwa merantau, dan tempat-tempat itu akan berkumpul di sini.`
- Map view: not in this phase.

**Kalkulator hubungan** — specified in §1.2 (PersonCombobox, defaults to "Saya", path sentence).

---
### 1.11 Blog: `/blog`, `/blog/[slug]` — P2 (keep what is good)

Files: `app/blog/page.tsx`, `app/blog/[slug]/page.tsx`, `components/blog/{BlogChrome,ArticleCard,ArticleToc,ShareButtons,ReadTracker}.tsx`, `components/blog/blog.css`. Server components stay server components; the Markdown renderer `backend/blog/markdown.py` is untouched.

**Keep:** SSR, JSON-LD (BlogPosting, Breadcrumb), RSS, sitemap, per-article OG with cover, TOC with reading position, tracked share buttons, the reader-count threshold, the end-of-article share box, `Baca juga`, the CTA band, category chips with counts.

**Change:**
- Header: `SiteHeader` `public` variant (fixes: no mobile menu below 960 px, no `Masuk` on phones; capture-public §9).
- Widths: index `.page-wide`; article head 800, prose column **680** (`--font-text` per DECISIONS.md; if DECISIONS keeps a serif for long reading it must be a text-optical-size face or have `opsz` loaded; body 18 px phones / 19 px from 1024, line-height 1.7; the article `h1` uses `--font-display` 34 px phones / 48 px from 1024).
- Remove the glow `.bl-header::before` (`blog.css:10`; a gradient glow is against the rules and is clipped into a hard edge).
- Category chips: one horizontal scroll row on phones (no 3-row wrap), `ChipGroup` single-select links with `aria-current="page"`, selected = `--accent-tint` fill + check icon (fixes white on `--forest-600` at 2.01:1 in dark).
- Share buttons: 44×44 everywhere; brand colours removed from fills (Telegram white on `#229ed9` 3.02:1, Facebook 4.23:1, `blog.css:99-108`): all share buttons are `secondary` style with the platform icon in `currentColor` and a visible label in the end box (`WhatsApp`, `Facebook`, `X`, `Telegram`, `Salin tautan`); icon-only in the byline row with `aria-label="Bagikan ke {platform}"`. Keep three share placements max (byline, TOC, end).
- Byline: `Tim Jejak Silsilah · {dayLong(published_at)} · {n} menit baca · {n} pembaca`; each segment `white-space: nowrap` so `134 pembaca` never orphans. Add `Diperbarui {dayLong(updated)}` when updated more than 1 day after publishing.
- Covers: when an article has no cover image, render a **typographic cover** (component `BlogCoverFallback`): `--accent-tint` field, the category name in `--font-display` 28 px, and the brand line motif from DECISIONS.md (the three-node mark drawn large at 8% ink); never the current "two dots and a cross" placeholder that reads as broken.
- `/blog` gets an OG image (`app/blog/opengraph-image.tsx`, 1200×630: wordmark, `Blog Jejak Silsilah`, the index h1 text).
- Contextual CTA: articles in category `Adat & kekerabatan` show the landing's kinship demo block (`KinDemo`, server-rendered shell) before the CTA band, title `Coba: apa panggilan Anda untuk mereka?`; other categories keep the generic CTA band `Mulai pohon keluarga Anda` / `Undang keluarga lewat WhatsApp, isi cabang masing-masing, dan simpan cerita leluhur untuk anak cucu. Gratis untuk 50 orang dan 4 generasi.` (numbers from `plans.py`'s Gratis via the catalog at build/revalidate time).
- Footer: `English` moves from under "Ikuti" to the footer's `Bahasa` group (landing lead's footer, shared).
- Brand strings `Silsilah` → `Jejak Silsilah` in `BlogChrome.tsx`, lede `Ditulis tim Jejak Silsilah.`
- Data (dev seed only): the seeded placeholder articles (excerpt "Paragraf pembuka.", duplicated bodies) are a fixture problem, not a design one; the blog seed gets distinct bodies so reviews aren't misled.

**Acceptance:** at 360 px the blog has a menu button that reaches Fitur/Harga/Blog/Masuk; no element in `blog.css` uses `radial-gradient`; every share button ≥44 px with ≥4.5:1 label/icon contrast; `/blog` HTML has `og:image`.

---

### 1.12 404, error and state screens — P1 (404 is P0)

One component `components/ui/states/StateScreen.tsx` (page variant of Empty/Error): line illustration 200×150 (brand line style, DECISIONS.md), title display 28/36, body 16–18 px `--ink-muted` max 52ch, actions (primary + quiet), inside `.page-narrow`, vertically placed at 12vh from the header (not centred in 70vh).

**`app/not-found.tsx` (new)** — header `public`; `<title>Halaman tidak ditemukan · Jejak Silsilah</title>`; HTTP 404; `robots: noindex`:
- Title `Halaman tidak ditemukan`
- Body `Tautan ini mungkin salah ketik, sudah dipindahkan, atau dihapus.`
- Actions: `[Ke beranda]` (primary → `/`) · `[Buka Pohon saya]` (quiet → `/trees`) · `[Baca blog]` (quiet → `/blog`).
- EN: `Page not found` / `This link may be mistyped, moved or deleted.` / `Go to home` / `Open my trees` / `Read the blog`.
- `app/blog/[slug]/page.tsx:80` `notFound()` uses this page (with a blog-specific body `Artikel ini tidak ditemukan atau belum terbit.` via `app/blog/[slug]/not-found.tsx`).

**`app/error.tsx`** (keep stale-build reload and `sendBeacon` reporting, `lib/report-error.ts:16-27`): header `focused`; copy moves into the dictionary:
- Title `Maaf, halaman ini gagal dimuat`
- Body `Kami sudah mencatat masalahnya. Data keluarga Anda aman.`
- Actions `[Coba lagi]` (primary, `reset()`) · `[Ke Pohon saya]` (quiet → `/trees`).
- Stale build: title `Memuat versi terbaru…`, body `Jejak Silsilah baru saja diperbarui.` (no buttons; it reloads itself once).

**`app/global-error.tsx`**: same copy, inline light palette literals allowed (last resort), system font stack, `[Muat ulang]`.

**Shared app states** (used inside pages, built with StateScreen/ErrorState):

| Case | Title | Body | Actions |
|---|---|---|---|
| No access to a tree (403) | `Anda belum punya akses ke pohon ini` | `Minta kode undangan kepada pemilik pohon.` | `[Ke Pohon saya]` · `[Punya kode? Gabung]` → `/join` |
| Tree not found (404) | `Pohon tidak ditemukan` | `Mungkin pohon ini sudah dihapus oleh pemiliknya.` | `[Ke Pohon saya]` |
| Offline | `Tidak ada koneksi internet` | `Periksa sinyal atau Wi-Fi Anda, lalu coba lagi.` | `[Coba lagi]` |
| Session expired | (redirect, §0.7) | | |

**Acceptance:** `curl -s -o /dev/null -w "%{http_code}" localhost:3100/tidak-ada` → 404 and the HTML contains `Halaman tidak ditemukan`; no "galat" string remains in `frontend/`.

---

### 1.13 Backoffice: `/staf/*`, `/staf/bantuan/[id]` — P2 (light touch; contrast and phone nav P1)

Files: `app/staf/(shell)/layout.tsx`, `components/staff/ui.tsx`, `components/staff/staff.css`, pages under `app/staf/(shell)/`. It is the most coherent surface today (capture-public §11); only align it with the system.

- Shell: sidebar per §0.1 (240 px ≥1024; top bar + left sheet below, restoring `Ke aplikasi` and the theme control on phones; `staff.css:250-259`).
- Pages use `.page-wide` (1200; the blog editor may stay 1400) and `PageHeader` (title `--font-display` 28/36 instead of the custom clamp).
- Selection: range tabs `7 hari | 30 hari | 90 hari` → `SegmentedControl` (selected = `--surface` thumb + weight, not a black pill). Filters → `ChipGroup` with `aria-pressed` (not `role="tab"`). Counts stay in the chips.
- Labels: group labels and table headers 12 px minimum (no 10–10.5 px), overline style.
- Contrast fixes: `.st-state.scheduled` gold text 2.63:1 (`staff.css:39-40`) → `--pending-ink` on `--pending-tint` with clock icon; `.support-flag` 2.54:1 (`globals.css:2689`) → same pending pair; `.bo-pill.gold` → `--brass-ink` on brass tint verified ≥4.5:1.
- KPI tiles: numbers in `--font-ui` with `font-variant-numeric: tabular-nums` 32 px/600 (not the serif); delta line `sebelumnya {n}` in `--ink-muted` with an arrow icon (`trending-up`/`trending-down`/`minus`) + text `naik {x}%` / `turun {x}%` / `sama` (direction in words, never only green).
- "Perlu Anda": rows with nothing to do show a check icon and no `[Buka]` button (`Tidak ada transfer menunggu` ✓); rows with work show `[Buka]` (secondary sm).
- Search placeholders fit (`Nama, username atau email` is truncated today): inputs min-width 320 px from 1024; placeholder shortened to `Cari nama atau email`.
- `window.confirm` in the blog editor (`blog/[id]/page.tsx:171`) → `ConfirmDialog`.
- Dates: `stamp()` with ` WIB` (Asia/Jakarta) everywhere in staff.
- `/staf/bantuan/[id]` inherits the share view, which becomes Indonesian by default (§0.9); its support banner stays (pending pair, ≥4.5:1).
- Not changed: information architecture, the redaction rules, the support-session flow, the audit log, the funnel and chart content.

**Acceptance:** at 390 px, `Ke aplikasi` is reachable in two taps; automated contrast over `/staf`, `/staf/pohon`, `/staf/pengguna` reports no text below 4.5:1.

---

### 1.14 New legal routes: privacy, terms, contact — P1 [PARTLY VOID → DECISIONS §11.23: route set (refund page and EN routes added)]

Routes (server components, static, `public` header, landing footer, **indexable**, added to `app/sitemap.ts`, `lib/seo.ts` metadata with canonical + hreflang pairs):

| ID route | EN route | Title (ID / EN) |
|---|---|---|
| `/privasi` | `/en/privacy` | `Kebijakan privasi` / `Privacy policy` |
| `/ketentuan` | `/en/terms` | `Syarat dan ketentuan` / `Terms of service` |
| `/kontak` | `/en/contact` | `Hubungi kami` / `Contact us` |

Files: `app/privasi/page.tsx`, `app/ketentuan/page.tsx`, `app/kontak/page.tsx`, `app/en/privacy/page.tsx`, `app/en/terms/page.tsx`, `app/en/contact/page.tsx`; copy in `frontend/lib/legal-copy.ts` (ID and EN objects, like `landing-copy.ts`). Layout `.page-content` with a 680 px prose column, `PageHeader` (overline `Jejak Silsilah`, title, subtitle `Berlaku sejak {{OWNER_EFFECTIVE_DATE}}`), an on-page TOC on ≥1024 (reuse `ArticleToc`). Footer links: the landing lead adds `Privasi`, `Ketentuan`, `Kontak` to the footer `Bantuan` group (`lib/landing-copy.ts` footer).

Every legal page starts with a visible draft banner in staging (`{{OWNER_` check, §Conventions): `Draf: wajib ditinjau pemilik dan penasihat hukum sebelum terbit.`

**`/privasi` sections** (headings exact; body sentences describe only what the product does today; the owner/lawyer completes the rest):
1. `Siapa kami` — `Jejak Silsilah dikelola oleh {{OWNER_LEGAL_NAME}}, {{OWNER_ADDRESS}}. Untuk pertanyaan privasi, hubungi {{OWNER_EMAIL}}.`
2. `Data yang kami simpan` — account data (nama, email, username, cara masuk Google bila dipakai); data pohon yang Anda dan kerabat isi (nama, tanggal, tempat, foto, cerita, rekaman); data pembayaran (jumlah, status, nama dan email pembayar patungan; kartu/rekening diproses oleh penyedia pembayaran); data teknis (catatan galat browser, waktu terakhir aktif).
3. `Untuk apa data dipakai` — menjalankan pohon keluarga, mengirim email undangan dan pemberitahuan usulan, memproses pembayaran dan pengiriman cetakan, keamanan.
4. `Kerabat yang masih hidup` — `Tanggal lahir, foto, dan kontak orang yang masih hidup disembunyikan dari Pembaca dan dari tautan berbagi. Nama tetap terlihat di tautan berbagi.`
5. `Siapa yang bisa melihat pohon Anda` — anggota sesuai peran (Pemilik, Kontributor, Pembaca); tautan berbagi bisa dicabut kapan saja; staf hanya melihat jumlah dan metadata, dan membuka isi pohon hanya untuk bantuan dengan alasan tercatat (sesi 30 menit, tampilan Pembaca).
6. `Pihak lain yang memproses data` — `{{OWNER_PROCESSORS}}` (penyedia pembayaran, server, email, penyimpanan foto).
7. `Hak Anda` — akses, perbaikan, ekspor (GEDCOM, gratis di semua paket), penghapusan; reference to UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (`{{OWNER_PDP_STATEMENT}}`).
8. `Penyimpanan dan penghapusan` — `Jika paket berakhir, data tidak dihapus.` + `{{OWNER_RETENTION_POLICY}}`.
9. `Perubahan kebijakan` — `{{OWNER_CHANGE_NOTICE}}`.

**`/ketentuan` sections:** `Layanan`, `Akun Anda`, `Isi pohon keluarga dan tanggung jawab`, `Paket dan pembayaran` (per pohon; patungan; `{{OWNER_REFUND_POLICY}}`), `Pesanan cetak` (`{{OWNER_SHIPPING_RULE}}`, `{{OWNER_DELIVERY_ESTIMATE}}`), `Yang tidak boleh dilakukan`, `Penghentian layanan`, `Batas tanggung jawab` (`{{OWNER_LIABILITY}}`), `Hukum yang berlaku` (`{{OWNER_GOVERNING_LAW}}`), `Kontak`.

**`/kontak`:** title `Hubungi kami`, subtitle `Kami membalas pada {{OWNER_HOURS}}.`; three rows (each a 56 px link row with icon): `WhatsApp` → `https://wa.me/{{OWNER_WA}}` (button `Chat lewat WhatsApp`, primary: the page's one filled button), `Email` → `mailto:{{OWNER_EMAIL}}`, `Alamat` `{{OWNER_ADDRESS}}`. Below: `Pertanyaan yang sering diajukan` links to `/#tanya`. No contact form (no backend for it).

**Acceptance:** the six routes return 200 with `<html lang>` matching, canonical and hreflang alternates; the sitemap lists them; a CI test fails a production build if any `{{OWNER_` remains.

---

### 1.15 Akun saya: new route `/akun` — P1 (small)

Why: names everywhere depend on `first_name` (§0.5), and there's no place to set it; language/theme are buried. File `app/akun/page.tsx`, `.page-narrow` (560); header `app`; noindex (add `/akun` to `NOINDEX_PATHS` in `next.config.js`).

Sections (cards):
1. `Nama Anda` — fields `Nama depan`, `Nama belakang (opsional)`, helper `Nama ini tampil untuk keluarga di usulan, kisah, dan undangan.`, `[Simpan]` (primary). Backend: `PATCH /api/auth/me/` accepting `first_name`, `last_name` (new small view in `backend/accounts/views.py`).
2. `Masuk` — `Email: {email}` · `Username: {username}` · `Google: Terhubung` / `Tidak terhubung` (text). Password change: out of scope here (login lead owns password reset).
3. `Tampilan` — `Bahasa` SegmentedControl; `Tema` SegmentedControl (if kept).
4. `Keluar` (danger secondary).

Registration (login lead): ask `Nama Anda` at sign-up so `first_name` is filled from day one.

---
## 2. Every route: priority and effort

Effort: S ≤ 1 day, M 2–4 days, L 5+ days for one agent, including tests. "Owner" = which round-2 lead specifies it (this spec = Pages).

| Route | Owner | Priority | Effort | What changes (summary) |
|---|---|---|---|---|
| `/` | Landing | — | — | (landing spec) adopts `SiteHeader public`, register "Anda", footer legal links, `PlanCompare` |
| `/en` | Landing | — | — | as above, EN |
| `/login` | Share/join/login | — | — | (their spec) `focused` header, "Anda", ask `Nama Anda` at sign-up, password reset |
| `/join`, `/join/[token]` | Share/join/login | — | — | (their spec) `focused` header, language control, "Anda" |
| `/share/[token]` | Share/join/login | — | — | (their spec) shares `Lightbox`, dates, register |
| `/trees/[treeId]` (workspace) | Tree | — | — | (tree spec) honours `?p=`, `?usulan=`, `?panel=`, `?mulai=`; removes members/usulan modals; writes `jejak:lastTrees` |
| `/trees` | Pages | **P1** (copy bugs **P0**) | M | §1.1 cards with attention, "Perlu perhatian", "Minggu ini di keluarga", create dialog with naming chips and `Mulai dari`, empty state, greeting |
| `/trees/[treeId]/person/[id]` | Pages | **P1** | L | §1.2 5 tabs, phone hero, structured Keluarga tab (needs D1), human history, timeline precision, Kenangan |
| `/trees/[treeId]/anggota` (new) | Pages | **P1** | M | §1.3 members page with tabs, invite sheet, WA text |
| `/trees/[treeId]/usulan` (new) | Pages | **P1** | M | §1.4 review queue page, button hierarchy, human history, email links |
| `/trees/[treeId]/billing` | Pages | **P1** (meter bug **P0**) | L | §1.5 usage meters incl. Generasi, `PlanCompare` with Gratis, Indonesian product names, non-owner actions, patungan list, history table |
| `/trees/[treeId]/print` | Pages | **P1** (dark mode + hydration **P0**) | L | §1.8 poster studio, paper tokens, size math, 3-step order with Indonesian address, status chips |
| `/trees/[treeId]/reunions` | Pages | **P2** (edit, WA, calendar, maps, stepper **P1**) | M | §1.9 |
| `/pay/[token]` | Pages | **P1** (metadata/OG **P0**) | M | §1.6 server metadata + OG, benefits, anonymous, last-contribution fix, formatted amount |
| `/pay/[token]/opengraph-image` (new) | Pages | **P1** | S | §1.6 progress card |
| `/checkout/[orderId]` | Pages | **P1** | M | §1.7 structured transfer fields with copy buttons, QRIS, WA confirm, status |
| `/akun` (new) | Pages | **P1** | S | §1.15 name, sign-in info, language/theme |
| `/blog` | Pages | **P2** | M | §1.11 public header with menu, chips row, no glow, fallback covers, OG image |
| `/blog/opengraph-image` (new) | Pages | **P2** | S | §1.11 |
| `/blog/[slug]` | Pages | **P2** | M | §1.11 prose face/width, share buttons 44 px and contrast, byline, contextual CTA |
| `/blog/rss.xml` | Pages | **P2** | S | brand string only |
| `/privasi`, `/ketentuan`, `/kontak` (new) | Pages | **P1** | M | §1.14 (copy needs `{{OWNER_…}}` values) |
| `/en/privacy`, `/en/terms`, `/en/contact` (new) | Pages | **P1** | S | §1.14 EN |
| `not-found` (new `app/not-found.tsx`, `app/blog/[slug]/not-found.tsx`) | Pages | **P0** | S | §1.12 |
| `error`, `global-error` | Pages | **P1** | S | §1.12 copy, header, actions |
| `/staf` shell (`(shell)/layout.tsx`) | Pages | **P1** | S | §1.13 phone top bar + sheet, sidebar tokens |
| `/staf` (Ringkasan), `/staf/pengguna`, `/staf/pengguna/[id]`, `/staf/pohon`, `/staf/pohon/[id]`, `/staf/pembayaran`, `/staf/cetak`, `/staf/paket`, `/staf/sistem` | Pages | **P2** (contrast **P1**) | S each | §1.13 SegmentedControl/ChipGroup, KPI numerals, "Perlu Anda" rows, WIB stamps; `/staf/cetak` shows the new address and poster options |
| `/staf/blog`, `/staf/blog/[id]` | Pages | **P2** | S | §1.13 ConfirmDialog instead of `window.confirm`, controls |
| `/staf/bantuan/[id]` | Pages + Share | **P2** | S | §1.13 Indonesian default, banner contrast |
| `app/sitemap.ts` | Pages | **P1** | S | add legal routes (ID + EN) |
| `next.config.js` `NOINDEX_PATHS` | Pages | **P1** | S | add `/akun` (new private route); `/trees/:path*` already covers `anggota`, `usulan` |

Shared work this spec depends on (build first; most are owned jointly with DECISIONS.md):

| Item | Priority | Effort | Section |
|---|---|---|---|
| Default locale `id` everywhere + cookie | **P0** | S | §0.9 |
| Register "Anda" + "Pembaca" rename + test | **P0** | S | §0.6 |
| `humanizeError` + `ApiError` parsing + 401 redirect | **P0** | M | §0.7 |
| `lib/dates.ts` + `DateText` + tests (fixes print hydration) | **P0** | S | §0.5 |
| Input 16 px rule | **P0** | S | §0.4 |
| `SiteHeader` (3 variants) + staff phone nav | **P1** | M | §0.1 |
| `Button`, `SegmentedControl`, `Tabs`, `ChipGroup`, `RadioCard`, `Switch`, `PersonCombobox` | **P1** | M | §0.3, §0.4 |
| `Dialog` (sheet below 640) + `ConfirmDialog` + Toast restyle | **P1** | M | §0.8 |
| `EmptyState`, `Skeleton`, `ErrorState`, `StateScreen` | **P1** | S | §0.7, §1.12 |
| `PageHeader`, page width classes, breakpoints module | **P1** | S | §0.2, §0.10 |
| `Lightbox` (shared with share page) | **P1** | M | §1.10 |
| Backend: `last_activity_at`, Indonesian product names + description migration, `payer_anonymous`, last-contribution rule, structured bank settings, `PrintOrder` address/options fields, place `kind` codes, `PATCH /auth/me/`, email links to `/usulan` and `/anggota` | **P1** | M | §1.1, §1.5–§1.8, §1.10, §1.15 |
| Backend (model lead): family endpoint D1 with D3/D4/D6, S1, S2 | **P1** | L | §1.2 (blocks the Keluarga tab) |

---

## 3. Build order for the executing agent

1. **P0 batch** (one PR each, in this order): `lib/dates.ts` (fixes print hydration) → billing meter rule (limit `0` vs `null`) + Generasi meter → print sheet paper tokens → `app/not-found.tsx` → register/"Pembaca" strings + test → `/pay` metadata/OG → dashboard copy bugs (empty text, greeting) → default locale `id` (coordinate with the share/login lead, one PR) → `humanizeError` + 401.
2. **System components** (§0): breakpoints + widths + PageHeader → Button → selection controls → Dialog/sheet + ConfirmDialog + Toast → states → SiteHeader (migrate pages one by one; delete `TopBar` last).
3. **Pages P1**: `/trees` → billing (+ backend product names) → pay → checkout → anggota → usulan (+ email links) → print studio → person page (Keluarga tab last, after D1 lands) → akun → legal → staff shell.
4. **P2**: reunions remainder, blog, staff pages, heritage recorder, places filters.

Each PR: screenshots at 360×800 and 1440×900 (light and, if kept, dark) via `S/stack/tools/shot.cjs`, the acceptance checks of its section, `npm run lint`, `npm test`, backend `pytest` for backend changes. A PR touches only the files its section names plus the shared component it introduces.

---

## 4. Contracts with the other leads (must match their specs) [PARTLY VOID → DECISIONS §11.8, §11.28, §9.2: breakpoints, storage key, Usulan entry]

- **Tree/workspace lead:** URL params `?p={personId}` (select + centre), `?usulan={crId}` (highlight ghost), `?panel=bagikan|arsip` (open that panel), `?mulai=saya|leluhur` (guided start mode, claims "me" at the end); `localStorage["jejak:lastTrees"]` (array of tree ids, most recent first, max 20) written on workspace open; the workspace's `Anggota` and `Usulan` entries navigate to the new routes; the poster uses `computeTreeLayout` / `computePedigreeLayout` unchanged plus a static print card; breakpoints 640/1024/1280; relationship edit forms are importable components (`MarriageForm`, `ChangeParentsForm`, `RelationshipForm`) so the person page can open them in a `Dialog`.
- **Model/editor lead:** family endpoint D1 shape (with `kind`, `order`, `status`, `other_parent`, `elder`, `twin`, `side`, sibling classes, in-laws, `alternatives`), S1 date precision on marriages, S2 `nonbio_kind`; `FIELD_LABELS` must cover any new Person field (CLAUDE.md checklist gains `FIELD_LABELS` in `lib/changes.ts`).
- **Share/join/login lead:** the `focused` and `public` header variants; `Lightbox`; "Anda"; `Nama Anda` at sign-up; password reset; Indonesian default.
- **Landing lead:** `public` header with the menu sheet; `PlanCompare` (catalog-driven); footer `Privasi · Ketentuan · Kontak`; "Anda" in `landing-copy.ts`.
- **DECISIONS.md:** values for every token named here; fonts (`--font-display`, `--font-ui`, `--font-text`); whether dark mode stays (affects the `Tampilan` rows); icon stroke; the line-illustration style for EmptyState/StateScreen and the blog fallback cover; the brand name string.

## 5. Open questions for the owner [PARTLY VOID → DECISIONS §10: answered]

1. Values for `{{OWNER_LEGAL_NAME}}`, `{{OWNER_ADDRESS}}`, `{{OWNER_EMAIL}}`, `{{OWNER_WA}}`, `{{OWNER_HOURS}}`, `{{OWNER_EFFECTIVE_DATE}}`, `{{OWNER_PROCESSORS}}`, `{{OWNER_PDP_STATEMENT}}`, `{{OWNER_RETENTION_POLICY}}`, `{{OWNER_CHANGE_NOTICE}}`, `{{OWNER_LIABILITY}}`, `{{OWNER_GOVERNING_LAW}}`, and the payment settings (`BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `QRIS_IMAGE_URL`, `PAYMENT_WHATSAPP`).
2. Refund policy for cancelled patungan and for prints (`{{OWNER_REFUND_POLICY}}`).
3. Print shipping: included or extra, and delivery estimate (`{{OWNER_SHIPPING_RULE}}`, `{{OWNER_DELIVERY_ESTIMATE}}`).
4. Paguyuban: keep self-serve `Bayar sekarang` next to `Tanya dulu lewat WhatsApp` (this spec), or contact-only?
5. Role name "Kontributor": keep (this spec), or a plainer word such as "Pengisi"?
