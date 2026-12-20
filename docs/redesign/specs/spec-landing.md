# Landing spec: Jejak Silsilah, `/` (Indonesian) and `/en` (English)

> Binding order: DECISIONS.md (including §11) wins over this file. Headings marked [VOID → DECISIONS §x] are replaced.

Round 2 (decide), landing page lead. Written 2026-12-13.
Inputs: `docs/redesign/audit/landing.md` (all), `docs/redesign/audit/capture-public.md` (§0, §4, §5, §13), the code in the repo (read-only), and screenshots `(round-1 screenshot, not in the repo)`.
`S` = `(the design session's scratch folder, not in the repo)`, `REPO` = `the repo`.

How to read this file:
- Every claim on the page was checked against the code. File and line references are given where a claim rests on them.
- **[Rencana]** marks anything that depends on planned work in another spec. Such copy ships only when that work ships. Each one has a fallback that is true today.
- **[Owner]** marks content only the owner can supply (legal text, contact details, the payment provider in production, the showcase tree). Never invent it.
- Visual values are **placeholder tokens**. `docs/redesign/DECISIONS.md` fixes their values. Tokens used here:
  - Colour: `--paper` (page), `--surface` (cards), `--surface-sunk`, `--ink`, `--ink-muted`, `--accent-fill` (the one filled button), `--accent-text` (green text and links), `--accent-tint`, `--brand-deep` (deep green bands), `--on-deep`, `--on-deep-muted`, `--brass-text` (eyebrows), `--border`, `--border-strong` (control borders, 3:1), `--focus-ring`.
  - Tree: `--line-descent` (parent-child lines, 3:1 on its background), `--line-couple` (marriage links, 3:1), `--line-trail` (the kinship path, the "jejak"), `--line-adopted` (the same colour as descent, dashed `--dash-adopted`), `--node-border`, `--node-you` (the ring on "Anda"), `--placeholder-border` (dashed "belum diisi").
  - Type: `--font-display`, `--font-ui`, `--text-display`, `--text-h2`, `--text-h3`, `--text-lede`, `--text-body` (16 px or more), `--text-ui` (14 px or more).
  - Space and shape: `--space-section`, `--radius-card`, `--radius-control`, `--shadow-card`.
  - Motion: `--dur-press` (≈120 ms), `--dur-state` (≈200 ms), `--dur-move` (≈320 ms), `--dur-exit` (≈200 ms), `--dur-reveal` (≈600 ms), `--ease-calm`, `--ease-enter`, `--ease-exit`. The approximate values are the sibling standard. DECISIONS.md is final.
- Lengths in px are CSS px at the named viewport: desktop 1440×900, phone 390×844.

---

## 0. Decisions this spec makes (summary) [PARTLY VOID → DECISIONS §11.14: item 3]

1. **One sentence, one job, three objections.** The page sells one outcome: a correct family tree that the organiser builds once and the whole WhatsApp group can see, with living relatives kept private.
2. **New order.** The phone page goes from 15 screens to at most about 10: header, hero, structures, how it works, together with the family, privacy, kinship terms, heritage + print, pricing, FAQ, final CTA, footer. The problem copy ("tiga tempat") is kept and merged into the heritage section, where each loss is paired with the real feature that answers it. The five-card icon bento is removed.
3. **The hero shows the product, not an illustration.** A mini tree drawn with the app's own layout and card style. It grows generation by generation once per session, then draws the "jejak" (trail) from Citra to Dewi and answers one question with the real engine's words: "Dewi adalah bibi Citra. Biasa dipanggil: Tante / Bibi." On phones the CTA and the answered tree are both in the first 844 px.
4. **Only true words.** All kinship words on the page come from `lib/kinship.ts` run on a fixture at build time. In-law, step and kakak/adik terms are **[Rencana]** and appear only once the engine produces them. Collaboration copy says plainly what relatives can do on Gratis and what needs Keluarga.
5. **Voice: "Anda", or no pronoun at all.** The page is read by grandparents too, and the app speaks "Anda". Prefer pronoun-free phrasing ("Buat pohon keluarga, gratis"). This ends the "kamu" landing / "Anda" app split (audit §3, last note). It needs owner sign-off; see §9.
6. **Pricing is exact and each plan leads somewhere.** The yearly saving is "hemat 28%". The badge "Pilihan banyak keluarga" becomes "Pilihan kami". Patungan starts at Rp 10.000. Paguyuban shows three tiers. "Beberapa admin" is removed. Each plan has its own CTA, which carries the plan intent into sign-up.
7. **Phone navigation.** "Masuk" stays visible. A "Menu" button opens a bottom sheet (Popover API: works without JS). A sticky "Mulai gratis" dock appears on phones after the hero.
8. **Static, lean, fast.** `/` and `/en` become static (route groups, no `headers()`). There is no app dictionary on the landing, no client fetch, JS at most 175 KB gz, preloaded fonts at most 100 KB, and LCP under 2.5 s on a throttled mid-range phone.
9. **Trust layer.** The footer links to Kebijakan Privasi, Syarat & Ketentuan, Kebijakan Pengembalian Dana and Kontak. These are new pages whose text is **[Owner]**. A link renders only when its page has owner-supplied content.

---

## 1. Positioning, job to be done, objections

### 1.1 Positioning (one sentence)

- **ID:** "Jejak Silsilah adalah aplikasi untuk mencatat silsilah keluarga besar dengan benar, termasuk pernikahan kedua, anak angkat dan saudara seayah, lalu membagikannya ke grup WhatsApp tanpa membuka data pribadi kerabat yang masih hidup."
- **EN:** "Jejak Silsilah is where an Indonesian family records its whole tree correctly, remarriages, adoptions and half-siblings included, and shares it with the family WhatsApp group without exposing living relatives' private details."

This is an internal sentence (it guides copy and is not printed verbatim). Its printed form is the hero: H1 "Pohon keluarga yang *dibangun bersama.*" plus the subline (§3.2).

### 1.2 The organiser's job to be done

> "Ketika keluarga besar akan berkumpul (Lebaran, Natal, reuni, atau setelah seorang sesepuh wafat), saya ingin menyusun silsilah yang benar sekali saja dan membagikannya ke grup WhatsApp, supaya semua orang tahu siapa siapa dan cerita para sesepuh tidak hilang, tanpa membuka data pribadi kerabat dan tanpa harus mengajari orang tua saya cara memakainya."

Persona (from audit §13): the cousin or aunt who runs the family WhatsApp group, aged 30–50, on a mid-range Android phone, opening the link inside WhatsApp. Elders in their 60s–80s see the result. The organiser edits on a laptop or on the phone.

### 1.3 The three objections and where each is answered [PARTLY VOID → DECISIONS §11.16: role words]

| # | Objection (in the organiser's words) | Answered where (in page order) | The answer in one line |
|---|---|---|---|
| O1 | "Apakah tanggal lahir ibu saya akan terlihat orang lain?" (privacy of living relatives) | Hero subline (sentence 2); §3.6 Privasi (full section, deep band); FAQ Q4; the share card (§6) shows names only | "Tanggal lahir, foto, catatan dan kontak kerabat yang masih hidup disembunyikan dari penonton dan tautan publik, langsung di server. Nama tetap terlihat." |
| O2 | "Bisakah orang tua saya memakainya?" | §3.4 Cara kerja step 2 ("tanpa memasang aplikasi"); §3.5 Bersama keluarga (block "Untuk orang tua"); FAQ Q3; hero secondary action "Lihat contoh pohon" (they see exactly what relatives see) | "Tautan dari WhatsApp langsung terbuka di ponsel. Melihat tidak perlu akun. Anda yang menyiapkan pohonnya." |
| O3 | "Berapa biayanya, dan siapa yang bayar?" | Hero trust line ("Gratis hingga 50 orang · 4 generasi"); §3.5 table "Siapa bisa apa" (Gratis vs Keluarga); §3.9 Harga; FAQ Q1, Q2, Q5, Q6 | "Gratis untuk memulai. Hanya pemilik pohon yang membayar, dan kerabat bisa patungan." |

Three more worries, answered briefly (from audit §13):
- "Will relatives mess up my tree?" → §3.5 (approvals, every change recorded and revertable).
- "Our family disagrees on dates" → §3.8 ("Sumber dan versi lain").
- "Who is behind this?" → footer Kontak **[Owner]**.

---

## 2. Page architecture

### 2.1 Order, anchors, nav labels and height budgets [PARTLY VOID → DECISIONS §11.8: header heights, scroll-margin, breakpoints (ids and labels kept, §11.24)]

Anchor ids are the same on `/` and `/en` (code-level English). `#pricing` and `#faq` keep today's ids, so old links keep working. Every anchored section gets `scroll-margin-top: 80px` (header 64 + 16).

| # | Section | id | Nav label ID / EN | Phone height budget (390) | Desktop height budget (1440) | Today (phone / desktop) |
|---|---|---|---|---|---|---|
| 1 | Header (sticky) | — | — | 56 | 72 | 64 / 64 |
| 2 | Hero + hero tree | `top` | — | 764 (so header + hero ≤ 820) | 688 (header + hero ≤ 760) | 1,189 / 713 |
| 3 | Structures ("Bisa mencatat yang tak muat di bagan kertas") | `structures` | — | 640 | 460 | 159 / 60 (text strip only) |
| 4 | How it works | `how` | Cara kerja / How it works | 760 | 560 | 842 / 535 |
| 5 | Together with the family (collaboration) | `family` | Bersama keluarga / With family | 860 | 600 | (features bento 1,899 / ~860) |
| 6 | Privacy (deep band) | `privacy` | Privasi / Privacy | 780 | 600 | 1,192 / 620 |
| 7 | Kinship terms + regional styles | `kinship` | — | 640 | 520 | 916 / 648 |
| 8 | Heritage + print (absorbs "tiga tempat") | `heritage` (print: `print`) | — | 900 | 680 | problem 1,001 + print 1,005 |
| 9 | Pricing | `pricing` | Harga / Pricing | 1,400 | 820 | 2,283 / 998 |
| 10 | FAQ | `faq` | Tanya jawab / FAQ | 640 | 560 | 823 / 571 |
| 11 | Final CTA (deep band) | — | — | 380 | 400 | 444 / 555 |
| 12 | Footer | — | — | 440 | 320 | ~719 / — |
| | **Total** | | | **≤ 8,300** (−34%) | **≤ 6,300** (−14%) | 12,537 / 7,321 |

Desktop nav shows, in order: Cara kerja · Bersama keluarga · Privasi · Harga · Tanya jawab · Blog. The order follows the page.

Budgets are acceptance criteria. A section may run up to 10% over its own budget if the page total holds. Measure with `document.getElementById(id).getBoundingClientRect().height` at 390×844 and 1440×900, light theme, fonts loaded.

### 2.2 Global rules for this page

- **One filled button per screen.**
  - The only filled buttons: the hero CTA; the phone dock CTA (which is hidden while the hero CTA, the pricing section or the final band are in view); the Keluarga card CTA in pricing; the final-band CTA; the menu sheet's "Mulai gratis".
  - The header CTA is **outlined** on the landing.
  - Mock buttons inside product fragments render as outlined and inert (`aria-hidden`, `tabindex=-1`, `pointer-events:none`).
- **"Contoh" label.** Every block that shows a family or product UI carries a small tag "Contoh" (EN "Example"): `--text-ui` 14 px, weight 600, `--ink-muted` text, 1 px `--border-strong` outline pill, 24 px tall, never colour-only. All names are fictional. Use the seeded Keluarga Rahman only: Bapak Rahman, Ibu Siti, Ahmad, Dewi, Nadia, Rina, Budi, Citra, Eka, Fajar, Gita, Hana, plus "Nadia Putri" in the privacy card.
- **Sizes.**
  - Body and inputs: 16 px or more. UI text: 14 px or more. No 9.5–13 px labels anywhere. This includes the mini trees: names 14 px.
  - Touch targets: 44 px or more (48 preferred). This covers the hero tree nodes (each node box is at least 44 px tall and its hit area at least 48×48).
- **Icons.** One-stroke line icons (lucide, 1.5–2 px stroke) beside labels, never alone. The two exceptions are the menu and close buttons, which carry a text label ("Menu", "Tutup") or a visible `aria-label` on phones.
- **No emoji in UI.** The 🙏 in today's chat mock goes, together with the chat mock itself.
- **Status never by colour alone.** Use words ("Bisa", "Hanya pemilik", "Privat") plus an icon.
- **Banned:** gradient washes, glows, glass/backdrop blur, radial blobs. Remove these from the current CSS:
  - `.lp-hero::before` radial blob
  - the final band's radial glow
  - the header's `backdrop-filter: saturate(1.4) blur(14px)`: the header becomes solid `--surface` with a 1 px `--border` bottom
  - the demo card's soft glow
- **No count-ups, no loops.** Remove `.lp-pulse` (2.4 s infinite).
- **Copy lives only in `frontend/lib/landing-copy.ts`.** Both locales have the same keys. The strings hard-coded today in `Landing.tsx`, `Pricing.tsx`, `KinDemo.tsx`, `LangSwitch.tsx` and `ThemeToggle.tsx` move there (audit §3, list "Strings hard-coded outside the copy file").
- **Prices only from the catalog** (§5, F4). No rupiah amount is typed into `landing-copy.ts`. Copy uses placeholders such as `{keluargaYear}`, filled from `lib/catalog.json`.

### 2.3 CTA map (every link that starts something)

| Where | Label ID / EN | Href (ID page; the EN page uses `lang=en`) | Style |
|---|---|---|---|
| Header (signed out) | "Masuk" / "Log in" | `/login?lang=id` | text button |
| Header (signed out) | "Mulai gratis" / "Start free" | `/login?mode=register&lang=id` | outlined |
| Header (signed in) | "Pohon saya" / "My trees" | `/trees` | outlined, same width box as the signed-out pair (no layout shift) |
| Hero primary | "Buat pohon keluarga, gratis" / "Start your family tree, free" | `/login?mode=register&lang=id` (signed in: `/trees`) | **filled** |
| Hero secondary | "Lihat contoh pohon" / "See an example tree" | `SHOWCASE_SHARE_PATH` **[Owner]**; if empty: "Lihat cara kerjanya" → `#how` | text link with arrow icon, 44 px tall |
| Hero tertiary (one line under the trust line) | "Punya kode undangan? Gabung di sini" / "Have an invite code? Join here" | `/join?lang=id` | text link |
| Pricing Gratis | "Mulai gratis" / "Start free" | `/login?mode=register&lang=id&plan=gratis` | outlined |
| Pricing Keluarga | "Pilih Keluarga" / "Choose Keluarga" | `…&plan=keluarga_year` or `keluarga_month` (follows the card's switch) | **filled** |
| Pricing Warisan | "Pilih Warisan" / "Choose Warisan" | `…&plan=warisan` | outlined |
| Pricing Paguyuban | "Pilih Paguyuban" / "Choose Paguyuban" | `…&plan=paguyuban_500_year` | outlined, plus the text link "atau hubungi kami" / "or contact us" → `/kontak` **[Owner]** |
| Print row | "Mulai dari pohon keluarga" / "Start from your family tree" | `/login?mode=register&lang=id` | text link |
| Final band | "Buat pohon keluarga, gratis" / "Start your family tree, free" | as the hero | **filled** (light variant on deep) |
| Phone dock | "Mulai gratis" / "Start free" | as the hero | **filled** |

**Plan intent [Rencana: pages/app lead].**
- `/login` stores `plan` in `sessionStorage.silsilah_plan_intent`.
- After the first tree is created, the app opens the upgrade sheet or checkout for that product, preselected.
- The landing only adds the parameter. If the app work is not done, the parameter is harmless and ignored.

---

## 3. Sections

Each section below gives: purpose, wireframes (desktop 1440, phone 390), copy ID and EN, the product UI it shows, its single motion moment, and acceptance criteria.

### 3.1 Header and navigation [PARTLY VOID → DECISIONS §11.8: header heights]

**Purpose.**
- Brand.
- A way back in for returning users ("Masuk") and for relatives with a code.
- Language.
- One outlined start action.
- Phones get everything through a menu sheet.

**Desktop 1440 (container 1160, header 72 px, solid `--surface`, 1 px `--border` bottom, sticky):**
```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ [mark] Jejak Silsilah   Cara kerja  Bersama keluarga  Privasi  Harga  Tanya jawab  Blog │
│                                                            [ID|EN]  Masuk  (Mulai gratis)│
└──────────────────────────────────────────────────────────────────────────────────────┘
  wordmark --font-display 22px · links --text-ui 15px/500, 44px tall hit areas, 24px apart
  (Mulai gratis) = outlined, 44px tall · [ID|EN] segmented 44px tall
```
- The theme toggle leaves the desktop header: an icon-only control would break the "icon beside a label" rule, and the header is the most crowded row. It lives in the footer bottom row ("Tema gelap" switch with its label) and in the phone menu sheet.
- At 1440 everything sits on one line (wordmark left, links centre-left, controls right). The drawing wraps only for width.
- Between 961 and 1180 px: hide "Blog" from the header (it stays in the footer).

**Phone 390 (header 56 px):**
```
┌──────────────────────────────────────┐
│ [mark] Jejak Silsilah   Masuk  [≡ Menu]│
└──────────────────────────────────────┘
  mark 24px + wordmark 18px · "Masuk" text button 44px · Menu = icon + word "Menu", 44px
```

**Phone menu sheet** (bottom sheet, `popover` element; opened by `<button popovertarget="lp-menu">`; light-dismiss and Esc built in; max-height 85dvh; radius `--radius-card` on top corners; 16 px side padding; safe-area bottom padding):
```
┌──────────────────────────────────────┐
│ Menu                          [✕ Tutup]│  48px row
│──────────────────────────────────────│
│ Cara kerja                         ›  │  each row 52px, --text-body 17px
│ Bersama keluarga                   ›  │
│ Privasi                            ›  │
│ Harga                              ›  │
│ Tanya jawab                        ›  │
│ Blog                               ›  │
│──────────────────────────────────────│
│ [key] Punya kode undangan?         ›  │  → /join?lang=id
│──────────────────────────────────────│
│ Bahasa   [ Indonesia | English ]      │  segmented, 44px
│ Tema     [ Terang | Gelap ]           │  segmented, 44px
│──────────────────────────────────────│
│ [  Masuk  ]  (     Mulai gratis     ) │  outlined + FILLED (only filled on screen)
└──────────────────────────────────────┘
```
- Tapping a section link closes the sheet (`popovertargetaction="hide"` on a wrapping button, or a 6-line island) and jumps to the anchor.

**Copy:**

| Key | ID | EN |
|---|---|---|
| wordmark | "Jejak Silsilah" | "Jejak Silsilah" |
| nav links | "Cara kerja", "Bersama keluarga", "Privasi", "Harga", "Tanya jawab", "Blog" | "How it works", "With family", "Privacy", "Pricing", "FAQ", "Blog" |
| login / start / signed in | "Masuk" / "Mulai gratis" / "Pohon saya" | "Log in" / "Start free" / "My trees" |
| menu button / close | "Menu" / "Tutup" | "Menu" / "Close" |
| invite entry | "Punya kode undangan?" | "Have an invite code?" |
| language label / options | "Bahasa" / "Indonesia", "English" | "Language" / "Indonesia", "English" |
| theme label / options | "Tema" / "Terang", "Gelap" | "Theme" / "Light", "Dark" |
| footer theme switch | "Tema gelap" (a labelled switch, `role="switch"`, `aria-checked`) | "Dark theme" |
| nav aria-label | "Utama" | "Main" |
| skip link (first focusable) | "Langsung ke isi" | "Skip to content" |

**Product UI shown:** none.

**Motion (one moment):** the menu sheet.
- In: `translate: 0 100%` → `0`, `--dur-move`, `--ease-enter`; backdrop `::backdrop` opacity 0 → 0.4 of `--ink`, `--dur-move`.
- Out: `--dur-exit`, `--ease-exit`, with `transition-behavior: allow-discrete` on `display` and `overlay`, and `@starting-style` for the entry.
- Reduced motion: opens and closes at once.
- The phone dock (§3.13) is the header's second moving element. It is separate furniture.

**Acceptance:**
- At 390, 360 and 320 px wide, "Masuk" and "Menu" are visible in the header. None of the three header items wraps. No `.hide-sm` remains on "Masuk".
- The menu opens and closes with JS disabled (Popover API).
- Esc closes it, and focus returns to the "Menu" button.
- Every row is at least 48 px tall.
- The header has no `backdrop-filter`.
- Signed-in vs signed-out swap causes CLS 0 (both states share one fixed-width box; measure CLS < 0.01 with a stored token).
- The `.lp-mobile-lang` pill in the hero is deleted.
- The ID/EN switch writes `localStorage.silsilah_locale` before navigating (keeps today's `LangSwitch.tsx:20` behaviour).

---

### 3.2 Hero [PARTLY VOID → DECISIONS §11.14: H1, sentence, fixture order, stripped names, "Anda" ring, "Putar ulang"]

**Purpose.**
- Say what it is (5-second test).
- One primary CTA.
- Proof in the first screen: the real tree style, answering "kita ini saudara apa?".
- The cost reassurance in one line.

**Desktop 1440×900** (two columns, `minmax(0,1fr) 560px`, gap 64; the hero block is vertically centred in 688 px; the left column is text, the right is the hero tree card):
```
y=72 ──────────────────────────────────────────────────────────────────────────────────────
     │ Aplikasi silsilah keluarga · buatan Indonesia        ┌───────────────────────────────────┐
     │                                                      │ Dewi adalah bibi Citra.  [↺ Putar │
     │ Pohon keluarga yang                                  │ Biasa dipanggil: Tante / Bibi  ulang]│
     │ dibangun bersama.   ← italic, --accent-text          │───────────────────────────────────│
     │                                                      │            [Rahman]═[Siti]        │ I
     │ Catat keluarga besar dengan benar, termasuk          │             1940–2015 1943–2020   │
     │ pernikahan kedua dan anak angkat, lalu bagikan       │                 │                 │
     │ lewat WhatsApp. Data kerabat yang masih hidup        │        ┌────────┴──────┐          │
     │ tetap privat.                                        │     [Dewi]        [Ahmad]═[Nadia] │ II
     │                                                      │                       │           │
     │ ( Buat pohon keluarga, gratis  → )  Lihat contoh     │             ┌─────────┴───┐       │
     │                                     pohon →          │      [Gita]═[Budi]     [Citra]    │ III
     │ ✓ Gratis hingga 50 orang · 4 generasi · tanpa kartu  │               │          Anda     │
     │ Punya kode undangan? Gabung di sini                   │            [Hana]          [Contoh]│ IV
     │                                                      └───────────────────────────────────┘
y≈760 ─────────────────────────────────────────────────────────────────────────────────────
     next section's heading peeks in at y≈780–900
```

**Phone 390×844** (single column, 16 px side padding; vertical budget measured from the top of the viewport):
```
  0 ┌──────────────────────────────────────┐
    │ [mark] Jejak Silsilah   Masuk  [≡ Menu]│ 56
 72 │ Aplikasi silsilah keluarga, buatan     │ eyebrow 14px, ONE line (see copy)
    │ Indonesia                              │  ← must not wrap: shortened phone eyebrow
100 │ Pohon keluarga yang                    │ H1 34px/1.1, 2 lines = 75
    │ dibangun bersama.                      │
187 │ Catat keluarga besar dengan benar,     │ sub 17px/1.5, max 3 lines = 77
    │ lalu bagikan lewat WhatsApp. Data      │
    │ kerabat yang masih hidup tetap privat. │
284 │ (    Buat pohon keluarga, gratis  →   )│ FILLED, full width, 48
340 │  Lihat contoh pohon →                  │ text link, 44
392 │ ✓ Gratis hingga 50 orang · 4 generasi  │ 14px, 1 line = 20
432 │┌────────────────────────────────────┐│ hero tree card (radius --radius-card, 1px --border)
    ││ Dewi adalah bibi Citra.  [↺ Putar ul.]││ answer row 64: sentence 16px/600; button 44 tall
    ││ Biasa dipanggil: Tante / Bibi        ││ 14px --ink-muted
508 ││         [Rahman]═[Siti]              ││ canvas 300: 4 rows of 52-tall nodes, row gap 30
    ││        ┌────┴─────┐                  ││
    ││     [Dewi]    [Ahmad]═[Nadia]        ││
    ││        ┌──────────┴───┐              ││
    ││  [Gita]═[Budi]     [Citra]           ││
    ││      [Hana]               [Contoh]   ││
808 │└────────────────────────────────────┘│ card bottom ≤ 820
844 └──────────────────────────────────────┘ fold
```
- The phone hides "Punya kode undangan? Gabung di sini" in the hero. It lives in the menu sheet and in the footer, which saves 24 px.
- Desktop shows it.

**Copy:**

| Key | ID | EN |
|---|---|---|
| eyebrow (≥ 641 px) | "Aplikasi silsilah keluarga · buatan Indonesia" | "Online family tree · made in Indonesia" |
| eyebrow (≤ 640 px, one line) | "Aplikasi silsilah keluarga Indonesia" | "Family tree app, made in Indonesia" |
| H1 | "Pohon keluarga yang " + *"dibangun bersama."* (kept, audit §14) | "The family tree your relatives " + *"build together."* |
| sub (≤ 110 chars ID) | "Catat keluarga besar dengan benar, lalu bagikan lewat WhatsApp. Data kerabat yang masih hidup tetap privat." | "Record your whole family correctly, then share it on WhatsApp. Living relatives stay private." |
| sub, desktop variant (≥ 961 px; one extra clause) | "Catat keluarga besar dengan benar, termasuk pernikahan kedua dan anak angkat, lalu bagikan lewat WhatsApp. Data kerabat yang masih hidup tetap privat." | "Record your whole family correctly, remarriages and adoptions included, then share it on WhatsApp. Living relatives stay private." |
| primary CTA | "Buat pohon keluarga, gratis" + arrow icon | "Start your family tree, free" + arrow icon |
| secondary | "Lihat contoh pohon" + arrow icon (fallback "Lihat cara kerjanya") | "See an example tree" (fallback "See how it works") |
| trust line | "Gratis hingga {gratisPeople} orang · {gratisGens} generasi · tanpa kartu" (`{gratisPeople}`=50, `{gratisGens}`=4 from the catalog) | "Free up to {gratisPeople} people · {gratisGens} generations · no card" |
| invite line (desktop) | "Punya kode undangan? Gabung di sini" | "Have an invite code? Join here" |
| card aria-label | "Contoh pohon keluarga Rahman, dilihat dari Citra. Ketuk seseorang untuk melihat hubungannya dengan Citra." | "Example: the Rahman family tree, seen from Citra. Tap someone to see how they're related to Citra." |
| answer, default | "{other} adalah {label} {person}." → "Dewi adalah bibi Citra." / regional line "Biasa dipanggil: {term}" → "Biasa dipanggil: Tante / Bibi" (both are the app's own strings `rel.sentence` and `kin.calledAs`, i18n `lib/i18n.tsx:1184`, `lib/i18n-collab.ts:789`) | "Dewi is Citra's aunt." / "Usually called: Tante / Bibi" (the EN `rel.*` keys; the term stays Indonesian with `lang="id"`) |
| "Anda" tag under Citra | "Anda" | "You" |
| replay | "Putar ulang" + rotate-ccw icon | "Replay" + icon |
| Contoh tag | "Contoh" | "Example" |

Why "dibangun bersama" stays although Gratis relatives can't add people: on every plan relatives take part (claim "Ini saya", update their own profile, suggest corrections, write memories). Section §3.5 says exactly where adding branches starts. The H1 is the product's direction. The subline makes no Gratis-specific promise.

**The hero tree (the real product UI it shows).**

The family: the seeded Keluarga Rahman (`seed_demo`, STACK.md §3.1), cut to 9 people and 4 generations. Edges:
- Rahman ∞ Siti (spouse).
- Rahman, Siti → Dewi and Ahmad (parent_child). Birth order: Ahmad 1, Dewi 2.
- Ahmad ∞ Nadia.
- Ahmad, Nadia → Budi and Citra (Budi 1, Citra 2).
- Budi ∞ Gita (Gita married in, no parents).
- Budi, Gita → Hana.

Rina, Eka and Fajar are left out of the hero. They appear in the structures section (§3.3), where remarriage and adoption are the point.

Node display names are short so 14 px names fit in 92 px: "Rahman", "Siti", "Dewi", "Ahmad", "Nadia", "Gita", "Budi", "Citra", "Hana". The sub line is a lifespan ("1940–2015") or "Anda" for Citra.

**Geometry.**
- Positions come from the app's own `computeTreeLayout` (`frontend/lib/tree-layout.ts`), run at build time in a server component on the fixture `frontend/lib/landing-fixture.ts`. They are not hand-placed.
- In-laws (Nadia, Gita) sit on the outer side of their partner, and bars span only the children. This is the app's rule (CLAUDE.md, "Tree lines are drawn per family"), and it fixes audit defect 4.1-3.
- The layout needs a compact node size. **[Rencana: tree lead]** `computeTreeLayout(people, rels, opts?)` accepts `{ nodeW, nodeH, siblingGap, familyGap, rowGap }`, defaulting to today's constants.
  - Landing values: phone nodeW 92, nodeH 52, siblingGap 16, rowGap 30; desktop nodeW 112, nodeH 60, siblingGap 24, rowGap 40.
  - Fallback until then: run the real layout with defaults, then scale x and y linearly to the card width, with node boxes at the fixed landing size.
- Lines and nodes share one coordinate system in **CSS px**: an SVG with `viewBox` equal to the canvas pixel size and no `preserveAspectRatio="none"`. Couple links therefore touch the node edges (fixes 4.1-4). Nodes are absolutely positioned HTML buttons using `translate`, not `transform`, so `:active` cannot cancel their position (fixes 4.1-5).

**Node look.**
- A mini version of the app's person card: `--surface` fill, 1 px `--node-border` (3:1 against the canvas), `--radius-control`, name 14 px/600 `--ink`, sub 14 px `--ink-muted`.
- No gender fill colours.
- Deceased: the lifespan carries the end year; there is no grey filter.
- Citra: a 2 px `--node-you` ring plus the word "Anda".
- Selected: a 2 px `--focus-ring`-style outline plus `aria-pressed="true"`.
- Hit area at least 48×48 (padding).

**Lines.**
- Descent lines: 2 px `--line-descent`. Couple links: 2 px `--line-couple`, solid. Both at 3:1 or more on the canvas.
- The trail is 3 px `--line-trail`, drawn on top of the path from Citra to the picked person through the real edges. It includes couple links when the path crosses a marriage (fixes 4.1-2): for Dewi, Citra → Ahmad (drop and stem) → the Rahman–Siti bar → Dewi's drop.

**Interaction.**
- Tap or click any node: the trail redraws and the answer row updates. `aria-live="polite"` sits on the answer row.
- Keyboard: one tab stop for the whole canvas (roving tabindex). Arrow keys move between nodes (left/right within a row, up/down to the nearest node in the next row). Enter or Space picks.
- The default pick is Dewi.

**Answers.**
- Precomputed at build: for each node, `kinSentence` + `regionalTerm("umum", …)` from `frontend/lib/kinship.ts`, with the structure from `kinStruct` (`frontend/lib/share-family.ts:203`).
- They are passed to the island as plain strings, so the island holds no kinship logic and no dictionary.
- What today's engine says, with Citra as "Anda" (all true now):
  - Rahman → "Rahman adalah kakek Citra." / "Biasa dipanggil: Kakek"
  - Siti → "nenek" / "Nenek"
  - Ahmad → "ayah" / "Ayah / Bapak"
  - Nadia → "ibu" / "Ibu"
  - Dewi → "bibi" / "Tante / Bibi"
  - Budi → "saudara laki-laki" (no regional line)
  - Hana → "keponakan perempuan"
  - Citra → "Citra dan Citra adalah orang yang sama.": **replace** with the landing-only string "Ini Citra. Ketuk kerabat lain untuk melihat hubungannya." (EN "This is Citra. Tap another relative to see how they're related.")
  - Gita → "Gita tidak berhubungan darah langsung dengan Citra."
- **[Rencana: kinship engine, model.md D1/D3]** Budi becomes "kakak laki-laki" and Gita "kakak ipar" automatically when the engine ships those kinds. The landing needs no change, because it renders whatever the engine returns. Until then Gita's answer stays honest. Add the landing-only second line "Istri Budi" (from the spouse edge; EN "Budi's wife") so the answer still helps.

**Motion (one moment):** the hero grows generation by generation, then draws the trail (full timeline in §4). It plays once per session, only if the card is in the viewport at first paint. "Putar ulang" replays it. The base styles are the final state.

**Acceptance:**
- **First frame** at 390×844 (no scrolling, fonts loaded or fallback): the H1, the subline and the filled CTA are fully visible and opaque; the CTA bottom is ≤ 400 px; the card top is ≤ 440 px; the whole canvas (all 4 rows) ends ≤ 844 px.
- At 1440×900 the CTA and the whole card are above 900 px.
- At 360×740: the CTA is fully visible, and at least the answer row and the first two tree rows are visible.
- The H1 is the LCP element and is painted in the first frame (no opacity/transform animation on the H1, subline or CTA, ever).
- Every name in the canvas renders at ≥ 14 px at 320, 360, 390, 412 and 1440 px.
- Node hit areas are ≥ 44×44 (measured with `getBoundingClientRect`).
- There is one tab stop for the canvas, and arrow keys move the pick.
- Pressing a node never moves it (bounding box identical before and during `:active`).
- No line crosses a node, and couple links touch both node edges (±1 px). The fixture passes the harness checks (`S/harness`, `analyze()` returns `{}`).
- Line contrast ≥ 3:1 against the canvas in light and dark (`docs/redesign/reference/palette/palette.py`).
- The answers equal `kinSentence`/`regionalTerm` output for the fixture. A unit check renders the fixture and compares the strings, so landing and app can't drift.
- With JS disabled: the final tree, the trail to Dewi and the answer are all visible, and "Putar ulang" is hidden.

---
### 3.3 Structures: proof through real capabilities

**Purpose.**
- Turn today's grey text strip into proof: five small trees, each drawn the way the app draws it.
- Every caption is true today, except the one marked **[Rencana]**.

**Desktop 1440** (container 1160; header row; 5 equal columns, gap 16; each vignette card is 216×300: drawing 216×180, then title and caption):
```
  Bisa mencatat yang tak muat di bagan kertas.                                  [Contoh]
  Keluarga nyata jarang serapi bagan sekolah. Begini Jejak Silsilah menggambarnya.
 ┌────────────┐┌────────────┐┌────────────┐┌────────────┐┌────────────┐
 │  ▭═▭   ▭    │ │   ▭═══▭    │ │  ▭═▭  ▭═▭  │ │   ▭   ┄┄┄  │ │     ▭      │
 │   ╲│ ╱ │    │ │    │  ┆    │ │    │╲ ╱│  │ │   │   ┆   ┆ │ │     │      │
 │ ▭  ▭   ▭    │ │   ▭   ▭    │ │    ▭  ▭   │ │  ▭═▭ ┄┄┄┄┄ │ │     ▭ ...  │
 │Pernikahan   │ │Anak angkat │ │Saudara     │ │Orang tua   │ │Lima        │
 │kedua        │ │            │ │seayah      │ │belum       │ │generasi    │
 │caption 2 ln │ │caption     │ │caption     │ │diketahui   │ │caption     │
 └────────────┘└────────────┘└────────────┘└────────────┘└────────────┘
```

**Phone 390** (2 columns × 3 rows, gap 12; cards 173 wide, drawing 173×120; the 5th card spans both columns with its drawing laid out horizontally, so the grid has no hole):
```
  Bisa mencatat yang tak muat
  di bagan kertas.                [Contoh]
  ┌──────────────┐┌──────────────┐
  │  drawing 120  ││  drawing 120  │
  │ Pernikahan    ││ Anak angkat   │
  │ kedua         ││ caption 3 ln  │
  └──────────────┘└──────────────┘
  ┌──────────────┐┌──────────────┐
  │ Saudara seayah││ Orang tua     │
  │               ││ belum diketahui│
  └──────────────┘└──────────────┘
  ┌──────────────────────────────┐
  │ ▭ ─ ▭ ─ ▭ ─ ▭ ─ ▭  (horizontal) │
  │ Lima generasi · caption         │
  └──────────────────────────────┘
```

**Drawings.**
- Each drawing is a static server-rendered SVG built from a fixture with the same layout engine as the hero (§3.2). Nodes are small rounded rectangles (28×20 on phone, 36×24 on desktop) with no text, except the single label "Anda" or a name where the caption needs it (14 px).
- The one element each vignette is about is drawn in `--line-trail` (the accent line). The rest use `--line-descent` / `--line-couple`.
- The element is also named in the caption, so the meaning never rests on colour alone.

| # | Title ID / EN | Fixture (Keluarga Rahman) | The highlighted element | Caption ID | Caption EN | Truth |
|---|---|---|---|---|---|---|
| 1 | "Pernikahan kedua" / "Second marriage" | Ahmad ∞ Nadia (1990–2001, ended) → Budi, Citra; Ahmad ∞ Rina (2003–) → Eka. Nadia and Rina on either side of Ahmad | Two separate bars, one per couple; the ended marriage's link drawn with an end mark | "Anak dari setiap pernikahan tetap di bawah kedua orang tuanya, bukan dicampur." | "Children of each marriage stay under both their parents, never mixed together." | True (one bar per couple: CLAUDE.md; `end_date` exists). The end mark on the ended link is **[Rencana: tree spec, "ke-1 · cerai"]**; until then the drawing shows two bars and no end mark |
| 2 | "Anak angkat" / "Adopted child" | Ahmad ∞ Rina → Eka (biological), Fajar (`is_biological=false`) | Fajar's drop dashed (`--dash-adopted`) | "Garis putus-putus menandai anak angkat, dan ia tetap anak di keluarga ini." | "A dashed line marks an adopted child, who is still a child of this family." | True in the editor. It is broken today on the share page (capture-public §0.4, `pathLength` bug); the tree spec fixes it. The landing SVG must not use `pathLength` with dash values (use real-length dashes) |
| 3 | "Saudara seayah" / "Half-siblings" | Citra (Ahmad + Nadia), Eka (Ahmad + Rina) | The path Citra → Ahmad → Eka | "Citra dan Eka satu ayah, beda ibu. Silsilah mengenali mereka sebagai saudara seayah." | "Citra and Eka share a father, not a mother. The tree knows they are half-siblings." | Detection is true today (`/siblings/` returns `half`). The Indonesian word "seayah" is **[Rencana: model.md B7]** (the panel says "tiri" today). Fallback caption until B7 ships: "Citra dan Eka satu ayah, beda ibu, dan pohon tetap menggambarnya dengan benar." |
| 4 | "Orang tua belum diketahui" / "Unknown parent" | Gita with no parents; Leluhur view of Gita | Two dashed boxes "belum diisi" above Gita (`--placeholder-border`), with the text "Ayah belum diisi" / "Ibu belum diisi" at 14 px | "Yang belum diketahui ditandai \"belum diisi\", bukan ditebak. Siapa pun yang tahu bisa melengkapinya nanti." | "Unknowns are marked \"not filled in yet\", never guessed. Whoever knows can fill them in later." | True (`tree.fatherMissing`/`motherMissing`, `computePedigreeLayout`). "Siapa pun": on Gratis, relatives suggest and the owner adds. The caption says "melengkapinya", which covers both |
| 5 | "Lima generasi" / "Five generations" | A chain: Buyut → Kakek → Ayah → Anda → Anak (labels at 14 px) | The chain itself | "Dari buyut sampai anak Anda dalam satu pohon. Paket Gratis memuat 4 generasi; lebih dari itu dengan paket Keluarga." | "From great-grandparents to your children in one tree. Gratis holds 4 generations; more with Keluarga." | True (`max_generations=4` on Gratis, `plans.py`) |

**Header copy:**
- ID: H2 "Bisa mencatat yang tak muat di bagan kertas." Lede: "Keluarga nyata jarang serapi bagan sekolah. Begini Jejak Silsilah menggambarnya."
- EN: H2 "It handles what paper charts can't." Lede: "Real families are rarely as tidy as a school chart. Here is how Jejak Silsilah draws them."

**Motion (one moment):** when the grid is 40% in view (IntersectionObserver, once per session, key `js-structures`):
- Each vignette's highlighted element draws (`stroke-dashoffset` from its full length to 0, `--dur-reveal`, `--ease-calm`).
- Stagger 40 ms for the first 4; the 5th starts with the 4th.
- Dashed elements (adopted drop, placeholders) fade instead (opacity 0 → 1, `--dur-state`), because dash-offset drawing fights the dash pattern.
- Base = drawn. Reduced motion or no JS = drawn.

**Acceptance:**
- All five fixtures pass the harness `analyze()` with `{}` (except the documented inherent trade-off for two marriages, if the tree spec lists one).
- Text is ≥ 14 px.
- Phone section height ≤ 640 px.
- No caption claims "seayah" until B7 ships (a grep of `landing-copy.ts` for "seayah" stays empty while `KIN_TERMS_V2` is false; see §5 F2).

---

### 3.4 How it works (three truthful steps)

**Purpose.**
- Set the effort expectation (10 minutes to start).
- Show the first three moments with real UI fragments.
- Say honestly what relatives do.

**Desktop 1440** (3 columns, gap 32; each column = a fragment (card, 200 tall) above a step number, time, title and body):
```
  Cara kerja
  Tiga generasi pertama dalam sepuluh menit.
  ┌───────────────────┐   ┌───────────────────┐   ┌───────────────────┐
  │ Langkah 2 dari 4   │   │ [WhatsApp preview] │   │ [Usulan card]      │
  │ Siapa orang tua    │   │ jejaksilsilah.id   │   │ Dewi mengusulkan:  │
  │ Anda?              │   │ Pohon Keluarga     │   │ Tgl lahir Rahman   │
  │ Ayah [Ahmad Rahman]│   │ Rahman · 12 orang  │   │ 1940 → 1939        │
  │ Ibu  [Nadia       ]│   │ · 4 generasi       │   │ (Setujui) (Tolak)  │
  └───────────────────┘   └───────────────────┘   └───────────────────┘
  ① 2 menit               ② 1 menit               ③ Seminggu ke depan
  Tambahkan diri Anda     Bagikan ke grup          Kerabat ikut
  dan orang tua           WhatsApp                 melengkapi
  body 2–3 lines          body                     body
  ──────────── rule connecting ①→②→③ (the motion element) ────────────
```

**Phone 390** (a vertical list; each step is a 2-column row: number rail left (32 px), content right; the fragment sits under the title, max 150 tall, full width):
```
  Cara kerja
  Tiga generasi pertama
  dalam sepuluh menit.
  ①│ 2 menit
   │ Tambahkan diri Anda dan orang tua
   │ body
   │ ┌──────────────────────────┐
   │ │ fragment (150)           │
   │ └──────────────────────────┘
  ②│ …
  ③│ …
```

**Copy:**

| | ID | EN |
|---|---|---|
| eyebrow | "Cara kerja" | "How it works" |
| H2 | "Tiga generasi pertama dalam sepuluh menit." (kept) | "Your first three generations in ten minutes." |
| 1 time / title | "2 menit" / "Tambahkan diri Anda dan orang tua" | "2 minutes" / "Add yourself and your parents" |
| 1 body | "Lalu kakek dan nenek. Cukup nama; tanggal dan foto bisa menyusul. Beberapa nama bisa diketik sekaligus." | "Then your grandparents. A name is enough; dates and photos can come later. You can type several names at once." |
| 2 time / title | "1 menit" / "Bagikan ke grup WhatsApp" | "1 minute" / "Share it in the family WhatsApp group" |
| 2 body | "Kirim tautan lihat saja atau kode undangan. Tautan langsung terbuka di ponsel, tanpa memasang aplikasi dan tanpa akun." | "Send a view-only link or an invite code. It opens straight on the phone, with no app to install and no account needed." |
| 3 time / title | "Seminggu ke depan" / "Kerabat ikut melengkapi" | "Over the next week" / "Relatives help complete it" |
| 3 body | "Kerabat menandai dirinya dengan \"Ini saya\" dan menyarankan koreksi; Anda yang menyetujui. Dengan paket Keluarga, mereka juga bisa menambah cabangnya sendiri." | "Relatives mark themselves with \"This is me\" and suggest corrections, and you approve. On Keluarga they can add their own branch too." |

**Product UI shown (each tagged "Contoh"; static server-rendered HTML that copies the app's components' look, inert):**
1. `components/onboarding/GuidedStart.tsx`, the parents step, with the app's real strings (`lib/i18n-collab.ts:926-933`, `:847-848`):
   - eyebrow "Langkah 2 dari 4"; title "Siapa orang tua Anda?"
   - input "Ayah" with value "Ahmad Rahman"; input "Ibu" with value "Nadia"
   - inert outlined "Lanjut"
   - EN: "Step 2 of 4", "Who are your parents?", "Father", "Mother", "Next".
2. A WhatsApp-style link preview of a share link (OG card of `/share/<token>`, §6.3):
   - image thumbnail (mini tree), title "Pohon Keluarga Rahman", description "12 orang · 4 generasi · sejak 1940", domain "jejaksilsilah.id".
   - This mirrors the real share metadata format ("12 orang · 4 generasi · sejak 1940", STACK.md §3.1).
   - Neutral card colours, not WhatsApp's brand colours or logo.
3. The proposal card (`components/proposals`): "Dewi mengusulkan perubahan" / "Tanggal lahir Bapak Rahman: 12 Mar 1940 → 12 Mar 1939" / note "Menurut cerita Bu Dewi, Bapak lahir setahun lebih awal." (the seeded proposal #2), with inert outlined "Setujui" and "Tolak". Use the app's real button labels.

**Motion (one moment):** the rule connecting ① → ② → ③ draws once in view.
- Desktop: a 2 px line, `scale: 0 1` → `1 1` from the left, `--dur-reveal`, `--ease-calm`.
- Phone: the vertical rail, `scale: 1 0` → `1 1` from the top.
- The number circles change border colour from `--border-strong` to `--accent-text` as the line passes (colour, `--dur-state`, delays 0/200/400 ms).
- Once per session, key `js-how`. Base = drawn.

**Acceptance:**
- The step 3 body contains the word "Keluarga" (the plan) and the word "menyetujui".
- No sentence in the section says relatives add people without naming the plan.
- Phone height ≤ 760.
- The fragments are `aria-hidden="true"`, with a visually hidden one-sentence description each: "Contoh: langkah mengisi orang tua", "Contoh: pratinjau tautan di WhatsApp", "Contoh: usulan perubahan yang menunggu persetujuan". EN: "Example: adding your parents", "Example: the link preview in WhatsApp", "Example: a suggested change waiting for approval".

---

### 3.5 Together with the family (collaboration, honest about Gratis)

**Purpose.**
- Replace the feature bento.
- Answer "who can do what" exactly, per plan.
- Answer "will my parents manage" and "will relatives mess it up".

**Verified rules (code):**
- Gratis has `max_editors=0` (`backend/billing/plans.py`).
- On Gratis, editors act as viewers (`proposals/services.py:101-108`, `write_mode` returns None).
- A viewer may only send `UPDATE_PERSON` suggestions (`:140-144`).
- Any member may claim "Ini saya" (pending the owner's approval unless the owner claims, `:129-133`). A member may edit their own claimed profile directly (`:135-138`) and its contact details (`PATCH …/contact/`, claimant only).
- Any member may write a memory (Kenangan) on a relative **who has died** (`people/views.py:318-322`, `CommentViewSet.get_permissions`). Comments on living people stay with editors.
- Viewing without an account: through a share link (`/api/share/{token}/`).
- On paid plans:
  - Editors add people and branches. In approval mode (the default `approval_mode="contributors"`, `trees/models.py`) their bundles wait for the owner.
  - Trusted editors apply directly.
  - Everything is recorded and revertable (`full_history=True` on all plans).
- Invite codes:
  - "Tampilkan besar" with a QR, a label, max uses, expiry and optional approval (`components/members/InviteCodes.tsx`; ID strings `codes.showBig` "Tampilkan besar", `codes.bigHint`).
  - Join requests are approved by the owner.
- Admin cadangan: reviews proposals after the owner has been away 60 days; can take over after 180, with 7 days' notice (`trees/models.py:55-59`).

**Desktop 1440** (head; then 2 columns 7fr/5fr: left = the "Siapa bisa apa" table, right = two stacked fragments; then a row of 3 short points):
```
  Bersama keluarga
  Satu orang memulai, seluruh keluarga ikut.
  lede (2 lines)
  ┌─────────────────────────────────────────────┐  ┌──────────────────────────────┐
  │ Siapa bisa apa            Gratis    Keluarga │  │ [Contoh] Kode undangan        │
  │ Melihat pohon, tanpa akun  ✓ Bisa   ✓ Bisa   │  │   RAHMAN-7K2Q                 │
  │ Menandai diri "Ini saya"   ✓ Bisa   ✓ Bisa   │  │   Bacakan kodenya, atau minta │
  │ Menyarankan koreksi        ✓ Bisa   ✓ Bisa   │  │   kerabat memindai QR.        │
  │ Menulis kenangan untuk     ✓ Bisa   ✓ Bisa   │  └──────────────────────────────┘
  │   kerabat yang telah wafat                   │  ┌──────────────────────────────┐
  │ Menambah orang & cabang    – Hanya  ✓ Editor,│  │ [Contoh] Riwayat              │
  │                              pemilik  dengan │  │ Dewi menambah 3 orang         │
  │                                    persetujuan│  │   · Kembalikan                │
  │ Foto, dokumen & rekaman    – Foto    ✓ 20 GB │  └──────────────────────────────┘
  │                              profil          │
  └─────────────────────────────────────────────┘
  [users] Untuk orang tua…   [shield-check] Tak ada yang hilang…   [user-cog] Admin cadangan…
```

**Phone 390:**
- The head comes first.
- The table becomes a 3-column grid (label 50%, Gratis 25%, Keluarga 25%). Each row is ≥ 56 px. Cell text is 14 px. Column headers stick inside the table.
- Then the invite-code fragment (full width, 150 tall).
- Then the 3 points as a list. The history fragment is hidden on phones.

**Copy:**

| | ID | EN |
|---|---|---|
| eyebrow | "Bersama keluarga" | "With the family" |
| H2 | "Satu orang memulai, seluruh keluarga ikut." | "One person starts it. The whole family joins in." |
| lede | "Undang kerabat lewat tautan atau kode. Siapa pun bisa melihat dan membantu; Anda yang memutuskan apa yang masuk ke pohon." | "Invite relatives with a link or a code. Anyone can look and help; you decide what goes into the tree." |
| table caption | "Siapa bisa apa" | "Who can do what" |
| column heads | "Gratis", "Keluarga" (and a visually hidden "dan Warisan, Paguyuban") | "Gratis", "Keluarga" (hidden "and Warisan, Paguyuban") |
| row 1 | "Melihat pohon, juga tanpa akun" · Bisa · Bisa | "View the tree, even without an account" · Yes · Yes |
| row 2 | "Menandai diri dengan \"Ini saya\" dan memperbarui profil sendiri" · Bisa · Bisa | "Mark themselves \"This is me\" and update their own profile" · Yes · Yes |
| row 3 | "Menyarankan koreksi data" · Bisa · Bisa | "Suggest corrections" · Yes · Yes |
| row 4 | "Menulis kenangan tentang kerabat yang telah wafat" · Bisa · Bisa | "Write memories of relatives who have died" · Yes · Yes |
| row 5 | "Menambah orang dan cabang" · "Hanya pemilik" · "Kerabat sebagai editor, dengan persetujuan Anda" | "Add people and branches" · "Owner only" · "Relatives as editors, with your approval" |
| row 6 | "Galeri foto, dokumen dan rekaman suara" · "Foto profil saja" · "Bisa, 20 GB" | "Photo gallery, documents and voice recordings" · "Profile photo only" · "Yes, 20 GB" |
| cell marks | check icon + "Bisa"; dash icon + "Hanya pemilik" / "Foto profil saja" | check + "Yes"; dash + text |
| point 1 | **"Untuk orang tua."** "Tautan dari WhatsApp langsung terbuka di ponsel. Tak perlu memasang aplikasi atau membuat akun untuk melihat. Tulisannya berbahasa Indonesia." | **"For parents and grandparents."** "The WhatsApp link opens straight on the phone. No app to install, no account needed to look." |
| point 2 | **"Tak ada yang hilang."** "Setiap perubahan tercatat: siapa, apa dan kapan. Perubahan bisa dikembalikan, dan data ganda bisa digabungkan." | **"Nothing gets lost."** "Every change is recorded: who, what and when. Changes can be undone, and duplicates merged." |
| point 3 | **"Admin cadangan."** "Tunjuk satu orang cadangan. Jika Anda tidak aktif 60 hari, ia bisa meninjau usulan; setelah 180 hari, ia bisa mengambil alih pohon." | **"A backup admin."** "Name one backup. If you're away for 60 days they can review suggestions; after 180 days they can take over the tree." |
| invite fragment | title "Kode undangan" · code "RAHMAN-7K2Q" (fictional) · hint "Bacakan kodenya, atau minta kerabat memindai QR dengan kamera ponsel." (the app's `codes.bigHint`) · inert outlined button "Tampilkan besar" | "Invite code" · "RAHMAN-7K2Q" · "Read the code out, or let relatives scan the QR with their phone camera." · "Show large" |
| history fragment | "Dewi menambahkan 3 orang · 2 hari lalu" and "Budi memperbarui Bapak Rahman · kemarin", each with an inert text button "Kembalikan" (the app's `cr.revert`, `lib/i18n-collab.ts:591`). The implementer copies the row wording from the app's history list. | EN equivalents |

- The QR in the invite fragment is a **neutral pattern placeholder** (a 6×6 grid of squares). It is not a scannable code, and it carries a "Contoh" tag.
- "Tulisannya berbahasa Indonesia" is only true after fix F1 (§5). Ship that line together with F1.

**Motion (one moment):** the invite-code fragment, once in view: the code block goes from `scale: 0.96; opacity: 0` to `scale: 1; opacity: 1` (`--dur-move`, `--ease-enter`), as if "Tampilkan besar" had been pressed. Key `js-family`.

**Acceptance:**
- Every row of the table is checked against the rules listed above; a reviewer ticks each with its file:line.
- No "✓" stands without its word.
- Today's EN-only honesty ("on a paid plan they can edit with you") now holds in both languages.
- The removed claims are gone from `landing-copy.ts`: hero "setiap orang mengisi cabang", features.invite "sebagai penonton atau editor dan mengisi cabangnya sendiri", how step 2 "pilih siapa yang boleh mengedit", step 3 "Setiap kerabat menambahkan".
- Phone height ≤ 860.

---
### 3.6 Privacy (deep band) [PARTLY VOID → DECISIONS §11.16, §11.19: role words, eyebrows]

**Purpose.**
- Answer O1 completely and precisely, including the one thing parents don't expect: **names stay visible on public links**.
- Data ownership and continuity.

**Verified rules (`backend/people/serializers.py:21-24, 85-110`).** For a person who is living, a Viewer or a public-link visitor gets these fields as empty:
- `birth_date`, `photo`, `notes`, `birth_place`, `domicile`.

In addition:
- Contact (`phone`, `contact_email`) is hidden unless the person's own contact visibility allows it.
- `religion` and `ethnicity` are hidden from Viewers and the public **for everyone**, living or not.
- On the share endpoint, living people's media is removed too (`:309-314`).
- Names stay. This is the product decision of 2026-12-02 (memory `share-page-is-showcase`).
- Editors and owners see everything. A member always sees their own claimed profile.

**Desktop 1440** (`--brand-deep` band, text `--on-deep`; 2 columns 5fr/7fr: copy left, the comparison right):
```
  Privat sejak awal  (eyebrow, --on-deep-muted)
  Data keluarga Anda tetap di dalam keluarga.
  lede 3 lines
  [lock] Nama tetap terlihat …                ┌──────────────────────┐┌──────────────────────┐
  [user-check] Anda yang menentukan peran …    │ Dilihat pengelola     ││ Dilihat lewat tautan  │
  [ban] Tanpa iklan, selamanya …               │ [photo N]             ││ [▨ Foto disembunyikan]│
  [download] Data Anda milik Anda …            │ Nama   Nadia Putri    ││ Nama   Nadia Putri    │
                                               │ Lahir  12 Mar 1967    ││ Lahir  [lock] Privat  │
                                               │ Tempat lahir Bandung  ││ Tempat lahir [lock] Pr│
                                               │ Catatan Pindah ke …   ││ Catatan [lock] Privat │
                                               │ Telepon 0812 …        ││ Telepon [lock] Privat │
                                               └──────────────────────┘└──────────────────────┘
                                                                                     [Contoh]
```

**Phone 390.**
- Copy first: eyebrow, H2, lede, then the points as a list.
- The comparison stays **side by side**: 2 columns of 171 px, gap 12. Field labels sit above values (stacked inside each card), 14 px.
- The photo tile is 1:1, 64 px.
- This keeps the comparison readable (today it stacks and loses its meaning, capture-public §4.3).

**Copy:**

| | ID | EN |
|---|---|---|
| eyebrow | "Privat sejak awal" | "Private by default" |
| H2 | "Data keluarga Anda tetap di dalam keluarga." (kept) | "Your family's details stay in the family." |
| lede | "Untuk kerabat yang masih hidup, tanggal dan tempat lahir, tempat tinggal, foto, catatan dan kontak disembunyikan dari penonton dan tautan publik. Penyaringan terjadi di server kami, sebelum data sampai ke layar siapa pun." | "For living relatives, birth date and place, home town, photos, notes and contact details are hidden from viewers and public links. We filter them on our server, before anything reaches anyone's screen." |
| point 1 (new) | **"Nama tetap terlihat."** "Supaya keluarga saling mengenali, nama tampil di tautan publik. Tautan bisa Anda matikan kapan saja." | **"Names stay visible."** "So relatives can recognise each other, names show on public links. You can switch a link off at any time." |
| point 2 | **"Anda yang menentukan peran."** "Pemilik, editor atau penonton, untuk setiap orang yang Anda undang." | **"You choose the roles."** "Owner, editor or viewer, for each person you invite." |
| point 3 | **"Tanpa iklan, selamanya."** "Kami tidak menjual data keluarga atau memakainya untuk iklan." (kept; **[Owner]** confirm this stays a commitment) | **"No ads, ever."** "We don't sell family data or use it for advertising." |
| point 4 | **"Data Anda milik Anda."** "Ekspor seluruh pohon sebagai GEDCOM kapan saja, di paket apa pun." (kept) | **"Your data is yours."** "Export the whole tree as GEDCOM at any time, on any plan." |
| point 5 (only if **[Owner]** confirms) | **"Dicadangkan setiap hari."** | **"Backed up every day."** (`scripts/backup.sh` runs from cron at 02:45; owner confirms the wording) |
| card left title | "Dilihat pengelola" | "What the tree's managers see" |
| card right title | "Dilihat lewat tautan" | "What a link visitor sees" |
| field labels | "Nama", "Lahir", "Tempat lahir", "Catatan", "Telepon" | "Name", "Born", "Birthplace", "Notes", "Phone" |
| left values | "Nadia Putri", "12 Mar 1967", "Bandung", "Pindah ke Surabaya, 1990", "0812-0000-0000" (an obviously fake number) | same values; "Moved to Surabaya, 1990" |
| right values | "Nadia Putri", then each private value replaced by a lock icon + "Privat"; the photo tile shows a hatched pattern + "Foto disembunyikan" | "Private", "Photo hidden" |
| comparison aria | role="img", label "Perbandingan: pengelola melihat semua data Nadia Putri; pengunjung tautan hanya melihat namanya." | "Comparison: managers see all of Nadia Putri's details; a link visitor sees only her name." |

Notes:
- "Pengelola" (owner and editors) is clearer for elders than "editor".
- The left photo tile is a flat `--accent-tint` square with the initial "N". No gradient (today's `#b0664c→#7a3f2c` gradient goes).

**Motion (one moment):** the right card "redacts" once when 50% in view (key `js-privacy`).
- Each private value first shows the left card's value, then cross-fades to "Privat" (opacity, `--dur-state`, stagger 40 ms down the list, max 4, then the rest together).
- The photo tile cross-fades to the hatched state.
- Base = redacted. Reduced motion / no JS = redacted from the first paint. Real values are never in the HTML: the "before" values for the animation are a CSS-only overlay of the left card's text, `aria-hidden`.

**Acceptance:**
- The field list in the lede matches `PRIVATE_LIVING_FIELDS` + `CONTACT_FIELDS` exactly (grep-checkable list in a code comment next to the copy key).
- The sentence about names is present in ID and EN.
- On phone the cards are side by side at 360 px and up; at 320 px they may stack.
- Contrast on `--brand-deep` ≥ 4.5:1 for all text, including `--on-deep-muted`.
- Phone height ≤ 780.

---

### 3.7 Kinship terms and regional styles [PARTLY VOID → DECISIONS §11.16, §10 #17: slash form, regional styles before a native check]

**Purpose.**
- The "how are we related" hook ("Kita ini saudara apa?"), shown with what the engine really produces.
- The real regional styles (Umum, Jawa, Sunda, Batak Toba, Minangkabau, Bugis) as an inclusive delight.

**Verified (code).**
- Kinds (`backend/people/relationship_utils.py:52-98`, mirrored in `frontend/lib/share-family.ts` `kinStruct`): `self | spouse | ancestor | descendant | sibling | pibling | nibling | cousin | unrelated`.
- Indonesian labels: `lib/i18n.tsx:1182-1225`.
- Regional terms: `frontend/lib/kinship.ts:104-175` (`REGIONAL`), only for these slots: parent, grandparent, great-grandparent, pibling (aunt/uncle at up=2), grandchild, great-grandchild.
- `Tree.kinship_style` choices: `umum, jawa, sunda, batak, minang, bugis` (`backend/trees/models.py:86-94`). The owner picks it under "Panggilan keluarga". The app shows "Biasa dipanggil: {term}".
- The app's own disclaimer: "Tiap keluarga bisa berbeda, jadi anggap sebagai panduan." (`kin.settingHint`).

**Desktop 1440** (2 columns 5fr/7fr; left copy (sticky at top 96 within the section); right the terms table with the style switch above it):
```
  Kita ini saudara apa?                       Gaya panggilan:
  Tahu sebutan untuk setiap orang.            [Umum][Jawa][Sunda][Batak Toba][Minangkabau][Bugis]
  lede                                       ┌─────────────────────────────────────────────────┐
  small: Tiap keluarga bisa berbeda;          │ Bapak Rahman bagi Citra   kakek    Mbah Kakung / │
  anggap sebagai panduan.                     │                                    Eyang Kakung  │
  [→ Coba di contoh pohon]  (scrolls to hero) │ Ibu Siti bagi Citra       nenek    Mbah Putri /  │
                                              │                                    Eyang Putri   │
                                              │ Dewi bagi Citra           bibi     Bude / Bulik  │
                                              │ Citra bagi Bapak Rahman   cucu     Putu          │
                                              │                           perempuan              │
                                              └─────────────────────────────────────────────────┘
                                                                                          [Contoh]
```

**Phone 390.**
- Copy first.
- The switch is a wrapping group of 6 chips (2 rows of 3, each 44 px tall, ≥ 96 px wide). Never a horizontal scroller.
- The table becomes 4 stacked rows: pair (14 px muted) on top; then formal label (16 px) and regional term (`--font-display` 20 px, `--accent-text`) side by side.

**Table data** (computed at build from the fixture with `kinStruct` → `kinLabel` (id) and `regionalTerm(style, struct)`; reproduced here so mockups are exact):

| Pair | Formal (kinLabel, id) | Umum | Jawa | Sunda | Batak Toba | Minangkabau | Bugis |
|---|---|---|---|---|---|---|---|
| Bapak Rahman bagi Citra | kakek | Kakek | Mbah Kakung / Eyang Kakung | Aki | Ompung Doli | Inyiak / Angku | Lato' |
| Ibu Siti bagi Citra | nenek | Nenek | Mbah Putri / Eyang Putri | Nini | Ompung Boru | Nenek / Uci | Nene' |
| Dewi bagi Citra | bibi | Tante / Bibi | Bude / Bulik | Uwa / Bibi | Namboru (pihak ayah) · Inangtua / Inanguda (pihak ibu) | Etek / Mak Tuo | Amure |
| Citra bagi Bapak Rahman | cucu perempuan | Cucu | Putu | Incu | Pahompu | Cucu | Eppo |

- Every cell above is a value the engine returns today for the fixture. The implementer regenerates the table from the code and must not copy this one by hand.
- The pair label uses the app's sentence form "{a} bagi {b}" (EN "{a} to {b}"). The terms keep `lang="id"` on the EN page.
- The style names are the app's `kin.style.*` strings: "Umum (Indonesia)" (shortened to "Umum" on the chip, with the full name as `aria-label`), "Jawa", "Sunda", "Batak Toba", "Minangkabau", "Bugis".

**Copy:**

| | ID | EN |
|---|---|---|
| eyebrow | "Kita ini saudara apa?" (kept) | "How are we related?" |
| H2 | "Tahu sebutan untuk setiap orang." (kept) | "It knows what to call everyone." |
| lede | "Pilih dua orang di pohon, dan Jejak Silsilah menyebut hubungannya, lengkap dengan panggilan yang biasa dipakai di daerah keluarga Anda." | "Pick any two people in the tree and Jejak Silsilah names the relationship, along with the term families in your region usually use." |
| switch label | "Gaya panggilan" | "Regional style" |
| disclaimer | "Tiap keluarga bisa berbeda; anggap sebagai panduan." | "Every family differs; treat these as a guide." |
| link | "Coba di contoh pohon" + arrow-up icon → `#top` | "Try it on the example tree" |

**[Rencana: kinship engine, model.md D1–D3, B7]** A second table group, "Juga dikenali", ships only when the engine returns these kinds. It is guarded by the constant `KIN_TERMS_V2` in `landing-copy.ts`, default `false`. Its rows:
- "Budi bagi Citra · kakak laki-laki"
- "Gita bagi Citra · kakak ipar"
- "Rina bagi Citra · ibu tiri"
- "Eka bagi Citra · adik seayah"
- "Nadia bagi Gita · ibu mertua"

When D3 (elder/younger and side) ships, Dewi in Jawa resolves to the exact "Bulik" (younger sister of the father) instead of "Bude / Bulik". The table then shows the exact term automatically, because it is computed.

**Motion:** user-triggered only. Changing the style cross-fades the regional column (opacity 1 → 0 → 1, `--dur-press` each way, `--ease-calm`). The chip's selected state changes colour over `--dur-press`. No scroll-triggered moment in this section.

**Implementation:** CSS only, zero JS.
- A `<fieldset>` with 6 visually hidden radio inputs and `<label>` chips. All six regional values are in the HTML (crawlers see every term).
- CSS shows the checked style with `:has(#kin-jawa:checked) [data-style="jawa"]`.
- Keyboard: native radio arrows. Focus ring on the label via `:focus-visible` on the input + sibling selector.

**Acceptance:**
- No term appears on the page that `kinLabel`/`regionalTerm` would not produce for the fixture (a build-time check in `lib/landing-fixture.ts` throws if a hard-coded term is found in `landing-copy.ts`'s kin block).
- "tante", "kakak ipar", "adik tiri", "ibu tiri" and "sepupu dua kali" do not appear in the formal column while `KIN_TERMS_V2=false`. "Tante" appears only inside the Umum regional term "Tante / Bibi", which is real.
- The switch works with JS off.
- Chips are ≥ 44 px tall.
- Phone height ≤ 640.

---

### 3.8 Heritage and print (absorbs the "three places" problem)

**Purpose.**
- Keep the strongest emotional copy (audit §14): "tiga tempat, dan tak satu pun bertahan lama".
- Pair each loss with the real feature that answers it.
- Then the keepsake print row (revenue).

**Verified features and plan gates:**

| Feature | Code | Gratis? |
|---|---|---|
| Warisan panel: "Rekaman suara", "Cerita", "Resep", "Pusaka" (kinds `recording, story, recipe, heirloom`) | `components/heritage/HeritagePanel.tsx`; strings `lib/i18n-collab.ts:800-812` | Story, recipe and heirloom (text): yes. Voice recording and any file: Keluarga (`check_gallery`, `people/views.py:298-305`; the panel disables "Rekaman suara" when `filesLocked`) |
| Gallery photos and document scans | `MediaItem`, `check_gallery` (`people/views.py:236-243`) | Profile photo only on Gratis |
| Kenangan (memories) on a relative who has died, by any member | `CommentViewSet` (`people/views.py:309-323`) | Yes |
| "Sumber dan versi lain" (sources, other versions of a fact) | `components/facts/FactsPanel.tsx`; `PersonFact.KIND_SOURCE/ALTERNATIVE` (`people/models.py:402-409`) | Text: yes; attachments: Keluarga |
| Peringatan: day 7, 40, 100, 1000 after a death, and the yearly haul on the Hijri date (labelled an estimate) | `lib/remembrance.ts` | Yes |
| "Akan datang": upcoming birthdays and memorial days | `components/occasions/OnThisDay.tsx` | Yes |
| Places: where the family was born, lived and migrated | `components/places/PlacesPanel.tsx` | Yes |
| Lini masa (timeline) | `components/timeline` | Yes |
| GEDCOM import/export | `people/views.py:558-562` | Yes; an import over 50 people or 4 generations needs Keluarga |
| Print: poster A2, A1, A1 framed, book (bulk ≥ 25 → 10%) | `billing/plans.py` PRODUCTS | Any plan (prices from the catalog) |

**Desktop 1440** (head; 3 columns, each = problem (title, body, risk) + a divider + the answer (icon, title, body) + a small fragment; then a 2×2 "Juga ada" list; then the print row: poster mock left (280 wide), prices + link right):
```
  Kenapa keluarga mulai
  Saat ini sejarah keluarga Anda tersimpan di tiga tempat, dan tak satu pun bertahan lama.
  ┌─────────────────────┐ ┌─────────────────────┐ ┌─────────────────────┐
  │ Ingatan para sesepuh │ │ Grup WhatsApp        │ │ Sekotak foto cetak   │
  │ body                 │ │ body                 │ │ body                 │
  │ — Hilang dalam satu  │ │ — Hilang tertimbun   │ │ — Hilang karena      │
  │   generasi           │ │   obrolan            │ │   banjir atau pindahan│
  │ ─────────────────── │ │ ─────────────────── │ │ ─────────────────── │
  │ [mic] Simpan suara   │ │ [image] Foto di      │ │ [file-text] Pindai   │
  │ dan ceritanya        │ │ profil orangnya      │ │ dan catat sumbernya  │
  │ body                 │ │ body                 │ │ body                 │
  │ [Contoh: Cerita ·    │ │ [Contoh: Kenangan    │ │ [Contoh: Versi lain  │
  │  Merantau dari       │ │  card]               │ │  card]               │
  │  Klaten ke Jakarta]  │ │                      │ │                      │
  └─────────────────────┘ └─────────────────────┘ └─────────────────────┘
  Juga ada:  [calendar] Peringatan 7, 40, 100, 1000 hari & haul   [map-pin] Tempat asal & perantauan
             [cake] Ulang tahun & hari peringatan yang akan datang [file-down] Impor & ekspor GEDCOM
  ─────────────────────────────────────────────────────────────────────────────
  [poster mock 280]   Untuk Lebaran, Natal dan setiap reuni
                      Bawa pohonnya ke acara kumpul keluarga.
                      Poster A2 Rp 149.000 · Poster A1 Rp 249.000 · A1 berbingkai Rp 349.000
                      Buku silsilah (sampul keras) Rp 175.000 per buku · diskon 10% mulai 25 buku
                      Mulai dari pohon keluarga →
```

**Phone 390.**
- The three problem/answer cards stack. Each card shows problem title, body, risk line, then answer title and body. The fragments are hidden on phones to save height. Each card is ≤ 220 tall.
- "Juga ada" is a 1-column list of 4 rows (44 px each, icon + label).
- Print: the poster mock (160 wide) sits left of the H3, then the price list below as 4 rows.

**Copy:**

| | ID | EN |
|---|---|---|
| eyebrow | "Kenapa keluarga mulai" | "Why families start" |
| H2 | "Saat ini sejarah keluarga Anda tersimpan di tiga tempat, dan tak satu pun bertahan lama." (kept, "-mu" → "Anda") | "Right now your family history lives in three places, and none of them last." |
| 1 problem | "Ingatan para sesepuh" / "Nenek tahu sepupu mana menikah dengan siapa, dan dari mana keluarga berasal. Belum ada yang menuliskannya." / risk "Hilang dalam satu generasi" | "One elder's memory" / "Grandmother knows which cousin married whom and where the family came from. Nobody has written it down." / "Lost within one generation" |
| 1 answer | **"Simpan suara dan ceritanya."** "Rekam sesepuh bercerita, atau tuliskan kisah, resep dan pusaka keluarga di profilnya. Rekaman suara tersedia di paket Keluarga." | **"Keep their voice and their stories."** "Record an elder telling a story, or write down stories, recipes and heirlooms on their profile. Voice recordings come with Keluarga." |
| 1 fragment | Heritage item: kind "Cerita", title "Merantau dari Klaten ke Jakarta", on "Bapak Rahman" (the seeded story) | "Story", same title |
| 2 problem | "Grup WhatsApp" / "Foto lama dikirim menjelang Lebaran, semua bertanya \"ini siapa?\", lalu seminggu kemudian tenggelam di bawah 900 pesan." (kept) / "Hilang tertimbun obrolan" | "The WhatsApp group" / "Old photos get posted before Lebaran, everyone asks \"who is this?\", and a week later they're buried under 900 messages." / "Lost in the scroll" |
| 2 answer | **"Foto tinggal di profil orangnya."** "Jawaban \"ini siapa?\" tercatat sekali, untuk seterusnya. Kerabat bisa menulis kenangan tentang yang telah wafat." | **"Photos live on the person's profile."** "\"Who is this?\" gets answered once, for good. Relatives can write memories of those who have died." |
| 2 fragment | A Kenangan comment on Bapak Rahman: "Bapak selalu membawa oleh-oleh dari Klaten setiap Lebaran." by "Dewi" | EN translation, by "Dewi" |
| 3 problem | "Sekotak foto cetak" / "Foto pernikahan, bagan tulisan tangan dari reuni dulu, beberapa nama di balik foto. Hanya satu salinan, di satu rumah." (kept) / "Hilang karena banjir atau pindahan" | "A box of prints" / "Wedding photos, a hand-drawn chart from an old reunion, a few names on the back of a picture. One copy, in one house." / "Lost to one flood or move" |
| 3 answer | **"Pindai, lalu catat sumbernya."** "Simpan pindaian foto dan dokumen. Bila keluarga berbeda ingatan, simpan versi lain berdampingan dengan sumbernya." | **"Scan it, then note the source."** "Keep scans of photos and documents. When relatives remember differently, keep the other version side by side, with its source." |
| 3 fragment | Facts panel "Sumber dan versi lain": "Tanggal lahir: 12 Mar 1940 · Sumber: KTP" and "Versi lain: 1939 · Menurut cerita Bu Dewi" | "Sources and other versions" |
| also-list title | "Juga ada" | "Also included" |
| also 1 | "Peringatan 7, 40, 100 dan 1000 hari, serta perkiraan haul" | "Remembrance days (7, 40, 100, 1000) and the estimated haul" |
| also 2 | "Ulang tahun dan hari peringatan yang akan datang" | "Upcoming birthdays and memorial days" |
| also 3 | "Tempat asal dan perantauan keluarga" | "Where the family came from and moved to" |
| also 4 | "Impor dan ekspor GEDCOM" | "GEDCOM import and export" |
| print eyebrow | "Untuk Lebaran, Natal dan setiap reuni" (adds Natal: inclusive) | "For Lebaran, Christmas and every reunion" |
| print H3 | "Bawa pohonnya ke acara kumpul keluarga." (kept) | "Bring the tree to the gathering." |
| print body | "Poster untuk ruang tamu orang tua Anda, atau buku silsilah untuk setiap rumah. Dicetak langsung dari pohon Anda, jadi selalu versi terbaru." | "A poster for your parents' living room, or a family book for every household. Printed straight from your tree, so it's always the latest version." |
| price rows | "Poster A2 · {poster_a2}" · "Poster A1 · {poster_a1}" · "Poster A1 berbingkai · {poster_a1_framed}" · "Buku silsilah, sampul keras · {book} per buku · diskon {book_bulk_pct}% mulai {book_bulk_min} buku" | "Poster A2", "Poster A1", "Poster A1, framed", "Family book, hardcover · {book} each · {book_bulk_pct}% off from {book_bulk_min} books" |
| print link | "Mulai dari pohon keluarga" + arrow | "Start from your family tree" |

Values: `{poster_a2}` Rp 149.000, `{poster_a1}` Rp 249.000 (missing today), `{poster_a1_framed}` Rp 349.000, `{book}` Rp 175.000, `{book_bulk_pct}` 10, `{book_bulk_min}` 25. All come from `lib/catalog.json` (§5 F4).

**Product UI shown:**
- Three small fragments, each tagged "Contoh". Desktop only.
- The poster mock:
  - one poster, no book, no rotation
  - `--surface` paper with a 10 px `--ink` frame
  - it shows the hero fixture tree as SVG with real geometry
  - text "Keluarga Rahman" in `--font-display` 20 px and "4 generasi · 9 nama" in 14 px (true for the fixture)

**Motion:** none on scroll (deliberate: this section is for reading). The answer fragments are static.

**Acceptance:**
- The words "Rekaman suara" and "Keluarga" appear in the same sentence (gating stated).
- No print price is typed in `landing-copy.ts` (grep for "Rp " in the file returns only placeholders).
- The A1 unframed poster is listed.
- Phone height ≤ 900 (section including print).

---
### 3.9 Pricing [PARTLY VOID → DECISIONS §11.16, §11.29: role words, typed facts]

**Purpose.**
- Exact prices, an honest saving, one clear recommendation and a specific next step per plan.
- Reassure that nothing is deleted.

**Source of truth.** All numbers come from `backend/billing/plans.py`, exported to `frontend/lib/catalog.json` (§5 F4):

| Plan / product | Price | Entitlements (`Plan`) |
|---|---|---|
| Gratis | Rp 0 | max_people 50, max_generations 4, max_editors 0, storage 100 MB, gallery False (profile photo free), full_history True |
| Keluarga · `keluarga_year` / `keluarga_month` | Rp 249.000 per 365 days / Rp 29.000 per 30 days | people and generations unlimited, editors unlimited, storage 20 GB, gallery, hd_export (print/poster without watermark) |
| Warisan · `warisan` | Rp 1.490.000 once (days None) | as Keluarga; `WARISAN_CAP` 1000 |
| Paguyuban 500 · `paguyuban_500_year` | Rp 2.500.000 / year | max_people 500, storage 50 GB, reunions, branding (name on prints and the share page), print_discount 15% |
| Paguyuban 2000 · `paguyuban_2000_year` | Rp 3.500.000 / year | max_people 2000, 100 GB, the same, 15% |
| Paguyuban Plus · `paguyuban_plus_year` | Rp 5.000.000 / year | unlimited people, 250 GB, the same, 20% |
| Patungan | min Rp 10.000 per contribution | `MIN_CONTRIBUTION` |

Derived numbers (computed in code from the catalog, never typed):
- `keluargaPerMonth` = 249.000 / 12 = Rp 20.750.
- `yearSavingPct` = floor((12 × 29.000 − 249.000) / (12 × 29.000) × 100) = **28** (Rp 99.000 a year). Floor, so it never overstates.

**Desktop 1440** (head; 4 columns, gap 16; Keluarga card featured: 2 px `--accent-text` border + badge; every card has the **same row grid** (`grid-template-rows: subgrid` over name / tagline / price / price-sub / features / CTA), so prices and sub-lines line up (fixes capture-public §4.6-1)):
```
  Harga
  Satu paket untuk seluruh keluarga.
  Hanya pemilik pohon yang membayar. Kerabat bisa ikut patungan, mulai Rp 10.000.
 ┌──────────────┐┌══════════════════┐┌──────────────┐┌──────────────────┐
 │ Gratis        ││ Keluarga [Pilihan ││ Warisan       ││ Paguyuban         │
 │ Untuk memulai ││  kami]            ││ Sekali bayar  ││ Untuk trah, bani, │
 │ pohon         ││ [Tahunan·hemat 28%││ seumur hidup  ││ marga             │
 │               ││  | Bulanan]       ││               ││                   │
 │ Rp 0          ││ Rp 249.000        ││ Rp 1.490.000  ││ mulai Rp 2.500.000│
 │ selamanya     ││ per tahun         ││ sekali bayar  ││ per tahun         │
 │               ││ setara Rp 20.750/ ││ untuk 1.000   ││ 500 · 2.000 ·     │
 │               ││ bulan             ││ keluarga pert.││ tanpa batas orang │
 │ ✓ …4 rows     ││ ✓ …4 rows         ││ ✓ …2 rows     ││ ✓ …4 rows         │
 │ ( Mulai gratis)││ (■ Pilih Keluarga)││ (Pilih Warisan)││ (Pilih Paguyuban) │
 │               ││                   ││               ││ atau hubungi kami │
 └──────────────┘└══════════════════┘└──────────────┘└──────────────────┘
 [lock] Selalu gratis di setiap paket: …                                  (note bar)
 [hand-coins] Patungan: …                    [credit-card] Cara bayar: …  (two short notes)
```
- The "per tahun" / "sekali bayar" unit is **always on its own line** under the amount, in every card (consistent; fixes the "/ tahun" orphan).
- The amount is `--font-display`, at a fixed size (no `clamp` tied to card width): 32 px desktop, 28 px phone.

**Phone 390 (budget ≤ 1,400).**
- Order: Gratis, Keluarga (featured), Warisan, Paguyuban.
- Gratis and Keluarga are full cards (each ≤ 340).
- Warisan and Paguyuban are compact cards (each ≤ 200):
  - name, price and unit on two lines, CTA
  - the feature list in a `<details>` "Lihat isi paket" / "See what's included" (closed by default; the content is in the HTML for crawlers)
- The notes become a 3-row list.

**Keluarga billing switch, scoped to the Keluarga card only.**
- A 2-option segmented radio inside the card: "Tahunan · hemat {yearSavingPct}%" | "Bulanan". Default Tahunan. 44 px tall.
- CSS only: radio inputs + `:has()`. Both prices are in the HTML. The CTA href is swapped with two `<a>` elements, one shown per state.
- Today's switch above all four cards (`Pricing.tsx`) is removed.

**Copy:**

| | ID | EN |
|---|---|---|
| eyebrow / H2 | "Harga" / "Satu paket untuk seluruh keluarga." (kept) | "Pricing" / "One plan for the whole family." |
| lede | "Hanya pemilik pohon yang membayar. Kerabat bisa ikut patungan, mulai {minContribution}." | "Only the tree's owner pays. Relatives can chip in with patungan, from {minContribution}." |
| Gratis tag / price / unit | "Untuk memulai pohon" / "Rp 0" / "selamanya" | "To start your tree" / "Rp 0" / "forever" |
| Gratis features | "Hingga {people} orang, {gens} generasi" · "Kerabat melihat tanpa batas dan menyarankan koreksi" · "Foto profil untuk setiap orang" · "Privasi, serta impor dan ekspor GEDCOM" | "Up to {people} people, {gens} generations" · "Unlimited relatives can view and suggest corrections" · "A profile photo for everyone" · "Privacy, plus GEDCOM import and export" |
| Gratis CTA | "Mulai gratis" | "Start free" |
| Keluarga badge | "Pilihan kami" (replaces the unsourced "Pilihan banyak keluarga") | "Our pick" |
| Keluarga tag | "Untuk penjaga silsilah keluarga" (kept) | "For the family keeper" |
| Keluarga yearly | "{keluarga_year}" / "per tahun" / "setara {keluargaPerMonth} per bulan" | "per year" / "about {keluargaPerMonth} a month" |
| Keluarga monthly | "{keluarga_month}" / "per bulan" / "Berhenti kapan saja; tidak ada yang dihapus." | "per month" / "Stop anytime; nothing is deleted." |
| switch | "Tahunan · hemat {yearSavingPct}%" / "Bulanan" (replaces "gratis 2 bulan") | "Yearly · save {yearSavingPct}%" / "Monthly" |
| Keluarga features | "Orang dan generasi tanpa batas" · "Kerabat ikut mengisi sebagai editor, dengan persetujuan Anda" · "Galeri foto, dokumen dan rekaman suara ({storage})" · "Poster dan buku resolusi tinggi tanpa tanda air" | "Unlimited people and generations" · "Relatives add to the tree as editors, with your approval" · "Photo gallery, documents and voice recordings ({storage})" · "High-resolution posters and books, no watermark" |
| Keluarga CTA | "Pilih Keluarga" | "Choose Keluarga" |
| Warisan tag / price / unit / sub | "Sekali bayar, seumur hidup" / "{warisan}" / "sekali bayar" / "Untuk {warisanCap} keluarga pertama" | "Pay once, keep for life" / "once" / "For the first {warisanCap} families" |
| Warisan features | "Semua isi paket Keluarga" · "Tanpa perpanjangan" | "Everything in Keluarga" · "No renewals" |
| Warisan CTA | "Pilih Warisan" | "Choose Warisan" |
| Paguyuban tag / price | "Untuk trah, bani atau marga" / "mulai {paguyuban_500_year}" / "per tahun" | "For trah, bani or marga associations" / "from …" / "per year" |
| Paguyuban tiers (a 3-row mini table inside the card) | "Hingga 500 orang · {paguyuban_500_year}" · "Hingga 2.000 orang · {paguyuban_2000_year}" · "Tanpa batas · {paguyuban_plus_year}" (replaces "Hingga 2.000+ orang") | "Up to 500 people", "Up to 2,000 people", "Unlimited" |
| Paguyuban features | "Reuni dan daftar hadir (RSVP)" · "Nama paguyuban di cetakan dan halaman bagikan" · "Diskon cetak {disc500}% ({discPlus}% untuk Tanpa batas)" · "Penyimpanan 50 GB hingga 250 GB" | "Reunions and RSVPs" · "Your association's name on prints and the shared page" · "{disc500}% off prints ({discPlus}% on Unlimited)" · "50 GB to 250 GB storage" |
| Paguyuban CTA / link | "Pilih Paguyuban" / "atau hubungi kami" | "Choose Paguyuban" / "or contact us" |
| note bar | **"Selalu gratis di setiap paket:"** "mengundang kerabat sebagai penonton, perlindungan privasi, dan ekspor GEDCOM. Jika paket berakhir, tidak ada yang dihapus; pohon tetap bisa disunting, hanya tidak bisa melebihi batas Gratis." | **"Free on every plan:"** "inviting relatives as viewers, privacy protection and GEDCOM export. If a plan lapses nothing is deleted; you can still edit, just not grow past the Gratis limits." |
| patungan note | **"Patungan."** "Pemilik membagikan tautan pembayaran; kerabat ikut membayar mulai {minContribution} sampai paket terbayar." | **"Patungan."** "The owner shares a payment link; relatives chip in from {minContribution} until the plan is paid." |
| payment note **[Owner]** | **"Cara bayar."** + the methods the production provider really offers (see FAQ Q8) | **"How to pay."** + the same |
| `<details>` (phone compact cards) | "Lihat isi paket" | "See what's included" |

Removed for good: the Paguyuban callout's "beberapa admin" (not an entitlement: one owner + one backup admin on every plan). The callout itself goes; its title idea lives on in the Paguyuban tag.

**Motion (one moment):** the Keluarga switch.
- The segmented thumb slides (`translate`, `--dur-state`, `--ease-calm`).
- The two prices swap by opacity (`--dur-press`). No count-up, no number animation.
- No scroll moment.

**Acceptance:**
- Every price and limit on the page equals `catalog.json`. The backend test (§5 F4) fails when `catalog.json` is stale.
- "gratis 2 bulan", "Pilihan banyak keluarga", "seikhlasnya", "beberapa admin" and "2.000+" do not appear in `landing-copy.ts`.
- The four price baselines sit at the same y (±1 px) at 1440, and the sub-lines too.
- The JSON-LD offers equal the catalog (Gratis 0, Keluarga 249000 yearly and 29000 monthly, Warisan 1490000, Paguyuban 2500000/3500000/5000000).
- The phone section is ≤ 1,400 px with both `<details>` closed.
- There is no client fetch of `/api/billing/catalog/` on page load (network log).

---

### 3.10 FAQ [PARTLY VOID → DECISIONS §11.16: Q1, Q4 role words]

**Purpose.**
- The objections in the family's own words.
- It feeds the FAQPage JSON-LD (no rich result expected; harmless).

**Layout.**
- Desktop: 2 columns 4fr/8fr. Left: sticky eyebrow + H2 + a contact line. Right: 8 `<details>`, first one open.
- Phone: one column. Each summary row is ≥ 56 px, the question 17 px/600, and a plus icon at the right that rotates to ×.

```
  Tanya jawab                     ┌────────────────────────────────────────────┐
  Pertanyaan yang sering          │ Benar-benar gratis?                      × │
  diajukan.                       │ answer …                                   │
                                  ├────────────────────────────────────────────┤
  Belum terjawab? Hubungi kami →  │ Apa yang bisa dilakukan kerabat di paket… +│
  [Owner: contact]                │ …                                          │
                                  └────────────────────────────────────────────┘
```

**Copy (ID / EN).** The same strings feed `JsonLd.tsx`.

1. **"Benar-benar gratis?"** "Ya. Pohon hingga {people} orang dalam {gens} generasi gratis selamanya, dengan penonton tanpa batas. Pilih paket Keluarga bila pohon melebihi itu, bila kerabat ingin ikut menambah cabang, atau untuk galeri foto."
   EN: **"Is it really free?"** "Yes. A tree of up to {people} people across {gens} generations is free forever, with unlimited viewers. Choose Keluarga when the tree grows beyond that, when relatives want to add branches too, or for a photo gallery."
2. **"Apa yang bisa dilakukan kerabat di paket Gratis?"** "Melihat pohon, menandai profilnya sendiri dengan \"Ini saya\" lalu memperbaruinya, menyarankan koreksi, dan menulis kenangan tentang kerabat yang telah wafat. Menambah orang dan cabang baru dilakukan pemilik; di paket Keluarga, kerabat juga bisa menambah sebagai editor, dengan persetujuan Anda."
   EN: **"What can relatives do on Gratis?"** "View the tree, mark their own profile \"This is me\" and update it, suggest corrections, and write memories of relatives who have died. Adding new people and branches is done by the owner; on Keluarga, relatives can add them too as editors, with your approval."
3. **"Bisakah orang tua kami memakainya?"** "Bisa. Tidak perlu memasang aplikasi: tautan dari WhatsApp langsung terbuka di ponsel, dan melihat pohon tidak perlu akun. Anda yang menyiapkan pohonnya; mereka cukup melihat, lalu menandai dirinya bila mau."
   EN: **"Can our parents use it?"** "Yes. There's no app to install: the WhatsApp link opens straight on the phone, and viewing needs no account. You set the tree up; they just look, and mark themselves if they like."
4. **"Apakah tanggal lahir ibu saya akan terlihat orang lain?"** "Tidak. Untuk kerabat yang masih hidup, tanggal dan tempat lahir, tempat tinggal, foto, catatan dan kontak disembunyikan dari penonton dan tautan publik, langsung di server. Nama tetap terlihat supaya keluarga saling mengenali. Tautan publik bisa Anda matikan kapan saja."
   EN: **"Will other people see my mother's birthday?"** "No. For living relatives, birth date and place, home town, photos, notes and contact details are hidden from viewers and public links, on our server. Names stay visible so relatives recognise each other. You can switch public links off at any time."
5. **"Siapa yang membayar, dan apa itu patungan?"** "Hanya pemilik pohon, satu pembayaran untuk seluruh keluarga. Dengan patungan, pemilik membagikan tautan dan kerabat ikut membayar mulai {minContribution} sampai paket terbayar."
   EN: **"Who pays, and what is patungan?"** "Only the tree's owner, one payment for the whole family. With patungan the owner shares a link and relatives chip in from {minContribution} until the plan is paid."
6. **"Apa yang terjadi kalau berhenti membayar?"** "Tidak ada yang dihapus. Pohon, foto dan cerita tetap ada dan tetap bisa disunting. Anda hanya tidak bisa menambah melebihi batas paket Gratis sampai paket diperpanjang."
   EN: **"What happens if we stop paying?"** "Nothing is deleted. Your tree, photos and stories stay, and you can still edit them. You just can't grow past the Gratis limits until you renew."
   - Verified: CLAUDE.md billing rules ("a tree already over a limit after a lapse can still be edited, just not grown").
   - Editors over the limit act as viewers. The answer doesn't promise editors keep editing.
7. **"Kami sudah punya pohon di aplikasi lain. Bisa dipindahkan?"** "Bisa, lewat file GEDCOM: orang beserta hubungannya ikut pindah. Pohon lebih dari {people} orang atau {gens} generasi perlu paket Keluarga. Ekspor kembali ke GEDCOM bisa kapan saja, di paket apa pun."
   EN: **"We already have a tree in another app. Can we bring it?"** "Yes, with a GEDCOM file: people and their relationships come across. Trees over {people} people or {gens} generations need Keluarga. You can export back to GEDCOM at any time, on any plan."
8. **"Bagaimana cara membayar?" [Owner]**
   - If Midtrans is live in production (`MIDTRANS_SERVER_KEY` set): "QRIS (bisa dibayar dengan GoPay, OVO, DANA atau m-banking), transfer bank, atau kartu, langsung di web."
   - If the manual provider is live: "Transfer bank atau QRIS. Setelah pembayaran kami konfirmasi, paket langsung aktif."
   - EN equivalents.
   - The owner states which one before this item ships. Until then, item 8 is omitted (the FAQ has 7 items).

Head copy:
- ID: eyebrow "Tanya jawab", H2 "Pertanyaan yang sering diajukan." (kept), contact line "Belum terjawab? Hubungi kami" → `/kontak` (shown only when the contact page exists).
- EN: "FAQ", "Questions families ask.", "Still unsure? Contact us".

**Motion (one moment):** opening an item.
- The answer fades in (opacity 0 → 1, `--dur-state`). Its height snaps (never animate height).
- The plus icon rotates 45° (`rotate`, `--dur-state`, `--ease-calm`).
- Native `<details>`, so it works without JS.

**Acceptance:**
- 7–8 items.
- Every number in an answer comes from catalog placeholders.
- `JsonLd.tsx` builds its FAQPage from these exact strings (no second copy).
- Phone height ≤ 640 with only the first item open.

---

### 3.11 Final CTA (deep band) [PARTLY VOID → DECISIONS §11.20: italic brass clause]

**Purpose:** the emotional close and one last filled action.

**Desktop and phone** (centred; `--brand-deep`; no glow, no gradient):
```
             Mulai minggu ini
     Tuliskan sekarang, selagi mereka
       yang mengingat masih ada.          ← second clause italic, --brass on deep (≥ 4.5:1)
   Tiga generasi pertama hanya butuh sepuluh menit.
        ( Buat pohon keluarga, gratis  → )   ← light filled variant (--on-deep fill, --brand-deep text)
        Punya kode undangan? Gabung di sini
```

**Copy:**
- ID:
  - eyebrow "Mulai minggu ini"
  - H2 "Tuliskan sekarang, *selagi mereka yang mengingat masih ada.*" (verbatim, kept)
  - sub "Tiga generasi pertama hanya butuh sepuluh menit." (kept)
  - CTA "Buat pohon keluarga, gratis"
  - link "Punya kode undangan? Gabung di sini"
- EN:
  - "Start this week"
  - "Write it down *while the people who remember are still here.*"
  - "Your first three generations take ten minutes."
  - "Start your family tree, free"
  - "Have an invite code? Join here"

**Motion:** none (deliberate). The phone dock hides while this band is in view.

**Acceptance:**
- Text contrast ≥ 4.5:1 on `--brand-deep`; the CTA's border/fill ≥ 3:1 against the band.
- No `radial-gradient` in the section's CSS.
- Phone height ≤ 380.

---

### 3.12 Footer [PARTLY VOID → DECISIONS §11.23: route names, link gating]

**Purpose.**
- The trust layer: legal pages, contact, identity.
- Language, and the domain that ties "Jejak Silsilah" to jejaksilsilah.id.

**Desktop 1440** (`--brand-deep` darker step or `--surface-sunk`; DECISIONS.md picks; 4 columns + an about column):
```
 [mark] Jejak Silsilah            Produk            Bantuan               Legal                    Bahasa
 Aplikasi silsilah keluarga       Cara kerja        Tanya jawab           Kebijakan privasi        Indonesia
 online, dibuat di Indonesia.     Harga             Punya kode undangan?  Syarat & ketentuan       English
 jejaksilsilah.id                 Cetak poster &    Masuk                 Kebijakan pengembalian
                                  buku              Buat akun               dana
                                  Paguyuban         Kontak
                                  Blog
 ───────────────────────────────────────────────────────────────────────────────────────────────
 © 2026 Jejak Silsilah · Setiap keluarga punya cerita.                          [◐ Tema gelap]
```

**Phone 390:**
- The about block.
- Then 2 columns: Produk | Bantuan, then Legal | Bahasa.
- Each link row is ≥ 44 px tall (today 19 px).

**Copy:**

| | ID | EN |
|---|---|---|
| about | "Aplikasi silsilah keluarga online, dibuat di Indonesia." + "jejaksilsilah.id" | "An online family tree for Indonesian families, made in Indonesia." + "jejaksilsilah.id" |
| Produk | "Cara kerja" `#how`, "Harga" `#pricing`, "Cetak poster & buku" `#print`, "Paguyuban" `#pricing`, "Blog" `/blog` | "How it works", "Pricing", "Posters & family books", "Paguyuban", "Blog (Indonesian)" |
| Bantuan | "Tanya jawab" `#faq`, "Punya kode undangan?" `/join`, "Masuk" `/login`, "Buat akun" `/login?mode=register`, "Kontak" `/kontak` | "FAQ", "Have an invite code?", "Log in", "Create an account", "Contact" `/en/contact` |
| Legal | "Kebijakan privasi" `/privasi`, "Syarat & ketentuan" `/syarat`, "Kebijakan pengembalian dana" `/pengembalian-dana` | "Privacy policy" `/en/privacy`, "Terms" `/en/terms`, "Refund policy" `/en/refunds` |
| Bahasa | "Indonesia", "English" | same |
| bottom | "© {year} Jejak Silsilah · Setiap keluarga punya cerita." | "© {year} Jejak Silsilah · Every family has a story." |

**New pages** (routes in the marketing groups; indexable; text **[Owner]**):
- `/privasi` + `/en/privacy`
- `/syarat` + `/en/terms`
- `/pengembalian-dana` + `/en/refunds`
- `/kontak` + `/en/contact`

How they work:
- Each reads its body from `frontend/content/legal/<slug>.<lang>.md`, rendered by a small safe Markdown renderer (reuse the blog's escaping approach; no raw HTML).
- A footer link renders **only if its file exists** (`lib/legal.ts` exports the list of present pages at build time).
- Never generate placeholder legal text.
- `/kontak` shows only what the owner supplies (email and/or a WhatsApp number, operating hours).
- These are needed for UU PDP (Law 27/2022) and by payment providers (audit §15.6).

**Motion:** none.

**Acceptance:**
- No legal link points to a missing page.
- The domain "jejaksilsilah.id" appears in the footer.
- Links are ≥ 44 px tall.
- The new routes appear in `app/sitemap.ts` only when they exist.

---

### 3.13 Phone dock (≤ 768 px only) [PARTLY VOID → DECISIONS §11.8: shows below 760]

**Purpose:** keep one start action within thumb reach after the hero, without competing with other filled buttons.

```
┌──────────────────────────────────────┐
│ Gratis hingga 50 orang  (■ Mulai gratis)│  64px + env(safe-area-inset-bottom), --surface, 1px --border top
└──────────────────────────────────────┘
```

- **Copy:** ID "Gratis hingga {people} orang" + "Mulai gratis"; EN "Free up to {people} people" + "Start free".
- **Shown** when the hero CTA has scrolled out of view.
- **Hidden** while `#pricing`, the final band or the footer intersects the viewport, and while the menu sheet is open.
- One IntersectionObserver island, ≤ 1.5 KB gz.
- Signed-in visitors get "Pohon saya" (outlined) instead.
- **Motion:** in = `translate: 0 100%` → `0`, `--dur-state`, `--ease-enter`; out = `--dur-exit` × 0.8 (≈160 ms), `--ease-exit`. Reduced motion: instant.
- The page gets `padding-bottom: calc(64px + env(safe-area-inset-bottom))` at ≤ 768 px, so the dock never covers the footer's last row.
- **Acceptance:**
  - Never more than one filled button visible at 390×844 at any scroll position. A script scrolls in 200 px steps and counts visible `.btn-filled`.
  - The dock never covers a focused element (`scroll-padding-bottom` equals the dock height).

---
## 4. Hero animation (the one choreographed moment) [VOID → DECISIONS §7.4, §7.5, §11.14]

**Principle.**
- The tree grows the way a family is told: founders first, then each generation hangs from its parents. Then the "jejak" (trail) walks from Citra to Dewi, and the answer, which is on screen from the first frame, is lit.
- It reuses the app's own reveal language (rows rising, lines drawing: `globals.css` `genIn`/`linkDraw`), so the landing moves like the product.

**Fixed rules.**
- Animated properties: only `opacity`, `translate` (transform), `stroke-dashoffset` and colour (`border-color`/`stroke`/`outline-color`) for the two highlight states.
- Total ≤ 1,600 ms.
- **Never animated:** the H1, eyebrow, subline, CTAs, trust line and the answer row text. They are opaque and in place in the first frame. The H1 is the LCP element.
- Base styles are the final state. The animation exists only while the card carries `data-play`.

### 4.1 Timeline [VOID → DECISIONS §7.4, §11.14]

Times are ms from the moment `data-play` is set (the first frame). Elements are named by fixture; "rise" = `opacity 0→1` + `translate: 0 8px → 0 0`; "draw" = `stroke-dashoffset 1→0` on a path with `pathLength="1"` and `stroke-dasharray: 1` (set only inside the play rule).

| Start | Dur | Element | Property | Easing |
|---|---|---|---|---|
| 0 | 240 | Gen I node "Rahman" | rise | `--ease-enter` |
| 40 | 240 | Gen I node "Siti" | rise | `--ease-enter` |
| 120 | 200 | Couple link Rahman–Siti | draw | `--ease-calm` |
| 280 | 240 | Family 1 lines: stem from the couple → bar over Dewi..Ahmad → the 2 drops (one path, drawn in that order) | draw | `--ease-calm` |
| 400 | 240 | Gen II "Dewi" | rise | `--ease-enter` |
| 440 | 240 | Gen II "Ahmad" | rise | `--ease-enter` |
| 480 | 240 | Gen II "Nadia" (in-law) | rise | `--ease-enter` |
| 600 | 160 | Couple link Ahmad–Nadia | draw | `--ease-calm` |
| 680 | 240 | Family 2 lines (stem → bar over Budi..Citra → 2 drops) | draw | `--ease-calm` |
| 800 | 240 | Gen III "Gita" (in-law) | rise | `--ease-enter` |
| 840 | 240 | Gen III "Budi" | rise | `--ease-enter` |
| 880 | 240 | Gen III "Citra" (+ "Anda" sub) | rise | `--ease-enter` |
| 960 | 160 | Couple link Budi–Gita | draw | `--ease-calm` |
| 1000 | 160 | Family 3 line (stem → single drop to Hana) | draw | `--ease-calm` |
| 1080 | 200 | Gen IV "Hana" | rise | `--ease-enter` |
| 1160 | 200 | Citra's ring | `border-color` `--node-border` → `--node-you` | `--ease-calm` |
| 1160 | 320 | Trail path Citra → Ahmad → founders' bar → Dewi (`--line-trail`, 3 px, on top) | draw | `--ease-calm` |
| 1400 | 200 | Dewi's selected outline | `outline-color` transparent → `--focus-ring` | `--ease-calm` |
| **1600** | | **end**: the island removes `data-play` at 1,700 ms (a timer, not `animationend`) | | |

Stagger inside a row is 40 ms (max 4, matching the sibling standard). Sequence 1,600 ms ≤ cap 1,600 ms.

### 4.2 Arming: once per session, in view only, never a flash [VOID → DECISIONS §7.5, §11.28]

- Right after the card's HTML (inside the server-rendered markup, before any client JS), an inline script of ≤ 600 bytes runs. It gets a CSP nonce if a CSP is ever added; today the root layout already uses an inline theme script.

```js
(function(){try{
  var c=document.getElementById('hero-tree'); if(!c)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var t, play=function(){c.removeAttribute('data-play');void c.offsetWidth;
    c.setAttribute('data-play','');clearTimeout(t);
    t=setTimeout(function(){c.removeAttribute('data-play')},1700);};
  var b=document.getElementById('hero-replay'); if(b){b.hidden=false;b.onclick=play;}
  if(sessionStorage.getItem('js-hero-v1'))return;
  var r=c.getBoundingClientRect(); if(r.top>innerHeight||r.bottom<0)return;
  sessionStorage.setItem('js-hero-v1','1'); play();
}catch(e){}})();
```
(≈ 520 bytes minified; budget ≤ 600 bytes.)

- Because the attribute is set before the first paint, delayed elements start hidden (`animation-fill-mode: backwards`). Nothing flashes from final to start.
- Not armed (and therefore final at first paint) for: reduced motion, no JS, a second view in the same tab session, a page restored scrolled down (card not in view), and any error.
- "Putar ulang" (`#hero-replay`):
  - Rendered `hidden` in the HTML. The script above unhides it whenever motion is allowed, including on later views in the session, and wires its click to `play()`, so it works before hydration.
  - On click: remove `data-play`, read `c.offsetWidth` (reflow), set `data-play`, restart the 1,700 ms timer.
  - Under `prefers-reduced-motion: reduce` it stays hidden.
  - It is a real `<button>` 44 px tall, label "Putar ulang" / "Replay" with a rotate-ccw icon.
- **Interruptible.** Any pointer or key interaction with the canvas during play removes `data-play` at once (final state), then applies the pick.
- **CSS shape** (names are placeholders):
```css
#hero-tree[data-play] .ht-node { animation: ht-rise 240ms var(--ease-enter) var(--at) backwards; }
#hero-tree[data-play] .ht-line { stroke-dasharray: 1; animation: ht-draw var(--d,240ms) var(--ease-calm) var(--at) backwards; }
@keyframes ht-rise { from { opacity: 0; translate: 0 8px; } }
@keyframes ht-draw { from { stroke-dashoffset: 1; } }
```
  - `--at` / `--d` are set per element as inline style from the build-time fixture (values from §4.1).
  - The global reduced-motion block (sibling standard) also zeroes them, as a second guard.

### 4.3 Final state (no JS, crawlers, reduced motion, after play) [VOID → DECISIONS §11.14]

The full 9-person tree, all lines drawn, Citra ringed with "Anda", the trail from Citra to Dewi drawn, Dewi outlined, and the answer row "Dewi adalah bibi Citra. / Biasa dipanggil: Tante / Bibi". This is exactly the server HTML.

### 4.4 Acceptance [VOID → DECISIONS §11.14]

- Playwright frames at 0, 300, 900 and 1,700 ms after load (motion allowed, fresh session):
  - at 0 ms the H1, sub and CTA pixels equal the 1,700 ms frame
  - at 300 ms only gen I and its lines are visible
  - at 1,700 ms the frame equals the no-JS screenshot (pixel diff < 0.5%)
- A second load in the same session equals the no-JS screenshot at 0 ms.
- `emulateMedia({reducedMotion:'reduce'})` gives the final state at 0 ms, and "Putar ulang" is hidden.
- LCP element = H1. LCP time is unchanged within ±50 ms when the script is removed.
- A CSS grep: hero CSS animates no property other than opacity, translate, stroke-dashoffset, border-color and outline-color.

---

## 5. Fixes (truthfulness, hand-off, labels, navigation, performance)

Each fix lists files, what changes and how it's checked.

### F1. Sign-up opens in Indonesian from `/` (and in English from `/en`)

- **Files:**
  - `frontend/components/landing/AuthLinks.tsx`
  - new `frontend/lib/locale.ts`
  - the marketing root layouts (F6)
  - dependency on the pages lead: `frontend/lib/i18n.tsx:1291-1302`, `frontend/app/login/page.tsx`
- **Change:**
  1. Every auth link on the landing carries the language: `/login?lang=id`, `/login?mode=register&lang=id`, `/join?lang=id` (EN page: `lang=en`).
  2. The marketing layout's head script seeds `localStorage.silsilah_locale` to the page language **only if unset**: `try{if(!localStorage.getItem('silsilah_locale'))localStorage.setItem('silsilah_locale','id')}catch(e){}`.
  3. **[Pages lead]** `I18nProvider` resolves the initial locale in this order: `?lang=` (then persists it) → localStorage → `navigator.language` starting with "id" → "id". It sets `document.documentElement.lang` on every change.
- **Check:** from a fresh profile at `/`, click the hero CTA. The register page, including the Google button text, is Indonesian, and `document.documentElement.lang === "id"`. The same from `/en` gives English.

### F2. Truthful copy (all in `frontend/lib/landing-copy.ts`)

| Key (today) | Today | Change to |
|---|---|---|
| `hero.sub` | "…setiap orang mengisi cabang yang paling mereka kenal…" | §3.2 sub |
| `hero.trust[0]` | "Gratis untuk 4 generasi" | "Gratis hingga {people} orang · {gens} generasi · tanpa kartu" |
| `features.invite` (ID) | "…sebagai penonton atau editor dan mengisi cabangnya sendiri…" | removed (section §3.5 replaces the bento) |
| `how` step 2 | "…pilih siapa yang boleh mengedit…" | §3.4 step 2 |
| `how` step 3 | "Setiap kerabat menambahkan yang mereka tahu…" | §3.4 step 3 (names Keluarga) |
| `problem.resolve` | "…dilengkapi seluruh keluarga." | removed (§3.8 pairs each loss with a feature) |
| `kin.sub` | "Pilih dua orang…" | §3.7 lede (true: the calculator and KinshipCard pick any two) |
| `kin` examples | "tante", "kakak ipar", "adik tiri", "sepupu dua kali" | computed table §3.7; `KIN_TERMS_V2=false` hides the planned row group |
| `demo.*` (KinDemo) | "ibu tiri", "kakak ipar", "adik tiri", "Demo langsung" | removed with KinDemo; hero answers are computed (§3.2) and labelled "Contoh" |
| `pricing.save` | "gratis 2 bulan" | "hemat {yearSavingPct}%" |
| `pricing.popular` | "Pilihan banyak keluarga" | "Pilihan kami" |
| `pricing.paguyuban` sub | "Hingga 2.000+ orang" | three tiers (§3.9) |
| `pricing.paguyuban` "Diskon buku 15–20%" | | "Diskon cetak {disc500}% ({discPlus}% untuk Tanpa batas)" |
| `pricing.pag` callout | "…beberapa admin…" | removed |
| `pricing.always` | "mengundang kerabat…" | "mengundang kerabat sebagai penonton…" (§3.9) |
| `faq` patungan | "seikhlasnya" | "mulai {minContribution}" |
| `faq` "sekali untuk seluruh keluarga" | | "satu pembayaran untuk seluruh keluarga" |
| `faq` free | "…menelusuri sampai buyut…" | §3.10 Q1 |
| `features.tree` "500+ orang…tetap mudah dijelajahi" | | removed. The editor loads 100 people today (capture-public §0.15); the claim returns only when the tree lead's lazy loading ships **[Rencana]** |
| register voice | "kamu/-mu" ×35, "Anda" ×1 | "Anda" or pronoun-free (§0.5) |

- Strings hard-coded in components move into the copy file: "Rp 0" (`Pricing.tsx:38`), "Nadia Putri" and "N" (`Landing.tsx:187-198`), "19.42"/"19.47", "Bahasa Indonesia"/"English", "© {year} Silsilah", the ThemeToggle and LangSwitch labels.
- **Check:** a grep script fails if `landing-copy.ts` contains any of these: "gratis 2 bulan", "banyak keluarga", "seikhlasnya", "beberapa admin", "2.000+", "kakak ipar", "adik tiri", "ibu tiri", "sepupu dua kali", "Demo langsung", "mengisi cabangnya sendiri", "Rp " followed by a digit. The "Rp" + digit check enforces catalog placeholders.

### F3. Replace KinDemo with the real-tree hero

- **Delete:** `frontend/components/landing/KinDemo.tsx` (and its CSS in `landing.css:57-84`).
- **New:**
  - `frontend/lib/landing-fixture.ts`: the 9-person hero fixture and the 5 structure fixtures as `Person`/`Relationship` objects, plus `buildHero(locale)`. It returns node positions (from `computeTreeLayout`), line paths, `--at` delays, and for every node the precomputed answer strings (from `kinStruct` + `kinSentence` + `regionalTerm`).
  - `frontend/lib/kin-words.ts`: the `rel.*` and `kin.calledAs` strings for ID and EN, moved out of `lib/i18n.tsx` and imported back by it. One source, no dictionary on the landing.
  - `frontend/components/landing/HeroTree.tsx`: server component that renders the card, the SVG, the nodes and the arming script.
  - `frontend/components/landing/HeroTreeIsland.tsx`: client component, ≤ 4 KB gz, handling pick, trail swap, roving tabindex and replay.
  - `frontend/components/landing/StructureVignettes.tsx`: server.
- **Check:** see §3.2 and §4 acceptance.

### F4. Prices from one source, rendered on the server

- **New:** `backend/billing/management/commands/export_catalog.py`. It writes `json.dumps(catalog(), indent=2, sort_keys=True, ensure_ascii=False) + "\n"` to `<repo>/frontend/lib/catalog.json`. `catalog()` already includes `warisan_cap` and `min_contribution` (`plans.py:144-145`). There is no `warisan_left` (it is dynamic, and it is never shown).
- **New test:** `backend/billing/tests.py::CatalogExportTest.test_frontend_catalog_is_current` compares the file with `catalog()`. It is skipped when the file is absent (Docker image tests); CI runs from the checkout, so it runs there.
- **New:** `frontend/lib/prices.ts`:
  - typed accessors (`price("keluarga_year")`, `plan("gratis").max_people`)
  - `formatRupiah(n)` → "Rp 249.000" on both locales (IDR convention: "." thousands)
  - derived values `keluargaPerMonth`, `yearSavingPct` (floor), `disc500`, `discPlus`
- **Change:**
  - `frontend/components/landing/Pricing.tsx` (client, fetches `/api/billing/catalog/` on mount) → `PricingSection.tsx` (server, CSS-only switch).
  - `frontend/lib/site.ts:12-17` `FALLBACK_PRICES` is removed, and `JsonLd.tsx` reads `prices.ts`.
  - Print prices in §3.8 come from the same file.
- **Owner process:** when Warisan's 1,000 are sold, set `available=False` on the product in `plans.py` and re-export. The card then renders "Sudah habis" with no CTA. Never a countdown.
- **Check:** the backend test; no `/api/` request during landing load; the JSON-LD offers equal the catalog.

### F5. Phone navigation

- **Files:** `frontend/components/landing/Landing.tsx` (header markup), `landing.css` (remove the `.lp-links{display:none}` dead end at `:262` and `.lp-mobile-lang`), `AuthLinks.tsx` (drop `hide-sm` on "Masuk"), new `components/landing/MenuSheet.tsx` (server markup using `popover`), `components/landing/Dock.tsx` (client, ≤ 1.5 KB gz).
- **Check:** §3.1 and §3.13 acceptance.

### F6. Static rendering (`/` and `/en` become ○)

- **Cause:** `app/layout.tsx:54` calls `await headers()`, which makes every route dynamic, and the response carries `Cache-Control: private, no-store`.
- **Change** (Next 16 route groups with multiple root layouts; docs `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route-groups.md`):
  - `app/(id)/layout.tsx`:
    - `<html lang="id">`, no `headers()`
    - head scripts: the theme script (today's, `layout.tsx:58-63`) + the locale seed (F1)
    - imports only tokens/base CSS + `landing.css` (not the app's `globals.css`; depends on the design-system lead's CSS split)
    - no `<Providers>`
    - Holds `page.tsx` (moved from `app/page.tsx`), `opengraph-image.tsx`, `twitter-image.tsx`, `blog/**` (moved; its revalidate settings unchanged), and the ID legal pages.
  - `app/(en)/layout.tsx`: the same with `lang="en"`. Holds `en/page.tsx`, `en/opengraph-image.tsx`, `en/twitter-image.tsx`, and the EN legal pages.
  - `app/(app)/layout.tsx`: today's root layout, unchanged in behaviour, for `trees`, `share`, `join`, `login`, `pay`, `checkout`, `staf` and `error.tsx`.
  - `app/global-error.tsx`, `app/robots.ts` and `app/sitemap.ts` stay at the root. Add `app/global-not-found.tsx` and `experimental: { globalNotFound: true }` in `next.config.js`. Multiple root layouts need it (docs `03-file-conventions/not-found.md:49-76`).
  - Crossing from the landing to `/login` becomes a full page load. Accepted (docs `route-groups.md:30`).
- **Check:**
  - `next build` lists `○ /` and `○ /en`.
  - `curl -sI` on `next start` shows no `no-store`.
  - The HTML contains every visible string of the page.
  - The 404 page renders for `/does-not-exist`.

### F7. JS budget: no app runtime on the landing

- **Change:**
  - The marketing layouts don't mount `Providers` (`I18nProvider` with 33 KB gz of dictionaries, `FeedbackProvider`, `UpgradeSheet`, `Modal`).
  - `LangSwitch.tsx` drops `useI18n` and writes `localStorage` through `lib/locale.ts`.
  - `ThemeToggle.tsx` gets localized labels passed as props.
  - No landing island imports `lib/api.ts` or `lucide-react` (icons in server components render as inline SVG with no client JS).
  - The 8 separate `useAuthed` effects become one `AuthState` island that toggles a `data-authed` attribute on `<html>`. CSS shows the matching link, and both links share one box.
- **Budget:**
  - total JS on `/` ≤ **175 KB gz** (today 222.2)
  - landing-owned islands ≤ **10 KB gz** in total: HeroTreeIsland 4, Dock 1.5, reveal observer 1.5, AuthState 1.5, ThemeToggle 1.5
  - zero bytes from `lib/i18n*.ts`
- **Check:** a script sums the gzip -9 sizes of the `<script src>` files in the built HTML and fails over budget. The audit's method is in `docs/redesign/audit/landing.md` §9.

### F8. Fonts [PARTLY VOID → DECISIONS §4.1: "display italic" line]

- The faces come from DECISIONS.md, replacing Fraunces and Inter.
- **Budget:**
  - preload ≤ 3 files and ≤ **120 KB** together (Latin subset woff2): display roman, display italic only if the H1 emphasis stays italic, and the UI text face
  - all font bytes on the landing ≤ **180 KB** (today 188 KB preloaded alone)
  - weights: the display face at one weight (+ its italic); the UI face at 400 and 600 (a variable file is fine if it is ≤ 50 KB Latin)
- `next/font` with `display: "swap"` and `adjustFontFallback` (metric-matched fallback, so the swap causes no layout shift).
- **Check:** the network panel on `/` at 390 px; CLS < 0.05.

### F9. Motion clean-up

- **Remove:**
  - `.lp-pulse` (`landing.css:61-62`, infinite loop)
  - `.lp-hero::before` radial blob
  - the final band's radial glow
  - the header `backdrop-filter`
- **The pressed-node jump** (`globals.css:258-259` `button:active{transform:scale(.98)}` beats `.lp-node`): new nodes use the individual `translate` property for position and `scale` for press, so the two never collide.
- **Add** the motion tokens (DECISIONS.md) and the global reduced-motion block from the sibling standard (audit `playbook.md` §2.1).
- **Check:** grep for `infinite` in landing CSS returns nothing; grep for `radial-gradient|backdrop-filter` in landing CSS returns nothing.

### F10. Anchors and in-page links

- Anchor ids as in §2.1, with `scroll-margin-top: 80px`.
- "Coba di contoh pohon" targets `#top` (the hero card is in the hero). Today `#demo` lands 700 px above the demo on phones.
- `html { scroll-behavior: smooth }` only under `prefers-reduced-motion: no-preference`.

### F11. Labels and accessibility

- Localized `aria-label`s: theme toggle, language switch ("Bahasa" / "Language"), the menu, the replay button.
- A skip link.
- The pricing switch and the kinship style switch are native radio groups (arrow keys built in), replacing today's two-tabbable radiogroup.
- The hero canvas has one tab stop (roving tabindex).
- Every text and UI contrast pair is checked with `docs/redesign/reference/palette/palette.py` in light and dark.

### F12. Truth labels on examples

- Every family/UI block gets the "Contoh" tag (§2.2).
- "Demo langsung" is gone.
- No fictional usage numbers remain: "214 orang · 5 generasi" and "500+" are both removed.
- `voices.items` stays `[]`, and the section stays hidden until the owner supplies real quotes (CLAUDE.md).

---
## 6. SEO and the share card

Keep everything audit §8 lists as "must preserve":
- canonical, reciprocal hreflang (`id-ID` → `/`, `en` → `/en`, `x-default` → `/`)
- `og:locale` with its alternate
- Twitter `summary_large_image`
- `robots.ts` and `sitemap.ts`
- JSON-LD escaping `<`
- the `isFont` guard and empty-font fallback in `lib/og-image.tsx`
- noindex on private routes

### 6.1 Titles and descriptions (`lib/landing-copy.ts` → `lib/seo.ts`)

| | ID (`/`) | EN (`/en`) |
|---|---|---|
| `<title>` (absolute) | "Aplikasi Silsilah Keluarga Online, Gratis · Jejak Silsilah" (58 ch) | "Online Family Tree App, Free · Jejak Silsilah" (45 ch) |
| meta description | "Catat silsilah keluarga besar, bagikan lewat WhatsApp. Pernikahan kedua dan anak angkat tercatat rapi, data kerabat yang hidup tetap privat. Gratis hingga 50 orang." (164 ch) | "Build your family tree with relatives and share it on WhatsApp. Remarriages and adoptions drawn correctly, living relatives kept private. Free up to 50 people." (159 ch) |
| `og:title` | "Pohon keluarga yang dibangun bersama." | "The family tree your relatives build together." |
| `og:description` | as the meta description | as the meta description |
| `og:site_name` (new) | "Jejak Silsilah" | "Jejak Silsilah" |
| OG `alt` | "Jejak Silsilah · Pohon keluarga yang dibangun bersama. · jejaksilsilah.id" | "Jejak Silsilah · The family tree your relatives build together. · jejaksilsilah.id" |

- The "50" in descriptions is filled from `prices.ts` at build.
- The root fallback metadata (`app/layout.tsx:22-29`, English "Your family's story, beautifully mapped") moves to the `(app)` layout. **[Pages lead]** It gets an Indonesian default.

**JSON-LD** (`components/landing/JsonLd.tsx`):
- Organization `name` "Jejak Silsilah", `url` `https://jejaksilsilah.id`, `logo` `/icon-512.png`.
- WebSite unchanged.
- SoftwareApplication offers from `prices.ts`: Gratis 0, Keluarga 249000 (yearly; `priceSpecification` with its own `price` and `priceCurrency` "IDR", `unitCode` "ANN") and 29000 (monthly, `unitCode` "MON"), Warisan 1490000, Paguyuban 2500000 / 3500000 / 5000000 (ANN).
- FAQPage from §3.10.
- Never `aggregateRating`.

**Sitemap:**
- Add the legal pages only when they exist.
- Add `lastModified` = build time for `/` and `/en`.

### 6.2 OG / Twitter image (`lib/og-image.tsx`; files `app/(id)/opengraph-image.tsx`, `twitter-image.tsx`, `app/(en)/en/…`) [PARTLY VOID → DECISIONS §11.20, §11.21: brass ring and kicker, digits]

**Concept:** the brand, the promise and a small *real* tree, all inside the centre square, so WhatsApp's square thumbnail and the 1.91:1 large preview both work.

```
1200 × 630, flat --brand-deep (no gradient, no glow)
x: 0 ─────────── 285 ┌──────────── safe square 630×630 ────────────┐ 915 ──────────── 1200
                     │ y 60   [mark] Jejak Silsilah   (wordmark 40px, --on-deep)          │
                     │ y 140                [ ]═[ ]                                        │
                     │                    ┌───┴───┐        mini tree: 7 nodes, gens I–III,│
                     │                  [ ]    [ ]═[ ]      real geometry from the hero     │
                     │                       ┌──┴──┐       fixture; nodes 56×28 rounded,   │
                     │ y 360               [ ]    [◉]      lines 3px at ≥ 3:1 on deep;    │
                     │                                     one node ringed in --brass      │
                     │ y 400  Pohon keluarga yang                                          │
                     │        dibangun bersama.    (display 56px, 2 lines, centred)        │
                     │ y 560  jejaksilsilah.id     (24px, --on-deep-muted ≥ 4.5:1)        │
                     └────────────────────────────────────────────────────────────────────┘
outside the square: background only (nothing is lost when cropped)
```

- Key content stays inside x 315–885, y 40–590 (a 30 px inner margin of the square).
- Fonts: the display face's TTF fetched as today (3 s timeout, `isFont` sniff, empty-list fallback to the default font). If the fetch fails the layout still holds, because nothing depends on glyph metrics beyond centring.
- EN: title "The family tree your relatives build together." (3 lines allowed at 52 px).
- The mini tree is drawn from `lib/landing-fixture.ts` (gens I–III of the hero: Rahman, Siti, Dewi, Ahmad, Nadia, Budi, Citra) with no names (too small to read at thumbnail size). The ringed node is Citra.
- `og:image:width` 1200, `og:image:height` 630, `og:image:type` image/png. Keep the hashed URL.
- **[Pages lead]** The share-link card (`/share/<token>`) and the invite card (`/join/<code>`) reuse this template with the family name in place of the promise (capture-public §0.7). Not built here; same layout and safe area.

### 6.3 Acceptance

- Render both images at build. A centre-crop to 630×630 still shows the wordmark, the whole tree, the full title and the domain.
- Text contrast ≥ 4.5:1 and tree lines ≥ 3:1 on the background.
- The image has no gradient (pixel check: background colour constant outside the content).
- The landing HTML has exactly one `<title>`, one canonical, three `hreflang` links and one JSON-LD script.

---

## 7. Targets and how to measure them

| Target | Today | Goal | Method |
|---|---|---|---|
| Phone page height (390 wide) | 12,537 px | **≤ 8,300 px** | `document.documentElement.scrollHeight` at 390×844, fonts loaded, all `<details>` in default state |
| Desktop page height (1440) | 7,321 px | **≤ 6,300 px** | same at 1440×900 |
| Primary CTA in first screen | phone y=505–553 (yes); proof at y=769 (no) | CTA bottom ≤ 400 at 390×844; ≤ 560 at 1440×900; fully visible at 360×740 | bounding boxes |
| Proof in first screen | no (phone) | the 4-row hero canvas ends ≤ 844 at 390×844; the whole card ≤ 900 at 1440×900 | bounding boxes |
| LCP on a mid-range phone | not measured (landing; dynamic render) | **< 2.5 s** (median of 5 cold loads) | `next start` production build; Playwright Chromium headless shell with CDP throttling: CPU 4×, 1.6 Mbps down / 750 Kbps up, 150 ms RTT (the capture audit's profile); `PerformanceObserver('largest-contentful-paint')` |
| LCP element | — | the H1 | the LCP entry's `element` |
| CLS | NavAuth swap shifts | **< 0.05** (signed in and out) | `layout-shift` entries, a stored token for signed in |
| TBT | — | < 200 ms on the same profile | long tasks after FCP |
| JS (gzip -9) | 222.2 KB | **≤ 175 KB** total; landing islands ≤ 10 KB; 0 KB of i18n dictionaries | sum of `<script src>` in the built HTML |
| CSS (gzip -9) | 20.6 + 4.8 KB | **≤ 20 KB** total; the app's `globals.css` not loaded | link tags in the HTML |
| Fonts | 188 KB preloaded | **≤ 120 KB** preloaded (≤ 3 files); ≤ 180 KB total | network panel |
| HTML (gzip) | 18.7 KB | ≤ 30 KB (more content in server HTML is fine) | `curl --compressed` |
| Rendering | ƒ dynamic, `no-store` | ○ static | `next build` route table + `curl -I` |
| API calls on load | 1 (`/api/billing/catalog/`) | 0 | network log |
| Filled buttons visible at once | 2 (nav + hero) | exactly 1 at every scroll position (phone and desktop) | scroll script (§3.13) |
| Smallest text | 9.5 px | 14 px (UI), 16 px (body) | computed styles of all text nodes |
| Smallest touch target | 28×41 (demo nodes) | 44×44 (48 preferred) | bounding boxes of interactive elements |
| Contrast | lines 1.89:1; dark initials 2.4:1 | text ≥ 4.5:1; lines, borders, controls ≥ 3:1, both themes | `docs/redesign/reference/palette/palette.py` |
| Loops | 1 (`lp-pulse`) | 0 | CSS grep + a 3-frame diff at 2, 4, 6 s after load |

---

## 8. Dependencies and owner inputs [PARTLY VOID → DECISIONS §8.1, §11.26: size options, "500+" claim]

**On other round-2 leads** (the landing degrades gracefully if they slip; the fallbacks are stated in each section):

| Needed | From | Landing fallback |
|---|---|---|
| Token values, fonts, brand name, wordmark/mark | design synthesis (`docs/redesign/DECISIONS.md`) | placeholders in this file |
| `computeTreeLayout` size options | tree lead | linear scaling of the default layout (§3.2) |
| Ended-marriage mark; adopted dash that survives `pathLength`; in-laws outside sibling bars | tree lead | vignette 1 without the end mark; the landing's own SVG uses real-length dashes |
| Kinship kinds ipar, mertua/menantu, tiri, seayah/seibu, kakak/adik (model.md D1–D3, B7) | kinship/model lead | `KIN_TERMS_V2=false`; Gita's answer gets the "Istri Budi" helper line; vignette 3 uses the fallback caption |
| Locale resolution in `I18nProvider`, `?lang=`, `<html lang>` in the app | pages lead | none; F1 is required before "Tulisannya berbahasa Indonesia" ships |
| `?plan=` intent consumed after the first tree | pages/app lead | the parameter is ignored; plan CTAs still open sign-up |
| CSS split (tokens/base vs app) | design-system lead | the landing temporarily loads `globals.css`; CSS budget waived until the split |
| Lazy loading for 500+ people | tree lead | no "500+" claim on the page |

**[Owner] inputs** (nothing here may be invented):
1. Text for Kebijakan Privasi, Syarat & Ketentuan, Kebijakan Pengembalian Dana (ID and EN), and the contact details for `/kontak` (email, WhatsApp number, hours).
2. Which payment provider is live in production (FAQ Q8 and the pricing payment note).
3. A showcase tree in production: a fictional family (for example "Keluarga Rahman (contoh)") with a share link. Its path goes in `SHOWCASE_SHARE_PATH` (`frontend/lib/site.ts`, from `NEXT_PUBLIC_SHOWCASE_SHARE_PATH`). Without it, the hero secondary action falls back to "Lihat cara kerjanya".
4. Confirm "Tanpa iklan, selamanya" as a lasting commitment, and whether "Dicadangkan setiap hari" may be stated.
5. Brand: "Jejak Silsilah" everywhere (this spec), or "Silsilah" with "jejaksilsilah.id" as the domain only (memory of 2026-12-02 says the brand stays "Silsilah"; the live domain and email say "Jejak Silsilah").
6. Voice: "Anda" (this spec) or keep "kamu" on the landing.
7. Real testimonials, if any, for `voices.items` (otherwise the section stays hidden).

---

## 9. Open questions (for DECISIONS.md / the owner) [PARTLY VOID → DECISIONS §10, §11.27, §11.29: answered]

1. **Brand name on the page.** This spec writes "Jejak Silsilah" (it matches the domain, the email sender and the other leads' drafts). If the owner keeps "Silsilah", replace the wordmark and titles. Keep "jejaksilsilah.id" visible in the footer and the OG card either way.
2. **Voice.** "Anda" across landing and app (recommended: elders read it) vs the current landing "kamu".
3. **Should Gratis relatives be able to propose new people** (owner approves, through the existing proposals)? It is the stronger growth loop (audit §6.1a). If the owner says yes and it ships:
   - row 5 of the "Siapa bisa apa" table becomes "Mengusulkan orang baru · Bisa, menunggu persetujuan Anda · Bisa"
   - FAQ Q2 and step 3 gain that clause
   - the H1 then needs no qualification at all
4. **"Pilihan kami" badge** vs no badge. Recommended: keep "Pilihan kami" (honest, an opinion, not social proof).
5. **Natal in the print eyebrow** ("Untuk Lebaran, Natal dan setiap reuni"). This spec adds it for inclusiveness; the owner may prefer "Untuk hari raya dan setiap reuni".
6. **Warisan scarcity line** "Untuk 1.000 keluarga pertama". It is a true static fact and stays, with no counter, ever. When sold out: `available=False` → "Sudah habis".

---

## 10. File map for the plan writer

**New:**
- `frontend/app/(id)/layout.tsx`, `frontend/app/(en)/layout.tsx`, `frontend/app/(app)/layout.tsx`, `frontend/app/global-not-found.tsx`
- `frontend/lib/landing-fixture.ts`, `frontend/lib/kin-words.ts`, `frontend/lib/prices.ts`, `frontend/lib/catalog.json` (generated), `frontend/lib/locale.ts`, `frontend/lib/legal.ts`
- `frontend/components/landing/HeroTree.tsx`, `HeroTreeIsland.tsx`, `StructureVignettes.tsx`, `HowSteps.tsx`, `FamilySection.tsx`, `PrivacySection.tsx`, `KinshipSection.tsx`, `HeritageSection.tsx`, `PricingSection.tsx`, `MenuSheet.tsx`, `Dock.tsx`, `RevealOnce.tsx` (one shared IntersectionObserver island for the section moments: `data-reveal="structures|how|family|privacy"`, sessionStorage keys `js-<name>`), `AuthState.tsx`
- `frontend/content/legal/*.md` (owner text only)
- `backend/billing/management/commands/export_catalog.py`, plus the test in `backend/billing/tests.py`

**Changed:**
- `frontend/lib/landing-copy.ts` (all copy, both locales, same keys)
- `frontend/components/landing/Landing.tsx` (section order and composition), `landing.css`, `AuthLinks.tsx`, `LangSwitch.tsx`, `JsonLd.tsx`
- `frontend/components/ThemeToggle.tsx` (labels as props)
- `frontend/lib/seo.ts`, `frontend/lib/og-image.tsx`, `frontend/lib/site.ts`, `frontend/lib/i18n.tsx` (imports `kin-words.ts`)
- `frontend/app/sitemap.ts`, `frontend/next.config.js` (`globalNotFound`)

**Moved:**
- `app/page.tsx`, `app/opengraph-image.tsx`, `app/twitter-image.tsx` and `app/blog/**` → `app/(id)/…`
- `app/en/**` → `app/(en)/en/…`
- the app routes → `app/(app)/…`

**Deleted:**
- `frontend/components/landing/KinDemo.tsx`, `frontend/components/landing/Pricing.tsx`
- the demo, bento, chat-mock, pulse and glow CSS in `landing.css`
