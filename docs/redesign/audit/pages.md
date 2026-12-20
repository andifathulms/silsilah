# Silsilah: audit of every page except the landing page and the tree workspace

Scope: every route and person panel listed in the brief. The landing page (`components/landing/*`, `/`, `/en`) and the tree workspace (`app/trees/[treeId]/page.tsx`, `components/tree-view/*`) belong to other agents. I mention them only where one of these pages depends on them (the share page reuses `TreeView`, `BottomSheet` and `.ws-panel`).

Method: a static read of the code at `06f6167` (main). No dev server was running, and starting `next dev` would rewrite `frontend/AGENTS.md` and `.next`, which this stage forbids, so nothing here comes from screenshots. Contrast ratios were computed with the WCAG 2.x formula (script: `(the design session's scratch folder, not in the repo)/tools/contrast.py`).

Paths are relative to `` unless noted. `globals.css` means `frontend/app/globals.css`. "ID" means the Indonesian dictionary, "EN" the English one.

---

## 0. The ten facts that matter most (read this first)

1. **First-time visitors see the whole app in English, and on a phone they can't switch it on the share page.** `I18nProvider` starts at `"en"` and only reads `localStorage.silsilah_locale` (`frontend/lib/i18n.tsx:1292-1302`). `proxy.ts:8` marks only `/` and `/blog*` as `id`, so every other route renders `<html lang="en">`. The landing's `LangSwitch` saves the locale only when it is clicked (`components/landing/LangSwitch.tsx:20`). So: Indonesian landing → "Mulai gratis" → an English `/login`. A relative who opens a share link in WhatsApp gets "Family tree / Open the family tree / How am I related to …?", and `LangToggle` is `hide-sm` on the share header (`components/share/ShareView.tsx:220`, hidden at ≤820px by `globals.css:1910-1913`). No other control on that page changes language, so a phone visitor is stuck in English. `/join/[token]` has no language control on any device.
2. **API errors reach users as raw English, or as raw JSON.** `lib/api.ts:123-128` shows `data.detail || JSON.stringify(data)`. A wrong password shows `{"non_field_errors":["Invalid credentials."]}` in the red box on `/login` (backend `accounts/serializers.py:40`, DRF `LANGUAGE_CODE = "en-us"` at `backend/silsilah/settings.py:122`). A taken username or email shows `{"username":["A user with that username already exists."]}`. Not-found pages show "Not found.". There is no 401 → login redirect.
3. **The share page link preview doubles a word.** The share metadata title is `` `Pohon Keluarga ${s.tree_name}` `` (`app/share/[token]/page.tsx:17`), and the suggested tree name is "mis. Keluarga Rahman" (`lib/i18n.tsx:691`). Most trees therefore preview as **"Pohon Keluarga Keluarga Rahman"**. The same doubling appears in `spub.waText` ("{name} di pohon keluarga {tree}") and on the patungan page ("untuk pohon keluarga" + name).
4. **The share page is a client-only render.** The server already fetches the summary for metadata (`fetchShareSummary`), but `ShareView` paints a logo with "Loading…" (in English) and fetches everything again before the cover appears (`ShareView.tsx:146-152`).
5. **"Bagaimana saya bersaudara?" is the best hook in the product, but it is buried and incomplete.** On phones it sits below the family chips inside a 176px-peek bottom sheet (`PublicProfile.tsx:113`). Anyone related by marriage (tante/om by marriage, mertua, ipar, menantu, step-parents) gets "tidak punya hubungan darah dengan Anda di pohon ini" (`lib/share-family.ts:203-237`: only blood plus a direct spouse). Siblings are "saudara laki-laki/perempuan", never kakak/adik.
6. **The billing page tells every free user they have unlimited contributors.** `Meter` treats `max = 0` as unlimited: `max ? format(max) : unlimited` (`app/trees/[treeId]/billing/page.tsx:312,319,330`). Gratis has `max_editors=0` (`backend/billing/plans.py:52`), so the page shows "Kontributor 0 / Tanpa batas" with a 6% bar. The generation limit (4 on Gratis, the most likely one to bite) has no meter at all.
7. **Mixed register on the same screen.** Strings in `lib/i18n.tsx` use "kamu/-mu" (11 "kamu", 24 "-mu" forms). `lib/i18n-collab.ts` and `lib/i18n-share.ts` use only "Anda" (44 and 11 uses, no "kamu"). The join card shows "KAMU DIUNDANG" above "Yang mana Anda?". The login card says "Buat akun kamu", then "…kata sandi Anda".
8. **Inputs are 15px**, so iOS Safari and WKWebView (WhatsApp on iPhone) zoom in on focus. `input, select, textarea { font-size: var(--t-md) }` is 0.9375rem (`globals.css:324-336`, token at `:92`). This hits login, join, pay, the kinship search and every form.
9. **There is no branded 404 and no password reset.** No `app/not-found.tsx` exists, so `notFound()` in `app/blog/[slug]/page.tsx:80` and unknown URLs show Next's default English 404. Nothing in `lib/api.ts` or the UI resets a password, and login is by username only.
10. **The brand isn't the brand.** The product lives at jejaksilsilah.id, but "Jejak" appears nowhere in the code. `SITE_NAME = "Silsilah"` (`lib/site.ts:7`). The manifest says "Silsilah — Family Trees" with an English description and an old background `#f3ede2` (`public/manifest.webmanifest`). The default `<title>` is "Silsilah: Your family's story, beautifully mapped" (`app/layout.tsx:25`).

---

## 1. System-level findings (they affect every page below)

### 1.1 Language and locale
- Default locale is `"en"` (`lib/i18n.tsx:1293`), with no `navigator.language` or Accept-Language detection. SSR always renders English for client pages.
- `proxy.ts:5-12` documents the choice: "app pages keep the app's default ("en", switched on the client)". The audience is Indonesian, so the default should be `id` everywhere, with English opt-in. Persist the choice in a cookie as well as localStorage so SSR and `<html lang>` match.
- Root metadata is English: title "Silsilah: Your family's story, beautifully mapped", description "Build a living family tree with the people you love…" (`app/layout.tsx:24-29`). `/join/[token]` and `/pay/[token]` set no metadata of their own (both are `"use client"` pages), so **their WhatsApp previews use this English title and description**. Invites and patungan links are both sent through WhatsApp.
- Hard-coded English in Indonesian flows:
  - `ThemeToggle` "Switch to light theme" / "Switch to dark theme" (`components/ThemeToggle.tsx:26`)
  - `Modal` close `aria-label="Close"` (`components/Modal.tsx:64`)
  - `LangToggle aria-label="Language"`
  - breadcrumb `aria-label="Breadcrumb"`
  - "Failed to create tree" (`app/trees/page.tsx:191`), "Failed to load person" (`person/[id]/page.tsx:142`), "Failed to load billing" (`billing/page.tsx:42`)
  - "Upload failed" and `alt="photo"` (`MediaGallery.tsx:71,104`)
  - "Failed to load links", "Failed to create link", `window.prompt("Copy this link:")` (`ShareLinksPanel.tsx:40,64,75`)
  - "Not found" (`checkout/[orderId]/page.tsx:31`), "Something went wrong" (`login/page.tsx:45`)
  - `aria-label="−"` and `"+"` (`reunions/page.tsx:247,251`)
  - `"Request failed: …"` and `"Share not found (…)"` (`lib/api.ts:71,127`)
- English strings from the backend shown in Indonesian UI:
  - Product names "Keluarga · 1 year", "Paguyuban 500 · 1 year", "Family tree poster · A2" (`backend/billing/plans.py:89-105`). They appear in payment descriptions "Keluarga · 1 year — Keluarga Rahman" (`backend/billing/views.py:97,176,299`), on the patungan eyebrow, in the split-modal title "Patungan Keluarga · 1 year dengan keluarga", and in billing history and checkout.
  - Places "Birth", "Home village", "Death", "Grave" and `get_type_display()` labels (`backend/people/views.py:492,504-507`), rendered as "Siti · Home village" (`components/places/PlacesPanel.tsx:41`).
  - DRF messages ("Invalid credentials.", "Not found.", "This field is required.").
- The staff backoffice is hard-coded Indonesian with no i18n. The app defaults to English. Staff therefore see an Indonesian sidebar beside an English share view in `/staf/bantuan`, whose support banner is Indonesian (`ShareView.tsx:139-141,188,201-203`).

### 1.2 Register (kamu vs Anda) and literal translations
- **"kamu/-mu" (i18n.tsx):** "Pohon keluarga kamu", "Buat akun kamu", "Lanjutkan dari mana keluargamu berhenti.", "Mulai ceritakan milikmu.", "Kamu diundang", "{who} mengundangmu", "Nama kamu", "Kamu datang?", "Pesanan cetak kamu", "pohonmu", "jumlahmu", "Buat milikmu", "— mulai pohon keluargamu gratis."
- **"Anda" (i18n-collab, i18n-share):** "Yang mana Anda?", "Ini Anda", "Bagaimana saya bersaudara dengan {name}?", "Pilih nama Anda sekali, setiap profil akan menjawabnya.", "Keluarga Anda belum punya pohon? Mulai gratis", "Buat pohon keluarga Anda".
- The landing copy (`lib/landing-copy.ts`) is mostly "-mu" (about 30 forms, 1 "Anda"). The blog CTA uses "Anda" ("Mulai pohon keluarga *Anda*", `components/blog/BlogChrome.tsx:36`).
- **Recommendation:** use "Anda" app-wide. This audience spans grandparents to grandchildren, and the newest and most public surfaces (share, collab) already use it. Keep a warm tone with sentence-level warmth ("Selamat datang kembali, Andi"), not with "kamu". Record the decision in the design doc.
- Literal translations to rewrite:

  | Current | Problem | Proposed |
  |---|---|---|
  | "Lanjutkan dari mana keluargamu berhenti." | calque of "pick up where your family left off" | "Lanjutkan menyusun pohon keluarga Anda." |
  | "Mulai ceritakan milikmu." | calque of "start telling yours" | "Mulailah menuliskan kisah keluarga Anda." |
  | "Privat secara bawaan" | calque of "private by default" | "Privat sejak awal" |
  | "Penonton" (viewer role) | means "audience/spectator" | "Pembaca" (or "Hanya lihat") |
  | "Selamat siang" for 12:00–17:59 (`app/trees/page.tsx:34-36`) | Indonesian uses sore from about 15:00 | add "Selamat sore" (15–18) |
  | "Halaman ini mengalami galat…" (`app/error.tsx:29`) | "galat" is jargon | "Maaf, halaman ini gagal dimuat. Kami sudah mencatatnya. Data Anda aman." |
  | "Saudara tiri" for half siblings (`panel.halfSiblings`, `panel.halfShort: "tiri"`) | in everyday Indonesian "tiri" means step-sibling | "Saudara seayah" / "Saudara seibu" (computed from the shared parent's gender) |
  | "saudara laki-laki / perempuan" (`rel.brother/sister`) | stiff; Indonesian is age-relative | "kakak/adik laki-laki" by birth order or date, "saudara" only when unknown |

### 1.3 Raw API errors and missing error plumbing
- `request()` (`lib/api.ts:107-133`) throws `ApiError(data.detail || JSON.stringify(data))`. No component maps field errors to inputs, translates messages, or handles 401/403 (an expired token shows "Invalid token." instead of returning to `/login`).
- Pages render the message straight into `.error` boxes (`globals.css:454-462`) or toasts.
- **Fix:** add a single `humanizeError(err, t)` that maps status codes and DRF field errors to Indonesian copy, attaches field errors under fields, and redirects to `/login?next=…` on 401.

### 1.4 Mobile ergonomics (phones, often older users)
- **iOS zoom:** inputs are 15px (`globals.css:328`). All inputs should be ≥16px (the sibling `nusantara-academy/DESIGN.md` §3 already sets "never below 16 on mobile inputs (prevents iOS zoom)").
- **Touch targets below 44px:**
  - `button.sm` 30px (`globals.css:300-301`), `.icon-btn.sm` 30×30 (`:313`)
  - `.person-chip-main` 28px (`:1184-1198`), `.pd-edit` 26px, `.chip-btn` 30px, `.sp-chip` 32px, `.tree-ctrl` 32px
  - `.toast-close` 28px, `.media-del` 28px, `.lang-toggle button` about 24px tall
  - `.bl-share-btn` 38px, `.kin-hits button` 38px, `.st-tab` 34px
- **Text too small for elders:** `--t-2xs` 11px on badges and counts, `.media-cap` and `.share-link-url` 0.72rem (11.5px), `--t-xs` 12px used for most meta. Meta should be ≥13px on phones, body ≥16px.
- **Modals don't become sheets on phones.** `.modal-overlay` uses `padding: 8vh 1rem 2rem` with `align-items: flex-start` (`globals.css:1689-1702`), so every dialog (create tree, plan split, print order, reunion form, share sheet) is a floating card on a phone. A real `BottomSheet` exists (`components/ui/BottomSheet.tsx`) but only the workspace and share page use it.
- **Native file inputs everywhere** (`MediaGallery.tsx:125`, `FactsPanel.tsx:186`, `HeritagePanel.tsx:172-178`). The browser renders and localizes the "Choose file" button; it is unstyled and offers no drag/drop, preview or progress.
- **Very long native selects:** `RelationshipCalculator.tsx:55-69` (all people), `ShareLinksPanel.tsx:144-154` (all people). A 500-person tree becomes an unsearchable picker, and same-name people can't be told apart.

### 1.5 Brand and typography as these pages use them
- **Fonts:** `Fraunces` (display serif; `axes: ["SOFT"]`, normal and italic) plus `Inter` (UI) via `next/font/google` (`app/layout.tsx:9-20`).
  - `opsz` is not requested, so `font-optical-sizing: auto` on headings (`globals.css:197`) does nothing. Blog prose at 18.4px (`blog.css:74`), card titles and the 28px h1s all use one fixed optical size.
  - **Recommendation:** request `axes: ["SOFT","opsz"]`, or use a text serif for long prose.
  - Inter is the generic default. For a product aimed at Indonesian families, Plus Jakarta Sans (designed in Indonesia, already the sibling's only family) is a credible replacement for the UI face, keeping Fraunces as the heritage voice. This is a designer decision; record it either way.
- **OG fonts** are fetched from Google at render time with a 3s timeout and fall back to the built-in sans (`lib/og-image.tsx:9-28`). WhatsApp caches the first preview it fetches, so a fallback render can stick. Bundle static TTFs in the repo (the sibling uses `web/src/lib/og-fonts/`).
- **Four golds in use:**
  - `--gold-400 #d8b566` (light) / `#e0c079` (dark), `globals.css:26,131`
  - `#e0c079` hard-coded on the share cover (`:2626,2637,2649`)
  - `#e0b84c` in the share OG card (`app/share/[token]/opengraph-image.tsx:12`), the blog OG and the login glow `rgba(224,184,76,.28)` (`globals.css:1752`); `TreeArt` (`login/page.tsx:239,248`)
  - `--gold-500 #c19a45`
  - **Recommendation:** pick one brass for fills and one text-safe brass (`#8a6420`, 5.35:1 on white).
- **Theme colour** `#14503a` (`app/layout.tsx:44`) is a mid-green that is not a token (between `--forest-800 #0f3d2b` and `--forest-700 #16563d`). The manifest `background_color #f3ede2` is the v1 cream, not `--bg #f6f5f0`.

### 1.6 Dark mode
- Tokens cover dark mode well (`globals.css:115-174`), with these exceptions:
  - **Print sheet bug:** `.print-sheet { background: #fff }` (`globals.css:1331-1339`) while its text uses `var(--ink)`, which is `#e9eee6` in dark mode. The header is 1.18:1 (unreadable), and printing in dark mode prints light text.
  - The Google button is always `theme: "outline"` (white), even in dark mode (`GoogleButton.tsx:88`).
  - `global-error.tsx` uses hard-coded light colours (fine as a last resort).
- **Should anonymous share visitors get a theme toggle?** It costs header space on the phone (`ShareView.tsx:221`) and dark mode isn't part of the selling story. Move it into a ⋯ menu with Bahasa and Salin tautan.

### 1.7 Navigation context is lost between pages
- "Lihat di pohon" on the person page (`person/[id]/page.tsx:365-367`) and the breadcrumb tree link go to `/trees/{id}`. The workspace reads no search params and reselects `ppl[0]` (`app/trees/[treeId]/page.tsx:152-154`), so the person you were reading is lost.
- Fix: deep-link `/trees/{id}?p={personId}` (the share page already supports `?p=`, `ShareView.tsx:65-69,117-126`).

---

## 2. Per-page audits

Each section covers purpose and audience, current layout, notable copy (quoted, ID unless marked EN), issues, priority with reasoning, what to keep, and redesign direction.

---

### 2.1 Public share page: `/share/[token]` (**P0**, the main selling surface)

Files: `app/share/[token]/page.tsx`, `app/share/[token]/opengraph-image.tsx`, `lib/share-server.ts`, `components/share/ShareView.tsx`, `ShareCover.tsx`, `PublicProfile.tsx`, `KinshipCard.tsx`, `ShareButton.tsx`, `ShareLinksPanel.tsx`, `lib/share-family.ts`, `lib/kinship.ts`, `lib/i18n-share.ts`, CSS `globals.css:2494-2689`.

**Purpose and audience.** A read-only tree, anonymous, with living people's details redacted server-side. It is forwarded across family WhatsApp groups and opened in WhatsApp's in-app browser on mid-range phones by every generation. It is the product's main acquisition surface: the "wow" happens here, and so should the soft conversion.

#### A. First impression timeline on a phone (today)
1. **WhatsApp preview** (server, `page.tsx:13-29`):
   - title "Pohon Keluarga {tree_name}" (doubled word when the name starts with "Keluarga")
   - description "{n} orang · {g} generasi · sejak {y}. Lihat siapa saja keluarga kita di Silsilah."
   - `og:locale id_ID`, robots noindex
   - Image (`opengraph-image.tsx`), 1200×630:
     - forest radial gradient `#1a6b4c → #14503a → #0b241a`
     - kicker 24px gold `#e0b84c`, letter-spacing 3, uppercase: "POHON KELUARGA" or "SATU CABANG KELUARGA"
     - family name in Fraunces 80/68/58px by length (`:48`), cream `#f5ecd6`
     - facts 28px sage `#b9cfc2`
     - an anonymous outline of the real main line on the right half (dots and lines, no names or faces), host bottom-left
     - **Keep this privacy-safe concept.** Check WhatsApp's thumbnail crop: the name sits on the left 640px, so a square centre crop can clip it.
2. **Tap** → in-app browser → `SharePage` (server) returns `<ShareView>` (client) → first paint is `.share-loading`: logo 28px plus "Loading…" (EN by default) at 100dvh (`ShareView.tsx:146-152`, `globals.css:2609`).
3. **Fetch** `/api/share/{token}/` → the cover fades in (`coverIn 0.5s`, `globals.css:2616-2620`), shown once per link per device (`localStorage silsilah_share_seen_{token}`, `ShareView.tsx:25,70-76`).
4. **Cover** (`ShareCover.tsx`, CSS `globals.css:2611-2661`):
   - full-screen `--grad-hero`
   - a decorative generic "ghost" tree SVG at 10% opacity (`ShareCover.tsx:31-33`), not the family's real shape
   - kicker "POHON KELUARGA" (12px, 0.14em, `#e0c079`)
   - title Fraunces `clamp(2.4rem, 8vw, 4rem)`, `#f5ecd6`
   - "Dibagikan oleh {name} · {Desember 2026}" (`shared_by` = the creator's first name only, `backend/people/views.py:686`). Users who register with a username have no first name, so this usually degrades to "Dibagikan {date}".
   - stats `dl`: "orang / generasi / sejak" (Fraunces `clamp(1.8rem, 6vw, 2.4rem)`)
   - "BERAWAL DARI" plus the founding couple (44px avatars, `&` in italic gold) with lifespans
   - CTA "Lihat pohon keluarga →": `#e0c079` background, ink text, 50px min-height, radius 12, full width and bottom-aligned on ≤560px (`:2655-2658`); `autoFocus`
   - "🔒 Detail kerabat yang masih hidup dirahasiakan" (12px at 60% alpha, 4.14:1 on `#14503a`, below AA for 12px text)
5. **Open** → `coverOut` 380ms (fade plus `scale(1.02)`) → `TreeView variant="share"`, which reveals generation by generation (`genIn 420ms`, stagger 110ms per row, link draw 400ms; `globals.css:2586-2600`). Generation labels are Roman numerals with decades ("III · 1960-an"), shown only when rows are ≥40px apart on screen (`TreeView.tsx:1025-1040`). The founder couple gets a gold ring (`globals.css:2583-2584`).
6. **Bottom sheet** (`BottomSheet`, peek 176px, expanded 82%) shows the founder's `PublicProfile`. The header bar shows the tree name and "{n} orang · {g} generasi".

#### B. Header (`ShareView.tsx:184-229`)
- **Left:** logo only (no wordmark) linking to `/`; `h1.share-title` (Fraunces 18px) with the tree name; meta "{people} orang · {gens} generasi · Hanya-baca" ("Hanya-baca" hidden ≤820px).
- **Right:** search (icon-only ≤1024px, "Cari nama" + ⌘K on desktop), LangToggle (hidden ≤820px), ThemeToggle, "Buat pohon keluarga Anda →" (hidden ≤760px).
- **Issues:**
  - No brand name visible on phones.
  - The language toggle is hidden exactly where it is needed.
  - The theme toggle takes a slot that a "Saya yang mana?" entry point could use.
  - With the cover on screen there are two `h1`s (cover plus header).

#### C. Tree on the phone (share variant of `TreeView`)
- The workspace's focus-mode switch also appears here: a floating radiogroup "Garis keturunan | Semua | Leluhur | Keturunan" at top-left (`TreeView.tsx:1042-1067`). A second pill "Garis keturunan {name}" sits at top 58px (`:1070-1084`). On a 360px phone the four buttons (13px, 0.55rem padding) take about 330px. That is two rows of chrome over a canvas that is already about 370px tall (56px header plus 176px sheet). For an anonymous visitor this is jargon.
- **Recommendation:** on share, hide the mode switch or collapse it into a single "Tampilan" menu, and default to the line view. The tree-renderer agent owns the component; the share page only passes a prop.
- Zoom controls float bottom-right above the sheet (`insetBottom = 176`). The minimap is hidden ≤640px.

#### D. Profile panel (`PublicProfile.tsx`)
- **Order:**
  - header (portrait 72×88, radius 12, 3px surface border; name in Fraunces 22px; nickname in italic; lifespan or "Masih hidup"; "Anak ke-{n} dari {of} bersaudara · {birthplace}"). The header background is a forest-tint gradient for the living and gold-100 for the deceased.
  - a horizontal life timeline (Lahir · Menikah · Anak pertama · Wafat) when ≥2 dated moments exist, with dots at 11px and 2px gold-500 borders (`globals.css:2519-2523`)
  - the private notice "Detail pribadi kerabat yang masih hidup tidak ditampilkan di tautan publik."
  - the facts `dl` (Lahir, Wafat, Dimakamkan, Kampung asal, Marga)
  - family rows "ORANG TUA / PASANGAN / ANAK / SAUDARA" as chips with 24px avatars (dashed border when deceased)
  - **then the kinship card**
  - notes (2px gold-400 left rule), photos (3-column grid with lightbox)
  - "BAGIKAN PROFIL INI": [Salin tautan] [WhatsApp]
  - footer "Dibuat dengan **Silsilah** — mulai pohon keluargamu gratis. Buat pohon keluarga Anda →" (`ShareView.tsx:173-178`). That is two CTAs in one line, mixing "-mu" and "Anda".
- **Family-structure gaps on this page:**
  - Full and half siblings are merged into one "Saudara" row (`PublicProfile.tsx:38,110`).
  - Adopted children are not marked, although `is_biological` exists.
  - Spouses show no order or status (first or second marriage, cerai, wafat), although `end_reason` exists (`lib/types.ts:116-120`).
  - Children are not grouped by the other parent, so remarriage and polygamy become a flat list.
  - Step-parents (a parent's spouse) aren't shown.
- **Lightbox** (`:183-236`): buttons and arrow keys only; no swipe on phones; no pinch zoom.
- **WhatsApp text** "{name} di pohon keluarga {tree}: {url}" doubles "keluarga". The button is labelled just "WhatsApp" (`:139`).
- **Profile deep-link previews** (`?p=`) still show the tree-level OG card. A per-person card for deceased people only (name, years, "Mengenang") would make "Bagikan profil ini" much stronger; skip living people for privacy.

#### E. "Bagaimana saya bersaudara?" (`KinshipCard.tsx`)
- **Ask state:** a full-width gold card "Bagaimana saya bersaudara dengan {name}?" with hint "Pilih nama Anda sekali, setiap profil akan menjawabnya." (`:70-80`).
- **Pick state:** label "Yang mana Anda?", input "Ketik nama Anda…" (`autoFocus`, which triggers iOS zoom because it is 15px), up to 6 hits (initials, name, lifespan), "Belum ada di pohon ini.", "Batal".
- **Answer state:**
  - "{other} adalah {label} Anda." in Fraunces 18px
  - "Biasa dipanggil: {term}" (regional terms: Jawa, Sunda, Batak, Minang, Bugis, umum; `lib/kinship.ts:107-178`)
  - "Anda adalah {name}. Ganti"
  - CTA "Keluarga Anda belum punya pohon? Mulai gratis →"
- **Issues:**
  1. **Placement.** On phones the card is below the family chips in a 176px-peek sheet, invisible until the visitor drags the sheet up and scrolls. The hook should appear on the cover ("Cari nama saya") and in the sheet's peek row.
  2. **Coverage.** `kinStruct` (`lib/share-family.ts:203-237`) knows only self, spouse and blood relatives (ancestor, descendant, sibling, pibling, nibling, cousin). Every married-in relative reads "{other} tidak punya hubungan darah dengan Anda di pohon ini.": a parent's sibling's spouse (Tante/Om), a spouse's parents (mertua), siblings' spouses and spouse's siblings (ipar), children's spouses (menantu), children's in-laws (besan), parents' spouses (ayah/ibu tiri), half siblings beyond the first shared parent. Married-in people are a large share of any Indonesian tree, so this is the most common "wrong" answer.
  3. **Age-relative terms missing.**
     - No kakak/adik.
     - Pakde/Paklik and Bude/Bulik are shown as "Pakde (lebih tua dari orang tua) / Paklik (lebih muda)" even when birth order or dates could decide.
     - Sibling regional terms are absent (Mas/Mbak/Dik, Akang/Teteh, Abang/Kakak).
  4. **No visual answer.** The tree doesn't mark "Anda", doesn't draw the path from me to them, and doesn't label other nodes with their relation to me. The members' panel already has a `pd-rel` chip ("Sepupu Anda", `globals.css:1599`); the share page doesn't.
  5. **Same-name hits are indistinguishable** (living people's lifespans are hidden). Add "anak Darmo" (first parent's name) as a disambiguator.
- **Recommended feature (signature):** once "me" is chosen, a brass trail (the "jejak") draws along the tree links from me to the selected person, hop by hop (about 160ms per hop, `stroke-dashoffset`). A relation chip pops on the selected card ("Kakek buyut Anda"). Every visible card gets a small relation caption. This ties the "Jejak Silsilah" name to the interaction, as the sibling project does with its single "mango mark" (`nusantara-academy/DESIGN.md` §2).

#### F. Conversion (today)
- **Phone:**
  - the panel footer line (only visible when the sheet is expanded and scrolled)
  - the CTA after a kinship answer
  - the dead-link page ("Masuk" + "Buat pohon keluarga sendiri")
- The header CTA is desktop-only.
- **Missing, and the most valuable ask, is joining _this_ tree.** A relative looking at their own family should be offered "Ini keluarga saya: minta bergabung" (a join request, which `trees/joining.py` already supports) and "Ada yang kurang/salah? Kabari {sharer} lewat WhatsApp" (prefilled with the person link). Starting a new tree is the wrong ask for someone already in this one.
- Keep everything non-pushy: no modals or interstitials, one quiet row in the sheet peek and one after the kinship answer.

#### G. Dead and failed link (`ShareView.tsx:284-310`)
- Brand logo, then a card (`min(440px,100%)`, radius 16, `--shadow`) with a 56px gold-100 icon circle.
  - Gone: "Tautan ini sudah tidak aktif" / "Pemilik pohon mungkin sudah membuat tautan baru. Minta tautan terbaru di grup keluarga Anda." / [Masuk] [Buat pohon keluarga sendiri].
  - Failed: "Pohon belum bisa dimuat" / "Periksa koneksi Anda, lalu coba lagi." / [Coba lagi].
- **Good; keep.** Only the default-English problem applies (EN "This link isn't active any more").

#### H. Share dialogs opened from the workspace (`ShareButton.tsx`, `ShareLinksPanel.tsx`)
- **"Bagikan pohon" modal:**
  - subtitle "Siapa pun yang punya tautan bisa melihat pohon ini tanpa masuk. Detail kerabat yang masih hidup tetap dirahasiakan."
  - URL in a mono box, [Kirim ke WhatsApp] (primary) and [Salin tautan]
  - "Tampilkan kode QR" (220px), "Tautan cabang & pencabutan"
  - WA text: "Ini pohon keluarga kita, {tree}. Lihat siapa saja keluarga kita: {url}"
  - It reuses the whole-tree link or creates one on first open (`:38-51`). Good one-tap design.
  - **Add a preview of the WhatsApp card** (render the OG image) so the sharer sees what relatives will see.
- **Link manager:** list rows with badge "cabang"/"seluruh pohon", root person, [Salin tautan] [Cabut]; create form: select scope, then a root-person `<select>` of every person (unsearchable), "Sertakan juga leluhur". Branch rows show "{root} + kakek-nenek" (`:110`) for "include ancestors", which is the wrong concept: ancestors are not grandparents.

#### I. Support mode (`/staf/bantuan/[id]`, the same component)
- Back arrow instead of the logo. Banner "Mode bantuan · hanya lihat · data orang hidup disamarkan · sampai 14.30 WIB" or "Superadmin · pohon lengkap · hanya lihat · tercatat di log" in `.support-flag` gold-500 (`#c19a45` on about white, **2.54:1, fails**). No cover or CTAs.

**Priority: P0.** It is the acquisition surface, and today a phone visitor sees English with no way out, a doubled-word preview, a loading screen, a buried hook that gets in-laws wrong, and no path into the tree they're looking at.

**Keep:** the privacy model; the OG card built from real anonymous structure; cover-once-per-link; founders "Berawal dari"; the stats; the generation reveal animation; Roman numeral and decade generation labels; the founder ring; `?p=` deep links; per-profile WA share; regional kinship terms; the dead-link page; one-tap Bagikan with QR; support mode.

**Redesign direction (phone 390×~700 visible):**
```
┌──────────────────────────────────────┐
│ ◆ Jejak Silsilah          [⌕]  [⋯]   │ 52px; ⋯ = Bahasa · Tema · Salin tautan
├──────────────────────────────────────┤
│ COVER (SSR from fetchShareSummary)   │
│ POHON KELUARGA                       │ 12px brass, 0.14em
│ Keluarga Rahman                      │ Fraunces 40/44, cream
│ Dibagikan Andi · Desember 2026       │
│ 84 orang · 5 generasi · sejak 1920   │
│ [real outline, same as OG card,      │ stroke draws top→down 900ms once
│  drawn generation by generation]     │
│ BERAWAL DARI (av) Darmo & (av) Siti  │
│ [  Lihat pohon keluarga  →  ]        │ 52px brass
│ [  Cari nama saya  ]                 │ 48px outline on dark → "Yang mana Anda?"
│ 🔒 Detail kerabat yang masih hidup … │ ≥13px, ≥4.5:1
└──────────────────────────────────────┘
after "Lihat": the outline morphs into the real tree (View Transition), title
moves to the header; sheet peek (≈168px) = name · lifespan · relation chip
("Kakek buyut Anda") + [Bagaimana saya bersaudara?] [Bagikan]
```
- Next 16.4 + React 19.3 support `<ViewTransition>` with no config (`frontend/node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`; Chromium 125+, recent Safari, degrades to no animation).
- Fix `familyTitle()` (see §5).
- Bundle the OG fonts.

---

### 2.2 Join: `/join` and `/join/[token]` + `components/join/*` (**P0**)

Files: `app/join/page.tsx`, `app/join/[token]/page.tsx`, `components/join/CodeEntry.tsx`, `MyJoinRequests.tsx`, CSS `globals.css:1920-1931, 2458-2475`.

**Purpose and audience.** A relative (often new to the product) arrives from an invite link or code sent on WhatsApp. They preview the tree, sign up or log in (the code is kept in `localStorage.silsilah_pending_invite`), pick who they are ("Yang mana Anda?") or add themselves as a child of up to two people, then join or wait for the admin.

**Layout.**
- **`/join`:** `.container.join-wrap` (max 460px, margin-top 8vh); a centred `.card.join-card.animate-in` (fadeInUp 500ms) with the logo in a 56px forest-tint tile; `CodeEntry` (label "🔑 Punya kode undangan?", hint "Admin keluarga mengirimkannya, biasanya lewat WhatsApp. Bentuknya seperti DARMO-7K4PQ9.", mono uppercase input with placeholder "DARMO-7K4PQ9", [Lanjut] enabled at ≥6 characters); link "Ke beranda" → `/trees` (a logged-out visitor is bounced to `/login`).
- **`/join/[token]`** states:
  - loading "Memuat undangan…"
  - error `h2` "Undangan tidak tersedia" + message + [Masukkan kode lain]
  - problem (revoked, expired, used up): tree name + e.g. "Kode ini sudah kedaluwarsa. Minta kode baru ke admin."
  - pending: 48px hourglass circle, "Permintaan terkirim", "Admin {tree} akan mengonfirmasi. Pohonnya akan muncul di Pohon saya setelah disetujui.", [Ingatkan admin via WhatsApp] [Ke beranda]
  - **main:**
    - eyebrow "KAMU DIUNDANG", `h2` tree name, "{who} mengundangmu untuk bergabung sebagai **Kontributor**. Admin akan mengonfirmasi sebelum Anda bergabung."
    - if not signed in: [Masuk untuk bergabung] + hint "Daftar atau masuk dulu; kode ini kami simpan dan Anda akan kembali ke sini."
    - if signed in: "YANG MANA ANDA?" search (≥3 chars), match buttons (40px) with "(1950 – 2010)", "sudah terhubung" for claimed people, hint "Pilih diri Anda jika sudah ada di pohon, supaya Anda bisa memperbarui data sendiri. Boleh dilewati.", link "Saya belum ada di pohon" → add-me box (name, Laki-laki/Perempuan chips, parent search, "Anda akan ditambahkan sebagai anak {parents}. Admin memeriksa dulu."), then [Terima & gabung] / [Minta bergabung]
- **`MyJoinRequests`** (on the dashboard): pending-tint rows "Menunggu admin {tree}" · role · "sebagai {name}" · relative time; [Ingatkan admin via WhatsApp] [Batalkan]; declined rows shown for 14 days.

**Issues.**
- **Default English** and **no language control** on either page (P0).
- **No route metadata.** Both pages are `"use client"`, so the WhatsApp preview is the English root title. The invite should preview like the share card: "{Andi} mengundang Anda ke Keluarga Rahman · 84 orang".
- **The invitation feels empty:** a logo tile, a name and a role. The share cover (stats, founders, real outline) is exactly the trust-building preview an invitee needs; reuse it.
- **`invited_by` is a username** (`backend/trees/views.py:208`), e.g. "andi_92 mengundangmu".
- **Wording vs action:** [Masuk untuk bergabung] routes to `/login?mode=register` (`join/[token]/page.tsx:81-84`). Most invitees are new, so the label should lead with registering, and Google sign-in should be on this card.
- **Search gives no feedback** for 0 results or under 3 characters (`:54,180-197`). Users can't tell searching from failing.
- **Alignment:** the card is `text-align:center` (`globals.css:1922`) while the who/add-me blocks are left-aligned (`:2468,2475`).
- **Heading level:** the top heading is `h2`; there is no `h1`.
- **Register mix:** "Kamu diundang" next to "Yang mana Anda?".
- **Role names** "Kontributor / Penonton" ("Penonton" again).
- **"Ke beranda"** for logged-out visitors leads to login, not home.

**Priority: P0.** This is the second WhatsApp entry point and the moment a family member becomes a user.

**Keep:** the code format hint; the code kept through sign-up; "Yang mana Anda?"; the add-me-as-child path; the WA reminder to the admin; clear pending, declined and problem states.

**Redesign:** a 3-step focused flow in a narrow shell (max 480px):
1. family preview (shared cover component, light variant)
2. account (Google first, then email)
3. "Yang mana Anda?" with disambiguation ("anak Darmo"), an explicit "Nama saya tidak ada", and parents
Show a step indicator. Carry the invite context onto `/login` ("Anda diundang ke Keluarga Rahman").

---

### 2.3 Login and sign-up: `/login` + `components/GoogleButton.tsx` (**P0**)

Files: `app/login/page.tsx`, `components/GoogleButton.tsx`, CSS `globals.css:1732-1906`.

**Purpose and audience.** Account entry for new families (from the landing) and invitees (from join), on phones mostly.

**Layout.**
- **Desktop:** `.auth-shell` grid `1.05fr 0.95fr`, min-height 100vh.
  - **Left hero** (`--grad-hero`):
    - gold glow (480px, `rgba(224,184,76,.28)`, blur 10px)
    - brand lockup (Fraunces 1.5rem 600) "Silsilah" + gloss "Silsilah · kisah keluargamu" (italic gold)
    - `h1` "Setiap keluarga punya cerita. **Mulai ceritakan milikmu.**" (`clamp(2rem,3.6vw,3rem)`, accent `--gold-400`)
    - sub "Pohon keluarga yang hidup untuk orang-orang tersayang — petakan generasi, simpan foto dan kenangan, dan temukan kembali hubungan kalian."
    - 3 features with 40px icon tiles: "Setiap cabang, dalam satu tempat — Pernikahan kembali, adopsi, saudara tiri — keluarga nyata, bukan template kaku." / "Bangun bersama — Undang kerabat untuk melihat atau berkontribusi. Peran menjaga semua tetap selaras." / "Privat secara bawaan — Detail kerabat yang masih hidup tetap tersembunyi kecuali kamu memilih membagikannya."
    - foot "Untuk keluarga 2 hingga 500+ orang · Pohon privat, khusus undangan"
    - `TreeArt` 220px at 35% opacity
  - **Right:** `LangToggle` top-right; `.auth-card` (max 400px, fadeInUp):
    - `h2` "Selamat datang kembali" / "Buat akun kamu", sub "Lanjutkan dari mana keluargamu berhenti." / "Kurang dari semenit untuk memulai."
    - segmented [Masuk | Daftar]; Google button (official GIS, `shape:"pill"`, outline, large); "atau" divider
    - Nama pengguna, (Email), Kata sandi with eye toggle, hint "Minimal 8 karakter."
    - submit 44px "Masuk"/"Buat akun"
    - "Dapat kode dari keluarga? [Punya kode undangan? →]"; "Cuma lihat-lihat? [Pakai akun demo →]"
- **Phone (<900px):** the hero is hidden (`display:none`), leaving brand lockup and form, so there is no `h1` and no emotional context.

**Issues.**
- **P0 bugs:**
  - Default English from the Indonesian landing (§1.1).
  - Raw JSON errors (`{"non_field_errors":["Invalid credentials."]}`, `{"username":[…]}`).
  - No password reset or "Lupa kata sandi?".
  - **The demo account autofill ships in production** (`login/page.tsx:77-81,224-229`: username `demo`, password `demopass123`). Either it logs strangers into a shared account or it fails visibly. Replace it with a link to a real public demo share.
- **Identity model:** a username is required and login is username-only (`backend/accounts/serializers.py:33-43`). Grandparents will type their email and get "Invalid credentials". There is no display name (the register serializer accepts `first_name`/`last_name`, but the form doesn't send them), so greetings, the share byline, invites and comments fall back to usernames.
- **Google button:** a pill while every app button is an 8px rounded rectangle; white in dark mode. GIS popup mode can be blocked in some in-app webviews. Test in WhatsApp (Android and iOS) and, if blocked, show "Buka di Chrome/Safari untuk masuk dengan Google".
- **`autoFocus` on username** (`:171`): on phones the keyboard opens immediately (plus the 15px zoom), hiding the Google option.
- **Invite context isn't shown** when `silsilah_pending_invite` exists.
- **Accessibility:** the segmented tabs have no `role="tab"` / `aria-selected`.

**Priority: P0** (copy and bugs); visual polish P1.

**Keep:** the official Google button; show/hide password; `?mode=register`; the pending-invite redirect; the invite-code link; the warm hero concept on desktop.

**Redesign:** a mobile-first single column with a short warm header (a family illustration strip in the brass/forest style, ≤120px). Google first, then email + password (log in with email **or** username), "Lupa kata sandi?", and register asks "Nama Anda" + email + password. Show the invite banner when present. Error copy is mapped per field.

---

### 2.4 Dashboard: `/trees` (`app/trees/page.tsx`) (**P1**)

**Purpose and audience.** The signed-in home: a member's trees, pending join requests, create a tree, enter an invite code.

**Layout.**
- `TopBar` (56px, sticky, blurred `rgba(255,255,255,.86)`; brand "Silsilah" Fraunces 22px forest-700; on non-workspace pages LangToggle and ThemeToggle sit in the bar on ≥821px; the account menu has avatar, name, prefs, "Pohon saya", "Backoffice" for staff and "Keluar").
- `.container.home` (max 1200, gap 1.75rem):
  - header: eyebrow `{greeting}, {username}` uppercase gold-600 (e.g. "SELAMAT PAGI, ANDI_92"); `h1` "Pohon keluarga kamu" (Fraunces `clamp(28px,3.4vw,44px)`); sub "Setiap pohon adalah ruang privat untuk satu keluarga. Buka untuk terus menumbuhkannya, atau tanam yang baru di bawah."; [+ Pohon baru] on the right when trees exist
  - `MyJoinRequests`
  - grid `repeat(auto-fill, minmax(260px,1fr))`, gap 1rem, of `TreeCard`s (`.card.card-hover`, padding 1.25rem, min-height 188px): faces stack (34px avatars, −8px overlap, "+N"), name (Fraunces 22px), plan badge for paid plans, "12 orang · 3 generasi", foot with role ("Pemilik" in gold) plus members count and a link icon when shared; then a dashed "Tanam pohon baru" tile
  - compact `CodeEntry` (max 440px)
- Empty state: dashed `.empty-state` card, sprout tile, "Belum ada pohon", "Buat pohon pertamamu **di atas** dan tambahkan orang-orang tersayang — kamu bisa menghubungkan mereka nanti.", [+ Buat pohon], "atau", `CodeEntry`.
- Create modal: "Tanam pohon baru" / "Beri nama — bisa diganti nanti." / label "Nama pohon" / placeholder "mis. Keluarga Rahman" / [Batal] [Buat pohon].

**Issues.**
- **Copy bug:** the empty text says "di atas" (above) while the only button is **below** (the header button is hidden when there are no trees; `:48,70-76`).
- **The greeting uppercases the username** (`.eyebrow` has `text-transform: uppercase`). It should use the first name.
- **"Selamat siang" until 18:00.**
- **Cards hide what the API already returns:** `pending_count` and `join_request_count` (`lib/types.ts:37-50`); no "diubah 2 hari lalu"; no "Anda: {my_person}"; no quick actions (Bagikan, Undang).
- **No "this week in the family" strip** (birthdays, haul, anniversaries from `onThisDay`) on the page members open most.
- **Duplicate `api.me()`** calls (TopBar and page).
- **Role "Penonton".**
- **"Tanam pohon baru"** is charming but less clear than "Buat pohon baru" for elders. Keep the metaphor in the empty state and use the clear verb on buttons.
- **Create modal:** no naming helper (Keluarga / Bani / Trah / Marga chips), which also prevents the "Keluarga Keluarga" problem upstream.

**Priority: P1.** It is the hub for returning members but not a growth surface. The copy bug and greeting are cheap P0-grade fixes.

**Keep:** faces stack, plan badge, people/generation meta, dashed new tile, skeletons (shimmer 1.4s), code entry, join requests with WA reminder.

**Redesign:** a "Beranda keluarga":
- greeting by first name
- the tree cards enriched with activity, attention badges and quick actions
- "Minggu ini di keluarga" occasions with a "Kirim ucapan" WhatsApp action
- the invite-code entry as a secondary card

Card hover may lift (2px, 200ms) to signal it is clickable. The design doc currently forbids lift ("Hover changes color only (no lift)", `globals.css:229-230`), so decide this explicitly.

---

### 2.5 Person page: `/trees/[treeId]/person/[id]` (**P1**, high)

File: `app/trees/[treeId]/person/[id]/page.tsx` (681 lines) + panels (§2.6). CSS `globals.css:970-1101`.

**Purpose and audience.** A person's full profile for members: identity, facts, family, timeline, photos, stories, heritage, proposals and history. Editors edit; viewers "Sarankan koreksi"; a claimant edits their own record.

**Layout.**
- `TopBar` with breadcrumb "Pohon saya / {tree} / {person}".
- `.container.profile-layout`, a grid `300px minmax(0,1fr)` with gap 1.5rem.
- **Identity aside** (`.card.profile-id`, sticky at 56+20px):
  - photo 4:5, or 8:5 with serif initials at 3.5rem on a gender-tinted gradient; a camera button (34px circle)
  - `h1` full name with titles (Fraunces 28px), "“nickname”", life line ("Lahir 2 Nov 1965 · usia 61" / "1920 – 1998 · usia 78")
  - privacy notice
  - `ClaimStrip` ("Ini saya" / "Ini Anda" / "Akun: {username}" / "Klaim Anda menunggu admin")
  - facts `dl`: Jenis kelamin, Lahir (+ confidence tag Pasti/Kemungkinan/Belum pasti), Wafat, Anak ke-, Tempat lahir, Kampung asal, Domisili, Tempat wafat, Suku, Agama, Marga / fam, Nama lain, Status
  - actions: [✎ Ubah detail] (primary) or [Sarankan koreksi], [Lihat di pohon] (icon-only when the edit button is present), [⋯] (Kalkulator hubungan, Arsipkan orang)
- **Story column:** sticky underline tabs (`.tabs`, 40px, 15px) "Ringkasan | Keluarga (n) | Lini masa | Foto | Kisah | Warisan | Riwayat", with hash deep links.
  - **Ringkasan:** Catatan card ("Belum ada catatan. Tambah catatan"), Kontak, Makam ("Arahkan ke makam"), Peringatan (7/40/100/1000 hari + "Haul ke-{n}" with Hijri date), Sumber dan versi lain, Keluarga summary ("Lihat semua →").
  - **Keluarga:** relative chips (Orang tua, Pasangan with years, Anak, Saudara kandung, Saudara tiri, Kakek-nenek) with an "Ubah hubungan" ✕ mode, plus the Kalkulator hubungan card.
  - **Lini masa, Foto, Kisah, Warisan:** panels.
  - **Riwayat:** "Usulan" (ProposalsPanel) plus "Riwayat perubahan" (ChangeLog).
- **≤900px:** one column; the identity card becomes a `96px 1fr` grid (square photo, name), with everything else full-width below. The tabs stay sticky at 56px.

**Issues.**
- **History is unreadable:**
  - `ChangeLog` prints raw values: ISO dates "1962-05-01", `true`/`false` for living, codes `male`; the old value struck through (`:68-70`)
  - unknown fields show the raw key (`birth_place`, `nickname`; `FIELD_KEYS` covers 6 fields, `:39-46`)
  - timestamps use `toLocaleString()` with the browser locale (`:62`)
  - the actor is a username
- **Mobile is long before content:** on phones the identity card is name, then a 10+ row facts list, then actions, before the tabs. Notes and family are far below.
- **Seven tabs** on a phone with a hidden scrollbar and no overflow cue (`globals.css:1016-1029`); "Warisan" and "Riwayat" sit off-screen.
- **Family structure is flattened:**
  - spouse years without status (cerai/wafat via `end_reason`)
  - no spouse order
  - children not grouped by the other parent
  - adopted (`is_biological=false`) not tagged
  - half siblings labelled "tiri"
  - step-parents and in-laws absent
  - no relation-to-me chip (the workspace panel has `pd-rel`)
  - chips show initials even when relatives have photos
- **Relationship calculator** sits in the Family tab with an all-people `<select>`, not prefilled with "me" (§2.6).
- **"Lihat di pohon"** loses the person (§1.7).
- **Error state** is a red box with raw text and no way back; there is no 404 state for a deleted or archived person.
- **Data load:** `api.listRelationships(treeId)` loads the whole tree's relationships for one person; `listPeople` loads again inside the calculator. Watch the 500+ person NFR.
- **Profile photo:** a hard 5 MB limit with an error toast (`ProfilePhotoButton.tsx:27-30`). Phone photos are often 4–10 MB; resize client-side instead. There is no crop or focal point although the frame is 4:5 `object-fit: cover`.

**Priority: P1 (high).** It is the most content-rich member page and carries most of the "every family structure" promise.

**Keep:** identity plus story split; hash-linked tabs; confidence tags; Grave directions (ziarah); Remembrance with 7/40/100/1000 hari and Haul (culturally excellent); contact card with visibility; claim strip; proposal-aware edit ("Sarankan koreksi", "Usulan terkirim, menunggu persetujuan admin"); undo toasts for archive and disconnect.

**Redesign:**
- **Phone hero:** photo or initials 96–120px, name in Fraunces 26/30, relation-to-me chip, life line, one primary action, a chip row of 3 key facts, "Selengkapnya" disclosure for the rest.
- **At most 5 sections:** Ringkasan · Keluarga · Kisah (timeline + memories + photos) · Warisan · Riwayat. Use a scrollable segmented control with fade edges.
- **Keluarga as a mini family diagram:** parents above; spouses in order with status; children grouped per other parent; siblings split seayah/seibu/kandung; step-parents and in-laws; a path-to-me.
- **Human-readable history:** "Andi mengubah tanggal lahir: 1 Mei 1962 → sekitar 1962 · 3 hari lalu".
- **Shared-element transition** from the tree card avatar to the profile photo (`ViewTransition`).

---

### 2.6 Person panels

#### MediaGallery (`components/media/MediaGallery.tsx`) (**P1**)
- **Layout:** grid `auto-fill minmax(118px,1fr)`, tiles 118px tall, radius 8, `scale(1.02)` on hover; delete ✕ (28px dark circle, visible on hover; always on touch); caption "{caption} · {event_date}"; upload box (dashed, surface-2) "Tambah foto (keterangan + tanggal peristiwa opsional)" + native file input + caption ("Keterangan, mis. Pernikahan 1962") + date + [Unggah]; locked: "Galeri foto ada di paket berbayar. Foto profil di atas gratis. · Lihat paket"; redacted notice "Foto disembunyikan untuk orang yang masih hidup pada level aksesmu."; empty "Belum ada foto. Tambahkan di bawah untuk memulai album."
- **Issues:**
  - No lightbox; tapping a photo does nothing (the public share page has one).
  - Raw ISO `event_date` (`:113`).
  - `alt="photo"` (EN).
  - Native file input, no multi-upload, no progress, no resize.
  - The upload form sits below the grid, not as an "add" tile.
  - "Upload failed" (EN).
- **Keep:** the privacy hint, the locked row, delete confirm.
- **Redesign:** the first tile is "+ Tambah foto" (multi-select, client-side resize, per-file progress); shared Lightbox with swipe and pinch; captions with precision-aware dates.

#### FactsPanel: "Sumber dan versi lain" (`components/facts/FactsPanel.tsx`) (**P2**)
- **Layout:** groups by field (uppercase 12px, 0.08em, muted) with fact rows (surface-2, radius 6): confidence tag or "Versi lain: **1929**", source text, "📄 Dokumen" link, author username; trash 30px; [+ Tambah sumber atau versi] opens an inline form (Tentang, Jenis "Sumber data saat ini / Versi lain", Nilai versi lain (placeholder "1929"), Sumbernya "mis. akta kelahiran, Kartu Keluarga, cerita Nenek", Kepastian "Pasti / Kemungkinan / Belum pasti", Foto dokumen (opsional)). Empty: "Belum ada sumber. Catat dari mana tanggal atau nama ini berasal, atau simpan versi lain yang diingat keluarga."
- **Issues:**
  - Shown only to editors or when facts exist, which is fine.
  - The "Jenis" select wording is abstract.
  - Alternative values are free text (a date alternative isn't a date picker).
  - Author is a username.
  - Native file input.
- **Keep:** the concept, a best-practice for genealogy: sources plus alternative versions plus confidence. Make it more discoverable (a tiny "sumber" badge next to each fact in the identity card).

#### HeritagePanel: "Warisan keluarga" (`components/heritage/HeritagePanel.tsx`) (**P2**)
- **Layout:** groups by kind (Rekaman suara / Cerita / Resep / Pusaka) with gold uppercase headers and icons; items as bordered cards with title (15px 600), meta (date · username), native `<audio controls preload="none">`, image (max 320px tall), body; [+ Tambah warisan] opens a form (Jenis, Tanggal (opsional), Judul with per-kind hints like "mis. Mbah bercerita tentang merantau ke Jakarta" / "mis. Rendang buatan Nenek" / "mis. Keris peninggalan Kakek", file "Pesan suara atau rekaman, maksimal 25 MB.", body "Bahan dan cara membuat" for recipes).
- **Issues:**
  - No in-browser recording; users must upload a file. For "record an elder" the obvious need is a big "● Rekam" button (MediaRecorder).
  - The native audio player looks different per browser.
  - The redacted text is a plain muted paragraph (not the shared notice).
  - Recordings are locked on Gratis, shown as a disabled select option "Rekaman suara · berbayar".
- **Keep:** the four kinds, the culturally exact hints, the stories-and-recipes-free / files-paid split.
- **Redesign:** a heritage card with a waveform player, plus a recorder.

#### PlacesPanel: "Tempat & asal" (`components/places/PlacesPanel.tsx`) (**P2, with a P1 bug**)
- **Layout:** a list of place rows (surface-2, radius 12): "📍 {place}" plus a count badge, a gold gradient bar (6px), up to 8 chips "{name} · {kind}". Empty: "Belum ada tempat. Tambahkan tempat ke peristiwa hidup orang (lahir, tempat tinggal, migrasi…) dan mereka akan berkumpul di sini."
- **Bug:** `kind` comes from the backend in English: "Birth", "Home village", "Death", "Grave", "Residence"… (`backend/people/views.py:492,504-507`).
- **Opportunity:** a simple archipelago map (kampung asal → domisili lines) would make this a showcase. P2.

#### LifeTimeline (`components/timeline/LifeTimeline.tsx`) (**P1**)
- **Layout:** a vertical line (1.5px border) with 36px circular brass-bordered icons (Baby, Heart, Flower2, GraduationCap, Briefcase, Home, Plane, Medal, Landmark, Star); rows "{label} · {date}" with place and description; trash for editors; [+ Tambah peristiwa hidup] opens an inline form (type select, date, title "Judul (mis. Lulus kuliah)", place "Tempat (mis. Jakarta, Indonesia)", notes "Catatan (opsional)"; [Tambah peristiwa] [Batal]); undo toast after delete.
- **Issues:**
  - **Precision bug:** birth and death use `formatDate()` and ignore precision (`:119`). A birth stored as "sekitar 1943" shows as "1 Jan 1943" on the timeline while the identity card says "sekitar 1943" (`lib/people.ts:66-94`).
  - The form uses placeholders as labels (inaccessible, and the placeholder is 3.44:1).
  - The button order flips: primary left, cancel right (elsewhere [Batal] [Primary]).
  - Marriages, children's births and deaths of parents aren't auto-composed (the share page's `lifeMoments` does marriage and first child).
- **Keep:** auto birth and death, the icon set, undo.

#### OnThisDay (`components/occasions/OnThisDay.tsx`) (**P2**)
- **Layout:** a workspace top-bar button (CalendarHeart + a 18px gold count pill, gold when something is today) opening a menu "AKAN DATANG" with items "{name} / Ulang tahun besok · berusia 60", "Hari jadi dalam 3 hari · 25 tahun", "Mengenang hari ini · 10 tahun lalu".
- **Issues:**
  - Only reachable inside the workspace.
  - No "Kirim ucapan via WhatsApp" (the contact card has the number when visible).
  - "Mengenang" (memorial) and haul aren't linked to the Remembrance card.
- **Redesign:** surface it on the dashboard as "Minggu ini di keluarga"; keep the menu.

#### RelationshipCalculator (`components/relationship-calculator/RelationshipCalculator.tsx`) (**P1**)
- **Layout:** the hint "Lihat bagaimana siapa pun di pohon berhubungan dengan {name}.", a native `<select>` "Pilih seseorang…" listing everyone A–Z, then the result `.rel-result` (gold-100 card) "{other} adalah {label} {person}." with "Biasa dipanggil: {term} · Jawa".
- **Issues:**
  - Unsearchable select (500+ people).
  - Same-name people are ambiguous.
  - Not prefilled with `tree.my_person`; the most common question is "and me?".
  - No path explanation ("Budi → ayahnya → kakek Anda").
  - The question direction "how is X related to {person}" is easy to misread.
  - In-law and step gaps (same engine family as the share card; members use the backend `relationship_utils`).
- **Redesign:** a person combobox (search, years, parent hint), "Saya" as the default other side, and an answer card with a mini path diagram.

#### Comments: "Kisah" (`components/comments/Comments.tsx`) (**P2**)
- **Layout:** rows (surface-2, radius 12) with a brand avatar of the username initial, username, date `toLocaleDateString()` (browser locale), body, trash; textarea "Bagikan kenangan atau kisah tentang {name}…" with [Kirim kenangan]; empty "Belum ada kisah. Bagikan kenangan tentang {name}."
- **Issues:**
  - The trash shows on **every** comment for everyone (`:85-87`); the server presumably rejects, so it's a broken affordance.
  - Usernames, not names or claimed persons.
  - No photo attachments.
  - The date format is inconsistent.
  - Posting is allowed for members only on deceased people (`canPost` on the person page `:502`). That rule is good; explain it in the empty state.

#### OrderPrintForm: covered in §2.10.

---

### 2.7 Billing: `/trees/[treeId]/billing` (**P1, with a P0 bug**)

**Purpose and audience.** The owner chooses or extends a plan or starts a patungan; members see the current plan and usage.

**Layout.**
- `.container.billing` (max 1040, centred, gap 1.25rem).
- **Current-plan card:** label "PAKET SAAT INI", `h1` plan name (Fraunces 28px), "Gratis selamanya" / "Aktif hingga {date}" / "Seumur hidup — tanpa perpanjangan", plan badge right (Sparkles / Crown / Users); meters (`auto-fit minmax(200px,1fr)`): Orang, Kontributor, Penyimpanan foto (8px bars; ≥90% gold, ≥100% danger; width transition 400ms); non-owners see "Hanya pemilik pohon yang bisa mengubah paket. Semua anggota pohon ikut menikmatinya."
- **Open patungan** (owner): "Patungan yang berjalan" / "Bagikan tautan di grup WhatsApp keluarga. Paket aktif begitu target tercapai." with rows (product name, "Rp X / Rp Y", bar, [Salin tautan] [Bagikan ke WhatsApp] [✕ Batalkan patungan]).
- **Plan picker** (owner): `h2` "Pilih paket untuk pohon ini" / "Satu pembayaran untuk seluruh keluarga. Penonton dan kontributor tidak pernah membayar."; segmented [Tahunan *gratis 2 bulan* | Bulanan]; cards (`minmax(260px,1fr)`):
  - Keluarga, featured (2px forest-500 border): Rp 249.000 / tahun or Rp 29.000 / bulan; "Orang dan generasi tanpa batas · 20 GB foto & dokumen · Ekspor poster & buku HD, tanpa watermark · Kerabat ikut mengedit, dengan persetujuan Anda"
  - Warisan: Rp 1.490.000 sekali bayar, "Tersisa {n} dari 1.000"
  - Paguyuban: size select "Hingga 500 / 2.000 orang / Orang tanpa batas", from Rp 2.500.000 / tahun
  - each with [Bayar sekarang] [👥 Patungan dengan keluarga]
  - "✓ Selalu gratis di semua paket: mengundang penonton, privasi kerabat yang masih hidup, dan ekspor data (GEDCOM)."
- **History** (owner): a headerless table: description + "order_id · date", amount, status pill (Menunggu links to checkout).
- **Split modal:** "Patungan {product.name} dengan keluarga", amount (28px), textarea "Pesan untuk kerabat (opsional)" placeholder "Yuk jaga pohon keluarga kita — patungan seikhlasnya!", [Buat tautan patungan].

**Issues.**
- **P0 bug:** "Kontributor 0 / Tanpa batas" on every free tree (§0.6).
- **Missing generations meter.** Gratis allows 4 (`plans.py:52`). It is the limit Indonesian families hit first (buyut, canggah) and the one the upgrade sheet titles "Telusuri keluarga lebih jauh".
- **The "unlimited" bar shows 6%** (`:330`), which reads as "used 6%".
- **No Gratis column**, so the owner can't compare what they have; the current card shows only meters.
- **English product names** in the split title, patungan rows and history descriptions.
- **Paguyuban CTA:** Rp 2.5–5 jt is self-serve "Bayar sekarang"; `billing.paguyubanCta` "Hubungi kami" exists but is unused.
- **Non-owners hit a dead end:** the `UpgradeSheet` sends any member who hits a limit to billing (`components/billing/UpgradeSheet.tsx:43-46,59-60`), where non-owners can only read "Hanya pemilik…". Offer "Kabari pemilik via WhatsApp" or join an open patungan.
- **The cycle radiogroup's `aria-label`** is "Tahunan" (the label of one option).
- **Busy state** shows "…" in the button.
- **The history table** has no column headers; on phones the three cells cramp.

**Priority: P1.** It is revenue, and trust in pricing pages matters; the meter bug is P0.

**Keep:** per-tree plans; patungan as a first-class path with WA share; "Selalu gratis"; owner-only gating; yearly saving chip; Warisan scarcity counter (do not animate scarcity).

**Redesign:** a "Paket & pembayaran" page header; usage card with Orang, **Generasi**, Kontributor and Penyimpanan; a comparison of Gratis / Keluarga / Warisan / Paguyuban with the current plan marked; patungan promoted ("Ringankan bersama keluarga"); history as a list with headers on desktop and stacked rows on phones; Paguyuban via "Hubungi kami (WhatsApp)".

---

### 2.8 Patungan: `/pay/[token]` (**P1, public WhatsApp surface**)

**Purpose and audience.** Relatives, without an account, chip in toward a tree's plan from a link in the family WhatsApp group.

**Layout.**
- `.center-page` → `.center-head` (max 560: brand "Silsilah" + LangToggle) → `.card.pay-card` (max 560, gap 1.25rem):
  - head: 56px HeartHandshake tile, eyebrow "PATUNGAN · KELUARGA · 1 YEAR", `h1` "<muted>untuk pohon keluarga</muted> Keluarga Rahman" (28px), quote in Fraunces 18px "“Yuk jaga pohon keluarga kita…”"
  - progress (12px bar) "Rp 150.000 dari Rp 249.000 terkumpul"
  - form: "Nama kamu", "Email (opsional, untuk bukti bayar)", amount chips [Rp 25.000] [Rp 50.000] [Rp 100.000] [Sisanya · Rp 99.000] plus a number input (step 1000), "Minimal Rp 10.000.", submit 46px "Patungan Rp 50.000", "🔒 Hanya nama dan jumlahmu yang ditampilkan ke keluarga."
  - contributors "YANG SUDAH PATUNGAN" (name + amount) or "Jadilah yang pertama ikut patungan."
  - funded: PartyPopper "Target tercapai — terima kasih!" / "Paket sekarang aktif untuk seluruh keluarga."; closed: "Patungan ini sudah ditutup."; not found: a bare "Tautan patungan ini tidak valid."

**Issues.**
- Default English; **no route metadata/OG**, so the WhatsApp preview is the English root title. It should read "Ayo patungan untuk Keluarga Rahman · 60% terkumpul" with a card showing the progress bar.
- English product name in the eyebrow; doubled "keluarga" in the title.
- **What the money buys isn't shown.** Add the 3-bullet plan benefits and a link to view the tree (share link) to build trust; there is no sharer identity ("Dibuat oleh Andi").
- **No anonymous option.** Indonesian giving convention often allows "Hamba Allah" / anonymous; offer "Tampilkan sebagai Anonim".
- **Edge bug: the last contribution can't be paid when less than Rp 10.000 remains.** If `remaining < MIN`, `amount` becomes 10.000 while the input has `min=10000 max=remaining`. Browser validation then blocks submit, and the label shows `Math.min(amount, remaining)` (`:36,124-138`).
- The number input has no thousands formatting and is awkward on Android numeric keypads.
- The not-found state is bare (no icon or next step).
- "Nama kamu" / "jumlahmu" register.

**Priority: P1** (the metadata and i18n parts are P0-adjacent).

**Keep:** quick amounts including "Sisanya", progress, contributors, privacy line, funded and closed states.

---

### 2.9 Checkout: `/checkout/[orderId]` (**P1**)

**Purpose.** The landing page after Midtrans or for manual bank transfer/QRIS; polls every 4s while pending.

**Layout.** `.center-page` → head → card: status block (CheckCircle2 / Clock / XCircle 28px; titles "Pembayaran diterima" / "Menunggu pembayaran" / "Pembayaran tidak berhasil"; subs "Terima kasih! Semuanya sudah aktif." / "Halaman ini akan diperbarui otomatis setelah pembayaran dikonfirmasi." / "Tidak ada dana yang ditarik. Silakan coba lagi."); `dl`: tree name → description, "Jumlah" (22px 650), "ID pesanan" + copy icon; "Cara membayar" plain text in `.notice`; dev box "Mode pengembang" [Simulasikan berhasil] [Simulasikan gagal]; [Lanjutkan] when settled.

**Issues.**
- **Bank instructions are one plain paragraph:** no per-field copy buttons (bank, account number, name, exact amount), no QRIS image, no expiry time, no "Saya sudah transfer → kabari admin via WhatsApp".
- **The order-id copy button** is `aria-label="Salin tautan"` (wrong) and gives no feedback.
- Raw "Not found" error.
- English description ("Keluarga · 1 year — …").
- The polling has no visible "memeriksa…" indicator (fine, but say "Diperbarui otomatis" with a subtle pulse dot only while pending; no countdowns).

**Priority: P1.**

**Keep:** polling, status triad, return path.

---

### 2.10 Print: `/trees/[treeId]/print` + `components/print/OrderPrintForm.tsx` (**P1**)

**Purpose.** Save the tree as a poster PDF via the browser print dialog, or order a printed poster or book.

**Layout.**
- `.print-page` → sticky `.print-toolbar` ([← Kembali] ghost · tip "Tips: pilih “Simpan sebagai PDF” di dialog cetak untuk kenang-kenangan." hidden ≤1024 · [🖨 Cetak / Simpan PDF] (label hidden ≤820) · [📦 Pesan cetak] primary for owner/editor).
- `.print-notes` (max 1100): "Terima kasih atas pesananmu! Kami akan mengabari lewat WhatsApp saat dikirim.", watermark note "Pada paket gratis, ekspor poster memiliki watermark tipis. Hasil cetak pesanan tidak pernah memakai watermark. Lihat paket", and a "Pesanan cetak kamu" list ("1× Poster A2 (42 × 59 cm) · Jakarta · {resi}", amount, status pill).
- `.print-sheet` (max 1100, `#fff`, padding 2rem, radius 16): eyebrow "POHON KELUARGA", `h1` tree name, "{n} orang · dibuat {date}" (browser-locale date, `:52-56`), `TreeView chrome={false}` at 70vh (90vh in print), footer "◆ Dibuat dengan Silsilah". The watermark repeats "Silsilah · Gratis" 3× at −24°, 7% ink. `@page landscape; margin 1cm`.
- **Order modal** (lg, 640): "Pesan cetakan kenang-kenangan" / "Dicetak dan dikirim oleh mitra percetakan kami. Selalu versi terbaru pohonmu."; radio cards (Poster A2 (42 × 59 cm) Rp 149.000; Poster A1 (59 × 84 cm) Rp 249.000; Poster A1 dengan bingkai Rp 349.000; Buku silsilah, sampul keras Rp 175.000 "Diskon 10% mulai 25 eksemplar"); book note "Kami menyusun tata letak buku dari pohonmu dan mengirim contoh untuk disetujui sebelum dicetak."; Jumlah + Total (server quote, "−10%" badge); "🚚 Kirim ke": Nama penerima, Telepon / WhatsApp ("08…"), Alamat, Kota, Kode pos, Catatan; [Batal] [Lanjut ke pembayaran · Rp 149.000].

**Issues.**
- **Dark-mode bug** (white sheet, light text, 1.18:1). Printing from dark mode prints near-white text. Force the light theme inside the sheet and for `@media print`.
- **No poster designer:** the output is whatever `TreeView` fits into 70vh. Large trees print microscopically. There is no paper size, orientation, root, depth, title/subtitle (e.g. "Bani Rahman"), style or photo option, and no proportional preview for the ordered paper size.
- **No loading or error handling** (`Promise.all(...).then` without catch, `:39-47`); the title shows "…".
- **The order form misses Indonesian address parts** couriers need (Provinsi, Kecamatan/Kelurahan), a delivery estimate, whether shipping is included, and a preview of what will be printed.
- **Status pill semantics:** `paid` and `in_production` both use the gold "pending" style; `shipped` uses the green "paid" style (`:107`).
- Register: "pohonmu", "pesananmu", "kamu".

**Priority: P1.** Prints are a revenue line and a family keepsake, and the current output risks disappointing buyers.

**Keep:** the watermark rule (free exports only, never ordered prints); server-quoted totals; bulk discount; order list with resi; WhatsApp shipping updates.

**Redesign:** "Studio poster": options on the left, a proportional live preview on the right (phone: preview first, options in a sheet); [Unduh PDF] [Pesan cetak]; an optional QR on the footer linking to the share page.

---

### 2.11 Reunions: `/trees/[treeId]/reunions` (**P2**)

**Purpose.** Paguyuban-plan event planning with RSVP and guest counts.

**Layout.**
- `.container.reunions` (max 860); header (`h1` "Reuni", sub "Rencanakan acara keluarga — halal bihalal, arisan, reuni trah tahunan — dan lihat siapa yang datang.", [📅 Rencanakan reuni]).
- Upsell card when not Paguyuban: "Reuni adalah bagian dari paket Paguyuban" + text + [Lihat paket] (owner) or the owner-only note.
- Empty state (no CTA in it): "Belum ada reuni mendatang" / "Rencanakan acara berikutnya dan bagikan ke keluarga."
- Cards: date chip (58px; month strip forest-tint 11px 700 uppercase; day Fraunces 22px), title (22px), "Sabtu, 12 April 2027 10.00", "📍 location", trash; description; counts strip "**34** orang diperkirakan hadir, termasuk tamu · 20 datang · 5 mungkin · 3 tidak bisa"; "KAMU DATANG?" [✓ Datang] [Mungkin] [Tidak bisa]; "Membawa tamu: [−] 2 [+]"; "Siapa yang datang · 25" disclosure.
- "REUNI SEBELUMNYA" list (small chip, title, "{n} hadir").
- Modal: Judul ("Halal bihalal Bani Rahman"), Tanggal, Jam (default 10:00), Tempat, Detail ("Apa yang perlu dibawa, dress code, arisan, narahubung…").

**Issues.**
- **No edit.**
- **No WhatsApp invite or share** (the core distribution channel), no add-to-calendar (ICS / Google), no maps link, no reminders.
- **Load errors are swallowed** (`load().catch(() => {})`, `:37`): blank page.
- **The guest stepper posts on every tap.**
- **Past reunions show "{n} hadir"** from the headcount estimate, not actual attendance.
- **No adult/child split** for catering, and no attendee grouping by family branch.
- `aria-label`s are "−"/"+".

**Priority: P2** (paid niche), with cheap high-value wins (WA share, calendar, maps, edit).

**Keep:** date chip, RSVP triad, headcount strip, attendees disclosure, the Indonesian event examples.

---

### 2.12 Blog: `/blog`, `/blog/[slug]` + `components/blog/*` (**P2**)

**Purpose.** SEO and content for Indonesian families. Server-rendered, built on the landing chrome (`lp-nav`, `lp-footer`, `landing.css` tokens `--lp-deep #0f3d2b`, `--lp-on-deep #eef4ef`, `--lp-on-deep-soft #b9cfc2`).

**Layout.**
- **Index:** nav (brand "Silsilah", links Fitur/Harga/Blog hidden ≤960, ThemeToggle, NavAuth "Masuk" (hidden ≤820) + "Mulai gratis" / "Buka pohon saya"); header (eyebrow "Blog", `h1` "Cerita keluarga, adat, dan *leluhur*" at `clamp(2.25rem,4.6vw,3.5rem)`, lede "Cara menelusuri leluhur, makna istilah kekerabatan di Nusantara, kisah keluarga, dan panduan menyusun pohon keluarga bersama. Ditulis tim Silsilah."); category chips ("Semua 12", active = forest-600 fill, white text, 5.95:1); lead article (big card 1.25fr/1fr, 3:2 cover); grid 3 → 2 (≤960) → 1 (≤640); pager "← Lebih baru · Halaman 1 dari 3 · Lebih lama →"; CTA band "Mulai pohon keluarga *Anda*" / "Undang keluarga lewat WhatsApp, isi cabang masing-masing, dan simpan cerita leluhur untuk anak cucu. Gratis untuk 4 generasi." [Mulai gratis →]; footer.
- **Article:** crumbs "Blog / {category}"; `h1` (Fraunces 400, `clamp(2.1rem,4.6vw,3.4rem)`); standfirst; meta "Tim Silsilah · 29 November 2026 · 6 menit baca · 120 pembaca"; icon share row (38px circles: native, WA, FB, X, Telegram, copy); cover (max 1160, radius 22); body 720px with a 220px sticky TOC "ISI ARTIKEL" when ≥3 h2; prose in Fraunces 1.15rem/1.75 (1.08rem ≤640); end box "Bermanfaat? Bagikan ke grup keluarga, siapa tahu ada yang sedang menelusuri leluhur juga." with labelled share pills (WA `#25d366` on `#0b3d1f`); "Baca juga"; CTA; footer. JSON-LD BlogPosting and Breadcrumb; OG card with cover.

**Issues.**
- **No mobile menu:** below 960px the links vanish with no hamburger, so a phone reader can't reach Fitur/Harga from the blog.
- **Prose is Fraunces without `opsz`** (§1.5); long Indonesian paragraphs in a display serif at 17–18px are tiring. Use a text serif or load `opsz`.
- **Three share sets per article** on desktop (byline, TOC, end); that is enough without more. Share icons are 38px (<44).
- **Article CTAs aren't contextual:** a kinship-terms article should embed the kinship demo (the landing's `KinDemo`).
- **No author box**; there is a "Diperbarui" date only in metadata.
- **Contrast:** Telegram block pill white on `#229ed9` is 3.02:1; Facebook is 4.23:1 (both fail for 13px text).
- The brand says "Silsilah".

**Priority: P2.** It works and is well built.

**Keep:** SSR, TOC with reading position, tracked share buttons, reader-count threshold, RSS, JSON-LD, OG with cover, the forest CTA band.

---

### 2.13 Backoffice: `/staf` + `components/staff/*` + `/staf/bantuan/[id]` (**P2**)

Files read: `app/staf/(shell)/layout.tsx`, `page.tsx` (Ringkasan), `pohon/page.tsx` (list), `pohon/[id]/page.tsx` (detail), `sistem/page.tsx`, `components/staff/ui.tsx`, `useStaff.ts`, `staff.css`, `app/staf/bantuan/[id]/page.tsx`.

**Purpose.** Staff operations: overview, users, trees (counts only), payments, print orders, plans, blog, system and log. Support sessions show a tree as a Viewer for 30 minutes; superadmins can open the whole tree, read-only and logged.

**Layout.**
- **Shell:** `.bo` grid `232px 1fr`.
  - Sidebar `#0f3d2b` (dark `#0b1a12`): brand "◆ Silsilah STAF" (Fraunces 1.2rem; "STAF" 10px gold-400 0.14em)
  - groups ("UANG", "KONTEN", "SISTEM" 10.5px `#8fb0a0`, 5.16:1)
  - links (`#d7e6dc`, 9.43:1; active `rgba(255,255,255,.11)` with an inset 3px gold-400 left bar); gold-400 count badges
  - bottom "{username} · superadmin", [← Ke aplikasi], ThemeToggle
- **Main:** padding 0 1.75rem; pages are `.st-page` (max 1180, gap 1.5rem).
- **Ringkasan:** `Head` ("Ringkasan" + WIB date; `h1` Fraunces 400 `clamp(1.8rem,3vw,2.4rem)`); range tabs (7/30/90 hari, `.st-tab` pills, ink fill when selected); KPI tiles (4 → 2 cols ≤1000; dd Fraunces 1.9rem; delta "+12% vs periode lalu"); "PENDAFTARAN PER HARI" SVG area chart; "PERLU ANDA" to-do list with severity dots (forest / gold-500 / danger) and [Buka]; "CORONG PENDAFTAR"; "PAKET AKTIF".
- **Pohon list:** "Pohon" / "Ukuran dan aktivitas, tanpa isi", sort [Terbaru|Terbesar], filters "Semua · Berbayar · Hampir batas Gratis · Mode persetujuan · Pemilik menghilang 60+ hari", search "Nama pohon atau pemilik", table (min-width 720; uppercase 11px headers; warn at ≥80% of the people limit), pager.
- **Pohon detail:** crumb "← Semua pohon", Head (name, owner link, date, plan pill), KPIs (Orang, Generasi, Anggota, Penyimpanan), Detail facts, the lock panel (dashed gold: "Buka untuk bantuan" with reason input "mis. Tiket dari pemilik: pohon tidak tampil", [Buka sebagai Viewer] enabled at ≥5 characters; or superadmin "Lihat pohon lengkap"), recent session log in mono, payments and orders list.

**Issues.**
- **Mobile (≤760):** the sidebar becomes a wrapped row of text links with brand, groups and the "me" block hidden (`staff.css:250-259`), so there is **no "Ke aplikasi" and no theme toggle on phones**.
- **Contrast:** `.st-state.scheduled` gold-500 text on white **2.63:1** (`staff.css:39-40`); `.support-flag` **2.54:1** (`globals.css:2689`); `.bo-pill.gold` uses `color-mix` (verify).
- **`Filters` uses `role="tab"`** without tabpanels (should be radio or pressed buttons).
- **The blog editor uses `window.confirm`** (`app/staf/(shell)/blog/[id]/page.tsx:171`); the app has its own ConfirmDialog.
- Serif KPI numerals are fine for character, but tabular sans reads better in tables.
- `/staf/bantuan` inherits the share page's default-English strings.

**Priority: P2.** It is internal, dense and clear. Fix contrast and mobile navigation.

**Keep:** the needs badges, "Perlu Anda", the funnel, the privacy-by-design lists (counts only, `bo-redact` bars), reason-gated support sessions and the audit log, WIB everywhere.

---

### 2.14 Error pages: `app/error.tsx`, `app/global-error.tsx`, missing `not-found` (**P1**)

- **`error.tsx`:** `.app-error` (min-height 70vh, centred), card max 380: `h1` (22px) "Ada yang tidak beres" / "Memperbarui…"; text "Halaman ini mengalami galat dan sudah kami catat. Coba lagi; data Anda aman." / "Silsilah baru saja diperbarui. Memuat versi terbaru."; [Coba lagi] (primary) [Muat ulang]. It reloads stale chunks once (`lib/report-error.ts:16-27`) and reports via `sendBeacon` to `/api/client-errors/`.
- **`global-error.tsx`:** inline styles, `#f6f5f0` / `#1b1f1a` / `#16563d`, system font, "Ada yang tidak beres" / "Halaman ini mengalami galat dan sudah kami catat. Data Anda aman." [Muat ulang].
- **Issues:**
  - No brand mark or "Ke beranda" link (only retry and reload).
  - Copy is inline instead of in the dictionary; "galat" jargon.
  - **No `app/not-found.tsx`**, so an English default 404.
  - No offline page (there is a manifest but no service worker), though WhatsApp users on weak 3G/4G will hit failed fetches.
- **Keep:** stale-build auto-reload and error reporting (the backoffice "Galat di browser pengguna" depends on them).
- **Redesign:** a shared `StateScreen` (illustration 200×150 in the brand line style, title, body, primary and secondary actions) for 404, error, offline, expired link, payment failed, etc. The sibling has hand-drawn state illustrations (`nusantara-academy/DESIGN.md` §4a, "State illustrations").

---

## 3. Cross-page inconsistencies

### 3.1 Headers (six systems)
| Page | Header |
|---|---|
| Dashboard, person, billing, reunions | `TopBar` (56px, blur, 1200 inner, brand wordmark hidden ≤1024 when there is context, breadcrumb `ws-crumbs`) |
| Share, support view | custom `.topbar.wide`: logo only, tree title and meta, search, toggles |
| Pay, checkout | `.center-head` (560px): brand + LangToggle |
| Join | none (logo tile inside the card) |
| Login | none (split hero on desktop; brand lockup in the card on phones) |
| Print | own sticky `.print-toolbar` |
| Blog | landing `lp-nav` (64px) |
| Staff | sidebar |
| Error | none |

**Recommendation:** one `AppHeader` with variants: `app` (account), `public` (brand + ⋯ language), `focused` (brand + close/back, for join, pay, checkout, login), `staff`. Use the same 56px height, the same brand lockup, and content edges aligned with the header.

### 3.2 Page widths (eleven values)
Header inner 1200 · dashboard and person 1200 · billing 1040 · reunions 860 · print sheet 1100 · join 460 · pay/checkout 560 · login card 400 (420 on phones) · error 380 · blog 1160 (prose 720, article head 800) · staff 1180 (editor 1400) · modals 480/640, confirm 440, palette 560.

**Recommendation:** three page widths (narrow 560 for focused flows, content 960 for forms and profile stories, wide 1200 for grids), with content always aligned to the header's inner edge.

### 3.3 Page titles
- The `h1` is a different thing on every page: a greeting plus "Pohon keluarga kamu" (dashboard), the person's name (person), the plan name inside a card (billing: the page title "Paket & pembayaran" exists only in the breadcrumb), "Reuni" (reunions), the tree name inside the sheet (print), `h2` only (join), a hidden `h1` on phones (login), "untuk pohon keluarga…" (pay), a status (checkout).
- Sizes vary: 22, 28, `clamp(28,3.4vw,44)`, `clamp(1.8rem,3vw,2.4rem)`, `clamp(2.25rem,4.6vw,3.5rem)`; weights 400 vs 500.
- **Recommendation:** a `PageHeader` (eyebrow optional, title, sub, actions) on every non-immersive page; title Fraunces 500 at 28 on phones / 36 on desktop.

### 3.4 Buttons and selection controls
- **Heights:** 30 (sm) · 34 (`st-tab`) · 36 (`bl-chip`, ws actions) · 38 (default, icon) · 40 (`tab`, `seg-switch`, `join-match`) · 42 (inputs, `bl-share` block) · 44 (`auth-submit`, share-sheet actions) · 46 (`pay-submit`) · 48 (`btn.lg`) · 50 (`share-cover-go`).
- **Radii:** 8 for app buttons; pill for Google, chips, staff tabs, blog share block; 50% for blog share icons and the photo button; 12 for `share-cover-go`.
- **Six "choose one" controls:** `.segmented` (login, billing cycle), `.tabs` underline (person), `.st-tabs` ink pills (staff), `.bl-chip` forest pills (blog), `.chip-btn` / `.chip-choice` filled forest (join gender, person form), `.seg-switch` forest-tint (person form), RSVP plain buttons with primary for selected.
- **Recommendation:** Button sizes `sm 36 / md 44 / lg 52` (44 minimum on touch); three selection components: `SegmentedControl` (2–4 exclusive options), `Tabs` (sections), `ChipGroup` (filters and multi-select). One focus ring (`--ring`).

### 3.5 Micro-labels (about ten uppercase variants)
`.eyebrow` (12px, 0.12em, gold-600) · `.label` (12px, 0.06em, muted) · `.sp-label` (11px, 0.08em) · `.share-cover-kicker` (12px, 0.14em, `#e0c079`) · `.facts-field` (12px, 0.08em) · `.heritage-kind` (12px, 0.08em, gold-600) · `.bo-panel h2` / `.st-stats h2` (12px, 0.1em) · `.menu-label` (11px, 0.06em) · `.suggest-title` (12px, 0.04em) · `.cr-op-kind` (11px, 0.08em) · `.bo-group` (10.5px, 0.12em).

**Recommendation:** one `Overline` token (13px on phones / 12px on desktop, 0.08em, two colours: brass for brand moments, muted for structure).

### 3.6 Empty, loading and error states (no shared pattern)
- **Empty:** dashed `.empty-state` card (dashboard, reunions) · inline muted sentence (person notes, media, comments, timeline, facts, heritage, places) · `.bl-empty` · `.bo-empty` / `.st-empty` · `.share-dead-card` · a bare `<p>` (pay not found).
- **Loading:** shimmer skeleton cards (dashboard, person, billing) · nothing (reunions, print) · logo + text (share) · text only ("Memuat undangan…", "Memuat…").
- **Errors:** a raw red `.error` box with no recovery (person, billing, checkout) · swallowed (reunions, print) · a toast · a good branded card (share dead link).
- **Recommendation:** `EmptyState` (icon or illustration, title, one-line why, one action), `Skeleton` per layout, `ErrorState` (human message, [Coba lagi], [Kembali]), and `humanizeError`.

### 3.7 Dates (six formats)
`formatDate` id-ID "2 Nov 1965" · `formatPersonDate` precision words ("sekitar 1943") · `toLocaleString()` browser locale (ChangeLog) · `toLocaleDateString()` browser locale (Comments) · `toLocaleDateString(undefined, long)` (print) · reunion long with weekday (en-GB/id-ID) · blog long month WIB · staff short month WIB · raw ISO (`MediaGallery` `event_date`).

**Recommendation:** a `DateText` component that is precision-aware, uses the app locale, with variants `short / long / relative`.

### 3.8 Colour usage
- Four golds (§1.5).
- Blog chips use `--forest-600` while primary buttons use `--accent-fill #16563d`.
- Hard-coded colours on public surfaces (share cover `#e0c079` / `#ebcd8b` / `#f5ecd6`, blog `#fff`, share-block brand colours).
- Gender ring colours: male `#3f7d68` (a green close to the brand), female `#b0664c`.
- **Recommendation:** keep evergreen plus brass. Make brass the single "you / your trail" signature (path to me, "Anda" marker, kinship answer), so it stays rare and meaningful.

### 3.9 Language, register and names
- English default (§1.1); kamu vs Anda (§1.2).
- Usernames where people expect names: greeting, invite "{who} mengundangmu", comments author, change log, claim "Akun: {username}", facts author.
- **Recommendation:** collect a display name at sign-up and show `first_name || claimed person name || username` everywhere.

### 3.10 Spacing
- Section gaps: 1.75rem (home) · 1.25rem (billing, reunions, pay) · 1rem (profile main) · 1.5rem (staff) · `clamp(1.75rem,3vw,2.5rem)` (blog).
- Card padding: 1.5rem (`.card`) · 1.25/1.35rem (profile, tree, plan) · 1rem/1.1rem (bo-panel) · 0.8/0.9rem (kin).
- **Recommendation:** a 4/8/12/16/24/32/48/64 scale (as in the sibling), with page padding 16 on phones and 32 on desktop.

---

## 4. Family structures these pages must show correctly

These are display gaps in pages within this audit; the renderer is another agent's scope. The data already exists (`Relationship.end_reason`, `is_biological`, `birth_order`, `start_date`/`end_date`, precision fields).

| Structure | Person page today | Share profile today | Kinship answer today | Should be |
|---|---|---|---|---|
| Multiple marriages, in sequence | spouses listed, years only | "Pasangan" chips, no order | n/a | "Istri ke-1 · wafat 1990", "Istri ke-2"; children grouped "Anak dari Siti" / "Anak dari Aminah" |
| Polygamy (simultaneous) | same flat list | same | n/a | the same grouping; no overlapping years flagged as an error |
| Divorce | no status shown | no status | n/a | "cerai 1985" tag (muted, never red) |
| Widowed | no status | no status | n/a | "wafat" tag on the marriage |
| Adopted child | not tagged | not tagged | treated as blood | "anak angkat" tag; kinship label "anak angkat"; dashed link (renderer already dashes) |
| Half siblings | "Saudara tiri" | merged into "Saudara" | sibling | "Saudara seayah" / "seibu" |
| Step-parent | absent | absent | "unrelated" | "Ayah tiri / Ibu tiri" (parent's spouse who isn't a parent) |
| In-laws | absent | absent | "unrelated" | mertua, menantu, ipar, besan; "Tante (istri paman Anda)" |
| Unknown parent | nothing | nothing | n/a | "Ayah belum diisi" placeholder chip (members) / omitted (public) |
| Older/younger sibling | "saudara laki-laki" | "Anak ke-2 dari 4 bersaudara" ✓ | "saudara laki-laki" | kakak/adik by `birth_order` or date; Pakde vs Paklik decided when the order is known |
| Uncertain dates | ✓ identity card | ✓ | n/a | the same precision on the timeline (bug §2.6) |

---

## 5. Copy fixes (current → proposed), ready to paste

| Key / place | Current | Proposed |
|---|---|---|
| share OG title (`app/share/[token]/page.tsx:17`) | `Pohon Keluarga ${tree_name}` | `familyTitle(name)`: if it starts with `Keluarga` → `Pohon ${name}`; else `Pohon Keluarga ${name}` |
| `spub.waText` | "{name} di pohon keluarga {tree}: {url}" | "{name} di {familyTitle}: {url}" |
| `pay.for` + name | "untuk pohon keluarga" Keluarga Rahman | "Patungan untuk {familyTitle}" |
| `home.title` | "Pohon keluarga kamu" | "Pohon keluarga Anda" |
| `home.emptyText` | "Buat pohon pertamamu di atas…" | "Mulai dari satu nama, biasanya diri Anda sendiri. Orang tua, pasangan, dan anak bisa ditambahkan setelahnya." |
| `role.viewer` / `codes.roleViewer` / `members.viewer` | "Penonton" | "Pembaca" |
| `join.invited` / `join.invitedBy` | "Kamu diundang" / "{who} mengundangmu" | "Anda diundang" / "{name} mengundang Anda" |
| `join.signInJoin` | "Masuk untuk bergabung" | "Daftar atau masuk untuk bergabung" |
| `login.subLogin` | "Lanjutkan dari mana keluargamu berhenti." | "Lanjutkan menyusun pohon keluarga Anda." |
| `login.heroAccent` | "Mulai ceritakan milikmu." | "Mulailah menuliskan kisah keluarga Anda." |
| `login.f3t` | "Privat secara bawaan" | "Privat sejak awal" |
| login error (raw JSON) | `{"non_field_errors":["Invalid credentials."]}` | "Nama pengguna/email atau kata sandi salah." |
| `panel.halfSiblings` / `panel.halfShort` | "Saudara tiri" / "tiri" | "Saudara seayah/seibu" / "seayah"/"seibu" |
| `kin.unrelated` (married-in) | "{other} tidak punya hubungan darah dengan Anda di pohon ini." | in-law labels; else "{other} terhubung dengan Anda lewat pernikahan." |
| share footer | "Dibuat dengan **Silsilah** — mulai pohon keluargamu gratis. Buat pohon keluarga Anda →" | "Dibuat dengan Jejak Silsilah · Buat pohon keluarga Anda, gratis →" |
| error page | "Halaman ini mengalami galat dan sudah kami catat." | "Maaf, halaman ini gagal dimuat. Kami sudah mencatatnya. Data Anda aman." |
| greeting 15–18h | "Selamat siang" | "Selamat sore" |
| TopBar staff link | "Backoffice" | "Ruang staf" |
| Theme toggle | "Switch to dark theme" | "Mode gelap" / "Mode terang" |
| product names (backend) | "Keluarga · 1 year" | "Keluarga · 1 tahun" (localize at display) |
| places kinds (backend) | "Birth / Home village / Death / Grave" | "Lahir / Kampung asal / Wafat / Makam" |

---

## 6. Motion on these pages (what exists, what to add)

**Exists:**
- `fadeInUp` 500ms (login card, join cards), `.animate-in`
- `dialogIn` 200ms (y 8px, scale .98), overlay `fadeIn` 160ms, `menuIn` 140ms, `toastIn` 220ms, `panelIn` 220ms
- `sheetIn` 240ms with height transition 280ms ease-out; `coverIn` 500ms, `coverOut` 380ms
- generation reveal `genIn` 420ms + 110ms/row with `linkDraw` 400ms; shimmer 1.4s; meter width 400ms
- easings `--ease cubic-bezier(.4,0,.2,1)`, `--ease-out cubic-bezier(.16,1,.3,1)`; a global reduced-motion rule (`globals.css:557-559`)
- no duration tokens

**Add (CSS-first, transform/opacity only, play once):**
- **Tokens like the sibling's `--dur-press 120 / --dur-state 200 / --dur-move 320 / --dur-exit 200 / --dur-reveal 600`**, `--ease-enter`, `--ease-exit` (`nusantara-academy/DESIGN.md` §5.1).
- **Share:** the cover's real outline draws once (stroke 900ms, top to bottom); "Lihat pohon" morphs outline to tree (`ViewTransition`, about 400ms); the kinship answer draws the brass path hop by hop (160ms/hop, at most 1.4s), then the relation chip pops (200ms); the sheet snaps with a slight settle (≤2.4% overshoot).
- **Dashboard → workspace:** the tree card name morphs into the workspace title (`ViewTransition` name `tree-{id}`).
- **Tree → person page:** the node avatar morphs into the profile photo.
- **Lists:** 40ms stagger for the first 4 items only.
- **Modals on phones:** sheet up 320ms in, 200ms out.
- **Never:** count-ups on money or people counts, scarcity animation (Warisan "Tersisa"), confetti on payment (a single check draw is enough), parallax.

---

## 7. Contrast measurements (WCAG 2.x)

| Pair | Ratio | Verdict |
|---|---|---|
| `--muted #696459` on `--bg #f6f5f0` | 5.39:1 | pass |
| `--muted` on white | 5.89:1 | pass |
| `--placeholder #8f8a7e` on white | 3.44:1 | fails as a label (timeline form uses placeholders as labels) |
| `--gold-600 #8a6420` on `--gold-100 #f5ecd6` | 4.55:1 | borderline pass |
| `--gold-500 #c19a45` as text on white (`.st-state.scheduled`, `.support-flag`) | 2.63 / 2.54:1 | **fail** |
| `--forest-700 #16563d` on `--forest-tint #e4efe8` | 7.32:1 | pass |
| white on `--accent-fill #16563d` | 8.63:1 | pass |
| `--pending #9a5a00` on `--pending-tint #fff3dc` | 4.98:1 | pass |
| cover title `#f5ecd6` on `#14503a` | 7.98:1 | pass |
| cover CTA ink on `#e0c079` | 9.53:1 | pass |
| cover 12px text at 60% alpha (`share-cover-private`, labels) | 4.14:1 | **fail** for 12px |
| WA block `#0b3d1f` on `#25d366` | 6.22:1 | pass |
| white on Telegram `#229ed9` / Facebook `#1877f2` | 3.02 / 4.23:1 | **fail** (13px) |
| dark: print sheet `#e9eee6` on `#fff` | 1.18:1 | **bug** |
| dark: `--muted #9aa496` on `#0f1411` | 7.20:1 | pass |

---

## 8. The 10 highest-leverage changes

1. **Make Indonesian the default everywhere and fix the language plumbing.** Default `id`; cookie plus localStorage; SSR `<html lang>`; detect `navigator.language` only to offer English; a language control in every header variant (share ⋯ menu, join, focused flows); localize backend display strings (products, places, DRF errors). This flips the first impression of share, join, login and pay at once.
2. **Rebuild the share page's first ten seconds.** SSR the cover from `fetchShareSummary` (no "Loading…"); draw the real outline from the OG card on the cover and morph it into the tree; a "Cari nama saya" second CTA on the cover; fix `familyTitle()`; bundle the OG fonts; check the WhatsApp thumbnail crop.
3. **Turn "Bagaimana saya bersaudara?" into the signature interaction.** Visible in the sheet peek; an "Anda" marker plus brass path on the tree; relation captions on nodes; full Indonesian kinship (in-laws, step relations, kakak/adik, Pakde/Paklik from birth order, regional sibling terms); disambiguated name search.
4. **Add the soft conversion that fits a relative.** "Ini keluarga saya: minta bergabung" (join request) and "Kabari {sharer} lewat WhatsApp" for corrections on every public profile; keep "Buat pohon sendiri" as the quiet secondary.
5. **Human errors and states.** `humanizeError` (no raw JSON), a 401 redirect, branded `not-found`, `ErrorState`, `EmptyState`, `Skeleton`, offline; a password reset; email-or-username login; remove the demo account from production.
6. **One page shell and design-token pass.** `AppHeader` variants, three widths aligned to the header, a `PageHeader`; one brass, one radius scale, one overline style; Button sm/md/lg = 36/44/52; three selection components; inputs ≥16px; touch targets ≥44px; meta text ≥13px; modals as bottom sheets on phones; motion tokens.
7. **Person page rebuilt mobile-first and structure-aware.** A compact hero with relation-to-me; at most 5 sections; a family diagram with spouse order and status, children by co-parent, seayah/seibu, step and in-law, adopted tags; gallery lightbox and add tile; readable history; precision-aware dates; "Lihat di pohon" deep link (`?p=`).
8. **A trust pass on the money pages.** Billing: fix the "0 / Tanpa batas" bug, add a generations meter, a Gratis column, Indonesian product names, a path for non-owners. Patungan: OG and metadata, benefits, sharer, an anonymous option, the last-contribution bug. Checkout: copyable bank fields and QRIS, "Saya sudah transfer" via WhatsApp.
9. **Invite flow as a 3-step focused journey.** A family preview (the shared cover component) with the inviter's real name; Google on the card; "Yang mana Anda?" with disambiguation and "Nama saya tidak ada"; invite context kept through login; a display name collected at sign-up and used everywhere.
10. **Print as a poster studio, plus the dark-mode fix.** Force the light sheet; a proportional preview per paper size; root, depth, title and style options; Indonesian address fields; a QR to the share page on the poster.

---

## 9. Evidence index (file:line)

- Locale default: `frontend/lib/i18n.tsx:1292-1302`; dictionaries merged `:1271-1274`; proxy `frontend/proxy.ts:6-12`; root lang `frontend/app/layout.tsx:54-56`; root metadata `:22-41`.
- Share: route metadata `frontend/app/share/[token]/page.tsx:13-29`; OG `opengraph-image.tsx:12-14,30,48,57`; `ShareView.tsx` loading `:146-152`, header `:184-229`, LangToggle hide-sm `:220`, CTA hide-phone `:223-226`, footer `:173-178`, support strings `:139-141,201-203`, DeadLink `:284-310`; `ShareCover.tsx:22-81`; `PublicProfile.tsx` kinship slot `:113`, siblings merged `:38,110`, share `:131-142`, lightbox `:183-236`; `KinshipCard.tsx:70-138`; `lib/share-family.ts:203-237` (kinStruct); `lib/kinship.ts:20-96` (labels), `:107-178` (regional); share CSS `frontend/app/globals.css:2494-2689`.
- Share chrome in TreeView: mode switch `frontend/components/tree-view/TreeView.tsx:1042-1067`, line pill `:1070-1084`, generation labels `:1025-1040`, reveal `globals.css:2586-2600`.
- Join: `frontend/app/join/[token]/page.tsx:54,81-84,107,110-261`; `frontend/app/join/page.tsx`; CSS `globals.css:1920-1931,2458-2475`; inviter username `backend/trees/views.py:208`.
- Login: `frontend/app/login/page.tsx:77-81` (demo), `:153-158` (Google), `:171` (autoFocus), `:212` (error), `:224-229`; serializers `backend/accounts/serializers.py:13-43`; API errors `frontend/lib/api.ts:107-133`; `components/GoogleButton.tsx:80-94`.
- Dashboard: `frontend/app/trees/page.tsx:34-36,44,48,65-77,191`; CSS `globals.css:780-862`.
- Person: `frontend/app/trees/[treeId]/person/[id]/page.tsx:39-46,51-79,125-144,209-225,233-241,353-379,548-681`; CSS `globals.css:970-1101`; photo limit `components/person-detail/ProfilePhotoButton.tsx:27-30`; workspace reselect `frontend/app/trees/[treeId]/page.tsx:152-154`.
- Panels: `components/media/MediaGallery.tsx:71,104,113,125`; `components/timeline/LifeTimeline.tsx:119,178-200`; `components/places/PlacesPanel.tsx:41` + `backend/people/views.py:492,504-507`; `components/comments/Comments.tsx:80,85-87`; `components/relationship-calculator/RelationshipCalculator.tsx:26-28,55-69`; `components/facts/FactsPanel.tsx:160,186`; `components/heritage/HeritagePanel.tsx:94,124-129,171-180`; `components/occasions/OnThisDay.tsx:47-68`.
- Billing: `frontend/app/trees/[treeId]/billing/page.tsx:179,211,220-241,249-279,282-294,299-334`; plans `backend/billing/plans.py:52,89-105`; descriptions `backend/billing/views.py:97,176,299`; upgrade sheet `components/billing/UpgradeSheet.tsx:43-46,59-60`.
- Pay: `frontend/app/pay/[token]/page.tsx:14-15,36,56,73-76,124-140`. Checkout: `frontend/app/checkout/[orderId]/page.tsx:31,89-95,99-106`.
- Print: `frontend/app/trees/[treeId]/print/page.tsx:39-47,52-56,64-79,107,119-133`; CSS `globals.css:1317-1352,2097-2131`; `components/print/OrderPrintForm.tsx:79,98,101-114`.
- Reunions: `frontend/app/trees/[treeId]/reunions/page.tsx:37,102-108,186-193,247,251`; CSS `globals.css:2133-2159`.
- Blog: `frontend/app/blog/page.tsx`, `frontend/app/blog/[slug]/page.tsx:80`, `components/blog/BlogChrome.tsx:10-41`, `components/blog/blog.css:74,96-110,124-135`, `components/landing/landing.css:261-262`.
- Staff: `frontend/app/staf/(shell)/layout.tsx:16-25,63-69`; `components/staff/staff.css:39-40,126-145,250-259`; `components/staff/ui.tsx:62-74`; blog editor confirm `frontend/app/staf/(shell)/blog/[id]/page.tsx:171`.
- Errors: `frontend/app/error.tsx:21-35`; `frontend/app/global-error.tsx:12-20`; `frontend/lib/report-error.ts`; no `app/not-found.tsx`.
- Tokens: `globals.css:8-110` (light), `:115-174` (dark), inputs `:324-336`, buttons `:229-313`, `hide-*` `:1907-1918`, modal `:1688-1730`, toast `:1933-1987`.
- Sibling reference: `~/Documents/Project/nusantara-academy/DESIGN.md` (§2 colour with measured contrast, §3 type with 16px input rule, §4 spacing and 48px targets, §4a state illustrations, §5 motion tokens and rules).
- Next 16 view transitions: `frontend/node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`; `Link transitionTypes` (v16.2+) in `.../03-api-reference/02-components/link.md:505-528`.

### Token values (for designers)
- **Light:** forest 900 `#0a2a1e` / 800 `#0f3d2b` / 700 `#16563d` / 600 `#1d7150` / 500 `#2c9068` / 400 `#58ad86` / tint `#e4efe8`; accent-fill `#16563d` (hover `#1d7150`); gold 600 `#8a6420` / 500 `#c19a45` / 400 `#d8b566` / 100 `#f5ecd6` / border `#e8d9ad`; bg `#f6f5f0`; surface `#ffffff`; surface-2 `#f2f0ea`; sand `#ebe7dd`; border `#e6e2d8` / strong `#d4cec0`; ink `#1b1f1a`; ink-soft `#454b43`; muted `#696459`; placeholder `#8f8a7e`; danger `#b0412a` (soft `#f8e6e0`); pending `#9a5a00` (tint `#fff3dc`); person male `#3f7d68` / female `#b0664c` / neutral `#7d786c`; links parent `#c4bca9`, couple `#c19a45`, hi `#1d7150`; hero gradient `radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)`.
- **Dark:** bg `#0f1411`, surface `#171e1a`, surface-2 `#1e2722`, ink `#e9eee6`, muted `#9aa496`, accent-fill `#23764f`, gold-400 `#e0c079`.
- **Radii:** 6 / 8 / 12 / 16 / 22 / 999. **Type:** 11 / 12 / 13 / 15 / 16 / 18 / 22 / 28 / 36 / 44 (rem steps in `globals.css:89-98`); body Inter 16/1.55, letter-spacing −0.006em; h1 `clamp(28px,3.4vw,44px)` Fraunces 500.
- **Shadows:** sm `0 1px 2px rgba(20,30,24,.06)`; md `0 8px 24px -12px rgba(20,30,24,.22), 0 1px 2px rgba(20,30,24,.06)`; lg `0 24px 56px -20px rgba(10,30,22,.32), 0 4px 12px -6px rgba(10,30,22,.12)`; ring `0 0 0 3px rgba(29,113,80,.28)`.
- **Layout:** content max 1200, gutter `clamp(1rem,4vw,2rem)`, app bar 56px; breakpoints 420 / 480 / 520 / 560 / 640 / 760 (phone) / 820 (hide-sm) / 900 (profile, auth) / 960 / 1000 / 1024 (hide-md) / 1100.
