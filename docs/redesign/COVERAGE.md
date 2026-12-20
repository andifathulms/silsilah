# Coverage: where every design rule is built

Maps every section of `DECISIONS.md` and every section of the six specs to the task that builds it. Use it to find the task
behind a rule, or to check that nothing was forgotten. The phase files and `CONTRACTS.md` bind; this file only points.

How to read a cell: "02 T7" is Task 7 of `02-tree.md`; phases 00 and 03 number tasks by part ("00 TA8", "03 TB2"). "no code"
gives the reason. "owner decision (OWNER-INPUTS #n)" is row A{n} of `OWNER-INPUTS.md`, whose default the named tasks build;
B, C and S numbers are rows of its other tables. Where a spec section is partly void, only what DECISIONS §11.1 leaves is
built. Accessibility, contrast, text size and targets are also checked on every page by the gate (00 TB4) and by 10 T6-T10.

## 1. DECISIONS.md

### §1 Base and grafts

| § | Section | Where it is built |
|---|---|---|
| 1.1 | Scores | no code: the record of how the direction was chosen |
| 1.2 | Decision | no code: each graft is ruled again in the section that builds it (§3-§9) |

### §2 Concept

| § | Section | Where it is built |
|---|---|---|
| 2 | (the section itself) | no code: the concept; its words are in `DESIGN.md` (09 T16) |
| 2.1 | Principles | 00 TA12, TB4 (static and browser checks); 09 T16 (`DESIGN.md`) |

### §3 Colour: "Rimba di Daun Muda" (forest ink on young-leaf paper)

| § | Section | Where it is built |
|---|---|---|
| 3 | (the section itself) | 00 TA1; the parts are in §3.1-§3.9 |
| 3.1 | Theme decision | 00 TA4; 03 TA3 (the "Tema" row); 05 T12, T14 (cover light, share tree follows the device); 06 T1; 10 T9 · owner decision (OWNER-INPUTS #2) |
| 3.2 | Light tokens | 00 TA1, TA3 |
| 3.3 | Dark tokens ("Teduh") | 00 TA1, TA3; 10 T9 |
| 3.4 | Status triples (text, tint, edge-and-icon) | 00 TA1, TA8 |
| 3.5 | Tree colours (canvas = --bg) | 00 TA1; 02 T10 |
| 3.6 | Gender in the panel, lists and forms | 00 TA9 (`GenderGlyph`, `Avatar`); 04 T9 (`GenderChoice`); 05 T24 (join) |
| 3.7 | Colour by area | no code: proportions to judge a page by; 10 T10 compares every page with its board |
| 3.8 | Colour rules | 00 TA3 (palette test), TA12 (`ui-rules`), TB4 (`one-filled`) |
| 3.9 | Measured pairs | 00 TA3 (`palette.test.mjs`) |

### §4 Typography

| § | Section | Where it is built |
|---|---|---|
| 4.1 | Families | 00 TA2 |
| 4.2 | Loading | 00 TA2 |
| 4.3 | The Angka file | 00 TA2 |
| 4.4 | Canvas (round 3) font link | no code: the font link of the canvas |
| 4.5 | Scale (--t-* tokens; one scale for app, landing, share and blog) | 00 TA1; 07 T8 (page headers); 09 T4 (the article) |
| 4.6 | Minimums | 00 TA12, TB4 (`text-size`) |
| 4.7 | Numbers | 00 TA5; 02 T6 (cards); 03 TB1 (panel) |
| 4.8 | Long names and titles | 02 T6 (cards); 03 TB2 (panel); 07 T22 (person page) |

### §5 Space, shape, elevation, targets, layout

| § | Section | Where it is built |
|---|---|---|
| 5.1 | Space scale | 00 TA1 |
| 5.2 | Radii | 00 TA1, TA8, TA12 |
| 5.3 | Borders | 00 TA1 |
| 5.4 | The single shadow | 00 TA1, TA12 |
| 5.5 | Control heights and touch targets | 00 TA8, TB4 (`targets`) |
| 5.6 | Breakpoints | 00 TA4, TA12 |
| 5.7 | Page widths | 00 TA8 (page widths in `ui.css`) |
| 5.8 | z-index scale (--z-*) | 00 TA1 |

### §6 Brand

| § | Section | Where it is built |
|---|---|---|
| 6.1 | Name | 00 TA6, TA10 · owner decision (OWNER-INPUTS #1) |
| 6.2 | The mark: "Tanda Keluarga" | 00 TA10 |
| 6.3 | Motif: "Garis Keluarga" (one fragment of the tree's own lines) | 00 TA10; 04 T26, 05 T13, 07 T10 (where it shows) |
| 6.4 | Icons | 00 TA8, TA10 · owner decision (OWNER-INPUTS #8) |

### §7 Motion: "Tumbuh" (grow)

| § | Section | Where it is built |
|---|---|---|
| 7.1 | Tokens (tokens.css; never literal values in components) | 00 TA1, TA4, TA12 |
| 7.2 | Rules (every screen) | 00 TA12, TB4; 02 T8, T12, T18 (camera and tree) |
| 7.3 | What may move, by surface | 00 TA8, TA9; 03 TB2-TB4; 04 T16; 05 T13, T14 |
| 7.4 | Tree motion | 02 T12, T18; 06 T6 (first reveal) |
| 7.5 | The landing hero moment | 06 T6 |
| 7.6 | Reduced motion (CSS, in tokens.css) | 00 TA1, TB4 (`reduced-motion`); 10 T8 |

### §8 Tree visual language

| § | Section | Where it is built |
|---|---|---|
| 8.1 | Layout constants (frontend/lib/tree-layout.ts; change CLAUDE.md "Front | 02 T1, T11, T20 · owner decision (OWNER-INPUTS #9) |
| 8.2 | Node anatomy | 02 T6, T10; 08 T16 (placeholder person) · owner decision (OWNER-INPUTS #4) |
| 8.3 | Line kinds (all tree lines use vector-effect: non-scaling-stroke, so w | 02 T7, T10; 08 T14, T15 |
| 8.4 | Chips and labels on lines | 02 T7, T10; 08 T14, T15 |
| 8.5 | One meaning per visual | 02 T7, T10, T17 |
| 8.6 | Semantic zoom (discrete levels, data-zoom-level on .tree-world) | 02 T8, T12, T13, T15, T19; 10 T11 · owner decision (OWNER-INPUTS #13) |
| 8.7 | Family structures (how each reads; fixture names for lib/tree-layout.t | 02 T1, T2, T11; 08 T13-T16 |
| 8.8 | Generation rail | 02 T16 |
| 8.9 | Legend ("Keterangan") | 02 T17; 08 T14-T16 (gated rows) |

### §9 Components (the primitives)

| § | Section | Where it is built |
|---|---|---|
| 9 | (the section itself) | rows 1-19, 28-30, 33, 34: 00 TA8-TA10 · 20, 21: 02 T10 · 22-24, 26, 27, 32: 03 TA3, TA5, TB3, TB4, with 02 T13, T17 · 25: 02 T16 · 31: 05 T13 · 35: 05 T19 |
| 9.1 | Share cover | 05 T10, T12, T13, T16; the OG rules 05 T1, T25, 06 T11, 09 T5 |
| 9.2 | Workspace chrome | 03 TA3-TA6, TB2-TB4; 04 T16 |

### §10 Owner decisions

| § | Section | Where it is built |
|---|---|---|
| 10 | (the section itself) | owner decision (OWNER-INPUTS #1-#24); the table below gives the task of each |

### §11 Rulings on round 2

| § | Section | Where it is built |
|---|---|---|
| 11.1 | Precedence and the overrides table | no code: precedence between the files (README §5.1, CONTRACTS header) |
| 11.2 | Token alias table | 00 TA1, TA3 (`tokens-lint`); 10 T3 |
| 11.3 | Tree marks: conflicts settled and additions | 02 T3, T7, T10; 03 TB1, TB2 (items 1, 2, 4, 6); 08 T14-T16 (item 7) |
| 11.4 | Spouse order and union routing | 01 T4 (ranks); 02 T1, T7 |
| 11.5 | The path ("Jalur") | 02 T7, T12; 03 TB2 |
| 11.6 | Zoom and the opening frame | 02 T8, T12, T13, T15 |
| 11.7 | Engine geometry API | 02 T1, T11 |
| 11.8 | Breakpoints, widths and sizes everywhere | 00 TA4, TA8; 05 T4; 06 T5; 07 T8 |
| 11.9 | Workspace chrome and entry points | 03 TA3-TA6, TB2-TB4; 04 T16 |
| 11.10 | Components added and component details | 00 TA8, TA9; 03 TA3 (meter); 04 T9; 05 T19 (`Lightbox`) |
| 11.11 | Motion additions and token mapping | 00 TA12; 02 T18; 03 TA3; 05 T14 |
| 11.12 | Share cover and share chrome | 05 T10, T13-T17 · per-person card: 09 T18, owner decision (OWNER-INPUTS S6) |
| 11.13 | Relationship privacy and ranks | 01 T4, T5; 02 T3, T7; 04 T1, T2; 05 T10, T19 (privacy copy) · owner decision (OWNER-INPUTS #3) |
| 11.14 | Landing hero | 06 T3, T6 · owner decision (OWNER-INPUTS #7) |
| 11.15 | Kinship rule set | 05 T8, T9; 08 T8, T9 |
| 11.16 | Roles and words | 00 TA6 (`register`); 03 TA5; 05 T9; 06 T3; 07 T14 · owner decision (OWNER-INPUTS #12, #17) |
| 11.17 | Formats | 00 TA5; 03 TB1 |
| 11.18 | "Alm." and names as stored | 02 T6; 04 T7, T15; 05 T9 · owner decision (OWNER-INPUTS S4) |
| 11.19 | No uppercase, no tracking | 00 TA12; 05 T4; 06 T3; 09 T8 |
| 11.20 | Brass replacements | 00 TA12 (`brass`); 06 T3, T11; 07 T10, T17, T18, T23; 09 T8 · owner decision (OWNER-INPUTS #6) |
| 11.21 | Digits in OG images and emails | 00 TB4 (`og`, the zero check); 05 T1, T3; 06 T11; 09 T5 |
| 11.22 | Print and email visual language | 05 T3 (e-mail template); 07 T6 (e-mails), T29, T30 (poster); 06 T7 and 07 T30 (the offer line) · owner decision (OWNER-INPUTS #21) |
| 11.23 | Legal routes | 06 T4, T9, T10 · owner decision (OWNER-INPUTS #19) |
| 11.24 | Landing navigation | 06 T5, T8 |
| 11.25 | Placeholder person | 08 T2, T16 · owner decision (OWNER-INPUTS #11) |
| 11.26 | CLAUDE.md change commits | 02 T20; 04 T3; 08 T17; 09 T16 |
| 11.27 | Product-rule changes held back | 04 T3 (BE-5); proposals by Pembaca: no code, owner decision (OWNER-INPUTS #23) |
| 11.28 | Storage keys | 00 TA4; 03 TA2; 05 T7; 06 T6 |
| 11.29 | Catalog facts | 06 T2, T7; 07 T17, T19 |
| 11.30 | Seed titles | 00 TB1 · owner decision (OWNER-INPUTS #24) |
| 11.31 | Build order | no code of its own: the order of the phases (README §3, §4) |

### §12 Rulings on round 3: the canvas reviews

| § | Section | Where it is built |
|---|---|---|
| 12.1 | Reference card | 02 T1, T6, T10, T12 |
| 12.2 | The years line always fits | 02 T6; 05 T17 (full words in the sheet) |
| 12.3 | The "Anda" tab never covers a line | 02 T6, T10 |
| 12.4 | Line crossings read as crossings | 02 T7, T10 |
| 12.5 | Text at k 0.9 to 1 | 02 T8, T10, T15 |
| 12.6 | Engine items left open by fix round 3 | 01 T4 (ranks per person); 02 T1 (the engine and its known limits) |
| 12.7 | Interaction and component consistency | 00 TA8, TA9; 03 TB2, TB4; 04 T15; 05 T6; 06 T5; 07 T9, T10 |
| 12.8 | Composer preview | 04 T14, T15 |
| 12.9 | Copy and fixture corrections | 00 TA10, TB1; 05 T6, T23, T24; the last point is about boards only |
| 12.10 | Controls at the bottom of the workspace canvas | 02 T13; 03 TB4 |
| 12.11 | Fixture cleanups for the canvas | 00 TB1 (the 601-person tree); 02 T2 (co-parents in Garis keturunan) |
| 12.12 | Rulings on the round-3 kit questions | 00 TA8 (`aria-disabled` with a reason); 02 T2 (folding follows drawn families), T6 (the clamp keeps titles), T7 (path patch), T10, T12 (a tap on a reference card selects), T13 (tablet zoom readout); 03 TB4; 04 T15; 05 T6; canvas lint points: no code |
| 12.13 | Rulings on the final kit check | 02 T2, T7, T11; 00 TA8 (disabled groups and links) |
| 12.14 | Rulings on the §12.13 check | 02 T2, T7, T11 |
| 12.15 | Rulings on the §12.14 check | 02 T2, T11 |
| 12.16 | Rulings on the part-1 board update | 00 TA9 (`StateScreen`, named `Tabs`); 02 T17; 04 T14, T15, T24; 07 T9, T14 |
| 12.17 | Rulings on the finished boards | 02 T12, T13, T17; 04 T16 (the camera after an add); 05 T14, T17, T18; 06 T3 (phone lede); board sizes: no code |
| 12.18 | Rulings on the consistency pass | 02 T17; 05 T4, T5, T17; 07 T10; canvas points: no code |
| 12.19 | No printed products for now | 06 T2 (catalog), T3, T7 (landing copy); 07 T30, T32 · 07 T31 is not built |

### The 24 owner decisions (§10, all accepted with the canvas on 20 Dec 2026)

| # | Built in |
|---|---|
| 1 | 00 TA6, TA10 |
| 2 | 00 TA4; 03 TA3; 10 T9 |
| 3 | 01 T4, T5; 02 T3 |
| 4 | no code: cards never load a photo (02 T10) |
| 5 | 08 T14, T15 |
| 6 | 00 TA12 |
| 7 | 06 T3 |
| 8 | 00 TA10 |
| 9 | 02 T1 |
| 10 | 05 T9; 08 T9 |
| 11 | 08 T2 (no change to `billing.entitlements`) |
| 12 | 00 TA6 |
| 13 | 02 T12 |
| 14 | 04 T9 (no code for the alternative) |
| 15 | 04 T19 |
| 16 | 05 T10, T21 |
| 17 | 05 T9; 07 T14 |
| 18 | 06 T5, T9 (B21) |
| 19 | 06 T4, T9; 07 T7 |
| 20 | 06 T7 |
| 21 | 06 T3; 07 T30 |
| 22 | 06 T7; 07 T17, T18 |
| 23 | no code: `classify` is unchanged |
| 24 | 00 TB1 |

## 2. The specs

### spec-editor

| § | Section | Where it is built |
|---|---|---|
| 1 | Principles for a flawless editor | no code: principles; the checks are in 00 TB4 and 10 T10 |
| 2 | Workspace anatomy | 03 TA2-TA5, TB2-TB4; its minimap, handles and floating panel are void (§11.1) |
| 3 | Camera and canvas rules | 02 T8, T11, T12, T15, T18, T19; §3.7 is void |
| 4 | Editing flows | 04 T12-T24; §4.10 twins 08 T15; §4.12 claim 04 T20; §4.14 adoption 04 T2, T13, T19 and "asuh" 08 T14; §4.19 GEDCOM 08 T4, T5 |
| 5 | The relative composer (RelativeComposer) | 04 T12-T15 |
| 6 | Shared components and system behaviour | §6.1, §6.2: 04 T6, T8-T10 · §6.3: 00 TA9 · §6.4: 04 T15, T18, T25 · §6.5: 00 TA9, 04 T3, T16 · §6.6: 03 TA3, 04 T4, T25 · §6.7: 00 TA7, 01 T2 · §6.8: 00 TA6 |
| 7 | Proposals, roles and plan limits | 03 TA4, TB2; 04 T3, T14, T20; 02 T18 (ghosts); 07 T15 |
| 8 | Keyboard and command palette | 03 TA5; 04 T21; §8.2 palette actions 09 T19, owner decision (OWNER-INPUTS S6) |
| 9 | States | §9.1: 04 T26 · §9.2, §9.3, §9.5: 03 TB5 · §9.4: 03 TB5, 04 T25 · §9.6: 02 T19, 10 T11 |
| 10 | Motion catalogue | void where §11.11 says; the rest 02 T18, 03 TB2-TB4, 04 T15, T16 |
| 11 | Accessibility | 02 T6 (names), T12 (keyboard); 03 TA5; 10 T7 |
| 12 | Bug map and acceptance summary | the fixes are in the sections above; 10 T10 step 6 walks the list |
| 13 | Backend dependencies and build order | BE-1 01 T3, 04 T1 · BE-2 04 T2 · BE-3 08 T7 · BE-4 01 T5 · BE-5 04 T3 · BE-6 04 T4 · BE-7 08 T1 · BE-8 08 T2 · BE-9 08 T3, T4 · BE-10 01 T2 · BE-11 01 T6, T8-T12 |

### spec-kinship

| § | Section | Where it is built |
|---|---|---|
| 0 | Decisions at a glance | no code: summary of the sections below |
| 1 | P0 data-safety fixes | 01 T2-T13; §1.9 04 T12; §1.10 08 T10 |
| 2 | Schema additions (one migration per logical change) | 04 T1, T2; 08 T1, T2 |
| 3 | Derivations (computed on read, never stored) | 08 T7-T9; 05 T8 (`kin-path.ts`) |
| 4 | Privacy of relationship fields (model B15) | 01 T4; 04 T1, T2; 08 T7 |
| 5 | GEDCOM import and export (model B14, spec-editor BE-9) | 08 T3-T5 |
| 6 | Test plan | 01 T1-T13; 04 T1, T2; 08 T1-T4, T7-T9 |
| 7 | Ordered backend commits for the plan | K0-K2, K5-K13: phase 01 · K3, K4: 04 T1, T2 · K14-K19: 08 T1-T4, T7, T8 · K20: 02 T20, 08 T17 |
| 8 | Open questions and cross-spec points for DECISIONS.md | answered: owner decision (OWNER-INPUTS #3, #11, #17); the audit totals 01 T6 |

### spec-landing

| § | Section | Where it is built |
|---|---|---|
| 0 | Decisions this spec makes (summary) | no code: summary |
| 1 | Positioning, job to be done, objections | no code: positioning; its claims are the copy of 06 T3 |
| 2 | Page architecture | 06 T3, T7, T8; plan intent (`?plan=`) is ignored in this plan (CONTRACTS §8.2) |
| 3 | Sections | §3.1, §3.12, §3.13: 06 T5 · §3.2: 06 T6 · §3.3-§3.11: 06 T3, T7 · assembled in 06 T8 |
| 4 | Hero animation (the one choreographed moment) | void: §7.5 and §11.14, 06 T6 |
| 5 | Fixes (truthfulness, hand-off, labels, navigation, performance) | F1 00 TA4, 06 T5 · F2, F12 06 T3 · F3 06 T6, T8 · F4 06 T2 · F5 06 T5 · F6 06 T1 · F7 06 T5, T12 · F8 00 TA2 · F9-F11 06 T8; 10 T10 step 6 walks the list |
| 6 | SEO and the share card | 06 T10, T11 |
| 7 | Targets and how to measure them | 06 T12; 10 T11 (the desktop height limit is void, §12.18) |
| 8 | Dependencies and owner inputs | owner decision (OWNER-INPUTS B1-B15, B21, B23, C3, S1-S3) |
| 9 | Open questions (for DECISIONS.md / the owner) | answered: owner decision (OWNER-INPUTS #1, #20, #21, #23, S1, S5) |
| 10 | File map for the plan writer | no code: file map; CONTRACTS §11.1 replaces it |

### spec-pages

| § | Section | Where it is built |
|---|---|---|
| 0 | The page system | 00 TA5-TA9 (§0.3-§0.10); 07 T8 (§0.1 `app`), 05 T4 (`focused`), 06 T5 (`public`) |
| 1 | Pages | §1.1 07 T3, T10 · §1.2 07 T13, T22-T27, 08 T11 · §1.3 07 T14 · §1.4 07 T15 · §1.5 07 T4, T17, T18 · §1.6 07 T5, T19, 05 T25 · §1.7 07 T20 · §1.8 07 T5, T29-T32 · §1.9 09 T14, T15 · §1.10 05 T19, 07 T3, T24-T26 · §1.11 09 T3-T5 · §1.12 00 TA9, 06 T1, 07 T9 · §1.13 09 T7-T12 · §1.14 06 T4, T9 · §1.15 07 T11 |
| 2 | Every route: priority and effort | no code: the list of routes; CONTRACTS §8.3 and the phases above |
| 3 | Build order for the executing agent | no code: build order; README §3 replaces it |
| 4 | Contracts with the other leads | CONTRACTS §4-§8; relationship forms on the person page 07 T24, 08 T11 |
| 5 | Open questions for the owner | owner decision (OWNER-INPUTS #22, #12, B1-B20) |

### spec-share

| § | Section | Where it is built |
|---|---|---|
| 0 | Conventions used in this spec | no code: conventions |
| 1 | The phone journey from a WhatsApp link | §1.1 05 T1, T16 · §1.2 05 T12 · §1.3 05 T7, T10, T13 · §1.4, §1.5 05 T14, T15 · §1.6 05 T17 · §1.7 05 T19 · §1.8 05 T8, T9, T18 · §1.9 05 T10, T20 · §1.10 05 T14 · §1.11 01 T4, 05 T19 · §1.12 05 T12 · §1.13 05 T14 |
| 2 | Desktop layout of the share page (≥ 1024 px; tablet 768–1023 uses the | 05 T14, T17, T18 |
| 3 | Join flow | 05 T22-T25 |
| 4 | Login, register and password reset | 05 T2-T6 |
| 5 | Copy, states, motion, performance, accessibility | 05 T4, T11 (strings), T12-T15 (states, motion, performance); 00 TB4 and 10 T7, T11 (accessibility, budgets) |
| 6 | Fix list mapped to the audit | 05 T1-T25; F35 09 T18, owner decision (OWNER-INPUTS S6); F36 06 T1; 10 T10 step 6 walks the list |
| 7 | Acceptance checks for round 4's plan | 00 TB4 (gate checks); the acceptance blocks of 05; 10 T10, T11 |
| 8 | Open questions for the owner | answered: owner decision (OWNER-INPUTS #1, #3, #16, C1, B22) |

### spec-structures

| § | Section | Where it is built |
|---|---|---|
| 0 | The model the drawing is built on (read first) | no code: the model; 02 T1 and 01 T1 build on it |
| 1 | Catalogue (36 structures) | 02 T1, T2, T11 (drawing); 01 T1 (Uji fixtures); panel words 03 TB1, 08 T10, T11; S22, S24, S25 08 T14-T16; S34 04 T15, T24 |
| 2 | Visual semantics (one meaning per mark) | void where §8 rules; 02 T7, T10, T17 |
| 3 | Layout rules (extend CLAUDE.md "Frontend notes") | 02 T1, T2, T11, T12 (the engine and its 479 tests) |
| 4 | Kinship labels (panel and "Bagaimana saya bersaudara?") | 05 T8, T9; 08 T8, T9; regional terms: owner decision (OWNER-INPUTS #17, C1) |
| 5 | Test plan | 02 T1, T2, T7, T19; 08 T8, T9; 10 T11 (budgets) |
| 6 | Conflicts with the other round-2 specs, schema summary, open questions | answered: owner decision (OWNER-INPUTS #3, #11, #17, S4); the schema 04 T1, T2, 08 T1, T2, T7; `rank_a`, `rank_b` never (CONTRACTS §11.2) |

## 3. Left out on purpose

| What | Why |
|---|---|
| The minimap, `FamilyOutline`, "Putar ulang", section reveals, the `month` precision, stored marriage ranks | DECISIONS §11.31 and CONTRACTS §11.2 |
| The plan a visitor picked on the landing (`?plan=`), carried through sign-up | CONTRACTS §8.2: the link carries it, nothing reads it yet |
| Regional call terms | OWNER-INPUTS A17, C1 |
| The "Mengenang" card and commands in the search | OWNER-INPUTS S6: 09 Part D, only after a "yes" |
| A map of places, heritage waveforms | spec-pages §1.10: "not in this phase" |
| Testimonials | OWNER-INPUTS C3: no section until there are real quotes |

## 4. Open gaps

None known. If you find a rule with no task, write it in your pull request under "Open questions"; do not build it unasked.
