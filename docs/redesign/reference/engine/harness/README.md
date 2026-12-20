# Tree layout harness (read-only audit tool)

Runs the real `frontend/lib/tree-layout.ts` and `frontend/lib/lineage.ts` (copied
into `src/`; since fix round 4 the engine is `../tree-layout.ts`, and `src/lineage.ts`
is the app's file with `consumer-changes.patch` applied: Garis keturunan includes
co-parents, DECISIONS §12.11, and walks ancestors through drawn parents only, §12.13;
the default line starts from a founder by birth, §12.14) under Node 25 (native TypeScript
stripping), with TreeView's folding pipeline. The fold model itself is the app's
(`lineage.ts`: `foldGraph`, `hiddenFor`, `foldFamilies`, `withStandIns`, `splitStandIns`,
`autoFold`, `placeFoldPills`; DECISIONS §12.12-§12.14: a fold belongs to a family and hides
every descendant, a stand-in child keeps the parents in place and joined, the automatic
folding goes in the engine's family order and makes no fold that gains nothing, pills never
collide); `lib.mjs` re-exports it and mirrors only TreeView's keep set, its pill size
(`pillSize`) and its "ke-n" chips as pill obstacles (`chipObstacles`).

    node run.mjs            # all scenarios -> out/*.html, out/report.json, out/summary.txt
    node run.mjs 04         # only scenarios whose id starts with 04
    IDORDER=1 node run.mjs  # feed people in id order instead of the API's name order
    node big.mjs            # ~600-person tree: timing, issue counts, stability on add
    node newchild.mjs       # does auto-fold hide a child right after it is added?
    node converge.mjs       # 10-pass generation alignment fails to converge

Files
- `lib.mjs`: family DSL (`Fam`), `analyze()` (automatic checks), `treeViewPipeline()`
  (lineage mode + auto-fold, as TreeView does with chrome on; `mode: "descendants"` with
  `active` = Keturunan through `descendantSet`; `folds`: the viewer's own folds, which switch
  the automatic folding off; `ranks`; returns the drawn layout `L`, the layout with
  stand-ins `raw`, the open layout `open`, the folded `families`, their `stems` and one pill
  per folded family placed by `placeFoldPills`), `renderHTML()` (mirrors TreeView's
  SVG/card drawing: couple lines, stem + bar + rounded outer drops, dashed adopted drops,
  placeholders, fold pills with their lines (a pill in the stand-in's slot along its
  family's line), family badges).
- `scenarios.mjs`: the audit's family structures as data.
- `out/*.png`: screenshots made with the Playwright headless Chromium in
  `~/Library/Caches/ms-playwright/chromium_headless_shell-1259/...`:
  `chrome-headless-shell --headless --hide-scrollbars --screenshot=out.png --window-size=1900,760 file:///.../x.html`

Checks in `analyze()`: node-overlap, tight-gap, spouses-different-rows,
couple-line-behind-cards, more-than-two-parents, parents-not-joined,
parents-different-rows, stem-from-nonparent, generation-skip, child-not-below,
stem-through-card, drop-through-card, bar-over-unrelated,
children-far-from-parents (> 1.5 card widths), siblings-split, stem-crosses-bar,
drop-crosses-bar, bars-merge, bars-stacked, birth-order.

To re-test after a layout change: copy the new `tree-layout.ts` into `src/` and rerun;
every scenario should report `{}` except the documented inherent trade-offs.
