# Landing page audit: Silsilah (jejaksilsilah.id)

Audit date: 2026-12-13. Repo: `the repo` at `main` 06f6167 (working tree untouched; only the pre-existing `?? frontend/AGENTS.md`).
Scope: the public landing at `/` (Indonesian) and `/en` (English), its SEO surface, its client islands, its pricing claims against `backend/billing/plans.py`, and the hand-off to sign-up.

How this was audited:
- Read every landing file (listed in section 1) plus the code behind each claim (billing, proposals, kinship, i18n, login).
- Built an APFS clone of `frontend/` in the scratchpad (`$S/build/frontend`, `next build` with `NEXT_PUBLIC_SITE_URL=https://jejaksilsilah.id`), served it on a local port, and drove it with Playwright (Chromium headless shell) at 320, 360, 390, 412, 820 and 1440 px, light and dark. The scratch server is stopped.
- All sizes are gzip -9 estimates of the real build output. All screenshots are listed in section 18.

`$S` = `(the design session's scratch folder, not in the repo)`.

---

## 0. Summary

The landing is a well-made editorial page: a server-rendered `Landing.tsx` with all copy in `lib/landing-copy.ts`, a calm evergreen-and-brass look (Fraunces + Inter), honest privacy messaging, and copy that is often very good and culturally specific ("Kita ini saudara apa?", the three places family history is lost, "Tuliskan sekarang, selagi mereka yang mengingat masih ada."). SEO plumbing (canonical, hreflang, OG, JSON-LD, sitemap, noindex on private routes) is correct.

The problems are about conversion and truthfulness, not looks:
1. **The Indonesian CTA leads to an English sign-up page.** The app's I18nProvider starts in `"en"` and only switches if `localStorage.silsilah_locale` is set. Visiting `/` never sets it. Measured: clicking "Mulai pohonmu, gratis" opens `/login?mode=register` showing "Create your account", "Username", "Create account", "Use demo account".
2. **The core promise is a paid feature.** The hero says "setiap orang mengisi cabang yang paling mereka kenal" ("everyone fills in the branch they know best"). On Gratis (`max_editors=0`), every invited relative is a viewer, and viewers may only suggest corrections to an existing person's details (`proposals/services.py:140-144`). The ID feature card says relatives join "sebagai penonton atau editor dan mengisi cabangnya sendiri" ("as viewers or editors and fill in their own branch"). The EN card is honest: "on a paid plan they can edit with you".
3. **The kinship demo promises terms the product cannot produce.** The real engine (`backend/people/relationship_utils.py:52-98`) only knows blood relations plus a direct spouse. In the app, Rina (stepmother) and Gita (sister-in-law) come out as "tidak berhubungan darah langsung" ("not directly related by blood"). Budi, Eka and Fajar come out as "saudara laki-laki/perempuan" ("brother/sister"), with no kakak/adik (older/younger) and no tiri (step/half). The landing shows "ibu tiri", "kakak ipar", "adik tiri" and "kakak" as headline examples.
4. **On phones the proof never appears in the first screen.** At 390x844 the demo starts at y=769 px. The page is 12,537 px long (about 15 screens). Below 960 px there is no menu at all, and below 820 px the "Masuk" (log in) button is hidden.
5. **The pricing has small truth errors.** "gratis 2 bulan" ("2 months free") is really 28% off, about 3.4 months. "Pilihan banyak keluarga" ("most families' choice") has no source. Patungan "seikhlasnya" ("any amount") ignores the Rp 10.000 minimum. Paguyuban's "beberapa admin" ("several admins") is not a plan feature. Its "Hingga 2.000+ orang" ("up to 2,000+ people") sits next to a price that buys 500 people.
6. **There is no trust layer.** No privacy policy, terms, refund policy or contact page exists anywhere in the app, and no real proof (testimonials are correctly hidden while empty, but nothing real replaces them).
7. **Cost.** The page is server-rendered on every request (`Cache-Control: private, no-store`) because the root layout calls `headers()`. It ships 222 KB of gzipped JS (33 KB of it is the app's whole i18n dictionary) and 188 KB of preloaded fonts.

Many strong, real, culturally specific features are missing from the page entirely:
- regional kinship terms (Jawa, Sunda, Batak, Minang, Bugis)
- elder voice recordings, recipes and heirlooms (Warisan panel)
- peringatan wafat (7/40/100/1000 days after a death) and the Hijri haul
- "Sumber & versi lain" (sources and other versions of a fact)
- invite codes shown big at a reunion
- the backup admin (Admin cadangan)
- approvals and revert of relatives' edits
- merging duplicates

The highest-leverage work is listed in section 15.

---

## 1. Files and architecture (what renders what)

| File | Role | Component type |
|---|---|---|
| `frontend/app/page.tsx:5,8-10` | `/`, `metadata = landingMetadata("id")`, renders `<Landing locale="id"/>` | server |
| `frontend/app/en/page.tsx:5,8-10` | `/en`, `landingMetadata("en")`, `<Landing locale="en"/>` | server |
| `frontend/components/landing/Landing.tsx` (396 lines) | Whole page markup; helpers `Feature` (357-365) and `PosterMock` (367-396) | server |
| `frontend/components/landing/landing.css` (292 lines) | Landing styles on top of `app/globals.css` tokens | CSS |
| `frontend/components/landing/KinDemo.tsx` (78) | Hero interactive kinship demo | client (`"use client"`) |
| `frontend/components/landing/Pricing.tsx` (92) | Yearly/monthly switch + 4 plan cards; fetches `/api/billing/catalog/` on mount | client |
| `frontend/components/landing/AuthLinks.tsx` (34) | `StartLink` (register or `/trees`), `NavAuth` (Masuk + Mulai gratis, or "Buka pohon saya") | client |
| `frontend/components/landing/LangSwitch.tsx` (27) | ID/EN links; `onClick` → `setLocale(l)` | client |
| `frontend/components/landing/JsonLd.tsx` (77) | schema.org graph (Organization, WebSite, SoftwareApplication + 4 Offers, FAQPage) | server |
| `frontend/components/ThemeToggle.tsx` | moon/sun button in nav | client |
| `frontend/components/Logo.tsx` | SVG mark (3 circles + bracket) | server |
| `frontend/lib/landing-copy.ts` (399) | All copy: `en` (9-200), `id` (204-394), `LANDING` (396), `LANDING_PATH` (399: `{ id: "/", en: "/en" }`) | data |
| `frontend/lib/seo.ts` (38) | `landingMetadata(locale)`: absolute title, description, canonical, hreflang (`id-ID`, `en`, `x-default` → `/`), OG, Twitter | server |
| `frontend/lib/og-image.tsx` (114) | `renderOgImage(locale)` 1200×630; loads Fraunces italic 400 + Inter 500 from Google Fonts (3 s timeout, falls back) | server |
| `frontend/app/opengraph-image.tsx`, `twitter-image.tsx`, `app/en/opengraph-image.tsx`, `app/en/twitter-image.tsx` | OG/Twitter images per language; `alt = meta.ogTitle` | static at build (○) |
| `frontend/lib/site.ts:5` | `SITE_URL` from `NEXT_PUBLIC_SITE_URL` (fallback `http://localhost:3100`) | |
| `frontend/lib/site.ts:12-17` | `FALLBACK_PRICES` (server render + JSON-LD) | |
| `frontend/next.config.js:4,27-32` | `X-Robots-Tag: noindex, nofollow, noarchive` for `/trees`, `/share`, `/join`, `/pay`, `/checkout`, `/login`, `/staf` | |
| `frontend/proxy.ts:6-12` | Sets `x-silsilah-lang` = `id` for `/` and `/blog*`, else `en` | |
| `frontend/app/layout.tsx:54` | Reads that header with `headers()` for `<html lang>`. **This makes every route dynamic.** | server |
| `frontend/app/layout.tsx:67` | Wraps everything in `<Providers>` | |
| `frontend/components/Providers.tsx:8-16` | `I18nProvider` (full app dictionaries), `FeedbackProvider`, `UpgradeSheet` (+ `Modal`), all loaded on the landing | client |

Build result (`$S/build/build.log`):
- `/` and `/en` are **ƒ (Dynamic)**.
- The OG/Twitter images are ○ (static).
- The response header on `/` is `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`.

---

## 2. Section-by-section map (page order)

Heights are measured at 390×844 (mobile, "m") and 1440×900 (desktop, "d").
- Mobile page: 12,537 px (13,542 px at 320 px wide).
- Desktop page: 7,321 px.

### 2.0 Sticky nav (`Landing.tsx:32-51`; css 27-38)
- **Purpose:** brand, section anchors, language, theme, auth.
- **Layout:** 64 px tall, sticky, `background: var(--topbar-bg)` (rgba(255,255,255,.86); dark rgba(18,25,21,.86)), `backdrop-filter: saturate(1.4) blur(14px)`, bottom border `--border`. The wrap is max 1160 px.
- **Copy (ID):** wordmark "Silsilah" (Fraunces, 24 px mark). Links "Cara kerja", "Fitur", "Privasi", "Harga", "Tanya jawab", "Blog". Pill "ID | EN". Theme icon button. "Masuk" (ghost) and "Mulai gratis" (primary). Signed in, these become one "Buka pohon saya".
- **Client islands:** LangSwitch, ThemeToggle, NavAuth.
- **Issues:**
  - At **≤960 px the links are `display:none` and nothing replaces them** (no menu or sheet).
  - At **≤820 px `.hide-sm` also hides "Masuk" and the nav language pill** (`AuthLinks.tsx:30`, `globals.css:1910-1913`). Phones see only logo, theme toggle and "Mulai gratis" (measured nav items at 390: "Silsilah" 106×34, theme 38×38, "Mulai gratis" 115×40).
  - Returning users and relatives with an invite code have no visible entry.
  - Nav order lists "Cara kerja" first, but `#how` is the 5th section.
  - Theme button label is English on the ID page ("Switch to dark theme", `ThemeToggle.tsx:26`). LangSwitch `aria-label="Language"` (`LangSwitch.tsx:12`).
  - NavAuth renders signed-out on the server, then swaps after mount, so the nav shifts for signed-in visitors.

### 2.1 Hero (`Landing.tsx:55-78`, `id="demo"`; css 41-54, 57-84)
- **Purpose:** offer, primary CTA, proof (KinDemo).
- **Layout:**
  - Desktop: 2 columns `minmax(0,1.02fr) minmax(0,1fr)`, gap `clamp(2rem,5vw,3.5rem)`. Padding `clamp(2.5rem,6vw,4.75rem) 0 clamp(2.5rem,5vw,3.75rem)`. A decorative 680 px radial `--forest-tint` blob sits top-right (`.lp-hero::before`).
  - ≤960 px: one column, copy first, demo below.
  - Hero height: m 1,189 px, d 713 px.
- **Copy (ID):**
  - Eyebrow (12 px uppercase, gold-600, tracking .12em): "Aplikasi silsilah keluarga · buatan Indonesia". It wraps to 2 lines on 390.
  - H1 (Fraunces 400, `clamp(2.5rem,5.2vw,4rem)`, i.e. 40 px mobile, 64 px desktop; line-height 1.04, tracking -0.025em): "Pohon keluarga yang *dibangun bersama.*" The em is italic `--forest-600` #1d7150. The H1 is 3 lines on both mobile (125 px) and desktop (200 px).
  - Lede (18 px, lh 1.6, `--ink-soft`, max 58ch): "Undang keluarga lewat WhatsApp, dan setiap orang mengisi cabang yang paling mereka kenal. Pernikahan kedua, adopsi, dan saudara tiri tercatat dengan rapi, dan data kerabat yang masih hidup privat sejak awal." This is 207 chars / 31 words: **6 lines (173 px) on 390**, 4 lines on desktop.
  - CTAs: primary `btn primary lg` "Mulai pohonmu, gratis →" (238×48) → `/login?mode=register` (or `/trees` if signed in). Secondary `btn lg` "Lihat cara kerjanya" (188×48) → `#how`. On 390 they stack (y=505 and 565).
  - Trust list (13 px muted, check icons forest-600): "Gratis untuk 4 generasi" · "Tanpa kartu kredit" · "Ekspor data kapan saja".
  - On ≤820 px, `.lp-mobile-lang` puts the ID/EN pill inside the hero under the trust list, which pushes the demo about 60 px lower.
- **Visual:** KinDemo card (section 4). On 390 the **demo top is at 769 px** (360: 797; 320: 896): below the fold on every phone, and further below in WhatsApp's in-app browser.

### 2.2 Strip (`Landing.tsx:80-85`; css 87-91)
- **Purpose:** list of structures the app handles.
- **Layout:** white band with border-block; flex-wrap; gold 6 px dots. m 159 px tall, d 60 px.
- **Copy (ID):** "Bisa mencatat yang tak muat di bagan kertas:" ("records what won't fit on a paper chart:"), then "Pernikahan kedua" · "Adopsi" · "Saudara tiri" · "Orang tua tak diketahui" · "Lima generasi atau lebih".
- **Server.** Text only. No visual shows these structures, and the demo above does not show adoption or an unknown parent.

### 2.3 Problem (`Landing.tsx:88-105`; css 99-106)
- **Purpose:** why start now.
- **Layout:** section head (eyebrow + H2), then 3 columns separated by 1 px borders (`--border-strong` top), then a "resolve" line with a 28 px logo. ≤640 px: one column with top borders. m 1,001 px, d 667 px.
- **Copy (ID):**
  - Eyebrow "Kenapa keluarga mulai".
  - H2 "Saat ini sejarah keluargamu tersimpan di tiga tempat, dan tak satu pun bertahan lama."
  - Col 1: H3 "Ingatan para sesepuh" / "Nenekmu tahu sepupu mana menikah dengan siapa, dan dari mana keluarga berasal. Belum ada yang menuliskannya." / risk (13 px gold-600) "Hilang dalam satu generasi".
  - Col 2: "Grup WhatsApp" / "Foto lama dikirim menjelang Lebaran, semua bertanya "ini siapa?", lalu seminggu kemudian tenggelam di bawah 900 pesan." / "Hilang tertimbun obrolan".
  - Col 3: "Sekotak foto cetak" / "Foto pernikahan, bagan tulisan tangan dari reuni dulu, beberapa nama di balik foto. Hanya satu salinan, di satu rumah." / "Hilang karena banjir atau pindahan".
  - Resolve (Fraunces `clamp(1.2rem,2vw,1.4rem)`): "Silsilah menyatukan ketiganya dalam satu pohon yang bisa dilihat dan dilengkapi seluruh keluarga."
- **Server.** No imagery.

### 2.4 Kinship terms (`Landing.tsx:108-128`; css 109-118)
- **Purpose:** the "how are we related" differentiator.
- **Layout:** white band. 2 columns `0.9fr/1.1fr`; the left copy is sticky at `top:96px` (static ≤960). The right column is a `<dl>` list: pair on the left ("**Dewi** bagi **Citra**"), the term right-aligned in Fraunces italic 1.65rem forest-600 (1.35rem ≤640), the explanation underneath (13 px muted). m 916 px, d 648 px.
- **Copy (ID):**
  - Eyebrow "Kita ini saudara apa?".
  - H2 "Tahu sebutan untuk setiap orang."
  - Lede "Pilih dua orang, dan Silsilah menyebutkan hubungannya dengan istilah yang biasa dipakai keluargamu. Tak perlu menebak-nebak lagi saat reuni."
  - Button "Coba di keluarga contoh →" → `#demo`. This anchor is the whole hero section, not the demo card. On phones the user lands about 700 px above the demo, under the sticky nav.
  - Terms:
    - "Dewi bagi Citra · tante · Adik perempuan ayahnya"
    - "Gita bagi Citra · kakak ipar · Istri kakak laki-lakinya, Budi"
    - "Eka bagi Citra · adik tiri · Satu ayah, beda ibu"
    - "Hana bagi Citra · keponakan · Anak dari kakak laki-lakinya"
    - "Dua cicit dari cabang yang berbeda · sepupu dua kali · Kakek atau nenek mereka bersaudara kandung"
- **Server.**
- **Truth issue:** see section 6.1. "kakak ipar" and "adik tiri" are not produced by the app's engine. "tante" comes out as "bibi" and "sepupu dua kali" as "sepupu ke-2". "Pilih dua orang" ("pick any two people") is not what the demo does: it only relates people to Citra.

### 2.5 Features bento (`Landing.tsx:131-169`; css 121-137)
- **Purpose:** feature overview.
- **Layout (desktop):** 6-column grid, gap 1.25 rem.
  - Card 1 "big" spans 4 columns with 2 inner columns: copy plus a WhatsApp-like chat mock.
  - Card 2 "tall" spans 2 columns: icon, copy, stat "500+".
  - Then 3 small cards span 2 each.
  - All cards: white, 1 px border, 16 px radius, 28 px padding, 40 px icon tile (forest-tint bg, 8 px radius).
- **≤960 px:** big spans 6, tall spans 3, 3rd child spans 3, the last two span 6. This leaves an uneven pair of full-width small cards.
- **≤640 px:** everything spans 6. On m the section is 1,899 px tall (five stacked white cards).
- **Copy (ID):**
  - Eyebrow "Semua di satu tempat". H2 "Dibuat untuk cara keluarga Indonesia berbagi."
  - Card 1: H3 "Undang lewat grup WhatsApp keluarga" / "Kirim satu tautan. Kerabat bergabung sebagai penonton atau editor dan mengisi cabangnya sendiri. Penonton dan kontributor tidak pernah membayar." (**inaccurate on Gratis**, and it differs from the EN text).
  - Chat mock (aria-hidden, `lang="id"`), same in both locales:
    - Outgoing bubble (forest-tint): "Assalamualaikum semua, ini pohon keluarga Bani Rahman. Tolong isi cabang masing-masing ya 🙏"
    - Link card (gold left border): "Bani Rahman · Silsilah" / "214 orang · 5 generasi"; time "19.42".
    - Reply from "Tante Dewi" (terracotta name): "Masya Allah, foto Bapak waktu muda ada di sini. Saya tambahkan anak-anak saya ya"; time "19.47".
  - Card 2: "Pohon yang tetap mudah dibaca" / "Geser, perbesar, dan lipat cabang. Fokus ke leluhur atau keturunan satu orang." / stat "500+" (Fraunces 2.5rem forest-600) / "orang dalam satu pohon, tetap mudah dijelajahi".
  - Card 3: "Foto, kisah, lini masa" / "Simpan perantauan, pernikahan, dan kenangan yang membuat sebuah nama menjadi sosok."
  - Card 4: "Setiap perubahan tercatat" / "Lihat siapa mengubah apa dan kapan, jadi pohon yang ramai tetap bisa dipercaya."
  - Card 5: "Bawa pohon lamamu" / "Impor file GEDCOM dari aplikasi lain, dan ekspor semuanya kapan pun kamu mau."
  - Icons (lucide): Users, Network, Camera, History, FileDown.
- **Server.** No real product UI anywhere. The chat mock does not look like WhatsApp (no WA bubble colours, no link-preview image), and the "214 orang" family is fictional but not labelled "Contoh" (example).

### 2.6 Privacy band (`Landing.tsx:172-205`; css 140-158)
- **Purpose:** the main objection, privacy of living relatives.
- **Layout:** deep forest band (`--lp-deep` #0f3d2b; dark #102a1f) with text `--lp-on-deep` #eef4ef and soft text #b9cfc2. 2 columns: copy plus two cards compared side by side ("Editor melihat" vs "Penonton melihat"). ≤640: cards stack and the photo tile becomes 3:1. m 1,192 px, d 620 px.
- **Copy (ID):**
  - Eyebrow (gold-400) "Privat sejak awal".
  - H2 "Data keluargamu tetap di dalam keluarga."
  - Lede "Tanggal lahir, foto, dan catatan kerabat yang masih hidup disembunyikan dari penonton dan tautan publik. Semuanya disaring di server kami, sebelum sampai ke layar penonton."
  - Points (lock icons):
    - "**Kamu yang menentukan peran.** Pemilik, editor, atau penonton, untuk setiap orang yang kamu undang."
    - "**Tanpa iklan, selamanya.** Kami tidak menjual data keluarga atau memakainya untuk iklan."
    - "**Datamu milikmu.** Ekspor seluruh pohon sebagai GEDCOM kapan saja, di paket apa pun."
  - Cards (`role="img"`, label "Yang dilihat editor dibandingkan penonton"). The left card shows the photo tile (terracotta gradient #b0664c→#7a3f2c with "N"), then Nama "Nadia Putri", Lahir "12 Mar 1967", Catatan "Pindah ke Bandung, 1990". The right card shows the striped "Foto disembunyikan", "Nadia Putri", Lahir *Privat*, Catatan *Privat*. "Nadia Putri" and "N" are hard-coded in `Landing.tsx:187-198`.
- **Server.**
- **Good.** It does not say that **names of living relatives stay visible on public links** (a deliberate product decision, memory `share-page-is-showcase.md`). Worried parents assume "privat" means everything is hidden.

### 2.7 How it works (`Landing.tsx:208-224`, `id="how"`; css 161-166)
- **Purpose:** effort expectation.
- **Layout:** `<ol>` with 3 columns. Each step has a 2 px top rule and a 32 px numbered circle (forest-600 outline) via a CSS counter. ≤640 px: one column with a 2.5 rem gap. m 842 px, d 535 px.
- **Copy (ID):**
  - Eyebrow "Cara kerja". H2 "Tiga generasi pertamamu dalam sepuluh menit."
  - Step 1: time "2 menit" / H3 "Tambahkan dirimu dan orang tua" / "Lalu kakek dan nenekmu. Cukup nama saja; tanggal dan foto bisa menyusul." (This matches the app's `GuidedStart` onboarding: me → parents → fatherParents → motherParents.)
  - Step 2: "1 menit" / "Bagikan tautan ke keluarga" / "Tempel di grup WhatsApp keluarga, lalu pilih siapa yang boleh mengedit dan siapa yang hanya melihat." (Editing requires a paid plan.)
  - Step 3: "Seminggu ke depan" / "Lihat cabangnya terisi" / "Setiap kerabat menambahkan yang mereka tahu. Foto lama dan nama yang terlupa kembali muncul." (Adding people requires a paid plan.)
- **Server.** Text only, no UI snippets.

### 2.8 Print (`Landing.tsx:227-242`, `id="print"`, `.lp-tight` no top padding; css 169-185)
- **Purpose:** physical keepsakes (revenue).
- **Layout:** 2 columns: PosterMock (left), copy (right).
  - The poster is 260 px wide, aspect .72, cream #fbf8f0 with a 10 px #3b2f22 frame, rotated -2deg. It holds a 200×130 SVG mini tree with dots coloured m #16563d, f #b0664c, g #c19a45.
  - A green book (gradient #0b2a1e→#16563d) is rotated 5deg. On phones it covers the poster's foot text.
  - Stage: `--surface-2`, 22 px radius, min-height 400 px (340 px ≤640).
  - m 1,005 px, d 616 px.
- **Copy (ID):**
  - Eyebrow "Untuk Lebaran dan setiap reuni". H2 "Bawa pohonnya ke acara kumpul keluarga."
  - Lede "Pesan poster berbingkai untuk ruang tamu orang tuamu, atau buku silsilah untuk setiap rumah di acara reuni. Dicetak langsung dari pohonmu, jadi selalu versi terbaru."
  - Price list: "Poster A2 — mulai Rp 149.000"; "Poster A1 berbingkai — Rp 349.000"; "Buku silsilah, per eksemplar — Rp 175.000"; "Mulai 25 buku — diskon 10%".
  - CTA "Mulai pohonmu →".
  - Poster text: "SILSILAH KELUARGA" / *Bani Rahman* / "5 GENERASI · 214 NAMA"; book "BUKU SILSILAH" / *Bani Rahman*.
- **Server.** The print prices are **hard-coded strings** in the copy, not read from the catalog, so they can drift from `plans.py`.

### 2.9 Voices / testimonials (`Landing.tsx:245-262`)
- Rendered **only if `c.voices.items.length > 0`**. Both locales have `items: []` (`landing-copy.ts:138`, `:332`), so the section is hidden.
- The prepared copy is eyebrow "Dari keluarga pengguna Silsilah", H2 "Kata mereka setelah minggu pertama."
- The rule (CLAUDE.md and the comment at `landing-copy.ts:134`) is **real quotes only**.

### 2.10 Pricing (`Landing.tsx:265-285`, `id="pricing"`; `Pricing.tsx`; css 195-221)
- **Purpose:** plans.
- **Layout:**
  - Section head, then a segmented radiogroup "Tahunan [gratis 2 bulan] | Bulanan", then 4 cards (4 columns; 2×2 ≤960; 1 column ≤640).
  - Cards: white, 16 px radius, padding 1.6rem 1.35rem. Featured card has a 2 px `--forest-600` border plus a badge.
  - Below the cards: an "always free" note bar, then a gold Paguyuban callout.
  - **m 2,283 px (2.7 screens)**, d 998 px.
- **Copy (ID):**
  - Eyebrow "Harga". H2 "Satu paket untuk seluruh keluarga."
  - Lede "Hanya pemilik pohon yang membayar. Kerabat bisa patungan sampai paketnya terpenuhi."
  - Gratis:
    - Tag "Untuk memulai pohonmu"; "Rp 0"; sub "Gratis selamanya".
    - Features ✓: "Hingga 50 orang, 4 generasi"; "Penonton tanpa batas yang bisa menyarankan koreksi"; "Foto profil untuk semua orang"; "Privasi serta impor & ekspor GEDCOM".
    - Button "Mulai gratis".
  - Keluarga:
    - Badge "Pilihan banyak keluarga"; tag "Untuk penjaga silsilah keluarga".
    - Yearly "Rp 249.000 / tahun" with sub "Sekitar Rp 20.750 per bulan". Monthly "Rp 29.000 / bulan" with sub "Bisa berhenti kapan saja, tidak ada yang dihapus".
    - Features: "Orang & generasi tanpa batas"; "Kerabat ikut mengedit, dengan persetujuan Anda"; "Galeri foto, dokumen & rekaman (20 GB)" (on 390 it breaks as "(20 / GB)"); "Ekspor poster & buku HD".
    - Primary button "Mulai gratis, upgrade nanti".
  - Warisan:
    - Tag "Sekali bayar, seumur hidup"; "Rp 1.490.000 sekali bayar"; sub "Hanya untuk 1.000 keluarga pertama".
    - Features: "Semua fitur Keluarga"; "Tanpa perpanjangan".
    - Button "Mulai gratis".
  - Paguyuban:
    - Tag "Untuk paguyuban keluarga"; "mulai" (12 px) above "Rp 2.500.000 / tahun". On desktop "/ tahun" wraps alone onto its own line.
    - Sub "Hingga 2.000+ orang".
    - Features: "Reuni & RSVP"; "Nama paguyuban di cetakan"; "Diskon buku 15–20%".
    - Button "Mulai gratis".
  - Note bar (lock icon): "**Selalu gratis di setiap paket:** mengundang kerabat, perlindungan privasi, dan ekspor data. Jika paket berakhir, tidak ada yang dihapus."
  - Callout (HeartHandshake icon in a 48 px white circle, bg gold-100 #f5ecd6, border #e8d9ad): H3 "Trah, bani, atau marga dengan kepanitiaan?" / "Paguyuban memberi beberapa admin, RSVP reuni dengan jumlah tamu, dan nama paguyuban di setiap hasil cetak."
- **Client:** `Pricing.tsx`.
- **Every plan's CTA goes to the same `/login?mode=register`.** Warisan and Paguyuban buyers get "Mulai gratis" ("start free") with no plan intent carried through and no contact path. Full truth check in section 5.

### 2.11 FAQ (`Landing.tsx:288-303`, `id="faq"`; css 224-234)
- **Layout:** 2 columns (`0.8fr/1.2fr`), sticky head. `<details>`/`<summary><h3>` with a "+" that rotates 45deg (200 ms); the first item is open. m 823 px, d 571 px.
- **Copy (ID):**
  - Eyebrow "Tanya jawab". H2 "Pertanyaan yang sering diajukan."
  - Q/A:
    1. "Benar-benar gratis?" — "Ya. Pohon hingga 50 orang dalam 4 generasi, dengan penonton tanpa batas, gratis selamanya. Upgrade saat ingin menelusuri sampai buyut, mengajak kerabat jadi editor, atau menyimpan galeri foto."
    2. "Siapa yang membayar, dan apa itu patungan?" — "Hanya pemilik pohon yang perlu membayar, sekali untuk seluruh keluarga. Dengan patungan, pemilik membagikan tautan dan kerabat ikut membayar seikhlasnya sampai paket terpenuhi."
    3. "Bisakah keluarga melihat pohon tanpa akun?" — "Bisa, lewat tautan khusus lihat yang bisa kamu aktifkan atau matikan. Tanggal lahir, foto, dan catatan kerabat yang masih hidup tetap tersembunyi di tautan itu."
    4. "Kami sudah punya pohon di aplikasi lain. Bisa dipindahkan?" — "Bisa. Impor file GEDCOM, dan orang beserta hubungannya ikut pindah. Kamu juga bisa mengekspor kembali ke GEDCOM kapan saja."
    5. "Apa yang terjadi kalau berhenti membayar?" — "Tidak ada yang dihapus. Pohon, foto, dan kisah tetap ada. Kamu hanya tidak bisa menambah melebihi batas gratis sampai diperpanjang."
    6. "Bagaimana cara membayar?" — "QRIS, dompet digital (GoPay, OVO, DANA), transfer bank, atau kartu, lewat web."
- **Server.** The same 6 Q/As feed the FAQPage JSON-LD.

### 2.12 Final CTA (`Landing.tsx:306-313`; css 237-245)
- **Layout:** deep band, centred, plus a gold radial glow (rgba(193,154,69,.18)) at the bottom. m 444 px, d 555 px.
- **Copy (ID):**
  - Eyebrow (gold-400) "Mulai minggu ini".
  - H2 (`clamp(2.1rem,4.6vw,3.5rem)`, max 18ch): "Tuliskan sekarang, *selagi mereka yang mengingat masih ada.*" The em is italic gold-400 #d8b566.
  - Sub "Tiga generasi pertama hanya butuh sepuluh menit."
  - Button (light, #eef4ef on #0f3d2b) "Mulai pohonmu, gratis →".

### 2.13 Footer (`Landing.tsx:316-352`; css 248-258)
- **Layout:** `--lp-deep-2` #0b2a1e; grid `1.4fr + 3×1fr` (2 columns ≤960, 1 column ≤640).
- **Copy (ID):**
  - About: logo (gold-400) "Silsilah" + "Aplikasi pohon keluarga online untuk keluarga Indonesia. Dibuat di Indonesia."
  - "PRODUK": "Fitur", "Harga", "Poster & buku silsilah" (#print), "Paguyuban" (→ #pricing).
  - "BANTUAN": "Tanya jawab", "Blog", "Masuk", "Buat akun".
  - "BAHASA": "Bahasa Indonesia", "English".
  - Legal line: "© 2026 Silsilah" · "Setiap keluarga punya cerita."
- **Missing:** privacy policy, terms, refund policy, contact (email/WhatsApp), company or owner identity. None of these pages exist in `app/` at all.

---

## 3. All copy, Indonesian and English (`lib/landing-copy.ts`)

The ID text is quoted in section 2. Below is the EN counterpart for every key, plus keys not yet quoted. (`en` lines 9-200, `id` lines 204-394.)

| Key | EN | ID |
|---|---|---|
| meta.title | "Silsilah: Online Family Tree You Build Together, Free" (53 ch) | "Silsilah: Aplikasi Pohon Keluarga Online, Gratis" (48 ch) |
| meta.description | "Build your family tree with relatives over WhatsApp. Handles remarriage, adoption and half-siblings. Private by default. Free for up to 50 people and 4 generations." | "Buat silsilah keluarga bersama kerabat lewat WhatsApp. Mendukung pernikahan kedua, adopsi, dan saudara tiri. Privat sejak awal. Gratis hingga 50 orang dan 4 generasi." |
| meta.ogTitle | "The family tree your relatives build together." | "Pohon keluarga yang dibangun bersama." |
| meta.ogKicker | "Online family tree · made in Indonesia" | "Aplikasi silsilah keluarga · buatan Indonesia" |
| nav | How it works / Features / Privacy / Pricing / FAQ / Blog / Log in / Start free / Open my trees / (aria) Main | Cara kerja / Fitur / Privasi / Harga / Tanya jawab / Blog / Masuk / Mulai gratis / Buka pohon saya / Utama |
| hero.eyebrow | "Online family tree · made in Indonesia" | "Aplikasi silsilah keluarga · buatan Indonesia" |
| hero.title + titleEm | "The family tree your relatives" + "build together." | "Pohon keluarga yang" + "dibangun bersama." |
| hero.sub | "Invite the family from WhatsApp, and everyone adds the branch they know best. Remarriages, adoptions and half-siblings fit naturally, and living relatives stay private by default." (179 ch) | (quoted in 2.1, 207 ch) |
| hero.cta / cta2 | "Start your tree, free" / "See how it works" | "Mulai pohonmu, gratis" / "Lihat cara kerjanya" |
| hero.trust | "Free for 4 generations", "No card needed", "Export your data anytime" | "Gratis untuk 4 generasi", "Tanpa kartu kredit", "Ekspor data kapan saja" |
| demo.label/head/tap/live/you | "Interactive demo of Citra's family tree" / "Citra's family" / "tap anyone" / "Live demo" / "You" | "Demo interaktif pohon keluarga Citra" / "Keluarga Citra" / "ketuk siapa saja" / "Demo langsung" / "Kamu" |
| demo.rel.bapak | "Grandfather" · kakek · "Your father's father" | "kakek" · "Ayah dari ayahmu" |
| demo.rel.ibu | "Grandmother" · nenek · "Your father's mother" | "nenek" · "Ibu dari ayahmu" |
| demo.rel.dewi | "Aunt" · tante · "Your father's younger sister" | "tante" · "Adik perempuan ayahmu" |
| demo.rel.nadia | "Mother" · ibu · "Your mother" | "ibu" · "Ibumu" |
| demo.rel.ahmad | "Father" · ayah · "Your father" | "ayah" · "Ayahmu" |
| demo.rel.rina | "Stepmother" · ibu tiri · "Your father's second wife" | "ibu tiri" · "Istri kedua ayahmu" |
| demo.rel.budi | "Older brother" · kakak · "Same mother and father" | "kakak" · "Kakak laki-lakimu, satu ayah dan ibu" |
| demo.rel.gita | "Sister-in-law" · kakak ipar · "Married to your brother Budi" | "kakak ipar" · "Istri kakakmu, Budi" |
| demo.rel.citra | "You" · "That's you, Citra. Tap someone else." | "kamu" · "Itu kamu, Citra. Ketuk kerabat lain." |
| demo.rel.eka | "Half-sister" · adik tiri · "Younger, same father" | "adik tiri" · "Adik perempuanmu, satu ayah" |
| demo.rel.fajar | "Half-brother" · adik tiri · "Younger, same father" | "adik tiri" · "Adik laki-lakimu, satu ayah" |
| demo.rel.hana | "Niece" · keponakan · "Your brother Budi's daughter" | "keponakan" · "Anak perempuan Budi, kakakmu" |
| strip | "Handles what paper charts can't:" + "Second marriages", "Adoption", "Half-siblings", "Unknown parents", "Five or more generations" | (2.2) |
| problem | eyebrow "Why families start"; title "Right now, your family history is in three places, and none of them last."; "One elder's memory" / "Your grandmother knows which cousin married whom and where the family came from. Nobody has written it down." / "Lost with one generation"; "The WhatsApp group" / "Old photos get posted before Lebaran, everyone replies "who is this?", and a week later they are buried under 900 messages." / "Lost in the scroll"; "A box of prints" / "Wedding photos, a hand-drawn chart from an old reunion, a few names on the back of a picture. One copy, in one house." / "Lost to one flood or move"; resolve "Silsilah puts all three into one tree the whole family can see and add to." | (2.3) |
| kin | eyebrow "How are we related?"; title "It knows what to call everyone."; sub "Pick any two people and Silsilah names the relationship, in English or in the Indonesian terms your family actually uses. No more guessing at the reunion."; cta "Try it on the demo family"; to "to"; whys: "Her father's younger sister", "Married to her older brother Budi", "Same father, different mother", "Her brother's daughter", label "Two great-grandchildren from different branches" + "Second cousins: their grandparents were siblings" (terms stay Indonesian, `lang="id"`) | (2.4) |
| features | eyebrow "Everything in one place"; title "Built for the way Indonesian families actually share."; invite "Invite from the family WhatsApp group" / "Send one link. Relatives join for free as viewers and can suggest corrections; on a paid plan they can edit with you. Relatives never pay."; tree "A tree that stays readable" / "Pan, zoom and fold branches. Focus on one person's ancestors or descendants." / "500+" / "people in one tree, still easy to explore"; stories "Photos, stories, timelines" / "Keep the migrations, marriages and memories that turn a name into a person."; history "Every edit is recorded" / "See who changed what and when, so a busy family tree stays trustworthy."; gedcom "Bring your old tree" / "Import a GEDCOM file from another app, and export everything whenever you want." | (2.5) |
| chat | same Indonesian lines in both; cardMeta EN "214 people · 5 generations" | "214 orang · 5 generasi" |
| privacy | eyebrow "Private by default"; title "Your family's details stay in the family."; sub "Birth dates, photos and notes of living relatives are hidden from viewers and public links. They are removed on our servers, before anything reaches a viewer's screen."; points "You choose roles." "Owner, editor or viewer, for each person you invite." / "No ads, ever." "We don't sell family data or use it for advertising." / "Yours to take." "Export the whole tree as GEDCOM at any time, on any plan."; compare "What an editor sees compared with a viewer"; "Editor sees"/"Viewer sees"/"Name"/"Born"/"Notes"/"Private"/"Photo hidden"; "12 Mar 1967"; "Moved to Bandung, 1990" | (2.6) |
| how | eyebrow "How it works"; title "Your first three generations in ten minutes."; "2 minutes" "Add yourself and your parents" "Then your grandparents. Only a name is required; dates and photos can come later."; "1 minute" "Share the link with family" "Paste it in the family WhatsApp group and choose who can edit and who can only view."; "Over the next week" "Watch the branches fill in" "Each relative adds what they know. Old photos and forgotten names come back." | (2.7) |
| print | eyebrow "For Lebaran and every reunion"; title "Bring the tree to the gathering."; sub "Order a framed poster for your parents' living room, or a family book for every household at the reunion. Printed straight from your tree, so it is always the latest version."; items "Poster A2 — from Rp 149.000", "Framed poster A1 — Rp 349.000", "Family book, per copy — Rp 175.000", "25 books or more — 10% off"; cta "Start your tree"; poster "Silsilah keluarga" / "Bani Rahman" / "5 GENERATIONS · 214 NAMES" / "Buku Silsilah" | (2.8) |
| voices | "From families using Silsilah" / "What families say after the first week." / [] | "Dari keluarga pengguna Silsilah" / "Kata mereka setelah minggu pertama." / [] |
| pricing | eyebrow "Pricing"; title "One plan for the whole family."; sub "Only the tree's owner pays. Relatives can chip in with patungan until the plan is covered."; "Billing cycle"; "Yearly"/"Monthly"; save "2 months free"; "/ year"; "/ month"; "once"; "from"; popular "Most families"; "About {x} a month"; "Cancel anytime, nothing is deleted"; "Free forever"; gratis tag "To start your tree" + "Up to 50 people, 4 generations" / "Unlimited viewers who can suggest corrections" / "A profile photo for everyone" / "Privacy and GEDCOM import & export"; keluarga "For the family keeper" + "Unlimited people & generations" / "Relatives edit with you, with your approval" / "Photo gallery, documents & recordings (20 GB)" / "HD poster & book export"; warisan "Pay once, keep for life" / "First 1,000 families only" / "Everything in Keluarga" / "No renewals, ever"; paguyuban "For family associations" / "Up to 2,000+ people" / "Reunions & RSVPs" / "Association name on prints" / "15–20% off books"; cta "Start free"; ctaFeatured "Start free, upgrade later"; "Always free on every plan:" "inviting relatives, privacy protection and exporting your data. If a plan lapses, nothing is deleted."; pag "Trah, bani or marga with a committee?" / "Paguyuban gives you several admins, reunion RSVPs with headcount, and your association's name on every print." | (2.10) |
| faq | "FAQ" / "Questions families ask."; "Is it really free?" — "Yes. A tree of up to 50 people across 4 generations, with unlimited viewers, is free forever. Upgrade when you want to go back to great-grandparents, add relatives as editors, or keep a photo gallery."; "Who pays, and what is patungan?" — "Only the tree's owner needs to pay, once for the whole family. With patungan, the owner shares a link and relatives chip in any amount until the plan is covered."; "Can my family see our tree without an account?" — "Yes, through a view-only link you can turn on or off. Birth dates, photos and notes of living relatives stay hidden on those links."; "We already have a tree in another app. Can we bring it?" — "Yes. Import a GEDCOM file and your people and relationships come across. You can export back to GEDCOM at any time."; "What happens if we stop paying?" — "Nothing is deleted. Your tree, photos and stories stay. You just can't add beyond the free limits until you renew."; "How do I pay?" — "QRIS, e-wallets (GoPay, OVO, DANA), bank transfer or card, on the web." | (2.11) |
| final | "Start this week" / "Write it down" + "while the people who remember are still here." / "Your first three generations take ten minutes." / "Start your tree, free" | (2.12) |
| footer | about "An online family tree for Indonesian families. Made in Indonesia."; Product/Help/Language; Features/Pricing/"Posters & family books"/Paguyuban; FAQ/"Blog (Indonesian)"/"Log in"/"Create an account"; tagline "Every family has a story." | (2.13) |

Strings hard-coded outside the copy file:
- "Silsilah" wordmark (`Landing.tsx:35,319`); "19.42"/"19.47" (148,153); "Nadia Putri" (189,198); "N" (187); "Bahasa Indonesia"/"English" (343-344); "© {year} Silsilah" (348).
- "Rp 0" (`Pricing.tsx:38`).
- KinDemo names and years (`KinDemo.tsx:9-20`).
- ThemeToggle labels (English only) and LangSwitch "Language" + "ID"/"EN".
- Root layout fallback metadata is English: "Silsilah: Your family's story, beautifully mapped" (`layout.tsx:25`).
- `manifest.webmanifest`: name "Silsilah — Family Trees", English description, `background_color #f3ede2` (not a token; `--bg` is #f6f5f0), `theme_color #14503a` (the `--grad-hero` mid stop; `--accent-fill` is #16563d).

**Register (voice):** the landing ID copy uses "kamu/-mu" throughout (about 35 occurrences) and "Anda" once ("dengan persetujuan Anda", `landing-copy.ts:351`). The app dictionaries use "Anda" 59× vs "kamu" 7× (`lib/i18n*.ts`). So the voice changes between the landing and the app (when the app is even in Indonesian, see 7.1).

---

## 4. KinDemo: what it does and how

`components/landing/KinDemo.tsx` (client):
- **Data:**
  - 12 people placed by percentage in a 100×100 box (`PEOPLE`, lines 8-21).
    - Row y=11: Bapak Rahman (x38, 1940–2015, deceased), Ibu Siti (x62, 1943–2020, deceased).
    - Row y=38: Dewi (12, 1968–), Nadia (33, 1967–), Ahmad (54, 1965–), Rina (75, 1972–).
    - Row y=65: Budi (12, 1992–), Gita (31, 1993–), Citra (51, 1994–, "you"), Eka (70, 2005–), Fajar (89, 2008–).
    - Row y=90: Hana (21.5, 2020–).
  - `COUPLES` (line 23): 4 short dashed segments: "M46 11 H54", "M41 38 H46", "M62 38 H67", "M20 65 H23".
  - `BUSES` (24-29): 4 parent→children paths, each tagged with the children it reaches.
- **Rendering:**
  - `<figure class="lp-demo" aria-label>`, header ("**Keluarga Citra** · ketuk siapa saja" plus a gold pulsing dot "Demo langsung").
  - Canvas: `aspect-ratio: 1/0.86`, 16 px dot grid in `--canvas-dot`.
  - Lines: an absolute `<svg viewBox="0 0 100 100" preserveAspectRatio="none">` with `vector-effect: non-scaling-stroke`. Stroke 1.6 in `--link-parent` #c4bca9. Couples are dashed `3 3` in `--link-couple` #c19a45. "On" paths get `--link-hi` #1d7150 at 2.4 px, with a 0.25 s stroke transition.
  - Each person is a `<button class="lp-node">` at `left/top %` with `transform: translate(-50%,-50%)`:
    - Avatar: 36 px circle (28 px ≤640) with initials (11 px / 10 px, weight 600, white). Fill `--person-male` #3f7d68 or `--person-female` #b0664c. Citra is gold #c19a45 with #2a2110 text. Deceased get `grayscale(.45)` and opacity .85.
    - Name: 11 px (9.5 px ≤640). Years: 9.5 px, hidden ≤640.
  - Selected state: ring `0 0 0 2px surface, 0 0 0 4px forest-600`. Hover: avatar scale 1.08 (0.15 s). `aria-pressed`.
- **Interaction:**
  - `useState("dewi")`. Clicking a node sets `picked`.
  - Answer box (`aria-live="polite"`, forest-tint bg, min-height 68 px): term (Fraunces 1.4rem forest-600) plus EN alt term (italic gold-600), and the gloss "**Name** · gloss".
  - Lit buses = buses whose `to` list intersects `PATH_TO_CITRA[picked]` (lines 31-35).

### 4.1 Defects (measured with Playwright, `$S/audit/demo/demo.json`)
1. **The default selection shows a broken path.**
   - `PATH_TO_CITRA.dewi = ["dewi","ahmad"]` (line 32), so only the grandparents' bus lights up. The Ahmad→Citra bus stays grey.
   - Compare Bapak Rahman, which lights both buses. Every first-time visitor sees this.
   - Fix: `dewi: ["dewi","ahmad","citra"]`.
2. **Off-path highlights, and marriages never light up.**
   - Rina lights the Eka/Fajar bus plus the Budi/Citra bus. The Ahmad–Rina marriage link (the real connection) never lights.
   - Gita lights Hana's drop plus the Budi/Citra bus. The Budi–Gita link never lights.
   - `COUPLES` have no lit state at all.
3. **In-laws sit under sibling bars, so they read as children.**
   - Nadia (Ahmad's wife) sits between Dewi and Ahmad, under the grandparents' bar.
   - Gita (Budi's wife) sits between Budi and Citra, under the Nadia–Ahmad bar.
   - Screenshots: `$S/audit/demo/demo-pick-Gita.png`, `$S/audit/shots/id-desktop-1440-light-fold.png`.
   - This breaks the app's own layout rule (spouses beside their partner, bars spanning only the children; CLAUDE.md "Tree lines are drawn per family").
   - Fix for row 3: Gita, Budi | Citra | Eka | Fajar (in-law on the outer side).
   - Row 2 has one unavoidable crossing because Ahmad has two wives. Either put both wives on one side (Dewi | Ahmad, Nadia, Rina, with the Ahmad–Rina link raised over Nadia), or style in-laws distinctly (outlined avatar or "menantu" tag).
4. **Couple connectors float.** The dashes are fixed % segments ("M41 38 H46" while Nadia is at 33% and Ahmad at 54%), so they never touch the avatars. At 820 px (single-column, full-width demo, about 780 px) they hang mid-air and the composition is sparse (`$S/audit/shots/id-tablet-820-light-fold.png`).
5. **Nodes jump on press.**
   - `globals.css:258-259` `button:active, .btn:active { transform: scale(0.98) }` (specificity 0,1,1) beats `.lp-node` (0,1,0) and drops `translate(-50%,-50%)` while pressed.
   - Measured on keyboard Space: Ahmad moves from x=1018,y=321 to x=1037,y=354 (`transform: matrix(0.98,0,0,0.98,0,0)`).
   - The same happens on touch whenever `:hover` isn't applied.
   - Fix: CSS `translate: -50% -50%` (individual property), or `.lp-node:active { transform: translate(-50%,-50%) scale(.98) }`.
6. **Mobile legibility and target size.**
   - At 390: node boxes are 28×41 px (Ibu Siti 30×41, Bapak Rahman 66×41). This is below 44×44 (it passes WCAG 2.2's 24 px minimum).
   - Names are 9.5 px; years are hidden.
   - The header wraps to 2 lines ("Keluarga Citra · ketuk siapa / saja", "Demo / langsung").
   - Bapak Rahman and Ibu Siti labels are 11 px apart at 320 px, 20 px at 360 (no overlap).
7. **12 separate tab stops** (one per node). There are no arrow keys, no roving tabindex, and no "skip demo" link.
8. **Dark mode:** initials are white on #d99178 (2.54:1) and #6fb39a (2.44:1), which fails AA.
9. **The demo is weaker than the copy around it.**
   - The strip promises "Adopsi" and "Orang tua tak diketahui". The demo shows neither (no dashed adoption drop, no "belum diisi" placeholder) and no cousin.
   - The kin section says "Pilih dua orang" ("pick any two people"), but the demo only relates people to Citra.
   - "Demo langsung" ("live demo") is not live data. The sibling project labels such cards "Contoh" (example).
   - The `.lp-pulse` dot loops forever (`landing.css:61-62`, 2.4 s infinite; off only for reduced motion).
10. **Polygamy or divorce is ambiguous.** Nadia (first wife) is alive and both marriages look identical. The data model supports `end_date` on spouse links. Mark the ended marriage (broken or ended line, "cerai" (divorced)), or make the first wife wafat (deceased), which is the gentler common case.
11. **Colour semantics overlap.**
    - Male avatars are a brand green (#3f7d68), next to the selection and highlight green (#1d7150) and the brand ring.
    - Gold is used for "you", couple links, the pulse, eyebrows, badges and strip dots.
    - `globals.css:60` says person colours are "used for avatar rings only, never as a node fill". The demo fills them.

### 4.2 Accuracy vs the real product (high)
The app's relationship engine `backend/people/relationship_utils.py:52-98` returns kinds `self | spouse | ancestor | descendant | sibling | pibling | nibling | cousin | unrelated`. Labels come from `frontend/lib/kinship.ts:20-85` and `lib/i18n.tsx:1183-1221`. For the demo family, with Citra as "me", in Indonesian:

| Person | Landing says | App would say | Status |
|---|---|---|---|
| Bapak Rahman / Ibu Siti | kakek / nenek | kakek / nenek | ok |
| Dewi | tante | **bibi** (regional "umum" style: "Tante / Bibi") | wording differs |
| Nadia / Ahmad | ibu / ayah | ibu / ayah | ok |
| Rina | ibu tiri | **"tidak berhubungan darah langsung"** | not supported |
| Budi | kakak | **saudara laki-laki** (no older/younger) | partial |
| Gita | kakak ipar | **"tidak berhubungan darah langsung"** | not supported |
| Eka / Fajar | adik tiri | **saudara perempuan / saudara laki-laki** (the panel's siblings list does tag them "tiri", `panel.halfSiblings`) | partial |
| Hana | keponakan | keponakan perempuan | ok |
| 2nd cousins | sepupu dua kali | **sepupu ke-2** | wording differs |

**The good news:** the engine already has regional terms (`lib/kinship.ts:104-175`, `REGIONAL`: umum, jawa, sunda, batak, minang, bugis). Examples: Dewi as Jawa "Bude / Bulik", Sunda "Uwa / Bibi", Batak "Namboru (pihak ayah)", Minang "Etek / Mak Tuo", Bugis "Amure". Bapak Rahman as Jawa "Mbah Kakung / Eyang Kakung", Sunda "Aki", Batak "Ompung Doli", Minang "Inyiak / Angku", Bugis "Lato'". The landing never shows this.

**Decision needed:**
- (a) Extend the engine to cover in-laws and step relations, using birth order for kakak/adik (birth order exists since commit 4423e01):
  - ipar (sibling's spouse / spouse's sibling)
  - mertua / menantu (parents-in-law / child's spouse)
  - besan (the parents of your child's spouse)
  - ibu/ayah tiri, anak tiri (step-parent, step-child)
  - kakak/adik tiri or seayah/seibu (half-siblings)
  - kakak/adik (older/younger)

  This is preferred, since the user wants the tree "flawless".
- (b) Or limit the landing to terms the app can produce.

Either way, the landing demo should get its terms from the same module as the app (a shared `kinLabel`/`regionalTerm` call on a fixture graph), so the two can't drift again.

---

## 5. Pricing presentation vs `backend/billing/plans.py`

The source of truth is `plans.py:47-68` (PLANS) and `:88-108` (PRODUCTS), with `WARISAN_CAP = 1000` (111) and `MIN_CONTRIBUTION = 10_000` (114). Fallback prices are in `frontend/lib/site.ts:12-17` (`keluarga_year 249_000`, `keluarga_month 29_000`, `warisan 1_490_000`, `paguyuban_500_year 2_500_000`), and they match. The public catalog is `GET /api/billing/catalog/` (`billing/views.py:45-54`, AllowAny, no auth, adds `warisan_left`).

| Landing claim (ID) | Source | Verdict |
|---|---|---|
| Gratis "Rp 0", "Hingga 50 orang, 4 generasi" | `max_people=50, max_generations=4` | ✓ |
| "Penonton tanpa batas yang bisa menyarankan koreksi" | No viewer limit; viewers = suggestions (`proposals/services.py:140-144`) | ✓ |
| "Foto profil untuk semua orang" | `gallery=False`, profile photo free (`plans.py:28-30`) | ✓ |
| "Privasi serta impor & ekspor GEDCOM" | Never gated (CLAUDE.md); import runs `entitlements.check_people(tree, adding=incoming)` and `check_generations` (`backend/people/views.py:558-562`) | ✓ (note: on Gratis an import over 50 people / 4 generations is rejected with 402; the FAQ "Bisa. Impor file GEDCOM…" should mention it for large trees) |
| Hero trust "Gratis untuk 4 generasi" | 4 generations *and* 50 people | ✓ but omits the 50-person cap. Prefer "Gratis hingga 50 orang · 4 generasi" |
| Keluarga "Rp 249.000 / tahun", "Sekitar Rp 20.750 per bulan" | 249,000 / 12 = 20,750 | ✓ |
| Keluarga monthly "Rp 29.000 / bulan" | `keluarga_month 29_000`, `days=30` | ✓ |
| **"gratis 2 bulan"** (badge on Tahunan) | 12 × 29,000 = 348,000; yearly saves Rp 99,000 = **28.4% ≈ 3.4 months** | ✗ understated and inaccurate. Use "hemat 28%" or "hemat Rp 99.000" |
| "Orang & generasi tanpa batas" | `max_people=None`, no generation cap | ✓ |
| "Kerabat ikut mengedit, dengan persetujuan Anda" | `max_editors=None`; new trees default `approval_mode="contributors"` (`trees/models.py:73-77`) | ✓ (stray "Anda") |
| "Galeri foto, dokumen & rekaman (20 GB)" | `storage_mb=20*1024` | ✓ (needs a non-breaking space in "20 GB") |
| "Ekspor poster & buku HD" | `hd_export=True` | ✓ |
| **"Pilihan banyak keluarga" / "Most families"** | No data. The product went live 2026-12-02 | ✗ unsourced social proof, against the spirit of the real-quotes-only rule. The sibling project replaced "Paling populer" with "Pilihan kami" (commit b1eded9 in nusantara-academy) |
| Warisan "Rp 1.490.000 sekali bayar", "Hanya untuk 1.000 keluarga pertama", "Semua fitur Keluarga", "Tanpa perpanjangan" | `warisan 1_490_000`, `days=None`, `WARISAN_CAP=1000`, entitlements equal Keluarga | ✓ (break-even vs yearly = 5.98 years) |
| Paguyuban "mulai Rp 2.500.000 / tahun" | `paguyuban_500_year 2_500_000` (500 people) | ✓ as a floor |
| **"Hingga 2.000+ orang" / "Up to 2,000+ people"** | Tiers: 500 → Rp 2.500.000, 2.000 → Rp 3.500.000, Plus (unlimited) → Rp 5.000.000 per year | ✗ "up to …+" contradicts itself, and the shown price buys 500 people. List the three tiers |
| "Reuni & RSVP" | `reunions=True` | ✓ |
| "Nama paguyuban di cetakan" | `branding=True` ("association name on prints/share page") | ✓ (also on the share page, which is unmentioned) |
| **"Diskon buku 15–20%"** | `print_discount_pct` 15/15/20 applies to **every** print product, and doesn't stack with the 10% bulk discount (`billing/services.py:126-138`, `max(bulk, plan)`) | ≈ understated. "Diskon cetak 15–20%" |
| **Callout "Paguyuban memberi beberapa admin"** | No multi-admin entitlement. Every tree has 1 owner + 1 optional backup admin (`trees/models.py:78`); trusted editors exist on Keluarga too | ✗ not a Paguyuban feature. Remove, or build it |
| "Selalu gratis di setiap paket: mengundang kerabat …" | Inviting **viewers** is never gated; editors need a paid plan (`max_editors=0` on Gratis) | ≈ say "mengundang kerabat sebagai penonton" |
| FAQ "Upgrade saat ingin menelusuri sampai buyut" | 4 generations = longest parent→child chain (`people.graph.generation_count`). You→parents→kakek→buyut is already 4 | ≈ imprecise. Use "lebih dari 4 generasi" |
| **FAQ patungan "membayar seikhlasnya" / "any amount"** | `MIN_CONTRIBUTION = 10_000`, enforced by `billing/serializers.py:54` | ✗ "mulai Rp 10.000" |
| FAQ "sekali untuk seluruh keluarga" | One payment covers the tree, but Keluarga renews yearly | ≈ ambiguous ("sekali" can read as "one-time"). Use "satu pembayaran untuk seluruh keluarga" |
| FAQ "QRIS, dompet digital (GoPay, OVO, DANA), transfer bank, atau kartu, lewat web." | `billing/providers.py:1-7,111-112`: Midtrans Snap only when `MIDTRANS_SERVER_KEY` is set; otherwise the "manual" provider (bank transfer/QRIS confirmed by an admin) | Verify in production. OVO/DANA are typically paid through QRIS: "QRIS (bisa dibayar dengan GoPay, OVO, DANA, m-banking), transfer bank, atau kartu" |
| Print "Poster A2 — mulai Rp 149.000" | `poster_a2 149_000` (a single price); `poster_a1 249_000` (not shown); `poster_a1_framed 349_000`; `book 175_000`, `bulk_min=25`, `bulk_discount_pct=10` | ≈ "mulai" belongs to "Poster" as a whole. A1 unframed is missing. The strings are hard-coded (drift risk) |
| JSON-LD offers | `FALLBACK_PRICES` (static) | ✓ today. Would drift if `plans.py` changes without `site.ts` |

**Presentation issues:**
- Every card's CTA is "Mulai gratis". Warisan and Paguyuban have no purchase or contact path, and no `?plan=` intent is carried into sign-up. The `billing.paguyubanCta` key ("Hubungi kami") exists in `lib/i18n.tsx:889` but nothing uses it.
- The Tahunan/Bulanan switch sits above all four cards but only changes Keluarga.
- On mobile the four cards plus notes take 2,283 px. On phones Gratis comes first; the featured card comes second.
- `warisan_left` is available but unused. Fine: showing "998 tersisa" ("998 left") would advertise low sales, and a draining-quota animation is scarcity theatre. If ever shown, show it static, and only once it's meaningful.
- Prices render from `FALLBACK_PRICES` on the server and are replaced after a client fetch. Today the values match, so nothing changes visually. It still costs one uncached API and DB call per landing view (`services.warisan_sold()`).

---

## 6. Other claim checks against the code

### 6.1 Collaboration promise (high)
- On Gratis, `entitlements.editors_active(tree)` is false, so `write_mode` returns `None` for editors (`proposals/services.py:106-108`): they act as viewers.
- A viewer can only send `UPDATE_PERSON` suggestions (`:140-144`, "Viewers can suggest corrections to a person's details."). Adding relatives is rejected.
- A member can still claim and edit **their own** profile ("Ini saya", `:129-138`).

So on the free plan relatives **cannot add their branch**. The following lines describe paid behaviour without saying so:
- hero.sub "setiap orang mengisi cabang yang paling mereka kenal"
- features.invite (ID) "Kerabat bergabung sebagai penonton atau editor dan mengisi cabangnya sendiri"
- how step 2 "pilih siapa yang boleh mengedit"
- how step 3 "Setiap kerabat menambahkan yang mereka tahu"
- problem.resolve "dilengkapi seluruh keluarga"

The EN invite card is honest. The product decision is either:
- (a) let viewers propose new relatives on Gratis (owner approves, the proposals machinery already exists); this is the stronger growth loop, or
- (b) rewrite those lines: "Gratis: kerabat melihat dan menyarankan koreksi. Paket Keluarga: kerabat ikut mengisi cabangnya, dengan persetujuanmu."

### 6.2 Kinship terms
See 4.2.

### 6.3 Privacy
- "Disaring di server kami" is true (serializer-level redaction, CLAUDE.md).
- Names of living relatives **are visible** on public links (decision 2026-12-02). The landing should say so plainly to avoid a breach-of-trust moment.

### 6.4 "500+ orang … tetap mudah dijelajahi"
A capability claim (NFR, folding). Fine. Gratis caps at 50, so free users never see it.

### 6.5 "Setiap perubahan tercatat"
True (`PersonChangeLog`, proposals revert; `full_history=True` on all plans).

### 6.6 Features that exist but are not on the landing

| Feature | Where it lives |
|---|---|
| Regional kinship terms | `lib/kinship.ts` |
| Relationship calculator | `components/relationship-calculator` |
| Warisan: an elder's voice, stories, recipes, heirlooms | `components/heritage/HeritagePanel.tsx` |
| Peringatan wafat: 7/40/100/1000-day tahlilan and the yearly Hijri haul | `lib/remembrance.ts` |
| Upcoming birthdays, anniversaries and memorials | `components/occasions/OnThisDay.tsx` |
| Roots & places: where the family lived, married, migrated | `components/places/PlacesPanel.tsx` |
| Sumber & versi lain: sources, confidence tags, alternative versions kept side by side | `components/facts/FactsPanel.tsx` |
| Collaborative memories | `components/comments` |
| Invite codes "shown big at a reunion" | `components/members/InviteCodes.tsx` |
| Join requests | |
| Admin cadangan: reviews after 60 days of owner inactivity, takeover after 180 | `trees/models.py:55-59` |
| Approvals, trusted editors, revert | |
| Merge duplicates | `proposals/merge.py` |
| Bani / lineage view | `lib/lineage.ts` |
| Ancestors (pedigree) view with "belum diisi" placeholders | |
| Guided start | `components/onboarding/GuidedStart.tsx` |
| Quick names: several names at once, with gender and wafat | commit 06f6167 |
| The polished share page with a cover | `globals.css:2602-2625` |

### 6.7 Login page, adjacent to the landing
The login page shows a "Use demo account" button unconditionally (`app/login/page.tsx:77-81,224-229`, username `demo`, password `demopass123`). If the user doesn't exist in production the button fails. If it does, it is a shared writable account. Either way the landing should send curious visitors to a read-only showcase share link instead (memory: the share page is the main selling surface).

---

## 7. Conversion-critical flow findings

### 7.1 Language break at sign-up (high, every Indonesian visitor)
- `lib/i18n.tsx:1291-1302`: `I18nProvider` starts at `"en"` and adopts `localStorage.silsilah_locale` only if it is set.
- `LangSwitch` sets it only when clicked (`LangSwitch.tsx:20`). Visiting `/` does not.
- Measured: from `/`, clicking "Mulai pohonmu, gratis" gives `/login?mode=register` with "Every family has a story. Start telling yours." (EN H1, on desktop) and "Create your account" / "It takes less than a minute to begin." / "Username" / "Email" / "Password" / "Create account" / "Have an invite code?" / "Use demo account". Screenshot: `$S/audit/demo/register-from-landing-m390.png`.
- `<html lang>` stays "id" after the client navigation, so screen readers read English with Indonesian rules.
- **Fix:**
  - The landing at `/` should seed `silsilah_locale="id"` if unset (and `/en` → "en").
  - The CTA links should carry the language (`/login?mode=register&lang=id`, or a cookie read by the proxy).
  - Make Indonesian the app default, or follow `navigator.language` with an "id" fallback.
  - Server-render auth pages in that language.
- The sign-up form also asks for a **Username** (friction for older users).
- Google sign-in already renders above the form once `GET /auth/google/` returns a client id, as it does in production (`app/login/page.tsx:153-158`, `components/GoogleButton.tsx`). My scratch build had no API, so the screenshot lacks it. The button takes `locale={locale}`, so it is **English too** ("Sign up with Google") until the locale fix lands.

### 7.2 Mobile first screen
At 390×844 the first screen holds the nav, a 2-line eyebrow, a 3-line H1, a 6-line lede and two stacked buttons, then the trust list and a language pill. The **proof (demo) starts at 769 px**, the first CTA at 505 px. On 320×740 the demo starts at 896 px. Screenshots: `$S/audit/shots/id-mobile-390-light-fold.png`, `$S/audit/demo/fold-320.png`, `fold-360.png`, `fold-412.png`.

### 7.3 Anchors
"Coba di keluarga contoh" → `#demo`. The hero section has no `scroll-margin-top`, so its top is hidden under the 64 px sticky nav, and on phones the demo is about 700 px below the landing point. Put the id on the demo figure and give it `scroll-margin-top: 80px`.

### 7.4 Entry for relatives
A relative who received an invite code and opens the homepage has no "Punya kode undangan?" ("Have an invite code?") entry. It exists only on `/login` and `/join`.

---

## 8. SEO and structured data (constraints to preserve, plus issues)

**Must preserve (CLAUDE.md "Landing page & SEO" + code):**
1. The landing is a **server component**. All copy lives in `lib/landing-copy.ts` and ships in the HTML. Only the demo, pricing switch, auth-aware links and language switch hydrate. Any new motion or interactive island must render its **final state on the server** (no-JS and crawlers see everything).
2. Indonesian at `/`, English at `/en` (`LANDING_PATH`), each its own indexable page.
3. `landingMetadata()` (`lib/seo.ts:9-38`):
   - `title.absolute`; canonical `https://jejaksilsilah.id` and `https://jejaksilsilah.id/en`.
   - hreflang `id-ID` → `/`, `en` → `/en`, `x-default` → `/` (reciprocal on both pages; verified in the rendered HTML).
   - OG `type=website`, `og:locale` `id_ID`/`en_US` with the alternate.
   - Twitter `summary_large_image`.
4. OG/Twitter images:
   - `renderOgImage(locale)` 1200×630, gradient `radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)`.
   - Fraunces italic 76 px title (#f5ecd6), Inter 500 26 px uppercase kicker (#b9cfc2).
   - Faint lineage motif at opacity .35 (dots #e0b84c / #c6dccf, lines #58ad86), gold logo.
   - Fonts come from Google Fonts at build with a 3 s timeout; it must keep the TTF sniff (`isFont`) and the `ogFonts` empty-list guard (`og-image.tsx:30-35,110-113`).
   - Rendered: `$S/audit/og-id.png`, `$S/audit/og-en.png`. URLs carry a hash: `/opengraph-image?18715a7baba4eb41`.
5. JSON-LD (`JsonLd.tsx`) is built from the same copy and prices and escapes `<` (line 74). Rendered graph:
   - Organization (logo `/icon-512.png`)
   - WebSite (`inLanguage ["id-ID","en"]`)
   - SoftwareApplication (`LifestyleApplication`, Web, image `…/opengraph-image`) with Offers Gratis 0, Keluarga 249000 (`UnitPriceSpecification` ANN), Warisan 1490000, Paguyuban 2500000 (ANN)
   - FAQPage (6 Q/As)
6. **Testimonials only from real quotes:** `voices.items` stays empty until real quotes exist, and the section is hidden while empty. Never invent reviews, ratings (`aggregateRating`), or usage numbers.
7. Private routes keep `X-Robots-Tag: noindex, nofollow, noarchive` (`next.config.js:4`). Any new private route must be added there. The landing itself is indexable.
8. `robots.ts` (disallows `/trees/`, `/pay/`, `/checkout/`, `/staf/`, sitemap) and `sitemap.ts` (both landing URLs with alternates, blog, articles, revalidate 900) are correct.
9. `<html lang>` comes from `proxy.ts` (`x-silsilah-lang`), and the `.lp` root also sets `lang={locale}`.

**Issues and opportunities:**
- **Dynamic rendering:** `app/layout.tsx:54` `await headers()` makes `/` and `/en` dynamic (ƒ) and uncacheable (`no-store`). A static landing needs the language decided without request headers. Next 16 options (from `node_modules/next/dist/docs/`):
  - multiple root layouts via route groups (`app/(id)/layout.tsx` with `<html lang="id">` holding `/` and `/blog`, `app/(en)/en/…`, `app/(app)/layout.tsx` for the app). Caveat: crossing root layouts triggers a full page load, which is acceptable between marketing and app.
  - or `next/root-params` with a root `[lang]` segment.
- `FALLBACK_PRICES` feed the JSON-LD; prices then load on the client. Rendering prices on the server from the catalog (revalidated) would remove the client fetch and the drift risk.
- The `UnitPriceSpecification` lacks its own `price`/`priceCurrency` (minor). SoftwareApplication rich results need ratings. Do not add fake ones.
- FAQPage rich results are restricted by Google to authoritative government and health sites. The markup is harmless but brings no rich result.
- **Brand vs domain:** the brand is "Silsilah" (a generic word meaning genealogy) while the domain is `jejaksilsilah.id` (memory: the brand stays "Silsilah"). WhatsApp and Google show the domain under the title. Put "jejaksilsilah.id" on the OG card and in the footer so the two names connect.
- **OG image:** WhatsApp often crops to a centre square. The title sits bottom-left and the motif top-right, so a square crop loses both. Keep the key text inside the centre 630×630 safe area. There is no product imagery.
- No `lastModified` on the landing sitemap entries (minor).
- There is no blog teaser on the landing (the blog exists, Indonesian only). 2–3 latest articles would add internal links and fresh content.

---

## 9. Client components and their cost

**Client islands on `/` (13 instances from 5 landing modules: KinDemo, Pricing, AuthLinks, LangSwitch, ThemeToggle; plus the global Providers tree):**
- KinDemo ×1
- Pricing ×1 (renders 4 `Plan` + 4 `StartLink`)
- StartLink ×3 more (hero, print, final)
- NavAuth ×1
- LangSwitch ×2 (nav at ≥821 px, hero at ≤820 px)
- ThemeToggle ×1
- Plus the global `Providers`: I18nProvider, FeedbackProvider, UpgradeSheet → Modal.

The 8 auth-aware links each run their own `useEffect` to read localStorage.

**Measured payload** (scratch production build, gzip -9; `$S/audit/html/`):

| Resource | Raw | Gzip |
|---|---|---|
| HTML `/` (includes the RSC flight payload, which duplicates the copy) | 94.7 KB | 18.7 KB |
| CSS: app `globals.css` chunk (whole app: workspace, tree, staff…) | 101.1 KB | 20.6 KB |
| CSS: landing chunk | 20.6 KB | 4.8 KB |
| JS total (12 scripts) | **715.0 KB** | **222.2 KB** |
| React DOM chunk | 234.5 KB | 73.1 KB |
| Next router/runtime chunks | 160.2 + 112.6 KB | 44.1 + 39.4 KB |
| **App i18n dictionaries** (`lib/i18n.tsx` + `i18n-collab.ts` + `i18n-share.ts`, unused by the server-rendered landing copy) | 105.1 KB | **33.3 KB** |
| `lib/api.ts` + lucide + Feedback | 19.2 KB | 6.0 KB |
| Landing islands + ThemeToggle | 15.8 KB | 6.0 KB |
| Fonts preloaded (Fraunces italic 77.9 KB, Fraunces roman 62.1 KB, Inter 48.3 KB; variable, `wght 100-900`, Fraunces with the SOFT axis) | **188.2 KB** | (woff2) |

**Runtime cost:**
- One uncached `GET /api/billing/catalog/` per page view (DB count for `warisan_left`).
- Dynamic server render per request on a shared VPS.
- The NavAuth swap shifts the layout for signed-in users.

**Cheap wins:**
- A landing-specific provider tree without the app dictionary, UpgradeSheet and Feedback (about −35 KB gz).
- Split landing CSS from app CSS.
- Server-rendered prices (no client fetch).
- Static rendering.
- Preload only the fonts above the fold (Fraunces roman + Inter). Load the italic lazily, or subset the axes.

---

## 10. Responsive behaviour (from `landing.css` + measurements)

| Breakpoint | Changes |
|---|---|
| ≥961 px | Nav links visible. Hero 2 columns (1.02fr/1fr). Kin 2 columns (0.9/1.1) with sticky copy at top 96 px. Features 6-column bento (big 4, tall 2, three small 2). Privacy, print and FAQ in 2 columns (FAQ 0.8/1.2 with sticky head). Prices 4 columns. Footer 1.4fr + 3×1fr |
| ≤960 px (`landing.css:261-270`) | `.lp-links` hidden (**no menu replacement**). Hero, kin, privacy, print and FAQ go to 1 column; sticky off. Features: big span 6, tall span 3, 3rd child span 3, last two full width. Prices 2×2. Footer 2 columns. The demo becomes full width (up to about 920 px) with fixed 36 px nodes, so it looks sparse and the couple dashes float |
| ≤820 px (`globals.css:1910-1913`, `landing.css:271-273`) | `.hide-sm` hides the nav language pill and **"Masuk"**. `.lp-mobile-lang` shows the language pill in the hero |
| ≤640 px (`landing.css:274-288`) | Problem, steps, views, prices and footer go to 1 column. Problem dividers become top borders. Steps gap 2.5rem. Big feature card goes to 1 column. All features span 6. Privacy photo 3:1. Paguyuban callout 1 column. Demo avatars 28 px, names 9.5 px, years hidden. Term word 1.35rem. Poster stage min 340 px |
| Reduced motion (`landing.css:289-292`, `globals.css:557-559`) | Pulse off; transitions about 0 |

**Fluid sizes:**
- H1 `clamp(2.5rem, 5.2vw, 4rem)`: 40 px up to 769 px wide, 64 px from 1231 px.
- H2 `clamp(1.9rem, 3.6vw, 2.75rem)`: 30.4–44 px.
- Final H2 `clamp(2.1rem,4.6vw,3.5rem)`.
- Lede 18 px / 1.6.
- Section padding `clamp(4rem,8vw,6rem)`; `.lp-tight` drops the top padding.
- Container 1160 px with side padding `max(1.25rem, safe-area-inset)`.
- `.lp { overflow-x: clip }`. No horizontal overflow was measured at 320, 360, 390 or 412 px.

**Mobile section heights at 390 (px):** hero 1,189 · strip 159 · problem 1,001 · kin 916 · features 1,899 · privacy 1,192 · how 842 · print 1,005 · pricing 2,283 · FAQ 823 · final 444 · footer about 719 (12,537 minus the final band's end at 11,818).

---

## 11. Accessibility and motion findings

**Contrast (computed):**

| Pair | Ratio | Result |
|---|---|---|
| Light theme text | most pairs ≥4.9 | pass (muted #696459 on bg 5.39; gold-600 eyebrow 4.90; forest-600 on bg 5.45; primary button 8.63) |
| Node initials, white on female #b0664c, 10–11 px | 4.33 | small-text fail (marginal) |
| Dark: initials on #d99178 / #6fb39a | 2.54 / 2.44 | fail |
| Tree lines `--link-parent` #c4bca9 on white | **1.89** | fails 3:1 for meaningful graphics (WCAG 1.4.11) |
| Couple links #c19a45 | 2.63 | fail |

The tree lines and couple links are the information in a family tree. The same tokens drive the app's renderer.

**Small text:**
- 9.5 px names (mobile) and years.
- 10.5 px chat times.
- 11 px plan badge, `lp-save` and `lp-vrole`.
- 8–9 px poster labels (decorative).
- Several meaningful labels sit at 11–13 px, which is hard for 60+ readers.

**Labels and patterns:**
- ThemeToggle aria/title is English on ID. LangSwitch `aria-label="Language"`.
- The radiogroup has both radios tabbable and no arrow keys (APG radio pattern expects a roving tabindex).
- 12 demo tab stops.

**Motion inventory today:**
- `lp-pulse` infinite loop (2.4 s).
- Demo stroke transition 0.25 s; avatar hover scale 1.08 (0.15 s); FAQ "+" rotate 0.2 s.
- Global button transitions (transform 0.08 s `--ease-out`, colours 0.15 s `--ease`) and `:active` scale .98.
- No entrance or reveal motion. The unused utility `.animate-in` exists (`globals.css:555`).
- The app tree already has a reveal: `genIn` 0.42 s plus `linkDraw` 0.4 s, rows staggered 110 ms (`globals.css:2585-2600`). The landing should reuse this exact language so the demo moves like the product.
- Easing tokens: `--ease: cubic-bezier(0.4,0,0.2,1)`, `--ease-out: cubic-bezier(0.16,1,0.3,1)`. **No duration tokens.**
- No animation library in `package.json` (deps: lucide-react, next 16.4.6, qrcode, react 19.3.1, react-dom). Keep it that way.

**The user's adopted motion standard** (nusantara-academy `DESIGN.md` §5 "gerak tenang", commit 6e3d24e):
- Tokens: `--dur-press` 120 ms, `--dur-state` 200 ms, `--dur-move` 320 ms, `--dur-exit` 200 ms, `--dur-reveal` 600 ms.
- Easings: calm `cubic-bezier(0.2,0,0,1)`, enter `cubic-bezier(0.05,0.7,0.1,1)`, exit `cubic-bezier(0.3,0,0.8,0.15)`.
- Stagger 40 ms (max 4); a sequence never runs longer than 1.4 s.
- Rules:
  - The final state is the base style.
  - Animate transform, opacity and colour only.
  - Play once.
  - Never loop or animate scarcity.
  - Reduced motion means the final state at first paint.
  - CSS first; JS only for observers; no animation library.
- Landing pattern there: "the hero plays the product once, the phone sees the proof first", with a *Putar ulang* (replay) control and a sticky phone CTA dock after the hero.

The current `lp-pulse` loop violates that standard.

---

## 12. Visual design notes (for palette and typography decisions)

**Tokens the landing uses** (`app/globals.css:8-110`, dark 115-174; `landing.css:5-18`):
- Forest:
  - text and links #1d7150 (`--forest-600`)
  - fills #16563d (`--accent-fill`; hover #1d7150)
  - tint #e4efe8
  - deep bands #0f3d2b / #0b2a1e (dark #102a1f / #0a1c14)
  - dark theme forest-600 #7cc6a1, fill #23764f
- Gold: #8a6420 (text-safe 600), #c19a45 (500), #d8b566 (400), #f5ecd6 (100), border #e8d9ad.
- Paper: bg #f6f5f0, surface #ffffff, surface-2 #f2f0ea, border #e6e2d8 / #d4cec0.
- Ink: #1b1f1a, ink-soft #454b43, muted #696459.
- People: male #3f7d68, female #b0664c.
- Links: parent #c4bca9, couple #c19a45, highlight #1d7150.
- Radius 6/8/12/16/22/999.
- Shadows `--shadow-sm|--shadow|--shadow-lg` (forest-tinted).
- Type scale (px): 11 / 12 / 13 / 15 / 16 / 18 / 22 / 28 / 36 / 44.
- Body is Inter 16 px / 1.55 / -0.006em. Headings are Fraunces 500 (landing H1/H2 at 400, tight tracking).

**Observations:**
- **Keep the green.** The evergreen + brass + warm paper palette is distinctive against blue/purple SaaS and reads as heirloom. The deep forest bands give the page rhythm. The user likes it.
- **Problems are semantic, not hue:**
  - Brand green is reused for "male".
  - Gold is overloaded: eyebrow, "you", couple link, pulse, badges, dots, CTA glow.
  - Line contrast is too low for the tree to read.
  - Dark-mode person fills are too light for white initials.
- **Fraunces + Inter is tasteful but common** in 2024–26 landing pages.
  - The italic-green emphasis ("*dibangun bersama.*") is the one signature move; keep it.
  - Long Indonesian words push H2s to 3–4 lines on phones.
  - Fonts cost 188 KB preloaded.
  - A local alternative for UI/body is Plus Jakarta Sans (OFL, by the Indonesian foundry Tokotype). It is optional, and Inter is safer for dense app UI.
- **Imagery:** there are no photographs and no real UI.
  - The only visuals are icon tiles, a CSS chat, a CSS poster and the 12-node demo.
  - The feature bento (icon square + title + paragraph × 5) is the most "template" part of the page.

---

## 13. Conversion critique: an Indonesian family organiser's view

Persona: Rani, 34, the cousin who runs the "Keluarga Besar Bani Rahman" WhatsApp group (180 members, ages 15–80). She is on an Android phone, opens the link inside WhatsApp, and wants a silsilah ready before Lebaran halal bihalal (Eid al-Fitr 1448 H is expected around 9–10 March 2027; Ramadan starts around 8 February 2027, so the deciding window is roughly now to February). Her parents (60s) and aunts and uncles must be able to see it, and ideally help.

**The offer in one sentence (5-second test on her phone):**
- She sees "Pohon keluarga yang dibangun bersama." plus a 6-line paragraph.
- *What is it?* Only the 12 px eyebrow says "Aplikasi silsilah keluarga".
- *What do I get?* An idea (collaboration), not an outcome (one shareable, printable tree that elders can see, safely).
- *What does it cost?* "Gratis untuk 4 generasi" (but collaboration actually needs Keluarga).
- A one-sentence version needs a product decision first. If viewers may add relatives on Gratis: "Kumpulkan silsilah keluarga besar dari grup WhatsApp: semua kerabat bisa melihat dan ikut melengkapi, data yang masih hidup tetap privat. Gratis untuk memulai." If not: "Buat silsilah keluarga besar, bagikan ke grup WhatsApp, dan cetak untuk Lebaran: kerabat melihat gratis tanpa akun, data yang masih hidup tetap privat."

**Proof:**
- Today: a fictional demo (below the fold, with incorrect terms), a CSS chat, a CSS poster.
- No real screenshot, no real share page, no founder story, no real numbers, no contact, no legal pages.
- The testimonials rule is right; the missing piece is **verifiable** proof:
  - a "Lihat contoh pohon" link to a read-only showcase share link of a rich fictional family, rendered by the real renderer
  - live UI fragments (person panel, approval card, privacy redaction, print preview)
  - a real founder note, only with the owner's consent and real content
  - real counts, only when true and meaningful

**Objections:**
1. *"Is my mother's birthday going to be public?"*
   - Well answered by the privacy band.
   - Not said: names stay visible on public links, where the data is stored, that backups run daily, how to delete the tree, and that there is a privacy policy (there is none).
2. *"How much, and who pays?"*
   - Clear structure: owner pays, patungan.
   - Undermined by "gratis 2 bulan", "Pilihan banyak keluarga" and "seikhlasnya".
   - Most importantly, she isn't told that on Gratis her relatives can't add branches. She will find out after inviting 180 people.
3. *"Will my parents manage it?"*
   - **Not addressed anywhere.** Needed points:
     - no app to install (opens from the WhatsApp link)
     - view without an account
     - Bahasa Indonesia (today the sign-up page is English)
     - big readable text
     - "Ini saya" (claim your own profile)
     - the organiser does the setup
   - The page itself uses 9.5–13 px labels in places.
4. *"Does it work in our WhatsApp group?"*
   - The chat mock and step 2 say yes.
   - Missing: what the link preview looks like (OG/share card), what relatives see on tap (the share page, which is the showcase), invite codes for the reunion ("tampilkan besar saat reuni", show it big at the reunion), join approval.
5. *"Is our data ours?"*
   - Strong: "Ekspor data kapan saja", "Datamu milikmu", the GEDCOM card and FAQ, "Jika paket berakhir, tidak ada yang dihapus".
   - Missing: continuity if the organiser disappears (Admin cadangan exists: review after 60 days, takeover after 180), and if the service closes (only promise this if the owner commits to it).

**Also unaddressed:**
- *"Will relatives mess up my tree?"* Approvals and revert exist but are only hinted at in one pricing bullet.
- *"Our family disagrees on dates."* "Sumber & versi lain" exists but isn't shown.
- *"Does it fit our trah/marga?"* Examples are Muslim and Javanese-coded (Assalamualaikum, Masya Allah, Bani, Lebaran). The callout's "Trah, bani, atau marga" is inclusive, and the regional terms (Batak, Minang, Bugis, Sunda) are a ready answer that isn't shown.
- *"Who is behind this, can I contact you?"* No contact anywhere.

---

## 14. Copy that is strong and must be kept

| Copy | Why |
|---|---|
| H1 "Pohon keluarga yang *dibangun bersama.*" / EN "The family tree your relatives *build together.*" | Ownable, names the differentiator; keep the green italic |
| Problem H2 "Saat ini sejarah keluargamu tersimpan di tiga tempat, dan tak satu pun bertahan lama." with "Ingatan para sesepuh" / "Grup WhatsApp" / "Sekotak foto cetak" and the risks "Hilang dalam satu generasi" / "Hilang tertimbun obrolan" / "Hilang karena banjir atau pindahan" | Precise, local, memorable |
| "Foto lama dikirim menjelang Lebaran, semua bertanya "ini siapa?", lalu seminggu kemudian tenggelam di bawah 900 pesan." | Every reader has lived this |
| Kin eyebrow "Kita ini saudara apa?" and H2 "Tahu sebutan untuk setiap orang." | A perfect colloquial hook. Keep it, but make the product live up to it (4.2) |
| Privacy H2 "Data keluargamu tetap di dalam keluarga." and "Semuanya disaring di server kami, sebelum sampai ke layar penonton." | Concrete, honest |
| "**Tanpa iklan, selamanya.**" / "**Datamu milikmu.** Ekspor seluruh pohon sebagai GEDCOM kapan saja, di paket apa pun." | Trust in one line each |
| Pricing H2 "Satu paket untuk seluruh keluarga." and "Hanya pemilik pohon yang membayar. Kerabat bisa patungan sampai paketnya terpenuhi." | Patungan is a culturally native model |
| "Selalu gratis di setiap paket: … Jika paket berakhir, tidak ada yang dihapus." | Removes the lock-in fear (precise it to "penonton") |
| Print eyebrow "Untuk Lebaran dan setiap reuni" and H2 "Bawa pohonnya ke acara kumpul keluarga." | Seasonal, tangible |
| Callout "Trah, bani, atau marga dengan kepanitiaan?" | Inclusive and precise for associations |
| Final "Tuliskan sekarang, *selagi mereka yang mengingat masih ada.*" + "Tiga generasi pertama hanya butuh sepuluh menit." | The emotional close; keep verbatim |
| Strip lead "Bisa mencatat yang tak muat di bagan kertas:" | Good frame for a structures gallery |
| Chat lines "Assalamualaikum semua, ini pohon keluarga Bani Rahman. Tolong isi cabang masing-masing ya 🙏" / "Masya Allah, foto Bapak waktu muda ada di sini. Saya tambahkan anak-anak saya ya" | Authentic voice (label the block "Contoh") |
| Footer tagline "Setiap keluarga punya cerita." | Brand line (also the login hero's EN line) |
| Hero eyebrow "Aplikasi silsilah keluarga · buatan Indonesia" | SEO and local pride (make it more visible, not smaller) |

---

## 15. The 10 highest-leverage changes (ranked)

1. **Keep Indonesian visitors in Indonesian (fix the hand-off).**
   - What to do:
     - Seed the app locale from the landing (`/` → "id", `/en` → "en", only if unset).
     - Carry the language on the CTA (`/login?mode=register&lang=id`, or a cookie read by `proxy.ts`).
     - Default the app to Indonesian (or follow `navigator.language`, falling back to "id").
     - Render auth pages in that language from the server.
     - Keep Google first (it already renders above the form in production) and drop or defer "Username".
   - Done when: from `/`, the register page, including Google's button, is fully Indonesian with `<html lang="id">`, and from `/en` it is English.
2. **Phone-first hero with proof in the first screen.**
   - What to do:
     - A one-sentence offer (≤ about 90 characters of sub, 2 lines on 390).
     - One primary CTA.
     - A compact proof card (the tree, playing once) inside the first 844 px.
     - Secondary "Lihat contoh pohon" → a read-only showcase share link (fictional family, real renderer).
     - Language pill moved to the menu and footer.
     - A sticky "Mulai gratis" dock after the hero on phones, hidden over pricing and the final band (the sibling project's pattern).
   - Done when: at 360×740 the CTA and the proof card are both fully visible.
3. **Make the promise match the product, in both places it breaks.**
   - (a) Collaboration on Gratis: decide whether viewers may propose new relatives (recommended, through the existing proposals with owner approval) or rewrite hero.sub, features.invite (ID), how steps 2–3 and problem.resolve to say editing is Keluarga.
   - (b) Kinship: extend `relationship_utils.py` and `kinship.ts` with in-law, step and half relations plus kakak/adik from birth order (ipar, mertua, menantu, besan, ibu/ayah tiri, anak tiri, saudara seayah/seibu), then drive the landing demo from the same functions on a fixture. Until then, show only terms the app produces.
   - Add the existing **regional terms switch** (Umum, Jawa, Sunda, Batak, Minang, Bugis) to the kin section: high delight, real, inclusive.
4. **Rebuild KinDemo as a flawless miniature of the real tree.**
   - What to do:
     - Use geometry from the app's layout rules (in-laws on the outer side of their partner, bars spanning only children, couple links touching avatars, one fixed coordinate system for nodes and lines, width capped at about 560 px).
     - Show structures: second marriage (ended or after wafat), half-siblings, adopted child (dashed drop, "anak angkat"), unknown parent ("belum diisi" dashed box), in-law, cousin, 4–5 generations.
     - Highlight the full path including marriage links (fix the Dewi default).
     - 44 px targets and ≥12 px names on phones.
     - Roving tabindex with arrow keys.
     - No `:active` jump. Labelled "Contoh". No looping pulse.
     - Dark-mode initials and lines at ≥3:1.
5. **Pricing that is exact and leads somewhere.**
   - Replace:
     - "gratis 2 bulan" → "hemat 28%" (or "hemat Rp 99.000")
     - "Pilihan banyak keluarga" → "Pilihan kami" or "Paling lengkap"
     - patungan → "mulai Rp 10.000"
     - "Diskon buku" → "Diskon cetak 15–20%"
     - "Hingga 2.000+ orang" → three tiers (500 · Rp 2.500.000; 2.000 · Rp 3.500.000; tanpa batas · Rp 5.000.000 per year)
   - Remove "beberapa admin" (or build it).
   - Per-plan CTAs: Gratis "Mulai gratis"; Keluarga "Mulai gratis, naik paket nanti"; Warisan "Ambil Warisan" with `?plan=warisan` carried through sign-up; Paguyuban "Hubungi kami" (WhatsApp or email).
   - Add a short "Gratis vs Keluarga: siapa bisa mengisi?" comparison.
   - Scope the yearly/monthly switch to the Keluarga card.
   - Compact the mobile layout (target ≤1,400 px).
   - Read print prices from the catalog.
6. **Add a trust layer.**
   - Kebijakan Privasi, Syarat & Ketentuan, Kebijakan Pengembalian Dana and a contact (email + WhatsApp) in the footer and FAQ. These are needed for Indonesia's UU PDP (Law 27/2022) and are routinely required by payment providers.
   - Plain statements:
     - "Nama tetap terlihat di tautan publik; tanggal lahir, foto, catatan disembunyikan"
     - where data lives and that backups run daily
     - Admin cadangan (continuity)
     - approvals and revert (control)
     - Sumber & versi lain (no family feuds)
   - Replace the empty testimonials with verifiable proof (real showcase tree, real founder note if the owner agrees).
7. **"Bisa untuk orang tua?" and an entry for relatives.**
   - A short section or FAQ: no install, opens from WhatsApp, view without an account, Bahasa Indonesia, large text, "Ini saya".
   - A visible "Punya kode undangan?" link (nav/menu and hero) → `/join`.
   - Show the share page on a phone as relatives see it, and the invite code "shown big at the reunion".
8. **Mobile navigation and information architecture.**
   - A menu sheet at ≤960 px (scrim, Esc, focus trap): Masuk, Mulai gratis, sections, language, "Punya kode undangan?".
   - Keep "Masuk" reachable on phones.
   - Reorder around the organiser's jobs: Problem → Proof/How it works → Gather the family (WhatsApp, codes, approvals) → Privacy → Remember (Warisan: voices, recipes, heirlooms; peringatan wafat and haul; lini masa; tempat/perantauan) → Print → Pricing → FAQ → Final.
   - Replace the icon bento with real UI fragments.
9. **Static, lean landing.**
   - Make `/` and `/en` static: language per root layout (route groups) or `next/root-params` instead of `headers()`.
   - A landing-only provider tree (no app dictionary, UpgradeSheet or Feedback; about −35 KB gz JS).
   - Landing CSS separate from the 101 KB app CSS.
   - Server-rendered prices (revalidated) instead of a client fetch.
   - Preload only above-the-fold fonts (trim Fraunces italic/axes).
   - Public caching.
   - Done when: `/` shows ○/ISR in `next build`, JS ≤ about 170 KB gz, and no API call on load.
10. **A calm motion system applied to the landing ("gerak tenang").**
    - Add duration and easing tokens (120/200/320/200/600 ms; calm/enter/exit easings).
    - A hero sequence that plays once per session when in view, reusing the app's `genIn`/`linkDraw` choreography: founders, then the marriage link draws, then the stem and bar draw, children rise (40 ms stagger), the second marriage and half-siblings, the in-law and the niece, the path to "Kamu" draws, and the term resolves. Total ≤1.4 s, with *Putar ulang*.
    - One moment per section in view (strip structures draw, privacy card redacts once, steps connect).
    - No loops (remove the `lp-pulse` loop). Reduced motion and no-JS show the final state. CSS-first, no animation library.

---

## 16. Further backlog (lower leverage, still worth doing)

- **OG card:** add "jejaksilsilah.id", keep text in the centre 630×630 for WhatsApp's square crop, add a mini real tree. Consider per-section share images for the blog.
- Translate the ThemeToggle and LangSwitch labels.
- Set the root-layout fallback metadata and the manifest description in Indonesian.
- Align the manifest `background_color` (#f3ede2) and `theme_color` (#14503a) with tokens.
- **Register (voice):** fix the stray "Anda" on the landing, and document the voice rule (landing "kamu" vs app "Anda") or unify. A family product read by elders leans toward "Anda" in the app.
- **Typography:** put a non-breaking space in "20 GB". Consider `text-wrap: pretty` on ledes. Raise meaningful labels to ≥13 px (≥14 px for elder-facing text).
- **Features grid at 961–640 px:** avoid two lonely full-width cards (stories/history/GEDCOM become a 3-up or a list).
- **Diversify examples gently:** a Batak "tarombo" or marga example, "Natal" alongside "Lebaran". Make clear the chat is an example.
- **Seasonal module:** "Siapkan silsilah sebelum Lebaran" with print lead times (Feb 2027), without fake countdowns.
- **Blog teaser:** 2–3 latest articles, server-rendered.
- **Privacy card:** show "Nama: Nadia Putri (terlihat)" explicitly in the viewer card.
- `#demo` anchor → the demo figure with `scroll-margin-top`.
- Do not show the `warisan_left` counter until it is meaningful, and never animate it.
- Remove or hide "Use demo account" on `/login` in production, and replace it with the showcase share link (adjacent to the landing).

---

## 17. Constraints for designers and plan writers (do not break)

- Landing = server component; copy in `lib/landing-copy.ts` (ID + EN parity); motion is progressive enhancement over a complete server-rendered final state.
- `/` = Indonesian, `/en` = English. Canonical, hreflang (`id-ID`, `en`, `x-default`), OG/Twitter via `lib/seo.ts` and `lib/og-image.tsx`. `NEXT_PUBLIC_SITE_URL` is set in every environment.
- `voices.items` holds real quotes only; the section is hidden while empty. No fabricated ratings, counts or "most popular" claims.
- Prices and limits live only in `backend/billing/plans.py`. `lib/site.ts` `FALLBACK_PRICES` and any copy must match it (or read the catalog).
- Never gate privacy, inviting viewers, or GEDCOM export. Never delete data when a plan lapses (copy may say so).
- Private routes keep `X-Robots-Tag: noindex` (`next.config.js`); add any new private route there.
- Next.js 16.4.6 differs from older docs. Consult `frontend/node_modules/next/dist/docs/` (e.g. `03-file-conventions/route-groups.md` and `04-functions/next-root-params.md` for static per-language `<html lang>`). The landing is currently dynamic because of `headers()` in `app/layout.tsx:54`.
- No animation library is installed; keep motion CSS-first (the user's sibling standard).
- Gender is male/female/empty only (CLAUDE.md). Demo people should follow the same convention.
- Production is a shared VPS with memory limits. A static landing and no per-view API call are kind to it.

---

## 18. Artifacts (all under `$S` = `(the design session's scratch folder, not in the repo)`)

- Full-page and first-screen screenshots, ID and EN, light and dark, at 390/360/820/1440: `$S/audit/shots/` (e.g. `id-mobile-390-light-fold.png`, `id-desktop-1440-light-full.png`, `id-tablet-820-light-fold.png`, `id-desktop-1440-dark-fold.png`).
- Per-section screenshots at 390 and 1440 plus layout metrics: `$S/audit/sections/` (`m390-01-demo.png` … `d1440-12-lp-footer.png`, `metrics.json`).
- Demo states, key-press jump, tab order, register hand-off, narrow phones: `$S/audit/demo/` (`demo-pick-Dewi.png`, `demo-pick-Gita.png`, `demo-pick-Rina.png`, `demo-pick-Hana.png`, `demo.json`, `register-from-landing-m390.png`, `register-from-landing-d1440.png`, `fold-320.png`, `fold-360.png`, `fold-412.png`).
- OG images: `$S/audit/og-id.png`, `$S/audit/og-en.png`.
- Rendered HTML and headers: `$S/audit/html/id.html`, `en.html`, `*.headers`.
- Build log (route table): `$S/build/build.log`. The scratch build copy is `$S/build/frontend` (APFS clone; safe to delete).
- Scripts used: `(round-1 capture script, not in the repo)`, `sections.js`, `demo.js`, `login.js`, `narrow.js` (Playwright from `~/Documents/Project/afmstudio/node_modules/playwright`).
