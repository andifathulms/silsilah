# Silsilah frontend: visual system and CSS architecture audit

Stage: system audit (read-only). Date: 2026-12-13.
Repo: `frontend` (Next.js 16.4.6, React 19.3.1, lucide-react 0.460.0, qrcode 1.5.4; **no CSS framework, no CSS modules, no `@layer`, no animation library**).
Nothing in the repo or in the sibling repos was modified (`git status` still shows only the pre-existing `?? frontend/AGENTS.md`).

Files read in full: `app/globals.css` (2,844 lines), `components/landing/landing.css` (292), `components/staff/staff.css` (259), `components/blog/blog.css` (139), `app/layout.tsx`, `components/Logo.tsx`, `public/icon.svg`, `public/manifest.webmanifest`, `lib/og-image.tsx`, `components/ThemeToggle.tsx`, `components/ui/{BottomSheet,Feedback,Menu,Tabs}.tsx`. Also read for context: `components/tree-view/TreeView.tsx` (camera, cards, links), `lib/tree-layout.ts` (constants), `components/Modal.tsx`, `components/TopBar.tsx`, `components/Providers.tsx`, `components/billing/PlanMeter.tsx`, `components/relationship-form/BirthOrderForm.tsx`, `components/landing/KinDemo.tsx`, `app/login/page.tsx` (TreeArt), `app/error.tsx`, `app/global-error.tsx`, `lib/useMediaQuery.ts`, `public/*.png`, the Next font docs (`node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md`) and font data (`node_modules/next/dist/compiled/@next/font/dist/google/font-data.json`), and (read-only, for workspace conventions) `nusantara-academy/DESIGN.md` §2–5 and `dearguest/frontend/src/brand/brand.css`.

## Reproducible scripts (all in `docs/redesign/audit/`)

Run each as `python3 -I <script> frontend`:

| Script | Output | What it does |
|---|---|---|
| `tokens.py` | `tokens.out.md` | Every custom property, light/dark value, definition line, `var()` reference counts in CSS and TSX, unused and undefined vars |
| `contrast.py` | `contrast.out.md` | WCAG 2.x ratios for ~145 real text/UI pairings in both themes, resolving tokens from the CSS, compositing rgba surfaces over their backdrop and evaluating `color-mix()` |
| `props.py` | `props.out.md` | Font-size, weight, line-height, letter-spacing, family, radius, shadow, z-index, gap/padding/margin, transition/animation inventories |
| `colors.py` | `colors.out.md` | Literal colours outside the token blocks (CSS) and in TS/TSX; inline `style={{}}` counts |
| `dupes.py` | `dupes.out.md` | Selectors defined twice per media context, overridden properties, `!important`, patch-zone re-styles, specificity |
| `dead.py`, `dead2.py` | `dead*.out.md` | CSS class names with no reference in TS/TSX (then hand-verified with grep, see §5.6) |
| `orphans.py` | `orphans.out.md` | `className` tokens with no CSS rule anywhere |
| `icons.py` | `icons.out.md` | lucide icons imported, sizes and stroke widths |
| `arch.py` | `arch.out.md` | Rules/declarations per file, single-line rules, the "reset tax" rules, patch-zone section list |
| `cvd.py` | (stdout) | Colour-vision-deficiency simulation (Machado 2009) + CIEDE2000 for the two gender colours |
| `candidates.py` | `candidates.out.md` | Validated replacement values for every failing token (used in §9.3) |

---

## 0. At a glance

| Measure | Value |
|---|---|
| CSS files / lines | 4 / 3,534 (globals 2,844; landing 292; staff 259; blog 139) |
| Rule blocks / declarations | 1,602 / 5,815 (globals: 1,052 / 3,949) |
| Single-line rules | globals 844 of 1,052 (237 with 4+ declarations); landing 227/232; staff 217/217; blog 100/101 |
| Custom properties | 82 (75 in globals `:root`, 48 of them overridden in dark; 5 `--lp-*`; 1 `--bo-side`; 1 local `--c`) |
| Defined but never used | 7: `--forest-900`, `--forest-800`, `--cream`, `--parchment`, `--input-glass`, `--grad-forest`, `--t-3xl` |
| Referenced but never defined | `--font-mono` ×3, `--shadow-md` ×1 (fallbacks hide it) |
| Literal colours outside token blocks | 107 in CSS (globals 48, landing 27, staff 20, blog 12) + 38 in TS/TSX |
| Distinct golds in use | ~10 (`#8a6420 #d9b467 #c19a45 #c9a24f #b8954a #d8b566 #e0c079 #e0b84c #ebcd8b #f6eedb`, plus tints) |
| Distinct greens in use | ~25 (forest ramp ×2 themes, fills, three hero stops, four deep-band greens, gender green, OG greens) |
| Font-size declarations | 268 token, 74 literal or `clamp()`; 172 of 268 token sizes (64%) are 13px or smaller |
| Distinct spacing atoms (padding/margin/gap) | 78, with no spacing tokens |
| Radius declarations | 158 token, 58 literal or mixed (27%) |
| z-index values | 17 distinct, no scale |
| Width breakpoints | 13 distinct `max-width` values in CSS + 2 in JS |
| Selectors defined twice in the same context | 21 |
| `!important` | 7 |
| Rules that only undo the global `button` look | 45 |
| "Patch zone" appended at the end of globals.css | lines 2162–2844 = 684 lines (24% of the file) |
| Verified dead CSS | 9 blocks (~40 lines), see §5.6 |
| Keyframes / transition declarations | 14 / 29; 150 ms used 35 times out of 66 timings |
| Exit animations | 1 (the share cover). Modals, menus, sheets, palette and toasts all vanish instantly |
| Touch pinch-zoom on the tree | **none**: `touch-action: none` + a single-pointer pan handler |
| lucide icons | 113 distinct across 59 files; 13 different pixel sizes; 292 of 299 at the default stroke 2 |

Top contrast failures (detail in §1.4): tree parent lines 1.73:1 light / 2.29:1 dark; control borders 1.57:1; focus ring 1.51:1 light / 2.03:1 dark; placeholder 3.44:1; avatar initials 3.65–4.05:1; deceased card vs canvas 1.04:1; dark-mode white-on-light-green chips 2.01–2.54:1; share-cover and auth-hero secondary text 3.16–3.84:1; brass `--gold-500` used as text 2.60–2.63:1.

---

## 1. Token inventory

### 1.1 Where tokens live, and how theming works

- Light tokens: `app/globals.css:8–110` (`:root`). Dark: `app/globals.css:115–174` (`:root[data-theme="dark"]`, which also sets `color-scheme: dark` at :116). The light theme never declares `color-scheme: light`.
- `components/landing/landing.css:5–18` adds `--lp-deep`, `--lp-deep-2`, `--lp-on-deep`, `--lp-on-deep-soft`, `--lp-on-deep-line` for both themes (loaded only via `Landing.tsx:21` and `BlogChrome.tsx:5`).
- `components/staff/staff.css:126–127` defines `--bo-side` on `.bo` (`#0f3d2b`) and `:root[data-theme="dark"] .bo` (`#0b1a12`).
- `--c` is a local "person colour" variable set on `.avatar` (:523) and variants (:540–542, :810), `.profile-photo` (:987, :1000–1001), `.sp-portrait` (:2503, :2510–2511) and `.sp-chip-av` (:2543, :2548–2549).
- `--row` is set inline from `TreeView.tsx:886` and `:939` (share page only) to stagger the reveal.
- Theme switch: `app/layout.tsx:58–64` runs an inline script before paint: `localStorage.getItem('silsilah_theme')`, else `matchMedia('(prefers-color-scheme: dark)')`, and always writes `data-theme` on `<html>`. `components/ThemeToggle.tsx:14–24` flips the attribute and stores `"light"|"dark"`; labels "Switch to light theme" / "Switch to dark theme"; icons `Sun`/`Moon` at 18px. The swap is instant, with no transition.
- Fonts: next/font puts `--font-display` (Fraunces) and `--font-body` (Inter) on `<html>` (`layout.tsx:9–20`, `:56`).
- Browser chrome: `viewport.themeColor: "#14503a"` (single value, `layout.tsx:44`); manifest `theme_color` `#14503a`, `background_color` `#f3ede2`.

### 1.2 Complete table

"CSS refs" counts `var(--x)` occurrences across the four CSS files; TSX refs are 0 for every token (components never read tokens directly; the only TSX custom property is `--row`).

**Brand: evergreen ramp.** Used as text, link, border and icon colours, so the ramp is *inverted* in dark (900 is the lightest there).

| Token | Light | Dark | Purpose / main users | CSS refs |
|---|---|---|---|---|
| `--forest-900` | `#0a2a1e` | `#d7efe2` | **unused** | 0 |
| `--forest-800` | `#0f3d2b` | `#b5e0c9` | **unused** (the same hex is hard-coded as `--lp-deep` and `--bo-side`) | 0 |
| `--forest-700` | `#16563d` | `#8ccfac` | Strong brand text: `.brand` wordmark, `.badge.forest`, active segments/tabs (`.tree-focus button.active`, `.segmented button.active`, `.lang-toggle button.active`, `.seg-switch button.on`), `.status-pill.paid`, `.plan-badge.keluarga`, `.date-chip-m`, `.cr-new`, `.claim-strip.mine`, `.code-text`, `.big-code-text`, `.pd-rel`, `.tree-ghost-add`, `.tree-node-family`, `.share-cta`, `.kin-cta` | 26 |
| `--forest-600` | `#1d7150` | `#7cc6a1` | Links (`a` :214), `.brand-logo` (:426), `.link-btn`, `.pd-add`, `.pd-open`, `.empty-icon`, `.plan-icon`, `.birth-order-n`, landing accents (`.lp-h1 em`, `.lp-term-word`, `.lp-stat`, `.lp-feat-icon`, step numerals, plan ticks), blog (`.bl-chip[aria-current]` **fill**, `.bl-prose a`, TOC current), staff charts (`.st-bars`, `.bo-chart .line`) | 58 |
| `--forest-500` | `#2c9068` | `#5fb38a` | Focus/selection strokes: `input:focus` border (:343), `.tree-node.selected` border + 22% ring (:712–713), `.tree-node:focus-visible` (:716), `.tab.active` underline (:1046), `.meter-bar i`, `.plan-card.featured`, check icons in plans, `.print-option.on`, `.tree-add:focus-visible` | 19 |
| `--forest-400` | `#58ad86` | `#4c9d77` | Hover borders (`.tree-card-new:hover`, `.suggest-chip:hover`, `.place-chip:hover`, `.merge-card.active`, `.birth-order-list li.lifted`), `.tree-node-family` border, light-theme toast success icon | 10 |
| `--forest-tint` | `#e4efe8` | `#1a2f25` | Soft green fill: badges, active segments, `.empty-icon`, `.plan-icon`, `.claim-strip.mine`, `.cr-new`, `.big-code-text`, `.lp-demo-answer`, `.lp-msg.me`, `.lp-hero::before` glow, `.bl-share-end`, `.st-thumb`, `.bo-chart .area` | 32 |

**Brand fills.** These stay deep in both themes so white text passes.

| Token | Light | Dark | Purpose | CSS refs |
|---|---|---|---|---|
| `--accent-fill` | `#16563d` (= forest-700 light) | `#23764f` | `button.primary`, `.tree-add`, `.chip-btn.on`, `.chip-choice button.on`, `.pf-toggle` on, `.merge-card.active .merge-card-tag`, `.lp-plan-pop`, `.join-match.on` border; also the dark toast success icon (:1965) | 11 |
| `--accent-fill-hover` | `#1d7150` (= forest-600 light) | `#2a8a5d` (lighter than rest state) | primary and `.tree-add` hover (also referenced by the unused `--grad-forest`) | 3 |
| `--on-accent` | `#ffffff` | (not overridden) | text on accent fills | 6 |

**Accent: antique brass.** Comment at :23: "600 is text-safe (4.9:1), 400/500 are fills".

| Token | Light | Dark | Purpose | CSS refs |
|---|---|---|---|---|
| `--gold-600` | `#8a6420` | `#d9b467` | Gold text: `.eyebrow` (:509), `.badge.owner`, `.role-owner`, `.status-pill.pending` (sic: brass, not `--pending`), `.plan-badge.paguyuban`, `.plan-note`, `.occasion-*`, `.locked-feature*`, `.tree-add.locked`, `.heritage-kind`, `.rel-term`, `.remember-n`, `.lifeline-icon`, `.diff-arrow`, `.tree-gen b`, `.lp-risk`, `.lp-demo-term span`, `.lp-save` | 36 |
| `--gold-500` | `#c19a45` | `#c9a24f` | Fills/strokes: `.timeline-dot`, `.meter.near`, `.cr-note`/`.fact-alternative` left border, `.mm-view`, `.sp-timeline` dots, `.bl-prose li::marker`/blockquote border, `.lp-pulse`, `.lp-strip-item` dot, `.lp-msg-card` border, `.bo-sev.warn`; **also used as text** by `.st-state.scheduled` (staff.css:39) and `.support-flag` (globals.css:2689) | 30 |
| `--gold-400` | `#d8b566` | `#e0c079` | `--grad-gold` start, on-dark accents (`.hero-accent`, `.brand-lockup .on-dark`, `.brand-gloss`, `.lp-priv .eyebrow`, `.lp-final em`, footer logo, staff brand, `.bo-badge` fill, active staff-link inset bar), `.print-head` rule, founder ring (:2583), `.sp-notes` rule | 19 |
| `--gold-100` | `#f5ecd6` | `#30281a` | Warm tint fill: `::selection`, `.badge.owner`, `.rel-result`, `.suggest-box`, `.kin-card`, `.plan-badge.paguyuban`, `.status-pill.pending`, `.locked-feature`, `.tree-add.locked`, `.tree-fold`, `.sp-head` (deceased), `.share-dead-icon`, `.lp-pag`, `.lp-save` | 26 |
| `--gold-border` | `#e8d9ad` | `#57481f` | Borders of the gold tints | 12 |

**Neutrals and text.**

| Token | Light | Dark | Purpose | CSS refs |
|---|---|---|---|---|
| `--cream` | `#faf9f5` | `#141b16` | **unused** | 0 |
| `--parchment` | `#f2f0ea` (= `--surface-2`) | `#18201a` | **unused** | 0 |
| `--sand` | `#ebe7dd` | `#232d26` | `.badge` fill, `.person-chip-main:hover`, `.add-row` press (dead), `.pd-skeleton` shimmer | 4 |
| `--ink` | `#1b1f1a` | `#e9eee6` | Primary text; toast background (inverted); `.st-tab[aria-selected]` fill | 62 |
| `--ink-soft` | `#454b43` | `#c3cbbf` | Secondary text, labels, ghost buttons | 76 |
| `--muted` | `#696459` | `#9aa496` | Tertiary text, icons, meta (comment :37 says "4.9:1 on --bg (v1 was 3.3:1)"; measured 5.39:1) | 98 |
| `--placeholder` | `#8f8a7e` | `#727c70` | `input::placeholder` only | 1 |
| `--danger` | `#b0412a` | `#ec8b72` | Errors, destructive text, `.danger-solid` fill, `.meter.full` | 25 |
| `--danger-soft` | `#f8e6e0` | `#3a221c` | Error tint | 10 |
| `--danger-border` | `#ecc5b9` | `#5c3328` | Error border | 3 |
| `--pending` | `#9a5a00` | `#f0b45a` | Proposals waiting for review ("amber, distinct from brass", :42): `.ws-proposals`, `.cr-banner b`, pending node border/sub, pending link stroke, counters | 16 |
| `--pending-tint` | `#fff3dc` | `#33260f` | Pending fill | 11 |
| `--pending-border` | `#e9c37a` | `#6e5320` | Pending border | 9 |

**Surfaces.**

| Token | Light | Dark | Purpose | CSS refs |
|---|---|---|---|---|
| `--bg` | `#f6f5f0` | `#0f1411` | Page and tree canvas | 20 |
| `--surface` | `#ffffff` | `#171e1a` | Cards, nodes, panels, menus, modals | 83 |
| `--surface-2` | `#f2f0ea` | `#1e2722` | Inset fills, hover, deceased node fill | 66 |
| `--surface-raised` | `rgba(255,255,255,0.94)` | `rgba(28,37,32,0.94)` | Floating canvas chrome (`.tree-float`, `.tree-line`, `.tree-gen`) | 3 |
| `--border` | `#e6e2d8` | `#2a352e` | Dividers and every card/node edge | 120 |
| `--border-strong` | `#d4cec0` | `#3a473f` | Button/input/select borders, dashed deceased/ghost borders, sheet handle, toggle-off track | 38 |
| `--topbar-bg` | `rgba(255,255,255,0.86)` | `rgba(18,25,21,0.86)` | App bar and landing nav (with `saturate(1.4) blur(14px)`) | 2 |
| `--input-bg` | `#ffffff` | `#141a17` | Inputs | 1 |
| `--input-glass` | `rgba(255,255,255,0.94)` | `rgba(26,35,30,0.94)` | **unused** | 0 |
| `--overlay` | `rgba(14,22,18,0.45)` | `rgba(0,0,0,0.6)` | Modal scrim (+ `blur(3px)`) | 1 |
| `--canvas-dot` | `rgba(27,31,26,0.08)` | `rgba(233,238,230,0.07)` | Dot grid on `.ws-canvas` (20px) and `.lp-demo-canvas` (16px) | 2 |

**People and tree links.**

| Token | Light | Dark | Purpose | CSS refs |
|---|---|---|---|---|
| `--person-male` | `#3f7d68` | `#6fb39a` | Avatar ring/initials (comment :60: "used for avatar rings only, never as a node fill"), minimap, landing demo fills | 6 |
| `--person-female` | `#b0664c` | `#d99178` | Same; also `.lp-msg-who` text | 7 |
| `--person-neutral` | `#7d786c` | `#9aa496` (= `--muted` dark) | No gender | 5 |
| `--link-parent` | `#c4bca9` | `#45534a` | Parent-child family lines, 1.5px (:680); `.tree-fold::before` | 3 |
| `--link-couple` | `#c19a45` (= gold-500) | `#b8954a` | Couple line, 2px (:679) | 2 |
| `--link-hi` | `#1d7150` (= forest-600) | `#7cc6a1` | Selected/hovered lines, 2.25px | 3 |

**Effects, elevation, shape, type, layout, motion.**

| Token | Light | Dark | Purpose | CSS refs |
|---|---|---|---|---|
| `--grad-hero` | `radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)` | (none) | `.auth-hero`, `.share-cover` (also copied by hand into three OG images) | 2 |
| `--grad-gold` | `linear-gradient(135deg, var(--gold-400), var(--gold-500))` | follows tokens | `button.gold`, `.place-bar-fill` | 2 |
| `--grad-forest` | `linear-gradient(135deg, var(--accent-fill-hover), var(--accent-fill))` | follows tokens | **unused** | 0 |
| `--shadow-sm` | `0 1px 2px rgba(20,30,24,0.06)` | `0 1px 2px rgba(0,0,0,0.4)` | Default on every `button`, cards, nodes | 18 |
| `--shadow` | `0 8px 24px -12px rgba(20,30,24,0.22), 0 1px 2px rgba(20,30,24,0.06)` | `0 10px 28px -12px rgba(0,0,0,0.7), 0 1px 2px rgba(0,0,0,0.4)` | Hover/featured | 11 |
| `--shadow-lg` | `0 24px 56px -20px rgba(10,30,22,0.32), 0 4px 12px -6px rgba(10,30,22,0.12)` | `0 28px 60px -20px rgba(0,0,0,0.8), 0 6px 16px -8px rgba(0,0,0,0.5)` | Panels, menus, modals, toasts, FAB | 11 |
| `--ring` | `0 0 0 3px rgba(29,113,80,0.28)` | `0 0 0 3px rgba(124,198,161,0.32)` | The focus indicator for buttons, links and inputs | 7 |
| `--r-xs` / `--r-sm` / `--r` / `--r-lg` / `--r-xl` / `--r-full` | `6px` / `8px` / `12px` / `16px` / `22px` / `999px` | (none) | Comment :80: "controls 8, cards 16; pills only for chips/badges" | 12 / 44 / 33 / 28 / 5 / 44 |
| `--t-2xs` … `--t-4xl` | `0.6875rem` (11) / `0.75rem` (12) / `0.8125rem` (13) / `0.9375rem` (15) / `1rem` (16) / `1.125rem` (18) / `1.375rem` (22) / `1.75rem` (28) / `2.25rem` (36) / `2.75rem` (44) | (none) | Comment :88: "1.25 scale on a 16px base. Use these, not ad-hoc sizes." | 23 / 61 / 98 / 55 / 4 / 16 / 18 / 8 / **0** / 1 |
| `--font-serif` | `var(--font-display), "Iowan Old Style", Palatino, Georgia, serif` | | Display | 39 |
| `--font-sans` | `var(--font-body), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` | | UI | 26 |
| `--content-max` / `--gutter` / `--appbar-h` | `1200px` / `clamp(1rem, 4vw, 2rem)` / `56px` | | Layout | 2 / 4 / 3 |
| `--ease` / `--ease-out` | `cubic-bezier(0.4, 0, 0.2, 1)` / `cubic-bezier(0.16, 1, 0.3, 1)` | | The only motion tokens; no durations | 41 / 17 |

**Area-local tokens.**

| Token | Light | Dark | Purpose | CSS refs |
|---|---|---|---|---|
| `--lp-deep` | `#0f3d2b` | `#102a1f` | Landing privacy band, final CTA, blog CTA band | 5 |
| `--lp-deep-2` | `#0b2a1e` | `#0a1c14` | Landing footer | 1 |
| `--lp-on-deep` | `#eef4ef` | `#e9eee6` | Text on deep bands | 12 |
| `--lp-on-deep-soft` | `#b9cfc2` | `#9fb8a9` | Secondary text on deep bands | 10 |
| `--lp-on-deep-line` | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.1)` | Lines on deep bands | 2 |
| `--bo-side` | `#0f3d2b` (on `.bo`) | `#0b1a12` | Staff sidebar | 2 |

The raw machine output (definition lines, files per token) is in Appendix A.

### 1.3 Token hygiene

1. **Seven unused tokens**: `--forest-900`, `--forest-800`, `--cream`, `--parchment`, `--input-glass`, `--grad-forest`, `--t-3xl`.
2. **Aliases written as duplicate hex values instead of `var()`**, so a palette change needs several edits: `--parchment` = `--surface-2` (`#f2f0ea`); `--accent-fill` = `--forest-700` (`#16563d`); `--accent-fill-hover` = `--forest-600` = `--link-hi` (`#1d7150`); `--link-couple` = `--gold-500` (`#c19a45`); `--person-neutral` dark = `--muted` dark (`#9aa496`); `--lp-deep` = `--forest-800` = `--bo-side` (`#0f3d2b`); `--lp-deep-2` `#0b2a1e` vs `--forest-900` `#0a2a1e`.
3. **Undefined variables hidden by fallbacks**: `var(--font-mono, ui-monospace, Menlo, monospace)` at :2433, :2453, :2461; `var(--shadow-md, 0 6px 18px rgba(20, 30, 24, 0.12))` at :2830.
4. **Pointless fallbacks on defined tokens** (written without checking the token block): `var(--gold-border, var(--gold-500))` and `var(--gold-100, #f6eedb)` at :2692–2693; `var(--t-xl, 1.4rem)` at :2818.
5. **Missing roles**: no spacing scale; no z-index scale; no duration tokens; no **control-border** token that meets 3:1 (`--border-strong` serves both dividers and input edges); no **focus colour** (the ring is a 28% alpha shadow); no "on-deep" set for the app (the hero, share cover and lightbox use literals: `#eef4ef`, `rgba(238,244,239,α)` with α = .6, .62, .66, .7, .72, .82, .85, plus `#e0c079`, `#f5ecd6`, `#ebcd8b`); no success token (forest doubles as success); no icon-size or control-height tokens.
6. **Dark ramp inversion.** Numeric names are not lightness: in dark `--forest-400` (`#4c9d77`) is darker than `--forest-500` (`#5fb38a`). Treat the ramp as roles ("text-strong, text, focus, hover-border"), not as a scale.
7. **The header promise is broken.** globals.css:4–5 says *"Every color is a token; components never hard-code a color that only works in one theme."* §5.5 and §6 list the violations (print sheet `#fff`, select chevron `#696459`, white text on `--forest-600` chips, toast icon).
8. **The brass "pending" ambiguity.** `--pending` exists (amber), but `.status-pill.pending` (:2065) uses brass (`--gold-100`/`--gold-600`), so "payment pending" and "proposal pending" use two different colour families.

### 1.4 WCAG contrast (both themes)

Script: `contrast.py`; the full table of ~145 pairs is Appendix B. Thresholds: body text 4.5:1; large text (≥24px, or ≥18.66px bold) 3:1; UI/graphics 3:1 (WCAG 1.4.11). Alpha surfaces are composited over `--bg`. `color-mix()` avatars are mixed exactly as the CSS does (14% of the gender colour into `--surface`).

**Passes worth keeping (light / dark):**

| Pair | Light | Dark |
|---|---|---|
| ink on bg / surface | 15.30 / 16.70 | 15.81 / 14.42 |
| ink-soft on bg / surface | 8.22 / 8.97 | 11.18 / 10.20 |
| muted on bg / surface / surface-2 | 5.39 / 5.89 / 5.17 | 7.20 / 6.57 / 5.94 |
| forest-700 on bg / forest-tint | 7.91 / 7.32 | 10.31 / 7.88 |
| forest-600 (links) on bg / surface | 5.45 / 5.95 | 9.26 / 8.45 |
| gold-600 on bg / surface | 4.90 / 5.35 | 9.46 / 8.63 |
| danger on bg / danger-soft | 5.29 / 4.78 | 7.53 / 5.96 |
| pending on bg / pending-tint | 5.01 / 4.98 | 10.09 / 7.99 |
| white on accent-fill (primary button) | 8.63 | 5.56 |
| `#2e2304` on gold gradient (`.btn.gold`) | 7.89–5.87 | 8.82–6.45 |
| `.share-cover-go` `#1b1f1a` on `#e0c079` | 9.53 | 9.53 |
| landing deep bands (`--lp-on-deep` / soft on `--lp-deep`) | 10.93 / 7.41 | 12.99 / 7.21 |
| `.tree-node:focus-visible` (4px `--forest-500` ring outside a 2px `--bg` gap) | 3.63 | 7.36 |

**Text failures and near misses that occur in the real UI:**

| Pair (where) | Light | Dark | Verdict |
|---|---|---|---|
| `--placeholder` on input `--surface` (`input::placeholder`, :337) | 3.44 | 3.91 | fails 4.5 |
| Avatar initials: `--person-male` on its 14% tint (`.avatar.male`, 12px 600; every tree node, panel, palette, chip) | **4.05** | 5.44 | fails in light |
| `--person-female` on its tint (`.avatar.female`) | **3.65** | 5.31 | fails in light |
| `--person-neutral` on its tint (`.avatar`) | **3.73** | 5.19 | fails in light |
| `--gold-500` as text: `.st-state.scheduled` (staff.css:39, 12px uppercase) | **2.63** | 7.08 | fails |
| `--gold-500` as text: `.support-flag` in the share-page bar (globals.css:2689, used in `ShareView.tsx:198`) | **2.60** | 7.50 | fails |
| White on `--forest-600`: `.bl-chip[aria-current]`, `.bl-share-btn.copy/.native:hover` (blog.css:22, 97, 102) | 5.95 | **2.01** | fails in dark |
| White initials on gender fills, landing demo `.lp-node-av` (landing.css:70–71, 11px) | 4.83 male / **4.33** female | **2.44 / 2.54** | fails |
| `--person-female` text `.lp-msg-who` (landing.css:136) | 4.33 | 6.69 | near miss |
| White on `--accent-fill-hover` (primary button hover) | 5.95 | **4.29** | fails in dark (hover gets *lighter* in dark) |
| Auth-hero / share-cover secondary text, measured at the lightest gradient stop `#1a6b4c`: `.hero-sub` α .82 | 4.47 | same | near miss |
| `.share-cover-by` α .72 | **3.84** | same | fails |
| `.hero-foot`, `.share-cover-label`, `.share-cover-private` α .6 (3.16); `.share-cover-name span` α .62 (3.26); `.share-cover-stats dt` α .66 (3.49); all 11–12px | **3.16–3.49** | same | fails |
| `.share-cover-kicker`, `.share-cover-amp` `#e0c079` | **3.69** | same | fails (12px uppercase) |
| `.hero-accent`, `.brand-gloss` `--gold-400` | **3.30** | 3.69 | fails |
| `.bo-pill.gold` (staff.css:209, `color-mix` 80% gold into ink on 18% gold) | **3.15** | 5.96 | fails |
| `.bl-share.block .facebook` white on `#1877f2`; `.telegram` white on `#229ed9` | 4.23 / **3.02** | same | brand colours, fail |
| `.lp-poster-foot` `#8a8270` on `#fbf8f0` at **8px** | 3.59 | same | decorative mock, but 8px text |
| Just passing, 11–13px: `--gold-600` on `--gold-100` (owner badge, pending pill, plan badges, locked features, `.lp-save`, `.save-chip`, `.conf-likely`, `.tree-add.locked`); `--gold-600` on `--forest-tint`; `--muted` on `--sand`; `--danger` on `--danger-soft` | 4.55 / 4.54 / 4.77 / 4.78 | 7.39 / 7.23 / 5.51 / 5.96 | thin margin |

Theoretical failures that are not currently used as text, but would be the next mistake: `--forest-500` as text 3.48–3.97 (light); `--forest-400` 2.30–2.71 (light); `--gold-400` 1.66–1.96 (light); `--gold-500` 2.23–2.63 (light). Document these as "fill only".

**Non-text (WCAG 1.4.11, needs 3:1):**

| Element | Light | Dark | Notes |
|---|---|---|---|
| **`--link-parent`**: the parent-child lines of the family tree (1.5px, :680) | **1.73** | **2.29** | The core artefact of the product fails in both themes |
| `--link-couple` (2px gold) | **2.41** | 6.59 | |
| `--link-hi` (selected path) | 5.45 | 9.26 | fine |
| **`--border-strong`** on surface: every input, select, button, `.seg-switch`, `.print-option`, toggle-off track | **1.57** | **1.74** | WCAG 1.4.11 applies to input boundaries |
| `--border` on surface (card and node edges; decorative, but the only thing separating a white card from the canvas) | 1.29 | 1.33 | |
| Card/node fill `--surface` vs canvas `--bg` | 1.09 | 1.10 | cards barely lift off the canvas |
| **Deceased node fill `--surface-2` vs canvas `--bg`** | **1.04** | 1.21 | The code comment says *"Deceased people are told apart by the card's colour, not a symbol or a religious phrase"* (TreeView.tsx:1375–1376), but the colour difference is 1.04:1. Only the dashed `--border-strong` (1.44:1) and a `saturate(0.35)` avatar carry it |
| **`--ring`** (3px 28% / 32% alpha), the focus indicator for buttons, links and inputs | **1.51** | **2.03** | |
| `.menu-item:focus-visible`, `.palette-row.active`: `--surface-2` background only | 1.14 | 1.11 | keyboard focus is nearly invisible in menus |
| `.tree-focus button.active` (`--forest-tint` on raised surface) | 1.17 | | selected mode relies on the text colour |
| Gender ring: 1.5px at 45% (`.avatar` :536) vs white | 1.86 male / 1.80 female | | Male vs female differ by hue only (luminance ratio 1.12). Colour-blind simulation (`cvd.py`, CIEDE2000): normal 41.3; deuteranopia 16.7 (light) / 13.9 (dark); **protanopia 8.4 / 8.0**. On a thin translucent ring the difference is weaker still |
| `--gold-500` dots (`.timeline-dot`, `.lp-pulse`, `li::marker`, `.sp-timeline` dots) | 2.41 | 7.77 | |
| `.toast.error .toast-icon` (`--danger` on the `--ink` toast) | **2.89** | **2.10** | |
| `.toast.success .toast-icon`: light `--forest-400` on ink / dark override `--accent-fill` on ink | 6.15 | 4.72 | fine |
| Select chevron (data-URI stroke `#696459`, :2758) on `--input-bg` | 5.89 | **3.00** | borderline in dark, because it doesn't follow the theme |

---

## 2. Typography inventory

### 2.1 Families and loading

- **Fraunces** (`app/layout.tsx:9–15`): `subsets: ["latin"]`, `variable: "--font-display"`, `display: "swap"`, `axes: ["SOFT"]`, `style: ["normal", "italic"]`. The comment reads *"Display serif with soft, editorial character for headings; humanist sans for UI."*
  - Font data for Fraunces: `SOFT` 0–100 (default 0), `WONK` 0–1 (0), `opsz` 9–144 (default **14**), `wght` 100–900.
  - Next docs (`font.md:160–170`): *"By default, only the font weight is included to keep the file size down."* So the loaded axes are **wght + SOFT**.
  - **SOFT is never set.** There is no `font-variation-settings` anywhere in the repo, so every heading renders at SOFT = 0 (the sharp design), and the axis is downloaded for nothing. The "soft" character in the comment is not happening.
  - **opsz is not loaded**, so `font-optical-sizing: auto` (globals.css:197) does nothing. All Fraunces renders as the **opsz-14 "text" cut**, including the 64px landing H1 (landing.css:41), the 64px share-cover title (:2627) and the 54px blog titles (blog.css:57). The text cut has thicker hairlines, lower contrast and looser spacing, so it looks heavier and less refined at display sizes than Fraunces is designed to.
  - WONK is not loaded. That's fine, but it means the expressive italic shapes are unavailable.
- **Inter** (`layout.tsx:16–20`): `subsets: ["latin"]`, `variable: "--font-body"`, `display: "swap"`. Only the normal style is loaded, so every `font-style: italic` in sans text is **synthesized (faux oblique)**: `.pd-nick, .profile-nick` (:2308), `.sp-nick` (:2515), `.brand-gloss` (:1810), `.lp-vcard dd.x` (landing.css:158), and `.lp em` (landing.css:23) wherever it sits in sans text. Inter's own `opsz` (14–32) isn't loaded either.
- **Stacks**: `--font-serif: var(--font-display), "Iowan Old Style", Palatino, Georgia, serif`; `--font-sans: var(--font-body), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`.
- **Monospace is not tokenized**: `ui-monospace, SFMono-Regular, Menlo, monospace` (:887 `.share-link-url`, staff.css:83 `.st-body`, :162 `.bo-mono`, :218 `.bo-log`); `var(--font-mono, ui-monospace, Menlo, monospace)` (:2433, :2453, :2461; the variable doesn't exist); `ui-monospace, Menlo, monospace` (:2083 `.order-id`). The staff SERP preview uses `Arial, sans-serif` (staff.css:101) on purpose.
- **OG images** fetch Fraunces italic 400 and Inter 500 subsets at request time from the Google Fonts CSS API (`lib/og-image.tsx:9–28`, `:41–42`), with a fallback to the built-in sans.

### 2.2 Size scale and usage

The tokens are 11 / 12 / 13 / 15 / 16 / 18 / 22 / 28 / 36 / 44 px. The comment calls it a "1.25 scale" but it isn't modular: step ratios are 1.09, 1.08, 1.15, 1.07, 1.125, 1.22, 1.27, 1.29, 1.22, with three 1px steps at the small end. `--t-3xl` (36) is unused, and `--t-4xl` (44) appears only as the `h1` clamp maximum.

| Size | `font-size` decls | in `font:` shorthand | Typical use |
|---|---|---|---|
| `--t-sm` 13px | **94** | 4 | Node names (`.tree-node-name` :769), labels (`label` :318), notices, chips, small buttons, most panel text |
| `--t-xs` 12px | **56** | 5 | Badges, node sublabel, hints, meta, eyebrows |
| `--t-md` 15px | 54 | 1 | Buttons (:234), **inputs (:328)**, menu items, body text in panels |
| `--t-2xs` 11px | 22 | 1 | Counters, `kbd`, `.menu-label`, `.tree-add`, `.tree-node-toggle`, `.sp-label`, date chip month |
| `--t-lg` 18px | 16 | | Card titles, modal titles, lede |
| `--t-xl` 22px | 15 | 1 | `h3`, brand, panel names, empty titles |
| `--t-2xl` 28px | 6 | | Profile name, plan price |
| `--t-base` 16px | 4 | | `html, body`, `.profile-notes`, palette input, `.btn.lg` |

- **172 of 268 token font-size declarations (64%) are 13px or smaller.**
- **Literal sizes (74 declarations, ~50 distinct values):** `0.625rem` (10px) ×2 (`.avatar.xs` :543, `.sp-chip-av` :2545); `0.72rem` ×2 (:888, :942); `0.75rem` (:1828); `0.8rem` (:1372); `0.82rem` ×2 (:1792, :1887); `0.88rem` ×3 (:1097, :1787, :1897); `0.9rem` (:1806); `0.92rem` (:916); `0.95rem` (:1786); `1.05rem` ×2 (:1774, staff:85); `1.2rem` (staff:130); `1.3rem` ×2 (blog:39, :77); `1.35rem` ×5 (landing:125, :165, :219, :286; staff:55); `1.4rem` (landing:81); `1.5rem` ×4 (:1762, landing:102, :205, staff:242); `1.65rem` (landing:117); `1.75rem` (blog:76); `1.9rem` ×2 (staff:54, :158); `2.25rem` (:1074); `2.5rem` (landing:128); `3.5rem` (:997); `0.85em` (landing:82); px values `8px` (landing:183), `9px` (landing:176, plus `font: 500 9px` landing:184), `9.5px` ×2 (landing:79, :283), `10px` ×2 (landing:285, staff:171, plus `font: 600 10px` staff:133), `10.5px` ×2 (landing:137, staff:134), `11px` ×4 (landing:70, :78; staff:139, :207, plus `font: 600 11px` staff:196), `12px` (staff:102; `font: 12px/1.5` staff:218), `13px` (staff:105), `17px` (staff:103); `1.4rem !important` (staff:162).
- **Text under 11px appears 11 times** (landing demo, poster, book; staff sidebar, chart, table).
- **16 distinct ad-hoc fluid display sizes**, with no display tokens: `clamp(2.5rem, 5.2vw, 4rem)` `.lp-h1`; `clamp(1.9rem, 3.6vw, 2.75rem)` `.lp-h2`; `clamp(2.1rem, 4.6vw, 3.5rem)` `.lp-final .lp-h2`; `clamp(2rem, 3.6vw, 3rem)` `.hero-title`; `clamp(2.4rem, 8vw, 4rem)` `.share-cover-title`; `clamp(1.8rem, 6vw, 2.4rem)` `.share-cover-stats dd`; `clamp(1.8rem, 7vw, 2.6rem)` `.big-code-text`; `clamp(2rem, 6vw, 4.5rem)` watermark; `clamp(2.25rem, 4.6vw, 3.5rem)` blog header; `clamp(2.1rem, 4.6vw, 3.4rem)` `.bl-title`; `clamp(1.6rem, 3vw, 2.25rem)` `.bl-card.big h3`; `clamp(1.1rem, 1.8vw, 1.3rem)` `.bl-standfirst`; `clamp(1.2rem, 2vw, 1.4rem)` `.lp-resolve`; `clamp(1.4rem, 1.9vw, 1.75rem)` `.lp-plan-amount`; `clamp(1.8rem, 3vw, 2.4rem)` `.st-title`; `clamp(1.7rem, 3vw, 2.4rem)` `.st-title-input`. Plus the global `h1 clamp(var(--t-2xl), 3.4vw, var(--t-4xl))` and `h2 clamp(var(--t-xl), 2.2vw, var(--t-2xl))`.

### 2.3 Weights, line-heights, tracking

- **Weights (`font-weight` decls):** 600 ×75, 500 ×38, 650 ×19, 550 ×13, 400 ×12, 450 ×7, 700 ×7, plus 300/400/500/550/600 inside `font:` shorthands. That is seven UI weights, including 450/550/650 in-betweens that only the variable Inter can render. Serif headings use 500 (h1–h3 :196, `.brand`, `.sp-name`, `.share-*`), 400 for large display (`.lp-h1`, `.lp-h2`, `.bl-title`, `.st-title`), and 600 for `.brand-lockup` (:1763), the watermark and `.bl-prose h3`.
- **Line-heights:** 21 distinct values (1.15 ×8, 1.6 ×6, 1.3 ×4, 1.55 ×3, 1.2 ×3, 1 ×3, 1.25 ×3, 1.1 ×3, 1.4 ×2, 1.65 ×2, 1.08 ×2, 1.45 ×2, 1.12 ×2, 1.5 ×2, 0, 18px, 20px, 1.02, 1.04, 1.35, 1.75). Body is 1.55 (:188); headings 1.15 (:200).
- **Letter-spacing:** 15 distinct values. Body `-0.006em` (:189); headings `-0.015em` (:198); UI `-0.01em` ×11; display `-0.02em` ×7 and `-0.025em`; uppercase labels use nine different trackings (0.02, 0.03, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14, 0.2em). Negative tracking matches Inter's dynamic metrics at 15–16px, but at 11–12px Inter wants ~0 to +0.005em.
- **`text-transform: uppercase` ×22.** There are about 20 bespoke micro-label styles that should be one or two: `.eyebrow` (12px 600 .12em gold-600, :503), `.label` (12px 600 .06em muted, :511), `.menu-label` (11px 600 .06em), `.suggest-title` (12px 600 .04em gold-600), `.cr-op-kind` (11px 650 .08em), `.facts-field` (12px 650 .08em), `.heritage-kind` (12px 650 .08em gold-600), `.sp-label` (11px 600 .08em), `.date-chip-m` (11px 700 .06em), `.share-cover-kicker` (12px 600 .14em), `.share-cover-label` (11px .12em), `.lp-vrole` (11px 600 .12em), `.lp-footer h2` (12px 600 .12em), `.st-stats h2`/`.bo-panel h2` (12px 600 .1em), `.bo-group` (10.5px 600 .12em), `.bo-brand small` (10px 600 .14em), `.bo-table th` (11px 600 .06em), `.st-state` (12px 600 .03em), `.lp-poster-eyebrow` (9px .2em), `.lp-book` (9px .14em). For Indonesian copy and older eyes, small all-caps is the least legible style in the system.

### 2.4 Where the serif appears, and where sans is forced

- **Serif** (23 selectors in globals/landing, plus staff and blog): `h1, h2, h3` (:194–205; `h4` is forced to sans at :207); `.brand`; `.avatar.xl` (dead); `.profile-photo` initials (3.5rem); `.brand-lockup`; `.plan-card-name`; `.pay-message`; watermark; `.date-chip-d`; `.sp-portrait`, `.sp-name`; `.tree-gen b` (Roman generation numerals); `.share-title`, `.share-cover-title`, `.share-cover-stats dd`, `.share-cover-amp`, `.share-cover-av`; `.kin-ask strong`, `.kin-q`, `.kin-sentence`; `.share-dead-title`; landing `.lp-demo-term`, `.lp-resolve`, `.lp-term-word`, `.lp-stat`, `.lp-vphoto`, `.lp-poster-title`, `.lp-book b`, `.lp-voice blockquote`, `.lp-plan-amount`; staff `.st-title`, `.st-kpis dd`, `.st-title-input`, `.bo-brand`, `.bo-kpi dd`, `.bo-revenue strong`; blog `.bl-card h3`, `.bl-title`, and **the whole `.bl-prose` body** (1.15rem/1.75, :74).
- **Sans forced on heading-like elements** (26 selectors): `h4`, `.card-title`, `.eyebrow`, `.avatar`, `kbd`, `.ws-title`, `.modal-title`, `.hero-features strong`, `.pay-for`, `.lp-faq summary h3`, `.lp-footer h2`, `.st-stats h2`, `.bo-panel h2`, `.bo-table th`, and others.
- **Tree node names (the core artefact) are sans 13px/600** (`.tree-node-name` :767–777, 2-line clamp, `line-height: 1.2`); the person's name in the panel is serif 22px (`.pd-name` :1596). The serif-or-sans choice is made selector by selector, with no rule.

### 2.5 Mobile legibility

- **Inputs are 15px** (`input, select, textarea { font-size: var(--t-md) }`, :328). The viewport has no `maximum-scale` (`layout.tsx:43–47`), so **iOS Safari, and the WhatsApp in-app browser on iPhone, zoom the page on every field focus**: person form, login, join code, comments, invite forms. Only `.palette-input input` is 16px (:1521). The sibling `nusantara-academy/DESIGN.md` §3 states the rule: *"never below 16 on mobile inputs (prevents iOS zoom)"*.
- Tree name text on screen is `13px × k`. The app opens at `k ≥ 0.6` (or `0.65` for wide trees; `TreeView.tsx:537–538`), giving **7.8–8.5px**. The share page opens at `0.62–0.8` (`:520`), giving 8.1–10.4px. `MIN_K = 0.15` (`:123`). There is no semantic zoom (level of detail).

---

## 3. Spacing, radius, shadow and z-index

### 3.1 Spacing

- **No spacing tokens.** The only layout tokens are `--gutter: clamp(1rem, 4vw, 2rem)`, `--content-max: 1200px`, `--appbar-h: 56px`.
- **78 distinct spacing atoms** across padding/margin/gap. rem values run in 0.05rem steps from `0.05rem` to `0.95rem` (i.e. a 0.8px "continuous" scale with no rhythm). Most used: `0.5rem` ×123, `1rem` ×104, `0.75rem` ×85, `0.4rem` ×76, `0.6rem` ×74, `0.35rem` ×53, `1.25rem` ×45, `0.3rem` ×42, `0.25rem` ×41, `0.2rem` ×41, `0.9rem` ×37, `0.55rem` ×30, `0.45rem` ×29, `1.1rem` ×28, `2rem` ×26, `0.7rem` ×24, `1.5rem` ×23, `0.15rem` ×22, `2px` ×20. `gap` alone uses 48 distinct values. For comparison, nusantara-academy uses 4, 8, 12, 16, 24, 32, 48, 64.
- `margin: 0` is declared 125 times and `padding: 0` 53 times, mostly to undo UA and global-button defaults.
- **Container widths (untokenized):** 1200 (`--content-max`), 1160 (`.lp-wrap`), 1180 (`.bo-main .st-page`), 1400 (`.st-editor`), 1100 (`.print-sheet`, `.print-notes`), 1040 (`.billing`), 860 (`.reunions`), 800 (`.bl-article-head`), 720 (blog body), 560 (`.center-head`, `.checkout-card`, `.palette`, `.share-cover-inner`), 640/480 (`.modal-card.lg`/default), 460 (`.join-wrap`), 440 (`.confirm-card`), 420/400 (`.auth-card`), 340 (`.ws-panel`), 300 (`.profile-layout` left column), 270 (`.tree-keys`).
- **Bar heights:** app bar 56px (`--appbar-h`), landing nav 64px (landing.css:28); the staff editor toolbar sticks at 64px and the preview at 72px.
- **Gutters:** app `clamp(1rem, 4vw, 2rem)`, phones `1rem` (:1911); landing `max(1.25rem, env(safe-area-inset-*))`; staff `1.75rem`/`1rem`.

### 3.2 Radius

- Tokens: `--r-xs` 6, `--r-sm` 8, `--r` 12, `--r-lg` 16, `--r-xl` 22, `--r-full` 999. Usage: `--r-full` ×44, `--r-sm` ×42, `--r` ×33, `--r-lg` ×28, `--r-xs` ×8, `--r-xl` ×3 (+2 compound).
- **Literals: 58 of 216 (27%)**: `50%` ×17, `99px` ×5 (:2394, :2692, :2733, staff:139, :207), `999px` ×2 (:2355, :2788), `8px` ×4 (:2821, :2834, staff:26, :135), `12px` ×2 (`.merge-card` :2779, `.birth-order-list li` :2827), `10px` ×2 (`.merge-choice` :2798, `.quick-rows li` :2842), `4px` ×3, `3px` ×3, `2px` ×3, `5px` (`kbd`), plus compounds (`10px 10px 10px 2px` chat bubbles, `3px 8px 8px 3px` book).
- Assignments: buttons and inputs 8; tree node cards 12; cards 16; panels 16; bottom sheet 22; FAB 16 (on a 52px square); chips and badges pill; date chip 12; toasts 12; menus 12; modal 16.

### 3.3 Shadows

- Tokens: `--shadow-sm`, `--shadow`, `--shadow-lg`, `--ring` (values in §1.2). 84 uses are token or `none`; 20 are composite or literal.
- Composites: selected node `0 0 0 3px color-mix(in srgb, var(--forest-500) 22%, transparent), var(--shadow)` (:713); node focus `0 0 0 2px var(--bg), 0 0 0 4px var(--forest-500), var(--shadow)` (:716); founder `0 0 0 2px var(--gold-400), var(--shadow)` (:2583); `.sp-portrait` `0 0 0 1px var(--border-strong), var(--shadow)`; `.faces .avatar` `0 0 0 2px var(--surface), inset …`; `.timeline-dot` `0 0 0 4px var(--gold-100)`; `.merge-card.active` 25% forest-400 ring; `.share-cover-go` `0 12px 30px -12px rgba(0,0,0,0.5)`; `.birth-order-list li.lifted` `var(--shadow-md, 0 6px 18px rgba(20,30,24,0.12))`; `lp-pulse` keyframes `rgba(193,154,69,…)`; staff active link `inset 3px 0 0 var(--gold-400)`.
- **Every plain `<button>` carries `--shadow-sm`** (:248), which is why 34 rules write `box-shadow: none`.
- In dark mode the shadows (`rgba(0,0,0,.4–.8)`) are nearly invisible on `#0f1411`. Elevation there depends on surface steps (`#171e1a` → `#1e2722`), and card vs canvas is only 1.10:1.

### 3.4 z-index

17 distinct values and no scale:

| z | Selector (file:line) |
|---|---|
| -1 | `.tree-node-toggle::before` :761 |
| 0 | `.bo-funnel li::after` staff:186 |
| 1 | `.tree-canvas` :564, `.lifeline-icon` :1142, `.tree-art` :1800, `.bo-funnel i` staff:187 |
| 2 | `.tree-node-toggle` :748, `.ws-panel-close` :1449, `.onboarding` :1560, `.auth-hero-inner` :1756, `.tree-node-family` :2480, `.pf-actions` :2744, `.st-tools` staff:82 |
| 3 | watermark `::after` :2115, `.tree-add` :2379, `.tree-gen` :2575 |
| 4 | `.tree-float` :581 |
| 5 | `.tabs` (sticky) :1024, `.tree-fold` :2692 |
| 6 | `.tree-adds` :2388 |
| 10 | `.print-toolbar` :1322, `.ws-panel` :1433 |
| 11 | `.fab` :1498 |
| 40 | `.guided-float` :2416 |
| 50 | `.topbar` :396, `.lp-nav` landing:27 |
| 60 | `.menu-pop` :1635, `.share-cover` :2612 |
| 80 | `.sp-lightbox` :2563 |
| 100 | `.modal-overlay` :1692 |
| 150 | `.confirm-overlay` :1990 |
| 200 | `.toast-region` :1936 |

The order works, but only implicitly. The topbar's `backdrop-filter` creates a containing block for fixed children, which is why `Modal.tsx:19–21` portals to `<body>` (*"a dialog opened from inside the top bar would otherwise be pinned to the bar"*).

---

## 4. Motion inventory

### 4.1 Tokens

- `--ease: cubic-bezier(0.4, 0, 0.2, 1)` (Material "standard") ×41; `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (expo-out-like) ×17; `linear` ×3.
- No duration tokens, no exit easing, no spring or settle curve.
- The tree camera uses a hard-coded `cubic-bezier(0.16,1,0.3,1)` in TSX (`TreeView.tsx:846`).

### 4.2 Keyframes (14)

| Keyframes (file:line) | Definition | Used by | Duration / easing |
|---|---|---|---|
| `fadeInUp` :550 | opacity 0→1, translateY(12px)→0 | `.animate-in` :555 (join cards `app/join/page.tsx:13`, `app/join/[token]/page.tsx:265`, `.auth-card` login :123, `.rel-result`); `.auth-hero-inner` :1756 | 0.5s / 0.6s `--ease-out` both |
| `fadeIn` :554 | opacity 0→1 | `.modal-overlay` :1700 | 0.16s `--ease` |
| `shimmer` :859 | background-position 200%→-200% | `.skeleton-card` :856, `.pd-skeleton span` :1266 | 1.4s linear infinite |
| `panelIn` :1448 | opacity 0, translateX(12px) → none | `.ws-panel` :1446 | 0.22s `--ease-out` |
| `sheetIn` :1473 | translateY(40px), opacity 0 → none | `.ws-panel.sheet` :1468 | 0.24s `--ease-out` |
| `menuIn` :1649 | opacity 0, scale(0.97) translateY(-2px) → none | `.menu-pop` :1644, `.tree-keys` :641 | 0.14s `--ease-out` |
| `dialogIn` :1717 | opacity 0, translateY(8px) scale(0.98) → none | `.modal-card` :1714 (0.2s), `.palette` :1518 (0.16s) | `--ease-out` |
| `toastIn` :1960 | opacity 0, translateY(10px) scale(0.98) → none | `.toast` :1958 | 0.22s `--ease-out` |
| `genIn` :2599 | opacity 0, translateY(8px) → none | `.tree-world.revealing .tree-node-slot` :2589–2591 (share page) | 0.42s `--ease-out`, delay `calc(var(--row,0) * 110ms)` |
| `linkDraw` :2600 | stroke-dashoffset 1→0 | `.tree-world.revealing .link-parent` :2593–2596 (`pathLength={1}` set only for share, `TreeView.tsx:901, 918`) | 0.4s `--ease-out`, delay `row × 110ms − 60ms` |
| `coverIn` :2619 | opacity 0→1 | `.share-cover` :2616 | 0.5s `--ease-out` |
| `coverOut` :2620 | to opacity 0, scale(1.02) | `.share-cover.leaving` :2618; JS unmounts after `setTimeout(…, 380)` (`ShareView.tsx:107–113`) | 0.38s `--ease` |
| `pf-spin` :2746 | rotate 360° | `.spin` :2747 (`Loader2`) | 0.8s linear infinite |
| `lp-pulse` landing:62 | box-shadow ring 0→8px gold (`rgba(193,154,69,.5→0)`) | `.lp-pulse` landing:61 ("live" dot in KinDemo) | 2.4s infinite (default `ease`) |

### 4.3 Transitions (29 declarations)

| Selector (file:line) | Transition |
|---|---|
| `a` :216 | color 0.15s `--ease` |
| `button, .btn` :249 | transform **0.08s** `--ease-out` (press `scale(0.98)` :259), box-shadow/background-color/border-color/color 0.15s `--ease` |
| `input, select, textarea` :335 | border-color, box-shadow 0.15s |
| `.card-hover` :366 | border-color 0.15s, box-shadow 0.2s |
| `.link-couple` :679 | opacity, stroke 0.15s |
| `.link-parent` :680 | opacity, stroke, stroke-width 0.15s |
| `.tree-node` :705 | box-shadow, border-color, background-color 0.15s; opacity 0.18s (hover dimming to 0.32) |
| `.tree-node-toggle::before` :762 | background-color, border-color 0.15s |
| `.media-tile img` :939 | transform 0.2s `--ease-out` (hover scale 1.02) |
| `.media-del` :954 | opacity 0.15s |
| `.person-chip` :1181 | border-color, background-color 0.15s |
| `.pd-chev` :1256 | transform 0.15s (rotate 90°) |
| `.ws-panel.sheet` :1469 | **height** 0.28s `--ease-out`, transform 0.2s `--ease-out`; `.dragging` sets `none` :1472 |
| `.meter-bar i` :2028 | **width** 0.4s `--ease-out` |
| `.sp-thumb img` :2556 | transform 0.2s `--ease` (hover scale 1.04) |
| `.pf-toggle-track` :2733 / `::after` :2734 | background 0.15s / transform 0.15s |
| `.birth-order-list li` :2828 | box-shadow 0.15s, transform 0.15s (**no easing token**) |
| landing `.lp-demo-links path` :65 | stroke 0.25s |
| landing `.lp-node-av` :70 | transform, box-shadow 0.15s (hover scale 1.08) |
| landing `.lp-faq summary::after` :231 | transform 0.2s (the "+" rotates 45°) |
| blog `.bl-chip` :20, `.bl-toc li a` :68, `.bl-share-btn` :96 | colour changes 0.15s |
| blog `.bl-card-cover img` :29 | transform 0.4s (hover scale 1.03) |
| TSX `.tree-world` (inline, `TreeView.tsx:846`) | `transform 0.45s cubic-bezier(0.16,1,0.3,1)` when `animate`, else `none` |

**Duration histogram (ms):** 80 ×1, 140 ×2, **150 ×35**, 160 ×2, 180 ×1, 200 ×6, 220 ×2, 240 ×1, 250 ×1, 280 ×1, 380 ×1, 400 ×3, 420 ×1, 450 (inline), 500 ×2, 600 ×1, 800 ×1, 1400 ×2, 2400 ×1. Two properties that trigger layout are animated (`height` on the sheet, `width` on meters).

### 4.4 JS-driven motion

- **Tree camera** (`TreeView.tsx:841–847`). One `.tree-world` div gets an inline `transform: translate(x,y) scale(k)` with `transformOrigin: "0 0"`. `animate` (smooth) is true for `centerOn` (:589–604; keeps zoom, nudges to ≥0.45; target at `viewH/2.3`), `zoomBy` buttons and keys (×1.25, :555–565) and `fitAll(true)` when the focus mode changes (:637–644). It is false for drag, wheel (×1.12 per notch; ctrl-wheel/trackpad pinch `exp(-deltaY × 0.01)`, :654–674) and minimap. Zoom range `MIN_K 0.15` – `MAX_K 2.4` (:123–124).
- **Drag-to-pan writes React state on every `pointermove`** (:684–695), with no rAF batching. `TreeCard` is not memoized and gets a fresh inline `refCb` arrow on every render (:947–950), so **every node re-renders on every pointer event**. CLAUDE.md sets an NFR of 500+ people; on mid-range Android this is the likely source of pan jank.
- **No touch pinch-zoom.** There is no two-pointer handling, and `.tree-canvas { touch-action: none }` (:568) also disables the browser's own pinch. On phones the only way to zoom is the 32px `−`/`+` buttons. There is no double-tap zoom and no inertia after a flick.
- **Share reveal:** `revealing` stays true for 1600ms after first layout (:441–446). Rows stagger by 110ms. Gated by `@media (prefers-reduced-motion: no-preference)` (:2588).
- **Layout changes are not animated.** Adding a person, folding or unfolding a family ("N anak" pill), and switching lines all jump nodes to their new positions; only the camera transitions. `showFamilyOf` calls `setTimeout(() => centerOn(id, true), 80)` (:725).
- **BottomSheet** (`components/ui/BottomSheet.tsx`): the drag follows the finger through an inline `translateY` clamped to ±240px (:52–59). A tap is under 6px and 300ms; a drag past ±40px snaps; peek height 176px ↔ expanded 82% (globals :1462, :1471). The snap animates `height` (layout).
- **BirthOrderForm:** rows swap instantly when the pointer passes a neighbour's midpoint (`BirthOrderForm.tsx:76–87`). The docstring says *"the row follows the finger"* (:69–70), but no transform is applied. The lifted row only gets `.lifted { transform: scale(1.01) }` + shadow (:2830). There is no FLIP.
- `requestAnimationFrame` appears only for focus (`Menu.tsx:58`, `CommandPalette.tsx:43`), scroll-spy (`ArticleToc.tsx:29`) and the staff editor selection (`app/staf/(shell)/blog/[id]/page.tsx:127`).
- **`useMediaQuery` is false until mount** (`lib/useMediaQuery.ts:6–14`), so on phones the first client render shows the desktop docked panel (`panelIn`) and then swaps to the bottom sheet (`sheetIn`): a visible double entrance. `PHONE_QUERY = "(max-width: 760px)"` (:22); `compact = (max-width: 820px)` (`app/trees/[treeId]/page.tsx:96`).

### 4.5 What's missing

- **No exit animations anywhere except the share cover.** `Menu` unmounts with `{open && …}` (`Menu.tsx:103`); `Modal` returns its portal or null (`Modal.tsx:47`); `ConfirmDialog` and the palette are conditionally rendered; toasts are filtered out of the list (`Feedback.tsx:51`); the panel and sheet unmount. Opening is animated, closing is a cut.
- No `@starting-style`, no View Transitions, no native `<dialog>`, no `IntersectionObserver`-driven reveals (0 hits for each).
- `<details>` disclosures (`.form-more`, `.lp-faq`) snap open; only icons rotate.
- No success or "saved" micro-feedback beyond toasts. The press feedback is `scale(0.98)` in 80ms.

### 4.6 Reduced motion

- Global rule (:557–559): `*, *::before, *::after { animation-duration: 0.001ms !important; transition-duration: 0.001ms !important; }`. It **does not** reset `animation-delay` or `animation-iteration-count`. `!important` does override the inline `.tree-world` transition, so camera moves become instant, which is good.
- Infinite loops: `.lp-pulse` (landing:290) and `.spin` (:2748) are set to `animation: none`. **`shimmer` is not**, so skeletons keep iterating at 0.001ms per cycle.
- The share reveal is opt-in through `no-preference` (:2588), which is the correct pattern. `.share-cover` sets `animation: none` (:2659–2661), but JS still waits 380ms before removing the cover.
- Landing (landing:289–292) and blog (blog:136–139) have their own blocks.
- **No JS reads `prefers-reduced-motion`.**

---

## 5. CSS architecture problems

### 5.1 Shape and loading

- `app/globals.css` (imported once at `app/layout.tsx:4`) holds the design system **and** every feature's styles: tree, workspace, panel, forms, profile, billing, reunions, print, proposals, joining, share page, merge, staff log. So every route ships all ~2,844 lines.
- Area files: `landing.css` (imported by `components/landing/Landing.tsx:21` and `components/blog/BlogChrome.tsx:5`), `blog.css` (`BlogChrome.tsx:6` and the staff editor `app/staf/(shell)/blog/[id]/page.tsx:12`), `staff.css` (`app/staf/(shell)/layout.tsx:14`). `landing.css` defines the generic `.btn.lg` (:24), which exists only where landing CSS is loaded (it is used only on landing and blog CTAs).
- Naming: flat, BEM-ish prefixes per feature (`lp-`, `st-`, `bo-`, `bl-`, `sp-`, `cr-`, `pd-`, `pf-`, `ws-`, `kin-`, `share-cover-`, `tree-`, `lifeline-`, `merge-`, `joinreq-`, `code-`, `pay-`, `checkout-` …) plus state classes (`.on`, `.active`, `.sel`, `.hi`, `.dimmed`, `.pending`, `.ghost`, `.locked`, `.full`, `.near`).
- Formatting: most rules are on one line (globals 844 of 1,052; 237 of those have 4+ declarations), which makes reviews and diffs hard.

### 5.2 The appended "patch zone" (globals.css:2162–2844, 684 lines, 24%)

Section comments, in order: Proposals (Usulan) :2162; Ghost people and links :2181; adopted drop :2196; Detail panel :2199; Proposal card :2214; Members approval :2277; "Ini saya" claim strip :2284; Person form extras :2301; Sources :2311; Grave/remembrance/contact :2327; Heritage and kinship terms :2340; Plan limits :2352; "+" handles :2377–2390; Leluhur placeholder :2391; Quick add :2404; Guided first tree :2412; Invite codes and join requests :2422; Joining with a code :2458; Family line :2478; Public share page (profile :2494, tree :2573, reveal :2586, header/cover/states :2602, kinship :2663, revoked link :2682); folded family pill :2691; Workspace top bar :2697–2720; Person form switches :2722–2748; select restyle :2750–2761; Panel header :2766–2772; Gabungkan duplikat :2774–2813; Error page :2815; staff `.bo-log` :2820–2821; Urutan lahir :2823–2838; Tambah anak rows :2840–2844.

Problems:
- Features are appended in the order they were built rather than placed in their component section. Earlier selectors get re-styled: `.profile-photo { position: relative }` :2371 (first defined :986); `.pd-head { align-items: start }` :2768 overrides :1586's `center`; `select` is re-styled twice (:2750, :2754–2761) after :324–349; `.form-more > summary` :2741 (first :2303); `.topbar.wide .topbar-inner` :2705; `.ws-actions` :2707.
- **Single domains are split across the file.** Tree renderer: :561–778, :2181–2197, :2377–2401, :2478–2492, :2573–2600, :2691–2695. Person panel: :1162–1316, :1491–1494, :1584–1621, :2199–2212, :2766–2772, :2838. Person form: :315–356, :2301–2308, :2722–2748, :2809–2813, :2840–2844.
- Staff-only styles (`.bo-log details`, :2820–2821) live in globals.css, not staff.css.
- Most literal radii, most fallback-laden vars and the one easing-less transition are in this zone (:2692, :2779, :2798, :2818, :2827–2834, :2842).

### 5.3 Selectors defined more than once (same media context): 21

| Selector | Definitions | Override |
|---|---|---|
| `h4` | :194, :207 | font-family serif → sans, 500 → 600, -0.015em → -0.01em |
| `.pd-head` | :1586, :2768 | align-items center → start |
| `select` | :324, :2750, :2754 | additive (min-height 42px; custom chevron) |
| `textarea` | :324, :346 | additive |
| `.profile-photo` | :986, :2371 (+ @900px :1073, :1074) | additive |
| `.print-sheet` | :1331, :2102 | additive (`position: relative; overflow: hidden`) |
| `.form-more > summary` | :2303, :2741 | additive |
| `.menu-item.danger-text:hover` | :1678, :1679 | additive |
| `.cr-edited` / `.cr-conflict` | :2251 + :2252/:2253 | additive |
| `.joinreqs` | :2423, :2424 | additive |
| `.kin-card` / `.kin-ask` | :2664/:2665 + :2680 | additive |
| `h1`, `h2`, `h3` | :194 + :203–205 | additive |
| `.bo-funnel i` | staff:185, :187 | additive |
| `.lp-steps` (@640) | landing:275, :278 | additive |
| `:root` / dark | globals + landing | additive |

### 5.4 `!important` (7)

`*` reduced-motion durations (:558); `.print-canvas .tree-canvas { border/box-shadow/background }` (:1343); `.no-print` (:1347); `.hide-md` (:1908); `.hide-sm` (:1912); `.hide-phone` (:1915); `.bo-mono { font-size: 1.4rem !important }` (staff:162).

### 5.5 Hard-coded colours

**CSS (107 outside token blocks; full list in Appendix D).** By group:
- **On-dark text for hero, cover and lightbox:** `#eef4ef`, `#fff`, `#f5ecd6`, and `rgba(238,244,239, .6/.62/.66/.7/.72/.82/.85)` plus line alphas `.1/.14/.16`. These belong in `--on-deep-*` tokens; `--lp-on-deep*` already exists for landing but isn't reused by the share cover or auth hero.
- **Gold literals:** `#e0c079` (the *dark* `--gold-400`, used in always-dark contexts: `.share-cover-kicker`, `.share-cover-amp`, `.share-cover-go`), `#ebcd8b` (hover), `#e0b84c` and `rgba(224,184,76,…)` (app icon, OG images, login art, `.auth-hero-glow`; not a token at all), `rgba(224,192,121,.65)` (`.share-cover-av` border), `#f6eedb` (`.tree-fold` fallback), `#e8d9ad`/`#f5ecd6` used as text on dark.
- **White:** `#fff`/`#ffffff` ×10 (`.media-del`, `.print-sheet`, print `body`, `.hero-title`, `.big-code-qr`, `.pf-toggle-track::after`, `.lp-node-av`, `.btn.lp-btn-light:hover`, blog chips and share buttons).
- **Third-party brand colours:** WhatsApp `#25d366`/`#0b3d1f`, Facebook `#1877f2`, X `#111`, Telegram `#229ed9`, Google SERP `#1a0dab`/`#8ab4f8`.
- **Staff sidebar palette:** `#d7e6dc`, `#f1f5f1`, `#8fb0a0`, `#2b2008`, `rgba(255,255,255,.07/.1/.11/.15)`.
- **Landing illustration palette:** poster `#fbf8f0`/`#3b2f22`/`#2c2a22`/`#8a8270`/`#8a6420`/`#c4bca9`/`#16563d`/`#b0664c`/`#c19a45`; `.lp-vphoto` `#b0664c→#7a3f2c`, `#fff3ea`; `.lp-book` `#0b2a1e`/`#16563d`/`#14503a`/`#e8d9ad`/`#f5ecd6`; `.lp-node.you` `#2a2110`.
- **Others:** `button.gold` text `#2e2304`; `.media-del` `rgba(20,26,22,.66/.85)`; `.sp-lightbox` `rgba(8,14,11,.9)`; `.split-btn-arrow` `rgba(255,255,255,.25)`; `.share-cover-go` shadow `rgba(0,0,0,.5)`.
- **The select chevron is a data-URI with stroke `%23696459`** (:2758), so it cannot follow the theme.

**TS/TSX (38):** `lib/og-image.tsx` 16 (`#1a6b4c #14503a #0b241a #f5ecd6 #e8d9ad #e0b84c #b9cfc2 #58ad86 #c6dccf`); `app/blog/[slug]/opengraph-image.tsx` 8; `app/share/[token]/opengraph-image.tsx` 6 (`GOLD = "#e0b84c"`, `CREAM = "#f5ecd6"`, `SAGE = "#b9cfc2"`); `app/global-error.tsx` 5 (`#f6f5f0`, `#1b1f1a`, `#6b6a63`, `#16563d`, `#fff`); `app/login/page.tsx:239, 248` (`rgba(224,184,76,0.5/0.9)`); `app/layout.tsx:44` (`#14503a`). Inline `style={{}}` objects: 40 in total (OG images 17, `TreeView.tsx` 7, `global-error.tsx` 5, others 1–2 each, e.g. `TopBar.tsx:87 style={{ fontWeight: 600 }}`).

### 5.6 Dead and orphaned CSS

Hand-verified with grep. A class counts as dead only if no TS/TSX file mentions it, including in template literals.

| Dead CSS | Lines |
|---|---|
| `.add-row` and `.add-row button` (+ `+button`, `:hover`, `:active`, `.lucide`) ("Quick add: one segmented row") | globals :1218–1240 |
| `.field-row .field-check` | :355 |
| `.stack` | :429 |
| `.avatar.xl` | :546 |
| `.pd-actions`, `.pd-actions .primary`, `.ws-panel.sheet .pd-actions` | :1494, :1610–1611 |
| `.pd-notes` | :1618 |
| `.ws-count`, `.ws-count.near-limit`, `.ws-count.near-limit.full` (replaced by `.plan-chip` in `PlanMeter.tsx`) | :1412, :2067–2068 |
| `.plan-meter`, `.plan-meter-row`, `.plan-meter-bar`, `.plan-meter-fill`, `.plan-meter-fill.full` | :2353–2357 |
| `.precise-date` (+ `select`, `input`) | :2305–2307 |

Not dead, although a naive scan flags them: `.lucide` (lucide-react adds it to every icon, `node_modules/lucide-react/dist/esm/Icon.js`); `.conf-*`, `.cr-status-*`, `.cr-pending`, `.fact-alternative`, `.show-write`/`.show-preview` (built in template literals); `.tree-empty`, `.has-pending`; the staff editor `.st-*` classes (`app/staf/(shell)/blog/[id]/page.tsx`).

**A random sample of 40 "used" classes, each confirmed by a file reference:** `.bl-body-wrap`, `.bl-cta`, `.bl-empty`, `.bl-filter`, `.bl-prose`, `.bl-related`, `.bl-share-buttons`, `.bo-back`, `.bo-cards`, `.bo-kpis`, `.bo-lock`, `.bo-me-actions`, `.checkout-dl`, `.code-entry-label`, `.comment-body`, `.confirm-overlay`, `.fact-source`, `.field-row`, `.form-gap`, `.heritage-item-head`, `.lbl`, `.lp-final`, `.lp-prices`, `.lp-vcard`, `.lp-voice`, `.merge-card`, `.merge-card-body`, `.merge-diff`, `.mm-node`, `.pd-tools`, `.print-canvas`, `.profile-id`, `.profile-notes`, `.rel-people`, `.reunion-list`, `.role-owner`, `.rsvp-buttons`, `.sheet-handle`, `.sp-chip`, `.sp-thumb` (files in Appendix E). Spot-checked: `.lp-feat.tall` (Landing.tsx:157), `.tree-art`, `.brand-gloss`, `.demo-hint`, `.muted-light`, `.segmented-tight`, `.onboarding-steps`, `.ws-panel-reopen`, `.fab`, `.claim-offer`, `.guided-float`, `.pd-edit`, `.history-who`, `.share-link-row`, `.rel-result`, `.suggest-box`, `.coparent-box`, `.lifeline`, `.timeline-item`, `.diff-list`, `.skeleton-card`, `.pd-skeleton`, `.empty-state`, `.split-btn`, `.tree-line-more`, `.print-option`, `.lookalike`, `.chips-row`, `.tree-keys`, `.card-hover`, `.animate-in`: all used.

**Orphans (classNames in TSX with no CSS):** `brand-word` (TopBar), `share-page` (ShareView), `sp-row`, `sp-photos` (PublicProfile), `kin-answer` (KinshipCard), `st-list`, `pay-form`, `pf-date`, `birth-order`, `bl-article`, `bl-prose-wrap`, `branch`, `existing`, `keep`, `old`, `editor`, `viewer`, `month`, `year`, `login`, `register`. Also the status-pill modifiers `shipped`, `in_production` and `cancelled` used by `app/staf/(shell)/cetak/page.tsx` have no CSS and fall back to the neutral pill (the print page maps shipped→`paid`, cancelled→`failed` itself).

**Unreachable UI:** the `TreeCard` toggle can render `+{hiddenCount}` only when collapsed, but `showToggle = hasChildren && !collapsed` (`TreeView.tsx:1299`), and `void hiddenCount;` (:1300).

### 5.7 Specificity hacks and footguns

- **The global `button` look** (:231–261) gives every `<button>` a border, `--surface` background, `--shadow-sm`, `min-height: 38px`, padding, inline-flex, 15px/550 text and `scale(0.98)` on press. **45 rules exist only to undo it** (`box-shadow: none` ×34, `background: transparent` ×30, `border: none` ×28, `min-height: 0` ×18, `padding: 0` ×16, `transform: none` ×3; list in Appendix F). Hover needs undoing too (`.lang-toggle button:hover`, `.segmented button:hover`, `.lp-seg button:hover`, `.tree-node-toggle:hover`, `.tab:hover`, `.link-btn:hover` …) because `button:hover` sets `--surface-2`.
- **Press transform collisions:** centred absolute buttons must restate their centring: `.tree-node-toggle:active { transform: translateX(-50%) scale(0.95) }` (:766), `.tree-fold:active` (:2694), `.input-affix .icon-btn:active { transform: translateY(-50%) scale(0.96) }` (:1846).
- **`input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"]), select { min-height: 42px }`** (:2750–2751). Its specificity (0,5,1) beats every class-based input rule, so compact inputs (inline comment form, staff search, title inputs, table filters) silently become 42px. `.row > input + select, .row > select + button, .row > input + button { min-height: 42px }` (:2763) has the same effect.
- **Component-level dark patches:** `:root[data-theme="dark"] .toast.success .toast-icon` (:1965), `:root[data-theme="dark"] .st-serp-title` (staff:104), `:root[data-theme="dark"] .bo` (staff:127).
- An ID selector: `#pricing .lp-sec-head` (landing:195).
- Deep context overrides: `.ws-panel.sheet .pd-head .avatar.lg` (0,5,0), `.tree-canvas.share .tree-node.founder.selected` (0,5,0).

### 5.8 Responsive system

- 13 distinct `max-width` breakpoints: 420, 480, 520, 560 (×4), 640, 720, 760, 820, 900, 960, 1000, 1024, 1100. Plus `(hover: none)` (:958), `(pointer: coarse)` (:2401: `.tree-add` grows to 32px), and `print`.
- JS breakpoints: 760 (`PHONE_QUERY`) and 820 (`compact`).
- Utility hiders with `!important`: `.hide-md` ≤1024, `.hide-sm` ≤820, `.hide-phone` ≤760.

### 5.9 Duplicated components

- **35 card-like containers** re-implement `surface + 1px border + radius` instead of `.card` (the scan finds 36 including `.card` itself): `.tree-keys`, `.tree-node`, `.share-link-url`, `.place-chip`, `.ws-panel`, `.palette`, `.onboarding-steps`, `.menu-pop`, `.modal-card`, `.plan-card`, `.date-chip`, `.cr-card`, `.heritage-item`, `.guided-float`, `.code-row`, `.share-dead-card`, `.merge-card`, `.birth-order-list li`, `.quick-rows li`, `.lp-demo`, `.lp-feat`, `.lp-voice`, `.lp-plan`, `.lp-always`, `.st-rows`, `.st-stats`, `.st-tools`, `.st-preview`, `.st-box`, `.bo-kpi`, `.bo-panel`, `.bo-table`, `.bo-pick ul`, `.bl-chip`, `.bl-share-btn` (`.card` itself appears in 79 className strings).
- **6 segmented controls:** `.segmented` :1851, `.seg-switch` :2726, `.lang-toggle` :1815, `.tree-focus` :596, `.lp-seg` landing:196, `.st-seg` staff:48.
- **About 13 pill/counter styles:** `.badge`, `.status-pill`, `.plan-badge`, `.plan-chip`, `.bo-pill`, `.conf`, `.save-chip`, `.lp-save`, `.tab-count`, `.occasion-count`, `.ws-proposals-count`, `.tree-node-pending`, `.panel-pending-dot`.
- **About 9 callout or notice boxes:** `.notice`, `.error`, `.suggest-box`, `.locked-feature`, `.panel-pending`, `.claim-strip`, `.sp-private`, `.lookalike`, `.joinreqs`/`.my-joinreq`.
- **About 6 chip styles:** `.person-chip`, `.sp-chip`, `.place-chip`, `.chip-btn`, `.chip-choice button`, `.bl-chip`.
- 2 skeletons (`.skeleton-card`, `.pd-skeleton`).

---

## 6. Dark-mode coverage gaps

1. **The print sheet breaks in dark.** `.print-sheet { background: #fff }` (:1334) keeps a white sheet while the title and meta use theme tokens: `--ink` dark `#e9eee6` on `#fff` is **1.18:1** and `--muted` is 2.58:1. Tree cards inside render as dark surfaces on the white sheet, and printing from dark mode prints near-white text. Print needs fixed "paper" tokens.
2. **White on `--forest-600` in dark** (`#7cc6a1`) = 2.01:1: `.bl-chip[aria-current]` (blog:22), `.bl-share-btn.copy:hover`/`.native:hover` (blog:97, :102).
3. **The landing demo `.lp-node-av`** puts white initials on the gender colours: 2.44 / 2.54 in dark (landing:70–71).
4. **The toast is inverted** (background `--ink`, so a light pill in dark). There's an override for the success icon (:1965), but the error icon `#ec8b72` on `#e9eee6` is 2.10:1.
5. **The select chevron** is a light-theme `#696459` data URI: 3.0:1 on dark `--input-bg`.
6. **The primary hover gets lighter in dark** (`#2a8a5d`), so white text drops to 4.29:1.
7. **Tree lines** `#45534a` are 2.29:1 on dark `--bg`; borders 1.33 / 1.74; focus ring 2.03.
8. **Elevation:** dark shadows don't read, and card vs canvas is 1.10:1.
9. **`app/global-error.tsx`** hard-codes the light palette; there's no dark variant.
10. **Browser chrome:** a single `themeColor` `#14503a` with no `media` variants (`layout.tsx:44`). Manifest `background_color` `#f3ede2` doesn't match either `--bg` (`#f6f5f0` / `#0f1411`), so the PWA splash shows a v1-era beige.
11. **Always-dark surfaces by design:** auth hero, share cover, landing privacy/final/footer bands, staff sidebar, poster/book mockups. This is fine, but their text colours are literals (§5.5).
12. **What is covered well:** the whole token block has dark values (48 overrides); brass, pending and danger ramps reach 7–10:1 in dark; landing and staff have their own dark variants; `color-scheme: dark` makes native controls dark.

---

## 7. Icon usage

- **Library:** `lucide-react` 0.460.0 (CLAUDE.md: "Icons (lucide) inherit color"). The global rule is only `.lucide { flex-shrink: 0 }` (:227); colour comes from `currentColor`, muted inside `.card-title`, `.notice`, `.add-row`, `.menu-icon` and `.palette-icon`.
- **113 distinct icons across 59 files; 299 icon elements.** Most imported: Lock 14 files, Check 12, Plus 10, X 10, Users 9, Trash2 8, Search 7, Copy 7, ArrowRight 6, ArrowLeft 6, Link2 5, MapPin 5, ChevronDown 5, Pencil 4, Network 4, Sparkles 4, AlertTriangle 4 (full table in Appendix G).
- **Sizes (13 different px values, no tokens):** 11 ×3, 12 ×9, 13 ×17, 14 ×56, 15 ×50, **16 ×104**, 17 ×2, 18 ×23, 20 ×7, 22 ×6, 24 ×4, 26 ×5, 28 ×3. The same icon appears at many sizes: Lock at 7 (11, 12, 13, 14, 15, 16, 18), Users at 7, Plus at 5. Adjacent controls also disagree: in the tree control bar Minus/Plus/Keyboard/Chevrons are 16 while Maximize2/Home are 15 (`TreeView.tsx:1099–1126`).
- **Stroke:** 292 elements use the default 2. Six tree micro-icons use 2.5 (fold chevron, family `Users`, ghost add/lock, toggle minus) and the tree "+" handle uses 2.75 (`TreeView.tsx:1226`). The brand Logo uses 1.7. There's no icon-stroke standard. The sibling nusantara-academy uses 1.75 everywhere.
- `LifeTimeline.tsx` passes sizes through an `ICON_PROPS` spread (Baby, Briefcase, Flower2, GraduationCap, Heart, Home, Landmark, Medal, Plane, Star).
- **Semantics:** `Flower2` marks death/memorial (OnThisDay "memorial", LifeTimeline "death", and `PersonDetailPanel.tsx:256` as the "mark deceased" action). Gender is never shown with an icon. Icon-only buttons carry `aria-label`s (tree controls, ThemeToggle, modal close `aria-label="Close"`, which is English-only in `Modal.tsx:64`).

---

## 8. Brand assets

- **Name.** The UI wordmark says **"Silsilah"** everywhere: `SITE_NAME = "Silsilah"` (`lib/site.ts:7`); `TopBar.tsx:57`; the title template `"%s · Silsilah"` (`layout.tsx:26`); manifest `"Silsilah — Family Trees"`; footers "© … Silsilah"; "Dibuat dengan Silsilah" / "Made with Silsilah". The live domain and brand is **"Jejak Silsilah"** (jejaksilsilah.id; the staff SERP preview hard-codes `jejaksilsilah.id › blog ›` at `app/staf/(shell)/blog/[id]/page.tsx:322`). The root default metadata is English, *"Silsilah: Your family's story, beautifully mapped"* and *"Build a living family tree with the people you love…"* (`layout.tsx:25–29`), and `<html lang>` falls back to `"en"` when the header is missing (`:54`). The brand gloss is "kisah keluargamu" (ID) / "your family lineage" (EN) (`lib/i18n.tsx:644`, `:16`).
- **Wordmark styling.** `.brand` (:414–425) is Fraunces 500, `--t-xl` 22px, `-0.02em`, colour `--forest-700`, with the mark in `--forest-600` (`.brand-logo` :426); `.brand-compact` is 18px. Login `.brand-lockup` (:1757–1765) is Fraunces 600 1.5rem, gold-400 mark on dark. Staff `.bo-brand` is Fraunces 1.2rem `#f1f5f1` + `<small>` "Staf" 10px 600 .14em uppercase gold-400.
- **Logo mark** (`components/Logo.tsx`). A 24×24 viewBox stroke icon: `fill="none"`, `stroke="currentColor"`, `strokeWidth={1.7}`, round caps and joins. Three hollow circles of r 2.4 at (12,5), (5.5,19) and (18.5,19). A stem `M12 7.4V12`, and a bracket `M5.5 16.6V14a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2.6` (up from the left child, a rounded r 2 corner, across at y 12, a rounded corner, down to the right child). It reads as **one parent over two children**: two generations, although the docstring says *"three generations joined by a lineage bracket"*. Default size 22; used at 16 (print footer), 20 (staff), 22 (app bar with context, pay/checkout, footers), 24 (app bar, landing nav, blog nav), 26 (share page, login mobile), 28 (login hero, join, landing "resolve" line, share header).
- **App icon** (`public/icon.svg`, 512×512). A rounded square `rx="112"` (21.9%) filled with a linear gradient (0,0)→(1,1): `#1a6b4c` → `#14503a` at 55% → `#0b241a`. Gold `#e0b84c` strokes, width 14, round caps: a trunk `M256 430 V300`, two cubic branches to (150,200) and (362,200), each splitting into two tips at (100,128)/(200,128) and (312,128)/(412,128). Filled dots: r 20 at (256,300), r 17 at (150,200) and (362,200), r 14 at (100,124), (200,124), (312,124), (412,124). This is **a 1→2→4 tree branching upward** (an ancestor fan), a different drawing from the UI mark. At favicon sizes it falls apart: at 16px the strokes are 0.44px and the top dots 0.88px, so only the green rounded square is readable; at 32px the strokes are 0.88px. `#e0b84c` is not a token (the nearest are `--gold-400` `#d8b566` light / `#e0c079` dark).
- **PNG icons.** `icon-192.png` and `icon-512.png` are RGBA with **rounded corners baked in** (transparent corners). `apple-touch-icon.png` is 180×180 RGB, full-bleed. The manifest lists the **180px apple icon as `"purpose": "maskable"`**. That's the wrong asset: it's too small, and its outer dots sit 73px from centre against a 72px safe radius. There is no 512 maskable icon, so Android launchers either mask the rounded "any" icon (double rounding, light corners) or crop.
- **Manifest** (`public/manifest.webmanifest`): name "Silsilah — Family Trees", short_name "Silsilah", English description "Build a living family tree with the people you love.", start_url "/", display "standalone", orientation "any", `background_color` `#f3ede2`, `theme_color` `#14503a`.
- **OG card** (`lib/og-image.tsx`), 1200×630. Background is the same radial gradient as `--grad-hero`, padding 64/72. Top row: the Logo redrawn with an `#e0b84c` stroke at 44px plus "Silsilah" 30px `#e8d9ad` (letterSpacing 1). Title in Fraunces italic 400, 76px, line-height 1.08, `#f5ecd6`, max-width 900: ID *"Pohon keluarga yang dibangun bersama."*, EN *"The family tree your relatives build together."* Kicker in Inter 500, 26px, uppercase, letterSpacing 2, `#b9cfc2`: *"Aplikasi silsilah keluarga · buatan Indonesia"* / *"Online family tree · made in Indonesia"*. A motif sits top-right at opacity .35: **an orthogonal top-down 1→2→4 tree** with `#58ad86` 3px lines and seven dots of r 14 (top three `#e0b84c`, bottom four `#c6dccf`). Blog and share OG images duplicate these literals.
- **Other tree drawings:** the login `TreeArt` (`app/login/page.tsx:236–259`) repeats the app-icon geometry in a 200 viewBox (lines `rgba(224,184,76,0.5)` 1.4, dots 0.9 alpha, 220px, opacity .35). Also the `.share-cover-ghost` SVG (:2621–2624), the blog card placeholder drawn in CSS gradients (blog:31–37: three dots plus a T connector), the landing poster SVG (landing:175–183), and `KinDemo` (landing). KinDemo draws the tree with **round solid-filled avatars, white initials and dashed gold couple lines**, which is unlike the product's rectangular cards with tinted ring avatars and solid gold couple lines. In the product, dashed means pending, adopted or placeholder.
- **Summary: three unrelated tree drawings** (UI bracket mark; upward curved 1-2-4 icon; top-down orthogonal 1-2-4 OG motif), about 10 golds, and about 25 greens.

---

## 9. Verdict

### 9.1 Strong: carry into the redesign

1. **The palette idea.** Deep evergreen plus antique brass on warm, slightly green neutrals reads as heritage, calm and family-archive without being twee, and green carries warm associations in Indonesia. The user likes it. The **core text ramp is excellent** (ink 15.3, ink-soft 8.2, muted 5.4 in light; 15.8, 11.2, 7.2 in dark).
2. **Text roles vs fill roles.** The ramp is used for text and inverts in dark, while `--accent-fill` stays deep in both themes so white text passes (8.63 / 5.56). Keep the concept and rename it semantically.
3. **Theme mechanics.** A pre-paint script, one dark block, a green-tinted dark palette rather than neutral grey, and the `silsilah_theme` key.
4. **Status triples** (text, tint, border) for danger, pending and brass, with *pending amber kept distinct from brass* (:42).
5. **Gender as a ring, never a card fill**, and **no religious symbol for the deceased** (TreeView.tsx:1375–1376). Both are good, culturally careful principles. Keep them, and give them a stronger encoding.
6. **The type pairing concept.** A soft display serif with an archival tone (Fraunces) plus a highly legible UI sans (Inter), with `text-wrap: balance`, tabular figures for dates (`.num, time` :211), and a 2-line name clamp.
7. **Interaction quality.** Menu keyboard model; ARIA Tabs; typed-confirmation dialog; toasts with Undo; the node focus ring (2px gap + 4px forest, 3.63:1, the one good focus style); keyboard tree navigation; minimap; focus modes (Garis keturunan / Semua / Leluhur / Keturunan); generation labels (Roman numerals + decade, e.g. "1960-an"); the one-time row-staggered share reveal, gated for reduced motion; per-family lines with rounded outer drops and lanes; dashed adoption drops; safe-area insets; `100dvh`; `overscroll-behavior: contain`; `overflow: clip` on the modal so the sticky Save bar works (:1710–1712).
8. **Restraint.** Hover changes colour only, with no lift; motion is short; reduced motion is respected globally.
9. **Measured-contrast comments** in the token block (muted, gold-600). Continue the practice, but measure everything, the way dearguest's `brand.css` annotates each token.

### 9.2 Weak

- **The tree's graphics fail non-text contrast in both themes.** Lines are 1.73 / 2.29, the couple line is 2.41 in light, and the deceased fill is 1.04. "Dashed" is overloaded with four meanings: deceased card (:709), pending (:2184, :2195), placeholder parent (:2392, :2397) and adopted drop (:2197). A deceased adopted child is a dashed drop into a dashed card. **Ended marriages are never drawn:** `end_date`/`end_reason` are captured in `MarriageForm.tsx:29–41`, but the renderer draws every spouse link as the same solid gold line.
- **Focus is barely visible** (ring 1.51 / 2.03; menu focus 1.14).
- **Control borders are 1.57:1**; placeholder is 3.44:1.
- **Typography isn't delivering its intent.** SOFT is never set and opsz isn't loaded; 64% of sizes are 13px or less for an audience that includes grandparents; inputs at 15px cause iOS zoom; seven weights; about 20 micro-label styles; 16 ad-hoc display clamps; faux italics in Inter.
- **No spacing, z-index or motion tokens.** There are 78 spacing atoms and 27% of radii are literal.
- **Architecture:** a 2.8k-line global stylesheet with a chronological 24% patch zone, 45 reset rules, domains split six ways, dead CSS, 13 breakpoints, 35 card clones, 6 segmented controls and about 13 pills.
- **Motion is enter-only, and the tree only moves its camera.** There's no touch pinch-zoom, every pan event re-renders all nodes, layout changes aren't animated (no FLIP), and the phone sheet animates `height`.
- **Brand:** three tree drawings, about 10 golds, the "Silsilah" vs "Jejak Silsilah" name mismatch, an unreadable favicon, a wrong maskable icon, and an English default title.
- **Dark-mode gaps** (§6).

### 9.3 The ten highest-leverage changes

Every replacement value below was checked with `candidates.py` (Appendix H).

1. **Re-found the CSS on layers and semantic tokens.** Split into `styles/tokens.css` (primitives + semantic roles, light/dark), `base.css`, `components/*.css` and `features/*.css`, ordered by `@layer reset, tokens, base, components, features, utilities;`. Make the global `button` unstyled and have `.btn` variants opt in. That removes the 45 reset rules and the `input:not()` (0,5,1) footgun, and lets each feature's CSS sit in one place. Delete the dead blocks in §5.6.

2. **Fix the colour roles that fail, keeping the palette's character:**
   - `--border` stays for dividers. Add `--border-control` at `#857f71` light (3.98 on surface, 3.65 on bg) and `#6a786e` dark (3.66 / 4.01).
   - `--link-parent` `#8c8676` (3.32) light / `#64756a` (3.81) dark.
   - `--link-couple` `#9c7426` (3.89) light.
   - `--placeholder` `#716b60` (5.28) / `#8a9487` (5.39).
   - Focus: `outline: 2px solid var(--focus); outline-offset: 2px`, with `--focus` = forest-600 (`#1d7150` 5.45 / `#7cc6a1` 9.26).
   - Avatar initial inks: male `#2f6553` (5.66), female `#8c4b36` (5.59) on their tints.
   - Dark primary hover goes *darker*: `#1f6a48` (6.54).
   - On-deep tokens: gold text `#f5dc9f` (4.80), body at α .9 (5.02).
   - Toast error icon per theme: `#f08a70` (6.82) on the light toast's dark ink, `#b0412a` (4.91) on the dark theme's light toast.
   - Optional headroom for small brass text: `--gold-600` `#7f5c1d` (5.17 on gold-100).

3. **One tree visual language that is legible for every family structure.**
   - Solid lines for biological descent at ≥3:1 and 1.75–2px.
   - Adoption gets its own line style (for example a double or dotted drop), with a legend.
   - Dashes are reserved for "not real yet" (pending, placeholder).
   - Deceased gets a clearly different but non-religious treatment: a toned fill with a visible step from the canvas, a sepia photo, and an always-shown lifespan.
   - Couple lines carry state: current, ended by divorce (a gap or break mark), widowed (`end_reason` = death); plus multiple-marriage ordering.
   - The gender encoding should survive colour blindness (ring weight 2px solid, or a small shape cue alongside hue).
   - Node names at 14–15px, with semantic zoom below k ≈ 0.6 (name only, larger) so names stay ≥11px on screen.

4. **Make the typography do what the comment promises.**
   - `Fraunces({ axes: ["SOFT", "opsz"] … })` (WONK optional for the italic), and set `font-variation-settings: "SOFT" 50–100` on display.
   - Text floor 14px for UI and 16px for body and **all inputs** (fixes the iOS zoom).
   - Weights 400/500/600 only (700 reserved for numerals or counters).
   - One `eyebrow`/`overline` style.
   - Display tokens (`--t-display-1..3` as fluid clamps) replacing the 16 ad-hoc clamps.
   - Either load Inter italic or stop italicizing sans.

5. **A motion system modelled on the user's other projects.** nusantara-academy's "gerak tenang" (`DESIGN.md` §5.1) uses `--dur-press` 120, `--dur-state` 200, `--dur-move` 320, `--dur-exit` 200, `--dur-reveal` 600, plus `--ease` `cubic-bezier(0.2,0,0,1)`, enter `cubic-bezier(0.05,0.7,0.1,1)`, exit `cubic-bezier(0.3,0,0.8,0.15)`, and a settle curve with at most 2.4% overshoot. dearguest's `brand.css` uses press 100 / fast 180 / ui 280 / base 600 plus ease, move, exit, stamp and sheet curves. Apply it here:
   - **Exits for Modal, Menu, BottomSheet, Palette and Toast**, using native `<dialog>` with `@starting-style` and `transition-behavior: allow-discrete`, or a `data-state="closing"` pattern.
   - Sheets move with transform, not height.
   - Extend the reduced-motion rule to zero delays and run loops once.

6. **A tree camera built for phones.**
   - Two-pointer pinch zoom and pan; double-tap to zoom; flick inertia.
   - Transforms written to the `.tree-world` style in a rAF loop (no React state per frame), with `React.memo(TreeCard)` and stable callbacks.
   - Animate layout changes (FLIP from the previous node positions) when adding, folding or unfolding, and when switching lines.
   - Respect `prefers-reduced-motion` in JS too.

7. **Consolidate components.** One Card, one Segmented, one Pill/Badge (tone × size), one Callout, one Chip, one Skeleton, one IconButton (with 44px touch targets on coarse pointers; today `.tree-add` is 24px, `.person-chip-x` 24, `.tree-node-family` 20, `.tree-fold`/`.tree-ghost-add`/`.pd-edit` 26, `.tree-ctrl` 32, `.icon-btn.sm` 30). Add the missing status-pill states (shipped, in_production, cancelled).

8. **Scales.**
   - Spacing on a 4-pt grid (4, 8, 12, 16, 20, 24, 32, 40, 48, 64).
   - Radius: keep 6 / 8 / 12 / 16 / 22 / pill, but ban literals.
   - z-index tokens: canvas, canvas-chrome, panel, sticky, appbar, popover, overlay, modal, confirm, toast.
   - Elevation tokens that, in dark, step surface lightness rather than relying on shadow.
   - Icon sizes 16 / 20 / 24 with one stroke width (1.75, matching the sibling project).
   - Collapse the breakpoints to about 4 (480, 760, 1024, 1280), shared by CSS and JS.

9. **Unify the brand.**
   - Choose one lineage glyph and draw it at all sizes, with a small-size cut for 16/32px favicons.
   - One brand gold token for on-dark use, replacing `#e0b84c`, `#e0c079` and `#ebcd8b`.
   - Regenerate the icons: a 512 maskable with ~20% safe padding; the "any" icons without baked-in corners.
   - Manifest `background_color` = `--bg`; `theme-color` per scheme.
   - Settle "Jejak Silsilah" vs "Silsilah" across the wordmark, titles, manifest, OG and footers, with Indonesian default metadata and `lang="id"` as the fallback.
   - The landing demo should look like the product's real tree.

10. **Close the dark-mode gaps** (§6): fixed `--paper`/`--on-paper` tokens for print; replace white-on-`--forest-600` with `--accent-fill`, or dark text on light green (`#0f1411` on `#7cc6a1` = 9.26); the select chevron as a `mask-image` coloured by `currentColor`; per-theme toast icons; a dark global-error page; dark `theme-color`.

### 9.4 Opinion on palette and typography (for the designers)

- **Palette:** keep the evergreen as the brand anchor (`#16563d` fill / `#1d7150` link), and keep brass as a *rare* heirloom accent (founders, generation numerals, the share cover, premium) rather than a second UI colour. Today it serves eyebrows, pending payments, owner badges, plan chips, locked features, timeline dots, minimap and couple lines. Keep the warm off-white canvas (`#f6f5f0`), but give the canvas and cards real separation (borders ≥3:1 on controls, or a slightly deeper canvas), and give the tree lines real ink. Collapse about 25 greens and about 10 golds into one primitive ramp each, with semantic aliases referencing them via `var()`.
- **Type:** Fraunces is a good fit for an Indonesian family-heritage product (warm, bookish, soft-serif). Use it properly (opsz + SOFT) and only for display, names on profile and share surfaces, and numerals. Inter remains a strong UI choice for small-screen legibility; the problem is the sizes (too small), not the family. If a more local voice is wanted for UI, Plus Jakarta Sans is the obvious candidate, but nusantara-academy already uses it as its only family, so Inter keeps the two products distinct.

---

## Appendix A. Token table (machine output of `tokens.py`)

| Token | Light | Dark | Defined at | CSS refs | TSX refs | Files |
|---|---|---|---|---|---|---|
| `--forest-900` | `#0a2a1e` | `#d7efe2` | app/globals.css:10 / dark app/globals.css:118 | 0 | 0 |  |
| `--forest-800` | `#0f3d2b` | `#b5e0c9` | app/globals.css:11 / dark app/globals.css:119 | 0 | 0 |  |
| `--forest-700` | `#16563d` | `#8ccfac` | app/globals.css:12 / dark app/globals.css:120 | 26 | 0 | globals.css |
| `--forest-600` | `#1d7150` | `#7cc6a1` | app/globals.css:13 / dark app/globals.css:121 | 58 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--forest-500` | `#2c9068` | `#5fb38a` | app/globals.css:14 / dark app/globals.css:122 | 19 | 0 | globals.css |
| `--forest-400` | `#58ad86` | `#4c9d77` | app/globals.css:15 / dark app/globals.css:123 | 10 | 0 | globals.css |
| `--forest-tint` | `#e4efe8` | `#1a2f25` | app/globals.css:16 / dark app/globals.css:124 | 32 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--accent-fill` | `#16563d` | `#23764f` | app/globals.css:19 / dark app/globals.css:126 | 11 | 0 | globals.css, landing.css |
| `--accent-fill-hover` | `#1d7150` | `#2a8a5d` | app/globals.css:20 / dark app/globals.css:127 | 3 | 0 | globals.css |
| `--on-accent` | `#ffffff` | `` | app/globals.css:21 | 6 | 0 | globals.css, landing.css |
| `--gold-600` | `#8a6420` | `#d9b467` | app/globals.css:24 / dark app/globals.css:129 | 36 | 0 | globals.css, landing.css |
| `--gold-500` | `#c19a45` | `#c9a24f` | app/globals.css:25 / dark app/globals.css:130 | 30 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--gold-400` | `#d8b566` | `#e0c079` | app/globals.css:26 / dark app/globals.css:131 | 19 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--gold-100` | `#f5ecd6` | `#30281a` | app/globals.css:27 / dark app/globals.css:132 | 26 | 0 | globals.css, landing.css |
| `--gold-border` | `#e8d9ad` | `#57481f` | app/globals.css:28 / dark app/globals.css:133 | 12 | 0 | globals.css, landing.css |
| `--cream` | `#faf9f5` | `#141b16` | app/globals.css:31 / dark app/globals.css:135 | 0 | 0 |  |
| `--parchment` | `#f2f0ea` | `#18201a` | app/globals.css:32 / dark app/globals.css:136 | 0 | 0 |  |
| `--sand` | `#ebe7dd` | `#232d26` | app/globals.css:33 / dark app/globals.css:137 | 4 | 0 | globals.css |
| `--ink` | `#1b1f1a` | `#e9eee6` | app/globals.css:35 / dark app/globals.css:139 | 62 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--ink-soft` | `#454b43` | `#c3cbbf` | app/globals.css:36 / dark app/globals.css:140 | 76 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--muted` | `#696459` | `#9aa496` | app/globals.css:37 / dark app/globals.css:141 | 98 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--placeholder` | `#8f8a7e` | `#727c70` | app/globals.css:38 / dark app/globals.css:142 | 1 | 0 | globals.css |
| `--danger` | `#b0412a` | `#ec8b72` | app/globals.css:39 / dark app/globals.css:143 | 25 | 0 | globals.css, staff.css |
| `--danger-soft` | `#f8e6e0` | `#3a221c` | app/globals.css:40 / dark app/globals.css:144 | 10 | 0 | globals.css, staff.css |
| `--danger-border` | `#ecc5b9` | `#5c3328` | app/globals.css:41 / dark app/globals.css:145 | 3 | 0 | globals.css, staff.css |
| `--pending` | `#9a5a00` | `#f0b45a` | app/globals.css:43 / dark app/globals.css:146 | 16 | 0 | globals.css |
| `--pending-tint` | `#fff3dc` | `#33260f` | app/globals.css:44 / dark app/globals.css:147 | 11 | 0 | globals.css |
| `--pending-border` | `#e9c37a` | `#6e5320` | app/globals.css:45 / dark app/globals.css:148 | 9 | 0 | globals.css |
| `--bg` | `#f6f5f0` | `#0f1411` | app/globals.css:48 / dark app/globals.css:150 | 20 | 0 | globals.css, landing.css, staff.css |
| `--surface` | `#ffffff` | `#171e1a` | app/globals.css:49 / dark app/globals.css:151 | 83 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--surface-2` | `#f2f0ea` | `#1e2722` | app/globals.css:50 / dark app/globals.css:152 | 66 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--surface-raised` | `rgba(255, 255, 255, 0.94)` | `rgba(28, 37, 32, 0.94)` | app/globals.css:51 / dark app/globals.css:153 | 3 | 0 | globals.css |
| `--border` | `#e6e2d8` | `#2a352e` | app/globals.css:52 / dark app/globals.css:154 | 120 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--border-strong` | `#d4cec0` | `#3a473f` | app/globals.css:53 / dark app/globals.css:155 | 38 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--topbar-bg` | `rgba(255, 255, 255, 0.86)` | `rgba(18, 25, 21, 0.86)` | app/globals.css:54 / dark app/globals.css:156 | 2 | 0 | globals.css, landing.css |
| `--input-bg` | `#ffffff` | `#141a17` | app/globals.css:55 / dark app/globals.css:157 | 1 | 0 | globals.css |
| `--input-glass` | `rgba(255, 255, 255, 0.94)` | `rgba(26, 35, 30, 0.94)` | app/globals.css:56 / dark app/globals.css:158 | 0 | 0 |  |
| `--overlay` | `rgba(14, 22, 18, 0.45)` | `rgba(0, 0, 0, 0.6)` | app/globals.css:57 / dark app/globals.css:159 | 1 | 0 | globals.css |
| `--canvas-dot` | `rgba(27, 31, 26, 0.08)` | `rgba(233, 238, 230, 0.07)` | app/globals.css:58 / dark app/globals.css:160 | 2 | 0 | globals.css, landing.css |
| `--person-male` | `#3f7d68` | `#6fb39a` | app/globals.css:61 / dark app/globals.css:162 | 6 | 0 | globals.css, landing.css |
| `--person-female` | `#b0664c` | `#d99178` | app/globals.css:62 / dark app/globals.css:163 | 7 | 0 | globals.css, landing.css |
| `--person-neutral` | `#7d786c` | `#9aa496` | app/globals.css:63 / dark app/globals.css:164 | 5 | 0 | globals.css |
| `--link-parent` | `#c4bca9` | `#45534a` | app/globals.css:66 / dark app/globals.css:166 | 3 | 0 | globals.css, landing.css |
| `--link-couple` | `#c19a45` | `#b8954a` | app/globals.css:67 / dark app/globals.css:167 | 2 | 0 | globals.css, landing.css |
| `--link-hi` | `#1d7150` | `#7cc6a1` | app/globals.css:68 / dark app/globals.css:168 | 3 | 0 | globals.css, landing.css |
| `--grad-hero` | `radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)` | `` | app/globals.css:71 | 2 | 0 | globals.css |
| `--grad-gold` | `linear-gradient(135deg, var(--gold-400), var(--gold-500))` | `` | app/globals.css:72 | 2 | 0 | globals.css |
| `--grad-forest` | `linear-gradient(135deg, var(--accent-fill-hover), var(--accent-fill))` | `` | app/globals.css:73 | 0 | 0 |  |
| `--shadow-sm` | `0 1px 2px rgba(20, 30, 24, 0.06)` | `0 1px 2px rgba(0, 0, 0, 0.4)` | app/globals.css:75 / dark app/globals.css:170 | 18 | 0 | globals.css, landing.css |
| `--shadow` | `0 8px 24px -12px rgba(20, 30, 24, 0.22), 0 1px 2px rgba(20, 30, 24, 0.06)` | `0 10px 28px -12px rgba(0, 0, 0, 0.7), 0 1px 2px rgba(0, 0, 0, 0.4)` | app/globals.css:76 / dark app/globals.css:171 | 11 | 0 | globals.css, landing.css |
| `--shadow-lg` | `0 24px 56px -20px rgba(10, 30, 22, 0.32), 0 4px 12px -6px rgba(10, 30, 22, 0.12)` | `0 28px 60px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)` | app/globals.css:77 / dark app/globals.css:172 | 11 | 0 | globals.css, landing.css |
| `--ring` | `0 0 0 3px rgba(29, 113, 80, 0.28)` | `0 0 0 3px rgba(124, 198, 161, 0.32)` | app/globals.css:78 / dark app/globals.css:173 | 7 | 0 | globals.css, landing.css |
| `--r-xs` | `6px` | `` | app/globals.css:81 | 12 | 0 | globals.css, landing.css |
| `--r-sm` | `8px` | `` | app/globals.css:82 | 44 | 0 | globals.css, landing.css, staff.css |
| `--r` | `12px` | `` | app/globals.css:83 | 33 | 0 | globals.css, landing.css |
| `--r-lg` | `16px` | `` | app/globals.css:84 | 28 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--r-xl` | `22px` | `` | app/globals.css:85 | 5 | 0 | globals.css, blog.css, landing.css |
| `--r-full` | `999px` | `` | app/globals.css:86 | 44 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--t-2xs` | `0.6875rem` | `` | app/globals.css:89 | 23 | 0 | globals.css, landing.css |
| `--t-xs` | `0.75rem` | `` | app/globals.css:90 | 61 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--t-sm` | `0.8125rem` | `` | app/globals.css:91 | 98 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--t-md` | `0.9375rem` | `` | app/globals.css:92 | 55 | 0 | globals.css, landing.css, staff.css |
| `--t-base` | `1rem` | `` | app/globals.css:93 | 4 | 0 | globals.css, landing.css |
| `--t-lg` | `1.125rem` | `` | app/globals.css:94 | 16 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--t-xl` | `1.375rem` | `` | app/globals.css:95 | 18 | 0 | globals.css |
| `--t-2xl` | `1.75rem` | `` | app/globals.css:96 | 8 | 0 | globals.css |
| `--t-3xl` | `2.25rem` | `` | app/globals.css:97 | 0 | 0 |  |
| `--t-4xl` | `2.75rem` | `` | app/globals.css:98 | 1 | 0 | globals.css |
| `--font-serif` | `var(--font-display), "Iowan Old Style", Palatino, Georgia, serif` | `` | app/globals.css:100 | 39 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--font-sans` | `var(--font-body), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` | `` | app/globals.css:101 | 26 | 0 | globals.css, blog.css, landing.css, staff.css |
| `--content-max` | `1200px` | `` | app/globals.css:104 | 2 | 0 | globals.css |
| `--gutter` | `clamp(1rem, 4vw, 2rem)` | `` | app/globals.css:105 | 4 | 0 | globals.css |
| `--appbar-h` | `56px` | `` | app/globals.css:106 | 3 | 0 | globals.css |
| `--ease` | `cubic-bezier(0.4, 0, 0.2, 1)` | `` | app/globals.css:108 | 41 | 0 | globals.css, blog.css, landing.css |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | `` | app/globals.css:109 | 17 | 0 | globals.css |
| `--c` | `var(--person-neutral) @.avatar; var(--person-male) @.avatar.male; var(--person-female) @.avatar.female; var(--forest-600) @.avatar.brand-av; var(--muted) @.faces .avatar.more; var(--person-neutral) @.profile-photo; var(--person-male) @.profile-photo.male; var(--person-female) @.profile-photo.female; var(--person-neutral) @.sp-portrait; var(--person-male) @.sp-portrait.male; var(--person-female) @.sp-portrait.female; var(--person-neutral) @.sp-chip-av; var(--person-male) @.sp-chip-av.male; var(--person-female) @.sp-chip-av.female` | `` | app/globals.css:523 (.avatar); app/globals.css:540 (.avatar.male); app/globals.css:541 (.avatar.female); app/globals.css:542 (.avatar.brand-av); app/globals.css:810 (.faces .avatar.more); app/globals.css:987 (.profile-photo); app/globals.css:1000 (.profile-photo.male); app/globals.css:1001 (.profile-photo.female); app/globals.css:2503 (.sp-portrait); app/globals.css:2510 (.sp-portrait.male); app/globals.css:2511 (.sp-portrait.female); app/globals.css:2543 (.sp-chip-av); app/globals.css:2548 (.sp-chip-av.male); app/globals.css:2549 (.sp-chip-av.female) | 9 | 0 | globals.css |
| `--lp-deep` | `#0f3d2b` | `#102a1f` | components/landing/landing.css:6 / dark components/landing/landing.css:13 | 5 | 0 | blog.css, landing.css |
| `--lp-deep-2` | `#0b2a1e` | `#0a1c14` | components/landing/landing.css:7 / dark components/landing/landing.css:14 | 1 | 0 | landing.css |
| `--lp-on-deep` | `#eef4ef` | `#e9eee6` | components/landing/landing.css:8 / dark components/landing/landing.css:15 | 12 | 0 | blog.css, landing.css |
| `--lp-on-deep-soft` | `#b9cfc2` | `#9fb8a9` | components/landing/landing.css:9 / dark components/landing/landing.css:16 | 10 | 0 | blog.css, landing.css |
| `--lp-on-deep-line` | `rgba(255, 255, 255, 0.12)` | `rgba(255, 255, 255, 0.1)` | components/landing/landing.css:10 / dark components/landing/landing.css:17 | 2 | 0 | landing.css |
| `--bo-side` | `#0f3d2b @.bo; #0b1a12 @:root[data-theme="dark"] .bo` | `` | components/staff/staff.css:126 (.bo); components/staff/staff.css:127 (:root[data-theme="dark"] .bo) | 2 | 0 | staff.css |

### Referenced but not defined (with fallback or broken)
- `--font-body`: 1 refs
- `--font-display`: 1 refs
- `--font-mono`: 3 refs
- `--row`: 2 refs
- `--shadow-md`: 1 refs

### Custom properties set inline from TSX
- `--row`: components/tree-view/TreeView.tsx:886, components/tree-view/TreeView.tsx:939

### Defined but never referenced (CSS+TSX var() count == 0)
- `--forest-900`
- `--forest-800`
- `--cream`
- `--parchment`
- `--input-glass`
- `--grad-forest`
- `--t-3xl`


## Appendix B. WCAG contrast, all pairs (machine output of `contrast.py`)

Kinds: body = needs 4.5:1, large = 3:1, ui = 3:1 (WCAG 1.4.11). "not used in this theme" marks a theme-specific pairing. Alpha surfaces are composited over `--bg`; `mix(A,p,B)` = `color-mix(in srgb, A p%, B)`.

| Pair | Kind | Light ratio | Light | Dark ratio | Dark | Where |
|---|---|---|---|---|---|---|
| ink on bg | body | 15.30 | #1b1f1a / #f6f5f0 | 15.81 | #e9eee6 / #0f1411 | core ramp |
| ink on surface | body | 16.70 | #1b1f1a / #ffffff | 14.42 | #e9eee6 / #171e1a | core ramp |
| ink on surface-2 | body | 14.65 | #1b1f1a / #f2f0ea | 13.03 | #e9eee6 / #1e2722 | core ramp |
| ink on sand | body | 13.52 | #1b1f1a / #ebe7dd | 12.09 | #e9eee6 / #232d26 | core ramp |
| ink on forest-tint | body | 14.16 | #1b1f1a / #e4efe8 | 12.07 | #e9eee6 / #1a2f25 | core ramp |
| ink on gold-100 | body | 14.20 | #1b1f1a / #f5ecd6 | 12.35 | #e9eee6 / #30281a | core ramp |
| ink on pending-tint | body | 15.19 | #1b1f1a / #fff3dc | 12.52 | #e9eee6 / #33260f | core ramp |
| ink on danger-soft | body | 13.83 | #1b1f1a / #f8e6e0 | 12.51 | #e9eee6 / #3a221c | core ramp |
| ink-soft on bg | body | 8.22 | #454b43 / #f6f5f0 | 11.18 | #c3cbbf / #0f1411 | core ramp |
| ink-soft on surface | body | 8.97 | #454b43 / #ffffff | 10.20 | #c3cbbf / #171e1a | core ramp |
| ink-soft on surface-2 | body | 7.87 | #454b43 / #f2f0ea | 9.22 | #c3cbbf / #1e2722 | core ramp |
| ink-soft on sand | body | 7.27 | #454b43 / #ebe7dd | 8.55 | #c3cbbf / #232d26 | core ramp |
| ink-soft on forest-tint | body | 7.61 | #454b43 / #e4efe8 | 8.54 | #c3cbbf / #1a2f25 | core ramp |
| ink-soft on gold-100 | body | 7.63 | #454b43 / #f5ecd6 | 8.74 | #c3cbbf / #30281a | core ramp |
| ink-soft on pending-tint | body | 8.16 | #454b43 / #fff3dc | 8.85 | #c3cbbf / #33260f | core ramp |
| ink-soft on danger-soft | body | 7.43 | #454b43 / #f8e6e0 | 8.85 | #c3cbbf / #3a221c | core ramp |
| muted on bg | body | 5.39 | #696459 / #f6f5f0 | 7.20 | #9aa496 / #0f1411 | core ramp |
| muted on surface | body | 5.89 | #696459 / #ffffff | 6.57 | #9aa496 / #171e1a | core ramp |
| muted on surface-2 | body | 5.17 | #696459 / #f2f0ea | 5.94 | #9aa496 / #1e2722 | core ramp |
| muted on sand | body | 4.77 | #696459 / #ebe7dd | 5.51 | #9aa496 / #232d26 | core ramp |
| muted on forest-tint | body | 4.99 | #696459 / #e4efe8 | 5.50 | #9aa496 / #1a2f25 | core ramp |
| muted on gold-100 | body | 5.00 | #696459 / #f5ecd6 | 5.63 | #9aa496 / #30281a | core ramp |
| muted on pending-tint | body | 5.36 | #696459 / #fff3dc | 5.70 | #9aa496 / #33260f | core ramp |
| muted on danger-soft | body | 4.87 | #696459 / #f8e6e0 | 5.70 | #9aa496 / #3a221c | core ramp |
| placeholder on bg | body | 3.15 | #8f8a7e / #f6f5f0 **(<4.5)** | 4.28 | #727c70 / #0f1411 **(<4.5)** | core ramp |
| placeholder on surface | body | 3.44 | #8f8a7e / #ffffff **(<4.5)** | 3.91 | #727c70 / #171e1a **(<4.5)** | core ramp |
| placeholder on surface-2 | body | 3.02 | #8f8a7e / #f2f0ea **(<4.5)** | 3.53 | #727c70 / #1e2722 **(<4.5)** | core ramp |
| placeholder on sand | body | 2.79 | #8f8a7e / #ebe7dd **FAIL** | 3.28 | #727c70 / #232d26 **(<4.5)** | core ramp |
| placeholder on forest-tint | body | 2.92 | #8f8a7e / #e4efe8 **FAIL** | 3.27 | #727c70 / #1a2f25 **(<4.5)** | core ramp |
| placeholder on gold-100 | body | 2.92 | #8f8a7e / #f5ecd6 **FAIL** | 3.35 | #727c70 / #30281a **(<4.5)** | core ramp |
| placeholder on pending-tint | body | 3.13 | #8f8a7e / #fff3dc **(<4.5)** | 3.39 | #727c70 / #33260f **(<4.5)** | core ramp |
| placeholder on danger-soft | body | 2.85 | #8f8a7e / #f8e6e0 **FAIL** | 3.39 | #727c70 / #3a221c **(<4.5)** | core ramp |
| forest-700 on bg | body | 7.91 | #16563d / #f6f5f0 | 10.31 | #8ccfac / #0f1411 | brand text ramp |
| forest-700 on surface | body | 8.63 | #16563d / #ffffff | 9.41 | #8ccfac / #171e1a | brand text ramp |
| forest-700 on surface-2 | body | 7.58 | #16563d / #f2f0ea | 8.50 | #8ccfac / #1e2722 | brand text ramp |
| forest-700 on forest-tint | body | 7.32 | #16563d / #e4efe8 | 7.88 | #8ccfac / #1a2f25 | brand text ramp |
| forest-700 on gold-100 | body | 7.34 | #16563d / #f5ecd6 | 8.06 | #8ccfac / #30281a | brand text ramp |
| forest-600 on bg | body | 5.45 | #1d7150 / #f6f5f0 | 9.26 | #7cc6a1 / #0f1411 | brand text ramp |
| forest-600 on surface | body | 5.95 | #1d7150 / #ffffff | 8.45 | #7cc6a1 / #171e1a | brand text ramp |
| forest-600 on surface-2 | body | 5.22 | #1d7150 / #f2f0ea | 7.64 | #7cc6a1 / #1e2722 | brand text ramp |
| forest-600 on forest-tint | body | 5.05 | #1d7150 / #e4efe8 | 7.07 | #7cc6a1 / #1a2f25 | brand text ramp |
| forest-600 on gold-100 | body | 5.06 | #1d7150 / #f5ecd6 | 7.24 | #7cc6a1 / #30281a | brand text ramp |
| forest-500 on bg | body | 3.63 | #2c9068 / #f6f5f0 **(<4.5)** | 7.36 | #5fb38a / #0f1411 | brand text ramp |
| forest-500 on surface | body | 3.97 | #2c9068 / #ffffff **(<4.5)** | 6.71 | #5fb38a / #171e1a | brand text ramp |
| forest-500 on surface-2 | body | 3.48 | #2c9068 / #f2f0ea **(<4.5)** | 6.07 | #5fb38a / #1e2722 | brand text ramp |
| forest-500 on forest-tint | body | 3.36 | #2c9068 / #e4efe8 **(<4.5)** | 5.62 | #5fb38a / #1a2f25 | brand text ramp |
| forest-500 on gold-100 | body | 3.37 | #2c9068 / #f5ecd6 **(<4.5)** | 5.75 | #5fb38a / #30281a | brand text ramp |
| forest-400 on bg | body | 2.49 | #58ad86 / #f6f5f0 **FAIL** | 5.67 | #4c9d77 / #0f1411 | brand text ramp |
| forest-400 on surface | body | 2.71 | #58ad86 / #ffffff **FAIL** | 5.17 | #4c9d77 / #171e1a | brand text ramp |
| forest-400 on surface-2 | body | 2.38 | #58ad86 / #f2f0ea **FAIL** | 4.67 | #4c9d77 / #1e2722 | brand text ramp |
| forest-400 on forest-tint | body | 2.30 | #58ad86 / #e4efe8 **FAIL** | 4.33 | #4c9d77 / #1a2f25 **(<4.5)** | brand text ramp |
| forest-400 on gold-100 | body | 2.31 | #58ad86 / #f5ecd6 **FAIL** | 4.43 | #4c9d77 / #30281a **(<4.5)** | brand text ramp |
| gold-600 on bg | body | 4.90 | #8a6420 / #f6f5f0 | 9.46 | #d9b467 / #0f1411 | brass text ramp |
| gold-600 on surface | body | 5.35 | #8a6420 / #ffffff | 8.63 | #d9b467 / #171e1a | brass text ramp |
| gold-600 on surface-2 | body | 4.70 | #8a6420 / #f2f0ea | 7.80 | #d9b467 / #1e2722 | brass text ramp |
| gold-600 on gold-100 | body | 4.55 | #8a6420 / #f5ecd6 | 7.39 | #d9b467 / #30281a | brass text ramp |
| gold-600 on forest-tint | body | 4.54 | #8a6420 / #e4efe8 | 7.23 | #d9b467 / #1a2f25 | brass text ramp |
| gold-500 on bg | body | 2.41 | #c19a45 / #f6f5f0 **FAIL** | 7.77 | #c9a24f / #0f1411 | brass text ramp |
| gold-500 on surface | body | 2.63 | #c19a45 / #ffffff **FAIL** | 7.08 | #c9a24f / #171e1a | brass text ramp |
| gold-500 on surface-2 | body | 2.31 | #c19a45 / #f2f0ea **FAIL** | 6.40 | #c9a24f / #1e2722 | brass text ramp |
| gold-500 on gold-100 | body | 2.24 | #c19a45 / #f5ecd6 **FAIL** | 6.07 | #c9a24f / #30281a | brass text ramp |
| gold-500 on forest-tint | body | 2.23 | #c19a45 / #e4efe8 **FAIL** | 5.93 | #c9a24f / #1a2f25 | brass text ramp |
| gold-400 on bg | body | 1.79 | #d8b566 / #f6f5f0 **FAIL** | 10.62 | #e0c079 / #0f1411 | brass text ramp |
| gold-400 on surface | body | 1.96 | #d8b566 / #ffffff **FAIL** | 9.69 | #e0c079 / #171e1a | brass text ramp |
| gold-400 on surface-2 | body | 1.72 | #d8b566 / #f2f0ea **FAIL** | 8.76 | #e0c079 / #1e2722 | brass text ramp |
| gold-400 on gold-100 | body | 1.67 | #d8b566 / #f5ecd6 **FAIL** | 8.30 | #e0c079 / #30281a | brass text ramp |
| gold-400 on forest-tint | body | 1.66 | #d8b566 / #e4efe8 **FAIL** | 8.11 | #e0c079 / #1a2f25 | brass text ramp |
| danger on bg | body | 5.29 | #b0412a / #f6f5f0 | 7.53 | #ec8b72 / #0f1411 | status |
| danger on surface | body | 5.78 | #b0412a / #ffffff | 6.87 | #ec8b72 / #171e1a | status |
| danger on surface-2 | body | 5.07 | #b0412a / #f2f0ea | 6.21 | #ec8b72 / #1e2722 | status |
| danger on danger-soft | body | 4.78 | #b0412a / #f8e6e0 | 5.96 | #ec8b72 / #3a221c | status |
| pending on bg | body | 5.01 | #9a5a00 / #f6f5f0 | 10.09 | #f0b45a / #0f1411 | status |
| pending on surface | body | 5.47 | #9a5a00 / #ffffff | 9.20 | #f0b45a / #171e1a | status |
| pending on pending-tint | body | 4.98 | #9a5a00 / #fff3dc | 7.99 | #f0b45a / #33260f | status |
| ink on surface-raised | body | 16.61 | #1b1f1a / #fefefe | 13.52 | #e9eee6 / #1b241f | .tree-float, .tree-line, .tree-gen |
| muted on surface-raised | body | 5.86 | #696459 / #fefefe | 6.16 | #9aa496 / #1b241f | .tree-gen, .tree-zoom |
| gold-600 on surface-raised | large | 5.32 | #8a6420 / #fefefe | 8.09 | #d9b467 / #1b241f | .tree-gen b (13px serif) |
| ink-soft on topbar-bg | body | 8.86 | #454b43 / #fefefd | 10.80 | #c3cbbf / #121814 | .lp-links a, ghost buttons in topbar |
| muted on topbar-bg | body | 5.82 | #696459 / #fefefd | 6.95 | #9aa496 / #121814 | .ws-crumb, .ws-count |
| forest-700 on topbar-bg | body | 8.53 | #16563d / #fefefd | 9.96 | #8ccfac / #121814 | .brand, .share-cta |
| on-accent on accent-fill | body | 8.63 | #ffffff / #16563d | 5.56 | #ffffff / #23764f | button.primary, .tree-add, .chip-btn.on, .lp-plan-pop |
| on-accent on accent-fill-hover | body | 5.95 | #ffffff / #1d7150 | 4.29 | #ffffff / #2a8a5d **(<4.5)** | button.primary:hover |
| surface on danger | body | 5.78 | #ffffff / #b0412a | 6.87 | #171e1a / #ec8b72 | button.danger-solid (color: var(--surface)) |
| surface on pending | body | 5.47 | #ffffff / #9a5a00 | 9.20 | #171e1a / #f0b45a | .ws-proposals-count, .tree-node-pending, .panel-pending-dot (11px bold) |
| #2e2304 on gold-400 | body | 7.89 | #2e2304 / #d8b566 | 8.82 | #2e2304 / #e0c079 | button.gold (gradient start) |
| #2e2304 on gold-500 | body | 5.87 | #2e2304 / #c19a45 | 6.45 | #2e2304 / #c9a24f | button.gold (gradient end) |
| bg on ink | body | 15.30 | #f6f5f0 / #1b1f1a | 15.81 | #0f1411 / #e9eee6 | .toast, .st-tab[aria-selected], .st-seg pressed |
| mix(bg,70,T) on ink | ui | 8.08 | #b4b5b0 / #1b1f1a | 6.43 | #505551 / #e9eee6 | .toast-close icon (composited over ink) |
| forest-400 on ink | ui | 6.15 | #58ad86 / #1b1f1a | — | not used in this theme | .toast.success .toast-icon (light only) |
| accent-fill on ink | ui | — | not used in this theme | 4.72 | #23764f / #e9eee6 | .toast.success .toast-icon (dark override, globals.css:1965) |
| danger on ink | ui | 2.89 | #b0412a / #1b1f1a **FAIL** | 2.10 | #ec8b72 / #e9eee6 **FAIL** | .toast.error .toast-icon |
| #ffffff on forest-600 | body | 5.95 | #ffffff / #1d7150 | 2.01 | #ffffff / #7cc6a1 **FAIL** | .bl-chip[aria-current], .bl-share-btn.copy:hover (hard-coded #fff) |
| #ffffff on person-male | body | 4.83 | #ffffff / #3f7d68 | 2.44 | #ffffff / #6fb39a **FAIL** | .lp-node-av (11px, landing demo) |
| #ffffff on person-female | body | 4.33 | #ffffff / #b0664c **(<4.5)** | 2.54 | #ffffff / #d99178 **FAIL** | .lp-node-av.female (11px) |
| #2a2110 on gold-500 | body | 6.03 | #2a2110 / #c19a45 | 6.62 | #2a2110 / #c9a24f | .lp-node.you .lp-node-av |
| #2b2008 on gold-400 | body | 8.17 | #2b2008 / #d8b566 | 9.13 | #2b2008 / #e0c079 | .bo-badge (11px bold) |
| person-male on mix(person-male,14,surface) | body | 4.05 | #3f7d68 / #e4edea **(<4.5)** | 5.44 | #6fb39a / #23332c | .avatar.male initials (12px 600) |
| person-female on mix(person-female,14,surface) | body | 3.65 | #b0664c / #f4eae6 **(<4.5)** | 5.31 | #d99178 / #322e27 | .avatar.female initials |
| person-neutral on mix(person-neutral,14,surface) | body | 3.73 | #7d786c / #edecea **(<4.5)** | 5.19 | #9aa496 / #29312b | .avatar initials (no gender) |
| forest-600 on mix(forest-600,14,surface) | body | 4.87 | #1d7150 / #dfebe6 | 6.39 | #7cc6a1 / #25362d | .avatar.brand-av |
| person-female on surface | body | 4.33 | #b0664c / #ffffff **(<4.5)** | 6.69 | #d99178 / #171e1a | .lp-msg-who (12px 600) |
| link-parent on bg | ui | 1.73 | #c4bca9 / #f6f5f0 **FAIL** | 2.29 | #45534a / #0f1411 **FAIL** | .link-parent stroke 1.5px on .ws-canvas |
| link-couple on bg | ui | 2.41 | #c19a45 / #f6f5f0 **FAIL** | 6.59 | #b8954a / #0f1411 | .link-couple stroke 2px |
| link-hi on bg | ui | 5.45 | #1d7150 / #f6f5f0 | 9.26 | #7cc6a1 / #0f1411 | .link-parent.sel / hover highlight |
| pending on bg | ui | 5.01 | #9a5a00 / #f6f5f0 | 10.09 | #f0b45a / #0f1411 | .link-*.pending dashed stroke |
| border on surface | ui | 1.29 | #e6e2d8 / #ffffff **FAIL** | 1.33 | #2a352e / #171e1a **FAIL** | .tree-node / .card border (decorative) |
| border-strong on surface | ui | 1.57 | #d4cec0 / #ffffff **FAIL** | 1.74 | #3a473f / #171e1a **FAIL** | input/select/button border (1.4.11 applies to inputs) |
| border-strong on bg | ui | 1.44 | #d4cec0 / #f6f5f0 **FAIL** | 1.91 | #3a473f / #0f1411 **FAIL** | .tree-node.deceased dashed border, .tree-ghost dashed border |
| forest-500 on surface | ui | 3.97 | #2c9068 / #ffffff | 6.71 | #5fb38a / #171e1a | input:focus border, .tree-node.selected border, .tab.active underline |
| --ring light: rgba(29,113,80,0.28) over surface | ui | 1.51 | #c0d7ce / #ffffff **FAIL** | — | not used in this theme | --ring focus halo (light value) |
| --ring dark: rgba(124,198,161,0.32) over surface | ui | — | not used in this theme | 2.03 | #375445 / #171e1a **FAIL** | --ring focus halo (dark value) |
| --ring light over bg | ui | 1.49 | #b9d0c3 / #f6f5f0 **FAIL** | — | not used in this theme | --ring on a canvas/page-bg element (.tree-card, links) |
| --ring dark over bg | ui | — | not used in this theme | 2.01 | #324d3f / #0f1411 **FAIL** | --ring on page bg (dark) |
| surface vs bg (card edge) | ui | 1.09 | #ffffff / #f6f5f0 **FAIL** | 1.10 | #171e1a / #0f1411 **FAIL** | card/node fill vs canvas (separation; border carries it) |
| surface-2 vs bg (deceased node) | ui | 1.04 | #f2f0ea / #f6f5f0 **FAIL** | 1.21 | #1e2722 / #0f1411 **FAIL** | .tree-node.deceased fill vs .ws-canvas |
| muted on ghost box | body | 5.66 | #696459 / #fbfbf8 | 6.87 | #9aa496 / #131a16 | .tree-ghost label (12px 550) on 55% surface over canvas |
| gold-500 text on surface | body | 2.63 | #c19a45 / #ffffff **FAIL** | 7.08 | #c9a24f / #171e1a | .st-state.scheduled (12px 600 uppercase), .support-flag |
| gold-500 text on topbar | body | 2.60 | #c19a45 / #fefefd **FAIL** | 7.50 | #c9a24f / #121814 | .support-flag in the app bar |
| muted on surface (9.5px) | body | 5.89 | #696459 / #ffffff | 6.57 | #9aa496 / #171e1a | .lp-node-years (9.5px) in landing demo |
| border-strong on surface (toggle off) | ui | 1.57 | #d4cec0 / #ffffff **FAIL** | 1.74 | #3a473f / #171e1a **FAIL** | .pf-toggle-track unchecked |
| gold-500 on bg | ui | 2.41 | #c19a45 / #f6f5f0 **FAIL** | 7.77 | #c9a24f / #0f1411 | .timeline-dot, .lp-pulse, .bl-prose li::marker |
| lp-on-deep on lp-deep | body | 10.93 | #eef4ef / #0f3d2b | 12.99 | #e9eee6 / #102a1f | .lp-priv, .lp-final, .bl-cta |
| lp-on-deep-soft on lp-deep | body | 7.41 | #b9cfc2 / #0f3d2b | 7.21 | #9fb8a9 / #102a1f | .lp-priv .lp-lede, .lp-final p |
| gold-400 on lp-deep | body | 6.22 | #d8b566 / #0f3d2b | 8.73 | #e0c079 / #102a1f | .lp-priv .eyebrow, .lp-final em |
| lp-on-deep-soft on lp-deep-2 | body | 9.36 | #b9cfc2 / #0b2a1e | 8.33 | #9fb8a9 / #0a1c14 | .lp-footer |
| lp-deep on lp-on-deep | body | 10.93 | #0f3d2b / #eef4ef | 12.99 | #102a1f / #e9eee6 | .btn.lp-btn-light |
| #eef4ef on #1a6b4c | body | 5.79 | #eef4ef / #1a6b4c | 5.79 | #eef4ef / #1a6b4c | .auth-hero / .share-cover text (lightest gradient stop) |
| rgba(238,244,239,0.82) on #1a6b4c | body | 4.47 | #c8dbd2 / #1a6b4c **(<4.5)** | 4.47 | #c8dbd2 / #1a6b4c **(<4.5)** | .hero-sub |
| rgba(238,244,239,0.72) on #1a6b4c | body | 3.84 | #b3cec1 / #1a6b4c **(<4.5)** | 3.84 | #b3cec1 / #1a6b4c **(<4.5)** | .share-cover-by |
| rgba(238,244,239,0.6) on #1a6b4c | body | 3.16 | #99bdae / #1a6b4c **(<4.5)** | 3.16 | #99bdae / #1a6b4c **(<4.5)** | .hero-foot, .share-cover-label/.share-cover-private (11-12px) |
| #e0c079 on #1a6b4c | body | 3.69 | #e0c079 / #1a6b4c **(<4.5)** | 3.69 | #e0c079 / #1a6b4c **(<4.5)** | .share-cover-kicker, .share-cover-amp |
| gold-400 on #1a6b4c | body | 3.30 | #d8b566 / #1a6b4c **(<4.5)** | 3.69 | #e0c079 / #1a6b4c **(<4.5)** | .hero-accent, .brand-lockup .on-dark, .brand-gloss |
| #1b1f1a on #e0c079 | body | 9.53 | #1b1f1a / #e0c079 | 9.53 | #1b1f1a / #e0c079 | .share-cover-go CTA |
| #d7e6dc on #0f3d2b | body | 9.43 | #d7e6dc / #0f3d2b | 9.43 | #d7e6dc / #0f3d2b | .bo-link (staff sidebar, light) |
| #8fb0a0 on #0f3d2b | body | 5.16 | #8fb0a0 / #0f3d2b | 5.16 | #8fb0a0 / #0f3d2b | .bo-group, .bo-me (10.5px uppercase) |
| #d7e6dc on #0b1a12 | body | 13.87 | #d7e6dc / #0b1a12 | 13.87 | #d7e6dc / #0b1a12 | .bo-link (staff sidebar, dark) |
| #8fb0a0 on #0b1a12 | body | 7.59 | #8fb0a0 / #0b1a12 | 7.59 | #8fb0a0 / #0b1a12 | .bo-group (dark) |
| #1a0dab on surface-2 | body | 10.91 | #1a0dab / #f2f0ea | — | not used in this theme | .st-serp-title (light) |
| #8ab4f8 on surface-2 | body | — | not used in this theme | 7.28 | #8ab4f8 / #1e2722 | .st-serp-title (dark override) |
| #0b3d1f on #25d366 | body | 6.22 | #0b3d1f / #25d366 | 6.22 | #0b3d1f / #25d366 | .bl-share.block .whatsapp |
| #ffffff on #1877f2 | body | 4.23 | #ffffff / #1877f2 **(<4.5)** | 4.23 | #ffffff / #1877f2 **(<4.5)** | .bl-share.block .facebook |
| #ffffff on #229ed9 | body | 3.02 | #ffffff / #229ed9 **(<4.5)** | 3.02 | #ffffff / #229ed9 **(<4.5)** | .bl-share.block .telegram |
| #ffffff on #25d366 | ui | 1.98 | #ffffff / #25d366 **FAIL** | 1.98 | #ffffff / #25d366 **FAIL** | .bl-share-btn.whatsapp:hover icon (#fff) |
| #8a8270 on #fbf8f0 | body | 3.59 | #8a8270 / #fbf8f0 **(<4.5)** | 3.59 | #8a8270 / #fbf8f0 **(<4.5)** | .lp-poster-foot (8px!) |
| #8a6420 on #fbf8f0 | body | 5.04 | #8a6420 / #fbf8f0 | 5.04 | #8a6420 / #fbf8f0 | .lp-poster-eyebrow (9px) |
| mix(mix(gold-500,80,ink)) on gold pill | body | 3.15 | #a0813c / #f4edde **(<4.5)** | 5.96 | #cfb16d / #373624 | .bo-pill.gold (11px) |

### Failures and near-misses

- [light] placeholder on bg = 3.15:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on bg = 4.28:1 (needs 4.5 for body) — core ramp
- [light] placeholder on surface = 3.44:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on surface = 3.91:1 (needs 4.5 for body) — core ramp
- [light] placeholder on surface-2 = 3.02:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on surface-2 = 3.53:1 (needs 4.5 for body) — core ramp
- [light] placeholder on sand = 2.79:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on sand = 3.28:1 (needs 4.5 for body) — core ramp
- [light] placeholder on forest-tint = 2.92:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on forest-tint = 3.27:1 (needs 4.5 for body) — core ramp
- [light] placeholder on gold-100 = 2.92:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on gold-100 = 3.35:1 (needs 4.5 for body) — core ramp
- [light] placeholder on pending-tint = 3.13:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on pending-tint = 3.39:1 (needs 4.5 for body) — core ramp
- [light] placeholder on danger-soft = 2.85:1 (needs 4.5 for body) — core ramp
- [dark] placeholder on danger-soft = 3.39:1 (needs 4.5 for body) — core ramp
- [light] forest-500 on bg = 3.63:1 (needs 4.5 for body) — brand text ramp
- [light] forest-500 on surface = 3.97:1 (needs 4.5 for body) — brand text ramp
- [light] forest-500 on surface-2 = 3.48:1 (needs 4.5 for body) — brand text ramp
- [light] forest-500 on forest-tint = 3.36:1 (needs 4.5 for body) — brand text ramp
- [light] forest-500 on gold-100 = 3.37:1 (needs 4.5 for body) — brand text ramp
- [light] forest-400 on bg = 2.49:1 (needs 4.5 for body) — brand text ramp
- [light] forest-400 on surface = 2.71:1 (needs 4.5 for body) — brand text ramp
- [light] forest-400 on surface-2 = 2.38:1 (needs 4.5 for body) — brand text ramp
- [light] forest-400 on forest-tint = 2.30:1 (needs 4.5 for body) — brand text ramp
- [dark] forest-400 on forest-tint = 4.33:1 (needs 4.5 for body) — brand text ramp
- [light] forest-400 on gold-100 = 2.31:1 (needs 4.5 for body) — brand text ramp
- [dark] forest-400 on gold-100 = 4.43:1 (needs 4.5 for body) — brand text ramp
- [light] gold-500 on bg = 2.41:1 (needs 4.5 for body) — brass text ramp
- [light] gold-500 on surface = 2.63:1 (needs 4.5 for body) — brass text ramp
- [light] gold-500 on surface-2 = 2.31:1 (needs 4.5 for body) — brass text ramp
- [light] gold-500 on gold-100 = 2.24:1 (needs 4.5 for body) — brass text ramp
- [light] gold-500 on forest-tint = 2.23:1 (needs 4.5 for body) — brass text ramp
- [light] gold-400 on bg = 1.79:1 (needs 4.5 for body) — brass text ramp
- [light] gold-400 on surface = 1.96:1 (needs 4.5 for body) — brass text ramp
- [light] gold-400 on surface-2 = 1.72:1 (needs 4.5 for body) — brass text ramp
- [light] gold-400 on gold-100 = 1.67:1 (needs 4.5 for body) — brass text ramp
- [light] gold-400 on forest-tint = 1.66:1 (needs 4.5 for body) — brass text ramp
- [dark] on-accent on accent-fill-hover = 4.29:1 (needs 4.5 for body) — button.primary:hover
- [light] danger on ink = 2.89:1 (needs 3.0 for ui) — .toast.error .toast-icon
- [dark] danger on ink = 2.10:1 (needs 3.0 for ui) — .toast.error .toast-icon
- [dark] #ffffff on forest-600 = 2.01:1 (needs 4.5 for body) — .bl-chip[aria-current], .bl-share-btn.copy:hover (hard-coded #fff)
- [dark] #ffffff on person-male = 2.44:1 (needs 4.5 for body) — .lp-node-av (11px, landing demo)
- [light] #ffffff on person-female = 4.33:1 (needs 4.5 for body) — .lp-node-av.female (11px)
- [dark] #ffffff on person-female = 2.54:1 (needs 4.5 for body) — .lp-node-av.female (11px)
- [light] person-male on mix(person-male,14,surface) = 4.05:1 (needs 4.5 for body) — .avatar.male initials (12px 600)
- [light] person-female on mix(person-female,14,surface) = 3.65:1 (needs 4.5 for body) — .avatar.female initials
- [light] person-neutral on mix(person-neutral,14,surface) = 3.73:1 (needs 4.5 for body) — .avatar initials (no gender)
- [light] person-female on surface = 4.33:1 (needs 4.5 for body) — .lp-msg-who (12px 600)
- [light] link-parent on bg = 1.73:1 (needs 3.0 for ui) — .link-parent stroke 1.5px on .ws-canvas
- [dark] link-parent on bg = 2.29:1 (needs 3.0 for ui) — .link-parent stroke 1.5px on .ws-canvas
- [light] link-couple on bg = 2.41:1 (needs 3.0 for ui) — .link-couple stroke 2px
- [light] border on surface = 1.29:1 (needs 3.0 for ui) — .tree-node / .card border (decorative)
- [dark] border on surface = 1.33:1 (needs 3.0 for ui) — .tree-node / .card border (decorative)
- [light] border-strong on surface = 1.57:1 (needs 3.0 for ui) — input/select/button border (1.4.11 applies to inputs)
- [dark] border-strong on surface = 1.74:1 (needs 3.0 for ui) — input/select/button border (1.4.11 applies to inputs)
- [light] border-strong on bg = 1.44:1 (needs 3.0 for ui) — .tree-node.deceased dashed border, .tree-ghost dashed border
- [dark] border-strong on bg = 1.91:1 (needs 3.0 for ui) — .tree-node.deceased dashed border, .tree-ghost dashed border
- [light] --ring light: rgba(29,113,80,0.28) over surface = 1.51:1 (needs 3.0 for ui) — --ring focus halo (light value)
- [dark] --ring dark: rgba(124,198,161,0.32) over surface = 2.03:1 (needs 3.0 for ui) — --ring focus halo (dark value)
- [light] --ring light over bg = 1.49:1 (needs 3.0 for ui) — --ring on a canvas/page-bg element (.tree-card, links)
- [dark] --ring dark over bg = 2.01:1 (needs 3.0 for ui) — --ring on page bg (dark)
- [light] surface vs bg (card edge) = 1.09:1 (needs 3.0 for ui) — card/node fill vs canvas (separation; border carries it)
- [dark] surface vs bg (card edge) = 1.10:1 (needs 3.0 for ui) — card/node fill vs canvas (separation; border carries it)
- [light] surface-2 vs bg (deceased node) = 1.04:1 (needs 3.0 for ui) — .tree-node.deceased fill vs .ws-canvas
- [dark] surface-2 vs bg (deceased node) = 1.21:1 (needs 3.0 for ui) — .tree-node.deceased fill vs .ws-canvas
- [light] gold-500 text on surface = 2.63:1 (needs 4.5 for body) — .st-state.scheduled (12px 600 uppercase), .support-flag
- [light] gold-500 text on topbar = 2.60:1 (needs 4.5 for body) — .support-flag in the app bar
- [light] border-strong on surface (toggle off) = 1.57:1 (needs 3.0 for ui) — .pf-toggle-track unchecked
- [dark] border-strong on surface (toggle off) = 1.74:1 (needs 3.0 for ui) — .pf-toggle-track unchecked
- [light] gold-500 on bg = 2.41:1 (needs 3.0 for ui) — .timeline-dot, .lp-pulse, .bl-prose li::marker
- [light] rgba(238,244,239,0.82) on #1a6b4c = 4.47:1 (needs 4.5 for body) — .hero-sub
- [dark] rgba(238,244,239,0.82) on #1a6b4c = 4.47:1 (needs 4.5 for body) — .hero-sub
- [light] rgba(238,244,239,0.72) on #1a6b4c = 3.84:1 (needs 4.5 for body) — .share-cover-by
- [dark] rgba(238,244,239,0.72) on #1a6b4c = 3.84:1 (needs 4.5 for body) — .share-cover-by
- [light] rgba(238,244,239,0.6) on #1a6b4c = 3.16:1 (needs 4.5 for body) — .hero-foot, .share-cover-label/.share-cover-private (11-12px)
- [dark] rgba(238,244,239,0.6) on #1a6b4c = 3.16:1 (needs 4.5 for body) — .hero-foot, .share-cover-label/.share-cover-private (11-12px)
- [light] #e0c079 on #1a6b4c = 3.69:1 (needs 4.5 for body) — .share-cover-kicker, .share-cover-amp
- [dark] #e0c079 on #1a6b4c = 3.69:1 (needs 4.5 for body) — .share-cover-kicker, .share-cover-amp
- [light] gold-400 on #1a6b4c = 3.30:1 (needs 4.5 for body) — .hero-accent, .brand-lockup .on-dark, .brand-gloss
- [dark] gold-400 on #1a6b4c = 3.69:1 (needs 4.5 for body) — .hero-accent, .brand-lockup .on-dark, .brand-gloss
- [light] #ffffff on #1877f2 = 4.23:1 (needs 4.5 for body) — .bl-share.block .facebook
- [dark] #ffffff on #1877f2 = 4.23:1 (needs 4.5 for body) — .bl-share.block .facebook
- [light] #ffffff on #229ed9 = 3.02:1 (needs 4.5 for body) — .bl-share.block .telegram
- [dark] #ffffff on #229ed9 = 3.02:1 (needs 4.5 for body) — .bl-share.block .telegram
- [light] #ffffff on #25d366 = 1.98:1 (needs 3.0 for ui) — .bl-share-btn.whatsapp:hover icon (#fff)
- [dark] #ffffff on #25d366 = 1.98:1 (needs 3.0 for ui) — .bl-share-btn.whatsapp:hover icon (#fff)
- [light] #8a8270 on #fbf8f0 = 3.59:1 (needs 4.5 for body) — .lp-poster-foot (8px!)
- [dark] #8a8270 on #fbf8f0 = 3.59:1 (needs 4.5 for body) — .lp-poster-foot (8px!)
- [light] mix(mix(gold-500,80,ink)) on gold pill = 3.15:1 (needs 4.5 for body) — .bo-pill.gold (11px)


## Appendix C. Property inventories (machine output of `props.py`)

#### font-size values (all files)

| Value | Count | Where (first 6) |
|---|---|---|
| `var(--t-sm)` | 94 | globals.css:301, globals.css:318, globals.css:439, globals.css:456, globals.css:467, globals.css:604 … |
| `var(--t-xs)` | 56 | globals.css:354, globals.css:440, globals.css:482, globals.css:505, globals.css:512, globals.css:531 … |
| `var(--t-md)` | 54 | globals.css:207, globals.css:234, globals.css:328, globals.css:545, globals.css:1006, globals.css:1041 … |
| `var(--t-2xs)` | 22 | globals.css:544, globals.css:749, globals.css:806, globals.css:1048, globals.css:1542, globals.css:1684 … |
| `var(--t-lg)` | 16 | globals.css:378, globals.css:1493, globals.css:1595, globals.css:1626, globals.css:1726, globals.css:2089 … |
| `var(--t-xl)` | 15 | globals.css:205, globals.css:417, globals.css:811, globals.css:849, globals.css:1076, globals.css:1596 … |
| `var(--t-2xl)` | 6 | globals.css:546, globals.css:1005, globals.css:2013, globals.css:2046, globals.css:2058, globals.css:2087 |
| `1.35rem` | 5 | landing.css:125, landing.css:165, landing.css:219, landing.css:286, staff.css:55 |
| `var(--t-base)` | 4 | globals.css:187, globals.css:1013, globals.css:1521, landing.css:24 |
| `1.5rem` | 4 | globals.css:1762, landing.css:102, landing.css:205, staff.css:242 |
| `11px` | 4 | landing.css:70, landing.css:78, staff.css:139, staff.css:207 |
| `0.88rem` | 3 | globals.css:1097, globals.css:1787, globals.css:1897 |
| `0.625rem` | 2 | globals.css:543, globals.css:2545 |
| `0.72rem` | 2 | globals.css:888, globals.css:942 |
| `1.05rem` | 2 | globals.css:1774, staff.css:85 |
| `0.82rem` | 2 | globals.css:1792, globals.css:1887 |
| `9.5px` | 2 | landing.css:79, landing.css:283 |
| `10.5px` | 2 | landing.css:137, staff.css:134 |
| `10px` | 2 | landing.css:285, staff.css:171 |
| `1.9rem` | 2 | staff.css:54, staff.css:158 |
| `1.3rem` | 2 | blog.css:39, blog.css:77 |
| `clamp(var(--t-2xl), 3.4vw, var(--t-4xl))` | 1 | globals.css:203 |
| `clamp(var(--t-xl), 2.2vw, var(--t-2xl))` | 1 | globals.css:204 |
| `0.92rem` | 1 | globals.css:916 |
| `3.5rem` | 1 | globals.css:997 |
| `inherit` | 1 | globals.css:1065 |
| `2.25rem` | 1 | globals.css:1074 |
| `0.8rem` | 1 | globals.css:1372 |
| `clamp(2rem, 3.6vw, 3rem)` | 1 | globals.css:1769 |
| `0.95rem` | 1 | globals.css:1786 |
| `0.9rem` | 1 | globals.css:1806 |
| `0.75rem` | 1 | globals.css:1828 |
| `clamp(1.8rem, 7vw, 2.6rem)` | 1 | globals.css:2453 |
| `clamp(2.4rem, 8vw, 4rem)` | 1 | globals.css:2627 |
| `clamp(1.8rem, 6vw, 2.4rem)` | 1 | globals.css:2631 |
| `var(--t-xl, 1.4rem)` | 1 | globals.css:2818 |
| `clamp(2.5rem, 5.2vw, 4rem)` | 1 | landing.css:41 |
| `clamp(1.9rem, 3.6vw, 2.75rem)` | 1 | landing.css:43 |
| `1.4rem` | 1 | landing.css:81 |
| `0.85em` | 1 | landing.css:82 |
| `clamp(1.2rem, 2vw, 1.4rem)` | 1 | landing.css:105 |
| `1.65rem` | 1 | landing.css:117 |
| `2.5rem` | 1 | landing.css:128 |
| `9px` | 1 | landing.css:176 |
| `8px` | 1 | landing.css:183 |
| `clamp(1.4rem, 1.9vw, 1.75rem)` | 1 | landing.css:207 |
| `clamp(2.1rem, 4.6vw, 3.5rem)` | 1 | landing.css:241 |
| `clamp(1.8rem, 3vw, 2.4rem)` | 1 | staff.css:7 |
| `clamp(1.7rem, 3vw, 2.4rem)` | 1 | staff.css:74 |
| `12px` | 1 | staff.css:102 |
| `17px` | 1 | staff.css:103 |
| `13px` | 1 | staff.css:105 |
| `1.2rem` | 1 | staff.css:130 |
| `1.4rem !important` | 1 | staff.css:162 |
| `clamp(2.25rem, 4.6vw, 3.5rem)` | 1 | blog.css:12 |
| `clamp(1.6rem, 3vw, 2.25rem)` | 1 | blog.css:47 |
| `clamp(2.1rem, 4.6vw, 3.4rem)` | 1 | blog.css:57 |
| `clamp(1.1rem, 1.8vw, 1.3rem)` | 1 | blog.css:58 |
| `1.15rem` | 1 | blog.css:74 |
| `1.75rem` | 1 | blog.css:76 |
| `1.25rem` | 1 | blog.css:84 |
| `1.08rem` | 1 | blog.css:132 |

Token font-size declarations: 268; literal/other: 74

#### font shorthand values (sizes hidden inside `font:`)

| Value | Count | Where (first 6) |
|---|---|---|
| `inherit` | 3 | globals.css:233, globals.css:327, landing.css:68 |
| `600 var(--t-xs) var(--font-sans)` | 3 | landing.css:254, staff.css:46, staff.css:166 |
| `550 var(--t-2xs)/1 var(--font-sans)` | 1 | globals.css:648 |
| `500 var(--t-sm) ui-monospace, Menlo, monospace` | 1 | globals.css:2083 |
| `600 clamp(2rem, 6vw, 4.5rem)/1.1 var(--font-serif)` | 1 | globals.css:2112 |
| `500 var(--t-xl)/1.1 var(--font-serif)` | 1 | globals.css:2148 |
| `500 2.1rem var(--font-serif)` | 1 | landing.css:153 |
| `500 var(--t-xs) var(--font-sans)` | 1 | landing.css:154 |
| `600 var(--t-sm) var(--font-sans)` | 1 | landing.css:163 |
| `italic 400 1.6rem var(--font-serif)` | 1 | landing.css:177 |
| `500 9px var(--font-sans)` | 1 | landing.css:184 |
| `italic 400 1.05rem var(--font-serif)` | 1 | landing.css:185 |
| `400 1.2rem/1.45 var(--font-serif)` | 1 | landing.css:190 |
| `500 var(--t-md) var(--font-sans)` | 1 | landing.css:197 |
| `400 var(--t-sm) var(--font-sans)` | 1 | landing.css:208 |
| `400 var(--t-xs) var(--font-sans)` | 1 | landing.css:209 |
| `300 1.5rem/1 var(--font-sans)` | 1 | landing.css:231 |
| `0.95rem/1.7 ui-monospace, SFMono-Regular, Menlo, monospace` | 1 | staff.css:83 |
| `600 10px var(--font-sans)` | 1 | staff.css:133 |
| `600 11px var(--font-sans)` | 1 | staff.css:196 |
| `12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace` | 1 | staff.css:218 |
| `500 var(--t-sm) var(--font-sans)` | 1 | blog.css:104 |

#### font-weight values

| Value | Count | Where (first 6) |
|---|---|---|
| `600` | 75 | globals.css:207, globals.css:210, globals.css:379, globals.css:443, globals.css:506, globals.css:513 … |
| `500` | 38 | globals.css:196, globals.css:416, globals.css:546, globals.css:912, globals.css:1196, globals.css:1234 … |
| `650` | 19 | globals.css:750, globals.css:1049, globals.css:1543, globals.css:1829, globals.css:2036, globals.css:2046 … |
| `550` | 13 | globals.css:235, globals.css:319, globals.css:483, globals.css:605, globals.css:629, globals.css:823 … |
| `400` | 12 | globals.css:998, globals.css:2665, globals.css:2672, globals.css:2742, landing.css:41, landing.css:42 … |
| `450` | 7 | globals.css:1202, globals.css:1300, globals.css:1423, globals.css:1673, globals.css:2005, globals.css:2088 … |
| `700` | 7 | globals.css:2147, globals.css:2170, globals.css:2192, globals.css:2210, globals.css:2453, globals.css:2483 … |

#### line-height values

| Value | Count | Where (first 6) |
|---|---|---|
| `1.15` | 8 | globals.css:200, globals.css:1596, globals.css:2576, globals.css:2603, landing.css:81, landing.css:207 … |
| `1.6` | 6 | landing.css:44, landing.css:103, landing.css:126, landing.css:166, staff.css:139, blog.css:120 |
| `1.3` | 4 | globals.css:1410, globals.css:2675, staff.css:103, blog.css:77 |
| `1.55` | 3 | globals.css:188, staff.css:239, blog.css:42 |
| `1.2` | 3 | globals.css:770, globals.css:2686, blog.css:76 |
| `1` | 3 | globals.css:2631, landing.css:79, landing.css:128 |
| `1.25` | 3 | globals.css:2644, globals.css:2667, blog.css:39 |
| `1.1` | 3 | landing.css:78, landing.css:117, staff.css:54 |
| `1.4` | 2 | globals.css:484, blog.css:68 |
| `1.65` | 2 | globals.css:1013, landing.css:234 |
| `1.08` | 2 | globals.css:1770, blog.css:57 |
| `1.45` | 2 | globals.css:1776, staff.css:105 |
| `1.12` | 2 | globals.css:2514, landing.css:43 |
| `1.5` | 2 | landing.css:130, staff.css:76 |
| `0` | 1 | globals.css:664 |
| `18px` | 1 | globals.css:2170 |
| `20px` | 1 | globals.css:2192 |
| `1.02` | 1 | globals.css:2627 |
| `1.04` | 1 | landing.css:41 |
| `1.35` | 1 | landing.css:105 |
| `1.75` | 1 | blog.css:74 |

#### letter-spacing values

| Value | Count | Where (first 6) |
|---|---|---|
| `-0.01em` | 11 | globals.css:207, globals.css:236, globals.css:380, globals.css:771, globals.css:1409, globals.css:1726 … |
| `-0.02em` | 7 | globals.css:418, globals.css:2046, globals.css:2627, landing.css:43, staff.css:7, staff.css:74 … |
| `0.06em` | 6 | globals.css:514, globals.css:1684, globals.css:2147, globals.css:2433, globals.css:2461, staff.css:196 |
| `0.12em` | 5 | globals.css:507, globals.css:2634, landing.css:152, landing.css:254, staff.css:134 |
| `0.08em` | 5 | globals.css:2239, globals.css:2314, globals.css:2343, globals.css:2453, globals.css:2532 |
| `0` | 4 | globals.css:533, globals.css:2047, landing.css:185, staff.css:41 |
| `0.14em` | 3 | globals.css:2626, landing.css:184, staff.css:133 |
| `0.1em` | 3 | landing.css:183, staff.css:46, staff.css:166 |
| `-0.015em` | 2 | globals.css:198, blog.css:76 |
| `0.02em` | 2 | globals.css:1808, globals.css:2225 |
| `0.03em` | 2 | globals.css:1830, staff.css:35 |
| `-0.006em` | 1 | globals.css:189 |
| `0.04em` | 1 | globals.css:1286 |
| `-0.025em` | 1 | landing.css:41 |
| `0.2em` | 1 | landing.css:176 |

#### font-family values

| Value | Count | Where (first 6) |
|---|---|---|
| `var(--font-serif)` | 33 | globals.css:195, globals.css:415, globals.css:546, globals.css:996, globals.css:1761, globals.css:2044 … |
| `var(--font-sans)` | 12 | globals.css:186, globals.css:207, globals.css:377, globals.css:504, globals.css:530, globals.css:1406 … |
| `var(--font-mono, ui-monospace, Menlo, monospace)` | 3 | globals.css:2433, globals.css:2453, globals.css:2461 |
| `ui-monospace, SFMono-Regular, Menlo, monospace` | 2 | globals.css:887, staff.css:162 |
| `Arial, sans-serif` | 1 | staff.css:101 |

#### font-style / text-transform

| Value | Count | Where (first 6) |
|---|---|---|
| `uppercase` | 22 | globals.css:508, globals.css:515, globals.css:1287, globals.css:1684, globals.css:2147, globals.css:2239 … |
| `italic` | 9 | globals.css:1810, globals.css:2308, globals.css:2515, globals.css:2637, landing.css:23, landing.css:82 … |
| `none` | 3 | globals.css:2398, landing.css:185, staff.css:41 |
| `capitalize` | 1 | globals.css:2386 |
| `normal` | 1 | staff.css:239 |

#### Selectors that set the display serif (font-family or font shorthand with --font-serif)

- globals.css:195 `h1, h2, h3, h4` → `font-family: var(--font-serif)`
- globals.css:415 `.brand` → `font-family: var(--font-serif)`
- globals.css:546 `.avatar.xl` → `font-family: var(--font-serif)`
- globals.css:996 `.profile-photo` → `font-family: var(--font-serif)`
- globals.css:1761 `.brand-lockup` → `font-family: var(--font-serif)`
- globals.css:2044 `.plan-card-name` → `font-family: var(--font-serif)`
- globals.css:2089 `.pay-message` → `font-family: var(--font-serif)`
- globals.css:2112 `.print-sheet.watermarked::after` → `font: 600 clamp(2rem, 6vw, 4.5rem)/1.1 var(--font-serif)`
- globals.css:2148 `.date-chip-d` → `font: 500 var(--t-xl)/1.1 var(--font-serif)`
- globals.css:2508 `.sp-portrait` → `font-family: var(--font-serif)`
- globals.css:2514 `.sp-name` → `font-family: var(--font-serif)`
- globals.css:2582 `.tree-gen b` → `font-family: var(--font-serif)`
- globals.css:2604 `.share-title` → `font-family: var(--font-serif)`
- globals.css:2627 `.share-cover-title` → `font-family: var(--font-serif)`
- globals.css:2631 `.share-cover-stats dd` → `font-family: var(--font-serif)`
- globals.css:2637 `.share-cover-amp` → `font-family: var(--font-serif)`
- globals.css:2640 `.share-cover-av` → `font-family: var(--font-serif)`
- globals.css:2667 `.kin-ask strong` → `font-family: var(--font-serif)`
- globals.css:2670 `.kin-q` → `font-family: var(--font-serif)`
- globals.css:2675 `.kin-sentence` → `font-family: var(--font-serif)`
- globals.css:2686 `.share-dead-title` → `font-family: var(--font-serif)`
- landing.css:81 `.lp-demo-term` → `font-family: var(--font-serif)`
- landing.css:105 `.lp-resolve` → `font-family: var(--font-serif)`
- landing.css:117 `.lp-term-word` → `font-family: var(--font-serif)`
- landing.css:128 `.lp-stat` → `font-family: var(--font-serif)`
- landing.css:153 `.lp-vphoto` → `font: 500 2.1rem var(--font-serif)`
- landing.css:177 `.lp-poster-title` → `font: italic 400 1.6rem var(--font-serif)`
- landing.css:185 `.lp-book b` → `font: italic 400 1.05rem var(--font-serif)`
- landing.css:190 `.lp-voice blockquote` → `font: 400 1.2rem/1.45 var(--font-serif)`
- landing.css:207 `.lp-plan-amount` → `font-family: var(--font-serif)`
- staff.css:7 `.st-title` → `font-family: var(--font-serif)`
- staff.css:54 `.st-kpis dd` → `font-family: var(--font-serif)`
- staff.css:74 `.st-title-input` → `font-family: var(--font-serif)`
- staff.css:130 `.bo-brand` → `font-family: var(--font-serif)`
- staff.css:158 `.bo-kpi dd` → `font-family: var(--font-serif)`
- staff.css:242 `.bo-revenue strong` → `font-family: var(--font-serif)`
- blog.css:39 `.bl-card h3` → `font-family: var(--font-serif)`
- blog.css:57 `.bl-title` → `font-family: var(--font-serif)`
- blog.css:74 `.bl-prose` → `font-family: var(--font-serif)`

#### Selectors that force sans on a heading-like element

- globals.css:186 `html, body` → `font-family: var(--font-sans)`
- globals.css:207 `h4` → `font-family: var(--font-sans)`
- globals.css:377 `.card-title` → `font-family: var(--font-sans)`
- globals.css:504 `.eyebrow` → `font-family: var(--font-sans)`
- globals.css:530 `.avatar` → `font-family: var(--font-sans)`
- globals.css:648 `kbd` → `font: 550 var(--t-2xs)/1 var(--font-sans)`
- globals.css:1406 `.ws-title` → `font-family: var(--font-sans)`
- globals.css:1726 `.modal-title` → `font-family: var(--font-sans)`
- globals.css:1786 `.hero-features strong` → `font-family: var(--font-sans)`
- globals.css:2088 `.pay-for` → `font-family: var(--font-sans)`
- landing.css:154 `.lp-vphoto.hidden` → `font: 500 var(--t-xs) var(--font-sans)`
- landing.css:163 `.lp-steps li::before` → `font: 600 var(--t-sm) var(--font-sans)`
- landing.css:184 `.lp-book` → `font: 500 9px var(--font-sans)`
- landing.css:197 `.lp-seg button` → `font: 500 var(--t-md) var(--font-sans)`
- landing.css:208 `.lp-plan-amount small` → `font: 400 var(--t-sm) var(--font-sans)`
- landing.css:209 `.lp-plan-from` → `font: 400 var(--t-xs) var(--font-sans)`
- landing.css:230 `.lp-faq summary h3` → `font-family: var(--font-sans)`
- landing.css:231 `.lp-faq summary::after` → `font: 300 1.5rem/1 var(--font-sans)`
- landing.css:254 `.lp-footer h2` → `font: 600 var(--t-xs) var(--font-sans)`
- staff.css:46 `.st-stats h2, .st-box h2` → `font: 600 var(--t-xs) var(--font-sans)`
- staff.css:133 `.bo-brand small` → `font: 600 10px var(--font-sans)`
- staff.css:166 `.bo-panel h2` → `font: 600 var(--t-xs) var(--font-sans)`
- staff.css:171 `.bo-chart .lbl` → `font-family: var(--font-sans)`
- staff.css:196 `.bo-table th` → `font: 600 11px var(--font-sans)`
- blog.css:90 `.bl-prose figcaption` → `font-family: var(--font-sans)`
- blog.css:104 `.bl-share.block .bl-share-btn` → `font: 500 var(--t-sm) var(--font-sans)`

#### border-radius values

| Value | Count | Where (first 6) |
|---|---|---|
| `var(--r-full)` | 44 | globals.css:486, globals.css:529, globals.css:757, globals.css:949, globals.css:1052, globals.css:1092 … |
| `var(--r-sm)` | 42 | globals.css:247, globals.css:311, globals.css:334, globals.css:459, globals.css:471, globals.css:602 … |
| `var(--r)` | 33 | globals.css:588, globals.css:638, globals.css:698, globals.css:880, globals.css:963, globals.css:990 … |
| `var(--r-lg)` | 28 | globals.css:361, globals.css:833, globals.css:846, globals.css:1336, globals.css:1442, globals.css:1504 … |
| `50%` | 17 | globals.css:2373, globals.css:2473, globals.css:2522, globals.css:2544, globals.css:2685, globals.css:2734 … |
| `var(--r-xs)` | 8 | globals.css:219, globals.css:1669, globals.css:2264, globals.css:2316, globals.css:2333, globals.css:2348 … |
| `0` | 7 | globals.css:1229, globals.css:1483, globals.css:2719, globals.css:2719, globals.css:2720, globals.css:2720 … |
| `99px` | 5 | globals.css:2394, globals.css:2692, globals.css:2733, staff.css:139, staff.css:207 |
| `8px` | 4 | globals.css:2821, globals.css:2834, staff.css:26, staff.css:135 |
| `4px` | 3 | globals.css:1488, globals.css:2321, landing.css:133 |
| `3px` | 3 | globals.css:2249, globals.css:2250, staff.css:234 |
| `var(--r-xl)` | 3 | landing.css:57, landing.css:174, blog.css:60 |
| `2px` | 3 | staff.css:62, staff.css:185, staff.css:186 |
| `999px` | 2 | globals.css:2355, globals.css:2788 |
| `12px` | 2 | globals.css:2779, globals.css:2827 |
| `10px` | 2 | globals.css:2798, globals.css:2842 |
| `5px` | 1 | globals.css:656 |
| `var(--r-xs) var(--r-xs) 0 0` | 1 | globals.css:1037 |
| `var(--r-xl) var(--r-xl) 0 0` | 1 | globals.css:1464 |
| `inherit` | 1 | globals.css:2028 |
| `0 var(--r-xs) var(--r-xs) 0` | 1 | globals.css:2257 |
| `0 var(--r-sm) var(--r-sm) 0` | 1 | globals.css:2579 |
| `10px 10px 10px 2px` | 1 | landing.css:131 |
| `10px 10px 2px 10px` | 1 | landing.css:132 |
| `3px 8px 8px 3px` | 1 | landing.css:184 |
| `2px 2px 0 0` | 1 | staff.css:57 |

Pure-token radius declarations: 158; literal or mixed: 58

#### box-shadow values

| Value | Count | Where (first 6) |
|---|---|---|
| `none` | 42 | globals.css:286, globals.css:601, globals.css:622, globals.css:744, globals.css:835, globals.css:1039 … |
| `var(--shadow-sm)` | 18 | globals.css:248, globals.css:268, globals.css:362, globals.css:589, globals.css:702, globals.css:760 … |
| `var(--shadow-lg)` | 11 | globals.css:639, globals.css:1443, globals.css:1505, globals.css:1516, globals.css:1641, globals.css:1709 … |
| `var(--ring)` | 7 | globals.css:219, globals.css:261, globals.css:344, globals.css:800, globals.css:2737, landing.css:77 … |
| `var(--shadow)` | 6 | globals.css:369, globals.css:707, globals.css:1337, globals.css:2043, globals.css:2684, landing.css:203 |
| `inset 0 0 0 1.5px color-mix(in srgb, var(--c) 45%, transparent)` | 1 | globals.css:536 |
| `0 0 0 3px color-mix(in srgb, var(--forest-500) 22%, transparent), var(--shadow)` | 1 | globals.css:713 |
| `0 0 0 2px var(--bg), 0 0 0 4px var(--forest-500), var(--shadow)` | 1 | globals.css:716 |
| `0 0 0 2px var(--surface), inset 0 0 0 1.5px color-mix(in srgb, var(--c) 45%, transparent)` | 1 | globals.css:807 |
| `0 0 0 4px var(--gold-100)` | 1 | globals.css:1094 |
| `none !important` | 1 | globals.css:1343 |
| `0 0 0 2px var(--surface)` | 1 | globals.css:2193 |
| `0 0 0 1px var(--border-strong), var(--shadow)` | 1 | globals.css:2507 |
| `0 0 0 2px var(--gold-400), var(--shadow)` | 1 | globals.css:2583 |
| `0 0 0 2px var(--gold-400), 0 0 0 5px color-mix(in srgb, var(--forest-500) 22%, transparent), var(--shadow)` | 1 | globals.css:2584 |
| `0 12px 30px -12px rgba(0, 0, 0, 0.5)` | 1 | globals.css:2650 |
| `inset 0 0 0 1px var(--gold-border)` | 1 | globals.css:2716 |
| `0 0 0 2px color-mix(in srgb, var(--forest-400) 25%, transparent)` | 1 | globals.css:2783 |
| `var(--shadow-md, 0 6px 18px rgba(20, 30, 24, 0.12))` | 1 | globals.css:2830 |
| `0 0 0 0 rgba(193, 154, 69, 0.5)` | 1 | landing.css:62 |
| `0 0 0 8px rgba(193, 154, 69, 0)` | 1 | landing.css:62 |
| `0 0 0 0 rgba(193, 154, 69, 0)` | 1 | landing.css:62 |
| `0 0 0 1px var(--border-strong)` | 1 | landing.css:70 |
| `0 0 0 2px var(--surface), 0 0 0 4px var(--forest-600)` | 1 | landing.css:75 |
| `inset 3px 0 0 var(--gold-400)` | 1 | staff.css:137 |

Pure token/none: 84; composite or literal: 20

#### z-index values

| Value | Count | Where (first 6) |
|---|---|---|
| `2` | 7 | globals.css:748, globals.css:1449, globals.css:1560, globals.css:1756, globals.css:2480, globals.css:2744 … |
| `1` | 4 | globals.css:564, globals.css:1142, globals.css:1800, staff.css:187 |
| `3` | 3 | globals.css:2115, globals.css:2379, globals.css:2575 |
| `50` | 2 | globals.css:396, landing.css:27 |
| `5` | 2 | globals.css:1024, globals.css:2692 |
| `10` | 2 | globals.css:1322, globals.css:1433 |
| `60` | 2 | globals.css:1635, globals.css:2612 |
| `4` | 1 | globals.css:581 |
| `-1` | 1 | globals.css:761 |
| `11` | 1 | globals.css:1498 |
| `100` | 1 | globals.css:1692 |
| `200` | 1 | globals.css:1936 |
| `150` | 1 | globals.css:1990 |
| `6` | 1 | globals.css:2388 |
| `40` | 1 | globals.css:2416 |
| `80` | 1 | globals.css:2563 |
| `0` | 1 | staff.css:186 |

z-index declarations by selector:
- `-1` globals.css:761 `.tree-node-toggle::before`
- `0` staff.css:186 `.bo-funnel li::after`
- `1` globals.css:564 `.tree-canvas`
- `1` globals.css:1142 `.lifeline-icon`
- `1` globals.css:1800 `.tree-art`
- `1` staff.css:187 `.bo-funnel i`
- `2` globals.css:748 `.tree-node-toggle`
- `2` globals.css:1449 `.ws-panel-close`
- `2` globals.css:1560 `.onboarding`
- `2` globals.css:1756 `.auth-hero-inner`
- `2` globals.css:2480 `.tree-node-family`
- `2` globals.css:2744 `.pf-actions`
- `2` staff.css:82 `.st-tools`
- `3` globals.css:2115 `.print-sheet.watermarked::after`
- `3` globals.css:2379 `.tree-add`
- `3` globals.css:2575 `.tree-gen`
- `4` globals.css:581 `.tree-float`
- `5` globals.css:1024 `.tabs`
- `5` globals.css:2692 `.tree-fold`
- `6` globals.css:2388 `.tree-adds`
- `10` globals.css:1322 `.print-toolbar`
- `10` globals.css:1433 `.ws-panel`
- `11` globals.css:1498 `.fab`
- `40` globals.css:2416 `.guided-float`
- `50` globals.css:396 `.topbar`
- `50` landing.css:27 `.lp-nav`
- `60` globals.css:1635 `.menu-pop`
- `60` globals.css:2612 `.share-cover`
- `80` globals.css:2563 `.sp-lightbox`
- `100` globals.css:1692 `.modal-overlay`
- `150` globals.css:1990 `.confirm-overlay`
- `200` globals.css:1936 `.toast-region`

#### gap values

| Value | Count | Where (first 6) |
|---|---|---|
| `0.5rem` | 72 | globals.css:375, globals.css:422, globals.css:434, globals.css:466, globals.css:830, globals.css:900 … |
| `0.75rem` | 43 | globals.css:352, globals.css:383, globals.css:824, globals.css:1084, globals.css:1612, globals.css:1623 … |
| `0.4rem` | 40 | globals.css:865, globals.css:1278, globals.css:1413, globals.css:1627, globals.css:2024, globals.css:2050 … |
| `1rem` | 39 | globals.css:411, globals.css:782, globals.css:789, globals.css:983, globals.css:1010, globals.css:1012 … |
| `0.6rem` | 29 | globals.css:428, globals.css:696, globals.css:1131, globals.css:1151, globals.css:1163, globals.css:1167 … |
| `0.35rem` | 28 | globals.css:301, globals.css:433, globals.css:812, globals.css:904, globals.css:1189, globals.css:1283 … |
| `0.3rem` | 16 | globals.css:481, globals.css:1096, globals.css:1171, globals.css:1539, globals.css:2053, globals.css:2156 … |
| `0.45rem` | 15 | globals.css:241, globals.css:1578, globals.css:2049, globals.css:2054, globals.css:2468, globals.css:2475 … |
| `0.25rem` | 10 | globals.css:1018, globals.css:1080, globals.css:1117, globals.css:1601, globals.css:1854, globals.css:2792 … |
| `0.2rem` | 9 | globals.css:1232, globals.css:2223, globals.css:2319, globals.css:2380, globals.css:2481, globals.css:2775 … |
| `0.1rem` | 8 | globals.css:1818, globals.css:2333, globals.css:2521, globals.css:2786, staff.css:31, staff.css:52 … |
| `1.25rem` | 8 | globals.css:2010, globals.css:2011, globals.css:2073, globals.css:2134, landing.css:121, landing.css:188 … |
| `0.15rem` | 8 | globals.css:2439, globals.css:2513, globals.css:2707, globals.css:2771, staff.css:28, staff.css:101 … |
| `0.55rem` | 7 | globals.css:794, globals.css:1760, globals.css:2438, globals.css:2633, globals.css:2664, globals.css:2731 … |
| `2px` | 6 | globals.css:584, globals.css:2353, globals.css:2671, globals.css:2770, landing.css:80, staff.css:56 |
| `1.5rem` | 6 | globals.css:975, globals.css:2683, landing.css:28, staff.css:5, staff.css:59, blog.css:115 |
| `0.9rem` | 6 | globals.css:1992, globals.css:2497, landing.css:96, landing.css:150, blog.css:27, blog.css:111 |
| `0.7rem` | 5 | globals.css:869, globals.css:929, globals.css:1107, globals.css:2423, staff.css:177 |
| `0.85rem` | 5 | globals.css:898, globals.css:1589, globals.css:1776, globals.css:2074, landing.css:57 |
| `0.65rem` | 4 | globals.css:1527, globals.css:2438, landing.css:122, landing.css:124 |
| `1.1rem` | 4 | globals.css:2625, landing.css:111, landing.css:145, landing.css:170 |
| `3px` | 3 | globals.css:645, globals.css:2394, landing.css:68 |
| `0.35rem 1rem` | 3 | globals.css:1615, globals.css:2151, globals.css:2528 |
| `4px` | 3 | globals.css:2692, landing.css:175, landing.css:184 |
| `clamp(2.5rem, 6vw, 4rem)` | 3 | landing.css:110, landing.css:144, landing.css:169 |
| `2rem` | 3 | landing.css:161, landing.css:249, staff.css:72 |
| `1.75rem` | 2 | globals.css:781, landing.css:123 |
| `6px` | 2 | globals.css:1604, globals.css:2388 |
| `0.5rem 1rem` | 2 | globals.css:2079, globals.css:2174 |
| `1.35rem` | 2 | landing.css:50, landing.css:239 |
| `0.4rem 0.75rem` | 1 | globals.css:644 |
| `1rem 1.5rem` | 1 | globals.css:2023 |
| `0.25rem 0.75rem` | 1 | globals.css:2234 |
| `0.35rem 0.5rem` | 1 | globals.css:2363 |
| `0.6rem 0.75rem` | 1 | globals.css:2635 |
| `1.6rem` | 1 | landing.css:29 |
| `clamp(2rem, 5vw, 3.5rem)` | 1 | landing.css:49 |
| `0.5rem 1.25rem` | 1 | landing.css:52 |
| `0.6rem 1.75rem` | 1 | landing.css:88 |
| `0.25rem 1.25rem` | 1 | landing.css:113 |
| `0.35rem 0.75rem` | 1 | landing.css:155 |
| `0.8rem` | 1 | landing.css:202 |
| `clamp(2rem, 6vw, 4rem)` | 1 | landing.css:224 |
| `2.5rem` | 1 | landing.css:278 |
| `clamp(1.75rem, 3vw, 2.5rem)` | 1 | blog.css:14 |
| `clamp(1.25rem, 2.5vw, 2rem)` | 1 | blog.css:26 |
| `clamp(1.25rem, 3vw, 2.5rem)` | 1 | blog.css:45 |
| `clamp(2rem, 5vw, 4rem)` | 1 | blog.css:62 |

#### padding values (top 60)

| Value | Count | Where (first 6) |
|---|---|---|
| `0` | 53 | globals.css:183, globals.css:310, globals.css:313, globals.css:397, globals.css:448, globals.css:618 … |
| `1rem` | 9 | globals.css:961, globals.css:1341, globals.css:1344, globals.css:1990, globals.css:2079, globals.css:2084 … |
| `0.5rem` | 8 | globals.css:1027, globals.css:1424, globals.css:1627, globals.css:1866, globals.css:2052, globals.css:2720 … |
| `0.75rem` | 6 | globals.css:815, globals.css:878, globals.css:1109, globals.css:2320, globals.css:2553, staff.css:101 |
| `1.1rem` | 6 | globals.css:981, globals.css:1491, globals.css:2803, landing.css:57, landing.css:88, landing.css:151 |
| `1.25rem` | 5 | globals.css:795, globals.css:1729, globals.css:1790, landing.css:258, staff.css:44 |
| `0.3rem` | 5 | globals.css:1144, globals.css:1627, globals.css:1642, globals.css:2708, staff.css:61 |
| `2rem` | 5 | globals.css:1338, globals.css:1566, staff.css:5, staff.css:32, staff.css:243 |
| `0.25rem` | 5 | globals.css:1491, globals.css:1494, globals.css:1855, staff.css:82, staff.css:227 |
| `0.6rem 0.75rem` | 4 | globals.css:899, globals.css:2430, landing.css:131, staff.css:239 |
| `0.9rem` | 4 | globals.css:1007, globals.css:2057, globals.css:2559, landing.css:130 |
| `0.75rem 0.9rem` | 4 | globals.css:1153, globals.css:2151, globals.css:2279, landing.css:80 |
| `0 5px` | 4 | globals.css:1546, globals.css:2168, globals.css:2190, globals.css:2210 |
| `0.45rem 0.6rem` | 4 | globals.css:1670, globals.css:2316, globals.css:2333, globals.css:2409 |
| `1.5rem` | 3 | globals.css:363, blog.css:53, blog.css:62 |
| `0 1rem` | 3 | globals.css:413, globals.css:2727, blog.css:104 |
| `0.55rem 0.75rem` | 3 | globals.css:472, globals.css:2203, globals.css:2363 |
| `3rem` | 3 | globals.css:1592, globals.css:1743, staff.css:128 |
| `0.8rem 0.9rem` | 3 | globals.css:2424, globals.css:2428, globals.css:2664 |
| `1.75rem` | 3 | landing.css:101, landing.css:122, staff.css:146 |
| `0 var(--gutter)` | 2 | globals.css:407, globals.css:2098 |
| `0.15rem 0.55rem` | 2 | globals.css:485, globals.css:1216 |
| `0.25rem 0.7rem` | 2 | globals.css:603, globals.css:1968 |
| `6px` | 2 | globals.css:663, globals.css:2454 |
| `4px` | 2 | globals.css:741, landing.css:196 |
| `1px 6px` | 2 | globals.css:1051, globals.css:2036 |
| `0.6rem 0` | 2 | globals.css:1085, globals.css:2303 |
| `0.2rem` | 2 | globals.css:1170, globals.css:2710 |
| `0.7rem 0.75rem` | 2 | globals.css:1273, globals.css:2779 |
| `0.2rem 0.55rem` | 2 | globals.css:1373, globals.css:1599 |
| `0.5rem 0.6rem` | 2 | globals.css:1528, staff.css:135 |
| `2rem 1.5rem` | 2 | globals.css:1804, globals.css:2684 |
| `0.15rem` | 2 | globals.css:1817, globals.css:2240 |
| `0.25rem 0.55rem` | 2 | globals.css:1827, globals.css:1917 |
| `0.1rem 0.5rem` | 2 | globals.css:2022, staff.css:207 |
| `0.15rem 0.5rem` | 2 | globals.css:2067, globals.css:2353 |
| `1.1rem 0` | 2 | globals.css:2072, landing.css:113 |
| `0.55rem 0` | 2 | globals.css:2235, staff.css:214 |
| `0 0.25rem` | 2 | globals.css:2249, globals.css:2250 |
| `0.7rem 0.8rem` | 2 | globals.css:2344, globals.css:2475 |
| `0 0.45rem` | 2 | globals.css:2480, staff.css:139 |
| `0.1rem 0.6rem` | 2 | globals.css:2492, globals.css:2844 |
| `0.2rem 0.5rem` | 2 | globals.css:2672, globals.css:2701 |
| `1.6rem` | 2 | landing.css:162, landing.css:189 |
| `1rem 1.1rem` | 2 | landing.css:215, staff.css:165 |
| `0.2rem 0` | 2 | staff.css:74, staff.css:76 |
| `0.65rem 0.8rem` | 2 | staff.css:196, staff.css:197 |
| `clamp(3rem, 6vw, 4.5rem)` | 2 | blog.css:62, blog.css:115 |
| `0.45rem 0.95rem` | 1 | globals.css:246 |
| `0.3rem 0.65rem` | 1 | globals.css:301 |
| `0.55rem 0.8rem` | 1 | globals.css:330 |
| `2rem var(--gutter) 4rem` | 1 | globals.css:390 |
| `0.5rem 0.75rem` | 1 | globals.css:460 |
| `3px` | 1 | globals.css:585 |
| `0.85rem 0.95rem` | 1 | globals.css:635 |
| `3px 5px` | 1 | globals.css:650 |
| `0 0.75rem 0 0.6rem` | 1 | globals.css:697 |
| `3.5rem 1.5rem` | 1 | globals.css:844 |
| `0.55rem 0.6rem` | 1 | globals.css:870 |
| `0.35rem 0.5rem` | 1 | globals.css:894 |

#### margin values (top 50)

| Value | Count | Where (first 6) |
|---|---|---|
| `0` | 125 | globals.css:182, globals.css:384, globals.css:435, globals.css:436, globals.css:646, globals.css:784 … |
| `1rem` | 12 | globals.css:351, globals.css:960, globals.css:1311, globals.css:1341, globals.css:1344, globals.css:2004 … |
| `0.4rem` | 12 | globals.css:801, globals.css:886, globals.css:1307, globals.css:1847, globals.css:2319, globals.css:2688 … |
| `auto` | 9 | globals.css:814, globals.css:850, globals.css:850, globals.css:2052, globals.css:2369, globals.css:2745 … |
| `2px` | 8 | globals.css:475, globals.css:778, globals.css:1208, globals.css:1302, globals.css:2075, globals.css:2330 … |
| `0.3rem` | 7 | globals.css:354, globals.css:1308, globals.css:1656, globals.css:1685, globals.css:2444, globals.css:2632 … |
| `0 auto` | 7 | globals.css:389, globals.css:405, globals.css:1488, globals.css:2463, globals.css:2473, landing.css:21 … |
| `1.25rem` | 7 | globals.css:437, globals.css:1730, globals.css:1849, globals.css:1896, globals.css:2464, landing.css:218 … |
| `0.35rem` | 6 | globals.css:321, globals.css:1809, globals.css:1842, globals.css:2003, globals.css:2532, globals.css:2725 |
| `0 0 1rem` | 6 | globals.css:376, globals.css:473, globals.css:1306, globals.css:2058, globals.css:2302, globals.css:2824 |
| `0.25rem` | 5 | globals.css:942, globals.css:1879, globals.css:2304, globals.css:2349, globals.css:2522 |
| `0.5rem` | 5 | globals.css:966, globals.css:2033, globals.css:2091, globals.css:2738, landing.css:128 |
| `0.2rem` | 5 | globals.css:1597, globals.css:1848, globals.css:2141, globals.css:2251, staff.css:16 |
| `3px` | 5 | globals.css:2051, globals.css:2055, globals.css:2360, landing.css:148, landing.css:216 |
| `0 0 0.75rem` | 5 | globals.css:2203, globals.css:2287, globals.css:2329, globals.css:2331, landing.css:254 |
| `0.15rem` | 4 | globals.css:1145, globals.css:2260, globals.css:2669, staff.css:238 |
| `0.5rem 0` | 3 | globals.css:461, globals.css:1367, globals.css:2363 |
| `0.6rem` | 3 | globals.css:882, globals.css:2427, globals.css:2633 |
| `0.2rem 0 0` | 3 | globals.css:1114, staff.css:7, staff.css:224 |
| `0.45rem` | 3 | globals.css:1599, globals.css:1609, globals.css:2769 |
| `0.25rem 0 0` | 3 | globals.css:2089, staff.css:152, staff.css:227 |
| `0.5rem 0 0` | 3 | globals.css:2158, globals.css:2841, landing.css:146 |
| `0 0.9rem 0.6rem` | 3 | globals.css:2256, globals.css:2261, globals.css:2262 |
| `0 0 0.4rem` | 2 | globals.css:203, globals.css:1568 |
| `0 0 0.9rem` | 2 | globals.css:209, globals.css:2405 |
| `0.85rem` | 2 | globals.css:383, globals.css:1152 |
| `0.75rem` | 2 | globals.css:445, staff.css:11 |
| `-1px` | 2 | globals.css:448, globals.css:1034 |
| `0 0 0.35rem` | 2 | globals.css:849, globals.css:2086 |
| `-0.5rem` | 2 | globals.css:1026, staff.css:149 |
| `0.35rem 0 0` | 2 | globals.css:1096, staff.css:90 |
| `1.75rem 0 0` | 2 | globals.css:1571, landing.css:215 |
| `2.5rem` | 2 | globals.css:1789, blog.css:111 |
| `-0.4rem` | 2 | globals.css:2048, globals.css:2770 |
| `0 0 0.2rem` | 2 | globals.css:2078, globals.css:2140 |
| `0 0 0.5rem` | 2 | globals.css:2119, blog.css:120 |
| `0.4rem 0 0` | 2 | globals.css:2156, globals.css:2629 |
| `0 0.9rem 0.7rem` | 2 | globals.css:2263, globals.css:2267 |
| `0 0 0.6rem` | 2 | globals.css:2332, staff.css:47 |
| `1.5rem` | 2 | globals.css:2462, landing.css:195 |
| `1rem 0` | 1 | globals.css:519 |
| `0 2px` | 1 | globals.css:628 |
| `0.55rem 0 0.7rem` | 1 | globals.css:644 |
| `0.35rem 0 0.35rem` | 1 | globals.css:783 |
| `-8px` | 1 | globals.css:805 |
| `0.3rem 0 0` | 1 | globals.css:1006 |
| `6px` | 1 | globals.css:1091 |
| `1.5rem auto` | 1 | globals.css:1333 |
| `0.2rem 0` | 1 | globals.css:1340 |
| `1cm` | 1 | globals.css:1351 |

#### Distinct spacing atoms (rem/px/em) across padding/margin/gap

`0.5rem`×123, `1rem`×104, `0.75rem`×85, `0.4rem`×76, `0.6rem`×74, `0.35rem`×53, `1.25rem`×45, `0.3rem`×42, `0.25rem`×41, `0.2rem`×41, `0.9rem`×37, `0.55rem`×30, `0.45rem`×29, `1.1rem`×28, `2rem`×26, `0.7rem`×24, `1.5rem`×23, `0.15rem`×22, `2px`×20, `0.1rem`×17, `0.85rem`×16, `2.5rem`×16, `0.8rem`×15, `1.75rem`×14, `3rem`×13, `3px`×12, `0px`×11, `0.65rem`×10, `4rem`×9, `6vw`×9, `6px`×8, `4px`×7, `1.35rem`×6, `1px`×6, `5px`×6, `0.95rem`×5, `1.6rem`×5, `3.5rem`×5, `5vw`×5, `3vw`×4, `4.5rem`×4, `1.2rem`×3, `1.4rem`×3, `10px`×3, `5rem`×3, `0.2em`×2, `0.5em`×2, `0.6em`×2, `1.2em`×2, `8vh`×2, `9px`×2, `0.05rem`×1, `0.4em`×1, `1.3em`×1, `1.5em`×1, `1.5px`×1, `1.9em`×1, `100vw`×1, `1120px`×1, `12vh`×1, `2.1rem`×1, `2.25rem`×1, `2.2rem`×1, `2.4rem`×1, `2.5em`×1, `2.5vw`×1, `2.75rem`×1, `2em`×1, `3.75rem`×1, `4.75rem`×1, `4vw`×1, `6.5rem`×1, `6rem`×1, `7px`×1, `7vw`×1, `8px`×1, `8vw`×1, `9vw`×1

Distinct spacing atoms: 78

#### transition declarations

- globals.css:216 `a` → `color 0.15s var(--ease)`
- globals.css:249 `button, .btn` → `transform 0.08s var(--ease-out), box-shadow 0.15s var(--ease), background-color 0.15s var(--ease), border-color 0.15s var(--ease), color 0.15s var(--ease)`
- globals.css:335 `input, select, textarea` → `border-color 0.15s var(--ease), box-shadow 0.15s var(--ease)`
- globals.css:366 `.card-hover` → `border-color 0.15s var(--ease), box-shadow 0.2s var(--ease)`
- globals.css:558 `*, *::before, *::after` → `0.001ms !important`
- globals.css:679 `.link-couple` → `opacity 0.15s var(--ease), stroke 0.15s var(--ease)`
- globals.css:680 `.link-parent` → `opacity 0.15s var(--ease), stroke 0.15s var(--ease), stroke-width 0.15s var(--ease)`
- globals.css:705 `.tree-node` → `box-shadow 0.15s var(--ease), border-color 0.15s var(--ease), opacity 0.18s var(--ease), background-color 0.15s var(--ease)`
- globals.css:762 `.tree-node-toggle::before` → `background-color 0.15s var(--ease), border-color 0.15s var(--ease)`
- globals.css:939 `.media-tile img` → `transform 0.2s var(--ease-out)`
- globals.css:954 `.media-del` → `opacity 0.15s var(--ease)`
- globals.css:1181 `.person-chip` → `border-color 0.15s var(--ease), background-color 0.15s var(--ease)`
- globals.css:1256 `.pd-chev` → `transform 0.15s var(--ease)`
- globals.css:1469 `.ws-panel.sheet` → `height 0.28s var(--ease-out), transform 0.2s var(--ease-out)`
- globals.css:1472 `.ws-panel.sheet.dragging` → `none`
- globals.css:2028 `.meter-bar i` → `width 0.4s var(--ease-out)`
- globals.css:2556 `.sp-thumb img` → `transform 0.2s var(--ease)`
- globals.css:2733 `.pf-toggle-track` → `background 0.15s var(--ease)`
- globals.css:2734 `.pf-toggle-track::after` → `transform 0.15s var(--ease)`
- globals.css:2828 `.birth-order-list li` → `box-shadow 0.15s, transform 0.15s`
- landing.css:65 `.lp-demo-links path` → `stroke 0.25s var(--ease)`
- landing.css:70 `.lp-node-av` → `transform 0.15s var(--ease), box-shadow 0.15s var(--ease)`
- landing.css:231 `.lp-faq summary::after` → `transform 0.2s var(--ease)`
- landing.css:291 `.lp-demo-links path, .lp-node-av, .lp-faq summary::after` → `none`
- blog.css:20 `.bl-chip` → `border-color 0.15s var(--ease), color 0.15s var(--ease)`
- blog.css:29 `.bl-card-cover img` → `transform 0.4s var(--ease)`
- blog.css:68 `.bl-toc li a` → `color 0.15s var(--ease), border-color 0.15s var(--ease)`
- blog.css:96 `.bl-share-btn` → `background 0.15s var(--ease), color 0.15s var(--ease), border-color 0.15s var(--ease)`
- blog.css:137 `.bl-card-cover img` → `none`

#### animation declarations

- globals.css:555 `.animate-in` → `animation: fadeInUp 0.5s var(--ease-out) both`
- globals.css:558 `*, *::before, *::after` → `animation-duration: 0.001ms !important`
- globals.css:641 `.tree-keys` → `animation: menuIn 0.14s var(--ease-out) both`
- globals.css:856 `.skeleton-card` → `animation: shimmer 1.4s infinite linear`
- globals.css:1266 `.pd-skeleton span` → `animation: shimmer 1.4s infinite linear`
- globals.css:1446 `.ws-panel` → `animation: panelIn 0.22s var(--ease-out) both`
- globals.css:1468 `.ws-panel.sheet` → `animation: sheetIn 0.24s var(--ease-out) both`
- globals.css:1518 `.palette` → `animation: dialogIn 0.16s var(--ease-out) both`
- globals.css:1644 `.menu-pop` → `animation: menuIn 0.14s var(--ease-out) both`
- globals.css:1700 `.modal-overlay` → `animation: fadeIn 0.16s var(--ease) both`
- globals.css:1714 `.modal-card` → `animation: dialogIn 0.2s var(--ease-out) both`
- globals.css:1756 `.auth-hero-inner` → `animation: fadeInUp 0.6s var(--ease-out) both`
- globals.css:1958 `.toast` → `animation: toastIn 0.22s var(--ease-out) both`
- globals.css:2590 `.tree-world.revealing .tree-node-slot` → `animation: genIn 0.42s var(--ease-out) both`
- globals.css:2591 `.tree-world.revealing .tree-node-slot` → `animation-delay: calc(var(--row, 0) * 110ms)`
- globals.css:2595 `.tree-world.revealing .link-parent` → `animation: linkDraw 0.4s var(--ease-out) both`
- globals.css:2596 `.tree-world.revealing .link-parent` → `animation-delay: calc(var(--row, 0) * 110ms - 60ms)`
- globals.css:2616 `.share-cover` → `animation: coverIn 0.5s var(--ease-out) both`
- globals.css:2618 `.share-cover.leaving` → `animation: coverOut 0.38s var(--ease) both`
- globals.css:2660 `.share-cover, .share-cover.leaving` → `animation: none`
- globals.css:2747 `.spin` → `animation: pf-spin 0.8s linear infinite`
- globals.css:2748 `.spin` → `animation: none`
- landing.css:61 `.lp-pulse` → `animation: lp-pulse 2.4s infinite`
- landing.css:290 `.lp-pulse` → `animation: none`

#### Duration histogram (ms) across transition+animation

80ms×1, 140ms×2, 150ms×35, 160ms×2, 180ms×1, 200ms×6, 220ms×2, 240ms×1, 250ms×1, 280ms×1, 380ms×1, 400ms×3, 420ms×1, 500ms×2, 600ms×1, 800ms×1, 1400ms×2, 2400ms×1

#### Easing usage

`var(--ease)`×41, `var(--ease-out)`×17, `linear`×3

#### Transitions with no explicit easing (default `ease`)

- globals.css:1472 `.ws-panel.sheet.dragging` → `none`
- globals.css:2828 `.birth-order-list li` → `box-shadow 0.15s, transform 0.15s`
- landing.css:291 `.lp-demo-links path, .lp-node-av, .lp-faq summary::after` → `none`
- blog.css:137 `.bl-card-cover img` → `none`


## Appendix D. Hard-coded colours (machine output of `colors.py`)

### CSS: literal colours outside :root / :root[data-theme=dark] token blocks

- globals.css:276 `button.gold, .btn.gold` color: #2e2304
- globals.css:950 `.media-del` background: rgba(20, 26, 22, 0.66)
- globals.css:951 `.media-del` color: #fff
- globals.css:956 `.media-del:hover` background: rgba(20, 26, 22, 0.85)
- globals.css:1334 `.print-sheet` background: #fff
- globals.css:1348 `body` background: #fff
- globals.css:1742 `.auth-hero` color: #eef4ef
- globals.css:1752 `.auth-hero-glow` background: rgba(224,184,76,0.28)
- globals.css:1768 `.hero-title` color: #fff
- globals.css:1774 `.hero-sub` color: rgba(238,244,239,0.82)
- globals.css:1783 `.hero-feature-icon` background: rgba(255,255,255,0.1)
- globals.css:1784 `.hero-feature-icon` border: rgba(255,255,255,0.14)
- globals.css:1786 `.hero-features strong` color: #fff
- globals.css:1787 `.muted-light` color: rgba(238,244,239,0.7)
- globals.css:1791 `.hero-foot` border-top: rgba(255,255,255,0.14)
- globals.css:1793 `.hero-foot` color: rgba(238,244,239,0.6)
- globals.css:2454 `.big-code-qr` background: #fff
- globals.css:2563 `.sp-lightbox` background: rgba(8, 14, 11, 0.9)
- globals.css:2566 `.sp-lightbox figcaption` color: rgba(238, 244, 239, 0.85)
- globals.css:2567 `.sp-lightbox .icon-btn` color: #eef4ef
- globals.css:2567 `.sp-lightbox .icon-btn` background: rgba(255, 255, 255, 0.08)
- globals.css:2568 `.sp-lightbox .icon-btn:hover` background: rgba(255, 255, 255, 0.16)
- globals.css:2568 `.sp-lightbox .icon-btn:hover` color: #fff
- globals.css:2613 `.share-cover` color: #eef4ef
- globals.css:2623 `.share-cover-ghost` stroke: #eef4ef
- globals.css:2626 `.share-cover-kicker` color: #e0c079
- globals.css:2627 `.share-cover-title` color: #f5ecd6
- globals.css:2628 `.share-cover-by` color: rgba(238, 244, 239, 0.72)
- globals.css:2629 `.share-cover-stats` border-top: rgba(238, 244, 239, 0.16)
- globals.css:2632 `.share-cover-stats dt` color: rgba(238, 244, 239, 0.66)
- globals.css:2634 `.share-cover-label` color: rgba(238, 244, 239, 0.6)
- globals.css:2637 `.share-cover-amp` color: #e0c079
- globals.css:2641 `.share-cover-av` background: rgba(238, 244, 239, 0.1)
- globals.css:2641 `.share-cover-av` border: rgba(224, 192, 121, 0.65)
- globals.css:2641 `.share-cover-av` color: #f5ecd6
- globals.css:2645 `.share-cover-name span` color: rgba(238, 244, 239, 0.62)
- globals.css:2649 `.share-cover-go` background: #e0c079
- globals.css:2649 `.share-cover-go` color: #1b1f1a
- globals.css:2650 `.share-cover-go` box-shadow: rgba(0, 0, 0, 0.5)
- globals.css:2652 `.share-cover-go:hover` background: #ebcd8b
- globals.css:2652 `.share-cover-go:hover` color: #1b1f1a
- globals.css:2653 `.share-cover-go:focus-visible` outline: #f5ecd6
- globals.css:2654 `.share-cover-private` color: rgba(238, 244, 239, 0.6)
- globals.css:2692 `.tree-fold` background: #f6eedb
- globals.css:2693 `.tree-fold:hover` background: #f6eedb
- globals.css:2720 `.split-btn .split-btn-arrow` border-left: rgba(255, 255, 255, 0.25)
- globals.css:2734 `.pf-toggle-track::after` background: #fff
- globals.css:2830 `.birth-order-list li.lifted` box-shadow: rgba(20, 30, 24, 0.12)
- landing.css:62 `0%` box-shadow: rgba(193, 154, 69, 0.5)
- landing.css:62 `70%` box-shadow: rgba(193, 154, 69, 0)
- landing.css:62 `100%` box-shadow: rgba(193, 154, 69, 0)
- landing.css:70 `.lp-node-av` color: #fff
- landing.css:73 `.lp-node.you .lp-node-av` color: #2a2110
- landing.css:151 `.lp-vcard` background: rgba(255, 255, 255, 0.05)
- landing.css:153 `.lp-vphoto` background: #7a3f2c, #b0664c
- landing.css:153 `.lp-vphoto` color: #fff3ea
- landing.css:154 `.lp-vphoto.hidden` background: rgba(255, 255, 255, 0.02), rgba(255, 255, 255, 0.06)
- landing.css:175 `.lp-poster` background: #fbf8f0
- landing.css:175 `.lp-poster` border: #3b2f22
- landing.css:175 `.lp-poster` color: #2c2a22
- landing.css:176 `.lp-poster-eyebrow` color: #8a6420
- landing.css:179 `.lp-poster .lines path` stroke: #c4bca9
- landing.css:180 `.lp-poster circle.m` fill: #16563d
- landing.css:181 `.lp-poster circle.f` fill: #b0664c
- landing.css:182 `.lp-poster circle.g` fill: #c19a45
- landing.css:183 `.lp-poster-foot` color: #8a8270
- landing.css:184 `.lp-book` background: #0b2a1e, #14503a, #16563d
- landing.css:184 `.lp-book` color: #e8d9ad
- landing.css:185 `.lp-book b` color: #f5ecd6
- landing.css:238 `.lp-final::before` background: rgba(193, 154, 69, 0.18)
- landing.css:245 `.btn.lp-btn-light:hover` background: #ffffff
- staff.css:103 `.st-serp-title` color: #1a0dab
- staff.css:104 `:root[data-theme="dark"] .st-serp-title` color: #8ab4f8
- staff.css:126 `.bo` --bo-side: #0f3d2b
- staff.css:127 `:root[data-theme="dark"] .bo` --bo-side: #0b1a12
- staff.css:129 `.bo-side` color: #d7e6dc
- staff.css:130 `.bo-brand` color: #f1f5f1
- staff.css:131 `.bo-brand:hover` color: #fff
- staff.css:134 `.bo-group` color: #8fb0a0
- staff.css:135 `.bo-link` color: #d7e6dc
- staff.css:136 `.bo-link:hover` background: rgba(255, 255, 255, 0.07)
- staff.css:136 `.bo-link:hover` color: #fff
- staff.css:137 `.bo-link[aria-current="page"]` background: rgba(255, 255, 255, 0.11)
- staff.css:137 `.bo-link[aria-current="page"]` color: #fff
- staff.css:139 `.bo-badge` color: #2b2008
- staff.css:140 `.bo-me` border-top: rgba(255, 255, 255, 0.1)
- staff.css:140 `.bo-me` color: #8fb0a0
- staff.css:142 `.bo-me .icon-btn, .bo-me button` color: #d7e6dc
- staff.css:142 `.bo-me .icon-btn, .bo-me button` border-color: rgba(255, 255, 255, 0.15)
- staff.css:143 `.bo-back` color: #d7e6dc
- staff.css:144 `.bo-back:hover` color: #fff
- blog.css:22 `.bl-chip[aria-current="page"]` color: #fff
- blog.css:97 `.bl-share-btn:hover` color: #fff
- blog.css:98 `.bl-share-btn.whatsapp:hover` background: #25d366
- blog.css:99 `.bl-share-btn.facebook:hover` background: #1877f2
- blog.css:100 `.bl-share-btn.x:hover` background: #111
- blog.css:101 `.bl-share-btn.telegram:hover` background: #229ed9
- blog.css:104 `.bl-share.block .bl-share-btn` color: #fff
- blog.css:105 `.bl-share.block .whatsapp` background: #25d366
- blog.css:105 `.bl-share.block .whatsapp` color: #0b3d1f
- blog.css:106 `.bl-share.block .facebook` background: #1877f2
- blog.css:107 `.bl-share.block .x` background: #111
- blog.css:108 `.bl-share.block .telegram` background: #229ed9

Total literal colour occurrences outside token blocks: 107
- app/globals.css: 48
- components/landing/landing.css: 27
- components/staff/staff.css: 20
- components/blog/blog.css: 12

### TSX/TS: colour literals

- app/layout.tsx:44: #14503a — `themeColor: "#14503a",`
- app/global-error.tsx:13: #f6f5f0, #1b1f1a — `<body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#f6f5f0", color`
- app/global-error.tsx:16: #6b6a63 — `<p style={{ color: "#6b6a63" }}>Halaman ini mengalami galat dan sudah kami catat. Data Anda aman.</p>`
- app/global-error.tsx:17: #16563d, #fff — `<button onClick={() => window.location.reload()} style={{ padding: "10px 18px", borderRadius: 10, border: 0, background: "#16563d", color: "#fff", fon`
- app/blog/[slug]/opengraph-image.tsx:36: #1a6b4c, #14503a, #0b241a — `background: "radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)",`
- app/blog/[slug]/opengraph-image.tsx:37: #f5ecd6 — `color: "#f5ecd6",`
- app/blog/[slug]/opengraph-image.tsx:42: #e8d9ad — `<div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, color: "#e8d9ad" }}>`
- app/blog/[slug]/opengraph-image.tsx:43: #e0b84c — `<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#e0b84c" strokeWidth="1.7" strokeLinecap="round">`
- app/blog/[slug]/opengraph-image.tsx:52: #e0b84c — `<div style={{ fontSize: 22, letterSpacing: 2, textTransform: "uppercase", color: "#e0b84c" }}>{kicker}</div>`
- app/blog/[slug]/opengraph-image.tsx:57: #b9cfc2 — `<div style={{ display: "flex", gap: 18, fontSize: 22, color: "#b9cfc2" }}>`
- app/login/page.tsx:239: rgba(224,184,76,0.5) — `<g stroke="rgba(224,184,76,0.5)" strokeWidth="1.4" strokeLinecap="round">`
- app/login/page.tsx:248: rgba(224,184,76,0.9) — `<g fill="rgba(224,184,76,0.9)">`
- app/share/[token]/opengraph-image.tsx:12: #e0b84c — `const GOLD = "#e0b84c";`
- app/share/[token]/opengraph-image.tsx:13: #f5ecd6 — `const CREAM = "#f5ecd6";`
- app/share/[token]/opengraph-image.tsx:14: #b9cfc2 — `const SAGE = "#b9cfc2";`
- app/share/[token]/opengraph-image.tsx:57: #1a6b4c, #14503a, #0b241a — `background: "radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)",`
- lib/og-image.tsx:45: #e0b84c, #e0b84c, #e0b84c — `[600, 60, "#e0b84c"], [420, 150, "#e0b84c"], [780, 150, "#e0b84c"],`
- lib/og-image.tsx:46: #c6dccf, #c6dccf, #c6dccf, #c6dccf — `[330, 240, "#c6dccf"], [510, 240, "#c6dccf"], [690, 240, "#c6dccf"], [870, 240, "#c6dccf"],`
- lib/og-image.tsx:59: #1a6b4c, #14503a, #0b241a — `background: "radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)",`
- lib/og-image.tsx:60: #f5ecd6 — `color: "#f5ecd6",`
- lib/og-image.tsx:67: #58ad86 — `<path d="M600 60 V105 H420 V150 M600 105 H780 V150 M420 150 V195 H330 V240 M420 195 H510 V240 M780 150 V195 H690 V240 M780 195 H870 V240" stroke="#58a`
- lib/og-image.tsx:70: #e8d9ad — `<div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, letterSpacing: 1, color: "#e8d9ad" }}>`
- lib/og-image.tsx:71: #e0b84c — `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#e0b84c" strokeWidth="1.7" strokeLinecap="round">`
- lib/og-image.tsx:87: #f5ecd6 — `color: "#f5ecd6",`
- lib/og-image.tsx:92: #b9cfc2 — `<div style={{ fontSize: 26, color: "#b9cfc2", letterSpacing: 2, textTransform: "uppercase" }}>{m.ogKicker}</div>`

Total colour literals in TSX/TS: 38
- lib/og-image.tsx: 16
- app/blog/[slug]/opengraph-image.tsx: 8
- app/share/[token]/opengraph-image.tsx: 6
- app/global-error.tsx: 5
- app/login/page.tsx: 2
- app/layout.tsx: 1

### TSX inline style={{...}} usage counts

- app/blog/[slug]/opengraph-image.tsx: 9
- app/share/[token]/opengraph-image.tsx: 8
- components/tree-view/TreeView.tsx: 7
- app/global-error.tsx: 5
- app/trees/[treeId]/billing/page.tsx: 2
- app/staf/(shell)/blog/page.tsx: 2
- app/trees/[treeId]/page.tsx: 1
- app/pay/[token]/page.tsx: 1
- app/staf/(shell)/page.tsx: 1
- components/TopBar.tsx: 1
- components/landing/KinDemo.tsx: 1
- components/places/PlacesPanel.tsx: 1
- components/tree-view/TreeSwitcher.tsx: 1

Total inline style objects: 40


## Appendix E. Duplicates, specificity, dead-class scan and the 40-class sample

### E.1 `dupes.py`

### Selectors defined more than once in the same media context: 21

| Selector | Media | Definitions | Overridden properties (earlier → later) |
|---|---|---|---|
| `:root` | (none) | globals.css:8, landing.css:5 | (additive) |
| `:root[data-theme="dark"]` | (none) | globals.css:115, landing.css:12 | (additive) |
| `.bo-funnel i` | (none) | staff.css:185, staff.css:187 | (additive) |
| `h1` | (none) | globals.css:194, globals.css:203 | (additive) |
| `h2` | (none) | globals.css:194, globals.css:204 | (additive) |
| `h3` | (none) | globals.css:194, globals.css:205 | (additive) |
| `h4` | (none) | globals.css:194, globals.css:207 | `font-family`: `var(--font-serif)` (globals.css:194) → `var(--font-sans)` (globals.css:207); `font-weight`: `500` (globals.css:194) → `600` (globals.css:207); `letter-spacing`: `-0.015em` (globals.css:194) → `-0.01em` (globals.css:207) |
| `.lp-steps` | @media (max-width: 640px) | landing.css:275, landing.css:278 | (additive) |
| `select` | (none) | globals.css:324, globals.css:2750, globals.css:2754 | (additive) |
| `textarea` | (none) | globals.css:324, globals.css:346 | (additive) |
| `.profile-photo` | (none) | globals.css:986, globals.css:2371 | (additive) |
| `.profile-photo` | @media (max-width: 900px) | globals.css:1073, globals.css:1074 | (additive) |
| `.print-sheet` | (none) | globals.css:1331, globals.css:2102 | (additive) |
| `.pd-head` | (none) | globals.css:1586, globals.css:2768 | `align-items`: `center` (globals.css:1586) → `start` (globals.css:2768) |
| `.menu-item.danger-text:hover` | (none) | globals.css:1678, globals.css:1679 | (additive) |
| `.cr-edited` | (none) | globals.css:2251, globals.css:2252 | (additive) |
| `.cr-conflict` | (none) | globals.css:2251, globals.css:2253 | (additive) |
| `.form-more > summary` | (none) | globals.css:2303, globals.css:2741 | (additive) |
| `.joinreqs` | (none) | globals.css:2423, globals.css:2424 | (additive) |
| `.kin-card` | (none) | globals.css:2664, globals.css:2680 | (additive) |
| `.kin-ask` | (none) | globals.css:2665, globals.css:2680 | (additive) |

### Selectors defined in more than one file: 2

- `:root`: globals.css, landing.css
- `:root[data-theme="dark"]`: globals.css, landing.css

### !important

- globals.css:558: `*, *::before, *::after { animation-duration: 0.001ms !important; transition-duration: 0.001ms !important; }`
- globals.css:1343: `.print-canvas .tree-canvas { border: none !important; box-shadow: none !important; background: transparent !important; }`
- globals.css:1347: `.no-print { display: none !important; }`
- globals.css:1908: `.hide-md { display: none !important; }`
- globals.css:1912: `.hide-sm { display: none !important; }`
- globals.css:1915: `.hide-phone { display: none !important; }`
- staff.css:162: `.bo-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 1.4rem !important; }`

### Rules in globals.css patch zone (line >= 2162) that re-style a selector first defined earlier

- `.profile-photo` first at globals.css:986 ((none)), re-styled at globals.css:2371 ((none)): position: relative
- `.topbar.wide .topbar-inner` first at globals.css:413 ((none)), re-styled at globals.css:2705 (@media (max-width: 480px)): padding: 0 0.6rem
- `.ws-actions` first at globals.css:1413 ((none)), re-styled at globals.css:2707 (@media (max-width: 480px)): gap: 0.15rem
- `select` first at globals.css:324 ((none)), re-styled at globals.css:2750 ((none)): min-height: 42px
- `select` first at globals.css:324 ((none)), re-styled at globals.css:2754 ((none)): -webkit-appearance: none, appearance: none, padding-right: 2.2rem, background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23696459' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"), background-repeat: no-repeat, background-position: right 0.75rem center
- `.pd-head` first at globals.css:1586 ((none)), re-styled at globals.css:2768 ((none)): align-items: start

### Global element selectors and where they're restyled

- `html` globals.css:180 [(none)]
- `body` globals.css:180 [(none)]
- `h1` globals.css:194 [(none)]
- `h2` globals.css:194 [(none)]
- `h3` globals.css:194 [(none)]
- `h4` globals.css:194 [(none)]
- `h1` globals.css:203 [(none)]
- `h2` globals.css:204 [(none)]
- `h3` globals.css:205 [(none)]
- `h4` globals.css:207 [(none)]
- `p` globals.css:209 [(none)]
- `strong` globals.css:210 [(none)]
- `a` globals.css:213 [(none)]
- `a:hover` globals.css:218 [(none)]
- `a:focus-visible` globals.css:219 [(none)]
- `button` globals.css:231 [(none)]
- `button:hover` globals.css:253 [(none)]
- `button:active` globals.css:258 [(none)]
- `button:focus-visible` globals.css:260 [(none)]
- `button:disabled` globals.css:303 [(none)]
- `label` globals.css:316 [(none)]
- `input` globals.css:324 [(none)]
- `select` globals.css:324 [(none)]
- `textarea` globals.css:324 [(none)]
- `input:focus` globals.css:339 [(none)]
- `select:focus` globals.css:339 [(none)]
- `textarea:focus` globals.css:339 [(none)]
- `textarea` globals.css:346 [(none)]
- `input:disabled` globals.css:347 [(none)]
- `select:disabled` globals.css:347 [(none)]
- `textarea:disabled` globals.css:347 [(none)]
- `kbd` globals.css:647 [(none)]
- `body` globals.css:1348 [@media print]
- `input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"])` globals.css:2750 [(none)]
- `select` globals.css:2750 [(none)]
- `select` globals.css:2754 [(none)]

### Specificity patterns

- (1, 1, 0) `#pricing .lp-sec-head` landing.css:195
- (0, 5, 1) `input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"])` globals.css:2750
- (0, 5, 0) `:root[data-theme="dark"] .toast.success .toast-icon` globals.css:1965
- (0, 5, 0) `.ws-panel.sheet .pd-head .avatar.lg` globals.css:1492
- (0, 5, 0) `.tree-canvas.share .tree-node.founder.selected` globals.css:2584
- (0, 4, 1) `.pf-toggle input:checked + .pf-toggle-track::after` globals.css:2736
- (0, 4, 0) `.ws-panel.sheet:not(.expanded) .sheet-body` globals.css:1490
- (0, 4, 0) `.tree-node.has-photo .tree-node-avatar.avatar` globals.css:725
- (0, 4, 0) `.tree-links.has-hover .link-parent.hi` globals.css:686
- (0, 4, 0) `.tree-links.has-hover .link-couple.hi` globals.css:685
- (0, 4, 0) `.tree-canvas.share .tree-node.founder` globals.css:2583
- (0, 4, 0) `.meter.full .meter-head .num` globals.css:2031
- (0, 4, 0) `.bl-share.block .bl-share-btn:hover` blog.css:110
- (0, 3, 2) `.lp-faq details[open] summary::after` landing.css:232
- (0, 3, 1) `.seg-switch button:hover:not(.on)` globals.css:2730
- (0, 3, 1) `.pf-toggle input:focus-visible + .pf-toggle-track` globals.css:2737
- (0, 3, 1) `.pf-toggle input:checked + .pf-toggle-track` globals.css:2735
- (0, 3, 1) `.meter.near .meter-bar i` globals.css:2029
- (0, 3, 1) `.meter.full .meter-bar i` globals.css:2030
- (0, 3, 1) `.media-grid.compact .media-tile img` globals.css:1620
- (0, 3, 1) `.bl-share.block .bl-share-btn span` blog.css:133
- (0, 3, 1) `.bl-card:hover .bl-card-cover img` blog.css:138
- (0, 3, 1) `.bl-card:hover .bl-card-cover img` blog.css:30
- (0, 3, 0) `:root[data-theme="dark"] .st-serp-title` staff.css:104
- (0, 3, 0) `:root[data-theme="dark"] .bo` staff.css:127
- (0, 3, 0) `.ws-panel.sheet.expanded` globals.css:1471
- (0, 3, 0) `.ws-panel.sheet.dragging` globals.css:1472
- (0, 3, 0) `.ws-panel.sheet .pd-name` globals.css:1493
- (0, 3, 0) `.ws-panel.sheet .pd-head` globals.css:1491
- (0, 3, 0) `.ws-panel.sheet .pd-actions` globals.css:1494

ID selectors:
- `#pricing .lp-sec-head` landing.css:195


### E.2 `dead2.py` (strict scan; its "not found" list was then hand-verified, see section 5.6: the staff editor classes and template-literal classes are used)

CSS classes: 850; used as a literal token: 810; via template prefix: 0; NOT FOUND: 40

### Not found as a token in any TSX/TS string literal

- `.add-row` — globals.css:1219, globals.css:1226, globals.css:1237, globals.css:1238
- `.conf-likely` — globals.css:2323
- `.conf-sure` — globals.css:2322
- `.conf-unsure` — globals.css:2324
- `.cr-status-approved` — globals.css:2227
- `.cr-status-auto` — globals.css:2227
- `.cr-status-pending` — globals.css:2226
- `.cr-status-rejected` — globals.css:2228
- `.cr-status-reverted` — globals.css:2229
- `.cr-status-stale` — globals.css:2228
- `.cr-status-withdrawn` — globals.css:2229
- `.fact-alternative` — globals.css:2317
- `.field-check` — globals.css:355
- `.has-pending` — globals.css:2711
- `.lucide` — globals.css:227, globals.css:382, globals.css:475, globals.css:1240
- `.pd-actions` — globals.css:1494, globals.css:1610, globals.css:1611
- `.pd-notes` — globals.css:1618
- `.plan-meter` — globals.css:2353
- `.plan-meter-bar` — globals.css:2355
- `.plan-meter-fill` — globals.css:2356, globals.css:2357
- `.plan-meter-row` — globals.css:2354
- `.precise-date` — globals.css:2305, globals.css:2306, globals.css:2307
- `.st-actions` — staff.css:93
- `.st-body` — staff.css:83
- `.st-box-head` — staff.css:92
- `.st-counter` — staff.css:78
- `.st-editor` — staff.css:72, staff.css:109, staff.css:147
- `.st-editor-main` — staff.css:73
- `.st-excerpt` — staff.css:76, staff.css:77
- `.st-pane-tabs` — staff.css:12, staff.css:86, staff.css:111
- `.st-panes` — staff.css:80, staff.css:110, staff.css:112, staff.css:112
- `.st-preview` — staff.css:84, staff.css:85, staff.css:112, staff.css:113
- `.st-side` — staff.css:88
- `.st-title-input` — staff.css:74, staff.css:75
- `.st-tools` — staff.css:82
- `.st-wc` — staff.css:79
- `.st-write` — staff.css:81, staff.css:112
- `.stack` — globals.css:429
- `.tree-empty` — globals.css:573
- `.ws-count` — globals.css:1412, globals.css:2067, globals.css:2068

### Reachable only via a template prefix


### Random sample of 40 'used' classes with the files that mention them

- `.bl-body-wrap` — app/blog/[slug]/page.tsx
- `.bl-cta` — components/blog/BlogChrome.tsx
- `.bl-empty` — app/blog/page.tsx
- `.bl-filter` — app/blog/page.tsx
- `.bl-prose` — app/blog/[slug]/page.tsx
- `.bl-related` — app/blog/[slug]/page.tsx
- `.bl-share-buttons` — components/blog/ShareButtons.tsx
- `.bo-back` — app/staf/(shell)/layout.tsx
- `.bo-cards` — app/staf/(shell)/cetak/page.tsx
- `.bo-kpis` — app/staf/(shell)/page.tsx, app/staf/(shell)/paket/page.tsx, app/staf/(shell)/pohon/[id]/page.tsx, app/staf/(shell)/sistem/page.tsx
- `.bo-lock` — app/staf/(shell)/pohon/[id]/page.tsx
- `.bo-me-actions` — app/staf/(shell)/layout.tsx
- `.checkout-dl` — app/checkout/[orderId]/page.tsx
- `.code-entry-label` — components/join/CodeEntry.tsx
- `.comment-body` — components/comments/Comments.tsx
- `.confirm-overlay` — components/ui/Feedback.tsx
- `.fact-source` — components/facts/FactsPanel.tsx
- `.field-row` — app/trees/[treeId]/reunions/page.tsx, components/facts/FactsPanel.tsx, components/heritage/HeritagePanel.tsx, components/members/InviteCodes.tsx, components/onb
- `.form-gap` — components/comments/Comments.tsx, components/data/DataPanel.tsx, components/relationship-calculator/RelationshipCalculator.tsx, components/timeline/LifeTimeline
- `.heritage-item-head` — components/heritage/HeritagePanel.tsx
- `.lbl` — app/staf/(shell)/page.tsx
- `.lp-final` — components/landing/Landing.tsx
- `.lp-prices` — components/landing/Pricing.tsx
- `.lp-vcard` — components/landing/Landing.tsx
- `.lp-voice` — components/landing/Landing.tsx
- `.merge-card` — components/relationship-form/MergeForm.tsx
- `.merge-card-body` — components/relationship-form/MergeForm.tsx
- `.merge-diff` — components/relationship-form/MergeForm.tsx
- `.mm-node` — components/tree-view/TreeView.tsx
- `.pd-tools` — components/person-detail/PersonDetailPanel.tsx
- `.print-canvas` — app/trees/[treeId]/print/page.tsx
- `.profile-id` — app/trees/[treeId]/person/[id]/page.tsx
- `.profile-notes` — app/trees/[treeId]/person/[id]/page.tsx
- `.rel-people` — app/trees/[treeId]/person/[id]/page.tsx, components/person-detail/PersonDetailPanel.tsx
- `.reunion-list` — app/trees/[treeId]/reunions/page.tsx
- `.role-owner` — app/trees/page.tsx
- `.rsvp-buttons` — app/trees/[treeId]/reunions/page.tsx
- `.sheet-handle` — components/ui/BottomSheet.tsx
- `.sp-chip` — components/share/PublicProfile.tsx
- `.sp-thumb` — components/share/PublicProfile.tsx


### E.3 `orphans.py` (className tokens with no CSS rule)

className tokens: 915; with no CSS rule anywhere: 33

- `birth-order` — components/relationship-form/BirthOrderForm.tsx
- `bl-article` — app/blog/[slug]/page.tsx
- `bl-prose-wrap` — app/blog/[slug]/page.tsx
- `branch` — components/share/ShareLinksPanel.tsx
- `brand-word` — components/TopBar.tsx
- `cancelled` — app/staf/(shell)/cetak/page.tsx, app/trees/[treeId]/print/page.tsx
- `conf-` — components/facts/FactsPanel.tsx
- `cr-` — components/proposals/ProposalCard.tsx
- `cr-op-` — components/proposals/ProposalCard.tsx
- `cr-status-` — components/proposals/ProposalCard.tsx
- `default` — components/ui/Feedback.tsx
- `editor` — components/members/InviteCodes.tsx
- `existing` — components/relationship-form/AddRelativeForm.tsx
- `fact-` — components/facts/FactsPanel.tsx
- `in_production` — app/staf/(shell)/cetak/page.tsx
- `keep` — components/relationship-form/MergeForm.tsx
- `kin-answer` — components/share/KinshipCard.tsx
- `login` — app/login/page.tsx
- `month` — app/trees/[treeId]/billing/page.tsx
- `old` — components/members/InviteCodes.tsx
- `pay-form` — app/pay/[token]/page.tsx
- `pf-date` — components/person-form/PersonForm.tsx
- `register` — app/login/page.tsx
- `share-page` — components/share/ShareView.tsx
- `ship` — app/staf/(shell)/cetak/page.tsx
- `shipped` — app/staf/(shell)/cetak/page.tsx, app/trees/[treeId]/print/page.tsx
- `show-` — app/staf/(shell)/blog/[id]/page.tsx
- `sp-photos` — components/share/PublicProfile.tsx
- `sp-row` — components/share/PublicProfile.tsx
- `st-list` — app/staf/(shell)/blog/page.tsx
- `tree-add-` — components/tree-view/TreeView.tsx
- `viewer` — components/members/InviteCodes.tsx
- `year` — app/trees/[treeId]/billing/page.tsx


## Appendix F. Architecture metrics and the "reset tax" (machine output of `arch.py`)

app/globals.css: 2844 lines, 1052 rule blocks, 3949 declarations, 844 single-line rules (237 with 4+ declarations), 131 comments
components/landing/landing.css: 292 lines, 232 rule blocks, 819 declarations, 227 single-line rules (84 with 4+ declarations), 19 comments
components/staff/staff.css: 259 lines, 217 rule blocks, 731 declarations, 217 single-line rules (92 with 4+ declarations), 6 comments
components/blog/blog.css: 139 lines, 101 rule blocks, 316 declarations, 100 single-line rules (36 with 4+ declarations), 9 comments

TOTAL: 1602 rule blocks, 5815 declarations

Rules that undo 2+ properties of the global `button` look (reset tax): 45
Reset property frequency inside those rules: box-shadow:none×34, background:transparent×30, border:none×28, min-height:0×18, padding:0×16, transform:none×3
- globals.css:283 `button.ghost, .btn.ghost` → box-shadow:none, background:transparent
- globals.css:306 `.icon-btn` → min-height:0, padding:0
- globals.css:313 `.icon-btn.sm` → min-height:0, padding:0
- globals.css:447 `.sr-only` → border:none, padding:0
- globals.css:597 `.tree-focus button` → box-shadow:none, border:none, background:transparent
- globals.css:614 `.tree-ctrl` → box-shadow:none, border:none, background:transparent, min-height:0, padding:0
- globals.css:733 `.tree-node-toggle` → box-shadow:none, border:none, background:transparent, min-height:0
- globals.css:825 `button.tree-card-new` → box-shadow:none, background:transparent
- globals.css:943 `.media-del` → border:none, min-height:0, padding:0
- globals.css:1030 `.tab` → box-shadow:none, border:none, background:transparent
- globals.css:1056 `.link-btn` → box-shadow:none, border:none, background:transparent, min-height:0, padding:0
- globals.css:1184 `.person-chip-main` → box-shadow:none, border:none, background:transparent
- globals.css:1203 `.person-chip-x` → box-shadow:none, border:none, background:transparent, min-height:0, padding:0
- globals.css:1226 `.add-row button` → box-shadow:none, border:none
- globals.css:1243 `.pd-disclose` → box-shadow:none, border:none, background:transparent
- globals.css:1343 `.print-canvas .tree-canvas` → box-shadow:none, border:none, background:transparent
- globals.css:1349 `.print-sheet` → box-shadow:none, border:none
- globals.css:1450 `.ws-panel-reopen` → min-height:0, padding:0
- globals.css:1474 `.sheet-handle` → box-shadow:none, border:none, background:transparent, min-height:0, padding:0
- globals.css:1496 `.fab` → min-height:0, padding:0
- globals.css:1521 `.palette-input input` → box-shadow:none, border:none, background:transparent
- globals.css:1601 `.pd-add` → box-shadow:none, background:transparent
- globals.css:1659 `.menu-item` → box-shadow:none, border:none, background:transparent
- globals.css:1823 `.lang-toggle button` → box-shadow:none, border:none, background:transparent
- globals.css:1834 `.lang-toggle button:hover` → box-shadow:none, background:transparent, transform:none
- globals.css:1861 `.segmented button` → box-shadow:none, border:none, background:transparent
- globals.css:1870 `.segmented button:hover` → background:transparent, transform:none
- globals.css:1966 `.toast-action` → box-shadow:none, background:transparent
- globals.css:1977 `.toast-close` → box-shadow:none, border:none, background:transparent, min-height:0, padding:0
- globals.css:2119 `.print-products` → border:none, padding:0
- globals.css:2372 `.profile-photo-btn` → min-height:0, padding:0
- globals.css:2394 `.tree-ghost-add` → box-shadow:none, min-height:0
- globals.css:2555 `.sp-thumb` → border:none, min-height:0, padding:0
- globals.css:2665 `.kin-ask` → box-shadow:none, min-height:0
- globals.css:2672 `.kin-hits button` → box-shadow:none, border:none, background:transparent
- globals.css:2727 `.seg-switch button` → box-shadow:none, border:none
- landing.css:68 `.lp-node` → box-shadow:none, border:none, background:transparent, min-height:0, padding:0
- landing.css:197 `.lp-seg button` → box-shadow:none, border:none, background:transparent, min-height:0
- landing.css:198 `.lp-seg button:hover` → background:transparent, transform:none
- staff.css:13 `.st-tab` → box-shadow:none, background:transparent
- staff.css:74 `.st-title-input` → box-shadow:none, border:none, background:transparent
- staff.css:76 `.st-excerpt` → box-shadow:none, border:none, background:transparent
- staff.css:142 `.bo-me .icon-btn, .bo-me button` → box-shadow:none, background:transparent
- staff.css:228 `.bo-pick button` → box-shadow:none, border:none, background:transparent
- blog.css:96 `.bl-share-btn` → box-shadow:none, min-height:0, padding:0

globals.css patch zone (2162–2845): 684 lines = 24% of the file
Section comments in the zone:
- 2162: /* ============================================================
- 2181: /* Ghost people and links on the canvas */
- 2196: /* A child taken in (is_biological = false): a dashed drop from the family bar. */
- 2199: /* Detail panel */
- 2214: /* Proposal card */
- 2277: /* Members: approval setting */
- 2284: /* "Ini saya" claim strip */
- 2301: /* Person form: extra sections and uncertain dates */
- 2311: /* Sources and other versions */
- 2327: /* Grave, remembrance, contact */
- 2340: /* Heritage and kinship terms */
- 2352: /* Plan limits */
- 2377: /* "+" handles on the selected card */
- 2387: /* One row under the selected card: never over a neighbouring card. */
- 2391: /* Leluhur: a parent not filled in yet. */
- 2404: /* Quick add */
- 2412: /* Guided first tree */
- 2422: /* Invite codes and join requests */
- 2435: /* Grid items default to min-width:auto, so a long name would widen the card
- 2458: /* Joining with a code */
- 2478: /* Family line: folded married-in families */
- 2494: /* ---------- Public share page: read-only profile ---------- */
- 2573: /* ---------- Public share page: tree ---------- */
- 2586: /* One reveal: links draw down from the founders a generation at a time and
- 2602: /* ---------- Public share page: header, cover, states ---------- */
- 2663: /* ---------- Public share page: "how am I related?" ---------- */
- 2682: /* ---------- Public share page: revoked or failed link ---------- */
- 2691: /* A folded family: "4 anak", under the couple's joining line. */
- 2697: /* Workspace top bar: tree switcher, size chip, split "Tambah orang". */
- 2698: /* The menu wrapper and its button must be allowed to shrink, or a long
- 2703: /* Phones: spend the bar's width on the tree name, not on gaps. */
- 2722: /* Person form: gender switch, living toggle, date certainty chips. */
- 2743: /* Save stays reachable: pinned to the bottom of the dialog while the form scrolls. */
- 2752: /* Dropdowns drawn by us, so Safari doesn't make them shorter than the
- 2762: /* An input and its button on one row share one height. */
- 2766: /* Panel header: name on the left; centre and ⋯ on the right, so the family
- 2774: /* ---- Gabungkan duplikat ---- */
- 2815: /* ---- Error page (app/error.tsx) ---- */
- 2823: /* ---- Urutan lahir (BirthOrderForm) ---- */
- 2840: /* Tambah anak, several names: L / P / Wafat per row. */


## Appendix G. Icons (machine output of `icons.py`)

Distinct lucide icons imported: 113 across 59 files

| Icon | Imports | Sizes used |
|---|---|---|
| Lock | 14 | 11×2, 12×3, 13×2, 14×1, 15×5, 16×3, 18×1 |
| Check | 12 | 14×5, 15×10, 16×2 |
| Plus | 10 | 13×3, 14×3, 15×2, 16×8, 22×2 |
| X | 10 | 13×2, 14×6, 18×1, 20×1 |
| Users | 9 | 11×1, 14×2, 15×2, 16×4, 18×2, 20×1, 24×1 |
| Trash2 | 8 | 14×3, 15×4, 16×2 |
| Search | 7 | 15×4, 16×2, 18×1 |
| Copy | 7 | 13×1, 14×3, 15×2, 16×1 |
| ArrowRight | 6 | 13×2, 14×4, 16×2, 18×3 |
| ArrowLeft | 6 | 14×4, 16×2 |
| Link2 | 5 | 14×1, 16×5, 17×1 |
| MapPin | 5 | 13×1, 14×1, 15×1, 16×3 |
| ChevronDown | 5 | 12×1, 14×1, 15×1, 16×2 |
| Pencil | 4 | 12×1, 14×1, 15×1, 16×3 |
| Network | 4 | 12×1, 15×1, 16×1, 20×1 |
| Sparkles | 4 | 14×2, 15×1, 16×1 |
| AlertTriangle | 4 | 13×2, 15×1, 16×1, 20×1 |
| Sprout | 3 | 16×1, 26×3 |
| Archive | 3 | 16×3 |
| MoreHorizontal | 3 | 18×3 |
| Share2 | 3 | 16×2, 17×1 |
| GitCompareArrows | 3 | 16×1, 18×3 |
| Minus | 3 | 12×1, 14×1, 16×2 |
| MessageCircle | 3 | 14×4 |
| Hourglass | 3 | 15×1, 16×1, 22×1 |
| CheckCircle2 | 3 | 16×1, 18×1, 28×1 |
| Home | 3 | 15×1, 16×1 |
| Flower2 | 3 | 16×2 |
| CreditCard | 2 | 16×2 |
| Printer | 2 | 16×3 |
| Package | 2 | 16×2 |
| Crown | 2 | 14×1, 16×1, 18×1 |
| HeartHandshake | 2 | 22×1, 26×1 |
| BookOpen | 2 | 16×1 |
| Gauge | 2 | 16×2 |
| Eye | 2 | 13×1, 15×3, 16×1 |
| ExternalLink | 2 | 13×1, 14×1 |
| ImagePlus | 2 | 16×2 |
| Upload | 2 | 14×1, 16×1 |
| Camera | 2 | 15×1, 20×1 |
| BadgeCheck | 2 | 12×1, 15×1 |
| ChevronRight | 2 | 14×1, 16×1, 22×1 |
| Send | 2 | 14×1, 15×1 |
| Maximize2 | 2 | 14×1, 15×1 |
| Heart | 2 | 16×1 |
| ArchiveRestore | 1 | 15×1 |
| CalendarDays | 1 | 16×1 |
| FolderInput | 1 | 16×1 |
| Inbox | 1 | 16×1 |
| MousePointerClick | 1 | 24×1 |
| PanelRightClose | 1 | 16×1 |
| PanelRightOpen | 1 | 18×1 |
| UserPlus | 1 | 16×3 |
| CalendarPlus | 1 | 16×1, 24×1 |
| Infinity | 1 | 18×1 |
| PartyPopper | 1 | 26×1 |
| Clock | 1 | 28×1 |
| FlaskConical | 1 | 15×1 |
| XCircle | 1 | 28×1 |
| ScrollText | 1 | 16×1 |
| Bold | 1 | 16×1 |
| Heading2 | 1 | 16×1 |
| Heading3 | 1 | 16×1 |
| Italic | 1 | 16×1 |
| List | 1 | 16×1 |
| ListOrdered | 1 | 16×1 |
| Quote | 1 | 16×1 |
| EyeOff | 1 | 16×1 |
| GitFork | 1 | 18×1 |
| LogOut | 1 | 16×1 |
| Moon | 1 | 18×1 |
| Sun | 1 | 18×1 |
| FileDown | 1 | 20×1 |
| History | 1 | 20×1 |
| KeyRound | 1 | 16×1 |
| Gem | 1 |  |
| Mic | 1 |  |
| UtensilsCrossed | 1 |  |
| Truck | 1 | 16×1 |
| ChevronUp | 1 | 16×1 |
| GripVertical | 1 | 18×1 |
| Crosshair | 1 | 16×1 |
| HeartPulse | 1 | 16×1 |
| Combine | 1 | 15×1, 16×1 |
| ArrowUpDown | 1 | 13×1 |
| Navigation | 1 | 14×1 |
| UserMinus | 1 | 15×1 |
| CornerDownLeft | 1 | 14×2 |
| ChevronsDownUp | 1 | 16×1 |
| ChevronsUpDown | 1 | 16×1 |
| Keyboard | 1 | 16×1 |
| LayoutGrid | 1 | 16×1 |
| CalendarHeart | 1 | 18×1 |
| Cake | 1 | 16×1 |
| FileText | 1 | 13×1 |
| Download | 1 | 16×1 |
| Baby | 1 |  |
| Briefcase | 1 |  |
| GraduationCap | 1 |  |
| Landmark | 1 |  |
| Medal | 1 |  |
| Plane | 1 |  |
| Star | 1 |  |
| Layers | 1 | 14×1 |
| RotateCcw | 1 | 14×1 |
| Undo2 | 1 | 14×1 |
| UserCheck | 1 | 15×1 |
| Loader2 | 1 | 15×1 |
| GitBranch | 1 | 12×1 |
| ChevronLeft | 1 | 22×1 |
| RotateCw | 1 | 16×1, 24×1 |
| QrCode | 1 | 14×1 |
| Settings2 | 1 | 14×1 |

Size histogram (px): 11×3, 12×9, 13×17, 14×56, 15×50, 16×104, 17×2, 18×23, 20×7, 22×6, 24×4, 26×5, 28×3
strokeWidth histogram: default 2×292, 2.5×6, 2.75×1

Icon elements with no explicit size (render at lucide default 24px unless CSS sizes them): 10
- components/timeline/LifeTimeline.tsx: <Baby {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Briefcase {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Flower2 {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <GraduationCap {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Heart {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Home {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Landmark {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Medal {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Plane {...ICON_PROPS} >
- components/timeline/LifeTimeline.tsx: <Star {...ICON_PROPS} >


## Appendix H. Validated replacement values (machine output of `candidates.py`)

# Light theme candidates
OK  --border-control (inputs, toggles, node outline) #8a8476 (need 3.0) → bg 3.41, surface 3.72, surface-2 3.27
OK  --border-control (inputs, toggles, node outline) #857f71 (need 3.0) → bg 3.65, surface 3.98, surface-2 3.50
OK  --border-control (inputs, toggles, node outline) #7f7a6d (need 3.0) → bg 3.92, surface 4.28, surface-2 3.76
NO  --link-parent (tree lines) #9a9381 (need 3.0) → bg 2.80
OK  --link-parent (tree lines) #948d7b (need 3.0) → bg 3.03
OK  --link-parent (tree lines) #8c8676 (need 3.0) → bg 3.32
NO  --link-parent (tree lines) #8f9a8d (need 3.0) → bg 2.68
NO  --link-parent (tree lines) #869283 (need 3.0) → bg 2.98
OK  --link-couple (gold couple line) #a47a28 (need 3.0) → bg 3.57
OK  --link-couple (gold couple line) #9c7426 (need 3.0) → bg 3.89
OK  --link-couple (gold couple line) #a3802f (need 3.0) → bg 3.38
OK  --placeholder #767064 (need 4.5) → surface 4.92, bg 4.50
OK  --placeholder #716b60 (need 4.5) → surface 5.28, bg 4.84
OK  --placeholder #6f6a5e (need 4.5) → surface 5.39, bg 4.93
OK  focus ring = solid --forest-600 #1d7150 (need 3.0) → bg 5.45, surface 5.95
OK  avatar initials (male ink on 14% tint #e4edea) #2e6a56 (need 4.5) → t 5.31
OK  avatar initials (male ink on 14% tint #e4edea) #2f6553 (need 4.5) → t 5.66
OK  avatar initials (male ink on 14% tint #e4edea) #33594d (need 4.5) → t 6.58
OK  avatar initials (female ink on 14% tint #f4eae6) #93503a (need 4.5) → t 5.15
OK  avatar initials (female ink on 14% tint #f4eae6) #8c4b36 (need 4.5) → t 5.59
OK  avatar initials (female ink on 14% tint #f4eae6) #9a543d (need 4.5) → t 4.79
OK  gold-600 headroom on gold-100 #7f5c1d (need 4.5) → gold-100 5.17, forest-tint 5.16, surface-2 5.34
OK  gold-600 headroom on gold-100 #7a581c (need 4.5) → gold-100 5.51, forest-tint 5.50, surface-2 5.69
OK  deceased node fill candidate #ebe8df vs bg #ebe8df (need 1.0) → bg 1.12

# Dark theme candidates
OK  --link-parent dark #5f6f65 (need 3.0) → bg 3.50
OK  --link-parent dark #64756a (need 3.0) → bg 3.81
OK  --link-parent dark #6b7c71 (need 3.0) → bg 4.21
OK  --border-control dark #6a786e (need 3.0) → bg 4.01, surface 3.66, surface-2 3.31
OK  --border-control dark #738278 (need 3.0) → bg 4.60, surface 4.20, surface-2 3.79
OK  --border-control dark #7a897f (need 3.0) → bg 5.06, surface 4.62, surface-2 4.17
OK  --placeholder dark #8a9487 (need 4.5) → surface 5.39, bg 5.91
OK  --placeholder dark #8f998c (need 4.5) → surface 5.74, bg 6.29
OK  accent-fill-hover dark (white text) #1f6a48 (need 4.5) → w 6.54
OK  accent-fill-hover dark (white text) #1c6342 (need 4.5) → w 7.21
OK  focus ring dark = solid --forest-600 #7cc6a1 #7cc6a1 (need 3.0) → bg 9.26, surface 8.45

# Toast (ink background)
OK  error icon light toast → #f08a70 on #1b1f1a #f08a70 (need 3.0) → ink 6.82
OK  error icon dark toast → #b0412a on #e9eee6 #b0412a (need 3.0) → ink 4.91

# Deep-green hero text (lightest stop #1a6b4c)
OK  hero gold text #f2d58e (need 4.5) → stop 4.52
OK  hero gold text #f5dc9f (need 4.5) → stop 4.80
NO  hero gold text #ecd290 (need 4.5) → stop 4.36
OK  hero sub text alpha 0.86 #d0e1d8 (need 4.5) → stop 4.75
OK  hero sub text alpha 0.9 #d9e6df (need 4.5) → stop 5.02

# Blog/landing white-on-colour in dark
OK  #fff on dark accent-fill #23764f (use accent-fill not forest-600) #ffffff (need 4.5) → f 5.56
OK  #0f1411 on dark forest-600 #7cc6a1 (or invert text) #0f1411 (need 4.5) → f 9.26


## Appendix I. Colour-vision simulation for gender colours (`cvd.py`)

```
light: normal vision ΔE2000 male #3f7d68 vs female #b0664c = 41.3
   deuteranopia: #706f69 vs #8b804b ΔE2000 = 16.7
   protanopia: #7a7667 vs #79704a ΔE2000 = 8.4
   tritanopia: #297e77 vs #bf5960 ΔE2000 = 49.6
dark: normal vision ΔE2000 male #6fb39a vs female #d99178 = 40.8
   deuteranopia: #a4a29c vs #b4a877 ΔE2000 = 13.9
   protanopia: #b0ab99 vs #a39976 ΔE2000 = 8.0
   tritanopia: #5cb4ac vs #e9868a ΔE2000 = 49.5
```
