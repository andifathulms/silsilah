# Capture and critique: public and marketing surfaces of Silsilah (current state)

Stage: capture-public. Date: 2026-12-13 (WITA). Repo `the repo` at `main` 06f6167, working tree untouched (`git status` before and after: only `?? frontend/AGENTS.md`, which predates this stage). Nothing was written in the repo or in the sibling repos.

`$S` = `(the design session's scratch folder, not in the repo)`. All screenshots: `$(round-1 screenshot, not in the repo)` (157 PNGs) plus viewport-height slices of the long pages in `$(round-1 screenshot, not in the repo)` (43 PNGs). Raw measurements (JSON, one file per page) are in `$S/public-capture/data/`. Capture scripts are in `$S/public-capture/` (section 14).

Every screenshot listed here was opened and looked at. Statements about pixels come from the PNGs. Statements about code cite `file:line` in `frontend/` unless another root is given.

---

## 0. The 15 most important findings (ranked)

1. **WhatsApp visitors get an English share page.** A fresh visitor to `/share/<token>` with an `id-ID` browser sees "FAMILY TREE", "Shared by Dewi · December 2026", "IT BEGINS WITH", "Open the family tree". Then, in the tree: "Family line | Everyone | Ancestors | Descendants", "Living", "Child 1 of 2". The cause is that `I18nProvider` always starts in `"en"` and only reads `localStorage.silsilah_locale` (`lib/i18n.tsx:1293-1297`). It never looks at `navigator.language`. On a phone, the share page hides its EN/ID toggle (`components/share/ShareView.tsx:220`, `hide-sm` = `display:none` at ≤820 px, `app/globals.css:1912`), so a phone visitor cannot switch to Indonesian at all. The same English default hits `/login`, `/join` and `/join/<code>`. Shots: `share-demo-phone-cover-fresh.png`, `share-demo-phone-tree-fresh.png`, `share-uji1-desktop-tree-fresh.png`, `login-desktop.png`, `joincode-phone.png`.
2. **The login error shows raw JSON.** A wrong password shows `{"non_field_errors":["Invalid credentials."]}` in a red box, in English, even in the Indonesian UI (`login-desktop-error-id.png`, `login-phone-error-id.png`). The cause is `lib/api.ts:127-130` (`data.detail || JSON.stringify(data)`), so every DRF validation error on sign-up does the same. A mistyped invite code shows the Indonesian title "Undangan tidak tersedia" over the English server text "No invite with this code. Check the spelling with whoever sent it." (`backend/trees/joining.py:78`, `joincode-desktop-invalid-id.png`).
3. **The share page answers "how are we related" worse than the landing page promises.** Signed in as Citra on the Demo Family link:
   - Rina gives "Rina tidak punya hubungan darah dengan Anda di pohon ini." The landing demo says "ibu tiri".
   - Eka gives "Eka adalah saudara perempuan Anda." The landing says "adik tiri".
   - Gita gives "tidak punya hubungan darah". The landing says "kakak ipar".
   - On Uji 1, Hasan → Yusuf (older maternal half-brother) gives "saudara laki-laki", and Hasan → Siti Aminah (father's other wife) gives "tidak punya hubungan darah".
   The public profile also merges full and half siblings into one "SAUDARA" list (`components/share/PublicProfile.tsx:38`). Shots: `share-demo-*-kin-*.png`, `share-uji1-*-kin-*.png`.
4. **Adopted children lose their dashed line on the share page.** `path.link-parent.adopted` gets `stroke-dasharray: 4 4` (`app/globals.css:2197`). In share mode every path also gets `pathLength={1}` (`components/tree-view/TreeView.tsx:901,918`), so a 4-unit dash is longer than the whole path and renders solid. Verified at 2× in `share-demo-desktop-adopted-drop-2x.png`: Fajar's adopted drop is identical to Eka's biological one. The computed style is `pathLength="1"`, `stroke-dasharray: 4px, 4px` (`data/misc-og-adopt.json`).
5. **On phones the share tree opens unreadable and cropped.** The default zoom is 62 %, and fitting brings it to 45 %. At those zooms card names (13 px at 100 %) render at about 8.1 px and 5.9 px, and the "Masih hidup" subtitles at about 7.4 px and 5.4 px. Cards are cut at both screen edges (Citra and Dewi Rahman in `share-demo-phone-tree.png`; Fatimah and Nur Aini in `share-uji1-phone-tree.png`). The generation rail pills ("I 1940-an", "II", "III") sit on top of the leftmost cards. Budi's card is hidden under "III" in `share-demo-phone-person.png`, and Aisyah's under "II 1940-an" in `share-uji1-phone-tree-zoom.png`. On desktop, Uji 1 opens at 57 % (names about 7.4 px) with 55 % of the canvas empty below the tree (`share-uji1-desktop-tree.png`).
6. **The share page renders nothing family-specific until JavaScript has fetched the tree.**
   - Production build on a throttled phone (4× CPU, 1.6 Mbps, 150 ms RTT): first paint at 940 ms is only the logo plus "Loading…" ("Memuat…" in Indonesian, `common.loading`). The cover appears at 3,596 ms (LCP 3,132 ms).
   - Unthrottled it still takes 946–978 ms.
   - The server already fetches the share summary for the metadata (`app/share/[token]/page.tsx:15`) but renders `<ShareView>` as a client-only shell.
7. **WhatsApp link previews for invites, `/login` and `/blog` are generic or missing.** `/join/<code>` (the invite link admins paste into WhatsApp) previews with the root layout's English title "Silsilah: Your family's story, beautifully mapped" and English description (`app/layout.tsx:22-29`). It does not name the family or say it is an invitation. `/blog` has no `og:image` at all. The share and landing OG cards are good (`og-share-demo.png`, `og-landing.png`).
8. **Invite pages show the inviter's username.** "demo mengundangmu untuk bergabung" comes from `invite.invited_by.username` (`backend/trees/views.py:208`). The share page uses the first name instead ("Dibagikan oleh Dewi", `backend/people/views.py:686`). The join page is also a bare card on an empty page: no wordmark, no family preview (people count, founders), no language switch. Its "Masuk untuk bergabung" button actually opens the sign-up tab (`app/join/[token]/page.tsx:81-84` → `/login?mode=register`).
9. **On phones the landing hides its proof and its navigation.**
   - The interactive demo starts at y≈770 of 844, so only its header peeks into the first screen.
   - There is no menu at ≤960 px (`components/landing/landing.css:262`).
   - "Masuk" is hidden at ≤820 px (`AuthLinks.tsx:30`, `hide-sm`), so a returning user has no login link above the footer.
   - The page is 12,537 px tall at 390 px wide (14.9 screens).
   - The ID/EN switch is dropped into the hero copy (`.lp-mobile-lang`, y≈707).
10. **The landing never shows the real product.** The only product visual is a stylised mini-tree of circle avatars (`KinDemo.tsx`), a different visual language from the real card-based tree. Its labels are 11 px names and 9.5 px years on desktop, 9.5 px names and no years on phones. Nowhere does the page show the actual tree canvas, person panel, share cover or a phone screen.
11. **Motion is almost absent on the marketing pages but present in the product's share flow.** Landing frames at 0/300/900 ms after `load` are pixel-identical except a 24×24 px region: the `lp-pulse` dot, 2.4 s infinite (`landing.css:61-62`). There is no entrance choreography, no scroll reveal, and no demo transition beyond 0.25 s stroke colour changes. The share page, by contrast, has a real choreography: cover fade-in 0.5 s, cover exit 0.38 s, then rows rising at 110 ms steps with lines drawing in (`globals.css:2588-2620`). The share cover exit and the tree entrance overlap into a "double exposure" frame at about 300 ms (`share-demo-phone-reveal-300ms.png`).
12. **On desktop, a click leaves the share tree in hover-dim.** After clicking "Lihat pohon keluarga", or after clicking any card, the pointer rests on a card, so `has-hover` dims every unrelated card to `opacity: 0.32` and every link to `0.2` (`globals.css:683-708`). The tree looks washed out until the mouse moves (`share-demo-desktop-tree-pointer-left-on-card.png`, `share-demo-desktop-kin-eka.png`).
13. **Language and voice are mixed inside single sentences.**
   - "Dibuat dengan Silsilah — mulai pohon keluargamu gratis. Buat pohon keluarga Anda →" (share panel footer).
   - "demo mengundangmu untuk bergabung … sebelum Anda bergabung." (invite card).
   - The landing uses "kamu/-mu" ("Mulai pohonmu, gratis"). The blog CTA says "Mulai pohon keluarga *Anda*". Share and join use "Anda". Login uses "kamu" ("Buat akun kamu").
   - `<html lang>` is "en" on every page except `/` and `/blog*` (`proxy.ts:8`), even when the UI is Indonesian.
   - The theme toggle's label is hard-coded English ("Switch to dark theme", `components/ThemeToggle.tsx:26`), and it is the same on the Indonesian landing.
14. **Tree lines and card edges fail non-text contrast.**
   - Parent–child lines `--link-parent` #c4bca9 on the canvas #f6f5f0: **1.73:1**.
   - Couple lines #c19a45: **2.41:1** (WCAG 1.4.11 asks 3:1).
   - Cards are white on #f6f5f0 (**1.09:1**) with a #e6e2d8 border (**1.18:1**).
   - Small text on the share cover (60–72 % white on the lighter top-left of the gradient) comes out at **3.16–3.84:1**: "BERAWAL DARI" at 11 px, the byline at 15 px, the kicker #e0c079 at 12 px is **3.69:1**.
   - The login brand gloss #d8b566 is **3.3:1**.
15. **Truth and trust gaps sit on public surfaces.**
   - The landing claims "500+ orang dalam satu pohon, tetap mudah dijelajahi". The login says "Trusted for families of 2 to 500+" / "Untuk keluarga 2 hingga 500+ orang". The editor currently loads only 100 people (STACK.md §7.1).
   - Login offers "Use demo account / Pakai akun demo", which fills `demo / demopass123` (`app/login/page.tsx:77-81`).
   - Paid plans' buttons all say "Mulai gratis".
   - The footer has no privacy policy, terms, contact or company identity.
   - The brand on every screen is "Silsilah", while the domain is jejaksilsilah.id. "Jejak" appears nowhere in `frontend/`.
   - In this dataset two live blog articles are placeholders: "Marga Batak dan Tarombo" has the excerpt "Paragraf pembuka.", and "Mengundang Keluarga … Lewat WhatsApp" carries the ancestry article's body.

---

## 1. Method, environment, caveats

- **Stack.** Local dev stack of the current app: Next.js 16.4.6 `next dev` (Turbopack) on `http://localhost:3100`, Django API on `http://localhost:8100/api`, Postgres `silsilah_review` (seed described in `$S/stack/STACK.md`).
- **Browser.** Python Playwright 1.44 (sync) driving the cached `chromium_headless_shell-1259` (Chrome 160.0.8195.19).
- **Context.** Locale `id-ID`, header `Accept-Language: id-ID,id;q=0.9`, timezone Asia/Jakarta, colour scheme light (plus one dark phone shot), device scale factor 1.
  - Desktop: 1440×900.
  - Phone: 390×844 with `isMobile`, `hasTouch` and an Android Chrome UA (Samsung A54).
  - The Next dev badge is hidden with `nextjs-portal{display:none!important}`.
  - Waits: `networkidle` plus `document.fonts.ready` plus 0.7–0.9 s before each shot.
- **Two visitor states per in-app page.**
  - **fresh**: no `silsilah_locale`. This is what a real first-time visitor from WhatsApp gets. File names have no suffix, or `-fresh` for share pages.
  - **id**: `localStorage.silsilah_locale="id"`, the Indonesian UI. File names end in `-id`, except share pages, where the plain names are Indonesian and the `-fresh` variants are English.
- **Sign-in.** API token put into `localStorage.silsilah_token` by an init script: `citra` for the signed-in join step, `staf` for the backoffice.
- **Nothing was saved.** The only requests that change state were:
  - two failed logins with a made-up username (`tamu.uji.salah`), one per viewport;
  - one deliberately mistyped invite code (`/join/SALAHKODE9`), which counts as 1 of the 10 wrong guesses per hour per IP;
  - this browser's own localStorage writes (cover-seen flag, "who am I" on the share page).
  No form was submitted in any seeded tree.
- **Concurrent agents.** Other agents used the same database meanwhile. `staf-phone.png` already shows "11 pohon" and "Gratis 2 pohon" because someone created a tree during this stage. That has no bearing on the critique.
- **Performance.** Measured twice:
  - (a) on the dev server: dev bundles, unminified, React dev build, so JS bytes are not representative;
  - (b) on a production build of the same commit. Built from an APFS clone in `$S/public-capture/prod/frontend` with `NEXT_PUBLIC_API_BASE=http://localhost:8100/api`, served by `node .next/standalone/server.js` on 127.0.0.1:3198. API CORS headers were added by the Playwright route, and the server was stopped afterwards.
  The production numbers are the ones to budget against (section 12).

---

## 2. Screenshot inventory (`$(round-1 screenshot, not in the repo)`)

| File(s) | Page | Viewport | What it shows |
|---|---|---|---|
| `landing-desktop.png`, `landing-desktop-full.png` (+ `slices/landing-desktop-full-p01..p09.png`) | `/` | 1440×900 | First screen; full page 1440×7321 |
| `landing-phone.png`, `landing-phone-full.png` (+ `slices/landing-phone-full-p01..p15.png`) | `/` | 390×844 | First screen; full page 390×12537 |
| `landing-desktop-hero-0ms/300ms/900ms.png`, `landing-phone-hero-0ms/300ms/900ms.png` | `/` | both | Hero frames taken 54/305/906 ms (desktop) and 44/303/905 ms (phone) after `loadEventEnd` |
| `landing-desktop-demo-rina.png`, `-demo-gita.png`, `landing-phone-demo-rina.png`, `-demo-gita.png` | `/` | both | KinDemo element after tapping Rina ("ibu tiri") and Gita ("kakak ipar") |
| `landing-desktop-pricing.png`, `-pricing-monthly.png`, `landing-phone-pricing.png`, `-pricing-monthly.png` | `/#pricing` | both | Yearly and monthly plan cards |
| `landing-phone-dark.png` | `/` | phone, dark | First screen in dark theme |
| `en-desktop.png`, `en-desktop-full.png` (+ `slices/en-desktop-full-p01..p08.png`) | `/en` | desktop | First screen; full page 1440×7178 |
| `login-desktop.png`, `login-phone.png` (+ `-full`) | `/login` | both | Fresh visitor: English UI |
| `login-desktop-id.png`, `login-phone-id.png` | `/login` | both | Indonesian UI |
| `login-desktop-register.png`, `login-phone-register.png`, `*-register-id.png` | `/login?mode=register` | both | Where every landing CTA leads; fresh (English) and id |
| `login-desktop-error-id.png`, `login-phone-error-id.png` | `/login` | both | Failed login: raw JSON error |
| `join-desktop.png`, `join-phone.png`, `*-id.png`, `join-*-typed-id.png` | `/join` | both | Code entry: fresh (English), id, and with "DEMOF-SETUJU" typed |
| `joincode-desktop.png`, `joincode-phone.png`, `*-id.png` | `/join/DEMOF-SETUJU` | both | Signed-out invite card, English and id |
| `joincode-*-signedin-id.png`, `*-signedin-search-id.png`, `*-signedin-addme-id.png` | `/join/DEMOF-SETUJU` as `citra` | both | "Yang mana Anda?" step, a name match, and the "Tambahkan saya ke pohon" panel (not submitted) |
| `joincode-desktop-invalid-id.png` | `/join/SALAHKODE9` | desktop | Invalid code state |
| `share-demo-{desktop,phone}-cover-fresh.png`, `-tree-fresh.png` | `/share/c5182…` (Demo Family) | both | Fresh visitor: English cover and English tree chrome |
| `share-demo-{desktop,phone}-cover.png` | same | both | Indonesian cover |
| `share-demo-desktop-cover-in-0ms/200ms/600ms.png` | same | desktop | Cover fade-in frames |
| `share-demo-desktop-reveal-0/250/500/800/1200/2000ms.png`, `share-demo-phone-reveal-300ms/900ms.png` | same | both | Frames after "Lihat pohon keluarga": cover exit and tree reveal |
| `share-demo-desktop-tree.png` | same | desktop | Tree after reveal, pointer moved away (clean) |
| `share-demo-desktop-tree-pointer-left-on-card.png` | same | desktop | Same moment with the pointer where the cover CTA was: hover-dim |
| `share-demo-desktop-tree-hover-ahmad.png` | same | desktop | Hovering Ahmad: related-family highlight |
| `share-demo-{desktop,phone}-tree-zoom.png` | same | both | After 2× "+" (desktop 87→137 %, phone 62→97 %) |
| `share-demo-desktop-person.png`, `-person-panel.png`; `share-demo-phone-person.png`, `-person-sheet.png` | same | both | Citra selected; desktop panel; phone bottom sheet peek and expanded |
| `share-demo-*-kin-ask/pick/answer.png`, `share-demo-*-kin-rina/eka/gita(/hana).png` | same | both | "Bagaimana saya bersaudara dengan …?": ask, pick "Citra", answers for Rina, Eka, Gita, Hana |
| `share-demo-{desktop,phone}-search.png` | same | both | Search palette with "Bu" typed |
| `share-demo-desktop-adopted-drop-2x.png` | same | desktop @2× | Crop of Eka and Fajar drops: adopted drop renders solid |
| `share-uji1-*` (same set) | `/share/9843…` (Uji 1 · Poligami) | both | Same flow; opened Fatimah, me = Hasan; answers for Yusuf, Siti Aminah, Zainab |
| `share-uji1-desktop-person-pointer-on-card.png`, `share-uji1-desktop-tree-pointer-left-on-card.png` | same | desktop | Hover-dim after clicks |
| `blog-{desktop,phone}.png`, `-full.png` (+ `slices/blog-phone-full-p01..p05`) | `/blog` | both | Blog index |
| `blog-article-{desktop,phone}.png`, `-full.png` (+ `slices/blog-article-phone-full-p01..p06`) | `/blog/cara-mulai-menelusuri-leluhur-dari-rumah` | both | Article with cover |
| `blog-article2-{desktop,phone}.png` | `/blog/mengundang-keluarga-ke-pohon-silsilah-lewat-whatsapp` | both | Article without cover (placeholder art; body duplicated from another article) |
| `og-landing.png`, `og-landing-twitter.png`, `og-landing-en.png`, `og-landing-en-twitter.png`, `og-share-demo.png`, `og-share-uji1.png`, `og-blog-article.png` | OG/Twitter image routes | 1200×630 | Link-preview cards |
| `staf-desktop.png` (+`-full`), `staf-pohon-desktop.png` (+`-full`), `staf-pengguna-desktop.png` (+`-full`), `staf-phone.png` | `/staf`, `/staf/pohon`, `/staf/pengguna` | desktop (+ phone for `/staf`) | Backoffice as `staf` |

Contact sheets for quick viewing (several shots side by side, labelled; not part of the deliverable set) are in `$S/public-capture/view/`:
- `landing-phone-full-sheet01..05.png`, `blog-phone-full-sheet01..02.png`, `blog-article-phone-full-sheet01..02.png`;
- `share-demo-phone-1..4.png`, `share-uji1-phone-1..2.png`, `share-demo-desktop-sheet.png`, `share-uji1-desktop-sheet.png`, `share-demo-desktop-motion.png` (cover-in plus reveal frames);
- `login-phone-sheet.png`, `join-phone-sheet.png`, `joincode-phone-sheet.png`, `join-desktop-sheet.png`;
- `og-sheet.png`, `en-desktop-full-overview.png`, `blog-desktop-full-half.png`, `blog-article-desktop-overview.png`;
- the enlarged crops `share-demo-desktop-person-crop.png`, `share-demo-phone-person-zoomcrop.png`, `blog-glow-edge-contrast.png`.

---

## 3. Cross-cutting findings

### 3.1 Language and i18n

- **Default language is English everywhere except `/` and `/blog`.**
  - `lib/i18n.tsx:1293` `useState<Locale>("en")`; `:1297` reads only `localStorage`; `:1311` sets `document.documentElement.lang` only inside `setLocale`. Nothing sets the locale from `navigator.language` or `Accept-Language`.
  - Visiting `/` (Indonesian) does not set it either; only clicking ID or EN in `LangSwitch` does (`components/landing/LangSwitch.tsx:20`).
  - Measured: every fresh capture of `/login`, `/join`, `/join/<code>` and `/share/<token>` is English (file list in section 2).
- **`<html lang>`.**
  - `proxy.ts:8` sets `id` only for `/` and `/blog*`; every other page is served `lang="en"`.
  - It stays "en" after the client switches to Indonesian, because the stored locale is adopted without touching `document.documentElement.lang`. Audits report `lang: "en"` on `login-*-id`, `join-*-id`, `joincode-*-id` and every Indonesian share capture.
  - Screen readers will read Indonesian with English rules.
- **The language switch is unavailable where it matters.**
  - Share page on phone: hidden (`ShareView.tsx:220`).
  - `/join` and `/join/<code>`: no switch at any size.
  - `/login`: EN/ID pill at top right (`login-*.png`).
  - Landing: ID/EN pill in the nav on desktop (`hide-sm` on phone); on phone it is placed in the hero below the trust list (y≈707, `landing.css:38,272`).
- **Server strings leak in English.** "No invite with this code. Check the spelling with whoever sent it." (`backend/trees/joining.py:78`); `{"non_field_errors":["Invalid credentials."]}` (DRF default).
- **Voice (kamu vs Anda) is inconsistent.**

  | Surface | Voice | Example (exact) |
  |---|---|---|
  | Landing `/` | kamu | "Mulai pohonmu, gratis", "Data keluargamu tetap di dalam keluarga." |
  | Login | kamu | "Buat akun kamu", "Lanjutkan dari mana keluargamu berhenti." |
  | Join code | mixed | "demo mengundangmu untuk bergabung sebagai Penonton. Admin akan mengonfirmasi sebelum Anda bergabung." |
  | Share | Anda, with -mu in one sentence | "Bagaimana saya bersaudara dengan Citra?", "Pilih nama Anda sekali…", footer "Dibuat dengan Silsilah — mulai pohon keluargamu gratis. Buat pohon keluarga Anda →" (`lib/i18n.tsx:1266-1267` + `lib/i18n-share.ts:114`) |
  | Blog CTA | Anda | "Mulai pohon keluarga *Anda*" (`components/blog/BlogChrome.tsx:36`) |

  Recommendation for the copy pass: pick one voice per audience. A plausible split is **"Anda"** for public and family-facing surfaces (share, join; elders read these) and **"kamu"** for the marketing hero if the brand wants warmth. Never mix within a screen.
- **Role words.** The invite says "sebagai **Penonton**" ("spectator/audience"). For a grandmother joining her own family tree, "Penonton" feels cold. Consider "Anggota keluarga (lihat saja)" / "Kerabat".

### 3.2 Brand and naming

- Every surface says **"Silsilah"**: wordmark, `SITE_NAME` in `lib/site.ts:7`, OG cards, footers, "© 2026 Silsilah". The production domain is **jejaksilsilah.id**, and no file in `frontend/` contains "Jejak". The plain word "Silsilah" means "genealogy"; it is hard to own or search for, and it reads oddly in sentences like "Pohon keluarga di Silsilah".
- The logo is a 3-circle "org-chart" mark (`components/Logo.tsx`). In the forest colour it is generic; in gold on dark green (footer, login, OG) it reads better.
- Name display drifts between surfaces:
  - Cards show names ("Bapak Rahman", "Abdullah"), while the panel's relative chips show nicknames ("Mbah Kakung", "Mbah Uti", "Mbah Haji", `PublicProfile.tsx:174`).
  - The cover shows prefixed full names ("H. Bapak Rahman", "Hj. Ibu Siti", "H. Abdullah").
  - The kinship card asks "Bagaimana saya bersaudara dengan Mbah Haji?".
  - In `share-uji1-desktop-tree.png` the same man is "Abdullah" on the card, "H. Abdullah" in the panel title and "Mbah Haji" in the chips and kin card.

### 3.3 Typography inventory (computed in the browser)

Fonts: **Fraunces** (variable, normal and italic, `SOFT` axis, `--font-display`) and **Inter** (`--font-body`), both through `next/font/google` (`app/layout.tsx:9-20`). Three woff2 files are preloaded on every page: 62,056 + 77,860 + 48,260 = **188,176 B**, measured identically on landing, share, login, join and blog. Token scale `--t-2xs` 11 px … `--t-4xl` 44 px (`globals.css:88-98`).

| Element | Family | Size / weight / line-height / tracking | Colour |
|---|---|---|---|
| Landing H1 `.lp-h1` | Fraunces | desktop 64 px / 400 / 66.56 px / −1.6 px; phone 40 px / 41.6 px / −1 px | #1b1f1a; italic `em` #1d7150 |
| Landing H2 `.lp-h2` | Fraunces | 44 px desktop, 30.4 px phone / 400 / 1.12 | #1b1f1a |
| Eyebrow `.eyebrow` | Inter | 12 px / 600 / tracking 1.44 px (0.12em), uppercase | #8a6420 (4.9:1 on #f6f5f0) |
| Lede `.lp-lede` | Inter | 18 px / 400 / 28.8 px | #454b43 (8.22:1) |
| Nav links | Inter | 15 px / 500 | #454b43 |
| Nav wordmark | Fraunces | 22 px / 500 | #16563d |
| Buttons | Inter | 15–16 px / **550** / tracking −0.15 px; `.btn.lg` 48 px tall; base min-height 38 px (`globals.css:231-246`) | white on #16563d (8.63:1) |
| Feature card H3 | Fraunces | 21.6 px / 500 | |
| Body in cards | Inter | 15 px / 24 px | #454b43 |
| Kin term `.lp-term-word` | Fraunces italic | 26.4 px desktop / 21.6 px phone | #1d7150 |
| Plan amount | Fraunces | 27.36 px desktop (clamp 1.4–1.75 rem) / 22.4 px phone | |
| FAQ question | **Inter** | 18 px / 500 | |
| KinDemo names / years | Inter | **11 px / 9.5 px** desktop; **9.5 px**, years hidden, on phone | #1b1f1a / #696459 |
| Share cover title | Fraunces | 64 px desktop / 38.4 px phone / 500 | #f5ecd6 |
| Share cover stats | Fraunces | 38.4 px / 28.8 px, weight 500 | #eef4ef |
| Share cover labels | Inter | kicker 12 px/600, "BERAWAL DARI" 11 px, stat labels 12 px, byline 15 px, names 15 px, private line 12 px, CTA 15 px/600 | 60–72 % white, #e0c079 |
| Share header | Fraunces title 18 px/500; Inter meta 12 px; CTA 13 px/600 | | #1b1f1a, #696459, #16563d |
| Tree card name / sub at 100 % | Inter | 13 px / 600 and 12 px (`globals.css:767-778`) | rendered 11.3 / 10.4 px at 87 %, 7.4 / 6.8 px at 57 %, 8.1 / 7.4 px at 62 %, 5.9 / 5.4 px at 45 % |
| Blog prose | **Fraunces** body | 1.15 rem (18.4 px) / 1.75 (`components/blog/blog.css:74`) | |
| Login hero title | Fraunces | clamp(2rem, 3.6vw, 3rem) = 48 px | white + gold #d8b566 |
| Login hero text | Inter | 0.95 rem, 0.88 rem, 0.82 rem, 1.05 rem: **off the token scale** (`globals.css:1774-1793`) | |

Observations:
- Fraunces at large sizes, regular weight and soft optical size is the strongest asset: editorial, warm, "heirloom". At 21–24 px weight 500 it starts to look heavy and generic.
- **Text below 12 px on public pages:**
  - Desktop landing: 45 text elements (font-size histogram: 8 px ×1, 9 px ×2, 9.5 px ×12, 10.5 px ×2, 11 px ×28). They are concentrated in the demo, the chat mock ("19.42", 10.5 px), the poster mock (8–9 px) and `.lp-vrole` (11 px).
  - Phone landing: also "gratis 2 bulan" (11 px) and "Pilihan banyak keluarga" (11 px).
  - Share tree: everything on the canvas at default zoom.
  - Staff: section labels at 10–10.5 px.
- Uppercase-tracked eyebrows are used on nearly every block (10 visible on the landing: hero, problem, kin, features, privacy, how, print, pricing, FAQ, final). That is a familiar template signature; fewer and more meaningful ones would read more premium.
- Numbers use `tabular-nums` (`.num`).

### 3.4 Colour inventory (exact)

Tokens in `app/globals.css:8-110`; the landing adds its own (`landing.css:5-18`):
- Evergreen scale: `--forest-900` #0a2a1e, `-800` #0f3d2b, `-700` #16563d, `-600` #1d7150, `-500` #2c9068, `-400` #58ad86, `-tint` #e4efe8.
- Fills: `--accent-fill` #16563d, hover #1d7150.
- Brass: `--gold-600` #8a6420, `-500` #c19a45, `-400` #d8b566, `-100` #f5ecd6, border #e8d9ad.
- Warm neutrals: `--bg` #f6f5f0, `--surface` #ffffff, `--surface-2` #f2f0ea, `--border` #e6e2d8, `--border-strong` #d4cec0, `--ink` #1b1f1a, `--ink-soft` #454b43, `--muted` #696459.
- Person rings: male #3f7d68, female #b0664c, neutral #7d786c.
- Links: parent #c4bca9, couple #c19a45, highlight #1d7150.
- Hero gradient `--grad-hero`: `radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)`.
- Landing deep bands: `--lp-deep` #0f3d2b, `--lp-deep-2` #0b2a1e, `--lp-on-deep` #eef4ef, `--lp-on-deep-soft` #b9cfc2.

**Gold drift.** Five different golds are in use:
- `--gold-400` #d8b566 (tokens, login accent);
- `--gold-500` #c19a45;
- #e0c079 (share cover kicker and CTA, hard-coded `globals.css:2626,2649`);
- #e0b84c (share OG `app/share/[token]/opengraph-image.tsx` `GOLD`, and login tree art `rgba(224,184,76,…)` `app/login/page.tsx:239,248`);
- #ebcd8b (cover CTA hover, `globals.css:2652`).

Off-palette accents:
- Staff segmented controls and filter chips use a **black pill** (#1b1f1a) for the selected state ("30 hari", "Semua 10", "Terbaru"), while the rest of the product uses green (`staf-*.png`).
- Blog share buttons use platform colours: WhatsApp #25d366 (active state in the end box), Facebook #1877f2 (white text 4.23:1), Telegram #229ed9 (white text **3.02:1**).

Measured contrast (WCAG 2.x):

| Pair | Ratio | Verdict |
|---|---|---|
| Body #454b43 on #f6f5f0 | 8.22 | AA |
| Muted #696459 on #f6f5f0 | 5.39 | AA |
| Eyebrow and risk lines #8a6420 on #f6f5f0 | 4.90 | AA (12–13 px) |
| `.lp-save` #8a6420 on #f5ecd6 (11 px) | 4.55 | borderline AA |
| Italic green #1d7150 on #f6f5f0 | 5.45 | AA |
| White on avatar female #b0664c (initials) | 4.33 | **fails AA** for 10–13 px initials |
| White on male #3f7d68 | 4.83 | AA |
| Parent–child line #c4bca9 on canvas | **1.73** | **fails 3:1 non-text** |
| Couple line #c19a45 on canvas | **2.41** | **fails 3:1** |
| Card #fff on canvas #f6f5f0 | 1.09 | separation relies on 1 px #e6e2d8 border (1.18) plus `--shadow-sm` |
| Share cover label, 60 % #eef4ef on #1a6b4c (11 px) | **3.16** | fails |
| Share cover byline, 72 % on #1a6b4c (15 px) | **3.84** | fails |
| Share cover kicker #e0c079 on #1a6b4c (12 px) | **3.69** | fails |
| Share cover private line, 60 % on #14503a | 4.14 | fails at 12 px |
| Share CTA #1b1f1a on #e0c079 | 9.53 | AA |
| Login brand gloss #d8b566 on #1a6b4c | **3.30** | fails at 14.4 px |
| Login hero foot, 60 % on #14503a | 4.14 | fails at 13 px |
| Disabled primary (≈#8aab9b) with white text | 2.51 | expected for disabled, but reads "washed out" |

Muddy areas:
- The login hero glow is `radial-gradient(circle, rgba(224,184,76,0.28), transparent 65%)` with `blur(10px)` (`globals.css:1748-1755`). The landing final CTA glow is `rgba(193,154,69,0.18)` (`landing.css:238`). Both turn into an olive-brown haze on the green (`login-desktop.png` top right; `landing-desktop-full-p08.png` bottom of the band).
- Gold over green mixes to olive. A warm highlight on green should use a lighter green or cream, not gold, if it must glow.

### 3.5 Spacing and layout rhythm

- Landing container `max-width: 1160px`, side padding `max(1.25rem, safe-area)` (`landing.css:21`). Section padding `clamp(4rem, 8vw, 6rem)` (`:94`). Section header gap 0.9rem, margin-bottom `clamp(2rem, 4vw, 3rem)` (`:96`).
- Desktop landing is 7,321 px (8.1 screens); phone landing 12,537 px (14.9 screens). Many sections stack into very tall single columns on phone; the features block alone is about 2,200 px tall at 390 px.
- Radius tokens: controls 8 px, cards 16 px, demo and poster stage 22 px, pills 999 px. Consistent.
- Pricing cards are 4 columns × ~265 px at 1440. The "per" label wraps differently per card, so the price baselines and sub-lines misalign (section 4.6).
- The share page canvas fits the tree into the area left of the 340 px panel (`ShareView.tsx:21-24`, `insetRight = 340 + 24`). On desktop the tree sits top-centre with 30–55 % empty space below (`share-demo-desktop-tree.png`, `share-uji1-desktop-tree.png`).

### 3.6 Motion inventory

| Where | What | Timing / easing | Source |
|---|---|---|---|
| Landing | `lp-pulse` dot in demo header | 2.4 s infinite, box-shadow ring 0→8 px | `landing.css:61-62` |
| Landing | Demo link stroke colour/width | 0.25 s `--ease` | `landing.css:65` |
| Landing | Demo avatar hover scale 1.08 | 0.15 s | `landing.css:70,74` |
| Landing | FAQ "+" rotates to "×" | 0.2 s | `landing.css:231-232` |
| Everywhere | Button press `scale(0.98)` | 0.08 s `--ease-out`; hover is colour only | `globals.css:241-252` |
| Login, join | `.animate-in` card fade-up 12 px | 0.5 s `cubic-bezier(0.16,1,0.3,1)` | `globals.css:550-555` |
| Login | Hero copy fade-up | 0.6 s | `globals.css:1756` |
| Share | Cover in (opacity) | 0.5 s `--ease-out` | `globals.css:2617,2619` |
| Share | Cover out (opacity + `scale(1.02)`) | 0.38 s; `setTimeout(…, 380)` | `globals.css:2618,2620`, `ShareView.tsx:113` |
| Share | Tree reveal: cards rise 8 px per generation row; links draw | `genIn` 0.42 s, delay `row × 110 ms`; `linkDraw` 0.4 s, delay `row × 110 − 60 ms`; `revealing` cleared after 1,600 ms | `globals.css:2588-2600`, `TreeView.tsx:441-446` |
| Share | Hover-dim of unrelated cards and links | 0.15–0.18 s; `opacity .32` / `.2` | `globals.css:683-708` |
| Theme switch | Instant (no cross-fade) | | `ThemeToggle.tsx` |

Measured on the landing:
- `document.getAnimations()` at 0, 300 and 900 ms after load lists only `lp-pulse`.
- Pixel diff between the frames: 132–164 px in a 24×24 box at (1143–1167, 158–182) on desktop and 144–156 px at (234–258, 795–819) on phone. Nothing else moves.
- Fonts were already `loaded` at the first frame (preloaded), so there is no visible FOUT.

Share reveal frames (`share-demo-desktop-reveal-*.png`; the timestamps are when the screenshot was requested after the click, and each capture itself takes roughly 50–150 ms, so treat them as lower bounds):
- At about 250 ms the cover is gone and the founders' row is visible.
- By 500 ms all rows are visible.
- Phone 300 ms (`share-demo-phone-reveal-300ms.png`, `share-uji1-phone-reveal-300ms.png`): the fading cover text ("Demo Family", "12 4 1940") still ghosts over the empty canvas, a double exposure in which nothing is legible.

All reduced-motion overrides exist (`landing.css:289-292`, `globals.css:557, 2588, 2659`).

### 3.7 Phone ergonomics (390×844)

- **Landing:**
  - Only the wordmark, theme toggle and "Mulai gratis" are in the nav. No menu, no "Masuk".
  - Two CTAs with different widths, left-aligned: "Mulai pohonmu, gratis" 238 px and "Lihat cara kerjanya" 188 px.
  - The demo header wraps: "Keluarga Citra · ketuk siapa / saja", "Demo / langsung".
  - Demo nodes are 28×41 px tap targets, names 9.5 px.
- **Share:**
  - Header: wordmark icon 22×22 link, title and meta, search icon 36×38, theme 38×38.
  - No language toggle; the "Buat pohon keluarga Anda" CTA is hidden (`hide-phone`).
  - Bottom sheet peek 176 px (`ShareView.tsx:23`); handle 388×22 px.
  - "Ciutkan cabang" toggles are 17×17 px at 62 % and 13×13 px at 45 %.
  - The "1 anak" fold pill is 45×16 px at 62 % and 33×12 px at 45 %.
  - Cards are 114×40 px at 62 % and 83×29 px at 45 %.
  - The zoom bar (collapse, −, %, +, fit, home) floats above the sheet.
- **Login (phone):** no hero (`.auth-hero{display:none}` ≤900 px). The form floats with about 120 px empty above and 150 px below. Helper rows wrap ("Got a code from your / family?").
- **Join (phone):** card top at y≈106; 60 % of the screen is empty below it. There is no header, no context, no way back except "Ke beranda", which goes to `/trees`.
- **Blog (phone):** fine reading measure. Nav has no links, only wordmark, theme and "Mulai gratis"; no "Masuk" there either.
- **Small tap targets** (below 24 px; the audit JSON lists all):
  - Landing desktop nav links: 72×23, 32×23, …
  - Footer links: 19 px tall, on every page.
  - Blog breadcrumb: 16 px tall.
  - Share "Buat pohon keluarga Anda →" footer link: 166×15.
  - Staff table name links: 16 px tall.

### 3.8 Accessibility notes

- Theme toggle labels are English on Indonesian pages ("Switch to dark theme").
- The share cover CTA has `autoFocus` (`ShareCover.tsx:74`). On desktop it shows a 2 px cream focus outline at first paint (`share-demo-desktop-cover.png`), which looks like a stuck "selected" state.
- On the join "Yang mana Anda?" step, the match result ("Citra") is a full-width bordered button that looks exactly like a second text input. There is no avatar, no years and no parents to tell two people of the same name apart.
- The login username field has `autoFocus`; on Android this can raise the keyboard on page load.
- `lang` attribute issue: see section 3.1.

### 3.9 Truthfulness on public surfaces (visible to users)

- Kinship promise versus engine: section 0, item 3.
- Size claims: "500+ orang dalam satu pohon, tetap mudah dijelajahi" (landing feature card), "Trusted for families of 2 to 500+" / "Untuk keluarga 2 hingga 500+ orang" (login hero foot). The editor loads 100 people per request today (STACK.md §7.1). The public share endpoint is not paginated, so the share page itself is complete.
- "Pilihan banyak keluarga" badge on Keluarga, and "gratis 2 bulan" on yearly: 12 × Rp 29.000 = Rp 348.000 against Rp 249.000 is a 28 % saving, about 3.4 months. The landing audit already details these.
- "Pakai akun demo" on the production login page (`app/login/page.tsx:224-229`).
- Testimonials are correctly hidden while `voices.items` is empty (`Landing.tsx:245`). Nothing replaces them: no counts, no press, no founder story, no "dibuat oleh …".

---

## 4. Landing `/` (Indonesian)

Captured: `landing-desktop*.png`, `landing-phone*.png`, slices. HTTP 200; no console or page errors; `<html lang="id">`; title "Silsilah: Aplikasi Pohon Keluarga Online, Gratis".

### 4.1 First impression
- **Desktop (`landing-desktop.png`):**
  - Calm, editorial, credible. Cream page, a large Fraunces headline with a green italic second half: "Pohon keluarga yang *dibangun bersama.*".
  - A white demo card on the right with a soft green glow.
  - It looks like a quality European SaaS template more than an Indonesian family product. Nothing visual says Indonesia or family: no people, no photos, no batik or textile references, no WhatsApp green, no elders. The only "Indonesia" is the eyebrow "APLIKASI SILSILAH KELUARGA · BUATAN INDONESIA".
- **Phone (`landing-phone.png`):** all text. Eyebrow on 2 lines with the orphan word "INDONESIA", a 3-line H1, a 6-line lede, two CTAs, the trust list, then an "ID | EN" pill. The demo card's top edge appears at y≈770.

### 4.2 Hierarchy
- Primary action "Mulai pohonmu, gratis" (48 px, #16563d) is clear. The secondary "Lihat cara kerjanya" is an outlined white button of equal height, so it competes a little.
- The nav "Mulai gratis" duplicates the hero CTA. Fine on desktop; on phone it is the only nav action.
- The demo is the right idea (interactive kinship answer), but it is a stylised diagram, not the product.
- Section order: hero, "Bisa mencatat…" strip, problem, kinship terms, features, privacy band, how it works, print, pricing, FAQ, final CTA, footer.
  - "Cara kerja" (how it works) comes after privacy, very late. The nav's first link "Cara kerja" jumps far down.
  - The "how" section is three text columns; nothing shows the steps.

### 4.3 Section notes (desktop y positions from the full page)
- **Strip** (y≈778–838): "Bisa mencatat yang tak muat di bagan kertas: • Pernikahan kedua • Adopsi • Saudara tiri • Orang tua tak diketahui • Lima generasi atau lebih" on white with gold dots. Good content, weak form: these are the product's differentiators but read as small grey text.
- **Problem** (y≈940–1500): eyebrow "KENAPA KELUARGA MULAI", H2 "Saat ini sejarah keluargamu tersimpan di tiga tempat, dan tak satu pun bertahan lama.", then three text columns ("Ingatan para sesepuh", "Grup WhatsApp", "Sekotak foto cetak") with brass "Hilang …" risk lines, then a resolve line with the logo icon. Strong copy; zero imagery. This is the emotional core and could carry real images (an old photo, a WhatsApp thread, a handwritten chart).
- **Kinship** (white band, y≈1500–2250): sticky left copy "Tahu sebutan untuk setiap orang." with button "Coba di keluarga contoh →". It links to `#demo` and scrolls back up to the hero; on phone that is about 2,500 px up. Right: five rows "Dewi bagi Citra — *tante*", … "Dua cicit dari cabang yang berbeda — *sepupu dua kali*", in italic green Fraunces 26.4 px. Elegant. Some of these terms cannot be produced by the share-page engine (section 0, item 3).
- **Features** (y≈2360–3220): "Dibuat untuk cara keluarga Indonesia berbagi." Bento of 5 cards:
  - A big "Undang lewat grup WhatsApp keluarga" card with a chat mock. The bubbles are app-green tint (#e4efe8), not WhatsApp's; times "19.42" and "19.47" are 10.5 px.
  - A tall "Pohon yang tetap mudah dibaca" card with stat "500+".
  - Three small icon cards (40×40 tinted icon tiles; 20 px lucide icons), "Foto, kisah, lini masa", "Setiap perubahan tercatat", "Bawa pohon lamamu". These are the most template-like part of the page.
- **Privacy** (deep green band, y≈3320–4040): "Data keluargamu tetap di dalam keluarga." with three lock bullets. Two cards compare "EDITOR MELIHAT" (terracotta "N" photo tile; Nama Nadia Putri; Lahir 12 Mar 1967; Catatan Pindah ke Bandung, 1990) with "PENONTON MELIHAT" (striped "Foto disembunyikan"; Lahir *Privat*; Catatan *Privat*). A clear, honest visual. On phone the two cards stack, so the side-by-side comparison is lost.
- **How it works** (y≈4140–4480): three numbered steps on a rule line, "2 menit", "1 menit", "Seminggu ke depan".
- **Print** (y≈4580–5200): CSS poster mock (dark frame, rotated −2°) plus a green "Buku Silsilah" book (rotated 5°). Price list: Poster A2 "mulai Rp 149.000", Poster A1 berbingkai "Rp 349.000", Buku silsilah per eksemplar "Rp 175.000", Mulai 25 buku "diskon 10%". CTA "Mulai pohonmu →". On phone the book covers the poster's foot text "5 GENERASI · 214 NAMA" (`slices/landing-phone-full-p09.png`). The poster's own texts are 8–9 px; "5 GENERASI · 214 NAMA" is #8a8270 on #fbf8f0 at 3.59:1.
- **Pricing** (y≈5300–6120): see 4.6.
- **FAQ** (y≈6200–6690): sticky left title; six `<details>`, the first open, with "+" rotating to "×". The questions are Inter 18 px, a sensible change from Fraunces.
- **Final CTA** (y≈6750–7310): "MULAI MINGGU INI", "Tuliskan sekarang, *selagi mereka yang mengingat masih ada.*" (gold italic), cream button "Mulai pohonmu, gratis →". The best moment on the page. The gold radial glow at the bottom reads olive-brown.
- **Footer**:
  - Columns PRODUK / BANTUAN / BAHASA, "© 2026 Silsilah", "Setiap keluarga punya cerita.".
  - No legal, contact or social links.
  - Footer links are 19 px tall.
  - "Paguyuban" and "Harga" both point to `#pricing`.

### 4.4 Typography, colour, spacing
See sections 3.3–3.5. The page relies on one display weight (400) and one accent (italic green or gold) for emphasis, which is tasteful. Overall contrast is good: text passes AA except inside the mock illustrations.

### 4.5 Motion
Only the pulse dot moves (section 3.6). No hero entrance, no scroll-linked reveals, no demo transition between answers (the answer text swaps instantly). For a product whose promise is "see how everyone connects", the first screen is motionless.

### 4.6 Visual bugs (concrete)
1. **Pricing cards misalign** at 1440 (`landing-desktop-pricing.png`, `landing-desktop-pricing-monthly.png`):
   - Gratis "Rp 0" sits at y≈758 with "Gratis selamanya" at y≈797.
   - Keluarga "Rp 249.000 / tahun" is inline, with the sub-line at y≈798.
   - Warisan "Rp 1.490.000" puts "sekali bayar" on its own line (y≈794), pushing "Hanya untuk 1.000 keluarga pertama" to y≈828.
   - Paguyuban "mulai" (y≈750) above "Rp 2.500.000" (y≈773) with "/ tahun" wrapped to y≈809, pushing "Hingga 2.000+ orang" to y≈843.
   - The four sub-lines sit at four different heights. Cause: `.lp-plan-amount` is `clamp(1.4rem,1.9vw,1.75rem)` in ~220 px of content width (`landing.css:207-209`).
2. **Paid plans use the free CTA.** Every non-featured plan button says "Mulai gratis", including Warisan (Rp 1.490.000 sekali bayar) and Paguyuban. The featured one says "Mulai gratis, upgrade nanti".
3. **KinDemo selection ring overlaps the label.** `.lp-node.picked .lp-node-av { box-shadow: 0 0 0 2px surface, 0 0 0 4px forest-600 }` extends 4 px, while the gap to the name is 3 px (`landing.css:68,75`). On phone the ring visibly clips the top of "Rina" and "Gita" (`landing-phone-demo-rina.png`, `-gita.png`).
4. **KinDemo bus crosses Gita.** The Nadia–Ahmad children bar spans from Budi (x=12) to Citra (x=51) and passes directly over Gita (x=31), who is Budi's wife, not a child (`KinDemo.tsx:26`). Gita reads as a third sibling.
5. **The phone demo header wraps awkwardly:** "Keluarga Citra · ketuk siapa / saja" with the "Demo / langsung" pill on two lines.
6. **The phone eyebrow wraps to an orphan:** "APLIKASI SILSILAH KELUARGA · BUATAN / INDONESIA".
7. The phone CTA buttons have unequal widths and are left-aligned (238 px and 188 px).
8. "Coba di keluarga contoh →" jumps back up about 1,400 px (desktop) or 2,500 px (phone) to the hero demo instead of opening a demo in place.
9. The phone ID/EN pill (`.lp-mobile-lang`) sits inside the hero copy at y≈707, between the trust list and the demo.
10. The theme toggle `aria-label` is English ("Switch to dark theme").

### 4.7 Phone problems summary
No nav, no login, the demo is below the fold, a 14.9-screen scroll, 9.5 px demo labels with 28×41 px targets, stacked comparisons lose meaning (privacy cards, pricing), and no sticky CTA once the hero is gone.

### 4.8 Dark theme (`landing-phone-dark.png`)
Consistent: #0f1411 background, mint-green italic #7cc6a1, gold eyebrow, dark outlined secondary button. Note that the app follows the OS theme by default, so many phones will see this.

---

## 5. `/en`
`en-desktop*.png`. Same layout and quality. Copy is a faithful translation: "The family tree your relatives *build together.*", "Start your tree, free", "Citra's family · tap anyone", "Live demo", answer "Aunt · *tante*". Pricing in English, with "Rp 1.490.000 once" inline and Paguyuban "/ year" inline, so the misalignment is smaller than in ID. Kin rows "Dewi to Citra — tante". Footer "Blog (Indonesian)". The EN plan CTA is "Start free" on every card.

---

## 6. `/login` (and `/login?mode=register`)

Captured: `login-{desktop,phone}[-id].png`, `login-*-register[-id].png`, `login-*-error-id.png`.

- **First impression (desktop):**
  - Split screen. Left: a dark green gradient hero with an olive glow at top right, wordmark (gold mark), italic gold gloss "Silsilah · kisah keluargamu", H1 48 px "Setiap keluarga punya cerita. *Mulai ceritakan milikmu.*" (gold second sentence), a sub paragraph, three icon bullets ("Setiap cabang, dalam satu tempat", "Bangun bersama", "Privat secara bawaan"), a rule, and the foot "Untuk keluarga 2 hingga 500+ orang · Pohon privat, khusus undangan". A gold line-art tree is cropped at the bottom right.
  - Right: on cream, the EN/ID pill at top right, then "Selamat datang kembali" (Fraunces) and "Lanjutkan dari mana keluargamu berhenti.". A segmented control "Masuk | Daftar", fields "Nama pengguna" and "Kata sandi" with an eye toggle, the green "Masuk" button, and two helper rows: "Dapat kode dari keluarga? **Punya kode undangan? →**" and "Cuma lihat-lihat? **Pakai akun demo →**".
  - Polished but generic. The hero copy differs from the landing's ("Setiap keluarga punya cerita" vs "Pohon keluarga yang dibangun bersama").
- **Fresh visitor gets English:** "Welcome back", "Every family has a story. Start telling yours.", "Use demo account". The landing CTAs lead here (`/login?mode=register`), so an Indonesian visitor clicking "Mulai pohonmu, gratis" lands on "Create your account / Username / Create account" (`login-desktop-register.png`, `login-phone-register.png`).
- **Error state:** `{"non_field_errors":["Invalid credentials."]}` in a #f8e6e0 box with #b0412a text (`login-*-error-id.png`). No field-level error, no retry or forgot-password path. There is no "Lupa kata sandi?" link anywhere on the page.
- **Sign-up asks for "Nama pengguna" (username).** Families expect a name and a WhatsApp number or email; usernames are developer-ish. The Google button is hidden in this environment (no `GOOGLE_CLIENT_ID`); production shows Google's own button above an "atau" divider (`globals.css:1880-1889`).
- **Typography:** hero sizes 0.95 / 0.88 / 0.82 / 1.05 rem are off the token scale. The heading "Selamat datang kembali" is Fraunces at the default h2 size.
- **Motion:** hero fade-up 0.6 s and card fade-up 0.5 s on load. Switching tabs is instant: the email field just pops in.
- **Phone:** the hero is removed and the wordmark moves above the form. The form floats in the middle with large empty bands. The helper rows wrap unevenly (label on 2 lines, link on 1).
- **Contrast:** gloss #d8b566 on #1a6b4c is 3.30:1; hero foot (60 % white) is 4.14:1 at 13 px; muted-light (70 %) is 5.03:1.

---

## 7. `/join` and `/join/<code>`

Captured: `join-*`, `joincode-*`.

- **`/join` (code entry):**
  - A single 460 px card at 8vh from the top (`globals.css:1921`): logo tile (56 px rounded #e4efe8 square), left-aligned label "🔑 Punya kode undangan?", hint "Admin keluarga mengirimkannya, biasanya lewat WhatsApp. Bentuknya seperti DARMO-7K4PQ9.", monospace input with placeholder "DARMO-7K4PQ9", "Lanjut" button (disabled #8aab9b until 6+ characters), centred link "Ke beranda".
  - Mixed alignment inside one card: centred icon and link, left-aligned label and hint.
  - "Ke beranda" goes to `/trees`, which a signed-out person cannot use.
  - English for fresh visitors ("Have an invite code?", "Continue", "Go home").
- **`/join/DEMOF-SETUJU` signed out:**
  - Eyebrow "KAMU DIUNDANG", title "Demo Family" (Fraunces), "demo mengundangmu untuk bergabung sebagai **Penonton**. Admin akan mengonfirmasi sebelum Anda bergabung.", primary "Masuk untuk bergabung" (opens the *register* tab), hint "Daftar atau masuk dulu; kode ini kami simpan dan Anda akan kembali ke sini.".
  - There is no preview of the family: no people count, no founders, no generations. The share cover has all of that, and the summary endpoint exists.
  - The inviter is shown by username ("demo"); the share page uses the first name.
  - The page has no branding header and no explanation of what Silsilah is.
  - FCP is 424–460 ms even on the local production build, because nothing renders until the preview fetch resolves.
- **Signed in (as `citra`):**
  - "YANG MANA ANDA?" input "Ketik nama Anda". Typing "Citra" returns a match rendered as a full-width bordered button that looks like a second input, with no years, avatar or parents.
  - Hint "Pilih diri Anda jika sudah ada di pohon, supaya Anda bisa memperbarui data sendiri. Boleh dilewati.".
  - Link "Saya belum ada di pohon"; primary "Minta bergabung".
  - "Saya belum ada di pohon" opens a grey panel "TAMBAHKAN SAYA KE POHON": "Nama lengkap Anda", chips "Laki-laki" / "Perempuan", "Nama ayah atau ibu Anda", hint, link "Saya sudah ada di pohon". The pick-yourself input and its result stay visible above it, so two modes show at once. "Minta bergabung" is disabled (washed green) until a name is typed.
  - The preview API does not tell a user who already has a pending request (`citra`) that they are pending; the page offers to request again.
- **Invalid code:** "Undangan tidak tersedia" with English body "No invite with this code. Check the spelling with whoever sent it." and "Masukkan kode lain".
- **Phone:** the same card, full width minus 16 px margins, with 60 % of the screen empty below. No language toggle.

---

## 8. `/share/<token>` (the showcase)

Two links captured end to end: Demo Family (`c5182af8779f5531ab6771a873d3dad6`, 12 people, 4 generations) and Uji 1 · Poligami (`9843ad953b3256519ab5a6f8828517f2`, 15 people, 3 generations). No page or console errors.

### 8.1 Cover (`share-*-cover.png`, `-cover-fresh.png`)
- **First impression:** the most premium screen in the product. Full-bleed `--grad-hero` green, a faint 10 % white ghost-tree line drawing at right, cream Fraunces title (64 px desktop, 38.4 px phone), byline, three stats in Fraunces (12 / 4 / 1940), "BERAWAL DARI" founders with 44 px initial tiles and an italic gold ampersand, a gold CTA button (50 px tall, #e0c079, ink text) and a lock line. On phone the block is bottom-aligned (`align-items:flex-end` ≤560 px), which puts the CTA in the thumb zone (y≈740–797) with a full-width button. Good.
- **Copy (id):** "POHON KELUARGA", "Dibagikan oleh Dewi · Desember 2026", "orang / generasi / sejak", "BERAWAL DARI", "H. Bapak Rahman 1940 – 2015 & Hj. Ibu Siti ± 1943 – 2020", "Lihat pohon keluarga →", "Detail kerabat yang masih hidup dirahasiakan".
- **Problems:**
  - English for fresh visitors (the main audience).
  - The stats read "1940 / sejak", so the label sits under the number and the order inverts the natural "sejak 1940" (`.share-cover-stats div {flex-direction: column-reverse}`, `globals.css:2630`).
  - **Polygamy:** "BERAWAL DARI H. Abdullah & Hj. Siti Aminah" names only the first wife (`founders.slice(0, 2)`, `ShareCover.tsx:53`). Fatimah and Khadijah are silently dropped from the founding couple, a sensitive misrepresentation for poligami families.
  - The desktop cover uses only the left 40 % of the screen; the right side is an empty gradient plus the faint ghost tree. It could carry a real preview of the family (a mini tree from the real data, as the OG card already draws).
  - The autofocus ring on the CTA shows at load on desktop.
  - Small text contrast fails (section 3.4).
- **Motion:** opacity 0→1 over 0.5 s (`cover-in-0ms.png` is semi-transparent over the header, `-200ms` nearly opaque, `-600ms` final). Exit 0.38 s with `scale(1.02)`.

### 8.2 Tree after the cover (`share-*-tree.png`, `-reveal-*.png`)
- **Layout (Demo Family, desktop 87 %):**
  - Header: wordmark icon, "Demo Family / 12 orang · 4 generasi · Hanya-baca", search "Cari nama ⌘K", EN|ID pill, theme toggle, green text CTA "Buat pohon keluarga Anda →".
  - Floating top-left: view switcher "Garis keturunan | Semua | Leluhur | Keturunan" and the chip "Garis keturunan Bapak Rahman".
  - Left rail: generation pills "I 1940-an", "II", "III", "IV".
  - Minimap bottom left; zoom bar bottom centre-right (collapse-all, −, 87 %, +, fit, home, keyboard).
  - Right: 340 px floating panel.
- **Default person is arbitrary.** The panel opens on **Ahmad Rahman**, not the founder, because `start = root_person ?? main_root ?? people[0]` (`ShareView.tsx:67`). The API returns people alphabetically and both ids are null for this link. The tree's line is Bapak Rahman's, the panel is Ahmad's. For Uji 1 the alphabetical first is "Abdullah", the founder, by coincidence.
- **Cards** are 184×64 at 100 % (`lib/tree-layout.ts:4-5`): initials avatar (gender-tinted ring), name 13 px/600, sub 12 px.
  - For living people on a public link the sub is always "Masih hidup" (or "Living"), which carries no information. Ten of the 12 Demo cards say only "Masih hidup".
  - Deceased founders: "Mbah Kakung · 19…" and "Mbah Uti · ± 1943…" are **truncated** at 113 of the 161 px needed (audit `truncated`).
  - Founders get a 2 px gold ring; the selected card gets a green border and glow.
- **Marriages are nearly invisible.**
  - Couple connectors are about 14 px gold ticks between adjacent cards. Ahmad's two marriages (Nadia, ended 2001; Rina, current) look the same: no "cerai", no order, no dates.
  - Nadia–Ahmad and Ahmad–Rina sit as one row "Nadia · Ahmad Rahman · Rina · Dewi Rahman", with Dewi (Ahmad's sister) placed after Rina.
- **In-laws inside sibling bars.** Gita (Budi's wife, no parents in tree) sits between Budi and Citra directly under the Nadia–Ahmad children bar, so she reads as a sibling (`share-demo-desktop-person.png`, enlarged in `$S/public-capture/view/share-demo-desktop-person-crop.png`).
- **Adopted Fajar's drop is solid** (section 0, item 4).
- **Uji 1 (poligami, `share-uji1-desktop-tree.png`, 57 %):**
  - Row I is "Siti Aminah · Abdullah · Fatimah · Umar · Khadijah". Umar (Fatimah's late first husband) stands between Fatimah and Khadijah, and Khadijah is two cards away from her husband.
  - Long overlapping horizontal bars at y≈254 (x 132→995) make it hard to tell which mother each child belongs to.
  - Fatimah's panel timeline shows only "1946 Menikah" (Umar), not her marriage to Abdullah.
- **Text at default zoom** is unreadable on Uji 1 desktop (57 %: name 7.4 px) and on both phones (62 %: 8.1 px; after fit, 45 %: 5.9 px).
- **Empty canvas:** Demo desktop leaves about 30 % empty below; Uji 1 about 55 %, because fitting is width-bound.
- **Generation rail overlaps cards** when the tree is panned or zoomed, and at phone sizes always: "II 1940-an" over Aisyah (Uji 1 phone), "III" over Budi (Demo phone), "IV" over Hana (desktop after recentering on Rina, `share-demo-desktop-kin-rina.png`). The view switcher overlaps the top row when zoomed (`share-demo-phone-tree-zoom.png`, `share-uji1-desktop-tree-zoom.png`).
- **Recentering:** clicking a person recentres the camera (no screenshot of the transition was taken). On Uji 1, selecting Fatimah moves the whole tree to the vertical middle (y≈700 of 900) and leaves the top half empty (`share-uji1-desktop-person.png`).
- **Hover-dim after click** (section 0, item 12). The intentional hover highlight itself (`share-demo-desktop-tree-hover-ahmad.png`) is a nice feature: parents, spouses and children stay full, others drop to 0.32.

### 8.3 Person panel (desktop) and bottom sheet (phone)
- **Living person (Citra):** "C" tile (72 px), name in Fraunces, "Masih hidup", a grey notice "Detail pribadi kerabat yang masih hidup tidak ditampilkan di tautan publik.", ORANG TUA chips (Ahmad Rahman, Nadia), SAUDARA chips (Budi, Eka, Fajar), the kin card, "BAGIKAN PROFIL INI" with "Salin tautan" and "WhatsApp" (green), and the footer CTA.
  - Half and adopted siblings are not distinguished.
  - For living people the order falls back to name order: Eka's siblings show as "Fajar, Budi, Citra".
  - The panel for a living person is mostly chrome: three chips and a notice.
- **Deceased person (Fatimah, Abdullah):** a rich panel with name, nickname in quotes ("“Mbah Haji”"), "± 1920 – 1990", home "Pekalongan", a 4-dot timeline (1920 Lahir, 1942 Menikah, 1944 Anak pertama, 1990 Wafat), a fact table (Lahir "sekitar 1920, Pekalongan"; Wafat "21 Agu 1990, Pekalongan"; Dimakamkan "Makam Sapuro, Pekalongan"; Kampung asal "Pekalongan"), PASANGAN chips (Siti Aminah, Fatimah, Khadijah) and ANAK chips in birth order. The header has a warm gold-tinted gradient where living people's is green. This is the best content view in the product.
- **Phone sheet:** peek 176 px showing the avatar tile, name and "Masih hidup"; the expanded sheet covers about 75 % of the screen. The handle is a 388×22 px button. The kin card and share buttons sit lower and need scrolling on longer profiles.

### 8.4 "Bagaimana saya bersaudara dengan …?" (KinshipCard)
- **Ask state:** a gold-tint card (#f5ecd6, border #e8d9ad) with an icon, Fraunces question and hint "Pilih nama Anda sekali, setiap profil akan menjawabnya.".
- **Pick:** "Yang mana Anda?", input "Ketik nama Anda…" (typed "Cit"), result "Citra" with initials, link "Batal".
- **Answers recorded (me = Citra):**
  - Citra: "Ini Anda sendiri."
  - Rina: "Rina tidak punya hubungan darah dengan Anda di pohon ini."
  - Eka: "Eka adalah saudara perempuan Anda."
  - Gita: "Gita tidak punya hubungan darah dengan Anda di pohon ini."
  - Hana: "Hana adalah keponakan perempuan Anda."
- **Uji 1 (me = Hasan):**
  - Fatimah: "Fatimah adalah ibu Anda. Biasa dipanggil: Ibu"
  - Yusuf: "Yusuf adalah saudara laki-laki Anda."
  - Siti Aminah: "Siti Aminah tidak punya hubungan darah dengan Anda di pohon ini."
  - Zainab: "Zainab adalah saudara perempuan Anda."
- Each answer card repeats "Anda adalah Citra. Ganti" and the link "Keluarga Anda belum punya pohon? Mulai gratis →".
- Design is good: a warm card and a serif sentence answer. The content is what is missing: no step/half/in-law terms, no kakak/adik by age, and the regional "Biasa dipanggil" line appears only for direct relations.

### 8.5 Search palette
A centred command palette, "Bu" → "ORANG: Budi ↵, Ibu Siti ± 1943 – 2020", with an "Esc" key-cap. On phone it shows the same "Esc" key-cap and "↵" hint, which mean nothing on touch.

### 8.6 Share page performance (section 12)
- Dev: FCP 88–120 ms (loading state); cover at 960–1182 ms.
- Production, unthrottled: FCP 36–44 ms, cover at 946–978 ms.
- Production, throttled phone: FCP 940 ms, cover at **3,596 ms**.
- JS 213,888 B gzip (691,511 B decoded) in 13 files; fonts 188,176 B.
- The API `GET /api/share/<token>/` is called twice in dev (StrictMode) and once in production.

---

## 9. Blog `/blog` and article pages

Captured: `blog-*.png`, `blog-article-*.png`, `blog-article2-*.png`.

- **Index (desktop):**
  - Nav (wordmark, "Fitur", "Harga", "Blog", theme, "Masuk", "Mulai gratis").
  - Header eyebrow "BLOG", H1 "Cerita keluarga, adat, dan *leluhur*" with lede.
  - Category chips "Semua 5" (green filled), "Kisah keluarga 1", "Adat & kekerabatan 2", "Menelusuri leluhur 1", "Panduan Silsilah 1".
  - A lead article as a 600×400 placeholder panel (two green dots, one gold dot and a cross line on #e4efe8, clearly "no image") titled "Marga Batak dan Tarombo" with excerpt "Paragraf pembuka.".
  - A 3-column grid of kawung-like circle-pattern covers (green, brown, navy) and one more placeholder.
  - CTA band "Mulai pohon keluarga *Anda*" and footer with "IKUTI: RSS blog, English".
- **Article:**
  - Breadcrumb "Blog / Menelusuri leluhur", Fraunces title 54 px, dek, byline "Tim Silsilah · 1 Desember 2026 · 1 menit baca · 134 pembaca", 38 px share icons.
  - A 1120×560 cover of the same pattern; left sticky TOC "ISI ARTIKEL" with share icons; body in **Fraunces 18.4 px / 1.75**; gold list markers; gold blockquote rule.
  - End box "Bermanfaat? Bagikan ke grup keluarga…" with coloured platform buttons; "Baca juga" grid.
  - Reading quality is high; the serif body suits the content.
- **Issues:**
  - Placeholder content in this dataset: excerpt "Paragraf pembuka."; article 2's body duplicates article 1's ("Banyak keluarga baru sadar pentingnya silsilah ketika yang tertua mulai berpulang…").
  - The placeholder art reads as broken.
  - The covers are the same pattern three times in different colours, with no photography.
  - The header glow `.bl-header::before` is clipped by `.bl-header{overflow:hidden}` (`blog.css:9-10`), leaving a hard horizontal edge at y≈398. Pixel values jump from (241,243,238) to (246,245,240) at x=1300 (`$S/public-capture/view/blog-glow-edge-contrast.png`).
  - "English" sits under "Ikuti" (follow).
  - The Telegram button has white on #229ed9 at 3.02:1.
  - Phone: chips wrap to 3 rows; the byline wraps with "134 / pembaca" orphaned; no "Masuk" in the nav.
- **OG:** the article has its own card (`og-blog-article.png`); `/blog` has **no og:image**.

---

## 10. OG images and link previews

| Route | Status / time | Content |
|---|---|---|
| `/opengraph-image?…` and `/twitter-image` (ID) | 200, 96,785 B, 0.6 s | Forest gradient, gold-mark wordmark "Silsilah", italic Fraunces "Pohon keluarga yang dibangun bersama.", kicker "APLIKASI SILSILAH KELUARGA · BUATAN INDONESIA", faint 3-level dot tree top right |
| `/en/opengraph-image` | 200, 96,785 B | Same, "The family tree your relatives build together.", "ONLINE FAMILY TREE · MADE IN INDONESIA" |
| `/share/<demo>/opengraph-image` | 200, 72,190 B | "POHON KELUARGA", "Demo Family", "12 orang · 4 generasi · sejak 1940", a dot-and-line outline of the real structure (gold founders), footer "● localhost:3100" (domain) |
| `/share/<uji1>/opengraph-image` | 200, 77,637 B | "Uji 1 · Poligami", "15 orang · 3 generasi · sejak 1920". The outline draws the three wives as separate gold dots at the top right, disconnected from Abdullah's dot, with one line down. The poligami structure reads as broken |
| `/blog/<slug>/opengraph-image` | 200, 137,315 B, 1.1 s | "Silsilah · Blog", "MENELUSURI LELUHUR", title, "localhost:3100/blog · 1 menit baca", cover thumbnail right |
| `/blog` | no `og:image` | |
| `/login`, `/join/<code>` | root layout image | English title "Silsilah: Your family's story, beautifully mapped" and English description, with the ID image (alt "Pohon keluarga yang dibangun bersama.") |

- All OG routes returned 200 this time. STACK.md §7.2 documents intermittent 500s when the Google Fonts fetch in `lib/og-image.tsx:9-28` times out; not reproduced here.
- The share page metadata (`app/share/[token]/page.tsx:17-27`) has title "Pohon Keluarga Demo Family" and description "12 orang · 4 generasi · sejak 1940. Lihat siapa saja keluarga kita di Silsilah.". There is no `og:url`, and the image alt is the generic "Pohon keluarga di Silsilah".

---

## 11. Staff backoffice (`/staf`, `/staf/pohon`, `/staf/pengguna`)

Captured as `staf` (superuser), Indonesian UI.

- **Shell:**
  - Dark green 232 px sidebar: wordmark plus gold "STAF" tag; items Ringkasan, Pengguna, Pohon; groups "UANG" (Pembayaran, Pesanan cetak, Paket & langganan), "KONTEN" (Blog), "SISTEM" (Sistem & log).
  - Footer "staf · superadmin", "← Ke aplikasi", theme button.
  - The active item has a lighter green fill and a gold left bar.
  - Cream content area, Fraunces page titles.
- **Ringkasan:**
  - "Minggu, 13 Desember 2026"; period pills "7 hari | **30 hari** | 90 hari" (selected = black pill).
  - KPI cards "Pengguna baru 5", "Pohon aktif 10", "Orang ditambahkan 812", "Pendapatan Rp 0", each with "sebelumnya 0" in green regardless of direction.
  - Line chart "PENDAFTARAN PER HARI" (10 px axis labels).
  - "PERLU ANDA" checklist whose every row has a "Buka" button, even "Tidak ada transfer menunggu" and "Server sehat".
  - Funnel "CORONG PENDAFTAR 30 HARI TERAKHIR" (Daftar 5 → Membuat pohon 1 20 % → Mengisi ≥ 10 orang 1 20 % → Mengundang keluarga 1 20 % → Membayar 0 0 %).
  - "PAKET AKTIF" (Gratis 1 pohon, Keluarga 7, Warisan 1, Paguyuban 2000 1; Kuota Warisan 1 / 1.000; "Kelola paket →").
- **Pohon:**
  - "Ukuran dan aktivitas, tanpa isi"; filter pills "Semua 10" (black), "Berbayar 9", "Hampir batas Gratis" (no count), "Mode persetujuan 10", "Pemilik menghilang 60+ hari 0"; sort "Terbaru | Terbesar"; search "Nama pohon atau pemilik".
  - Table POHON / PEMILIK / ORANG / ANGGOTA / DIUBAH / PAKET, with plan badges: gold for Paguyuban/Warisan, grey for Gratis, green for Keluarga. "595 dari 2.000" and "16 dari 50" usage hints are helpful.
- **Pengguna:**
  - "Akun, cara masuk, pohon yang dimiliki dan diikuti"; pills "Semua 5", "Pemilik pohon 1", "Membayar 1", "Tidak aktif 90 hari", "Staf 1".
  - Search placeholder **cut off**: "Nama, username atau ema…".
  - Table PENGGUNA / MASUK LEWAT / POHON / TERAKHIR AKTIF / BERGABUNG / PAKET.
- **Phone (`staf-phone.png`):** the sidebar becomes a wrapping 3-row top nav with no wordmark; KPI cards go 2-up; usable.
- **Overall:** the most coherent "app" design of the captured surfaces. Inconsistencies: black selection pills, 10–10.5 px labels, "Buka" on empty states.

---

## 12. Performance

### 12.1 Dev server (what the stack serves; median of 3 cold loads per row, unthrottled, local)

| Page | Viewport | Requests | JS files | JS transfer / decoded | CSS | Fonts | FCP | LCP | Other |
|---|---|---|---|---|---|---|---|---|---|
| `/` | desktop | 28 | 20 | 858,653 / 3,916,606 B | 2 files, 27,348 / 149,688 B | 3, 188,176 B | 272 ms | 272 ms (h1) | TTFB 115, DCL 143, load 426, CLS 0 |
| `/` | phone | 28 | 20 | same | same | same | 188 ms | 188 ms (lede) | TTFB 100, load 358 |
| `/share/<demo>` | desktop | 28 | 21 | 915,895 / 4,363,944 B | 1, 22,182 / 124,191 B | 188,176 B | 88 ms (loading state) | 444 ms | cover visible at 960 ms; API called twice (StrictMode) |
| `/share/<demo>` | phone | 28 | 21 | same | same | same | 120 ms | 636 ms | cover at 1,182 ms |

The dev JS is dominated by `react-dom-client.development` (1.05 MB), the Next dev client (0.90 MB) and next-devtools (0.89 MB). Do not budget from these numbers.

### 12.2 Production build of the same commit (`next build`, standalone, gzip; median of 3 unless noted)

| Page | Viewport | Requests | JS (11–13 files) gzip / decoded | Doc gzip / decoded | CSS gzip / decoded | Fonts | FCP | LCP | Notes |
|---|---|---|---|---|---|---|---|---|---|
| `/` | desktop | 26 | 183,355 / 602,382 B | 19,949 / 94,573 B | 25,606 / 121,726 B | 188,176 B | 100 ms | 100 ms (h1) | 9 fetches (RSC link prefetches + catalog) |
| `/` | phone | 23 | same | same | same | same | 92 ms | 92 ms (lede) | |
| `/` | **phone, 4× CPU, 1.6 Mbps, 150 ms RTT** (2 runs) | 23 | same | | | | **1,084 ms** | **1,084 ms** | DCL 853, load 2,544 |
| `/share/<demo>` | desktop | 19 | 213,888 / 691,511 B | 5,133 / 15,931 B | 20,772 / 101,099 B | 188,176 B | 36 ms ("Memuat…") | 460 ms | cover at 946 ms |
| `/share/<demo>` | phone | 19 | same | | | | 44 ms | 484 ms | cover at 978 ms |
| `/share/<demo>` | **phone, throttled** (2 runs) | 19 | same | | | | **940 ms** | **3,132 ms** | **cover at 3,596 ms**; load 2,663 |
| `/blog` | desktop / phone | 42 / 37 | 181,341 / 596,170 B | 7,700 B | 28,066 B | 188,176 B | 60 ms | 60 ms | 6 images 109,369 B; 18 / 13 RSC prefetches |
| `/login` | both | 17 | 180,779 / 596,534 B | 5,647 B | 20,772 B | 188,176 B | 44–60 ms | 44–60 ms | LCP element is the "EN" pill |
| `/join/<code>` | both | 17 | 183,099 / 602,171 B | 4,275 B | 20,772 B | 188,176 B | **424–460 ms** | same | nothing paints until the preview API returns |

Largest production JS chunks (decoded / gzip): 234,538 / 73,386 B; 160,170 / 44,263 B; 105,081 / 33,413 B. The same three appear on every page; these are the framework plus shared app code. Fonts (188 KB) are the single largest asset class on every page and are preloaded everywhere, including `/join` and `/share`, which never use Fraunces italic above the fold. Landing CLS 0.

---

## 13. Opinion for the redesign (public and marketing surfaces)

### Keep
- **Palette core.** Deep evergreen #16563d / #0f3d2b as the brand fill, warm cream #f6f5f0, ink #1b1f1a, and brass as a sparing accent. The user likes the green, and it works in both themes. Consolidate the five golds into two: text-safe #8a6420 and fill #d8b566 or #e0c079, chosen once.
- **Fraunces for display** (large, weight 400, soft) with **Inter for UI**. The serif gives the heirloom feel; keep the italic accent as the one emphasis device.
- **The share cover concept**: name, byline, stats, founders, one big gold CTA, thumb-zone CTA on phone.
- The share reveal idea (rows rising, lines drawing), the hover family highlight, the deceased-profile panel (timeline plus facts), the KinshipCard interaction model, the privacy comparison cards, the final-CTA line "Tuliskan sekarang, *selagi mereka yang mengingat masih ada.*", and the blog reading layout (serif body, TOC).
- Server-rendered landing and blog, plus the OG card approach that draws the real structure.

### Change (concrete, for designers and plan writers)
1. **Language.**
   - Default to Indonesian (`id`) whenever `navigator.language` starts with "id", or for all public pages.
   - Set `<html lang>` from the real locale.
   - Show the ID/EN switch on every public page at every size.
   - Translate server error codes on the client; never show raw JSON.
   - Fix one voice per surface.
2. **Share page first paint.**
   - Server-render the cover from the summary that is already fetched for metadata.
   - Stream the tree after.
   - Make the cover exit and the tree entrance one continuous motion (no double exposure).
   - Open on the founders, or the shared person, not `people[0]`.
3. **Tree readability on phones.**
   - Never auto-fit below a readable floor: names at least 12 px on screen. Start zoomed to the founders' family or the shared person and let people pan.
   - Move the generation rail out of the card plane (a sticky left gutter with its own background, or labels in the row gaps).
   - Avoid opening the bottom sheet over the tree on first view.
4. **Tree semantics** (also for the editor):
   - Dashed adopted drops that survive `pathLength` (use `pathLength` only during the reveal, or non-normalised dash values).
   - Visible, labelled marriages: ordinal and status, for example "ke-1 · cerai 2001".
   - Co-wives adjacent to their husband.
   - In-laws outside the sibling bar.
   - Living people's sub-line showing something useful (generation, or "anak ke-2") instead of "Masih hidup" ten times.
5. **Landing.**
   - Show the real product (an actual share cover and tree on a phone frame) in the hero.
   - Put the demo above the fold on phones.
   - Add a compact menu and "Masuk" on phones.
   - Shorten to about 8–9 phone screens.
   - Add a sticky bottom CTA on phones after the hero.
   - Add real proof, and legal and contact links.
   - Align the pricing cards: fixed amount rows; the "per" label on its own line everywhere.
   - Give paid plans their own CTAs.
6. **Motion system.**
   - Define three durations (fast 150 ms, base 250 ms, slow 450 ms) and two easings (`--ease-out` cubic-bezier(0.16,1,0.3,1) for entrances, standard for state changes).
   - Add a restrained hero entrance (H1 lines and the demo nodes drawing in, staggered about 60–80 ms).
   - Use scroll reveals only for the demo and the share mock.
   - Keep reduced-motion overrides.
   - Remove hover-dim persistence after clicks.
7. **Join flow.**
   - Turn `/join/<code>` into a mini share cover: the family name, the inviter's first name, a people count, and the founders.
   - Make the "Masuk untuk bergabung" label match where it goes, and offer both "Masuk" and "Daftar".
   - Make name matches look like choices (avatar, years, parent names).
   - Give `/join*` links a proper WhatsApp preview (family name plus "Undangan bergabung").
8. **Contrast.**
   - Tree lines at least 3:1 (for example #a39a86 or darker on #f6f5f0).
   - Cover small text at 80 %+ opacity.
   - Female avatar initials on #a35a41 or darker.
   - Card borders at least #d4cec0.
9. **Brand.** Decide "Silsilah" vs "Jejak Silsilah" and apply it everywhere: wordmark, `SITE_NAME`, OG, titles, footer legal line.

---

## 14. Appendix: how this was captured (re-runnable)

Scripts (Python 3.9 + Playwright 1.44, run from `$S/public-capture/`):
- `lib_cap.py`: context factory (viewports, locale, UA, localStorage init, dev-badge hiding), `settle`, `shot`, and the in-page `AUDIT_JS`. The audit reports overflow beyond the viewport, text-size histogram, text under 12 px, contrast of text against the computed background, ellipsis truncation, tap targets under 24/44 px, typography of key selectors, loaded fonts and running animations. Contrast results for text over gradients (the share cover, the login hero) are flagged with `bgImage` and are not trustworthy; section 3.4 recomputes those pairs by hand.
- `cap_landing.py [pages|hero]`: landing, `/en`, demo and pricing states, hero frames with pixel diffs.
- `cap_auth.py [login|join|joinbad]`: login, register, error, join, invite (signed out and signed in as `citra`), invalid code.
- `cap_share.py [demo|uji1]`: share flow per token (cover fresh and id, cover-in and reveal frames, tree, zoom, person, sheet, kin, search).
- `recap_demo_tree.py`: clean desktop tree plus the deliberate hover state.
- `cap_misc.py [og|blog|staf|adopt]`: OG fetch (with retries), blog, staff, 2× adopted-drop crop plus computed dash style.
- `cap_metrics.py`: dev metrics. `cap_metrics_prod.py`: production metrics, including the throttled phone runs. It needs the scratch production server, which is stopped; rebuild with `cd $S/public-capture/prod/frontend && NEXT_PUBLIC_API_BASE=http://localhost:8100/api npx next build`, copy `.next/static` and `public` into `.next/standalone`, then start `node .next/standalone/server.js` with `PORT=3198 HOSTNAME=127.0.0.1 API_INTERNAL_URL=http://localhost:8100/api`.
- `slice.py <png> <height> [per-sheet]`: slices long pages into `shots/current/public/slices/` and builds viewing sheets in `$S/public-capture/view/`.

Data:
- `$S/public-capture/data/*.audit.json`: one per captured state.
- `landing-hero.json`: frame timings, animations, diffs.
- `share-demo.json`, `share-uji1.json`: cover texts, zoom levels, panel text, all kinship answers.
- `auth-*.json`, `misc-*.json`: OG fetch results, adopted-path computed style, staff texts.
- `metrics-*.json`: dev and production runs, with per-request detail.

Repos: `familylineage` `git status --porcelain` is still only `?? frontend/AGENTS.md`. The sibling repos were not opened for writing. Their own existing changes were seen but not touched: `dearguest` has `M docker-compose.yml`, `M frontend/vite.config.js`, `?? shots/`, `?? "Existing icons upload request.zip"`; `nusantara-academy` has `?? docs/`. The scratch production server on :3198 was started and stopped by this stage; port 3198 is closed.
