# Phase 06: Landing, SEO, OG images, legal: the static marketing site

**Goal.** Rebuild `/` and `/en` as the static, server-rendered landing of DECISIONS §11.14 and spec-landing: the
real tree of "Contoh · Keluarga Besar Rahman" drawn by the phase 02 renderer in the hero, Citra centred and Dewi
selected, the two kinship lines computed at build time from the phase 05 kinship engine; every section of BOARDS §4
in Indonesian and English, with copy only in `lib/landing-copy.ts`, prices only from a generated
`lib/catalog.json`, one filled button per screen and no scroll motion. Split the app into the route groups `(id)`,
`(en)` and `(app)` so the landing renders `○` (static) with no app runtime, add the shared `public` header and
footer, the eight legal routes with `{{OWNER_…}}` placeholders that block production until the owner supplies them,
the global 404, the landing's metadata, JSON-LD, sitemap and OG cards (Literata digits, flat deep green).

- **Depends on:** phases 00 to 05 merged on `main` (CONTRACTS §1: `SiteHeader` focused, `lib/og-image.tsx`
  `ogCard`, `lib/og-fonts/`, `lib/og-tokens.ts`, `lib/kin-path.ts`, `lib/kin-words.ts`, `lib/family-title.ts`,
  `GATES.kinAffinal` from 05; `TreeScene`, `lib/tree-layout.ts`, `lib/ranks.ts`, `lib/tree-lines.ts`,
  `lib/tree-words.ts`, `lib/card-fit.ts` from 02; tokens, fonts, primitives, brand, `lib/locale.ts`,
  `lib/motion.ts`, the QA kit and seed from 00).
- **Branch:** one branch and one PR per part (CONTRACTS §1 "Split phases"), in this order, each started from a `main`
  that contains the part before it: A `redesign/06-landing-seo-og-legal` · B `redesign/06-hero` · C
  `redesign/06-landing-sections` · D `redesign/06-legal-seo`. Never commit or push to `main`.
- **Files touched:**
  - New: `frontend/app/(id)/layout.tsx`, `frontend/app/(en)/layout.tsx`, `frontend/app/(id)/blog/layout.tsx`,
    `frontend/app/global-not-found.tsx`; the legal pages `frontend/app/(id)/{privasi,ketentuan,pengembalian-dana,kontak}/page.tsx`
    and `frontend/app/(en)/en/{privacy,terms,refunds,contact}/page.tsx`; `frontend/components/landing/{HeroTree,
    HeroTreeIsland, MiniTree, StructureVignettes, HowSteps, FamilySection, PrivacySection, KinshipSection, HeritageSection,
    PricingSection, FaqSection, FinalBand, MenuSheet, Dock, AuthState, Footer, LegalPage, parts}.tsx`; `frontend/components/billing/PlanCompare.tsx`;
    `frontend/components/chrome/PublicHeader.tsx`;
    `frontend/lib/{catalog.json, catalog-data.ts, prices.ts, landing-fixture.ts, legal-copy.ts, legal.ts}`;
    `frontend/lib/{prices, landing-copy, landing-fixture, legal}.test.mjs`; `frontend/scripts/check-owner-values.mjs`;
    `backend/billing/management/commands/export_catalog.py`; `backend/billing/tests/test_catalog_export.py`;
    `docs/redesign/shots/06/**`.
  - Moved (`git mv`, contents changed only where a task says): `frontend/app/layout.tsx` → `frontend/app/(app)/layout.tsx`;
    `frontend/app/{trees, share, join, login, pay, checkout, staf, qa}/**` and `frontend/app/error.tsx` →
    `frontend/app/(app)/…`; `frontend/app/{page, opengraph-image, twitter-image}.tsx` and `frontend/app/blog/**` →
    `frontend/app/(id)/…`; `frontend/app/en/**` → `frontend/app/(en)/en/**`.
  - Changed: `frontend/components/landing/{Landing.tsx, landing.css, JsonLd.tsx}`,
    `frontend/components/chrome/SiteHeader.tsx` (adds `public`), `frontend/components/blog/{BlogChrome.tsx, blog.css}`,
    `frontend/lib/{landing-copy.ts, seo.ts, site.ts, og-image.tsx}`, `frontend/lib/{login-next, register}.test.mjs`, `frontend/app/sitemap.ts`, `frontend/next.config.js`, `frontend/proxy.ts` (only if Task 1.3 step 6 finds a gap),
    `frontend/qa/routes.mjs`, `frontend/Dockerfile.prod`, `.github/workflows/ci.yml`.
  - Removed: `frontend/components/landing/{KinDemo.tsx, Pricing.tsx, LangSwitch.tsx, AuthLinks.tsx}` (Task 8).
- **Size:** L, about four sessions (one per part), 13 commits. Part A: Tasks 1-4. Part B: Tasks 5-6. Part C:
  Tasks 7-8. Part D: Tasks 9-13.

**What does not change here:** no app route changes behaviour: `trees`, `share`, `join`, `login`, `pay`,
`checkout`, `staf` and `qa` only move into `app/(app)/` with their code as phases 00-05 left it (phase 07 rebuilds
the pages). The blog moves into `(id)` and gets the shared `public` header and footer, but its body, its CSS and
its OG image stay as they are until phase 09. The backend changes only by `export_catalog` and its test. No
`CLAUDE.md` edit: the route-group, landing and noindex lines arrive with CLAUDE-SECTION Part 3 in phase 09
(CONTRACTS §10), so until then CLAUDE.md's "Landing page & SEO" line about which landing parts are client
components is out of date (the islands are now `HeroTreeIsland`, `AuthState` and `Dock`; the pricing switch is
CSS only and the language switch is two links). Expected to look unfinished: until
Part C's Task 8 the old landing still renders; from Part C to Part D the new landing has no legal links in its footer,
no "Hubungi kami" links and no "Cara bayar." note (their pages and the owner-values check arrive together in Part D, so
no placeholder reaches production between the parts); and at the end of the phase, by design: FAQ item 8
(payment) is absent, the pricing note "Cara bayar." (added by Part D) shows `{{OWNER_PAYMENT_METHODS}}`, the legal pages show their
`{{OWNER_…}}` placeholders under a draft banner and their footer links are hidden in local and QA builds, the
hero's secondary link is "Lihat cara kerjanya" (no showcase tree yet, §10 #18), Gita's hero line is the
no-affinal-words fallback until phase 08 sets `GATES.kinAffinal`, and there is no testimonials section.

## Before you start

Read, in this order: `CLAUDE.md`; `frontend/AGENTS.md`; `docs/redesign/README.md`; `docs/redesign/CONTRACTS.md`
(all; it wins on names); this file (all four parts, even when you execute one); then:
- `docs/redesign/DECISIONS.md` §3.1, §4.5, §4.6, §5.5, §5.6, §5.7, §6.1, §6.2, §6.3, §7.2, §7.3, the "First
  reveal" row of §7.4, §7.5, the OG bullet of §9.1, §10 (rows 7, 17, 18, 19, 20, 21, 22, 23), §11.1 (the
  spec-landing and spec-pages rows), §11.8, §11.14, §11.16, §11.18, §11.19, §11.20, §11.21, §11.23, §11.24, §11.26,
  §11.28, §11.29, §11.30, §12.7, §12.11, §12.12, §12.16 (StateScreen titles), §12.17 (first frames, the fluid Landing
  board), §12.18 (Landing-akhir).
- `docs/redesign/specs/spec-landing.md` (all; every heading marked VOID or PARTLY VOID is replaced as DECISIONS
  §11.1 says, and this file repeats every value you need), `docs/redesign/specs/spec-pages.md` §0.1 (`public`
  variant), §1.12, §1.14, §5.
- `docs/redesign/reference/canvas/BOARDS.md` §0.7, §1 (fixtures), §4 (Landing, Landing-akhir, Landing-phone, OG), §12
  rows G7, G9, G14, G15, G16, G29; the renders `docs/redesign/reference/boards/{Landing,Landing-akhir,Landing-phone,OG}.jpg`.
  The final board markup is in `docs/redesign/reference/canvas/{Landing,Landing-akhir,Landing-phone,OG}.dc.html`: where it
  and BOARDS §4's prose differ in a size or a gap, the markup is right and this file already repeats it (section rhythm
  64, pricing 2 x 2, phone hero tree 222 tall).
- `docs/redesign/reference/kit/RECIPES.md` sections 1 (Button), 5 (Segmented control), 8 (Tag), 10 (Status pill),
  15 (Menu and popover), 16 (Card), 29 (Empty state and the GarisKeluarga fragment), 30 (Mark and wordmark) and
  "Public header link".
- `docs/redesign/reference/engine/ENGINE.md` "API".
- **`docs/redesign/reference/landing/`: the code of this phase**, written and checked with the plan: `lib/` (copy,
  prices, fixture, legal copy, with their tests), `components/` (every landing, header, footer and legal component),
  `landing.css`, `scripts/check-owner-values.mjs`. The tasks copy these files to their places. They passed a strict
  type check and their tests, and at 1440 the rendered page was 9,091 px tall against the canvas's 9,108; but the
  phase 00-05 modules they import were stand-ins then. When a real module differs from what a file expects (a prop, a
  type, a class), adapt the file, keep the result, and say so in the PR description.
- Next.js 16 docs in `frontend/node_modules/next/dist/docs/`: `01-app/03-api-reference/03-file-conventions/route-groups.md`,
  `…/03-file-conventions/layout.md` (root layouts), `…/03-file-conventions/not-found.md` (`global-not-found.js`),
  `…/03-file-conventions/01-metadata/opengraph-image.md`, `…/01-metadata/sitemap.md`,
  `01-app/03-api-reference/04-functions/generate-metadata.md`, `…/04-functions/generate-viewport.md`,
  `01-app/01-getting-started/11-css.md` ("Ordering and Merging"), `01-app/01-getting-started/14-metadata-and-og-images.md`,
  `01-app/02-guides/json-ld.md`, `01-app/02-guides/preventing-flash-before-hydration.md`.
- Before Task 4: `deploy/SHARED-VPS.md` (Task 4 edits `.github/workflows/ci.yml` and `frontend/Dockerfile.prod`).

Branch and baseline (Part A; Parts B to D run the same block with their own branch name, from a `main` that contains
the part before):

```bash
git checkout main && git pull
git checkout -b redesign/06-landing-seo-og-legal
cd frontend && npm ci && npm test && npm run typecheck && npm run build   # all pass on main
cd ../backend && ../backend/.venv/bin/python manage.py test               # passes on main
cd ../frontend && QA_PHASE=05 npm run qa                                  # ends with "Gate passed."
```

Before-screenshots (lead ruling 4, CONTRACTS §9.3): the rows this phase owns do not exist on `main`, so add them
first, then shoot the old pages:
1. Append the eleven rows of the table in Task 1.3 step 8 to `frontend/qa/routes.mjs` (exact ids, paths, accounts, themes,
   `from` 6), in the format of the rows already there. They are committed with Task 1.
2. `cd frontend && QA_PHASE=06 npm run qa -- --before --only landing-id,landing-en,not-found` (screenshots only,
   into `frontend/qa/out/before/`; the legal routes do not exist yet, so they are not shot), then `QA_PHASE=06 npm run
   qa -- --copy-shots --before --only landing-id,landing-en,not-found` (into `docs/redesign/shots/06/before/`). Part A
   commits them with Task 1, because `main` no longer has the old landing when Part D takes the after-shots.

**Rules that bite in this phase:**

- **The gate level per part.** Until Task 8 removes the old landing and Task 11 rewrites the landing OG files, the
  static checks fail at `QA_PHASE=06` by design (`LEGACY_FILES`: `components/landing/landing.css`,
  `lib/landing-copy.ts` for `register`, `app/opengraph-image.tsx`, `app/twitter-image.tsx`,
  `app/en/opengraph-image.tsx`, `app/en/twitter-image.tsx`; `LEGACY_LOCAL` `--lp-*`). So: before every commit run
  the commit check (`cd frontend && npm test && npm run typecheck && npm run build`; plus `python manage.py test
  billing` in `backend/` when the commit touches `backend/`); at the end of Parts A, B and C run `QA_PHASE=05 npm run
  qa` (must end with "Gate passed.": nothing main enforces may regress); from Task 12 on run `QA_PHASE=06 npm run
  qa`, which must end with "Gate passed." before Task 13 and the PR. Never change `ENFORCE_FROM`, a route's
  `from`, `LEGACY_FILES`, `LEGACY_LOCAL` or `EXEMPT` (CONTRACTS §9.3 rule 2).
- **Multiple root layouts.** After Task 1 there is no `app/layout.tsx`; `(id)`, `(en)` and `(app)` each render
  their own `<html>` and `<body>`. A URL must resolve in exactly one group (route-groups.md, "Conflicting paths"):
  `/en` lives only in `(en)`, `/` only in `(id)`. Crossing between groups is a full page load (accepted,
  route-groups.md "Full page load"). Global CSS goes only into layouts (CONTRACTS §2.1); no landing component
  imports a `.css` file after Task 8.
- **No dynamic API in the marketing groups.** `headers()`, `cookies()`, `searchParams`, `connection()` or a
  `no-store` fetch anywhere under `(id)` or `(en)` (layout, page, component) turns `/` dynamic and fails
  `budget-landing` (`○ /` and `○ /en` must stay in the build output). The blog's own `revalidate` settings stay as
  they are. Read the locale from the route (`"id"` in `(id)`, `"en"` in `(en)`), never from a header.
- **No app runtime on the landing.** Nothing under `(id)` or `(en)` mounts `Providers`, `I18nProvider`,
  `FeedbackProvider` or imports `lib/i18n*.ts`, `lib/api.ts` or `lucide-react` into a client component (icons in
  server components are fine: they render as inline SVG). `budget-landing` fails on 1 byte of `lib/i18n*`. The
  three islands (`HeroTreeIsland`, `AuthState`, `Dock`) together stay under 10 KB gzip.
- **Always light.** The `(id)` and `(en)` root `<html>` and `app/global-not-found.tsx` carry `data-theme="light"`
  and no theme script (CONTRACTS §2.5). There is no theme control anywhere on the landing, the legal pages or the
  404 (BOARDS §4: the spec's "Tema" row and footer switch are removed).
- **Motion on the landing** is only: the hero's first reveal (once per session, `silsilah_reveal_/`, ≤ 600 ms),
  the hero selection (160) and sentence swap (opacity 160), the menu sheet open and close, the FAQ icon rotation
  (160), the pricing switch colour (160). No section fade-ups, no `IntersectionObserver` reveals, no
  `RevealOnce.tsx`, no `data-reveal`, no `js-*` session keys, no "Putar ulang", no count-up, no animated dock
  (DECISIONS §7.3, BOARDS §4, CONTRACTS §11.2). The H1, lede, buttons and the hero card frame are opaque in the
  first frame.
- **Copy and numbers.** Every visible string of the landing comes from `COPY` in `lib/landing-copy.ts` (or is a
  name from the fixture, or a kinship word computed from `lib/kin-words.ts`); no "Rp " followed by a digit and no
  price or limit is typed in it (prices come from `lib/catalog.json` through `lib/prices.ts`). Roles are "Pemilik",
  "Kontributor", "Pembaca" in Indonesian; never "penonton", "kamu", "-mu" or the bare word "editor" in an Indonesian
  string (`register` test). No "Natal", no slash in call terms ("Tante, Bibi"), no italic, no uppercase.
- **Prices module stays pure.** `lib/prices.ts` is imported by `node --test`, so it imports no JSON and no `@/`
  path (CONTRACTS §4). Only `lib/catalog-data.ts` imports `./catalog.json`. Regenerate `catalog.json` with
  `python manage.py export_catalog`; never edit it by hand.
- **The hero draws with the app's renderer.** Use `TreeScene` (phase 02) with `GEOMETRY_COMPACT` output; do not
  hand-place cards or invent lines (`HeroTree` draws them with phase 02's `TreeLines`). The kinship words come from `kinPath` / `kinTerm` / `kinCallTerms` (phase 05);
  only the sentence frame and the "-nya" detail are landing code (Task 6). A test fails the build if any of the nine
  Indonesian lines differs from BOARDS §4.1.
- **Placeholders.** Write `{{OWNER_…}}` placeholders exactly as Task 4 lists them; never invent legal text, a
  contact address, a payment method or a testimonial. Never replace one with a real value before Part D:
  `legalReady()` would then show footer links to pages that do not exist yet. `voices.items` stays `[]` and its section is not rendered.
- **Privacy.** The dev database holds real families: never use it for fixtures, screenshots or examples. Only the
  fictional Rahman family of BOARDS §1 and `seed_demo` appear anywhere in this phase.
- **No icons or handlers across the server boundary.** `components/ui/Button.tsx` may be a client component, and a
  server component cannot pass it a lucide icon (a function). Landing, legal and footer markup therefore uses plain
  `<a className="btn …">` elements with the lucide icon as a child (server components render it to inline SVG). Plain
  `<a>` also avoids `next/link` prefetches: every link that leaves the marketing pages crosses a root layout and is a
  full load anyway.
- **Phone H1.** The landing H1 is the display role (`.display`, `--t-display`, 40 px at 390), not the page-title
  h1 role whose phone size §12.7 fixes at 28/34. Use the `.display` class from `tokens.css`.

---

# Part A: route groups, catalog, copy and legal text

- **Depends on:** phases 00-05 on `main`.
- **Branch:** create `redesign/06-landing-seo-og-legal` from an up-to-date `main` (Before you start).
- **Files touched:** Tasks 1-4 "Where".
- **Size:** M, one session, 4 commits. Ends with `QA_PHASE=05 npm run qa` → "Gate passed.", then push and open the PR
  (title `redesign phase 06 A: route groups, catalog, landing and legal copy`).
- **What a visitor sees:** nothing new except the 404 page.
- **Resume rule:** run `git log --oneline main..HEAD`; a task whose commit subject (Commits section) is listed is
  done; continue with the first one that is not. Uncommitted changes from a stopped session stay in the working
  tree: finish that task and check its acceptance before committing.

## Task 1: Route groups, static marketing layouts and the global 404 (commit 1)

### 1.1 What

spec-landing F6 and CONTRACTS §8.3: three root layouts. `(app)` is today's root layout (as phase 00 left it:
`Providers`, the `headers()` locale, `THEME_SCRIPT`), unchanged in behaviour, for every app route. `(id)` and
`(en)` are new static layouts with `<html lang>` fixed by the group, always light, no providers. `/` and `/en`
become `○` in the build output. Unmatched URLs get `app/global-not-found.tsx` (Indonesian, HTTP 404). The eleven
QA rows of this phase are committed here (they were added for the before-shots).

### 1.2 Where (paths)

- Moved: `frontend/app/layout.tsx` → `frontend/app/(app)/layout.tsx`; `frontend/app/error.tsx` →
  `frontend/app/(app)/error.tsx`; `frontend/app/{trees,share,join,login,pay,checkout,staf,qa}` →
  `frontend/app/(app)/…`; `frontend/app/{page,opengraph-image,twitter-image}.tsx` and `frontend/app/blog` →
  `frontend/app/(id)/…`; `frontend/app/en` → `frontend/app/(en)/en`.
- New: `frontend/app/(id)/layout.tsx`, `frontend/app/(en)/layout.tsx`, `frontend/app/global-not-found.tsx`.
- Changed: `frontend/next.config.js`, `frontend/qa/routes.mjs` (rows), `frontend/lib/login-next.test.mjs` (one import),
  `frontend/proxy.ts` (only if step 6 finds a gap).
- Stay at the root of `frontend/app/`: `global-error.tsx`, `robots.ts`, `sitemap.ts`, `globals.css`, `tokens.css`,
  `tokens-legacy.css`, `ui.css`, `fonts.ts`, `fonts/`.

### 1.3 How

1. Move with `git mv` so history follows the files:

   ```bash
   cd frontend/app
   mkdir -p "(app)" "(id)" "(en)"
   git mv layout.tsx "(app)/layout.tsx"
   git mv error.tsx "(app)/error.tsx"
   for d in trees share join login pay checkout staf qa; do git mv "$d" "(app)/$d"; done
   git mv page.tsx "(id)/page.tsx"
   git mv opengraph-image.tsx "(id)/opengraph-image.tsx"
   git mv twitter-image.tsx "(id)/twitter-image.tsx"
   git mv blog "(id)/blog"
   git mv en "(en)/en"
   ls
   ```

   `ls` must print exactly `(app) (en) (id) fonts fonts.ts global-error.tsx globals.css robots.ts sitemap.ts
   tokens-legacy.css tokens.css ui.css` (plus `global-not-found.tsx` after step 7). Any other route folder or
   `page.tsx`/`route.ts` still at the root is an app route: move it into `(app)` the same way and name it in the PR
   description.
2. In `(app)/layout.tsx` change only the relative imports (`./globals.css` → `../globals.css`, `./tokens.css` →
   `../tokens.css`, `./tokens-legacy.css` → `../tokens-legacy.css`, `./ui.css` → `../ui.css`, `./fonts` →
   `../fonts`). If its `metadata.title` is not `{ default: "Jejak Silsilah · Pohon keluarga besar Anda", template:
   "%s · Jejak Silsilah" }` (DECISIONS §6.1), set it to that. Nothing else in the file changes. Then
   `grep -rn 'from "\./\|import "\./' "app/(app)" "app/(id)" "app/(en)"` and fix any other relative import that
   pointed outside its folder (there were none on `main` when this plan was written). Files outside `app/` import moved
   files too: in `lib/login-next.test.mjs` (phase 05) change `../app/login/next.ts` to `../app/(app)/login/next.ts`, then run
   `grep -rnE "\.\./app/|@/app/" lib components qa` and correct every path that moved (`../app/tokens.css` and the other files
   that stay at the root of `app/` are right as they are).
3. Create `frontend/app/(id)/layout.tsx`. Copy the `icons`, `manifest`, `appleWebApp` and `formatDetection` fields
   of `(app)/layout.tsx`'s `metadata`, and its `viewport` export with only the light theme colour (`#EDF1E7`,
   DECISIONS §6.2; take the value from the same constant `(app)/layout.tsx` uses, because hex literals are banned in
   `.tsx`, CONTRACTS §2.6):

   ```tsx
   import type { Metadata, Viewport } from "next";
   import { fontVariables } from "../fonts";
   // Order as CONTRACTS §2.1. globals.css and tokens-legacy.css serve the old landing only; Task 8 removes both lines.
   import "../globals.css";
   import "../tokens.css";
   import "../tokens-legacy.css";
   import "../ui.css";
   import "@/components/tree-view/tree.css";
   import "@/components/landing/landing.css";
   import { SITE_NAME, SITE_URL } from "@/lib/site";

   export const metadata: Metadata = {
     metadataBase: new URL(SITE_URL),
     applicationName: SITE_NAME,
     title: { default: "Jejak Silsilah · Pohon keluarga besar Anda", template: "%s · Jejak Silsilah" },
     // icons, manifest, appleWebApp, formatDetection: copied from (app)/layout.tsx
   };

   export const viewport: Viewport = { /* copied from (app)/layout.tsx, light theme colour only */ };

   /** Root layout of the Indonesian marketing pages: the landing, the blog, the Indonesian legal pages.
    * Static: no headers(), no providers, always light (DECISIONS §3.1). */
   export default function IdRootLayout({ children }: { children: React.ReactNode }) {
     return (
       // suppressHydrationWarning: the hero script and AuthState set attributes on <html> before hydration (Tasks 5, 6).
       <html lang="id" data-theme="light" className={fontVariables} suppressHydrationWarning>
         <body>{children}</body>
       </html>
     );
   }
   ```

4. Create `frontend/app/(en)/layout.tsx`: the same file with `lang="en"` and the function named `EnRootLayout`
   (doc comment: "Root layout of the English marketing pages: `/en` and the English legal pages."). The title
   default and template are the same strings (every `(en)` page sets its own title).
5. `frontend/next.config.js`: add `experimental: { globalNotFound: true },` to `nextConfig`
   (`03-file-conventions/not-found.md`, "global-not-found.js").
6. `frontend/proxy.ts`: confirm it sends `x-silsilah-lang: id` for `/privasi`, `/ketentuan`, `/pengembalian-dana`
   and `/kontak` and `en` for `/en/**` (CONTRACTS §7.1). If the four Indonesian paths are missing, add them to the
   Indonesian list. Nothing in `(id)` or `(en)` reads the header.
7. Create `frontend/app/global-not-found.tsx` (spec-pages §1.12; Task 5 adds the public header and footer):

   ```tsx
   import type { Metadata } from "next";
   import { fontVariables } from "./fonts";
   import "./tokens.css";
   import "./ui.css";
   import "@/components/landing/landing.css";
   import Button from "@/components/ui/Button";
   import StateScreen from "@/components/ui/states/StateScreen";
   import Wordmark from "@/components/brand/Wordmark";

   const T = {
     title: "Halaman tidak ditemukan",
     body: "Tautan ini mungkin salah ketik, sudah dipindahkan, atau dihapus.",
     home: "Ke beranda",
     trees: "Buka Pohon saya",
     blog: "Baca blog",
   };

   export const metadata: Metadata = {
     title: { absolute: `${T.title} · Jejak Silsilah` },
     robots: { index: false, follow: false },
   };

   /** Every unmatched URL (multiple root layouts need it, not-found.md). Indonesian, always light. */
   export default function GlobalNotFound() {
     return (
       <html lang="id" data-theme="light" className={fontVariables}>
         <body>
           <header className="ld-404-bar"><Wordmark href="/" /></header>
           <main id="isi" className="page-narrow">
             <StateScreen
               title={T.title}
               body={T.body}
               actions={
                 <>
                   <Button variant="filled" href="/">{T.home}</Button>
                   <Button variant="text" href="/trees">{T.trees}</Button>
                   <Button variant="text" href="/blog">{T.blog}</Button>
                 </>
               }
             />
           </main>
         </body>
       </html>
     );
   }
   ```

   Append to `frontend/components/landing/landing.css` (a new block at the end, kept by Task 8):

   ```css
   /* 404 bar until Task 5 puts the public header here (DECISIONS §11.8: 56, 64 from 1024) */
   .ld-404-bar { display: flex; align-items: center; min-height: var(--h-topbar); padding: 0 var(--page-pad); background: var(--surface); border-bottom: 1px solid var(--border); }
   ```

   The EN copy of spec-pages §1.12 is not used: the 404 is Indonesian, like the default locale (CONTRACTS §7.1).
8. `frontend/qa/routes.mjs`: the eleven rows you appended for the before-shots stay; check them against this table
   (CONTRACTS §9.5; no `skip` entries; signed out; light theme only; `from` 6):

   | Id | Path | Expect |
   |---|---|---|
   | `landing-id` | `/` | 200 |
   | `landing-en` | `/en` | 200 |
   | `legal-privasi` | `/privasi` | 200 |
   | `legal-ketentuan` | `/ketentuan` | 200 |
   | `legal-pengembalian-dana` | `/pengembalian-dana` | 200 |
   | `legal-kontak` | `/kontak` | 200 |
   | `legal-en-privacy` | `/en/privacy` | 200 |
   | `legal-en-terms` | `/en/terms` | 200 |
   | `legal-en-refunds` | `/en/refunds` | 200 |
   | `legal-en-contact` | `/en/contact` | 200 |
   | `not-found` | `/tidak-ada` | 404 (in the field the existing rows use for an expected status) |

   Rows with `from` 6 are not run by `QA_PHASE=05`, so the legal rows do not fail while their pages are missing.

### 1.4 Acceptance

- `test ! -e frontend/app/layout.tsx && test -e "frontend/app/(app)/layout.tsx"` succeeds.
- `grep -rn "headers()\|cookies()\|connection()\|no-store" "frontend/app/(id)" "frontend/app/(en)"` prints nothing.
- The `npm run build` route table lists `○ /` and `○ /en`.
- With the QA stack running: `curl -sI http://127.0.0.1:3200/ | grep -i "cache-control"` shows no `no-store`;
  `curl -s http://127.0.0.1:3200/ | grep -o '<html[^>]*>'` contains `lang="id"` and `data-theme="light"`; the same
  for `/en` contains `lang="en"`; `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3200/tidak-ada` prints
  `404` and `curl -s http://127.0.0.1:3200/tidak-ada | grep -c "Halaman tidak ditemukan"` prints at least 1.
- Signed in as `demo`, `/trees`, `/trees/{tree}`, `/share/contoh-rahman`, `/login`, `/join` and `/blog` render as
  before the move (manual, 1 minute).

### 1.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build | tee /tmp/build-06.txt
grep -E "^. ○ /$|○ /$|○ /en$" /tmp/build-06.txt     # both lines present
npm run qa:stack &                                 # QA backend 8200 + Next 3200; stop it when done
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3200/tidak-ada   # 404
```

## Task 2: Catalog export and prices (commit 2)

### 2.1 What

spec-landing F4, DECISIONS §11.29: `manage.py export_catalog` writes `frontend/lib/catalog.json` from
`billing/plans.py`, a backend test keeps the two equal, and `lib/prices.ts` turns the catalog into the strings that
pages show. Nothing on screen changes yet.

### 2.2 Where (paths)

New: `backend/billing/management/commands/export_catalog.py`, `backend/billing/tests/test_catalog_export.py`,
`frontend/lib/catalog.json` (generated), `frontend/lib/catalog-data.ts`, `frontend/lib/prices.ts`,
`frontend/lib/prices.test.mjs`. Changed: `backend/billing/plans.py`, `backend/billing/tests/test_print_orders.py`.

### 2.3 How

0. **Prints are off** (DECISIONS §12.19). If `backend/billing/plans.py` does not have it yet, add above `PRODUCTS`:

   ```python
   # Printed posters and books are not sold for now; families download the PDF.
   PRINTS_AVAILABLE = False
   ```

   and `available=PRINTS_AVAILABLE` to the four `kind="print"` products. `quote_print` then answers 400 for them. The
   order code stays, so its tests turn the products on for themselves, in `PrintOrderTests.setUp`
   (`backend/billing/tests/test_print_orders.py`) and in any other test that orders a print:

   ```python
   on = {c: replace(p, available=True) for c, p in PRODUCTS.items() if p.kind == "print"}
   patcher = patch.dict(PRODUCTS, on)
   patcher.start()
   self.addCleanup(patcher.stop)
   ```

   (`from dataclasses import replace`, `from unittest.mock import patch`, `from billing.plans import PRODUCTS`.) Add a
   test class without the patch: an order for `poster_a2` with a full address answers 400 and creates no `PrintOrder`.
1. `export_catalog.py`:

   ```python
   """Write the plan catalog the static pages are built from (frontend/lib/catalog.json)."""
   import json
   from pathlib import Path

   from django.conf import settings
   from django.core.management.base import BaseCommand

   from billing.plans import catalog

   PATH = Path(settings.BASE_DIR).parent / "frontend" / "lib" / "catalog.json"


   def render():
       return json.dumps(catalog(), indent=2, sort_keys=True, ensure_ascii=False) + "\n"


   class Command(BaseCommand):
       help = "Write frontend/lib/catalog.json from billing/plans.py."

       def handle(self, *args, **options):
           PATH.write_text(render(), encoding="utf-8")
           self.stdout.write(f"Wrote {PATH}")
   ```

2. `test_catalog_export.py`:

   ```python
   from unittest import skipUnless

   from django.test import SimpleTestCase

   from billing.management.commands.export_catalog import PATH, render


   class CatalogExportTest(SimpleTestCase):
       @skipUnless(PATH.exists(), "the API image has no frontend folder")
       def test_frontend_catalog_is_current(self):
           """After a change in plans.py run `python manage.py export_catalog` and commit the file."""
           self.assertEqual(PATH.read_text(encoding="utf-8"), render())
   ```

3. Run `env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true ../backend/.venv/bin/python manage.py export_catalog` in `backend/`. `catalog()` has no `warisan_left` (live
   data, added by the API view), so the file has none.
4. `lib/catalog-data.ts`, the only importer of the JSON (so `lib/prices.ts` stays loadable by `node --test`):

   ```ts
   import catalog from "./catalog.json";
   import type { PublicCatalog } from "./prices";

   /** The plan catalog as committed. Generated by `python manage.py export_catalog`; never edit the JSON by hand. */
   export const CATALOG = catalog as unknown as PublicCatalog;
   ```

5. Copy `docs/redesign/reference/landing/lib/prices.ts` and `prices.test.mjs` to `frontend/lib/`. Exports:
   `PublicCatalog`, `groupDigits(n, locale?)`, `formatRupiah(n)`, `plan(c, code)`, `product(c, code)`,
   `priceVars(c, locale)` (every number the copy may show, by placeholder name; its spaces are U+00A0 so "Rp 10.000"
   never breaks), `fill(template, vars)` (throws on an unknown placeholder).

### 2.4 Acceptance

- `node --experimental-strip-types --test lib/prices.test.mjs`: 4 pass; `python manage.py test billing` passes.
- Running `export_catalog` again leaves `git status --short frontend/lib/catalog.json` unchanged.
- Changing a price in `plans.py` without exporting makes `test_frontend_catalog_is_current` fail (try it, then undo).

### 2.5 Verify (commands)

```bash
cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py export_catalog && .venv/bin/python manage.py test billing
cd ../frontend && npm test && npm run typecheck && npm run build
```

## Task 3: The landing copy (commit 3)

### 3.1 What

Every string of the new landing, in Indonesian and English, as `COPY` in `lib/landing-copy.ts`, beside the old
`LANDING` (the old page and its OG images use that until Tasks 8 and 11).

### 3.2 Where (paths)

Changed: `frontend/lib/landing-copy.ts`. New: `frontend/lib/landing-copy.test.mjs`.

### 3.3 How

1. From `docs/redesign/reference/landing/lib/landing-copy.ts` take everything from the comment "The landing's copy from
   phase 06 on" to the end of the file and append it to `frontend/lib/landing-copy.ts`. Do not copy its
   `LandingLocale` and `LANDING_PATH` (they exist). The copy is final: BOARDS §4 and spec-landing with the rulings of
   DECISIONS §11.14, §11.16, §11.19 and §11.20 applied. Do not reword it.
2. Copy `landing-copy.test.mjs` beside it.
3. The H1 is owner decision §10 #7, accepted. To swap it later, change `hero.title` and `meta.ogTitle` in both
   languages, nothing else.

### 3.4 Acceptance

- `node --experimental-strip-types --test lib/landing-copy.test.mjs`: 6 pass (every placeholder has a value, no typed
  price, no banned claim, equal keys in both languages, `voices.items` empty).
- `npm run build` passes and `/` looks as before.

### 3.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 4: Legal copy, the legal list and the owner-values check (commit 4)

### 4.1 What

DECISIONS §11.23, spec-pages §1.14: the text of four legal pages in two languages, with the owner's values as
placeholders in one object; the route list; the function that gates footer links; the script that will block
production images. No page renders them yet (Part D).

### 4.2 Where (paths)

New: `frontend/lib/legal-copy.ts`, `frontend/lib/legal.ts`, `frontend/lib/legal.test.mjs`,
`frontend/scripts/check-owner-values.mjs`.

### 4.3 How

1. Copy `docs/redesign/reference/landing/lib/{legal-copy.ts,legal.ts,legal.test.mjs}` to `frontend/lib/` and
   `docs/redesign/reference/landing/scripts/check-owner-values.mjs` to `frontend/scripts/`.
2. The owner's 16 values live only in `OWNER` at the top of `legal-copy.ts`: `OWNER_LEGAL_NAME`, `OWNER_ADDRESS`,
   `OWNER_EMAIL`, `OWNER_WA`, `OWNER_HOURS`, `OWNER_EFFECTIVE_DATE`, `OWNER_PROCESSORS`, `OWNER_PDP_STATEMENT`,
   `OWNER_RETENTION_POLICY`, `OWNER_CHANGE_NOTICE`, `OWNER_LIABILITY`, `OWNER_GOVERNING_LAW`, `OWNER_REFUND_POLICY`,
   `OWNER_SHIPPING_RULE`, `OWNER_DELIVERY_ESTIMATE` (spec-pages §5) and `OWNER_PAYMENT_METHODS` (the landing's "Cara
   bayar." note). Policies have an Indonesian and an English value.
3. `legalReady(slug)` is true when that page's copy, in both languages, has no `{{OWNER_` left. The sentences around
   the placeholders describe only what the product does today; they still need the owner's and a lawyer's review
   (OWNER-INPUTS C2), which the draft banner says.
4. The script is not in CI yet: Task 9 adds it together with the pages.

### 4.4 Acceptance

- `node --experimental-strip-types --test lib/legal.test.mjs`: 3 pass.
- `node scripts/check-owner-values.mjs` lists 16 names and exits 0; with `REQUIRE_OWNER_VALUES=1` it exits 1.

### 4.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
node scripts/check-owner-values.mjs; REQUIRE_OWNER_VALUES=1 node scripts/check-owner-values.mjs; echo "exit $?"   # exit 1
QA_PHASE=05 npm run qa      # end of Part A: "Gate passed."
```

---

# Part B: public chrome and the hero

- **Depends on:** Part A merged.
- **Branch:** `redesign/06-hero` from an up-to-date `main`.
- **Files touched:** Tasks 5 and 6 "Where".
- **Size:** M, one session, 2 commits. Ends with `QA_PHASE=05 npm run qa` → "Gate passed.", then push and open the PR
  (title `redesign phase 06 B: public header, footer and the hero tree`).
- **Resume rule:** as Part A.
- **What a visitor sees:** only the 404 page gets the new header and footer. The hero is built and tested but `/`
  shows it from Part C.

## Task 5: Public header, menu sheet, auth state, dock and footer (commit 5)

### 5.1 What

The chrome of every public page (DECISIONS §11.8, §11.24, §12.7; boards Landing and Landing-phone "menu terbuka"): a
solid sticky header 56 tall (64 from 1024), a menu sheet that works without JavaScript, the footer, the phone dock,
and one small script that marks signed-in visitors.

### 5.2 Where (paths)

New: `frontend/components/landing/{parts,AuthState,MenuSheet,Dock,Footer}.tsx`,
`frontend/components/chrome/PublicHeader.tsx`. Changed: `frontend/components/landing/landing.css`,
`frontend/components/chrome/SiteHeader.tsx`, `frontend/app/global-not-found.tsx`.

### 5.3 How

1. Copy `parts.tsx`, `AuthState.tsx`, `MenuSheet.tsx`, `Dock.tsx` and `Footer.tsx` from
   `docs/redesign/reference/landing/components/` to `frontend/components/landing/`, and `PublicHeader.tsx` to
   `frontend/components/chrome/`.
2. `landing.css`: delete the `.ld-404-bar` block of Task 1, then append the whole of
   `docs/redesign/reference/landing/landing.css` to the end of the file. Every new class starts with `ld-`, so the old
   page is untouched; Task 8 deletes the old half.
3. `SiteHeader.tsx`: for `variant="public"` return `<PublicHeader locale={locale} langHref={langHref}
   onLanding={onLanding} current={current} />` (props of `PublicHeaderProps`). Landing, blog, legal and 404 code imports
   `PublicHeader` itself, never `SiteHeader`: the `focused` variant pulls the language choice and with it
   `lib/i18n*` into the page's chunk, which `budget-landing` forbids.
4. What the files do, for review:
   - **Links** (§11.24): "Cara kerja", "Bersama keluarga", "Privasi", "Harga", "Tanya jawab", "Blog"; `#id` on the
     landing, `/#id` (or `/en#id`) elsewhere. From 1024 the links are in the bar. "Bersama keluarga" and "Privasi" show
     only when the bar itself is at least 1120 px wide (a container query: all six do not fit before that). Below 1024
     the button "Menu" opens the sheet.
   - **Menu sheet:** `<div popover="auto" id="ld-menu">` opened by `popoverTarget`, so Esc, a tap outside and "Tutup"
     work without JavaScript and focus returns to the button. Opens in 280 ms, closes in 160. From 760 it is 560 wide.
   - **Auth:** the server always renders the signed-out links. `AuthState` sets `data-authed` on `<html>`; CSS swaps
     the pairs `.ld-out` / `.ld-in`. Header "Masuk" + outline "Mulai gratis" become outline "Pohon saya" in the same
     grid cell, so nothing moves. Under 760 the header has room for "Masuk" only; a signed-in phone visitor reaches
     their trees from the hero, the menu and the dock.
   - **Language:** two links, `/` and `/en` (legal pages: their own pair). `AuthState` calls `writeLocale()` when
     one is followed. Every link into the app carries `?lang=` (CONTRACTS §8.2).
   - **Dock** (phone): shown when no element marked `data-dock-hide` is on screen (the hero button, the Keluarga plan,
     the final band, the footer) and the menu is closed. No motion.
   - **Footer:** groups "Produk", "Bantuan", "Legal", "Bahasa". Legal links, and "Kontak" under "Bantuan", show only
     when `legalReady()`; with no ready page the "Legal" group is absent.
5. `global-not-found.tsx`: replace the `.ld-404-bar` header with `<PublicHeader locale="id" />`, add `<Footer
   locale="id" />` after `</main>`, wrap header, main and footer in `<div className="ld">`, add
   `suppressHydrationWarning` to `<html>`, and remove the unused `Wordmark` import.

### 5.4 Acceptance

- `grep -rn "backdrop-filter\|next/link" frontend/components/landing/{parts,MenuSheet,Dock,Footer}.tsx
  frontend/components/chrome/PublicHeader.tsx` prints nothing.
- With the QA stack running, on `/tidak-ada` (manual, or with a short Playwright script you do not commit): at 360 and
  390 "Masuk" and "Menu" are visible and the page has no horizontal scroll; with JavaScript off "Menu" opens the sheet
  and "Tutup" closes it; Esc closes it and focus is back on "Menu"; every row is at least 48 tall; with
  `localStorage.silsilah_token` set the desktop header shows "Pohon saya" and the header's height and the other
  elements' positions do not change.
- `npm run build` passes; `/` still shows the old landing.

### 5.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
npm run qa:stack     # in the background; stop it when done
```

## Task 6: Hero fixture and hero tree (commit 6)

### 6.1 What

DECISIONS §7.5, §11.14: the hero's tree is the app's renderer on the fictional Rahman family. Citra is centred, Dewi
picked, the path between them marked, and the two lines under the tree come from the kinship engine at build time.
Tapping anyone moves the selection, the path and the lines.

### 6.2 Where (paths)

New: `frontend/lib/landing-fixture.ts`, `frontend/lib/landing-fixture.test.mjs`,
`frontend/components/landing/{HeroTree,HeroTreeIsland}.tsx`.

### 6.3 How

1. Copy the two `lib/` files and the two components from `docs/redesign/reference/landing/`.
2. `landing-fixture.ts`:
   - The people, marriages and parents of BOARDS §1 (the same as `seed_demo`). Compare them once with the seed; if a
     name or date differs, the seed is right.
   - `buildHero(locale)`: nine people (no Rina, Eka, Fajar), `GEOMETRY_COMPACT`, the drawn lines with their reveal row
     and growth, the line ids on the path from Citra to each person, the two lines per person, the rows.
   - The sentences: "Ketuk siapa saja. {X} adalah {term} Citra, {detail}nya." from `kinTerm` and `kinCallTerms`
     (phase 05, style `umum`). A person with an academic suffix is called by the first word ("Dewi"). Nieces and
     nephews drop the gender word ("keponakan Citra"). While `GATES.kinAffinal` is false Gita's line is "Ketuk siapa
     saja. Gita adalah istri Budi, kakak laki-laki Citra."; when phase 08 turns the gate on it becomes "Ketuk siapa
     saja. Gita adalah kakak ipar Citra, istri kakaknya." without a code change, and the test follows the gate.
   - If `kinTerm` or `kinCallTerms` returns a different word than the test expects, the bug is in how this file calls
     phase 05 or in phase 05 itself. Never type the expected word into the fixture.
   - Also here: `buildVignette`, `buildPoster`, `buildKinRows` (Task 7).
3. `HeroTree.tsx` (server): the card frame, the tag row (from 760), and inside `HeroTreeIsland` the world `.ld-cam`:
   first the lines, one `<g data-seg>` per line drawn with phase 02's `TreeLines`, then `TreeScene` (whose own line
   layer is hidden by CSS, because the island must switch single lines). Person ids are 1 to 12.
4. Frames (CSS `.ld-cam`, checked by the fixture test against the 676 x 616 world): from 760 a 640 x 560 box with the
   whole tree at k 1; under 760 a 222 px tall box at k 0.9 with Nadia, Dewi and Citra whole. The board's framing is
   kept as drawn, although Ahmad and Gita run off the left edge at 390.
5. `HeroTreeIsland.tsx` (client): a tap or an arrow key picks a person; it toggles `is-selected`, `aria-pressed`,
   `tabIndex` and `is-path` and swaps the two lines. It holds no kinship logic. One Tab stop; Left and Right move in
   the row, Up and Down to the nearest card in the next row (a card outside the phone box scrolls into view when it
   gets focus). Citra stays the centre.
6. First reveal: the inline script after the tree sets `data-hero="wait"` on `<html>` unless the visitor prefers
   reduced motion or `sessionStorage["silsilah_reveal_/"]` is set; at fonts ready or 300 ms it becomes `play`, and
   after 700 ms it is removed. Only lines, cards and chips move. The first pick ends it.

### 6.4 Acceptance

- `node --experimental-strip-types --test lib/landing-fixture.test.mjs`: 6 pass with phase 05's real modules. This is
  the build-time check of §11.14: a wrong order or term fails `npm test` in CI.
- `grep -n "i18n\|kin-words\|lucide" frontend/components/landing/HeroTreeIsland.tsx` prints nothing.
- `npm run build` passes (the component is not on a page yet; Task 8 checks it in the browser).

### 6.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
QA_PHASE=05 npm run qa      # end of Part B: "Gate passed."
```

---

# Part C: sections and the switch

- **Depends on:** Part B merged.
- **Branch:** `redesign/06-landing-sections` from an up-to-date `main`.
- **Files touched:** Tasks 7 and 8 "Where".
- **Size:** M, one session, 2 commits. Ends with `QA_PHASE=05 npm run qa` → "Gate passed.", then push and open the PR
  (title `redesign phase 06 C: the new landing`).
- **Resume rule:** as Part A.
- **What a visitor sees:** the new landing at `/` and `/en`; the blog under the new header and footer.

## Task 7: Sections and PlanCompare (commit 7)

### 7.1 What

The nine sections under the hero, as drawn on Landing, Landing-akhir and Landing-phone. All are server components.

### 7.2 Where (paths)

New: `frontend/components/landing/{MiniTree,StructureVignettes,HowSteps,FamilySection,PrivacySection,KinshipSection,
HeritageSection,PricingSection,FaqSection,FinalBand}.tsx`, `frontend/components/billing/PlanCompare.tsx`.

### 7.3 How

1. Copy the ten landing files from `docs/redesign/reference/landing/components/`, and `PlanCompare.tsx` to
   `frontend/components/billing/`.
2. What each renders, for review:

   | Component | Section id | Notes |
   |---|---|---|
   | `StructureVignettes` + `MiniTree` | none | four kit drawings: from 760 cards at k 0.9 in 512 x 300; phones bars at k 0.565 in 348 x 220 with 14 px names and chips. `inert`, named by the text beside them |
   | `HowSteps` | `how` | three fragments above their step from 760, under it on phones |
   | `FamilySection` | `family` | rights table; invite code and history fragments (history from 760) |
   | `PrivacySection` | `privacy` | deep band; the two cards are one `role="img"` |
   | `KinshipSection` | `kinship` | five rows from `buildKinRows`, never typed; "Umum" terms only (§10 #17) |
   | `HeritageSection` | `heritage`, `print` | fragments from 760; poster mock with the real tree |
   | `PricingSection` + `PlanCompare` | `pricing` | 2 x 2 from about 1072 px; Keluarga has the one filled button; yearly/monthly is two radios and CSS `:has()`; on phones Warisan and Paguyuban fold behind "Lihat isi paket" |
   | `FaqSection` | `faq` | seven `<details>`, the first open; item 8 waits for the owner |
   | `FinalBand` | none | Garis Keluarga from 1024 |

3. `PlanCompare` draws the landing's cards for both `context` values. Phase 07 writes the billing page's comparison
   table into the same file for `context="billing"`.
4. "Hubungi kami" links use `legalReady("contact")`, so they are absent until Part D's values are in.
5. Product fragments are pictures of the app: their buttons and inputs are `<span>`s inside `aria-hidden`, with one
   visually hidden sentence. Do not turn them into real controls.

### 7.4 Acceptance

- `npm test`, `npm run typecheck` and `npm run build` pass.
- `grep -rn '"use client"' frontend/components/landing frontend/components/billing/PlanCompare.tsx` names only
  `AuthState.tsx`, `Dock.tsx`, `HeroTreeIsland.tsx` and the old `AuthLinks.tsx`, `KinDemo.tsx`, `LangSwitch.tsx`,
  `Pricing.tsx`.

### 7.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 8: The switch: Landing.tsx, landing.css and the blog chrome (commit 8)

### 8.1 What

`/` and `/en` render the new page; the old landing, its CSS and its copy go; the marketing layouts stop loading
`globals.css`; the blog keeps its look under the new header and footer.

### 8.2 Where (paths)

Changed: `frontend/components/landing/{Landing.tsx,JsonLd.tsx,landing.css}`, `frontend/lib/{landing-copy.ts,site.ts,
seo.ts,og-image.tsx,register.test.mjs}`, `frontend/app/(id)/layout.tsx`, `frontend/app/(en)/layout.tsx`, `frontend/components/blog/{BlogChrome.tsx,
blog.css}`, `frontend/app/(id)/blog/page.tsx`, `frontend/app/(id)/blog/[slug]/page.tsx`, the four landing OG files
(`meta` source only). New: `frontend/app/(id)/blog/layout.tsx`. Removed:
`frontend/components/landing/{KinDemo,Pricing,LangSwitch,AuthLinks}.tsx`.

### 8.3 How

1. Replace `Landing.tsx` and `JsonLd.tsx` with the files of `docs/redesign/reference/landing/components/`, and
   `landing.css` with `docs/redesign/reference/landing/landing.css` (no component imports it; the layouts do).
2. Replace `lib/landing-copy.ts` with the reference file (the old `LANDING` and its types are gone). Delete the four
   removed components. The Indonesian block is now `const copyId`, followed by `const copyEn`, so `lib/register.test.mjs`
   (phase 00) must find and end it. This is the one check this phase edits; in its test "the Indonesian half of
   lib/landing-copy.ts" the first lines become

   ```js
   const start = lines.findIndex((l) => /^ {2}id:|const (id|copyId)\b/.test(l));
   assert.ok(start > 0, "lib/landing-copy.ts: no Indonesian block");
   const english = lines.findIndex((l, i) => i > start && /^const copyEn\b/.test(l));
   const end = english < 0 ? lines.length : english;
   ```

   and its loop runs `for (let i = start; i < end; i++)`. The rules themselves do not change.
3. `lib/site.ts`: delete `FALLBACK_PRICES` and `PriceCode`; add

   ```ts
   /** The public example tree (DECISIONS §10 #18), a path like "/share/{token}". Empty until the owner supplies one: the
    * hero then links to "Lihat cara kerjanya". */
   export const SHOWCASE_SHARE_PATH = process.env.NEXT_PUBLIC_SHOWCASE_SHARE_PATH ?? "";
   ```

4. `lib/seo.ts` and `lib/og-image.tsx` (`renderOgImage`, phase 05) still read `LANDING`: change them to
   `COPY[locale].meta`, filling the description with `fill(m.description, priceVars(CATALOG, locale))`. The old OG
   kicker has no copy any more: drop it. Tasks 10 and 11 finish both files.
5. Both marketing layouts: remove the imports of `globals.css` and `tokens-legacy.css` and the comment above them, so
   they import `tokens.css`, `ui.css`, `tree.css`, `landing.css`, in that order.
6. Blog, until phase 09 redesigns it:
   - New `app/(id)/blog/layout.tsx`: `import "@/app/tokens-legacy.css"; import "@/components/blog/blog.css";` and
     `export default function BlogLayout({ children }: { children: React.ReactNode }) { return children; }`. The legacy
     file holds only alias names, so it cannot change the header.
   - `BlogChrome.tsx`: `BlogNav` returns `<PublicHeader locale="id" current="blog" />`; `BlogFooter` returns `<Footer
     locale="id" />`; `BlogCta` keeps its text, its button becomes `<StartLink locale="id" className="btn btn-deep
     btn-lg">Mulai gratis</StartLink>` (from `components/landing/parts`), and the `<em>` tags in its heading go. Remove
     the two `.css` imports and the unused ones.
   - Wrap nothing else. Add `id="isi"` to the `<main>` of both blog pages (the skip link's target).
   - Append to `blog.css` the old landing rules the blog still uses:

     ```css
     /* Moved from the old landing.css (phase 06); phase 09 rewrites this file. */
     .lp-wrap { max-width: var(--w-content); margin: 0 auto; padding-left: var(--page-pad); padding-right: var(--page-pad); }
     .lp-h1 { margin: 0; font-family: var(--font-serif); font-size: var(--t-display); line-height: 1.08; font-weight: 600; letter-spacing: -0.01em; }
     .lp-h2 { margin: 0; font-size: var(--t-h1); line-height: var(--lh-h1); font-weight: 600; }
     .lp-h1 em, .lp-h2 em { font-style: normal; }
     .lp-lede { margin: 0; font-size: var(--t-lede); line-height: var(--lh-lede); color: var(--ink-soft); max-width: 60ch; }
     .eyebrow { font-size: var(--t-label); line-height: var(--lh-label); font-weight: 600; color: var(--muted); }
     ```

     and in `blog.css` replace `var(--lp-deep)` with `var(--deep)`, `var(--lp-on-deep)` with `var(--on-deep)`,
     `var(--lp-on-deep-soft)` with `var(--on-deep-soft)`.
   - The blog editor in `/staf` imports `blog.css` for its preview: open `/staf/blog` once and check the preview still
     reads correctly.
7. `grep -rn "FALLBACK_PRICES\|LANDING\[\|lp-\|landing/AuthLinks\|landing/KinDemo" frontend/app frontend/components
   frontend/lib` may now name only `blog.css` and the blog's own `lp-*` classes. Delete `components/ThemeToggle.tsx` or
   `components/Logo.tsx` only if this commit removed their last importer (CONTRACTS §11.1).

### 8.4 Acceptance

- The build table lists `○ /` and `○ /en`.
- With the QA stack running, `curl -s http://127.0.0.1:3200/` contains "Ketuk siapa saja. Dewi adalah bibi Citra, adik
  perempuan ayahnya." and "Biasa dipanggil: Tante, Bibi" (the page is complete without JavaScript) and no
  `data-authed`.
- `grep -rn "globals.css\|tokens-legacy" "frontend/app/(id)/layout.tsx" "frontend/app/(en)/layout.tsx"` prints nothing.
- In the browser at 390 x 844 (fresh session): the hero card ends at or above y 844; H1, lede and button are solid in
  the first frame; the tree grows once and not again after a reload; tapping Nadia shows "Ketuk siapa saja. Nadia adalah
  ibu Citra." and moves the green path; pressing a card does not shift it; scrolling on shows the dock, which hides
  over the Keluarga plan, the final band and the footer.
- At 1440 x 900 the whole hero card is above y 900; arrow keys walk the nine cards; Tab leaves the tree after one stop.
- "Bulanan" shows "Rp 29.000" and the button then leads to `…&plan=keluarga_month`.
- From a fresh profile: `/` → "Buat pohon keluarga, gratis" opens `/login` in Indonesian; from `/en` in English.
- `/blog` and one article look as before apart from header, footer, type and colours.

### 8.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
QA_PHASE=06 npm run qa -- --only landing-id,landing-en,not-found   # fix every FAIL except those of the OG files (Task 11)
QA_PHASE=05 npm run qa                                             # end of Part C: "Gate passed."
```

---

# Part D: legal routes, SEO, OG images and the final gate

- **Depends on:** Part C merged. **Merging this part stops production deploys until every owner value is in**
  (DECISIONS §10 #19): ask the owner for OWNER-INPUTS Part B before the merge. The branch and its PR may be finished
  without the values.
- **Branch:** `redesign/06-legal-seo` from an up-to-date `main`.
- **Files touched:** Tasks 9 to 13 "Where".
- **Size:** M, one session, 5 commits. Ends with `QA_PHASE=06 npm run qa` → "Gate passed.", then push and open the PR
  (title `redesign phase 06 D: legal pages, SEO and preview cards`). Its description lists the open owner values (the
  output of `node scripts/check-owner-values.mjs`).
- **Resume rule:** as Part A.

## Task 9: Legal routes, the payment note and the owner-values check (commit 9)

### 9.1 What

Eight static legal pages (DECISIONS §11.23), the "Cara bayar." note under the plans, and the CI step that refuses to
build production images while an owner value is missing.

### 9.2 Where (paths)

New: `frontend/components/landing/LegalPage.tsx`;
`frontend/app/(id)/{privasi,ketentuan,pengembalian-dana,kontak}/page.tsx`;
`frontend/app/(en)/en/{privacy,terms,refunds,contact}/page.tsx`. Changed: `frontend/lib/seo.ts`,
`frontend/components/landing/PricingSection.tsx`, `frontend/Dockerfile.prod`, `.github/workflows/ci.yml`.

### 9.3 How

1. Copy `LegalPage.tsx` from `docs/redesign/reference/landing/components/` to `frontend/components/landing/`. While a
   value is missing the page shows the placeholder and the banner "Draf: wajib ditinjau pemilik dan penasihat hukum
   sebelum terbit.".
2. Add to `lib/seo.ts`:

   ```ts
   /** Metadata of one legal page: canonical, the hreflang pair and Open Graph. Indexable. */
   export function legalMetadata(slug: LegalSlug, locale: LandingLocale): Metadata {
     const d = LEGAL[slug][locale];
     const { route } = LEGAL_PAGES.find((p) => p.slug === slug)!;
     const other: LandingLocale = locale === "id" ? "en" : "id";
     return {
       title: { absolute: `${d.title} · ${SITE_NAME}` },
       description: d.description,
       alternates: { canonical: route[locale], languages: { "id-ID": route.id, en: route.en, "x-default": route.id } },
       openGraph: { type: "website", siteName: SITE_NAME, url: route[locale], locale: OG_LOCALE[locale], alternateLocale: [OG_LOCALE[other]], title: d.title, description: d.description },
     };
   }
   ```

   with the imports `LEGAL_PAGES` from `./legal` and `LEGAL`, `type LegalSlug` from `./legal-copy`.
3. Each route file has this shape (`/privasi` shown):

   ```tsx
   import type { Metadata } from "next";
   import LegalPage from "@/components/landing/LegalPage";
   import { legalMetadata } from "@/lib/seo";

   export const metadata: Metadata = legalMetadata("privacy", "id");

   export default function PrivasiPage() {
     return <LegalPage slug="privacy" locale="id" />;
   }
   ```

   | Route | slug, locale | Function name |
   |---|---|---|
   | `/privasi`, `/en/privacy` | `privacy` | `PrivasiPage`, `PrivacyPage` |
   | `/ketentuan`, `/en/terms` | `terms` | `KetentuanPage`, `TermsPage` |
   | `/pengembalian-dana`, `/en/refunds` | `refunds` | `PengembalianDanaPage`, `RefundsPage` |
   | `/kontak`, `/en/contact` | `contact` | `KontakPage`, `ContactPage` |

4. `PricingSection.tsx`: after the "Patungan." `Point` add

   ```tsx
   <Point icon={<CreditCard {...ICON} />} b={PAYMENT_NOTE[locale].b} t={PAYMENT_NOTE[locale].t} />
   ```

   with `CreditCard` from `lucide-react` and `PAYMENT_NOTE` from `@/lib/legal-copy`. FAQ item 8 ("Bagaimana cara
   membayar?") stays out: spec-landing §3.10 gives its two answers; the owner picks one when the method is known.
5. Read `deploy/SHARED-VPS.md`, then in `.github/workflows/ci.yml`:
   - job `images`, right after "Require SITE_URL":

     ```yaml
     - name: Require the owner's legal and payment values
       env:
         REQUIRE_OWNER_VALUES: "1"
       run: node frontend/scripts/check-owner-values.mjs
     ```

   - in the web image's `build-args` add `NEXT_PUBLIC_SHOWCASE_SHARE_PATH=${{ vars.SHOWCASE_SHARE_PATH }}` on its own
     line, and `NEXT_PUBLIC_DEMO_SHARE_URL=${{ vars.DEMO_SHARE_URL }}` on the next (an unset variable gives an empty string:
     the landing's fallback link, and no example line on `/login`).

   The step runs only on a push to `main`, so pull requests and local builds still show the placeholders.
6. `Dockerfile.prod`: after `ARG NEXT_PUBLIC_API_BASE=/api` add `ARG NEXT_PUBLIC_SHOWCASE_SHARE_PATH=` and `ARG NEXT_PUBLIC_DEMO_SHARE_URL=`,
   and `NEXT_PUBLIC_SHOWCASE_SHARE_PATH=$NEXT_PUBLIC_SHOWCASE_SHARE_PATH \` and
   `NEXT_PUBLIC_DEMO_SHARE_URL=$NEXT_PUBLIC_DEMO_SHARE_URL \` to the build stage's `ENV` list (05's login page reads the second;
   CONTRACTS §8.4).

7. **Owner values.** Fill `OWNER` in `lib/legal-copy.ts` from `OWNER-INPUTS.md` B1-B15 and B23, word for word: "ID:" is
   `id`, "EN:" is `en`. B6 is the date of this session, written out in each language. If one of them is still "[ ]",
   leave its placeholder and say so in the PR. Never reword them.

### 9.4 Acceptance

- The build table lists the eight routes as `○`.
- With the QA stack running each answers 200; `/privasi` has `<html lang="id"`, `/en/privacy` `lang="en"`, both
  `data-theme="light"`, one canonical and three `hreflang` links.
- Check before step 7: the footer has no "Legal" group and no "Kontak" while placeholders remain. After step 7:
  the group, "Kontak", "atau hubungi kami" and "Belum terjawab? Hubungi kami" appear, the draft banner goes, and the
  check exits 0 with `REQUIRE_OWNER_VALUES=1`.
- `git diff .github/workflows/ci.yml` touches only the `images` job.

### 9.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
for p in privasi ketentuan pengembalian-dana kontak en/privacy en/terms en/refunds en/contact; do
  curl -s -o /dev/null -w "$p %{http_code}\n" http://127.0.0.1:3200/$p; done    # QA stack running; all 200
```

## Task 10: Metadata and sitemap (commit 10)

### 10.1 What

spec-landing §6.1 with the H1 of DECISIONS §11.14: titles, descriptions, Open Graph, Twitter and hreflang of `/` and
`/en`; the sitemap with the legal pages. (JSON-LD came with Task 8.)

### 10.2 Where (paths)

Changed: `frontend/lib/seo.ts`, `frontend/app/sitemap.ts`. `frontend/app/robots.ts` stays as it is.

### 10.3 How

1. `landingMetadata(locale)` in `lib/seo.ts`, whole body:

   ```ts
   const m = COPY[locale].meta;
   const other: LandingLocale = locale === "id" ? "en" : "id";
   const description = fill(m.description, priceVars(CATALOG, locale));
   return {
     title: { absolute: m.title },
     description,
     alternates: {
       canonical: LANDING_PATH[locale],
       languages: { "id-ID": LANDING_PATH.id, en: LANDING_PATH.en, "x-default": LANDING_PATH.id },
     },
     openGraph: {
       type: "website", siteName: SITE_NAME, url: LANDING_PATH[locale], locale: OG_LOCALE[locale],
       alternateLocale: [OG_LOCALE[other]], title: m.ogTitle, description,
     },
     twitter: { card: "summary_large_image", title: m.ogTitle, description },
   };
   ```

   `og:title` is the H1. Images come from the `opengraph-image.tsx` and `twitter-image.tsx` files.
2. `app/sitemap.ts`: add `lastModified: BUILT` to the entries of `/` and `/en`, with `const BUILT = new
   Date().toISOString();` at module scope, and after them the legal pages:

   ```ts
   ...LEGAL_PAGES.flatMap(({ route }) =>
     (["id", "en"] as const).map((l) => ({
       url: abs(route[l]),
       changeFrequency: "yearly" as const,
       priority: 0.3,
       alternates: { languages: { "id-ID": abs(route.id), en: abs(route.en) } },
     })),
   ),
   ```

   The blog entries and `revalidate = 900` stay.

### 10.4 Acceptance

With the QA stack running:
- `/` has exactly one `<title>` ("Aplikasi Silsilah Keluarga Online, Gratis · Jejak Silsilah"), one canonical, three
  `hreflang` links, one `application/ld+json` script; `/en` the same with "Online Family Tree App, Free · Jejak
  Silsilah".
- The JSON-LD parses, has seven offers (0, 249000, 29000, 1490000, 2500000, 3500000, 5000000), seven questions, and no
  `aggregateRating`.
- `/sitemap.xml` lists `/`, `/en` and the eight legal routes.

### 10.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
curl -s http://127.0.0.1:3200/ | grep -o "<title>" | wc -l            # 1
curl -s http://127.0.0.1:3200/sitemap.xml | grep -c "<loc>"           # at least 10
curl -s http://127.0.0.1:3200/ | python3 -c "import sys,re,json; d=json.loads(re.search(r'ld\+json\">(.*?)</script>', sys.stdin.read()).group(1)); print([o['price'] for g in d['@graph'] for o in g.get('offers', [])])"
```

## Task 11: Landing OG and Twitter images (commit 11)

### 11.1 What

The landing's preview card in both languages (board OG, card 1; DECISIONS §9.1, §11.20, §11.21): flat deep green, the
mark and name, the H1, the domain. No mini tree, no brass, no uppercase.

### 11.2 Where (paths)

Changed: `frontend/lib/og-image.tsx` (one more kind of card), `frontend/app/(id)/{opengraph-image,twitter-image}.tsx` and
`frontend/app/(en)/en/{opengraph-image,twitter-image}.tsx` (`alt` only).

### 11.3 How

1. In `lib/og-image.tsx` add `kind?: "landing"; // the landing's own layout; only `title` is read` as the first line of
   `OgCardInput`, `if (input.kind === "landing") return landingCard(input.title);` as the first line of `ogCard`, and above
   `ogCard`:

   ```tsx
   /** Board OG, card 1: a larger lock-up, the H1 and the domain. */
   async function landingCard(title: string): Promise<ImageResponse> {
     return new ImageResponse(
       (
         <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40, position: "relative", background: DEEP, color: ON_DEEP, fontFamily: SANS }}>
           <Fragment />
           <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
             <Mark size={48} />
             <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 40, lineHeight: "48px" }}>Jejak Silsilah</div>
           </div>
           <div style={{ display: "block", maxWidth: COLUMN, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: 52, lineHeight: "58px", lineClamp: 4 }}>{title}</div>
           <div style={{ display: "flex", fontFamily: family(OG_HOST), fontWeight: family(OG_HOST) === SERIF ? 600 : 500, fontSize: 24, lineHeight: "32px", color: ON_DEEP_SOFT }}>{OG_HOST}</div>
         </div>
       ),
       { ...OG_SIZE, fonts: await OG_FONTS }
     );
   }
   ```

   It was rendered with the repo's `next/og`: the Indonesian H1 takes four lines at 52/58 (the board draws three) and the
   English one fits too; everything stays between y 120 and y 510, inside the 570 px column, at about 54 KB.
2. `renderOgImage(locale)` stays the only way to the landing card: its body becomes `return ogCard({ kind: "landing", title:
   COPY[locale].meta.ogTitle });`. The four route files call it already, and so do the fallbacks of dead invitations and
   patungan (`(app)/join/[token]/opengraph-image.tsx`, `(app)/pay/[token]/opengraph-image.tsx`, phase 05), which then show
   the same card. The four route files keep `size` and `contentType`; their `alt` is `Jejak Silsilah · {ogTitle} ·
   jejaksilsilah.id` (`01-metadata/opengraph-image.md`).
3. Delete nothing: `titleLines` stays for the blog card of phase 09, `OG_FONTS`, `SERIF` and `SANS` for today's blog card.

### 11.4 Acceptance

- `grep -rnE "Fraunces|Inter:|#[0-9a-fA-F]{6}|toUpperCase|fonts.googleapis" frontend/lib/og-image.tsx
  "frontend/app/(id)/opengraph-image.tsx" "frontend/app/(id)/twitter-image.tsx" "frontend/app/(en)/en"` prints nothing.
- The `og` check passes for both landing cards: 1200 x 630, at most 150 KB, flat background.
- Cropped to the centre 630 x 630 the card still shows the name, the whole title and the domain (look at it).

### 11.5 Verify (commands)

```bash
cd frontend && npm test && npm run typecheck && npm run build
# with the QA stack running; open both files and compare with docs/redesign/reference/boards/OG.jpg, card 1
for l in "" en; do
  u=$(curl -s "http://127.0.0.1:3200/$l" | grep -o 'property="og:image" content="[^"]*"' | cut -d'"' -f4)
  curl -s "$u" -o "qa/out/og-${l:-id}.png" && file "qa/out/og-${l:-id}.png"     # PNG, 1200 x 630
done
```

## Task 12: Measurements and the final gate (commit 12)

### 12.1 What

The landing's numbers (spec-landing §7, with the canvas's final sizes) and the first run of the gate at phase 06.

### 12.2 Where (paths)

Only files a failing check points to. If nothing needs a change there is no commit 12.

### 12.3 How

1. `QA_PHASE=06 npm run qa`. Fix the cause of every `FAIL`; copy `WARN` lines into the PR description.
2. Measure with fonts loaded, details in their first state, owner placeholders in place:

   | Value | Target |
   |---|---|
   | page height at 1440 x 900 | 9,100 px ± 5 % (the canvas page is 9,108) |
   | page height at 390 x 844 | 14,600 px ± 5 % (the phase's reference build: 14,568) |
   | hero card bottom at 390 x 844 / 1440 x 900 | ≤ 844 / ≤ 900 |
   | hero button bottom at 390 x 844 / 1440 x 900 | ≤ 450 / ≤ 660 |
   | horizontal overflow at 360, 390, 760, 1024, 1440 | none |
   | JS on `/`, the three islands, CSS, HTML (gzip) | ≤ 175 KB, ≤ 10 KB, ≤ 20 KB, ≤ 30 KB |
   | visible `.btn-filled` in the viewport at any scroll position, steps of 200 px, both sizes | ≤ 1 |
   | CLS signed out / signed in | < 0.05 |

   These heights replace the budgets of spec-landing §2.1 and §7 (8,300 and 6,300), which predate the approved canvas.
   LCP, TBT and fonts are the QA kit's `perf` and `fonts` checks.
3. If the JS budget fails, first look for `lib/i18n*` or `lucide-react` in the page's chunks: some component under
   `(id)` imports `SiteHeader`, `components/ui/Button` or another client component.

### 12.4 Acceptance

- The last line of `QA_PHASE=06 npm run qa` is `Gate passed.`
- The measured table is in the PR description.

### 12.5 Verify (commands)

```bash
cd frontend && QA_PHASE=06 npm run qa
```

## Task 13: Screenshots (commit 13)

### 13.1 What

The after-shots of the routes this phase changed (CONTRACTS §9.3, lead ruling 4).

### 13.2 Where (paths)

`docs/redesign/shots/06/*.light.jpg` (the before-shots have been there since Part A).

### 13.3 How

After the passing run of Task 12, with no code change in between:

```bash
cd frontend && QA_PHASE=06 npm run qa -- --copy-shots --only landing-id,landing-en,not-found,legal-privasi,legal-ketentuan,legal-pengembalian-dana,legal-kontak,legal-en-privacy
```

### 13.4 Acceptance

- 16 new files, the folder under 2 MB, only the fictional Rahman family in them.

### 13.5 Verify (commands)

```bash
du -sh docs/redesign/shots/06 && ls docs/redesign/shots/06/*.jpg | wc -l    # 16
```

---

## Compare with the canvas

Compare the full-page shots in `frontend/qa/out/shots/` with the renders in `docs/redesign/reference/boards/`:

| Shot | Board render | Look at |
|---|---|---|
| `landing-id.desktop` | `Landing.jpg`, then `Landing-akhir.jpg` from the FAQ on | order, gaps of 64, hero tree, 2 x 2 plans, final band |
| `landing-id.phone` | `Landing-phone.jpg`, frames 1 (three parts) | first screen, tree box, stacked sections |
| `/` at 390 x 844, "Menu" open | `Landing-phone.jpg`, "menu terbuka" | rows of 56, one filled button |
| `/` at 390 x 844, scrolled to "Cara kerja" | `Landing-phone.jpg`, "setelah hero, dok bawah" | the dock |
| the landing's OG image | `OG.jpg`, card 1 | name, title, domain |

Differences that are right: "Cara bayar." shows the owner's answer (the board shows "[CARA BAYAR]"); the print row
offers a PDF to print yourself, without the board's prices, and no plan names a print discount (DECISIONS §12.19); Gita's line uses the fallback until phase
08; on a narrow (fluid) Landing board the lede is the desktop one, the app shows the phone lede (DECISIONS §12.17). The
legal pages and the 404 with header and footer have no board: spec-pages §1.12 and §1.14 and Tasks 5 and 9 define them
(the 404's message block is board Kesalahan's StateScreen).

## Done when

- [ ] Parts A to D are merged in order, each with its PR.
- [ ] `QA_PHASE=06 npm run qa` ends with "Gate passed."; `WARN` lines are in Part D's PR.
- [ ] `/` and `/en` are static (`○`), complete without JavaScript, and load neither `globals.css` nor `lib/i18n*`.
- [ ] The nine hero lines and the five kinship rows come from the kinship engine, checked by a test.
- [ ] No price, limit or percentage is typed in the landing copy; `catalog.json` equals `plans.py`, checked by a test.
- [ ] Eight legal routes answer 200, are in the sitemap, and show their placeholders and draft banner.
- [ ] The `images` job fails while an owner value is missing, and the owner has been told.
- [ ] Unmatched addresses answer 404 with the Indonesian page.
- [ ] No testimonial, no "500+", no "Putar ulang", no theme control on the public pages.
- [ ] Before- and after-shots are in `docs/redesign/shots/06/`.

## Commits

Run the commit check (Rules, first bullet) before each commit and the gate at the end of each part. End each message
with the attribution lines your session requires.

Part A (`redesign/06-landing-seo-og-legal`):
1. `refactor(app): route groups, static marketing layouts and a global 404` (Task 1, the QA rows and the before-shots)
2. `feat(billing): export_catalog and prices from the catalog`
3. `feat(landing): the new copy in Indonesian and English`
4. `feat(legal): legal copy with owner placeholders and the owner-values check`

Part B (`redesign/06-hero`):

5. `feat(landing): public header, menu sheet, dock and footer`
6. `feat(landing): the hero tree, drawn and answered by the app's own engines`

Part C (`redesign/06-landing-sections`):

7. `feat(landing): sections and the plan comparison`
8. `feat(landing): the new landing at / and /en`

Part D (`redesign/06-legal-seo`):

9. `feat(legal): legal pages; production images need the owner's values`
10. `feat(seo): landing metadata and the legal pages in the sitemap`
11. `feat(og): landing preview card`
12. `fix(landing): gate findings` (only if Task 12 changed something)
13. `docs(redesign): phase 06 screenshots`

## Hand-off notes

- **Route groups:** every app route is under `frontend/app/(app)/`; the blog and the Indonesian public pages under
  `(id)`, the English ones under `(en)`. A new public page needs `PublicHeader`, `Footer`, an entry in `sitemap.ts`, and
  no dynamic API. A new private route goes into `(app)` and `NOINDEX_PATHS`.
- **Phase 07:** `PlanCompare` (`catalog`, `locale`, `context`, `current?`) draws the landing cards; write the billing
  table into it for `context="billing"`. `lib/prices.ts` gives `formatRupiah`, `plan`, `product`, `priceVars`, `fill`;
  `lib/catalog-data.ts` gives `CATALOG` for server components. After any change in `plans.py` run `export_catalog`.
  Contact links anywhere use `OWNER` and `legalReady("contact")`.
- **Phase 08:** setting `GATES.kinAffinal` changes Gita's hero line by itself; `lib/landing-fixture.test.mjs` follows
  the gate.
- **Phase 09:** the blog uses `PublicHeader` (`current="blog"`), `Footer`, `StartLink`, and its own
  `app/(id)/blog/layout.tsx`, which imports `tokens-legacy.css` only until `blog.css` is rewritten; the `lp-*` rules at
  the end of `blog.css` go then too. CLAUDE-SECTION Part 3 carries the route-group, landing and noindex lines.
- **Owner values:** edit `OWNER` in `lib/legal-copy.ts`, nothing else (from 07 Part A four of them are in
  `lib/owner-values.ts`). The example tree: repository variable
  `SHOWCASE_SHARE_PATH` = `/share/{token}`.
- **Testimonials:** fill `voices.items` in both languages only with real, permitted quotes; the section then has to be
  built (it has no board yet).

## Values I had to choose

1. Gita's fallback line ("… adalah istri Budi, kakak laki-laki Citra."), and the English hero lines.
2. English for strings the canvas has only in Indonesian (new structure captions, kinship lede, fragments).
3. Legal body sentences where spec-pages gives only a heading or a topic, and the three sections of the refund page.
4. One object `OWNER` for all placeholders; `{{OWNER_PAYMENT_METHODS}}` for the canvas's "[CARA BAYAR]".
5. The header shows four of its six links while the bar is under 1120 px wide (container query, no new breakpoint).
6. On phones the header has no "Pohon saya"; hero, menu and dock lead a signed-in visitor there.
7. The menu sheet is 560 wide from 760 to 1023.
8. Under 760 the hero tree keeps the board's right-edge framing and is centred from about 530 px.
9. The 404 is Indonesian only.
10. The landing card's title takes up to four lines at 52/58 (the board draws three).
11. Page-height targets taken from the canvas and the reference build instead of spec-landing's older budgets.
12. The CI check and the payment note arrive together in Part D.
