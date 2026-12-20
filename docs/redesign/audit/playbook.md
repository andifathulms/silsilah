# Playbook: how this owner ran the sibling redesigns, and what Silsilah's standard and plan should copy

Audit stage: read-only. Nothing in `familylineage`, `nusantara-academy`, `dearguest` or `afmstudio` was changed.
Written 13 Dec 2026 for the designers and plan writers of the Silsilah ("Jejak Silsilah") redesign.

All paths below are absolute unless they start with a repo name, in which case they are relative to
`~/Documents/Project/`.

---

## 0. Sources read, and the short version

### 0.1 Sources

| Repo | Files read (all fully unless noted) |
|---|---|
| `nusantara-academy` | `DESIGN.md` (351 lines), `PROMPT-DESIGN-KIT.md` (239), `PROMPT-BRAND.md` (75), `CLAUDE.md` rules 1–9, "Performance budget", "UI, design and motion (every agent)", "Build order", "Status" (lines 1–24, 200–291); `web/src/lib/ui-rules.test.ts`, `web/src/lib/motion.ts`, `web/src/lib/motion.test.ts`, `web/src/lib/reveal.ts`, `web/src/lib/reveal.test.ts`, `web/src/lib/og-cards.test.ts`, `web/scripts/check-exam-bundle.mjs`, `web/vitest.config.ts`, `web/playwright.config.ts`, `web/package.json`, `web/AGENTS.md`, `web/src/app/layout.tsx`, `web/src/app/globals.css` lines 1–140 and 255–510; commits `6e3d24e`, `b790aac`, `9f50ed2`, `1d9a751`, `0138316`, `a7d46d5`, `b1eded9`, `5463c12`, `1ce83a3`, `90e2bb0`, `d118e0e`, `6481089`, `69c8399`, `71bc985`, `7e16dc7`, `f9e78e6`, `3081aee` (`--stat` and messages); branch `redesign-motion` reflog |
| `dearguest` (brand: **Vowvella**) | `CLAUDE.md` lines 1–30 and 254–445 (the "Read first" part; the rest is a historical build spec), `prompts/ANTI-REPAINT.md` (full), `CATALOG-DIRECTION.md` (headings, intro, per-theme checklist), `docs/theme-packs.md` §9 Motion, `frontend/src/brand/brand.css` (full, 316 lines), `SealMoment.css`, `Skeleton.css`, `useCountUp.js`, `status.css`, `status.jsx`, `frontend/tests/visual/packs/motion.spec.js` (first 60 lines), `scripts/check_themes.py` (token contract), `Makefile`; merges `a35a74e7` (feat/redesign-2027), `10cdedb7` (-b), `56f2f635` (-c) with every branch commit; commits `b8989be6`, `0513f914`, `bac176e4`, `89f8f337`, `c3fc61f5`, `3921c495`, `7e8deafd`, `22d0a015`, `7e9c6bfa`, `6c7d7c8d`, `3dfcd997`, `baa9345a`, `f8c1e9bf`, `0e878deb` |
| `afmstudio` (not named in the task, but it is the owner's **most recent** redesign, 12–13 Dec 2026, run exactly as "artifact first, then a plan other agents execute"; it is the closest precedent for this workflow) | `docs/redesign/README.md` (full), `DECISIONS.md` (full), `DESIGN-SPEC.md` (§1, §2.9, §3, §7.1, §10, §13, §14, headings), `CONTRACTS.md` (preamble, §1, §9), `OWNER-INPUTS.md` (Part A1), `PROMPT-PATTERN.md` (intro), `01-foundations.md` (header, Before you start, Task 1, Done when, Commits, Hand-off notes, the CLAUDE.md section it prescribes), `04-home.md` (Done when, Commits, Hand-off), `08-qa.md` (header, motion check, Part B gate); `DESIGN.md` (frontmatter, Motion, Do's and don'ts); `VOICE.md` (dash rule); the git history from `c4a9d91` |
| claude.ai artifacts | "AFM Studio redesign proposal" (slug `40548631-6f75-492c-b882-03c82e9b8d24`, `https://claude.ai/artifact/8wjpgC38suWmBnovPTZqpX`): CSS and opening read; the body is mostly base64 screenshots. The dearguest canvas (slug `708bbcb0-f51e-4446-977e-84f7897dac9a`, `https://claude.ai/artifact/Eu4fZ57cBPBvTN6TEG9S8q`) is **not reachable** through the artifacts server ("not found"); known only from memory notes |
| Owner memory | `~/.claude/projects/-Users-<owner>-Documents-Project-nusantara-academy/memory/standards-in-repo.md`; `…-dearguest/memory/redesign-canvas-dec-2026.md`, `section-components-animate-themselves.md`, `repaint-prompts-self-contained.md`, `brand-vowvella-final.md` |
| `familylineage` (Silsilah), only to ground comparisons | `CLAUDE.md` (in context), `frontend/package.json`, `frontend/app/layout.tsx` lines 1–40, `frontend/app/globals.css` (token block, motion lines), `.github/workflows/ci.yml` (steps), recent `git log` |

### 0.2 The short version

1. **Every redesign ends with the standard written into the repo**, not left in chat: the rules in `DESIGN.md`, an agent checklist and definition of done in `CLAUDE.md` ("UI, design and motion (every agent)"), and the machine-checkable rules as a guard test. The owner asked for this explicitly so "even the other agent that is not Opus max can still hold the same standard" (nusantara memory `standards-in-repo.md`).
2. **The proposal is reviewed visually first** (dearguest: a 16-artboard claude.ai canvas with stickies "what changes and why, plus the backend work each idea needs"; afmstudio: a long proposal page with findings, compared directions, live mockups, palette, type, motion demos, pattern, structure and a phased plan). Then a plan is written that other sessions execute **without making design decisions**.
3. **Motion has a name, tokens and numbered rules**: "gerak tenang" (nusantara), "Prada Motion" (dearguest), the Kertas motion table (afmstudio). Durations and curves are tokens, never literals. Base styles are the final state. Reduced motion = final state at first paint. Two of three ban count-ups; all three ban motion that moves layout.
4. **Execution is phased, one surface per commit**, foundation tokens first, a docs/standard commit last. Commit subjects are plain-language outcome lists: `feat(editor): one step on screen, names first; honest save status; the preview as a stage`. Every commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Silsilah already writes commits this way.
5. **Fonts and palettes to stay clear of**: Plus Jakarta Sans (used by both nusantara and dearguest), Instrument Serif (dearguest), Newsreader + Hanken Grotesk + IBM Plex Mono (afmstudio); cobalt + mango (nusantara), plum-black + gold leaf on porcelain (dearguest), paper + ink + seal-red/lagoon/olive (afmstudio). Silsilah's current Fraunces + Inter are exactly the two faces the siblings **retired** (afmstudio dropped Fraunces + Geist; dearguest deleted Inter).
6. **Shared taste**: no invented social proof, real product UI as the proof, status never by colour alone, one filled button per screen, skeletons not spinners, no gradients/glow/glass (nusantara and afmstudio; dearguest's gold leaf is the exception), patterns drawn in code as SVG, nothing that looks official or political, Indonesian-first calm specific copy, tabular figures, ≥ 44–48 px targets.

---

## 1. Conventions for a design standard document

### 1.1 Where the standard lives (three layers, always)

| Layer | nusantara-academy | afmstudio | dearguest |
|---|---|---|---|
| The rules | `DESIGN.md` at repo root, numbered §1–§9 | `DESIGN.md` at root (short, binding, with YAML frontmatter of tokens) + `docs/redesign/DESIGN-SPEC.md` (long, page by page) | No app-level DESIGN.md. The brand layer is documented in comments of `frontend/src/brand/brand.css`; packs in `docs/theme-packs.md`; catalogue in `CATALOG-DIRECTION.md`; each pack has its own `frontend/src/themes/packs/<id>/DESIGN.md` (cultural notes) |
| The agent checklist | `CLAUDE.md` rule 9 (line 15) + section "UI, design and motion (every agent)" (lines 210–225) | `CLAUDE.md` section "UI, design and motion (every agent)" (written by phase 01 Task 8, text in `docs/redesign/01-foundations.md` lines 2324–2386) | `CLAUDE.md` "Read first" sections + owner memory |
| The machine checks | `web/src/lib/ui-rules.test.ts` (vitest) + `pnpm check:budget` | `scripts/qa/*` Playwright gate (`QA_PHASE=NN npm run qa` must print `Gate passed.`) | `scripts/check_themes.py` (`make check`, token and motion contract), Playwright visual baselines and `tests/visual/packs/motion.spec.js` |

The memory note that drives this (nusantara, `standards-in-repo.md`, verbatim):

> When a piece of work sets a quality standard (design, motion, UX rules, verification steps), write it into the repo, not just the conversation: the rule itself in DESIGN.md, the agent checklist and definition of done in CLAUDE.md, and machine-checkable parts as tests (e.g. `web/src/lib/ui-rules.test.ts`).
> **Why:** the user (Dec 2026, redesign + motion work) asked that the changes be "written somewhere so even the other agent that is not Opus max can still hold the same standard". They use several agents/models on this repo.
> **How to apply:** finish UI/design work with a docs commit that updates DESIGN.md §5/§6 and CLAUDE.md "UI, design and motion (every agent)", and add or extend guard tests for rules a machine can check.

This is the same request the user makes now for Silsilah ("write it in a plan such as other agents like opus 5.5 medium and not ultracode can yield the same result").

### 1.2 nusantara-academy `DESIGN.md`: the structure to copy

Outline with line numbers (`nusantara-academy/DESIGN.md`):

```
1    # DESIGN.md — Nusantara Academy
3    Concept: **"Kertas ujian yang tenang"** (calm exam paper).      <- named concept, Indonesian, glossed
4    <one paragraph: who the user is, device, mood, what every screen must do>
6    Avoid: <comma list of anti-references>
10   ## 1. Two modes                       <- table: Purpose / Feel / Colour / Motion / Chrome per mode
22   ## 2. Colour: "Samudra"              <- named palette + why (meaning + colour-blind reasoning) + what it replaced
28     ### Tokens                          <- table: Token | Hex | Use (with measured contrast in the Use column)
50     ### No dark mode
53     ### Ujian mode greys
56     ### Colour rules                    <- bolded rule + reason, incl. "the signature"
63   ## 3. Typography                      <- family + why; display rule; numbers; loading; table of sizes
85   ## 4. Space, shape, elevation         <- scale, radii, one shadow, button weight, touch targets
93   ## 4a. Brand: logo, icons, motif      <- logo geometry + generator script; icon registries; patterns drawn in code; Strength / Allowed / Never
114  ## 5. Motion: "gerak tenang"          <- named motion standard
118    ### 5.1 Tokens (`globals.css`, never literal values in components)
136    ### 5.2 Rules for every screen      <- 12 numbered rules
151    ### 5.3 Mango and colour in motion
154    ### 5.4 What may move, by mode       <- table: Mode | May move | Never
163  ## 6. Key screens                     <- one sub-section per screen, with ASCII wireframes, exact copy, states
165    ### 6.1 Ujian (exam) — mobile 390×844, laptop ≥ 1024
203    ### 6.2 Hasil (results) … 6.9 Blog (`/blog`)  (6.4a Navigation, 6.4b Sign-in gates, 6.4c Illustration)
332  ## 7. Components (build these, nothing more in v1)
338  ## 8. Voice & copy (Indonesian)
345  ## 9. Accessibility & performance
```

How it reads, with the patterns worth copying:

- **The concept sentence names a feeling, then the user**: "The user is anxious, tired, on a mid-range Android phone, often at night. Every screen should lower the pulse: quiet surfaces, one clear action, numbers that never jitter. Confidence comes from precision, not from loud colour or celebration." (line 4)
- **An "Avoid:" line right under it** (line 6): "gamified edtech (mascots, confetti, rainbow gradients), anything that imitates BKN's emblem or site, generic purple SaaS gradients, painted scenes, stock photos of people in batik holding laptops."
- **The palette has a name and a reason**, and says what it replaced and why: "It replaced "Nila" (dusky indigo on beige paper, December 2026), which read as dusk on phones." (line 24). Contrast is measured and stated: "All pairs below were measured (WCAG 2.x formula): body text ≥ 7:1, UI text and icons ≥ 4.5:1 on paper and surface." (line 26)
- **A brand "signature" defined by rarity, with area percentages**: "By area a screen is roughly white and grey 80%, ink 10%, cobalt 8%, mango 1%: the rarity is what makes it recognisable. Don't make the mark a different shape per screen, animate it beyond the one-time bar growth, or use it as decoration without a real score or prediction behind it." (line 61)
- **Rules carry their reason in the same sentence**: "**Failing a threshold is not red.** "Belum lolos" uses `--ink-muted` text and a dashed bar to the threshold line. Shame doesn't help people study; red is reserved for system errors." (line 59)
- **Decoration has a strength test**: "**Strength:** fields at 12–35% on tint or cobalt; borders at full tone. If it is the first thing you notice, it is too strong." (line 109), followed by "**Allowed:**" and "**Never:**" lines.
- **Per-screen sections are concrete**: ASCII wireframe (lines 169–184), exact Indonesian copy in quotes ("Menyimpan…", "Tersimpan", "Belum tersimpan, mencoba lagi", "Mulai sekarang · N menit", "Nanti saja", "Tinjau & selesai", "Kamu masih bisa kembali ke soal mana pun sebelum menyelesaikan."), numeric thresholds ("only when the server hasn't acknowledged within 400 ms", "after 10 s unsynced"), widths ("a centred column up to 780 px"), keyboard keys ("1–5 or A–E selects, ←/→ navigates, F flags").
- **"Never on this page:" closes the landing section** (line 300): "testimonials, member counts, star ratings or "dipercaya ribuan peserta" until they exist and can be sourced; BKN colours or emblems; gradient washes, countdowns or fake scarcity."
- **A closed component list**: "## 7. Components (build these, nothing more in v1)" then "Every component: focus ring `2px solid var(--primary)` with 2 px offset, disabled state, loading state where relevant." (lines 332–336)
- **Retired docs are kept but marked**: `PROMPT-BRAND.md` and `PROMPT-DESIGN-KIT.md` start with a blockquote "> **Historical.** Written for the "Nila" look (indigo, kunyit, Public Sans + Newsreader). The product now uses "Samudra" … Update the colours and type here before reusing a prompt." Superseded prompt files with no further use were deleted in the docs commit (`71bc985`: `PROMPT-ASSETS.md`, `PROMPT-LANDING-RUMAH-NILA.md`).
- **One stale line survived** (a warning for Silsilah): §6.9 says the blog body is "Public Sans 18/31 at 68ch" (line 329), while §3 says Plus Jakarta Sans is "the only family" and `web/src/app/layout.tsx:10` loads only Plus Jakarta Sans. afmstudio guards against this with a final "Docs and token hygiene" task (08-qa.md C4). Silsilah's final phase should grep DESIGN.md for retired names.

### 1.3 afmstudio: the newest format (short binding DESIGN.md + long DESIGN-SPEC)

`afmstudio/DESIGN.md` starts with **YAML frontmatter** listing every token (colours, typography with `fontFamily/fontSize/fontWeight/lineHeight/letterSpacing` per role, `rounded`, `spacing`), then:

```
# Design System: AFM Studio
## Overview        <- **Creative North Star: "Kertas, the register"** + paragraph + numbered Principles
## Colors          <- ### Named rules
## Typography      <- ### Hierarchy
## Layout
## Elevation and depth
## Shapes
## Pattern: folio marks
## Components
## Motion          <- token line + table Name | What moves | Where + numbered Rules
## Do's and don'ts <- **Do** list, **Don't** list
## Copy            <- points to VOICE.md
```

It says what it is relative to the spec: "The full specification, page by page, with measurements and mocks, is `docs/redesign/DESIGN-SPEC.md`. This file is the short, binding version."

`afmstudio/docs/redesign/DESIGN-SPEC.md` outline (1,286 lines): 1 Concept (1.1 In one paragraph, 1.2 Principles, 1.3 What changes against today — a table Area | Today | After), 2 Tokens (2.1 Colour, 2.2 Contrast and CIEDE2000 output of a script, 2.3 Alias block for one release, 2.4 Alternate palette "drop-in, not a toggle", 2.5 Type with exact `next/font` calls and scale, 2.6 Spacing, 2.7 Radii, 2.8 Plates, 2.9 Motion tokens), 3 Layout at the four reference widths (390, 768, 1024, 1440: a table), 4 Pattern, 5 Components (each with props), 6 Pages (each "mock `home.html`"), 7 Motion (7.1 Global rules, 7.2 CSS to lift, 7.3 exact swap behaviour, 7.4 view-transition names), 8 IA and routes, 9 Content model, 10 Accessibility rules (binding), 11 NEW strings (EN and ID), 12 Owner inputs and open decisions (defaults), 13 Known risks (Risk | Mitigation), 14 Mock notes and deviations.

Principles are short imperatives with a period, numbered (DESIGN-SPEC §1.2):
"1. **Name first, proof second, both on the first screen.** … 2. **Every number is read from a file.** … 4. **Objects arrive, words stay put.** Only marks and screenshots move. Text, numbers and bars are static. 5. **Ink is the only action colour.** One filled button per screen. Links are underlined. No hue means "click". 6. **The proof is never altered.** … 7. **Privacy before polish.**"

Measurements are stated as facts: "Measured in the mocks (1440 × 900 unless noted): home **3,915 px** desktop (EN), 4,040 px (ID), 6,153 px at 390 px … Primary CTA top: 295 px desktop, 458 px (EN) / 517 px (ID) at 390 × 844."

### 1.4 dearguest: how the brand layer is written down

- `frontend/src/brand/brand.css` opens with the concept in a comment (lines 1–5): "Vowvella brand: marketing site and the couple's app. A gallery: the painted covers sit on a plum-black "malam" stage, reading happens on porcelain, and gold is a thin line, never a fill. Everything is scoped under .dg, so invitation pages (theme packs) never see these tokens, faces or components."
- Token comments state measured contrast: `--dg-muted: #6B5F67; /* 5.2:1 on paper (the old #7A6D75 was 4.2:1) */`, `--dg-line-strong: #978A82; /* field and control borders: 3.3:1, meets non-text contrast */`, `--dg-wa: #177A45; /* white on it is 5.4:1 (the old #1F9D55 was 3.5:1) */` (lines 28–42).
- Motion tokens are named for the brand: "Prada Motion: rhymes with the theme packs (their EASE is --dg-ease). Exits take 0.7x the entrance." (line 55).
- A material has a name and a source: "material: "Malam Prada" (brand art from PROMPT-BRAND-ASSETS.md, built by scripts/build_brand_art.py). The night is cloth with a gold-leaf lattice pressed into it, barely seen; gold words, numbers and buttons are real gold leaf, not flat paint." (lines 263–265).
- `prompts/ANTI-REPAINT.md` (for generated art): every failure is written as **Seen / Cause / Rule**, then a closing **Quick fixes** list of one-line corrections "to paste into the **same chat** (a correction in the same chat keeps the style; a new chat loses it)". Memory adds: repaint prompts must work "in a fresh Gemini chat with nothing attached"; never say "the attached image" or "same as F1"; spell measurements out as fractions.
- `CATALOG-DIRECTION.md` naming rule: "**Theme names describe the look, not the ethnic group:** a signature object plus a material or colour … The cultural origin goes in the description and the reviewer notes, never in the name." Internal ids stay short and technical; customer names are two Indonesian words, "easy to say out loud and to search for".

### 1.5 Tone and phrasing (what the agents will expect)

- Plain English, short declarative sentences, present tense: "Base styles are the final state." "Once." "Only on change." "Jumps are instant; the destination marks itself once."
- A bolded lead phrase, then the rule's body and its reason: "**Words, numbers and the answer surface stay put.** Verdicts, totals, labels and thresholds are final from the first frame; only fills, bars and the prediction dot move."
- Closed lists start with "Never:" and are exhaustive: "**Never:** loops (except a true in-progress line or a skeleton), celebration, confetti, shake, bounce, scroll-linked decoration, parallax, route crossfades, swiping between questions, sideways page slides, flashing, beeping, red for failing, and anything that animates scarcity (a quota draining, a countdown)."
- Every rule set names its own escape hatch: "DESIGN.md wins over taste; if a change needs something it doesn't allow, change DESIGN.md in the same commit and say why." (nusantara CLAUDE.md line 214); "a new kind of motion is added to this section in the same change that introduces it" (DESIGN.md line 116); guard test header: "If one of these fails, fix the code, or change DESIGN.md and this test together, with a reason."
- Binding statements say who they bind: "This is binding for every change to the web app, whoever makes it. The standard is the same whatever model or person does the work." (CLAUDE.md line 212)
- Cross-references use section signs: "DESIGN.md §5.4", "CLAUDE.md, Performance budget", "DESIGN-SPEC §7.1 rule 5", "CONTRACTS §5.1", "DECISIONS §4".
- UI copy is quoted exactly in Indonesian; explanation in English.
- Punctuation: colons and commas rather than em dashes in prose. afmstudio `VOICE.md` line 100: "At most one em-dash (—) per paragraph. Use a full stop or a comma instead." (Counts: nusantara DESIGN.md 2 em dashes in 351 lines, afmstudio DESIGN.md 0 in 291; em dashes appear mainly in headings like "### 6.1 Ujian (exam) — mobile 390×844" and "# Phase 1 — Foundations".) No emoji anywhere.

### 1.6 What is fixed numerically (the standard leaves nothing to taste)

| Kind | Examples from the siblings |
|---|---|
| Colours | every token as hex, with its contrast ratio ("`--ink-muted` `#5B6478` … 5.9:1 on white, 5.5:1 on paper"); scrim `rgb(14 21 37 / 0.4)`; pattern opacity ("drawn at 9% opacity", "fields at 12–35%") |
| Colour by area | "white and grey 80%, ink 10%, cobalt 8%, mango 1%"; "at most one mango element per screen" |
| Type | size/line-height/weight per role (`display` 44/48/800, `h1` 30/36/800, `h2` 22/28/700, `h3` 18/24/600, `question` 18/30/500, `body` 16/26/400, `small` 14/20/500, `score-xl` 48/48/600 tnum); tracking (−3% at 800); measure ("max 68ch"); minimums ("never below 16 on mobile inputs (prevents iOS zoom)"; afmstudio: "Nothing below 14px"); text-size steps ("18 → 20 → 22 px") |
| Space and shape | spacing scale "4, 8, 12, 16, 24, 32, 48, 64"; page padding "Mobile 16, desktop 32"; radii "8 (inputs, options), 12 (cards), 999 (chips). No sharper or rounder variants."; one shadow `0 1px 2px rgb(14 21 37 / 0.05), 0 8px 24px rgb(14 21 37 / 0.07)` |
| Targets | "Touch targets ≥ 48×48 px; answer options are full-width rows ≥ 56 px tall" (nusantara); "≥ 44 × 44" (afmstudio) |
| Motion | durations 120/200/320/200/600 ms; curves as `cubic-bezier(…)`; stagger "40 ms between list items (four at most, then the rest together), 80 ms between subtest bars"; cap "No sequence runs longer than 1.4 s"; "rises 4 px at most"; "Menyimpan… only when the server hasn't answered within 400 ms" |
| Layout | breakpoints (`< 640 px`, `< 768 px`, `≥ 1024`); "a 240 px left sidebar from `lg`"; "From 1024 px, two columns with the result pinned on the left" |
| Budgets | "Exam route initial JS ≤ 150 KB gzipped" measured by script; afmstudio "Preloaded fonts ≤ 165 KiB", "JS ≤ 225 KiB gz, HTML ≤ 60 KiB gz per route", "Lighthouse performance ≥ 90", "Home stays at or below about 5,000 px tall on desktop"; dearguest commit bodies report page heights ("Desktop ~9,200px (~8,300 without testimonials), phones ~10,600px") |
| Verification sizes | screenshots at 390×844 and 1280×800 (nusantara), 390×844 and 1440×900 (afmstudio), 360 and 1440 in Chromium and WebKit (dearguest baselines) |

### 1.7 The CLAUDE.md section, verbatim (nusantara, lines 210–225)

Silsilah's CLAUDE.md should get the same section, adapted. Text as committed in `6e3d24e`:

```markdown
## UI, design and motion (every agent)

This is binding for every change to the web app, whoever makes it. The standard is the same whatever model or person does the work.

- **Read first.** DESIGN.md §1–§5 and the §6 entry for the screen you touch. DESIGN.md wins over taste; if a change needs something it doesn't allow, change DESIGN.md in the same commit and say why.
- **Motion.** Only what DESIGN.md §5.4 allows for that mode, built from the tokens and utilities in `globals.css` or the helpers in `lib/motion.ts`. No animation libraries. No count-ups, loops, replays on return, scroll-linked text effects, sideways page slides or celebrations. Base styles are the final state, so content is complete with motion off, JS off and for crawlers. Reduced motion shows the final state at first paint; never build logic on CSS delays or `animationend`.
- **Ujian.** Motion is CSS only. The exam route never imports `lib/motion.ts`, copy files other than `i18n/id.ts`, or components outside `components/exam` and `components/ui` (guarded by `web/src/lib/ui-rules.test.ts`). Answers and time are untouchable: a UI change may show state, never change how answers are queued, saved or timed.
- **Colour.** One mango mark per screen, on a real score or prediction (or a card tagged Contoh). Falling short is ink and dashed, never red; red is for system errors only. Modes are cobalt; subtest colours belong to their subtest.
- **Layout.** One filled button per screen, with alternatives as text links. Touch targets of at least 48 px. Tabular figures for every number. No layout shift on load or on a state change (selection, save state, messages, skeleton to content).
- **Copy.** Indonesian, specific and calm (DESIGN.md §8), in the i18n file for its area (rule 6). Never invented counts, ratings, testimonials or popularity.
- **Definition of done for a UI change:**
  1. Screenshots before and after, at 390×844 and 1280×800, of every screen touched (Playwright against the dev stack), and actually look at them.
  2. Each new animation captured as a frame sequence and checked against §5.4, then again with `reducedMotion: "reduce"`.
  3. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm check:budget` pass. The Playwright specs for the screens touched pass (`pnpm test:e2e`; sign-in needs the Mailpit container), and accessible names the specs use are kept, or the spec changes in the same commit.
  4. The DESIGN.md §6 entry for the screen still describes it.
- **Dev server quirk.** In the Docker dev stack an edit to `globals.css` alone is not picked up: the stylesheet rebuilds when a TSX file's content changes. If it is still stale, `docker restart nusantara-web-1`. Don't judge a screenshot until the served stylesheet contains your rule.
```

And the matching non-negotiable rule (line 15): "9. **Motion follows DESIGN.md §5, and the exam stays inside its budget.** Every animation confirms, orients or shows a real change, plays once and holds still; exam motion is CSS only. The checklist is in "UI, design and motion" below, and `web/src/lib/ui-rules.test.ts` enforces the parts a machine can check."

The afmstudio variant (01-foundations.md lines 2324–2386) has the same shape with these extra bullets worth copying: **"Tokens only.** Colours, sizes, spacing, radii and durations come from `app/globals.css`. No hex values, no Tailwind default colours, no arbitrary colours (`bg-[#…]`), no old alias names in new code." **"Colour.** … No gradients, shadows, glow, blur or glass." **"Type.** … Nothing below 14px. No uppercase or letter-spaced labels." and a definition-of-done step 4: "A keyboard pass: every control reachable, focus ring visible, Esc closes what it opened."

---

## 2. The motion standard in detail

### 2.1 nusantara-academy: "gerak tenang" (DESIGN.md §5, lines 114–161)

Opening (line 116, verbatim): "Motion answers a question the member already has: *did my answer save, where am I, how much time is left, how close am I*. It confirms an action, orients after a jump, or shows a number that really changed, and then it holds still. A motion that answers none of these doesn't ship, however nice it looks. These rules bind every change to the app, by any person or agent; a new kind of motion is added to this section in the same change that introduces it."

**5.1 Tokens** (`globals.css`, "never literal values in components"):

| Token | Value | Use |
|---|---|---|
| `--dur-press` | 120 ms | Press feedback, selection colour, key fill |
| `--dur-state` | 200 ms | State changes: chips, cells, labels, small entries, a new question or card settling |
| `--dur-move` | 320 ms | Sheets, dialogs and panels arriving |
| `--dur-exit` | 200 ms | Anything leaving (leaving is quicker than arriving) |
| `--dur-reveal` | 600 ms | Bars and fills, once |
| `--ease` (`ease-calm`) | `cubic-bezier(0.2, 0, 0, 1)` | The default for everything |
| `--motion-enter` (`ease-enter`) | `cubic-bezier(0.05, 0.7, 0.1, 1)` | Things arriving |
| `--motion-exit` (`ease-exit`) | `cubic-bezier(0.3, 0, 0.8, 0.15)` | Things leaving |
| `--motion-settle` (`ease-settle`) | `linear(…)`, at most 2.4% overshoot | Sheets and switches only; never on anything that carries a number or the mango mark |

The exact settle curve (`web/src/app/globals.css:44`): `linear(0, 0.08 2.4%, 0.3 6%, 0.6 10.5%, 0.83 15.5%, 0.95 20.5%, 1.012 26%, 1.024 31%, 1.018 37%, 1.006 47%, 1)`. Tailwind aliases in `@theme inline` (lines 79–82): `--ease-calm`, `--ease-enter`, `--ease-exit`, `--ease-settle`.

Stagger and cap (line 132): "40 ms between list items (four at most, then the rest together), 80 ms between subtest bars. No sequence runs longer than 1.4 s."

Utilities (line 134), "each describing only the way in": `.rise-in` (8 px rise and fade; `globals.css:347–355`), `.enter` (mount transition through `@starting-style`, 8 px; lines 368–379), `.slide-fill` ("a fill sliding in inside a rounded, clipped track, so the pill ends keep their radius; never `scaleX`, which squashes them"; lines 381–390), `.tick-land` (scaleY with the settle curve; 392–400), `.arrive` (one soft cobalt ring after a jump, 1200 ms, `box-shadow 0 0 0 4px rgb(36 80 224 / 0.24)` at 18%; 402–417), `.draw` (SVG stroke once, `pathLength="1"`, 360 ms after 80 ms; 419–428), `.press` (`scale(0.97)` on `:active`; 430–436), and the `<dialog>` classes `.sheet` and `.pop` (443–503).

**How dialogs leave as well as arrive** (`globals.css:437–503`, verbatim comments): "<dialog> sheets and pop-up dialogs animate in AND out: while closing, the element keeps display and its top-layer place (transition-behavior: allow-discrete) until the transition ends. Browsers without @starting-style or overlay transitions simply open and close at once." and "Both states pin the same geometry: Safari and Firefox take a closing dialog out of the top layer at once (no `overlay` transition), and without this it would jump to the default dialog position." Key declarations: `.sheet { position: fixed; inset: auto 0 0 0; translate: 0 0; transition: translate var(--dur-move) var(--motion-enter), display var(--dur-move) allow-discrete, overlay var(--dur-move) allow-discrete; }`, `.sheet:not([open]) { translate: 0 100%; pointer-events: none; transition-duration: var(--dur-exit); transition-timing-function: var(--motion-exit); }`, `@starting-style { .sheet[open] { translate: 0 100%; } }`; `.pop` uses `opacity` and `scale: 0.97`; backdrops fade from `rgb(14 21 37 / 0)` to `rgb(14 21 37 / 0.4)`.

**5.2 Rules for every screen** (lines 138–149, verbatim):

1. **Base styles are the final state.** Animations only describe the way in or out, so a screen is complete with motion off, with JavaScript off, and for crawlers. Never hide content until a script runs.
2. **Transform, opacity and colour only.** Never animate width, height, margins, top/left or anything that moves layout. A disclosure's height snaps; its content fades.
3. **Words, numbers and the answer surface stay put.** Verdicts, totals, labels and thresholds are final from the first frame; only fills, bars and the prediction dot move. Numbers arrive whole: **no count-ups**. Option rows keep one box size in every state and change by colour only.
4. **Once.** A reveal plays once per thing per tab, never on return, refetch or correction. Next keeps visited pages mounted and hidden (React Activity), and a CSS animation restarts when its element is shown again, so remove the animation class when the reveal ends.
5. **Only on change.** On a screen people return to, a bar or number moves only if its value changed since this device last showed it, from the old value to the new (`useSeenValue`).
6. **Never:** loops (except a true in-progress line or a skeleton), celebration, confetti, shake, bounce, scroll-linked decoration, parallax, route crossfades, swiping between questions, sideways page slides, flashing, beeping, red for failing, and anything that animates scarcity (a quota draining, a countdown).
7. **Right and wrong get identical timing and weight.**
8. **Jumps are instant; the destination marks itself once:** an ink ring in Ujian (cobalt means *selected* there), the cobalt `.arrive` ring in Belajar.
9. **Status messages overlay; they never push** the question or the content down.
10. **Interruptible and never in the way.** Every transition reverses from where it is, nothing blocks input, and no animation gates an action or a save.
11. **Reduced motion means the final state at first paint.** The global rule zeroes durations and delays, runs loops once and disables smooth scrolling. So never build logic on a CSS `animation-delay` (a delay-based debounce flashes under reduced motion: use a timer in state) or on `animationend` for anything the member needs.
12. **CSS first; JS only for data** (observers, values that changed) and never an animation library. On the exam route, motion is CSS only: its JS budget is nearly spent (CLAUDE.md, Performance budget).

**5.3** (line 152): "The mango mark moves at most once per screen, landing on a real score or prediction (or a card labelled Contoh). Nothing that moves is red. Subtest colours move only as their own bars."

**5.4 What may move, by mode** (lines 156–161): a table of four rows (Ujian, Hasil, Belajar, Landing) with "May move" and "Never" columns. The Ujian row lists every allowed movement with its number: "Option selection (colour only, 120 ms) … A new question settling (opacity, 160 ms or less; the stem rises 4 px at most; options don't move) … The timer chip turning ink at 10 minutes (colour only, 320 ms; digits never animate) … The Daftar and review sheets (320 ms in, 200 ms out)". The Landing row: "The hero replay: once per session, only when the card is in view, the final card for no-JS, crawlers and reduced motion, with *Putar ulang*. One moment per section when it comes into view (…). The phone CTA dock (200 ms in, 160 ms out), the menu sheet, an FAQ answer fading open." Never: "Fades on text or headings tied to scroll, parallax, moving patterns, countdowns, scarcity."

**The global reduced-motion block** (`globals.css:261–274`, verbatim):

```css
/* Reduced motion: every state is shown at once. Durations stay a hair above zero so animationend and
   transitionend still fire for code that waits on them; loops run once and smooth scrolling jumps. */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
    scroll-behavior: auto !important;
  }
}
```

**JS helpers** (`web/src/lib/motion.ts`, 109 lines; header: "Motion helpers for Hasil, Ruang belajar and the landing page (DESIGN.md §5). The exam never imports this module"):
- `cubicBezier(x1,y1,x2,y2)` (Newton then bisection) and `easeCalm = cubicBezier(0.2, 0, 0, 1)`;
- `prefersReducedMotion()`;
- `shouldPlay(key)` / `markPlayed(key)` via `sessionStorage` (never under reduced motion, never twice, never on the server; "call markPlayed(key) once the reveal has finished, not when it starts: React's development double mount would otherwise swallow it");
- `readSeen` / `writeSeen` via `localStorage` and the hook `useSeenValue(key, value)` ("Use it to move a bar or a number only when it actually changed").

`web/src/lib/reveal.ts` is "the one timeline" for the Hasil reveal: `REVEAL = { fill: 600, firstFill: 80, stagger: 80, dash: 200, bandAt: 480, band: 320, dotAt: 840, dot: 200 }`, delays handed to CSS as `--rv-at`; `useRevealOnce(key, durationMs)` ends on a timer, removes the class, and treats a layout-effect re-run more than `RETURN_AFTER_MS = 100` ms after start as a return to a hidden route (Next 16 `cacheComponents` keeps visited routes in `<Activity>`, and CSS animations restart when shown again).

**Fix commits that teach** (both on `redesign-motion`):
- `0138316` "fix(motion): closing dialogs keep their place and never catch a tap": "Sheets and dialogs pin the same fixed geometry open and closing, so Safari and Firefox (no `overlay` transition) don't jump the panel to the default dialog position mid-exit; A closing panel ignores pointer events: the page is usable the moment close() runs; Switch knobs slide on the settle curve over 200 ms".
- `a7d46d5` "fix(motion): button press eases (Tailwind 4 scales with the scale property)": the button's class changed from `transition-[color,background-color,border-color,transform]` to `transition-[color,background-color,border-color,scale]`, because Tailwind 4's `scale-[0.98]` sets the CSS `scale` property, not `transform`. Silsilah has no Tailwind (its `globals.css` is hand-written), but the lesson still applies to the individual-transform properties `scale`, `translate` and `rotate`: transition the property you animate.
- `b790aac` also added `motion-reduce:animate-none` to the button's loading pulse.

### 2.2 The guard tests, exactly how they work (nusantara)

**File**: `nusantara-academy/web/src/lib/ui-rules.test.ts` (84 lines), added in `6e3d24e`. Runner: vitest (`web/vitest.config.ts`: `test: { include: ["src/**/*.test.ts"], environment: "node" }`, alias `@` → `src`), run by `pnpm test` (`"test": "vitest run"`). It is pure static analysis of the source tree: it reads files with `node:fs` and checks them with regexes. Header comment: "Guards for the UI and motion rules (CLAUDE.md "UI, design and motion", DESIGN.md §5) that a machine can check. If one of these fails, fix the code, or change DESIGN.md and this test together, with a reason."

Helpers (lines 9–22):
- `SRC = path.resolve(__dirname, "..")` (the `web/src` folder);
- `files(dir)` walks a folder recursively and returns every `.ts`/`.tsx` file that is not a `.test.ts`;
- `imports(src)` returns every module specifier matched by `/from\s+["']([^"']+)["']/g` (static `import … from` and `export … from`; it does **not** see `import("…")`, `require()` or bare side-effect imports like `import "./x.css"`);
- `ANIMATION_LIBS = /^(framer-motion|motion|gsap|animejs|lottie-web|lottie-react|react-spring|@react-spring\/.*|popmotion)$/`.

Tests:

| # | Test | Mechanism |
|---|---|---|
| 1 | `describe("Ujian stays lean (exam JS budget, DESIGN.md §5.4)")` → `it.each(examFiles)("%s imports only what the exam may load")` | For every file under `components/exam`, `app/ujian`, `lib/exam`, every import must match `^(@\/components\/(exam\|ui)\/\|@\/lib\/(exam\/\|types$\|api$)\|@\/i18n\/id$\|react$\|react-dom$\|next$\|next\/\|idb-keyval$\|zod$\|\.{1,2}\/)`. One test case per file, so a failure names the file and the import (`expect(spec, \`${f} imports ${spec}\`)`) |
| 2 | "shared UI primitives never pull Belajar motion helpers or other copy into the exam" | Every file in `components/ui` must not import `^@\/(lib\/motion\|lib\/reveal\|i18n\/(belajar\|landing\|guides\|blog\|backoffice))$` |
| 3 | "uses no animation library" | Every import in every source file must not match `ANIMATION_LIBS` |
| 4 | "never counts numbers up" | No source file's text matches `/useCountUp\|countUp\(/` |
| 5 | "uses no looping utilities except in-progress indicators" | In every `.tsx`: no `\banimate-(spin\|ping\|bounce)\b`; `animate-pulse` only in an allow-list `Set(["components/ui/Skeleton.tsx", "components/ui/Button.tsx", "components/exam/ExamScreen.tsx"])` |
| 6 | "keeps the motion tokens" | `globals.css` contains `--dur-press:`, `--dur-state:`, `--dur-move:`, `--dur-exit:`, `--dur-reveal:`, `--motion-enter:`, `--motion-exit:`, `--motion-settle:` |
| 7 | "keeps reduced motion meaning final states" | The text of `globals.css` from the first `@media (prefers-reduced-motion: reduce)` to the end contains the five strings `animation-duration: 0.01ms !important`, `animation-delay: 0ms !important`, `animation-iteration-count: 1 !important`, `transition-duration: 0.01ms !important`, `scroll-behavior: auto !important` (a loose check: it slices to end of file, not to the end of the block) |
| 8 | "loops forever only for skeletons" | Every match of `/animation:\s*([\w-]+)[^;]*\binfinite\b/g` in `globals.css` must name a keyframe starting with `skel`, `skeleton` or `pulse` |

Neighbouring tests that are part of the same "standard as tests" habit:
- `web/src/lib/motion.test.ts`: `cubicBezier` endpoints, clamping and monotonicity; `shouldPlay` plays until marked, never under reduced motion, never on the server (with a stubbed `window` having two in-memory storages and a `matchMedia` that answers `reduce`).
- `web/src/lib/reveal.test.ts`: the Hasil timeline: fills at `[80, 160, 240]`, landings at `[680, 760, 840]`, `revealEnd(3, true) === 1040` and "within the 1.4 s sequence limit" (`<= 1400`): the DESIGN.md cap is asserted as a number.
- `web/src/lib/og-cards.test.ts`: "every public page except the landing has its own card" (`PUBLIC_ROUTES.filter(p => p !== "/" && !OG_CARDS[p])` must be empty); cards carry no empty text.
- `web/scripts/check-exam-bundle.mjs` (`pnpm check:budget`): serves the standalone build on port 3997, loads `/ujian/<uuid>`, gzips (level 9) every `<script src="/_next/static/…js">` that isn't `noModule`, fails above `EXAM_JS_BUDGET_KB` (default 150). CLAUDE.md: "it fails above 150 KB after rounding, about 154,100 bytes … Report the before/after bytes for any change that touches them." The `90e2bb0` commit body reports it: "Exam JS: 151,310 bytes gzip (+257 over the foundation's start), CSS only for motion".

What the guard does **not** check (gaps Silsilah can close): hex literals in components, literal durations in CSS, transitions on layout properties, gradients, emoji in copy, keyframes with a `to` that differs from the base style.

### 2.3 dearguest: "Prada Motion" (app) and pack motion (invitations)

**App tokens** (`dearguest/frontend/src/brand/brand.css:55–61`, scoped to `.dg`, verbatim):

```css
/* Prada Motion: rhymes with the theme packs (their EASE is --dg-ease). Exits take 0.7x the entrance. */
--dg-ease: cubic-bezier(.22, 1, .36, 1);       /* entrances and settles */
--dg-ease-move: cubic-bezier(.65, 0, .35, 1);  /* between two on-screen states: thumbs, steps, covers */
--dg-ease-exit: cubic-bezier(.4, 0, 1, 1);     /* leaving */
--dg-stamp: cubic-bezier(.3, 1.4, .5, 1);      /* checks, seals, badges popping */
--dg-ease-sheet: cubic-bezier(.32, .72, 0, 1); /* sheets and drawers */
--dg-t-press: 100ms; --dg-t-fast: 180ms; --dg-t-ui: 280ms; --dg-t-base: 600ms; --dg-t-draw: 900ms; --dg-t-slow: 1200ms;
```

Reduced motion (line 309–311): `.dg *, .dg *::before, .dg *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }`.

Divergences from nusantara (useful to know which way Silsilah should lean):
- **Count-ups allowed once**: `frontend/src/brand/useCountUp.js` "A number that counts up once, the first time it shows (600ms, ease-out); later changes show at once. Reduced motion shows the number straight away." (commit `0513f914`: "The standard counts count up once (useCountUp).")
- **A celebratory moment**: `SealMoment.css` (activation): veil 0.28 s, cover rise 0.6 s at 0.1 s, the seal stamps with `--dg-stamp` at 0.5 s (`scale: 1.3` → `.94` at 75%), one sheen at 1.1 s, text at 1.2 s, petals falling; reduced motion "opens on the end state". Commit `6c7d7c8d`: "going live is a moment, not a toast"; `fa1c6fd8`: "the going-live seal plays once per invitation, on any device" (a server flag, migration 0081).
- **An ambient loop on gold text**: `.dg-foil` sheen `animation: dg-sheen 9s var(--dg-ease) 1.2s infinite` only under `prefers-reduced-motion: no-preference` (lines 302–305). nusantara would forbid this (rule 6).
- **Skeleton shimmer** 1.4 s linear infinite, off under reduced motion (`Skeleton.css`).
- Literal durations still appear in `brand.css` (`transition: transform .2s var(--dg-ease)` on `.dg-btn`, `.35s` on the sticky bar): tokens exist but are not enforced.
- The invitation packs use Framer Motion (`CLAUDE.md` historical spec line 543 "Framer Motion 11 (animations)"); the app brand layer is CSS.

**Pack motion** (`docs/theme-packs.md` §9): every pack picks `theme.json → motion: { "exit": …, "signature": [...] }`; exits `doors | curtain | gate | part | bloom | fade`, signatures `drift | sway | shimmer | breathe`; `make check` (`scripts/check_themes.py`) fails without it and validates the enums; the token contract also requires `dur-fast, dur-base, dur-slow, ease, stagger` in every pack's `tokens.css`. The rule that keeps tests valid: "**Rest = the old page.** Every effect is the identity at rest: scroll-linked values are 0 at the top of the page, reveals end at `transform: none` / `clip-path: none` (Framer `transitionEnd`), loops start invisible or at identity. That is why the visual baselines didn't change when motion was added". Others: "Reveals animate opacity too", "No second reveal layer on items a section already animates", "Cheap properties only (transform, opacity, clip-path …), no scroll listeners outside Framer's, no WebGL: guests open these links in WhatsApp's in-app browser on mid-range phones." Behaviour is tested in `frontend/tests/visual/packs/motion.spec.js` ("Behaviour only, no baselines: every pack's screenshots already prove the resting state is unchanged"), e.g. `'reveals end at the resting style (no clip, no transform)'`, `'the hero curtain rests at the top and moves on scroll'` asserting `getComputedStyle(el).transform === 'none'` at scroll 0.

### 2.4 afmstudio: the Kertas motion table and a measured motion gate

Tokens (DESIGN-SPEC §2.9, lines 441–462): `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`, `--ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1)`, `--ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15)` (the same three curves as nusantara), `--default-transition-duration: 180ms`; `--dur-press 120ms`, `--dur-swap 120ms`, `--dur-hover 180ms`, `--dur-state 220ms`, `--dur-exit 160ms`, `--dur-move 320ms`, `--dur-morph 460ms`, `--dur-register 720ms`, `--dur-develop 900ms`, `--swap-intent 80ms` ("hover-intent debounce (JS constant, documented here)").

`afmstudio/DESIGN.md` "Motion": "Objects arrive, words stay put. Every motion answers one of four questions: where did my click go, what just changed, which item is active, how far am I." Then a **table of named motions** (Name | What moves | Where): `register`, `develop`, `mark`, `swap`, `tick`, `morph`, `pop`, `sheet`, `condense`, `progress`, `rise`, `reflow`, e.g. "swap | the incoming preview layer fades in 120ms after it has decoded | home preview, /work dossier"; "reflow | cards move when a lab filter changes (never while typing) | /lab". Rules: "1. Base styles are the final state; keyframes have only a `from`. 2. The h1, the LCP image and every button are opaque in the first frame. 3. One on-load moment per page at most (`register`), once per tab session. 4. Never: count-ups, animated data, scroll-scrubbed text, parallax, staggered section fade-ups, custom cursors, animated patterns, hover loops, auto-rotating media, image zoom, filters on screenshots, route-wide slides. 5. Reduced motion shows the final state at first paint. 6. Keyboard-initiated actions (⌘K, Esc) are instant."

DESIGN-SPEC §7.1 adds: "CSS + React `<ViewTransition>` only. No animation library, no smooth-scroll library." and measured proof: "The h1, the LCP image and every button are opaque in the first frame (measured `opacity: 1` at 60 ms in `tools/swap-check.cjs`)." The swap behaviour is specified to the millisecond (DECISIONS §2): "swap on focus/hover with a 120ms opacity on the NEW image only after it has loaded (decode()), debounced 80ms; never scale."

The gate measures motion instead of trusting it (`08-qa.md` Task A6, `scripts/qa/motion-check.mjs`): "1. **Motion on.** An init script samples the first animation frame after `DOMContentLoaded`: the effective opacity (own × every ancestor) of the h1 and of the largest image in the viewport (the LCP candidate) must be 1, and no animation may target the h1. After load, the element the browser reports as LCP is checked again … 2. **Reduced motion.** The first frame is already final; after a full scroll nothing on the document timeline is still running (scroll-driven animations are excluded), every visible image in `<main>` is opaque". The reason was measured: `.anim-fade-up` "start[s] the hero `<h1>` at opacity 0, which moved throttled mobile LCP from 1.8 s to 3.6 s" (01-foundations Task 1.1).

### 2.5 The three side by side

| | nusantara "gerak tenang" | dearguest "Prada Motion" | afmstudio Kertas |
|---|---|---|---|
| Default ease | `cubic-bezier(0.2, 0, 0, 1)` | `cubic-bezier(.22, 1, .36, 1)` | `cubic-bezier(0.2, 0, 0, 1)` |
| Enter / exit | `(0.05, 0.7, 0.1, 1)` / `(0.3, 0, 0.8, 0.15)` | (entrance = default) / `(.4, 0, 1, 1)`; exits take 0.7× | same as nusantara |
| Extra curves | settle `linear()` ≤ 2.4% overshoot (sheets, switches only) | move `(.65,0,.35,1)`, stamp `(.3,1.4,.5,1)`, sheet `(.32,.72,0,1)` | none |
| Durations (ms) | 120 press, 200 state, 320 move, 200 exit, 600 reveal | 100 press, 180 fast, 280 ui, 600 base, 900 draw, 1200 slow | 120 press, 120 swap, 180 hover, 220 state, 160 exit, 320 move, 460 morph, 720 register, 900 develop |
| Count-ups | banned (guard test) | once, 600 ms | banned |
| Loops | only skeleton / in-progress (guard test) | skeleton; gold sheen every 9 s | none (no hover loops, no animated pattern) |
| Library | none (guard test) | Framer Motion in packs; CSS in app | CSS + React `<ViewTransition>` only |
| Properties | transform, opacity, colour | transform, opacity, clip-path | transform/translate/scale, opacity |
| Reduced motion | final state at first paint; durations 0.01 ms | same, scoped to `.dg` | final state at first paint |
| Proof | vitest source scan | Playwright behaviour + visual baselines | Playwright first-frame measurement |

### 2.6 What this means for Silsilah's motion standard

Silsilah is calm, factual and multi-generational (grandparents to young adults, phones, WhatsApp links), so it sits with nusantara and afmstudio, not with dearguest's wedding celebration: no count-ups, no loops but skeletons, no library, one moment per page at most, transform/opacity/colour only. The two curves `(0.2, 0, 0, 1)` / `(0.05, 0.7, 0.1, 1)` / `(0.3, 0, 0.8, 0.15)` are already shared by two siblings and are the safe default; give the standard its own Indonesian name (not "gerak tenang", not "Prada"). The tree adds motion kinds the siblings never had and must be specified the same way (named, with ms and allowed properties): centring on a person, expanding/collapsing a family (fold pill), a new person arriving in the tree, line drawing, zoom/pan, the panel/sheet for a person.

Where Silsilah's current CSS stands against these rules (`familylineage/frontend/app/globals.css`, 2,844 lines):
- No duration tokens; only `--ease: cubic-bezier(0.4, 0, 0.2, 1)` and `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (lines 108–109); literal durations everywhere (`0.08s` press at 249, `0.15s` most transitions, `0.5s` `.animate-in` fadeInUp at 555, `0.6s` auth hero at 1756).
- Layout properties animated: `transition: height 0.28s var(--ease-out)` on the bottom sheet (line 1469) and `transition: width 0.4s var(--ease-out)` on `.meter-bar i` (line 2028), both against the shared rule 2.
- Loops: skeleton `shimmer 1.4s infinite linear` (856, 1266) and a spinner `pf-spin` (2746): allowed kinds, but not token-named.
- The tree already reveals generations and draws links only under `prefers-reduced-motion: no-preference` (`genIn 0.42s`, `linkDraw 0.4s`, lines 2588–2600): a good base.
- No animation library in `package.json` (deps: `lucide-react`, `next`, `qrcode`, `react`, `react-dom`): good, keep.

---

## 3. How the redesigns were phased and executed

### 3.1 nusantara-academy (Steps 27–29, 9–11 Dec 2026)

The build is tracked as numbered "Steps" in `CLAUDE.md` → "Status" (lines 260–291), each a one-line summary ticked `- [x]`. The redesign came in three steps; each ends with a `docs:` commit.

**Step 27 "Samudra"** (palette, type, no paintings), on `main`, 9 Dec:

```
1d9a751 12-09 19:56 feat(brand): Samudra palette replaces Nila                 (113 files: every brand SVG remapped, PNGs re-rendered)
9f50ed2 12-09 19:58 feat(type): Plus Jakarta Sans everywhere, Newsreader retired (30 files; lockups rebuilt by web/scripts/brand-lockup.py)
d118e0e 12-09 20:01 feat(ui): batik patterns drawn as SVG (kawung, ceplok, tumpal) (removed public/art/rumah/*.webp, added components/ui/Pattern.tsx)
6481089 12-09 20:01 feat(landing): no paintings; white and cool-grey sections with drawn patterns
69c8399 12-09 20:05 feat(brand): the last Gemini art replaced by drawn patterns  (share cards drawn with lib/og-fonts TTFs)
71bc985 12-09 20:06 docs: Samudra in DESIGN.md and the build status; Gemini prompt files retired
```

**Step 28 "nitik identity"**, on `main`, 10 Dec morning:

```
7e16dc7 12-10 11:19 feat(brand): the nitik mark replaces the kawung petals   (one generator: web/scripts/brand-nitik.py)
f9e78e6 12-10 11:19 feat(ui): square-built patterns: nitik, ceplok, lereng, tumpal, wajik
3081aee 12-10 11:19 docs: the nitik identity in DESIGN.md, the brand README and the build status
```

**Step 29 "redesign and motion (gerak tenang)"**, on branch **`redesign-motion`** (created from `3081aee`; reflog "branch: Created from HEAD"), then fast-forwarded into `main` (no merge commit; `redesign-motion` and `main` both point at `6e3d24e`):

```
b790aac 12-10 19:49 feat(motion): motion tokens, and sheets and dialogs that leave as well as arrive   (globals.css +186, lib/motion.ts, motion.test.ts)
0138316 12-10 19:51 fix(motion): closing dialogs keep their place and never catch a tap
a7d46d5 12-10 21:20 fix(motion): button press eases (Tailwind 4 scales with the scale property)
b1eded9 12-10 21:20 feat(landing): the hero plays the product once, the phone sees the proof first     (31 files, +1958/−401)
5463c12 12-11 00:21 feat(hasil): one results card, a calm reveal once, the next step first             (22 files)
1ce83a3 12-11 00:21 feat(belajar): a calm Beranda, a practice answer you can see, a sliding tab marker  (27 files)
90e2bb0 12-11 00:25 feat(ujian): answers that say they're saved, questions that open at the top        (19 files)
6e3d24e 12-11 00:28 docs: motion standard ("gerak tenang") for every agent, with guard tests            (CLAUDE.md +20, DESIGN.md +75/−15, ui-rules.test.ts +84)
```

Pattern: **foundation first** (tokens + utilities + primitives), **small fixes as their own commits**, then **one commit per surface** (landing, results, study space, exam), **standard + guard tests last**. Each surface commit carries its own pure-logic modules with unit tests (`lib/hero-example.ts` + test, `lib/landing-dock.ts` + test, `lib/nav-active.ts` + test, `lib/sign-in.ts` + test in `b1eded9`; `lib/reveal.ts` + test, `lib/result.ts` tests in `5463c12`; `lib/home/path.ts`, `position.ts`, `practice/summary.ts` + tests in `1ce83a3`), skeleton components shaped like content (`HasilSkeleton.tsx`, `ReviewSkeleton.tsx`, `belajar/skeletons.tsx`, `ExamSkeleton.tsx`), and e2e spec updates in the same commit (`web/e2e/*.spec.ts`).

The Status line written at the end (CLAUDE.md, Step 29) is a dense outcome summary with a measured number and a follow-up: "… Ujian answers that say Tersimpan where the answer is, questions that open at the top, a status dock that never pushes, full-bleed phone paper, laptop actions always in reach, exam JS +257 B; … `lib/ui-rules.test.ts` guards the rules. Follow-up: split app copy out of `i18n/id.ts` (about 4 KB of exam JS)".

Design assets came from **Claude Design** with prompt files (`PROMPT-BRAND.md`, `PROMPT-DESIGN-KIT.md`): each says "**How to use:**" (open a Claude Design project, attach DESIGN.md, screenshots at 1440 and 390, the existing icons as the style master), lists "**Rules that apply to every prompt** (they are repeated inside each one, because Claude Design only sees what you paste)", gives numbered prompts in fenced blocks, says where to drop the exported SVGs (`brand/icons/`, `brand/spots/` …) and what the agent will do next ("I'll: wire them into `Icon.tsx` …; update DESIGN.md"), and ends with a "Checklist before you drop files into `brand/`" of tick boxes. Later the generated art was replaced by geometry drawn by scripts (`web/scripts/brand-nitik.py`, `brand-lockup.py`, `brand-assets.mjs`).

### 3.2 dearguest (one day, 11 Dec 2026, three rounds)

The proposal was a **claude.ai Design canvas** (memory `redesign-canvas-dec-2026.md`): "16 artboards on 6 pages (landing, Coba Gratis, editor + publish, galeri tema, akun & dashboard, sistem & motion). Each page has stickies saying what changes and why, plus the backend work each idea needs." Built in three rounds, each a branch merged into `main` with a merge commit (`Merge branch 'feat/redesign-2027'`, body `Co-Authored-By: Claude Opus 5.5 …`). Memory also records the lesson: "The working kit, audits and screenshots lived in a session scratchpad and are not durable; the canvas itself is the record." Commit `89f8f337` measures against the canvas: "closer to the canvas's length … Desktop ~9,200px (~8,300 without testimonials), phones ~10,600px" and the memory notes the gap: "Landing on phones is still ~10,600px vs the canvas's 7,800."

**Round 1, `feat/redesign-2027`** (merged `a35a74e7` 15:08; 71 files, +1994/−728):

```
e2fc3839 10:56 feat(photobooth): a way to try Photobooth and Kamera Tamu before the wedding day
b8989be6 10:58 feat(brand): tokens v2: contrast-safe muted, WhatsApp and field borders; Prada Motion tokens
baa9345a 11:04 feat(landing): type your names onto a painted cover; a shorter story
26465f57 11:06 feat(start): what the try-first wizard needs from the API          <- backend commit before its UI
c43d6d9c 11:11 feat(start): Coba Gratis as a try-first wizard, the account asked last
7e8deafd 11:17 feat(editor): one step on screen, names first; honest save status; the preview as a stage
6c7d7c8d 11:21 feat(publish): going live is a moment, not a toast; paste the admin's message for the code
3dfcd997 11:23 feat(home): /my as a status home: a timeline, one next step, the five counts
9277b7f5 11:30 feat(tamu): Ringkasan first: the number that matters now, what to do next, the latest answers
4f696065 14:02 feat(tema): search, regions and a shortlist; try a theme on with your own names
9bb3b882 14:05 feat(auth): honest sign-in errors, the number they know, no alert()
e2c92a58 14:48 test(visual): the fonts test opens Tampilan; the theme panel's picture without sticky chrome
```

**Round 2, `feat/redesign-2027-b`** (merged `10cdedb7` 17:46; 61 files, +3471/−510): new brand primitives `CodeBoxes`, `Segmented`, `Skeleton`, `status`, `useCountUp`, `AuthShell` additions.

```
22d0a015 16:32 feat(editor): events, stories and accounts save themselves; deletes can be undone
a97fc314 16:35 feat(publish): Periksa, Bayar, Aktifkan; six code boxes, and the code on /my too
5ccd734d 16:42 feat(tema): a filter panel, compare and send to the partner; saved themes lead the wizard
0e878deb 16:46 feat(tema): the guest's name in the try-on, replay the opening, what's inside and how it moves
ba295fcb 16:51 feat(tamu): four destinations, one bar; headcount per event and the recap on Ringkasan
5a3be875 16:58 feat(kirim): the message once, a number right on the card, the send button in reach
4cf533eb 17:00 feat(auth): a night band on phones, alerts in their tone, empty fields said at the field
c590339c 17:02 feat(home): Sebelum Hari-H, an account menu, and the dates in Data & privasi
7e9c6bfa 17:22 feat(editor): a step sheet on phones, chips and a time-zone segment, the preview as guests see it
f8c1e9bf 17:26 feat(landing): a theme shelf, one three-step story, the price as one ticket
0513f914 17:34 feat(system): one status vocabulary, skeletons instead of 'Memuat…', counts that count up
```

**Round 3, `feat/redesign-2027-c`** (merged `56f2f635` 19:25; 92 files, +628/−199):

```
d4659659 18:01 feat(editor): crop the hero and story photos before they upload
fa1c6fd8 18:03 feat(publish): the going-live seal plays once per invitation, on any device
a027c4cb 18:05 feat(kirim): 'Kirim contoh ke saya dulu' sends the message to the couple's own WhatsApp
33d080fd 18:07 feat(start): a month calendar for the date, and 'Putar pembukaan' with the couple's names
878f58b5 18:09 feat(tema): a shared shortlist link previews the chosen covers
89f8f337 18:12 feat(landing): closer to the canvas's length: tighter bands, one strip of screens, compact moments
bac176e4 19:21 refactor(system): one token system for the app: ui.css and Inter are gone
```

Then follow-ups on their own `fix/…` branches with merge commits: `fix/visual-baselines` (`9ef14ab8 test(visual): rewrite 39 pack baselines that drifted`), `fix/marketing-eyeball` (`93f82529 fix(marketing): Safari's dark cards, the gallery's last row, the moments and the hero's foot`), `fix/header-cloth`, `fix/shelf-full-cover`.

Pattern: tokens first (`b8989be6`), then one commit per surface, a cross-cutting "system" commit late in round 2 (one status vocabulary, skeletons), and the token consolidation last (`bac176e4`: "The legacy ui.css … is deleted; the four stylesheets that still read those tokens … now use the brand's --dg-* tokens, with literal fallbacks so they hold outside .dg too. The global base sets the brand's UI face instead of Inter, whose files are removed. The brand tokens stay scoped to .dg: the invitation packs name their own tokens --dg-* as well, and a global brand value would leak into them (it moved the gallery lightbox)."). Visual baselines are re-recorded in the same branch as the UI change (`frontend/tests/visual/packs/__screenshots__/…png` in the merge stats).

**Editor UX patterns the owner approved in dearguest** (directly relevant to "the editor must be flawless"; exact wording from the commit bodies):
- `7e8deafd`: "One step at a time instead of one 12,700 px scroll … Hidden steps stay mounted, so an unsaved event or account survives a step change; goTo() opens the step that holds a field before focusing it. The step is kept in the address (#sec-acara), the editor opens on the first unfinished one, and each step ends with "<- previous · Lanjut: next ->"." and "The header no longer says "Tersimpan" while an event, story or account waits for its Simpan: "Ada isian belum disimpan"." and "On/off settings are switches".
- `22d0a015`: "The last 'Simpan' buttons go. Each row saves ~1.2s after its last edit once it has what the server needs … and until then says what's missing. New rows are created and keep their place; saves merge into the page's invitation, so other rows' edits stay. A delete leaves the list at once with 'Urungkan' for 6 seconds, then goes to the server (or at once when leaving). The header's 'Belum tersimpan' now covers lists too." (field cards autosave about 0.9 s after the last edit: dearguest `CLAUDE.md:278–279`.)
- `7e9c6bfa`: "Below 1200px one 44px step bar ('Langkah 2/8 · Acara', a gold progress thread) opens a sheet of every step with its state and the readiness count. Event types are chips, the time zone a segmented control with a sliding thumb (a new shared Segmented). … the section being edited flashes a gold outline as the preview reaches it."
- `3dfcd997`: "One status vocabulary … One next step that matches the stage … The greeting says time: "Pernikahan kalian 65 hari lagi · Minggu, 14 Februari 2027"."
- `0513f914`: "brand/status.jsx is the one set of statuses (…), each pill with an icon so colour is never the only cue … The editor, Tamu & RSVP, the send queue and /my load behind skeletons shaped like their content (a 1.4s shimmer, still under reduced motion) instead of a white 'Memuat…'."
- nusantara's equivalent for saving: "'Menyimpan…' only when the server hasn't acknowledged within 400 ms; 'Tersimpan' (only after the server acknowledged) with its check drawn once; 'Belum tersimpan, mencoba lagi' (danger, after 10 s unsynced …)".

### 3.3 afmstudio (12–13 Dec 2026): artifact, then a plan executed by fresh sessions

This is the template for what the Silsilah workflow is producing now.

**The proposal artifact** ("AFM Studio redesign proposal", `https://claude.ai/artifact/8wjpgC38suWmBnovPTZqpX`). From its HTML and CSS, its sections in order:
1. Letterhead: brand mark + "Redesign proposal for <owner>, 12 December 2026".
2. Opening: the h1 is the recommendation in one sentence ("Move the portfolio to paper and ink, and put all ten government systems on the first screen."); a standfirst paragraph naming what is wrong today with evidence ("measurably Otorita IKN's own palette", "on a common laptop or phone its first screen shows neither your buttons nor your proof"), the proposed direction by name ("Kertas"), what stays the same ("The routes stay the same and the fonts weigh half as much"), and the plan's shape ("nine small phases you merge one at a time, starting with a privacy fix that should go out this week"); a full-length screenshot of the proposed home in a scrollable frame.
3. "Needs" (decisions wanted from the owner now, urgent ones marked).
4. Section links (toc).
5. Findings: what holds the current site back, each with a screenshot figure and a bug list.
6. Direction: principles, and the three compared directions with judge score bars.
7. Mockup viewer: segmented buttons to switch pages and desk/phone, plus measured facts.
8. Colour: swatches with name, hex and contrast; the alternate dark set shown.
9. Type: specimen rows (role → live sample).
10. Motion: demo cards with Play buttons (develop, mark, swap, settle), a reduced-motion note, the rules list.
11. Pattern: live tile, strip, cover demo, the optional heritage lattice draft.
12. Prompts in collapsible code blocks with Copy buttons.
13. Structure: routes table "Today / After", content model sheets.
14. Intake checklist.
15. Plan: phase list with file names and a status column.
16. Back cover: a dark band with the closing paragraph and a colophon.

**How the directions were chosen** (`docs/redesign/DECISIONS.md`): three direction specs ("paper", "ink", "deep") each with mocks and screenshots, judged by three lenses: "Scores: engineering ink 48 > paper 46 > deep 42 · art director paper 67 > deep 56 > ink 50 · recruiter deep 62 > paper 59 > ink 58. Paper is first or second under every lens, so it is the base." Then the synthesis grafts the best parts of the others ("## 2. Structure grafted from "deep" (Register) — the recruiter's winner", "## 3. Also grafted") and lists "## 4. Fixes that are binding" and "## 5. Owner decisions (with defaults the plan uses)".

**The plan in the repo**: `afmstudio/docs/redesign/` (untracked at first; README step 0: "The owner commits `docs/redesign/` to `main` first"):

| File | Role |
|---|---|
| `README.md` (183 lines) | "The AFM Studio redesign: plan and how to run it". For: the owner and "the agent or developer who executes a phase. Read this first, then the one phase file you are given." What the redesign is (one paragraph + link to the proposal page); **phase table** (Phase, File, Goal, Depends on, Branch, Size); execution order; global rules; how to verify a phase; owner decisions with defaults; **one paste-ready prompt per phase** |
| `DESIGN-SPEC.md` (1,286) | source of truth for visuals, tokens, components, pages, motion and copy |
| `CONTRACTS.md` (387) | "Cross-phase contracts (frozen)": token names, `components/ui/*` props and export style, data shapes, message keys, selectors the QA kit relies on, and an ownership table ("Each section names the phase that **owns** a file or field: that phase creates it, and no other phase creates it again"), plus "Never created by anyone:" names. "Where a phase file and `CONTRACTS.md` disagree on a name, a prop or a key, `CONTRACTS.md` wins." |
| `DECISIONS.md` (64) | the lead designer's binding synthesis decisions (cited as "DECISIONS §n") |
| `OWNER-INPUTS.md` (217) | "What the redesign needs from you … Every item in Part A has a **default**. If you don't answer, the work goes ahead with the default, and you can change it later." Table # / Decision / Default / Your answer, tick boxes |
| `PROMPT-PATTERN.md` (144) | Gemini prompts for the pattern; "The pattern ships as a small **SVG tile**, not as Gemini's picture … Nusantara Academy went the same way"; ends with a checklist, where to drop files, and "Quick fixes (paste into the same chat)" |
| `00-privacy-and-fixes.md` … `08-qa.md` | one file per phase (948–4,257 lines each; they contain the full code) |

Phase table (README lines 11–23, abridged): 00 privacy and quick fixes (S, half a day, "ships first and alone") → 08 Part A QA kit (S, 2–3 hours) → 01 foundations (M, 1–1.5 days) → 02 content model (L) → 03 chrome (L) → 04 home (M) → 05 work and lab (M–L) → 06 case study (L) → 07 about/contact/CV (M–L) → 08 Part C final pass (S–M), with 08 Part B (the gate, 20–30 min) at the end of every phase from 01. Branches `redesign/00-privacy-and-fixes`, `redesign/08-qa`, `redesign/01-foundations`, …, `redesign/08-qa-final`. "Never start a phase before the previous one is merged: each file assumes the code of all earlier phases is on `main`."

**Global rules** (README lines 47–85), among them:
- "**Read order:** `CLAUDE.md`, `AGENTS.md`, this README, `CONTRACTS.md`, then the phase file."
- "Never commit to `main` and never push to `main`. Each phase is a branch named as in the table plus one PR against `main`. The owner reviews and merges".
- "Do every task in the phase file, in order. Don't make design decisions. If something is ambiguous or a value is missing, stop and write the question in the PR description."
- Stack traps written as rules (e.g. Next 16 static export limits, "Validate with a real `npm run build`, never with `next dev` alone").
- "**Design rules that bind every phase**" (copied from DECISIONS §4), including "No animated data (career bars are static), no count-ups, no filters on screenshots (the proof is never altered), no pattern behind text." and "The old colour token names stay as aliases for one release (added in 01, removed in 08 Part C), so every intermediate commit renders."

**The per-phase prompt** (README "Prompts for executing a phase": "Paste one prompt into a fresh Claude Sonnet session opened in this repo. One phase per session."). Template, verbatim for phase 01:

```text
You are executing docs/redesign/01-foundations.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 1, 2 (all), 3, 4, 5.3, 7.1, 7.2 and 10, and docs/redesign/01-foundations.md fully before editing. Work on branch redesign/01-foundations, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=1 (it must end with "Gate passed."), including the Lighthouse performance gate and its font fallback rule, then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

**Anatomy of a phase file** (`01-foundations.md`):

```
# Phase 1 — Foundations: <what it builds>
**Goal.** <one paragraph>
- **Depends on:** … - **Branch:** … - **Files touched:** rewritten / new / edited (every path) - **Size:** M (1–1.5 days). Five commits.
**What does not change here:** <so the executor doesn't overreach; "Pages will look 'light but old' at the end of this phase … That's expected.">
## Before you start      <- read list (incl. exact docs in node_modules/next/dist/docs/…), branch, baseline commands that must pass, before-screenshots
**Rules that bite in this phase**   <- the traps, each as one bullet
## Task N — <name> (commit k)
### N.1 What   ### N.2 Where   ### N.3 How (full code)   ### N.4 Acceptance (checkable bullets, greps)   ### N.5 Verify (commands)
## Done when             <- tick-box list
## Commits               <- exact subjects in order + which tasks go in which commit + "Run npm run build before each commit" + "End each message with the attribution lines your session requires"
## Hand-off notes        <- what the next phases may rely on, by name
```

Acceptance is written as checks a machine or a grep can confirm, e.g. "No `SOFT` and no `fraunces`/`geist` in `app/globals.css`." with `grep -n 'SOFT\|fraunces\|geist' app/globals.css   # prints nothing`.

**The gate** (`08-qa.md` Part B): `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build`, `QA_PHASE=NN npm run qa` ("must end with "Gate passed.""), Lighthouse on the changed URLs. An enforcement table makes each check WARN before its phase and FAIL from it on. "**Rules for executors** 1. `Gate passed.` is required … 2. Never change a threshold, `ENFORCE_FROM`, `routePhase`, `SAMPLE_CASES` or an exemption to make the gate pass. If you believe a check is wrong, stop, describe the case in the PR description … 3. A `FAIL` on a page your phase did not touch is still yours if your change caused it". Manual checks (5 minutes): keyboard pass, DevTools reduced motion, read the Indonesian page end to end, open/close menus by touch at 390 px, compare fold screenshots with the proposal page ("The HTML mocks DESIGN-SPEC mentions are not in the repo; don't look for them."). PR description: gate summary, Lighthouse lines, fold screenshots (1440 and 390), remaining WARNs, open questions.

**How it actually ran in git**: the plan said one branch and PR per phase, but the work landed on one `redesign` branch (local and `origin/redesign`) and into `main`, in plan order, each phase's commits matching its file's commit list, from `c4a9d91 12-12 21:16 docs(redesign): add the Kertas redesign plan and phase files` to `7fbb1c7 12-13 02:27 fix(build): self-host the fonts so the Pages build stops failing` (about five hours), e.g. phase 01: `5e7c95d feat(design): Kertas tokens, fonts, intro gate and base styles, with the old names aliased`, `7ef7486 feat(ui): base primitives and the folio pattern`, `f60333c feat(brand): the AFM mark redrawn for paper, with an outlined A`, `9d87132 refactor(design): rename one-to-one token classes to Kertas names`, `4342273 docs(design): CLAUDE.md, DESIGN.md and PRODUCT.md describe Kertas`, then `5ecfc82 fix(design): static Newsreader 300/400 after the phase-1 Lighthouse gate`; final pass `7a05215 refactor(theme): move the last aliased token names to Kertas tokens`, `0f60d98 chore(theme): remove the one-release alias block`. The owner's optional heritage pattern arrived the next morning (`2bc76e6 feat(pattern): the walasuji lattice, in its three placements`).

### 3.4 How agents were instructed (summary of the mechanisms)

1. A binding section in `CLAUDE.md` that every session reads ("UI, design and motion (every agent)"), with a definition of done.
2. A numbered non-negotiable rule pointing at DESIGN.md and the guard test (nusantara rule 9).
3. For a multi-session redesign: a README with a read order, the phase table, global rules, and a paste-ready prompt per phase for a fresh session of a named model ("Claude Sonnet" in afmstudio; the user now names "Opus 5.5 medium").
4. "Do not make design decisions; stop and write the question in the PR description."
5. A frozen contracts file that wins over phase files on names, props and keys; an ownership table so two phases never create the same thing.
6. Old names kept as aliases for one release so every intermediate commit renders; removed in the final phase with a grep that must print nothing.
7. A gate that ends with an exact string ("Gate passed."), thresholds the executor may never change.
8. Owner decisions listed with defaults so no phase blocks waiting.
9. For generated art: self-contained prompts, rules repeated inside each prompt, a checklist, quick fixes for the same chat (`ANTI-REPAINT.md`, `PROMPT-*.md`).

### 3.5 Lessons the Silsilah plan should apply

- **The scratchpad is not durable** (dearguest memory; afmstudio's DESIGN-SPEC points at `S/wf2/final/` in a temp scratchpad and the QA file has to say "The HTML mocks DESIGN-SPEC mentions are not in the repo; don't look for them."). Everything an executor needs must be in `docs/redesign/` in the repo; the artifact is the visual record.
- **Measure against the proposal**: page heights, CTA positions, byte budgets, first-frame opacity. dearguest shipped a landing 2,800 px longer on phones than its canvas.
- **Write traps as rules** in the phase file ("Rules that bite in this phase"), e.g. Tailwind 4's `scale` property (nusantara `a7d46d5`), brand tokens leaking into scoped areas (dearguest `bac176e4`: "never make brand tokens global (:root), it leaks into packs"), a stylesheet split into a late chunk winning ties in production only (dearguest `c3fc61f5`).
- **One status vocabulary** and **skeletons shaped like content** came out of both app redesigns; plan them as foundation pieces, not page details.
- **Before/after screenshots at fixed sizes** are part of every PR.

---

## 4. Fonts and palettes of each sibling (so Silsilah stays distinct)

### 4.1 nusantara-academy ("Samudra", since 9 Dec 2026)

- **Font**: Plus Jakarta Sans only (variable, Tokotype, via `next/font/google`, `subsets: ["latin"]`, `display: "swap"`, `variable: "--font-sans"`; `web/src/app/layout.tsx:10`). Display = the same family at 800 with −0.03em tracking. Tabular lining figures for every number; "No monospace font." Share cards use static SemiBold and ExtraBold TTFs in `web/src/lib/og-fonts/`.
- **Retired**: "Nila" palette (indigo `#2E3A87`, ink `#161B2E`, paper `#F6F5F1`, kunyit `#D19A2A`, mengkudu `#A23B2C`, tarum `#1D6B73`, soga `#8A5A14`) and Public Sans + Newsreader.
- **Palette** (`DESIGN.md` §2): paper `#F5F7FB`, surface `#FFFFFF`, line `#E4E8F0`, line-strong `#D5DBE6`, ink `#0E1525`, ink-muted `#5B6478`, primary (cobalt) `#2450E0`, primary-strong `#1D47D1`, primary-tint `#EEF2FF`, accent (mango, fill only) `#FFB224`, TWK rose `#C8324A`, TIU teal `#0B7F72`, TKP violet `#6A48F0` (fill `#7C5CFF`), success `#067647`, warn `#B54708` (fill `#F79009`), danger `#B42318`, motif `#2450E0` at 9%; exam greys `#F2F4F8` / `#FFFFFF` / `#D3D6DD`. Light only (`color-scheme: light`), theme colour `#f5f7fb`.
- **Motif**: nitik and other square-built batik/tenun geometry (nitik, ceplok, lereng, tumpal, wajik), drawn in code; logo = nine squares in a stepped diamond with a mango centre; "no petals or curves".
- **Radii**: 8 / 12 / 999. One shadow.

### 4.2 dearguest / Vowvella ("Malam Prada" brand layer)

- **Fonts** (`frontend/src/brand/brand.css:7–21`, self-hosted woff2): "DG Display" = **Instrument Serif** 400 roman and italic; "DG Sans" = **Plus Jakarta Sans** variable 400–700. **Inter** was removed in `bac176e4`. Theme packs each use "three OFL fonts that no other pack uses"; couples can pick font pairings (`src/fonts/pairings.js`).
- **Palette** (scoped to `.dg`): porcelain `#FBF9F6`, paper `#F2EDE6`, ink `#221A1F`, ink-soft `#4E4349`, muted `#6B5F67`, placeholder `#7A6D75`, line `#E5DED6`, line-strong `#978A82`, malam (plum-black) `#17111A`, malam-2 `#251C28`, malam-line `#3A2E3D`, on-malam `#F3ECE6`, on-malam-soft `#B9ADB4`, prada (gold) `#D2AE62`, prada-hover `#DDBC74`, prada-deep `#8E6A2C`, prada-ink `#7E5A1E`, WhatsApp `#177A45`, good `#3E7A55`, bad `#A8432F`. Material: gold-leaf texture on buttons and italic display words, a prada-lattice cloth under a 93% dark veil, a melati garland divider.
- **Shape**: radii 10 / 16 / 24 / pill; buttons are pills; eyebrows `600 12px/1.2`, `letter-spacing: .18em`, uppercase, in prada-ink; display `400 clamp(44px, 6.6vw, 84px)/0.98` serif.

### 4.3 afmstudio ("Kertas", since 12 Dec 2026)

- **Fonts**: **Newsreader** (display, headings, reading; 300 only at ≥ 48 px), **Hanken Grotesk** 400/500/600 (UI and body), **IBM Plex Mono** 400 (code only), Source Serif 4 as a lazy glyph fallback; self-hosted after the build broke (`7fbb1c7`). **Retired**: Fraunces + Geist + Geist Mono ("315–322 KiB preload").
- **Palette**: paper `#F3F3F0`, sheet `#FFFFFF`, sunk `#E7E8E4`, band `#16191C`, line `#D5D7D2`, line-strong `#AEB2AC`, control `#7E847D`, ink `#111416` (the only action colour), prose `#2A2F33`, muted `#4D5458`, subtle `#5E666A`, markers gov `#8E2A3B`, lab `#0B6A61`, live `#4F6410`. Dark "Tinta" exists as a drop-in token block, "not a theme toggle". Its Don'ts include "Don't drift toward OIKN's "Nusantara" government palette (khatulistiwa blue, terakota gold, pertiwi cream)".
- **Shape**: square plates, 2 px controls, 4 px dialogs; no shadows.

### 4.4 Silsilah today, for overlap

- **Fonts** (`familylineage/frontend/app/layout.tsx:3–20`): **Fraunces** (`axes: ["SOFT"]`, roman and italic, `--font-display`) + **Inter** (`--font-body`). Both are faces the siblings retired (afmstudio dropped Fraunces in its Kertas redesign; dearguest deleted Inter in `bac176e4`). Both are also the most common "AI default" pairings.
- **Palette** (`frontend/app/globals.css:10–78`): forest `#0a2a1e` `#0f3d2b` `#16563d` `#1d7150` `#2c9068` `#58ad86`, tint `#e4efe8`; gold `#8a6420` `#c19a45` `#d8b566` `#f5ecd6`; cream `#faf9f5`, parchment `#f2f0ea`, sand `#ebe7dd`; ink `#1b1f1a`; bg `#f6f5f0`; person colours male `#3f7d68`, female `#b0664c`, neutral `#7d786c`; links parent `#c4bca9`, couple `#c19a45`, highlight `#1d7150`; gradients `--grad-hero` (radial forest), `--grad-gold`, `--grad-forest`; three shadows; radii 6/8/12/16/22/999. A dark theme with a toggle (`globals.css:112–116`, `:root[data-theme="dark"]`, `components/ThemeToggle.tsx`).
- **Type sizes** include 11 px and 12 px (`--t-2xs: 0.6875rem`, `--t-xs: 0.75rem`, lines 89–90), below afmstudio's 14 px floor.
- **Icons**: `lucide-react` in 59 files (the siblings draw their own: nusantara ~100 icons on a 24 px grid, 1.75 stroke, round caps, `currentColor`; dearguest `brand/icons.jsx`).

### 4.5 What is taken, and the overlap risks

| Taken by a sibling | Avoid in Silsilah |
|---|---|
| Plus Jakarta Sans (nusantara and dearguest) | as UI or display |
| Instrument Serif (dearguest display) | as display |
| Newsreader, Hanken Grotesk, IBM Plex Mono (afmstudio) | as display/UI |
| Public Sans + Newsreader (nusantara's retired Nila) | as a pair |
| Cobalt `#2450E0` + mango `#FFB224` | blue/orange as identity |
| Plum-black `#17111A` + gold leaf `#D2AE62` on porcelain `#FBF9F6` | a dark band with gold leaf, gold-italic display words |
| Paper `#F3F3F0` + ink-only actions + 8 px seal-red/lagoon/olive marks | the ink-only monochrome dossier look |
| Names: "Kertas", "Tinta", "Samudra", "Nila", "Prada", "Malam", "gerak tenang", "nitik", "ceplok", "lereng", "tumpal", "wajik", "kawung", "walasuji", "folio marks"; dearguest pack names (Taman Sage, Pakis Hutan, Melati Putih, Sirih, …) | as the Silsilah concept, palette, motion or motif names |

Overlap risks in today's Silsilah:
1. **Cream + gold + serif ≈ Vowvella**: Silsilah's parchment `#f2f0ea` / cream `#faf9f5`, gold `#c19a45`, gold gradient button (`button.gold, .btn.gold { background: var(--grad-gold); color: #2e2304; }`, `globals.css:273–278`) and Fraunces italic sit close to dearguest's porcelain `#FBF9F6`, prada `#D2AE62`, gold-leaf buttons and Instrument Serif italic. The two apps share a VPS and the same owner; a family member who also got a Vowvella invitation would see a sibling brand.
2. **Greens near sibling markers**: dearguest good `#3E7A55` and WhatsApp `#177A45`, afmstudio lab `#0B6A61`, nusantara success `#067647` / TIU teal `#0B7F72`. Silsilah's forest `#16563d` as a primary is distinct; keep it as the identity (the user likes the green) and keep success/WhatsApp greens clearly different from the brand green.
3. **Gradients**: `--grad-hero`, `--grad-gold`, `--grad-forest` conflict with "No gradients, shadows, glow, blur or glass" (afmstudio) and "gradient washes" (nusantara Never list).

For the designers (suggestions only; the choice is theirs): faces distinct from all of the above that suit long Indonesian names, dates and older readers include, as UI sans, Atkinson Hyperlegible Next (designed for low vision), Figtree or Be Vietnam Pro; as a display/name serif, Literata, Alegreya or Gelasio. Check each for latin-ext, tabular figures and file weight against the Lighthouse budget.

Cultural and political caution for the motif and mark (consistent with nusantara's "Nothing that looks official" and dearguest's "no religious symbols, no script of any kind, no flags or pennants"): **avoid the banyan (beringin) as the mark or motif**. It is the emblem of the third sila on the Garuda Pancasila shield and the logo of the Golkar party, so a family-tree banyan reads as state or party symbolism. Also avoid motifs tied to one ethnic group unless the owner confirms the connection (afmstudio held the walasuji lattice until the owner confirmed Bugis-Makassar heritage).

---

## 5. Shared taste rules (with where each comes from)

| # | Rule | Sources |
|---|---|---|
| 1 | **No invented social proof.** No testimonials, member counts, ratings or popularity until real and sourced; demo people never in testimonials. | nusantara DESIGN.md:300, CLAUDE.md:219, commit `b1eded9` ("Pilihan kami" replaces the unsourced "Paling populer"); afmstudio README "No invented numbers, testimonials or logos"; dearguest CLAUDE.md "Demo-only people: never in testimonials"; Silsilah CLAUDE.md "Testimonials render only from real quotes" |
| 2 | **Real product UI is the proof**, not illustration: the hero shows the product (tagged "Contoh" when it is an example). | nusantara §6.6 "the hero's only image is the product's own results card … Every screen and number on the page is real UI"; dearguest memory "Product shots on the live landing must stay real captures"; afmstudio "The proof is never altered" |
| 3 | **Status is never colour alone**: an icon or glyph plus a word; one status vocabulary. | nusantara §2 "Never colour alone"; dearguest `status.jsx` "each pill with an icon so colour is never the only cue"; afmstudio §10 "Status is never colour alone (glyph + word)", `statusOf()` |
| 4 | **A bad outcome is not red**; red is for system errors. | nusantara "Failing a threshold is not red"; afmstudio "errors never use colour" (risk table) |
| 5 | **One filled button per screen**; alternatives are text links. | nusantara CLAUDE.md:218; afmstudio principle 5 |
| 6 | **Touch targets ≥ 48 px** (nusantara) / **≥ 44 × 44** (afmstudio, dearguest step bar 44 px). | |
| 7 | **Tabular figures for numbers**; numbers never jitter. | nusantara §3; dearguest `.dg-num`; afmstudio `font-variant-numeric: lining-nums tabular-nums` |
| 8 | **No layout shift; skeletons shaped like content**, not spinners or "Memuat…". | nusantara §9 "Skeletons, not spinners"; dearguest `0513f914` |
| 9 | **Motion is CSS-first, no animation library, base styles are the final state, reduced motion = final state at first paint, transform/opacity/colour only.** | all three (dearguest's packs use Framer as the exception) |
| 10 | **No count-ups, no loops but skeletons, no parallax or scroll-scrubbed text, no celebration.** | nusantara rule 6, afmstudio rule 4; dearguest diverges (count-up once, seal moment, sheen loop) |
| 11 | **No gradients, glow, glass, 3D, sparkles or confetti; borders before shadows.** | afmstudio Don't list; nusantara PROMPT files "no gradients, glow, 3D, sparkles or confetti" and §4 "borders first, one soft shadow for floating elements only"; dearguest is the exception (gold leaf, cloth) |
| 12 | **Patterns are drawn in code as small SVG tiles**, never behind text, at a strength you don't notice first; generated pictures are replaced. | nusantara §4a; afmstudio PROMPT-PATTERN.md; dearguest brand art built by scripts |
| 13 | **Nothing official, political or religious**: no government emblems, flags, party symbols; respect cultural sources; names describe the look, not the ethnic group. | nusantara rule 7 and prompts; dearguest ANTI-REPAINT §9, CATALOG-DIRECTION naming; afmstudio walasuji default OFF |
| 14 | **Drawn icons, not emoji.** nusantara allows a little emoji in friendly copy ("no excessive emoji. Zero emoji in Ujian mode", DESIGN.md:340) and draws icons where emoji would go ("a drawn clock icon (no emoji)", :186); no sibling uses emoji in chrome. Recommend none in Silsilah's UI. Icons are drawn, one stroke, `currentColor`, always beside a label. | nusantara §4a, §6.1, §8 |
| 15 | **Indonesian-first copy, specific and calm**; errors say what happened and what we are doing; no slang. | nusantara §8 ("Kamu", "Specific over vague: "TKP kurang 9 poin" beats "Ayo semangat lagi!""); afmstudio VOICE.md; dearguest commit wording ("honest sign-in errors", "empty fields said at the field") |
| 16 | **Never a link that only leads to a login wall**; gates render in place and say so before the click. | nusantara §6.4a, §6.4b |
| 17 | **Light first.** nusantara is light only; afmstudio ships dark only as a drop-in token block, "not a theme toggle". | (Silsilah has a toggle: an owner decision) |
| 18 | **Contrast is measured and written next to each token** (WCAG 2.x; afmstudio also CIEDE2000 by script). | all three |
| 19 | **Headings `text-wrap: balance`**; body ≥ 16 px on inputs; nothing below 14 px. | nusantara §3; dearguest `.dg h1, .dg h2, .dg h3 { text-wrap: balance; }`; afmstudio |
| 20 | **Phones first**, tested at 390 × 844 (and 360 in dearguest), in Chromium and Safari/WebKit; WhatsApp's in-app browser on mid-range phones is the real device. | nusantara §9 "Test on a real mid-range Android (Chrome) and in Safari iOS before each release"; dearguest §9 "guests open these links in WhatsApp's in-app browser on mid-range phones" |

Divergences to decide for Silsilah, with the precedent's lean: count-ups (two of three ban → ban); uppercase letter-spaced eyebrows (dearguest uses them, afmstudio bans them, nusantara uses one in the backoffice); a celebratory moment (dearguest's seal; nusantara/afmstudio ban celebration; Silsilah could have at most one quiet, once-only moment, e.g. when a tree first reaches a milestone, only if the owner wants it).

---

## 6. Recommended skeleton for Silsilah's DESIGN.md and its phased plan

### 6.1 Where things go

| What | Path (in `familylineage`) |
|---|---|
| The binding standard | `DESIGN.md` at repo root (new; Silsilah has none) |
| Agent checklist | `CLAUDE.md`: a new non-negotiable-style line near the top and a section "UI, design and motion (every agent)" |
| Machine checks | `frontend/lib/ui-rules.test.mjs` (guard) and `frontend/lib/tree-layout.test.mjs` (family-structure invariants), run with Node's built-in runner (`node --test`), so no new dependency is needed; add `"test": "node --test lib/"` to `frontend/package.json` and a `npm test` step to the frontend job in `.github/workflows/ci.yml` (today it runs only `npm ci` and `npx tsc --noEmit`). If the plan prefers vitest (nusantara's choice), say so in CONTRACTS and add it as a devDependency in the QA phase. Note: Node 22 in CI does not strip TypeScript types without a flag, so either write the tests as `.mjs` against built JS, or import `lib/tree-layout.ts` through `--experimental-strip-types` (check the Node version), or add vitest |
| The plan | `docs/redesign/` at repo root: `README.md`, `DESIGN-SPEC.md`, `CONTRACTS.md`, `DECISIONS.md`, `OWNER-INPUTS.md`, `PROMPT-*.md` (only if art is generated), `00-…md` … `NN-qa.md` |
| The visual record | the claude.ai proposal artifact, linked from `docs/redesign/README.md` line 1 paragraph |

### 6.2 DESIGN.md skeleton for Silsilah (nusantara's numbered structure, afmstudio's frontmatter)

```markdown
---
name: Jejak Silsilah
description: <one line>
colors: { <every token: hex> }
typography: { <role>: { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing } }
rounded: { … }
spacing: { … }
---

# DESIGN.md — Silsilah (Jejak Silsilah)

Concept: **"<Indonesian name>"** (<English gloss>).
<One paragraph: whole families, from grandparents to young adults, mostly on phones, often arriving from a
WhatsApp link; what every screen must feel like and do. Confidence from accuracy and care, not decoration.>

Avoid: <anti-references: genealogy-site clutter, stock photos of smiling families, sepia "old paper" kitsch,
gradient washes, the banyan (beringin) or any state, party or religious emblem, gamified streaks, invented
social proof, …>

## 1. Surfaces (modes)
Table: Pohon (the tree workspace and editor) | Profil (person panel) | Bagikan (public share page, the
showcase) | Gabung (join flow) | Halaman depan & Blog | Bayar | Staf. Rows: Purpose, Feel, Colour, Motion,
Chrome.

## 2. Colour: "<palette name>"
Why this green, what it replaces and why (today's forest + gold + gradients).
### 2.1 Tokens            (table: Token | Hex | Use with measured contrast; light; on-dark set if kept)
### 2.2 Dark mode         (the owner's decision: light only, a drop-in block, or the current toggle)
### 2.3 Tree colours      (node fill/border per state: living, deceased (wafat), archived, pending proposal,
                           claimed "Ini saya", focus/centred, selected; lines: parent-child, couple,
                           adopted (dashed), ended marriage, missing parent "belum diisi" (dashed box);
                           gender cue, if any, never colour alone)
### 2.4 Colour rules      (never colour alone; how deceased reads respectfully, not grey-for-bad; the accent's
                           rarity and its one signature use; nothing that moves is red; % by area)

## 3. Typography
Families and why (distinct from the siblings, §4 of the playbook); loading (next/font or self-hosted, subsets
incl. latin-ext, preload budget); table Token | Size / line height | Weight | Face | Use, including the name on
a tree node, the years line ("1932–2009", tabular), relationship labels; minimums (16 px body and inputs,
14 px floor); long names, gelar (H., Hj., Dr., S.Pd.), nicknames, Alm./Almh.: wrapping and truncation rules.

## 4. Space, shape, elevation
Spacing scale (px), page padding mobile/desktop, radii (no other variants), borders first, at most one
shadow (value), touch targets ≥ 48 px, button weight.

## 4a. Brand: logo, icons, motif
Mark geometry and its generator script; icon rules (grid, stroke, caps, currentColor, always with a label;
lucide or own set: the owner's decision); motif drawn in code: Strength / Allowed / Never; share cards (OG).

## 5. Motion: "<motion name>"
### 5.1 Tokens (`globals.css`, never literal values in components)   (table: --dur-*, ease curves)
### 5.2 Rules for every screen        (≈12 numbered rules, nusantara's as the base)
### 5.3 Colour in motion
### 5.4 What may move, by surface     (table: Surface | May move (with ms) | Never)
### 5.5 Tree motion                   (centring on a person, expand/collapse a family, a new person arriving,
                                       lines drawing, zoom and pan, switching Keluarga/Keturunan/Leluhur:
                                       property, duration, curve, interruptibility, reduced-motion end state)

## 6. The family tree
### 6.1 Structures it draws          (table: Structure | How it is drawn | Fixture name in the test.
    At least: one couple and children; one person with 2+ marriages (one bar per couple); remarriage after
    a death or divorce (ended); adopted child (dashed drop); step-children; half siblings; unknown parent /
    one known parent; missing parents in Leluhur ("belum diisi" boxes); twins/same birth order; a large
    sibship (12+); deep chain (8–10 generations); wide tree (500+ people) with folding; a forest (several
    roots); cousin marriage / pedigree collapse (one person reached twice); a married-in spouse with their own
    parents shown; a person with no relationships; archived person; pending proposal; claimed person)
### 6.2 Layout constants              (34 px between siblings, 64 px between families, lanes so no two bars in
                                       a gap touch, couple centred over children (tidyLayout), pedigree father
                                       left / mother right: from CLAUDE.md "Frontend notes")
### 6.3 Node anatomy                  (size, photo/initials, name lines, years, badges; states)
### 6.4 Lines                         (stem, bar, drop; widths; colours; dashed meanings)
### 6.5 Folding                       ("N anak" pill rules; what never folds; the viewer's own folds per tree)
### 6.6 Views                         (Keluarga, Keturunan, Leluhur: when each is chosen)
### 6.7 Interaction                   (pan, pinch-zoom, tap, long-press, keyboard, focus ring, centring)
### 6.8 Performance                   (500+ people: frame budget, lazy-loading families, no layout thrash)

## 7. Key screens          (one sub-section each, with an ASCII wireframe for phones 390×844 and laptop ≥ 1024,
                           exact Indonesian copy in quotes, states: empty, loading skeleton, error, offline,
                           viewer vs editor vs owner)
### 7.1 Pohon: the workspace and editor (top bar, view switch, search/⌘K, person panel or sheet, add/edit
          flows incl. "Tambah anak/saudara" several names at once, save status, undo, proposals pending)
### 7.2 Profil (person detail: siblings/grandparents/cousins from the derived endpoints)
### 7.3 Usulan (proposals: author view, owner review, revert)
### 7.4 Bagikan (public share page: the showcase; viewer-level redaction)
### 7.5 Gabung (join by code/link, "Yang mana Anda?")
### 7.6 Pohon saya (trees dashboard), onboarding
### 7.7 Halaman depan (/ and /en), SEO and link previews
### 7.8 Harga, checkout, bayar, patungan, cetak
### 7.9 Blog
### 7.10 Staf (backoffice)
### 7.11 Masuk / daftar, errors, 404, empty states, print and GEDCOM export

## 8. Components (build these, nothing more)   + "Every component: focus ring …, disabled, loading"
## 9. Voice & copy (Indonesian first; English at /en; how to speak about the dead, adoption, divorce)
## 10. Accessibility & performance (WCAG 2.2 AA; 200% font scaling; grandparents: sizes, contrast, no
       gesture-only actions; budgets: JS per route, fonts, LCP; test on a mid-range Android in WhatsApp's
       in-app browser and on iOS Safari)
```

### 6.3 CLAUDE.md additions (template)

Copy §1.7's nusantara section, with these Silsilah-specific bullets: **Read first** (DESIGN.md §1–§5 and the §6/§7 entry you touch); **Tokens only** (no hex outside `globals.css` and the OG image files, no literal durations); **Motion** (only DESIGN.md §5.4/§5.5; no library; no count-ups; base styles final; reduced motion final at first paint); **Tree** (changes to `lib/tree-layout.ts` keep every fixture in `lib/tree-layout.test.mjs` passing; a new structure gets a fixture and a §6.1 row in the same commit); **Colour** (never colour alone; the accent rule); **Layout** (one filled button per screen, 48 px targets, tabular years and dates, no layout shift); **Copy** (Indonesian-first via `lib/landing-copy.ts` / the i18n files; never invented testimonials or counts); **Definition of done** (screenshots before/after at 390×844 and 1280×800 of every screen touched from the built app; each new animation checked as a frame sequence and with `reducedMotion: "reduce"`; `npx tsc --noEmit`, `npm run build` and `npm test` pass; keyboard pass; DESIGN.md still describes it). Keep the existing Silsilah rules (proposals, privacy, billing, landing as a server component, noindex routes) untouched.

### 6.4 Guard tests to write (machine-checkable rules)

`frontend/lib/ui-rules.test.mjs`, modelled on nusantara's, plus the gaps:

| Check | How |
|---|---|
| no animation library | every import specifier in `app/`, `components/`, `lib/` must not match `^(framer-motion\|motion\|motion\/react\|gsap\|animejs\|lottie-web\|lottie-react\|react-spring\|@react-spring\/.*\|popmotion\|@formkit\/auto-animate)$` (also scan `import(` and `require(`, which nusantara's regex misses) |
| no count-ups | no file matches `/useCountUp\|countUp\(\|CountUp\b/` |
| motion tokens exist | `globals.css` contains each `--dur-…:` and ease token named in DESIGN.md §5.1 |
| reduced motion = final state | the `@media (prefers-reduced-motion: reduce)` block contains the five declarations (slice to the block's closing brace, not to end of file) |
| loops only for skeletons/progress | every `animation: <name> … infinite` names a keyframe in an allow-list (`skel*`, `shimmer`, `spin` for a true in-progress indicator) |
| no literal durations | in `globals.css` outside `:root`, every `transition`/`animation` duration is `var(--dur-…)` (regex for `\b\d*\.?\d+m?s\b` in those declarations) |
| no layout-property transitions | no `transition:` naming `width\|height\|top\|left\|right\|bottom\|margin\|padding` (today: `globals.css:1469`, `:2028`) |
| no gradients | no `linear-gradient\|radial-gradient\|conic-gradient` outside an allow-list (skeleton shimmer; OG image files) |
| no hex in components | no `#[0-9a-fA-F]{3,8}\b` in `.tsx` outside an allow-list (`app/opengraph-image.tsx`, `app/twitter-image.tsx`, `lib/og-image.tsx`, which need literal colours) |
| no emoji in UI strings | no `\p{Extended_Pictographic}` in `lib/landing-copy.ts`, `lib/i18n*.ts(x)`, `components/**/*.tsx` |
| tokens in sync | the DESIGN.md frontmatter hexes equal the `globals.css` hexes (nusantara's and afmstudio's docs drifted when this wasn't checked) |

`frontend/lib/tree-layout.test.mjs`: one fixture per §6.1 structure, each run through `computeTreeLayout` / `computePedigreeLayout`, asserting invariants: no two nodes overlap; sibling gap = 34 px and family gap ≥ 64 px; no two bars in the same gap touch (lanes); each couple centred over its children in forest layout; every `parent_child` edge drawn exactly once and adopted ones dashed; a person reached twice (pedigree collapse) is handled as DESIGN.md says; birth order respected; deterministic output for the same input; folding never folds the top two generations or the centred person's line; 500-person fixture completes under a time budget.

### 6.5 PLAN skeleton (`docs/redesign/README.md` and phase files)

README sections (afmstudio's, in order): "The Silsilah redesign: plan and how to run it" → For: the owner and the executing agent → What this redesign is (one paragraph + link to the proposal artifact) → **The phases** (table: Phase | File | Goal | Depends on | Branch | Size) → Execution order → Global rules (read order: `CLAUDE.md`, `frontend/AGENTS.md`, this README, `CONTRACTS.md`, the phase file; Next 16 docs in `frontend/node_modules/next/dist/docs/` for any Next API; never commit or push to `main`; one branch per phase; do every task in order; don't make design decisions, stop and write the question in the PR description; the existing CLAUDE.md product rules still bind (proposals through `apply_ops`, privacy redaction in serializers, billing limits, no edits to `docker-compose.prod.yml`/Dockerfiles/`scripts/` without reading `deploy/SHARED-VPS.md`, noindex routes in `next.config.js`); old token names aliased for one release) → How to verify a phase (gate commands + manual checks + PR contents) → Owner decisions and the defaults the plan uses → **Prompts for executing a phase**, one per phase.

A phase list that follows the conventions (the designers and plan writers decide the final cut):

| Phase | Goal | Notes |
|---|---|---|
| 00 | Fixes that should ship first and alone (anything the audits find in privacy, broken flows or data safety) | small, own branch, no design changes |
| QA-A | the QA kit: `npm test` with the guard and tree-invariant tests, Playwright (devDependency) screenshots at 390×844 and 1280×800 (or 1440×900), a motion first-frame check, budgets; CI step | gate for every later phase; record the baseline on `main` |
| 01 | Foundations: colour, type, space, radius, motion tokens; fonts; motion utilities (`.sheet`/`.pop` with `allow-discrete`, `.enter`, `.rise-in`, `.draw`, `.press`); base primitives; icons; old names aliased; `DESIGN.md` written, `CLAUDE.md` section added | pages look "new tokens, old layouts" at the end; that is expected |
| 02 | The tree renderer: every §6.1 structure, node anatomy, lines, folding, views, interaction, tree motion, performance | tree-invariant tests are the gate |
| 03 | The workspace and editor: chrome, person panel/sheet, add/edit flows, honest save status, undo, proposals states, mobile step/sheet patterns | the "flawless editor" phase; dearguest's editor patterns (§3.2) are precedent |
| 04 | Landing (ID and EN), SEO, share cards | server component, copy in `lib/landing-copy.ts` |
| 05 | Share page (the showcase) and the join flow | Viewer-level redaction unchanged |
| 06 | Dashboard, auth, onboarding, pricing/checkout/pay/patungan/print | |
| 07 | Blog, Staf backoffice, errors/404/empty states, print/GEDCOM | |
| QA-C | Final pass: full gate on every page, aliases removed, a grep for retired names in code and docs, Safari/WebKit and print checks | |

Phase file template: the afmstudio anatomy in §3.3 (Goal; Depends on; Branch `redesign/NN-<name>`; Files touched; Size; What does not change here; Before you start; Rules that bite in this phase; Tasks with What/Where/How/Acceptance/Verify; Done when; Commits; Hand-off notes).

Per-phase prompt template, adapted to the model the owner named:

```text
You are executing docs/redesign/NN-<name>.md in this repo (Claude Code, Opus 5.5, medium effort; one phase per
session). Read CLAUDE.md, frontend/AGENTS.md, DESIGN.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md
(it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections <list>,
and docs/redesign/NN-<name>.md fully before editing. Work on branch redesign/NN-<name>, created from an
up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and
write the question in the PR description. Finish with the "Done when" checklist and the gate in
docs/redesign/QA.md Part B (it must end with "Gate passed."), attach before/after screenshots at 390×844 and
1280×800, then open a PR against main with the commit list from the file; never push to main.
```

Branch and commit conventions: per-phase branches `redesign/NN-<name>` (afmstudio), or rounds `feat/redesign-<name>`, `-b`, `-c` merged with merge commits (dearguest); either way one commit per task group or surface, foundation first, docs/standard last. Subjects follow the house style Silsilah already uses (`feat(tree): several names at once with gender and wafat`): `type(scope): <plain-language outcomes, commas and semicolons, no trailing period>`; bodies are bullets with specifics and measured numbers (bytes, px, ms); every commit and merge ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

Owner decisions to list with defaults (OWNER-INPUTS format; designers confirm the defaults): dark mode (keep the toggle / drop-in block only / light only); icons (keep lucide with one stroke rule / draw an own set); fonts (the chosen pair); the accent colour (keep gold or replace); the motif (none / a drawn pattern; no banyan); whether a once-only "moment" exists anywhere; testimonials (only real ones, as today).
