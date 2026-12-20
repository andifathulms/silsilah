# Phase 02: Tree: engine v2, the drawn tree, the camera, the overview and folding

**Goal.** Replace today's tree renderer with the "Buku Terang" tree of DECISIONS §8: layout engine v2 with the
FULL and COMPACT presets (§8.1, §11.7), cards that always fit their text (§8.2, §12.1-§12.3), one meaning per line
(§8.3-§8.5, §11.3, §11.4), crossings that read as crossings (§12.4, §12.12), the path "Jalur" (§11.5), a camera
that opens at 100 % and never re-renders React while you pan (§8.6, §11.6, spec-editor §3 minus its void parts),
the Baca/Ikhtisar overview with 14 px screen labels, the generation rail, the legend "Keterangan", folding where
a fold belongs to a family and hides every descendant (§12.12-§12.14), automatic folds that are deterministic, earn
their place and are recomputed when a fold opens, partners of the people fold safety keeps in view never hidden
(§12.15), fold pills that never collide (§12.14), the relayout motion of §7.4, and the 600-person acceptance. Garis
keturunan and Keturunan include co-parents (§12.11, §12.14), Garis keturunan walks ancestors only through drawn
parents, so no line draws an island (§12.13), and the default line starts from a founder by birth (§12.14). The
phase ends with the CLAUDE.md docs commit (§11.26).

The phase is too big for one session, so it ships in six parts. Each part is one session, one branch and one PR
against `main`; a part starts only when the part before it is merged. Every part leaves `main` working: the
workspace, the share page and the print page draw a tree after every part.

| Part | Name | Branch | Tasks | Size | Commits |
|---|---|---|---|---|---|
| A | Engine and family logic | `redesign/02-tree` | 1-4 | M, 1 day | 4 |
| B | Drawing libraries | `redesign/02-tree-draw` | 5-8 | M, 1 day | 4 |
| C1 | The scene | `redesign/02-tree-scene` | 9-10 | S, 0.5 day | 2 |
| C2 | The new TreeView | `redesign/02-tree-view` | 11-14 | L, 1.5 days | 5 |
| D1 | Overview, rail and legend | `redesign/02-tree-overview` | 15-17 | M, 1 day | 3 |
| D2 | Motion, 600 and docs | `redesign/02-tree-motion` | 18-21 | M, 1 day | 4 |

- **Depends on:** phases 00 (both parts) and 01 merged (CONTRACTS §1 row 02): `app/tokens.css` with the tree
  tokens and base classes, `app/ui.css`, the primitives (`Button`, `IconButton`, `SegmentedControl`, `Popover`,
  `BottomSheet`, `GenderGlyph`, `FeedbackProvider`), `lib/motion.ts`, `lib/breakpoints.ts`, `lib/format.ts`
  (`lifespan`), `lib/locale.ts`, `lib/layers.ts`, `lib/people.ts` `fullName`, the QA kit and gate (phase 00
  Part B), and phase 01's `/graph/` with `marriage_rank`, `sibling_rank` and `coparents`, `api.getGraph`, the
  `Coparent` and `TreeGraph` types, and `Relationship.end_reason`.
- **Branch:** the table above. Part A keeps CONTRACTS' name `redesign/02-tree`; the other five are added to
  CONTRACTS §1 by this plan (Appendix 2, as for the split phases 00 and 04).
- **Files touched (whole phase):**
  - New, `frontend/lib/`: `ranks.ts`, `gates.ts`, `textmetrics.ts`, `card-fit.ts`, `tree-words.ts`,
    `tree-lines.ts`; tests `tree-layout.test.mjs`, `lineage.test.mjs`, `ranks.test.mjs`, `card-fit.test.mjs`,
    `card-fit.kit.test.mjs`, `tree-words.test.mjs`, `tree-lines.test.mjs`, `tree-camera.test.mjs`; fixtures
    `test-fixtures/{fam,scenarios,structures2,lib}.mjs`.
  - New, `frontend/components/tree-view/`: `TreeScene.tsx`, `TreeCard.tsx`, `TreeLines.tsx`, `LineChip.tsx`,
    `FoldPill.tsx`, `GenerationRail.tsx`, `OverviewLayer.tsx`, `Legend.tsx`, `ZoomBar.tsx`, `camera.ts`,
    `tree.css`.
  - New, pages and QA: `frontend/app/qa/tree/page.tsx`, `frontend/app/qa/tree/QaTree.tsx`;
    `docs/redesign/shots/02/**`.
  - Changed: `frontend/lib/tree-layout.ts` (engine v2), `frontend/lib/lineage.ts`,
    `frontend/components/tree-view/TreeView.tsx` (rewritten in Part C2), `frontend/app/globals.css` (Part A adds the
    consumer patch's rules; Part C2 deletes the dead tree rules), `frontend/app/tokens.css` (runtime properties
    `--inv-k`, `--patch-half`, `--patch-to`, `--grow-from`), `frontend/app/layout.tsx` (imports `tree.css`),
    `frontend/lib/i18n.tsx` (tree keys move to `lib/tree-words.ts`), `frontend/app/trees/[treeId]/page.tsx`,
    `frontend/components/share/ShareView.tsx`, `frontend/app/trees/[treeId]/print/page.tsx` (the three callers),
    `frontend/qa/routes.mjs` (six rows), `CLAUDE.md` (Task 20).
  - Removed: nothing as a file. Inside `TreeView.tsx` the minimap, the add handles, the family badge "+N", the
    in-canvas view switcher, line panel and controls row go (spec voids in DECISIONS §11.1, §11.31).
- **Size:** L in total, about 5-6 working days in six sessions, 22 commits.

**What does not change here.** The workspace chrome (phase 03: top bar, panel, sheet, context bar, the final place
of the view switch, "Keterangan" and the zoom bar per §12.10, the line pill "Garis keturunan {nama}" with "Ganti",
search and the keyboard keys Home, End, C, 1-4, F, I, ?, Esc); the share page (phase 05: cover, chip row, the
share reveal key, relation words); the landing hero (06) and the print poster (07), which consume `TreeScene`; the
composer and the editing flows (04); `/family/`, kinship words and the gated cues asuh, kembar and placeholder
person (08). Backend: nothing changes in this phase. Expected to look unfinished at the end of the phase: the
workspace and the share page carry an interim view switch (a `SegmentedControl`) and interim positions for the zoom
bar and the legend; the workspace has no line pill (switching lines comes back with phase 03; Garis keturunan still
follows the centred person to their own line, as today); the print page draws the tree with `TreeScene` in a
scale-to-fit box (or at 100 % in a scrolling box for a tree that would need less than 90 %) until phase 07 builds the
poster.

## Before you start (every part)

1. Read, in this order: `CLAUDE.md`; `frontend/AGENTS.md`; `docs/redesign/README.md`;
   `docs/redesign/CONTRACTS.md` (all of it; it wins on every shared name, prop, key, path and command; Appendix 2
   of this file lists the names this phase adds, and wins where CONTRACTS does not carry one of them yet: for example
   `data-fold="{familyKey}"` and the `qa-tree-600` path with `folds=none`); `docs/redesign/README.md`'s prompt for your part; this file's
   header, this section and "Rules that bite"; then your part's block, its tasks and the sources its **Read** line
   names. Every part also reads DECISIONS §8 (all of it), §11.1 (the spec-editor and spec-structures rows),
   §11.3-§11.7, §12.1-§12.6 and §12.10-§12.18 (the newest wins where they differ: §12.15 is the last ruling on folding;
   §12.16-§12.18 rule on the legend, the phone's "Ke Anda", the camera after an add and the first frame). If
   `docs/redesign/README.md` or its prompt for your part does not exist yet, follow this list and your part's
   **Read** line; they name everything the part needs.
2. Next.js 16 changed APIs (`frontend/AGENTS.md`). Before using one, read its file in
   `frontend/node_modules/next/dist/docs/`: `01-app/03-api-reference/03-file-conventions/page.md` (`searchParams`
   is a Promise; Part C1's `/qa/tree`), `01-app/03-api-reference/04-functions/not-found.md` (Part C1),
   `01-app/01-getting-started/05-server-and-client-components.md` (Parts C1 and C2: `TreeScene` is imported by client
   and server components), `01-app/01-getting-started/11-css.md` ("Ordering and Merging"; Part C1's `tree.css`),
   `01-app/02-guides/environment-variables.md` (`NEXT_PUBLIC_QA` is inlined at build time).
3. Branch from an up-to-date `main`: `git switch main && git pull --ff-only && git switch -c <your part's branch>`.
4. Baseline on the new branch, before any edit (every line must pass):
   ```sh
   cd frontend
   npm test
   npm run typecheck
   QA_PHASE=02 npm run qa          # last line must be "Gate passed."
   ```
   If the baseline fails on `main`, stop and describe it in the PR description; do not repair another phase's
   failure here. The gate runs `makemigrations --check` and `manage.py test` in `backend/` against the QA database
   (CONTRACTS §9.3); this phase changes no backend file. Every part gates with `QA_PHASE=02`. Until Part C1 adds the
   `qa-tree-*` rows, no gate row draws a tree (the `workspace` rows are phase 03's and `share-tree` is phase 05's,
   both with a later `from`), so the browser checks `tree-lines`, `tree-names` and `tree-commits` have nothing to
   check in Parts A and B (CONTRACTS §9.6 as Appendix 2 asks: they run only where `[data-tree-world]` exists). If
   the gate fails one of them on a route that draws no tree, stop and describe it in the PR description (CONTRACTS
   §9.3 rule 2); never lower `QA_PHASE`.
5. Screenshots (lead ruling 4: JPEG quality 75, 1x, first screen only, 390 x 844 and 1440 x 900; full-page shots
   stay in the gitignored `frontend/qa/out/`; under 2 MB for the phase). The kit's copy command (Appendix 2, CONTRACTS
   §9.3) converts the last run's light-theme shots of the rows named:
   ```sh
   cd frontend
   QA_PHASE=02 npm run qa -- --copy-shots --only <rows>            # into docs/redesign/shots/02/{row}.{viewport}.light.jpg
   QA_PHASE=02 npm run qa -- --copy-shots --before --only <rows>   # the --before run's shots into docs/redesign/shots/02/before/
   ```
   It runs no check. The before-shots of the phase are taken once, in Part C1 (Task 9), when `/qa/tree` exists and
   the old renderer still draws (the four `qa-tree-*` rows are appended for the shots only). Parts C2 and D2 each end
   with a commit that copies the after-shots of the rows they changed. The `workspace` and `share-tree` rows have a later `from` (03, 05), so the kit does not
   shoot them at `QA_PHASE=02`; the `qa-tree-*` rows, which render the same `TreeView`, stand in for the workspace,
   the share tree and print in this phase's shots.
6. Data: only the QA seed (`seed_demo`, `seed_structures`, CONTRACTS §9.4) and the fictional fixtures of
   `docs/redesign/reference/engine/harness/` and BOARDS §1. The dev database holds real families: never open,
   seed, query or screenshot it, and never run the app against it to look at a tree. To look at a tree while you
   work, start the QA stack (`cd frontend && npm run qa:stack`) and open `http://127.0.0.1:3200/qa/tree?...`
   (Part C1 on), or render the reference engine's harness pages (Task 1.3, the optional harness run).

**Rules that bite in this phase**

- **The engine is copied, not written.** `lib/tree-layout.ts` becomes exactly
  `docs/redesign/reference/engine/tree-layout.ts` (the result of `tree-layout.full.patch`). Never edit it in this
  phase. A layout you think is wrong is a finding for the PR description, with the fixture and the test name.
- **The reference suites are copied, the kit's cases are ported.** `lib/tree-layout.test.mjs` (479 tests) and
  `lib/lineage.test.mjs` (the reference's 25) come from the reference files with only the imports and the run-note
  header changed (Tasks 1, 2). The kit's 19 fit tests are ported with their names to `lib/card-fit.test.mjs` (15,
  Task 6) and `lib/tree-lines.test.mjs` (4, Task 7), and `lib/card-fit.kit.test.mjs` (Task 7) proves the ports give
  the kit's output. New tests are added beside them, never in place of them, and no copied line is edited.
- **The fold model is the reference's; §12.15 is ahead of it.** `lib/lineage.ts` is the `lib/lineage.ts` hunk of
  `consumer-changes.patch` (DECISIONS §12.11-§12.14: co-parents, no islands, a fold that hides every descendant,
  pending children never folded or counted, deterministic automatic folds that earn their place, pills that never
  collide, the founder by birth as the default root), checked with `cmp`. DECISIONS §12.15 is newer than the
  reference, so this file replaces two of its functions with exact blocks, each with a test that fails on the
  reference's: `hiddenFor` in Task 2 (the partners of the people fold safety keeps in view are never hidden) and
  `autoFold` in Task 11 (no automatic fold is kept under another fold; opening a fold runs the automatic folding
  again). No other line of the reference file changes; where this file and the reference differ on §12.15, this
  file wins.
- **Test counts.** An acceptance line "`pass N`, `fail 0`" means the summary lines of `node --test`: Node 25 prints
  them as `ℹ pass N` in a terminal, Node 22 (CI and the Docker images) as `# pass N` when the output is piped.
- **Known limits are expected, not findings.** ENGINE.md "Known limits and open questions": n09's spur crossing, n01,
  A8 with two such spouses on one side, the residual random cases (seeds 7042, 7053, 7103 and 7093), an add that
  reflows a wide tree, gen2-7004, "Folding, rows that still move" (in Semua 3,434 of 7,543 single folds move other
  cards, the folded family itself in 1,021: DECISIONS §12.14's documented limit, where the anchor camera keeps the
  tapped person still) and "Fold pills in the stand-in's slot" (r11, gen2-7076, gen2-7098, gen2-7111: where its stem
  has no clear place, a pill follows its family's line into the stand-in's empty slot). DECISIONS §12.15 documents
  two more: a folded family's stand-in child is not always directly under its parents (about a quarter of the
  pills; the pill still sits on the family's own stem, so nothing collides), and in Semua the automatic folding can
  split the drawing when a hidden descendant's spouse stays with their own parents (378 of 429 auto-folded Semua
  views). Garis keturunan, the default view, has neither. Do not report them; report only what differs from them.
  One ENGINE.md limit is not a limit here: in Garis keturunan, folding the root's partner's parents no longer hides
  that partner (r15; §12.15, Task 2).
- **One meaning per visual (§8.5).** Solid 2 px `--line` is descent; "=" is marriage; the co-parent bracket is a
  single 2 px line; dashed is "not real yet" (pending, placeholder) only; dotted is asuh only (gated); 3 px
  `--path` is the Jalur only. No line or card is ever faded or dimmed, no hover dimming, no opacity below 1 at
  rest (the `tree-lines` check). Hover changes an edge colour only.
- **Lines keep their screen width.** Every stroke in the tree SVG has `vector-effect: non-scaling-stroke` (the
  `.tree-svg` rule of `tokens.css`). Anything that must keep a screen size inside the scaled world (hit areas,
  path patches) uses the runtime property `--inv-k` (written by the camera, Task 12), never a React re-render.
- **Pan and zoom never commit React (§8.6).** The camera writes `transform` on the world element and `--inv-k`
  directly, in one `requestAnimationFrame` per frame; React state changes only at the end of a gesture (debounced
  120 ms) and when the level (Baca/Ikhtisar) changes. The `tree-commits` check counts commits during a 2 s pan.
- **Names are never drawn small.** Every tree opens at k = 1 (§8.6, §11.6). Below Baca the cards are replaced by
  bars and 14 px screen labels; font sizes are never a function of k.
- **Members only see members' marks.** Divorce ticks and "cerai {year}", the adoption ring and "angkat", the asuh
  dots, and the Leluhur placeholder slots "Ayah belum diisi"/"Ibu belum diisi" draw only when `privateMarks` is
  true (Pemilik and Kontributor). Redacted payloads come already redacted from the server (phase 01, §11.13); the
  renderer never un-redacts and never counts a hidden marriage.
- **Gated marks stay off.** `GATES.asuh`, `GATES.kembar` and `GATES.placeholderPerson` are `false` in this phase
  (phase 08 sets them). Code for those marks is written so that it draws nothing while its gate is false; its
  legend rows are omitted.
- **A fold belongs to a family and hides every descendant (§12.12-§12.15).** The fold model lives in
  `lib/lineage.ts` (the reference's, with the two §12.15 blocks): `foldGraph` on the people in view,
  `hiddenFor(collapsed, fg, keep)`, `foldFamilies`, `withStandIns`, `splitStandIns`, `autoFold`, and the pills'
  places, `placeFoldPills`. Folding hides a family's children and all their descendants, whoever the other parent
  is; the family's parents stay where they are, joined through a stand-in child the engine lays out and the renderer
  never draws, with one "N anak" pill per folded family on the family's own stem (the later family's pill moves down
  its stem until it is clear). An in-law with another visible partner stays beside that partner, and the children
  they had with the hidden line are held by the fold above (its pill counts and opens them; fixture 04: folding Haji
  Ismail hides Kamal and Kartini, Khadijah stays beside Salim); a child of the folded person's partner by someone
  else is not a descendant and stays (08: folding Bowo keeps Tika). Nobody is hidden for having no visible child
  (§12.13 voids the "folded away" clause); an in-law folds with their partners only when a fold above hides every
  one of them. Pending (ghost) people, marked `_pending` by `lib/proposals.ts`, are never counted in "N anak" and
  never hidden by a fold while a parent they hang from is in view. Automatic folding takes candidates in the
  engine's family order (person id last), makes no fold that does not narrow the tree and keeps no fold under
  another fold; when the viewer opens an automatic fold, it runs again with that family kept open, so a tap opens
  one generation at a time (§12.15). TreeView runs this one model; neither it nor `lib/tree-lines.ts` keeps a copy
  of the walk, the candidate choice or the pill placement. Fold safety (spec-editor §3.4, §12.15): the root couple,
  the centred person's line, the selected and centred people, everyone created or edited in this tab in the last 10
  minutes and the selected person's parents, partners and children never auto-fold; their partners are never hidden
  by a fold, with the children they have together; and a manual fold that hides one of the selected, centred, new or
  edited people, or one of the selected person's parents, partners and children, opens (Task 11).
- **Words live in `lib/tree-words.ts`.** No canvas string comes from `lib/i18n.tsx` (the landing renders trees
  without the i18n runtime, CONTRACTS §4). Indonesian strings are quoted from DECISIONS exactly.
- **Tested modules are plain TypeScript (CONTRACTS §4).** Every `lib/*.ts` that a `.test.mjs` imports, and
  `components/tree-view/camera.ts`, uses relative runtime imports with an explicit `.ts` extension, no `@/`, no
  JSON imports, no React, no `enum`, `namespace` or parameter properties. Type-only imports (`import type`) are
  fine.
- **No literal motion values.** Durations, delays and easings come from `lib/motion.ts` in TypeScript and from the
  `--dur-*`, `--ease-*` and `--stagger-*` tokens in CSS. §7.4's 120, 180 and 200 ms have no token: write them as
  `calc(var(--dur-enter) / 2)` (120), `calc(var(--dur-enter) * 0.75)` (180) and `calc(var(--dur-camera) / 2)`
  (200) in CSS, and `DUR.enter / 2`, `DUR.enter * 0.75`, `DUR.camera / 2` in TypeScript (the same derivations as
  phase 03). Only `transform`, `opacity` and colours animate (§7.2, the `ui-rules` check).
- **No hex in `.ts`/`.tsx`.** Colours come from tokens through classes in `tree.css` and `tokens.css`.
- **Server-safe scene.** `TreeScene.tsx` and everything it renders (`TreeCard`, `TreeLines`, `LineChip`,
  `FoldPill`, the static `GenerationRail`) use no hooks, no browser APIs and no `"use client"`; events reach
  `TreeView` by delegation on the world element (Task 12). The landing (06) and print (07) render `TreeScene` on
  the server.
- **Never install packages.** No animation library, no family-chart, no D3 (CONTRACTS §11.2).

---

## Part A: Engine and family logic

- **Depends on:** phases 00 and 01 merged.
- **Branch:** `redesign/02-tree`.
- **Files touched:** new: `frontend/lib/{ranks,gates}.ts`, `frontend/lib/{tree-layout,lineage,ranks}.test.mjs`,
  `frontend/lib/test-fixtures/{fam,scenarios,structures2,lib}.mjs`; changed: `frontend/lib/tree-layout.ts`,
  `frontend/lib/lineage.ts`, `frontend/components/tree-view/TreeView.tsx`, `frontend/app/globals.css`,
  `frontend/lib/i18n.tsx`, `frontend/app/trees/[treeId]/page.tsx`, `frontend/components/share/ShareView.tsx`,
  `frontend/app/trees/[treeId]/print/page.tsx`.
- **Size:** M (1 day), 4 commits.
- **What does not change here:** the look of the tree. Today's cards (184 x 64, `GEOMETRY_LEGACY`), camera and
  controls stay; the engine's new marks ("=" couples, brackets, co-parent brackets, reference cards, the "ke-n"
  chip, the adoption ring) and the folding of §12.13 and §12.14 (stand-in children, every descendant folds, one pill
  per folded family placed by `placeFoldPills`, the automatic folding of `autoFold`, Keturunan through
  `descendantSet`, pending children never folded or counted) appear through `consumer-changes.patch`, which is the
  interim renderer until Part C2. The interim renderer keeps the patch's folding as it is: it passes no fold-safety
  set to `hiddenFor` and, when the viewer opens a fold, it switches to manual folds as today. Task 11 adds §12.15's
  half of it (the fold-safety set, and the automatic folding run again when a fold opens) together with the
  `autoFold` block it needs, so the interim renderer never meets an `autoFold` that drops the folds under a fold.

**Read (Part A):** CONTRACTS §4 (rows `lib/tree-layout.ts`, `lib/ranks.ts`, `lib/lineage.ts`, `lib/gates.ts`),
§6.2 ("Ranks"), §9.6 (static rows `tree-layout`, `lineage`); DECISIONS §8.1, §8.7, §11.4, §11.7, §11.13, §12.6,
§12.11, §12.12 ("Folding follows drawn families"), §12.13 ("A fold belongs to a family", "No islands in any line"),
§12.14 and §12.15 (all of them; §12.15 is newer than the reference); `docs/redesign/reference/engine/ENGINE.md`
sections "API" (with "Additive fields", "Folding", "Pills" and "Automatic folding"), "Results (fix round 4)",
"Known limits and open questions" and "Shipping checklist"; `docs/redesign/reference/engine/lineage.test.mjs`; the
`lib/lineage.ts` hunk at the end of `docs/redesign/reference/engine/consumer-changes.patch`.

**Rules that bite in Part A**
- The engine, the reference `lib/lineage.ts` and the reference tests are byte-for-byte copies (apart from the test
  files' import lines and run-note header); `cmp` proves the engine and the lineage hunk. Task 2 then replaces one
  function of `lib/lineage.ts`, `hiddenFor`, exactly as it gives it (§12.15); `git diff --numstat` and the tests
  prove it.
- `consumer-changes.patch` carries the `lib/lineage.ts` hunk too. Task 2 applies only that hunk; Task 4 applies the
  rest with `--exclude=frontend/lib/lineage.ts`. Applying the whole patch twice fails.
- Phase 00 changed one transition in `TreeView.tsx` and the token blocks of `globals.css`; phase 01 moved the three
  callers to `api.getGraph`. Both patches pass `git apply --check` on today's `main`, and no hunk touches those
  lines. If `git apply --check` reports a conflict on your branch, run `git apply --reject <patch>` (the patches are
  plain `diff -u` output without blob ids, so `--3way` cannot work), merge each `.rej` hunk by hand keeping phase
  00's tokenised transition and phase 01's data loading, delete the `.rej` files and describe the conflict in the PR
  description.

## Task 1: Engine v2 and its test suite (Part A, commit 1)

### 1.1 What
Ship layout engine v2 (`docs/redesign/reference/engine/tree-layout.ts`): the FULL, COMPACT and LEGACY presets,
rule M with brackets under the row, co-parent unions, reference cards of the normal card size, ranks, the visible
marriage order, `keepOpen` and `layoutShift` (ENGINE.md "API"). Add its 479-test suite to `npm test`.

### 1.2 Where
`frontend/lib/tree-layout.ts` (replaced), `frontend/lib/tree-layout.test.mjs` (new),
`frontend/lib/test-fixtures/{fam,scenarios,structures2}.mjs` (new).

### 1.3 How
From the repository root:
```sh
git apply docs/redesign/reference/engine/tree-layout.full.patch
cmp frontend/lib/tree-layout.ts docs/redesign/reference/engine/tree-layout.ts   # prints nothing
mkdir -p frontend/lib/test-fixtures
cp docs/redesign/reference/engine/harness/{fam,scenarios,structures2}.mjs frontend/lib/test-fixtures/
sed 's#\./harness/#./test-fixtures/#g' docs/redesign/reference/engine/tree-layout.test.mjs > frontend/lib/tree-layout.test.mjs
```
If `git apply` refuses (someone touched the file), copy the reference file instead
(`cp docs/redesign/reference/engine/tree-layout.ts frontend/lib/tree-layout.ts`); the result is the same file. The
engine keeps every old export (`NODE_W`, `NODE_H`, `LANE_GAP` are the LEGACY values), so today's `TreeView.tsx`
compiles unchanged. The fixtures are plain `.mjs` files without TypeScript; they are `EXEMPT` from the static
rules (CONTRACTS §9.6) and are never imported by app code.

ENGINE.md "Results (fix round 4)" (harness 104 of 112 fixtures without issues, random-200 without crashes or
nondeterminism, the sweeps, about 15 ms for 600 people) hold for this file because `cmp` proves it is the file that
was measured; do not re-run random-200 or the sweeps (their scripts are not in the reference copy). Optional, to
see the engine's own pages (the harness writes, so run it from a temporary copy, never inside the repository):
```sh
T=$(mktemp -d)
cp -R docs/redesign/reference/engine/harness "$T/h" && cp docs/redesign/reference/engine/tree-layout.ts "$T/"
(cd "$T/h" && node run.mjs | grep -c 'Semua issues: {}')   # 104
(cd "$T/h" && node bench.mjs | tail -1)                    # "600": msMedian about 15
(cd "$T/h" && GEOM=full OUT="$T/full" node run.mjs > /dev/null)   # FULL positions in $T/full/
```
`$T/h/out/{fixture}-all.html`, `-lineage.html` and `-pedigree.html` show each fixture's layout (drawn the legacy
way; `$T/full/` under `GEOMETRY_FULL`). ENGINE.md "Shipping checklist" item 6 names the trees to look at: `rahman`,
`polygamy3`, `04-polygamy-4-wives`, `remarriage`, `n15-same-couple-married-twice`,
`02c-widow-remarries-with-children`, `n14b-man-divorces-then-marries-cousin`, `21-two-fathers` (Leluhur of Raka),
`cousins` (Leluhur) and `wide600`. Their known limits ("Rules that bite") are expected.

### 1.4 Acceptance
- `cmp frontend/lib/tree-layout.ts docs/redesign/reference/engine/tree-layout.ts` prints nothing.
- `cd frontend && node --experimental-strip-types --test lib/tree-layout.test.mjs` ends with `pass 479` and
  `fail 0` (about 2 s).
- `grep -n "harness" frontend/lib/tree-layout.test.mjs` prints only comment lines (no import).
- `npm run typecheck` passes.

### 1.5 Verify
```sh
cd frontend
node --experimental-strip-types --test lib/tree-layout.test.mjs 2>&1 | tail -8
npm test && npm run typecheck
```

## Task 2: Garis keturunan with co-parents and no islands; a fold belongs to a family and hides every descendant (Part A, commit 2)

### 2.1 What
1. DECISIONS §12.11-§12.14 for `lib/lineage.ts`, all of it in the `lib/lineage.ts` hunk of
   `docs/redesign/reference/engine/consumer-changes.patch` (whose result is
   `docs/redesign/reference/engine/harness/src/lineage.ts`): Garis keturunan includes co-parents and walks ancestors
   only through the parents each child is drawn under (rule P), so no line a viewer can open draws a card
   unconnected to the rest (§12.11, §12.13); Keturunan takes co-parents the same way and the default line starts
   from a founder by birth (§12.14); and the fold model the renderers share (§12.12-§12.14): a fold belongs to a
   family and hides every descendant, pending children are never folded or counted, the automatic folding is
   deterministic and earns its place, and fold pills never collide. Its exports (ENGINE.md "API"): `familyGraph`,
   `drawnParents` (the engine's rule P mirrored), `foldPartners` (spouses and drawn co-parents), `foldGraph`,
   `hiddenFor`, `foldFamilies`, `withStandIns`, `splitStandIns`, `autoFold`, `layoutObstacles`, `placeFoldPills`,
   `defaultRoot`, `rootFor`, `lineageSet`, `descendantSet`, `foldedFamilies`; types `FamilyGraph` (with
   `pendingEdges`), `FoldGraph` (with `parents` and `pending`), `FoldFamily`, `FoldStem`, `PillObstacle`, `FoldPill`.
2. DECISIONS §12.15 "Partners of protected people are never hidden by a fold" is newer than the hunk. Step 2
   replaces `hiddenFor` and changes no other line: it takes the people fold safety keeps in view as an optional third
   argument, `keep`, and never hides a partner of theirs (`FoldGraph.partners`: spouses and drawn co-parents), so the
   children they have together stay too. Harness `r15-grandfather-young-wife`: Kakek Darmo's line holds his young
   wife's parents (the root's partners' ancestors are in the line), and folding them hid her and their son and moved
   the root's family up a row (ENGINE.md "Known limits": 2 of 4,061 single folds of the default lines). Called
   without `keep`, the function is the reference's, so the interim renderer of Task 4 behaves as the reference's;
   Task 11's TreeView passes `keep`.
3. The reference suite: 25 tests (co-parents in the line, rule P on every child of every fixture, no card without a
   line, `foldPartners`, the §12.13 folds of Nadia, Ahmad, a founder, 07 and coparents, a fold that hides only the
   folded person's families (08, 12, r11), the harness pipeline agreeing, no islands over 7,455 openable lines of 314
   fixtures; for §12.14 every descendant folding (04, Haji Ismail), Keturunan with co-parents, a pending child, the
   automatic folding deterministic and earning its place, pills that never collide, the founder-by-birth root, and
   the sweep of every single fold with the kit's pill checks, again under FULL and COMPACT). Phase 02 adds two
   tests: several folds at once, as the automatic folding folds a whole generation (§12.13), and §12.15's partners
   (r15, and every single fold of every fixture's default line and of Semua).
4. The two app bugs it fixes are shown failing first (step 0): today's `lineageSet` follows spouse edges only
   (§12.11), and today's fold walk follows spouse edges only, so folding Ahmad on the public link leaves Budi and
   Citra visible (§12.12, lead ruling 8).

### 2.2 Where
`frontend/lib/lineage.ts`, `frontend/lib/lineage.test.mjs` (new), `frontend/lib/test-fixtures/lib.mjs` (new).

### 2.3 How
0. Before any change, run the reference suite against today's file and paste the summary into the PR description:
   ```sh
   LINEAGE_PATH=$PWD/frontend/lib/lineage.ts node --experimental-strip-types --test docs/redesign/reference/engine/lineage.test.mjs 2>&1 | grep -E "^(ℹ|#) (tests|pass|fail) "
   ```
   It reports `tests 25`, `pass 2` and `fail 23` (measured; ENGINE.md: the spouse-only rule fails 23 of 25).
1. Apply only the lineage hunk, then check it against the reference result:
   ```sh
   git apply --include=frontend/lib/lineage.ts docs/redesign/reference/engine/consumer-changes.patch
   cmp frontend/lib/lineage.ts docs/redesign/reference/engine/harness/src/lineage.ts   # prints nothing
   ```
   If `git apply` refuses (someone touched the file), copy the reference file instead; the result is the same file:
   ```sh
   cp docs/redesign/reference/engine/harness/src/lineage.ts frontend/lib/lineage.ts
   ```
2. Replace `hiddenFor` for §12.15. The block below replaces the function together with the doc comment directly
   above it (from that comment's `/**` line to the function's closing `}` in column 0); the interface `FoldFamily`
   below it, and every other line, stay as they are. The changed code: the parameter `keep: Iterable<number> = []`,
   the two lines that collect `stays` (the partners of everyone in `keep`), and `|| stays.has(id)` in the loop's
   first test.
   ```ts
   /**
    * Everyone a set of folds hides (DECISIONS §12.12-§12.15). Folding hides every
    * descendant: a person is hidden when one of the parents they are drawn under
    * (rule P) is folded or hidden, whoever their other parent is. So folding a
    * person hides the children of every family they head and everything below
    * them, while the family's parents stay; a family the folded person does not
    * head stays open, even when one of its parents is the folded person's
    * partner (a wife's child from before the marriage, drawn under her alone, or
    * a step-child): it is not a descendant. A secondary parent (a birth parent
    * beside adoptive ones) is no line, so it neither hides nor keeps a child. An
    * in-law (no parents in the view) is hidden only when every partner is hidden;
    * one with another visible partner stays beside that partner, and the
    * children they had with the hidden line are hidden (the fold above holds
    * them). A pending child (`FoldGraph.pending`, §8.7) is never hidden by a
    * fold: only when none of the parents it hangs from is left in view. Nobody
    * is hidden for having no visible child: a parent whose children are all
    * folded stays, joined to their partner through the stand-in child
    * (`foldFamilies`, `withStandIns`). The partners (`FoldGraph.partners`) of the
    * people in `keep`, the people fold safety keeps in view (the root couple, the
    * centred person's line, recently edited people), are never hidden (§12.15),
    * so the children they have together stay too (r15: folding the root's young
    * wife's parents keeps her beside the root).
    */
   export function hiddenFor(collapsed: Set<number>, fg: FoldGraph, keep: Iterable<number> = []): Set<number> {
     const hide = new Set<number>();
     if (collapsed.size === 0) return hide;
     const stays = new Set<number>();
     for (const k of keep) for (const p of fg.partners.get(k) ?? []) stays.add(p);
     let changed = true;
     while (changed) {
       changed = false;
       for (const id of fg.ids) {
         if (hide.has(id) || stays.has(id)) continue;
         const par = fg.drawn.get(id) ?? [];
         const partners = fg.partners.get(id) ?? [];
         const hit = par.length
           ? fg.pending.has(id)
             ? par.every((p) => hide.has(p))
             : par.some((p) => collapsed.has(p) || hide.has(p))
           : partners.length > 0 && partners.every((x) => hide.has(x));
         if (hit) {
           hide.add(id);
           changed = true;
         }
       }
     }
     return hide;
   }
   ```
   Then, from the repository root:
   ```sh
   git diff --no-index --numstat docs/redesign/reference/engine/harness/src/lineage.ts frontend/lib/lineage.ts
   ```
   It prints `10` and `4` before the paths (10 lines added, 4 removed) and exits 1, as `diff` does when files differ.
   Any other count means the block was not pasted exactly.
3. Copy the harness pipeline the reference suite imports, and the suite itself, with the imports fixed and the
   run-note header removed:
   ```sh
   sed 's#"\./src/lineage\.ts"#"../lineage.ts"#' docs/redesign/reference/engine/harness/lib.mjs > frontend/lib/test-fixtures/lib.mjs
   sed -e '/^\/\/   node --test/d' -e '/^\/\/   \/opt\//d' -e '/^\/\/ LINEAGE_PATH=/d' \
       -e '/fix4\/fold\/lineage\.before\.ts/d' -e '/fix4\/fold-r5\/lineage\.before\.ts/d' \
       -e 's#process.env.LINEAGE_PATH ?? "./harness/src/lineage.ts"#"./lineage.ts"#' \
       -e 's#\./harness/#./test-fixtures/#g' \
       -e 's#import { Fam, bigFamily } from#import { Fam, bigFamily, rng } from#' \
       docs/redesign/reference/engine/lineage.test.mjs > frontend/lib/lineage.test.mjs
   git diff --no-index --numstat docs/redesign/reference/engine/lineage.test.mjs frontend/lib/lineage.test.mjs
   ```
   The numstat prints `6` and `11` before the paths and exits 1: the six changed lines are the `fam.mjs` import
   (now with `rng`), the `scenarios.mjs` import, the `lib.mjs` import, the `LIN` import and the two `await import`
   lines of `test-fixtures/`; the five other removed lines are the run-note header. `test-fixtures/lib.mjs` is the
   harness's port of TreeView's pipeline (`treeViewPipeline`, `pillSize`, `chipObstacles`; ENGINE.md "Shipping
   checklist" item 3); it imports the app's `../lineage.ts` and `../tree-layout.ts`, only the tests import it, and it
   is `EXEMPT` like the other fixtures. Then append exactly this block at the end of `frontend/lib/lineage.test.mjs`,
   after one blank line (it uses the reference file's helpers `idOf`, `lineOf`, `layLine`, `hangsFrom`, `sorted`,
   `scenario`, `sub`, `foldView`, `linesOf`, `joined`, `rowOf`, `randomTrees`, the imports `rng`, `scenarios`,
   `rahmanRedacted`, `computeTreeLayout`, and `LIN`, `familyGraph`, `defaultRoot`, `lineageSet`):
   ```js
   // ---- Phase 02 additions (docs/redesign/02-tree.md, Task 2): several folds at once, as the automatic folding folds a
   // whole generation (DECISIONS §12.13, with the reference helpers foldView, linesOf and joined above); and DECISIONS
   // §12.15, which is newer than the reference: the partners of the people fold safety keeps in view are never hidden.

   test("§12.13 several folds at once (as auto-fold folds a level): no card loses its line, every folded pair stays joined", () => {
     const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f]];
     const r = rng(11);
     let n = 0;
     for (const [id, f] of fixtures)
       for (const view of ["semua", "garis"]) {
         if (view === "garis" && defaultRoot(familyGraph(f.people, f.rels)) == null) continue;
         const open = foldView(f, [], { view });
         const lined = linesOf(open.L);
         const heads = [...open.V].filter((p) => (open.fg.children.get(p) ?? []).some((c) => open.V.has(c)));
         for (let t = 0; t < 6; t++) {
           const folds = heads.filter(() => r() < 0.3);
           if (folds.length < 2) continue;
           n++;
           const v = foldView(f, folds, { view });
           const now = linesOf(v.raw);
           for (const x of v.shown) if (lined.has(x)) assert.ok(now.has(x), `${id} ${view}: folds ${folds}: ${x} keeps a line`);
           for (const fam of v.families)
             if (fam.parents.length === 2) assert.ok(joined(v.raw, ...fam.parents), `${id} ${view}: folds ${folds}: ${fam.parents} stay joined`);
         }
       }
     assert.ok(n > 500, `${n} fold sets`);
   });

   const { keepOpen } = await import("./tree-layout.ts");

   test("§12.15 partners of the people fold safety keeps in view are never hidden: r15, folding the young wife's parents keeps her and her child beside Kakek Darmo", (t) => {
     const f = scenario("r15-grandfather-young-wife");
     const [darmo, istri, anak, pak] = ["Kakek Darmo", "Istri Muda", "Anak Kakek muda", "Pak Besan Muda"].map((n) => idOf(f, n));
     const { root, set } = lineOf(f);
     assert.equal(root, darmo);
     const fg = LIN.foldGraph(familyGraph(...sub(f, set)));
     const collapsed = new Set([pak]);
     assert.ok(LIN.hiddenFor(collapsed, fg).has(istri), "without fold safety the fold hides her: she descends from Pak Besan Muda");
     const hidden = LIN.hiddenFor(collapsed, fg, keepOpen(f.rels, [root]));
     assert.ok(!hidden.has(istri) && !hidden.has(anak), "the root's wife and their child stay");
     const shown = new Set([...set].filter((x) => !hidden.has(x)));
     const L = computeTreeLayout(...LIN.withStandIns(...sub(f, shown), LIN.foldFamilies(collapsed, hidden, shown, fg)));
     assert.ok(joined(L, darmo, istri), "she stays joined to Kakek Darmo");
     assert.deepEqual(hangsFrom(L, anak), sorted(darmo, istri));
     const open = layLine(f, set);
     for (const x of L.nodes) assert.equal(x.row, rowOf(open, x.id), `${x.person.name} keeps its row`);
     // every single fold in every fixture's default line and in Semua, fold safety keeping the root's line (keepOpen of
     // the root): no partner of a kept person is hidden, and in the line the root keeps its row
     const count = { garis: 0, semua: 0 };
     for (const [id, fx] of [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ...randomTrees()]) {
       const g = familyGraph(fx.people, fx.rels);
       const r = defaultRoot(g);
       if (r == null) continue;
       const keep = keepOpen(fx.rels, [r]);
       for (const view of ["garis", "semua"]) {
         const V = view === "garis" ? lineageSet(g, r) : new Set(fx.people.map((p) => p.id));
         const vfg = LIN.foldGraph(familyGraph(...sub(fx, V)));
         const stays = new Set([...keep].flatMap((k) => vfg.partners.get(k) ?? []));
         const row0 = view === "garis" ? rowOf(layLine(fx, V), r) : null;
         for (const p of V) {
           if (!(vfg.children.get(p) ?? []).some((c) => V.has(c))) continue;
           count[view]++;
           const folded = new Set([p]);
           const hid = LIN.hiddenFor(folded, vfg, keep);
           assert.deepEqual([...stays].filter((x) => hid.has(x)), [], `${id} ${view}: folding ${p} hides a partner of a kept person`);
           if (view === "semua") continue;
           const kept = new Set([...V].filter((x) => !hid.has(x)));
           const L2 = computeTreeLayout(...LIN.withStandIns(...sub(fx, kept), LIN.foldFamilies(folded, hid, kept, vfg)));
           assert.equal(rowOf(L2, r), row0, `${id}: folding ${p} moves the root`);
         }
       }
     }
     t.diagnostic(`${count.garis} single folds in the default lines, ${count.semua} in Semua`);
   });
   ```
   The §12.15 test passes `keepOpen` of the root as the fold-safety set, the root couple and their line, as Task
   11's TreeView does. The documented limit stays as it is (§12.12: a child drawn under an in-law and that in-law's
   own partner, harness `gen2-7004`).

### 2.4 Acceptance
- Step 0's summary is in the PR description: `tests 25`, `pass 2`, `fail 23`. Step 1's `cmp` printed nothing; the
  numstat of step 2 printed `10` and `4`, that of step 3 `6` and `11`.
- `cd frontend && node --experimental-strip-types --test lib/lineage.test.mjs` ends with `pass 27` and `fail 0`
  (about a minute on Node 25 and on Node 22): the 25 reference tests by their names ("§12.11 unmarried co-parents stand
  in the line beside their partner" … "§12.14 fold pills never collide over every single fold, FULL and COMPACT
  (the kit's checks)") and the 2 above. Its diagnostic lines read, after their `ℹ` or `#`, exactly:
  - `622 views, 231 auto-folded, 0 depend on the order people arrive in`
  - `231 auto-folded views, 637 visible folds, 0 that gain nothing`
  - `314 fixtures, 7455 lines, 0 islands, 162 lines differ from the all-parent walk (0 default lines)`
  - `{"folds":11604,"pills":12463,"keepsDescendant":0,"hidesOther":0,"lessThanRepo":10,"lineLost":0,"parentsMoved":0,"coparentsApart":0,"garisRowsMoved":91,"semuaRowsMoved":3434,"semuaFoldedMoved":1021,"pillInSlot":3}`
  - `full {"folds":11604,"pills":12463,"pillInSlot":2}` and `compact {"folds":11604,"pills":12463,"pillInSlot":4}`
  - `4061 single folds in the default lines, 7543 in Semua`

  These are ENGINE.md's numbers ("Results (fix round 4)", "Known limits"): 1,021 Semua folds move the folded
  family's rows (§12.14's documented limit), and 3, 2 and 4 pills follow their family's line into the stand-in's
  slot.
- `grep -n "^export function" frontend/lib/lineage.ts` lists, in this order, `familyGraph`, `drawnParents`,
  `foldPartners`, `foldGraph`, `hiddenFor`, `foldFamilies`, `withStandIns`, `splitStandIns`, `autoFold`,
  `layoutObstacles`, `placeFoldPills`, `defaultRoot`, `rootFor`, `lineageSet`, `descendantSet`, `foldedFamilies`.
- The tests bite (try each, then undo it; never commit it; all measured):
  - in `lineageSet`, `drawnAncestorsOf(g, couple)` changed to `ancestorsOf(g, couple)` fails "§12.13 no islands: …";
  - in `foldGraph`, `partners: foldPartners(g)` changed to `partners: g.spouses` fails "§12.13 folding a founder hides
    the in-laws of the hidden line …", "§12.13 several folds at once …" and "§12.14 the fold sweep: …";
  - in `hiddenFor`, `if (hide.has(id) || stays.has(id)) continue;` changed to `if (hide.has(id)) continue;` fails
    "§12.15 partners of the people fold safety keeps in view are never hidden: …".
- `npm test` and `npm run typecheck` pass.

### 2.5 Verify
```sh
cd frontend
node --experimental-strip-types --test lib/lineage.test.mjs 2>&1 | tail -8
npm test && npm run typecheck
```

## Task 3: `lib/ranks.ts` and `lib/gates.ts` (Part A, commit 3)

### 3.1 What
`layoutRanks()` turns the server's `marriage_rank`, `sibling_rank` and `coparents` (phase 01, §11.13) into the
engine's `options.ranks`. `GATES` holds the three data gates of §11.3 item 7, all off.

### 3.2 Where
`frontend/lib/ranks.ts`, `frontend/lib/ranks.test.mjs`, `frontend/lib/gates.ts` (all new).

### 3.3 How
`frontend/lib/ranks.ts`:
```ts
import type { Coparent, Person, Relationship } from "./types";
import type { LayoutRanks } from "./tree-layout.ts";

/**
 * The engine's ranks (DECISIONS §11.13) from the server's fields: each spouse edge's `marriage_rank`
 * ({personId: n}), each person's `sibling_rank`, and the `coparents` entries (marriages that redaction turned into
 * co-parent links). Fields the payload lacks are left out; an empty object lets the engine order by dates.
 */
export function layoutRanks(p: { people: Person[]; relationships: Relationship[]; coparents?: Coparent[] }): LayoutRanks {
  const out: LayoutRanks = {};
  const marriageRank: Record<number, Record<number, number>> = {};
  for (const r of p.relationships)
    if (r.type === "spouse" && r.marriage_rank && Object.keys(r.marriage_rank).length) marriageRank[r.id] = r.marriage_rank;
  if (Object.keys(marriageRank).length) out.marriageRank = marriageRank;
  const siblingRank: Record<number, number> = {};
  for (const x of p.people) if (x.sibling_rank != null) siblingRank[x.id] = x.sibling_rank;
  if (Object.keys(siblingRank).length) out.siblingRank = siblingRank;
  if (p.coparents?.length)
    out.coparents = p.coparents.map((c) => ({ person_a: c.person_a, person_b: c.person_b, marriage_rank: c.marriage_rank }));
  return out;
}
```
`frontend/lib/gates.ts`:
```ts
/** Data gates of DECISIONS §11.3 item 7: a mark draws, and its legend row shows, only after its K commit ships.
 * Phase 08 sets each to true (asuh after K4, kembar after K14 + K15, placeholderPerson after K17). The divorce
 * mark has no gate (K2 shipped in phase 01). Phase 05 adds `kinAffinal`. */
export const GATES = { asuh: false, kembar: false, placeholderPerson: false };
```
`frontend/lib/ranks.test.mjs`:
```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutRanks } from "./ranks.ts";
import { computeTreeLayout, GEOMETRY_FULL, GEOMETRY_COMPACT } from "./tree-layout.ts";
import { rahmanRedacted } from "./test-fixtures/scenarios.mjs";

/** The redacted Rahman payload as the server sends it: ranks on the rows, coparents at the top level. */
function payload() {
  const { f, ranks } = rahmanRedacted();
  const people = f.people.map((p) => ({ ...p, sibling_rank: ranks.siblingRank[p.id] ?? null }));
  const relationships = f.rels.map((r) => (ranks.marriageRank[r.id] ? { ...r, marriage_rank: ranks.marriageRank[r.id] } : { ...r }));
  return { people, relationships, coparents: ranks.coparents, ranks };
}

test("§11.13 layoutRanks builds the engine's ranks from marriage_rank, sibling_rank and coparents", () => {
  const { people, relationships, coparents, ranks } = payload();
  assert.deepEqual(layoutRanks({ people, relationships, coparents }), ranks);
});

test("§11.13 the redacted Rahman payload keeps its order under both presets", () => {
  const { people, relationships, coparents } = payload();
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const L = computeTreeLayout(people, relationships, { geometry, ranks: layoutRanks({ people, relationships, coparents }) });
    const x = (n) => L.nodes.find((m) => m.person.name === n).x;
    assert.ok(x("Nadia") < x("Ahmad Rahman") && x("Ahmad Rahman") < x("Rina"), "Nadia left of Ahmad, Rina right");
    assert.ok(x("Budi") < x("Citra") && x("Eka") < x("Fajar"), "Budi before Citra, Eka before Fajar");
  }
});

test("layoutRanks without server fields is empty, so the engine orders by dates", () => {
  assert.deepEqual(layoutRanks({ people: [], relationships: [] }), {});
  assert.deepEqual(layoutRanks({ people: [{ id: 1, name: "A", sibling_rank: null }], relationships: [], coparents: [] }), {});
});
```
If phase 01 named a field differently from CONTRACTS §4 (`Relationship.marriage_rank`, `Person.sibling_rank`,
`Coparent`), stop and report it; do not rename here.

### 3.4 Acceptance
- `node --experimental-strip-types --test lib/ranks.test.mjs` ends with `pass 3`, `fail 0`.
- `npm test` and `npm run typecheck` pass.

### 3.5 Verify
```sh
cd frontend && node --experimental-strip-types --test lib/ranks.test.mjs && npm test && npm run typecheck
```

## Task 4: Today's renderer on engine v2 (Part A, commit 4)

### 4.1 What
Until Part C2 replaces it, `TreeView.tsx` draws engine v2's marks through `consumer-changes.patch`: the "=" couples
and brackets, co-parent brackets, reference cards with the §12.12 tap (select, then centre the real card), the
order chip, the adoption ring, members' `privateMarks`, and the fold model of `lib/lineage.ts` as Task 2 left it
(§12.13 and §12.14: stand-in children, every descendant folds, one "N anak" pill per folded family placed by
`placeFoldPills`, the automatic folding of `autoFold`, Keturunan through `descendantSet`, the default line from a
founder by birth; pending children, which the page merges into the people with `_pending`, are never folded or
counted). This task adds what the patch leaves out: the server's ranks (`coparents` prop, `layoutRanks`), and the
three callers pass `privateMarks` and `coparents`. The patched TreeView calls `hiddenFor` without a fold-safety set
and, when the viewer opens a fold, switches to manual folds as today; Task 11 adds §12.15's half (the fold-safety
set, and the automatic folding run again when a fold opens). Do not change them here.

### 4.2 Where
`frontend/components/tree-view/TreeView.tsx`, `frontend/app/globals.css`, `frontend/lib/i18n.tsx` (by the patch);
`frontend/app/trees/[treeId]/page.tsx`, `frontend/components/share/ShareView.tsx`,
`frontend/app/trees/[treeId]/print/page.tsx`.

### 4.3 How
1. `git apply --exclude=frontend/lib/lineage.ts docs/redesign/reference/engine/consumer-changes.patch` (see "Rules
   that bite in Part A" for a conflict). The patched `TreeView.tsx` imports the fold model from `@/lib/lineage`
   (`foldGraph`, `hiddenFor`, `foldFamilies`, `withStandIns`, `splitStandIns`, `autoFold`, `placeFoldPills`,
   `descendantSet`) and keeps no copy of the walk, the candidate choice or the pill placement.
2. In `TreeView.tsx`:
   - import `Coparent` with the other types from `@/lib/types` and `layoutRanks` from `@/lib/ranks`;
   - add `coparents?: Coparent[];` as the last member of `interface Props` and `coparents,` as the last name in the
     destructuring of `TreeView`'s props;
   - directly below the line `const graph = useMemo(() => familyGraph(people, relationships), [people,
     relationships]);` add `const ranks = useMemo(() => layoutRanks({ people, relationships, coparents }), [people,
     relationships, coparents]);`;
   - pass `{ ranks }` as the options argument of the file's three `computeTreeLayout` calls (in the `openLayout`
     memo, in the `layout` option of the `autoFold` call inside the `autoFolded` memo, and in the `{ layout, stems }`
     memo), and add `ranks` to the dependency array of each of those three `useMemo` calls; `computePedigreeLayout`
     takes no ranks.
3. Callers:
   - `app/trees/[treeId]/page.tsx`: where phase 01 reads `api.getGraph(treeId)`, keep the response's `coparents` in
     state (`const [coparents, setCoparents] = useState<Coparent[]>([])`, set with the people) and pass
     `coparents={coparents}` and `privateMarks={canEdit}` to `<TreeView>`.
   - `components/share/ShareView.tsx`: pass `coparents={share.coparents ?? []}` and `privateMarks={false}`.
   - `app/trees/[treeId]/print/page.tsx`: pass `coparents` from its `api.getGraph` response (same state pattern)
     and `privateMarks={canOrder}` (Owner or Editor; the variable exists).

### 4.4 Acceptance
- `grep -n "foldGraph\|layoutRanks\|{ ranks }" frontend/components/tree-view/TreeView.tsx` prints the imports, the
  `ranks` memo and the three calls; `grep -n "function hiddenFor" frontend/components/tree-view/TreeView.tsx` prints
  nothing; `grep -n "privateMarks" frontend/app/trees/\[treeId\]/page.tsx frontend/components/share/ShareView.tsx frontend/app/trees/\[treeId\]/print/page.tsx`
  prints one line per file.
- `npm test`, `npm run typecheck` and `QA_PHASE=02 npm run qa` pass (`Gate passed.`).
- On the QA stack (`npm run qa:stack`), `http://127.0.0.1:3200/share/contoh-rahman`: Nadia stands left of Ahmad
  Rahman, Rina right; Budi and Citra hang from a co-parent bracket under Ahmad and Nadia (no "=" between them, no
  order chip on Ahmad–Rina, no "angkat"). Folding Ahmad with his card's chevron hides Budi, Citra, Eka, Fajar, Gita
  and Hana; Nadia and Rina stay where they were, each still joined to Ahmad, with a "2 anak" pill under each pair
  (DECISIONS §12.13, the reference test "§12.13 folding Ahmad hides Budi and Citra …"). Opening it, then folding
  Nadia, hides Budi, Citra, Gita and Hana and keeps Nadia beside Ahmad with "2 anak" 12 px below their co-parent join
  (the reference test "§12.13 folding Nadia on the public link …").

### 4.5 Verify
```sh
cd frontend
npm test && npm run typecheck
QA_PHASE=02 npm run qa            # last line "Gate passed."
```

---

## Part B: Drawing libraries

- **Depends on:** Part A merged.
- **Branch:** `redesign/02-tree-draw`.
- **Files touched:** new: `frontend/lib/{tree-words,textmetrics,card-fit,tree-lines}.ts`,
  `frontend/lib/{tree-words,card-fit,card-fit.kit,tree-lines,tree-camera}.test.mjs`,
  `frontend/components/tree-view/camera.ts`. Nothing else changes.
- **Size:** M (1 day), 4 commits.
- **What does not change here:** no screen. Part B writes the pure modules Parts C1 and C2 draw with, each proved by
  its tests. No component imports them yet.

**Read (Part B):** CONTRACTS §4 (rows `lib/card-fit.ts`, `lib/tree-lines.ts`, `lib/tree-words.ts`), §5.3
(`camera.ts`), §9.6 (static rows `card-fit`, `tree-lines`); DECISIONS §4.6-§4.8, §8.2-§8.6, §8.9, §11.3-§11.6,
§12.1-§12.5, §12.12, §12.13, §12.14 ("Pending children", "Fold pills never collide");
`docs/redesign/reference/kit/tree-draw.mjs` (functions `yearsTextWidth`, `fitYearsLine`, `nodeModel`, `andaTabRect`,
`casingModel`, `segmentPieces`, `findCrossings`, `prep`, `patchSeg`, `lineRuns`),
`docs/redesign/reference/kit/tools/fit.test.mjs`, `docs/redesign/reference/kit/TREE-STYLE.md` (section 4: chip and
pill placement, "No chip, tab or pill covers a line that is not its own"),
`docs/redesign/reference/kit/textmetrics.json`; `lib/lineage.ts` (`FoldFamily`, `FoldStem`, `splitStandIns`,
`PillObstacle`, `FoldPill`, `placeFoldPills`) and ENGINE.md "Pills"; spec-editor §3.1-§3.6 and §11.2-§11.4 with the
voids of DECISIONS §11.1.

**Rules that bite in Part B**
- The code blocks below are the modules, verified against the reference tests and `tsc --strict`. Create each file
  with exactly that content; a change you need is a finding for the PR description, not an edit.
- The kit draws in screen space with literal colours; the app draws in world space with classes. So the ports
  keep the kit's logic and numbers and drop its styles: `cardModel` returns tones (`"soft"`, `"muted"`,
  `"pending"`) that `tree.css` maps to tokens (Part C1), and the path patch's half-length is in screen px for
  `--inv-k` to scale.
- `lib/tree-lines.ts` is new logic (the kit has no layout-to-scene step): its segment ids (`couple:{low}:{high}`,
  `union:…`, `refcouple:…`, `stem:{family}`, `bar:{family}:{i}`, `drop:{family}:{child}`, `ref:{family}:{person}`,
  `ghost:{i}`, a folded family's `stem:fold:{parents}`, and `stem:fold:{parents}:1`, `:2` for the bar and the drop
  of a pill in the stand-in's slot), its group names (`family:{key}`, `couple:{low}:{high}`,
  `ghost:{i}`, `fold:{parents}`), its chip keys (`chip:couple:…`, `chip:adopted:…`, `chip:pending:…`) and pill keys
  (`fold:{parents}`, `{parents}` = `FoldFamily.key`) are the keys React and the motion of Part D2 use. Never rename
  them. Folding itself (who hides, the stand-in children) and the pills' places (`placeFoldPills`) are
  `lib/lineage.ts`'s (Part A); `lib/tree-lines.ts` sizes the pills, keeps them clear of its chips and draws their
  lines.

## Task 5: `lib/tree-words.ts` (Part B, commit 1)

### 5.1 What
Every string the tree draws or announces, in Indonesian and English, without the i18n runtime (CONTRACTS §4,
§7.1): card words, the fit cascade's words, screen-reader phrases (with the gender words of spec-editor §11.2),
chips, the fold pill, the Leluhur placeholders, the 15 legend labels of §8.9 in order, the zoom bar, the rail
decade, the view names and the canvas sentences.

### 5.2 Where
`frontend/lib/tree-words.ts`, `frontend/lib/tree-words.test.mjs` (new).

### 5.3 How
`frontend/lib/tree-words.ts`:
```ts
import type { Locale } from "./locale.ts";

/** The words of the years-line fit cascade (DECISIONS §12.2): step 2 drops `andaSuffix` from the end of a relation
 * word; steps 3 and 4 replace `shorten[0]` and `shorten[1]` when they are the whole line. */
export interface FitWords {
  andaSuffix: string | null;
  shorten: [string, string][];
}

export type LegendKey =
  | "descent" | "couple" | "divorce" | "widowed" | "coparent" | "adopted" | "raised" | "twins" | "deceased"
  | "gender" | "pending" | "placeholder" | "unknownPerson" | "reference" | "path";

export type ViewKey = "lineage" | "all" | "ancestors" | "descendants";

/** Every string the tree draws or announces (DECISIONS §8, §12.1-§12.3). Templates use {name}-style holes. */
export interface TreeWords {
  redactedLiving: string;
  pending: string;
  archived: string;
  unknownPerson: string;
  shownElsewhere: string;
  you: string;
  fit: FitWords;
  aria: { deceased: string; pending: string; redactedLiving: string; unknownPerson: string; reference: string; you: string; male: string; female: string };
  slot: { pendingEdit: string; centred: string; claimed: string; archived: string };
  chip: { marriageNo: string; rujuk: string; rujukYear: string; until: string; divorce: string; divorceNoYear: string; adopted: string; raised: string; twins: string; pending: string; approved: string; join: string };
  fold: { children: string; child: string; open: string };
  placeholder: { father: string; mother: string };
  legend: { title: string; button: string; close: string; rows: Record<LegendKey, string> };
  zoom: { toolbar: string; zoomIn: string; zoomOut: string; fitAll: string; toMe: string; tooBig: string; readout: string };
  rail: { decade: string };
  views: Record<ViewKey, string>;
  /** The name of the view switch (a radiogroup): "Tampilan". */
  viewsLabel: string;
  canvas: { label: string; describe: string; selected: string; selectedChild: string; and: string; view: string };
}

const ID: TreeWords = {
  redactedLiving: "Masih hidup",
  pending: "Usulan",
  archived: "Diarsipkan",
  unknownPerson: "Belum diketahui",
  shownElsewhere: "sudah tampil",
  you: "Anda",
  fit: { andaSuffix: " Anda", shorten: [["wafat, tahun belum diisi", "wafat"], ["tahun belum diisi", "belum diisi"]] },
  aria: {
    deceased: "sudah wafat",
    pending: "usulan, menunggu persetujuan",
    redactedLiving: "masih hidup",
    unknownPerson: "belum diketahui",
    reference: "{name}, sudah tampil di tempat lain. Ketuk untuk menuju.",
    you: "Anda: ",
    male: "laki-laki",
    female: "perempuan",
  },
  slot: { pendingEdit: "usulan perubahan menunggu", centred: "pusat tampilan", claimed: "Akun keluarga terhubung", archived: "diarsipkan" },
  chip: {
    marriageNo: "ke-{n}", rujuk: "rujuk", rujukYear: "rujuk {year}", until: "hingga {year}", divorce: "cerai {year}",
    divorceNoYear: "cerai", adopted: "angkat", raised: "asuh", twins: "kembar", pending: "Usulan", approved: "Disetujui", join: " · ",
  },
  fold: { children: "{n} anak", child: "1 anak", open: "{text}, buka" },
  placeholder: { father: "Ayah belum diisi", mother: "Ibu belum diisi" },
  legend: {
    title: "Keterangan",
    button: "Keterangan",
    close: "Tutup",
    rows: {
      descent: "Garis keturunan",
      couple: "Menikah",
      divorce: "Bercerai",
      widowed: "Pernikahan berakhir karena wafat",
      coparent: "Orang tua bersama, tanpa garis pernikahan",
      adopted: "Anak angkat",
      raised: "Anak asuh",
      twins: "Kembar",
      deceased: "Sudah wafat (bingkai ganda)",
      gender: "Laki-laki kotak, perempuan bulat, belum diisi belah ketupat",
      pending: "Usulan, menunggu persetujuan",
      placeholder: "Belum diisi",
      unknownPerson: "Belum diketahui siapa",
      reference: "Sudah tampil di tempat lain",
      path: "Jalur orang terpilih",
    },
  },
  zoom: {
    toolbar: "Perbesaran", zoomIn: "Perbesar", zoomOut: "Perkecil", fitAll: "Lihat semua", toMe: "Ke Anda",
    tooBig: "Pohon terlalu besar untuk ditampilkan sekaligus. Gunakan Cari untuk pindah ke seseorang.", readout: "{n}%",
  },
  rail: { decade: "{d}-an" },
  views: { lineage: "Garis keturunan", all: "Semua", ancestors: "Leluhur", descendants: "Keturunan" },
  viewsLabel: "Tampilan",
  canvas: {
    label: "Pohon keluarga {tree}",
    describe: "Gunakan panah untuk berpindah antar orang. Enter untuk memilih.",
    selected: "Dipilih: {name}.",
    selectedChild: "Dipilih: {name}, anak {parents}.",
    and: " dan ",
    view: "Tampilan: {view}, {n} orang.",
  },
};

const EN: TreeWords = {
  redactedLiving: "Living",
  pending: "Proposal",
  archived: "Archived",
  unknownPerson: "Not known",
  shownElsewhere: "already shown",
  you: "You",
  fit: { andaSuffix: null, shorten: [] },
  aria: {
    deceased: "deceased",
    pending: "proposal, waiting for approval",
    redactedLiving: "living",
    unknownPerson: "not known",
    reference: "{name}, already shown elsewhere. Tap to go there.",
    you: "You: ",
    male: "male",
    female: "female",
  },
  slot: { pendingEdit: "proposed change waiting", centred: "centre of the view", claimed: "Family account linked", archived: "archived" },
  chip: {
    marriageNo: "no. {n}", rujuk: "remarried", rujukYear: "remarried {year}", until: "until {year}", divorce: "divorced {year}",
    divorceNoYear: "divorced", adopted: "adopted", raised: "fostered", twins: "twins", pending: "Proposal", approved: "Approved", join: " · ",
  },
  fold: { children: "{n} children", child: "1 child", open: "{text}, open" },
  placeholder: { father: "Father not added yet", mother: "Mother not added yet" },
  legend: {
    title: "Key",
    button: "Key",
    close: "Close",
    rows: {
      descent: "Line of descent",
      couple: "Married",
      divorce: "Divorced",
      widowed: "Marriage ended by death",
      coparent: "Parents together, without a marriage line",
      adopted: "Adopted child",
      raised: "Foster child",
      twins: "Twins",
      deceased: "Deceased (double frame)",
      gender: "Men square, women round, not yet filled in diamond",
      pending: "Proposal, waiting for approval",
      placeholder: "Not filled in yet",
      unknownPerson: "Not known who",
      reference: "Already shown elsewhere",
      path: "Path of the selected person",
    },
  },
  zoom: {
    toolbar: "Zoom", zoomIn: "Zoom in", zoomOut: "Zoom out", fitAll: "Show all", toMe: "To you",
    tooBig: "The tree is too big to show at once. Use Search to go to someone.", readout: "{n}%",
  },
  rail: { decade: "{d}s" },
  views: { lineage: "Family line", all: "Everyone", ancestors: "Ancestors", descendants: "Descendants" },
  viewsLabel: "View",
  canvas: {
    label: "Family tree {tree}",
    describe: "Use the arrow keys to move between people. Enter selects.",
    selected: "Selected: {name}.",
    selectedChild: "Selected: {name}, child of {parents}.",
    and: " and ",
    view: "View: {view}, {n} people.",
  },
};

/** The tree's words in `locale` (Indonesian unless "en"). Pure: no i18n runtime, so server components can use it. */
export function treeWords(locale: Locale): TreeWords {
  return locale === "en" ? EN : ID;
}

/** Fills {holes} in a template: wordFill("ke-{n}", { n: 2 }) === "ke-2". Unknown holes stay as written. */
export function wordFill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
```
`frontend/lib/tree-words.test.mjs`:
```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { treeWords, wordFill } from "./tree-words.ts";

const leaves = (o, path = []) =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? leaves(v, [...path, k]) : [[[...path, k].join("."), v]]));

test("both locales have the same keys, and every string is non-empty", () => {
  const id = leaves(treeWords("id")), en = leaves(treeWords("en"));
  assert.deepEqual(id.map(([k]) => k), en.map(([k]) => k));
  for (const [k, v] of [...id, ...en]) if (typeof v === "string") assert.ok(v.length > 0 || k.endsWith("join"), k);
});

test("Indonesian words are DECISIONS' words (§8.9 legend order, §12.1 reference card, §8.6 toast)", () => {
  const w = treeWords("id");
  assert.deepEqual(Object.values(w.legend.rows), [
    "Garis keturunan", "Menikah", "Bercerai", "Pernikahan berakhir karena wafat", "Orang tua bersama, tanpa garis pernikahan",
    "Anak angkat", "Anak asuh", "Kembar", "Sudah wafat (bingkai ganda)", "Laki-laki kotak, perempuan bulat, belum diisi belah ketupat",
    "Usulan, menunggu persetujuan", "Belum diisi", "Belum diketahui siapa", "Sudah tampil di tempat lain", "Jalur orang terpilih",
  ]);
  assert.equal(wordFill(w.aria.reference, { name: "Gita" }), "Gita, sudah tampil di tempat lain. Ketuk untuk menuju.");
  assert.equal(w.zoom.tooBig, "Pohon terlalu besar untuk ditampilkan sekaligus. Gunakan Cari untuk pindah ke seseorang.");
  assert.equal(wordFill(w.chip.marriageNo, { n: 1 }) + w.chip.join + wordFill(w.chip.until, { year: 2015 }), "ke-1 · hingga 2015");
  assert.equal(wordFill(w.fold.children, { n: 12 }), "12 anak");
  assert.equal(wordFill(w.rail.decade, { d: 1940 }), "1940-an");
  assert.equal(treeWords("xx").legend.title, "Keterangan", "anything but en is Indonesian");
});

test("wordFill fills holes and leaves unknown ones", () => {
  assert.equal(wordFill("{a} & {b}", { a: "Mbah Kakung", b: "Mbah Putri" }), "Mbah Kakung & Mbah Putri");
  assert.equal(wordFill("{x}", {}), "{x}");
});
```
The English column is this plan's translation where DECISIONS gives none (Appendix 1); the English of the six
keys `tree.sameAs`, `tree.sameAsAria`, `tree.adopted`, `tree.marriageNo`, `tree.rujuk`, `tree.rujukYear` that
`consumer-changes.patch` added is kept. Those six i18n keys are deleted in Task 14, when nothing reads them.

### 5.4 Acceptance
- `node --experimental-strip-types --test lib/tree-words.test.mjs`: `pass 3`, `fail 0`.
- `grep -n "^import.*i18n" frontend/lib/tree-words.ts` prints nothing (no i18n runtime; the file's comments may name
  it).

### 5.5 Verify
```sh
cd frontend && node --experimental-strip-types --test lib/tree-words.test.mjs && npm run typecheck
```

## Task 6: `lib/textmetrics.ts` and `lib/card-fit.ts` (Part B, commit 2)

### 6.1 What
The port of the kit's fit functions (DECISIONS §12.2, §12.3, §12.12): `fitYearsLine`, `yearsTextWidth`,
`andaTabRect`, `TEXT_COLUMN`, `YEARS_ICON`, with `metrics` replaced by `measure: Measure`; `tableMeasure` (the
kit's DOM-measured table as a TypeScript constant) and `canvasMeasure()` (the real font in the browser); and
`cardModel`, the port of the kit's `nodeModel` without literal styles: words, tones, the lead icon, the state slot,
`aria-label`, `title`, the "Anda" tab, the frame kind and the selected flag (never on a reference card, §12.12).
One addition to the kit: given the stored gender, the `aria-label` names it after the name ("Ahmad Rahman,
laki-laki, lahir 1965"), because the glyph's shape is the only visual cue (spec-editor §11.2, §11.4; Appendix 1).

### 6.2 Where
`frontend/lib/textmetrics.ts` (generated), `frontend/lib/card-fit.ts`, `frontend/lib/card-fit.test.mjs` (new).

### 6.3 How
1. Generate `lib/textmetrics.ts` from the JSON (Node cannot import JSON in tested modules, CONTRACTS §4):
   ```sh
   cd frontend
   node -e '
   const m = require("../docs/redesign/reference/kit/textmetrics.json");
   const head = "// Generated from docs/redesign/reference/kit/textmetrics.json (DECISIONS §12.2, §12.12). Advance widths in px:\n// years = 14 px weight 500, chip = 14 px weight 600, name = 16 px weight 700; tabular figures; no letter-spacing.\n// \"n\" is the width used for a character the table lacks. Regenerate with the command in docs/redesign/02-tree.md Task 6.\n";
   process.stdout.write(head + "export const TEXT_METRICS: Readonly<Record<\"years\" | \"chip\" | \"name\", Readonly<Record<string, number>>>> = " + JSON.stringify({ years: m.years, chip: m.chip, name: m.name }) + ";\n");
   ' > lib/textmetrics.ts
   ```
2. `frontend/lib/card-fit.ts`:

```ts
import { TEXT_METRICS } from "./textmetrics.ts";
import { wordFill, type FitWords, type TreeWords } from "./tree-words.ts";

/** Width in px of `text` as the tree draws it: 500 and 600 = the years-line style (14 px, letter-spacing 0.01em
 * included), 700 = the card name (16 px, no letter-spacing). */
export type Measure = (text: string, weight: 500 | 600 | 700) => number;

/** 0.01em letter-spacing of the years line at 14 px, added after every character. */
export const YEARS_LETTER_SPACING = 0.14;
/** Text column of a card's name and years line (DECISIONS §8.2): FULL 128 px, COMPACT 96 px. */
export const TEXT_COLUMN = { full: 128, compact: 96 } as const;
/** An icon in the years line (state slot or lead icon) takes 16 px + a 4 px gap. */
export const YEARS_ICON = 20;
/** Card padding left and right per preset (DECISIONS §8.2); the text column is w - 2 * pad - 32 (glyph 24 + gap 8). */
export const CARD_PAD_X = { full: 12, compact: 10 } as const;
/** An academic suffix after ", " (DECISIONS §4.8). */
export const SUFFIX_RE = /,\s*((?:[SMD]\.|Dr\.|Ir\.|Lc\.|A\.Md\.|Ph\.D\.)[\w.,\s]*)$/;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The measured table (`lib/textmetrics.ts`): the server, tests, and the first paint before fonts load. */
export const tableMeasure: Measure = (text, weight) => {
  const t = TEXT_METRICS[weight === 700 ? "name" : weight === 600 ? "chip" : "years"];
  let w = 0;
  for (const ch of text) w += (t[ch] ?? t.n) + (weight === 700 ? 0 : YEARS_LETTER_SPACING);
  return round2(w);
};

/** The real font in the browser (canvas measureText with the loaded faces), cached per weight and string. Falls back
 * to `tableMeasure` without a DOM, or until `document.fonts` has loaded. */
export function canvasMeasure(): Measure {
  if (typeof document === "undefined") return tableMeasure;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return tableMeasure;
  const family = getComputedStyle(document.body).fontFamily;
  const cache = new Map<string, number>();
  return (text, weight) => {
    if (document.fonts && document.fonts.status !== "loaded") return tableMeasure(text, weight);
    const key = weight + "|" + text;
    let w = cache.get(key);
    if (w == null) {
      ctx.font = `${weight} ${weight === 700 ? 16 : 14}px ${family}`;
      w = round2(ctx.measureText(text).width + (weight === 700 ? 0 : [...text].length * YEARS_LETTER_SPACING));
      cache.set(key, w);
    }
    return w;
  };
}

/** Width of a string in the years-line style (14 px, 500 or 600, letter-spacing included). */
export function yearsTextWidth(s: string, opts: { weight?: 500 | 600; measure?: Measure } = {}): number {
  return round2((opts.measure ?? tableMeasure)(String(s), opts.weight ?? 500));
}

export interface FitInput {
  name?: string;
  years?: string;
  preset?: "full" | "compact";
  column?: number;
  slot?: boolean;
  lead?: boolean;
  keepName?: boolean;
  weight?: 500 | 600;
  measure?: Measure;
  words?: FitWords;
}
export interface FitResult {
  name: string;
  years: string;
  steps: number[];
  step: number;
  ellipsis: boolean;
  avail: number;
  width: number;
  full: { name: string; years: string };
}

const ID_FIT: FitWords = { andaSuffix: " Anda", shorten: [["wafat, tahun belum diisi", "wafat"], ["tahun belum diisi", "belum diisi"]] };

/**
 * DECISIONS §12.2 and §12.12: the years line is one line that always fits its text column (FULL 128, COMPACT 96;
 * less 20 with a state-slot icon, less 20 with a lead icon). An academic suffix moves to the start of the years line
 * (§4.8), then, while the line does not fit: 1 the suffix goes back to the end of the name (whose 2-line clamp may
 * end in "…"; nothing is dropped); 2 a relation word drops " Anda"; 3 "wafat, tahun belum diisi" -> "wafat";
 * 4 "tahun belum diisi" -> "belum diisi"; 5 the text is cut and ends in "…" (title and aria-label keep it whole).
 * A port of docs/redesign/reference/kit/tree-draw.mjs fitYearsLine with `metrics` replaced by `measure`.
 */
export function fitYearsLine(input: FitInput): FitResult {
  const { name = "", years = "", preset = "full", column, slot = false, lead = false, keepName = false, weight = 500 } = input;
  const measure = input.measure ?? tableMeasure;
  const words = input.words ?? ID_FIT;
  const avail = (column ?? TEXT_COLUMN[preset] ?? TEXT_COLUMN.full) - (slot ? YEARS_ICON : 0) - (lead ? YEARS_ICON : 0);
  const width = (s: string) => measure(s, weight);
  const fits = (s: string) => width(s) <= avail + 0.01;
  const sm = keepName ? null : String(name).match(SUFFIX_RE);
  let outName = name;
  let out = years;
  if (sm) {
    outName = name.slice(0, sm.index);
    out = sm[1].trim() + (years ? " · " + years : "");
  }
  const steps: number[] = [];
  if (!fits(out) && sm) {
    outName = name;
    out = years;
    steps.push(1);
  }
  const anda = words.andaSuffix;
  if (!fits(out) && anda && out.endsWith(anda)) {
    out = out.slice(0, -anda.length);
    steps.push(2);
  }
  const [s3, s4] = words.shorten;
  if (!fits(out) && s3 && out === s3[0]) {
    out = s3[1];
    steps.push(3);
  }
  if (!fits(out) && s4 && out === s4[0]) {
    out = s4[1];
    steps.push(4);
  }
  let ellipsis = false;
  if (!fits(out)) {
    const chars = [...out];
    let n = chars.length;
    let cut = "";
    for (; n > 0; n--) {
      cut = chars.slice(0, n).join("").replace(/[\s·,]+$/, "");
      if (fits(cut + "…")) break;
    }
    out = (n > 0 ? cut : "") + "…";
    ellipsis = true;
    steps.push(5);
  }
  return { name: outName, years: out, steps, step: steps.length ? steps[steps.length - 1] : 0, ellipsis, avail, width: width(out), full: { name, years } };
}

/** The "Anda" tab's rectangle relative to its card's top-left (DECISIONS §8.2, §12.3): left 12, 24 tall above the
 * top edge; FULL user 16 + "Anda", COMPACT the word only. 14/700 is measured as 14/600 + 2 %. */
export function andaTabRect(preset: "full" | "compact" = "full", word = "Anda", measure: Measure = tableMeasure): { x: number; y: number; w: number; h: number } {
  const ww = (measure(word, 600) - [...word].length * YEARS_LETTER_SPACING) * 1.02;
  return { x: 12, y: -24, w: Math.ceil(8 + (preset === "compact" ? 0 : 16 + 4) + ww + 8), h: 24 };
}

export type CardState =
  | "deceased" | "redacted" | "pending" | "pendingEdit" | "centred" | "claimed" | "archived" | "placeholderPerson"
  | "selected" | "anda" | "reference";

export interface CardInput {
  /** The stored display name (lib/people.ts fullName), or "{a} & {b}" for a Leluhur couple met again. */
  name: string;
  /** The §4.7 card years line (lib/format.ts lifespan). */
  yearsLine: string;
  states: CardState[];
  /** Share: the relation word that replaces "Masih hidup" on a redacted living card ("Sepupu Anda"). */
  kinWord?: string | null;
  preset: "full" | "compact";
  /** The years line is a "not filled in" form ("tahun belum diisi", "wafat, tahun belum diisi"): --muted. The
   * renderer sets it from the data (no year at all); a line containing "belum diisi" is muted too. */
  yearsMuted?: boolean;
  /** Card width; default 184 (FULL) or 148 (COMPACT). */
  w?: number;
  keepName?: boolean;
  /** The stored gender ("male", "female" or ""): its word follows the name in the aria-label, because the glyph's
   * shape is the only visual cue (spec-editor §11.2, §11.4). Left out, the label is the kit's. */
  gender?: string;
}

export interface CardModel {
  name: string;
  years: string;
  fit: FitResult | null;
  yearsTone: "soft" | "muted" | "pending";
  yearsWeight: 500 | 600;
  nameTone: "ink" | "soft";
  lead: "clock" | "circle-help" | "arrow-up-right" | null;
  leadTone: "pending" | "muted" | null;
  slot: { icon: "clock" | "locate-fixed" | "user-check" | "archive"; tone: "pending" | "soft" | "link"; sr: string } | null;
  glyph: boolean;
  aria: string;
  title: string;
  tab: { icon: boolean; word: string } | null;
  frame: "living" | "deceased" | "pending" | "archived" | "reference";
  selected: boolean;
}

/**
 * Everything a card shows, as words and tones (classes map tones to tokens in tree.css). A port of the kit's
 * nodeModel (docs/redesign/reference/kit/tree-draw.mjs) without the literal styles: DECISIONS §8.2, §12.1-§12.3.
 */
export function cardModel(input: CardInput, words: TreeWords, measure: Measure = tableMeasure): CardModel {
  const has = (s: CardState) => input.states.includes(s);
  const isRef = has("reference");
  const isPend = !isRef && has("pending");
  const isDec = !isRef && has("deceased");
  const isArch = !isRef && has("archived");
  const w = input.w ?? (input.preset === "compact" ? 148 : 184);
  const full = input.name;
  let base = input.yearsLine;
  let yearsTone: CardModel["yearsTone"] = "soft";
  let yearsWeight: 500 | 600 = 500;
  if (has("redacted")) {
    base = input.kinWord || words.redactedLiving;
    if (!input.kinWord) yearsTone = "muted";
  }
  const missing = !!input.yearsMuted || /belum diisi/.test(input.yearsLine);
  if (missing && !has("redacted")) yearsTone = "muted";
  if (isArch) base = words.archived;
  let lead: CardModel["lead"] = null;
  let leadTone: CardModel["leadTone"] = null;
  if (isPend) {
    lead = "clock";
    leadTone = "pending";
    base = words.pending;
    yearsTone = "pending";
    yearsWeight = 600;
  }
  if (!isRef && has("placeholderPerson")) {
    lead = "circle-help";
    leadTone = "muted";
    base = words.unknownPerson;
    yearsTone = "muted";
  }
  let slot: CardModel["slot"] = null;
  if (!isRef) {
    if (has("pendingEdit")) slot = { icon: "clock", tone: "pending", sr: words.slot.pendingEdit };
    else if (has("centred")) slot = { icon: "locate-fixed", tone: "soft", sr: words.slot.centred };
    else if (has("claimed")) slot = { icon: "user-check", tone: "link", sr: words.slot.claimed };
    else if (isArch) slot = { icon: "archive", tone: "soft", sr: words.slot.archived };
  }
  let name = full;
  let years = base;
  let fit: FitResult | null = null;
  let nameTone: CardModel["nameTone"] = "ink";
  if (isRef) {
    years = words.shownElsewhere;
    lead = "arrow-up-right";
    leadTone = "muted";
    yearsTone = "muted";
    nameTone = "soft";
  } else {
    const padX = input.preset === "compact" ? 10 : 12;
    fit = fitYearsLine({ name, years: base, column: w - 2 * padX - 32, slot: !!slot, lead: !!lead, keepName: !!input.keepName, weight: yearsWeight, measure, words: words.fit });
    name = fit.name;
    years = fit.years;
  }
  const who = full + (input.gender === "male" ? ", " + words.aria.male : input.gender === "female" ? ", " + words.aria.female : "");
  let aria = who;
  if (isRef) aria = wordFill(words.aria.reference, { name: full });
  else if (isDec) aria = who + ", " + words.aria.deceased + (input.yearsLine && !missing ? ", " + input.yearsLine : "");
  else if (isPend) aria = who + ", " + words.aria.pending;
  else if (has("redacted")) aria = who + ", " + (input.kinWord || words.aria.redactedLiving);
  else if (has("placeholderPerson")) aria = who + ", " + words.aria.unknownPerson;
  else if (input.yearsLine) aria = who + ", " + input.yearsLine;
  if (slot) aria += ", " + slot.sr;
  if (has("anda")) aria = words.aria.you + aria;
  const title = fit && fit.ellipsis ? full + " · " + fit.full.years : full;
  const frame: CardModel["frame"] = isRef ? "reference" : isPend ? "pending" : isDec ? "deceased" : isArch ? "archived" : "living";
  return {
    name, years, fit, yearsTone, yearsWeight, nameTone, lead, leadTone, slot, glyph: !isRef, aria, title,
    tab: has("anda") && !isRef ? { icon: input.preset !== "compact", word: words.you } : null,
    frame, selected: !isRef && has("selected"),
  };
}
```

3. `frontend/lib/card-fit.test.mjs` (the 15 card cases of the kit's 19 tests, then one for the gender word; the four
   §12.4 cases go to Task 7's file, CONTRACTS §9.6):

```js
// The card cases of docs/redesign/reference/kit/tools/fit.test.mjs (DECISIONS §12.1-§12.3, §12.12), against
// tableMeasure (lib/textmetrics.ts). The kit's HTML assertions read the same values from cardModel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitYearsLine, yearsTextWidth, cardModel, andaTabRect, tableMeasure, TEXT_COLUMN } from "./card-fit.ts";
import { TEXT_METRICS } from "./textmetrics.ts";
import { treeWords } from "./tree-words.ts";

const W = treeWords("id");
const card = (n, preset) => cardModel({ name: n.name, yearsLine: n.yearsLine ?? "", states: n.states, kinWord: n.kinWord, preset }, W);
// The card name's visible lines, as the browser draws the name (16/700; breaks at spaces; a 2-line clamp ends
// line 2 in "…" when a third line would be needed).
const nameW = (s) => [...s].reduce((a, ch) => a + (TEXT_METRICS.name[ch] ?? TEXT_METRICS.name.n), 0);
function nameLines(name, column) {
  const lines = [];
  let cur = "";
  for (const word of String(name).split(" ")) {
    const next = cur ? cur + " " + word : word;
    if (!cur || nameW(next) <= column) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  if (lines.length <= 2) return lines;
  let last = lines[1];
  while (last && nameW(last + "…") > column) last = [...last].slice(0, -1).join("");
  return [lines[0], last + "…"];
}

test("years width: per-character metrics plus 0.01em letter-spacing (0.14 px a character)", () => {
  assert.ok(yearsTextWidth("lahir 1985") > 55 && yearsTextWidth("lahir 1985") < 70, "about 62 px");
  assert.equal(yearsTextWidth("lahir 1985"), tableMeasure("lahir 1985", 500));
  assert.ok(yearsTextWidth("Usulan", { weight: 600 }) > yearsTextWidth("Usulan"), "weight 600 uses the 14/600 table");
  // a measure built like tableMeasure on tables of zero and one width: letter-spacing once per character
  const table = (px) => (s) => [...s].length * (px + 0.14);
  assert.equal(yearsTextWidth("lahir 1985", { measure: table(0) }), 1.4);
  assert.equal(yearsTextWidth("abc", { measure: table(7) }), 21.42);
});

test('§12.2 step 1: compact "Dewi Rahman, S.Pd." keeps ", S.Pd." in the name, years "lahir 1985"', () => {
  const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "lahir 1985", preset: "compact" });
  assert.deepEqual([f.name, f.years, f.steps, f.avail], ["Dewi Rahman, S.Pd.", "lahir 1985", [1], TEXT_COLUMN.compact]);
});

test('§4.8 / §12.2: full keeps "S.Pd. · lahir 1985" (the suffix moves to the years line when it fits)', () => {
  const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "lahir 1985", preset: "full" });
  assert.deepEqual([f.name, f.years, f.steps], ["Dewi Rahman", "S.Pd. · lahir 1985", []]);
  assert.ok(f.width <= 128);
  assert.equal(fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "lahir 1985", keepName: true }).name, "Dewi Rahman, S.Pd.");
});

test('§12.12: a suffix that fits nowhere: compact Dewi reads "Dewi" / "Rahman,…" over "lahir 1968"', () => {
  const n = { name: "Dewi Rahman, S.Pd.", yearsLine: "lahir 1968", states: [] };
  const m = card(n, "compact");
  assert.ok(nameW("Dewi Rahman,") > TEXT_COLUMN.compact && nameW("Rahman, S.Pd.") > TEXT_COLUMN.compact);
  assert.deepEqual([m.name, m.years, m.fit.steps], ["Dewi Rahman, S.Pd.", "lahir 1968", [1]]);
  assert.deepEqual(nameLines(m.name, TEXT_COLUMN.compact), ["Dewi", "Rahman,…"]);
  assert.equal(m.title, "Dewi Rahman, S.Pd.");
  assert.equal(m.aria, "Dewi Rahman, S.Pd., lahir 1968");
  for (const years of ["Bibi Anda", "Masih hidup"]) {
    const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years, preset: "compact" });
    assert.deepEqual([f.name, f.years, nameLines(f.name, TEXT_COLUMN.compact)], ["Dewi Rahman, S.Pd.", years, ["Dewi", "Rahman,…"]], years);
  }
});

test('§12.12: FULL Dewi is unchanged: "Dewi Rahman" over "S.Pd. · lahir 1968" (the suffix fits the 128 px column)', () => {
  const n = { name: "Dewi Rahman, S.Pd.", yearsLine: "lahir 1968", states: [] };
  const m = card(n, "full");
  assert.deepEqual([m.name, m.years, m.fit.steps], ["Dewi Rahman", "S.Pd. · lahir 1968", []]);
  assert.ok(m.fit.width <= TEXT_COLUMN.full);
  assert.deepEqual(nameLines(m.name, TEXT_COLUMN.full), ["Dewi Rahman"]);
  assert.deepEqual([m.title, m.aria], ["Dewi Rahman, S.Pd.", "Dewi Rahman, S.Pd., lahir 1968"]);
  const c = card({ ...n, states: ["claimed"] }, "full");
  assert.deepEqual([c.name, c.years, c.fit.steps], ["Dewi Rahman, S.Pd.", "lahir 1968", [1]]);
  assert.deepEqual(nameLines(c.name, TEXT_COLUMN.full), ["Dewi Rahman,", "S.Pd."]);
});

test("§12.12 + §4.8: a long name with a suffix on both presets: the clamp ends it in \"…\", the suffix is never dropped", () => {
  const name = "Prof. Dr. H. Muhammad Ilham Syafi'i, M.A.";
  const n = { name, yearsLine: "lahir 1965", states: [] };
  const f = card(n, "full");
  assert.deepEqual([f.name, f.years, f.fit.steps], ["Prof. Dr. H. Muhammad Ilham Syafi'i", "M.A. · lahir 1965", []]);
  assert.deepEqual(nameLines(f.name, TEXT_COLUMN.full), ["Prof. Dr. H.", "Muhammad…"]);
  const c = card(n, "compact");
  assert.deepEqual([c.name, c.years, c.fit.steps], [name, "lahir 1965", [1]]);
  assert.deepEqual(nameLines(c.name, TEXT_COLUMN.compact), ["Prof. Dr. H.", "Muhamma…"]);
  for (const m of [f, c]) assert.deepEqual([m.title, m.aria], [name, name + ", lahir 1965"]);
  const SUF = /,\s*((?:[SMD]\.|Dr\.|Ir\.|Lc\.|A\.Md\.|Ph\.D\.)[\w.,\s]*)$/;
  for (const stored of ["Dewi Rahman, S.Pd.", name, "Kirana, S.Pd."])
    for (const preset of ["full", "compact"])
      for (const states of [[], ["claimed"], ["deceased"], ["redacted"]])
        for (const yearsLine of ["lahir 1968", "1940–2015", "wafat, tahun belum diisi", "tahun belum diisi"]) {
          const m = cardModel({ name: stored, yearsLine, kinWord: states.includes("redacted") ? "Keponakan Anda" : undefined, states, preset }, W);
          const suffix = stored.match(SUF)[1];
          const kept = m.name === stored || (stored === m.name + ", " + suffix && m.years.startsWith(suffix + " · "));
          assert.ok(kept, `${stored} · ${preset} · ${states} · ${yearsLine}: "${m.name}" / "${m.years}"`);
          assert.ok(m.title.startsWith(stored), m.title);
        }
});

test('§12.12 chip metrics: "chip" is measured in the DOM with tabular figures, like "years"', () => {
  const digits = (k) => new Set([..."0123456789"].map((d) => TEXT_METRICS[k][d]));
  assert.deepEqual([...digits("chip")], [...digits("years")]);
  assert.equal(digits("chip").size, 1);
  const t = "ke-1 · hingga 1958";
  const box = Math.ceil([...t].reduce((a, ch) => a + (TEXT_METRICS.chip[ch] ?? TEXT_METRICS.chip.n), 0) + [...t].length * 0.07 + 18);
  assert.ok(box >= 140.27, `${box}`);
});

test('§12.2 step 2: "Keponakan Anda" on a compact card becomes "Keponakan" (full keeps it)', () => {
  assert.deepEqual([fitYearsLine({ name: "Hana", years: "Keponakan Anda", preset: "compact" }).years, fitYearsLine({ name: "Hana", years: "Keponakan Anda", preset: "compact" }).steps], ["Keponakan", [2]]);
  assert.equal(fitYearsLine({ name: "Hana", years: "Keponakan Anda", preset: "full" }).years, "Keponakan Anda");
  const f = fitYearsLine({ name: "Dewi Rahman, S.Pd.", years: "Keponakan Anda", preset: "compact" });
  assert.deepEqual([f.name, f.years, f.steps], ["Dewi Rahman, S.Pd.", "Keponakan", [1, 2]]);
});

test('§12.2 step 3: "wafat, tahun belum diisi" becomes "wafat"', () => {
  for (const preset of ["full", "compact"]) {
    const f = fitYearsLine({ name: "H. Bapak Rahman", years: "wafat, tahun belum diisi", preset });
    assert.deepEqual([f.years, f.steps], ["wafat", [3]], preset);
  }
});

test('§12.2 step 4: "tahun belum diisi" on a compact card becomes "belum diisi"; full keeps it unless an icon shows', () => {
  assert.equal(fitYearsLine({ name: "Gilang", years: "tahun belum diisi", preset: "compact" }).years, "belum diisi");
  assert.equal(fitYearsLine({ name: "Gilang", years: "tahun belum diisi", preset: "full" }).years, "tahun belum diisi");
  const slot = fitYearsLine({ name: "Dewi Rahman", years: "tahun belum diisi", preset: "full", slot: true });
  assert.deepEqual([slot.years, slot.avail], ["belum diisi", 108]);
  assert.equal(fitYearsLine({ name: "X", years: "Belum diketahui", preset: "full", lead: true }).avail, 108);
});

test('§12.2 step 5: a long string ends in "…"; title and aria keep the full text', () => {
  const long = "S.Pd. · Saudara sepupu dua kali Anda";
  const f = fitYearsLine({ name: "Ni Luh Putu Ayu", years: long, preset: "compact" });
  assert.ok(f.ellipsis && f.years.endsWith("…"), f.years);
  assert.deepEqual(f.steps.slice(-1), [5]);
  assert.ok(f.width <= f.avail);
  assert.equal(f.full.years, long);
  const m = card({ name: "Ni Luh Putu Ayu", yearsLine: "lahir 1965 di Denpasar, Bali, Indonesia", states: [] }, "compact");
  assert.ok(m.years.endsWith("…"));
  assert.equal(m.title, "Ni Luh Putu Ayu · lahir 1965 di Denpasar, Bali, Indonesia");
  assert.ok(m.aria.includes("lahir 1965 di Denpasar, Bali, Indonesia"));
});

test('the cascade on cards: colours stay those of the full form (§4.7: "wafat" from "wafat, tahun belum diisi" stays muted)', () => {
  const m = card({ name: "H. Bapak Rahman", yearsLine: "wafat, tahun belum diisi", states: ["deceased"] }, "full");
  assert.deepEqual([m.years, m.yearsTone, m.frame], ["wafat", "muted", "deceased"]);
  assert.ok(m.aria.startsWith("H. Bapak Rahman, sudah wafat"));
  assert.equal(m.aria, "H. Bapak Rahman, sudah wafat");
  const p = card({ name: "Kirana, S.Pd.", states: ["pending"] }, "compact");
  assert.deepEqual([p.name + " / " + p.years, p.lead, p.yearsTone, p.yearsWeight], ["Kirana, S.Pd. / Usulan", "clock", "pending", 600]);
  const d = card({ name: "H. Bapak Rahman", yearsLine: "1940–2015", states: ["deceased"] }, "full");
  assert.equal(d.aria, "H. Bapak Rahman, sudah wafat, 1940–2015");
});

test("§12.1: a reference card is a full-size card: two lines, no glyph, no slot, fill = the canvas, aria and title", () => {
  for (const preset of ["full", "compact"]) {
    const m = card({ name: "Mbah Kakung & Mbah Putri", states: ["reference", "selected", "claimed"] }, preset);
    assert.deepEqual([m.glyph, m.slot, m.selected, m.frame], [false, null, false, "reference"]);
    assert.deepEqual([m.years, m.lead, m.leadTone, m.nameTone, m.yearsTone], ["sudah tampil", "arrow-up-right", "muted", "soft", "muted"]);
    assert.equal(m.aria, "Mbah Kakung & Mbah Putri, sudah tampil di tempat lain. Ketuk untuk menuju.");
    assert.equal(m.title, "Mbah Kakung & Mbah Putri");
    assert.equal(m.fit, null, "the name is not fitted: it keeps its 2-line clamp");
  }
});

test("§12.12 live data: a tap on a reference card selects the person it stands for; the card itself never looks selected", () => {
  const real = card({ name: "Gita", yearsLine: "lahir 1996", states: ["selected"] }, "full");
  const ref = card({ name: "Gita", states: ["reference", "selected"] }, "full");
  assert.deepEqual([real.selected, ref.selected], [true, false]);
  assert.equal(ref.aria, "Gita, sudah tampil di tempat lain. Ketuk untuk menuju.");
});

test('§12.3: the "Anda" tab: FULL user 16 + "Anda", COMPACT the word only; neither reaches the drop into the card', () => {
  const n = { name: "Citra", states: ["redacted", "anda"] };
  assert.deepEqual(card(n, "full").tab, { icon: true, word: "Anda" });
  assert.deepEqual(card(n, "compact").tab, { icon: false, word: "Anda" });
  assert.ok(card(n, "full").aria.startsWith("Anda: Citra"));
  for (const [preset, w] of [["full", 184], ["compact", 148]]) {
    const r = andaTabRect(preset);
    assert.ok(r.x + r.w <= w / 2 - 8, `${preset}: tab ends at ${r.x + r.w}, the drop at ${w / 2}`);
  }
});

test("spec-editor §11.2, §11.4: the gender word follows the name in the aria-label (the glyph's shape is the only visual cue)", () => {
  const m = (n) => cardModel(n, W);
  assert.equal(m({ name: "Ahmad Rahman", yearsLine: "lahir 1965", states: [], gender: "male", preset: "full" }).aria, "Ahmad Rahman, laki-laki, lahir 1965");
  assert.equal(m({ name: "Citra", yearsLine: "", states: ["redacted", "anda"], gender: "female", preset: "compact" }).aria, "Anda: Citra, perempuan, masih hidup");
  assert.equal(m({ name: "H. Bapak Rahman", yearsLine: "1940–2015", states: ["deceased", "claimed"], gender: "male", preset: "full" }).aria, "H. Bapak Rahman, laki-laki, sudah wafat, 1940–2015, Akun keluarga terhubung");
  assert.equal(m({ name: "Gita", yearsLine: "", states: ["reference"], gender: "female", preset: "full" }).aria, "Gita, sudah tampil di tempat lain. Ketuk untuk menuju.");
  assert.equal(m({ name: "Raka", yearsLine: "lahir 2001", states: [], gender: "", preset: "full" }).aria, "Raka, lahir 2001", "gender not filled: no word");
});
```

4. How the port maps to the kit (for review): `fitYearsLine` is line for line the kit's, with the step-2/3/4 words
   taken from `words` (`treeWords(locale).fit`; English applies steps 1 and 5 only); `cardModel` follows
   `nodeModel`'s order of rules (redacted, "belum diisi", archived, pending lead, unknown-person lead, slot priority
   pendingEdit > centred > claimed > archived, reference card, frame, aria, title, tab) and its text column
   `w - 2 * padX - 32` (128 FULL, 96 COMPACT); `yearsMuted` lets the renderer mute an English "not filled in" line
   from the data instead of the Indonesian words; `gender` adds the gender word to the label (without it the label
   is the kit's, which `lib/card-fit.kit.test.mjs`, Task 7, checks on 6,384 cases). The kit's markup facts (the
   reference card's fill is the canvas, 1.5 px `--border-control`, radius 10, never dashed, the 2-line clamp,
   `data-ref`) are the `.node` base class of `tokens.css` plus Task 10's `tree.css` and `TreeCard`.

### 6.4 Acceptance
- `head -3 frontend/lib/textmetrics.ts` shows the "Generated from" header; `wc -c` is about 3.9 KB.
- `node --experimental-strip-types --test lib/card-fit.test.mjs`: `pass 16`, `fail 0`; the first 15 test names as in
  the reference file (for example "§12.12: a suffix that fits nowhere: compact Dewi reads "Dewi" / "Rahman,…" over
  "lahir 1968"", "§12.1: a reference card is a full-size card: …", "§12.3: the "Anda" tab: …"), then the gender
  test.
- `grep -n "#[0-9A-Fa-f]\{6\}" frontend/lib/card-fit.ts frontend/lib/textmetrics.ts` prints nothing.
- `npm run typecheck` passes.

### 6.5 Verify
```sh
cd frontend && node --experimental-strip-types --test lib/card-fit.test.mjs && npm test && npm run typecheck
```

## Task 7: `lib/tree-lines.ts`: segments, crossings, casings, the path patch, the Jalur, chips and fold pills (Part B, commit 3)

### 7.1 What
The drawing model of every tree line, from a `TreeLayout` (DECISIONS §8.3, §8.4, §11.3-§11.5, §12.3, §12.4, §12.12,
§12.13, §12.14):
- `layoutSegments(layout, opts)`: every line as a segment with its kind, its drawing family (`group`) and the
  family order (`groups`: placeholder links, then childless couples in engine order, then `layout.families`).
  Kinds: "=" (`couple`), divorced "=" with its gap and ticks on the ex-partner's side of the stem (`coupleDivorced`,
  members only), co-parent bracket (`coupleCoparent`), adopted drop with its ring (`adoptedDrop`, members only),
  `pending`, `placeholderLink` (Leluhur, members only), `descent`. Bars are split at the stem and every drop, so the
  Jalur takes only its own stretch; outer drops turn off the bar with an 8 px radius (today's look), reference drops
  too (so the bar never stops short of them).
- `findCrossings`, `segmentPieces`, `strokeWidth`, `drawRuns`: the port of the kit's crossings, casings and path
  patch (`findCrossings`, `segmentPieces`, `casingModel`, `prep`, `patchSeg`, `lineRuns`): families in engine order,
  each with the casings of its lines that cross an earlier family's line right before its own strokes; a path patch
  where a later family crosses the selected path, never longer than its piece (the kit's `patchSeg` clip).
- `jalurIds`, `markPath`, `jalurPaths`: the Jalur (§11.5), through the parents a child is drawn under
  (`drawnParents`), never a secondary parent.
- `lineChips`, `chipWidth`, `chipBox`, `linesUnder`: the chips and their places (§8.4, §11.4, the kit's
  TREE-STYLE.md rules) with the DOM-measured chip widths (§12.12); as in the kit, no chip covers a card, another
  chip or a line that is not its own (§12.3): it slides down its own stem.
- `foldPills`, `pillStems`, `pillBox`: one "N anak" pill per folded family (§8.4, §12.13, §12.14) from
  `lib/lineage.ts`'s `foldFamilies` and `splitStandIns` (Part A), placed by `lib/lineage.ts`'s `placeFoldPills`, the
  code the canvas kit and the harness run: on the family's own stem, its top 12 px below the pair, the co-parent
  join or the bracket (8 px below a chip), with the family's line drawn down to it. Pills are placed in the engine's
  family order; one that would overlap a card, a chip, an earlier pill or another family's line moves down its own
  stem until it is clear (§12.14 "Fold pills never collide"), or, where its stem has no clear place, follows its
  family's line into the stand-in's empty slot (r11). `foldPills` measures each pill's text and keeps it 8 px from
  `lineChips`' chips; `pillStems` draws each pill's line.
- `lib/card-fit.kit.test.mjs`: the ports of Tasks 6 and 7 give the kit's own output (fit, card model, crossings).

### 7.2 Where
`frontend/lib/tree-lines.ts`, `frontend/lib/tree-lines.test.mjs`, `frontend/lib/card-fit.kit.test.mjs` (new).

### 7.3 How
`frontend/lib/tree-lines.ts`:
```ts
import { GEOMETRY_LEGACY, type TreeLayout, type LayoutNode, type Family } from "./tree-layout.ts";
import type { Person, Relationship } from "./types";
import { tableMeasure, YEARS_LETTER_SPACING, type Measure } from "./card-fit.ts";
import { wordFill, type TreeWords } from "./tree-words.ts";
import { drawnParents, familyGraph, foldPartners, placeFoldPills, type FoldFamily, type FoldStem, type PillObstacle } from "./lineage.ts";

// ------------------------------------------------------------------ segments (DECISIONS §8.3, §11.3, §11.4)

export type LineKind =
  | "descent" | "couple" | "coupleDivorced" | "coupleCoparent" | "adoptedDrop" | "raisedDrop" | "twinFork"
  | "pending" | "placeholderLink";

/** One drawn line of the tree in world px. A straight segment has x1..y2; a bracket or a rounded drop has `points`
 * (a polyline; `r` rounds its inner corners). `group` is its drawing family (§12.4), `people` the persons it joins. */
export interface LineSegment {
  id: string;
  kind: LineKind;
  group: string;
  people: number[];
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: [number, number][];
  r?: number;
  /** coupleDivorced: the family's stem x (or the rule's middle) and the side of the ex-partner's gap. */
  stemX?: number;
  exSide?: "left" | "right";
  /** adoptedDrop: the open ring's centre (6 px below the bar, r 5). */
  ring?: [number, number];
  onPath?: boolean;
}

export interface SegmentOptions {
  /** Members' marks: divorce ticks, the adoption ring, placeholder links (DECISIONS §10 #3, §8.2). */
  privateMarks: boolean;
  /** Pending (proposed) people: ghost ids from lib/proposals.ts buildGhosts(). */
  ghostIds?: Set<number>;
  /** Pending relationships: "s:{low}:{high}" for a spouse pair, "p:{parent}>{child}" for a parent link. */
  pendingPairs?: Set<string>;
}

const R = 8; // outer drops turn off the bar with this radius
const pairKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
const sameSet = (a: number[], b: number[]) => a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();

/** The family whose parents are exactly this pair, if the layout has one. */
export function familyOf(layout: TreeLayout, a: number, b: number): Family | undefined {
  return layout.families.find((f) => sameSet(f.parents, [a, b]));
}

/**
 * Every line of a layout, in world px, with its drawing family (`group`) and the order of the families
 * (`groups`: pending placeholder links, then childless couples in engine order, then `layout.families` in engine
 * order: DECISIONS §12.4, §12.12). Pure.
 */
export function layoutSegments(layout: TreeLayout, opts: SegmentOptions): { segments: LineSegment[]; groups: string[] } {
  const G = layout.geometry ?? GEOMETRY_LEGACY;
  const W = G.nodeW;
  const H = G.nodeH;
  const byId = new Map<number, LayoutNode>(layout.nodes.map((n) => [n.id, n]));
  const ghosts = opts.ghostIds ?? new Set<number>();
  const pend = opts.pendingPairs ?? new Set<string>();
  const segments: LineSegment[] = [];
  const pre: string[] = [];
  const couplesCount = new Map<number, number>();
  for (const c of layout.couples) for (const id of [c.a, c.b]) couplesCount.set(id, (couplesCount.get(id) ?? 0) + 1);
  const groupOfPair = (a: number, b: number) => {
    const f = familyOf(layout, a, b);
    if (f) return `family:${f.key}`;
    const g = `couple:${pairKey(a, b)}`;
    if (!pre.includes(g)) pre.push(g);
    return g;
  };
  // placeholder links (Leluhur, members only)
  if (opts.privateMarks)
    (layout.ghostCouples ?? []).forEach((g, i) => {
      pre.unshift(`ghost:${i}`);
      segments.push({ id: `ghost:${i}`, kind: "placeholderLink", group: `ghost:${i}`, people: [], x1: g.x1, y1: g.y, x2: g.x2, y2: g.y });
    });
  for (const c of layout.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    if (!a || !b) continue;
    const id = `couple:${pairKey(c.a, c.b)}`;
    const group = groupOfPair(c.a, c.b);
    const pending = pend.has(`s:${pairKey(c.a, c.b)}`) || ghosts.has(c.a) || ghosts.has(c.b);
    if (c.route) {
      const r = c.route;
      segments.push({ id, kind: pending ? "pending" : "couple", group, people: [c.a, c.b], points: [[r.x1, r.top], [r.x1, r.y], [r.x2, r.y], [r.x2, r.top]] });
      continue;
    }
    const y = a.y + H / 2;
    const x1 = Math.min(a.x, b.x) + W;
    const x2 = Math.max(a.x, b.x);
    if (pending) segments.push({ id, kind: "pending", group, people: [c.a, c.b], x1, y1: y, x2, y2: y });
    else if (c.ended === "divorce" && opts.privateMarks) {
      const f = familyOf(layout, c.a, c.b);
      const [left, right] = a.x < b.x ? [c.a, c.b] : [c.b, c.a];
      const exSide = (couplesCount.get(left) ?? 0) < (couplesCount.get(right) ?? 0) ? "left" : "right";
      segments.push({ id, kind: "coupleDivorced", group, people: [c.a, c.b], x1, y1: y, x2, y2: y, stemX: f ? f.stemX : (x1 + x2) / 2, exSide });
    } else segments.push({ id, kind: "couple", group, people: [c.a, c.b], x1, y1: y, x2, y2: y });
  }
  for (const u of layout.unions ?? []) {
    const id = `union:${pairKey(u.a, u.b)}`;
    const group = groupOfPair(u.a, u.b);
    if (u.route) {
      const r = u.route;
      segments.push({ id, kind: "coupleCoparent", group, people: [u.a, u.b], points: [[r.x1, r.top], [r.x1, r.y], [r.x2, r.y], [r.x2, r.top]] });
    } else segments.push({ id, kind: "coupleCoparent", group, people: [u.a, u.b], x1: u.x1, y1: u.y, x2: u.x2, y2: u.y });
  }
  for (const g of layout.refCouples ?? []) {
    const id = `refcouple:${pairKey(g.a, g.b)}`;
    segments.push({ id, kind: g.married ? "couple" : "coupleCoparent", group: groupOfPair(g.a, g.b), people: [g.a, g.b], x1: g.x1, y1: g.y, x2: g.x2, y2: g.y });
  }
  for (const f of layout.families) {
    if (f.dashed && !opts.privateMarks) continue;
    const group = `family:${f.key}`;
    const allGhost = f.children.length > 0 && f.children.every((c) => ghosts.has(c) || f.parents.every((p) => pend.has(`p:${p}>${c}`)));
    const famKind: LineKind = f.dashed ? "placeholderLink" : allGhost ? "pending" : "descent";
    const lo = f.barLo;
    const hi = f.barHi;
    const wide = hi - lo > 2 * R;
    const outer = (x: number) => (wide && Math.abs(x - lo) < 0.5 ? -1 : wide && Math.abs(x - hi) < 0.5 ? 1 : 0);
    const barStart = !wide || Math.abs(f.stemX - lo) < 0.5 ? lo : lo + R;
    const barEnd = !wide || Math.abs(f.stemX - hi) < 0.5 ? hi : hi - R;
    if (f.barY > f.stemY) segments.push({ id: `stem:${f.key}`, kind: famKind, group, people: [...f.parents], x1: f.stemX, y1: f.stemY, x2: f.stemX, y2: f.barY });
    const drops: { id: number; x: number; y: number; ref: boolean }[] = [];
    for (const c of f.children) {
      const n = byId.get(c);
      if (n) drops.push({ id: c, x: n.x + W / 2, y: n.y, ref: false });
    }
    for (const q of f.refs ?? []) drops.push({ id: q.id, x: q.x, y: q.y, ref: true });
    // the bar, split at the stem and every inner drop so the Jalur can take only its own stretch (§11.5)
    if (barEnd - barStart > 0.5) {
      const cuts = [barStart, barEnd, f.stemX, ...drops.map((d) => d.x)].filter((x) => x >= barStart - 0.5 && x <= barEnd + 0.5);
      const xs = [...new Set(cuts.map((x) => Math.round(x * 100) / 100))].sort((p, q) => p - q);
      for (let i = 1; i < xs.length; i++)
        segments.push({ id: `bar:${f.key}:${i - 1}`, kind: famKind, group, people: [...f.parents], x1: xs[i - 1], y1: f.barY, x2: xs[i], y2: f.barY });
    }
    for (const d of drops) {
      const side = Math.abs(d.x - f.stemX) < 0.5 ? 0 : outer(d.x);
      const pendingDrop = famKind === "placeholderLink" ? false : ghosts.has(d.id) || f.parents.some((p) => pend.has(`p:${p}>${d.id}`));
      const adopted = !d.ref && opts.privateMarks && f.adopted.includes(d.id);
      const kind: LineKind = famKind === "placeholderLink" ? "placeholderLink" : pendingDrop ? "pending" : adopted ? "adoptedDrop" : "descent";
      const seg: LineSegment = { id: d.ref ? `ref:${f.key}:${d.id}` : `drop:${f.key}:${d.id}`, kind, group, people: [...f.parents, d.id] };
      if (side) {
        seg.points = [[d.x - side * R, f.barY], [d.x, f.barY], [d.x, d.y]];
        seg.r = R;
      } else Object.assign(seg, { x1: d.x, y1: f.barY, x2: d.x, y2: d.y });
      if (kind === "adoptedDrop") seg.ring = [d.x, f.barY + 6];
      segments.push(seg);
    }
  }
  const groups = [...pre, ...layout.families.filter((f) => !f.dashed || opts.privateMarks).map((f) => `family:${f.key}`)];
  return { segments, groups };
}

/** SVG path data of a segment in world px: `d` (the line), `ticks` (divorce: two 45° ticks in a 10 px gap 4 px from
 * the stem toward the ex-partner, §8.3), `ring` (adoption: an open ring r 5 centred 6 px below the bar). */
export function segmentPath(s: LineSegment): { d: string; ticks?: string; ring?: { cx: number; cy: number; r: number } } {
  const f = (n: number) => Math.round(n * 100) / 100;
  let d: string;
  if (s.points) {
    const p = s.points;
    const r = s.r ?? 0;
    d = `M ${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 1; i < p.length; i++) {
      const [x, y] = p[i];
      if (r && i < p.length - 1) {
        const [px, py] = p[i - 1];
        const [nx, ny] = p[i + 1];
        const l1 = Math.hypot(x - px, y - py) || 1;
        const l2 = Math.hypot(nx - x, ny - y) || 1;
        const a = Math.min(r, l1);
        const b = Math.min(r, l2);
        d += ` L ${f(x - ((x - px) / l1) * a)} ${f(y - ((y - py) / l1) * a)} Q ${f(x)} ${f(y)} ${f(x + ((nx - x) / l2) * b)} ${f(y + ((ny - y) / l2) * b)}`;
      } else d += ` L ${f(x)} ${f(y)}`;
    }
  } else d = `M ${f(s.x1!)} ${f(s.y1!)} L ${f(s.x2!)} ${f(s.y2!)}`;
  const out: { d: string; ticks?: string; ring?: { cx: number; cy: number; r: number } } = { d };
  if (s.kind === "coupleDivorced" && s.stemX != null) {
    const y = s.y1!;
    const g0 = s.exSide === "right" ? s.stemX + 4 : s.stemX - 14;
    const g1 = g0 + 10;
    out.d = `M ${f(s.x1!)} ${f(y)} L ${f(g0)} ${f(y)} M ${f(g1)} ${f(y)} L ${f(s.x2!)} ${f(y)}`;
    const gc = g0 + 5;
    const o = 2.83;
    out.ticks = [gc - 2, gc + 2].map((x) => `M ${f(x - o)} ${f(y + o)} L ${f(x + o)} ${f(y - o)}`).join(" ");
  }
  if (s.ring) out.ring = { cx: s.ring[0], cy: s.ring[1], r: 5 };
  return out;
}

// ------------------------------------------------------------------ crossings (DECISIONS §12.4, §12.12)

/** The straight pieces of a segment, in world px: [x1, y1, x2, y2] each. */
export function segmentPieces(s: Pick<LineSegment, "points" | "x1" | "y1" | "x2" | "y2">): [number, number, number, number][] {
  if (s.points) {
    const out: [number, number, number, number][] = [];
    for (let i = 1; i < s.points.length; i++) out.push([...s.points[i - 1], ...s.points[i]] as [number, number, number, number]);
    return out;
  }
  return [[s.x1!, s.y1!, s.x2!, s.y2!]];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function meet(p: number[], q: number[], tol = 0.75): { x: number; y: number; kind: "cross" | "touch" } | null {
  const [x1, y1, x2, y2] = p;
  const [x3, y3, x4, y4] = q;
  const Lp = Math.hypot(x2 - x1, y2 - y1);
  const Lq = Math.hypot(x4 - x3, y4 - y3);
  if (Lp < 0.01 || Lq < 0.01) return null;
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < 1e-9 * Lp * Lq) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  const tp = tol / Lp;
  const tq = tol / Lq;
  if (t < -tp || t > 1 + tp || u < -tq || u > 1 + tq) return null;
  const endP = t < tp || t > 1 - tp;
  const endQ = u < tq || u > 1 - tq;
  if (endP && endQ) return null;
  return { x: r2(x1 + t * (x2 - x1)), y: r2(y1 + t * (y2 - y1)), kind: endP || endQ ? "touch" : "cross" };
}

export interface Crossing {
  early: string;
  late: string;
  earlyGroup: string;
  lateGroup: string;
  x: number;
  y: number;
  kind: "cross" | "touch";
}

/** Lines of two different families that cross (or one ends on the other). `late` is the line of the family drawn
 * later (in `groups` order; default: first appearance), which carries the casing. A port of the kit's
 * findCrossings (docs/redesign/reference/kit/tree-draw.mjs). */
export function findCrossings(segments: Pick<LineSegment, "id" | "group" | "points" | "x1" | "y1" | "x2" | "y2">[], groups?: string[]): Crossing[] {
  const order = new Map((groups ?? []).map((g, i) => [g, i]));
  for (const s of segments) {
    const g = s.group ?? "";
    if (!order.has(g)) order.set(g, order.size);
  }
  const items = segments.map((s, i) => {
    const pieces = segmentPieces(s);
    const xs = pieces.flatMap((p) => [p[0], p[2]]);
    const ys = pieces.flatMap((p) => [p[1], p[3]]);
    return { s, i, g: s.group ?? "", pieces, box: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1] };
  });
  const C = 256;
  const cells = new Map<string, typeof items>();
  for (const it of items)
    for (let cx = Math.floor(it.box[0] / C); cx <= Math.floor(it.box[2] / C); cx++)
      for (let cy = Math.floor(it.box[1] / C); cy <= Math.floor(it.box[3] / C); cy++) {
        const k = cx + "," + cy;
        const list = cells.get(k);
        if (list) list.push(it);
        else cells.set(k, [it]);
      }
  const seen = new Set<string>();
  const out: Crossing[] = [];
  for (const list of cells.values())
    for (let a = 0; a < list.length; a++)
      for (let b = a + 1; b < list.length; b++) {
        const A = list[a];
        const B = list[b];
        if (A.g === B.g) continue;
        const pk = A.i < B.i ? A.i + ":" + B.i : B.i + ":" + A.i;
        if (seen.has(pk)) continue;
        seen.add(pk);
        if (A.box[0] > B.box[2] || B.box[0] > A.box[2] || A.box[1] > B.box[3] || B.box[1] > A.box[3]) continue;
        for (const p of A.pieces)
          for (const q of B.pieces) {
            const hit = meet(p, q);
            if (!hit) continue;
            const [early, late] = order.get(A.g)! < order.get(B.g)! || (order.get(A.g) === order.get(B.g) && A.i < B.i) ? [A, B] : [B, A];
            out.push({ early: early.s.id, late: late.s.id, earlyGroup: early.g, lateGroup: late.g, x: hit.x, y: hit.y, kind: hit.kind });
          }
      }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Stroke width of a kind in screen px (DECISIONS §8.3): "=" 5, path 3, asuh 2.5, placeholder 1.5, others 2. */
export function strokeWidth(s: Pick<LineSegment, "kind" | "onPath">): number {
  if (s.kind === "couple" || s.kind === "coupleDivorced") return 5;
  if (s.kind === "placeholderLink") return 1.5;
  if (s.kind === "raisedDrop") return 2.5;
  if (s.kind === "pending") return 2;
  return s.onPath ? 3 : 2;
}

export type DrawItem =
  | { role: "casing" | "line"; key: string; seg: LineSegment }
  | { role: "patch-casing" | "patch"; key: string; seg: LineSegment; at: [number, number]; dir: [number, number]; half: number; toStart: number; toEnd: number };

const isCouple = (s: LineSegment) => s.kind === "couple" || s.kind === "coupleDivorced";

/**
 * The lines in draw order (DECISIONS §12.4, §12.12): families one after the other in `groups` order; inside a family
 * first the casings of its lines that cross an earlier family's line (key "casing:<id>": the line's own path in the
 * canvas colour, stroke + 4), then its lines (ordinary, then on the path, then "=" rules, then "=" on the path).
 * Last, a path patch for every crossing where the earlier line is on the path and the later is not: a short piece of
 * the earlier line ("patch:<early>@<late>"), centred on the crossing, with its own casing ("casing:patch:…"),
 * `half` screen px each way (the later stroke's casing half-width + 2), never past the ends of its piece: `toStart` and
 * `toEnd` are the world px from the crossing to the piece's ends (the kit's patchSeg clips the same way). The renderer
 * draws each half at min(half / k, toStart or toEnd) world px (tree.css `.tree-patch`, with --inv-k).
 */
export function drawRuns(segments: LineSegment[], groups: string[], crossings: Crossing[]): DrawItem[] {
  const order = new Map(groups.map((g, i) => [g, i]));
  for (const s of segments) if (!order.has(s.group)) order.set(s.group, order.size);
  const rank = (s: LineSegment) => (isCouple(s) ? 2 : 0) + (s.onPath ? 1 : 0);
  const sorted = segments.map((s, i) => [s, i] as const).sort((a, b) => order.get(a[0].group)! - order.get(b[0].group)! || rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const cased = new Set(crossings.map((c) => c.late));
  const out: DrawItem[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j < sorted.length && sorted[j].group === sorted[i].group) j++;
    const run = sorted.slice(i, j);
    for (const s of run) if (cased.has(s.id)) out.push({ role: "casing", key: "casing:" + s.id, seg: s });
    for (const s of run) out.push({ role: "line", key: s.id, seg: s });
    i = j;
  }
  const byId = new Map(segments.map((s) => [s.id, s]));
  const done = new Set<string>();
  for (const cr of crossings) {
    const key = cr.early + "@" + cr.late;
    if (cr.kind !== "cross" || done.has(key)) continue;
    done.add(key);
    const A = byId.get(cr.early);
    const B = byId.get(cr.late);
    if (!A || !B || !A.onPath || B.onPath) continue;
    const piece = segmentPieces(A).find(([x1, y1, x2, y2]) => Math.abs((x2 - x1) * (cr.y - y1) - (y2 - y1) * (cr.x - x1)) < 0.5 * Math.hypot(x2 - x1, y2 - y1) + 0.01 &&
      cr.x >= Math.min(x1, x2) - 0.8 && cr.x <= Math.max(x1, x2) + 0.8 && cr.y >= Math.min(y1, y2) - 0.8 && cr.y <= Math.max(y1, y2) + 0.8);
    if (!piece) continue;
    const [x1, y1, x2, y2] = piece;
    const L = Math.hypot(x2 - x1, y2 - y1);
    const dir: [number, number] = [r2((x2 - x1) / L), r2((y2 - y1) / L)];
    const half = (strokeWidth(B) + 4) / 2 + 2;
    const t = Math.min(L, Math.max(0, ((cr.x - x1) * (x2 - x1) + (cr.y - y1) * (y2 - y1)) / L));
    const ends = { toStart: r2(t), toEnd: r2(L - t) };
    out.push({ role: "patch-casing", key: "casing:patch:" + key, seg: A, at: [cr.x, cr.y], dir, half, ...ends });
    out.push({ role: "patch", key: "patch:" + key, seg: A, at: [cr.x, cr.y], dir, half, ...ends });
  }
  return out;
}

// ------------------------------------------------------------------ the path "Jalur" (DECISIONS §11.5)

/**
 * The persons along the line of kinship from `fromId` (the centred person, the view root) to `toId` (the selected
 * person): the shortest chain of drawn lines, neighbours tried in id order. A step goes from a child to a parent it
 * is drawn under (`drawnParents`, the engine's rule P: never a secondary parent, which is a chip, not a line) and
 * back, or between partners (spouses and co-parents, `foldPartners`). When `fromId` is null or equals `toId`: the
 * selected person's ancestor line, up to the topmost drawn ancestor (at each step the parent with the longest line of
 * ancestors above them; ties: the lower id). No selection: []. Pass the people and relationships of what is drawn,
 * so the path never leaves the canvas; without `people` everyone counts as gender not filled.
 */
export function jalurIds(relationships: Relationship[], fromId: number | null, toId: number | null, people?: Person[]): number[] {
  if (toId == null) return [];
  const parents = new Map<number, number[]>();
  const nb = new Map<number, number[]>();
  const add = (m: Map<number, number[]>, k: number, v: number) => {
    const a = m.get(k);
    if (!a) m.set(k, [v]);
    else if (!a.includes(v)) a.push(v);
  };
  const ids = new Set<number>();
  for (const r of relationships) ids.add(r.person_a).add(r.person_b);
  const g = familyGraph(people ?? [...ids].map((id) => ({ id, gender: "" }) as unknown as Person), relationships);
  for (const c of g.byId.keys())
    for (const p of drawnParents(g, c)) {
      add(parents, c, p);
      add(nb, c, p);
      add(nb, p, c);
    }
  for (const [a, list] of foldPartners(g)) for (const b of list) add(nb, a, b);
  if (fromId == null || fromId === toId) {
    const depth = new Map<number, number>();
    const up = (id: number, seen: Set<number>): number => {
      if (depth.has(id)) return depth.get(id)!;
      if (seen.has(id)) return 0;
      seen.add(id);
      const d = Math.max(0, ...(parents.get(id) ?? []).map((p) => up(p, seen) + 1));
      depth.set(id, d);
      return d;
    };
    const line = [toId];
    let cur = toId;
    while ((parents.get(cur) ?? []).length) {
      const next = [...parents.get(cur)!].sort((a, b) => up(b, new Set()) - up(a, new Set()) || a - b)[0];
      if (line.includes(next)) break;
      line.push(next);
      cur = next;
    }
    return line;
  }
  const prev = new Map<number, number>([[fromId, fromId]]);
  const queue = [fromId];
  while (queue.length && !prev.has(toId)) {
    const x = queue.shift()!;
    for (const y of [...(nb.get(x) ?? [])].sort((a, b) => a - b))
      if (!prev.has(y)) {
        prev.set(y, x);
        queue.push(y);
      }
  }
  if (!prev.has(toId)) return [];
  const out = [toId];
  while (out[out.length - 1] !== fromId) out.push(prev.get(out[out.length - 1])!);
  return out.reverse();
}

/** Marks the segments the Jalur runs over (onPath): for a parent and child, the family's stem, the stretch of its bar
 * between the stem and the child's drop, the drop, and the parents' "=" or co-parent line (the rule turns --path,
 * §11.5); for two partners, their line. Returns new segments; the input is not changed. */
export function markPath(segments: LineSegment[], layout: TreeLayout, ids: number[]): LineSegment[] {
  const on = new Set<string>();
  const lineOf = (a: number, b: number) => [`couple:${pairKey(a, b)}`, `union:${pairKey(a, b)}`, `refcouple:${pairKey(a, b)}`];
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const W = (layout.geometry ?? GEOMETRY_LEGACY).nodeW;
  for (let i = 1; i < ids.length; i++) {
    const [u, v] = [ids[i - 1], ids[i]];
    const fam = (p: number, c: number) => layout.families.find((f) => f.parents.includes(p) && (f.children.includes(c) || (f.refs ?? []).some((q) => q.id === c)));
    const f = fam(u, v) ?? fam(v, u);
    if (!f) {
      for (const k of lineOf(u, v)) on.add(k);
      continue;
    }
    const child = f.parents.includes(u) && (f.children.includes(v) || (f.refs ?? []).some((q) => q.id === v)) ? v : u;
    const isRef = !f.children.includes(child);
    const n = byId.get(child);
    const dropX = isRef ? (f.refs ?? []).find((q) => q.id === child)!.x : n ? n.x + W / 2 : f.stemX;
    on.add(`stem:${f.key}`);
    on.add(isRef ? `ref:${f.key}:${child}` : `drop:${f.key}:${child}`);
    const lo = Math.min(f.stemX, dropX) - 0.5;
    const hi = Math.max(f.stemX, dropX) + 0.5;
    for (const s of segments) if (s.id.startsWith(`bar:${f.key}:`) && Math.min(s.x1!, s.x2!) >= lo && Math.max(s.x1!, s.x2!) <= hi) on.add(s.id);
    if (f.parents.length === 2) for (const k of lineOf(f.parents[0], f.parents[1])) on.add(k);
  }
  return segments.map((s) => (on.has(s.id) ? { ...s, onPath: true } : s.onPath ? { ...s, onPath: false } : s));
}

/** SVG path data (world px) of the Jalur between `ids` (jalurIds) on a layout. */
export function jalurPaths(layout: TreeLayout, ids: number[]): string[] {
  const { segments } = layoutSegments(layout, { privateMarks: true });
  return markPath(segments, layout, ids).filter((s) => s.onPath).map((s) => segmentPath(s).d);
}

// ------------------------------------------------------------------ chips (DECISIONS §8.3, §8.4, §11.4, §12.12)

export interface ChipSpec {
  key: string;
  text: string;
  tone: "line" | "pending" | "success";
  /** x: the chip's centre (anchor "centre") or its left edge (anchor "left"); y: its top. World px. */
  x: number;
  y: number;
  anchor: "centre" | "left";
  w: number;
  group: string;
  people: number[];
}
export interface ChipContext {
  relationships: Relationship[];
  people: Map<number, Person>;
  words: TreeWords;
  privateMarks: boolean;
  ghostIds?: Set<number>;
  measure?: Measure;
}

/** A chip's width: 14/600 text with letter-spacing 0.005em, padding 8 + 8, border 1 + 1, and a 16 px icon + 4 gap. */
export function chipWidth(text: string, measure: Measure = tableMeasure, icon = false): number {
  return Math.ceil(measure(text, 600) - [...text].length * 0.07 + 18 + (icon ? 20 : 0));
}

const CHIP_H = 24;

/** A chip's box in world px, [left, top, right, bottom], at its own top or at `y`. */
export function chipBox(c: Pick<ChipSpec, "x" | "y" | "w" | "anchor">, y: number = c.y): [number, number, number, number] {
  return c.anchor === "left" ? [c.x, y, c.x + c.w, y + CHIP_H] : [c.x - c.w / 2, y, c.x + c.w / 2, y + CHIP_H];
}

const overlaps = (a: number[], b: number[], m = 0) => a[0] < b[2] - m && b[0] < a[2] - m && a[1] < b[3] - m && b[1] < a[3] - m;

function pieceHits([x1, y1, x2, y2]: [number, number, number, number], [l, t, r, b]: number[]): boolean {
  if (Math.abs(y1 - y2) < 0.01) return y1 > t && y1 < b && Math.max(x1, x2) > l && Math.min(x1, x2) < r;
  if (Math.abs(x1 - x2) < 0.01) return x1 > l && x1 < r && Math.max(y1, y2) > t && Math.min(y1, y2) < b;
  for (let i = 0; i <= 40; i++) {
    const x = x1 + ((x2 - x1) * i) / 40;
    const y = y1 + ((y2 - y1) * i) / 40;
    if (x > l && x < r && y > t && y < b) return true;
  }
  return false;
}

/** The ids of the segments outside `ownGroup` whose drawn stroke (half its width each side, at least 1 px) a box
 * covers: DECISIONS §12.3, no chip, tab or pill on a line that is not its own (the kit's linesCovered). */
export function linesUnder(box: number[], segments: LineSegment[], ownGroup?: string): string[] {
  return segments
    .filter((s) => s.group !== ownGroup && segmentPieces(s).some((pc) => {
      const h = Math.max(1, strokeWidth(s) / 2);
      return pieceHits(pc, [box[0] - h, box[1] - h, box[2] + h, box[3] + h]);
    }))
    .map((s) => s.id);
}

/** The cards of a layout as boxes (world px): people, reference cards and, for members, the Leluhur placeholders. */
function cardBoxes(layout: TreeLayout, privateMarks: boolean): number[][] {
  const G = layout.geometry ?? GEOMETRY_LEGACY;
  return [
    ...layout.nodes.map((n) => [n.x, n.y, n.x + G.nodeW, n.y + G.nodeH]),
    ...(layout.refs ?? []).map((q) => [q.x, q.y, q.x + q.w, q.y + q.h]),
    ...(privateMarks ? (layout.placeholders ?? []).map((q) => [q.x, q.y, q.x + G.nodeW, q.y + G.nodeH]) : []),
  ];
}

/** The chips of a layout's lines (DECISIONS §8.4, the kit's TREE-STYLE.md placement rules): "ke-n", "rujuk",
 * "hingga {year}", members' "cerai {year}" on a couple's stem with its top 4 px below the card row (a childless
 * couple: under the gap's middle); a bracketed union's chip 4 px below its bracket, at the bracket's foot where the
 * stem continues (childless: under the bracket's middle); members' "angkat" on an adopted child's drop 14 px below the
 * bar (under the ring), or beside the drop (left edge 12 px right of it, 8 px below the bar) when the row gap leaves
 * no room above the card (COMPACT); "Usulan" on a pending drop's midpoint. Then, as the kit: in order of top, then
 * x, a chip that touches a card, comes within 2 px of an earlier chip, or covers a line of another group
 * (`linesUnder`) slides down its own stem in 2 px steps, never lower than 30 px above its family's bar; a chip that
 * finds no free place stays where it was. */
export function lineChips(layout: TreeLayout, segments: LineSegment[], ctx: ChipContext): ChipSpec[] {
  const G = layout.geometry ?? GEOMETRY_LEGACY;
  const W = G.nodeW;
  const H = G.nodeH;
  const measure = ctx.measure ?? tableMeasure;
  const w = ctx.words;
  const ghosts = ctx.ghostIds ?? new Set<number>();
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const segById = new Map(segments.map((s) => [s.id, s]));
  const count = new Map<number, number>();
  for (const c of layout.couples) for (const id of [c.a, c.b]) count.set(id, (count.get(id) ?? 0) + 1);
  const out: ChipSpec[] = [];
  const limits = new Map<ChipSpec, number>();
  for (const c of layout.couples) {
    const a = byId.get(c.a);
    const b = byId.get(c.b);
    const seg = segById.get(`couple:${pairKey(c.a, c.b)}`);
    if (!a || !b || !seg || seg.kind === "pending") continue;
    const parts: string[] = [];
    const ranked = Object.keys(c.marriageNo ?? {}).map(Number).sort((p, q) => (count.get(q) ?? 0) - (count.get(p) ?? 0) || p - q);
    if (ranked.length) parts.push(wordFill(w.chip.marriageNo, { n: c.marriageNo![ranked[0]] }));
    if (c.rujuk !== undefined) parts.push(c.rujuk ? wordFill(w.chip.rujukYear, { year: c.rujuk.slice(0, 4) }) : w.chip.rujuk);
    if (c.ended === "death") {
      const years = [c.a, c.b].map((id) => ctx.people.get(id)).filter((p): p is Person => !!p && !p.is_living && !!p.death_date).map((p) => Number(p.death_date!.slice(0, 4)));
      if (years.length) parts.push(wordFill(w.chip.until, { year: Math.min(...years) }));
    }
    if (c.ended === "divorce" && ctx.privateMarks) {
      const ends = ctx.relationships.filter((r) => r.type === "spouse" && pairKey(r.person_a, r.person_b) === pairKey(c.a, c.b) && r.end_date).map((r) => r.end_date!).sort();
      parts.push(ends.length ? wordFill(w.chip.divorce, { year: ends[ends.length - 1].slice(0, 4) }) : w.chip.divorceNoYear);
    }
    if (!parts.length) continue;
    const text = parts.join(w.chip.join);
    const f = familyOf(layout, c.a, c.b);
    let x: number;
    let y: number;
    if (c.route) {
      x = f ? c.route.x2 : (c.route.x1 + c.route.x2) / 2;
      y = c.route.y + 4;
    } else {
      x = f ? f.stemX : (Math.min(a.x, b.x) + W + Math.max(a.x, b.x)) / 2;
      y = a.y + H + 4;
    }
    const chip: ChipSpec = { key: `chip:couple:${pairKey(c.a, c.b)}`, text, tone: "line", x, y, anchor: "centre", w: chipWidth(text, measure), group: seg.group, people: [c.a, c.b] };
    out.push(chip);
    limits.set(chip, f ? f.barY - CHIP_H - 6 : y);
  }
  if (ctx.privateMarks)
    for (const f of layout.families)
      for (const c of f.adopted) {
        const n = byId.get(c);
        if (!n || ghosts.has(c)) continue;
        const drop = n.x + W / 2;
        const beside = f.barY + 14 + CHIP_H > n.y - 2;
        const chip: ChipSpec = { key: `chip:adopted:${f.key}:${c}`, text: w.chip.adopted, tone: "line", x: beside ? drop + 12 : drop, y: f.barY + (beside ? 8 : 14), anchor: beside ? "left" : "centre", w: chipWidth(w.chip.adopted, measure), group: `family:${f.key}`, people: [...f.parents, c] };
        out.push(chip);
        limits.set(chip, chip.y);
      }
  for (const s of segments) {
    if (s.kind !== "pending" || !s.id.startsWith("drop:")) continue;
    const pieces = segmentPieces(s);
    const [x1, y1, x2, y2] = pieces[pieces.length - 1];
    const chip: ChipSpec = { key: `chip:pending:${s.id}`, text: w.chip.pending, tone: "pending", x: (x1 + x2) / 2, y: (y1 + y2) / 2 - CHIP_H / 2, anchor: "centre", w: chipWidth(w.chip.pending, measure, true), group: s.group, people: s.people };
    out.push(chip);
    limits.set(chip, chip.y);
  }
  const cards = cardBoxes(layout, ctx.privateMarks);
  const placed: number[][] = [];
  for (const chip of [...out].sort((p, q) => p.y - q.y || p.x - q.x)) {
    const bad = (y: number) => {
      const r = chipBox(chip, y);
      return cards.some((q) => overlaps(r, q, 0.5)) || placed.some((q) => overlaps(r, q, -2)) || linesUnder(r, segments, chip.group).length > 0;
    };
    const limit = limits.get(chip) ?? chip.y;
    let y = chip.y;
    while (bad(y) && y + 2 <= limit) y += 2;
    if (!bad(y)) chip.y = y;
    placed.push(chipBox(chip));
  }
  return out;
}

// ------------------------------------------------------------------ fold pills (DECISIONS §8.4, §12.13, §12.14)

export interface PillSpec {
  /** "fold:" + the folded family's key (lib/lineage.ts FoldFamily.key, its parents in view). */
  key: string;
  /** Who a tap unfolds (FoldFamily.id): TreeView toggleFold(person). */
  person: number;
  /** The family's parents in view (one or two). */
  parents: number[];
  /** Its folded children ("{n} anak"; pending children never count). */
  count: number;
  /** Everyone folded under it, the children and everyone below them. */
  folded: number;
  /** The pill's centre, world px; the pill is 32 tall (its hit box 48 screen px). */
  x: number;
  y: number;
  /** Where the family's stem starts (the parents' line, the co-parent join, a bracket, or the lone parent's card). */
  stemY: number;
  /** The line from there to the pill's top centre (lib/lineage.ts `FoldPill.path`): the family's own stem straight
   * down, or, where the stem has no clear place, the family's line to the stand-in's empty slot (stem, bar, drop). */
  path: [number, number][];
  /** The pill's width (14/600 text + padding 12 + 12, border 1.5 + 1.5, chevron 16 + gap 4). */
  w: number;
}

const PILL_H = 32;

/**
 * One "N anak" pill per folded family (DECISIONS §8.4, §12.13, §12.14; TREE-STYLE.md section 4), placed by
 * lib/lineage.ts `placeFoldPills`, the code the canvas kit and the harness run: on the family's own stem
 * (`splitStandIns` `stems`), its top 12 px below the pair, the co-parent join or the bracket. In the engine's family
 * order, a pill that would overlap a card, a chip, an earlier pill or another family's line moves down its own stem
 * until it is clear (4 px; 8 px from a chip), or follows the family's own line into the stand-in's empty slot.
 * `layout` is the split layout (no stand-ins); `chips` are lineChips' placed chips; the width is measured as drawn.
 */
export function foldPills(layout: TreeLayout, families: FoldFamily[], stems: Map<string, FoldStem>, chips: ChipSpec[], words: TreeWords, measure: Measure = tableMeasure): PillSpec[] {
  const width = (f: FoldFamily) => {
    const text = f.kids.length === 1 ? words.fold.child : wordFill(words.fold.children, { n: f.kids.length });
    return Math.ceil(measure(text, 600) - [...text].length * YEARS_LETTER_SPACING + 24 + 3 + 20);
  };
  const kept: PillObstacle[] = chips.map((c) => {
    const [x1, y1, x2, y2] = chipBox(c);
    return { x1, y1, x2, y2, pad: 8 };
  });
  return placeFoldPills(layout, families, stems, (f) => ({ w: width(f), h: PILL_H }), kept).map((p) => ({
    key: `fold:${p.key}`,
    person: p.id,
    parents: [...p.parents],
    count: p.children,
    folded: p.descendants,
    x: p.x,
    y: p.y + PILL_H / 2,
    stemY: p.stemY,
    path: p.path,
    w: p.w,
  }));
}

/** The line of each folded family down to its pill (DECISIONS §12.13: the family keeps its stem): one segment per
 * piece of the pill's `path`, kind "descent", group = the pill's key, id "stem:{pill key}" for the first piece and
 * "stem:{pill key}:{i}" for the bar and the drop of a pill in the stand-in's slot. */
export function pillStems(pills: PillSpec[]): LineSegment[] {
  const out: LineSegment[] = [];
  for (const p of pills)
    for (let i = 1; i < p.path.length; i++) {
      const [x1, y1] = p.path[i - 1];
      const [x2, y2] = p.path[i];
      if (Math.abs(x2 - x1) + Math.abs(y2 - y1) < 0.5) continue;
      out.push({ id: i === 1 ? `stem:${p.key}` : `stem:${p.key}:${i - 1}`, kind: "descent", group: p.key, people: [...p.parents], x1, y1, x2, y2 });
    }
  return out;
}

/** A pill's box in world px, [left, top, right, bottom]. */
export function pillBox(p: Pick<PillSpec, "x" | "y" | "w">): [number, number, number, number] {
  return [p.x - p.w / 2, p.y - PILL_H / 2, p.x + p.w / 2, p.y + PILL_H / 2];
}
```
`frontend/lib/tree-lines.test.mjs` (its first four tests are the kit's four §12.4 cases on the same scene):
```js
// DECISIONS §8.3, §8.4, §11.4, §11.5, §12.4 and §12.12. The first four tests are the §12.4 cases of
// docs/redesign/reference/kit/tools/fit.test.mjs on the same scene; the rest run on the engine fixtures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutSegments, segmentPath, findCrossings, drawRuns, strokeWidth, jalurIds, markPath, jalurPaths, lineChips, chipWidth, chipBox, linesUnder, foldPills, pillStems, pillBox } from "./tree-lines.ts";
import { computeTreeLayout, GEOMETRY_FULL, GEOMETRY_COMPACT } from "./tree-layout.ts";
import { familyGraph, defaultRoot, lineageSet, foldGraph, hiddenFor, foldFamilies, withStandIns, splitStandIns } from "./lineage.ts";
import { andaTabRect } from "./card-fit.ts";
import { treeWords } from "./tree-words.ts";
import { scenarios, rahman, rahmanRedacted } from "./test-fixtures/scenarios.mjs";
import { bigFamily } from "./test-fixtures/fam.mjs";

// two families crossing: family "a" (first in engine order) has a horizontal bar, family "b" a stem through it
const crossScene = () => [
  { id: "b:a", kind: "descent", group: "a", x1: 50, y1: 100, x2: 250, y2: 100 },
  { id: "d:a1", kind: "descent", group: "a", x1: 50, y1: 100, x2: 50, y2: 180 },
  { id: "s:b", kind: "descent", group: "b", x1: 150, y1: 40, x2: 150, y2: 160 },
  { id: "c:b", kind: "couple", group: "b", x1: 120, y1: 40, x2: 180, y2: 40 },
];

test("§12.4: crossings between families are found; the later family carries the casing; own junctions never count", () => {
  const c = findCrossings(crossScene(), ["a", "b"]);
  assert.deepEqual(c.map((x) => [x.late, x.early, x.x, x.y, x.kind]), [["s:b", "b:a", 150, 100, "cross"]]);
  assert.equal(findCrossings(crossScene(), ["b", "a"])[0].late, "b:a");
  assert.deepEqual(findCrossings(crossScene().map((s) => ({ ...s, group: "x" }))), []);
  const t = findCrossings([{ id: "p", group: "a", x1: 0, y1: 0, x2: 100, y2: 0 }, { id: "q", group: "b", x1: 50, y1: 0, x2: 50, y2: 60 }], ["a", "b"]);
  assert.deepEqual(t.map((x) => x.kind), ["touch"]);
});

test("§12.4 static: each family drawn as one group, its casings (canvas, width + 4) right before its own strokes", () => {
  const segs = crossScene();
  const runs = drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"]));
  assert.deepEqual(runs.map((r) => r.role), ["line", "line", "casing", "line", "line"]);
  assert.equal(runs.at(-1).key, "c:b", 'the "=" is drawn last in its family');
  assert.equal(strokeWidth(runs[2].seg) + 4, 6, "the casing is the stroke + 4");
  const plain = segs.map((s) => (s.id === "s:b" ? { ...s, x1: 300, x2: 300 } : s));
  assert.ok(!drawRuns(plain, ["a", "b"], findCrossings(plain, ["a", "b"])).some((r) => r.role === "casing"));
});

test("§12.4 + §11.5: the path stays whole where a later family crosses it (a path patch on top)", () => {
  const segs = crossScene();
  segs[0].onPath = true;
  const runs = drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"]));
  assert.deepEqual(runs.slice(-2).map((r) => [r.role, r.key]), [["patch-casing", "casing:patch:b:a@s:b"], ["patch", "patch:b:a@s:b"]]);
  assert.deepEqual([runs.at(-1).at, runs.at(-1).dir, runs.at(-1).half, strokeWidth(runs.at(-1).seg)], [[150, 100], [1, 0], 5, 3]);
  assert.deepEqual([runs.at(-1).toStart, runs.at(-1).toEnd], [100, 100], "world px from the crossing to the piece's ends");
  const near = segs.map((s) => (s.id === "s:b" ? { ...s, x1: 53, x2: 53 } : s.id === "c:b" ? { ...s, x1: 23, x2: 83 } : s));
  const clip = drawRuns(near, ["a", "b"], findCrossings(near, ["a", "b"])).at(-1);
  assert.deepEqual([clip.role, clip.toStart, clip.toEnd], ["patch", 3, 197], "a patch never runs past its piece (the kit's patchSeg clip)");
  segs[2].onPath = true;
  assert.ok(!drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"])).some((r) => r.role.startsWith("patch")));
});

test("§12.4 live data: casings keyed \"casing:<key>\" right before the line they case", () => {
  const segs = crossScene();
  const runs = drawRuns(segs, ["a", "b"], findCrossings(segs, ["a", "b"]));
  assert.deepEqual(runs.map((r) => r.key), ["b:a", "d:a1", "casing:s:b", "s:b", "c:b"]);
  assert.equal(runs[2].seg, runs[3].seg, "the casing is the same segment, so it moves with it");
});

const W = treeWords("id");
const idOf = (f, n) => f.people.find((p) => p.name === n).id;
const pk = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`);
const lay = (f, opts) => computeTreeLayout(f.people, f.rels, opts);

test("§8.3 Rahman for members: \"=\" couples, the divorced pair's gap on Nadia's side, Fajar's ring, every drop reaching its card", () => {
  const f = rahman();
  const L = lay(f, { geometry: GEOMETRY_FULL });
  const { segments, groups } = layoutSegments(L, { privateMarks: true });
  const seg = (id) => segments.find((s) => s.id === id);
  const [bapak, siti, ahmad, nadia, rina, fajar] = ["H. Bapak Rahman", "Hj. Ibu Siti", "Ahmad Rahman", "Nadia", "Rina", "Fajar"].map((n) => idOf(f, n));
  assert.equal(seg(`couple:${pk(bapak, siti)}`).kind, "couple");
  assert.equal(seg(`couple:${pk(ahmad, rina)}`).kind, "couple");
  const div = seg(`couple:${pk(ahmad, nadia)}`);
  assert.deepEqual([div.kind, div.exSide], ["coupleDivorced", "left"]);
  assert.ok(segmentPath(div).ticks && segmentPath(div).d.split("M").length === 3, "a 10 px gap with two ticks");
  const ring = segments.find((s) => s.kind === "adoptedDrop");
  assert.ok(ring.id.endsWith(`:${fajar}`) && ring.ring[1] === L.families.find((x) => x.children.includes(fajar)).barY + 6);
  for (const s of segments) assert.ok(groups.includes(s.group), s.id);
  assert.deepEqual(groups.filter((g) => g.startsWith("family:")), L.families.map((x) => `family:${x.key}`));
  const byId = new Map(L.nodes.map((n) => [n.id, n]));
  for (const s of segments.filter((x) => x.id.startsWith("drop:"))) {
    const end = s.points ? s.points.at(-1) : [s.x2, s.y2];
    const child = byId.get(Number(s.id.split(":").at(-1)));
    assert.deepEqual(end, [child.x + 92, child.y], s.id);
  }
  assert.deepEqual(findCrossings(segments, groups), [], "Rahman draws without crossings");
});

test("§11.13 Rahman on a public link: Ahmad and Nadia as a co-parent bracket, no members' marks", () => {
  const { f, ranks } = rahmanRedacted();
  const L = lay(f, { geometry: GEOMETRY_COMPACT, ranks });
  const { segments } = layoutSegments(L, { privateMarks: false });
  const u = segments.find((s) => s.id === `union:${pk(idOf(f, "Ahmad Rahman"), idOf(f, "Nadia"))}`);
  assert.equal(u.kind, "coupleCoparent");
  assert.equal(u.points.length, 4, "stub, join, stub");
  assert.deepEqual([...new Set(segments.map((s) => s.kind))].sort(), ["couple", "coupleCoparent", "descent"]);
});

test("§12.4 crossings on the fixtures: only between families, always with the later family as `late`", () => {
  let total = 0;
  for (const sc of scenarios.filter((s) => !s.big)) {
    const L = computeTreeLayout(sc.build().people, sc.build().rels, { geometry: GEOMETRY_FULL });
    const { segments, groups } = layoutSegments(L, { privateMarks: true });
    const order = new Map(groups.map((g, i) => [g, i]));
    for (const c of findCrossings(segments, groups)) {
      total++;
      assert.ok(c.earlyGroup !== c.lateGroup && order.get(c.earlyGroup) < order.get(c.lateGroup), `${sc.id}: ${c.early} / ${c.late}`);
    }
  }
  assert.ok(total > 0, "some fixtures cross (hub brackets, n09)");
});

test("§11.5 Jalur: from the centred person to the selected one, else the selected person's ancestor line", () => {
  const f = rahman();
  const [bapak, ahmad, budi, hana] = ["H. Bapak Rahman", "Ahmad Rahman", "Budi", "Hana"].map((n) => idOf(f, n));
  assert.deepEqual(jalurIds(f.rels, bapak, hana), [bapak, ahmad, budi, hana]);
  assert.deepEqual(jalurIds(f.rels, hana, hana), [hana, budi, ahmad, bapak]);
  assert.deepEqual(jalurIds(f.rels, null, hana), [hana, budi, ahmad, bapak]);
  assert.deepEqual(jalurIds(f.rels, bapak, null), []);
  const L = lay(f, { geometry: GEOMETRY_FULL });
  const { segments } = layoutSegments(L, { privateMarks: true });
  const on = markPath(segments, L, [bapak, ahmad, budi, hana]).filter((s) => s.onPath).map((s) => s.id);
  const fam = (c) => L.families.find((x) => x.children.includes(c)).key;
  for (const id of [`couple:${pk(bapak, idOf(f, "Hj. Ibu Siti"))}`, `stem:${fam(ahmad)}`, `drop:${fam(ahmad)}:${ahmad}`, `couple:${pk(ahmad, idOf(f, "Nadia"))}`, `stem:${fam(budi)}`, `drop:${fam(budi)}:${budi}`, `couple:${pk(budi, idOf(f, "Gita"))}`, `drop:${fam(hana)}:${hana}`])
    assert.ok(on.includes(id), id);
  for (const id of on) assert.ok(!id.includes(`:${idOf(f, "Citra")}`) && !id.includes(`:${idOf(f, "Dewi Rahman, S.Pd.")}`), `${id} is off the path`);
  assert.equal(jalurPaths(L, [bapak, ahmad, budi, hana]).length, on.length);
  // a secondary parent is a chip, never a line: the Jalur goes through the parents a child is drawn under
  const sf = scenarios.find((s) => s.id === "secondary").build();
  const SL = lay(sf, { geometry: GEOMETRY_FULL });
  const ss = layoutSegments(SL, { privateMarks: true }).segments;
  const ids = jalurIds(sf.rels, idOf(sf, "Darmo"), idOf(sf, "Budi"), sf.people);
  assert.deepEqual(ids.map((x) => sf.people.find((p) => p.id === x).name), ["Darmo", "Bu Dewi", "Budi"]);
  for (let i = 1; i < ids.length; i++) assert.ok(markPath(ss, SL, [ids[i - 1], ids[i]]).some((s) => s.onPath), `the step ${ids[i - 1]} to ${ids[i]} is drawn`);
  assert.deepEqual(jalurIds(sf.rels, null, idOf(sf, "Budi"), sf.people), [idOf(sf, "Budi"), idOf(sf, "Bu Dewi"), idOf(sf, "Darmo")]);
});

test("§8.3 / §8.4 chips on Rahman: members see ke-n, cerai, hingga and angkat; a public link sees hingga only", () => {
  const f = rahman();
  const people = new Map(f.people.map((p) => [p.id, p]));
  const L = lay(f, { geometry: GEOMETRY_FULL });
  const { segments } = layoutSegments(L, { privateMarks: true });
  const chips = lineChips(L, segments, { relationships: f.rels, people, words: W, privateMarks: true });
  assert.deepEqual(chips.map((c) => c.text).sort(), ["angkat", "hingga 2015", "ke-1 · cerai 2001", "ke-2"]);
  const an = chips.find((c) => c.text.startsWith("ke-1"));
  const fam = L.families.find((x) => x.parents.includes(idOf(f, "Nadia")));
  const ahmadNode = L.nodes.find((n) => n.id === idOf(f, "Ahmad Rahman"));
  assert.deepEqual([an.x, an.y, an.anchor], [fam.stemX, ahmadNode.y + 76 + 4, "centre"]);
  assert.equal(an.w, chipWidth("ke-1 · cerai 2001"));
  const ang = chips.find((c) => c.text === "angkat");
  const fajar = L.nodes.find((n) => n.id === idOf(f, "Fajar"));
  const fajarFam = L.families.find((x) => x.children.includes(fajar.id));
  assert.deepEqual([ang.x, ang.anchor, ang.y], [fajar.x + 92, "centre", fajarFam.barY + 14], "on the drop, under the ring");
  assert.ok(ang.y + 24 <= fajar.y, "never into the child's card");
  const { f: pf, ranks } = rahmanRedacted();
  const PL = lay(pf, { geometry: GEOMETRY_COMPACT, ranks });
  const ps = layoutSegments(PL, { privateMarks: false }).segments;
  assert.deepEqual(lineChips(PL, ps, { relationships: pf.rels, people: new Map(pf.people.map((p) => [p.id, p])), words: W, privateMarks: false }).map((c) => c.text), ["hingga 2015"]);
});

/** Fold `folded` in the view `set` as TreeView does (DECISIONS §12.13, §12.14): lib/lineage.ts foldGraph on the view,
 * hiddenFor, foldFamilies, withStandIns and splitStandIns; then the line model, the chips, the pills (placeFoldPills,
 * through foldPills) and the pills' stems. */
function foldScene(f, set, folded, { geometry, ranks, privateMarks = true } = {}) {
  const sub = (ids) => [f.people.filter((p) => ids.has(p.id)), f.rels.filter((r) => ids.has(r.person_a) && ids.has(r.person_b))];
  const fg = foldGraph(familyGraph(...sub(set)));
  const collapsed = new Set(folded);
  const hidden = hiddenFor(collapsed, fg);
  const shown = new Set([...set].filter((x) => !hidden.has(x)));
  const families = foldFamilies(collapsed, hidden, shown, fg);
  const [people, rels] = sub(shown);
  const { layout: L, stems } = splitStandIns(computeTreeLayout(...withStandIns(people, rels, families), { geometry, ranks }), families);
  const { segments, groups } = layoutSegments(L, { privateMarks });
  const chips = lineChips(L, segments, { relationships: rels, people: new Map(people.map((p) => [p.id, p])), words: W, privateMarks });
  const pills = foldPills(L, families, stems, chips, W);
  return { hidden, shown, families, L, stems, segments: [...segments, ...pillStems(pills)], groups: [...groups, ...pills.map((p) => p.key)], chips, pills };
}

test("§8.4 + §12.13 fold pills: one per folded family, on its own stem, 12 px below the pair or the co-parent join, 8 px below the couple's chip", () => {
  for (const [label, f, ranks] of [["member", rahman(), undefined], ["public", rahmanRedacted().f, rahmanRedacted().ranks]]) {
    const all = new Set(f.people.map((p) => p.id));
    const ahmad = idOf(f, "Ahmad Rahman");
    const s = foldScene(f, all, [ahmad], { geometry: GEOMETRY_FULL, ranks, privateMarks: label === "member" });
    assert.deepEqual(s.pills.map((p) => p.count), [2, 2], `${label}: "2 anak" under each of Ahmad's two families`);
    assert.ok(!s.L.nodes.some((n) => s.families.some((fam) => fam.standIn === n.id)), `${label}: no stand-in card`);
    for (const p of s.pills) {
      assert.equal(p.person, ahmad, `${label}: the pill opens Ahmad's fold`);
      const [a, b] = p.parents.map((id) => s.L.nodes.find((n) => n.id === id));
      assert.ok(p.x > Math.min(a.x, b.x) + 184 - 0.5 && p.x < Math.max(a.x, b.x) + 0.5, `${label}: ${p.key} between its pair`);
      const st = s.stems.get(p.key.slice("fold:".length));
      assert.equal(p.x, st.x, `${label}: ${p.key} on its family's stem`);
      const chip = s.chips.find((c) => c.key.startsWith("chip:couple:") && p.parents.every((x) => c.people.includes(x)));
      assert.equal(p.y - 16, chip ? chip.y + 24 + 8 : Math.max(a.y + 76, st.y) + 12, `${label}: ${p.key} top`);
      const stem = s.segments.find((x) => x.id === `stem:${p.key}`);
      assert.deepEqual([stem.x1, stem.y1, stem.x2, stem.y2], [p.x, st.y, p.x, p.y - 16], `${label}: the stem reaches the pill`);
    }
    assert.equal(s.pills.filter((p) => s.chips.some((c) => c.key.startsWith("chip:couple:") && p.parents.every((x) => c.people.includes(x)))).length, label === "member" ? 2 : 0);
  }
});

test("§12.14 a pending child is never folded: it stays drawn under its parents, and their pill on the family's stem counts the folded children only", () => {
  const f = scenarios.find((x) => x.id === "04-polygamy-4-wives").build();
  const [umar, khadijah] = ["Haji Umar", "Khadijah"].map((n) => idOf(f, n));
  const sorted = (...ids) => [...ids].sort((a, b) => a - b);
  // Kirana, proposed as the child of Haji Umar and Khadijah (a bracketed marriage): a ghost as lib/proposals.ts
  // buildGhosts makes it (negative ids, `_pending` = the change request's id)
  f.people.push({ id: -1001, tree: 1, name: "Kirana", gender: "female", birth_date: null, death_date: null, is_living: true, photo: null, notes: "", is_archived: false, created_at: "", _pending: 7 });
  for (const [i, p] of [umar, khadijah].entries()) f.rels.push({ id: -1002 - i, tree: 1, type: "parent_child", person_a: p, person_b: -1001, start_date: null, end_date: null, is_biological: true, _pending: 7 });
  const all = new Set(f.people.map((p) => p.id));
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const s = foldScene(f, all, [umar], { geometry });
    assert.ok(!s.hidden.has(-1001), "Kirana is never folded");
    const fam = s.L.families.find((q) => q.children.includes(-1001));
    assert.deepEqual([sorted(...fam.parents), fam.children], [sorted(umar, khadijah), [-1001]], "Kirana stays drawn under the pair; the stand-in is not drawn");
    const key = sorted(umar, khadijah).join(":");
    const pill = s.pills.find((p) => p.key === `fold:${key}`);
    assert.deepEqual([pill.count, pill.folded, pill.x, pill.stemY], [2, 2, fam.stemX, fam.stemY], '"2 anak" (Kamal, Kartini, never Kirana) on the bracket\'s stem');
    const mine = new Set(s.segments.filter((x) => x.group === `family:${fam.key}`).map((x) => x.id));
    for (const p of s.pills) {
      const own = p.parents.length === 2 ? [`couple:${pk(...p.parents)}`, `union:${pk(...p.parents)}`] : [];
      const hits = linesUnder(pillBox(p), s.segments, p.key).filter((id) => !own.includes(id) && !(p === pill && mine.has(id)));
      assert.deepEqual(hits, [], `${p.key}: no line that is not its own`);
    }
  }
});

test("§12.14 fold pills never collide: folding W1 in r11, her bracketed family's pill follows its own line into the stand-in's empty slot", () => {
  const f = scenarios.find((x) => x.id === "r11-bracket-wife-single-child").build();
  const all = new Set(f.people.map((p) => p.id));
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const s = foldScene(f, all, [idOf(f, "W1")], { geometry });
    const order = (p) => s.stems.get(p.key.slice("fold:".length)).order;
    const [first, later] = [...s.pills].sort((a, b) => order(a) - order(b));
    assert.equal(s.pills.length, 2, "her own child's family and her bracketed marriage's: stems 40 px apart");
    assert.equal(first.path.length, 2, "the first pill (engine order) on its own stem");
    const slot = s.stems.get(later.key.slice("fold:".length)).slot;
    assert.equal(later.path.length, 4, "the later pill follows its family's line: stem, bar, drop");
    assert.ok(later.x === slot.x + slot.w / 2 && later.y - 16 >= slot.y - 0.01 && later.y + 16 <= slot.y + slot.h + 0.01, "inside the stand-in's slot");
    assert.deepEqual(s.segments.filter((x) => x.group === later.key).map((x) => x.id), [`stem:${later.key}`, `stem:${later.key}:1`, `stem:${later.key}:2`]);
  }
});

test("§12.13 drawn with the pills' stems, every card that had a line keeps one after any single fold (every fixture's line)", () => {
  const fixtures = [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ["rahman-redacted", rahmanRedacted().f], ["wide600", bigFamily(600, 7, 7)]];
  const lined = (s) => new Set(s.segments.flatMap((x) => x.people));
  let n = 0;
  for (const [id, f] of fixtures) {
    const g = familyGraph(f.people, f.rels);
    const root = defaultRoot(g);
    if (root == null) continue;
    const set = lineageSet(g, root);
    const before = lined(foldScene(f, set, [], { geometry: GEOMETRY_COMPACT }));
    for (const p of set) {
      if (!(g.children.get(p) ?? []).some((c) => set.has(c))) continue;
      n++;
      const s = foldScene(f, set, [p], { geometry: GEOMETRY_COMPACT });
      assert.ok(s.shown.has(p), `${id}: folded ${p} stays`);
      const now = lined(s);
      for (const x of s.shown) if (before.has(x)) assert.ok(now.has(x), `${id}: fold ${p}: ${x} keeps a line`);
    }
  }
  assert.ok(n > 800, `${n} folds`);
});

test("§12.3 no chip, \"Anda\" tab or fold pill covers a line that is not its own; no pill on a pill or a card (every fixture, FULL and COMPACT, members)", (t) => {
  const meets = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const found = [];
  let items = 0;
  for (const sc of scenarios.filter((s) => !s.big)) {
    const f = sc.build();
    const g = familyGraph(f.people, f.rels);
    const all = new Set(f.people.map((p) => p.id));
    for (const [preset, geometry] of [["full", GEOMETRY_FULL], ["compact", GEOMETRY_COMPACT]]) {
      const open = foldScene(f, all, [], { geometry });
      for (const c of open.chips) {
        items++;
        for (const hit of linesUnder(chipBox(c), open.segments, c.group)) found.push(`${sc.id} ${preset}: chip "${c.text}" over ${hit}`);
      }
      const tab = andaTabRect(preset);
      for (const n of open.L.nodes) {
        items++;
        for (const hit of linesUnder([n.x + tab.x, n.y + tab.y, n.x + tab.x + tab.w, n.y + tab.y + tab.h], open.segments)) found.push(`${sc.id} ${preset}: tab of ${n.id} over ${hit}`);
      }
      for (const p of all) {
        if (!(g.children.get(p) ?? []).length) continue;
        const s = foldScene(f, all, [p], { geometry });
        const G = s.L.geometry;
        const cards = s.L.nodes.map((n) => [n.x, n.y, n.x + G.nodeW, n.y + G.nodeH]);
        s.pills.forEach((pill, i) => {
          items++;
          const own = pill.parents.length === 2 ? [`couple:${pk(...pill.parents)}`, `union:${pk(...pill.parents)}`] : [];
          for (const hit of linesUnder(pillBox(pill), s.segments, pill.key)) if (!own.includes(hit)) found.push(`${sc.id} ${preset}: fold ${p}: pill ${pill.key} over ${hit}`);
          for (const other of s.pills.slice(0, i)) if (meets(pillBox(pill), pillBox(other))) found.push(`${sc.id} ${preset}: fold ${p}: pill ${pill.key} on pill ${other.key}`);
          if (cards.some((c) => meets(pillBox(pill), c))) found.push(`${sc.id} ${preset}: fold ${p}: pill ${pill.key} on a card`);
        });
      }
    }
  }
  t.diagnostic(`${items} chips, tabs and pills checked`);
  assert.ok(items > 5000, `${items} items checked`);
  assert.deepEqual(found, []);
});
```
`frontend/lib/card-fit.kit.test.mjs` (it imports the kit's `tree-draw.mjs` from `docs/redesign/reference/kit/`, which
reads its JSON with `node:fs`; only tests import it):
```js
// The ports of Tasks 6 and 7 against the kit itself (docs/redesign/reference/kit/tree-draw.mjs, the reference
// implementation of DECISIONS §12.1-§12.4): the same output on a fixed corpus. A change on either side fails here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitYearsLine, cardModel, andaTabRect } from "./card-fit.ts";
import { layoutSegments, findCrossings } from "./tree-lines.ts";
import { treeWords } from "./tree-words.ts";
import { computeTreeLayout, GEOMETRY_FULL, GEOMETRY_COMPACT } from "./tree-layout.ts";
import { scenarios } from "./test-fixtures/scenarios.mjs";

const KIT = await import("../../docs/redesign/reference/kit/tree-draw.mjs");
const W = treeWords("id");
const NAMES = ["Dewi Rahman, S.Pd.", "Prof. Dr. H. Muhammad Ilham Syafi'i, M.A.", "Kirana, S.Pd.", "H. Bapak Rahman", "Hj. Ibu Siti", "Ahmad Rahman", "Ni Luh Putu Ayu", "Citra", "Gita", "Raden Mas Bagus Wicaksono Adiningrat", "Ir. Bambang, M.T.", "Siti Nurhaliza, A.Md.", "Ayah Rizal", "Mbah Kakung & Mbah Putri"];
const YEARS = ["lahir 1985", "1940–2015", "± 1943–2020", "wafat, tahun belum diisi", "tahun belum diisi", "wafat 2015", "1880–?", "lahir 1965 di Denpasar, Bali, Indonesia", "", "Keponakan Anda", "Masih hidup", "Saudara sepupu dua kali Anda"];
const STATES = [[], ["deceased"], ["redacted"], ["pending"], ["claimed"], ["centred"], ["pendingEdit"], ["archived"], ["anda"], ["redacted", "anda"], ["reference"], ["reference", "selected"], ["selected"], ["deceased", "claimed"], ["placeholderPerson"]];

test("fitYearsLine and andaTabRect equal the kit's on 2,688 cases (names x years lines x preset x slot x lead x weight)", () => {
  let n = 0;
  for (const name of NAMES) for (const years of YEARS) for (const preset of ["full", "compact"]) for (const slot of [false, true]) for (const lead of [false, true]) for (const weight of [500, 600]) {
    n++;
    assert.deepEqual(fitYearsLine({ name, years, preset, slot, lead, weight }), KIT.fitYearsLine({ name, years, preset, slot, lead, weight }), `${name} / ${years} / ${preset} ${slot} ${lead} ${weight}`);
  }
  assert.equal(n, 2688);
  for (const preset of ["full", "compact"]) assert.deepEqual(andaTabRect(preset), KIT.andaTabRect(preset), preset);
});

test("cardModel says what the kit's nodeModel says: name, years, aria-label, title, icons, glyph, tab, selected", () => {
  let n = 0;
  for (const name of NAMES) for (const yearsLine of YEARS) for (const preset of ["full", "compact"]) for (const states of STATES) for (const kinWord of [undefined, "Bibi Anda", "Saudara sepupu dua kali Anda"]) {
    if (kinWord && !states.includes("redacted")) continue;
    n++;
    const k = KIT.nodeModel({ id: "x", name, yearsLine, states, kinWord }, { preset });
    const c = cardModel({ name, yearsLine, states, kinWord, preset }, W);
    const kit = { name: k.name, years: k.years, aria: k.aria, title: k.title, lead: k.lead?.icon ?? null, slot: k.slot?.icon ?? null, glyph: !k.noGlyph, tab: k.anda && !k.isRef ? k.tabIcon : null, selected: k.isSel };
    const port = { name: c.name, years: c.years, aria: c.aria, title: c.title, lead: c.lead, slot: c.slot?.icon ?? null, glyph: c.glyph, tab: c.tab ? c.tab.icon : null, selected: c.selected };
    assert.deepEqual(port, kit, `${name} / ${yearsLine} / ${preset} / ${states} / ${kinWord}`);
  }
  assert.equal(n, 6384);
});

test("findCrossings equals the kit's on every fixture's segments (FULL and COMPACT)", () => {
  let total = 0;
  for (const sc of scenarios.filter((s) => !s.big)) {
    const f = sc.build();
    for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
      const { segments, groups } = layoutSegments(computeTreeLayout(f.people, f.rels, { geometry }), { privateMarks: true });
      const ours = findCrossings(segments, groups);
      total += ours.length;
      assert.deepEqual(ours, KIT.findCrossings(segments, groups), sc.id);
    }
  }
  assert.ok(total > 0);
});
```
Values this module chose where DECISIONS and the kit are silent (Appendix 1): the divorce gap goes on the side of
the partner with fewer marriages in the layout (tie: right); a bracket ("=" under the row) gets no ticks, only its
chip ("cerai 2001"); "hingga {year}" uses the earlier known death year of the two partners and is left out when
neither has one; a chip that finds no free place on its stem stays where it was (the kit does the same); a pill keeps
8 px from every chip `lineChips` placed (the kit's and the reference TreeView's distance); the Jalur's ancestor line
climbs through the parent with the longest line above, ties to the lower id. The rest is the kit's rule
(TREE-STYLE.md section 4): the bracket chip at the bracket's foot (childless: its middle), the adoption chip on its
drop 14 px below the bar or beside it (left edge 12 px right of the drop, 8 px below the bar) when the row gap leaves
no room, a chip's slide limit 30 px above its family's bar, and the pill's place (`placeFoldPills`).

A pill in the stand-in's slot (ENGINE.md "Fold pills in the stand-in's slot"; the test "§12.14 fold pills never
collide: folding W1 in r11, …"): folding W1 in `r11-bracket-wife-single-child`, the engine puts the stems of her two
families (her own child's, and her bracketed marriage's with Hadi) 40 px apart under her card, closer than a pill is
wide. The first pill in engine order (`fold:4`) takes its place on its stem; the second (`fold:3:4`) has no clear
place on its own stem, so it follows its family's line as the engine draws it when open (stem, bar, drop) into the
stand-in's empty slot, and `pillStems` draws those three pieces. Over the single folds of every fixture this happens
only there (FULL and COMPACT); the coverage test pins nothing.

### 7.4 Acceptance
- `node --experimental-strip-types --test lib/tree-lines.test.mjs`: `pass 14`, `fail 0` (about 6 s; the coverage
  test reports "5106 chips, tabs and pills checked" and finds nothing).
- The pill tests bite (try each, then undo it; never commit it; measured): in `foldPills`, `const kept:
  PillObstacle[] = chips.map(` changed to `const kept: PillObstacle[] = chips.slice(0, 0).map(` (no chip kept clear)
  fails "§8.4 + §12.13 fold pills: …"; in `pillStems`, `i < p.path.length` changed to `i < Math.min(2,
  p.path.length)` (the first piece only) fails "§12.14 fold pills never collide: folding W1 in r11, …".
- `node --experimental-strip-types --test lib/card-fit.kit.test.mjs`: `pass 3`, `fail 0`.
- `grep -n "foldUnits\|STAND_IN_BASE\|foldPillSpots\|function placeFoldPills" frontend/lib/tree-lines.ts` prints
  nothing (folding and the pills' places are `lib/lineage.ts`'s).
- `npm test` and `npm run typecheck` pass.

### 7.5 Verify
```sh
cd frontend && node --experimental-strip-types --test lib/tree-lines.test.mjs lib/card-fit.kit.test.mjs && npm test && npm run typecheck
```

## Task 8: The camera math: `components/tree-view/camera.ts` (Part B, commit 4)

### 8.1 What
The pure camera of spec-editor §3 with the voids of DECISIONS §11.1 applied and the numbers of §8.6, §11.6 and
§7.4: k 0.2-2.0; Baca/Ikhtisar with the 0.85/0.95 hysteresis (`levelFor`); zoom about a point; the opening frame at
k 1 with the start card at 40 % of the safe height (`centreCam`), panned at most 40 px so that no card or chip in view
is cut (`openingCam`, §12.17); "Lihat semua" with the 0.2 floor (`fitCam`); the
minimal pan; and `TreeCamera`, which writes the camera at most once per animation frame, animates with the motion
tokens, flings with the inertia tokens, and stops on new input.

### 8.2 Where
`frontend/components/tree-view/camera.ts`, `frontend/lib/tree-camera.test.mjs` (new).

### 8.3 How
`frontend/components/tree-view/camera.ts` (it imports `lib/motion.ts` by a relative path with the `.ts` extension,
so `node --test` loads it; phase 00's `lib/motion.ts` must itself import nothing but relative `.ts` files, CONTRACTS
§4 and Appendix 2). If `lib/tree-camera.test.mjs` fails to load because `lib/motion.ts` imports something node
cannot load (an `@/` path, JSON, React), stop and describe it in the PR description; do not edit `lib/motion.ts`:
```ts
import { DUR, EASE, easing, INERTIA_DECAY, INERTIA_MAX_MS, prefersReducedMotion } from "../../lib/motion.ts";

/** The camera: screen = world * k + (x, y), in CSS px of the canvas element. */
export interface Cam {
  x: number;
  y: number;
  k: number;
}
/** A rectangle: world px for cards and the tree, canvas px for the safe viewport. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Level = "baca" | "ikhtisar";

/** DECISIONS §8.6, §11.6: k from 0.2 to 2.0; Baca from 0.9 (entered at 0.95 from Ikhtisar), Ikhtisar below (entered at
 * 0.85 from Baca); zoom buttons and double-tap step x 1.25 (spec-editor §3.4); the opening frame puts the start card's
 * centre at 40 % of the safe height; "visible" means 48 px inside the safe viewport (32 on a coarse pointer); a move of
 * more than 3 viewport widths jumps instead of animating. */
export const K_MIN = 0.2;
export const K_MAX = 2;
export const K_BACA = 0.9;
export const K_TO_IKHTISAR = 0.85;
export const K_TO_BACA = 0.95;
export const ZOOM_STEP = 1.25;
export const START_Y = 0.4;
/** The opening frame may leave that place by this many px to keep every card and chip in view whole (§12.17). */
export const START_SHIFT = 40;
export const MARGIN = { fine: 48, coarse: 32 } as const;
export const TRAVEL_JUMP = 3;
/** Drag threshold (a tap moves less), the fling threshold and the stop speed, spec-editor §3.6. */
export const DRAG_PX = 6;
export const FLING_MIN = 0.3;
export const FLING_STOP = 0.02;

export const clampK = (k: number) => Math.min(K_MAX, Math.max(K_MIN, k));

/** Baca or Ikhtisar for a scale, with the ±0.05 hysteresis around 0.9 (§8.6). */
export function levelFor(k: number, prev: Level): Level {
  if (prev === "baca") return k <= K_TO_IKHTISAR ? "ikhtisar" : "baca";
  return k >= K_TO_BACA ? "baca" : "ikhtisar";
}

/** Zoom to `k` (clamped) keeping the world point under the canvas point (px, py) where it is. */
export function zoomAbout(cam: Cam, k: number, px: number, py: number): Cam {
  const nk = clampK(k);
  return { k: nk, x: px - ((px - cam.x) / cam.k) * nk, y: py - ((py - cam.y) / cam.k) * nk };
}

/** The camera that puts `box`'s centre in the middle of the safe viewport horizontally, at 40 % of its height. */
export function centreCam(box: Box, safe: Box, k: number): Cam {
  const nk = clampK(k);
  return { k: nk, x: safe.x + safe.w / 2 - (box.x + box.w / 2) * nk, y: safe.y + safe.h * START_Y - (box.y + box.h / 2) * nk };
}

/** §12.17 "First frames never cut a card or a chip": the opening camera. `centreCam`, then the smallest pan of at most
 * START_SHIFT px (whole px, any direction) for which every box of `boxes` (world px: cards, chips, pills) that shows in
 * the safe viewport shows whole. No such pan (a wide tree): exactly `centreCam`. */
export function openingCam(box: Box, boxes: Iterable<Box>, safe: Box, k: number): Cam {
  const c = centreCam(box, safe, k);
  const right = safe.x + safe.w;
  const bottom = safe.y + safe.h;
  const near: { l: number; t: number; r: number; b: number }[] = [];
  for (const q of boxes) {
    const l = q.x * c.k + c.x;
    const t = q.y * c.k + c.y;
    const s = { l, t, r: l + q.w * c.k, b: t + q.h * c.k };
    if (s.r > safe.x - START_SHIFT && s.l < right + START_SHIFT && s.b > safe.y - START_SHIFT && s.t < bottom + START_SHIFT) near.push(s);
  }
  const whole = (dx: number, dy: number) =>
    near.every((s) => {
      const l = s.l + dx;
      const t = s.t + dy;
      const r = s.r + dx;
      const b = s.b + dy;
      if (r <= safe.x || l >= right || b <= safe.y || t >= bottom) return true;
      return l >= safe.x && r <= right && t >= safe.y && b <= bottom;
    });
  let best: { dx: number; dy: number; d: number } | null = null;
  for (let dy = -START_SHIFT; dy <= START_SHIFT; dy++)
    for (let dx = -START_SHIFT; dx <= START_SHIFT; dx++) {
      const d = dx * dx + dy * dy;
      if (d <= START_SHIFT * START_SHIFT && (!best || d < best.d) && whole(dx, dy)) best = { dx, dy, d };
    }
  return best ? { k: c.k, x: c.x + best.dx, y: c.y + best.dy } : c;
}

/** "Lihat semua" (§8.6): the scale that fits the world into the safe viewport (never above 1), floored at 0.2, centred
 * on the world's middle. `fitK` is the unfloored scale: below 0.2 the caller shows the "too big" toast. */
export function fitCam(world: Box, safe: Box): { cam: Cam; fitK: number } {
  const fitK = Math.min(1, safe.w / Math.max(1, world.w), safe.h / Math.max(1, world.h));
  const k = Math.max(K_MIN, fitK);
  return { fitK, cam: { k, x: safe.x + safe.w / 2 - (world.x + world.w / 2) * k, y: safe.y + safe.h / 2 - (world.y + world.h / 2) * k } };
}

/** The least pan that brings `box` (world px) `margin` px inside the safe viewport; unchanged when it already is. */
export function minimalPan(cam: Cam, box: Box, safe: Box, margin: number): Cam {
  const l = box.x * cam.k + cam.x;
  const t = box.y * cam.k + cam.y;
  const r = l + box.w * cam.k;
  const b = t + box.h * cam.k;
  let dx = 0;
  let dy = 0;
  if (r - l > safe.w - 2 * margin) dx = safe.x + safe.w / 2 - (l + r) / 2;
  else if (l < safe.x + margin) dx = safe.x + margin - l;
  else if (r > safe.x + safe.w - margin) dx = safe.x + safe.w - margin - r;
  if (b - t > safe.h - 2 * margin) dy = safe.y + safe.h / 2 - (t + b) / 2;
  else if (t < safe.y + margin) dy = safe.y + margin - t;
  else if (b > safe.y + safe.h - margin) dy = safe.y + safe.h - margin - b;
  return dx || dy ? { k: cam.k, x: cam.x + dx, y: cam.y + dy } : cam;
}

/** A camera between `a` and `b` at progress t (0..1): x, y and k move together. */
export function lerpCam(a: Cam, b: Cam, t: number): Cam {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, k: a.k + (b.k - a.k) * t };
}

/** The world element's CSS transform for a camera. */
export function camTransform(c: Cam): string {
  return `translate3d(${Math.round(c.x * 100) / 100}px, ${Math.round(c.y * 100) / 100}px, 0) scale(${Math.round(c.k * 10000) / 10000})`;
}

/** True when the move from `a` to `b` travels more than three viewport widths (then the camera jumps). */
export function isFar(a: Cam, b: Cam, viewW: number): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) > TRAVEL_JUMP * viewW && Math.abs(Math.log(a.k / b.k)) < 0.01;
}

export interface CameraHost {
  /** Writes the camera to the DOM (transform and --inv-k); called at most once per animation frame. */
  apply(cam: Cam): void;
  /** Called when a camera move or a fling ends by itself (not when stopped). */
  settle?(cam: Cam): void;
  now?(): number;
  raf?(cb: (t: number) => void): number;
  caf?(id: number): void;
  reduced?(): boolean;
}

/**
 * The camera of one tree view. Gestures call set() per pointer event; it writes at most once per frame. Programmatic
 * moves (animateTo) and flings run on requestAnimationFrame; any new input calls stop() first (spec-editor §3.2,
 * DECISIONS §7.2: the camera moves at most once per user action and never while a pointer is down).
 */
export class TreeCamera {
  cam: Cam;
  private host: CameraHost;
  private frame: number | null = null;
  private anim: { from: Cam; to: Cam; start: number; ms: number; ease: (t: number) => number } | null = null;
  private fling: { vx: number; vy: number; last: number; start: number } | null = null;

  constructor(host: CameraHost, cam: Cam = { x: 0, y: 0, k: 1 }) {
    this.host = host;
    this.cam = { ...cam, k: clampK(cam.k) };
  }

  private now(): number {
    return this.host.now ? this.host.now() : performance.now();
  }
  private reduced(): boolean {
    return this.host.reduced ? this.host.reduced() : prefersReducedMotion();
  }
  private schedule(): void {
    if (this.frame != null) return;
    const raf = this.host.raf ?? ((cb: (t: number) => void) => requestAnimationFrame(cb));
    this.frame = raf(() => this.tick());
  }
  private tick(): void {
    this.frame = null;
    const t = this.now();
    let done = false;
    if (this.anim) {
      const a = this.anim;
      const p = Math.min(1, (t - a.start) / a.ms);
      this.cam = lerpCam(a.from, a.to, a.ease(p));
      if (p >= 1) {
        this.cam = a.to;
        this.anim = null;
        done = true;
      }
    } else if (this.fling) {
      const f = this.fling;
      const dt = Math.max(1, t - f.last);
      f.last = t;
      this.cam = { ...this.cam, x: this.cam.x + f.vx * dt, y: this.cam.y + f.vy * dt };
      const decay = Math.pow(INERTIA_DECAY, dt / 16.67);
      f.vx *= decay;
      f.vy *= decay;
      if (Math.hypot(f.vx, f.vy) < FLING_STOP || t - f.start >= INERTIA_MAX_MS) {
        this.fling = null;
        done = true;
      }
    }
    this.host.apply(this.cam);
    if (this.anim || this.fling) this.schedule();
    else if (done) this.host.settle?.(this.cam);
  }

  /** Puts the camera at `cam` (k clamped) on the next frame; stops any move. */
  set(cam: Cam): void {
    this.anim = null;
    this.fling = null;
    this.cam = { ...cam, k: clampK(cam.k) };
    this.schedule();
  }

  /** Moves to `to` over `ms` with a token easing; at once under reduced motion or when `ms` is 0. */
  animateTo(to: Cam, ms: number = DUR.camera, ease: keyof typeof EASE = "standard"): void {
    const target = { ...to, k: clampK(to.k) };
    this.fling = null;
    if (ms <= 0 || this.reduced()) {
      this.anim = null;
      this.cam = target;
      this.schedule();
      this.host.settle?.(target);
      return;
    }
    this.anim = { from: { ...this.cam }, to: target, start: this.now(), ms, ease: easing(ease) };
    this.schedule();
  }

  /** Inertia after a drag released at (vx, vy) px/ms: decays 0.94 a frame, at most 600 ms; none under reduced motion
   * or below 0.3 px/ms. Returns whether it started. */
  flingFrom(vx: number, vy: number): boolean {
    if (this.reduced() || Math.hypot(vx, vy) < FLING_MIN) return false;
    this.anim = null;
    const t = this.now();
    this.fling = { vx, vy, last: t, start: t };
    this.schedule();
    return true;
  }

  /** Stops a move or a fling where it is (new input: pointerdown, wheel, a key). Returns whether one was running. */
  stop(): boolean {
    const running = !!(this.anim || this.fling);
    if (this.anim) this.cam = lerpCam(this.anim.from, this.anim.to, this.anim.ease(Math.min(1, (this.now() - this.anim.start) / this.anim.ms)));
    this.anim = null;
    this.fling = null;
    return running;
  }

  get moving(): boolean {
    return !!(this.anim || this.fling);
  }

  dispose(): void {
    if (this.frame != null) (this.host.caf ?? ((id: number) => cancelAnimationFrame(id)))(this.frame);
    this.frame = null;
    this.anim = null;
    this.fling = null;
  }
}
```
`frontend/lib/tree-camera.test.mjs`:
```js
// The camera math of components/tree-view/camera.ts (DECISIONS §8.6, §11.6, §7.4; spec-editor §3 minus its voids).
import { test } from "node:test";
import assert from "node:assert/strict";
import { levelFor, zoomAbout, centreCam, openingCam, fitCam, minimalPan, clampK, TreeCamera, K_MIN, K_MAX } from "../components/tree-view/camera.ts";

test("§8.6 levels: Baca from 0.9, Ikhtisar below, with the 0.85 / 0.95 hysteresis", () => {
  assert.equal(levelFor(1, "baca"), "baca");
  assert.equal(levelFor(0.86, "baca"), "baca");
  assert.equal(levelFor(0.85, "baca"), "ikhtisar");
  assert.equal(levelFor(0.94, "ikhtisar"), "ikhtisar");
  assert.equal(levelFor(0.95, "ikhtisar"), "baca");
  assert.deepEqual([clampK(0.1), clampK(3)], [K_MIN, K_MAX]);
});

test("zooming about a point keeps that point still", () => {
  const c = zoomAbout({ x: 10, y: 20, k: 1 }, 1.25, 200, 100);
  const world = (cam, px, py) => [(px - cam.x) / cam.k, (py - cam.y) / cam.k];
  assert.deepEqual(world(c, 200, 100).map((v) => Math.round(v * 1e6) / 1e6), world({ x: 10, y: 20, k: 1 }, 200, 100));
  assert.equal(zoomAbout({ x: 0, y: 0, k: 1.9 }, 5, 0, 0).k, 2, "clamped at 2.0");
});

test("§8.6 opening frame: the start card centred horizontally, its centre at 40 % of the safe height, k 1", () => {
  const safe = { x: 0, y: 64, w: 1000, h: 600 };
  const c = centreCam({ x: 300, y: 500, w: 184, h: 76 }, safe, 1);
  assert.deepEqual([(300 + 92) * c.k + c.x, (500 + 38) * c.k + c.y, c.k], [500, 64 + 240, 1]);
});

test("§12.17 opening frame: a pan of at most 40 px so nothing in view is cut; exactly centred when none helps", () => {
  const safe = { x: 0, y: 0, w: 390, h: 600 };
  const start = { x: 500, y: 300, w: 148, h: 64 }; // on screen 121-269, 208-272
  const c = centreCam(start, safe, 1);
  const right = { x: 628, y: 400, w: 148, h: 64 }; // 249-397: 7 px past the right edge
  const left = { x: 352, y: 400, w: 148, h: 64 }; // -27-121
  const below = { x: 500, y: 650, w: 148, h: 64 }; // 558-622: 22 px past the bottom edge
  assert.deepEqual(openingCam(start, [start], safe, 1), c, "nothing cut: no pan");
  assert.deepEqual(openingCam(start, [start, right], safe, 1), { ...c, x: c.x - 7 });
  assert.deepEqual(openingCam(start, [start, right, below], safe, 1), { ...c, x: c.x - 7, y: c.y - 22 });
  assert.deepEqual(openingCam(start, [start, left, right], safe, 1), c, "cut on both sides: no pan helps");
});

test("§8.6 Lihat semua: fits up to k 1, floors at 0.2 centred on the tree's middle, and reports the raw fit", () => {
  const safe = { x: 0, y: 0, w: 1000, h: 800 };
  assert.equal(fitCam({ x: 0, y: 0, w: 500, h: 400 }, safe).cam.k, 1, "never zooms in past 1");
  const big = fitCam({ x: 0, y: 0, w: 20000, h: 3000 }, safe);
  assert.equal(big.cam.k, 0.2);
  assert.ok(big.fitK < 0.2);
  assert.deepEqual([10000 * big.cam.k + big.cam.x, 1500 * big.cam.k + big.cam.y], [500, 400]);
});

test("minimal pan: none when the card is inside the margin, else just enough", () => {
  const safe = { x: 0, y: 0, w: 800, h: 600 };
  const cam = { x: 0, y: 0, k: 1 };
  assert.equal(minimalPan(cam, { x: 100, y: 100, w: 184, h: 76 }, safe, 48), cam);
  assert.deepEqual(minimalPan(cam, { x: 700, y: 100, w: 184, h: 76 }, safe, 48), { x: -132, y: 0, k: 1 });
});

test("TreeCamera: one write per frame, a 400 ms move lands exactly, stop() keeps the partial position, reduced motion jumps", () => {
  let t = 0;
  const frames = [];
  const writes = [];
  const settled = [];
  const host = { now: () => t, raf: (cb) => frames.push(cb), caf: () => {}, apply: (c) => writes.push(c), settle: (c) => settled.push(c), reduced: () => false };
  const cam = new TreeCamera(host);
  cam.set({ x: 1, y: 1, k: 1 });
  cam.set({ x: 2, y: 2, k: 1 });
  assert.equal(frames.length, 1, "two sets in one frame: one frame");
  frames.shift()(t);
  assert.deepEqual(writes.at(-1), { x: 2, y: 2, k: 1 });
  cam.animateTo({ x: 102, y: 2, k: 1 }, 400);
  for (t = 0; t <= 400; t += 100) frames.shift()(t);
  assert.deepEqual(writes.at(-1), { x: 102, y: 2, k: 1 });
  assert.deepEqual(settled.at(-1), { x: 102, y: 2, k: 1 });
  t = 1000;
  cam.animateTo({ x: 502, y: 2, k: 1 }, 400);
  t = 1200;
  frames.shift()(t);
  assert.equal(cam.stop(), true);
  assert.ok(cam.cam.x > 102 && cam.cam.x < 502, "stopped part-way");
  const quick = new TreeCamera({ ...host, reduced: () => true });
  quick.animateTo({ x: 9, y: 9, k: 1 }, 400);
  assert.deepEqual(quick.cam, { x: 9, y: 9, k: 1 }, "reduced motion: at once");
  assert.equal(quick.flingFrom(2, 0), false, "no inertia under reduced motion");
});
```

### 8.4 Acceptance
- `node --experimental-strip-types --test lib/tree-camera.test.mjs`: `pass 7`, `fail 0`.
- `grep -nE "[0-9]+ms|cubic-bezier" frontend/components/tree-view/camera.ts` prints nothing (durations and easings
  come from `lib/motion.ts`).
- `npm test` and `npm run typecheck` pass; `QA_PHASE=02 npm run qa` ends with `Gate passed.` (Part B adds no route).

### 8.5 Verify
```sh
cd frontend
node --experimental-strip-types --test lib/tree-camera.test.mjs
npm test && npm run typecheck
QA_PHASE=02 npm run qa
```

---

## Part C1: The scene

- **Depends on:** Part B merged.
- **Branch:** `redesign/02-tree-scene`.
- **Files touched:** new: `frontend/app/qa/tree/{page.tsx,QaTree.tsx}`, `frontend/components/tree-view/{tree.css,
  TreeScene.tsx,TreeCard.tsx,TreeLines.tsx,LineChip.tsx,FoldPill.tsx}`, `docs/redesign/shots/02/before/*`; changed:
  `frontend/app/tokens.css` (`--inv-k`, `--patch-half`, `--patch-to` in the runtime group), `frontend/app/layout.tsx`
  (imports `tree.css`).
- **Size:** S (half a day), 2 commits.
- **What does not change here:** every screen. `/qa/tree` renders today's `TreeView`; the new scene is written and
  type-checked but nothing renders it until Part C2. The four `qa-tree-*` gate rows are added for the before-shots
  only and come back for good in Task 12, when they can pass.

**Read (Part C1):** CONTRACTS §2.1, §2.3, §5.1 (rows 19-21), §5.3 (all), §8 (route `/qa/tree`), §9.3, §9.5, §9.7;
DECISIONS §3.5, §4.6-§4.8, §8.1-§8.5, §11.3-§11.5, §12.1-§12.4, §12.12-§12.14; spec-editor §11.1-§11.4 (with the
voids of DECISIONS §11.1); BOARDS §2.2 ("Warna pohon"), §7.1 (Struktur); `docs/redesign/reference/kit/TREE-STYLE.md`;
the Next docs of "Before you start" item 2.

**Rules that bite in Part C1**
- `TreeScene` and its parts are server-safe: no `"use client"`, no hooks, no `window`, no event handlers. They
  render data attributes; `TreeView` (Part C2) handles every event by delegation on the canvas.
- `frontend/qa/routes.mjs` leaves this part as it was on `main`: the rows Task 9 appends for the before-shots fail
  the tree checks while today's renderer draws, so they are restored before the commit and added for good in
  Task 12.

## Task 9: `/qa/tree` and the before-shots (Part C1, commit 1)

### 9.1 What
The QA page that renders one tree full-bleed with no chrome (CONTRACTS §8, §9.5), and the phase's before-shots of
today's renderer on its four gate rows.

### 9.2 Where
`frontend/app/qa/tree/page.tsx`, `frontend/app/qa/tree/QaTree.tsx` (new), `docs/redesign/shots/02/before/` (new);
`frontend/qa/routes.mjs` (for the shots only, restored before the commit).

### 9.3 How
1. `page.tsx` (server component; read `page.md` and `not-found.md` first: `searchParams` is a Promise):
   ```tsx
   import { notFound } from "next/navigation";
   import QaTree from "./QaTree";

   export default async function QaTreePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
     if (process.env.NEXT_PUBLIC_QA !== "1") notFound();
     const sp = await searchParams;
     const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
     return <QaTree tree={one("tree") ?? "rahman"} audience={one("audience") === "public" ? "public" : "member"}
       preset={one("preset") ?? "auto"} view={one("view") ?? "lineage"} start={one("start")} selected={one("selected")}
       centred={one("centred")} you={one("you")} k={one("k")} folds={one("folds")} theme={one("theme")} />;
   }
   ```
2. `QaTree.tsx` (`"use client"`): loads the data, resolves names, renders the tree full-bleed
   (`<div data-testid="qa-tree" style={{ position: "fixed", inset: 0 }}>`). Its first child, always (also while the
   tree loads and on an error), is the page's one h1, for the gate's `one-h1` check: `<h1 className="sr-only">{name ?
   `Pohon keluarga ${name}` : "Pohon keluarga"}</h1>` with `name` the loaded tree's name (`.sr-only` is in
   `globals.css`).
   - `tree`: `rahman` is the tree named "Keluarga Besar Rahman"; `uji1` … `uji9` the tree whose name matches
     `/^Uji {n}\b/` (`seed_structures`), from `api.listTrees()`. `audience=member` loads `api.getGraph(tree.id)`
     (people, relationships, coparents) and sets `privateMarks` to `my_role` owner or editor;
     `audience=public` loads `fetchPublicShare("contoh-rahman")` (Rahman only), `privateMarks` false, variant
     `"share"`.
   - `start`, `selected`, `centred`, `you` are display names matched with `fullName(p)` (`lib/people.ts`);
     `preset` is `full`, `compact` or `auto` (by width); `view` a `TreeViewMode`; `k` a number (the opening scale);
     `folds` is `none` or display names separated by commas (Task 11 uses it; Appendix 2); `theme` `light` or
     `dark` sets `document.documentElement.dataset.theme` in an effect.
   - In this commit it renders today's `TreeView` (the Part A interim) with the props that exist:
     `people`, `relationships`, `coparents`, `privateMarks`, `variant`, `mainId` (centred, else start),
     `selectedId`. Task 11 changes this one element to the new props.
   - While loading it renders nothing but the h1; on an error it adds the error text in a `<p>` (QA only).
3. Before-shots. Append the rows `qa-tree-full`, `qa-tree-compact`, `qa-tree-public` and `qa-tree-leluhur` to
   `frontend/qa/routes.mjs` exactly as CONTRACTS §9.5 gives them (path, account, themes, `from` 02), in the file's
   format, then:
   ```sh
   cd frontend
   QA_PHASE=02 npm run qa -- --before --only qa-tree-full,qa-tree-compact,qa-tree-public,qa-tree-leluhur
   QA_PHASE=02 npm run qa -- --copy-shots --before --only qa-tree-full,qa-tree-compact,qa-tree-public,qa-tree-leluhur
   git restore qa/routes.mjs
   ```
   (if the kit refuses `--only` with `--before`, run `--before` alone). The copy writes the four rows' `phone` and
   `desktop` light shots into `docs/redesign/shots/02/before/`. Today's renderer fails the tree checks on these rows,
   so `routes.mjs` goes back to `main`'s version; Task 12 adds the four rows for good, and Parts D1 and D2 add
   `qa-tree-ikhtisar` (Task 15) and `qa-tree-600` (Task 19).

### 9.4 Acceptance
- `http://127.0.0.1:3200/qa/tree?tree=rahman&audience=member&preset=full` on the QA stack draws Keluarga Besar
  Rahman; without `NEXT_PUBLIC_QA=1` the route answers 404 (`npm run build && npm run start`, then `curl -sI`).
- `document.querySelectorAll("h1").length` is 1 on `/qa/tree`.
- Eight JPEG files in `docs/redesign/shots/02/before/`, together under 1 MB.
- `git diff main -- frontend/qa/routes.mjs` prints nothing.
- `npm test` and `npm run typecheck` pass.

### 9.5 Verify
```sh
cd frontend && npm test && npm run typecheck && ls -la ../docs/redesign/shots/02/before/ && git diff main -- qa/routes.mjs
```

## Task 10: `tree.css` and the scene: `TreeCard`, `TreeLines`, `LineChip`, `FoldPill`, `TreeScene` (Part C1, commit 2)

### 10.1 What
The server-safe drawing of one computed layout (CONTRACTS §5.3): cards (§8.2, §12.1-§12.3), lines with casings and
path patches (§8.3, §12.4, §12.12), chips (§8.4), fold pills (§8.4), Leluhur placeholder slots (§8.2), with the
DOM attributes of CONTRACTS §5.3 / §9.7.

### 10.2 Where
`frontend/components/tree-view/{tree.css,TreeScene.tsx,TreeCard.tsx,TreeLines.tsx,LineChip.tsx,FoldPill.tsx}`
(new), `frontend/app/tokens.css` (runtime group), `frontend/app/layout.tsx` (import).

### 10.3 How
1. `app/tokens.css`, runtime group (CONTRACTS §2.3): add `--inv-k: 1;` with the comment "1/k of the tree camera,
   written on `.tree-world` per frame (02): screen-constant sizes inside the world", and `--patch-half: 1;
   --patch-to: 1;` with the comment "a path patch half's screen length and its piece's end in world px, inline on
   each patch path (02)" (the `tokens` lint accepts only declared properties). `app/layout.tsx`: import
   `@/components/tree-view/tree.css` after `ui.css` (CONTRACTS §2.1 order).
2. `tree.css`, exactly:
   ```css
   /* Tree renderer (phase 02): DECISIONS §8, §12.1-§12.4. Tokens and tokens.css base classes only. The canvas and
      world rules carry the new renderer's attributes, so today's TreeView (same class names) is untouched. */
   .tree-canvas[data-testid="tree-canvas"] { position: relative; overflow: hidden; width: 100%; height: 100%; touch-action: none; background: var(--bg); }
   .tree-canvas[data-testid="tree-canvas"]:focus-visible { outline: 3px solid var(--focus); outline-offset: -3px; }
   .tree-world[data-tree-world] { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
   .tree-world[data-preset="full"] { --node-w: 184px; --node-pad-x: 12px; }
   .tree-world[data-preset="compact"] { --node-w: 148px; --node-pad-x: 10px; }
   .tree-world .tree-svg { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }

   /* cards: the text column is exactly 128 (FULL) / 96 (COMPACT) px: padding minus the border (kit nodeModel) */
   .tree-world .node { position: absolute; box-sizing: border-box; margin: 0; text-align: left; font: inherit;
     padding: calc(var(--node-pad-y) - 1.5px) calc(var(--node-pad-x) - 1.5px); }
   .tree-world .node.is-pending { padding: calc(var(--node-pad-y) - 2px) calc(var(--node-pad-x) - 2px); }
   .tree-world .node .nm { min-width: 0; }
   .tree-world .node .yr { min-width: 0; }
   .tree-world .node .yr .yt { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
   .tree-world .node .yr .lead { width: 16px; height: 16px; flex: none; }
   .tree-world .node .tone-muted { color: var(--muted); }
   .tree-world .node .tone-pending { color: var(--pending); }
   .tree-world .node .tone-soft { color: var(--ink-soft); }
   .tree-world .node .tone-link { color: var(--link); }
   .tree-world .node .yr.w600 { font-weight: 600; }
   .tree-world .node .you { left: calc(12px - 1.5px); top: calc(-24px - 1.5px); }
   .tree-world .node.is-pending .you { left: 10px; top: -26px; }
   /* reference card "sudah tampil" (§12.1, §12.12): outline on the canvas, no glyph, content centred */
   .tree-world .node.is-ref { background: var(--bg); grid-template-columns: 1fr; align-content: center; }
   .tree-world .node.is-ref .nm { color: var(--ink-soft); }
   .tree-world .node.is-ref .yr { grid-column: 1; }
   /* Leluhur placeholder slot (§8.2, members only): not interactive; its own font again, after `font: inherit` above */
   .tree-world .node.is-placeholder { cursor: default; font: 400 14px/18px var(--font-sans); display: flex; align-items: center; justify-content: center; gap: 4px; }

   /* lines: casings and the "=" gap are canvas-coloured erasures (§12.4) */
   .tree-svg .line-casing { stroke: var(--bg); stroke-width: 6; stroke-linecap: butt; }
   .tree-svg .line-casing.is-couple { stroke-width: 9; }
   .tree-svg .line-casing.is-path { stroke-width: 7; }
   .tree-svg .line-casing.is-thin { stroke-width: 5.5; }
   .tree-svg .line-descent.is-path, .tree-svg .line-path { stroke: var(--path); stroke-width: 3; }
   /* a path patch half: `--patch-half` screen px, never past its piece's end (`--patch-to` world px), from the crossing */
   .tree-svg .tree-patch { transform: scale(min(var(--inv-k), calc(var(--patch-to) / var(--patch-half)))); }

   /* chips and fold pills: positioned in world px; never interactive except the pill */
   .tree-world .line-chip { position: absolute; pointer-events: none; }
   .tree-world .line-chip.is-centre { transform: translateX(-50%); }
   .tree-world .line-chip.is-success { background: var(--success-tint); border-color: var(--success-edge); color: var(--success); }
   .tree-world .fold-hit { position: absolute; transform: translate(-50%, -50%); display: grid; place-items: center;
     min-width: max(48px, calc(48px * var(--inv-k))); height: max(48px, calc(48px * var(--inv-k)));
     padding: 0; border: 0; background: transparent; font: inherit; white-space: nowrap; cursor: pointer; }
   .tree-world .fold-hit:focus-visible { outline: none; }
   .tree-world .fold-hit:focus-visible .fold-pill { outline: 3px solid var(--focus); outline-offset: 2px; }
   @media (hover: hover) and (pointer: fine) { .tree-world .fold-hit:hover .fold-pill { border-color: var(--ink-soft); } }
   ```
   (Today's `.tree-canvas` and `.tree-world` rules in `globals.css` stay for the old renderer until Task 14 deletes
   them; the attribute selectors above never match its elements. The `.line-couple-gap` stroke and the casings are
   `--bg` on purpose: canvas-coloured erasures, not line colours. If the gate's `tree-lines` check fails on them,
   stop and describe it in the PR description (CONTRACTS §9.3 rule 2; Appendix 2 asks phase 00 to accept them);
   never recolour them.)
3. `TreeCard.tsx` (default export; props `card: CardModel` (lib/card-fit.ts), `kind: "node" | "ref"`,
   `personId: number`, `gender: string`, `x`, `y`, `w`, `h`, `tabbable: boolean`, `ghostRequest?: number`):
   ```tsx
   const LEAD = { clock: Clock, "circle-help": CircleHelp, "arrow-up-right": ArrowUpRight } as const;
   const SLOT = { clock: Clock, "locate-fixed": LocateFixed, "user-check": UserCheck, archive: Archive } as const;
   // inside the component:
   const Lead = card.lead ? LEAD[card.lead] : null;
   const Slot = card.slot ? SLOT[card.slot.icon] : null;
   return (
     <button type="button" className={cls} {...(kind === "ref" ? { "data-ref": personId } : { "data-node": personId })}
       {...(ghostRequest != null ? { "data-ghost": ghostRequest } : {})} tabIndex={tabbable ? 0 : -1}
       aria-label={card.aria} aria-pressed={kind === "node" ? card.selected : undefined} title={card.title}
       style={{ left: x, top: y, width: w, height: h }}>
       {card.tab && <span className="you" aria-hidden="true">{card.tab.icon && <User size={16} aria-hidden="true" />}{card.tab.word}</span>}
       {card.glyph && <GenderGlyph gender={gender} size={24} />}
       <span className={`nm${card.nameTone === "soft" ? " tone-soft" : ""}`}>{card.name}</span>
       <span className={`yr tone-${card.yearsTone}${card.yearsWeight === 600 ? " w600" : ""}`}>
         {Lead && <Lead size={16} aria-hidden="true" className={`lead tone-${card.leadTone}`} />}
         <span className="yt">{card.years}</span>
         {Slot && <Slot size={16} aria-hidden="true" className={`slot tone-${card.slot!.tone}`} />}
       </span>
     </button>
   );
   ```
   `cls` = `"node"` + ` is-deceased` / ` is-pending` / ` is-archived` / ` is-ref` from `card.frame` + ` is-selected`
   when `card.selected`. The icons are lucide-react (`Clock`, `CircleHelp`, `ArrowUpRight`, `LocateFixed`,
   `UserCheck`, `Archive`, `User`). The slot's words (`card.slot.sr`) are already at the end of `card.aria`, so the
   slot icon has no text of its own. Real cards carry `aria-pressed` (spec-editor §11.2); a reference card never
   does (§12.12). No photo, no initials, no chevron, no badge on a card (§8.2, §8.4, §11.3 item 6).
4. `TreeLines.tsx` (default export; props `items: DrawItem[]`): one `<g>` per group in order, `data-family` = the
   group. For a `line` item, by `seg.kind` (and `seg.onPath`):

   | Kind | Elements (each `<path d={segmentPath(seg).d}>`) |
   |---|---|
   | `descent`, `coupleCoparent` | `line-descent` (+ ` is-path` on the path) |
   | `couple` | `line-couple` (+ ` is-path`), then the same `d` with `line-couple-gap` |
   | `coupleDivorced` | as `couple`, plus `<path className="line-tick" d={ticks}>` |
   | `adoptedDrop` | `line-descent` (+ ` is-path`), then `<circle className="line-ring" cx cy r={5}>` |
   | `pending` | `line-pending` |
   | `placeholderLink` | `line-placeholder` |
   | `raisedDrop`, `twinFork` | nothing until phase 08 (gated: `GATES.asuh`, `GATES.kembar`) |

   A `casing` item: `<path className={"line-casing" + (couple ? " is-couple" : onPath ? " is-path" : kind ===
   "placeholderLink" ? " is-thin" : "")} d={segmentPath(seg).d}>` (the line's own path: a divorced "=" keeps its
   gap, as the kit's `casingModel`; an adopted drop's casing has no ring). A `patch-casing` / `patch` item is two
   halves drawn from the crossing, each its own path:
   ```tsx
   <g transform={`translate(${at[0]} ${at[1]})`}>
     <path className={cls + " tree-patch"} style={{ "--patch-half": half, "--patch-to": toStart } as React.CSSProperties} d={`M 0 0 L ${-half * dir[0]} ${-half * dir[1]}`} />
     <path className={cls + " tree-patch"} style={{ "--patch-half": half, "--patch-to": toEnd } as React.CSSProperties} d={`M 0 0 L ${half * dir[0]} ${half * dir[1]}`} />
   </g>
   ```
   with `cls` = `line-casing is-path` for the casing (`line-casing is-couple` for a couple piece) and the segment's
   own classes as above for the patch (an "=" patch draws each half with `line-couple is-path`, then with
   `line-couple-gap`). `tree.css` scales each half to min(`half` screen px, its piece's end).
5. `LineChip.tsx` (props `chip: ChipSpec`): `<span className={"line-chip" + (chip.tone === "pending" ? " is-pending"
   : chip.tone === "success" ? " is-success" : "") + (chip.anchor === "centre" ? " is-centre" : "")} style={{ left:
   chip.x, top: chip.y }} aria-hidden="true">` with `Clock` 16 (`pending`) or `Check` 16 (`success`, Task 18's
   "Disetujui") before the text. Chips are hidden from screen readers: the card `aria-label`s and the legend carry
   the meaning.
6. `FoldPill.tsx` (props `pill: PillSpec`, `text: string` (`"{n} anak"`, `"1 anak"`), `label: string`
   (`"{text}, buka"`), `tabbable: boolean`): `<button type="button" className="fold-hit"
   data-fold={pill.key.slice("fold:".length)} aria-label={label} tabIndex={tabbable ? 0 : -1} style={{ left: pill.x,
   top: pill.y }}><span className="fold-pill">{text}<ChevronDown size={16} aria-hidden="true" /></span></button>`.
   `data-fold` holds the folded family's key (`FoldFamily.key`), not a person id: one person can head two folded
   families (lead ruling 10). The visual pill is 32 tall; the hit box is 48 screen px at every k. Only the pills of
   the families of the canvas's tab-stop card are Tab stops (spec-editor §11.1: the canvas is one Tab stop, then the
   active card's fold pills).
7. `TreeScene.tsx` (default export, `TreeSceneProps` of CONTRACTS §5.3 plus the Appendix 2 additions
   `relationships`, `worldRef`, `folds`, `tabStopId`, `cull`): computes, in this order, with `const words =
   treeWords(locale)`, `const measure = props.measure ?? tableMeasure`:
   1. `ghostIds` = ids of `ghosts.people`; `pendingPairs` from relationships with `_pending` (`s:{low}:{high}` /
      `p:{parent}>{child}`).
   2. `{ segments, groups } = layoutSegments(layout, { privateMarks, ghostIds, pendingPairs })`. `layout` is the
      split layout (`splitStandIns`, Task 11): it has no stand-in.
   3. `chips = lineChips(layout, segments, { relationships, people, words, privateMarks, ghostIds, measure })`.
   4. `pills = folds ? foldPills(layout, folds.families, folds.stems, chips, words, measure) : []`;
      `lines = [...segments, ...pillStems(pills)]`; `order = [...groups, ...pills.map((p) => p.key)]`.
   5. `marked = pathIds?.length ? markPath(lines, layout, pathIds) : lines`; `items = drawRuns(marked, order,
      findCrossings(marked, order))`.
   6. Card models: for each `layout.nodes` entry, `cardModel({ name: fullName(p), yearsLine: lifespan(p, locale),
      yearsMuted, states, kinWord: relationWords?.get(id), preset, w: layout.geometry?.nodeW ?? (preset === "full" ?
      184 : 148), gender: p.gender }, words, measure)` with `states` from the data: `deceased` (`!is_living`),
      `redacted` (`_private_redacted`), `pending` (ghost id), `pendingEdit` (`ghosts.editCounts.get(id) > 0`),
      `centred` (`id === centredId`), `claimed` (`claimed_by != null`), `archived` (`is_archived`), `selected`
      (`id === selectedId`), `anda` (`id === youId`); `yearsMuted` = living without `birth_date`, or deceased
      without `birth_date` and `death_date`. Reference cards: `layout.refs` (`q.w` x `q.h`, name `"{a} & {b}"` for
      `q.ids`), `states: ["reference"]`.
   7. Renders `<div ref={worldRef} className="tree-world" data-tree-world="" data-zoom-level={level ?? "baca"}
      data-preset={preset} style={{ width: layout.width, height: layout.height }}>` containing, in this order: the
      `<svg className="tree-svg" width height aria-hidden="true">` with `<TreeLines items />`; the cards; the
      reference cards; the placeholder slots (only when `privateMarks`; Leluhur's `computePedigreeLayout` fills
      `layout.placeholders`, type `Placeholder { key, childId, role, x, y }`): for each `ph` of
      `layout.placeholders ?? []`, `<div key={ph.key} className="node is-placeholder" aria-hidden="true" style={{
      left: ph.x, top: ph.y, width: layout.geometry?.nodeW ?? (preset === "full" ? 184 : 148), height:
      layout.geometry?.nodeH ?? 76 }}>` with `Plus` 16 and the text `ph.role === "father" ? words.placeholder.father :
      words.placeholder.mother` ("Ayah belum diisi" / "Ibu belum diisi");
      the chips; the fold pills (`text` = `words.fold.child` for one child, else `wordFill(words.fold.children, { n:
      pill.count })`; `label` = `wordFill(words.fold.open, { text })`; `tabbable` = `tabStopId != null &&
      pill.parents.includes(tabStopId)`). Cards are siblings in reading order (row by row, left to right), so the
      tab order and screen readers follow the tree. `paper` adds `poster-sheet` to the world's class (print,
      phase 07).
   Wrap `TreeCard`, `LineChip` and `FoldPill` in `React.memo` (props are plain values).

### 10.4 Acceptance
- `grep -n "use client\|useState\|useEffect\|window\.\|document\." frontend/components/tree-view/{TreeScene,TreeCard,TreeLines,LineChip,FoldPill}.tsx`
  prints nothing.
- `grep -n "#[0-9A-Fa-f]\{3,6\}" frontend/components/tree-view/*.tsx frontend/components/tree-view/tree.css` prints
  nothing.
- `npm test` and `npm run typecheck` pass (the `ui-rules` and `tokens` static checks run on `tree.css`);
  `npm run build` succeeds.
- Part C1's last commit: `QA_PHASE=02 npm run qa` ends with `Gate passed.` (no `qa-tree-*` row yet); the workspace
  and the share page look as they did on `main` (today's renderer, untouched by `tree.css`).

### 10.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=02 npm run qa
```

---

## Part C2: The new TreeView

- **Depends on:** Part C1 merged.
- **Branch:** `redesign/02-tree-view`.
- **Files touched:** new: `frontend/components/tree-view/ZoomBar.tsx`, `docs/redesign/shots/02/*`; changed:
  `frontend/components/tree-view/{TreeView.tsx (rewritten),TreeScene.tsx,tree.css}`, `frontend/app/qa/tree/QaTree.tsx`,
  `frontend/app/qa/tree/page.tsx`, `frontend/lib/lineage.ts` (§12.15's `autoFold`) and `frontend/lib/lineage.test.mjs`
  (its test), `frontend/app/globals.css` (dead tree rules removed), `frontend/lib/i18n.tsx` (dead tree keys removed),
  `frontend/qa/routes.mjs` (four rows), the three callers.
- **Size:** L (1.5 days), 5 commits.
- **What does not change here:** the Ikhtisar overview, the rail, the legend (Part D1), relayout motion and culling
  (Part D2). At the end of Part C2 the tree reads as the new design at every k from 0.9 to 2.0; below 0.9 it still
  shows the cards (Part D1 swaps in the bars and labels); nothing animates except the camera and the selection
  colour.

**Read (Part C2):** CONTRACTS §2.1, §2.3, §5.1 (rows 1, 2, 5, 12, 19-26), §5.3 (all), §7.3 (storage keys), §8
(routes `/qa/tree`), §9.3, §9.5, §9.6 (browser checks `tree-lines`, `tree-names`, `tree-commits`, `targets`,
`axe`), §9.7; DECISIONS §3.5, §4.6-§4.8, §7.1-§7.4, §8.1-§8.6, §9 rows 20, 21, 24, §11.3-§11.6, §11.11, §12.1-§12.5,
§12.7, §12.10, §12.12-§12.15, §12.17 ("Ke Anda", after an add, first frames); ENGINE.md "Automatic folding"; spec-editor §3.1-§3.6 and §11.1-§11.3 (with the voids of
DECISIONS §11.1); BOARDS §2.2 ("Warna pohon"), §5.1 (Workspace S0, T-W1-T-W6), §7.1 (Struktur), §7.4 (Zoom);
`docs/redesign/reference/kit/TREE-STYLE.md`; the kit recipe `zoomBar` in `docs/redesign/reference/kit/recipes.mjs`
(find it with `grep -n "export function zoomBar" docs/redesign/reference/kit/recipes.mjs`); the Next docs of "Before
you start" item 2.

**Rules that bite in Part C2**
- Pan and zoom write the DOM through `TreeCamera` only. A `useState` that changes per pointer move or per frame is a
  `tree-commits` failure. React state changes at gesture end (debounced 120 ms), on a level change, on selection,
  on data.
- Every commit type-checks: Task 11 moves the three callers to the new props in the same commit as the rewrite
  (Task 13 then adds their interim controls).
- The four gate rows come back in Task 12, when the camera exists; before that, verify with `npm test` and `npm run
  typecheck`. The full gate must pass before the PR.
- Opening frame: k = 1 (or `openK`), never "fit all". The camera moves at most once per user action and never while
  a pointer is down; any pointerdown, wheel or key stops a running move.

## Task 11: `TreeView`: data, views, folding and layout (Part C2, commit 1)

### 11.1 What
`TreeView.tsx` rewritten to CONTRACTS §5.3 (`TreeViewProps`, `TreeViewMode`, `TreeCameraHandle`, plus the Appendix 2
additions `preset?`, `openK?`, `toggleFold`, `isFolded`): the data flow from props to one `TreeScene`, the four
views, folding (§12.12-§12.15, with spec-editor §3.4's fold safety), presets (§8.1, §11.7) and ranks (§11.13). The
in-canvas view switcher, line panel, controls row, minimap, add handles and family badges of today's file are not
carried over (DECISIONS §11.1, §11.31; the callers get an interim view switch in Task 13). In the same commit the
three callers and `/qa/tree` move to the new props, so the commit type-checks.

The same commit brings `lib/lineage.ts` to DECISIONS §12.15 "Automatic folds are recomputed when a fold opens" (Task
2 did the partners rule): `autoFold` keeps no fold under another fold, and when the viewer opens an automatic fold,
TreeView runs it again on what the tap reveals (steps 11a and 11b, then item 6). §12.15 says the folding "runs again
on what is now visible, with the same rules"; this file reads it as: the new folds come only from the people the
opened fold hid, so a tap never hides anyone who was in view and never folds another family, and a fold elsewhere
that no longer makes the tree narrower once the tap widened it opens with it (the same rule: only folds that make
the tree narrower). Running the whole view again instead, with the opened person and their partners added to `keep`,
would hide people who were in view on 143 of the 637 taps of the default lines (621 cards) and open another fold on
18 (measured with the harness fixtures and 200 random trees at 1,076 and 390 px).

### 11.2 Where
`frontend/lib/lineage.ts` (§12.15's `autoFold`), `frontend/lib/lineage.test.mjs` (its test),
`frontend/components/tree-view/TreeView.tsx` (rewritten, `"use client"`), `frontend/app/qa/tree/QaTree.tsx`,
`frontend/app/qa/tree/page.tsx` (one prop, `pending`), `frontend/app/trees/[treeId]/page.tsx`,
`frontend/components/share/ShareView.tsx`, `frontend/app/trees/[treeId]/print/page.tsx`.

### 11.3 How
**11a.** The test first. Append exactly this block at the end of `frontend/lib/lineage.test.mjs`, after one blank
line (it uses the reference file's helpers `scenarios`, `randomTrees`, `sub`, `LIN`, `familyGraph`, `defaultRoot`,
`lineageSet`, `computeTreeLayout`, and Task 2's `keepOpen` import):
```js
// ---- Phase 02 additions (docs/redesign/02-tree.md, Task 11): DECISIONS §12.15, no automatic fold is kept under
// another fold, and opening one runs the automatic folding again on what the tap reveals (`folded`, `opened`).

test("§12.15 automatic folds are recomputed when a fold opens: none under another fold, a tap hides nobody in view, opens one generation at a time and keeps no fold that gains nothing", (t) => {
  // every fixture's default line; Semua too for the three random trees whose layout needs the folds checked again
  // (gen2-7049 and gen2-7054 when the folds under others are dropped, gen2-7059 after a tap)
  const semua = ["gen2-7049", "gen2-7054", "gen2-7059"];
  let views = 0, taps = 0, again = 0, alsoOpened = 0;
  for (const [id, f] of [...scenarios.filter((s) => !s.big).map((s) => [s.id, s.build()]), ...randomTrees()])
    for (const view of semua.includes(id) ? ["garis", "semua"] : ["garis"]) {
      const g = familyGraph(f.people, f.rels);
      const root = defaultRoot(g);
      if (root == null) continue;
      const V = view === "garis" ? lineageSet(g, root) : new Set(f.people.map((p) => p.id));
      const [vp, vr] = sub(f, V);
      const fg = LIN.foldGraph(familyGraph(vp, vr));
      const open = computeTreeLayout(vp, vr);
      const keep = keepOpen(f.rels, [root]);
      const drawn = (folds) => {
        const hidden = LIN.hiddenFor(folds, fg, keep);
        const shown = new Set([...V].filter((x) => !hidden.has(x)));
        return { hidden, width: computeTreeLayout(...LIN.withStandIns(...sub(f, shown), LIN.foldFamilies(folds, hidden, shown, fg))).width };
      };
      // every fold is in view (none under another fold) and makes the drawn tree narrower
      const check = (folds, what) => {
        const now = drawn(folds);
        for (const y of folds) {
          assert.ok(!now.hidden.has(y), `${what}: ${y} is not under another fold`);
          assert.ok(drawn(new Set([...folds].filter((z) => z !== y))).width > now.width + 0.5, `${what}: folding ${y} gains something`);
        }
        return now;
      };
      for (const viewW of [1076, 390]) {
        if (open.width <= viewW * 1.5) continue;
        const opts = { keep, maxWidth: viewW * 1.5, layout: (pp, rr) => computeTreeLayout(pp, rr) };
        const a = LIN.autoFold(vp, vr, fg, open, opts);
        if (!a.size) continue;
        views++;
        const before = check(a, `${id} ${view}@${viewW}`);
        for (const x of a) {
          taps++;
          // the viewer opens x's fold: the automatic folding runs again on what the tap reveals
          const b = LIN.autoFold(vp, vr, fg, open, { ...opts, folded: a, opened: [x] });
          const what = `${id} ${view}@${viewW}: opening ${x}`;
          const now = check(b, what);
          assert.ok(!b.has(x), `${what}: ${x} stays open`);
          for (const c of fg.children.get(x) ?? []) if ((fg.drawn.get(c) ?? []).includes(x)) assert.ok(!now.hidden.has(c), `${what}: shows ${c}`);
          assert.deepEqual([...V].filter((p) => !before.hidden.has(p) && now.hidden.has(p)), [], `${what}: hides nobody who was in view`);
          if ((fg.children.get(x) ?? []).some((c) => b.has(c) || (fg.partners.get(c) ?? []).some((q) => b.has(q)))) again++;
          if ([...a].some((y) => y !== x && !b.has(y))) alsoOpened++;
        }
      }
    }
  t.diagnostic(`${views} auto-folded views, ${taps} folds, each opened: ${again} fold the next generation again, ${alsoOpened} also open a fold that no longer narrows the tree`);
  assert.ok(again > 0);
});
```
Run it on Part A's `autoFold` and paste the result into the PR description:
```sh
cd frontend && node --experimental-strip-types --test --test-name-pattern="§12.15 automatic" lib/lineage.test.mjs 2>&1 | grep -E "^(ℹ|#) (pass|fail) |AssertionError"
```
It fails (`pass 0`, `fail 1`) with `18-deep-lineage garis@1076: 37 is not under another fold`: the reference keeps
folds under a fold.

**11b.** Replace `autoFold` in `frontend/lib/lineage.ts`, from its doc comment's `/**` line to the function's closing
`}` in column 0, with this block; every other line stays. The changed code: the doc comment's last sentences, the
options `folded` and `opened`, the early return (an empty set), `opened`, `fixed` and `revealed` (after a tap only
the people the opened folds hid can fold), `revealed` in the candidate test, `keep` passed to `hiddenFor` (in
`drawnWidth` and in the drop loop), the start `width` and the guard on `levels`, `order` (the folds that stay after
a tap take part, first in their generation), and everything from `const under` on.
```ts
/**
 * The automatic folds of a view too wide for the screen (TreeView `autoFolds`;
 * DECISIONS §12.14 "Automatic folding is deterministic and earns its place").
 * `open` is the view laid out with nothing folded. Candidates come from its
 * families in the engine's order (never from the order people arrive in), one
 * per couple or pair of co-parents: the parent born deepest into the view
 * (the longest chain of parents in it), then the lower id. Nobody in `keep`
 * and no pending person is a candidate, and a family of pending children only
 * is none. Families fold from the youngest generation upward, a generation at
 * a time (the founders and their children never fold: generations 0 and 1),
 * until the drawn tree (`layout`, stand-ins included) is no wider than
 * `maxWidth`; a generation whose folds do not make the drawn tree narrower is
 * not folded, and then every fold whose opening would leave the drawn tree as
 * narrow is dropped (oldest generation first, in candidate order), so each
 * fold made earns its place. Costs one layout per generation tried and one
 * per fold kept. Widths are measured as drawn, with `keep` passed to
 * `hiddenFor` (DECISIONS §12.15: the partners of kept people stay). No fold
 * is kept under another fold (§12.15): those are dropped, and the folds left
 * are checked again as they will then be drawn. When the viewer opens an
 * automatic fold, the renderer runs `autoFold` again with `folded` (the
 * automatic folds in view) and `opened` (the ones the tap opens): the other
 * folds stay, only the people the opened folds hid can fold, by the same
 * rules, so a tap opens one generation at a time where the tree is too wide,
 * hides nobody who was in view and folds nothing that gains nothing.
 */
export function autoFold(
  people: Person[],
  relationships: Relationship[],
  fg: FoldGraph,
  open: TreeLayout,
  opts: {
    keep: Iterable<number>;
    maxWidth: number;
    layout: (people: Person[], relationships: Relationship[]) => TreeLayout;
    folded?: Iterable<number>;
    opened?: Iterable<number>;
  }
): Set<number> {
  if (open.width <= opts.maxWidth) return new Set<number>();
  const keep = new Set(opts.keep);
  const opened = new Set(opts.opened ?? []);
  const fixed = new Set([...(opts.folded ?? [])].filter((id) => !opened.has(id)));
  let fold = new Set(fixed);
  // After a tap, only the people the opened folds hid can fold.
  let revealed: Set<number> | null = null;
  if (opened.size) {
    const still = hiddenFor(fixed, fg, keep);
    revealed = new Set([...hiddenFor(new Set([...fixed, ...opened]), fg, keep)].filter((id) => !still.has(id)));
  }
  const depth = new Map<number, number>();
  const depthOf = (id: number, seen = new Set<number>()): number => {
    const known = depth.get(id);
    if (known != null) return known;
    if (seen.has(id)) return 0;
    seen.add(id);
    const ps = (fg.parents.get(id) ?? []).filter((x) => fg.byId.has(x));
    const d = ps.length ? Math.max(...ps.map((x) => depthOf(x, seen) + 1)) : 0;
    depth.set(id, d);
    return d;
  };
  for (const id of fg.ids) depthOf(id);
  const cands: number[] = [];
  const isCand = new Set<number>();
  for (const f of open.families) {
    const kids = [...f.children, ...(f.crossChildren ?? []), ...(f.refs ?? []).map((q) => q.id)].filter((c) => fg.byId.has(c) && !fg.pending.has(c));
    if (!kids.length) continue;
    const ps = f.parents.filter((p) => fg.byId.has(p) && !fg.pending.has(p)).sort((a, b) => depthOf(b) - depthOf(a) || a - b);
    const c = ps[0];
    if (c == null || keep.has(c) || (revealed && !revealed.has(c)) || isCand.has(c) || (fg.partners.get(c) ?? []).some((p) => isCand.has(p))) continue;
    cands.push(c);
    isCand.add(c);
  }
  const sub = (ids: Set<number>): [Person[], Relationship[]] => [
    people.filter((p) => ids.has(p.id)),
    relationships.filter((r) => ids.has(r.person_a) && ids.has(r.person_b)),
  ];
  const drawnWidth = (collapsed: Set<number>) => {
    const hidden = hiddenFor(collapsed, fg, keep);
    const shown = new Set(fg.ids.filter((id) => !hidden.has(id)));
    return opts.layout(...withStandIns(...sub(shown), foldFamilies(collapsed, hidden, shown, fg))).width;
  };
  let width = fixed.size ? drawnWidth(fold) : open.width;
  const levels = width <= opts.maxWidth ? [] : [...new Set(cands.map((id) => depthOf(id)))].filter((lv) => lv >= 2).sort((a, b) => b - a);
  for (const lv of levels) {
    const next = new Set(fold);
    for (const id of cands) if (depthOf(id) === lv) next.add(id);
    const w = drawnWidth(next);
    if (w > width - 0.5) continue;
    fold = next;
    width = w;
    if (w <= opts.maxWidth) break;
  }
  // Every fold made must make the drawn tree narrower: oldest generation first, in candidate order, a fold whose
  // opening leaves the width as it is (or narrower) is not made; the folds that stay after a tap stay. A fold under
  // another fold is skipped here and left out below (§12.15: opening the fold above runs the automatic folding again).
  const rank = (id: number) => (fixed.has(id) ? -1e9 + id : cands.indexOf(id));
  const order = () => [...fold].sort((a, b) => depthOf(a) - depthOf(b) || rank(a) - rank(b));
  for (const id of order()) {
    if (hiddenFor(fold, fg, keep).has(id)) continue;
    const next = new Set(fold);
    next.delete(id);
    const w = drawnWidth(next);
    if (w > width + 0.5) continue;
    fold = next;
    width = Math.min(width, w);
  }
  // No fold is kept under another fold (§12.15). When some were, and after a tap, the folds left are checked again as
  // they will be drawn, until none of them gains nothing.
  const under = hiddenFor(fold, fg, keep);
  if (!opened.size && ![...fold].some((id) => under.has(id))) return fold;
  fold = new Set([...fold].filter((id) => fixed.has(id) || !under.has(id)));
  for (let dropped = true; dropped; ) {
    dropped = false;
    for (const id of order()) {
      const next = new Set(fold);
      next.delete(id);
      const w = drawnWidth(next);
      if (w > width + 0.5) continue;
      fold = next;
      width = Math.min(width, w);
      dropped = true;
    }
  }
  return fold;
}
```
Then, from the repository root:
```sh
git diff --numstat frontend/lib/lineage.ts
git diff --no-index --numstat docs/redesign/reference/engine/harness/src/lineage.ts frontend/lib/lineage.ts
```
The first prints `55` and `14` before the path (this step against Part A's file), the second `65` and `18` (Task
2's `10` and `4` and this step's; it exits 1, as `diff` does when files differ). Any other count means the block was
not pasted exactly. The test of 11a now passes; its diagnostic line is in 11.4.

**TreeView.** Derived data, each a `useMemo` on exactly its inputs, in this order:
1. `all` = `people` + `ghosts?.people`, without `is_archived` people unless `showArchived`; `rels` =
   `relationships` + `ghosts?.relationships`, both ends in `all`; `graph = familyGraph(all, rels)`; `ranks =
   layoutRanks({ people: all, relationships: rels, coparents })`. `treeKey` (a plain constant, not a memo) =
   `storageKey?.replace(/^silsilah_line_/, "") ?? "anon"`.
2. `preset` = `props.preset` ?? (`useBreakpoint()` is `"phone"` ? `"compact"` : `"full"`); `geometry` =
   `GEOMETRY_COMPACT` or `GEOMETRY_FULL` (never LEGACY). A breakpoint change re-lays out (§8.1).
3. `mainRoot` = `mainRootId` when it is in the graph, else `defaultRoot(graph)`.
4. View root:
   - `lineage`: `root` = `lineRootId` ?? the remembered root (`localStorage[storageKey]`, a number) ?? `mainRoot`.
     If the centred person (else the selected one) is not in `lineageSet(graph, root)`, switch to
     `rootFor(graph, thatId)` and remember it (`localStorage[storageKey]`, removed when it equals `mainRoot`), as
     today. When `mainRootId` changes, forget the remembered root.
   - `ancestors`, `descendants`: `start` = `lineRootId` ?? `selectedId` ?? `centredId` ?? `youId` ?? `mainRoot`.
5. `base` (a `Set`): `lineage` → `lineageSet(graph, root)`; `all` → every id; `descendants` → `descendantSet(graph,
   start)` (§12.14: co-parents as in Garis keturunan); `ancestors` → `start`, every ancestor reached through drawn
   parents (walk up with `drawnParents(graph, x)`, rule P, as `computePedigreeLayout` draws them; §12.13) and the
   spouses of all of those (`graph.spouses`).
6. Folding (none in `ancestors`: Leluhur never folds), with `lib/lineage.ts`'s fold model (`foldGraph`, `hiddenFor`,
   `foldFamilies`, `withStandIns`, `splitStandIns`, `autoFold`); TreeView keeps no copy of the walk, the candidate
   choice or the level loop:
   - `viewPeople`, `viewRels` = `all` and `rels` restricted to `base`, pending people and relationships included:
     `lib/proposals.ts` marks them `_pending`, so `foldGraph` marks them pending (`FoldGraph.pending`), `hiddenFor`
     never hides one while a parent it hangs from is in view, and `foldFamilies` and `autoFold` never count or fold
     one (§12.14 "Pending children", §12.15). `fg = foldGraph(familyGraph(viewPeople, viewRels))`: on the view, an
     in-law whose own parents are outside it has none, so they fold with their partner instead of floating to the
     top row. `partners = fg.partners`.
   - Fold safety (spec-editor §3.4, §12.15): `freshIds` = ids absent from the first non-empty `people` this
     component saw (created in this tab); `editedIds` = ids whose `editedAt` is under `EDIT_KEEP_MS = 600000` ago
     (a named constant in the file; not a motion value): keep `editedAt: Map<number, number>` in a ref and, on
     every change of `people` or `relationships`, set `editedAt[id] = Date.now()` for each person already present
     whose `JSON.stringify` of the person, followed by the sorted list of their relationships' `JSON.stringify`,
     differs from the previous props; `safeIds` = `selectedId`, `centredId`, `freshIds`, `editedIds`, and the
     selected person's drawn parents (`fg.drawn.get(selectedId) ?? []`), children in `base` and partners
     (`partners.get(selectedId) ?? []`). `anchor` = `centredId` ?? (`root` in `lineage`, `start` in `descendants`,
     `mainRoot` in `all`). `keep = keepOpen(rels, [anchor, ...safeIds])` (a memo; `keepOpen` from
     `@/lib/tree-layout`): those people, their spouses, all their ancestors and those people's spouses. `autoFold`
     and `hiddenFor` both get it: nobody in it is a fold candidate, and a fold never hides a partner of anyone in it,
     nor the children they have together (§12.15; Task 2's test).
   - `manualFolds`: `Set<number> | null`, read once from `localStorage[`${storageKey}:folds`]` (JSON array of
     numbers); null until the viewer folds a family by hand, then written on every change (automatic folding is off
     from then on, CLAUDE.md). Opening an automatic fold does not switch it off (`toggleFold` below).
   - `openLayout` = `computeTreeLayout(viewPeople, viewRels, { geometry, ranks })` (a memo): the open view as drawn,
     pending people included; its width decides whether to fold, and its families give the candidates their order.
     `layoutFn = (pp, rr) => computeTreeLayout(pp, rr, { geometry, ranks })`; `maxWidth = 1.5 * safeW`, with
     `safeW` = `size.w - (insets?.left ?? 0) - (insets?.right ?? 0)` (`size` from item 9's `ResizeObserver`; Task 12
     calls it `safe.w`); `autoKey` = `${treeKey}|${view}|${root ?? start}|${preset}`.
   - `tapped`: `useState<{ key: string; fold: Set<number> } | null>(null)`, the automatic folds after the viewer's
     last tap on one. It counts only while its `key` is `autoKey`, and it is not stored: a reload, or another view,
     line, start or preset, starts again from the first run.
   - `autoFolds` (a memo): empty while `manualFolds` is set, in `ancestors`, and while `size` is not measured yet
     (nothing is memoised then). Else, when `tapped?.key === autoKey`, `tapped.fold` without the people in `keep`;
     else, when the ref `autoMemo.current?.key === autoKey`, `autoMemo.current.fold` without the people in `keep`
     (later data changes only open what `keep` keeps open: an add never re-folds; the reference's `foldMemo`); else
     `autoFold(viewPeople, viewRels, fg, openLayout, { keep, maxWidth, layout: layoutFn })`, stored as
     `autoMemo.current = { key: autoKey, fold }`. `autoFold` (§12.14, §12.15) returns an empty set while
     `openLayout.width` ≤ `maxWidth`; otherwise it takes one candidate per family in the order of
     `openLayout.families` (the engine's order; the parent born deepest into the view, then the lower id; never a
     kept or pending person, never a partner of a candidate), folds the generations 2 and deeper from the youngest
     up until the drawn tree fits, and keeps no fold that does not make the drawn tree narrower and no fold under
     another fold. Never order candidates by the order of `people`.
   - `collapsed` = `manualFolds ?? autoFolds`; `hidden = hiddenFor(collapsed, fg, keep)` (empty in `ancestors`);
     `shown` = `base` minus `hidden`; `shownPeople` and `shownRels` = `all` and `rels` restricted to `shown`.
   - A manual fold never hides a kept person (spec-editor §3.4: "that fold opens with the unfold animation"): when
     `manualFolds` is set and a `safeIds` person is in `hidden`, collect the folds that hide them, walking up from
     each such person `x`: for each drawn parent `q` of `x` (`fg.drawn.get(x)`), take `q` if `collapsed.has(q)`,
     every partner of `q` that `collapsed` has, and, when `hidden.has(q)`, walk on from `q`; for an `x` without
     drawn parents (an in-law), walk on from each partner. In an effect, remove the people collected, and their
     partners, from `manualFolds` (`setManualFolds`), save it, and (from Part D2 on) run Task 18's unfold motion.
   - `toggleFold(id)`: `closedBy` = `id` and those of its partners (`partners.get(id)`) that `collapsed` has.
     - `manualFolds` set: remove `closedBy` from it or, when `closedBy` is empty, add `id`; save.
     - Automatic folding, `closedBy` not empty (the viewer opens an automatic fold; §12.15): `setTapped({ key:
       autoKey, fold: autoFold(viewPeople, viewRels, fg, openLayout, { keep, maxWidth, layout: layoutFn, folded:
       collapsed, opened: closedBy }) })`. The other folds stay; only the people the opened fold hid can fold again,
       by the same rules, so a tap opens one generation at a time where the tree is too wide and never hides anyone
       in view; a fold elsewhere that no longer makes the tree narrower opens too (20 of the 665 taps of 11a's
       test). Automatic folding stays on.
     - Automatic folding, `closedBy` empty (the viewer folds a family by hand): `manualFolds` = `collapsed` plus
       `id`; save. Automatic folding is off from then on.

     A pill tap calls `toggleFold(pill.person)` (Task 12 finds the pill by its `data-fold` key).
   - `isFolded(id)` = `collapsed.has(id) || (partners.get(id) ?? []).some((p) => collapsed.has(p))`.
   - `families = foldFamilies(collapsed, hidden, shown, fg)` (no pending person is in a family's `kids` or
     `folded`, so "N anak" counts real children only); `[layoutPeople, layoutRels] = withStandIns(shownPeople,
     shownRels, families)`. A folded family that keeps a pending child is laid out as one family (the pending child
     and the stand-in), so `splitStandIns` keeps it, its bar cut to the pending child, and `foldPills` (Task 7) puts
     its pill on that family's drawn stem.
7. Layout: `ancestors` → `layout = computePedigreeLayout(shownPeople, shownRels, start, { geometry })`, `stems` empty
   (no folds, no stand-ins); otherwise `{ layout, stems } = splitStandIns(computeTreeLayout(layoutPeople,
   layoutRels, { geometry, ranks }), families)`: the layout as drawn, without stand-ins. Call `onLayout?.(layout)` in
   an effect when it changes.
8. Jalur: `pathIds = jalurIds(shownRels, centredId ?? null, selectedId ?? null, shownPeople)` (§11.5).
9. Render: `<div ref={canvasRef} className="tree-canvas" role="group" aria-label={label}
   aria-describedby={descId} tabIndex={0} data-testid="tree-canvas">`, the description
   `<p id={descId} className="sr-only">{words.canvas.describe}</p>`, the live region `<p className="sr-only"
   aria-live="polite">` (Task 12; `.sr-only` is in `globals.css`), and
   `<TreeScene layout people={byIdMap} relationships={shownRels} preset locale privateMarks level
   selectedId centredId youId pathIds ghosts relationWords measure folds={{ families, stems }} tabStopId worldRef />`.
   Render the scene only after the first size measurement (a `ResizeObserver` on the canvas), so the server and the
   first client render agree and `canvasMeasure()` is only used in the browser. `measure` = `canvasMeasure()`
   created once; re-render once when `document.fonts.ready` resolves.
10. `/qa/tree`: switch `QaTree.tsx` to the new props: `view`, `lineRootId` (the person `start` names, matched with
    `fullName`), `centredId`, `selectedId`, `youId`, `preset` when not `auto`, `openK` from `k`, `label` "Pohon
    keluarga {tree}". `folds` (Appendix 2): with `none`, before the first render write
    `localStorage["silsilah_line_qa:folds"] = "[]"` (nothing folds, automatic folding off) and pass
    `storageKey="silsilah_line_qa"`; with names, write the JSON array of the matched ids (those people folded by
    hand) and pass the same `storageKey`; without `folds`, remove that key and pass no `storageKey`. `pending`
    (Appendix 2): with `pending=1` and `audience=member`, also load `api.listChangeRequests(tree.id, { status:
    "pending" })` and pass `ghosts={buildGhosts(requests, tree.id)}` (`@/lib/proposals`), so the seed's pending
    proposal draws Kirana as Citra's pending child; otherwise pass no `ghosts`. In `page.tsx`, add
    `pending={one("pending")}` to the `QaTree` element and `pending?: string` to `QaTree`'s props.
11. The three callers, on the new props (the workspace's and the share page's interim view switch and zoom bar come
    in Task 13). Canvas words come from `lib/tree-words.ts`, with the locale from the i18n hook each caller already
    calls (`useI18n()` from `@/lib/i18n` returns `{ locale, setLocale, t }`):
    - `app/trees/[treeId]/page.tsx`: add `import { treeWords, wordFill } from "@/lib/tree-words";` and, directly
      below the page's `const { t, locale } = useI18n();`, `const words = treeWords(locale);` (Task 13 uses `words`
      too). Then `const [view, setView] = useState<TreeViewMode>("lineage")`, `cameraRef =
      useRef<TreeCameraHandle>(null)`, `[zoomK, setZoomK] = useState(1)`; render `<TreeView people={people}
      relationships={relationships} coparents={coparents} ghosts={ghosts} variant="app" privateMarks={canEdit}
      view={view} mainRootId={tree?.main_root ?? null} centredId={mainId} selectedId={selectedId} onSelect={(id) => {
      setSelectedId(id); if (id != null) setPanelOpen(true); }} onOpen={(id) => id > 0 &&
      router.push(`/trees/${treeId}/person/${id}`)} insets={{ top: 0, right: docked ? PANEL_W + PANEL_GAP * 2 : 0,
      bottom: isPhone ? SHEET_PEEK : 0, left: 0 }} storageKey={`silsilah_line_${treeId}`} cameraRef={cameraRef}
      onCamera={(k) => setZoomK(k)} label={wordFill(words.canvas.label, { tree: tree?.name ?? "" })} />`. Stop
      merging the ghosts into the people and relationships the page passes (TreeView merges them). Keep
      `PersonDetailPanel`'s own `onAddRelative`: the panel's add buttons are the add path once the canvas add
      handles are gone.
    - `components/share/ShareView.tsx`: in the `ShareView` component, change `const { t } = useI18n();` to `const
      { t, locale } = useI18n();`, add the same import and `const words = treeWords(locale);`. The same props with
      `variant="share"`, `privateMarks={false}`, `coparents={share.coparents ?? []}`, `centredId={focusId ??
      share.root_person}`, `mainRootId={share.root_person ?? share.main_root}`, `label={wordFill(words.canvas.label,
      { tree: share.tree.name })}`, no `storageKey`, `view` state as above.
    - `app/trees/[treeId]/print/page.tsx`: change `const { t } = useI18n();` to `const { t, locale } = useI18n();`
      (`locale` for `TreeScene`), then replace `<TreeView … chrome={false} />` by `TreeScene` drawn into
      `.print-canvas`: `layout = computeTreeLayout(people, rels, { geometry: GEOMETRY_FULL, ranks: layoutRanks({
      people, relationships: rels, coparents }) })`; a `ResizeObserver` on `.print-canvas` gives `W`, `H`; `s =
      Math.min(1, W / layout.width, H / layout.height)`. When `s >= K_BACA` (0.9), render `<div style={{ width:
      layout.width * s, height: layout.height * s, margin: "0 auto" }}><div style={{ transform: `scale(${s})`,
      transformOrigin: "0 0" }}><TreeScene layout={layout} people={map} relationships={rels} preset="full"
      locale={locale} privateMarks={canOrder} /></div></div>`; below that, render the same `TreeScene` at scale 1
      inside `<div style={{ overflow: "auto", width: W, height: H }}>`, so names are never drawn small (§8.6, §12.5:
      years lines may reach 12.6 px at 0.9). Phase 07 replaces it with the poster.
12. QA builds (`process.env.NEXT_PUBLIC_QA === "1"`): `useEffect(() => { const q = (window.__silsilahQa ??= {
    treeCommits: 0 }); q.treeCommits++; })` with no dependency list (every commit counts). Declare the global in
    the file: `declare global { interface Window { __silsilahQa?: { treeCommits: number } } }`.

### 11.4 Acceptance
- 11a's run before 11b failed with `18-deep-lineage garis@1076: 37 is not under another fold` (in the PR
  description); 11b's numstat printed `55` and `14`, then `65` and `18`.
- `cd frontend && node --experimental-strip-types --test lib/lineage.test.mjs` ends with `pass 28` and `fail 0`
  (about a minute on Node 25 and on Node 22): Task 2's 27 and 11a's. Task 2.4's six diagnostic lines are unchanged (the
  first automatic folding draws the same folds as the reference's, without the ones under a fold), and 11a's reads,
  after its `ℹ` or `#`, exactly:
  `237 auto-folded views, 665 folds, each opened: 169 fold the next generation again, 20 also open a fold that no longer narrows the tree`.
- 11a's test bites (try each in `autoFold`, run `node --experimental-strip-types --test --test-name-pattern="§12.15 automatic" lib/lineage.test.mjs`,
  then undo it; never commit it; all measured):
  - `if (!opened.size && ![...fold].some((id) => under.has(id))) return fold;` changed to `return fold;` fails with
    `18-deep-lineage garis@1076: 37 is not under another fold`;
  - ` || (revealed && !revealed.has(c))` deleted fails with `18-deep-lineage garis@1076: opening 13: 13 stays open`;
  - `for (let dropped = true; dropped; )` changed to `for (let dropped = false; dropped; )` fails with
    `gen2-7049 semua@1076: folding 31 gains something`;
  - `const order = () => [...fold].sort(` changed to `const order = () => [...fold].filter((id) => !fixed.has(id)).sort(`
    fails with `gen2-7059 semua@1076: opening 31: folding 40 gains something`;
  - `if (!opened.size && ![...fold]` changed to `if (![...fold]` fails with
    `gen2-7059 semua@1076: opening 31: folding 45 gains something`.
- `grep -n "minimap\|tree-minimap\|AddHandles\|tree-focus\|tree-controls\|Users\b" frontend/components/tree-view/TreeView.tsx`
  prints nothing.
- `grep -n "function hiddenFor\|GEOMETRY_LEGACY\|NODE_W\|NODE_H\|foldUnits\|STAND_IN" frontend/components/tree-view/TreeView.tsx`
  prints nothing; `grep -n "foldGraph\|foldFamilies\|splitStandIns\|EDIT_KEEP_MS" frontend/components/tree-view/TreeView.tsx`
  prints their uses.
- `grep -n "autoFold(\|hiddenFor(" frontend/components/tree-view/TreeView.tsx` prints the two `autoFold` calls (in
  `autoFolds` and in `toggleFold`) and the `hiddenFor` call; `grep -n "cands\|depthOf\|levels\|hidePending\|focusSet" frontend/components/tree-view/TreeView.tsx`
  prints nothing (the candidate choice and the level loop are `autoFold`'s).
- `grep -rn "chrome={false}\|rootStorageKey\|insetRight\|insetBottom" frontend/app frontend/components --include=*.tsx`
  and `grep -n "onAddRelative" frontend/components/tree-view/*.tsx` print nothing (`PersonDetailPanel` keeps its
  own `onAddRelative`).
- `npm test`, `npm run typecheck` and `npm run build` pass.
- QA stack (the tree draws at the world's origin until Task 12 adds the camera):
  - `/qa/tree?tree=rahman&audience=public&preset=auto` at 390 x 844 draws COMPACT cards (148 wide) with Nadia
    beside Ahmad under a co-parent bracket; at 1440 x 900 FULL cards (184 wide).
  - `/qa/tree?tree=rahman&audience=public&preset=full&view=all&folds=Ahmad%20Rahman`: Budi, Citra, Eka, Fajar,
    Gita and Hana are hidden; Nadia and Rina stay in their row, each joined to Ahmad, with "2 anak" under Ahmad and
    Nadia and "2 anak" under Ahmad and Rina (§12.13). With `folds=Nadia` instead: Nadia stays beside Ahmad with
    "2 anak" under the pair.
  - `/qa/tree?tree=rahman&audience=member&preset=full&view=all&folds=Ahmad%20Rahman&selected=Hana`: Ahmad's
    families are open and Hana's card is drawn (a manual fold never hides the selected person).
  - `/qa/tree?tree=rahman&audience=member` at 390 x 844 (COMPACT, Garis keturunan, automatic folding on; the open
    line is wider than 1.5 x 390): no "N anak" pill, and Hana's card is drawn (§12.14: folding Budi would not make
    the tree narrower, so it is not made).
  - `/qa/tree?tree=rahman&audience=member&preset=full&view=all&pending=1&folds=Citra`: Kirana, the seed's pending
    child of Citra, is drawn as a pending card under Citra, and no "N anak" pill is drawn (§12.14: a pending child is
    never hidden by a fold and never counted). With `folds=Ahmad%20Rahman` instead, Kirana is hidden with Citra and
    the pill under Ahmad and Nadia reads "2 anak".

### 11.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 12: `TreeView`: camera, gestures, selection, the Jalur, the keyboard and the gate rows (Part C2, commit 2)

### 12.1 What
The camera of spec-editor §3 (minus its voids) and §8.6 / §11.6: the opening frame at k 1, the handle
(`centerOn`, `fitAll`, `zoomBy`, `k`, `toggleFold`, `isFolded`), pan, pinch, wheel, double-tap and inertia without a
React commit, selection and the reference-card tap (§12.12), the Jalur's colour change (§11.5), anchor compensation
after a relayout (L41) and the minimum reveal after an add (spec-editor §3.4), restore within the session, the
keyboard of spec-editor §3.6 that phase 02 owns, the screen-reader texts, and the four gate rows that Task 9 took
the before-shots on.

### 12.2 Where
`frontend/components/tree-view/TreeView.tsx`, `frontend/qa/routes.mjs` (four rows).

### 12.3 How
1. Camera: one `TreeCamera` per mount (`useRef`), host:
   ```ts
   apply(c) {
     const w = worldRef.current;
     if (!w) return;
     w.style.transform = camTransform(c);
     w.style.setProperty("--inv-k", String(1 / c.k));
     const lv = levelFor(c.k, levelRef.current);
     if (lv !== levelRef.current) { levelRef.current = lv; setLevel(lv); } // the only per-frame state change: a level switch
   },
   settle(c) { scheduleGestureEnd(c); }
   ```
   `scheduleGestureEnd` (also called at pointerup / wheel end) debounces 120 ms, then `setK(c.k)` (the zoom bar
   readout), `onCamera?.(c.k, levelRef.current)`, and saves `sessionStorage.silsilah_camera` = `{ [treeKey]: { x, y,
   k, p: selectedId } }` (`treeKey` from Task 11; no `storageKey`: no save). `cameraRef` exposes `{ centerOn,
   fitAll, zoomBy, toggleFold, isFolded, get k() }` through `useImperativeHandle`.
2. Safe viewport: `safe = { x: insets.left, y: insets.top, w: size.w - insets.left - insets.right, h: size.h -
   insets.top - insets.bottom }` (all insets default 0). Margin for "visible": 32 on a coarse pointer, 48 on a fine
   one (`MARGIN`).
3. Opening frame (once, the first time a layout and a size exist; `useLayoutEffect`): if
   `sessionStorage.silsilah_camera[treeKey]` exists and (`selectedId` is null or equals its `p`), set it;
   otherwise the start person = `selectedId` ?? `centredId` ?? `youId` ?? (on `variant="share"` the line root and
   its first spouse, as one box) ?? `mainRoot`, and `camera.set(openingCam(box, boxes, safe, openK ?? 1))`
   (`centreCam(box, safe, openK)` when `openK < K_BACA`). Never fit-all. `boxes` (world px, DECISIONS §12.17 "First
   frames never cut a card or a chip"): every card (`layout.nodes`; 24 px taller at the top for `youId`, its "Anda"
   tab), every `layout.refs` entry, with `privateMarks` every `layout.placeholders` entry, and every `.line-chip` and
   `.fold-pill` in `worldRef.current` (its `getBoundingClientRect()` less the world's own: the world has no transform
   before this first `set`). Where no pan of 40 px keeps everything whole, as on most phones, the frame is §8.6's
   exact one.
4. Handle:
   - `centerOn(id, { animate = true })`: the node's box (a reference card's id resolves to the real card);
     `k' = cam.k < K_BACA ? 1 : cam.k`; `target = centreCam(box, safe, k')`; if `isFar(cam, target, safe.w)` or
     `!animate`, `camera.set(target)`, else `camera.animateTo(target, DUR.camera, "standard")`.
   - `fitAll()`: `{ cam, fitK } = fitCam({ x: 0, y: 0, w: layout.width, h: layout.height }, safe)`;
     `camera.animateTo(cam, DUR.camera, "standard")` (§7.1: `--dur-camera` is "centring, fit ('Lihat semua')", the
     camera's curve is standard); when `fitK < K_MIN`, `toast({ message: words.zoom.tooBig })` (`useFeedback`,
     phase 00).
   - `zoomBy(step)`: `camera.animateTo(zoomAbout(cam, cam.k * ZOOM_STEP ** step, safe.x + safe.w / 2, safe.y +
     safe.h / 2), DUR.enter, "standard")`.
5. Pointer input on the canvas (spec-editor §3.6; `touch-action: none` is in `tree.css`):
   - `pointerdown`: `camera.stop()`; remember the pointer in a `Map<pointerId, {x, y, t}>`; with two pointers,
     start a pinch (k0, distance d0, midpoint m0).
   - `pointermove`: one pointer: once it moved ≥ `DRAG_PX` (6), `setPointerCapture` and pan (`camera.set({ ...cam,
     x: cam.x + dx, y: cam.y + dy })`); keep the last 80 ms of samples for the fling velocity. Two pointers:
     `camera.set(zoomAbout({ ...cam0 panned by the midpoint delta }, k0 * d / d0, mid.x, mid.y))`. When one of two
     lifts, re-base the remaining pointer as a new pan.
   - `pointerup`: a pan ends with `camera.flingFrom(vx, vy)` (px/ms over the last 80 ms; ≥ 0.3 to start) and the
     gesture end. Under 6 px it is a tap: find `(e.target as Element).closest("[data-node],[data-ref],[data-fold]")`:
     `data-node` → select (below); `data-ref` → reference-card tap (below); `data-fold` → `toggleFold(pill.person)`
     of the scene's pill whose `key` is `fold:` plus that value (a family key, Task 10); nothing → no-op. Enter or
     Space on a focused pill does the same (the `<button>`'s `click` with `e.detail === 0`). A second touch tap within
     300 ms and 24 px of the first (pointerType `touch`), on anything, zooms in one step about that point
     (`zoomAbout(cam, cam.k * ZOOM_STEP, x, y)`, `DUR.enter`, standard): DECISIONS §8.6.
   - `dblclick` with a mouse on a card: `onOpen?.(id)` (CONTRACTS `onOpen`; Appendix 1).
   - `wheel` (a non-passive listener added in an effect, `preventDefault()`): `camera.stop()`; with Ctrl or ⌘,
     `zoomAbout(cam, cam.k * Math.exp(-deltaY * 0.01), clientX - rect.left, clientY - rect.top)`; otherwise pan by
     `(-deltaX, -deltaY)`, Shift turning `deltaY` into x; `deltaMode` 1 multiplies by 40, 2 by `safe.h`. Gesture
     end 120 ms after the last wheel event.
6. Selection: a card tap calls `onSelect?.(id)`; then, if the card is not fully inside `safe` less the margin,
   `camera.animateTo(minimalPan(cam, box, safe, margin), DUR.camera, "standard")` (spec-editor §3.3; no centring
   on a plain tap). A reference-card tap (and Enter on it) calls `onSelect?.(refId)` and then `centerOn(refId)` in
   the same frame: one camera move; the reference card itself never shows the selected state (§12.12, lead
   ruling 9). Selection changes the classes only: the selected card's `is-selected` ring and the Jalur's stroke
   turn over `--dur-state` through the `tokens.css` transitions (§7.4 "Selection 160").
7. Relayout anchor (spec-structures L41, spec-editor §3.3): in a `useLayoutEffect` on `layout`, when a previous layout
   exists and the view did not change, `s = layoutShift(prev, layout, anchor)` with `anchor` = the person whose
   fold changed when the relayout came from `toggleFold` or a pill tap (the fold's couple stays still), else
   `selectedId ?? centredId ?? undefined`; if `s.still > 0 && (s.dx || s.dy)`, `camera.set({ ...cam, x: cam.x - s.dx *
   cam.k, y: cam.y - s.dy * cam.k })` before paint. Then the minimum reveal after an add (spec-editor §3.4, DECISIONS §12.17: one
   move, and the selection stays on the person the add was made for): when the
   new layout has ids the previous one had not (not on the first frame), let `R` = the box around the anchor's card
   and those new cards, and `V` = `safe` less `margin`:
   1. `R` inside `V`: no move.
   2. Else, when `R` fits in `V` at the current k: `camera.animateTo(minimalPan(cam, R, safe, margin), DUR.camera,
      "standard")`.
   3. Else zoom to `k' = Math.max(K_BACA, the k at which R fits V)` about `R`'s centre (`zoomAbout`) and pan
      minimally, in one `animateTo` (`DUR.camera`, standard); names are never drawn small, so `K_BACA` is the floor
      (spec-editor's "name-readable", Appendix 1).
   4. If `R` still does not fit at `K_BACA`, reveal the anchor and the first new card only (the same steps with that
      smaller `R`).
8. View switch (`view` changes): the new layout's `fitCam`; if its `fitK ≥ K_BACA`, `camera.animateTo({ ...fit,
   k: Math.min(fitK, 1) }, DUR.view, "move")`; else `camera.animateTo(centreCam(startBox, safe, 1), DUR.view,
   "move")` (DECISIONS §7.4, BOARDS T-W2; Appendix 1). Announce `words.canvas.view` with the view name and the
   number of people shown.
9. Insets or size change (spec-editor §3.3): keep the selected person's screen position as the same fraction of the
   safe viewport: with `(fx, fy)` = the selected card's centre as a fraction of the old safe box, `camera.set` the
   camera that puts it at that fraction of the new one, then pan minimally (`set`) if the card is outside the new
   `safe` less `margin`. With nobody selected or shown, keep the world point at the old safe box's centre at the new
   one's centre.
10. Keyboard (spec-editor §3.6, §11.1-§11.3; phase 03 adds Home, End, C, 1-4, F, I, ?, Esc):
    - Roving tabindex: exactly one card has `tabIndex 0` (`tabStopId`): the selected card if shown, else the
      centred one, else the first card in reading order.
    - On a card: ↑ the nearest drawn parent in x, ↓ the nearest drawn child in x, ←/→ the nearest card in the same
      row; moving focus never selects; it pans minimally to the newly focused card (`set`, no animation).
      Enter or Space → `onSelect(id)` (on a reference card: the reference tap). Shift+Enter → `onOpen?.(id)`.
    - On the canvas itself: arrows pan 80 px (Shift 320), `+` or `=` → `zoomBy(1)`, `-` or `_` → `zoomBy(-1)`,
      `0` → `fitAll()`. Any key stops a running move first.
11. Screen reader: the live region says `wordFill(words.canvas.selected, { name })`, or `selectedChild` with the
    drawn parents' names joined by `words.canvas.and` when the person has drawn parents, when the selection
    changes; and the view sentence of item 8.

12. `frontend/qa/routes.mjs`: append the rows `qa-tree-full`, `qa-tree-compact`, `qa-tree-public` and
    `qa-tree-leluhur` exactly as CONTRACTS §9.5 gives them (path, account, themes, `from` 02), in the file's format.

### 12.4 Acceptance
- `grep -n "setTf\|transition: animate\|cubic-bezier\|MIN_K\|MAX_K" frontend/components/tree-view/TreeView.tsx`
  prints nothing.
- `QA_PHASE=02 npm run qa -- --only qa-tree-full,qa-tree-compact,qa-tree-public,qa-tree-leluhur`: `tree-commits`,
  `tree-names`, `tree-lines`, `one-h1`, `text-size`, `targets` and `axe` pass on all four rows. If `text-size` fails only
  on the 14 px text inside `.fold-pill`, stop and describe it in the PR description (14 px is DECISIONS §8.4's size;
  Appendix 2); never enlarge it.
- `qa-tree-leluhur` (`view=ancestors&start=Hana`) draws Hana at the bottom with Budi and Gita above her, then Ahmad
  and Nadia over Budi, then the founders; "Ayah belum diisi" and "Ibu belum diisi" stand above Gita and above Nadia
  (members' placeholder slots).
- On the QA stack, `/qa/tree?tree=rahman&audience=member&preset=full&selected=Hana&centred=H.%20Bapak%20Rahman`:
  the path H. Bapak Rahman → Ahmad Rahman → Budi → Hana is 3 px `--path`; Hana is centred horizontally at 40 % of
  the height at 100 % (within 40 px, item 3); dragging pans; Ctrl + wheel zooms about the pointer; `0` on the focused canvas runs "Lihat
  semua". The reference-card handler calls `onSelect?.(id)` and then `centerOn(id)` and nothing else (read it; the
  case is BOARDS Struktur 17, "Leluhur yang sama dua kali").
- Minimum reveal, by hand: on the workspace as `demo` (QA stack), at k 1 pan so that Ahmad Rahman's card sits near
  the bottom edge, add a child to him from the panel: after the save the new card is on screen, the camera moved
  at most once, and no name is under 14 px.
- Opening an automatic fold (§12.15), by hand: on the QA stack, `/qa/tree?tree=uji9&audience=member` at 390 x 844
  (Garis keturunan, automatic folding on), tap an "N anak" pill: that family opens and its tapped couple stays still
  on screen, its children's families may fold again under pills of their own, and no card that was drawn before
  the tap disappears. Reloading starts again from the first automatic folds (folding by hand, which turns the
  automatic folding off, comes with phase 03's F key).

### 12.5 Verify
```sh
cd frontend && npm test && npm run typecheck
QA_PHASE=02 npm run qa -- --only qa-tree-full,qa-tree-compact,qa-tree-public,qa-tree-leluhur
```

## Task 13: `ZoomBar` and the callers' interim controls (Part C2, commit 3)

### 13.1 What
The zoom bar of §9 row 24 (§12.7, §12.10), and the interim view switch and zoom bar of the workspace and the share
page, in interim places until phases 03 and 05 place them for good.

### 13.2 Where
`frontend/components/tree-view/ZoomBar.tsx` (new), `frontend/components/tree-view/tree.css`,
`frontend/app/trees/[treeId]/page.tsx`, `frontend/components/share/ShareView.tsx`.

### 13.3 How
1. `ZoomBar` (`"use client"`; props of CONTRACTS row 24: `camera`, `k`, `showReadout`, `toMe?`), after the kit
   recipe `zoomBar`. Its words: `const { locale } = useI18n(); const words = treeWords(locale);` (`useI18n` from
   `@/lib/i18n` for the locale only; every string from `@/lib/tree-words`). An inline-flex wrapper, gap 8; first
   "Ke Anda" when `toMe`: `<Button variant="outline" icon={LocateFixed} onClick={toMe}>{words.zoom.toMe}</Button>`
   inside a `<span className="zoom-float">`. On a phone (`useBreakpoint() === "phone"`, `lib/breakpoints.ts`) that
   button is icon-only, 48 x 48, so it fits beside the bar at 390 (DECISIONS §12.17): `<button type="button"
   className="btn to-me" aria-label={words.zoom.toMe} title={words.zoom.toMe} onClick={toMe}><LocateFixed size={20}
   aria-hidden="true" /></button>` in the same span (a plain button: `IconButton`'s `kind` has no such icon). Then `<div role="toolbar" aria-label={words.zoom.toolbar}
   className="zoom-bar" data-testid="zoom-bar">` with: minus (`aria-label={words.zoom.zoomOut}`, "Perkecil", `Minus`
   20), the readout `<span className="read" aria-live="polite">{Math.round(k * 100)}%</span>` only when
   `showReadout`, plus (`words.zoom.zoomIn`, "Perbesar", `Plus` 20), a 1 x 24 separator in `--border`, and the text
   button `Maximize` 20 + `words.zoom.fitAll` ("Lihat semua"; 16/20 600, padding 0 14 0 12, gap 8). Minus is `disabled` at
   `k ≤ 0.2`, plus at `k ≥ 2` (a disabled control without a reason uses `disabled`, §12.12). Buttons call
   `camera.current?.zoomBy(-1)`, `zoomBy(1)`, `fitAll()`. Add to `tree.css`:
   ```css
   .zoom-bar > button { box-sizing: border-box; height: 48px; margin-block: -1.5px; padding: 0; border: 0; background: transparent;
     color: var(--ink); display: inline-grid; place-items: center; border-radius: var(--r-sm); position: relative; isolation: isolate; cursor: pointer; }
   .zoom-bar > button.icon { width: 48px; }
   .zoom-bar > button.text { display: inline-flex; gap: 8px; padding: 0 14px 0 12px; font: 600 16px/20px var(--font-sans); }
   .zoom-bar > button::before { content: ""; position: absolute; inset: 1.5px 0; border-radius: var(--r-sm); z-index: -1; }
   @media (hover: hover) and (pointer: fine) { .zoom-bar > button:not(:disabled):hover::before { background: var(--surface-2); } }
   .zoom-bar > button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
   .zoom-bar > button:disabled { color: var(--muted); cursor: default; }
   .zoom-bar .sep { width: 1px; height: 24px; background: var(--border); }
   .zoom-float { display: inline-flex; border-radius: var(--r-md); box-shadow: var(--shadow-float); }
   .zoom-float .btn.to-me { width: 48px; padding: 0; }
   ```
   (`--r-sm` is 6 px, §12.7 "Zoom bar inner buttons: radius 6"; radii outside `tokens.css` are tokens only,
   CONTRACTS §2.6.) The buttons are 48 x 48 (they overlap the bar's 1.5 px border) so the `targets` check passes on
   phones; the visible hover fill keeps the kit's inset (Appendix 1).
2. `app/trees/[treeId]/page.tsx` (Task 11 gave it `view`, `cameraRef` and `zoomK`): interim controls inside the
   canvas container: a `SegmentedControl` (row 5) with `label={words.viewsLabel}` ("Tampilan") and the four views in
   this order with their names from `treeWords(locale).views`, `value={view}`, `onChange={setView}`, 16 px
   from the canvas's top-left. The four options are 464 px wide, so on a phone the row scrolls sideways inside the
   canvas: `<div style={{ position: "absolute", top: 10, left: 10, right: 10, padding: 6, overflowX: "auto",
   pointerEvents: "none" }}><div style={{ width: "max-content", pointerEvents: "auto" }}>` around the control (the 6 px
   padding keeps its focus ring whole); the `ZoomBar` 16 px from the bottom-right (12 px above the sheet's
   peek on phones: `bottom: SHEET_PEEK + 12`) with `camera={cameraRef}`, `k={zoomK}`, `showReadout` = the
   CONTRACTS row 24 rule (`const bp = useBreakpoint(); const wide = useMediaQuery(MQ.wide);` then `bp === "tablet"
   || (bp === "desktop" && wide)`: no readout below 760 and none from 1024 to 1279, §12.10, §12.12), and `toMe`
   when `tree.my_person` is set (selects and centres that person: `setSelectedId(p);
   cameraRef.current?.centerOn(p)`).
3. `components/share/ShareView.tsx`: the same interim `SegmentedControl` (in the same two wrappers) and `ZoomBar` (`showReadout` = `bp !==
   "phone"`; no `toMe`: the share "Ke Anda" belongs to phase 05).

### 13.4 Acceptance
- `grep -n "border-radius: [0-9]" frontend/components/tree-view/tree.css` prints nothing.
- `npm test`, `npm run typecheck` pass; `npm run build` succeeds.
- QA stack: the workspace (`/trees/<Rahman id>` as `demo`) and `/share/contoh-rahman` draw the new tree with the
  interim view switch and zoom bar; at 1100 x 800 the workspace's zoom bar has no "100%" readout, at 1440 x 900 it
  has; at 390 x 844 the workspace (as `demo`) has an icon-only "Ke Anda" beside the zoom bar, both whole inside the
  canvas, and the view switch scrolls sideways to "Keturunan"; `/trees/<id>/print` draws the whole tree scaled into its box (or at 100 % in a scrolling box when it would
  need less than 90 %).

### 13.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 14: Clean-up, the gate and the after-shots (Part C2, commits 4 and 5)

### 14.1 What
Remove what the new renderer made dead, move the last tree words out of the dictionaries, pass the gate, and copy
the after-shots of the four rows.

### 14.2 Where
`frontend/app/globals.css`, `frontend/lib/i18n.tsx`, `docs/redesign/shots/02/`.

### 14.3 How
1. `globals.css`: delete each of these rule groups only when `grep -rn "<class>" frontend/app frontend/components
   --include=*.tsx` finds no user: `.tree-canvas` and `.tree-world` (today's), `.tree-empty`, `.tree-links`,
   `.tree-node-slot`, `.tree-focus*`, `.tree-controls`, `.tree-ctrl*`, `.tree-zoom`, `.tree-keys*`,
   `.tree-minimap`, `.mm-*`, `.link-couple`, `.link-couple-casing`, `.link-parent`, `.link-union`, `.link-ring`,
   `.link-divorce`, `.link-mno`, `.tree-ref`, `.tree-chip`, `.tree-node*` (not `.tree-card` or `.tree-grid`, which
   are the `/trees` page), `.tree-add*`, `.tree-adds*`, `.tree-ghost*`, `.tree-line*`, `.tree-gen`, the founder
   rings, the share `revealing` rules, `.tree-fold`, `.print-canvas .tree-canvas`. `.tree-float` stays (the
   workspace's panel-reopen button uses it until phase 03), and so does `.sr-only` (the canvas's hidden texts and
   `/qa/tree`'s h1 use it).
2. `lib/i18n.tsx`: delete, in both dictionaries, the `tree.*` and `lineage.*` keys that `grep -rn "\"tree\.\|'tree\.\|\"lineage\."
   frontend/app frontend/components frontend/lib` no longer finds, including the six keys of
   `consumer-changes.patch` (`tree.sameAs`, `tree.sameAsAria`, `tree.adopted`, `tree.marriageNo`, `tree.rujuk`,
   `tree.rujukYear`), now in `lib/tree-words.ts` (CONTRACTS §4).
3. Commit items 1 and 2 (commit 4). Run the gate, then copy the after-shots and commit them alone (commit 5, the
   part's last):
   ```sh
   cd frontend
   QA_PHASE=02 npm run qa
   QA_PHASE=02 npm run qa -- --copy-shots --only qa-tree-full,qa-tree-compact,qa-tree-public,qa-tree-leluhur
   ```
   If `tree-lines` fails only on `.line-couple-gap` or `.line-casing` strokes in `--bg`, stop and describe it in the
   PR description (CONTRACTS §9.3 rule 2; Appendix 2); never recolour them.

### 14.4 Acceptance
- `QA_PHASE=02 npm run qa` ends with `Gate passed.`; the `WARN` lines go into the PR description.
- `grep -n "tree.sameAs\|tree.marriageNo\|tree.rujuk" frontend/lib/i18n.tsx` prints nothing.
- Eight JPEG files in `docs/redesign/shots/02/` (not counting `before/`), named `{row}.{phone|desktop}.light.jpg`.

### 14.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=02 npm run qa
```

---

## Part D1: Overview, rail and legend

- **Depends on:** Part C2 merged.
- **Branch:** `redesign/02-tree-overview`.
- **Files touched:** new: `frontend/components/tree-view/{OverviewLayer,GenerationRail,Legend}.tsx`; changed:
  `frontend/components/tree-view/{TreeView,TreeScene,tree.css}`, `frontend/qa/routes.mjs` (row
  `qa-tree-ikhtisar`), the workspace and share callers (the interim legend, and the interim controls moved clear of
  the rail).
- **Size:** M (1 day), 3 commits.
- **What does not change here:** the engine, the drawing libraries and the camera math (Parts A, B); the final
  placement of the legend and the zoom bar (phases 03 and 05); relayout motion, culling and the CLAUDE.md commit
  (Part D2). No screenshots in this part: Part D2's last commit copies the phase's final shots.

**Read (Part D1):** DECISIONS §7.1-§7.4, §7.6, §8.4, §8.6, §8.8, §8.9, §9 rows 25, 26, §11.6, §12.5, §12.10, §12.12,
§12.16-§12.18 (the legend);
CONTRACTS §2.3, §5.1 rows 14, 15, 25, 26, §9.5 (row `qa-tree-ikhtisar`); BOARDS §7.2 (Keterangan), §7.4 (Zoom); the
kit recipe `legend` and `glyphs.json` in `docs/redesign/reference/kit/` (`grep -n "export function legend"
docs/redesign/reference/kit/recipes.mjs`); `docs/redesign/reference/kit/TREE-STYLE.md` (Ikhtisar: chips and pills in
screen space).

**Rules that bite in Part D1**
- Font sizes never depend on k: in Ikhtisar every text (labels, the selected person's chips, fold pills) lives in
  the screen-space overlay, positioned by the camera host per frame (§8.6).
- Every animation is a CSS class from `tree.css` inside `@media (prefers-reduced-motion: no-preference)`, using the
  motion tokens; under reduced motion the final state shows at once.
- At rest nothing has an opacity below 1 (`tree-lines`); an element that fades out is removed when its animation
  ends.

## Task 15: Ikhtisar: overview bars, 14 px screen labels, the level switch (Part D1, commit 1)

### 15.1 What
Semantic zoom (§8.6): below Baca the cards become overview bars (184 x 28 or 148 x 28 world px, no text inside) and
up to 40 screen-space labels name the most important people at 14/600 on screen; the chips on the selected person's
own lines (§8.4) and the fold pills stay, drawn in the same screen-space overlay (as the kit draws them in
Ikhtisar); a bar tap selects that person and centres them at k 1. Font sizes never depend on k: nothing with text
is drawn inside the scaled world in Ikhtisar.

### 15.2 Where
`frontend/components/tree-view/{TreeScene,TreeView,OverviewLayer,tree.css}`, `frontend/qa/routes.mjs` (row
`qa-tree-ikhtisar`).

### 15.3 How
1. `TreeScene`, `level === "ikhtisar"`: instead of the cards and reference cards, one `<button type="button"
   className="bar-hit" data-node={id} tabIndex={tabbable ? 0 : -1} aria-label={card.aria}>` per node (and
   `data-ref` per reference card) centred on the card slot (`left: x + w / 2`, `top: y + h / 2`), holding `<span
   className={"node-bar" + state}>` (`is-deceased`, `is-selected`, `is-pending` from the card model). No chips, no
   fold pills and no placeholder slots inside the world: the overlay draws the chips and pills (item 4).
2. `tree.css`:
   ```css
   .tree-world .bar-hit { position: absolute; transform: translate(-50%, -50%); display: grid; place-items: center;
     width: max(var(--node-w), calc(48px * var(--inv-k))); height: max(var(--bar-h), calc(48px * var(--inv-k)));
     padding: 0; border: 0; background: transparent; font: inherit; cursor: pointer; }
   .tree-world .bar-hit:focus-visible { outline: none; }
   .tree-world .bar-hit:focus-visible .node-bar { outline: 3px solid var(--focus); outline-offset: 3px; }
   .tree-overlay { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
   .tree-overlay .ov-label, .tree-overlay .line-chip { position: absolute; left: 0; top: 0; }
   .tree-overlay .ov-stem { position: absolute; left: -1px; top: 0; width: 2px; height: 1px; transform-origin: 0 0;
     background: var(--line); }
   .tree-overlay .fold-hit { position: absolute; left: 0; top: 0; display: grid; place-items: center; min-width: 48px;
     height: 48px; padding: 0; border: 0; background: transparent; font: inherit; cursor: pointer; pointer-events: auto; }
   .tree-overlay .fold-hit:focus-visible { outline: none; }
   .tree-overlay .fold-hit:focus-visible .fold-pill { outline: 3px solid var(--focus); outline-offset: 2px; }
   @media (prefers-reduced-motion: no-preference) {
     .tree-world .lv-in, .tree-overlay.lv-in { animation: fade-in var(--dur-state) var(--ease-standard) both; }
     .tree-world .lv-out { animation: lv-out var(--dur-state) var(--ease-standard) forwards; }
   }
   @keyframes lv-out { to { opacity: 0; } }
   ```
   The label's look is the `.ov-label` base class of `tokens.css` (14/600, padding 2 6, 1 px `--border`,
   `--surface`, radius `--r-sm`, no wrap: 24 px tall, text width + 14), the chip's `.line-chip` and the pill's
   `.fold-pill`; `tree.css` only places them.
3. Level switch: `TreeView` keeps `level` (set by the camera host when `levelFor` changes, Task 12) and
   `leaving: Level | null` for `DUR.state` ms after a change. `TreeScene` then renders both layers: the new one
   wrapped in `<div className="lv-in">`, the old in `<div className="lv-out" aria-hidden="true">` (no data
   attributes inside); after `DUR.state` only the new one. The first level comes from the opening k
   (`openK < K_BACA` → `ikhtisar`).
4. `OverviewLayer.tsx` (client, rendered by `TreeView` after the world inside the canvas, `className="tree-overlay"`;
   empty in Baca). Its items are positioned by the camera host's `apply()` per frame with `style.transform` (no
   React), in screen px:
   - The fold pills: the `FoldPill` markup of Task 10 (`data-fold`, the same `tabbable` rule), screen size, placed
     in the order of `pills` (the engine's family order, Task 7) at centre x `pill.x * k + cam.x` and top `base * k +
     cam.y + 12`, where `base` is the parents' bracket (`route.y` of their couple) or the bottom of their bars (`card
     y + (nodeH + 28) / 2`). A pill whose box would come within 4 px of a pill placed before it moves down its own
     stem (x unchanged) 1 px at a time until it is clear (DECISIONS §12.14; TREE-STYLE.md section 4, wide600 T-Z2
     and T-Z5), and `<span className="ov-stem">` draws its stem on from `base * k + cam.y` to the pill's top
     (`transform: translate(${pill.x * k + cam.x}px, ${base * k + cam.y}px) scaleY(${length})`). A pill whose box
     would then overlap a bar is left out at that k, with its stem (the kit does the same). The places are
     recomputed in `apply()` for every k (a handful of boxes; transforms only, no React).
   - The chips on the selected person's own lines (`chip.people` includes `selectedId`): `LineChip` at
     `translate(${chip.x * k + cam.x - (anchor centre ? w / 2 : 0)}px, ${chip.y * k + cam.y}px)`, never scaled.
   - Up to 40 labels `<span className="ov-label">` with the people's display names, `aria-hidden="true"`. The set
     is chosen at the level switch, at every gesture end and on selection: candidates in priority order: the
     selected person, the centred person, "Anda" (`youId`), then everyone with children by their number of shown
     descendants (most first, ties by lower id); a candidate is placed when its bar's centre is inside the safe
     viewport and its label box (width `tableMeasure(name, 600) - 0.14 * length + 14`, height 24, centred on the
     bar centre) overlaps no pill, chip or label placed before it; stop at 40. Each label's transform is
     `translate(${bx * k + x - w / 2}px, ${by * k + y - 12}px)`.
5. Bar tap: `onSelect?.(id)` and `centerOn(id)` (k becomes 1 from below 0.9, 400 ms, §8.6).
6. `frontend/qa/routes.mjs`: add the row `qa-tree-ikhtisar` exactly as CONTRACTS §9.5.

### 15.4 Acceptance
- `QA_PHASE=02 npm run qa -- --only qa-tree-ikhtisar`: `tree-names` (Ikhtisar labels 14 px), `targets` (every bar's
  hit box ≥ 48 x 48 on phone), `one-h1`, `text-size`, `axe`, `tree-lines` pass.
- On `/qa/tree?tree=rahman&audience=member&view=all&k=0.5`: bars without text, at most 40 labels, none overlapping;
  `[data-zoom-level="ikhtisar"]` on the world.
- By hand, `/qa/tree?tree=rahman&audience=member&view=all&k=0.5&selected=Ahmad%20Rahman&folds=Budi`: the chips
  "ke-1 · cerai 2001" and "ke-2" and the "1 anak" pill under Budi and Gita are 14 px on screen (DevTools: computed
  `font-size` 14px, inside `.tree-overlay`, no scaled ancestor). Say so in the PR description.

### 15.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=02 npm run qa -- --only qa-tree-ikhtisar,qa-tree-full
```

## Task 16: The generation rail (Part D1, commit 2)

### 16.1 What
§8.8: a rail at the canvas's left edge, 36 px wide below 1024 and 64 from 1024 (`--rail-w`), with one row per
generation: the Roman numeral (Literata 18/22, 600, `--ink-soft`) and, from 1024 and only in Baca, the decade
"1940-an" (14/18 `--muted`) from the median birth year of that generation's people whose year is shown (omitted
when none); a 1 px `--border` rule on its right; it moves with the tree's y only; not tappable; on every surface,
Leluhur included. A row's numeral is its generation in the whole tree, as the kit numbers it, so Keturunan of
Ahmad Rahman starts at "II".

### 16.2 Where
`frontend/components/tree-view/{GenerationRail.tsx,TreeView.tsx,TreeScene.tsx,tree.css}`, the workspace and share
callers (the interim view switch moves clear of the rail).

### 16.3 How
1. `GenerationRail.tsx` (server-safe; props `rows: { numeral: string; decade: string | null; y: number }[]` with `y`
   the row's centre in world px, `showDecade: boolean`): `<div className="gen-rail tree-rail" data-testid="gen-rail"
   aria-hidden="true">` with one `<div className="rail-row" data-y={y}><span className="n">{numeral}</span>
   {showDecade && decade && <span className="d">{decade}</span>}</div>` per row (a helper `toRoman(n)` in the
   file). `TreeView` builds the rows (the kit's rule, Appendix 1):
   - `absRow`: each person's generation in the whole tree, the `row` of `computeTreeLayout(all, rels, { geometry,
     ranks })` (one extra layout per data change, memoised on `all`, `rels` and `geometry`; about 15 ms for 600
     people).
   - Row `i` of the drawn layout: `y = layout.rowY[i] + geometry.nodeH / 2` (the row's centre; `geometry` of Task
     11); its numeral
     is `toRoman(g + 1)` with `g` the most common `absRow` among the row's nodes (ties: the lower), or `i + 1` when
     none has one.
   - Its decade: the median of the birth years of every person in `all` with `absRow` `g` whose `birth_date` is
     shown (not redacted, not a ghost), the mean of the two middle years for an even count, then
     `wordFill(words.rail.decade, { d: Math.floor(median / 10) * 10 })`; none: `null`.
2. `tree.css`:
   ```css
   .tree-rail { position: absolute; left: 0; top: 0; bottom: 0; background: var(--bg); z-index: 1; }
   .tree-rail .rail-row { position: absolute; left: 0; top: 0; width: 100%; display: grid; justify-items: center; }
   ```
3. `TreeView` renders the rail inside the canvas, before the overlay; the camera host's `apply()` sets each
   `.rail-row`'s `style.transform` to `translateY(${y * k + cam.y}px) translateY(-50%)` per frame (rows are few;
   only `transform` moves, §7.2 rule 1). `showDecade` = width ≥ 1024 and `level === "baca"`. The safe viewport's
   left edge moves right by the rail width (`safe.x = insets.left + railW`, `railW` 64 from 1024, else 36).
4. `TreeScene` with `rail` (print): the same rows, positioned in world px inside the world (it scales with the
   world).
5. Callers: the outer wrapper of Task 13's interim `SegmentedControl` changes only its `left`, to `railW + 10` (with
   its 6 px padding the control sits 16 px from the rail, §12.10).

### 16.4 Acceptance
- `[data-testid="gen-rail"]` on every qa-tree row; on `qa-tree-full` (1440 x 900) the Rahman rail reads I "1940-an",
  II "1960-an", III "1990-an", IV "2020-an" (BOARDS §1); at 390 x 844 numerals only.
- `/qa/tree?tree=rahman&audience=member&preset=full&view=descendants&start=Ahmad%20Rahman`: the rail starts at
  "II"; each numeral sits on its row's centre line while you pan.
- `npm test`, `npm run typecheck` pass.

### 16.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=02 npm run qa -- --only qa-tree-full,qa-tree-compact
```

## Task 17: The legend "Keterangan" (Part D1, commit 3)

### 17.1 What
§8.9 and §9 row 26: the "Keterangan" button (outline 48, `info` icon) that opens the legend as a popover (desktop)
or a bottom sheet (phone), with the 15 labels of §8.9 in order, each after its 48 x 24 drawing; rows filtered by
audience and `GATES`.

### 17.2 Where
`frontend/components/tree-view/Legend.tsx`, `tree.css`, the workspace and share callers.

### 17.3 How
1. `Legend` (`"use client"`; CONTRACTS row 26 props `audience`, `leluhur?`, `presentation`): `<Button
   variant="outline" icon={Info} data-testid="legend-button" …>{words.legend.button}</Button>` (pass the test id
   through a wrapping `<span data-testid="legend-button">` if `Button` does not forward attributes), opening
   `Popover` (`open`, `onClose`, `title={words.legend.title}`, `width={400}`, `anchorRef` the button) or, on phones,
   `BottomSheet` (CONTRACTS row 14) rendered only while open: `label={words.legend.title}`, `detent="full"` (BOARDS
   §7.2 frame 1), `modal`, `onDetentChange={(d) => { if (d === "peek") close(); }}` (dragging it down closes it),
   with a first row of the h3 title "Keterangan" and `IconButton kind="close" label={words.legend.close}` ("Tutup")
   that closes it. Esc closes either (register the close with `pushLayer` of `lib/layers.ts` while open); focus
   returns to the "Keterangan" button.
2. Rows, in this order (key → label from `words.legend.rows`): `descent`, `couple`, `divorce` (members),
   `widowed`, `coparent`, `adopted` (members), `raised` (members, `GATES.asuh`), `twins` (`GATES.kembar`),
   `deceased`, `gender`, `pending` (members, §12.17), `placeholder` (members), `unknownPerson` (`GATES.placeholderPerson`),
   `reference`, `path`. `audience="redacted"` (the public and Pembaca) drops the members' rows
   (§12.17: a legend lists only what its viewer can see). `leluhur` changes no row in this phase
   (members see "Belum diisi" in every view, §8.9; Appendix 1).
3. Each row: `<li className="legend-row">` = an `<svg className="tree-svg" width="48" height="24" viewBox="0 0 48 24"
   fill="none" aria-hidden="true">` drawing + the label (14/20 `--ink`); rows `min-height: 36px`, gap 12; the list `gap: 4px; padding: 12px 20px
   16px`. Drawings (the kit's `glyphs.json`), strokes with the `.tree-svg` classes so the colours are the tree's:
   - `descent`: `<path className="line-descent" d="M6 4 H42 M24 4 V20"/>`
   - `couple` and `widowed`: `d="M4 12 H44"` drawn with `line-couple` then `line-couple-gap` (the gap stroke in
     the popover's surface colour: add `.legend-row .line-couple-gap { stroke: var(--float-surface); }`). `widowed` also
     carries its chip (DECISIONS §12.18), between the svg and the label: `<span className="line-chip"
     aria-hidden="true">{wordFill(words.chip.until, { year: 2015 })}</span>` ("hingga 2015"); add `.legend-row
     .line-chip { flex: none; }` and give every row's label `min-width: 0`, so this one wraps beside the chip
   - `divorce`: `d="M4 12 H19 M29 12 H44"` as `couple`, plus `<path className="line-tick" d="M19.17 14.83 L24.83 9.17
     M23.17 14.83 L28.83 9.17"/>`
   - `coparent`: `line-descent`, `d="M8 4 V12 H40 V4 M24 12 V22"`
   - `adopted`: `line-descent`, `d="M24 2 V22"`, plus `<circle className="line-ring" cx="24" cy="9" r="5"/>`
     (fill `--float-surface` in the legend)
   - `raised`: `line-foster`, `d="M24 3 V22"`; `twins`: `line-descent`, `d="M24 2 V8 M24 8 L12 22 M24 8 L36 22"`
   - `deceased`: `<rect x="8.75" y="2.75" width="30.5" height="18.5" rx="5.25"/>` filled `--deceased-fill`,
     stroked `--frame-deceased` 1.5, and `<rect x="11" y="5" width="26" height="14" rx="3"/>` stroked
     `--frame-deceased` 1, no fill (classes `legend-deceased`, `legend-deceased-inner` in `tree.css`;
     the inner one sets `fill: none`)
   - `gender`: three `GenderGlyph size={16}` (male, female, empty) in a 48-wide box, gap 4, centred
   - `pending`: `line-pending`, `d="M24 2 V22"`
   - `placeholder`: `<rect x="8.75" y="2.75" width="30.5" height="18.5" rx="5.25"/>` with `line-placeholder`
   - `unknownPerson`: `CircleHelp` 16 `--muted` centred in 48 x 24
   - `reference`: `<rect x="4.75" y="4.75" width="38.5" height="14.5" rx="4.25"/>` fill
     `--float-surface` (the surface it sits on, §12.16), stroke `--border-control` 1.5, plus `line-tick`-weight `d="M21 15 L27 9 M22.5 9 H27 V13.5"` in `--line`
   - `path`: `line-path`, `d="M6 4 H24 V20"`
   `className="tree-svg"` gives the paths and the circle the tree's `fill: none` and non-scaling strokes; `tokens.css` has no
   such rule for `<rect>`, so `fill="none"` on the svg keeps the rects without a fill of their own (`placeholder`) clear.
4. Callers (interim): workspace and share render `<Legend audience={privateMarks ? "member" : "redacted"}
   leluhur={view === "ancestors"} presentation={isPhone ? "sheet" : "popover"} />` at `left: railW + 16` (16 px from
   the rail, §12.10) and 16 px from the canvas's bottom (on phones one row above the zoom bar: `bottom: SHEET_PEEK +
   12 + 48 + 12`).

### 17.4 Acceptance
- Desktop: the popover lists 12 rows for a member (15 minus the gated `raised`, `twins`, `unknownPerson`) and 8 for
  a redacted audience (without Bercerai, Anak angkat, Usulan and Belum diisi; BOARDS §7.2 frames 2 and 4 still list
  "Usulan", DECISIONS §12.17 is newer).
- "Pernikahan berakhir karena wafat" shows the "hingga 2015" chip beside its "="; the "Belum diisi" glyph is a dashed
  outline with no fill; in dark the "Sudah tampil" glyph has the popover's own fill.
- Phone (390 x 844): the sheet opens at full with "Keterangan" and "Tutup"; "Tutup", Esc and dragging it down close
  it, and focus returns to the button.
- `axe` passes with the popover and the sheet open (`--only qa-tree-full` after opening it in a local Playwright
  run is not required; check by hand on the QA stack and say so in the PR).

### 17.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

---

## Part D2: Motion, 600 and docs

- **Depends on:** Part D1 merged.
- **Branch:** `redesign/02-tree-motion`.
- **Files touched:** new: `docs/redesign/shots/02/*` (final); changed:
  `frontend/components/tree-view/{TreeView,TreeScene,TreeLines,tree.css}`, `frontend/app/tokens.css`
  (`--grow-from` in the runtime group), `frontend/app/qa/tree/QaTree.tsx` (`data-layout-nodes`, Task 19),
  `frontend/qa/routes.mjs` (row `qa-tree-600`), `CLAUDE.md` (Task 20).
- **Size:** M (1 day), 4 commits.
- **What does not change here:** the engine, the drawing libraries, the camera math, the overview, the rail and the
  legend (Parts A-D1).

**Read (Part D2):** DECISIONS §7.1-§7.4, §7.6, §8.6, §11.11, §11.26, §12.13-§12.15; CONTRACTS §2.3 (`--row`,
`--item`), §4 (`lib/motion.ts` `firstRevealThisSession`), §9.5 (row `qa-tree-600`), §10 (`CLAUDE-SECTION.md`); spec-editor §3.2
(culling), §3.4 (fold safety) and §9.6; BOARDS §3.1 (Gerak D1-D11), §7.4 (Zoom).

**Rules that bite in Part D2**
- Every animation is a CSS class from `tree.css` inside `@media (prefers-reduced-motion: no-preference)`, using the
  motion tokens; TypeScript only adds and removes classes and uses `DUR` for the timers that remove them. Under
  reduced motion the final state shows at once (the `reduced-motion` check compares 50 ms with 1,500 ms).
- At rest nothing has an opacity below 1 (`tree-lines`); an element that fades out is removed when its animation
  ends.
- Only transform and opacity animate (and colours); lines grow by scaling straight segments, never by
  `stroke-dashoffset` (§7.2).

## Task 18: Relayout motion and the share's first reveal (Part D2, commit 1)

### 18.1 What
The tree rows of DECISIONS §7.4 that phase 02 owns (BOARDS Gerak D1-D4, D8, D9): arriving and leaving people,
the connector crossfade on a relayout, fold and unfold, the view switch, the ghost that is approved, and the first
reveal of a share tree. Camera, selection and the level switch were done in Tasks 12 and 15.

### 18.2 Where
`frontend/components/tree-view/{TreeView,TreeScene,TreeLines,tree.css}`.

### 18.3 How
1. `tree.css` (all of it inside `@media (prefers-reduced-motion: no-preference)` except the keyframes):
   ```css
   @media (prefers-reduced-motion: no-preference) {
     .tree-world .flip { transition: transform var(--dur-move) var(--ease-move); }
     .tree-world .flip.after-exit { transition-delay: var(--dur-exit); }
     .tree-world.is-view-switch .flip { transition-duration: var(--dur-view); }
     .tree-world .arrive { animation: node-in var(--dur-enter) var(--ease-enter) calc(var(--dur-enter) / 2) both; }
     .tree-world.is-view-switch .arrive { animation: fade-in calc(var(--dur-camera) / 2) var(--ease-enter) calc(var(--dur-enter) / 2) both; }
     .tree-world .leave { animation: node-out var(--dur-exit) var(--ease-exit) forwards; }
     .tree-world.is-view-switch .leave { animation: lv-out var(--dur-exit) var(--ease-exit) forwards; }
     .tree-svg .grow-y { transform-box: fill-box; transform-origin: 50% 0; animation: grow-y calc(var(--dur-camera) / 2) var(--ease-enter) both; }
     .tree-svg .grow-x { transform-box: fill-box; transform-origin: var(--grow-from) 50%; animation: grow-x calc(var(--dur-camera) / 2) var(--ease-enter) both; }
     .tree-svg .lines-old { animation: lv-out var(--dur-exit) var(--ease-exit) forwards; }
     .tree-svg .lines-new { animation: fade-in var(--dur-enter) var(--ease-enter) calc(var(--dur-enter) / 2) both; }
     .tree-world .kid-in { animation: kid-in var(--dur-move) var(--ease-enter) calc(min(var(--item), 3) * var(--stagger-item)) both; }
     .tree-world .kid-out { animation: kid-out calc(var(--dur-enter) * 0.75) var(--ease-exit) forwards; }
     .tree-world .pill-out { animation: lv-out calc(var(--dur-enter) / 2) var(--ease-exit) forwards; }
     .tree-world .pill-in { animation: fade-in calc(var(--dur-enter) / 2) var(--ease-enter) calc(var(--dur-enter) * 0.75) both; }
     .tree-world .pill-in.after-fold { animation: fade-in calc(var(--dur-enter) / 2) var(--ease-enter) both; }
     .tree-svg .reveal-y { transform-box: fill-box; transform-origin: 50% 0; animation: grow-y var(--dur-enter) var(--ease-enter) calc(min(var(--row), 3) * var(--stagger-row)) both; }
     .tree-svg .reveal-x { transform-box: fill-box; transform-origin: var(--grow-from) 50%; animation: grow-x var(--dur-enter) var(--ease-enter) calc(min(var(--row), 3) * var(--stagger-row)) both; }
     .tree-world .reveal-node { animation: reveal-in var(--dur-enter) var(--ease-enter) calc(min(var(--row), 3) * var(--stagger-row) + var(--dur-enter) / 2) both; }
     .tree-world .node.approved { animation: approved var(--dur-enter) var(--ease-standard) both; }
     .tree-world .node.approved::after { content: ""; position: absolute; inset: -1.5px; border: 2px dashed var(--pending-edge);
       border-radius: inherit; pointer-events: none; animation: lv-out var(--dur-enter) var(--ease-standard) forwards; }
     .tree-svg .approved-line { animation: fade-in var(--dur-enter) var(--ease-standard) both; }
     .tree-svg .approved-old { animation: lv-out var(--dur-enter) var(--ease-standard) forwards; }
   }
   @keyframes kid-in { from { opacity: 0; transform: translateY(-8px); } }
   @keyframes kid-out { to { opacity: 0; transform: translateY(-6px); } }
   @keyframes reveal-in { from { opacity: 0; transform: translateY(6px); } }
   @keyframes approved { from { background-color: var(--pending-tint); border-color: var(--pending-edge); } }
   ```
   `--grow-from` is set inline on a bar's path: the stem's x within the bar, as a percentage
   (`(stemX - x1) / (x2 - x1) * 100 + "%"`), so a bar grows outward from its stem (§7.2: stem scaleY from the
   couple rule, bar scaleX from the stem, drop scaleY from the bar). Add `--grow-from` (default `50%`) to the
   runtime group of `tokens.css` and to CONTRACTS §2.3 (Appendix 2).
2. FLIP (in `TreeView`, a `useLayoutEffect` on the scene's layout): positions of the previous commit's cards
   (`Map<id, {x, y}>`) and chips/pills by key. For each element still present whose position changed, set
   `style.transform = translate(${dx}px, ${dy}px)` (old minus new) without the class, force a style flush
   (`el.getBoundingClientRect()`), then add `flip` and set `style.transform = ""` in the next frame; remove the
   class on `transitionend` or after `DUR.move` (+ `DUR.exit` when `after-exit`). Lines: wrap each family's group
   (`<g data-family>`) the same way when every segment of the family moved by one (dx, dy) ("translate-only family
   in one `<g>` with the same FLIP", §7.4). Lines whose key was in the previous `DrawItem[]` but changed shape
   crossfade: a clone of their previous items rendered once more with `lines-old` for `DUR.exit`, the new ones with
   `lines-new`. Lines whose key is new (a new drop, stem or bar) do not crossfade: they only grow (`grow-y` /
   `grow-x` from t 0, items 3 and 5), as §7.3 says ("only new lines grow; changed lines crossfade").
3. Arriving people (in the new layout, not in the previous one, not on the first frame): the card gets `arrive`
   (opacity 0 → 1 and translateY 8 → 0, 240 from t 120); its drop gets `grow-y` (200 from t 0); others FLIP (280).
4. Leaving people: render their previous card models for `DUR.exit` ms more in a layer above the cards (same
   positions, `aria-hidden`, no data attributes) with `leave` (opacity → 0, scale 0.96, 160); the remaining cards
   FLIP with `after-exit` (start at 160, 280 long: 440).
5. Unfold (a pill tap, `toggleFold` or Task 11's fold safety opening a family): the pill element (key `fold:…`)
   gets `pill-out` (120) and is removed after it; the family's bar `grow-x` (200, from its stem); the children
   `kid-in` with `--item` = their birth-order index in the family (`min(index, 3)`, 30 ms apart, §7.4 max 4);
   others FLIP 280. Fold: the children get `kid-out` (180) before the relayout commits (keep them `DUR.enter * 0.75`
   ms, then commit the fold); the new pill gets `pill-in after-fold` (120 from the commit, so 180-300) and the
   others FLIP (180-460: §7.4 "≤ 460"). Opening an automatic fold can fold the next generation again and open a fold
   elsewhere (§12.15, Task 11): it is one relayout, every family it opens gets the unfold classes, and every pill it
   adds gets `pill-in`; nobody who was in view leaves, so nothing gets `kid-out`.
6. View switch: add `is-view-switch` to the world for `DUR.view + DUR.enter` ms: cards in both views FLIP 320,
   leaving ones `leave` (opacity only), arriving ones `arrive` (opacity only, 200 from t 120); the camera move of
   Task 12 item 8 starts in the same frame.
7. Ghost approved (D9): when a pending card (ghost id) disappears and, in the same update, a real person with the same
   display name and the same drawn parents appears (Appendix 1), the real card gets `approved` for 4,000 ms: its fill
   and edge turn from pending to its own (240) while its `::after` dashed edge fades out over the same 240 (the
   dashed layer out, the solid in); the ghost's dashed drop, in the clone of item 2, gets `approved-old` (fades out
   over 240) and the real drop `approved-line` (fades in over 240), instead of the crossfade classes. Its drop gets
   a success chip: `TreeView` passes `approvedIds` (Appendix 2) and `TreeScene` adds `{ key: "chip:approved:{id}",
   text: words.chip.approved, tone: "success", anchor: "centre" }` at the drop's midpoint as for a pending chip
   (`chipWidth(text, measure, true)`, `LineChip` draws `Check` 16); after 4,000 ms the chip gets `lv-out` (160) and
   is removed, and `approved` is removed.
8. First reveal (share): when `variant === "share"` and `firstRevealThisSession(window.location.pathname)` returns
   true on the first drawn frame, render the scene once with `reveal-y` / `reveal-x` on every line and
   `reveal-node` on every card, each with `--row` = its generation row (rows after the fourth with the fourth); the
   whole reveal ends by 600 ms (§7.4). Phase 05 makes the share page mount the tree after its cover so the key
   `silsilah_reveal_/share/{token}` is used then (§11.11).
9. Reduced motion: none of the classes run (the media query), the clones and the motion timers are skipped
   (`prefersReducedMotion()`), and the final state renders at once. One timer stays: the "Disetujui" chip still
   shows and is removed after 4,000 ms, without a fade (§7.4's reduced-motion end state).

### 18.4 Acceptance
- `grep -nE "[0-9]+ms|cubic-bezier|stroke-dashoffset|animation:.*[0-9]s" frontend/components/tree-view/*.tsx`
  prints nothing.
- The `reduced-motion` and `tree-lines` checks pass on every qa-tree row.
- By hand on the QA stack (and in the PR description): on `/qa/tree?tree=uji8&audience=member&preset=full&view=all&folds=Soekardi`
  (Uji 8: Soekardi and Darmini with twelve children, spec-structures S28), tapping the "12 anak" pill shows the
  children arriving 30 ms apart for the first four and the rest with the fourth; switching Semua → Garis keturunan
  on the workspace moves the shared cards in one 320 ms move.

### 18.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=02 npm run qa
```

## Task 19: The 600-person acceptance (Part D2, commit 2)

### 19.1 What
§8.6 and spec-editor §3.2, §9.6: on a 600-person tree with every fold open (spec-editor §3.2 "in the 600-person
harness tree in Semua"; `folds=none` turns automatic folding off), no React commit while panning, ≥ 50 fps for a
3 s pan at 4x CPU slowdown, every drawn name ≥ 14 px at every k, one `/graph/` request; the gate row
`qa-tree-600`.

### 19.2 Where
`frontend/components/tree-view/{TreeView,TreeScene,TreeLines}.tsx`, `frontend/app/qa/tree/QaTree.tsx`,
`frontend/qa/routes.mjs` (row `qa-tree-600`).

### 19.3 How
1. Culling (spec-editor §3.2: "cards and paths"): when the layout has more than 200 nodes, `TreeScene` renders only
   the cards (or bars), the line groups (each `<g data-family>`, by the box around its segments' pieces), the chips
   and the fold pills whose box meets the `cull` rectangle (the viewport grown by one viewport on every side, in
   world px, from `TreeView`; `null`, so nothing is culled, until the opening frame is set); `TreeView` recomputes it when
   the opening frame is set, at gesture end and at a level switch, never per frame. The
   tab stop, the selected card and the Jalur's line groups are always rendered.
2. Memo: `TreeCard`, `LineChip`, `FoldPill` and the bar buttons are `React.memo`; `TreeScene`'s derived data are
   computed once per (layout, selection, folds, level, measure) in `TreeView` (`useMemo`), not per render.
3. `autoFold` costs one layout per generation it tries and one per fold it checks; the result is memoised per key
   (Task 11), so a selection never re-runs it. Only a tap that opens an automatic fold runs it again, once.
4. `QaTree` passes `onLayout` and writes `layout.nodes.length` into `data-layout-nodes` on its
   `[data-testid="qa-tree"]` element, so a check can compare it with the cards drawn.
5. `frontend/qa/routes.mjs`: add the row `qa-tree-600` exactly as CONTRACTS §9.5 gives it after Appendix 2
   (`/qa/tree?tree=uji9&audience=member&view=all&folds=none`).

### 19.4 Acceptance
- `QA_PHASE=02 npm run qa -- --only qa-tree-600`: `tree-commits` (no commit during a 2 s pan), `tree-names`,
  `tree-lines`, `targets`, `axe` pass.
- On the QA stack, `/qa/tree?tree=uji9&audience=member&view=all&folds=none`: no "N anak" pill (nothing folded);
  `data-layout-nodes` is over 200 and `document.querySelectorAll("[data-node]").length` is smaller (culling is on);
  the Network panel shows exactly one `GET /api/trees/<id>/graph/` for the load.
- Chrome DevTools Performance on that URL, 4x CPU slowdown, a 3 s drag: no frame above 20 ms during the drag
  (≥ 50 fps) and no React commit (React Profiler, or `tree-commits`); note the numbers in the PR description.

### 19.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=02 npm run qa -- --only qa-tree-600
```

## Task 20: The CLAUDE.md docs commit (Part D2, commit 3)

### 20.1 What
DECISIONS §11.26: at the end of the tree phase, CLAUDE.md says what the code now does: a custom renderer (not
family-chart), presets 34/64 full and 20/40 compact, Baca/Ikhtisar, fold safety and `keepOpen`, `/graph/` with
its ETag instead of "Tree view should lazy-load", rule M and brackets, privacy audiences and ranks, and the other
items CONTRACTS §10 lists for Part 1.

### 20.2 Where
`CLAUDE.md`.

### 20.3 How
Apply, word for word, the text of `docs/redesign/CLAUDE-SECTION.md`, section `## Part 1 · Tree (phase 02 docs
commit)`, to the CLAUDE.md passages that section names: "Stack" (the "Tree rendering" item), "Project structure"
(the `tree-view/` line, today "# wraps family-chart"), "Key business logic", "Frontend notes", "API shape" and the
new-field checklist.
Change nothing else in CLAUDE.md. If the section is missing, does not cover the "Project structure" line, or names a
passage CLAUDE.md does not have, stop and report it in the PR description (the file belongs to the plan, CONTRACTS
§10; Appendix 2 asks for it).

### 20.4 Acceptance
- `grep -n "family-chart" CLAUDE.md` prints only the line that says the app does not use it (as the section words
  it), `grep -n "wraps family-chart" CLAUDE.md` prints nothing, and `grep -n "lazy-load" CLAUDE.md` prints nothing.
- `git diff --stat` for this commit lists only `CLAUDE.md`.

### 20.5 Verify
```sh
git diff --stat HEAD~1
```

## Task 21: The phase's screenshots (Part D2, commit 4)

### 21.1 What
The after-shots of every phase 02 row, beside Part C1's before-shots (lead ruling 4).

### 21.2 Where
`docs/redesign/shots/02/`.

### 21.3 How
Run the gate, then copy the six rows' `phone` and `desktop` light shots, replacing Part C2's copies (twelve files):
```sh
cd frontend
QA_PHASE=02 npm run qa
QA_PHASE=02 npm run qa -- --copy-shots --only qa-tree-full,qa-tree-compact,qa-tree-public,qa-tree-leluhur,qa-tree-ikhtisar,qa-tree-600
```

### 21.4 Acceptance
- `QA_PHASE=02 npm run qa` ends with `Gate passed.`
- `du -sh docs/redesign/shots/02` is under 2 MB (the kit warns above it; a warning goes into the PR description).

### 21.5 Verify
```sh
cd frontend && QA_PHASE=02 npm run qa && du -sh ../docs/redesign/shots/02
```

---

## Compare with the canvas

Open the canvas boards (BOARDS.md gives each board's frames and tree requests) beside the QA stack's `/qa/tree`
and the workspace. Differences that are not listed under "What does not change here" are findings for the PR.

| Board (BOARDS) | Frames | Compare with |
|---|---|---|
| Fondasi §2.2, section 5 "Warna pohon" | the node states: "Hidup", "Sudah wafat", "Masih hidup (disembunyikan)", "Terpilih", "Fokus papan ketik", "Pusat tampilan", "Anda", "Usulan", "Belum diisi", "Sudah tampil", "Diarsipkan", "Akun terhubung" ("Belum diketahui" is gated) | Rahman cards in `qa-tree-full`, `qa-tree-public` (+ `you=Citra`), ghost Kirana in the workspace as `budi` |
| Kit trees and Struktur §7.1 | T-S1 "Menikah lagi", T-S2 "Tiga istri", T-S3 "Empat istri dan suami terdahulu", T-S4 "Ditinggal wafat", T-S5 "Bercerai", T-S6 "Anak angkat", T-S9 "Saudara seayah dan seibu", T-S11 "Hanya satu orang tua tercatat", T-S12 "Orang tua tanpa garis pernikahan", T-S13 "Pernikahan berakhir, tampilan Pembaca", T-S14 "Leluhur dan yang belum diisi", T-S15 "Tanda di kartu", T-S16 "Usulan menunggu", T-S17 "Leluhur yang sama dua kali", T-S19 "Dua belas anak, dilipat", T-S20 "Garis sembilan generasi", T-S21 "Dua keluarga pendiri" (T-S7, T-S8, T-S18 are gated) | Rahman on `/qa/tree?tree=rahman&audience=member&preset=full&view=all` plus the tile's selection: T-S1 `&selected=Ahmad%20Rahman`, T-S4 `&selected=H.%20Bapak%20Rahman`, T-S5 `&k=2&selected=Nadia`, T-S6 `&selected=Fajar`, T-S9 `&selected=Citra&centred=Citra`, T-S13 the same as T-S1 with `audience=public`; T-S14 `/qa/tree?tree=rahman&audience=member&preset=full&view=ancestors&start=Hana&selected=Hana`; T-S15 the Fondasi row; T-S16 ghost Kirana in the workspace as `budi`; T-S2 `/qa/tree?tree=uji1&audience=member&preset=full&view=all` (Uji 1, three wives); T-S19 `/qa/tree?tree=uji8&audience=member&preset=full&view=all&folds=Soekardi`; T-S3, T-S11, T-S12, T-S17, T-S20 and T-S21 (and the layout of every tile) on Task 1.3's harness pages under FULL, `$T/full/{fixture}-all.html` (`-lineage.html`, `-pedigree.html`) for the tile's kit key: `polygamy4`, `singleparent`, `coparents`, `cousins` (Leluhur), `deep10` (Garis keturunan), `forest` |
| Keterangan §7.2 | 1 "Pemilik · HP · Keterangan", 2 "Pembaca · HP · Keterangan", 3 "Pemilik · desktop · Keterangan", 4 "Pengunjung tautan · desktop · Keterangan", 5 "Satu gambar, satu arti" | the legend in the workspace and on the share page |
| Kekerabatan §7.3 | 7 "Kata 'Anda' di kartu" (T-K1, COMPACT, Citra's tab) | `/qa/tree?tree=rahman&audience=public&preset=compact&you=Citra&selected=Dewi%20Rahman,%20S.Pd.` |
| Zoom §7.4 | 1 "Pemilik · desktop · Baca (100%)", 2 "… Ikhtisar (40%)", 3 "… Lihat semua", 4 "Pemilik · HP · Baca", 5 "Pemilik · HP · Ikhtisar", 6 the rules diagram, 7 the opening-frame diagram | `qa-tree-600` at k 1, 0.4 and 0.2; phone viewport |
| Gerak §3.1 | D1 selection, D2 arriving and leaving, D3 expand and collapse "3 anak", D4 view switch, D5 Baca ↔ Ikhtisar, D8 first reveal, D9 ghost approved, D10 press and hover, D11 "Ke Anda" | the workspace on the QA stack, by hand, with and without reduced motion |
| Workspace §5.1 | S0 canvas T-W1-T-W6 (lines, Jalur, fold pill "1 anak", ghost Kirana, rail "I 1940-an" … "IV 2020-an", views, k 0.6 Ikhtisar, fit) | the workspace; its chrome is phase 03's |

## Done when

- Part A: engine v2 is `docs/redesign/reference/engine/tree-layout.ts` byte for byte and `lib/lineage.ts` is the
  reference's with only `hiddenFor` replaced (§12.15, Task 2); `lib/tree-layout.test.mjs` (479),
  `lib/lineage.test.mjs` (27) and `lib/ranks.test.mjs` (3) pass in `npm test`; on the public link folding Ahmad hides
  his six descendants and keeps Nadia and Rina beside him, each pair with its "2 anak" pill (§12.13, §12.14).
- Part B: `lib/tree-words.ts`, `lib/textmetrics.ts`, `lib/card-fit.ts`, `lib/tree-lines.ts` and
  `components/tree-view/camera.ts` exist as given; `card-fit` (16), `card-fit.kit` (3), `tree-words` (3),
  `tree-lines` (14) and `tree-camera` (7) pass; with Part A's, 552 tests of this phase.
- Part C1: `/qa/tree` exists, the scene type-checks, the before-shots are in `docs/redesign/shots/02/before/`, and
  the workspace and share page are unchanged.
- Part C2: the workspace, the share page and the print page draw the new tree; folding is §12.14's and
  §12.15's (automatic folds from `autoFold`, run again when one opens, none under another fold; partners of the people
  fold safety keeps in view never hidden; pending people never folded or counted); `lib/lineage.test.mjs` has 28 tests
  (553 of this phase) and `lib/lineage.ts` differs from the reference in `hiddenFor` and `autoFold` only; `qa-tree-full`, `qa-tree-compact`, `qa-tree-public` and
  `qa-tree-leluhur` pass every check; the after-shots are in `docs/redesign/shots/02/`.
- Part D1: Ikhtisar (labels, the selected person's chips and the pills in screen space), the rail and the legend
  are in; `qa-tree-ikhtisar` passes.
- Part D2: the motion and culling are in; `qa-tree-600` passes with every fold open; CLAUDE.md carries
  CLAUDE-SECTION Part 1; `docs/redesign/shots/02/` holds the final shots under 2 MB.
- Every part: `QA_PHASE=02 npm run qa` ends with `Gate passed.`; no hex, no literal motion value, no `!important`,
  no animation library in the new files; nothing reads the dev database.

## Commits

Run `npm test` and `npm run typecheck` before each commit, and the full gate before the last commit of each part.
End each message with the attribution lines your session requires.

Part A (`redesign/02-tree`):
1. `feat(tree): layout engine v2 with FULL and COMPACT presets`
2. `feat(tree): Garis keturunan with co-parents and no islands; a fold hides every descendant`
3. `feat(tree): ranks from the server and the data gates`
4. `feat(tree): today's renderer on engine v2`

Part B (`redesign/02-tree-draw`):
1. `feat(tree): tree words in Indonesian and English`
2. `feat(tree): card fit with measured text (port of the kit)`
3. `feat(tree): line model with crossings, casings, Jalur, chips and fold pills`
4. `feat(tree): camera math`

Part C1 (`redesign/02-tree-scene`):
1. `test(qa): /qa/tree and the before-shots`
2. `feat(tree): server-safe TreeScene with cards, lines, chips and fold pills`

Part C2 (`redesign/02-tree-view`):
1. `feat(tree): TreeView on the new scene: views, presets, automatic folds that run again when one opens`
2. `feat(tree): camera, gestures, selection and keyboard without React commits`
3. `feat(tree): zoom bar and the interim controls`
4. `refactor(tree): drop the old tree styles and keys`
5. `docs(redesign): phase 02 screenshots (Part C2)`

Part D1 (`redesign/02-tree-overview`):
1. `feat(tree): Ikhtisar bars and screen labels`
2. `feat(tree): generation rail`
3. `feat(tree): legend Keterangan`

Part D2 (`redesign/02-tree-motion`):
1. `feat(tree): relayout motion and the share's first reveal`
2. `perf(tree): culling and the 600-person acceptance`
3. `docs: CLAUDE.md for the new tree (CLAUDE-SECTION Part 1)`
4. `docs(redesign): phase 02 screenshots`

## Hand-off notes

What phases 03-10 may rely on, by CONTRACTS names (with Appendix 2's additions):
- `TreeView` with `TreeViewProps` and `TreeCameraHandle` (`centerOn`, `fitAll`, `zoomBy`, `k`, `toggleFold`,
  `isFolded`); `onSelect` also fires for reference-card and bar taps; `onOpen` on Shift+Enter and mouse
  double-click; `onCamera` at gesture end only; `onLayout` per layout (`extraParents`, the panel's hidden-family
  data). Phase 03 places the view switch, "Keterangan" and the zoom bar by §12.10, adds the line pill (it can
  pass `lineRootId` and read `rootFor`/`lineageSet`), and adds the keys Home (`youId`/claimed person), End (line
  root), C, 1-4, F (`toggleFold` on the focused couple), I, ? and Esc around the canvas. It removes the interim
  `SegmentedControl` from the callers.
- `TreeScene` (server-safe) for the landing hero (06: `preset="compact"`, `tableMeasure`, `pathIds` from
  `jalurIds`, `level="baca"`) and print (07: `paper`, `rail`).
- `ZoomBar`, `Legend`, `lib/tree-words.ts` (`treeWords`, `wordFill`), `lib/gates.ts` (`GATES`; phase 05 adds
  `kinAffinal`), `lib/ranks.ts` (`layoutRanks`), `lib/lineage.ts` (`drawnParents`, `foldPartners`, the fold model
  `foldGraph`, `hiddenFor(collapsed, fg, keep)`, `foldFamilies`, `withStandIns`, `splitStandIns`, `autoFold`,
  `placeFoldPills`, the views' sets `lineageSet` and `descendantSet`, and `defaultRoot` from a founder by birth),
  `lib/tree-lines.ts` (`jalurIds`, `jalurPaths`, `layoutSegments`, `lineChips`, `chipWidth`, `foldPills`,
  `pillStems`),
  `lib/card-fit.ts` (`fitYearsLine`, `cardModel`, `tableMeasure`, `canvasMeasure`). The landing hero and print draw
  folds by passing `TreeScene` the split layout and `folds` (`foldFamilies` and `splitStandIns`' `stems`).
- Phase 05: `variant="share"` reveals once per session per path (`firstRevealThisSession`); mount the tree after
  the cover; pass `youId` and `relationWords` (the card shows the relation word instead of "Masih hidup").
- Phase 08: the gated marks (`raisedDrop`, `twinFork`, the placeholder person's card and legend rows) are typed in
  `lib/tree-lines.ts` and `lib/card-fit.ts` but draw nothing until `GATES` turns them on; add the data
  (`nonbio_kind`, `twin_group`, `is_placeholder`) to `layoutSegments` and the card states then.
- Fold safety (spec-editor §3.4): `TreeView` keeps open the selected and centred people, the selected person's
  drawn parents, partners and children, everyone created in this tab and everyone whose data changed in the last 10
  minutes (`EDIT_KEEP_MS`, found by comparing the props), and opens a manual fold that would hide one of them.
  The same people go to `hiddenFor` as `keep`, so a fold never hides their partners (§12.15). Phase 04's flows need
  nothing extra: a save changes the props. Pending (ghost) people, marked `_pending` by `lib/proposals.ts`, are never
  folded or counted in "N anak"; one goes only when a fold hides every parent it hangs from, and with one parent left
  in view it stays under that parent (§12.15).
- Folds: a pill's `data-fold` is the family key (`FoldFamily.key`), and `toggleFold(personId)` takes a person id.
  Opening an automatic fold keeps automatic folding on; folding by hand turns it off and is stored (phase 03's F).
- Storage: `silsilah_line_{treeId}` (remembered line root), `silsilah_line_{treeId}:folds` (manual folds),
  `sessionStorage.silsilah_camera` (`{ [treeId]: { x, y, k, p } }`).

## Appendix 1: Values this file chose

Where DECISIONS, the specs and CONTRACTS give no value, this file chose these, with the design's logic:
1. Branch names of the split phase: `redesign/02-tree-draw`, `redesign/02-tree-scene`, `redesign/02-tree-view`,
   `redesign/02-tree-overview`, `redesign/02-tree-motion`; Part C1 is small so that Part C2 starts with the scene
   written, and the four gate rows join in Task 12, when they can pass.
2. Keturunan is the reference's `descendantSet` (co-parents included, §12.14). Leluhur's set walks drawn parents only,
   as the pedigree layout draws "the rule P pair only" (ENGINE.md); TreeView does that walk itself (Task 11 item 5).
3. The fold model is the reference's (`lib/lineage.ts`, §12.11-§12.14). This file writes §12.15 into two functions,
   since the reference predates it. `hiddenFor` takes the people fold safety keeps in view (`keep`) and never hides
   their partners (Task 2). `autoFold` keeps no fold under another fold and checks the folds left again as they will be
   drawn; after a tap it folds only people the opened fold hid, so a tap hides nobody in view, and a fold elsewhere
   that gains nothing any more opens too (Task 11). The reference would keep the folds under a fold. This file also
   adds a test of several folds at once, because the automatic folding folds a whole generation in one set and the
   reference sweep folds one person at a time. The folds after a tap are not stored: a reload starts again from the
   first run.
4. One fold pill per folded family; a tap opens `FoldFamily.id` (a folded parent, else a parent whose partner is
   folded), and `toggleFold` also opens the partner's fold, as the reference's `toggleCollapse`.
5. Pill place: the reference's `placeFoldPills` (the family's stem x; top 12 px below the cards, the co-parent join or
   the bracket, 8 px below a chip; a later pill moves down its own stem until it is clear, else it follows its
   family's line into the stand-in's empty slot). This file passes it the measured pill width and `lineChips`' chips
   with 8 px kept clear, as the reference TreeView does.
6. The divorce gap on the side of the partner with fewer marriages (tie: right); brackets get no ticks.
7. "hingga {year}": the earlier known death year of the two partners; none known: no word.
8. Chips follow the kit (TREE-STYLE.md): the adoption chip on its drop 14 px below the bar, or beside it when the
   row gap leaves no room (COMPACT); every chip slides down its own stem when it would touch a card, another chip or
   a line that is not its own, never lower than 30 px above its bar; a chip that finds no place stays put.
9. Pending chips on pending drops only (the kit's rule names drops); a pending marriage line has no chip.
10. The Jalur goes through the parents a child is drawn under (never a secondary parent) and between partners; its
    ancestor line climbs through the parent with the longest line above (ties: lower id); a step through a
    two-parent family colours the parents' whole "=" or co-parent line.
11. English tree words (Task 5) where DECISIONS gives only Indonesian; English applies fit steps 1 and 5 only.
12. `--inv-k` (1/k on the world) for screen-constant hit boxes (fold pills, bars) and path patches; a path patch
    half is min(`half` screen px, its piece's end) through `--patch-half` and `--patch-to`; `--grow-from` for bars
    growing from their stem.
13. Mouse double-click on a card opens the profile (`onOpen`, CONTRACTS); a touch double-tap anywhere zooms in one
    step (DECISIONS §8.6). spec-editor §3.6's "double-click selects and centres" is not used.
14. Zoom steps x 1.25 over `--dur-enter` (§7.4 "zoom buttons 240"). ("Lihat semua" uses §7.1's `--dur-camera`
    and the standard curve.)
15. View switch camera: fit when the new view's fit k ≥ 0.9 (k = min(fit, 1)), else the start person at k 1
    (BOARDS T-W2).
16. Zoom bar buttons are 48 x 48 hit boxes over the bar's border (the kit's 46 px would fail `targets` on phones).
17. The legend's `leluhur` prop changes no row in this phase; members see "Belum diisi" everywhere (§8.9).
18. Overview labels: width from `tableMeasure`, 24 px tall, centred on the bar; at most 40; none overlapping a pill,
    chip or label. In Ikhtisar the selected person's chips and the fold pills are drawn in the same screen-space
    overlay, a pill under the bottom of its parents' bars (the kit), moved down its own stem until it is 4 px clear of
    the pills before it (§12.14), and left out where it would overlap a bar.
19. Culling threshold 200 rendered nodes, margin one viewport (spec-editor §3.2); cards, line groups, chips and pills
    are culled; the tab stop, the selected card and the Jalur's groups are always drawn.
20. The print page's interim tree: `TreeScene` at FULL, scaled to fit `.print-canvas` (never above 1) when that
    scale is at least 0.9; else at 100 % in a scrolling box, so names are never drawn small.
21. No Web Worker for the layout (spec-structures L42): engine v2 lays out 600 people in about 15 ms (ENGINE.md).
22. The card's `aria-label` names the gender after the name ("Ahmad Rahman, laki-laki, lahir 1965"; spec-editor
    §11.2, §11.4); real cards carry `aria-pressed`; only the tab-stop card's fold pills are Tab stops (§11.1).
23. The rail numbers each drawn row by its generation in the whole tree (the most common one among the row's
    cards) and takes the decade from the median birth year of that generation (the kit's rule).
24. The minimum reveal after an add never zooms below `K_BACA` (spec-editor's "name-readable" k: names are never
    drawn small, §8.6).
25. "Recently edited" (fold safety (c)) is found by comparing the props: a person whose own data or relationships
    changed counts for 10 minutes (`EDIT_KEEP_MS`).
26. A ghost counts as approved when it disappears and a real person with the same display name and the same drawn
    parents appears in the same update.
27. `/qa/tree` `folds`: `none` (manual folds empty, so nothing folds) or display names folded by hand, through the
    storage key `silsilah_line_qa`; the 600-person row uses `folds=none`. `pending=1` (member audience) also draws
    the tree's pending proposals as ghosts, so the §12.14 pending rule can be checked in a browser.
28. Automatic folding's anchor (kept open with `keepOpen`): the centred person, else the line root in Garis
    keturunan, the start person in Keturunan and the main root in Semua; the limit is 1.5 x the safe viewport
    width (CLAUDE.md "Wide trees fold"). The same set is `hiddenFor`'s `keep` (§12.15).
29. The first frame (§12.17): the smallest pan of at most 40 px, in any direction, that leaves every card, chip and pill
    in view whole; where none does, §8.6's exact frame, because a frame that still cuts cards gains nothing from being
    off centre. Keturunan, Leluhur and Garis keturunan follow the same rule; a restored camera, "Ke Anda" and the view
    switch do not (they are not first frames).
30. The phone's view switch scrolls sideways (interim, Task 13) until phases 03 and 05 place it.

## Appendix 2: Names this file adds to CONTRACTS.md

All of these are merged into CONTRACTS.md, which wins; the list is kept as a record.
- §1: phase 02 is six parts, one session, one branch and one PR each: Part A `redesign/02-tree`, Part B
  `redesign/02-tree-draw`, Part C1 `redesign/02-tree-scene`, Part C2 `redesign/02-tree-view`, Part D1
  `redesign/02-tree-overview`, Part D2 `redesign/02-tree-motion`.
- §2.3: `--inv-k` (default `1`; written on `.tree-world` by the tree camera per frame; 02), `--patch-half` and
  `--patch-to` (default `1`; inline on each path-patch half: its screen length and its piece's end in world px; 02)
  and `--grow-from` (default `50%`; inline on a growing bar; 02).
- §4 `lib/lineage.ts` (the reference's exports, with §12.15 written into `hiddenFor` and `autoFold`):
  `familyGraph(people, relationships)`, `drawnParents(g, child)`, `foldPartners(g)`, `foldGraph(g)`,
  `hiddenFor(collapsed, fg, keep?)`, `foldFamilies(collapsed, hidden, shown, fg)`, `withStandIns(people,
  relationships, families)`, `splitStandIns(layout, families)` → `{ layout; stems: Map<string, FoldStem> }`,
  `autoFold(people, relationships, fg, open, { keep, maxWidth, layout, folded?, opened? })`,
  `layoutObstacles(layout)`, `placeFoldPills(layout, families, stems, size, extra?)`, `defaultRoot(g)` (a founder by
  birth), `rootFor(g, id)`, `lineageSet(g, root)`, `descendantSet(g, root)`, `foldedFamilies(g, visible)`; types
  `FamilyGraph` (with `pendingEdges`), `FoldGraph` (with `parents` and `pending`), `FoldFamily`, `FoldStem`,
  `PillObstacle`, `FoldPill`.
- §5.3, §9.7: a fold pill's attribute is `data-fold="{familyKey}"` (`FoldFamily.key`: the parents' ids, lower first,
  joined by ":"; one person can head two folded families), not a person id.
- §4 `lib/motion.ts` (phase 00) stays
  loadable by `node --test` (relative `.ts` imports only), because `components/tree-view/camera.ts` imports it in
  `lib/tree-camera.test.mjs`. `lib/tree-words.ts`: `wordFill`, types `FitWords`, `LegendKey`, `ViewKey`, and
  `aria.male`, `aria.female`. `lib/card-fit.ts`: `cardModel(input, words, measure?)` (`CardInput.gender?`), types
  `CardInput`, `CardModel`, `CardState`, constants `YEARS_LETTER_SPACING`, `CARD_PAD_X`, `SUFFIX_RE`.
  `lib/tree-lines.ts`: `layoutSegments`, `segmentPath`, `strokeWidth`, `drawRuns`, `markPath`, `lineChips`,
  `chipWidth`, `chipBox`, `linesUnder`, `foldPills`, `pillStems`, `pillBox`, `familyOf`, types `LineKind`,
  `LineSegment`, `SegmentOptions`, `Crossing`, `DrawItem`, `ChipSpec`, `ChipContext`, `PillSpec`; `jalurIds(relationships,
  fromId, toId, people?)` with nullable ids.
- §5.3: `TreeViewProps.preset?: "full" | "compact"` (forces the preset; default by width) and `openK?: number`
  (the opening frame's k; QA only); `TreeCameraHandle.toggleFold(personId: number): void` and
  `isFolded(personId: number): boolean`; `TreeSceneProps.relationships: Relationship[]`, `worldRef?:
  React.Ref<HTMLDivElement>`, `folds?: { families: FoldFamily[]; stems: Map<string, FoldStem> }`
  (the layout passed is `splitStandIns`' layout), `approvedIds?: number[]` (Task 18's "Disetujui" chips),
  `tabStopId?: number | null`, `cull?: { x: number; y: number; w: number; h: number } | null`;
  `components/tree-view/camera.ts` exports `Cam`, `Box`, `Level`, `K_MIN`, `K_MAX`, `K_BACA`, `K_TO_IKHTISAR`,
  `K_TO_BACA`, `ZOOM_STEP`, `START_Y`, `START_SHIFT`, `MARGIN`, `TRAVEL_JUMP`, `DRAG_PX`, `FLING_MIN`, `FLING_STOP`,
  `clampK`, `zoomAbout`, `centreCam`, `openingCam`, `fitCam`, `minimalPan`, `lerpCam`, `camTransform`, `isFar`, `CameraHost`.
- §8 and §9.5 `/qa/tree`: the parameters `you` (display name: the "Anda" card), `folds` (`none`, or display names
  separated by commas, folded by hand; storage key `silsilah_line_qa`) and `pending` (`1`: with `audience=member`,
  the tree's pending proposals are drawn as ghosts); the row `qa-tree-600` becomes
  `/qa/tree?tree=uji9&audience=member&view=all&folds=none` (every fold open, spec-editor §3.2).
- §9.3: the copy command `QA_PHASE=NN npm run qa -- --copy-shots [--before] --only <rows>`: no check runs; it
  converts the last run's light-theme `phone` and `desktop` shots of those rows (`qa/out/shots/`, or
  `qa/out/before/` with `--before`) to JPEG quality 75, 1x, cropped to the first screen (390 x 844, 1440 x 900), into
  `docs/redesign/shots/NN/{row}.{viewport}.light.jpg` (or `…/before/`), and prints the folder's size with a `WARN`
  above 2 MB (lead ruling 4).
- §9.6: the browser checks `tree-lines`, `tree-names` and `tree-commits` run only on pages that draw a tree
  (`[data-tree-world]`); elsewhere they report nothing. `tree-lines`: strokes in `--bg` on `.line-couple-gap` and
  `.line-casing` are the canvas colour (the "=" gap and the §12.4 casings), not line colours; the check must accept
  them. `text-size`: read a button's 16 px rule on the button element itself (`.fold-hit` and `.bar-hit` inherit 16) and
  accept the 14 px tree text inside it (`.fold-pill`, `.yr`, `.you`, the placeholder slot: DECISIONS §4.6, §8.4). New static test files (no `qa/enforce.mjs` entry is needed: a plain test passes or fails, and `ENFORCE_FROM`
  only grades `report()` calls): `lib/ranks.test.mjs`, `lib/tree-words.test.mjs`, `lib/card-fit.kit.test.mjs`,
  `lib/tree-camera.test.mjs`; the `lineage` row covers §12.11-§12.15 (28 tests from Part C2 on: the reference's 25,
  Task 2's two and Task 11's one; 27 in Parts A-C1) and reads the fixture `lib/test-fixtures/lib.mjs`.
- §9.5: `/qa/tree` renders one visually hidden h1 ("Pohon keluarga {tree}"), so `one-h1` needs no skip on its rows.
- §5.1 row 24: below 760 `ZoomBar` draws `toMe` as an icon-only 48 x 48 button (DECISIONS §12.17); row 26: the redacted
  legend also omits `pending`.
- §9.7: `[data-testid="qa-tree"]` (with `data-layout-nodes`), `[data-family]` on each line group, `.bar-hit`
  (Ikhtisar bars carry `data-node`), `.tree-overlay` (Ikhtisar's screen-space labels, chips and pills).
- §10: `docs/redesign/CLAUDE-SECTION.md` Part 1 exists before Part D2 starts and also rewrites CLAUDE.md's "Project
  structure" line `tree-view/ # wraps family-chart`; `docs/redesign/README.md` gives one prompt per part (A, B, C1,
  C2, D1, D2).
