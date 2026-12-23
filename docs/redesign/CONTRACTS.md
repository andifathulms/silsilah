# Cross-phase contracts (frozen)

Every name, path, prop, key, endpoint, field, storage key, route, command and selector that more than one phase
uses is fixed here. Where a phase file and `CONTRACTS.md` disagree on a name, a prop, a key, a path or a command,
**`CONTRACTS.md` wins**. Where `CONTRACTS.md` and `DECISIONS.md` disagree on a design value (colour, size, copy,
motion), `DECISIONS.md` wins (its §11 and §12 included; the newest ruling is §12.19). If a name your phase file adds (its list
"Names this file adds") is missing here, use the phase file's; if neither has it, stop and write the question in the PR
description. Never invent a second name for something listed here.

Rules that follow from this file:
- Each section names the phase that **owns** a file, export or field: that phase creates it, and no other phase
  creates it again. Later phases edit or consume it.
- `CLAUDE.md` predates the redesign in places (`family-chart`, "Tree view should lazy-load", "34px apart; 64px
  between families", the 1280 px layout). Until the `CLAUDE-SECTION.md` parts land (§10), `DECISIONS.md` and this
  file win over those lines. Every other `CLAUDE.md` rule (proposals through `apply_ops`, privacy in serializers,
  billing limits, `deploy/SHARED-VPS.md` before touching `docker-compose.prod.yml`, the Dockerfiles or `scripts/`,
  noindex routes) still binds.
- Paths are repo-relative. "§n" means `docs/redesign/DECISIONS.md` §n; "spec-x §n" means
  `docs/redesign/specs/spec-x.md` §n; "BOARDS" means `docs/redesign/reference/canvas/BOARDS.md`. The canvas is final: 29
  boards, rendered at `docs/redesign/reference/boards/{Board}.jpg`, markup at
  `docs/redesign/reference/canvas/{Board}.dc.html`.
- Next.js 16 rules: read `frontend/AGENTS.md` and the cited file in `frontend/node_modules/next/dist/docs/` before
  using any Next API. `next lint` does not exist in Next 16 (`01-app/02-guides/upgrading/version-16.md`, "`next lint`
  Command"); this plan adds no ESLint.

---

## 1. Phases

Order is strict: 00 → 01 → … → 09 → 10. A phase starts from an up-to-date `main` that already contains every
earlier phase. One branch and one PR per phase, or per part of a split phase (below the table); never commit or push
to `main`.

| # | File | Branch | Scope | May assume (merged before it) |
|---|---|---|---|---|
| 00 | `docs/redesign/00-foundations.md` | `redesign/00-foundations` | §11.31 item 0, plus: brand assets (§6.2-§6.3), primitives rows 28, 29, 30, 33, 34, page states, `PageHeader`, the QA kit and QA seed (§9) | today's `main` |
| 01 | `docs/redesign/01-backend-data.md` | `redesign/01-backend-data` | K0, K1, K2, K5 (with the §11.13 ranks), K6, K7, K8, K9, K10, K11, K12, K13 (spec-kinship §7) | 00 |
| 02 | `docs/redesign/02-tree.md` | `redesign/02-tree` | engine v2 and presets (§11.7), the §8 renderer, camera, relayout motion (§7.4), the §12.1-§12.4 port from the reference kit, `lib/lineage.ts` and folding per §12.11-§12.15, the §12.17 opening frame, CLAUDE-SECTION Part 1 | 00, 01: tokens, primitives, `lib/motion.ts`, `lib/breakpoints.ts`, `lib/format.ts`, `/graph/` with ranks, error codes, `DATA_FIELDS` |
| 03 | `docs/redesign/03-workspace.md` | `redesign/03-workspace` | §9.2 chrome: top bar, notice row, panel, phone sheet, context bar, sheet footer, Kotak masuk, search; spec-editor §8.1 navigation keys and §9.2-§9.6 states | 02: `TreeView`, `TreeScene`, camera handle, `ZoomBar`, `Legend`, `tree-words`, `gates`, `ranks` |
| 04 | `docs/redesign/04-editor.md` | `redesign/04-editor` | RelativeComposer and spec-editor §4-§7, §8.1 editing keys, §9.1 onboarding; K3, K4, BE-5, BE-6 | 03: workspace, `openComposer`, panel views, `PlanMeter`, `SearchField` |
| 05 | `docs/redesign/05-share-join-login.md` | `redesign/05-share-join-login` | spec-share with §9.1, §11.12, §11.13; share, join and auth backend; share/join/pay OG cards | 04: `PersonPicker`, `DateInput`, `GenderChoice`, K3/K4 fields |
| 06 | `docs/redesign/06-landing-seo-og-legal.md` | `redesign/06-landing-seo-og-legal` | spec-landing with §11.14, §11.21, §11.23, §11.24; route groups (spec-landing F6); `global-not-found`; legal routes | 05: `SiteHeader` (focused), `lib/og-image.tsx` rewrite, `lib/og-fonts/`, `lib/kin-path.ts`, `lib/kin-words.ts`, `lib/family-title.ts` |
| 07 | `docs/redesign/07-app-pages.md` | `redesign/07-app-pages` | spec-pages §3 steps 1 and 3 (P0 batch, pages P1); the person page ships without the structured Keluarga tab | 06: route groups (app routes live under `frontend/app/(app)/`), `PlanCompare`, `lib/prices.ts`, `lib/catalog.json` |
| 08 | `docs/redesign/08-data-gated-cues.md` | `redesign/08-data-gated-cues` | K14, K15, K16, K17, K18, K19; then the asuh, kembar and placeholder-person cues (§11.3 item 7, §11.25); `/family/` in the panel and the person page's Keluarga tab; kin parity; CLAUDE-SECTION Part 2 | 07: `FIELD_LABELS`, person page tabs, `lib/history.ts` |
| 09 | `docs/redesign/09-p2-and-docs.md` | `redesign/09-p2-and-docs` | P2 pages: blog, staff, reunions; `DESIGN.md`; CLAUDE-SECTION Part 3 | 08 |
| 10 | `docs/redesign/10-qa.md` | `redesign/10-qa` | final pass: the full gate on every route, `tokens-legacy.css` and every legacy exemption removed, retired-name greps | 09 |

K20 of spec-kinship is not a separate commit: its `CLAUDE.md` text is folded into CLAUDE-SECTION Parts 1 and 2.

Split phases: each part is one session, one branch and one PR, in this order, and starts from a `main` that contains
the part before it. The first part keeps the phase's branch name from the table. `README.md` gives one prompt per part.

| Phase | Part · branch | Builds |
|---|---|---|
| 00 | A `redesign/00-foundations` | tokens, fonts, lib modules, primitives, brand, icons, the Indonesian register, error codes, static tests; ends with `npm test`, `npm run typecheck`, `npm run build` (the gate does not exist yet) |
| 00 | B `redesign/00-qa-kit` | the QA kit, the QA seed, the gate (§9) |
| 01 | A `redesign/01-backend-data` · B `redesign/01-privacy-graph` · C `redesign/01-link-rules` | A: K0, K1, K2 · B: K5, K6, K7 · C: K8-K13 (the audit, K7, must be live in production before C is merged) |
| 02 | A `redesign/02-tree` | engine v2, the reference's `lib/lineage.ts` with §12.15's `hiddenFor`, ranks, gates, test suites, interim consumer patch |
| 02 | B `redesign/02-tree-draw` | tree-words, textmetrics, card-fit, tree-lines, camera math, the kit-equality test |
| 02 | C1 `redesign/02-tree-scene` | `/qa/tree`, `tree.css`, `TreeScene` and its parts, the phase's before-shots |
| 02 | C2 `redesign/02-tree-view` | the `TreeView` rewrite, §12.15's `autoFold`, callers, camera, `ZoomBar`, clean-up, rows `qa-tree-full`, `-compact`, `-public`, `-leluhur` |
| 02 | D1 `redesign/02-tree-overview` | Ikhtisar, generation rail, legend, row `qa-tree-ikhtisar` |
| 02 | D2 `redesign/02-tree-motion` | relayout motion, culling and row `qa-tree-600`, the CLAUDE.md docs commit, the after-shots |
| 03 | A `redesign/03-workspace` · B `redesign/03-workspace-panel` | A: the frame (top bar, notice row, Kotak masuk, search, Usulan and Anggota routes) · B: panel, sheet, canvas controls |
| 04 | A `redesign/04-editor` · B `redesign/04-editor-blocks` · C `redesign/04-composer-logic` · D `redesign/04-composer` · E `redesign/04-editor-views` · F `redesign/04-onboarding` | the parts table of `04-editor.md` |
| 05 | A `redesign/05-share-join-login` · B `redesign/05-kin-share-api` · C `redesign/05-share-page` · D `redesign/05-share-person` · E `redesign/05-join-pay` | the parts table of `05-share-join-login.md` |
| 06 | A `redesign/06-landing-seo-og-legal` · B `redesign/06-hero` · C `redesign/06-landing-sections` · D `redesign/06-legal-seo` | the parts table of `06-landing-seo-og-legal.md` |
| 07 | A `redesign/07-app-pages` · B `redesign/07-home` · C `redesign/07-members` · D `redesign/07-billing` · E `redesign/07-person` · F `redesign/07-print` | the parts table of `07-app-pages.md` |
| 08 | A `redesign/08-data-gated-cues` · B `redesign/08-kinship-engine` · C `redesign/08-family-views` · D `redesign/08-cues` | the parts table of `08-data-gated-cues.md` |
| 09 | A `redesign/09-p2-and-docs` · B `redesign/09-staff` · C `redesign/09-reunions` · D `redesign/09-extras` (only if the owner asks for it, OWNER-INPUTS S6) | the parts table of `09-p2-and-docs.md` |
| 10 | A `redesign/10-qa` · B `redesign/10-qa-final` | A: clean-up · B: checks, fixes, closing |

---

## 2. Tokens and CSS files

### 2.1 Files and import order

| File | Owner | Content |
|---|---|---|
| `frontend/app/tokens.css` | 00 | A copy of `docs/redesign/reference/tokens.css` with three changes: (1) the canvas-only `@font-face "Angka"` block at the top is removed (next/font provides Angka); (2) `--font-atkinson`, `--font-literata`, `--font-angka` move into `@layer fallback { :root { … } }` so next/font's unlayered declarations on `<html>` always win; (3) the runtime group of §2.3 is added. Otherwise values and base classes are unchanged. Edited later only when `DECISIONS.md` adds a token (with its pair in `lib/palette.test.mjs`) or §2.3 grows. |
| `frontend/app/tokens-legacy.css` | 00 | The legacy alias block of §2.4, on `:root`. Deleted in phase 10. |
| `frontend/app/ui.css` | 00 | Classes for `components/ui/*` primitives that `tokens.css` lacks (e.g. `.btn-deep`, `.scrim`, `.seg button[aria-checked="true"]`, RadioCard, Switch, Checkbox, Dialog, Menu, Popover, PersonRow, Avatar, page widths `.page-narrow` / `.page-content` / `.page-wide` mapped to `--w-read` / `--w-content` / `--w-wide` per §11.8, `PageHeader`, states), and the two base classes of `tokens.css` that differ from §5.2: `.seg` (a pill) and `.chip` (radius 6). Later phases append blocks for primitives they own. |
| `frontend/app/globals.css` | exists | Legacy. Phase 00 deletes its two token blocks (`:root { … }` and `:root[data-theme="dark"] { … }` at the top), puts its element selectors inside `:where()` and renames its `.notice` to `.legacy-note` (the name belongs to `tokens.css` now). Surface phases delete the rules they replace. Phase 10 deletes the file if nothing in it is used. |
| `frontend/components/tree-view/tree.css` | 02 | Tree surface classes beyond `tokens.css` (reference card, casings, path patch, overview layer). Imported in `app/layout.tsx` after `ui.css` from phase 02 Part C1. Its canvas and world rules are scoped `.tree-canvas[data-testid="tree-canvas"]` and `.tree-world[data-tree-world]`, so today's renderer keeps its look until Part C2 replaces it. |
| `frontend/components/workspace/workspace.css` | 03 | Workspace chrome. Every class starts with `wk-`, `pv-`, `ps-`, `add-` or `find-`, or is `inbox`, `keys` or `search-field`: the legacy `.ws-*` rules still style the share sheet until 05. |
| `frontend/components/share/share.css` | 05 | Share, join and login surfaces. |
| `frontend/components/landing/landing.css` | 06 (rewrite) | Landing; classes start with `ld-`. |
| `frontend/components/pages.css` | 07 | App pages (home, members, billing, person, print). Imported in the `(app)` layout after `share.css`. |
| `frontend/components/staff/staff.css`, `frontend/components/blog/blog.css` | 09 (rewrite) | Staff, blog. `app/(id)/blog/layout.tsx` (created by 06) imports `tokens-legacy.css` and `blog.css` until 09; from 09 `blog.css` is imported there and in `app/(app)/staf/layout.tsx` (09, for the editor's preview), `staff.css` in the latter. |

New code imports global CSS only in layouts (root layouts, route-group root layouts, `app/global-not-found.tsx`,
`app/global-error.tsx`, the staff and blog layouts), never in components (`01-app/01-getting-started/11-css.md`,
"Ordering and Merging"); the existing component imports (`components/landing/Landing.tsx`,
`components/blog/BlogChrome.tsx`, `app/staf/(shell)/blog/[id]/page.tsx`) move to layouts when phases 06 and 09
rewrite those files. Order in every root layout: `globals.css` (until it is deleted) → `tokens.css` →
`tokens-legacy.css` (until phase 10) → `ui.css` → surface files (`tree.css`, `workspace.css`, `share.css`, …). New
rules therefore win ties against legacy rules. From phase 06 the marketing root layouts (`(id)`, `(en)`) import
`tokens.css`, `ui.css`, `tree.css` and `landing.css` only, never `globals.css` (spec-landing F6).

### 2.2 Token names (values: `docs/redesign/reference/tokens.css`; meanings: §3-§7)

| Group | Names |
|---|---|
| Surfaces and lines | `--bg` `--surface` `--surface-2` `--deceased-fill` `--border` `--border-control` `--line` `--frame-deceased` |
| Text | `--ink` `--ink-soft` `--muted` `--placeholder` |
| Brand | `--accent` `--accent-hover` `--on-accent` `--accent-tint` `--link` `--focus` `--path` `--selected-edge` `--leaf` `--deep` `--on-deep` `--on-deep-soft` |
| Status (text / tint / edge) | `--danger` `--danger-tint` `--danger-edge` `--pending` `--pending-tint` `--pending-edge` `--success` `--success-tint` `--success-edge` `--info` `--info-tint` `--info-edge` |
| Toast | `--toast-bg` `--toast-ink` `--toast-ok` `--toast-err` |
| Gender | `--male-tint` `--male-edge` `--female-tint` `--female-edge` `--none-tint` `--none-edge` |
| Layers | `--shadow-float` `--float-surface` `--chip-bg` `--scrim` |
| Poster (only inside `.poster-sheet`, §11.22) | `--paper` `--paper-ink` `--paper-ink-muted` `--paper-line` |
| Families | `--font-atkinson` `--font-literata` `--font-angka` (next/font, §3) `--font-sans` `--font-serif` `--font-code` |
| Type (size / line height) | `--t-display`; pairs `--t-X` / `--lh-X` for X = `cover` `h1` `h2` `name-lg` `h3` `lede` `body` `read` `small` `label` `button` `input` `node` `years` `chip` `gen` `stat` `wordmark` `code` |
| Space | `--s-1` … `--s-12` (4 8 12 16 20 24 32 40 48 64 80 96), `--page-pad` |
| Radii | `--r-sm` `--r-md` `--r-lg` `--r-pill` |
| Controls | `--h-control` `--h-dense` `--h-primary` `--h-topbar` |
| Widths | `--w-read` `--w-content` `--w-wide` `--w-panel` |
| Tree | `--node-w` `--node-h` `--node-pad-x` `--node-pad-y` `--glyph` `--bar-h` `--chip-h` `--rail-w` |
| z-index | `--z-canvas` `--z-canvas-chrome` `--z-panel` `--z-sticky` `--z-popover` `--z-overlay` `--z-modal` `--z-confirm` `--z-toast` |
| Motion | `--dur-press` `--dur-state` `--dur-exit` `--dur-enter` `--dur-move` `--dur-view` `--dur-camera` `--stagger-row` `--stagger-item` `--ease-standard` `--ease-enter` `--ease-exit` `--ease-move` |

Base classes come from `tokens.css` as they are (`.btn` `.btn-filled` `.btn-text` `.btn-danger` `.btn-lg`
`.btn-dense` `.icon-btn` `.field` `.input` `.seg` `.card` `.chip` `.tag` `.count` `.status` `.notice` `.toast`
`.float` `.skeleton` `.glyph` `.node` `.node-bar` `.ov-label` `.tree-svg` `.line-*` `.line-chip` `.fold-pill`
`.gen-rail` `.ctx-bar` `.zoom-bar` `.sheet` `.poster-sheet` `.anim-*`, the type classes and `.code`, `.num`,
`.tnum`). Components use these classes; they never restate their values.

`docs/redesign/DECISIONS.md` §11.2 is the reading map for spec placeholder names (`--accent-fill` → `--accent`,
…). Spec placeholder names never appear in code.

### 2.3 Runtime custom properties (declared in `frontend/app/tokens.css`, group "runtime")

| Name | Default | Written by | Use |
|---|---|---|---|
| `--row` | `0` | inline style, per generation row (02, 06) | first-reveal delay `calc(var(--row) * var(--stagger-row))` (§7.4) |
| `--item` | `0` | inline style, per child (02) | family-expand delay `calc(var(--item) * var(--stagger-item))` (§7.4) |
| `--vv-bottom` | `0px` | `visualViewport` listener (04) | sticky composer footer above the keyboard (spec-editor §5.3) |
| `--sheet-top` | `0px` | the phone sheet (03, 05) | toasts and canvas controls sit 12 px above the sheet (§9 row 14, §12.10) |
| `--toast-bottom`, `--toast-right` | `0px` | `Workspace`, on the root element (03) | `.toast-host`: `right: calc(var(--s-4) + var(--toast-right))`; `bottom: max(calc(var(--s-4) + env(safe-area-inset-bottom, 0px)), calc(max(var(--sheet-top), var(--toast-bottom)) + var(--s-3)))` |
| `--inv-k` | `1` | the tree camera, per frame, on `.tree-world` (02) | 1/k: screen-constant sizes inside the scaled world: fold-pill and overview-bar hit boxes `max(48px, calc(48px * var(--inv-k)))`, path-patch halves |
| `--patch-half`, `--patch-to` | `1` | inline on each path-patch half of `TreeLines` (02) | `.tree-patch { transform: scale(min(var(--inv-k), calc(var(--patch-to) / var(--patch-half)))) }`: a half is `--patch-half` screen px, never past its piece's end (`--patch-to`, world px) |
| `--grow-from` | `50%` | inline on a growing bar path (02) | `transform-origin` of a bar growing outward from its stem (§7.2) |

A phase that needs another runtime property adds it here and to this group in the same commit.

### 2.4 Legacy alias block (`frontend/app/tokens-legacy.css`, phase 00; removed in phase 10)

Only names that `globals.css`, `landing.css`, `blog.css` or `staff.css` use and `tokens.css` does not declare.
Names declared by both (`--bg` `--surface` `--surface-2` `--border` `--ink` `--ink-soft` `--muted` `--placeholder`
`--danger` `--pending` `--pending-tint` `--on-accent` `--r-sm` `--r-lg` `--font-sans` `--font-serif`) take the new
value directly. New code never uses a name from this table.

| Old name | Alias value |
|---|---|
| `--accent-fill` / `--accent-fill-hover` | `var(--accent)` / `var(--accent-hover)` |
| `--forest-900` `--forest-800` `--forest-700` `--forest-600` `--forest-500` `--forest-400` | `var(--link)` |
| `--forest-tint` | `var(--accent-tint)` |
| `--gold-600` | `var(--ink-soft)` |
| `--gold-500` | `var(--border-control)` |
| `--gold-400` | `var(--on-deep-soft)` |
| `--gold-100` | `var(--surface-2)` |
| `--gold-border` | `var(--border)` |
| `--cream` / `--parchment` / `--sand` | `var(--surface)` / `var(--surface-2)` / `var(--surface-2)` |
| `--danger-soft` / `--danger-border` / `--pending-border` | `var(--danger-tint)` / `var(--danger-edge)` / `var(--pending-edge)` |
| `--surface-raised` / `--topbar-bg` / `--input-bg` / `--input-glass` | `var(--float-surface)` / `var(--surface)` / `var(--surface)` / `var(--surface)` |
| `--border-strong` | `var(--border-control)` |
| `--overlay` | `var(--scrim)` |
| `--canvas-dot` | `transparent` |
| `--person-male` / `--person-female` / `--person-neutral` | `var(--male-edge)` / `var(--female-edge)` / `var(--none-edge)` |
| `--link-parent` / `--link-couple` / `--link-hi` | `var(--line)` / `var(--line)` / `var(--path)` |
| `--grad-hero` / `--grad-gold` / `--grad-forest` | `var(--deep)` / `var(--surface-2)` / `var(--accent)` |
| `--shadow-sm` / `--shadow` / `--shadow-md` | `0 0 #0000` (valid inside shadow lists) |
| `--shadow-lg` | `var(--shadow-float)` |
| `--ring` | `0 0 0 3px var(--focus)` |
| `--r-xs` / `--r` / `--r-xl` / `--r-full` | `var(--r-sm)` / `var(--r-md)` / `var(--r-lg)` / `var(--r-pill)` |
| `--t-2xs` `--t-xs` `--t-sm` | `var(--t-small)` |
| `--t-md` `--t-base` | `var(--t-body)` |
| `--t-lg` / `--t-xl` / `--t-2xl` / `--t-3xl` / `--t-4xl` | `var(--t-read)` / `var(--t-h3)` / `var(--t-h2)` / `var(--t-h1)` / `var(--t-display)` |
| `--ease` / `--ease-out` | `var(--ease-standard)` / `var(--ease-enter)` |
| `--gutter` / `--content-max` / `--appbar-h` | `var(--page-pad)` / `var(--w-content)` / `var(--h-topbar)` |
| `--font-mono` | `var(--font-code)` |

Legacy component-local names the tokens lint accepts before the phase given and fails from it (`frontend/qa/enforce.mjs`
`LEGACY_LOCAL`): `--lp-deep` `--lp-deep-2` `--lp-on-deep` `--lp-on-deep-soft` `--lp-on-deep-line` (06),
`--bo-side` (09), `--c` (10). The names of the alias table are accepted before phase 10 and fail from it.

### 2.5 Themes (§3.1, §11.28)

- Light: `:root, [data-theme="light"]`. Dark ("Teduh"): `:root[data-theme="dark"], [data-theme="dark"]`. A nested
  scope with its own `data-theme` re-declares its set.
- Storage key `silsilah_theme` = `"light"` | `"dark"`; absent = follow the device. Set before paint by the inline
  script `THEME_SCRIPT` from `lib/theme.ts` (§4), rendered in the `<head>` of every app root layout
  (`01-app/02-guides/preventing-flash-before-hydration.md`).
- Always light (root element carries `data-theme="light"`, whatever `silsilah_theme` says): `/`, `/en`, `/blog/**`,
  pricing, `/checkout/**`, `/pay/**`, `/login/**`, `/join/**`, the eight legal routes (§8.3), the 404 page, the share
  **cover**, `.poster-sheet`, OG images, emails. Follows the app theme: every signed-in route, `/akun` included.
  Follows the device with no toggle: the share **tree** wrapper (inline `matchMedia` script plus a change
  listener, phase 05). Phase 00 marks the always-light routes that exist today; a phase that creates an
  always-light route or surface marks it in the same commit.

### 2.6 Forbidden everywhere (enforced by `lib/ui-rules.test.mjs`, §9.6)

No gradients (`linear-`, `radial-`, `conic-gradient`); no gold or brass (names or the old gold hexes); no
`text-transform: uppercase`; no `letter-spacing` above `0.02em` outside `.code`; no `font-style: italic`; no
`font-size` under 14 px, and inputs, selects, textareas and buttons under 16 px (§4.6); no literal durations,
delays or `cubic-bezier()` in `transition`/`animation` declarations outside `tokens.css` (§7.1); no `!important`
outside the reduced-motion block of `tokens.css` (§7.6); no `@media` width other than `min-width: 760px`,
`min-width: 1024px`, `max-width: 759.98px`, `max-width: 1023.98px` (§5.6); radii only `var(--r-*)`, `0`, `50%`,
`inherit` outside `tokens.css` (§5.2); `box-shadow` only `none`, `var(--shadow-float)` or rings and insets coloured
with `var(--…)` (§5.4); no animated `width`, `height`, `top`, `left`, `margin`, `padding`, `stroke-dashoffset`,
`clip-path`, `filter` (§7.2 rule 1, §11.11); no `toLocaleString`, `toLocaleDateString`, `toLocaleTimeString`
(§4.7); no hex colours in `.tsx`/`.ts` outside the permanent exemptions of §9.6; no emoji in copy files; no
animation library import; no count-up.

---

## 3. Fonts (§4.1-§4.3)

- `frontend/app/fonts.ts` (phase 00), a font definitions file
  (`01-app/03-api-reference/02-components/font.md`, "Using a font definitions file"), exports `atkinson`
  (`Atkinson_Hyperlegible_Next`, `variable: "--font-atkinson"`), `literata` (`Literata`, `variable:
  "--font-literata"`, `preload: false`), `angka` (`localFont`, `src: "./fonts/angka.woff2"`, `variable:
  "--font-angka"`) with exactly the options of §4.2, and `fontVariables: string` =
  `` `${atkinson.variable} ${literata.variable} ${angka.variable}` ``. Every root layout puts `fontVariables` on
  `<html className>`. No other file calls a `next/font` loader.
- `frontend/app/fonts/angka.woff2`: a byte copy of `docs/redesign/reference/fonts/angka.woff2` (3,648 bytes).
  Its `@font-face` is generated by next/font; code refers to it only through `var(--font-angka)`. The QA `fonts`
  check identifies it as the one `FontFace` whose `unicodeRange` is `U+25, U+30-39, U+B1, U+2013`.
- Stacks: `--font-sans`, `--font-serif`, `--font-code` exactly as `tokens.css`. `.code` is the only opt-out of Angka.
- `fraunces` and `inter` (today's `app/layout.tsx`) and the variables `--font-display`, `--font-body` are deleted in
  phase 00.
- OG images (Satori) use bundled TTFs in `frontend/lib/og-fonts/` (phase 05): `literata-600-latin.ttf` (§11.21, passed
  first for digit runs), `atkinson-500-latin.ttf`, `atkinson-600-latin.ttf`, plus `-latin-ext` siblings of each.
  No OG route fetches fonts over the network.

---

## 4. Library modules

TypeScript in `frontend/lib/`. Modules tested by `node --test` (§9.3) import other modules at runtime only with
a relative path and an explicit `.ts` extension (type-only imports may omit it), import no JSON and no `@/` alias,
and use only erasable TypeScript (no `enum`, `namespace` or parameter properties), as the reference engine does.
Phase 00 adds `"allowImportingTsExtensions": true` to `frontend/tsconfig.json` (supported with `noEmit`, see
`01-app/02-guides/migrating/from-vite.md`). Exports are named (no default exports in `lib/`).

### 4.1 Created by phase 00

| Module | Exports (exact) |
|---|---|
| `lib/breakpoints.ts` | `TABLET = 760`, `DESKTOP = 1024`, `WIDE = 1280` (JS only: the §12.10 control-row rule; never a CSS breakpoint); `MQ = { tablet: "(min-width: 760px)", desktop: "(min-width: 1024px)", wide: "(min-width: 1280px)", fine: "(pointer: fine)", coarse: "(pointer: coarse)" }`; `type Breakpoint = "phone" \| "tablet" \| "desktop"`; `useBreakpoint(): Breakpoint` (built on `lib/useMediaQuery.ts`) |
| `lib/motion.ts` | `DUR = { press: 90, state: 160, exit: 160, enter: 240, move: 280, view: 320, camera: 400 }`; `STAGGER_ROW = 80`, `STAGGER_ROW_MAX = 4`, `STAGGER_ITEM = 30`, `STAGGER_ITEM_MAX = 4`; `EASE = { standard: [0.2, 0, 0, 1], enter: [0.05, 0.7, 0.1, 1], exit: [0.3, 0, 0.8, 0.15], move: [0.65, 0, 0.35, 1] }`; `easing(name: keyof typeof EASE): (t: number) => number`; `INERTIA_MAX_MS = 600`; `INERTIA_DECAY = 0.94`; `SAVE_SEQUENCE_MAX_MS = 600`; `SPINNER_DELAY_MS = 400`; `prefersReducedMotion(): boolean`; `firstRevealThisSession(path: string): boolean` (reads and sets `sessionStorage["silsilah_reveal_" + path]`, §7.2 rule 12). Must stay loadable by `node --test` (relative `.ts` imports only; no `@/`, JSON or React): `components/tree-view/camera.ts` imports it in `lib/tree-camera.test.mjs` |
| `lib/format.ts` | `MONTHS: Record<Locale, { short: string[]; long: string[] }>` (fixed tables, spec-pages §0.5); `day(date: string \| null, precision?: DatePrecision, locale?: Locale): string`; `dayLong(date: string, locale?: Locale): string`; `event(iso: string, locale?: Locale): string`; `lifespan(p: LifeFields, locale?: Locale): string` (the §4.7 card years line, "Masih hidup" for redacted living people); `lifeLine(p: LifeFields, locale?: Locale, today?: string): string` (the §4.7 panel string); `age(birth: string \| null, until?: string \| null): number \| null`; `relative(iso: string, now: Date \| string, locale?: Locale): string`; `stamp(iso: string, locale?: Locale, opts?: { wib?: boolean }): string`; `type LifeFields = Pick<Person, "is_living" \| "birth_date" \| "death_date" \| "birth_date_precision" \| "death_date_precision" \| "_private_redacted">`. `locale` defaults to `"id"`. No `toLocale*` (§4.7, §11.17). Phase 04 adds `parseDateInput(text: string): { date: string \| null; precision: DatePrecision } \| null` (spec-editor §6.2 paste rules), `parseMonth`, `daysInMonth`, `isoDate`. Also from 00: `todayIso(now?: Date): string` (today in WIB, "2026-12-13"), `num(n: number, locale?: Locale, maxFraction?: number): string` ("1.490.000"). Phase 05 adds `monthYear(iso: string, locale: Locale): string` |
| `lib/locale.ts` | `type Locale = "id" \| "en"`; `LOCALES = ["id", "en"] as const`; `DEFAULT_LOCALE = "id"`; `LOCALE_COOKIE = "silsilah_locale"`; `LOCALE_HEADER = "x-silsilah-lang"`; `LOCALE_COOKIE_MAX_AGE = 31_536_000`; `isLocale(v: unknown): v is Locale`; `writeLocale(l: Locale): void` (client: cookie for 1 year, `SameSite=Lax`, `Path=/`; `localStorage.silsilah_locale`; `document.documentElement.lang`). `lib/i18n.tsx` re-exports `Locale` from here. |
| `lib/theme.ts` | `type ThemeChoice = "system" \| "light" \| "dark"`; `THEME_KEY = "silsilah_theme"`; `readThemeChoice(): ThemeChoice`; `setThemeChoice(c: ThemeChoice): void`; `isAlwaysLight(pathname: string): boolean`; `resolveTheme(c: ThemeChoice, pathname: string): "light" \| "dark"`; `THEME_SCRIPT: string` |
| `lib/errors.ts` | `humanizeError(err: unknown, t: T): string`; `fieldErrors(err: unknown, t: T): Record<string, string>`; `ERROR_KEYS: Record<string, string>` (code → i18n key, §6.4); `stripChangePrefix(detail: string): string` ("Change N: "). `T = (key: string, vars?: Record<string, string \| number>) => string`. Order: `code` first, then (below status 500) the English-message table of §6.4, then the HTTP status; unknown → `error.unknown` and `lib/report-error.ts` |
| `lib/api.ts` (edit) | `ApiError` gains `code: string \| null`, `params: Record<string, unknown>`, `fields: Record<string, string[]>`, `op: number \| null`; `request()` never `JSON.stringify`s a body into a message; a 401 clears the token and sends the browser to `/login?next={path}`, with `&sesi=berakhir` only when there was a session. Options of `request()` added later: `redirect: false` (05: no redirect on 401), `quietPlanLimit` (08: no `PLAN_LIMIT_EVENT`) |
| `lib/site.ts` (edit) | `SITE_NAME = "Jejak Silsilah"`; `SITE_SHORT_NAME = "Silsilah"` (manifest only); `SITE_URL` unchanged |
| `lib/people.ts` (edit) | `fullName(p)` stays the one display name for a person everywhere (cards, panel, search, share, OG): `title_prefix` + `name` + ", " + `title_suffix`. `formatDate`, `formatPersonDate`, `lifespan`, `year`, `preciseYear`, `ageFrom` become thin wrappers of `lib/format.ts`; phase 10 deletes them. Phase 01 adds `byName(people)` (name order), which stays |
| `lib/layers.ts` | the layer stack for Escape and system Back (spec-editor §6.3): `pushLayer(close: () => void): () => void`, `topLayer(): (() => void) \| null`. The number of open layers under a history entry is `history.state.silsilahDepth`; opening and closing a dialog fires the window event `LAYERS_EVENT` (`"silsilah:layers"`, exported by `Dialog.tsx`). Every `history.replaceState` in a page with layers passes `{ silsilahDepth: history.state?.silsilahDepth ?? 0 }` as its state, never `null` |

### 4.2 Created by later phases

| Module | Owner | Exports (exact) |
|---|---|---|
| `lib/types.ts` (edit) | 01 | `type RelationshipDataField = "start_date" \| "end_date" \| "end_reason" \| "is_biological"` (K2; 04 adds `"start_date_precision" \| "end_date_precision" \| "nonbio_kind"`); `RELATIONSHIP_DATA_DEFAULTS` and `RELATIONSHIP_DATA_FIELDS` (runtime values: the fields with their defaults, and their names); `Relationship.is_biological` becomes `boolean \| null`; `Relationship` gains `_redacted?: true`, `marriage_rank?: Record<number, number>`, `end_reason?: "" \| "divorce" \| "death" \| null`; `Person` gains `sibling_rank?: number \| null`; `interface Coparent { person_a: number; person_b: number; marriage_rank: Record<number, number> }`; `PublicShare.coparents: Coparent[]`; `interface TreeGraph` (§6.2) |
| `lib/api.ts` (edit) | 01 | `api.getGraph(treeId: number): Promise<TreeGraph>` (ETag cache, §6.2); internal `listAll<T>(path: string): Promise<T[]>` replaces `unwrap()` (follows `next`, max 50 pages) |
| `lib/changes.ts` (edit) | 01 | `ChangeSet.link(type, a, b, extra?: Partial<Pick<Relationship, RelationshipDataField>>)`; `relink(rel)` copies every `RelationshipDataField`; `updateRelationship(rel, values: Partial<Pick<Relationship, RelationshipDataField>>)` |
| `lib/tree-layout.ts` | 02 | the reference engine `docs/redesign/reference/engine/tree-layout.ts`, applied with `tree-layout.full.patch`: `computeTreeLayout(people, relationships, options?: LayoutOptions): TreeLayout`, `computePedigreeLayout(people, relationships, focusId, options?): TreeLayout`, `GEOMETRY_FULL`, `GEOMETRY_COMPACT`, `GEOMETRY_LEGACY`, `NODE_W`, `NODE_H`, `LANE_GAP`, `keepOpen(relationships, ids)`, `layoutShift(prev, next, anchor?)`, types `Geometry`, `LayoutNode`, `CoupleLink`, `CoupleRoute`, `ChildLink`, `Family`, `UnionLink`, `RefCouple`, `PedigreeRef`, `ExtraParents`, `TreeLayout`, `Rank`, `LayoutRanks`, `LayoutOptions`, `Placeholder` (ENGINE.md "API"). The renderer always passes `geometry` (FULL ≥ 760 px, COMPACT below, on the share tree on phones and in the landing hero, FULL for print, §8.1) |
| `lib/ranks.ts` | 02 | `layoutRanks(p: { people: Person[]; relationships: Relationship[]; coparents?: Coparent[] }): LayoutRanks` (builds `options.ranks` from `marriage_rank`, `sibling_rank`, `coparents`) |
| `lib/lineage.ts` (edit) | 02 | the exports of `docs/redesign/reference/engine/harness/src/lineage.ts` (the `lib/lineage.ts` hunk of `consumer-changes.patch`, §12.11-§12.14), with `hiddenFor` and `autoFold` extended for §12.15 as `02-tree.md` Tasks 2 and 11 write them. Listed below this table |
| `lib/card-fit.ts` | 02 | port of `docs/redesign/reference/kit/tree-draw.mjs` `fitYearsLine`, `yearsTextWidth`, `andaTabRect`, `TEXT_COLUMN`, `YEARS_ICON` (§12.2, §12.3, §12.12): `fitYearsLine(input: FitInput): FitResult` with the kit's input and output fields, `metrics` replaced by `measure: Measure`, plus `words?: FitWords` (default Indonesian); `type Measure = (text: string, weight: 500 \| 600 \| 700) => number`; `canvasMeasure(): Measure` (client, canvas `measureText` with the loaded faces, cached per string and preset); `tableMeasure: Measure` (server and tests, from `lib/textmetrics.ts` `TEXT_METRICS`, the content of `docs/redesign/reference/kit/textmetrics.json` as a TypeScript constant). Also `cardModel(input: CardInput, words: TreeWords, measure?: Measure): CardModel` (everything a card shows; with `gender` the aria-label names it after the name, spec-editor §11.2, §11.4), types `FitInput`, `FitResult`, `CardInput` (`name`, `yearsLine`, `states`, `kinWord?`, `yearsMuted?`, `preset`, `w?`, `keepName?`, `gender?`), `CardModel`, `CardState`; constants `YEARS_LETTER_SPACING` (0.14), `CARD_PAD_X` (`{ full: 12, compact: 10 }`), `SUFFIX_RE` |
| `lib/tree-lines.ts` | 02 | port of the kit's `findCrossings(segments, groups?)`, `segmentPieces(seg)` and `casingModel` (here `drawRuns(segments, groups, crossings): DrawItem[]`, casings and the path patch, §12.4, §12.12); `layoutSegments(layout, opts: SegmentOptions): { segments; groups }`, `segmentPath(seg)`, `strokeWidth(seg)`, `markPath(segments, layout, ids)`, `familyOf(layout, a, b)`; chips: `lineChips(layout, segments, ctx: ChipContext): ChipSpec[]`, `chipWidth(text, measure?, icon?)`, `chipBox(chip, y?)`, `linesUnder(box, segments, ownGroup?)`; fold pills: `foldPills(layout, families: FoldFamily[], stems: Map<string, FoldStem>, chips, words, measure?): PillSpec[]` (calls `placeFoldPills` of `lib/lineage.ts`, chips kept 8 px clear), `pillStems(pills): LineSegment[]`, `pillBox(pill)`; the Jalur: `jalurIds(relationships: Relationship[], fromId: number \| null, toId: number \| null, people?: Person[]): number[]` (§11.5; through drawn parents and partners), `jalurPaths(layout: TreeLayout, ids: number[]): string[]` (SVG path data, world px); types `LineKind`, `LineSegment`, `SegmentOptions`, `Crossing`, `DrawItem`, `ChipSpec`, `ChipContext`, `PillSpec`. Segment ids, group names, chip keys and pill keys (`fold:{familyKey}`, stems `stem:{pillKey}`, then `:1`, `:2`) are stable. Phase 08 adds `SegmentOptions.raised` and `.twins` |
| `lib/tree-words.ts` | 02 | `treeWords(locale: Locale): TreeWords`, `wordFill(template: string, vars: Record<string, string \| number>): string`, types `TreeWords`, `FitWords`, `LegendKey`, `ViewKey`: every canvas string of §8, §12.1-§12.3 (years-line words, chips, fold pill, placeholders, "Anda", screen-reader names, the 15 legend labels of §8.9, "Keterangan", "Lihat semua", "Ke Anda", "Perbesar", "Perkecil", the too-big toast, rail decade "{d}-an", view names, `viewsLabel` "Tampilan", `aria.male` "laki-laki", `aria.female` "perempuan"). Pure, no i18n runtime (the landing renders trees without it). The i18n keys `tree.sameAs`, `tree.sameAsAria`, `tree.adopted`, `tree.marriageNo`, `tree.rujuk`, `tree.rujukYear` added by `consumer-changes.patch` move here in phase 02 |
| `lib/gates.ts` | 02 | `GATES = { asuh: false, kembar: false, placeholderPerson: false }` (§11.3 item 7; phase 08 sets each to `true` after its K commit); phase 05 adds `kinAffinal: false` (affinal, step and asuh kinship words; phase 08 sets `true` with K16). The divorce mark has no gate (K2 ships in phase 01) |
| `lib/composer.ts` | 04 | `type RelativeKind = "parent" \| "child" \| "spouse" \| "sibling"` (until phase 04 the same type is imported from `components/relationship-form/AddRelativeForm.tsx`, where it exists today); `buildComposerChanges(state: ComposerState, family: ComposerFamily): ChangeSet`; `composerPreview(state, family, ctx: PreviewContext): ComposerPreview` (spec-editor §5); `familyOf(anchorId, people, relationships): ComposerFamily \| null`, `initialState`, `kindReasons`, `defaultCoParent`, `linkKindOf`, `sharedParents`, `parentSides`, `siblingParents`, `statusOf`, `marriageEndOf`, `orderPlan`, `generationsAfter`, `excludedPeople`, `emptySlot`, `NO_DATE`; types `LinkKind`, `MarriageStatus`, `GenderValue`, `DateValue`, `PersonSlot`, `CoParent`, `PreviewBox`, `PreviewDiagram`. Source: `docs/redesign/reference/editor/composer.ts`. Phase 08 adds `PersonSlot.unknown`, `.twin`, `twinRows` and the `initialState` context `unknownParents` |
| `lib/person-search.ts` | 04 | the shared matcher of spec-editor §6.1: `buildPersonIndex(people: Person[], relationships: Relationship[]): PersonIndex`, `searchPeople(index, query, opts?): PersonMatch[]`, `lookalikes(index, name, anchorId): PersonMatch[]`, `normalizeName`, `reach`, `withinOneEdit`, `disambiguator(index, id): Disambiguator \| null` |
| `lib/birth-order.ts` | 04 | `planBirthOrder(existing, newCount, position, natural?): BirthOrderPlan` (spec-editor §4.2 item 6), `displayOrder(children)`, `naturalPosition(existing, birthDate)` |
| `lib/changes.ts` (edit) | 03, 04 | 03: `SAVE_EVENT = "silsilah:save"` (window event), `type SaveEventDetail = { phase: "start" \| "done" \| "error" }`. 04: `commit(treeId, changes, note?, idempotencyKey?: string)` (BE-6), `newIdempotencyKey(): string`, `undoCommit(treeId: number, request: ChangeRequest): Promise<ChangeRequest>`, `UNDO_WINDOW_MS`, phase `"retrying"`, `announceSave` (03's `announce`, exported); `./api` is imported dynamically so node tests can load the file |
| `lib/panel-family.ts` | 03 | `panelFamily(input: PanelFamilyInput): PanelFamily`, `relationLine`, `siblingWord`, types `FamilyRow`, `FamilySection`, `FamilyGroup`, `FamilyGroupKind` (over the redacted `/graph/` payload). 08 renames this version to `lib/share-panel.ts` and writes a new `panel-family.ts` with the inputs `family` and `kin` and the results `notes` and `step` |
| `lib/share-family.ts` (edit) | 03 | `birthScope(g: ShareGraph, id: number): number`: the number of children "Anak ke-n dari m" counts among; `birthPosition` uses it |
| `lib/notices.ts` | 03 | `notices`, `pickNotice`, `inboxCount`, `proposalPhrase`, `proposalsDetail`, types `Notice`, `NoticeKind`, `NoticeInput` |
| `lib/i18n-workspace.ts` | 03 | `workspaceEn`, `workspaceId`, merged into `DICTS` (§7.1) |
| `lib/i18n-editor.ts` | 04 | `editorEn`, `editorId`, merged last into `DICTS` |
| `lib/undo.ts`, `lib/save-retry.ts`, `lib/form-draft.ts`, `lib/guided.ts` | 04 | `UndoEntry`, `pushUndo`, `newestUndoable`, `dropUndo` · `retryDelay`, `isRetryable`, `RETRY_EVENT = "silsilah:save-retry"` · `registerDraft`, `keepDraft`, `takeDraft` · `GuidedMode`, `GuidedStep`, `guidedSteps`, `siblingNumbers` |
| `lib/quick-names.ts` (edit) | 04 | `QuickName` gains `bare`, `prefix` |
| `lib/kin-path.ts` | 05 | spec-share §1.8.2 as amended by §11.15 (= spec-kinship §3.4 algorithm): `kinGraph(people: Person[], relationships: Relationship[]): KinGraph`; `kinPath(g: KinGraph, me: number, other: number): Kin`; `interface Kin` = the backend `kin` object of spec-kinship §3.4, field for field (`v`, `type`, `path`, `hops`, `signature`, `up`, `down`, `gender`, `side`, `order`, `line_order`, `twin`, `half`, `one_parent_known`, `adoptive`, `step`, `asuh`, `spouse_status`, `overlap_known`, `before_birth`, `double`, `also: Kin \| null`); types `KinHop`, `KinType`, `KinStatus`. Reads `sibling_rank` where birth dates are hidden. Source: `docs/redesign/reference/share/lib/kin-path.ts` |
| `lib/kin-words.ts` | 05 | `KIN_WORDS: Record<Locale, Record<string, string>>` (the `rel.*` and `kin.calledAs` strings, moved out of `lib/i18n.tsx` and spread back into its dictionaries, spec-landing F2); `interface KinOptions { affinal?: boolean; people?: KinPeople }`; `type KinPeople = Map<number, { name: string; gender: string }>`; `kinShown(kin: Kin, opts?: KinOptions): boolean`; `kinTerm(kin: Kin, other: { gender: string }, locale: Locale, opts?): string`; `kinCardWord(kin: Kin, other: { gender: string }, locale: Locale, opts?): string`; `kinDetailLine(kin: Kin, people: KinPeople, locale: Locale, opts?): string \| null`; `kinAnswer(kin: Kin, otherName: string, locale: Locale, opts?): string`; `kinCallTerms(kin: Kin, other: { gender: string }, style: KinshipStyleCode, locale: Locale, opts?): string[]` (joined with ", ", §11.16); `kinPathSteps(kin: Kin, people: KinPeople, locale: Locale): { id: number \| null; text: string }[]` (also used by 07's path line). With `GATES.kinAffinal === false`, affinal, step and asuh results answer with the `kin.none` sentence ("belum terhubung"; §10 #10, BOARDS §12 G7); blood and spouse words always show. The landing's Gita answer uses its own fallback line (06, spec-landing §3.7) |
| `lib/family-title.ts` | 05 | `familyTitle(name: string, locale: Locale): string` (spec-share §1.1) |
| `lib/og-tokens.ts` | 05 | hex constants of the OG palette, generated from `tokens.css` values (`DEEP`, `ON_DEEP`, `ON_DEEP_SOFT`, `MOTIF_ON_DEEP`, `LEAF_ON_DEEP`, `TRACK_OPACITY`, …) |
| `lib/og-image.tsx` (rewrite) | 05 | the one OG renderer for every card (§9.1 OG rules): `ogCard(input: OgCardInput): ImageResponse`; used by share, join, pay (05), landing (06), blog (09). `OgCardInput { label?, title, titleLines?, note?, stats?, founders?, progress?, foot? }`; 06 adds the optional field `kind?: "landing"`. Also `renderOgImage(locale)` (stays after 06: the fallback card of `/join` and `/pay`), `OG_SIZE`, `OG_CONTENT_TYPE`, `OG_HOST`, and until 09 `OG_FONTS`, `SERIF`, `SANS` (then no longer exported) |
| `lib/share-server.ts` (edit) | 05 | `getShareSummary(token)` (rename of `fetchShareSummary`, wrapped in React `cache()`), `getShareProblem`, `getSharePayload`, `requestLocale` |
| `lib/join-server.ts`, `lib/pay-server.ts`, `lib/pay-words.ts` | 05 | `getJoinSummary`, `JoinLookup` · `getPatungan(token): Promise<Patungan \| null>` · the pure helpers of `05-share-join-login.md` Part E |
| `lib/share-seen.ts` | 05 | `SEEN_COOKIE` (`silsilah_seen`), `tokenKey`, `readSeen`, `addSeen`, `dropSeen`, `cookieValue`, `markSeen` |
| `lib/share-list.ts` | 05 | `shareList`, `roman`, types `ListGeneration`, `ListBlock`, `ListUnion`, `ListChild` |
| `lib/i18n-join.ts`, `lib/i18n-auth.ts` | 05 | `joinEn`/`joinId` (`joinflow.*`), `authEn`/`authId` (`auth.*`), merged into `DICTS`. `lib/i18n-share.ts` gains `shareT(locale)` (server components) |
| `lib/catalog.json` | 06 | generated by `python manage.py export_catalog` (spec-landing F4); never edited by hand. Imported only by `lib/catalog-data.ts` (06): `CATALOG: PublicCatalog` |
| `lib/prices.ts` | 06 | `type PublicCatalog` (= `Catalog` without `warisan_left`), `groupDigits`, `formatRupiah`, `plan`, `product`, `priceVars`, `fill` (spec-landing F4); no JSON import |
| `lib/landing-copy.ts` (rewrite) | 06 | `COPY: Record<LandingLocale, Copy>` (replaces `LANDING`), `LANDING_PATH`, types `Copy`, `LandingLocale` |
| `lib/landing-fixture.ts` | 06 | `ID`, `buildHero(locale): Hero` (spec-landing F3), `buildVignette(key, phone)`, `buildPoster()`, `buildKinRows(locale, pair)`, built from the seeded Rahman family |
| `lib/legal-copy.ts` | 06 | ID and EN legal copy (spec-pages §1.14, §11.23): `OWNER` (the owner's 16 values, `{{OWNER_…}}` until supplied), `LEGAL`, `CONTACT`, `LEGAL_UI`, `PAYMENT_NOTE`, `type LegalSlug = "privacy" \| "terms" \| "refunds" \| "contact"` |
| `lib/owner-values.ts` | 07 | `OWNER = { shippingRule, deliveryEstimate, refundPolicy, paymentMethods }`, each `{ id, en }`, moved out of `lib/legal-copy.ts`, whose own `OWNER` spreads them. App code imports this file, never `legal-copy` |
| `lib/legal.ts` | 06 | `LEGAL_PAGES` (slug, ID route, EN route, §8.3) and `legalReady(slug): boolean` (no `{{OWNER_` left in that page's copy; gates its footer link, §11.23); `legalRoute(slug: LegalSlug, locale: Locale): string`. `lib/seo.ts` gains `legalMetadata(slug, locale)` |
| `lib/changes.ts` (edit) | 07 | `FIELD_LABELS: Record<string, string>` (field → i18n key `cr.field.<field>`; unknown → `cr.field.other` "Data lain"), covering every `PERSON_FIELDS` and `TRACKED_FIELDS` key (spec-pages §1.2) |
| `lib/{plan-rows, life-events, image-resize, poster, greeting}.ts` | 07 | page logic of `07-app-pages.md`; no other phase imports them |
| `lib/auth.ts` (edit) | 07 | `setToken` and `clearToken` dispatch the window event `silsilah:auth` in every case (07's `useMe` and 08's `useFamily` listen) |
| `lib/{family-tab, useFamily, share-panel, family-rules, gedcom, i18n-family}.ts` | 08 | `familyTab`, `familyCount` · `useFamily(treeId, personId, graph)` (forgets its answers on `silsilah:auth`) · `sharePanelFamily`, `SharePanelInput` (no `centredId`), `SharePanel` (no `centred`, `relation`): 03's panel logic for the share page and the full support view · `linkKey`, `raisedLinks`, `bornTogether`, `twinSets`, `twinGroupFor`, `twinTokens`, `numberWithTwins` · `countGedcomPeople`, `treeNameFromFile` · `familyEn`, `familyId` (`family.*`, new `panel.*`) |
| `lib/{blog-share, staff-format, reunion}.ts` | 09 | page logic of `09-p2-and-docs.md`; Part D, if built: `lib/palette-actions.ts` |
| `lib/history.ts` | 07 | the Riwayat sentence templates (spec-pages §1.2) |
| `lib/products.ts` | 07 | `productLabel(code: string, locale: Locale): string` (spec-pages §1.5) |
| `lib/api.ts` (edit) | 04, 05, 07, 08, 09 | 04: `submitChanges(treeId, ops, note?, idempotencyKey?)`, `updateChangeRequest(treeId, id, ops)`; 05: `requestPasswordReset(email)`, `checkPasswordReset(uid, token)`, `confirmPasswordReset(uid, token, password)`, `shareJoinRequest(token, body)`, `joinSummary(code)`, `updateShareLink(treeId, id, body)`; 07: `updateMe({ first_name, last_name })`, `updateMedia(treeId, personId, mediaId, body: { caption, event_date })`, `uploadMedia(…, onProgress?)`; 08: `getFamily(treeId, personId): Promise<PersonFamily>` (refetched when the `/graph/` ETag changes), `previewGedcom(treeId, file, target: "this" \| "new")`, `interface GedcomResult`, `getRelatives` and `getRelationship` deleted; 09: `staff.endSupport(id)`, `updateReunion(treeId, id, body)` |
| `lib/types.ts` (edit) | 03, 04, 05, 07, 08 | 03: `ChangeRequest.author_name: string \| null`, `Person.claimed_by_name?: string \| null`; 04: `Relationship.start_date_precision?`, `end_date_precision?: DatePrecision \| null`, `nonbio_kind?: "" \| "adopted" \| "raised" \| null`; 05: `User.display_name`, `InvitePreview` (§6.3), `PublicShareSummary` additions, `ShareLink.allow_join_requests`, `JoinRequest.message`, `JoinRequest.via_share_link_by`, `JoinRequest.user_name`, `JoinMatch.gender`, `JoinMatch.hint`, `Founder`, `FamilySummary`, `NewPersonInput`, `ShareJoinResult`, `JoinSummary`; 07: `Tree.last_activity_at`, `PaymentStatus.manual`, `interface UserRef { name: string; gender: string }` and the fields of §6.3; 08: `Person.twin_group?: number \| null`, `Person.is_placeholder?: boolean`, `interface PersonFamily` (the `/family/` JSON of spec-kinship §3.3; named `PersonFamily` because `lib/tree-layout.ts` already exports `Family`); `Relatives` and `RelationshipTo` are deleted |

`lib/lineage.ts` exports (02):

- Types: `FamilyGraph` (`parents`, `children`, `spouses`, `byId`, `nonBio`, `marriages`, `pendingEdges`; 08 adds `raised`); `FoldGraph`
  (`byId`, `ids`, `drawn`, `parents`, `children`, `partners`, `pending`); `FoldFamily { key; id; parents; kids; folded;
  standIn; born }`; `FoldStem { x; y; barY; order; slot }`; `PillObstacle { x1; y1; x2; y2; own?; card?; pad? }`;
  `FoldPill { key; id; parents; x; y; stemY; path; w; h; children; descendants; blocked? }`.
- Graph: `familyGraph(people, relationships): FamilyGraph`; `drawnParents(g, child): number[]` (the engine's rule P);
  `foldPartners(g): Map<number, number[]>`; `foldGraph(g): FoldGraph` (pending people, marked `_pending` by
  `lib/proposals.ts`, included).
- Folding: `hiddenFor(collapsed: Set<number>, fg: FoldGraph, keep?: Iterable<number>): Set<number>` (§12.15: `keep` = the
  people fold safety keeps in view, whose partners are never hidden); `foldFamilies(collapsed, hidden, shown, fg):
  FoldFamily[]`; `withStandIns(people, relationships, families): [Person[], Relationship[]]`; `splitStandIns(layout,
  families): { layout: TreeLayout; stems: Map<string, FoldStem> }`; `autoFold(people, relationships, fg, open:
  TreeLayout, opts: { keep: Iterable<number>; maxWidth: number; layout: (people, relationships) => TreeLayout; folded?:
  Iterable<number>; opened?: Iterable<number> }): Set<number>` (§12.14, §12.15: no fold under another fold; `folded` and
  `opened` are passed when the viewer opens an automatic fold, and then only the people that fold hid may fold again, so
  a tap never hides anyone in view; both options from Part C2).
- Pills: `layoutObstacles(layout): PillObstacle[]`; `placeFoldPills(layout, families, stems, size: (f: FoldFamily) =>
  { w: number; h: number }, extra?: PillObstacle[]): FoldPill[]`.
- Views: `defaultRoot(g)` (a founder by birth, §12.14); `rootFor(g, id)`; `lineageSet(g, root)` (co-parents; ancestors
  through drawn parents only, §12.11, §12.13); `descendantSet(g, root: number | number[])` (Keturunan with co-parents,
  §12.14); `foldedFamilies(g, visible)`.

`lib/kinship.ts` (today's `kinLabel`, `kinSentence`, `regionalTerm`) and `kinStruct` in `lib/share-family.ts` are
legacy: phase 05 uses `kinPath` on the share page, while phase 03's `lib/panel-family.ts` still calls `kinStruct`; phase 08
proves `kinPath` equal to the backend (`cases.json`), keeps the member surfaces on `kinPath` over the loaded graph, reads
family rows from `/family/`, and deletes `lib/kinship.ts` and `kinStruct`.

---

## 5. Components

Repo convention, kept: one component per PascalCase file; the main component is the **default export**; sub-parts
and prop types are named exports (`export interface ButtonProps`). Client components start with `"use client"`.
Primitives are built only from `tokens.css` and `ui.css` classes; composites add no new colours, sizes, radii,
shadows or motion (§9, §11.10). Every interactive primitive has the §9 focus ring, a disabled state and, where it
waits on the network, a loading state. A disabled control that shows a reason uses `aria-disabled="true"`, keeps
focus and its classes, renders the reason as a visible `aria-hidden` line referenced by `aria-describedby`, and does
nothing when activated; a disabled control without a reason uses `disabled` (§12.7, §12.12).

### 5.1 Primitives (§9 rows; `frontend/components/ui/` unless the path says otherwise)

| Row | File · component | Props (type = default) | Owner |
|---|---|---|---|
| 1 | `Button.tsx` · `Button` | `variant?: "filled" \| "outline" \| "text" \| "danger" \| "deep"` = `"outline"`; `size?: 48 \| 40 \| 56` = `48` (40 renders `.btn-dense`, fine pointer only; 56 renders `.btn-lg`); `href?: string` (renders `next/link`); `icon?: LucideIcon`; `iconEnd?: LucideIcon`; `count?: number` (row 9 badge after the label); `loading?: boolean` (spinner 16 after `SPINNER_DELAY_MS`, label stays, `aria-busy`); `disabled?: boolean`; `reason?: string`; `fullWidth?: boolean`; `type?: "button" \| "submit"` = `"button"`; `onClick?`; `children`. Also exports `useSpinner(loading: boolean): boolean` | 00 |
| 2 | `IconButton.tsx` · `IconButton` | `kind: "close" \| "zoom-in" \| "zoom-out" \| "search" \| "more" \| "menu"` (x, plus, minus, search, ellipsis, menu: the only icon-only actions, §6.4); `label: string` (`aria-label` and tooltip); `size?: 48 \| 40` = `48`; `onClick?`; `disabled?`; `pressed?: boolean` | 00 |
| 3 | `Field.tsx` · `Field` + `Input`, `Textarea`, `Select` | `Field`: `label: string`; `help?: string`; `error?: string`; `id?: string`; `children` (the control). Controls take native attributes plus `invalid?: boolean`; text 16 px; `Textarea` min 96 | 00 |
| 4 | `Checkbox.tsx` · `Checkbox`; `Radio.tsx` · `RadioGroup`; `Switch.tsx` · `Switch` | `Checkbox`/`Switch`: `checked: boolean`; `onChange(checked: boolean)`; `label: string`; `help?`; `disabled?`; `reason?`; `Switch` also `stateWords?: [on: string, off: string]`. `RadioGroup<T>`: `label: string`; `options: { value: T; label: string; help?: string; disabled?: boolean; reason?: string }[]`; `value: T \| null`; `onChange(v: T)` | 00 |
| 5 | `SegmentedControl.tsx` · `SegmentedControl` | `<T extends string>`: `label: string` (radiogroup name); `options: { value: T; label: string; icon?: LucideIcon; disabled?: boolean }[]`; `value: T`; `onChange(v: T)`. `role="radiogroup"`, buttons `role="radio"` + `aria-checked` | 00 |
| 6 | `Tabs.tsx` · `Tabs` + `TabPanel` (existing API kept) | `tabs: TabDef[]`; `active: string`; `onChange(id)`; `label: string`; `idPrefix: string` | 00 (restyle) |
| 7 | `Chip.tsx` · `Chip` + `ChipGroup` | `Chip`: `selected?: boolean` (`aria-pressed`); `onClick?`; `icon?`; `count?: number`; `disabled?: boolean`; `children`. `ChipGroup<T>`: `label`; `multiple?: boolean` = `false`; `options: { value: T; label: string; count?: number; disabled?: boolean }[]`; `value: T[]`; `onChange(v: T[])` | 00 |
| 8 | `Tag.tsx` · `Tag` | `variant?: "neutral" \| "contoh" \| "pending" \| "success" \| "info" \| "danger"` = `"neutral"`; `icon?`; `children` | 00 |
| 9 | `CountBadge.tsx` · `CountBadge` | `n: number`; `label: string` (screen-reader words, "2 usulan") | 00 |
| 10 | `StatusPill.tsx` · `StatusPill` | `status: "danger" \| "pending" \| "success" \| "info"`; `children` (the word); icon by status (`circle-alert`, `clock`, `check`, `info`); 07 adds `icon?` | 00 |
| 11 | `NoticeRow.tsx` · `NoticeRow` | `tone: "pending" \| "info"`; `children` (the G8 sentence); `action?: { label: string; onClick?: () => void; href?: string }`; `onDismiss?: () => void` | 00 |
| 12 | `Feedback.tsx` · `FeedbackProvider`, `useFeedback` (existing API kept) | `toast({ message, tone?: "default" \| "success" \| "error", action?: { label, onAction }, duration? })`: default 6000 ms, 8000 ms with an action, `error` stays until closed; pauses on hover and focus; `confirm(input): Promise<boolean>` renders row 34 (04 adds `cancelLabel?` to its input) | 00 (rewrite) |
| 13 | `Dialog.tsx` · `Dialog` | `open: boolean`; `onClose(): void`; `title: string`; `width?: 560 \| 440` = `560` (04 adds `640`, for the merge dialog only); `footer?: ReactNode` (sticky, filled action right); `isDirty?: () => boolean` (dirty guard, spec-editor §6.3); `children`. Native `<dialog>` + `showModal()`; below 760 a full-height sheet; registered in `lib/layers.ts`. Exports `LAYERS_EVENT`. Replaces `components/Modal.tsx` for new code (§11.1 deletion rule) | 00 |
| 14 | `BottomSheet.tsx` · `BottomSheet` (rewrite) | `detent: "peek" \| "half" \| "full"`; `onDetentChange(d)`; `label: string`; `modal?: boolean` = `false` (scrim only when modal); `onClose?(): void` (modal sheets); `footer?: ReactNode`; `testId?: string`; `children`; `type Detent` is exported. Detents 200 px, 50 %, 92 % (§9 row 14); writes `--sheet-top`. Today's props `expanded`, `onExpandedChange`, `expandLabel`, `collapseLabel` keep working for the two existing callers until phases 03 and 05 move them; phase 10 removes them | 00 |
| 15 | `Menu.tsx` · `Menu` + `MenuItem`, `MenuSeparator`, `MenuLabel` (existing API kept; 03 adds `footer?: ReactNode`, controls that are not menu items, drawn outside `role="menu"`); `Popover.tsx` · `Popover` | `Popover`: `open`; `onClose()`; `anchorRef: RefObject<HTMLElement>`; `title?: string`; `width?: number` = `400`; `children`. Menus open as their own sheet below 760. Exits use `components/ui/useExit.ts` `useExit(open: boolean, ms: number): { mounted; leaving }` (00) | 00 |
| 16 | `Card.tsx` · `Card` | `interactive?: boolean` = `false`; `as?: "div" \| "section" \| "article" \| "li"` = `"div"`; `children` | 00 |
| 17 | `PersonRow.tsx` · `PersonRow` | `person: Pick<Person, "id" \| "name" \| "gender" \| "title_prefix" \| "title_suffix">`; `meta?: string`; `selected?: boolean`; `onSelect?(id: number)`; `href?: string`; `trailing?: ReactNode`; `reason?: string` (disabled with a reason) | 00 |
| 18 | `Avatar.tsx` · `Avatar` | `person: Pick<Person, "name" \| "gender">`; `photoUrl?: string \| null`; `size?: 64 \| 40 \| 32` = `64` | 00 |
| 19 | `GenderGlyph.tsx` · `GenderGlyph` | `gender: string`; `size?: 24 \| 16` = `24`; `title?: string` | 00 |
| 20 | `components/tree-view/TreeCard.tsx` · `TreeCard` | renderer-internal (§5.3) | 02 |
| 21 | `components/tree-view/LineChip.tsx` · `LineChip`; `components/tree-view/FoldPill.tsx` · `FoldPill` | renderer-internal | 02 |
| 22 | `components/workspace/ContextBar.tsx` · `ContextBar` | `personName: string`; `showLabel: boolean` (false from 1024 to 1279, §12.10); `onAdd(kind: RelativeKind)`; `disabled?: Partial<Record<RelativeKind, string>>` (kind → reason); `locked?: Partial<Record<RelativeKind, string>>` (plan limit: the button works and opens the upgrade sheet) | 03 |
| 23 | `components/workspace/SheetAddFooter.tsx` · `SheetAddFooter` | `personName: string`; `detent: "peek" \| "half" \| "full"`; `onAdd(kind: RelativeKind)`; `disabled?`, `locked?` as row 22; `onExpand(): void`; `aside?: ReactNode` | 03 |
| 24 | `components/tree-view/ZoomBar.tsx` · `ZoomBar` | `camera: RefObject<TreeCameraHandle>`; `k: number`; `showReadout: boolean` (false below 760 and, in the workspace, from 1024 to 1279, §9 row 24, §12.10, §12.12); `toMe?: () => void` (renders "Ke Anda" beside the bar: a text button from 760, an icon-only 48 × 48 button, `locate-fixed`, `aria-label` "Ke Anda", below, §12.17) | 02 |
| 25 | `components/tree-view/GenerationRail.tsx` · `GenerationRail` | renderer-internal | 02 |
| 26 | `components/tree-view/Legend.tsx` · `Legend` | `audience: "member" \| "redacted"`; `leluhur?: boolean`; `presentation: "popover" \| "sheet"`. Renders the "Keterangan" button and its popover or sheet; rows filtered by audience and `GATES` (§8.9); `redacted` (public and Pembaca) omits `divorce`, `adopted`, `raised`, `placeholder` and `pending` ("Usulan, menunggu persetujuan", §12.17); `widowed` carries the "hingga 2015" chip (§12.18) | 02 |
| 27 | `SearchField.tsx` · `SearchField` | `placeholder: string` ("Cari nama…", or "Ketik nama kerabat…" in the share phone sheet, §11.16); `kbd?: boolean` (shows `⌘K`/`Ctrl K`); `onOpen(): void`. Results render as row 17; `components/tree-view/CommandPalette.tsx` becomes people search only; its props: `open`, `onClose`, `people`, `relationships`, `onPickPerson`, `title?`, `placeholder?`, `meId?`, `recent?`, `emptyText?: (q: string) => string` (palette actions: only 09 Part D, if the owner asks for it, §11.2) | 03 |
| 28 | `states/Skeleton.tsx` · `Skeleton` | `width?: number \| string`; `height?: number \| string`; `radius?: "sm" \| "md" \| "lg"` = `"sm"`; the `@keyframes skel` pulse only. Also `SkeletonScreen({ children })`: nothing for 300 ms, then the bars, "Memuat…" for screen readers | 00 |
| 29 | `states/EmptyState.tsx` · `EmptyState` | `title: string`; `body: string`; `action?: ReactNode`; `align?: "center" \| "start"` = `"center"` (`center` = page or tab state with the fragment, `start` = a section state, §12.7) | 00 |
| 29 | `states/ErrorState.tsx` · `ErrorState`; `states/StateScreen.tsx` · `StateScreen` | `ErrorState`: `level: "page" \| "section"`; `error: unknown` (text from `humanizeError`); `onRetry?(): void`; `back?: { label: string; href: string }`; `title?: string`. `StateScreen`: `title` (the page `h1`, 32/38 from 760, 28/34 below, §12.16); `body`; `actions?: ReactNode`; `motif?: boolean` = `true`; 07 adds `icon?`, `tone?` | 00 |
| 30 | `components/brand/Mark.tsx` · `Mark`; `components/brand/Wordmark.tsx` · `Wordmark`; `components/brand/GarisKeluarga.tsx` · `GarisKeluarga` | `Mark`: `size?: 16 \| 24 \| 28 \| 32` = `28` (small cut under 24); `tone?: "ink" \| "deep"` = `"ink"`; `title?`. `Wordmark`: `tone?: "ink" \| "deep"`; `href?: string`; mark alone under 360 px with `aria-label="Jejak Silsilah"`. `GarisKeluarga`: `on: "light" \| "deep"`; `size: "cover-phone" \| "cover-desktop" \| "empty"` (160 × 108, 360 × 240, 240 × 160) | 00 |
| 31 | `components/share/ShareCover.tsx` · `ShareCover` (rewrite, server component) | spec-share §1.3 logic, §9.1 look | 05 |
| 32 | `components/billing/PlanMeter.tsx` · `PlanMeter` (rewrite) | `used: number`; `max: number \| null`; `kind: "people" \| "generations"`; `compact?: boolean` (top-bar chip) | 03 |
| 33 | `RadioCard.tsx` · `RadioCardGroup` | `<T>`: `label`; `name`; `options: { value: T; title: string; text?: string \| null; meta?: string }[]`; `value: T \| null`; `onChange(v: T)`; 04 adds `icon?`, `disabled?`, `reason?` to the options | 00 |
| 34 | `ConfirmDialog.tsx` · `ConfirmDialog` | `open`; `title`; `body: ReactNode`; `confirmLabel`; `disabled?: boolean`; `danger?: boolean` (outline danger, never a red fill); `onConfirm()`; `onCancel()` | 00 |
| 35 | `Lightbox.tsx` · `Lightbox` | `images: { src: string; alt: string; caption?: string }[]`; `index: number`; `onIndexChange(i)`; `onClose()`; 07 adds `actions?` | 05 |

Other shared components:

| File · component | Props / purpose | Owner |
|---|---|---|
| `components/ui/PageHeader.tsx` · `PageHeader` | `overline?: string` (`--t-label`, sentence case); `title: string` (the page `h1`); `subtitle?: string`; `actions?: ReactNode` | 00 |
| `components/ui/DateText.tsx` · `DateText` | `date: string \| null`; `precision?: DatePrecision`; `long?: boolean`; renders `<time dateTime>` via `lib/format.ts` | 00 |
| `components/ui/PersonPicker.tsx` · `PersonPicker` | the WAI-ARIA combobox of spec-editor §6.1 over `lib/person-search.ts`: `people`; `relationships`; `anchorId?`; `label`; `value: number \| null`; `onChange(id: number \| null)`; `exclude?: Map<number, string>` (id → reason); optional `recent`, `youId`, `inline`, `placeholder`, `hideLabel`, `autoFocus`, `index`, `couples`, `onCouple`, `emptyText?: (q: string) => ReactNode`, `minText?: string`; also exports `PersonOption`, `Couple`, `usePersonIndex`. The only person combobox (spec-pages' `PersonCombobox` is this component) | 04 |
| `components/ui/DateInput.tsx` · `DateInput` | spec-editor §6.2: `label`; `value: { date: string \| null; precision: DatePrecision }`; `onChange(v)`; `hintYear?: number`; `error?: string`; `id?`; `onValidity?`; `allowUnknown?` | 04 |
| `components/ui/GenderChoice.tsx` · `GenderChoice` | §3.6, §11.10: `value: "male" \| "female" \| ""`; `onChange(v)`; two shape buttons "Laki-laki" (square), "Perempuan" (circle) + text option "Belum tahu"; `label?`, `hideLabel?`, `autoFocus?`. Replaces `components/person-form/GenderSwitch.tsx` | 04 |
| `components/chrome/SiteHeader.tsx` · `SiteHeader` | `variant: "focused" \| "public" \| "app"`; `focused` by 05 (join, login, pay, checkout), `public` by 06 (server component, Popover-API menu, `AuthState` island, §11.24), `app` by 07 (breadcrumb, account menu); 64 px from 1024, 56 below (§11.8). `focused` takes `close?: { href }` and `app` `back?: { label, href }` (07). The `public` variant is `components/chrome/PublicHeader.tsx` (06; props `locale`, `langHref?`, `onLanding?`, `current?: "blog"`): landing, blog, legal and 404 code imports it directly, so the focused header's dictionaries stay out of their bundle. Phase 07 turns `components/TopBar.tsx` into a thin wrapper of `SiteHeader variant="app"` for the pages it does not rebuild (reunions until 09) | 05, 06, 07 |
| `components/chrome/ThemeChoice.tsx` · `ThemeChoice` | the "Tema" row: `SegmentedControl` "Ikuti perangkat · Terang · Gelap" over `lib/theme.ts`; replaces `components/ThemeToggle.tsx` for new code | 03 |
| `components/chrome/LanguageChoice.tsx` · `LanguageChoice` | `variant: "segmented" \| "button"` ("Indonesia \| English" or the 48 px "EN"/"ID" button, spec-share §1.10); writes through `lib/locale.ts`. In the share top bar below 760 it sits in the `⋯` menu (§12.17); Gabung and Masuk keep the "EN" button on phones (§12.18). Replaces `components/LangToggle.tsx` for new code | 03 |
| `components/billing/PlanCompare.tsx` · `PlanCompare` | `catalog: PublicCatalog`; `locale: Locale`; `context: "landing" \| "billing"`; `current?: { plan: string; isOwner: boolean }`; server-renderable. 07 writes the `billing` table and adds `cycle?`, `size?`, `onSize?`, `warisanLeft?`, `actions?` | 06 |
| `components/chrome/ThemeSync.tsx` · `ThemeSync` | rendered by `Providers`: sets `data-theme` again after a client navigation and when the device switches. `Providers` and `I18nProvider` take `initialLocale: Locale` (required) | 00 |
| `components/chrome/useMe.tsx` · `MeProvider`, `useMe` | `useMe(): { me: User \| null; loading: boolean; refresh(): Promise<void> }` | 07 |
| `components/ui/Breadcrumbs.tsx`, `components/ui/states/TreeState.tsx` | `07-app-pages.md` Task 8 ff. | 07 |
| `components/billing/UpgradeSheet.tsx` (restyle) | opened by `PLAN_LIMIT_EVENT`; buttons "Nanti saja" · "Patungan keluarga" · "Lihat paket" | 03 |

### 5.2 Workspace and editor files

| File · component | Owner | Contract |
|---|---|---|
| `components/workspace/Workspace.tsx` · `Workspace` | 03 | the workspace, rendered by `app/trees/[treeId]/page.tsx` (`app/(app)/trees/[treeId]/page.tsx` from 06). Provides `openComposer(anchorId: number \| null, kind?: RelativeKind): void`: phase 03 opens today's `AddRelativeForm`; phase 04 opens `RelativeComposer`. Every add entry (top-bar "Tambah orang", context bar, sheet footer, empty-group "Tambah") calls it; with `anchorId === null` it first asks "Tambah keluarga untuk siapa?" (§9.2): `CommandPalette` in pick mode in 03, `PersonPicker` from 04. 04 adds the optional third argument `context` and `openView(state: PanelViewState)`, `closeView()`, `saveChanges(changes, { summary, note?, pending?, after? })`. Exports `type WorkspaceState` |
| `components/workspace/{WorkspaceDialogs, SaveStatus, ViewSwitch, KeyboardHelp, PersonView, AddButton, CanvasControls, WorkspaceStates}.tsx` | 03 | internal to the workspace (`AddButton.tsx` also exports `ADD_KINDS`) |
| `components/workspace/views/ViewHeader.tsx`, `components/workspace/ArchivedDialog.tsx`, `components/proposals/op-rows.tsx` | 04 | shared head of the panel views; the archive list; one row per proposed change |
| `components/workspace/CoParentQuestion.tsx` | 08 | "Saran hubungan" in the panel |
| `components/workspace/WorkspaceTopBar.tsx` · `WorkspaceTopBar` | 03 | §9.2; 07 adds `page?: "tree" \| "usulan"` |
| `components/workspace/AccountMenu.tsx` · `AccountMenu` | 03 | a `Popover` titled "Akun" (not a `Menu`); rows: "Pohon saya", "Backoffice" (staff only), "Tema" (`ThemeChoice`), language (`LanguageChoice`), sign out |
| `components/workspace/PersonPanel.tsx` · `PersonPanel` | 03 | docked 400 px panel (tablet: drawer). `export type PanelView = "person" \| "composer" \| "edit" \| "marriage" \| "link" \| "review"` (spec-editor §2.5); 03 builds `person`; 04 builds the others in `components/workspace/views/{EditView, MarriageView, LinkView, ReviewView}.tsx`; `composer` renders `RelativeComposer` |
| `components/workspace/PersonSheet.tsx` · `PersonSheet` | 03 | the phone sheet: `BottomSheet` + `SheetAddFooter` + the same views |
| `components/workspace/InboxPopover.tsx` · `InboxPopover` | 03 | the Kotak masuk popover (phone: sheet); last row "Lihat semua usulan" → `/trees/{id}/usulan` |
| `components/person-detail/PersonDetailPanel.tsx` | exists | the workspace stops using it in 03; the person page imports its `genderLabel` and `lifeLine` until phase 07 rebuilds that page on `lib/format.ts` and the `gender.*` keys (§11.1 deletion rule) |
| `components/relative-composer/{RelativeComposer, KindSwitch, CoParentField, NamesField, BirthOrderField, NameOrPerson, FamilyPreview, ComposerFooter}.tsx` | 04 | spec-editor §5, §12.8 (the preview sentence lives in `ComposerFooter`). `components/relationship-form/AddRelativeForm.tsx` is deleted by 04 |
| `components/onboarding/GuidedStart.tsx` (rewrite) | 04 | spec-editor §9.1, opened by `?mulai=` |

### 5.3 Tree view (phase 02)

| File | Export | Contract |
|---|---|---|
| `components/tree-view/TreeView.tsx` | default `TreeView`; types `TreeViewProps`, `TreeViewMode`, `TreeCameraHandle` | client container: layout, folding, camera, gestures, Baca/Ikhtisar, relayout motion |
| `components/tree-view/TreeScene.tsx` | default `TreeScene`; type `TreeSceneProps` | pure and server-safe (no hooks, no browser APIs): cards, lines, chips, fold pills and an optional static rail for one computed layout (with folds: `splitStandIns`' layout, which holds no stand-in). Used inside `TreeView`, by the landing hero (06) and by print (07) |
| `components/tree-view/camera.ts` | `class TreeCamera`; types `Cam`, `Box`, `Level`, `CameraHost`; constants `K_MIN`, `K_MAX`, `K_BACA`, `K_TO_IKHTISAR`, `K_TO_BACA`, `ZOOM_STEP`, `START_Y`, `START_SHIFT`, `MARGIN`, `TRAVEL_JUMP`, `DRAG_PX`, `FLING_MIN`, `FLING_STOP`; `clampK`, `levelFor(k, prev)`, `zoomAbout`, `centreCam`, `openingCam`, `fitCam`, `minimalPan`, `lerpCam`, `camTransform`, `isFar` | spec-editor §3 minus its void parts, §8.6. `openingCam` (§12.17): the centred frame, moved into the empty side when the tree is cut on the other, then the smallest pan of at most 40 px that leaves every card, chip and pill whole |
| `components/tree-view/{TreeCard, TreeLines, LineChip, FoldPill, GenerationRail, OverviewLayer, Legend, ZoomBar}.tsx` | default each | rows 20, 21, 24-26 |
| `components/tree-view/CommandPalette.tsx`, `TreeSwitcher.tsx` | exist | restyled by 03 |

```ts
export type TreeViewMode = "lineage" | "all" | "ancestors" | "descendants";
export interface TreeCameraHandle {
  centerOn(personId: number, opts?: { animate?: boolean }): void; // 400 ms (§7.4); k to 1 when k < 0.9
  fitAll(): void;                                                 // "Lihat semua" (§8.6, the 0.2 floor and its toast)
  zoomBy(step: 1 | -1): void;                                     // zoom buttons, 240 ms
  toggleFold(personId: number): void;                             // folds or opens that person's families (03: "Ciutkan anak", F)
  isFolded(personId: number): boolean;
  readonly k: number;
}
export interface TreeViewProps {
  people: Person[];
  relationships: Relationship[];
  coparents?: Coparent[];                 // redacted payloads (§11.13)
  variant: "app" | "share";
  privateMarks: boolean;                  // divorce, adoption and asuh marks: Pemilik and Kontributor only
  view: TreeViewMode;
  lineRootId?: number | null;             // line root (lineage) or start person (ancestors, descendants)
  mainRootId?: number | null;             // Tree.main_root
  centredId?: number | null;              // view root: locate-fixed and the Jalur origin (§11.5)
  selectedId?: number | null;
  onSelect?: (id: number | null) => void; // a reference-card tap selects that person and centres the real card (§12.12)
  onOpen?: (id: number) => void;          // Shift+Enter, mouse double-click: full profile (a touch double-tap zooms in, §8.6)
  youId?: number | null;                  // share "Anda" tab
  relationWords?: Map<number, string>;    // share: relation words for redacted living cards ("Sepupu Anda")
  ghosts?: Ghosts;                        // lib/proposals.ts buildGhosts()
  showArchived?: boolean;
  insets?: { top: number; right: number; bottom: number; left: number }; // safe viewport, CSS px
  storageKey?: string;                    // "silsilah_line_{treeId}"; folds at `${storageKey}:folds`
  cameraRef?: React.Ref<TreeCameraHandle>;
  onCamera?: (k: number, level: "baca" | "ikhtisar") => void; // gesture end only, never per frame
  onLayout?: (layout: TreeLayout) => void; // panel data: extraParents, hidden families
  preset?: "full" | "compact";            // forces the preset; default by width
  openK?: number;                         // the opening frame's k; QA only, default 1
  label: string;                          // aria-label, "Pohon keluarga {tree}"
}
export interface TreeSceneProps {
  layout: TreeLayout;                     // with folds: splitStandIns()' layout, no stand-in in it
  people: Map<number, Person>;
  relationships: Relationship[];          // divorce years, pending links
  folds?: { families: FoldFamily[]; stems: Map<string, FoldStem> };
  preset: "full" | "compact";
  locale: Locale;
  privateMarks: boolean;
  level?: "baca" | "ikhtisar";            // default "baca"
  selectedId?: number | null;
  centredId?: number | null;
  youId?: number | null;
  pathIds?: number[] | null;              // lib/tree-lines.ts jalurIds()
  ghosts?: Ghosts;
  relationWords?: Map<number, string>;
  rail?: boolean;                         // static rail (print)
  paper?: boolean;                        // print: .poster-sheet colours
  years?: boolean;                        // print (07): years lines on or off, default on
  photos?: Map<number, string>;           // print (07): a 24 x 24 photo in place of the gender glyph
  approvedIds?: number[];                 // "Disetujui" chips after an approval
  tabStopId?: number | null;              // the canvas's one Tab stop (its fold pills are Tab stops too)
  cull?: { x: number; y: number; w: number; h: number } | null; // world px; null or absent draws everything
  worldRef?: React.Ref<HTMLDivElement>;
  measure?: Measure;                      // default tableMeasure; TreeView passes canvasMeasure() in the browser
}
```

DOM attributes the renderer emits (§9.7 relies on them): the world element `.tree-world` with `data-tree-world`,
`data-zoom-level="baca|ikhtisar"` and `data-preset="full|compact"`; every card `<button class="node …" data-node="{personId}">`; a reference
card `<button class="node …" data-ref="{personId}">` (no `data-node`); a pending ghost `data-ghost="{requestId}"`;
a fold pill `data-fold="{familyKey}"` (`FoldFamily.key`: the drawn parents' ids, lower first, joined by ":", e.g.
`3:5`, or one id; one person can head two folded families); the selected real card `aria-pressed="true"` (a reference
card never shows or announces the selected state, §12.12); every line inside `<svg class="tree-svg">` with a `line-*` class. QA builds
only (`NEXT_PUBLIC_QA === "1"`): `window.__silsilahQa = { treeCommits: number }`, incremented on every
`TreeView` commit.

### 5.4 Share, landing and pages files

| Files | Owner |
|---|---|
| `components/share/{ShareShell, ShareHeader, ShareCover, CoverActions, ShareTreeData, ShareView, ShareList, TreeFrameSkeleton, DeadLink, SearchSheet, JoinSheet, FixSheet, PublicProfile, KinshipCard, ShareButton, ShareLinksPanel, ShareState, PickerSheet, PrivacySheet, FoundersLine, SupportView}.tsx` (spec-share §1.2, §6). `ShareState` takes `support?: { backHref: string; full?: boolean; expiresAt?: string \| null }` and gives its children `viewRoot`, `line`, `show(id)`, `onTreeLayout(layout)` among others (05 Task 12); 09 edits `SupportView` and adds no prop | 05 |
| `app/join/CodeForm.tsx`, `app/join/[token]/JoinFlow.tsx`, `app/login/{LoginForm, PasswordField}.tsx`, `app/login/next.ts` (`safeNext`, `pendingPath`), `app/login/lupa/page.tsx`, `app/login/atur-ulang/page.tsx`, `app/pay/[token]/PayView.tsx` | 05 |
| `components/landing/*` per spec-landing §10 (`HeroTree`, `HeroTreeIsland`, `StructureVignettes`, `HowSteps`, `FamilySection`, `PrivacySection`, `KinshipSection`, `HeritageSection`, `PricingSection`, `MenuSheet`, `Dock`, `AuthState`) plus `{parts, MiniTree, FaqSection, FinalBand, Footer, LegalPage}.tsx`; islands: `HeroTreeIsland`, `AuthState`, `Dock`; attributes `data-authed` and `data-hero="wait\|play"` on `<html>`, `data-dock-hide`. `KinDemo.tsx`, `Pricing.tsx`, `LangSwitch.tsx` and `AuthLinks.tsx` are deleted | 06 |
| `components/trees/{TreeCard, NeedsYou, WeekInFamily}.tsx`, `components/person-page/{PersonHero, FactsList, OverviewTab, RelativesTab, CompareCard, MemoriesTab, HistoryFeed}.tsx`, `components/billing/{UsageCard, PatunganList, PaymentHistory, PayForm}.tsx`, `components/print/PosterStudio.tsx` (spec-pages §1) | 07 |
| `components/person-page/FamilyTab.tsx` (needs K15); `RelativesTab.tsx` (07) is deleted | 08 |
| `components/staff/SupportBar.tsx` (rendered by `SupportView`) | 09 |

---

## 6. API and data

### 6.1 Backend modules (later phases import these, never re-implement them)

| Module | Owner | Names |
|---|---|---|
| `backend/people/rules.py` | 01 (K1, K7-K12) | `RuleError(code, message, **params)`, `Refused(payload)` (an `APIException`, 400, whose body is the payload unchanged: a serializer or view that meets a `RuleError` raises `Refused(error_payload(exc))`), `first_error(exc)`, `error_payload(exc) -> {"detail", "code", "params"}`, `check_relationship(rel)`, `check_same_link(rel, attrs)` (K11), `check_person_dates(attrs, instance=None) -> attrs` (K12), `check_restore(person)` (K10), `pair_q(a, b, type)` (K8), `parent_bucket(is_biological, nonbio_kind="")` and `LIMITS = {"bio": 2, "adopted": 2, "raised": 4}` (K7) |
| `backend/people/privacy.py` | 01 (K5) | `FULL`, `VIEWER`, `PUBLIC`; `audience_for(tree, user)`; `self_person_id(tree, user)`; `redact_edges(edges, people, audience, self_id=None)` (spec-kinship §4.2 with the **Public** column for Viewers too, §11.13); `primary(edges, people) -> {child: [parent ids]}` (stays here; `people/kinship/graph.py` imports it); `marriage_ranks(edges, people) -> dict[int, dict[int, int]]`; `sibling_ranks(edges, people) -> dict[int, int]`; `omitted_marriages(edges, people, audience, self_id=None) -> list[dict]` (ranks on the **unredacted** edges); `person_facts(persons)`; `ranked_view(edges, people, audience, self_id=None, keep_ids=None) -> (relationships, coparents, sibling_ranks)` (what every view calls) |
| `backend/people/views.py` | 01 (K5, K6) | `tree_links(tree)`, `with_sibling_ranks(rows, ranks)` (also used by `backoffice/views.py`), `TreeGraphView` |
| `backend/people/kinship/{__init__, dates}.py` | 01 (K7) | `bounds(d, precision)`, `certainly_before(a, b)` |
| `backend/people/kinship/{graph, family}.py` | 08 (K15) | `TreeGraph.load(tree, audience, self_person_id=None)`, `TreeGraph.from_rows(people, links, audience, self_person_id)`, `family(g, person_id) -> dict` |
| `backend/people/kinship/relate.py`, `backend/people/kinship/cases.json` | 08 (K16) | `relate(g, me_id, other_id) -> dict`; `cases.json` generated by `python manage.py export_kin_cases`, checked by `export_kin_cases --check` |
| `backend/people/gedcom.py` · `backend/people/relationship_utils.py` | 08 | `count_people(text)` · `legacy_relationship(kin, name, other_name)` |
| `backend/people/structures.py`, `people/tests/` package, `people/tests/factory.py` | 01 (K0) | spec-kinship §6.1: `Plan`, `PLANS`, `uji1()` … `uji9()`, `generation_count(plan)`; `persist(plan, tree, *, bulk=False)`, `build(plan, owner=None, plan_code=None, *, bulk=False)`, `member(tree, username, role)`, `link(tree, a, b, type_)` |
| `backend/people/demo_families.py` | 00 | `big_family(…)`: the generated trees of §9.4. 09 adds `blog/demo.py` and `reunions/demo.py` |
| `backend/people/management/commands/seed_structures.py` | 01 (K0) | refuses unless `settings.DEBUG`; creates Uji 1-9 with `demo` (§9.4) as Owner of each; tree names start "Uji {n}" (Uji 9 is the 600-person tree) |
| `backend/people/management/commands/audit_relationships.py` | 01 (K7) | read-only report |
| `backend/accounts/display.py` | 05 | `display_name(user)` (members), `public_name(user)` (visitors without an account: first and last name, else `""`, never from an e-mail). 07 adds `claimed_people`, `user_ref(user, person=None)`, `UserRefField` |
| `backend/accounts/throttle.py` · `backend/people/share_summary.py` · `backend/trees/joining.py` (edit) | 05 | `client_ip`, `allow_reset` · `family_summary`, `person_hints` · `request_from_share`, `role_in_effect`, `JoinClosed`, `TooManyRequests` |
| `backend/trees/permissions.py`, `backend/proposals/services.py` (edit) | 04 | `CanRevertProposal` · `SELF_REVERT_WINDOW`, `can_self_revert`, `IDEMPOTENCY_WINDOW`, `replayed_request`, `request_refs` |
| `backend/accounts/usernames.py` | 05 | `username_from(email)` (moved `_username_from`) |
| `backend/accounts/emails.py` | 05 | password-reset emails (spec-share §4.4) |
| `backend/silsilah/emails.py` | 05 | `send_email(to: list[str], subject: str, paragraphs: list[str], button: tuple[str, str] \| None = None) -> bool`: the one §11.22 template (text plus HTML with the wordmark image `{SITE_URL}/email/wordmark.png`, 16 px system sans, one `#175A3E` button, digits in `Georgia, serif`); logs and returns `False` on failure, never raises. `proposals/notify.py` moves onto it in 07, with a new e-mail `join_requested` |
| `backend/billing/management/commands/export_catalog.py` | 06 | writes `frontend/lib/catalog.json` (spec-landing F4) |

### 6.2 Endpoints from the K commits

Error contract (K1): every refused structural write answers **400** with `{"detail": str, "code": str, "params":
{...}}`; through `POST /api/trees/{id}/change-requests/` also `"op": int` and `detail` prefixed "Change {op+1}: "
(clients strip it with `stripChangePrefix`). `detail` is the Indonesian text of §6.4. Plan limits keep their 402 body.

| Commit (phase) | Method · path | Change |
|---|---|---|
| K1, K8-K12 (01) | `POST /api/trees/{id}/change-requests/`, `POST /api/trees/{id}/relationships/`, `PATCH /api/trees/{id}/relationships/{rid}/` | rule codes of §6.4 |
| K2 (01) | `POST /api/trees/{id}/change-requests/` | `create_relationship` and `update_relationship` op payloads carry every `Relationship.DATA_FIELDS` name; create, update, revert, merge and unmerge keep them |
| K5 (01) | `GET /api/trees/{id}/relationships/` | items redacted by audience (`_redacted: true` when changed); retrieving an edge the audience may not see → 404 |
| K5 (01) | `GET /api/share/{token}/` | `redact_edges(PUBLIC)` over the whole tree, then the branch filter; adds ranks (below) |
| K5 (01) | `GET /api/staff/trees/{id}/support/view/` | `redact_edges(FULL if superuser else VIEWER)`; adds ranks |
| K6 (01) | `GET /api/trees/{id}/graph/` | new, see below |
| K13 (01) | `POST /api/trees/{id}/change-requests/` | a marriage with exactly one known gender fills the other visibly: in the new person's `create_person` op, or by an `update_person` op appended at the **end** of the bundle, so `op` in an error keeps counting the client's ops |
| K13 (01) | `POST /api/join/{code}/accept/`, `GET /api/trees/{id}/on-this-day/`, `/relatives/`, `/siblings/` | gender normalised on `new_person`; anniversaries only for ongoing, exactly dated, both-living marriages, editors only; archived people excluded |
| K3 (04) | relationship payloads | `start_date_precision`, `end_date_precision` (`"exact" \| "year" \| "about" \| "before" \| "after"`, default `"exact"`) |
| K4 (04) | relationship payloads | `nonbio_kind` (`"" \| "adopted" \| "raised"`); `nonbio_kind == ""` exactly when the edge is a spouse edge or biological |
| BE-5 (04) | `POST /api/trees/{id}/change-requests/{cr}/revert/` | the author may revert their own applied request for 15 minutes after it was applied; then 403. Ships with the CLAUDE.md "Review rights" line in the same commit (§11.27) |
| BE-6 (04) | `POST /api/trees/{id}/change-requests/` | optional `idempotency_key` (UUID); the same key from the same author on the same tree within 24 h returns the first request with 200 instead of a new one |
| K15 (08) | `GET /api/trees/{id}/people/{pid}/family/` | new; JSON exactly spec-kinship §3.3; 404 for an archived `pid`; audience-aware |
| K16 (08) | `GET /api/trees/{id}/people/{pid}/relationship-to/{other}/` | adds `kin` (spec-kinship §3.4); legacy keys kept |
| K19 (08) | `POST /api/trees/{id}/gedcom/?dry_run=1[&target=new]` | counts and warnings, nothing written; `target=new` checks the file against a new Gratis tree. Codes `file_too_large`, `not_gedcom` (§6.4) |

`/relatives/`, `/siblings/` and `relationship-to` are **not** redacted by audience until phase 08 (K15, K16): a Pembaca still
reads an ended marriage there. The workspace stops calling them in 03 and builds its panel from `/graph/`; 08 redacts them.

**`GET /api/trees/{id}/graph/`** (`people/views.py` `TreeGraphView`, URL name `tree-graph`, `permission_classes =
[AllowAny, IsTreeMember]`; not paginated; no query parameters). 200 body:

```json
{ "tree": 12, "audience": "full" | "viewer" | "public",
  "people": [ "PersonSerializer item + sibling_rank, non-archived, order_by id" ],
  "archived": [ "PersonSerializer items, order_by name; [] unless audience is full" ],
  "relationships": [ "RelationshipOut, both ends in people, order_by id, after redact_edges; spouse edges + marriage_rank" ],
  "coparents": [ { "person_a": 1, "person_b": 2, "marriage_rank": { "1": 1, "2": 1 } } ],
  "counts": { "people": 600, "relationships": 898, "archived": 3 } }
```

ETag: the body is rendered once with `JSONRenderer`; `ETag: W/"<first 20 hex of sha1(body)>"`; a matching
`If-None-Match` answers **304** with an empty body and the same `ETag`; both answers carry `Cache-Control: private,
no-cache` and `Vary: Authorization, Cookie`. Anonymous on a tree without `is_public_link_enabled` → 403. The client
(`api.getGraph`) keeps `Map<treeId, { etag, data }>` in memory, sends `If-None-Match`, and treats 304 as the cached
data; it never relies on the browser HTTP cache.

**Ranks (§11.13)**, computed on the unredacted edges and added to `/graph/`, `/api/share/{token}/` and the support
view for every audience: each spouse edge `marriage_rank: {person_id: n}` (1-based order of this marriage among that
person's marriages, rule M of §8.7); each person `sibling_rank: n | null` (1-based within the primary parent set;
null without parents); top-level `coparents` for every marriage that R2 omitted (no dates, no reason). The engine
takes them through `lib/ranks.ts` `layoutRanks()`.

### 6.3 Endpoints from other phases

| Phase | Method · path | Request → response (errors) |
|---|---|---|
| 03 | `ChangeRequest` items; people items | `author_name`; `claimed_by_name` (both: first name, else username; `claimed_by_name` is dropped for anonymous readers, like `claimed_by_username`) |
| 05 | `GET /api/share/{token}/summary/` | adds `shared_at`, `root_id`, `founders` (items `{id, name, title_prefix, title_suffix, gender, is_living, birth_date, birth_date_precision, death_date, death_date_precision, _private_redacted?}`), `more_founders`, `kinship_style`, `tree_id`, `allow_join`; `shared_by` is the sharer's first name; `shape` stays v1. 09 Part D, if built: `?p={id}` adds `person \| null` |
| 05 | `GET /api/share/{token}/` | adds `allow_join` |
| 05 | `POST /api/share/{token}/join-request/` (`IsAuthenticated`) | `{person?, new_person?: {name, gender, parents: [id, id?]}, message?}` → `{status: "pending", request, created_at}` or `{status: "member", tree, role}` (403 `join_closed`, 429 `too_many_requests`) |
| 05 | `PATCH /api/trees/{id}/share-links/{sid}/` (owner or the link's creator) | `{allow_join_requests: bool}` |
| 05 | `GET /api/join/{code}/` | adds `inviter_name`, `effective_role`, `approval_mode`, `family: {people, generations, since, shape, founders, more_founders}`, `my_request`; `for_person` adds `gender`, `hint`; removes `invited_by` |
| 05 | `GET /api/join/{code}/summary/` | `{tree_name, inviter_name, people, generations, since, shape, usable, problem, expires_at}`, plus (23 Dec, so step 1 renders on the server) `role`, `effective_role`, `approval_mode`, `needs_approval`; never founders; a known but unusable code answers 200 with `usable: false` and `problem` (404, 429; shares the wrong-guess counter) |
| 05 | `GET /api/join/{code}/people/` | results add `hint` ("anak {up to 2 parents}") and `gender` |
| 05 | `GET /api/trees/{id}/join-requests/` | items add `message`, `via_share_link_by` (display name of the link's creator, null for code requests), `user_name` |
| 05 | `POST /api/auth/login/` | `{identifier, password}` (still accepts `username`) → `{token, user}` (400 `invalid_credentials`, 403 `inactive`) |
| 05 | `POST /api/auth/register/` | `{name, email, password, username?}` → `{token, user}` (400 field codes `email_taken`, `invalid`, `password_too_short`, `password_too_common`, `password_entirely_numeric`, `required`). Field errors of the auth endpoints: `{"detail", "code": "invalid", "<field>": ["<code>", …]}` |
| 05 | `GET /api/auth/me/` | user adds `display_name` |
| 05 | `POST /api/auth/password-reset/` | `{email}` → always 204 |
| 05 | `GET /api/auth/password-reset/check/?uid=&token=` | 200 `{ok: true}` (400 `link_invalid`) |
| 05 | `POST /api/auth/password-reset/confirm/` | `{uid, token, password}` → `{token, user}`; deletes the user's older tokens (400 `link_invalid`, password codes) |
| 05 | `POST /api/auth/google/` | links a verified password account (409 `email_taken` otherwise); the answer keeps `created` |
| 07 | every member payload that names an account | a `UserRef` `{name, gender}` beside it: `invited_by_ref`, `user_ref`, `backup_owner_ref`, `changed_by_ref`, `author_ref`, `created_by_ref`, `reviewed_by_ref`, `reverted_by_ref`, `claimed_by_ref` (table in `07-app-pages.md` Task 2; never in the public payload) |
| 07 | memberships; join requests; `GET /api/auth/me/` | `person`, `person_name`; `person_hint`; `gender`, `google_linked` |
| 07 | `GET /api/trees/` | items add `last_activity_at`, `my_person_name` |
| 07 | `PATCH /api/trees/{id}/people/{pid}/media/{mid}/` | `{caption, event_date}` → MediaItem; Kontributor and up, in approval mode only while both are empty; an `image` is ignored |
| 07 | `DELETE` on a person's comment | a Pembaca may delete their own |
| 07 | `GET /api/trees/{id}/billing/`; `GET /api/billing/catalog/`; print orders | `open_patungan` (token or null); `contact_whatsapp`; `province`, `district`, `village`, `options` |
| 07 | `PATCH /api/auth/me/` | `{first_name, last_name}` → user |
| 07 | `GET /api/payments/{order_id}/` | adds `manual: {bank, account_number, holder, qris_url, whatsapp}` (empty strings when unset; env `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `QRIS_IMAGE_URL`, `PAYMENT_WHATSAPP`) |
| 07 | `POST /api/patungan/{token}/contribute/`, `GET /api/patungan/{token}/` | the request takes `anonymous: bool` (stored as `Payment.payer_anonymous`; anonymous contributors show as "Tanpa nama"); an amount below the minimum is accepted only when it equals the remainder; the GET adds `created_by_name` (first name only) |
| 07 | `GET /api/trees/{id}/places/` | `kind` codes instead of English labels (spec-pages §1.10) |
| 09 | `POST /api/staff/trees/{id}/support/end/` | → 204, logged |
| 09 | `GET /api/staff/trees/{id}/support/view/` | adds `reason`, `counts: {people, generations}` |

### 6.4 Error codes (`lib/errors.ts` `ERROR_KEYS`, every key created by phase 00 in both dictionaries unless the row says otherwise)

The Indonesian text below is final; for rule codes it equals the backend `detail`. English: translated literally
(spec-pages, "EN" convention) unless the source gives it.

| Code | HTTP | Key | Indonesian (params in braces) | Backend from |
|---|---|---|---|---|
| `self_link` | 400 | `error.self_link` | Pilih dua orang yang berbeda. | 01 K1 |
| `other_tree` | 400 | `error.other_tree` | Kedua orang harus berada di pohon yang sama. | 01 K1 |
| `cycle` | 400 | `error.cycle` | {a} tidak bisa menjadi orang tua {b}, karena {b} sudah tercatat sebagai leluhur {a}. | 01 K1 |
| `duplicate_link` | 400 | `error.duplicate_link` | Mereka sudah terhubung seperti ini. | 01 K8 |
| `direct_line_spouse` | 400 | `error.direct_line_spouse` | {a} dan {b} satu garis keturunan langsung, jadi tidak bisa dicatat menikah. | 01 K9 |
| `too_many_parents` (`kind` bio, adopted) | 400 | `error.too_many_parents` | {child} sudah punya dua orang tua {kind_word}. | 01 K10 |
| `too_many_parents` (`kind` raised) | 400 | `error.too_many_parents.raised` | {child} sudah punya empat orang tua asuh. | 01 K10 |
| `field_not_for_type` | 400 | `error.field_not_for_type` | {field_word} hanya berlaku untuk {type_word}. | 01 K11 |
| `immutable_link` | 400 | `error.immutable_link` | Hubungan ini tidak bisa dipindah. Hapus, lalu buat hubungan baru. | 01 K11 |
| `date_order` (`field` end_date) | 400 | `error.date_order.end_date` | Tanggal berakhir tidak boleh sebelum tanggal mulai. | 01 K12 |
| `date_order` (`field` death_date) | 400 | `error.date_order.death_date` | Tanggal wafat tidak boleh sebelum tanggal lahir. | 01 K12 |
| `living_with_death_date` | 400 | `error.living_with_death_date` | Orang yang masih hidup tidak bisa punya tanggal wafat. | 01 K12 |
| `placeholder_claim` | 400 | `error.placeholder_claim` | Profil "belum diketahui" tidak bisa diakui. Isi dulu siapa orangnya. | 08 K17 |
| `merge_keep_placeholder` | 400 | `error.merge_keep_placeholder` | Pertahankan orang yang sudah dikenal, lalu gabungkan "belum diketahui" ke dalamnya. | 08 K17 |
| `file_too_large` | 400 | `error.tooLarge` (`n` = 10) | Berkas terlalu besar (maks. {n} MB). | 08 K19 |
| `not_gedcom` | 400 | `error.not_gedcom` (key created by 08; EN: This isn't a GEDCOM file, or it holds no people.) | Berkas ini bukan GEDCOM, atau tidak berisi orang. | 08 K19 |
| `invalid_choice` | 400 | `error.unknown` | (generic, below) | 01 K1 |
| `plan_limit` | 402 | `error.plan_limit` | Batas paket {plan} tercapai. (opens `UpgradeSheet`; never inline in a form) | exists |
| `approval_required` | 403 | `error.approval_required` | Perubahan Anda perlu disetujui admin. Kirim sebagai usulan? | exists |
| `support_closed` | 403 | `error.support_closed` | Buka dulu untuk bantuan (dengan alasan). | exists |
| `stale` | 409 | `error.stale` | Data ini baru saja diubah orang lain. Muat ulang untuk melihat versi terbaru. | exists |
| `too_many_attempts` | 429 | `error.too_many_attempts` | Terlalu banyak kode yang salah. Coba lagi dalam satu jam, atau minta admin mengirim tautannya. | exists |
| `revoked` / `expired` / `used_up` | 410 | `error.code_revoked` / `error.code_expired` / `error.code_used_up` | Kode ini sudah dibatalkan admin pohon. Minta kode baru. / Kode ini sudah kedaluwarsa. Minta kode baru ke admin. / Kode ini sudah habis dipakai. Minta kode baru ke admin. | exists |
| `join_closed` | 403 | `error.join_closed` (spec-share's `sjoin.closed` is this key) | Tautan ini tidak menerima permintaan bergabung. Minta kode undangan di grup keluarga. | 05 |
| `too_many_requests` | 429 | `error.too_many_requests` (spec-share's `sjoin.tooMany` is this key) | Terlalu banyak permintaan. Coba lagi dalam satu jam. | 05 |
| `invalid_credentials` | 400 | `error.invalid_credentials` | Email/nama pengguna atau kata sandi tidak cocok. Periksa lagi, atau atur ulang kata sandi. (EN: That email/username and password don't match. Check them, or reset your password.) | 05 |
| `inactive` | 403 | `error.inactive` | Akun ini sedang dinonaktifkan. Hubungi admin Jejak Silsilah lewat email. (EN: This account is switched off. Contact Jejak Silsilah by email.) | 05 |
| `email_taken` (register field) | 400 | `error.email_taken` | Email ini sudah terdaftar. Masuk saja, atau atur ulang kata sandi jika lupa. (EN: This email already has an account. Sign in, or reset your password.) | 05 |
| `email_taken` (Google) | 409 | `error.email_taken.google` | Email Google ini sudah dipakai akun yang masuk dengan kata sandi. Masuk dengan email dan kata sandi, atau atur ulang kata sandi lewat email; setelah itu Google bisa dipakai. | exists, 05 |
| `link_invalid` | 400 | `error.link_invalid` | Tautan sudah tidak berlaku (EN: This link has expired or was already used.) | 05 |
| `password_too_short` / `password_too_common` / `password_entirely_numeric` | 400 field | `error.password_too_short` / `…_too_common` / `…_entirely_numeric` | Kata sandi minimal 8 karakter. / Kata sandi ini terlalu mudah ditebak. Coba gabungan kata yang Anda ingat. / Kata sandi jangan hanya angka. | 05 |
| field `required`, `invalid`, `max_length`, `unique` | 400 field | `error.field.required` / `.invalid` / `.max_length` / `.unique` | Wajib diisi. / Format tidak sesuai. / Terlalu panjang (maks. {n} karakter). / Sudah dipakai. | DRF |
| auth-form `required`, email `invalid` | 400 field | `error.auth.required` / `error.auth.email_invalid` | {field} perlu diisi. / Format email belum benar, contoh: nama@gmail.com. | 05 |

Status fallbacks (spec-pages §0.7): network `error.network` "Tidak ada koneksi internet. Periksa sinyal atau Wi-Fi,
lalu coba lagi." (EN "No internet connection. Check your signal or Wi-Fi and try again."); 400 form level
`error.form` "Periksa kembali isian yang ditandai." (EN "Check the highlighted fields."); 401 no text (redirect,
then `session.ended`); 403 `error.forbidden` "Anda tidak punya akses untuk ini." (EN "You don't have access to
this."); 404 `error.notFound` "Data ini tidak ditemukan. Mungkin sudah dihapus atau diarsipkan." (EN "This wasn't
found. It may have been removed or archived."); 409 `error.stale`; 413 `error.tooLarge` "Berkas terlalu besar (maks.
{n} MB)."; 429 `error.rateLimited` "Terlalu banyak percobaan. Coba lagi dalam beberapa menit."; 5xx and anything
else `error.unknown` "Maaf, ada gangguan di server kami. Coba lagi sebentar lagi." (EN "Sorry, something went wrong
on our side. Try again shortly.").

Backend messages that carry no code yet are matched by their English text (spec-editor §6.7, Indonesian from
there): `error.msg.relationship_gone`, `error.msg.person_gone`, `error.msg.too_many_ops`,
`error.msg.viewer_structural`, `error.msg.not_member`, `error.msg.claim_taken`, `error.msg.claim_own`,
`error.msg.claim_one`, `error.msg.claim_waiting`, `error.msg.proposal_decided`, `error.msg.review_own`,
`error.msg.reject_reason`, `error.msg.revert_unapplied`.

### 6.5 Models, migrations and field lists

One migration per logical change, numbered in phase order (spec-kinship §2's numbers are renumbered because K8
lands before K3 and K4):

| App · migration | Change | Phase (commit) |
|---|---|---|
| `people/0016_dedupe_relationships` | data: fold duplicate edges | 01 (K8) |
| `people/0017_relationship_unique_pair` | constraint `one_link_per_pair` | 01 (K8) |
| `people/0018_relationship_date_precision` | `Relationship.start_date_precision`, `end_date_precision` | 04 (K3) |
| `people/0019_relationship_nonbio_kind` | `Relationship.nonbio_kind` | 04 (K4) |
| `people/0020_backfill_nonbio_kind` | data: non-biological rows → `"adopted"` | 04 (K4) |
| `people/0021_sharelink_allow_join_requests` | `ShareLink.allow_join_requests` (default `True`) | 05 |
| `people/0022_person_twin_group` | `Person.twin_group` (1-99, null) | 08 (K14) |
| `people/0023_person_is_placeholder` | `Person.is_placeholder` (default `False`) | 08 (K17) |
| `proposals/0006_changerequest_idempotency_key` | `ChangeRequest.idempotency_key` (UUID, null; unique per tree and author) | 04 (BE-6) |
| `trees/0012_joinrequest_from_share_link` | `JoinRequest.share_link` (FK, null, `SET_NULL`), `JoinRequest.message` (300) | 05 |
| `accounts/0003_accountprofile` | `AccountProfile(user, email_verified_at)` | 05 |
| `billing/0003_indonesian_descriptions` | data: `Payment.description` prefixes to the Indonesian product names | 07 |
| `billing/0004_payment_payer_anonymous` | `Payment.payer_anonymous` | 07 |
| `blog/0003_author_name` | the author shown on articles, default "Tim Jejak Silsilah", with the data | 09 |
| `billing/0005_printorder_address_options` | `PrintOrder.province`, `district`, `village`, `options` | 07 |

The production `audit_relationships` run (spec-kinship §1.11) happens after phase 01 Part B (which ships the
command, K7) is deployed and before Part C (which contains `people/0016_dedupe_relationships`) is merged.

| List | Where | Additions (phase) |
|---|---|---|
| `Relationship.DATA_FIELDS` / `DATA_DEFAULTS` | `backend/people/models.py` | created with `start_date`, `end_date`, `end_reason`, `is_biological` (01 K2); `DATA_FIELDS` is `list(DATA_DEFAULTS)`, so a new field is added to `DATA_DEFAULTS` only; `start_date_precision`, `end_date_precision` (04 K3); `nonbio_kind` (04 K4). `proposals/services.py` `RELATIONSHIP_FIELDS`, `RELATIONSHIP_EDIT_FIELDS`, `RelationshipEditSerializer` and `proposals/merge.py` iterate it |
| `PERSON_FIELDS` | `backend/proposals/services.py` and `frontend/lib/changes.ts` | `twin_group`, `is_placeholder` (08) |
| `TRACKED_FIELDS` | `backend/people/signals.py` | `twin_group`, `is_placeholder` (08) |
| `FIELD_LABELS` | `frontend/lib/changes.ts` | created (07); `twin_group` → `cr.field.twin_group` "Kembar", `is_placeholder` → `cr.field.is_placeholder` "Belum diketahui" (08) |
| `RelationshipDataField` | `frontend/lib/types.ts` | mirrors `DATA_FIELDS` (01, 04) |
| `merge.MOVABLE` | `backend/proposals/merge.py` | none in this plan (no new foreign key to `Person`) |
| `PersonSerializer`, `PublicPersonSerializer` fields | `backend/people/serializers.py` | `twin_group`, `is_placeholder` (08) |
| `RelationshipSerializer` fields | `backend/people/serializers.py` | `["id", "tree", "type", "person_a", "person_b", *DATA_FIELDS]` (01, 04) |
| `UserSerializer` | `backend/accounts/serializers.py` | `display_name` (05) |
| `ShareLinkSerializer` | `backend/people/serializers.py` | `allow_join_requests` (05) |

---

## 7. i18n

### 7.1 Convention

- Flat keys `<namespace>.<name>[.<sub>]`; the namespace is one lowercase word; segments are camelCase; backend
  field names and codes keep their snake_case (`cr.field.start_date_precision`, `error.too_many_parents`).
- Every key exists in `id` and `en`. Indonesian is the source; English is translated literally where the source
  gives none. Interpolation `{name}`; no HTML in values. Register "Anda" everywhere (spec-pages §0.6).
- Dictionaries: `lib/i18n.tsx` (core), `lib/i18n-collab.ts`, `lib/i18n-share.ts`, `lib/i18n-join.ts` (05,
  `joinflow.*`), `lib/i18n-auth.ts` (05, `auth.*`), `lib/i18n-workspace.ts` (03), `lib/i18n-editor.ts` (04), `lib/i18n-family.ts` (08), merged in `DICTS`. Strings that render without the i18n runtime
  live in pure modules: `lib/format.ts` (dates), `lib/tree-words.ts` (canvas), `lib/kin-words.ts` (kinship),
  `lib/landing-copy.ts`, `lib/legal-copy.ts`.
- Default locale is `id` on every route (phase 00). `proxy.ts` sets `x-silsilah-lang`: `/en` and `/en/**` → `en`;
  `/`, `/blog/**` and the Indonesian legal routes → `id`; any other route: `?lang=` (which also sets the cookie), then
  the `silsilah_locale` cookie, then `id`. The app root layout renders `<html lang>` from the header and passes
  `initialLocale` to `I18nProvider` (through `Providers`).

### 7.2 Keys shared by more than one phase

| Key | ID | EN | Owner |
|---|---|---|---|
| `common.cancel` / `common.save` / `common.close` / `common.undo` | Batal / Simpan / Tutup / Urungkan | Cancel / Save / Close / Undo | exist |
| `common.retry` | Coba lagi | Try again | 00 |
| `common.learnMore` | Selengkapnya | Learn more | 00 (spec-share's `common.more` "Selengkapnya" uses this key; `common.more` keeps "Lainnya") |
| `common.review` | Tinjau | Review | 00 |
| `common.add` / `common.none` | Tambah / Belum ada | Add / None yet | 00 |
| `role.owner` / `role.editor` / `role.viewer` | Pemilik / Kontributor / Pembaca | Owner / Editor / Viewer | 00 (§11.16; also `members.viewer`, `codes.roleViewer`) |
| `gender.male` / `gender.female` | Laki-laki / Perempuan | Male / Female | exist |
| `gender.unknown` | Belum tahu | | 00 (form option, §3.6) |
| `gender.empty` | Jenis kelamin belum diisi | | 00 (facts line, §3.6); `gender.other` and `gender.unspecified` are deleted |
| `status.failed` / `status.pending` / `status.proposal` / `status.saved` / `status.approved` | Gagal disimpan / Menunggu persetujuan / Usulan / Tersimpan / Disetujui | | 00 (§3.4) |
| `status.selected` / `status.sample` | Dipilih / Contoh | | 00 (§9 rows 33, 8) |
| `meter.people` / `meter.generations` | {used} dari {max} orang / {used} dari {max} generasi | {used} of {max} people / {used} of {max} generations | exist |
| `meter.nearlyFull` / `meter.full` | Hampir penuh / Penuh | | 03 (§9 row 32) |
| `theme.label` / `theme.system` / `theme.light` / `theme.dark` | Tema / Ikuti perangkat / Terang / Gelap | | 00 (§3.1) |
| `lang.label` / `lang.id` / `lang.en` | Bahasa / Indonesia / English | Language / Indonesia / English | 00 |
| `lang.toEn` / `lang.toId` | Ganti bahasa ke English (aria) | Switch language to Bahasa Indonesia (aria) | 05 |
| `privacy.lockNote` | Masih hidup. Tanggal lahir, foto, dan catatannya hanya terlihat oleh Pemilik dan Kontributor pohon ini. | | 03 (Pembaca panel); 05 reuses it in the share sheet (§11.13) |
| `cover.private` | Tanggal lahir, foto, dan kontak kerabat yang masih hidup tidak ditampilkan. | | 05 (§11.13) |
| `search.placeholder` | Cari nama… | | 03 (§11.16) |
| `spub.searchPlaceholder` | Ketik nama kerabat… | Type a relative's name… | 05 |
| `session.ended` | Sesi Anda berakhir. Silakan lanjutkan. | | 00 (written by the 401 redirect, shown by the login banner in 05) |
| `cr.field.<field>` | spec-pages §1.2 labels | | exist; 07 completes them; 08 adds `twin_group`, `is_placeholder` |
| `error.*`, `error.word.*` (the `{kind_word}`, `{field_word}`, `{type_word}` values) | §6.4 | §6.4 | 00 |
| `common.dismiss`; `discard.{title,body,keep,confirm}`; `sheet.{expand,collapse}`; `state.{loadFailed,loadFailedBody,sectionFailed,offline,offlineBody}`; `theme.{toLight,toDark}` | `00-foundations.md` Task A6 | | 00 |
| `workspace.*` `save.*` `notice.*` `inbox.*` `search.*` `view.*` `add.*`; new `panel.*` `keys.*` `meter.*` `upgrade.*` `members.*` | `lib/i18n-workspace.ts` | | 03 |
| `fix.*` `joinreq.*` `sjoin.*` `spub.*` `lightbox.*` `list.*` `pub.*` `cover.*` and `tree.opened` (the ones `05-share-join-login.md` names) | `lib/i18n-share.ts` | | 05; the old `login.*` and `join.*` keys are deleted there |

Tree words ("Lihat semua", "Ke Anda", "Keterangan", legend labels, chips) are not i18n keys: they live in
`lib/tree-words.ts` (§4.2).

---

## 8. Storage, cookies, query parameters, routes and environment

### 8.1 Storage keys and cookies (prefix `silsilah_` only, §11.28)

| Key | Store | Value | Owner (writes / reads) |
|---|---|---|---|
| `silsilah_token` | localStorage | auth token | exists |
| `silsilah_locale` | cookie (1 year, `SameSite=Lax`, `Path=/`) + localStorage | `"id"` \| `"en"` | 00 (`lib/locale.ts`) |
| `silsilah_theme` | localStorage | `"light"` \| `"dark"`; absent = device | exists; 00 (`lib/theme.ts`) |
| `silsilah_stale_reload` | sessionStorage | stale-build reload guard | exists |
| `silsilah_reveal_{path}` | sessionStorage | `"1"`; `silsilah_reveal_/` (landing hero, 06), `silsilah_reveal_/share/{token}` (share tree, 05) | `lib/motion.ts` `firstRevealThisSession` |
| `silsilah_camera` | sessionStorage | `{[treeId]: {x, y, k, p}}` (spec-editor §3.4) | 02 |
| `silsilah_line_{treeId}`, `silsilah_line_{treeId}:folds` | localStorage | line root id; person ids folded by hand (automatic folds are never stored) | exist; 02. `/qa/tree` uses `silsilah_line_qa` |
| `silsilah_last_trees` | localStorage | tree ids, most recent first, max 20 | 03 writes on workspace open; 07 reads (`/trees` order) |
| `silsilah_inbox_seen_{treeId}` | localStorage | ISO time the author last saw decisions | 03 |
| `silsilah_notice_{treeId}_{kind}` | sessionStorage | `"{count}"` of a dismissed notice | 03 |
| `silsilah_composer_kind` | sessionStorage | last composer kind | 04 |
| `silsilah_form_draft` | sessionStorage | dirty form values kept across a 401 redirect | 04 |
| `silsilah_coparent_no_{treeId}_{childId}_{suggestedId}` | localStorage | `"1"` (dismissed "Saran hubungan") | 08 |
| `silsilah_seen` | cookie (`Path=/share`, 1 year, `SameSite=Lax`) | up to 20 comma-separated token keys (spec-share §1.2) | 05; replaces localStorage `silsilah_share_seen_{token}` |
| `silsilah_share_me_{token}` | localStorage | the picked "Anda" person id | exists; 05 |
| `silsilah_share_view` | localStorage | `"pohon"` \| `"daftar"` | 05 |
| `silsilah_pending_invite` | localStorage | JSON `{code, tree_name}` (legacy plain string still read) | exists; 05 |
| `silsilah_pending_share_join` | localStorage | JSON `{token, tree_name, person, new_person, message}` | 05 |
| `silsilah_new_tree` | sessionStorage | id of a tree just created: its card enters once on `/trees` | 07 |
| `silsilah_blog_viewed_{slug}` | localStorage | replaces `bl-viewed:{slug}` | 09 |

### 8.2 Query parameters

| Param | Route | Meaning | Written by → read by |
|---|---|---|---|
| `?lang=id\|en` | any | sets the locale cookie | 06 landing auth links → 00 `proxy.ts` |
| `?p={personId}` | `/trees/{id}` | select and centre; replaced (not pushed) on selection | 05, 07 → 03 |
| `?p={personId}` | `/share/{token}` | open on that person, skip the cover | 05 |
| `?usulan={crId}` | `/trees/{id}` | select and centre the ghost | 07 → 03 |
| `?panel=bagikan\|arsip` | `/trees/{id}` | open the share dialog or the archive list | 07 → 03 |
| `?mulai=saya\|leluhur` | `/trees/{id}` | guided start (spec-editor §9.1) | 07 → 04 |
| `?usul=1` (with `?p=`) | `/trees/{id}` | open that person's edit view in suggestion mode | 05 → 04 |
| `?v=daftar` | `/share/{token}` | the server-rendered list | 05 |
| `?gabung=1` | `/share/{token}` | reopen the join sheet at step 3 | 05 |
| `?mode=register`, `?next={path}` | `/login` | tab; validated return path (starts with "/", not "//") | 05 |
| `?sesi=berakhir` | `/login` | show the `session.ended` banner | 00 (`lib/api.ts`) → 05 |
| `?uid=&token=` | `/login/atur-ulang` | password reset | 05 |
| `?tab=undangan\|pengaturan` | `/trees/{id}/anggota` | open that tab | 03 ("Undang"), 07 → 07 |
| `?p={personId}`, `?lihat=riwayat` | `/trees/{id}/usulan` | filter by person (03); open the history (07) | 03, 07 → 03, 07 |
| `?tambah=1` | `/trees/{id}` | open the composer with no anchor | 07 → `Workspace` |
| `?tambah=parent\|spouse\|child\|sibling` with `?p=` | `/trees/{id}` | open the composer for that person and kind | 08 → `Workspace` |
| `isi`, `dari`, `gen`, `ukuran`, `arah`, `judul`, `sub`, `tahun`, `foto`, `panggilan`, `qr` | `/trees/{id}/print` | the poster's choices | 07 |
| `?email=` | `/login/lupa` | prefill | 05 |
| `?plan={code}` | `/login` | written by landing pricing CTAs; ignored in this plan | 06 |

### 8.3 Routes added or changed

| Route | File (from phase 06 under the group shown) | Owner | Notes |
|---|---|---|---|
| `/qa`, `/qa/tree` | `app/qa/page.tsx` with `app/qa/Gallery.tsx` (00; each phase adds its primitives there), `app/qa/tree/page.tsx` (`app/(app)/qa/…`) | 00, 02 | QA gallery; `notFound()` unless the build has `NEXT_PUBLIC_QA=1` |
| `/trees/[treeId]/usulan`, `/trees/[treeId]/anggota` | `app/trees/[treeId]/{usulan,anggota}/page.tsx` | 03 creates (hosting today's `ProposalsPanel` and `MembersPanel`); 07 redesigns | the workspace modals for both are removed by 03 |
| `/login/lupa`, `/login/atur-ulang` | `app/login/{lupa,atur-ulang}/page.tsx` | 05 | |
| `/join/[token]/opengraph-image`, `/pay/[token]/opengraph-image` | | 05 | `/join/[token]` and `/pay/[token]` split into server `page.tsx` + client component |
| route groups `(id)`, `(en)`, `(app)` | `app/(id)/layout.tsx`, `app/(en)/layout.tsx`, `app/(app)/layout.tsx` | 06 | spec-landing F6 (`01-app/03-api-reference/03-file-conventions/route-groups.md`); `app/layout.tsx` moves to `(app)`; `global-error.tsx`, `robots.ts`, `sitemap.ts` stay at the root |
| 404 | `app/global-not-found.tsx`, `experimental: { globalNotFound: true }` | 06 | copy spec-pages §1.12 (`03-file-conventions/not-found.md`) |
| legal | `/privasi`, `/ketentuan`, `/pengembalian-dana`, `/kontak` in `(id)`; `/en/privacy`, `/en/terms`, `/en/refunds`, `/en/contact` in `(en)` | 06 | indexable, always light, in `app/sitemap.ts` (§11.23) |
| `/akun` | `app/(app)/akun/page.tsx` | 07 | |
| `/blog/opengraph-image` | `app/(id)/blog/opengraph-image.tsx` | 09 | |
| `/staf/bantuan/[id]` | `app/(app)/staf/(shell)/bantuan/[id]/page.tsx` | 09 | same URL; the file moves into `(shell)` |
| `/share/[token]/og/[personId]` | `app/(app)/share/[token]/og/[personId]/route.tsx` | 09 Part D | only if the owner asks for it (§11.2) |

`frontend/next.config.js` `NOINDEX_PATHS` additions: `/qa`, `/qa/:path*` (00); `/login/:path*` (05); `/akun` (07).
`/trees/:path*` already covers `usulan` and `anggota`.

### 8.4 Environment variables

| Name | Where | Owner |
|---|---|---|
| `SQLITE_PATH` | `backend/silsilah/settings.py`: the SQLite file when `POSTGRES_DB` is unset (default `db.sqlite3`). While it is set, `backend/.env` is not read, so a `POSTGRES_DB` there cannot send a QA command to the dev database | 00 |
| `NEXT_PUBLIC_QA` | `"1"` only in QA builds: enables `/qa`, `/qa/tree` and `window.__silsilahQa` | 00 |
| `NEXT_PUBLIC_DEMO_LOGIN` | `"1"` in dev compose only: the "Pakai akun demo" autofill (spec-share §4.2) | 05 |
| `NEXT_PUBLIC_DEMO_SHARE_URL` | the login page's sample-share link (05). Build value: repository variable `DEMO_SHARE_URL` → `build-args` in `.github/workflows/ci.yml` → `ARG`/`ENV` in `frontend/Dockerfile.prod`, added with the next row's by 06 Part D | 05, 06 |
| `NEXT_PUBLIC_SHOWCASE_SHARE_PATH` | `lib/site.ts` `SHOWCASE_SHARE_PATH` (landing showcase, §10 #18). Build value: repository variable `SHOWCASE_SHARE_PATH`, same plumbing | 06 |
| `REQUIRE_OWNER_VALUES` | `"1"` in the CI `images` job: `node frontend/scripts/check-owner-values.mjs` fails while any `{{OWNER_` remains (§10 #19, §11.23), so production deploys stop from the merge of phase 06 until the values are in; local and QA builds show the placeholders | 06 |
| `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `QRIS_IMAGE_URL`, `PAYMENT_WHATSAPP` | backend settings (spec-pages §1.7) | 07 |

---

## 9. QA kit (built in phase 00, run by every phase)

### 9.1 Layout

```
frontend/qa/
  run.mjs       npm run qa: the whole gate, last line "Gate passed." or "Gate failed."
  stack.mjs     npm run qa:stack: start the QA backend and Next server and keep them running
  fixture.mjs   logs in the seed accounts through the API; resolves {tree}, {tree:Uji 9}, {person:<display name>}, tokens
  routes.mjs    ROUTES (§9.5); a phase appends the rows it brings under the gate
  enforce.mjs   ENFORCE_FROM (§9.6), LEGACY_FILES, LEGACY_LOCAL, EXEMPT (frozen; phase 00 Part A, the static tests read it)
  dicts.mjs     the dictionaries for the static tests and the `copy` check (phase 00 Part A)
  checks/       one module per browser check id (§9.6), nothing else
  lib/          helpers of the checks: dom.mjs, image.mjs, budget.mjs
  out/          gitignored: report.md, report.json, shots/, before/ (and sweep/, phase 10); a run overwrites the pictures
                of its own rows and empties no folder
frontend/lib/*.test.mjs    unit and static rule tests (npm test)
frontend/lib/test-fixtures/ engine fixtures: fam.mjs, scenarios.mjs, structures2.mjs, lib.mjs (copies of
                           docs/redesign/reference/engine/harness/{fam,scenarios,structures2,lib}.mjs, imports fixed); 05 adds kin-structures.mjs, kin-build.mjs; 08 adds rahman-people.mjs, rahman-family.json
```

`qa/fixture.mjs` exports `tokenFor(username)`, `call(username, path, options)`, `listAll(username, path)`, `treeId(name)`,
`resolvePath(path)`, `GENERATED_OWNER` (`"surya"`). A row of `qa/routes.mjs` has `id`, `path`, `as`, `themes`, `from` and optional
`skip`, `status`, `before({ context, call, treeId })`, `steps(page, { viewport })`.

Phase 00 adds to `.gitignore`: `frontend/qa/out/`. (`*.sqlite3` and `.venv/` are already ignored.)

### 9.2 npm scripts and dependencies (`frontend/package.json`, phase 00)

```json
"test": "node --experimental-strip-types --test \"lib/**/*.test.mjs\"",
"typecheck": "tsc --noEmit --incremental false",
"qa": "node qa/run.mjs",
"qa:stack": "node qa/stack.mjs"
```

devDependencies, exact versions: `playwright@1.66.0`, `axe-core@4.14.1` (`npm install --save-dev --save-exact
playwright@1.66.0 axe-core@4.14.1`). Each executor runs `npx playwright install chromium` once on its machine (its
own browser download). Never use a global Playwright or `NODE_PATH`. The frontend CI job gains `npm test` (phase 00);
the backend CI job gains `python manage.py export_kin_cases --check` (phase 08, K16). Playwright never runs in CI.

### 9.3 The gate

```
cd frontend
python3.12 -m venv ../backend/.venv && ../backend/.venv/bin/pip install -r ../backend/requirements.txt   # once
npx playwright install chromium                                                                       # once
QA_PHASE=NN npm run qa              # NN = the phase number, 0-10, read as a number (2 = 02); required
QA_PHASE=NN npm run qa -- --before  # on main before starting: screenshots only, into qa/out/before/
QA_PHASE=NN npm run qa -- --only workspace,share-cover   # a subset while working (never the final run)
QA_PHASE=NN npm run qa -- --copy-shots [--before] --only <rows>   # no checks: copies the last run's shots into docs/
```

Python 3.12, as in CI and `backend/Dockerfile`; the macOS `python3` is too old for Django 5.0.

`npm run qa` runs `npm test` with `QA_PHASE` set, `npm run typecheck`, in `backend/` with the QA environment `python
manage.py makemigrations --check --dry-run` and `python manage.py test`, and the seed of the QA stack at the same time; the
web build waits for the type check (both use `.next/types`). Then come every browser check on every route whose `from` ≤
`QA_PHASE`, with screenshots, the site checks, `perf` last and alone, and the summary table
(`PASS`/`WARN`/`FAIL`, check, route, detail) into the console and `qa/out/report.md`, then the final line, exactly
`Gate passed.` (exit 0) when nothing failed, else `Gate failed.` (exit 1). Python is `QA_PYTHON` if set, else
`../backend/.venv/bin/python`, else `python3`. A part that has not rebuilt its routes yet gates with an earlier number, as its
phase file says: the "End check" column of `README.md` §3 lists the number of every part.

QA stack (never the developer's database: the dev database holds real families):
- Backend: `backend/qa.sqlite3`, deleted and recreated on every run (`SQLITE_PATH=qa.sqlite3`, every `POSTGRES_*`
  unset and `POSTGRES_DB` set to the empty string, no `USE_S3`, `backend/.env` not read (§8.4), `DJANGO_DEBUG=true`, `DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost`, `CORS_ALLOWED_ORIGINS=http://127.0.0.1:3200`,
  `FRONTEND_URL=http://127.0.0.1:3200`, console email); `migrate`, `seed_demo --fresh`, `seed_structures` (when the
  command exists, from phase 01); `runserver 127.0.0.1:8200 --noreload`
  with a connection queue of 128 (the default of 10 resets connections under parallel visits). Every `manage.py` command an
  executor types, except `test`, runs as `env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python
  manage.py …`, also where a phase file writes it short.
- Frontend: `npm run build` with `NEXT_PUBLIC_API_BASE=http://127.0.0.1:8200/api`,
  `API_INTERNAL_URL=http://127.0.0.1:8200/api`, `NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3200`, `NEXT_PUBLIC_QA=1`;
  `public/` and `.next/static/` copied into `.next/standalone/`; `PORT=3200 HOSTNAME=127.0.0.1 node
  .next/standalone/server.js` (`01-app/03-api-reference/05-config/01-next-config-js/output.md`).
- Signed-in routes: the kit calls `POST /api/auth/login/` and sets `localStorage.silsilah_token` with an init script
  before navigation. Viewports: `phone` 390 × 844 (`isMobile`, `hasTouch`, coarse pointer, device scale 1) and
  `desktop` 1440 × 900 (fine pointer); checks that name them also use 360 × 740, 760 × 1024 and 1024 × 768. Themes:
  `light` (no `silsilah_theme`) and `dark` (`silsilah_theme=dark`; for the share tree, `colorScheme: "dark"`).

Screenshots: `frontend/qa/out/shots/{route}.{viewport}.{theme}.png`, full page, gitignored (`--before`:
`qa/out/before/…`). In git they stay small. `--copy-shots` runs no check: it converts the last run's light-theme `phone`
and `desktop` shots of the rows named by `--only` (from `qa/out/shots/`, or `qa/out/before/` with `--before`) to JPEG
quality 75, device scale 1, cropped to the first screen (390 × 844, 1440 × 900), writes
`docs/redesign/shots/NN/{row}.{viewport}.light.jpg` (or `docs/redesign/shots/NN/before/{row}.{viewport}.light.jpg`) with
the two-digit phase number, and prints the folder's total size, with a `WARN` above 2 MB (never a failure). The PR's last
commit `docs(redesign): phase NN screenshots` holds the copies of only the routes the phase (or part) changed, with
before-shots from phase 01 on; the PR description links them and pastes `qa/out/report.md`. Each comparison names the
matching board render in `docs/redesign/reference/boards/`.

Rules for executors:
1. `Gate passed.` is required before opening the PR.
2. Never change a threshold, an `ENFORCE_FROM` entry, a route's `from`, `LEGACY_FILES`, `LEGACY_LOCAL`, `EXEMPT` or
   any other exemption to make the gate pass. If a check is wrong, stop and describe the case in the PR description.
   One exception: phase 10 Part A empties `LEGACY_FILES` and `LEGACY_LOCAL` (stricter, never looser).
3. A `FAIL` on a route the phase did not touch is still the phase's if its change caused it.
4. `WARN` lines go into the PR description unchanged.
5. Only the phase that owns a route row adds it; rows, ids and test ids are never renamed or removed.

### 9.4 QA seed (`python manage.py seed_demo [--fresh]`, phase 00)

`seed_demo` refuses to run unless `settings.DEBUG` is true (its test uses `override_settings(DEBUG=True)`), and when an
account name below exists with another e-mail address. It creates the BOARDS §1.1-§1.5 family and the §1.8
patungan and order, with these fixed identifiers (all fictional; passwords `demopass123`):

| Item | Value |
|---|---|
| Tree | "Keluarga Besar Rahman"; plan via `billing.services.activate_plan(tree, "keluarga_year")`; `approval_mode = "contributors"`; kinship style `umum`; backup admin `budi`. `--fresh` also deletes a leftover "Demo Family" tree of `demo` |
| People | BOARDS §1.2-§1.3 (names, titles in `title_prefix`/`title_suffix` as today, dates, precisions, `birth_order` (Ahmad's children: Budi 1, Citra 2, Eka 3, Fajar 4, so cards without dates still read "Adik Anda"), Fajar adopted, Gita married in, heritage story); Kirana exists only as a pending proposal |
| `demo` | first name "Dewi", `dewi@example.com`, Owner, claims "Dewi Rahman, S.Pd." |
| `budi` | "Budi", `budi@example.com`, Editor (not trusted), claims "Budi"; author of both pending proposals (BOARDS §1.5) |
| `citra` | "Citra", `citra@example.com`, Viewer, claims "Citra" |
| `gita` | "Gita", `gita@example.com`, no membership; one pending join request through `RAHMAH3NW2D` for person "Gita", role editor |
| `staf` | "Staf", `staf@example.com`, `is_staff`, not superuser |
| `surya` | "Surya", `surya@example.com`, owner of the three generated trees below |
| Share link | token `contoh-rahman`, whole tree, created by `demo` |
| Invite codes (stored without the hyphen) | `RAHMA7K4PQ9` (viewer, "Grup WhatsApp keluarga", unlimited, expires in 30 days, no approval); `RAHMAH3NW2D` (editor, "untuk Gita", person Gita, max 1 use, used once, approval, expires in 7 days); `RAHMA5MX2TC` (viewer, "Arisan Lebaran 2025", 12 uses, expired 2025-06-30) |
| Patungan | token `patungan-rahman`, product `keluarga_year`, target 249000, opened by `demo`, message "Yuk jaga pohon keluarga kita bersama.", paid contributions Dewi 100000 and Budi 50000 |
| Payment | `order_id = "SIL-8F2KQ7"`, pending, kind `plan`, product `keluarga_year`, amount 249000, payer Dewi |

The seed reproduces the canvas fixtures, so screenshots compare one to one with the boards. Besides Keluarga Besar
Rahman (exactly BOARDS §1: people, titles of §11.30, marriages, ranks; no photos) it creates, deterministically:

| Tree | Value (BOARDS §1.8, DECISIONS §12.11) |
|---|---|
| "Bani Darmo" | 595 people, 8 generations, plan Paguyuban 2000; `demo` is Editor, claims "Dewi Rahman" there and has one pending proposal |
| "Trah Wiryo" | 38 people, 4 generations, Gratis; `demo` is Viewer with no claim |
| "Keluarga besar (contoh)" | the `wide600` fixture: 601 people, first names by stored gender ("Putra n.m", "Putri n.m") |

All three belong to `surya`; `demo` is no member of the third, so its "Pohon saya" lists three trees, as on the board. `--fresh`
deletes only trees of `demo` or `surya` with the seed's own names. The kit itself creates "Pohon QA kosong" (00) and "Pohon QA
belum diketahui" (08) when a row asks for them. Phase 09 adds 7 articles (`blog/demo.py`) and 2 reunions in "Bani Darmo"
(`reunions/demo.py`). The Uji trees of `seed_structures` (01) stay for structure and performance checks. Everything is fictional; nothing comes
from the dev database. The `editor` account of today's seed is removed (the Kontributor is `budi`); `proposals/tests.py` `SeedDemoTests` follows the new tree name.
Screenshots, fixtures and examples use only this seed, the Uji trees and the BOARDS §1 fixtures.

### 9.5 Routes under the gate (`frontend/qa/routes.mjs`)

Placeholders: `{tree}` = Keluarga Besar Rahman; `{tree:Uji n}`; `{person:<display name>}` (matched on `fullName`, in the tree
the path names, else in `{tree}`);
`{share}` = `contoh-rahman`. `themes`: L = light, D = dark. `skip` lists checks that do not apply to the row.

| Id | Path (and step) | As | Themes | From | Skip |
|---|---|---|---|---|---|
| `qa-gallery` | `/qa` | — | L, D | 00 | `one-filled`, `one-h1` |
| `qa-tree-full` | `/qa/tree?tree=rahman&audience=member&preset=full` | `demo` | L, D | 02 | |
| `qa-tree-compact` | `/qa/tree?tree=rahman&audience=member&preset=compact` | `demo` | L | 02 | |
| `qa-tree-public` | `/qa/tree?tree=rahman&audience=public&preset=auto` | — | L, D | 02 | |
| `qa-tree-leluhur` | `/qa/tree?tree=rahman&audience=member&view=ancestors&start=Hana` | `demo` | L | 02 | |
| `qa-tree-ikhtisar` | `/qa/tree?tree=rahman&audience=member&view=all&k=0.5` | `demo` | L | 02 | |
| `qa-tree-600` | `/qa/tree?tree=uji9&audience=member&view=all&folds=none` | `demo` | L | 02 | |
| `workspace` | `/trees/{tree}` | `demo` | L, D | 03 | |
| `workspace-ahmad` | `/trees/{tree}?p={person:Ahmad Rahman}` | `demo` | L, D | 03 | |
| `workspace-budi` | `/trees/{tree}?p={person:Ahmad Rahman}` | `budi` | L | 03 | |
| `workspace-citra` | `/trees/{tree}?p={person:Dewi Rahman, S.Pd.}` | `citra` | L | 03 | |
| `workspace-inbox` | `/trees/{tree}` + open `[data-testid="inbox-button"]` (phone: first `[data-testid="more-button"]`) | `demo` | L | 03 | |
| `composer-child` | `workspace-ahmad` + context bar "Anak" (phone: sheet footer "Anak") | `demo` | L | 04 | |
| `edit-person` | `workspace-ahmad` + "Ubah" | `demo` | L | 04 | |
| `onboarding` | `/trees/{tree:Pohon QA kosong}?mulai=saya` (the kit creates the empty tree as `demo`) | `demo` | L | 04 | |
| `share-cover` | `/share/{share}` (no `silsilah_seen`) | — | L | 05 | |
| `share-tree` | `/share/{share}` (`silsilah_seen` set) | — | L, D | 05 | |
| `share-list` | `/share/{share}?v=daftar` | — | L | 05 | |
| `share-person` | `/share/{share}?p={person:Dewi Rahman, S.Pd.}` | — | L | 05 | |
| `join`, `join-code`, `join-expired`, `join-gita` | `/join`; `/join/RAHMA7K4PQ9`; `/join/RAHMA5MX2TC`; `/join/RAHMAH3NW2D` (as `gita`) | —, —, —, `gita` | L | 05 | |
| `login`, `login-register`, `login-forgot` | `/login`; `/login?mode=register`; `/login/lupa` | — | L | 05 | |
| `landing-id`, `landing-en` | `/`; `/en` | — | L | 06 | |
| `legal-*` | the eight routes of §8.3 (ids `legal-privasi`, `legal-ketentuan`, `legal-pengembalian-dana`, `legal-kontak`, `legal-en-privacy`, `legal-en-terms`, `legal-en-refunds`, `legal-en-contact`) | — | L | 06 | |
| `not-found` | `/tidak-ada` (expects 404) | — | L | 06 | |
| `trees` | `/trees` | `demo` | L, D | 07 | |
| `person` | `/trees/{tree}/person/{person:Ahmad Rahman}` | `demo` | L, D | 07 | |
| `person-citra` | `/trees/{tree}/person/{person:Ahmad Rahman}` | `citra` | L | 07 | |
| `anggota`, `usulan`, `billing`, `print` | `/trees/{tree}/anggota`, `/trees/{tree}/usulan`, `/trees/{tree}/billing`, `/trees/{tree}/print` | `demo` | L | 07 | |
| `pay` | `/pay/patungan-rahman` | — | L | 07 | |
| `checkout` | `/checkout/SIL-8F2KQ7` | `demo` | L | 07 | |
| `akun` | `/akun` | `demo` | L, D | 07 | |
| `cue-asuh` | `/qa/tree?tree=uji4&audience=member&preset=full&view=all&folds=none&selected=Rudi` | `demo` | L | 08 | |
| `cue-kembar` | `/qa/tree?tree=uji5&audience=member&preset=full&view=all&folds=none&selected=Aqil` | `demo` | L | 08 | |
| `cue-placeholder` | `/trees/{tree:Pohon QA belum diketahui}?p={person:Ayah Rizal}` | `demo` | L | 08 | |
| `person-family` | `/trees/{tree}/person/{person:Ahmad Rahman}#keluarga` | `demo` | L | 08 | |
| `blog`, `blog-kategori`, `blog-article` | `/blog`; `/blog?kategori=tradisi`; `/blog/mencatat-pernikahan-kedua` | — | L | 09 | |
| `staf`, `staf-pohon`, `staf-cetak`, `staf-blog`, `staf-bantuan` | `/staf`; `/staf/pohon`; `/staf/cetak`; `/staf/blog`; `/staf/bantuan/{tree}` (the kit opens the support session first) | `staf` | L | 09 | |
| `reunions`, `reunions-bani` | `/trees/{tree}/reunions` (locked); `/trees/{tree:Bani Darmo}/reunions` | `demo` | L | 09 | |
| `share-mengenang` | `/share/{share}?p={person:H. Bapak Rahman}`, only if 09 Part D is built | — | L | 09 | |

Phase 10 adds no rows; it runs every row at `QA_PHASE=10`.

`/qa` (phase 00) takes `theme` (`light` | `dark`) and shows every primitive in every state; a phase that adds a
primitive adds it to `/qa` in the same commit. `/qa/tree` (phase 02) takes `tree` (`rahman` = Keluarga Besar Rahman,
`uji1` … `uji9`), `audience` (`member`: `/graph/` as the signed-in account; `public`: `/api/share/contoh-rahman/`,
Rahman only), `preset` (`full` | `compact` | `auto`, by width), `view` (a `TreeViewMode`), `start`, `selected`,
`centred`, `you` (display names; `you` = the share "Anda" tab), `folds` (`none`: nothing folds; or display names
separated by commas, folded by hand; written to `localStorage["silsilah_line_qa:folds"]`, with
`storageKey="silsilah_line_qa"`), `pending` (`1`, with `audience=member`: the tree's pending change requests are drawn as
ghosts through `buildGhosts`), `k` (camera scale) and `theme`; it renders `TreeView` full-bleed with no other chrome and
one visually hidden `h1` ("Pohon keluarga {tree}"), so its rows need no `one-h1` skip. `qa-tree-600` keeps every fold open
because the 600-person acceptance and culling need all the cards.

### 9.6 Checks and enforcement (`frontend/qa/enforce.mjs`)

A check runs on every gate route unless the route skips it; `ENFORCE_FROM` is the first phase in which a problem
is a `FAIL`; before it, the same problem is a `WARN`.

Static (inside `npm test`; without `QA_PHASE`, as in CI, violations in `LEGACY_FILES` are printed as warnings and
the test passes; violations elsewhere fail):

| Id | File | Rule | ENFORCE_FROM |
|---|---|---|---|
| `palette` | `lib/palette.test.mjs` | every pair of §3.9 and §12.7 from the hexes in `app/tokens.css` meets 4.5 (text), 3.0 (graphics), 4.5 (tree lines); a new token pair is added in the same change (§3.8 rule 8) | 00 |
| `tokens` | `lib/tokens-lint.test.mjs` | every `var(--x)` and custom-property declaration in `app/`, `components/`, `lib/` (CSS and TSX) is declared in `app/tokens.css`, or, until 10, in `app/tokens-legacy.css` or `LEGACY_LOCAL` (phase 10 deletes both branches from the test) | 00 (legacy names until 10) |
| `ui-rules` | `lib/ui-rules.test.mjs` | §2.6, rule ids `uppercase` `tracking` `gradient` `brass` `italic` `font-size` `motion-literal` `important` `to-locale` `media` `radius` `shadow` `layout-animation` `dashoffset` `hex` `emoji` `anim-lib` `count-up` `loops` (only `skel` and a spinner loop) | 00, per `LEGACY_FILES` |
| `register` | `lib/register.test.mjs` | no "kamu"/"-mu" (spec-pages §0.6 regex), "penonton" or the bare word "editor" in an Indonesian string of the dictionaries and `lib/landing-copy.ts` (§11.16); from 06 its landing test reads from `const copyId` to `const copyEn` (06 Task 8 makes that edit) | 00 (`landing-copy.ts` from 06) |
| `format` | `lib/format.test.mjs` | every row of the §4.7 table, en dash and "± " rules, month tables, `relative` with a fixed `now` | 00 |
| `errors` | `lib/errors.test.mjs` | every code of §6.4 maps to a key present in both dictionaries | 00 |
| `tree-layout` | `lib/tree-layout.test.mjs` | `docs/redesign/reference/engine/tree-layout.test.mjs` with imports fixed (`./tree-layout.ts`, `./test-fixtures/*.mjs`) | 02 |
| `lineage` | `lib/lineage.test.mjs` | `docs/redesign/reference/engine/lineage.test.mjs` with imports fixed, plus the §12.15 tests of `02-tree.md` Tasks 2 and 11: §12.11-§12.15 (co-parents, no islands, folding, pending people, automatic folds, pills) | 02 |
| `card-fit` | `lib/card-fit.test.mjs` | the fit cases of `docs/redesign/reference/kit/tools/fit.test.mjs` against `tableMeasure` (§12.2, §12.3, §12.12) | 02 |
| `tree-lines` | `lib/tree-lines.test.mjs` | crossings, casings and the path patch (§12.4, §12.12); no chip, tab or pill covers a line that is not its own, no pill on a pill or a card, over every fixture | 02 |
| `kin-path` | `lib/kin-path.test.mjs` | hand cases from spec-kinship §6.4 and spec-share §7 item 6 (05); from 08 also deep equality with every case of `backend/people/kinship/cases.json` | 05 |

Phase 02 also adds `lib/ranks.test.mjs`, `lib/tree-words.test.mjs`, `lib/tree-camera.test.mjs` and
`lib/card-fit.kit.test.mjs` (the ports equal `docs/redesign/reference/kit/tree-draw.mjs`, which it imports); plain tests,
no `ENFORCE_FROM` entry. So are these: 00 `layers`, `motion`, `theme`; 03 `panel-family`, `notices`; 04 `composer`,
`person-search`, `birth-order`, `quick-names`, `i18n-editor`, `changes`, `undo`, `save-retry`, `guided`; 05 `og-tokens`,
`i18n-parity`, `login-next`, `family-title`, `share-seen`, `kin-words`, `share-list`, `pay-words`; 06 `prices`, `landing-copy`,
`landing-fixture`, `legal`; 08 `share-panel`, `family-rules`, `family-tab`, `gedcom`, `composer-cues`.

A phase adds `lib/<module>.test.mjs` for each pure module it creates (e.g. `composer`, `person-search`,
`birth-order`, `family-title`, `history`); the glob picks them up.

`LEGACY_FILES` (path suffix with route-group segments ignored → first phase in which its `ui-rules` and `tokens`
violations fail): `app/globals.css` 10; `components/landing/landing.css` 06; `components/blog/blog.css` 09;
`components/staff/staff.css` 09; `lib/og-image.tsx` 05; `app/share/[token]/opengraph-image.tsx` 05;
`app/opengraph-image.tsx`, `app/twitter-image.tsx`, `app/en/opengraph-image.tsx`, `app/en/twitter-image.tsx` 06;
`app/blog/[slug]/opengraph-image.tsx` 09; `lib/landing-copy.ts` (register) 06.
`EXEMPT` (permanent): `app/tokens.css` (it declares the values), `lib/og-tokens.ts`, `app/global-error.tsx` (literal
light palette, last resort), `components/brand/**` (the mark's literal colours, §6.2), `**/*.test.mjs`,
`lib/test-fixtures/**`, `qa/**`.

Browser (inside `npm run qa`):

| Id | What it asserts | Source | ENFORCE_FROM |
|---|---|---|---|
| `boot` | each route answers its expected status, no uncaught page error, no failed `/_next/` request | | 00 |
| `text-size` | no visible text under 14 px; inputs, selects, textareas, buttons ≥ 16 px, read on the control element itself. The 14 px tree text inside a fold pill or overview bar passes (`.fold-hit` and `.bar-hit` inherit 16; inside them `.fold-pill`, `.yr`, `.you` and the placeholder slot are 14) | §4.6, §8.4 | 00 |
| `targets` | every visible interactive element ≥ 48 × 48 on `phone` and ≥ 40 × 40 on `desktop`; links inside running text, disabled controls and anything inside `[inert]` excepted | §5.5 | 00 |
| `one-filled` | at most one `.btn-filled` standing whole in the window at any scroll position, outside an open `dialog` or modal sheet | §3.8 rule 1 | 00 |
| `axe` | axe-core: zero serious or critical violations (colour contrast included) | WCAG 2.2 AA | 00 |
| `one-h1` | exactly one `h1` | spec-pages §0.10 | 00 |
| `theme` | always-light routes keep `data-theme="light"` with `silsilah_theme=dark` stored (runs from 00 on `/`, `/en`, `/blog`, `/login`, `/join`, `/pay/patungan-rahman`, `/checkout/SIL-8F2KQ7`); app routes follow the key; the share tree follows `prefers-color-scheme` | §3.1 | 00 |
| `reduced-motion` | with `reducedMotion: "reduce"`, the screenshot at 50 ms equals the one at 1,500 ms | §7.2 rule 3 | 00 |
| `fonts` | on `/`, `/share/{share}`, `/trees/{tree}` (as `demo`) (from 00, whatever their route `from`): exactly two font preloads (Atkinson latin, Angka), none for Literata or latin-ext; digits render in the Angka face | §4.2, §4.3 | 00 |
| `copy` | in Indonesian sessions no visible raw i18n key, `{"`, `Change \d+:`, `undefined`, `NaN`, `[object Object]`, "Loading", "Penonton", or an automatic "Alm."/"Almh." | §11.16, §11.18 | 00 |
| `noindex` | every `NOINDEX_PATHS` route sends `X-Robots-Tag: noindex, nofollow, noarchive`; landing, blog and legal routes do not | CLAUDE.md, §11.23 | 00 |
| `tree-lines` | every `.tree-svg path` stroke resolves to `--line`, `--path`, `--pending-edge` or `--border-control`; couple paths only `--line` or `--path`; strokes in `--bg` on `.line-couple-gap` and `.line-casing` are canvas-coloured erasures (the "=" gap of §8.3, the §12.4 casings) and pass; no line or card has opacity below 1 | §11.3 item 8 | 02 |
| `tree-names` | at k = 1 every drawn name is ≥ 14 px on screen; at k = 0.9 ≥ 14.4 px; Ikhtisar labels 14 px | §4.6, §8.6, §12.5 | 02 |
| `tree-commits` | `window.__silsilahQa.treeCommits` does not change during a 2 s pan | §8.6 | 02 |
| `budget-share` | the share route's JS ≤ 170 KB gzip | spec-share §5.4 | 05, once the row `share-cover` exists (WARN before) |
| `budget-landing` | `/`: JS ≤ 175 KB gzip, landing islands (`HeroTreeIsland`, `AuthState`, `Dock`) ≤ 10 KB, 0 bytes from `lib/i18n*`, CSS ≤ 20 KB; `○ /` and `○ /en` in the build output; no `no-store` | spec-landing F6, F7 | 06 (WARN 00-05) |
| `og` | OG PNGs 1200 × 630, ≤ 150 KB, flat background, digits in Literata (no slashed zero) | §9.1, §11.21 | 05 for share, join and pay cards; 06 for every card; a card is graded only once its route's own `opengraph-image.tsx` exists |
| `perf` | LCP, CLS and TBT of spec-share §5.4 and spec-landing §7 (median of 3, 4× CPU, 1.6 Mbps, 150 ms RTT) | | WARN only |
| `shots-size` | the phase's folder in `docs/redesign/shots/` is under 2 MB (printed by `--copy-shots`) | §9.3 | WARN only |

`tree-lines`, `tree-names` and `tree-commits` run only on pages that draw a tree (with `[data-tree-world]`; `tree-commits` also needs a pannable `[data-testid="tree-canvas"]`, owner ruling 22 Dec); on any other
route they report nothing (in phase 02 Parts A-C1 no gate row draws a tree).

### 9.7 Selectors the kit relies on (never renamed)

`.btn-filled`; `dialog[open]`; toasts `[role="status"]`, `[role="alert"]` inside `[data-testid="toasts"]` (00);
`[data-testid="qa-gallery"]` (00); `[data-tree-world]`, `[data-zoom-level]`, `[data-node]`, `[data-ref]`,
`[data-ghost]`, `[data-fold]`, `.tree-svg path`, `[data-testid="tree-canvas"]`, `[data-testid="zoom-bar"]`,
`[data-testid="legend-button"]`, `[data-testid="gen-rail"]`, `[data-testid="qa-tree"]`
(with `data-layout-nodes`, the layout's node count), `[data-family]` (one per line group), `.bar-hit` (Ikhtisar bars, which
carry `data-node`), `.tree-overlay` (Ikhtisar's screen-space labels, chips and fold pills) (02); `[data-testid="top-bar"]`,
`[data-testid="notice-row"]`, `[data-testid="person-panel"]`, `[data-testid="person-sheet"]` with
`data-detent="peek|half|full"`, `[data-testid="context-bar"]`, `[data-testid="sheet-add-footer"]`,
`[data-testid="inbox-button"]`, `[data-testid="inbox"]`, `[data-testid="more-button"]`, `[data-testid="search"]` (03); `[data-testid="composer"]`,
`[data-testid="composer-submit"]` (04); `[data-testid="share-cover"]`, `[data-testid="share-chip-row"]`,
`[data-testid="share-list"]`, `[data-testid="site-header"]` (05); `[data-testid="landing-hero"]`,
`[data-testid="hero-sentence"]` (06).

---

## 10. Docs

| File | Owner | Contract |
|---|---|---|
| `DESIGN.md` (repo root) | 09 | the binding design standard after the redesign: a copy of `docs/redesign/DESIGN.md` (`DECISIONS.md` with §11 and §12 folded into numbered sections 1-15; CLAUDE-SECTION Part 3 cites those numbers); `docs/redesign/DECISIONS.md` stays as the record |
| `docs/redesign/CLAUDE-SECTION.md` | the plan | the exact `CLAUDE.md` text, in parts applied by docs commits: `## Part 1 · Tree (phase 02 docs commit)` (§11.26 items for the custom renderer, the "Project structure" line `tree-view/ # wraps family-chart`, presets 34/64 full and 20/40 compact, Baca/Ikhtisar, fold safety and `keepOpen`, folding as phase 02 ships it (the list below this table), `/graph/` with ETag replacing "Tree view should lazy-load", rule M and brackets, privacy audiences and ranks, `people/rules.py` and the error contract, `/graph/` in "API shape", `Relationship.DATA_FIELDS` in the new-field checklist; it also edits "Key business logic": link rules, error contract, privacy of links, ranks); `## Part 2 · Data and cues (phase 08 docs commit)` (the kinship rule set of §11.15, `/family/` for the panel, the `kin` object, `twin_group` and `is_placeholder` in "Data model", `FIELD_LABELS` in the checklist, the `Relationship` model lines (precisions, `end_reason`, `nonbio_kind`, `one_link_per_pair`), the API lines of 05 and 08 and the `GATES` note; the same commit updates `PRD.md`'s parents-per-kind line, spec-kinship K20); `## Part 3 · UI, design and motion (phase 09 docs commit)` (the new section "UI, design and motion (every agent)" pointing to `DESIGN.md`, plus the route-group, landing and noindex lines, the intro pointer, blog and backoffice paths, the seeds and the `node --test` rule, `export_catalog`, and `NEXT_PUBLIC_QA` in "Production"); and `## Review rights (phase 04, inside the BE-5 commit)` (§11.27) |
| `docs/redesign/OWNER-INPUTS.md` | the plan | Part A "Decisions": items `A1` … `A24`, where `A{n}` is `DECISIONS.md` §10 #n with its default, each recorded as "accepted with the canvas, 20 Dec 2026" (not open; still changeable later, with the phase it affects). Part B "Values" (open) says in bold, as `README.md` does, that the legal and payment values must be supplied before phase 06 is merged, or production deploys stop until they are in. Its items: `B1` … numbered in this order: every `{{OWNER_…}}` placeholder of spec-pages §5 Q1-Q3 and §1.14, then `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `QRIS_IMAGE_URL`, `PAYMENT_WHATSAPP`, `NEXT_PUBLIC_SHOWCASE_SHARE_PATH`, `NEXT_PUBLIC_DEMO_SHARE_URL`, and last `B23` `{{OWNER_PAYMENT_METHODS}}` (added by 06). Between A and B stand `S1` … `S6`, smaller points settled by default (S6: 09 Part D is not built). Part C "Reviews": `C1` native-speaker check of regional call terms (§10 #17), `C2` legal review of the legal pages, `C3` real testimonials for `voices.items`. Part D: what the owner does in each phase |
| `docs/redesign/README.md` | the plan | one prompt per phase, or per part of a split phase (§1) |
| `docs/redesign/COVERAGE.md` | the plan | every DECISIONS and spec section → the task that builds it; a pointer, never a source |
| `docs/redesign/shots/NN/` | each phase | the JPEG screenshots of §9.3 |
| `docs/redesign/reference/` | the plan | never edited by an executor. Sources the phases copy or apply: `foundations/` (00, one patch per task or group of tasks), `backend/` (01, 04, 05, 08), `engine/`, `kit/` (02), `workspace/` (03), `editor/` (04), `share/` (05), `landing/` (06), `family/` (08), `qa-pass/{legacy-css,retired,shot-diff,sweep}.mjs` (10, run from `frontend/`) |

`CLAUDE-SECTION.md` Part 1 exists before phase 02 Part D2 starts. After that commit "family-chart" remains in `CLAUDE.md`
only in the line saying the app does not use it. Its folding text says (§12.13-§12.15): a fold belongs to a family and
hides every descendant, whoever the other parent is, and the fold above holds them; the partners of the people fold safety
keeps in view are never hidden; pending people are never folded or counted in "N anak"; automatic folds take candidates in
the engine's family order, keep only folds that make the tree narrower and none under another fold, and run again on the
people a fold hid when that fold opens (only folding by hand turns automatic folding off); fold pills never collide (the
later pill moves down its own stem); the default line starts from a founder by birth; Keturunan includes co-parents.

---

## 11. Ownership

### 11.1 Created by phase (later phases edit or consume only)

| Phase | Creates |
|---|---|
| 00 | `app/tokens.css`, `app/tokens-legacy.css`, `app/ui.css`, `app/fonts.ts`, `app/fonts/angka.woff2`; `lib/breakpoints.ts`, `lib/motion.ts`, `lib/format.ts`, `lib/locale.ts`, `lib/theme.ts`, `lib/errors.ts`, `lib/layers.ts`; primitives rows 1-19, 28-30, 33, 34 and `PageHeader`, `DateText`, `ErrorState`, `StateScreen`, `useExit`, `ThemeSync`; `components/brand/*`; `frontend/scripts/build_icons.py` and the §6.2 icon set in `frontend/public/` (`icon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, `email/wordmark.png`) and `manifest.webmanifest`; `/qa`; `frontend/qa/**` (Part B, except `enforce.mjs` and `dicts.mjs`); `lib/palette.test.mjs`, `lib/tokens-lint.test.mjs`, `lib/ui-rules.test.mjs`, `lib/register.test.mjs`, `lib/format.test.mjs`, `lib/errors.test.mjs`, `lib/layers.test.mjs`, `lib/motion.test.mjs`, `lib/theme.test.mjs`; `SQLITE_PATH`, the `seed_demo` rewrite and `people/demo_families.py` (Part B); every `error.*`, `status.*`, `theme.*`, `lang.label`, `gender.unknown`, `gender.empty`, `common.retry`, `common.learnMore`, `common.review`, `common.add`, `common.none`, `session.ended` key |
| 01 | K0-K2, K5-K13 backend (§6.1, §6.2, §6.5); `api.getGraph`, `listAll`; `TreeGraph`, `Coparent`, `RelationshipDataField`, `RELATIONSHIP_DATA_DEFAULTS`, `RELATIONSHIP_DATA_FIELDS`; `byName` |
| 02 | `lib/tree-layout.ts` (v2), `lib/ranks.ts`, `lib/card-fit.ts`, `lib/textmetrics.ts`, `lib/tree-lines.ts`, `lib/tree-words.ts`, `lib/gates.ts`, `lib/test-fixtures/*`; tree-view files of §5.3, `tree.css`; `/qa/tree`; `lib/tree-layout.test.mjs`, `lib/lineage.test.mjs`, `lib/card-fit.test.mjs`, `lib/card-fit.kit.test.mjs`, `lib/tree-lines.test.mjs`, `lib/ranks.test.mjs`, `lib/tree-words.test.mjs`, `lib/tree-camera.test.mjs`; the `lib/lineage.ts` exports of §4.2; CLAUDE-SECTION Part 1 commit |
| 03 | `components/workspace/*` of §5.2 (`Workspace`, `WorkspaceTopBar`, `AccountMenu`, `PersonPanel`, `PersonSheet`, `InboxPopover`, `ContextBar`, `SheetAddFooter`), `workspace.css`, `SearchField`, `PlanMeter` rewrite, `ThemeChoice`, `LanguageChoice`, `UpgradeSheet` restyle; routes `usulan` and `anggota` (first version); `lib/panel-family.ts`, `lib/notices.ts`, `lib/i18n-workspace.ts`; `meter.*`, `privacy.lockNote`, `search.placeholder` |
| 04 | `components/relative-composer/*`, `components/workspace/views/*`, `PersonPicker`, `DateInput`, `GenderChoice`, `GuidedStart` rewrite; `lib/composer.ts`, `lib/person-search.ts`, `lib/birth-order.ts`, `lib/undo.ts`, `lib/save-retry.ts`, `lib/form-draft.ts`, `lib/guided.ts`, `lib/i18n-editor.ts`, `parseDateInput`; K3, K4, BE-5, BE-6 |
| 05 | share files of §5.4, `ShareCover`, `Lightbox`, `SiteHeader` (`focused`); `lib/kin-path.ts`, `lib/kin-words.ts`, `lib/family-title.ts`, `lib/og-tokens.ts`, `lib/og-fonts/`, `lib/og-image.tsx` rewrite, `lib/i18n-join.ts`, `lib/i18n-auth.ts`, `lib/share-seen.ts`, `lib/share-list.ts`, `lib/join-server.ts`, `lib/pay-server.ts`, `lib/pay-words.ts`, `GATES.kinAffinal`; share, join and auth backend (§6.3); `backend/silsilah/emails.py`; login sub-routes; `lib/kin-path.test.mjs` |
| 06 | route groups and their layouts, `app/global-not-found.tsx`, legal routes, `components/landing/*` per §5.4, `PlanCompare`, `SiteHeader` (`public`) and `PublicHeader`; `lib/catalog.json`, `lib/catalog-data.ts`, `lib/prices.ts`, `lib/landing-fixture.ts`, `lib/legal-copy.ts`, `lib/legal.ts`; `export_catalog`; `frontend/scripts/check-owner-values.mjs` |
| 07 | pages of spec-pages §1 (except the structured Keluarga tab), `SiteHeader` (`app`), `/akun`; `FIELD_LABELS`, `lib/history.ts`, `lib/products.ts`, `lib/owner-values.ts` and the page modules of §4.2; `components/pages.css`, `useMe`, `Breadcrumbs`, `TreeState`; the copy of `app/(app)/error.tsx` and `app/global-error.tsx`; billing migrations, `PATCH /api/auth/me/` |
| 08 | K14-K19 backend; `api.getFamily`, `PersonFamily`; the modules of §4.2; `FamilyTab`, `CoParentQuestion`; the asuh, kembar and placeholder-person cues (`GATES` set true); CLAUDE-SECTION Part 2 commit |
| 09 | blog, staff and reunions redesign; `blog/opengraph-image.tsx`; `lib/blog-share.ts`, `lib/staff-format.ts`, `lib/reunion.ts`; the demo articles and reunions; `DESIGN.md`; CLAUDE-SECTION Part 3 commit |
| 10 | nothing new: deletes `tokens-legacy.css`, `globals.css` (rules still in use move to the surface files, app pages' to `components/pages.css`), the `lib/people.ts` format wrappers (`byName` and `fullName` stay), the legacy `BottomSheet` props, `PHONE_QUERY` of `lib/useMediaQuery.ts` and every legacy file still left |

Deletion rule for legacy files (`components/Modal.tsx`, `TopBar.tsx`, `Logo.tsx` (phase 00 makes it render the new
`Mark`), `ThemeToggle.tsx`, `LangToggle.tsx`, `components/person-detail/PersonDetailPanel.tsx`,
`components/person-form/GenderSwitch.tsx`, `lib/kinship.ts`): the phase that removes a file's last importer deletes
it in the same commit; phase 10 deletes whatever is left. Explicit deletions: `AddRelativeForm.tsx` (04),
`KinDemo.tsx` and `components/landing/Pricing.tsx` (06), `LangSwitch.tsx` and
`AuthLinks.tsx` (06), `components/proposals/ProposalsPanel.tsx`, `components/members/MembersPanel.tsx`,
`components/print/OrderPrintForm.tsx`, `components/relationship-calculator/RelationshipCalculator.tsx`, 05's `PayView.tsx` and
`PersonDetailPanel.tsx` (07), `RelativesTab.tsx`, `lib/kinship.ts` and `kinStruct` in `lib/share-family.ts` (08).

### 11.2 Never created by anyone

`family-chart` or any other tree library; a minimap (and `menu.minimap`); `FamilyOutline` and backend shape v2; "Putar
ulang"; hint chips on the tree and `silsilah_share_hint_zoom`; section reveal islands (`RevealOnce.tsx`,
`data-reveal`, sessionStorage `js-<name>`), `js-hero-v1`, `jejak:lastTrees`; command-palette actions, the
per-person "Mengenang" OG card (`/share/[token]/og/[personId]`) and `?p=` on the summary endpoint, unless the owner asks for
09 Part D (OWNER-INPUTS S6, default: not built; DECISIONS §11.31 calls them P2); Gratis
Pembaca proposing new people (§11.27); a stored marriage order (`rank_a`/`rank_b`), `type="milk"`, a `month` date
precision (§10 #14), `Tree.share_adoption_with_viewers`; a `wide` (1280) layout breakpoint in CSS; the spec
placeholder token names of §11.2's left column; `--dur-reveal`, `--dur-arrive`, `--ease-calm`, `--ease-settle`, `--dur-tap`;
any brass or gold token, class or colour; gradients, glow, glass, blur, italic, uppercase or tracked labels, type
under the §4.6 minimums, literal motion values in components (§2.6); `danger-primary` (a filled red button); the
"Klasik/Bersih" poster choice; routes `/syarat` and `/harga`; `lib/dates.ts` (its content is `lib/format.ts`);
`components/ui/Sheet.tsx` (`Dialog` is a sheet below 760); `PersonCombobox` (it is `PersonPicker`);
`content/legal/*.md`; `scripts/kin-check.mjs`, `scripts/kin-cases.json`, `frontend/scripts/perf-share.mjs` (their
jobs are `lib/kin-path.test.mjs` and the QA `perf` check); `register.test.ts`, `dates.test.ts`; ESLint, vitest,
`@playwright/test`, Tailwind, any animation library; `KIN_TERMS_V2` (it is `GATES.kinAffinal`).

---

## 12. Names this file chose (the sources were silent or disagreed)

| Item | Choice | Why |
|---|---|---|
| Phase order | 00 → 10, 10 last | the final pass removes the aliases (§2.4) and must follow every surface |
| Primitive rows 28-30, 33, 34 in phase 00 | §11.31 lists rows 1-19 | phases 02-05 need them before their own surfaces |
| Rows 20-26 paths | `components/tree-view/` and `components/workspace/` | they draw inside the tree or the workspace; repo feature folders |
| `app/fonts.ts` | font definitions file | spec-landing F6 splits the root layout into three; one loader call per font |
| `@layer fallback` for the next/font variables | in `tokens.css` | keeps them lint-visible (§11.2) while next/font always wins |
| `tokens-legacy.css`, `ui.css`, runtime group | file names | the alias block must be deletable in one step; primitives need classes `tokens.css` lacks; §11.2's lint needs declared runtime names |
| `lib/format.ts` function names | spec-pages §0.5 names | DECISIONS moves that module's content into `format.ts` |
| `lib/card-fit.ts`, `lib/tree-lines.ts`, `lib/tree-words.ts`, `lib/gates.ts`, `lib/ranks.ts` | module names | §12.12 names the port, not its home; the landing must render trees without the i18n runtime |
| `TreeScene` | server-safe renderer | §11.14 wants the engine output as static server HTML; print reuses it |
| `lib/textmetrics.ts`, `lib/test-fixtures/`, test files as `lib/*.test.mjs` | paths | `node --test` cannot import JSON without import attributes; §8.7 names `lib/tree-layout.test.mjs` |
| legacy deletion rule, `BottomSheet` legacy props | §11.1 | the person page, reunions and the share view still import legacy files after the phases that replace them |
| `lib/kin-path.ts` in 05, parity in 08 | ownership | spec-share owns `kin-path.ts`; `cases.json` arrives with K16 |
| `GATES.kinAffinal` | display gate | §10 #10 default and BOARDS §12 G7 |
| `PersonFamily` | type name | `Family` already exists in `lib/tree-layout.ts` |
| `common.learnMore` | key | spec-share's `common.more` would overwrite the existing "Lainnya" |
| `error.*` keys and the precedence of texts | rule codes from spec-kinship, auth from spec-share, statuses from spec-pages | spec-editor §6.7 and spec-pages §0.7 give different status texts; spec-pages owns `humanizeError` |
| `?sesi=berakhir` | query parameter | spec-pages and spec-share show the session banner but name no parameter |
| storage keys `silsilah_camera`, `silsilah_inbox_seen_{treeId}`, `silsilah_notice_{treeId}_{kind}`, `silsilah_composer_kind`, `silsilah_form_draft`, `silsilah_blog_viewed_{slug}` | names | specs describe these stores without names; §11.28 requires the prefix |
| migration numbers | §6.5 | K8 lands in phase 01 before K3 and K4 (phase 04) |
| `seed_demo` accounts, codes, share token, patungan token | §9.4 | BOARDS §12 G20 asks the plan to seed them; the QA kit needs fixed identifiers |
| `/qa`, `/qa/tree`, `NEXT_PUBLIC_QA`, `SQLITE_PATH`, ports 8200 and 3200 | QA names | phase 00 must have routes under the gate before any surface is rebuilt; the QA database must never be the dev database |
| routes `usulan` and `anggota` first created in 03 | ownership | §9.2 links to them from the workspace in phase 03; no dead links between merges |
| `lib/legal-copy.ts` + `lib/legal.ts` | legal copy | §11.23 adopts spec-pages' `{{OWNER_}}` model and voids spec-landing's file-based gating |
| `backend/silsilah/emails.py` `send_email` | email helper | §11.22 asks for one template used by several phases |
| `frontend/scripts/build_icons.py` | path | root `scripts/` falls under the shared-VPS rule |
| `kinTerm`, `kinDetailLine`, `kinAnswer`, `kinCallTerms` | function names | avoid clashing with legacy `kinLabel` and `kinSentence` |
| exports of `lib/locale.ts`, `lib/theme.ts`, `lib/layers.ts`, `lib/errors.ts` (beyond `humanizeError`), `lib/motion.ts` (beyond §7.1's four names), `lib/breakpoints.ts` (`WIDE`, `MQ`, `useBreakpoint`) | export names | the specs name the modules and a few exports only |
| primitive props | `variant`, `size: 48 \| 40 \| 56`, `reason`, `detent`, … | taken from `docs/redesign/reference/kit/recipes.mjs` options so the app matches the canvas recipes |
| `TreeViewProps`, `TreeCameraHandle`, `TreeSceneProps`, `openComposer`, `PanelView` | interfaces | phases 03-07 consume the tree and the workspace; spec-editor gives behaviour, not props |
| QA check ids, route ids, `data-testid`s, `window.__silsilahQa` | QA names | the kit and every phase file must agree on them |
| part branches of split phases (§1) | branch names | one session and one PR per part |
| `data-fold="{familyKey}"` | attribute | a fold belongs to a family (§12.13); one person can head two folded families |
| owner of the generated trees: `surya` | seed account | no board names one, and Dewi must not own them (BOARDS §1.8) |
| `lib/owner-values.ts` | module | the app shows four of the owner's values; importing `legal-copy` would pull the legal texts into its bundle |
| `--copy-shots` | QA command | screenshots in git stay under 2 MB per phase |
