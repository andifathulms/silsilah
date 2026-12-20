# Tree layout engine v2 (fix round 4): what to ship and how it works

Everything here was run on this machine (Node 25.8.1 and Node 22.22.2, Apple silicon) on 14 Dec 2026. In this file:

- **ENGINE** means `docs/redesign/reference/engine/`.
- **REPO** means the project repository (read-only; never written, patches only checked with `git apply --check`).
- **DECISIONS** means `docs/redesign/DECISIONS.md` (binding; §8.1, §8.3, §8.7, §11.3, §11.4, §11.7, §11.13 govern the tree).
- **spec** means `docs/redesign/specs/spec-structures.md` (binds only where DECISIONS is silent).

Fix round 4 implements the lead's round-3 rulings on the engine (DECISIONS §12.1 and §12.6): reference cards get the
normal card size in every preset, and an ended marriage with no wedding date that has children is ordered by the
eldest child's birth or the end date, whichever is earlier. n01 and "A8 with two such spouses on one side" stay as
documented known limits (no special case). Fix round 4 also carries DECISIONS §12.11 into `lib/lineage.ts`: Garis
keturunan includes co-parents (the other parent of each child in the line), so a Pembaca or public view keeps an in-law
whose marriage R2 leaves out (Nadia) and an unmarried co-parent stands beside their partner. "Fix round 4" at the end
lists what changed and the evidence; "Fix round
3" and "Fix round 2" keep the earlier tables. Since DECISIONS §12.13 (fold-islands, 14 Dec) a fold belongs to a family
(its children and everything below them fold, its parents stay where they are, joined through a stand-in child the
renderer gives the engine; the fold model lives in `lib/lineage.ts`, so TreeView, the canvas kit and the harness run
one code), and Garis keturunan walks ancestors only through drawn parents (no line draws an island): "Folding" below,
the §12.13 row of the fix round 4 table, `fix4/fold/`. The final check of §12.13 (verify-r4) keeps a family the folded
person does not head open (a partner's own child, a step-child): the "§12.13 check" row, `fix4/fold-r4/`. DECISIONS
§12.14 (engine-r5, 14 Dec) rules on that check: folding hides every descendant (an in-law with another visible partner
stays, and the fold above holds the children of the hidden line), Keturunan includes co-parents, pending children are
never folded or counted, the automatic folding is deterministic and earns its place, fold pills never collide, and the
default line starts from a founder by birth: "Folding" below, the "§12.14" row, `fix4/fold-r5/`. The check of §12.14
(verify-r5, 15 Dec) also takes a spouse who married into several families off the default root, corrects the known
limit on folds that cut a family loose, and leaves four questions to the lead: the "§12.14 check" row,
`fix4/fold-r5-verify/`. Fix round 3 was the first review of fix round 2 (K1-K5 of REVIEW-2)
plus the lead's rulings A8, A9, A10 (DECISIONS §11.4), server ranks (§11.13), the visible marriage order and the
exact co-parent bracket (§11.3 #1).

| File | What it is |
|---|---|
| ENGINE/`tree-layout.ts` | The engine (2,561 lines). Drop-in replacement for `frontend/lib/tree-layout.ts`: same exports and signatures, plus optional fields, three geometry presets, ranks and two helpers. |
| ENGINE/`tree-layout.full.patch` | The same file as a diff against REPO (3,389 lines). `git apply --check` passes. |
| ENGINE/`consumer-changes.patch` | Consumer changes: the renderer (`TreeView.tsx`, `globals.css`, `i18n.tsx`) and `lib/lineage.ts` (§12.11 co-parents, §12.12 `foldPartners`, §12.13 the fold model and the drawn-parent ancestor walk, §12.14 every descendant folds, pending children, `autoFold`, `placeFoldPills`, `descendantSet` and the founder-by-birth root) (1,432 lines). `git apply --check` passes. |
| ENGINE/`lineage.test.mjs` | `node:test` suite for `lib/lineage.ts` (§12.11-§12.14): 25 tests, about 45 s on Node 25 (52 s on Node 22) (unmarried co-parents, the redacted Rahman in-law, Rahman under member / Pembaca / public, partners' own parents and siblings out, secondary parents out, `drawnParents` = the engine's rule P on every child of every fixture, no card without a line in any fixture's line, wide600 in-laws' families out, `foldPartners`; §12.13: folding Nadia on the public link, folding Ahmad, folding a founder (and 18's in-law whose parents are outside the line), 07 and coparents, a fold hides only the folded person's families (08's Tika, 12's step-child, r11), the harness pipeline agrees, no islands over every openable line of 314 fixtures; §12.14: folding Haji Ismail in 04 (Kamal and Kartini fold, Khadijah stays beside Salim, his pill holds them), Keturunan with co-parents (the public Nadia, 07's Maya), a pending child never folded or counted, the automatic folding the same under five input orders (622 views) and earning its place (Rahman at 390 px folds nothing; 637 visible folds, each narrows the tree), pills that never collide (04 COMPACT, n09, r11, gen2-7111), the founder-by-birth root (exactly 03, r14, a8, n07 and gen2-7064 change; a spouse who married into three families is never the root), the fold sweep over 11,604 single folds with the kit's pill checks, and those checks again under FULL and COMPACT). The 200 random trees come from `gen2` (the second reviewer's generator, moved from `harness/review-2.mjs` to `harness/fam.mjs`, unchanged; `review-2.mjs` re-exports it). |
| ENGINE/`tree-layout.test.mjs` | `node:test` suite: 479 tests. Each of the 112 fixtures runs under LEGACY, FULL and COMPACT (wide600 under legacy only, and in the 600-person test); Leluhur fixtures under all three; engine-level tests. |
| ENGINE/`harness/` | The audit harness: `scenarios.mjs` (112 fixtures, incl. `rahman`, `rahmanRedacted()`), `structures2.mjs` (the second reviewer's 22 structures), `lib.mjs` (`analyze()` with `reading()`, `renderHTML()`, `treeViewPipeline()`: TreeView's pipeline on the app's own `lib/lineage.ts`, which it re-exports: `autoFold`, `placeFoldPills` with TreeView's pill size and chips (`pillSize`, `chipObstacles`), mode `"descendants"` = Keturunan through `descendantSet`), `run.mjs` (`GEOM=full\|compact`), `review-2.mjs` (random-200, stability, sweep; now also `GEOM=`), `bench.mjs`, `big.mjs`, `newchild.mjs`, `converge.mjs`, `shoot.mjs` (`OUTDIR=`). |
| ENGINE/`harness/out/` | Every fixture under LEGACY (`*-all`, `*-lineage`, `*-pedigree` .html), `report.json`, `summary.txt` (§12.14: the Garis keturunan renders of 03, 18, a8, n07, r04, r14 and wide600 updated). |
| ENGINE/`fix4/` | Round-4 evidence: `test-node25.txt`, `test-node22.txt`, `test-new-tests-on-fix3-engine.txt` (this suite against the fix-3 engine: 100 of 479 fail, so the new checks bite), `tsc.txt` / `tsc-unpatched.txt` (empty: exit 0), `run-{legacy,full,compact}.txt` (harness, 112 fixtures), `rv4-{legacy,full,compact}/` (random-200, sweep; stability in `rv4-legacy`), `rv4-before/` (the same random and sweep on the fix-3 engine, run first), `bench.txt`. |
| ENGINE/`fix4/fold/` | §12.13 evidence (fold-islands): `test-lineage-node25.txt`, `test-lineage-node22.txt` (16/16), `test-lineage-on-r3-lineage.txt` (the suite against `lineage.before.ts`, recheck-r3's file: 7 of 16 fail), `test-lineage-on-spouse-only.txt` (14 of 16 fail), `test-engine-node25.txt` / `-node22.txt` (479/479), `tsc-fe.txt` and `tsc-export-both-patches.txt` (empty: exit 0), `run-{legacy,full,compact}.txt` (harness), `stability.log` (anchor camera, identical), `lineage.before.ts`. |
| ENGINE/`fix4/fold-r4/` | The final check of §12.13 (verify-r4): `test-lineage-node25.txt`, `test-lineage-node22.txt` (17/17), `test-lineage-on-fold-islands-lineage.txt` (the suite against `lineage.before.ts`, fold-islands' file, which also folded a partner's own family: 2 of 17 fail), `test-lineage-on-r3-lineage.txt` (8 of 17), `test-lineage-on-spouse-only.txt` (15 of 17), `test-engine-node25.txt` / `-node22.txt` (479/479), `tsc-fe.txt` and `tsc-export-both-patches.txt` (empty: exit 0). The harness under the three presets and the stability run match `fix4/fold/` (no fixture changes). |
| ENGINE/`fix4/fold-r5/` | §12.14 evidence (engine-r5): `test-lineage-node25.txt`, `test-lineage-node22.txt` (25/25), the suite against older files: `test-lineage-on-verify-r4-lineage.txt` (`lineage.before.ts`, verify-r4's file: 11 of 25 fail, the nine §12.14 tests, the Nadia pill's place and the harness agreement, whose pipeline runs the new file), `test-lineage-on-fold-islands-lineage.txt` (12), `test-lineage-on-r3-lineage.txt` (16), `test-lineage-on-spouse-only.txt` (23); `test-engine-node25.txt` / `-node22.txt` (479/479), `tsc-fe.txt` and `tsc-export-both-patches.txt` (empty: exit 0), `run-{legacy,full,compact}.txt` (harness), `stability.log` (identical but for timings). |
| ENGINE/`fix4/fold-r5-verify/` | The check of §12.14 (verify-r5): `test-lineage-node25.txt`, `test-lineage-node22.txt` (25/25 with the new root case), `test-lineage-on-engine-r5-lineage.txt` (the suite against `lineage.before.ts`, engine-r5's file: 1 of 25 fails, the root test), `tsc-fe.txt` and `tsc-export-both-patches.txt` (exit 0), `lineage.before.ts`. The harness under the three presets and the stability run match `fix4/fold-r5/` (no fixture changes). |
| ENGINE/`fix4/lineage/` | §12.11 evidence: `test-node25.txt`, `test-node22.txt`, `test-on-spouse-only-lineage.txt` (the suite against the spouse-only `lineage.before.ts`: 6 of 8 fail), `run-{legacy,full,compact}.txt` (harness with the new line), `stability.log`, `tsc-*.txt` (empty: exit 0; with the whole patch, with only the new `lineage.ts`, and with the repo's consumer files). |
| ENGINE/`fix3/` | Round-3 evidence: `out-full/`, `out-compact/` (harness under the DECISIONS presets, with PNGs of the structures looked at), `run-*.txt`, `rv3-{legacy,full,compact}/` (random-200, sweep; stability in `rv3-legacy`), `rv2-before/` (fix-2 engine re-run before any change), `redacted.mjs` (renders the redacted Rahman payload), `test-node22.txt`, `test-node25.txt`, `tsc*.txt`, and the fix-2 files (`tree-layout.fix2.ts`, `tree-layout.test.fix2.mjs`, `lib.fix2.mjs`, `scenarios.fix2.mjs`, `*.fix2.patch`). |
| ENGINE/`fix2/` | Round-2 evidence (unchanged). |
| ENGINE/`fe/` | Copy of `frontend/` with the engine and the consumer patch applied (`lib/lineage.ts` = `harness/src/lineage.ts`), for `tsc`. |

## Commands

    cd ENGINE && node --test tree-layout.test.mjs                                   # 479/479 on Node 25.8
    /opt/homebrew/opt/node@22/bin/node --experimental-strip-types --test tree-layout.test.mjs   # 479/479 on Node 22
    cd ENGINE && node --test lineage.test.mjs                                       # 25/25, ~45 s (Node 22: --experimental-strip-types)
    LINEAGE_PATH=./fix4/fold-r5-verify/lineage.before.ts node --test lineage.test.mjs   # engine-r5's file: 1 of 25 fails (the root test)
    LINEAGE_PATH=./fix4/fold-r5/lineage.before.ts node --test lineage.test.mjs     # verify-r4's file: 11 of 25 fail
    LINEAGE_PATH=./fix4/fold-r4/lineage.before.ts node --test lineage.test.mjs     # fold-islands' file: 12 of 25 fail
    LINEAGE_PATH=./fix4/fold/lineage.before.ts node --test lineage.test.mjs        # recheck-r3's file: 16 of 25 fail
    LINEAGE_PATH=./fix4/lineage/lineage.before.ts node --test lineage.test.mjs     # the spouse-only rule: 23 of 25 fail
    cd ENGINE/harness && node run.mjs                      # 112 fixtures, LEGACY -> out/
    GEOM=full OUT=$PWD/../fix3/out-full node run.mjs       # the same under GEOMETRY_FULL (or GEOM=compact)
    OUTDIR=$PWD/../fix3/out-full/ node shoot.mjs '^rahman-all\.html'   # PNGs via the headless shell
    GEOM=full RV_OUT=$PWD/../fix4/rv4-full/ node review-2.mjs random    # 200 gen2 trees (GEOM optional)
    GEOM=full RV_OUT=$PWD/../fix4/rv4-full/ node review-2.mjs sweep     # Leluhur every person, Keturunan every parent
    ANCHOR=1 RV_OUT=$PWD/../fix4/rv4-legacy/ node review-2.mjs stability
    node bench.mjs; node ../fix3/redacted.mjs
    cd ENGINE/fe && npx tsc --noEmit -p .                  # passes with the engine alone and with engine + patch

CI on Node 22: the test imports `./tree-layout.ts` directly. `--experimental-strip-types` works from Node 22.6 and is the
default from 23.6; the engine uses only erasable TypeScript. To ship the tests: copy `tree-layout.test.mjs`,
`harness/fam.mjs`, `harness/scenarios.mjs` and `harness/structures2.mjs` next to each other, fix the import paths and
add the command to `.github/workflows/ci.yml`.

## API

**Unchanged:** `computeTreeLayout(people, relationships, options?)` and
`computePedigreeLayout(people, relationships, focusId, options?)` keep their signatures, as do `NODE_W`, `NODE_H`,
`LANE_GAP` (today's 184 x 64 values) and the types `LayoutNode`, `CoupleLink`, `ChildLink`, `Family`, `TreeLayout`,
`Placeholder`. Every existing field means what it meant, and `tsc` passes with the unchanged `TreeView.tsx`.

**Options:**

```ts
computeTreeLayout(people, rels, {
  geometry?: GEOMETRY_FULL | GEOMETRY_COMPACT | Partial<Geometry>,   // default GEOMETRY_LEGACY (today's cards)
  ranks?: {                                                           // DECISIONS §11.13, used before any date
    marriageRank?: { [spouseRelId]: n | { [personId]: n } },          // or a Map
    siblingRank?:  { [personId]: n },                                 // 1-based, per primary parent set; or a Map
    coparents?:    { person_a, person_b, marriage_rank: n | { [personId]: n } }[],  // marriages omitted by R2
  },
  primaryParents?: { [childId]: [parentId, parentId?] },              // overrides rule P
});
computePedigreeLayout(people, rels, focusId, { geometry, primaryParents });
```

- **Presets** (DECISIONS §8.1, §11.7): `GEOMETRY_FULL` = {nodeW 184, nodeH 76, coupleGap 40, blockGap 34,
  familyGap 64, rowGap 80, laneGap 14, barClearance 24, pad 48, unionLaneStep 8}; `GEOMETRY_COMPACT` = {148, 76,
  32, 20, 40, 72, 14, 24, 48, 8}; `GEOMETRY_LEGACY` = today's {184, 64, 14, 34, 64, 72, 14, 24, 48, 8}. LEGACY is
  the default so today's TreeView is unchanged; the consumer passes FULL or COMPACT explicitly (TreeView picks it
  from `lib/breakpoints.ts` with the card redesign; the canvas boards pass it directly). Every distance comes from
  the preset; the only fixed numbers are DECISIONS' rule numbers (bracket lane 12 + 8, bars 36 below the last
  bracket, the 30 % spur, the 12 px co-parent stub) and spec L13's ±40. A reference card is nodeW x nodeH like any
  card (§12.1; there is no reference-card constant any more).
  `TreeLayout.geometry` echoes the preset used.
- **Ranks:** a marriage rank is the server's `marriage_rank` of a spouse edge: `{personId: n}` (exact for both
  partners) or one number (the same for both; fine for a hub whose spouses have one marriage each). A couple married
  twice may be ranked through any of its rows. `coparents` entries order a marriage that redaction turned into
  co-parents (R2) in its place. `siblingRank` decides the order of a sibling group when every child in it has one
  (twin sets stay one unit), else it is compared before dates pair by pair. Without ranks the engine orders by
  dates as before.

**Additive fields** (all optional; an old renderer ignores them):

| Field | Meaning | Patched renderer |
|---|---|---|
| `LayoutNode.row`, `TreeLayout.rowY[]` | Generation row index; top y of each row. | (generation rail) |
| `LayoutNode.twin` | The same number on every member of a twin set. | (fork, after K14/K15) |
| `CoupleLink.route {x1,x2,y,top}` | Not side by side: a **bracket under the row**, `M x1 top V y H x2 V top`; `top` = the cards' bottom edge, `y > top`; `x1` = the hub's spur (30 % of a card width from its centre toward the spouse), `x2` = the bottom centre of the spouse with fewer marriages, where the union's stem continues down. | "=" (5 px line + 2 px canvas casing). |
| `CoupleLink.marriageNo {personId: n}` | **Visible order**: for each partner with 2+ marriages *in the input*, the number of this marriage among them, in rule M order (ranks, first wedding, A9, eldest child, relationship id). A marriage absent from the input, or turned into co-parents by redaction, is never counted, so a chip never leaks a hidden marriage. Co-parent unions are never counted. | Chip "ke-n" on the stem. |
| `CoupleLink.rujuk` | **A10**: present when the pair married each other more than once: the latest wedding's date (`null` when undated). The marriage is one union numbered from its first wedding. | Chip "ke-1 · rujuk 2010" ("rujuk" without a year when null). |
| `CoupleLink.ended` | `"divorce"` or `"death"`, from the latest row of the pair (an open row is later than an ended one). | Divorce ticks for members only. |
| `TreeLayout.unions[]` | Co-parents without a marriage. `route` is DECISIONS §11.3 #1 exactly: `x1`, `x2` = each parent's bottom centre, `top` = the card bottom, `y = top + 12`; the family's `stemX` is the join's middle and `stemY = y`. Not side by side: a bracket as for marriages. | Solid single line. |
| `Family.union` | `"married"`, `"unmarried"` or `"single"` (Leluhur: one known parent beside a placeholder is now `"single"`; it was `"married"`). | — |
| `Family.crossChildren` | Children standing with their spouse's family; the bar reaches over to them. | — |
| `Family.refs[] {id,x,y,w,h}`, `TreeLayout.refs[] {key,id,childId,x,y,w,h,ids?}` | Reference cards "sudah tampil": **the normal card size, nodeW x nodeH** (184 x 76 FULL, 148 x 76 COMPACT, 184 x 64 LEGACY; DECISIONS §12.1), top-left at (x, y) = the top of the row, so rows, drops and hit boxes are those of any card. `Family.refs[].x` is the drop (the card's top centre). `id` is the person drawn in full elsewhere (the node to centre on tap). Leluhur: a couple met again is **one** card with `ids: [father, mother]` ("{a} & {b}" over "sudah tampil"), centred over the child, the stem from its bottom (`stemY = y + nodeH`), no couple line. | Card of q.w x q.h, two lines, no glyph, fill `--bg`; tap centres `q.id`. |
| `TreeLayout.refCouples[] {a,b,x1,x2,y,married}` | Leluhur only: a card and a reference card as a pair (e.g. the child of half-siblings): a solid line at card mid-height (`y = ref.y + nodeH / 2`, the same height as the partner card's middle), "=" when married; the stem leaves its middle. (It was a dashed ghost line, which DECISIONS reserves for empty slots.) | "=" or single line. |
| `Family.secondary`, `TreeLayout.secondaryFamilies[]` | Secondary parents' families (§11.3 #2): computed, never drawn, never in `families`. | Not drawn. |
| `TreeLayout.extraParents[] {child,parents,adopted,kind}` | Parents other than the drawn pair, per kind (`birth`, `adoptive`, `other`), for the panel. | Not drawn (panel data). |
| `keepOpen(rels, ids)` | ids, their spouses, all their ancestors, and those people's spouses. | Auto-fold `keep`. |
| `layoutShift(prev, next, anchor?)` | With `anchor`: that person's own shift (they stay put on screen, L41); without: the shift most cards share. | Pans by the active person's shift. |

**Consumer patch** (`consumer-changes.patch`), on top of round 2's (privateMarks, keepOpen, "=" couples and brackets,
co-parent paths, `layoutShift` with the anchor, no extraParents chips, no stubs):

- reference cards (DECISIONS §12.1): sized `q.w x q.h` (the layout's card size), an outline on `--bg` (1.5 px
  `--border-control`, the repo's `--muted` until tokens.css lands; radius 10), no gender glyph, no state slot; line 1
  the stored name or "{a} & {b}" (16/700 `--ink-soft`, 2-line clamp), line 2 `ArrowUpRight` 16 + "sudah tampil" /
  "already shown" (14/500 `--muted`); border + padding 9 / 12 as the kit's card, so two name lines and line 2 fill a
  76 px card exactly; on a shorter card (today's 64 px LEGACY) the name keeps to one line (ellipsis, full name in
  `title`), so no line is cut through the middle (verify-r3); `aria-label` "{nama}, sudah tampil di tempat lain. Ketuk untuk menuju." (i18n
  `tree.sameAsAria`, id + en; `tree.sameAsTitle` is gone), `title` the name(s); a tap or Enter does what a tap on
  the real card does (DECISIONS §12.12): `handleRefClick(q.id)` calls the normal `select(id, { center: false,
  focus: true })` (selection, panel, path and keyboard focus move to that person), then `centerOn(id, true)` in the
  same handler, so React batches one camera move (400 ms; at once under reduced motion); in Leluhur and Keturunan a
  new selection re-frames the view (`fitAll`), which is then the one move. The reference card never shows the
  selected state (no selected class, no `aria-pressed`);
- `refCouples` drawn solid ("=" with casing when married);
- the order badge is a text chip: "ke-n", "ke-1 · rujuk 2010" (`tree.marriageNo`, `tree.rujuk`, `tree.rujukYear`, id + en);
- `.link-mno` styles for the chip (a rect, 11/600);
- `lib/lineage.ts`: Garis keturunan includes co-parents (DECISIONS §12.11) and walks ancestors through drawn parents
  only (§12.13), Keturunan takes partners the same way (`descendantSet`, §12.14), the default line starts from a
  founder by birth (`defaultRoot`, §12.14); the fold model (`foldPartners`, `foldGraph`, `hiddenFor`, `foldFamilies`,
  `withStandIns`, `splitStandIns`, §12.12-§12.14), the automatic folding (`autoFold`) and the pills' places
  (`layoutObstacles`, `placeFoldPills`, §12.14; "Folding" below);
- `TreeView.tsx` folds with it: the fold graph of the people in view, a stand-in child per folded family in the
  layout's input (also when the automatic folding measures widths), the layout drawn without the stand-ins, one
  "N anak" pill per folded family where `placeFoldPills` puts it (its line drawn along `path`; TreeView's pill size
  and its "ke-n" chips as obstacles), a folded card's "+N" counts the people under the families it heads; Keturunan's
  focus set is `descendantSet`; `autoFolded` calls `autoFold` with the open layout (`openLayout`).

Without the patch, brackets draw as today's straight line, co-parents get no line, and reference cards are
invisible. Ship both together.

**`lib/lineage.ts` exports** (after §12.14; "new" since verify-r4):

```ts
interface FamilyGraph { parents, children, spouses: Map<number, number[]>; byId: Map<number, Person>; nonBio: Set<string>;
  marriages: Map<string, { start: string | null; id: number }>; pendingEdges: Set<string> /* new: "parent>child" of `_pending` edges */ }
familyGraph(people: Person[], relationships: Relationship[]): FamilyGraph
drawnParents(g: FamilyGraph, child: number): number[]                         // rule P
foldPartners(g: FamilyGraph): Map<number, number[]>                           // spouses + drawn co-parents
interface FoldGraph { byId: Map<number, Person>; ids: number[]; drawn, parents /* new */, children, partners: Map<number, number[]>;
  pending: Set<number> /* new */ }
foldGraph(g: FamilyGraph): FoldGraph
hiddenFor(collapsed: Set<number>, fg: FoldGraph): Set<number>                 // every descendant (§12.14)
interface FoldFamily { key: string; id: number; parents: number[]; kids: number[]; folded: number; standIn: number; born: string | null }
foldFamilies(collapsed: Set<number>, hidden: Set<number>, shown: Set<number>, fg: FoldGraph): FoldFamily[]
withStandIns(people: Person[], relationships: Relationship[], families: FoldFamily[]): [Person[], Relationship[]]
interface FoldStem { x: number; y: number; barY: number; order: number; slot: { x: number; y: number; w: number; h: number } | null }  // new
splitStandIns(L: TreeLayout, families: FoldFamily[]): { layout: TreeLayout; stems: Map<string, FoldStem> }  // stems were { x, y }
autoFold(people: Person[], relationships: Relationship[], fg: FoldGraph, open: TreeLayout,
  opts: { keep: Iterable<number>; maxWidth: number; layout: (people: Person[], relationships: Relationship[]) => TreeLayout }): Set<number>  // new
interface PillObstacle { x1: number; y1: number; x2: number; y2: number; own?: string; card?: boolean; pad?: number }  // new
interface FoldPill { key: string; id: number; parents: number[]; x: number; y: number; stemY: number; path: [number, number][];
  w: number; h: number; children: number; descendants: number; blocked?: boolean }  // new
layoutObstacles(L: TreeLayout): PillObstacle[]                                // new
placeFoldPills(L: TreeLayout, families: FoldFamily[], stems: Map<string, FoldStem>,
  size: (f: FoldFamily) => { w: number; h: number }, extra?: PillObstacle[]): FoldPill[]  // new; x = centre, y = top
defaultRoot(g: FamilyGraph): number | null                                   // a founder by birth (§12.14)
rootFor(g: FamilyGraph, id: number): number | null
lineageSet(g: FamilyGraph, root: number): Set<number>
descendantSet(g: FamilyGraph, root: number | number[]): Set<number>          // new: Keturunan (§12.14)
foldedFamilies(g: FamilyGraph, visible: Set<number>): { counts: Map<number, number>; unconnected: number }
```

**Garis keturunan (`lib/lineage.ts`, in the consumer patch; `harness/src/lineage.ts` is the same file).** The line
headed by `root` is the root and their partners, their ancestors, every descendant, and the partners of all of those.
A person's partners are their spouses **and the other parent of each child in the line drawn under them** (§12.11): an
unmarried co-parent, or an in-law whose ended marriage a Pembaca or public payload omits (§11.13 R2: Nadia) now stands
beside their partner, and the children hang from both, as in Semua. "Drawn under" is the engine's rule P, mirrored as
the exported `drawnParents(graph, child)` (adoptive parents plus a birth parent married to one of them, else the birth
parents; more than two: the married pair with the most shared children, then the earlier wedding, then the lower edge
id; else the first man and woman); `lineage.test.mjs` checks it against the engine's families on every child of every
fixture. So a birth parent beside adoptive ones (21-two-fathers' "Ayah kandung") and the adoptive parents of a line
child given to another family stay out, as before: neither is a line to that child. Partners' own parents, siblings and
other partners stay out (they fold behind the partner's family badge, `foldedFamilies`, which already walks parents,
children and spouses and needed no change). `FamilyGraph` gains `nonBio` and `marriages` (filled by `familyGraph()`).
`defaultRoot` / `rootFor` still score a founder with their spouses only: counting co-parents let Bella in r05 (two
partners) outrank the founders. The root's co-parents join the root couple like spouses (their ancestors show above
them); no fixture or random tree has such a root, so this changes nothing measured. **The default line starts from a
founder by birth (§12.14):** when the founder heading the most descendants married someone born into the tree, the
founder of that spouse's line is taken instead if more of the tree descends from them by birth (adoptive and raised
edges left out). 03: Darmo, not Nadia, who married his son Ahmad and then Surya. Over 338 fixtures (the harness
fixtures, the redacted Rahman, big-600, wide600, 200 random trees and the kit's 23) exactly 03, r14 (M2 to Darmo), a8
(Khadijah to Darmo), n07 (Yanti to Darmo) and gen2-7064 (Q4g1 to Q2g0) change; 2 of 300 more random trees do too.
A spouse who married in and whose every partner (spouses and co-parents) was born into the tree heads no line of
their own, so a founder of a spouse's line is taken whatever the sizes (verify-r5: a woman married to men of two
families and co-parent with a man of a third had as many descendants by birth as each husband's founder, 5 and 5, and
stayed the root); several such founders are taken by descendants by birth, then the earliest born, then the lowest id, never
by the order the relationships arrive in. Over 1,641 fixtures (the harness fixtures, the redacted Rahman, the kit's 23,
1,500 random trees and verify-r5's own five) that rule changes only that case.

**No islands (§12.13).** The line's ancestor walk follows only the parents each person is drawn under
(`drawnParents`, rule P), never an adopted person's birth parents: walking every parent put the birth-parent ancestry
of an adopted member of the root couple into the line with no line to anyone. Over every line a viewer can open (the
default line and `rootFor` of every person: search and family badges) in 314 fixtures (the 112 harness fixtures, the
redacted Rahman, big-600, 200 random trees), 7,455 lines: 0 islands (105 before); 162 lines change, all by leaving
people out (547 in all), none gains anyone; no default line changes. `rootFor` still walks every parent (it picks
which line a person opens, not who is drawn in it). The same after §12.14 (the five new default roots were already
openable lines), and Keturunan of every parent of those fixtures (3,066 views, `descendantSet`) draws no island either.

**Folding (`lib/lineage.ts`, TreeView; DECISIONS §12.12-§12.14).** A fold belongs to a family and hides every
descendant. `foldGraph(g)` is built on the people in view (the line, the focus set or the whole tree), so an in-law
whose own parents are outside the line has none there; it also marks pending children (`FoldGraph.pending`: a person a
proposal would add, `_pending`, or one whose every parent edge in the view is still a proposal,
`FamilyGraph.pendingEdges`). `hiddenFor(collapsed, fg)`: a person is hidden when one of the parents they are drawn
under (rule P; a secondary parent is no line) is folded or hidden, whoever the other parent is; a pending child only
when none of its drawn parents is left in view (§8.7: never hidden by a fold), so one whose other parent is hidden
hangs from its visible parent alone (verify-r5: Rahman with a proposed child of Ahmad and Nadia, and Nadia married
again; folding the founders in Semua leaves the proposed child under Nadia only; a question for the lead); an in-law (no parents in the view)
only when every partner (`foldPartners`: spouses and drawn co-parents) is hidden. So an in-law with another visible
partner stays beside that partner, and the children they had with the hidden line are hidden: in Semua, folding Haji
Ismail (04) hides Haji Umar's children Kamal and Kartini while their mother Khadijah stays beside Salim (verify-r4's
walk kept them under her: 2,004 single folds in Semua and 200 in the line kept a descendant in view). A family the
folded person does not head stays open: folding Bowo (08) keeps Tika, Sari's child drawn under her alone, and folding
Ahmad (12) keeps Rina's daughter Gita; neither is a descendant. Nobody is hidden for having no visible child.
`foldFamilies` groups the hidden children whose drawn parents are all still in view by those parents: one folded
family each, with the person a pill's tap opens (a folded parent, else a parent whose partner is folded; TreeView's
`toggleCollapse` also opens a partner's fold). A hidden child with a hidden parent is below another fold, which holds
it: Haji Ismail's pill counts Kamal and Kartini among its 9 and opens them. Pending children are never in a family's
`kids` or `folded`. `withStandIns` gives the engine one stand-in child under each folded family (the id of its first
folded child, absent from the layout, and the eldest child's birth date, so rule M orders the family's union exactly
as before; edges with ids below every real and pending id), so the parents keep their places and a pair of co-parents
stays joined; `splitStandIns` removes the stand-ins and the families made only of them from the drawn layout (a
family that also has a visible pending child keeps it, its bar cut to it) and returns each folded family's stem
(`FoldStem`: x, start, bar y, the family's place in the engine's order, the stand-in's empty slot).

**Pills (`placeFoldPills`, §8.4, §12.14).** Each folded family's "N anak" pill hangs on the family's own stem, its
top 12 px below the pair, the co-parent join or the bracket (8 px below a chip). Pills are placed in the engine's
family order; one that would overlap a card, a chip, an earlier pill or another family's line (`layoutObstacles`:
cards, couple lines, brackets, co-parent joins, stems, bars, drops; a pill may lie on its own family's lines) moves
down its own stem until it is 4 px clear (8 px from a chip), at most to the bottom of the stand-in's slot, and never
with its stem through a card or a pill; an earlier pill also keeps clear of the later families' stems down to their
first place. Where the stem has no clear place, the pill follows the family's own line as the engine draws it when
open (stem, bar, drop) into the stand-in's empty slot, which the engine kept free (`FoldPill.path` has 4 points).
Over all single folds of the sweep this happens 3 times on LEGACY (2 of 7,543 in Semua, 1 of 4,061 in the line), 2 on
FULL and 4 on COMPACT (r11's W1 and Hadi, gen2-7076, gen2-7098, gen2-7111): "Known limits". The engine itself still
places a stand-in where it places the family's first child (not under the stem for 1,984 of the 8,106 Semua pills on
LEGACY, as before §12.14); the pill sits on the stem regardless, so only those few pills follow the line to the slot. Each renderer gives its own
pill size and chips: TreeView 32 px tall, 7.6 px a character + 47, its "ke-n" / "rujuk" chips 18 tall with 8 px kept;
the kit its measured pill and all its placed chips. Over the 11,604 single folds of the sweep, under LEGACY, FULL and
COMPACT: 0 pills on a line, 0 on a pill, 0 on a card or a chip, every pill on its own stem or at the end of its own
line (verify-r4's placement: 17 on a line, 1 on a pill and 1 on a chip on LEGACY; 13, 2 and 1 on FULL; 17, 37 and 2
on COMPACT).

**Automatic folding (`autoFold`, §12.14).** TreeView folds when the view is over 1.5 screens wide (`autoFolded`; the
founders and their children never fold, nor the anchor's line, the selected person and people added in the session,
`keepOpen`). Candidates come from the open layout's families in the engine's order, one per couple or pair of
co-parents (the parent born deepest into the view, then the lower id), never in the order people arrive; a pending
person or a family of pending children only is none. Families fold a generation at a time from the youngest up until
the drawn tree (stand-ins included) fits; a generation that does not make it narrower is not folded, and then every
fold whose opening would leave the drawn tree as narrow is dropped, oldest generation first. Over the harness fixtures
and 200 random trees at 1,076 and 390 px (622 views), the fold set is the same for five input orders (id, the API's
name order, reversed, two shuffles of people and relationships): 0 differ (verify-r4's choice differed between id
and name order alone in 21 of the 301 views it folded; its loop, as the test re-runs it on verify-r4's file, in 194 of
622 over the five orders). Of the 295 views verify-r4 folded (name order),
251 change: 65 fold nothing now (Rahman at 390 px no longer folds Hana; the width was 1,167 px either way), 156 keep a
subset of the folds, 30 another set; 1 view folds that did not (n07 at 390 px, whose default line changed). No view
keeps a visible fold that gains nothing (verify-r4: 64 views gained no width at all, 318 folds gained nothing); a fold
under another fold is kept, so a tap opens one generation at a time (verify-r5: 4,355 such folds in the 1,369 views it
folds over all fixtures at up to 4 widths in three views on LEGACY, 1,614 of which still gain nothing once the fold above
opens: a question for the lead); 21 views fit
1.5 screens (20 before), 18 are narrower than verify-r4's, 1 wider (18 at 1,076 px: 1,588 instead of 1,241 px, both
under 1,614). Cost over the views either choice folds: 2,127 layouts (1,228 before), 1.3 s in all (0.9 s).

## The algorithm (computeTreeLayout)

The numbers match the `// --- N.` markers in `tree-layout.ts`.

0. **Read the graph.**
   - Set the geometry.
   - Sort people and relationships by id, so input order never matters. Drop edges to absent people, self-edges and duplicates.
   - **Merge the spouse rows of one pair** (K5, lead A10): one marriage; its order date is the **first** wedding, `rujuk` is the latest wedding, and the end and reason come from the latest row (a row that has not ended is later than one that has; then the later start; then the higher id).
   - Choose each child's **primary pair** (rule P); the other parents are secondary.
1. **Unions.**
   - Every marriage, every primary pair (married, co-parents, single parent), and secondary parents grouped into their own union.
   - Order key: first wedding, else the eldest child's birth date; an ended marriage with no wedding date that has children (DECISIONS §12.6): the eldest child's birth or the end date, whichever is earlier (only the end date when no child has a date); an ended childless one (A9): the end date; ties by relationship id; co-parent and single unions sort after marriages with the same key.
   - **Each person's unions in rule M order** (`unionsInOrder`): server ranks first (`options.ranks`, ranked before unranked); then the key; then **A9**: every ended marriage with no start date and no children that sorts after the person's first ongoing marriage moves to just before it (keeping their order: end date, then relationship id). Hub order, a spouse's own partners, chain orientation and `marriageNo` all use this one order.
   - **Twin sets** come from equal `birth_order` (unless the two exact dates differ, n19) or the same exact date.
2. **Generations.**
   - Couple unions are merged by union-find, then a DAG of components and a Kahn sort (cycles: keep the cyclic couples apart, then drop those parent edges).
   - Longest path, then **pull-down** (R3), then normalise.
3. **Blocks** (people standing together), ordered by `orderBlock`:
   - 2 people: husband left (L2).
   - **Hub, rule M** (DECISIONS §8.7, §11.4): spouses in marriage order left to right, the first ⌈k/2⌉ on the hub's left; a spouse's own other partners stand on that spouse's outer side.
   - **A8:** per side, the spouse with other partners of their own who is outermost in marriage order (left: the earliest, right: the latest) takes that side's outer end, partners beyond; the rest keep marriage order. A second such spouse on one side takes the other side's outer end when no spouse there needs it, else keeps its place (n01).
   - Chains of 4+ follow spec L7.
   - Each union gets a group with an **anchor** (stem x):
     - adjacent couple: the gap middle;
     - non-adjacent: the bottom centre of the spouse with fewer unions, plus the hub's **spur** at ±0.3 × nodeW;
     - single parent: the card centre, or centre ±40 away from the nearest other stem (L13).
4. **Tree links.** Each block hangs from one family; the rest are cross links. Multi-row links get dummy columns. Cross links in the `asRef` set become reference items under their family.
5. **Sibling order** (rule B; `siblingRank` first when given), then **K4**: inside a twin set, a married twin stands at the end toward their spouse.
6. **Bridges** (rule G2, joint per sibling group):
   - one other family per edge;
   - same-tree bridges face the other branch;
   - **a hub with a same-tree spouse moves to the edge facing that spouse's branch** when the spouse stands on that side (K3, n14).
7. **Tidy layout**: bottom-up Reingold–Tilford with contours (blockGap between siblings, familyGap between families and on deeper rows).
   - Under a multi-union block: L9 widening, then `fitGroups` with **hard bounds on card edges** (K2): no card of one union's children within barClearance of another union's stem. Each group's **own stem** must stand over its own children or clear of the group, never over a child's spouse. When that cannot hold, a member gap widens in 16 px steps.
   - A stem beyond its children (an L-shaped bar), and the stem of a family whose children are all cross children, are added to the depth-1 contour and to the placement occupancy, so nobody is placed under another family's stem.
   - Trees are placed biggest first: S1 (nearest free place on the voted side), then S2 (parentless satellites slide toward their children). A root with two or more unions with their own children never slides, and a sliding stem steps back off a stranger.
   - **Reference pass (S3)**, re-run until stable (6 passes max). A cross child becomes a reference card under its own family when:
     - (a) it stands more than 5 card widths from the family's own children;
     - (b) it is a bridge with no free edge (these are applied first, and the layout is redone before anything else is measured);
     - (c, K3) the bar's reach over to it passes another family's stem or drop, a long drop, or a card in the child's block that is neither a sibling nor the child's spouse;
     - (d, K2) the family's one-sided stem lands right above a stranger;
     - (e, K4) it is a twin standing away from the other twin.

     Greedy, longest reach first; a family touched in one pass waits for the next.
8. **x**: item left + member offsets.
9. **Connectors.**
   - **Bracket lanes** per row: V6 joins hold lane 0; shorter brackets nearer the cards; the two sides of a hub share lanes. Lane y = card bottom + 12 + unionLaneStep × lane.
   - **Bar lanes** per gap (rule L): bars of two unions of one person closer than half a card take different lanes (K2).
   - Row y = previous row + nodeH + rowGap + (bar lanes − 1) × laneGap + max(0, 12 + 8 × (bracket lanes − 1) + 36 − rowGap/2). Bars start 36 px below the last bracket.
   - Co-parents (§11.3 #1): stubs from both bottom centres, the join 12 px under the cards (bracket lane 0), the stem from its middle.
   - Secondary parents: `extraParents` and `secondaryFamilies` only.
10. **Output**, shifted so the top-left card sits at `pad`.

**computePedigreeLayout** (Leluhur):

- The rule P pair only. Secondary parents are omitted from the drawing (DECISIONS §8.7) and listed in `extraParents` per kind.
- Father left, mother right; DFS, father's side first.
- A person met again becomes a reference card of the normal card size (nodeW x nodeH, §12.1); **both parents met again become one couple card** ("{a} & {b}") centred over the child, the stem from its bottom; a card paired with a reference card gets a solid `refCouples` line at card mid-height; missing parents become placeholders (dashed, the only dashed line).
- Co-parents get the §11.3 #1 bracket from both bottom centres.


## Rules and their reasons

- **P. Primary pair** (spec L10/L11): `options.primaryParents`; else adoptive parents plus a birth parent married to
  one of them; else the biological parents; with more than two candidates the married pair with the most shared
  children. Everyone else is panel data. *Why:* DECISIONS "one place per person".
- **M. Several spouses** (DECISIONS §8.7, §11.4): marriage order left to right, the first ⌈k/2⌉ on the hub's left
  ("Nadia (ke-1) | Ahmad | Rina (ke-2)", "Aminah Fatma | Hasan | Salmah"). Side by side: "=" at mid-height, the
  stem from the gap middle. Not side by side: a bracket under the row (spur 30 %, lanes 12 + 8, shorter nearer the
  cards, bars 36 below the last bracket). A side-by-side union's stem on the bracket's side crosses the bracket
  (`info-stem-crosses-bracket`), inherent to the DECISIONS geometry.
- **Order key** (§11.4, §11.13, §12.6): ranks; first wedding; eldest child's birth (an ended marriage with no
  wedding date that has children: the eldest child's birth or the end date, whichever is earlier, so a marriage that
  ended before another began is never numbered after it); relationship id; co-parent and single unions after
  marriages with the same key.
- **A8** (lead): a spouse with other partners of their own at the outer end of their side, partners beyond:
  `Salim | Khadijah | Aminah | Haji Umar | Fatimah | Zainab` (04), `Salim | Khadijah | Aminah | Umar | Fatimah |
  Zainab | Rudi` (a8 fixture). *Engine choice where A8 is silent:* two such spouses on one side: the outermost in
  marriage order keeps the end; the other takes the other side's end if free (A8's reason: a previous husband never
  stands between co-wives), else stays in its place. DECISIONS §12.6 confirms this as a known limit, no special case.
- **A9** (lead): an ended marriage with no start date and no children stands before every marriage that has not
  ended; several by end date, then relationship id (n08: "Istri pertama" ke-1, left).
- **A10** (lead): a couple married twice is one union, numbered from the first wedding; `rujuk` exposes the latest
  wedding for "ke-1 · rujuk 2010"; the latest row decides whether it ended (n15: Endang ke-1 left, Fitri ke-2 right).
- **Visible order** (§11.4, §11.13): `marriageNo` counts only the marriages present in the input, in the order
  above; with ranks for redacted audiences this is "renumbered over the visible marriages in marriage_rank order".
  The chip shows only for a partner with 2+ visible marriages.
- **L13.** A single parent's stem: the card centre, or centre ±40 away from the nearest other stem.
- **Co-parents** (§11.3 #1 = spec V6): adjacent like a couple; a 12 px stub from each bottom centre, a join, the
  stem from its middle; solid, single, no chip. Round 2 moved the hub's stub to its bracket spur when the hub also
  had a bracket on that side; round 3 follows §11.3 #1 exactly, so in that case the spur crosses the join (n09,
  known limit).
- **B. Birth order** (L30): `siblingRank` first; `birth_order` is a slot; the rest by precision-aware date, then id.
  A twin set is one unit; inside it a married twin stands at the end toward the spouse (K4).
- **G2. Bridges.** One other family per edge; same-tree bridges face the other branch (L28); hubs move as a unit,
  toward a same-tree spouse's branch (K3).
- **K2. No stem over a stranger** (hard bounds, stems in contours, kin bars on separate lanes).
- **S. Satellites and references.** S1, S2; S3 (a–e) turns a cross child into a reference card instead of a
  crossing, a long reach, or a stem over a stranger (§8.7).
- **L. Lanes.** Overlapping bars: fewer crossings on top; lane = 1 + the highest overlapping lane.
- **H. Folding** (§12.12-§12.14: a fold belongs to a family and hides every descendant; a stand-in child per folded
  family, one pill per folded family on its own stem, the later family's pill moving down until clear; the automatic
  folding in engine order, each fold earning its place; `lib/lineage.ts`) and the anchor camera (L41).

## Fixtures and invariants

112 fixtures in `harness/scenarios.mjs`: the 69 of rounds 1-2, spec 04e, the DECISIONS §8.7 names (`remarriage`,
`polygamy3`, `widowed`, `coparents`, `adopted`, `secondary`, `halfsib`, `singleparent`, `pedigree-gaps`, `deceased`,
`cousins`, `sibs12`, `deep10`, `forest`, `wide600`), the reviewer's 22 (n01–n20, n14b, n14c) and, new in round 3,
the BOARDS §1 canvas fixtures: **`rahman`** (Keluarga Besar Rahman, member view; Leluhur of Hana),
**`rahman-v-remarriage`**, **`polygamy3-boards`** (Hasan, Aminah 1962, Fatma 1968, Salmah 1975 with Yusuf, Zahra,
Ilyas, Rahmat, Nur), **`polygamy4`** (= 04) and **`a8-two-secondary-wives`**. `rahmanRedacted()` builds the
redacted share payload (R1, R2, R4 applied, ranks computed on the unredacted data). All data is fictional.

Every main-tree fixture runs under LEGACY, FULL and COMPACT with invariants I1–I14 (every person once; no overlap;
couples on one row; brackets under the cards at the spouse's centre and the hub's spur, never through a card;
at most 2 parents; no line through a card; the bar reaches every drop; stems at their parents; twins together;
birth order; no two stems on one x; every parent edge drawn, referenced or in `extraParents`; no stem over a
stranger; rule M order), husband left (L2) outside the L28 fixtures, **0 crossings**, and determinism under shuffled
input. Since fix round 4 a reference card is a box of its own w x h in I2, I4 and I6 (no couple line behind it, no
stem, bar, drop or bracket through it, and its own drop ends on its top: `nodeW x nodeH`), and the harness's
`analyze()` does the same (`stem-through-card`, `drop-through-card`, `bar-through-card` (now also for main families),
`bracket-through-card`, `couple-line-behind-cards`, `stem-from-nonparent` all include reference cards). Leluhur
fixtures (×3): no card twice, no overlap, stems under their parents and through no card, empty slot or reference
card, father left, every parent a card, a reference card (couple refs count for both) or `extraParents`. The test's
marriage-order model (`marriageOrder`) and the harness's `reading()` encode A9, A10 and §12.6.

New tests in round 4:

| Test | What it pins |
|---|---|
| §12.6 | Under all presets: divorced 1979 with a child born 1981 vs a wedding in 1980: ke-1 and on the hub's left (it was ke-2); no child dated: the end date alone; ended by death: the same; the eldest child (1975) before the end (1990): the child's key; ended 1990 with the first child 1985 (after the 1980 wedding): stays ke-2; no end date: the child's birth; an ongoing undated marriage is never keyed by an end date; the independent order model agrees. Fails on the fix-3 engine. |
| reference cards (rewritten) | every main-tree ref in every fixture under all presets: `[w, h]` = `[nodeW, nodeH]` (184 x 76, 148 x 76, 184 x 64), at a row top, the same card in `Family.refs`, no card overlap over the full height, no stem, bar or bracket through it; Leluhur `cousins`: the couple card `[nodeW, nodeH]` on a row, stem from `y + nodeH`; the card + ref pair (all presets): `refCouples.y = ref.y + nodeH / 2` = the partner card's mid-height, between the two card edges. |
| invariants | I2/I4/I6 with reference cards as full boxes (above); Leluhur: no stem through a card, an empty slot or a reference card. With the fix-3 engine 100 tests fail (`fix4/test-new-tests-on-fix3-engine.txt`). |

New tests in round 3:

New tests in round 3:

| Test | What it pins |
|---|---|
| A8 | a8 fixture, 04 and n01 rows under all presets; the two-on-one-side case moves the second to the other end. |
| A9 | n08 ke-1/ke-2 and row; an A9 marriage whose end date is after the ongoing start, one with no end date, two by end date; an undated ended marriage *with* children keeps its child key. |
| K5 + A10 | n15 under all presets: one couple, not divorced, Endang ke-1 left, Fitri ke-2 right, `rujuk` "1992-01-01", both periods' children under one family; an undated rujuk row gives `rujuk: null` and is still the open (latest) row. |
| ranks | the redacted Rahman payload under all presets: Nadia left (co-parent rank 1), Rina right, Dewi right of Ahmad's block, Budi before Citra, Eka before Fajar, Ahmad–Nadia drawn as co-parents with no chip, Ahmad–Rina without an order chip, no "angkat"; without ranks Rina stands left (so the ranks matter); a reversed `siblingRank` reverses Budi and Citra; `marriageRank` as one number per relationship in a Map reverses polygamy3. |
| visible order | polygamy3 1/2/3; Fatma's marriage absent from the input: Salmah ke-2 (not 3), also when the edge to an absent person stays in the input; co-parent unions never counted; Rahman Nadia ke-1 (divorce), Rina ke-2, Budi = Gita no chip. |
| co-parents | coparents, 07, n09 under all presets: `top` = card bottom, `y - top` = 12, ends at both bottom centres, family stem at the join's middle starting at the join, `union: "unmarried"`, no "=". Leluhur co-parents too. |
| reference cards | (round 3: `w` = nodeW, `h` = 40; replaced in round 4, above) `id` has a full card, hangs on its family's bar, overlaps no card; Leluhur `cousins`: one couple card `ids` [Darmo, Siti], centred, stem from its bottom, no dashed line except at empty slots; a card + ref pair gives a solid married `refCouples` line. |
| Rahman | FULL and COMPACT rows (founders; Nadia, Ahmad Rahman, Rina, Dewi; Budi = Gita, Citra, Eka, Fajar), widowed founders, Fajar adopted, invariants, 0 crossings. |

## Results (fix round 4)

**Tests:** 479/479 on Node 25.8.1 (`fix4/test-node25.txt`) and Node 22.22.2 (`fix4/test-node22.txt`). The same suite
against the fix-3 engine: 379 pass, **100 fail** (`fix4/test-new-tests-on-fix3-engine.txt`: every fixture with a
reference card fails the full-size checks, plus the §12.6 and reference-card tests), so the new checks bite.
**tsc:** exit 0 with the engine alone (REPO's TreeView, globals.css, i18n) and with engine + consumer patch.
**Patches:** both regenerated (`diff -u` with `a/` `b/` labels, as round 3) and pass `git apply --check` against REPO
(REPO status unchanged).

**Garis keturunan (§12.11, `fix4/lineage/`):** `lineage.test.mjs` 8/8 on Node 25.8.1 and 22.22.2 (on the spouse-only
file 6 of 8 fail; 17/17 and 15 of 17 since the §12.12 and §12.13 tests, 25/25 and 23 of 25 since §12.14). The harness under all three presets matches `fix4/run-*.txt` except the Garis keturunan line of the
five co-parent fixtures (07, 07b, coparents, r05, n09: the co-parent joins the line; n09's line now shows its known
spur crossing, as its Semua does); random-200 and the sweep do not use the line; stability is identical. tsc exit 0
with the new `lib/lineage.ts`, with and without the rest of the consumer patch.

**Harness** (112 fixtures; `fix4/run-{legacy,full,compact}.txt`): Semua, Garis keturunan and Leluhur results are
**identical to fix round 3** under every preset, now with reference cards checked as full boxes: **104 of 112 clean**;
**0** overlap, **0** couple-line-behind-cards, **0** stem-from-nonparent, **0** stem, drop, bar or bracket through a
card or a reference card. The 8 that remain are the fix-3 table below (r01, r04, r08, r15, wide600, n01, n09, n17).

**Reviewer's random generator** (200 gen2 trees, 15,652 people; `fix4/rv4-*/random.log`, before: `fix4/rv4-before/`):
0 crashes, 0 nondeterminism, max 15.6 ms; LEGACY, FULL and COMPACT identical except children-far.

| kind (issues / trees) | fix 3 (re-run first) | fix 4 |
|---|---|---|
| **rv2-ended-after-later** | 31 / 27 | **0** |
| bar-over-unrelated | 355 / 153 | 357 / 154 (a reordered hub; not a severe kind) |
| children-far-from-parents (L / F / C) | 637 / 634 / 632 | 635 / 633 / 631 |
| rv2-wife-left | 8 / 8 | 8 / 8 |
| siblings-split | 7 / 7 | 7 / 7 |
| birth-order | 20 / 20 | 20 / 20 |
| stem-crosses-bar, bars-stacked | 2 / 2, 2 / 2 | 2 / 2, 2 / 2 |
| rv2-stem-points-at-stranger, rv2-arc-over-stranger, rv2-halfsib-interleave | 1, 1, 1 | 1, 1, 1 |
| trees with a severe issue | 30 | **3** (seeds 7042, 7053, 7103: the same residual cases as before) |

**Sweep** (all three presets): 3,447 Leluhur focuses with 0 crashes, 0 parents lost, 0 overlaps (reference cards at
their full height), 0 mothers on the left, 0 cards twice. 1,507 Keturunan roots: 2 stem crossings, 2 groups-swapped
(both gen2-8023, as before), ended-after-later **2 → 0**.

**`bench.mjs`** (median of 7; `fix4/bench.txt`): 600 people 14.7 ms (min 10.9), width 95,347, 22 issues (all
children-far); 2,400 people 103.7 ms (min 92.8), width 379,013, 85 (all children-far). **Stability**
(`fix4/rv4-legacy/stability.log`, anchor camera): identical to fix 3 (the edited person moves 0 / 0 / 1 px; folding
hid nothing). The LEGACY harness renders in `harness/out/` were regenerated (reference cards two lines, full size).

**Pictures looked at this round:** the canvas kit's galleries draw this engine's output (`wf3/kit/gallery/
Kit-tree-layout.dc.html`: Leluhur of Cinta with the couple reference card, deep10 with a single-person reference card
on its drop, polygamy3 and polygamy4 crossings, the Rahman trees), rendered with dc-lite.

## Results (fix round 3), kept for reference

**Tests:** 478/478 on Node 25.8.1 (`fix3/test-node25.txt`) and Node 22.22.2 (`fix3/test-node22.txt`).
**tsc:** exit 0 with the engine alone (REPO's TreeView, globals.css, i18n) and with engine + consumer patch.
**Patches:** both pass `git apply --check` against REPO (REPO status unchanged).

**Harness, Semua** (112 fixtures; LEGACY, FULL and COMPACT give the same set): **104 of 112 clean**. Under every
preset: **0** overlap, **0** couple-line-behind-cards, **0** stem-from-nonparent, **0** stem/drop/bracket through a
card. What remains:

| Fixture | Issues | Why |
|---|---|---|
| r01 | 1 bar-over-unrelated, 1 children-far (COMPACT: the bar only) | 4 wives with earlier husbands; the founders' bar passes a previous husband. |
| r04 | 1 bar-over, 1 children-far, wife-left | Cousin marriage two generations deep (L28 flip). |
| r08 | 1 children-far, wife-left | Cross-generation top (L28). |
| r15 | 1 children-far | Grandfather with a young wife. |
| wide600 | 22 children-far (COMPACT 21) | Half-siblings beside wide families (K2's hard bounds). |
| n01 | 1 bar-over, 1 rv2-arc-over-stranger (was 2) | Three secondary hubs in one block: A8 places two at the ends; Mantan suami 2 stays between Istri 1 and Istri 2. |
| n09 | 1 bracket-crosses-bracket (new) | The exact §11.3 #1 stub: Teguh's bracket spur to Lestari crosses the Teguh–Mira co-parent join. |
| n17 | 1 bar-over-unrelated | Darmo's bar passes "Istri lain Suami 3", a spouse's other wife. |

n08 is clean now (A9). The new fixtures (`rahman`, `rahman-v-remarriage`, `polygamy3-boards`, `polygamy4`, `a8-two-secondary-wives`) are clean; the redacted Rahman payload is clean under FULL and COMPACT.

**Reviewer's random generator** (200 gen2 trees, 15,652 people; `fix3/rv3-*/random.log`; LEGACY, FULL and COMPACT
identical except children-far 637 / 634 / 632): 0 crashes, 0 nondeterminism, max 15.2 ms.

| kind (issues / trees) | fix 2 (re-run) | fix 3 |
|---|---|---|
| rv2-stem-points-at-stranger | 1 / 1 | 1 / 1 |
| rv2-under-other-union | 0 | 0 |
| stem-crosses-bar | 2 / 2 | 2 / 2 |
| drop-crosses-bar, twins-apart | 0 | 0 |
| bars-stacked | 2 / 2 | 2 / 2 |
| siblings-split | 7 / 7 | 7 / 7 |
| rv2-wife-left | 9 / 9 | 8 / 8 |
| bar-over-unrelated | 352 / 152 | 355 / 153 |
| children-far-from-parents | 637 / 152 | 637 / 152 |
| birth-order | 20 / 20 | 20 / 20 |
| rv2-ended-after-later | 40 / 34 | **31 / 27** (the rest have children: outside A9) |

**Sweep** (all three presets): 3,447 Leluhur focuses with 0 crashes, 0 parents lost, 0 overlaps, 0 mothers on the
left, 0 cards twice. 1,507 Keturunan roots: 2 stem crossings, 2 groups-swapped (both gen2-8023, as before),
ended-after-later **13 → 2** (both with children).

**`bench.mjs`** (median of 7): 600 people 14.9 ms (min 11.1), width 95,347, 22 issues (all children-far);
2,400 people 104.7 ms (min 94.8), width 379,013, 85 (all children-far). Unchanged from round 2.

**Stability** (`fix3/rv3-legacy/stability-bulk.log`, cards moved after the bulk shift, median / p90 / max): the same
as round 2 (gen2-600 child 71/154/269, spouse 71/269/348; big-600 child 2/254/267, spouse 54/220/295; big-2400 child
259/1,208/1,230, spouse 462/775/894). With the **anchor camera** (`stability.log`) the edited person moves 0 / 0 / 1 px.
Folding hid nothing in 160 pipeline runs.

**Pictures looked at this round** (`fix3/out-full`, `fix3/out-compact`): polygamy3, 04, 04d (4 wives with parents),
remarriage, 02c (widow remarries), 03 (divorce, both remarry), coparents, 10 and secondary (adopted, birth parents
present), cousins (Leluhur; before and after the couple card), b3-twin-bridge (twins, one married), n15 (rujuk,
before and after A10), n14, n01 (before and after A8), n09, rahman (FULL), rahman redacted (COMPACT), a8, and the
600-person tree (Garis keturunan, first 3,000 px).

## Trade-offs that stay (justified)

- **Reference cards instead of crossings** (05, 06, 04d, r17, r18, r19, r04, n03, n07, n10): a crossing makes a
  child read as the wrong family's; DECISIONS §8.7 sanctions the card.
- **Bracket and stem crossing** with 3+ spouses (`info-stem-crosses-bracket`), inherent to §11.4. A side-by-side
  couple's chip (top 4 px below the cards, §8.4) sits on that crossing.
- **Width +36 %** for K2; **L-shaped bars** under multi-union blocks; long couple lines (L9).
- **Bridge couples** at the edge of their sibling row, out of birth-date order (L31).

## Known limits and open questions

- **n09, co-parent join vs bracket spur.** With a co-parent adjacent to a hub on the side where the hub also has a
  bracketed spouse, the exact §11.3 #1 stub (hub's bottom centre) and the bracket's spur (30 % toward the spouse)
  cross once. DECISIONS §12.4 keeps this geometry: the one spur crossing is drawn as a crossing (the family drawn
  later carries a 2 px canvas casing on each side of its strokes; the canvas kit does it, `docs/redesign/reference/kit/tree-draw.mjs`).
- **n01, a known limit (DECISIONS §12.6, no special case):** three spouses who each have earlier partners, in one
  block: A8 places two at the ends; one earlier husband stands between two co-wives (A8 cannot place three at two
  ends).
- **A8 with two such spouses on one side, a known limit (§12.6, no special case):** the second moves to the other
  side's outer end when no spouse there needs it, else stays in its place; moving it breaks strict marriage order on
  that side ("A | Hub | C | B").
- **Ranks given as one number per relationship** apply to both partners (§12.6 confirms); send the per-person form
  `{personId: n}` (the server's shape) when a spouse has other marriages.
- **Ended undated marriages with children** (fix-3 limit): settled by §12.6 in fix round 4 (the earlier of the
  eldest child's birth and the end date); random 31 → 0, sweep 2 → 0.
- **Visible order depends on the input**: TreeView passes what it lays out; a member view that leaves out a spouse
  (e.g. a filter) renumbers. The redacted payload is the intended case.
- **Residual random cases**: 1 stem over a stranger, 2 stem crossings, 7 siblings-split (bridges), seed 7093.
- **Layout stability**: an add still reflows much of a wide tree; the anchor camera keeps the edited person still.
- **Renderer**: TreeView still draws with `NODE_W`/`NODE_H` (legacy) until the card redesign picks FULL/COMPACT
  (reference cards follow the layout: 184 x 64 with the legacy preset); the patch's chip is a plain text chip, not
  yet §8.4's 24 px chip with "cerai 2001" / "hingga 2015" (needs K2 `end_reason`); TreeView still runs the layout up
  to levels + 2 times per change. The renderer patch does **not** yet draw the §12.4 casings at line crossings or the
  §12.2 years-line fit (both are card-redesign work; the canvas kit's `tree-draw.mjs` is the reference: families
  drawn in `families` order, a casing of stroke + 4 in `--bg` before a family's strokes where its lines cross an
  earlier family's).
- **Folding, rows that still move (DECISIONS §12.14, a documented limit; the sweep in `lineage.test.mjs`).** Over
  11,604 single folds (every person with children, in Semua and in the main line, of the 111 small fixtures, the
  redacted Rahman and 200 random trees) a fold hides every descendant and nobody else but in-laws whose partners are
  all hidden (and what hangs below a hidden person), hides less than the repo's walk only where the repo also folded a
  partner's own family (10 folds: 08, 12, r11; never a descendant), never leaves a card without a line, never parts a
  pair of co-parents, and in Garis keturunan never moves the folded family's parents. In Garis keturunan 91 of 4,061
  folds move other cards (110 cards; verify-r4: 99 of 4,067 and 562 cards). In Semua, when a folded family's only tie
  to the rest of the tree is a folded child's marriage into another branch (an in-law's parents, "besan"), the engine
  lays the cut-off part out from the top row and the rest of the tree can shift rows: 3,434 of 7,543 folds move cards
  (24,142 cards; verify-r4: 3,223 and 31,088; the repo's walk 3,112), the folded family itself in 1,021 (the same as
  verify-r4; repo 1,019). Hiding every descendant cuts more such ties (04: once Haji Umar is folded, Khadijah's family
  with Salim hangs by nothing), so more folds move rows than before while fewer cards move. The automatic folding does
  it too (verify-r5): it never folds the founders or their children, but a hidden descendant's spouse whose parents are
  in the tree stays with them, so in Semua 378 of the 429 views it folds (fixtures and 200 random trees, 390 to 1,440
  px, LEGACY) draw an in-law's family apart from the rest (18: G6 Istri and her parents move from rows 5 and 6 to the
  top; 4,696 cards in 374 views stand on another row than in the open tree, which the viewer never saw). In Garis
  keturunan an in-law's parents are not in the line, with one exception: the root's own partners' ancestors (r15:
  Kakek Darmo's second wife's parents). Folding them hides the root's wife and her child, and the root's family moves
  up a row beside the folded couple (2 of 4,210 single folds of the default lines; over every line a viewer can open,
  the lines that start from someone who married in, such as 03's Nadia, cut the same way). The anchor camera keeps the
  tapped person still (`layoutShift`, L41), so the view does not jump.
- **Fold pills in the stand-in's slot (§12.14).** When no place on a family's own stem is clear, its pill follows the
  family's own line, as the engine draws it when open, into the stand-in's empty slot: 3 of 11,604 single folds on
  LEGACY, 2 on FULL, 4 on COMPACT (r11's W1 and Hadi: stems 40 px apart and Hadi's bracket; gen2-7076, gen2-7098,
  gen2-7111). In gen2-7111 the engine places Q10g2 at the far left of his row, 5,300 px from his parents' stem, already
  with nothing folded (an engine quirk of that random tree, not of folding), and another family's drop runs 24 px
  beside the stem, so the pill ends 5,300 px from its parents at the end of that same line. Placing a stand-in directly
  under its parents in such a case is engine work (the neighbouring family's cross-generation drop would have to move)
  and goes beyond §12.14 (lead). The kit's Ikhtisar draws pills at screen size; there the later family's pill also
  moves down its stem on screen (wide600 T-Z2, T-Z5: p22's two families).
- **Settled by §12.14** (verify-r4's questions): an in-law with two partners (now: the fold above holds the children
  of the hidden line), pills that touch (now placed by `placeFoldPills`), Keturunan without co-parents (now
  `descendantSet`), pending children folded and counted (now never), the automatic fold choice depending on input
  order and folding for nothing (now `autoFold`), the default line starting from an in-law (now a founder by birth).
- **Garis keturunan, a line child drawn under an in-law and their own partner** (four parents: birth parents in the
  line, adoptive parents an in-law and someone else): the in-law's partner is not added, so the child hangs from the
  in-law alone: 1 of 8,106 children in the line views of the 112 fixtures, the redacted Rahman, 200 random trees and
  big-600 (gen2-7004). The spouse-only line left 475 of them under one parent whose drawn partner was known; 99 of
  those 314 lines gain 161 people, none loses anyone, no root changes, and no card in any of them is left without a
  line.
- **Housekeeping**: the reviewer's scratch folder `rv2tmp/` (9.6 MB of temporary renders) was deleted for disk
  space in round 3; `rv2/` and REVIEW-2's numbers are untouched.

## Shipping checklist (for the implementing agent)

1. Apply `tree-layout.full.patch` and `consumer-changes.patch`, or copy ENGINE/`tree-layout.ts` and the four `fe/` files
   (`components/tree-view/TreeView.tsx`, `app/globals.css`, `lib/i18n.tsx`, `lib/lineage.ts`).
2. `cd frontend && npx tsc --noEmit`.
3. Copy `tree-layout.test.mjs`, `harness/fam.mjs`, `harness/scenarios.mjs` and `harness/structures2.mjs` into
   `frontend/lib/tree-layout/`, fix the imports, add `node --experimental-strip-types --test
   lib/tree-layout/tree-layout.test.mjs` to CI (Node 22). Do the same with `lineage.test.mjs` (it imports
   `lib/lineage.ts`, the engine, the harness fixtures and `harness/lib.mjs`; `harness/fam.mjs` has the random
   trees' `gen2`).
4. Pass `privateMarks` (true for Owner/Editor) and, on redacted payloads, `ranks` built from the server's
   `marriage_rank`, `sibling_rank` and `coparents` (DECISIONS §11.13).
5. Update CLAUDE.md "Frontend notes" in the same commit (§11.26): gaps per preset (34/64 full, 20/40 compact); rule M
   with brackets under the row; A8, A9, A10; ranks before dates and the visible order; co-parent bracket; secondary
   parents as panel data; no stem over a stranger; reference cards of the normal card size (§12.1; couple cards in
   Leluhur); the §12.6 order key; twins as one unit; `keepOpen`; the anchor camera; Garis keturunan holds the line,
   spouses and co-parents (the other parent of each child in the line, §12.11), its ancestors only through drawn
   parents (§12.13), and the default line starts from a founder by birth (§12.14); Keturunan takes co-parents the
   same way (§12.14); a fold belongs to a family and hides every descendant (its parents stay, joined through a
   stand-in child; one "N anak" pill per folded family on its own stem, the later family's pill moving down until it
   is clear; in-laws fold with their partner when a fold above hides every partner; pending children are never
   folded or counted, §12.13, §12.14); wide trees fold from the youngest generation upward in the engine's family
   order, and a fold that does not make the tree narrower is not made (§12.14).
6. Check in a browser: rahman, polygamy3, 04, remarriage, n15, 02c, n14b, 21 (Leluhur Raka), cousins (Leluhur), the
   600-person tree; fold Haji Ismail in 04 (Semua) and a person with a partner and a bracketed union on a phone (04's
   Khadijah) to see the pills give way. The harness HTML in ENGINE/`fix3/out-full/` (round 3) and `harness/out/` (round 4, LEGACY) shows
   the intended layout; the canvas kit's trees show the intended drawing.

## Fix round 4 (lead rulings DECISIONS §12.1 and §12.6)

| Id | Ruling | Change | Evidence |
|---|---|---|---|
| §12.1 | Reference cards are full-size cards (184 x 40 was too small for its words) | `TreeLayout.refs` and `Family.refs`: w x h = nodeW x nodeH in every preset (Leluhur couple card too); Leluhur stem from `y + nodeH`; `refCouples` at card mid-height; the reference-card height constant is gone | test "reference cards" (rewritten, all presets, LEGACY 184 x 64); I2/I4/I6 with reference cards as full boxes; harness `analyze()` likewise; Leluhur: no stem through a reference card; harness, sweep unchanged |
| §12.6 a | Ended, undated marriages with children: the earlier of the eldest child's birth and the end date | union order key (A9 unchanged for childless ones); `marriageNo`, hub order and chain orientation follow | test §12.6 (7 cases × 3 presets); random ended-after-later 31/27 → 0, sweep 2 → 0; harness fixtures unchanged |
| §12.6 b | n01 and "A8 with two such spouses on one side": known limits, no special case | documented (Known limits) | — |
| §12.6 c | A rank as one number per relationship applies to both partners | documented (API, Known limits) | — |
| harness | The order models and the checks knew neither §12.6 nor full-size reference cards | `reading()` and the test's `marriageOrder` use §12.6; `analyze()` checks lines against reference cards (and bars through cards for main families); `renderHTML` draws two-line full-size reference cards | `fix4/run-*.txt` identical to fix 3 |
| §12.11 | Garis keturunan includes co-parents: the other parent of each child in the line (an unmarried co-parent; a Pembaca or public view's R2 in-law, Nadia, who vanished and left Budi and Citra under Ahmad Rahman alone) | `lib/lineage.ts`: a person's partners are their spouses and the other parent each line child is drawn under (`drawnParents` = rule P, exported); the root's co-parents join the root couple; `pickRoot` unchanged; `familyGraph` records non-biological edges and marriages; the consumer patch now carries `lib/lineage.ts` (`fe/lib/lineage.ts` = `harness/src/lineage.ts`) | `lineage.test.mjs` 8/8 on Node 25 and 22 (6 of 8 fail on the spouse-only file); `tree-layout.test.mjs` 479/479 (it does not use the line); tsc exit 0 three ways (engine + full patch; engine + new `lineage.ts` with the repo's renderer; engine with the repo's consumer files); `git apply --check` of both patches; harness: Garis keturunan of 07, 07b, coparents, r05 and n09 gains the co-parent (badges that counted them go; n09's line now shows the known spur crossing as its Semua does), everything else identical under all presets (`fix4/lineage/run-*.txt` against `fix4/run-*.txt`); stability identical; the 5 changed `harness/out/*-lineage.html` plus `report.json`, `summary.txt` rewritten; looked at coparents, r05 and n09 |
| renderer | §12.1 in the consumer patch | `TreeView.tsx`: `ArrowUpRight`, name + "sudah tampil" on two lines, `aria-label` (`tree.sameAsAria`), `title` the name(s), tap = select + `centerOn` (§12.12, row below); `globals.css` `.tree-ref`: fill `--bg`, 1.5 px `--border-control` (falls back to the repo's `--muted`), radius 10, no glyph, padding 7.5 / 10.5 (+ 1.5 border); the name clamps to 1 line when `q.h < 76` (verify-r3) | `fix4/tsc*.txt` (exit 0 both ways; re-run after the verify-r3 clamp: exit 0); `git apply --check` |
| §12.12 | Tapping a reference card does what tapping the real card does: the selection, the panel and the path move to that person, and in the same frame the camera centres the real card in one move; the reference card is never selected | `TreeView.tsx` `handleRefClick`: drag guard, `select(id, { center: false, focus: true })`, then `centerOn(id, true)` unless Leluhur/Keturunan re-frames on the new selection; Enter is the button's own click (the canvas keydown ignores Enter); `consumer-changes.patch` regenerated (496 lines, the §12.11 `lib/lineage.ts` hunk unchanged) | `git apply --check` of both patches in REPO; the patch regenerates byte-identical from the four `fe/` files; `tsc --noEmit --incremental false` exit 0 (engine + patch); the kit's live data gives a reference card `selects` (Kit-motion's second section is the working proof, rendered in dc-lite) |
| §12.12 folding (recheck-r3) | Folding follows drawn families: the fold walk treats a child's drawn partner like a spouse, so folding a person hides every family they head, a co-parent family with no marriage edge included (a public link folding Ahmad Rahman left Budi and Citra; folding the founders left Nadia, Budi, Citra, Gita and Hana floating) | `lib/lineage.ts` `foldPartners(graph)`: spouses plus each child's other drawn parent (rule P). `TreeView.tsx` `partnersOf` in `hiddenFor` (`closed()` and the in-law rule), the automatic-fold candidates (one per couple or co-parent pair), `isFolded`, `foldPills` (the pill under the co-parents' join) and `toggleCollapse`; `hiddenFor` also folds away a parentless partner left with no visible spouse and no visible child (otherwise a public Nadia floats to row I when Ahmad folds) (void since §12.13: see the next row); harness `lib.mjs` port alike (`hiddenFor(collapsed, people, parentsOf, partnersOf, spousesOf, childrenOf)`, the last two optional); `consumer-changes.patch` regenerated (661 lines) | `lineage.test.mjs` 10/10 Node 25 and 22 (2 new tests; 8 of 10 fail on the spouse-only file); 479/479; tsc exit 0 (engine/fe and a clean export of REPO HEAD + both patches); `git apply --check` both; harness LEGACY/FULL/COMPACT and stability identical (no fixture's automatic fold changes); over 7,543 single folds (312 fixtures + random) the new walk never hides less, leaves no other card without a line, and the only new lone card is the folded person in the case under Known limits; the canvas kit (`layout.mjs`, same partners on the view's people) rebuilds all 100 trees, fixtures, galleries byte-identical |
| §12.13 (fold-islands) | A fold belongs to a family: its children and everything below them fold, its parents stay where they are, joined, with the "N anak" pill under the pair; the renderer gives the engine a stand-in child per folded family, as the kit does; nobody is hidden for having no visible child; in-laws fold with their partner only when a fold above hides that partner. No islands in any line: the ancestor walk follows drawn parents only | `lib/lineage.ts` gains the fold model (`foldGraph`, `hiddenFor`, `foldFamilies`, `withStandIns`, `splitStandIns`) and the drawn-parent ancestor walk in `lineageSet`; `TreeView.tsx` drops its own `hiddenFor` (and the "folded away" clause), runs the walk on the people in view, lays out with stand-ins (the automatic folding measures with them too), draws without them, one pill per folded family at that family's stem (top 12 px below the cards, 12 px below a bracket, 8 px below a chip) with the stem from the couple line, "+N" per parent; the harness `lib.mjs` re-exports the app's functions (its port is gone) and `treeViewPipeline` takes `folds` (manual) and `ranks`; the kit's `layout.mjs` uses the same functions; `consumer-changes.patch` regenerated (945 lines) | `lineage.test.mjs` 16/16 on Node 25 and 22 (7 new tests replace recheck-r3's folding test: Nadia, Ahmad, founder + 18's in-law, 07 + coparents, harness agreement, islands over 7,455 openable lines: 0 islands, 162 lines change, no default line; the fold sweep over 11,610 single folds: never hides less than the repo's walk, no card loses its line, no pair of co-parents parted, no folded family's parent moves in Garis keturunan); 7 of 16 fail on recheck-r3's file, 14 on the spouse-only one; 479/479; `git apply --check` of both patches alone and together (REPO status unchanged); a clean export of REPO HEAD with both patches equals `fe/` and passes `tsc --noEmit --incremental false` (exit 0, as `fe/`); harness: LEGACY, FULL and COMPACT match `fix4/run-*.txt` except the Garis keturunan renders of 18, 18b, r04, r08 and wide600 (18 and wide600: in-laws whose parents are outside the line fold with their partner instead of floating up with their children, 18: 21 to 11 cards, 2,965 to 1,241 px wide on desktop and phone; wide600: 82 to 45 cards, 13,612 to 7,872 px; 18b, r08: the stand-in's row, +136 px height; r04: a pill per family, below the chips; n14 and n14b on the phone: 1,459 to 1,360 px, the width of the open tree), `harness/out` updated for those 5 renders, `report.json`, `summary.txt`; stability identical; the canvas kit: 100 of 100 trees pass, T-Z1, T-Z2, T-Z4, T-Z5 change (a pill per family), 24 `.data.json` lose the stand-in from `rows` |
| §12.13 check (verify-r4) | A fold belongs to a family: a family the folded person does not head stays open | `lib/lineage.ts` `hiddenFor`: a person is hidden when one of their drawn parents is folded, or all are folded or hidden; the partner of a folded person no longer closes that partner's other families (08: folding Bowo hid Tika, Sari's child drawn under her alone; 12: folding Ahmad hid his step-daughter Gita; r11: folding a wife hid the husband's child with an unknown mother; 10 single folds, the repo's walk did the same); `TreeView.tsx` comment; `consumer-changes.patch` regenerated (949 lines, same method) | `lineage.test.mjs` 17/17 on Node 25 and 22 (a new test for 08, 12, r11; the sweep asserts that every hidden person is in a folded family, below one, or an in-law whose partners are all hidden, and that the 10 folds where it hides less than the repo's walk never keep a child of the folded person); 2 of 17 fail on fold-islands' file, 8 on recheck-r3's, 15 on the spouse-only one; 479/479; `git apply --check` both; export of REPO HEAD + both patches equals `fe/`, tsc exit 0; harness LEGACY/FULL/COMPACT and stability identical; the kit: 100 trees, fixtures, galleries byte-identical (`fix4/fold-r4/`) |
| §12.14 (engine-r5) | Folding hides every descendant (an in-law with another visible partner stays beside that partner; the fold above holds the children of the hidden line: 04, folding Haji Ismail hides Kamal and Kartini, Khadijah stays beside Salim); Keturunan includes co-parents as Garis keturunan does (the public Nadia beside Ahmad, 07's Maya); pending children are never counted in "N anak" and never hidden by a fold; the automatic folding takes candidates in the engine's family order with the person id as the last tie-break and makes no fold that does not narrow the tree; fold pills never collide (the stand-in's pill on its own stem 12 px below the pair, the join or the bracket; the later family's pill moves down its own stem until clear; the app's tests run the kit's checks); the default line starts from a founder by birth; the rows that shift in Semua are a documented limit | `lib/lineage.ts`: `hiddenFor` (any drawn parent folded or hidden; pending children only when no drawn parent is left; in-laws when every partner is hidden), `FamilyGraph.pendingEdges`, `FoldGraph.parents` / `.pending`, `foldFamilies` (only children whose drawn parents are all in view; a fold above holds the rest; pending never counted), `splitStandIns` (keeps a family with a visible pending child; `FoldStem` with bar y, engine order and the stand-in's slot), new `autoFold`, `layoutObstacles`, `placeFoldPills` (`PillObstacle`, `FoldPill` with `path`), `descendantSet`, `defaultRoot` (founder by birth); `TreeView.tsx`: Keturunan = `descendantSet`, `autoFolded` = `autoFold` on the open layout (`openLayout`), pills from `placeFoldPills` with its chips (`coupleChips`) as obstacles and the line along `path`; harness `lib.mjs`: `treeViewPipeline` runs `autoFold` and `placeFoldPills` (mode `"descendants"`), exports `pillSize` and `chipObstacles`, `renderHTML` draws a pill's whole line; the kit's `layout.mjs` alike (its chips placed first, Ikhtisar pills moved down on screen, a `pill-on-pill` check); `consumer-changes.patch` regenerated (1,423 lines; the method reproduces the previous 949-line patch byte for byte from the previous files) | `lineage.test.mjs` 25/25 on Node 25.8.1 and 22.22.2 (9 new tests, `fix4/fold-r5/`); on verify-r4's file 11 of 25 fail, on fold-islands' 12, on recheck-r3's 16, on the spouse-only one 23; the sweep over 11,604 single folds (LEGACY): 0 descendants kept (verify-r4: 2,004 in Semua, 200 in the line), 0 hidden without a reason, hides less than the repo only in the 10 folds of 08, 12, r11, 0 cards without a line, 0 pairs parted, 0 parents moved in the line, rows moved in 3,434 Semua folds and 91 in the line (verify-r4: 3,223 and 99), the folded family itself in 1,021 (1,021); the kit's pill checks under LEGACY, FULL and COMPACT: 0 pill-on-line, 0 pill-on-pill, 0 pill-on-card, 0 chip-on-pill, 0 off its own line (verify-r4: 17/1/1, 13/2/1, 17/37/2), pills in the stand-in's slot 3/2/4; islands: 0 of 7,455 lines, Keturunan 0 of 3,066; Keturunan of every parent (7,800 views): 881 gain co-parents (1,090 people), children under one parent although both are known 3,293 to 56; automatic folding: 0 of 622 views depend on the input order, 0 of 637 visible folds gain nothing, 251 of the 295 views verify-r4 folded change (65 fold nothing, 156 fewer, 30 others), Rahman at 390 px folds nothing; default roots: exactly 03, r14, a8, n07, gen2-7064 of 338 fixtures; 479/479 on both; `git apply --check` of both patches alone and together (REPO status unchanged); a clean export of REPO HEAD with both patches equals `fe/` (but the untracked `AGENTS.md`) and passes `tsc --noEmit --incremental false` (exit 0, as `fe/`); harness: LEGACY, FULL and COMPACT change only Garis keturunan renders: 03, a8, n07, r14 (the new root), 18 (9 folds instead of 11: 17 cards, 1,588 px, fits 1.5 screens), r04 (Ani and Bayu's fold gained nothing: Dimas and Dina shown), wide600 (44 cards; phone 5,551 px instead of 7,872), FULL also 18b (the same drawing, 2 folds instead of 3); `harness/out` updated for those 7 LEGACY renders, `report.json`, `summary.txt`; stability identical; the canvas kit: 100 of 100 trees pass, 18 change (14 Rahman phone and Gerak trees: Hana no longer folded for nothing; T-Z1, T-Z2, T-Z4, T-Z5: wide600's automatic folds, and in Ikhtisar p22's second pill moves down), fixtures and galleries byte-identical, 37/37 kit tests (5 new; they fail on the previous kit) |
| §12.14 check (verify-r5) | An adversarial check of engine-r5 in every view (Garis keturunan of the default line and of every line a viewer can open, Semua, Keturunan, Leluhur) and on the public redacted Rahman, with own fixtures (an in-law with children in two lines and a cousin marriage below; a woman married into three families; cousins who marry; Rahman with pending children and Nadia's later husband) | `lib/lineage.ts` `defaultRoot`: a spouse who married in and whose every partner was born into the tree is never the default root when a founder of a partner's line exists (she stayed the root on a 5 to 5 tie); the founders of the spouses' lines are compared in birth, then id order (not in the order relationships arrive); `lineage.test.mjs` adds that case to the root test (still 25 tests); `consumer-changes.patch` regenerated (1,432 lines; the method reproduces engine-r5's 1,423-line patch byte for byte); Known limits: the automatic folding does cut an in-law's family loose in Semua (378 of 429 auto-folded views), and in Garis keturunan folding the root's partner's parents cuts them loose (r15; the earlier text said never) | `fix4/fold-r5-verify/`: 25/25 on Node 25.8.1 and 22.22.2; engine-r5's file fails only the root test; 479/479 unchanged; `git apply --check` of both patches alone and together (REPO status unchanged); export of REPO HEAD + both patches equals `fe/` (but `AGENTS.md`), tsc exit 0 on both; harness LEGACY/FULL/COMPACT and stability identical to `fix4/fold-r5/`; the kit rebuilds byte-identical (100 of 100), 37/37; the default root changes in 1 of 1,641 fixtures (the new case). verify-r5's own sweep (TreeView ported independently; 339 fixtures; single folds, every generation, everything at once, random sets and the automatic folding at 390, 760, 1,076 and 1,440 px; LEGACY, FULL and COMPACT, pill words in Indonesian and English): 0 descendants kept, 0 hidden without a reason, 0 pills on a line, a pill, a card or a chip, 0 pill lines through a card or a pill, 0 pills off their stem, blocked or moved for nothing, 0 pending children counted, 0 taps that leave a family folded; the automatic folding gives the same folds, pills and cards under 10 input orders in 4,074 views, and none of its 3,811 visible folds gains nothing. Left to the lead: folds kept under another fold (4,355, of which 1,614 still gain nothing once the fold above opens); a pending child whose other parent is hidden hangs from its visible parent alone; a pill lies on its own family's bar to a visible pending child; stand-ins away from the stem (about a quarter of the pills in every view) |

## Fix round 3 (first review of fix round 2, lead rulings A8-A10)

| Id | Finding or ruling | Change | Evidence |
|---|---|---|---|
| verify K1 | Rule M, brackets under the row, secondary parents as data, presets: confirmed | — | polygamy3, remarriage renders; tests K1 |
| verify K2 | No stem over a stranger: confirmed (02c, 03, 04) | — | renders; random 1/1 as claimed |
| verify K3 | n14 0 crossings, cousin beside her family: confirmed | — | render |
| verify K4 | Twins together: confirmed (b3, random 0) | — | render, random |
| verify K5 | Not divorced: confirmed; but numbered from the latest wedding (n15 Endang ke-2) | superseded by A10 | — |
| R3-1 | Leluhur: two separate "sudah tampil" cards joined by a **dashed** line (dashed is reserved for empty slots), and a card paired with a ref also got a dashed line | One couple card `ids [a, b]` centred over the child; `refCouples` solid line | cousins render; test "reference cards" |
| R3-2 | A8 was applied nearest-hub-first: in n01 Istri 3 stood next to the hub with her earlier husband between co-wives, and Istri 1 moved to the far right | Outermost-in-order per side, own side first, overflow to the other end only when free | n01 rows; test A8 |
| A8 | Ruling | As above | a8 fixture, 04 |
| A9 | Ruling | Per-person order with the A9 move; key = end date | n08 clean; random 40 → 31; sweep 13 → 2; test A9 |
| A10 | Ruling | First wedding as the key; `CoupleLink.rujuk`; an open row is the latest | n15; test K5 + A10 |
| ranks | §11.13 | `options.ranks` (marriageRank, siblingRank, coparents) used before dates | test ranks (redacted Rahman) |
| visible order | §11.4, §11.13 | `marriageNo` from each person's visible marriages in rule M order | test visible order |
| co-parents | §11.3 #1 exact | Stubs always from bottom centres (round 2 used the spur) | test co-parents; n09 limit |
| refs | §11.3 #3 | `w`, `h` (nodeW x 40), `ids` | test reference cards |
| fixtures | BOARDS §1 | rahman, rahman-v-remarriage, polygamy3-boards, polygamy4, a8, `rahmanRedacted()` | 112 fixtures |
| harness | `reading()`, sweep and run.mjs pedigree checks knew neither A9/A10 nor couple refs; the sweep measured COMPACT with legacy card sizes | Models updated; per-layout sizes; `GEOM=` for review-2 | sweep 0 false positives |

## Fix round 2 (REVIEW-2), kept for reference

| Id | Defect | Fix |
|---|---|---|
| K1 | Spouse order, union routing, secondary parents and geometry contradicted DECISIONS | Rule M; brackets under the row; secondary parents as data only; GEOMETRY presets; DECISIONS fixture names |
| K2 | Stems turned right above another union's child | Hard card-edge bounds, stems in contours, kin bars on separate lanes, S3 (d) |
| K3 | Needless crossings | A hub faces its same-tree spouse's branch; S3 (c) reference cards |
| K4 | Twins split by a married twin's spouse | Married twin toward the spouse; S3 (e) |
| K5 | A remarried couple drawn as divorced | Spouse rows merged per pair (now numbered by the first wedding, A10) |
| minor | Camera, n19 false twins, chip contents, fixture names, harness blind spot | `layoutShift` anchor; equal birth_order with different dates is not twins; `extraParents` per kind; 04e and §8.7 names; `reading()` in `analyze()` |
