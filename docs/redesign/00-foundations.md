# Phase 00: Foundations: tokens, fonts, formats, errors, primitives, brand and the QA kit

Phase 00 is two parts, each one session and one PR (lead ruling 1):

| Part | Branch | Builds | Session ends with |
|---|---|---|---|
| A | `redesign/00-foundations` | tokens and the alias block, fonts and Angka, `lib/` modules, the Indonesian default and register, the error codes, primitives rows 1-19, 28-30, 33, 34, `PageHeader`, `DateText`, brand assets, icons, `/qa`, the static rule tests | `npm test`, `npm run typecheck`, `npm run build` green |
| B | `redesign/00-qa-kit` | `SQLITE_PATH`, the QA seed, the QA stack, routes, browser checks, the gate and the enforcement table | `QA_PHASE=00 npm run qa` ends with `Gate passed.` |

Part B starts from a `main` that contains Part A.

---

# Part A: Foundations

**Goal.** Put the "Buku Terang" design system under the app without rebuilding any surface: the token file and
the alias block that keeps every legacy page rendering, Atkinson Hyperlegible Next, Literata and the Angka digits,
one module each for breakpoints, motion, formats, locale, theme, layers and errors, Indonesian as the default with
the "Anda" register and the role words, the client error codes in both dictionaries, the primitives of
DECISIONS §9 rows 1-19, 28-30, 33 and 34 plus `PageHeader` and `DateText`, the brand assets and icons, the `/qa`
gallery that shows every primitive in every state, and the static tests that keep all of it honest.

- **Depends on:** nothing (today's `main`).
- **Branch:** `redesign/00-foundations`.
- **Files touched:**
  - New: `frontend/app/tokens.css`, `frontend/app/tokens-legacy.css`, `frontend/app/ui.css`, `frontend/app/fonts.ts`,
    `frontend/app/fonts/angka.woff2`, `frontend/app/qa/page.tsx`, `frontend/app/qa/Gallery.tsx`;
    `frontend/lib/{breakpoints,motion,format,locale,theme,errors,layers}.ts`;
    `frontend/lib/{palette,tokens-lint,ui-rules,register,format,errors}.test.mjs`; `frontend/qa/enforce.mjs`,
    `frontend/qa/dicts.mjs`; `frontend/components/ui/{Button,IconButton,Field,Checkbox,Radio,Switch,SegmentedControl,Chip,Tag,CountBadge,StatusPill,NoticeRow,Dialog,Popover,Card,PersonRow,Avatar,GenderGlyph,RadioCard,ConfirmDialog,PageHeader,DateText}.tsx`;
    `frontend/components/ui/states/{Skeleton,EmptyState,ErrorState,StateScreen}.tsx`;
    `frontend/components/brand/{Mark,Wordmark,GarisKeluarga}.tsx`, `frontend/components/brand/colors.ts`;
    `frontend/scripts/build_icons.py`; `frontend/public/favicon.ico`, `frontend/public/icon-512-maskable.png`,
    `frontend/public/email/wordmark.png`; `frontend/components/chrome/ThemeSync.tsx`;
    `frontend/lib/{layers,motion,theme}.test.mjs`.
  - Changed: `frontend/app/layout.tsx`, `frontend/app/globals.css` (its token blocks, its
    focus rules, the rules the rewritten primitives replace; its element selectors go into `:where()`), `frontend/proxy.ts`,
    `frontend/next.config.js`, `frontend/package.json`, `frontend/tsconfig.json`, `.github/workflows/ci.yml`;
    `frontend/components/ui/{Tabs,BottomSheet,Feedback,Menu}.tsx`, `frontend/components/{Logo,ThemeToggle,LangToggle,Providers}.tsx`;
    `frontend/lib/{i18n.tsx,i18n-collab.ts,landing-copy.ts,api.ts,site.ts,people.ts,money.ts,blog.ts}`;
    the `toLocale*` call sites in `frontend/app/trees/[treeId]/{print,reunions,billing}/page.tsx`,
    `frontend/app/trees/[treeId]/person/[id]/page.tsx`, `frontend/app/staf/(shell)/blog/page.tsx`,
    `frontend/app/staf/(shell)/blog/[id]/page.tsx`, `frontend/components/comments/Comments.tsx`,
    `frontend/components/staff/ui.tsx`, `frontend/components/proposals/ProposalCard.tsx`,
    `frontend/components/share/ShareView.tsx`; one transition in `frontend/components/tree-view/TreeView.tsx`;
    `frontend/public/{icon.svg,apple-touch-icon.png,icon-192.png,icon-512.png,manifest.webmanifest}`;
    `frontend/components/Modal.tsx` (one label); every `err.message` shown to a person outside the staff pages (Task A7,
    31 files); `frontend/AGENTS.md` (added to git if untracked).
  - Removed: nothing. `components/Modal.tsx`, `TopBar.tsx`, `ThemeToggle.tsx`, `LangToggle.tsx` and the other
    legacy files of CONTRACTS §11.1 stay until the phase that removes their last importer.
- **Size:** L: about 110 files. Every task ships as a patch that was built and tested commit by commit, so the work
  is applying, reading and checking, not inventing. Ten commits.

**What does not change here:** no page, panel, tree or landing layout is rebuilt; no backend file changes; no route
is added except `/qa`. Legacy pages keep their legacy classes and render through the alias block, so at the end of
Part A they look "new colours and fonts on old shapes": greens and leaf paper instead of cream and gold, Atkinson
instead of Inter, Literata headings instead of Fraunces, square-ish radii where a legacy rule uses an aliased radius.
That is expected; the surface phases replace those rules. The new primitives appear only on `/qa` and inside the
four restyled components (`Tabs`, `BottomSheet`, `Feedback`, `Menu`), whose existing callers keep working. The QA
kit, the QA seed and the gate arrive in Part B; Part A verifies with `npm test`, `npm run typecheck` and
`npm run build`, plus the manual checks of each task.

## Before you start (Part A)

Read, in this order: `CLAUDE.md`; `frontend/AGENTS.md`; `docs/redesign/README.md`; `docs/redesign/CONTRACTS.md`
(all of it; it wins on every name, prop, key, path and command); this Part A. Then the sources this part cites:

- DECISIONS §2.1, §3.1-§3.9, §4.1-§4.8, §5.1-§5.8, §6.1-§6.4, §7.1-§7.3, §7.6, §9 (rows 1-19, 28-30, 33, 34),
  §11.1, §11.2, §11.8, §11.10, §11.11, §11.16-§11.19, §11.28, §11.31, §12.7, §12.9, §12.12.
- spec-pages §0.5, §0.6, §0.7, §0.8, §0.9, §0.10; spec-editor §6.3, §6.7.
- `docs/redesign/reference/tokens.css` (the file to ship), `reference/palette/palette.py` and `pairs.md`,
  `reference/fonts/angka.woff2`, `reference/kit/recipes.mjs` (the functions named in each task),
  `reference/kit/RECIPES.md` (find a section with `grep -n '^## ' docs/redesign/reference/kit/RECIPES.md` and read
  only that section), `reference/kit/helmet.html` (hover, pressed and focus behaviour), `reference/canvas/BOARDS.md`
  §2.2 (Fondasi), §2.3 (Merek), §9.4 (Kesalahan).
- Next 16 docs in `frontend/node_modules/next/dist/docs/`: `01-app/03-api-reference/02-components/font.md`
  ("`subsets`", "`preload`", "`declarations`", "Using a font definitions file"),
  `01-app/01-getting-started/11-css.md` ("Ordering and Merging"), `01-app/02-guides/preventing-flash-before-hydration.md`,
  `01-app/03-api-reference/03-file-conventions/proxy.md`, `01-app/03-api-reference/04-functions/headers.md`,
  `01-app/03-api-reference/04-functions/cookies.md`, `01-app/03-api-reference/04-functions/generate-viewport.md`
  ("`themeColor`", "With media attribute"), `01-app/03-api-reference/04-functions/generate-metadata.md` ("`title`"),
  `01-app/03-api-reference/04-functions/not-found.md`, `01-app/02-guides/migrating/from-vite.md`
  (`allowImportingTsExtensions`), `01-app/02-guides/upgrading/version-16.md` ("`next lint` Command").

Branch from an up-to-date `main`:

```sh
git checkout main && git pull --ff-only
git checkout -b redesign/00-foundations
```

Baseline (must pass before the first edit; if one fails on a clean `main`, stop and report it in the PR):

```sh
cd frontend && npm ci && npx tsc --noEmit && npm run build
cd ../backend && python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt && .venv/bin/python manage.py test
```

Python 3.12, as in CI and the Dockerfile; the macOS `python3` (3.9) is too old for Django 5.0. Port 3000 may belong to another
project on this machine, so this file starts the app on 3210.

**The patches.** `docs/redesign/reference/foundations/` holds one patch per task (`a01-a03-…` to `a12-…`, then `b01-…` to
`b04-…` for Part B). They are the design session's tested result: each commit passed `npm test` and
`npm run typecheck` by itself, the whole chain passed the full gate twice, and every dialog, sheet, menu and toast was
driven in a browser at 1440 x 900 and 390 x 844. Use them like this, from the repo root:

```sh
git apply --check docs/redesign/reference/foundations/<patch> && git apply docs/redesign/reference/foundations/<patch>
git diff --stat        # exactly the files of the task's "Where"
```

Apply them in order, one task at a time, read the diff, then do the task's acceptance. If `--check` fails because `main` has
moved, use `git apply -3`, resolve by the task's text, and say so in the PR description. The text of a task and its
patch say the same thing; if you find a difference, DECISIONS.md decides and the PR description reports it. Tasks A1-A3
are also written out in full below: their patch is the same content, ready to apply.

If `git ls-files docs/redesign | head -1` prints nothing, the plan is not in git yet: make the branch's first commit
`docs(redesign): the redesign plan` with `git add docs/redesign`.

Before-screenshots: none in Part A. The QA kit that takes and stores screenshots arrives in Part B
(CONTRACTS §9.3: committed before-shots start with phase 01). Note the look of `/`, `/login` and one tree page
on your machine for the PR description if you like; never screenshot a tree from the dev database (it holds real
families).

**Rules that bite in this phase:**
- **The dev database holds real families.** Never open, query, seed or screenshot it (`backend/db.sqlite3` or the
  Postgres of `docker-compose`). Part A needs no database at all.
- **`tokens.css` is copied, not written.** Copy `docs/redesign/reference/tokens.css` and make exactly the three
  changes of CONTRACTS §2.1. Every value the primitives need that `tokens.css` lacks goes into `ui.css`, built
  only from `var(--…)` tokens.
- **CSS order is the cascade.** Global CSS is imported only in layouts, in the order `globals.css` →
  `tokens.css` → `tokens-legacy.css` → `ui.css` (CONTRACTS §2.1). New rules win ties against legacy ones only
  because they load later; never import CSS from a component.
- **next/font runs once per font.** Only `app/fonts.ts` calls a loader (CONTRACTS §3). `subsets: ["latin"]` is the
  preload list in Next 16 (`font.md`, "`subsets`"); adding `latin-ext` would preload it.
- **Tested modules are plain TypeScript.** Every `lib/*.ts` that a `.test.mjs` imports uses relative imports with
  an explicit `.ts` extension for runtime imports, no `@/`, no JSON imports, no `enum`, `namespace` or parameter
  properties, and no React (CONTRACTS §4). `lib/i18n.tsx` and `lib/api.ts` are not importable by tests: tests
  read dictionaries through `qa/dicts.mjs`, and `lib/errors.ts` recognises `ApiError` by shape.
- **No hex colour in `.ts`/`.tsx`** outside the permanent exemptions (`app/tokens.css`, `app/global-error.tsx`,
  `components/brand/**`, tests, `qa/**`; `lib/og-tokens.ts` from phase 05). `<meta name="theme-color">` values live
  in `components/brand/colors.ts`.
- **No literal motion values outside `tokens.css`:** a duration, delay or `cubic-bezier()` in a `transition` or
  `animation` declaration of `ui.css` or an inline style fails `ui-rules`. Derive with `calc(var(--dur-…) * n)`
  where DECISIONS gives a value that has no token (Appendix 1).
- **Disabled with a reason is `aria-disabled`, not `disabled`** (DECISIONS §12.12, CONTRACTS §5): it keeps focus
  and its classes, shows the reason as a visible `aria-hidden` line named by `aria-describedby`, and does nothing
  when activated. Hover and pressed styles never apply to a disabled control (§12.7).
- **Existing APIs stay.** `Tabs`, `Menu`, `FeedbackProvider`/`useFeedback` and the legacy `BottomSheet` props keep
  their signatures; every current caller must compile and behave as before.
- **Next 16 has no `next lint`** (`version-16.md`, "`next lint` Command"); this plan adds no ESLint. The checks are
  `npm test`, `npm run typecheck` and `npm run build`.
- **Indonesian first.** Every new key exists in `id` and `en`; Indonesian copy is quoted from DECISIONS or the
  specs exactly; English is the literal translation unless a source gives it.

## Task A1: Tokens, the alias block and the CSS order (commit 1)

### A1.1 What
Ship `tokens.css` (the reference file with the three CONTRACTS §2.1 changes), `tokens-legacy.css` (the alias block
of CONTRACTS §2.4) and an empty `ui.css`; import them in the CONTRACTS order; delete the legacy token blocks and the
three legacy rules that switch the focus ring off; rename the one legacy class that collides with a token class
in a misleading way (`.notice`, which would turn every legacy info box amber).

### A1.2 Where
New `frontend/app/tokens.css`, `frontend/app/tokens-legacy.css`, `frontend/app/ui.css`. Changed
`frontend/app/globals.css`, `frontend/app/layout.tsx`, and the ten `notice` class names listed in step 5.

### A1.3 How
1. `cp docs/redesign/reference/tokens.css frontend/app/tokens.css`, then make exactly these changes:
   - Delete the block that starts with the comment `/* Canvas only (round 3). In the app, next/font/local provides
     "Angka"` and ends with the closing `}` of that `@font-face` (the canvas-only Angka face).
   - In the theme-free `:root { … }` block, delete the three lines `--font-atkinson: …`, `--font-literata: …`,
     `--font-angka: …` and insert this block directly after the file's header comment:
     ```css
     /* next/font sets these three on <html> (app/fonts.ts). Unlayered declarations always beat a layer, so these
        canvas names apply only where next/font is absent (CONTRACTS §2.1). */
     @layer fallback {
       :root {
         --font-atkinson: "Atkinson Hyperlegible Next";
         --font-literata: "Literata";
         --font-angka: "Angka";
       }
     }
     ```
   - At the end of the theme-free `:root { … }` block (after `--ease-move`), add the runtime group of CONTRACTS §2.3:
     ```css
       /* runtime: written by components at run time (CONTRACTS §2.3); a phase that adds one adds it here */
       --row: 0;            /* generation row of a first reveal */
       --item: 0;           /* child index of an expanding family */
       --vv-bottom: 0px;    /* keyboard inset under a sticky composer footer */
       --sheet-top: 0px;    /* height of the open phone sheet above the viewport bottom */
     ```
   Nothing else changes: values, base classes, media queries and the reduced-motion block stay byte for byte.
2. `frontend/app/tokens-legacy.css`, the whole file:
   ```css
   /* Legacy aliases (CONTRACTS §2.4). Old names used by globals.css, landing.css, blog.css and staff.css, mapped
      to Buku Terang tokens so every legacy page renders. New code never uses these names. Deleted in phase 10. */
   :root,
   [data-theme] {
     --accent-fill: var(--accent);
     --accent-fill-hover: var(--accent-hover);
     --forest-900: var(--link);
     --forest-800: var(--link);
     --forest-700: var(--link);
     --forest-600: var(--link);
     --forest-500: var(--link);
     --forest-400: var(--link);
     --forest-tint: var(--accent-tint);
     --gold-600: var(--ink-soft);
     --gold-500: var(--border-control);
     --gold-400: var(--on-deep-soft);
     --gold-100: var(--surface-2);
     --gold-border: var(--border);
     --cream: var(--surface);
     --parchment: var(--surface-2);
     --sand: var(--surface-2);
     --danger-soft: var(--danger-tint);
     --danger-border: var(--danger-edge);
     --pending-border: var(--pending-edge);
     --surface-raised: var(--float-surface);
     --topbar-bg: var(--surface);
     --input-bg: var(--surface);
     --input-glass: var(--surface);
     --border-strong: var(--border-control);
     --overlay: var(--scrim);
     --canvas-dot: transparent;
     --person-male: var(--male-edge);
     --person-female: var(--female-edge);
     --person-neutral: var(--none-edge);
     --link-parent: var(--line);
     --link-couple: var(--line);
     --link-hi: var(--path);
     --grad-hero: var(--deep);
     --grad-gold: var(--surface-2);
     --grad-forest: var(--accent);
     --shadow-sm: 0 0 #0000;
     --shadow: 0 0 #0000;
     --shadow-md: 0 0 #0000;
     --shadow-lg: var(--shadow-float);
     --ring: 0 0 0 3px var(--focus);
     --r-xs: var(--r-sm);
     --r: var(--r-md);
     --r-xl: var(--r-lg);
     --r-full: var(--r-pill);
     --t-2xs: var(--t-small);
     --t-xs: var(--t-small);
     --t-sm: var(--t-small);
     --t-md: var(--t-body);
     --t-base: var(--t-body);
     --t-lg: var(--t-read);
     --t-xl: var(--t-h3);
     --t-2xl: var(--t-h2);
     --t-3xl: var(--t-h1);
     --t-4xl: var(--t-display);
     --ease: var(--ease-standard);
     --ease-out: var(--ease-enter);
     --gutter: var(--page-pad);
     --content-max: var(--w-content);
     --appbar-h: var(--h-topbar);
     --font-mono: var(--font-code);
   }
   ```
   The selector includes `[data-theme]` so a nested theme scope recomputes the aliases from its own tokens.
3. `frontend/app/ui.css`, created now with only this header (Tasks A8-A11 append to it):
   ```css
   /* Primitive classes that tokens.css lacks (CONTRACTS §2.1). Values only through var(--…) tokens; no literal
      colours, durations, easings or radii. Later phases append one block per primitive they own. */
   ```
4. `frontend/app/globals.css`: delete from the first line of the file through the closing `}` of the
   `:root[data-theme="dark"] { … }` block (today lines 1-174: the header comment, `:root { … }`, the dark-theme
   comment and block). The file then starts with `* {`. Put this comment above it:
   `/* Legacy styles. Tokens: tokens.css (aliases: tokens-legacy.css). Surface phases delete the rules they replace. */`.
   Then delete these three legacy rules, which switch the §5.3 focus ring off for every link, button and field
   (tokens.css `:focus-visible` then applies everywhere):
   - `a:focus-visible { outline: none; box-shadow: var(--ring); border-radius: var(--r-xs); }`
   - the two-selector rule `button:focus-visible,` / `.btn:focus-visible { outline: none; box-shadow: var(--ring); }`
   - the rule `input:focus, select:focus, textarea:focus { outline: none; border-color: var(--forest-500); box-shadow: var(--ring); }`
     (it follows the `textarea::placeholder` rule).
   Keep every other `:root[data-theme="dark"] .x { … }` override further down; they read aliased names.
5. Rename the legacy class `notice` to `legacy-note` (tokens.css `.notice` is the amber notice row, DECISIONS §9
   row 11): in `frontend/app/globals.css` the selectors `.notice`, `.notice .lucide` and `.print-notes .notice`;
   in TSX the `notice` token of the `className` at `app/trees/[treeId]/print/page.tsx` (two), 
   `app/trees/[treeId]/person/[id]/page.tsx`, `app/pay/[token]/page.tsx`, `app/trees/[treeId]/billing/page.tsx`,
   `app/checkout/[orderId]/page.tsx`, `components/relationship-form/MergeForm.tsx`,
   `components/person-detail/PersonDetailPanel.tsx`, `components/timeline/LifeTimeline.tsx`,
   `components/media/MediaGallery.tsx`. `st-notice` (staff) is a different class; leave it.
6. `frontend/app/layout.tsx`: replace `import "./globals.css";` with the four imports, in this order:
   ```ts
   import "./globals.css";
   import "./tokens.css";
   import "./tokens-legacy.css";
   import "./ui.css";
   ```
   The component-level imports of `landing.css` (`components/landing/Landing.tsx`), `blog.css`
   (`components/blog/BlogChrome.tsx`) and `staff.css` (`app/staf/(shell)/layout.tsx`,
   `app/staf/(shell)/blog/[id]/page.tsx`) stay until phases 06 and 09 move them.

### A1.4 Acceptance
- `diff docs/redesign/reference/tokens.css frontend/app/tokens.css` shows only: the removed canvas `@font-face`
  block, the three moved `--font-*` lines, the added `@layer fallback` block and the four runtime lines.
- `grep -nE '@font-face|fonts\.gstatic' frontend/app/tokens.css` prints nothing.
- `grep -nE -- '--(forest-900|accent-fill|gold-600):' frontend/app/globals.css` prints nothing.
- `grep -rnwE --include='*.tsx' 'className="notice|notice mb-0|"notice ' frontend/app frontend/components` prints nothing.
- `grep -nE 'outline: none; box-shadow: var\(--ring\)' frontend/app/globals.css` prints only the `.tree-card` rule.
- `cd frontend && npm run build` passes.
- Manual: `cd frontend && npm run dev -- -p 3210`, open `http://localhost:3210/login` (no backend needed to render): leaf-green
  page, dark green-black ink, no gold anywhere; Tab to a button shows a 3 px green outline with a 2 px gap.

### A1.5 Verify
```sh
cd frontend
diff ../docs/redesign/reference/tokens.css app/tokens.css
grep -nE -- '--(row|item|vv-bottom|sheet-top):' app/tokens.css   # four lines
npm run build
```

## Task A2: Fonts and the Angka digits (commit 1)

### A2.1 What
Atkinson Hyperlegible Next for every control and text, Literata for headings and names at 24 px and up (not
preloaded), and the 3,648-byte Angka face (Literata digits, `%`, `±`, en dash) first in `--font-sans`, loaded by
`next/font` from one font definitions file (DECISIONS §4.1-§4.3, CONTRACTS §3).

### A2.2 Where
New `frontend/app/fonts.ts`, `frontend/app/fonts/angka.woff2`. Changed `frontend/app/layout.tsx`.

### A2.3 How
1. `mkdir -p frontend/app/fonts && cp docs/redesign/reference/fonts/angka.woff2 frontend/app/fonts/angka.woff2`.
   Never rebuild it; DECISIONS §4.3 documents how it was made.
2. `frontend/app/fonts.ts` (the options are DECISIONS §4.2's, verbatim; the definitions-file pattern is
   `font.md`, "Using a font definitions file"):
   ```ts
   import { Atkinson_Hyperlegible_Next, Literata } from "next/font/google";
   import localFont from "next/font/local";

   // UI face. subsets is the PRELOAD list in Next 16 (font.md, "subsets"): latin only; latin-ext loads by unicode-range.
   const atkinson = Atkinson_Hyperlegible_Next({
     subsets: ["latin"],
     weight: ["400", "500", "600", "700"], // Google serves one variable file for these four
     style: ["normal"],
     display: "swap",
     variable: "--font-atkinson",
     fallback: ["system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
   });

   // Book face: headings, display, names at 24 px and up, the cover, blog body. Not preloaded.
   const literata = Literata({
     subsets: ["latin"],
     weight: ["400", "500", "600", "700"],
     style: ["normal"],
     display: "swap",
     preload: false,
     variable: "--font-literata",
     fallback: ["Georgia", "Times New Roman", "serif"],
   });

   // Plain-zero digits for every number (Literata subset, DECISIONS §4.3). .code is the only opt-out.
   const angka = localFont({
     src: "./fonts/angka.woff2",
     weight: "400 700",
     style: "normal",
     display: "swap",
     preload: true,
     variable: "--font-angka",
     adjustFontFallback: false,
     declarations: [{ prop: "unicode-range", value: "U+0025, U+0030-0039, U+00B1, U+2013" }],
   });

   /** Every root layout puts this on <html className> (CONTRACTS §3). */
   const fontVariables = `${atkinson.variable} ${literata.variable} ${angka.variable}`;

   export { atkinson, literata, angka, fontVariables };
   ```
3. `frontend/app/layout.tsx`: delete the `Fraunces, Inter` import and both loader calls; add
   `import { fontVariables } from "./fonts";` and render `<html lang={lang} className={fontVariables} suppressHydrationWarning>`.
   (Task A4 replaces the theme script and Task A6 the language default in the same file.)

### A2.4 Acceptance
- `cmp docs/redesign/reference/fonts/angka.woff2 frontend/app/fonts/angka.woff2` prints nothing; `wc -c` gives 3648.
- `grep -rn 'from "next/font' frontend/app frontend/components frontend/lib` prints only lines of `frontend/app/fonts.ts`.
- `grep -rnE 'Fraunces|\bInter\b|--font-display|--font-body' frontend/app/layout.tsx frontend/app/fonts.ts` prints nothing.
- After `npm run build && npm run start -- -p 3210`: `curl -sI http://localhost:3210/login | grep -i '^link' | grep -o 'as="font"' | wc -l`
  prints `2` (Atkinson latin and Angka; a dynamic page sends its preloads in the `Link` header, a static one as `<link>`
  tags. Part B's `fonts` check reads both and verifies which two).
- `grep -rlE 'U\+0?025, ?U\+0?030-0?039' frontend/.next/static` prints at least one CSS file (the Angka face).
- Manual: on `/login`, type `1940` into a field: the zero has no slash; in DevTools > Rendered Fonts the digits
  report the Angka face.

### A2.5 Verify
```sh
cd frontend && npm run build
# start `npm run start -- -p 3210` in the background, then:
curl -sI --retry 20 --retry-connrefused --retry-delay 1 http://localhost:3210/login \
  | grep -i '^link' | grep -o 'as="font"' | wc -l      # 2
# stop the server afterwards
```

## Task A3: The test runner, the enforcement table, the palette and token tests (commit 1)

### A3.1 What
`npm test` (node's own test runner over `lib/**/*.test.mjs`) and `npm run typecheck`; the frozen enforcement table
`qa/enforce.mjs` that every static test and, in Part B, every browser check reads; `qa/dicts.mjs`, which gives tests
the i18n dictionaries as objects; the contrast test (DECISIONS §3.8 rule 8, G15) and the token lint (DECISIONS
§11.2); `npm test` in CI.

### A3.2 Where
Changed `frontend/package.json`, `frontend/tsconfig.json`, `.github/workflows/ci.yml`. New `frontend/qa/enforce.mjs`,
`frontend/qa/dicts.mjs`, `frontend/lib/palette.test.mjs`, `frontend/lib/tokens-lint.test.mjs`.

### A3.3 How
1. `frontend/package.json` `scripts` gains exactly (CONTRACTS §9.2; `qa` and `qa:stack` come in Part B):
   ```json
   "test": "node --experimental-strip-types --test \"lib/**/*.test.mjs\"",
   "typecheck": "tsc --noEmit --incremental false"
   ```
   Node prints a `MODULE_TYPELESS_PACKAGE_JSON` warning when a test imports a `.ts` file; it is expected. Do not add
   `"type": "module"` (it would turn `next.config.js` into ESM).
2. `frontend/tsconfig.json` `compilerOptions` gains `"allowImportingTsExtensions": true` (valid with `noEmit`,
   `from-vite.md`). Nothing else changes.
3. `.github/workflows/ci.yml`, job `frontend`: after the step `- run: npx tsc --noEmit` add `- run: npm test`.
4. `frontend/qa/enforce.mjs`, the whole file (frozen from this commit: CONTRACTS §9.3 rule 2):
   ```js
   // qa/enforce.mjs: when each check stops warning and starts failing (CONTRACTS §9.6). Frozen: never change a
   // number, a path or a name here to make the gate pass (CONTRACTS §9.3 rule 2).

   export const ENFORCE_FROM = {
     // static checks, inside `npm test`
     palette: 0, tokens: 0, "ui-rules": 0, register: 0, format: 0, errors: 0,
     "tree-layout": 2, lineage: 2, "card-fit": 2, "tree-lines": 2, "kin-path": 5,
     // browser checks, inside `npm run qa` (tree-lines is both: lib/tree-lines.test.mjs and the browser check)
     boot: 0, "text-size": 0, targets: 0, "one-filled": 0, axe: 0, "one-h1": 0, theme: 0, "reduced-motion": 0,
     fonts: 0, copy: 0, noindex: 0, "tree-names": 2, "tree-commits": 2,
     "budget-share": 5, "budget-landing": 6, og: 5, perf: Infinity, "shots-size": Infinity,
   };
   /** Site checks run (as WARN) from this phase even before they are enforced. */
   export const RUNS_FROM = { "budget-share": 2, "budget-landing": 0, perf: 0, "shots-size": 0 };
   /** og: share, join and pay cards fail from 05; every other card from 06. */
   export const OG_FROM = { share: 5, join: 5, pay: 5, other: 6 };

   /** Legacy files (path suffix; route-group segments such as "(id)/" are ignored) → the first phase in which their
    *  ui-rules and tokens violations fail. An object limits the entry to the checks it names. */
   export const LEGACY_FILES = {
     "app/globals.css": 10,
     "components/landing/landing.css": 6,
     "components/blog/blog.css": 9,
     "components/staff/staff.css": 9,
     "lib/og-image.tsx": 5,
     "app/share/[token]/opengraph-image.tsx": 5,
     "app/opengraph-image.tsx": 6,
     "app/twitter-image.tsx": 6,
     "app/en/opengraph-image.tsx": 6,
     "app/en/twitter-image.tsx": 6,
     "app/blog/[slug]/opengraph-image.tsx": 9,
     "lib/landing-copy.ts": { register: 6 },
   };
   /** Component-local custom properties of legacy CSS: accepted before the phase given, failing from it. */
   export const LEGACY_LOCAL = {
     "--lp-deep": 6, "--lp-deep-2": 6, "--lp-on-deep": 6, "--lp-on-deep-soft": 6, "--lp-on-deep-line": 6,
     "--bo-side": 9, "--c": 10,
   };
   /** Permanent exemptions from ui-rules and tokens (CONTRACTS §9.6). */
   export const EXEMPT = [
     "app/tokens.css", "lib/og-tokens.ts", "app/global-error.tsx", "components/brand/**",
     "**/*.test.mjs", "lib/test-fixtures/**", "qa/**",
   ];

   /** QA_PHASE as an integer 0-10, or null when unset (CI, plain `npm test`). */
   export function phaseFromEnv(env = process.env) {
     if (env.QA_PHASE === undefined || env.QA_PHASE === "") return null;
     const n = Number(env.QA_PHASE);
     if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error(`QA_PHASE must be an integer 0-10, got "${env.QA_PHASE}"`);
     return n;
   }
   export const norm = (p) =>
     p.replace(/\\/g, "/").replace(/^\.?\//, "").replace(/^frontend\//, "").replace(/\/\([^/]+\)(?=\/)/g, "").replace(/^app\/\([^/]+\)\//, "app/");
   /** The phase from which `check` fails in a legacy `file`, or null when the file is not legacy for that check. */
   export function legacyPhase(file, check) {
     const f = norm(file);
     for (const [suffix, v] of Object.entries(LEGACY_FILES)) {
       if (f !== suffix && !f.endsWith("/" + suffix)) continue;
       if (typeof v === "number") return check === "register" ? null : v;
       return v[check] ?? null;
     }
     return null;
   }
   export function isExempt(file) {
     const f = norm(file);
     return EXEMPT.some((g) =>
       g.startsWith("**/") ? f.endsWith(g.slice(4)) : g.endsWith("/**") ? f.startsWith(g.slice(0, -2)) : f === g);
   }
   /** WARN or FAIL for one static violation. Without QA_PHASE (CI) legacy files warn and everything else fails. */
   export function staticLevel(check, file, phase = phaseFromEnv()) {
     const lp = legacyPhase(file, check);
     if (lp !== null) return phase !== null && phase >= lp ? "FAIL" : "WARN";
     if (phase === null) return "FAIL";
     return phase >= (ENFORCE_FROM[check] ?? 0) ? "FAIL" : "WARN";
   }
   /** WARN or FAIL for one browser problem in `phase`. */
   export function browserLevel(check, phase, ogKind = "other") {
     const from = check === "og" ? (OG_FROM[ogKind] ?? OG_FROM.other) : (ENFORCE_FROM[check] ?? 0);
     return phase >= from ? "FAIL" : "WARN";
   }
   /** Report one static violation: a WARN prints a `QA-WARN` line (collected by qa/run.mjs), a FAIL is returned. */
   export function report(check, file, line, detail, phase = phaseFromEnv()) {
     const level = staticLevel(check, file, phase);
     const text = `${norm(file)}:${line} ${detail}`;
     if (level === "WARN") console.log(`QA-WARN ${check} ${text}`);
     return level === "FAIL" ? text : null;
   }
   ```
   `**/*.test.mjs` matches by the suffix `.test.mjs` (`g.slice(4)` drops `**/*`).
5. `frontend/qa/dicts.mjs`, the whole file:
   ```js
   // qa/dicts.mjs: the i18n dictionaries as plain objects for node tests and the QA copy check. lib/i18n.tsx holds
   // JSX, so it cannot be imported by node; this reads every `const <name>: Dict = { … }` in lib/i18n*.ts(x) as
   // text and evaluates the object literal. "en" and "<x>En" are English, "id" and "<x>Id" Indonesian. A spread
   // (`...KIN_WORDS.id`) evaluates to nothing.
   import { readFileSync, readdirSync } from "node:fs";
   import { fileURLToPath } from "node:url";

   const LIB = fileURLToPath(new URL("../lib/", import.meta.url));

   function literalAt(src, open) {
     let depth = 0;
     for (let i = open; i < src.length; i++) {
       const c = src[i];
       if (c === '"' || c === "'" || c === "`") {
         for (i++; i < src.length && src[i] !== c; i++) if (src[i] === "\\") i++;
         continue;
       }
       if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
       if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i) + 1; continue; }
       if (c === "{") depth++;
       else if (c === "}" && --depth === 0) return src.slice(open, i + 1);
     }
     throw new Error("qa/dicts.mjs: unclosed dictionary literal");
   }
   const scope = new Proxy({}, { has: () => true, get: (_, k) => (k === Symbol.unscopables ? undefined : {}) });
   const evaluate = (text) => Function("scope", `with (scope) { return (${text}); }`)(scope);

   /** { en, id, files }: merged in the order the app merges them (lib/i18n.tsx first, then the others by name). */
   export function loadDicts() {
     const en = {}, id = {}, files = [];
     const names = readdirSync(LIB).filter((n) => /^i18n[\w-]*\.tsx?$/.test(n))
       .sort((a, b) => (a === "i18n.tsx" ? -1 : b === "i18n.tsx" ? 1 : a.localeCompare(b)));
     for (const file of names) {
       const src = readFileSync(LIB + file, "utf8");
       for (const m of src.matchAll(/(?:export\s+)?const\s+(\w+)\s*:\s*Dict\s*=\s*\{/g)) {
         const locale = m[1] === "en" || /En$/.test(m[1]) ? "en" : m[1] === "id" || /Id$/.test(m[1]) ? "id" : null;
         if (!locale) continue;
         Object.assign(locale === "en" ? en : id, evaluate(literalAt(src, m.index + m[0].length - 1)));
         files.push(`${file}:${m[1]}`);
       }
     }
     return { en, id, files };
   }
   ```
6. `frontend/lib/palette.test.mjs`, the whole file (a port of `docs/redesign/reference/palette/palette.py`: its 82
   pairs per theme plus the three DECISIONS §12.7 additions; hexes read from `app/tokens.css`, so a token change
   is measured in the same commit):
   ```js
   // lib/palette.test.mjs: every contrast pair of DECISIONS §3.9 and §12.7, measured from app/tokens.css.
   // A new token pair is added here in the same change as the token (DECISIONS §3.8 rule 8).
   import { test } from "node:test";
   import assert from "node:assert/strict";
   import { readFileSync } from "node:fs";
   import { report } from "../qa/enforce.mjs";

   const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");
   function block(re) {
     const m = re.exec(css);
     assert.ok(m, `app/tokens.css: no block ${re}`);
     const open = m.index + m[0].length - 1;
     return css.slice(open + 1, css.indexOf("}", open));
   }
   const decls = (body) => Object.fromEntries([...body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)].map((m) => [m[1], m[2].trim()]));
   const poster = decls(block(/\.poster-sheet\s*\{/));
   const THEMES = {
     light: { ...decls(block(/:root,\s*\[data-theme="light"\]\s*\{/)), ...poster },
     dark: { ...decls(block(/:root\[data-theme="dark"\],\s*\[data-theme="dark"\]\s*\{/)), ...poster },
   };
   function hex(theme, name, seen = []) {
     const v = THEMES[theme][name];
     assert.ok(v, `${theme}: --${name} is not declared in app/tokens.css`);
     const ref = /^var\(--([a-z0-9-]+)\)$/.exec(v);
     if (ref) return hex(theme, ref[1], [...seen, name]);
     assert.match(v, /^#[0-9a-f]{6}$/i, `${theme}: --${name} must resolve to #RRGGBB, got ${v}`);
     return v;
   }
   function lum(h) {
     const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
     return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
   }
   const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

   const P = [];
   const txt = (f, b, w) => P.push([f, b, 4.5, w]);
   const gfx = (f, b, w, m = 3.0) => P.push([f, b, m, w]);
   for (const f of ["ink", "ink-soft", "muted"]) for (const b of ["bg", "surface", "surface-2", "accent-tint"]) txt(f, b, `${f} text`);
   txt("placeholder", "surface", "input placeholder");
   txt("ink", "deceased-fill", "deceased name"); txt("ink-soft", "deceased-fill", "deceased years");
   txt("ink", "pending-tint", "pending ghost name"); txt("ink", "chip-bg", "fold pill / overview label text"); txt("ink-soft", "chip-bg", "line chip text");
   for (const b of ["bg", "surface", "surface-2", "accent-tint"]) txt("link", b, "link");
   txt("on-accent", "accent", "filled button"); txt("on-accent", "accent-hover", "filled button hover");
   txt("on-deep", "deep", "cover title/text"); txt("on-deep-soft", "deep", "cover secondary"); txt("deep", "on-deep", "light CTA on deep");
   for (const s of ["danger", "pending", "success", "info"]) {
     txt(s, `${s}-tint`, `${s} text on tint`); txt(s, "bg", `${s} text on bg`); txt(s, "surface", `${s} text on surface`);
     gfx(`${s}-edge`, "bg", `${s} border/icon on bg`); gfx(`${s}-edge`, `${s}-tint`, `${s} border on tint`);
   }
   for (const g of ["male", "female", "none"]) {
     txt(`${g}-edge`, `${g}-tint`, `${g} initials on tint (panel)`);
     gfx(`${g}-edge`, "surface", `${g} glyph edge on living card`); gfx(`${g}-edge`, "deceased-fill", `${g} glyph edge on deceased card`);
   }
   txt("toast-ink", "toast-bg", "toast text"); gfx("toast-ok", "toast-bg", "toast success icon"); gfx("toast-err", "toast-bg", "toast error icon");
   for (const b of ["bg", "surface", "surface-2"]) gfx("border-control", b, "control border");
   gfx("border-control", "deceased-fill", "node edge vs deceased fill");
   gfx("border-control", "bg", "living node edge vs canvas");
   gfx("line", "bg", "descent/couple line vs canvas", 4.5);
   gfx("frame-deceased", "bg", "deceased outer frame vs canvas"); gfx("frame-deceased", "deceased-fill", "deceased inner frame vs fill");
   gfx("path", "bg", "highlighted path vs canvas"); gfx("selected-edge", "bg", "selected edge vs canvas"); gfx("selected-edge", "accent-tint", "selected edge vs its fill");
   gfx("pending-edge", "bg", "pending line vs canvas"); gfx("border-control", "bg", "placeholder dash vs canvas");
   for (const b of ["bg", "surface", "surface-2", "accent-tint"]) gfx("focus", b, "focus ring");
   gfx("accent", "bg", "filled button vs page"); gfx("accent", "surface", "filled button vs surface");
   gfx("leaf", "bg", "mark leaf vs page");
   txt("paper-ink", "paper", "poster name/text"); txt("paper-ink-muted", "paper", "poster years/meta"); gfx("paper-line", "paper", "poster tree line vs paper", 4.5);
   // DECISIONS §12.7, measured pairs added in round 3
   txt("ink-soft", "info-tint", "notice text on info tint"); txt("ink-soft", "pending-tint", "notice text on pending tint"); txt("link", "info-tint", "link on info tint");

   test("palette: 85 pairs per theme meet their minimum", () => {
     assert.equal(P.length, 85);
     const fails = [];
     for (const theme of Object.keys(THEMES)) {
       for (const [f, b, min, what] of P) {
         const r = ratio(hex(theme, f), hex(theme, b));
         if (r < min) {
           const bad = report("palette", "app/tokens.css", 0, `${theme} ${what}: --${f} on --${b} = ${r.toFixed(2)} < ${min}`);
           if (bad) fails.push(bad);
         }
       }
     }
     assert.deepEqual(fails, []);
   });
   ```
   Running it prints 170 measured pairs and no failure (DECISIONS §3.9 lists the same ratios).
7. `frontend/lib/tokens-lint.test.mjs`, the whole file:
   ```js
   // lib/tokens-lint.test.mjs: every custom property used or declared in app/, components/ and lib/ is a token of
   // app/tokens.css (DECISIONS §11.2), or, until phase 10, a legacy alias (app/tokens-legacy.css) or a LEGACY_LOCAL name.
   import { test } from "node:test";
   import assert from "node:assert/strict";
   import { existsSync, readFileSync, readdirSync } from "node:fs";
   import { join } from "node:path";
   import { fileURLToPath } from "node:url";
   import { LEGACY_LOCAL, isExempt, phaseFromEnv, report } from "../qa/enforce.mjs";

   const ROOT = fileURLToPath(new URL("..", import.meta.url));
   const SKIP = new Set(["node_modules", ".next", "test-fixtures"]);
   export function sourceFiles(exts = /\.(css|tsx?)$/) {
     const out = [];
     const walk = (rel) => {
       for (const e of readdirSync(join(ROOT, rel), { withFileTypes: true })) {
         if (SKIP.has(e.name)) continue;
         const p = rel ? `${rel}/${e.name}` : e.name;
         if (e.isDirectory()) walk(p);
         else if (exts.test(e.name) && !e.name.endsWith(".test.mjs")) out.push(p);
       }
     };
     for (const top of ["app", "components", "lib"]) walk(top);
     return out.sort();
   }
   const declared = (rel) =>
     existsSync(join(ROOT, rel)) ? new Set([...readFileSync(join(ROOT, rel), "utf8").matchAll(/(--[a-zA-Z][\w-]*)\s*:/g)].map((m) => m[1])) : new Set();

   test("tokens: every custom property is declared in app/tokens.css", () => {
     const phase = phaseFromEnv();
     const TOKENS = declared("app/tokens.css");
     const LEGACY = declared("app/tokens-legacy.css");
     const allowed = (name) =>
       TOKENS.has(name) ||
       (LEGACY.has(name) && (phase === null || phase < 10)) ||
       (name in LEGACY_LOCAL && (phase === null || phase < LEGACY_LOCAL[name]));
     const fails = [];
     for (const file of sourceFiles()) {
       if (isExempt(file) || file === "app/tokens-legacy.css") continue;
       const lines = readFileSync(join(ROOT, file), "utf8").split("\n");
       const re = file.endsWith(".css") ? /var\(\s*(--[a-zA-Z][\w-]*)|(?:^|[\s;{])(--[a-zA-Z][\w-]*)\s*:/g : /(?:var\(\s*|["'`])(--[a-zA-Z][\w-]*)/g;
       lines.forEach((text, i) => {
         for (const m of text.matchAll(re)) {
           const name = m[1] ?? m[2];
           if (!allowed(name)) {
             const bad = report("tokens", file, i + 1, `${name} is not a token`, phase);
             if (bad) fails.push(bad);
           }
         }
       });
     }
     assert.deepEqual(fails, []);
   });
   ```
   On today's tree after Tasks A1-A2 the only names it meets in non-legacy files are tokens (the runtime `--row` of
   `TreeView.tsx` included); legacy files print `QA-WARN tokens …` lines for `--c` and the `--lp-*` names only.

### A3.4 Acceptance
- `cd frontend && npm test` passes; the output lists `palette: 85 pairs per theme meet their minimum` and
  `tokens: every custom property is declared in app/tokens.css`.
- `QA_PHASE=10 npm test` fails the `tokens` test (the aliases and `LEGACY_LOCAL` names are no longer accepted),
  proving the enforcement table works; `QA_PHASE=00 npm test` passes.
- Temporarily set `--muted: #8A9089;` in the light block of `app/tokens.css`: `npm test` fails with
  `light muted text: --muted on --bg = …`; revert.
- `npm run typecheck` passes.
- `grep -n 'npm test' ../.github/workflows/ci.yml` prints one line.

### A3.5 Verify
```sh
cd frontend
npm test
QA_PHASE=00 npm test
QA_PHASE=10 npm test; echo "exit $? (expected 1)"
npm run typecheck
```

## Task A4: Breakpoints, motion, locale, theme and layers (commit 2)

### A4.1 What
The five small modules every later phase builds on (CONTRACTS §4.1), each with its tests, and the theme wired through one
place.

### A4.2 Where
New `frontend/lib/{breakpoints,motion,locale,theme,layers}.ts`, `frontend/lib/{motion,theme,layers}.test.mjs`,
`frontend/components/chrome/ThemeSync.tsx`. Changed `frontend/app/layout.tsx`, `frontend/components/Providers.tsx`,
`frontend/components/ThemeToggle.tsx`.

### A4.3 How
`git apply docs/redesign/reference/foundations/a04-lib.patch`. What it holds:

| File | Content and the points that matter |
|---|---|
| `lib/breakpoints.ts` | `TABLET` 760, `DESKTOP` 1024, `WIDE` 1280 (JS only, DECISIONS §12.12), `MQ`, `useBreakpoint()`: "phone" on the server and in the first client render |
| `lib/motion.ts` | the numbers of DECISIONS §7.1, `easing(name)` (bisection on the cubic Bézier), `prefersReducedMotion()`, `firstRevealThisSession(path)`. No imports at all: `node --test` and the tree camera load it |
| `lib/locale.ts` | `Locale`, `DEFAULT_LOCALE` "id", `LOCALE_COOKIE`, `LOCALE_HEADER`, `LOCALE_COOKIE_MAX_AGE` (31,536,000 s), `isLocale`, `writeLocale` |
| `lib/theme.ts` | `ThemeChoice`, `THEME_KEY`, `readThemeChoice`, `setThemeChoice`, `isAlwaysLight(pathname)`, `resolveTheme(choice, pathname)`, `THEME_SCRIPT`. One regular expression lists the always-light pages (`/`, `/en`, `/blog/**`, `/checkout/**`, `/pay/**`, `/login/**`, `/join/**`); the script embeds the same one. A phase that adds an always-light route extends that expression and the `LIGHT` list of `lib/theme.test.mjs` in the same commit |
| `lib/layers.ts` | `pushLayer(close)` and `topLayer()`. One capture-phase Escape listener closes only the top layer. Every open layer stands on one extra history entry with the same URL (`history.state.silsilahDepth`), so system Back closes it. Closing with a button leaves that entry behind on purpose: `history.back()` there would race with a menu link that closes the menu and navigates. The next layer reuses the entry, and a Back press that finds only left-over entries walks through them at once |
| `ThemeSync.tsx` | the inline script runs only on a full page load; this client component sets `data-theme` again after a client navigation and when the device switches |

`app/layout.tsx` renders `<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />` in `<head>`
(`01-app/02-guides/preventing-flash-before-hydration.md`); `Providers` renders `<ThemeSync />`; `ThemeToggle` writes
through `setThemeChoice` and renders nothing on an always-light page.

### A4.4 Acceptance
- `npm test`: the 4 `layers`, 3 `motion` and 2 `theme` tests pass. `motion` compares every number with `app/tokens.css`.
- `grep -rn 'silsilah_theme' frontend/app frontend/components frontend/lib` prints only `frontend/lib/theme.ts`.
- `grep -nE '^import' frontend/lib/{motion,locale,theme,layers}.ts` prints nothing.
- Manual: with `localStorage.silsilah_theme = "dark"`, `/trees` is dark, `/login` and `/` stay light, also when you get
  there by a link.

### A4.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task A5: `lib/format.ts` and the end of `toLocale*` (commit 3)

### A5.1 What
Every date, year, age, time and number string from one module with fixed month tables (DECISIONS §4.7, §11.17;
spec-pages §0.5), and no `toLocale*` call left in the app.

### A5.2 Where
New `frontend/lib/format.ts`, `frontend/lib/format.test.mjs`. Changed `frontend/lib/{people,money,blog}.ts` and the call
sites in `app/trees/[treeId]/{print,reunions,billing}/page.tsx`, `app/trees/[treeId]/person/[id]/page.tsx`,
`app/staf/(shell)/blog/page.tsx`, `app/staf/(shell)/blog/[id]/page.tsx`, `components/comments/Comments.tsx`,
`components/staff/ui.tsx`, `components/proposals/ProposalCard.tsx`, `components/share/ShareView.tsx`,
`components/person-detail/PersonDetailPanel.tsx`.

### A5.3 How
`git apply docs/redesign/reference/foundations/a05-format.patch`.

- Exports: those of CONTRACTS §4.1, plus `todayIso(now?)` (today in WIB, "2026-12-13") and
  `num(n, locale?, maxFraction?)` ("1.490.000"; `Intl.NumberFormat` with a fixed locale cannot mismatch).
- Card and panel strings are the §4.7 table, row by row. Cases the table leaves open: a living person with an
  uncertain year reads "lahir ± 1943" / "Lahir sekitar 1943"; "before" and "after" years also take "±" on cards; a range
  has one "±", in front, when either year is uncertain; when one date is uncertain the panel shows years only and no age.
- English: "born 1965", "died 2015", "year not added", "Living", "aged 61" (spec-pages §0.5), "died, year not added",
  "Deceased · year not added", "Birth year not added".
- Calendar dates never pass through a time zone. Timestamps use the device's zone, except `stamp(…, { wib: true })`,
  which adds 7 hours and writes " WIB". A reunion therefore shows the hour its organiser typed, in Makassar too.
- `relative()` counts elapsed time: under 24 h "jam lalu", under 48 h "kemarin", under 7 days "hari lalu", then the date.
- `lib/people.ts` `year`, `preciseYear`, `lifespan`, `ageFrom`, `formatDate`, `formatPersonDate` become thin wrappers
  (deleted in phase 10). `PersonDetailPanel`'s own `lifeLine` is deleted; its two callers use `lib/format.ts`.

### A5.4 Acceptance
- `grep -rnE 'toLocale(Date|Time)?String' frontend/app frontend/components frontend/lib` prints nothing.
- `npm test`: 17 `format` tests pass: the 11 rows of §4.7 each have their own, then English, the dash and "±" rules,
  `day`/`dayLong`/`event`, the month tables, `relative` with a fixed `now`, and `stamp`/`age`/`todayIso`/`num`.

### A5.5 Verify
```sh
cd frontend && npm test && npm run typecheck && ! grep -rnE 'toLocale(Date|Time)?String' app components lib
```

## Task A6: Indonesian by default, the "Anda" register and the role words (commit 4)

### A6.1 What
Indonesian on every route unless the person chose English, decided on the server; "Anda" everywhere; the role words
Pemilik / Kontributor / Pembaca; the product's name "Jejak Silsilah"; the shared keys of CONTRACTS §7.2.

### A6.2 Where
New `frontend/lib/register.test.mjs`. Changed `frontend/proxy.ts`, `frontend/app/layout.tsx`,
`frontend/components/{Providers,LangToggle,ThemeToggle,TopBar}.tsx`, `frontend/lib/{i18n.tsx,i18n-collab.ts,site.ts}`, and
the product name in `app/{error,login/page,blog/page}.tsx`, `app/blog/rss.xml/route.ts`, `app/pay/[token]/page.tsx`,
`app/checkout/[orderId]/page.tsx`, the three staff files of the patch, `components/landing/Landing.tsx`,
`components/blog/BlogChrome.tsx`, `components/share/ShareView.tsx`.

### A6.3 How
`git apply docs/redesign/reference/foundations/a06-indonesian.patch`.

1. `proxy.ts` (`03-file-conventions/proxy.md`): `/en` and `/en/**` are English; `/`, `/blog`, `/blog/**` Indonesian; every
   other page follows `?lang=` (which also sets the cookie), then the cookie `silsilah_locale`, then "id". It passes the
   answer in the header `x-silsilah-lang`.
2. `app/layout.tsx` reads that header, renders `<html lang>` and gives `Providers` an `initialLocale`, so the first
   client render equals the server's. Default title "Jejak Silsilah · Pohon keluarga besar Anda", template
   "%s · Jejak Silsilah", an Indonesian description.
3. `I18nProvider` adopts a choice that lives only in localStorage (made before the cookie existed) once, and writes the
   cookie. Pages with a fixed language keep theirs.
4. The 33 register strings of spec-pages §0.6, exactly as its table gives them, and these, which the table leaves out:

   | Key | Indonesian |
   |---|---|
   | `role.viewer`, `members.viewer`, `codes.roleViewer` | Pembaca |
   | `tree.membersSub` | Undang kerabat sebagai Kontributor atau Pembaca. |
   | `billing.chooseSub` | Satu pembayaran untuk seluruh keluarga. Pembaca dan Kontributor tidak pernah membayar. |
   | `members.editorsLocked` | Kerabat bergabung gratis sebagai Pembaca dan bisa menyarankan koreksi. Agar mereka ikut mengisi, tingkatkan paket pohon. |
   | `joinreq.approvedViewer` | {name} bergabung sebagai Pembaca (paket ini belum termasuk Kontributor) |
   | `reunion.planSub` | Semua anggota pohon bisa mengisi RSVP, termasuk Pembaca. |
   | `limit.editors` | Kerabat bisa ikut mengisi pohon pada paket berbayar. Di paket Gratis, undang mereka sebagai Pembaca: mereka tetap bisa menyarankan koreksi. |
   | `billing.alwaysFree` | Selalu gratis di semua paket: mengundang Pembaca, privasi kerabat yang masih hidup, dan ekspor data (GEDCOM). |
   | `backup.hint` | "Pilih salah satu Kontributor. …" (the rest unchanged) |

   English roles are "Owner", "Editor", "Viewer" (DECISIONS §11.16), also in the approval texts.
5. New keys: the rows of CONTRACTS §7.2 owned by 00, plus `common.dismiss`, `discard.{title,body,keep,confirm}`
   (spec-editor §6.3), `sheet.{expand,collapse}`, `state.{loadFailed,loadFailedBody,sectionFailed,offline,offlineBody}`
   (spec-pages §1.12), `theme.{toLight,toDark}`. `gender.other` and `gender.unspecified` are deleted.
6. "Jejak Silsilah" wherever the product is named in a shell or a dictionary. `lib/landing-copy.ts` and the OG images keep
   the old name until phases 05, 06 and 09 rewrite them.
7. `lib/register.test.mjs`: no "kamu"/"-mu", "penonton" or bare "editor" in an Indonesian string (`lib/landing-copy.ts`
   warns until phase 06), and both dictionaries hold the same keys.

### A6.4 Acceptance
- `npm test`: the three `register` tests pass.
- With the app built and started (`npm run start -- -p 3210`): `curl -s localhost:3210/login | grep -o '<html lang="[a-z]*"'` prints `<html lang="id"`;
  `curl -s 'localhost:3210/login?lang=en' | grep -o '<html lang="[a-z]*"'` prints `<html lang="en"`;
  `curl -s localhost:3210/en | grep -o '<html lang="[a-z]*"'` prints `<html lang="en"`.
- `grep -rn 'gender.other\|gender.unspecified' frontend/lib frontend/components frontend/app` prints nothing.
- Manual: on `/login` the language switch changes the page at once and a reload keeps the choice.

### A6.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task A7: Error codes and `humanizeError` (commit 5)

### A7.1 What
Every error a person can see becomes one calm sentence in their language: the codes of CONTRACTS §6.4, the known English
messages of today's backend, and the status fallbacks; a lost session goes to the login page and back.

### A7.2 Where
New `frontend/lib/errors.ts`, `frontend/lib/errors.test.mjs`. Changed `frontend/lib/api.ts`, `frontend/lib/i18n.tsx`
(every `error.*` key, both languages), and the 31 files that showed `err.message` (the patch lists them; staff pages keep
theirs until phase 09).

### A7.3 How
`git apply docs/redesign/reference/foundations/a07-errors.patch`.

- `humanizeError(err, t)`: the server's `code` first; then, under status 500, the known English messages (they carry no
  code yet, so they must come before the generic status sentence); then the status; anything unknown gives
  `error.unknown` and is reported through `lib/report-error.ts` (imported dynamically, so node can test this file). An
  `ApiError` is recognised by its shape, a lost connection by fetch's `TypeError`.
- A 400 without a code reads `error.form` ("Periksa kembali isian yang ditandai."), never "server trouble".
- Variants: `too_many_parents` with `kind: "raised"`; `date_order` with `field: "death_date"`; `email_taken` with 409. The
  words in braces (`kind_word`, `field_word`, `type_word`) come from `error.word.*` in the reader's language, not from the
  server's parameters.
- `fieldErrors(err, t)` maps DRF's codes and messages to the four `error.field.*` sentences.
- `ApiError` gains `code`, `params`, `fields`, `op`. `request()` never puts JSON into a message and survives a proxy's
  HTML error page. A 401 clears the token and goes to `/login?next={path}`, with `&sesi=berakhir` when there was a
  session; phase 05 shows the banner.
- `error.msg.proposal_decided` is "Usulan ini sudah diputuskan. Muat ulang untuk melihat hasilnya.": the server's English
  text names the status, the sentence does not need it. `error.msg.person_gone` says "Orang ini", because the message
  carries no name.

### A7.4 Acceptance
- `npm test`: the 5 `errors` tests pass (30 codes, both languages, no unfilled `{…}`).
- `grep -rnE 'err instanceof (Error|ApiError) \? err\.message' frontend/app frontend/components | grep -v '/staf/'` prints
  nothing; `grep -n 'JSON.stringify(data)' frontend/lib/api.ts` prints nothing.
- Manual, without a backend running: submit the login form: "Tidak ada koneksi internet. Periksa sinyal atau Wi-Fi, lalu
  coba lagi."

### A7.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task A8: `ui.css` and the control primitives, rows 1-11 (commit 6)

### A8.1 What
Buttons, fields, checks, segmented control, tabs, chips, tags, badges, pills and the notice row, with every state of
DECISIONS §9, §11.10, §12.7, §12.12 and §12.13, and the part of `ui.css` they need.

### A8.2 Where
New `frontend/components/ui/{Button,IconButton,Field,Checkbox,Radio,Switch,SegmentedControl,Chip,Tag,CountBadge,StatusPill,NoticeRow}.tsx`.
Changed `frontend/components/ui/Tabs.tsx`, `frontend/app/ui.css`, `frontend/app/globals.css`.

### A8.3 How
`git apply docs/redesign/reference/foundations/a08-controls.patch`. Props are CONTRACTS §5.1's; markup follows the recipes
`button`, `iconButton`, `field`, `check`, `segmented`, `tabs`, `chip`, `chipGroup`, `tag`, `countBadge`, `statusPill` and
`noticeRow` of `reference/kit/recipes.mjs`.

- **Legacy element rules lose their weight.** `globals.css` styled bare `button`, `input`, `select`, `textarea` and
  `label`; `button:hover` (0,1,1) beat every single-class rule of a primitive. Those selectors are now inside `:where()`
  (weight 0), so a class always wins, and the legacy `.btn`, `.primary`, … rules keep theirs. Write new CSS with one class;
  never answer a legacy rule with a longer selector.
- **Where `tokens.css` and DECISIONS §5.2 differ, `ui.css` corrects it:** the segmented track and thumb are pills, chips
  have radius 6. Never edit `tokens.css` for this.
- **Classes:** `.btn` + `.btn-filled` / `.btn-text` / `.btn-danger` / `.btn-deep`, `.btn-dense` (40, fine pointer), `.btn-lg` (56),
  `.btn-block`, `.has-reason`, `.btn-off`; `.icon-btn.is-48`; `.field.is-flush`, `.input`, `.select`; `.choice` (check rows);
  `.seg`; `.tabbar`; `.chip-hit` > `.chip`; `.tag.is-*`; `.status.is-*`; `.notice`; `.reason`; `.sr-only`; `.spinner`;
  `.page-narrow`, `.page-content`, `.page-wide`.
- **Disabled:** with a `reason` the control is `aria-disabled`, keeps focus, shows the reason as a second line and ignores
  activation, a submit included; without one it is `disabled`. A link with nowhere to go and no reason is plain text.
- **Loading:** the spinner replaces the icon after 400 ms (`SPINNER_DELAY_MS`), the label stays, `aria-busy` is set, clicks do
  nothing.
- **Motion** (DECISIONS §7.3): a field error fades in over 160 ms, the notice row over 240.
- **Targets:** a chip is 40 px to look at and 48 to touch; a segmented button's `::before` covers the track's 4 px padding;
  a check row is one 48 px label.
- `Tabs` keeps its API and its arrow keys; its count is a `CountBadge`-style `.count`.

### A8.4 Acceptance
- `npm run typecheck` and `npm test` pass.
- `grep -nE '^(button|label)[ ,:{]' frontend/app/globals.css` prints nothing (variants such as `button.primary` stay).
- `grep -n 'opacity' frontend/app/ui.css | grep ':disabled'` prints one line, the one that sets it to 1.
- The looks are checked on `/qa` in Task A11.

### A8.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task A9: Feedback, dialogs, sheets, menus and the display primitives (commit 7)

### A9.1 What
Rows 12-19, 28, 29, 33 and 34, `PageHeader`, `DateText` and `GarisKeluarga` (the empty state needs it).

### A9.2 Where
New `frontend/components/ui/{Dialog,ConfirmDialog,Popover,Card,PersonRow,Avatar,GenderGlyph,RadioCard,PageHeader,DateText}.tsx`,
`frontend/components/ui/states/{Skeleton,EmptyState,ErrorState,StateScreen}.tsx`,
`frontend/components/brand/GarisKeluarga.tsx`, `frontend/components/ui/useExit.ts`. Rewritten `frontend/components/ui/{Feedback,Menu,BottomSheet}.tsx`. Changed
`frontend/components/Modal.tsx`, `frontend/app/ui.css`, `frontend/app/globals.css` (the legacy rules of tabs, menus, toasts and
the confirm dialog go).

### A9.3 How
`git apply docs/redesign/reference/foundations/a09-layers-display.patch`.

- **Dialog:** a native `<dialog>` with `showModal()`. Focus goes to `[data-autofocus]`, else the first field, else the first menu
  item, and returns to the opener on close. Escape, Back, the scrim, Android's back gesture (`cancel`) and the close button
  all run one function; with `isDirty` it asks first: "Buang perubahan?" / "Isian yang belum disimpan akan hilang." /
  "Lanjut mengisi" (focused) / "Buang". From 760 px: centred, 560 or 440 wide, at most 80dvh. Below: a sheet, 92dvh tall
  for forms, as tall as its content at 440; footer buttons share the width at 56 px. Enter 240 ms (sheet 280), exit 160
  (sheet 180).
- **The enter animation fills `backwards`, never `both`:** a filled transform would turn the dialog into the frame of the
  fixed toast inside it.
- **ConfirmDialog** is that dialog at 440 with `role="alertdialog"`: "Batal" focused, the action on the right, outline danger
  when destructive. When something must be typed first (`useFeedback().confirm({ requireText })`) the field has the focus.
- **Feedback:** one toast at a time, 6 s, 8 s with an action, errors stay; hover or focus stops the clock. A modal dialog makes
  everything outside it inert, so the toast host (`[data-testid="toasts"]`) is a portal into the top open dialog, and back
  to `<body>` when it closes (`Dialog` sends the window event `silsilah:layers`). Inside a dialog the toast stands at the top,
  clear of the footer; on the page 16 px above the bottom, or 12 px above an open sheet (`--sheet-top`).
- **Menu** keeps its API. From 760 px a 320 px float; below, the same items in a `Dialog`. **Popover** flips above its button when
  there is no room below, stays 16 px inside the window, and is a `Dialog` below 760 px. Both enter in 160 ms and leave in 120
  (DECISIONS §7.3): `useExit` keeps the layer mounted, and `inert`, for that time.
- **BottomSheet:** the props of CONTRACTS §5.1 row 14, plus `onClose` (modal sheets) and `testId`. The sheet is always 92 % tall and
  moves by `translateY` only; a flick decides by speed; at `peek` the whole sheet drags; a button that appears on keyboard
  focus does what the handle does. Calls with the old `expanded` prop get the old markup unchanged.
- **States:** `SkeletonScreen` shows nothing for 300 ms, then the bars, and says "Memuat…" to a screen reader. `ErrorState` takes an
  optional `title` ("Daftar pohon gagal dimuat."). `StateScreen` is the page's h1 (DECISIONS §12.16).
- **RadioCardGroup** marks the choice with `--selected-edge` (DECISIONS §9 row 33; the kit's recipe uses `--accent`, which differs
  in Teduh).

### A9.4 Acceptance
- `npm run typecheck` and `npm test` pass.
- `grep -rnE 'toastIn|menuIn|\.menu-pop|\.toast-region|\.confirm-card' frontend/app frontend/components` prints nothing.
- `grep -rn 'aria-label="Close"' frontend/components` prints nothing.
- Behaviour is checked on `/qa` in Task A11.

### A9.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task A10: Brand: mark, wordmark, Garis Keluarga, icons and the manifest (commit 8)

### A10.1 What
"Tanda Keluarga" in its two cuts, the one lock-up, the icon set drawn from the same geometry, and the manifest
(DECISIONS §6.1, §6.2).

### A10.2 Where
New `frontend/components/brand/{Mark,Wordmark}.tsx`, `frontend/components/brand/colors.ts`, `frontend/scripts/build_icons.py`,
`frontend/public/{favicon.ico,icon-512-maskable.png,email/wordmark.png}`. Changed `frontend/public/{icon.svg,apple-touch-icon.png,icon-192.png,icon-512.png,manifest.webmanifest}`,
`frontend/components/Logo.tsx`, `frontend/app/layout.tsx`, and three `<Logo>` calls on dark grounds (`Landing.tsx`, `BlogChrome.tsx`,
the staff layout).

### A10.3 How
`git apply docs/redesign/reference/foundations/a10-brand.patch` (it carries the binary files).

- `Mark` draws the 32-grid cut from 24 px up and the filled 16-grid cut below; `tone="deep"` on `--deep`.
- `Wordmark`: mark 28, gap 10, "Jejak Silsilah" in Literata 600 22/24. Under 360 px the word gets no width
  (`max-width: calc((100vw - 359px) * 999)`): §5.6 allows no third breakpoint.
- `components/brand/colors.ts` is the only file with hex colours in TypeScript: the theme colours `#EDF1E7` and `#0F1511`
  (`generate-viewport.md`, "`themeColor`", with media) and the deep mark.
- `build_icons.py` needs only Pillow (already in `backend/requirements.txt`). The word is stored in it as outlines, so it needs no
  font and no network. Choices of this file: the transparent 192 and 512 icons use the full 32-unit grid; the e-mail wordmark
  is 364 x 64, shown at 182 x 32.
- `Logo` becomes a wrapper of `Mark` for legacy callers.

### A10.4 Acceptance
- `backend/.venv/bin/python frontend/scripts/build_icons.py && git status --short frontend/public` prints nothing, or only PNGs
  that look the same (another Pillow version may compress differently: then `git checkout -- frontend/public`).
- `python3 -c "import json; m=json.load(open('frontend/public/manifest.webmanifest')); print(m['name'], m['short_name'], m['background_color'])"`
  prints `Jejak Silsilah Silsilah #EDF1E7`.
- Manual: the browser tab shows the small cut; compare with `reference/boards/Merek.jpg`.

### A10.5 Verify
```sh
cd frontend && npm run typecheck && npm run build && file public/favicon.ico public/*.png public/email/wordmark.png
```

## Task A11: The `/qa` gallery (commit 9)

### A11.1 What
One page with every primitive in every state, used by the gate from Part B on and by your eyes now.

### A11.2 Where
New `frontend/app/qa/page.tsx`, `frontend/app/qa/Gallery.tsx`. Changed `frontend/next.config.js` (`/qa`, `/qa/:path*` in
`NOINDEX_PATHS`).

### A11.3 How
`git apply docs/redesign/reference/foundations/a11-gallery.patch`. The server page answers `notFound()` unless the build has
`NEXT_PUBLIC_QA=1` and reads `searchParams` as a Promise (`03-file-conventions/page.md`); `?theme=dark` forces Teduh. Specimen texts
are BOARDS §2.2 item 10's. A phase that adds a primitive adds its specimen here in the same commit, with nothing that changes by
itself after load (the `reduced-motion` check compares two pictures of this page).

### A11.4 Acceptance
Build and start with the flag (no backend needed), then check at 1440 x 900 and 390 x 844, light and `?theme=dark`:

1. Every row stands as on `reference/boards/Fondasi.jpg`, section "Komponen dasar".
2. "Buka dialog": the caret is in "Tahun menikah". Escape asks "Buang perubahan?" with "Lanjut mengisi" focused; Escape again returns
   to the form; "Buang" closes both and focus is back on "Buka dialog".
3. "Buka konfirmasi", then the browser's Back: the dialog closes, the page stays.
4. "Menu": arrow keys move, Escape closes, focus returns. On the phone width it is a sheet.
5. "Toast dengan Urungkan" stays while the pointer rests on it; "Toast galat" stays until closed.
6. "Buka lembar bawah" opens at half; dragging the handle down stops at 200 px; a toast shown now stands above the sheet.
7. "Konfirmasi dengan nama": "Hapus pohon" wakes only when "Trah Wiryo" is typed.
8. `curl -s -o /dev/null -w '%{http_code}' localhost:3210/qa` gives 200 in this build and 404 in a build without the flag.

### A11.5 Verify
```sh
cd frontend && npm run typecheck && NEXT_PUBLIC_QA=1 npm run build
# start `npm run start -- -p 3210` in the background, open http://localhost:3210/qa, stop it afterwards
```

## Task A12: `ui-rules.test.mjs` and the last clean-ups (commit 10)

### A12.1 What
The visual rules of CONTRACTS §2.6 as a test over the source, and the three places outside the legacy files that broke them.

### A12.2 Where
New `frontend/lib/ui-rules.test.mjs`. Changed `frontend/components/tree-view/TreeView.tsx` (one transition),
`frontend/lib/landing-copy.ts` (an emoji, twice).

### A12.3 How
`git apply docs/redesign/reference/foundations/a12-ui-rules.patch`. The scanner reads CSS declaration by declaration and TypeScript line
by line, comments blanked. Rule ids: `uppercase` `tracking` `gradient` `brass` `italic` `font-size` `motion-literal` `important` `to-locale`
`media` `radius` `shadow` `layout-animation` `dashoffset` `hex` `emoji` `anim-lib` `count-up` `loops`. A second test feeds it 17 small samples,
so the scanner itself cannot go blind. Legacy files print `QA-WARN ui-rules …` until the phase in `qa/enforce.mjs`; every
other file fails.

### A12.4 Acceptance
- `npm test` passes: 38 tests in 9 files.
- Add `.x { border-radius: 8px; }` to `app/ui.css`: `npm test` fails with `app/ui.css:… radius: .x 8px`; remove it.
- `git diff main --stat -- backend` prints nothing.

### A12.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Compare with the canvas (Part A)

| Render in `docs/redesign/reference/boards/` | Compare with |
|---|---|
| `Fondasi.jpg`, section "Komponen dasar" (rows 1-19, 28-30, 33, 34) | `/qa` at 1440 x 900, light |
| `Fondasi.jpg`, the Teduh panel | `/qa?theme=dark` |
| `Fondasi.jpg`, "Angka dan tanggal" | the last section of `/qa` |
| `Merek.jpg` | `/qa` row 30, the browser tab, `frontend/public/` |
| `Kesalahan.jpg`, frame 9 | the empty states of `/qa` (the page-level screens come with phases 06 and 07) |

Rows 20-27, 31, 32 and 35 belong to later phases.

## Done when (Part A)

- [ ] Ten commits, each with `npm test` and `npm run typecheck` green; `npm run build` green at the end.
- [ ] `npm test` runs 38 tests and CI runs them too.
- [ ] `/qa` passes the eight checks of Task A11 at both sizes, in both themes.
- [ ] `/`, `/login`, `/trees` and a tree page open without a console error (the tree with the seed of Part B, or not at all).
- [ ] No file under `backend/` changed; nothing from the dev database was opened, seeded or photographed.
- [ ] The PR description lists every conflict solved by hand and every difference found between a task and its patch.

## Commits (Part A)

Run `npm test` and `npm run typecheck` before each commit (the gate does not exist yet). End each message with the attribution
lines your session requires.

1. `feat(ui): Buku Terang tokens, fonts and the test runner` (Tasks A1-A3; also `frontend/AGENTS.md` if untracked)
2. `feat(ui): breakpoints, motion, locale, theme and layers` (A4)
3. `feat(format): one module for dates, ages and numbers` (A5)
4. `feat(i18n): Indonesian by default, Anda, Pembaca, Jejak Silsilah` (A6)
5. `feat(errors): every error is one calm sentence` (A7)
6. `feat(ui): buttons, fields, chips and the other controls` (A8)
7. `feat(ui): dialogs, sheets, menus, toasts and states` (A9)
8. `feat(brand): Tanda Keluarga, the wordmark and the icons` (A10)
9. `feat(qa): the component gallery at /qa` (A11)
10. `test(ui): the visual rules` (A12)

## Hand-off notes (Part A)

Later parts and phases may rely on:
- every module, prop, key and file CONTRACTS gives phase 00, and the extra names of Appendix 2;
- `app/ui.css` as the place for a primitive's classes, one class per rule, values only through tokens;
- `npm test` picking up any `lib/**/*.test.mjs`; `report()` in `qa/enforce.mjs` for a rule that should warn before its phase;
- `/qa` for a look at any primitive without a backend.

What still looks old on purpose: every page. Links in legacy navigation are underlined now (the `tokens.css` link style); the phase
that rebuilds a page decides there.

---

# Part B: The QA kit and the gate

**Goal.** Give every later phase one command that says whether it may open its PR: `npm run qa` seeds a fictional database, builds
and starts the app beside it, runs the static tests, the type check and the backend tests, visits every route under the gate on a
phone and on a desktop, checks what it sees, takes the screenshots, and ends with `Gate passed.` or `Gate failed.`

- **Depends on:** Part A merged.
- **Branch:** `redesign/00-qa-kit`.
- **Files touched:**
  - New: `backend/people/demo_families.py`; `frontend/qa/{run,stack,fixture,routes}.mjs`, `frontend/qa/lib/{dom,image,budget}.mjs`,
    `frontend/qa/checks/*.mjs` (18 modules, one per check id).
  - Changed: `backend/silsilah/settings.py` (two statements, both about `SQLITE_PATH`), `backend/people/management/commands/seed_demo.py` (rewritten),
    `backend/proposals/tests.py` (`SeedDemoTests`), `frontend/package.json`, `frontend/package-lock.json`, `.gitignore`;
    `docs/redesign/shots/00/` (last commit).
  - Removed: nothing.
- **Size:** M. Four commits.

**What does not change here:** no page, component, token or rule of Part A, and no model, migration or endpoint. `frontend/qa/enforce.mjs`
and `frontend/qa/dicts.mjs` came with Part A and stay frozen. The only row under the gate is `/qa`; legacy pages are visited by the
site checks alone (`theme`, `fonts`, `noindex`, `budget-landing`, `og`, `perf`), so a passing gate says nothing yet about how they
look. About 500 static warnings from legacy files and about 14 from the site checks are expected.

## Before you start (Part B)

Read: `CLAUDE.md`; `frontend/AGENTS.md`; `docs/redesign/README.md`; `docs/redesign/CONTRACTS.md` §1, §8.4 and all of §9; this Part B;
BOARDS §1.1-§1.5 and §1.8; `01-app/03-api-reference/05-config/01-next-config-js/output.md` (the standalone server) in
`frontend/node_modules/next/dist/docs/`.

```sh
git checkout main && git pull --ff-only
git checkout -b redesign/00-qa-kit
cd frontend && npm ci && npm test && npm run typecheck && npm run build
cd .. && python3.12 -m venv backend/.venv && backend/.venv/bin/pip install -r backend/requirements.txt
cd backend && SQLITE_PATH=unused.sqlite3 .venv/bin/python manage.py test
```

(`SQLITE_PATH` has no effect until Task B1; the tests use a database of their own either way. Python 3.12, as in CI; the macOS
`python3` is too old for Django 5.0.)

Before-screenshots: none; the kit that takes them is built here.

**Rules that bite in this part:**
- **The dev database holds real families.** Never run `migrate`, `seed_demo` or `runserver` without `SQLITE_PATH=qa.sqlite3` and with no
  `POSTGRES_DB` in the environment. `backend/.env` can name that database too, so `settings.py` must not read it while `SQLITE_PATH` is set
  (Task B1). `npm run qa` and `npm run qa:stack` do this themselves. Never run the seed inside `docker compose`.
- **`docker compose up` seeds too.** The dev compose file runs `seed_demo --fresh` at every start. The new command therefore refuses to
  run when an account named `budi`, `citra`, `gita`, `surya` or `staf` exists with another e-mail address (compose ignores the
  refusal and starts anyway), and `--fresh` deletes only trees owned by `demo` or `surya` with the seed's own names. Do not soften this.
- **Nothing real goes in.** Names, dates, places and phone numbers come from BOARDS §1 or from the generator.
- **The gate's numbers are frozen** (CONTRACTS §9.3 rule 2). If a check is wrong, stop and describe the case in the PR description.
- **Playwright never runs in CI** and is never installed globally.
- **Leave the machine alone while `perf` runs** (the last minute of a full gate): its numbers are timings.

## Task B1: `SQLITE_PATH` and the QA seed (commit 1)

### B1.1 What
The fictional families of the boards in a database of their own, so screenshots compare one to one with the canvas.

### B1.2 Where
New `backend/people/demo_families.py`. Rewritten `backend/people/management/commands/seed_demo.py`. Changed
`backend/silsilah/settings.py`, `backend/proposals/tests.py` (`SeedDemoTests`).

### B1.3 How
`git apply docs/redesign/reference/foundations/b01-seed.patch`.

1. `settings.py`: the SQLite file is `BASE_DIR / env("SQLITE_PATH", "db.sqlite3")` when `POSTGRES_DB` is unset, and `backend/.env` is not read
   while `SQLITE_PATH` is set. Without the second change a developer's `.env` (made from `.env.example`) would put `POSTGRES_DB` back, and the
   gate would migrate and seed the dev database. Check that the line `load_dotenv(BASE_DIR / ".env")` now reads as below; if the patch left
   it alone, change it by hand:
   ```python
   # With SQLITE_PATH (the QA stack) backend/.env is not read: it may name the developer's Postgres.
   if not os.environ.get("SQLITE_PATH"):
       load_dotenv(BASE_DIR / ".env")
   ```
2. `seed_demo [--fresh]` raises `CommandError` unless `settings.DEBUG`. It creates:

   | Item | Value |
   |---|---|
   | Accounts (password `demopass123`) | `demo` Dewi, `budi` Budi, `citra` Citra, `gita` Gita, `surya` Surya, `staf` Staf (`is_staff`); `{username}@example.com`, Dewi `dewi@example.com` |
   | "Keluarga Besar Rahman" | owner `demo`; `budi` Contributor and backup admin, `citra` Viewer; plan `keluarga_year`; the 12 people and the links of BOARDS §1.2-§1.3. Titles in `title_prefix` / `title_suffix` ("H.", "Hj.", "S.Pd."); the founders' marriage ended by his death; Ahmad's four children carry `birth_order` 1-4, so the order survives where dates are hidden |
   | Claims | Dewi Rahman → `demo`, Budi → `budi`, Citra → `citra` |
   | Pending, both by `budi`, "2 jam lalu" | Kirana as Citra's child; H. Bapak Rahman's birth date 12 Maret 1939 |
   | Codes, join request, share link, patungan, order | CONTRACTS §9.4: `RAHMA7K4PQ9`, `RAHMAH3NW2D`, `RAHMA5MX2TC`; Gita "14 menit lalu"; `contoh-rahman`; `patungan-rahman` (Rp 150.000 of Rp 249.000); `SIL-8F2KQ7` pending |
   | "Bani Darmo" | `big_family(595, 3, 7)`, 595 people, 8 generations, plan `paguyuban_2000_year`, owner `surya`; `demo` is Contributor, claims "Dewi Rahman" and has one pending proposal; changed yesterday |
   | "Trah Wiryo" | `big_family(38, 8, 3)`, 38 people, 4 generations, Gratis, owner `surya`; `demo` is Viewer without a claim; changed 5 days ago |
   | "Keluarga besar (contoh)" | `big_family(600, 7, 7)`, 601 people, plan `paguyuban_2000_year`, owner and only member `surya`, so Dewi's "Pohon saya" lists three trees as on the board |

3. `demo_families.big_family` is the engine harness's generator bit for bit (`reference/engine/harness/fam.mjs` `bigFamily`): the same seed
   gives the same people, dates and links. Only the names differ ("Putra n.m" / "Putri n.m" by gender, DECISIONS §12.11). The other two
   trees get first names from two lists and a surname, and people born before 1940 count as deceased at 70.
4. Relative times come from the moment of seeding. Ages therefore differ from the boards, which fix today at 13 Desember 2026; that is not
   a difference to report.

### B1.4 Acceptance
- `manage.py test proposals.tests.SeedDemoTests` passes: the fixtures above, `--fresh` leaves other people's trees alone, and the command
  refuses without DEBUG or when an account name is taken.
- `manage.py makemigrations --check --dry-run` finds nothing; the whole backend suite passes.
- `git status --short` shows no `*.sqlite3`.
- **`backend/.env` cannot redirect the QA commands.** The first command of B1.5 prints `django.db.backends.sqlite3`. (It writes a
  throw-away `.env` and removes it; if `backend/.env` exists already, it stops with "file exists" and touches nothing: then run only
  the `python -c` part, with the same result.) Run no other command of B1.5 before this one is right.

### B1.5 Verify
```sh
cd backend
(set -C; echo POSTGRES_DB=x > .env) && { env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true DJANGO_SETTINGS_MODULE=silsilah.settings \
  .venv/bin/python -c "from django.conf import settings; print(settings.DATABASES['default']['ENGINE'])"; rm .env; }
export SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true; unset POSTGRES_DB
.venv/bin/python manage.py migrate -v 0 && .venv/bin/python manage.py seed_demo --fresh   # four trees: 12, 595, 38, 601 people
.venv/bin/python manage.py seed_demo --fresh                                             # the same again
.venv/bin/python manage.py makemigrations --check --dry-run && .venv/bin/python manage.py test
```

## Task B2: The QA stack, fixture and routes (commit 2)

### B2.1 What
One command that builds the app and runs it beside its own seeded backend, and the table of rows under the gate.

### B2.2 Where
New `frontend/qa/{stack,fixture,routes}.mjs`. Changed `frontend/package.json`, `frontend/package-lock.json`, `.gitignore`.

### B2.3 How
```sh
cd frontend
npm install --save-dev --save-exact playwright@1.66.0 axe-core@4.14.1
npx playwright install chromium        # once per machine
cd .. && git apply docs/redesign/reference/foundations/b02-b03-stack-runner.patch
```
The patch holds this task and Task B3. It adds the scripts `qa` and `qa:stack` to `package.json`; if the dependency lines make that
hunk fail, add the two scripts of CONTRACTS §9.2 by hand and apply the rest with `--exclude=frontend/package.json`.

- `stack.mjs` removes every `POSTGRES_*`, `AWS_*`, `S3_*`, `R2_*`, `EMAIL_*`, `MIDTRANS_*`, `GOOGLE_*`, `DJANGO_*`, `BANK_*` and `QRIS_*` variable
  and `USE_S3` from the backend's environment, then sets CONTRACTS §9.3's values, `POSTGRES_DB` to the empty string among them (two
  guards against the dev database, with Task B1's). If the patch's `djangoEnv()` lacks `USE_S3` or `POSTGRES_DB: ""`, add them: the pattern
  becomes `/^((POSTGRES|AWS|S3|R2|EMAIL|MIDTRANS|GOOGLE|DJANGO|BANK|QRIS)_|USE_S3$)/`, and the returned object gets `POSTGRES_DB: "",`
  after `SQLITE_PATH`. It recreates `backend/qa.sqlite3`; runs `migrate`, `seed_demo --fresh` and, once it
  exists, `seed_structures`; builds with `NEXT_PUBLIC_QA=1`; copies `public/` and `.next/static/` beside the standalone server; serves on 8200 and 3200.
  It refuses to start when a port is taken, and waits for each server to answer instead of for a fixed time.
- The backend is `runserver` with a connection queue of 128. With the default of 10, several visits at once get reset connections and the
  app shows "Tidak ada koneksi internet".
- `fixture.mjs`: `tokenFor(username)`, `call(username, path, options)`, `listAll`, `treeId(name)`, `resolvePath(path)`, `GENERATED_OWNER` (`surya`, who holds "Keluarga besar (contoh)"). It creates "Pohon QA kosong" the first time a row asks for it. A phase
  whose row needs more data adds it in the row's `before`, or here.
- `routes.mjs`: one object per row: `id`, `path`, `as`, `themes`, `from`, optional `skip`, `status`, `before({ context, call, treeId })` and
  `steps(page, { viewport })`. This part adds the one row `qa-gallery`.

### B2.4 Acceptance
- `npm run qa:stack` prints `Running.` with both addresses; `http://127.0.0.1:3200/login` accepts `demo` / `demopass123` and `/trees` lists three
  trees; a second `npm run qa:stack` refuses with "port 8200 is already in use"; Ctrl+C frees both ports.
- `git status --short` shows neither `qa.sqlite3` nor `qa/out/`.
- `grep -cE 'USE_S3|POSTGRES_DB: ""' frontend/qa/stack.mjs` prints 2.

### B2.5 Verify
```sh
cd frontend && npm run qa:stack      # look around, then Ctrl+C
```

## Task B3: The runner and the report (commit 2)

### B3.1 What
`npm run qa` with its four forms (CONTRACTS §9.3), the report, and the screenshots for git.

### B3.2 Where
New `frontend/qa/run.mjs`, `frontend/qa/lib/{dom,image,budget}.mjs` (in the same patch as Task B2).

### B3.3 How
- **Order.** `npm test`, the migration check, the backend tests, the seed and the type check start together; the web build waits for the type
  check alone, because both use `.next/types`. Then the rows, four visits at a time, each in a fresh browser context; then the site checks;
  `perf` last and alone.
- **A visit** signs in through an init script, opens the page, waits until the network is idle, the fonts are in and no finite animation is
  running, does the row's `steps`, takes the full-page picture, then runs the page checks.
- **Levels.** A problem is `FAIL` from the phase in `ENFORCE_FROM`, `WARN` before. `budget-share` fails only once the row `share-cover` exists;
  `og` grades a card only once its own `opengraph-image.tsx` exists.
- **Output.** `qa/out/report.md` (for the PR description: legacy warnings are one line per file), `report.json`, `build.log`, a log per failed
  step, `shots/`, `before/`. A run overwrites the pictures of its own rows and empties no folder.
- `--only` skips the tests and the site checks and says "not a full gate"; `--before` takes pictures only; `--copy-shots` turns the last run's
  light pictures into JPEG (quality 75, first screen, 1x) and prints the folder's size.

### B3.4 Acceptance
- `npm run qa` without `QA_PHASE` ends with `Gate failed.` and says what is missing; so does `--only` with an unknown row.
- `grep -rn 'chromium.launch' frontend/qa` prints one line.

### B3.5 Verify
Together with Task B4: a run needs the checks.

## Task B4: The browser checks (commit 3)

### B4.1 What
One module per check id of CONTRACTS §9.6.

### B4.2 Where
New `frontend/qa/checks/{boot,text-size,targets,one-filled,axe,one-h1,copy,tree-lines,tree-names,tree-commits,reduced-motion,theme,fonts,noindex,budget-share,budget-landing,og,perf}.mjs`.

### B4.3 How
`git apply docs/redesign/reference/foundations/b04-checks.patch`. Each module exports `scope` (`page`, `route` or `site`) and `run(context)`, which returns a
list of problems. What each measures, where CONTRACTS leaves room:

| Id | How it decides |
|---|---|
| all page checks | only what a person can reach: the top dialog when one is open, nothing inside `[inert]`, no box of 2 px or less (hidden text) |
| `text-size` | computed size of every visible text node ≥ 14; of every `input`, `select`, `textarea`, `button` element itself ≥ 16. The 14 px text inside a fold pill or an overview bar passes, its button inherits 16 |
| `targets` | a smaller box is probed: the middle and the four corners of the 48 (phone) or 40 (desktop) square must hit the element, its `::before` or its label. A link inside running text is skipped, so is a disabled control |
| `one-filled` | scrolls in steps of 200 px and counts the filled buttons that stand whole in the window |
| `axe` | impact serious or critical |
| `copy` | pages with `lang="id"` only; raw keys are looked up in both dictionaries |
| `tree-lines` | strokes in `--bg` on `.line-couple-gap` and `.line-casing` are erasures and pass |
| `tree-names` | on-screen size = font size times the card's scale: 14 from k 1, 14.4 between 0.9 and 1; Ikhtisar's `.ov-label` 14 |
| `tree-commits` | `window.__silsilahQa.treeCommits` before and at the end of a 300 px drag over two seconds, read before the button goes up |
| `reduced-motion` | light, phone: the two pictures differ in at most 0.1 % of the pixels |
| `theme` | seven always-light pages with "dark" stored, `/trees` dark; from 05 the share tree with a dark device |
| `fonts` | the two preloads are matched to their `@font-face` by file; the first family of the digits is the Angka face and it has loaded |
| `noindex` | every source of `next.config.js`, with `qa-probe` for `:path*`; the sources CONTRACTS §8.3 requires exist; `/`, `/en`, `/blog` and, from 06, the legal pages send no such header |
| `budget-landing` | gzip -9 of every script and stylesheet from our own origin; "islands" are the scripts `/` loads and `/tidak-ada` does not; the dictionaries are found by three of their long sentences; `○ /` and `○ /en` in the build log |
| `og` | 1200 x 630, ≤ 150 KB, the four 8 x 8 corners one and the same colour; `lib/og-image.tsx` names `literata-600-latin.ttf` first and fetches nothing. A card whose picture breaks off is reported with the reason |
| `perf` | `/`, `/share/{share}`, `/join/RAHMA7K4PQ9`, `/login`; median of three cold visits; warns only |

The three tree checks report nothing on a page without `[data-tree-world]`.

### B4.4 Acceptance
Prove that the checks can fail. Make each change, run `QA_PHASE=00 npm run qa -- --only qa-gallery`, read the line, undo it:

| Change in `app/qa/Gallery.tsx` | Expected |
|---|---|
| `<p style={{ fontSize: 12 }}>kecil</p>` | `FAIL  text-size … 12 px: p "kecil"` |
| `<button style={{ fontSize: 16, width: 24, height: 24, minHeight: 0, padding: 0 }}>x</button>` | `FAIL  targets … 24 x 24 px, needs 48` |
| `<p style={{ color: "var(--border)" }}>pudar</p>` | `FAIL  axe … color-contrast` |
| `<p>common.retry</p>` | `FAIL  copy … raw i18n key common.retry` |

(One run with all four is enough.) Leave `Gallery.tsx` as it was: `git diff --stat` prints nothing.

### B4.5 Verify
```sh
cd frontend && QA_PHASE=00 npm run qa -- --only qa-gallery      # Gate passed.
```

## Task B5: The gate procedure and the first gate run (commit 4)

### B5.1 What
The first full gate, and its pictures in git.

### B5.2 Where
`docs/redesign/shots/00/` (new).

### B5.3 How
The procedure every later phase follows:

1. On `main`, before the first edit: `QA_PHASE=NN npm run qa -- --before --only <rows>`, then `--copy-shots --before --only <rows>`.
2. While working: `QA_PHASE=NN npm run qa -- --only <rows>`.
3. Before each commit and at the end: `QA_PHASE=NN npm run qa`. A full run takes a few minutes, most of it the backend tests and `perf`.
4. A `FAIL` is repaired in the code, never in the kit (CONTRACTS §9.3 rules 2 and 3). `WARN` lines are read: one from a file the phase touched is
   usually its own.
5. Last commit: `QA_PHASE=NN npm run qa -- --copy-shots --only <rows the phase changed>`, `docs(redesign): phase NN screenshots`.
6. The PR description gets `qa/out/report.md` and links to the pictures.

For this part: run step 3 with `QA_PHASE=00`, then step 5 with `--only qa-gallery`.

### B5.4 Acceptance
- The last line is `Gate passed.`; a second run in a row says the same.
- The warnings are `budget-landing` (6), `og` (5), `perf` (about 3) and the legacy files, nothing else. `og` may say "the picture broke
  off" for `/share`: today's share picture fetches its fonts from Google, and without an answer the server drops the response.
  Phase 05 bundles the fonts.
- `docs/redesign/shots/00/` holds `qa-gallery.phone.light.jpg` and `qa-gallery.desktop.light.jpg`, together under 0.2 MB.

### B5.5 Verify
```sh
cd frontend && QA_PHASE=00 npm run qa && QA_PHASE=00 npm run qa -- --copy-shots --only qa-gallery
```

## The enforcement table

`frontend/qa/enforce.mjs` holds it (Part A, Task A3); the numbers are CONTRACTS §9.6's.

| Fails from | Checks |
|---|---|
| 00 | `palette` `tokens` `ui-rules` `register` `format` `errors` · `boot` `text-size` `targets` `one-filled` `axe` `one-h1` `theme` `reduced-motion` `fonts` `copy` `noindex` |
| 02 | `tree-layout` `lineage` `card-fit` `tree-lines` (static and browser) `tree-names` `tree-commits` |
| 05 | `kin-path` `budget-share` (with the row `share-cover`), `og` for share, join and pay |
| 06 | `budget-landing`, `og` for every other card |
| never | `perf`, the 2 MB size of the screenshots |

Legacy files fail from: 05 `lib/og-image.tsx`, `app/share/[token]/opengraph-image.tsx`; 06 `landing.css`, the four root and `/en` image files,
the register of `lib/landing-copy.ts`; 09 `blog.css`, `staff.css`, `app/blog/[slug]/opengraph-image.tsx`; 10 `app/globals.css`. Without `QA_PHASE`,
as in CI, legacy files warn and everything else fails.

A part of a phase that has not rebuilt its route yet runs the gate with the number of the phase before it, when its phase file says so.

## Compare with the canvas (Part B)

`docs/redesign/shots/00/qa-gallery.desktop.light.jpg` with `reference/boards/Fondasi.jpg` (section "Komponen dasar"). On `npm run qa:stack`, `/trees` as
`demo` with `reference/boards/Pohon-saya.jpg`: the same three trees, plans, counts and roles, in today's layout.

## Done when (Part B)

- [ ] `QA_PHASE=00 npm run qa` ends with `Gate passed.` twice in a row.
- [ ] The four planted faults of Task B4 each failed, and are gone again.
- [ ] The whole backend suite passes; no migration was added.
- [ ] `package-lock.json` names `playwright` 1.66.0 and `axe-core` 4.14.1 exactly; CI is unchanged except what Part A added.
- [ ] No `*.sqlite3` and nothing of `frontend/qa/out/` is in git.
- [ ] With a `POSTGRES_DB` in `backend/.env`, the QA commands still use SQLite (Task B1.4).
- [ ] `docs/redesign/shots/00/` is committed; the PR description holds `qa/out/report.md`.

## Commits (Part B)

Run the gate before each commit from commit 3 on; before it, the backend tests and `npm test`. End each message with the attribution lines
your session requires.

1. `feat(seed): the boards' families, in a database of their own` (B1)
2. `feat(qa): the QA stack, the rows and the runner` (B2, B3)
3. `feat(qa): the browser checks` (B4)
4. `docs(redesign): phase 00 screenshots` (B5)

## Hand-off notes (Part B)

- Every phase runs the procedure of Task B5 and adds its rows to `frontend/qa/routes.mjs`, in the format written at the top of that file.
- `frontend/qa/fixture.mjs` is the place for data a row needs (phase 09: the support session before `staf-bantuan`).
- `seed_demo` is extended by 09 (articles, reunions): `self.users["staf"]`, the trees by the names above, owner `surya`.
- Phase 02 sets `window.__silsilahQa.treeCommits` and the `data-` attributes of CONTRACTS §9.7; its checks are waiting for them.
- The seed changes only with `SeedDemoTests`.

---

## Appendix 1: Values this file chose

DECISIONS and the specs were silent or disagreed on these.

| Value | Choice | Why |
|---|---|---|
| Spinner | one turn per second (`--dur-camera` x 2.5) | the kit's `k-spin`; no literal times outside `tokens.css` |
| Exits without a token | menu and popover 120 ms (`--dur-exit` x 0.75), sheets 180 ms (`--dur-exit` x 1.125) | DECISIONS §7.3's values, written from the one token |
| Notice row and field error enter | opacity only | §7.3 gives the time, not the move |
| Avatar 40 and 32 | initials 16/20 and 14/18, radius 10 and 6 | the §4.6 minimum; the kit draws 64 and the top bar's 32 |
| Toast inside a dialog | at the top | at the bottom it would cover the footer buttons |
| Chip with a number | the number in `--muted` after the label | no recipe shows one |
| Uncertain years on cards | one "±" in front for "about", "before" and "after" | §4.7 knows only "±"; the panel keeps the exact word |
| English life strings | Task A5 | §4.7 is Indonesian only |
| Timestamps | device time; WIB only where asked | a reunion must show the hour its organiser typed |
| "kemarin" | 24 to 48 hours ago | needs no time zone |
| Offline, error and discard copy | spec-pages §1.12 and spec-editor §6.3, as keys | they had no keys |
| "Bagian ini belum bisa dimuat" | the title of a failed section | BOARDS uses "… belum bisa dimuat" for the tree |
| `error.msg.proposal_decided`, `error.msg.person_gone` | Task A7 | the server's message lacks the parameter the spec's sentence needs |
| `error.tooLarge` | 5 MB | spec-editor §6.7 |
| E-mail wordmark | 364 x 64 PNG, shown at 182 x 32 | twice the size of the 28 px lock-up |
| Owner of the generated trees | `surya`, "Surya" | fictional; Dewi must not own them (BOARDS §1.8) |
| `birth_order` of Ahmad's children | 1 to 4 | keeps "Adik Anda" on public cards, where dates are hidden |
| Probe and budget methods | Task B4 | CONTRACTS names what, not how |

## Appendix 2: Names this file adds to CONTRACTS.md

| Where | Name |
|---|---|
| `lib/format.ts` | `todayIso(now?: Date): string`; `num(n: number, locale?: Locale, maxFraction?: number): string` |
| `lib/theme.ts` | `isAlwaysLight(pathname): boolean`; `resolveTheme(choice, pathname): "light" \| "dark"` |
| `lib/locale.ts` | `LOCALE_COOKIE_MAX_AGE` |
| `components/chrome/ThemeSync.tsx` | `ThemeSync`, rendered by `Providers` |
| `Providers`, `I18nProvider` | `initialLocale: Locale` (required) |
| `Dialog.tsx` | `LAYERS_EVENT` = `"silsilah:layers"` (window event) |
| `BottomSheet` | `onClose?(): void` (modal sheets), `testId?: string`; `type Detent` |
| `ConfirmDialog` | `disabled?: boolean`; `body: ReactNode` |
| `ErrorState` | `title?: string` |
| `states/Skeleton.tsx` | `SkeletonScreen` (nothing for 300 ms, then the bars; "Memuat…" for screen readers) |
| `Chip`, `ChipGroup` options | `disabled?: boolean` |
| `Button.tsx`, `useExit.ts` | `useSpinner(loading): boolean`; `useExit(open, ms): { mounted, leaving }` |
| i18n keys | `common.dismiss`; `discard.{title,body,keep,confirm}`; `sheet.{expand,collapse}`; `state.{loadFailed,loadFailedBody,sectionFailed,offline,offlineBody}`; `theme.{toLight,toDark}`; `error.word.*` |
| legacy CSS | `.legacy-note` (was `.notice`); element selectors of `globals.css` inside `:where()` |
| `history.state.silsilahDepth` | open layers under this entry (`lib/layers.ts`) |
| `frontend/qa/lib/` | `dom.mjs`, `image.mjs`, `budget.mjs` |
| `qa/fixture.mjs` | `tokenFor`, `call`, `listAll`, `treeId`, `resolvePath`, `GENERATED_OWNER` |
| `qa/routes.mjs` row fields | `status`, `before`, `steps` |
| tests | `lib/{layers,motion,theme}.test.mjs` |
| backend | `people/demo_families.py` `big_family(...)`; seed account `surya` |
| `docs/redesign/reference/foundations/` | the 13 patches of this phase |

All of them are in CONTRACTS.md as well.
