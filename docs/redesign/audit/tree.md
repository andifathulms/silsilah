# Silsilah — family-tree renderer & layout engine audit

Scope: `frontend/lib/tree-layout.ts` (904 lines, read in full), `frontend/components/tree-view/TreeView.tsx` (1386 lines, read in full), `frontend/lib/{lineage,generations,kinship,people,duplicates,types,share-family}.ts`, the tree part of `frontend/components/share/ShareView.tsx`, the tree CSS in `frontend/app/globals.css`, plus the data path (`frontend/lib/api.ts`, `frontend/app/trees/[treeId]/page.tsx`, `backend/people/views.py`, `backend/silsilah/settings.py`) and the add-relative form (`frontend/components/relationship-form/AddRelativeForm.tsx`), because the way people are added decides which structures appear.

Everything below was checked against the code; layout claims were also checked by running the real `tree-layout.ts` and `lineage.ts` in a harness (section 4). All paths are relative to `the repo` unless absolute.

Harness: `(the design session's scratch folder, not in the repo)/harness/` (README.md explains how to rerun). Renders and screenshots: `(the design session's scratch folder, not in the repo)/harness/out/`.

---

## 0. Summary for designers and plan writers

The renderer is a custom engine. It is not `family-chart`, although CLAUDE.md says to use it. Layout comes from `computeTreeLayout` (a Sugiyama-style generation layering, then a Reingold–Tilford "tidy" pass when the visible graph is a forest, otherwise 70 rounds of barycenter). Drawing is one CSS-transformed "world": an SVG of connectors underneath absolutely-positioned HTML cards. The cultural model is strong: the tree opens on a *garis keturunan* (family line), married-in families fold into "+N" badges, wide families fold into "N anak" pills, there is a pedigree "Leluhur" view with "Ayah belum diisi" boxes, siblings follow birth order ("anak ke-N"), and pending proposals show as amber ghosts. For a plain lineage (monogamous couples, a remarriage, a single parent, a step-child, foster children, twins, a wide family, a deep line) the default view is clean. My harness found **zero** problems for structures 1, 2, 8, 9, 11, 12, 13, 14, 17 and 19.

It is not flawless. Ranked:

1. **The editor only ever receives the first 100 people and 100 relationships.** Person/Relationship list endpoints use DRF's default `PageNumberPagination` with `PAGE_SIZE: 100` (`backend/silsilah/settings.py:180-181`; no `pagination_class` override in `backend/people/views.py:84`/`:203`). `frontend/lib/api.ts:139-142` (`unwrap`) keeps only `results` and ignores `next`. People come sorted by name (`Person.Meta.ordering = ["name"]`, `backend/people/models.py:78-79`) and relationships in no set order (`Relationship.Meta` has no ordering, `models.py:226`). So any tree with more than about 60–70 people already loses relationships, and any tree with more than 100 people loses people, silently. The share page is not affected: `PublicShareView` is an unpaginated `APIView`.
2. **A person with 3 or more spouses is drawn wrongly.** This covers polygamy with 3–4 wives and also a widower who married three times in sequence. The 3rd and later spouses are not placed next to the hub. Their couple line runs behind the neighbouring wife's card, so it reads as "wife 2 married to wife 3". Their children's stem drops from under the neighbouring wife's card, so the children read as the wrong wife's (`orderMembers` at `tree-layout.ts:173-195`, stem rule at `:527-533,594`). Confirmed in the harness (scenarios 04 and 02b).
3. **A child with more than 2 parent edges collapses into one family with 3–4 parents.** Examples: adopted by an aunt while the biological parents are in the tree; biological father plus adoptive father; and the editor default, because "Juga anak dari" pre-ticks *every* spouse (`AddRelativeForm.tsx:70,165,234-245`). The stem then starts in empty space between two couples. Neither couple is connected, and the whole drop is dashed as "adopted" (`familyKey` at `:216-219`, drafts at `:517-541`). Leluhur silently drops the 3rd and 4th parents (`.slice(0, 2)` at `:769`).
4. **Generation assignment is fragile.**
   - In-law parents (*besan*) with no ancestry of their own are put in the **top row** with the founders. Their stem then crosses every row in between and passes *behind other people's cards*, so the in-law looks like the child of whoever the stem comes out under.
   - Cross-generation marriages (marrying a cousin's daughter, a much younger second wife) push one spouse down a row and produce the same misreading.
   - Unmarried co-parents (no spouse edge) leave one parent floating in the founders' row with no line at all.
   - The fixed 10-pass alignment (`:129-143`) can fail outright: spouses end up on different rows and children sit above their parents (harness `converge.mjs`).
5. **One global switch decides between "tidy" and "barycenter" for the whole tree** (`isForest`, `:448`). A single in-law family with both parents, or one cousin marriage, anywhere in the tree turns off tidy layout everywhere. At 600 people "Semua" became **42,959 px wide** with 505 stem-over-bar and 591 drop-over-bar crossings, and the printed poster (`print/page.tsx:127`, `chrome={false}` ⇒ "Semua") uses this layout.
6. **Editing is jumpy.**
   - After *every* reload, for example after any save, the camera re-frames to fit-all or to the founders without animation (`TreeView.tsx:549-553`).
   - Auto-fold hides a newly added first child behind a "1 anak" pill in 13 of 16 harness trials (`:281-331`, the anchor ignores the selection).
   - In "Semua", adding one child moves 96–100 % of all cards, by 129–834 px on average.
   - Cards and links never animate between layouts.
7. **Phones (the main audience):**
   - No two-finger pinch zoom. `touch-action: none` plus single-pointer drag (`globals.css:568`, `TreeView.tsx:677-702`), yet the hint text says "gulir atau cubit untuk perbesar".
   - No minimap under 640 px (`:579`).
   - Auto-fold never folds the founders' children (`lv >= 2`, `:319`), so a 12-child family stays 6,932 px wide on a 390 px screen.
   - Hover dimming probably fires on tap too (`:941-942`; verify on a device).
8. **Missing visual semantics.**
   - Divorce and death endings (`end_reason`), marriage order, and adoption vs foster vs step are never drawn. Adoption is a dashed drop only; foster and step are not modelled.
   - Twins, unknown parent, in-law vs blood and duplicates have no cue.
   - The deceased cue is a dashed, greyed card, with no symbol, deliberately (`TreeView.tsx:1374-1376`). Keep that.
9. **Performance at 500+:**
   - Every pan frame, wheel tick and hover re-renders every card and path through React state (`setTf`, `setHoverId`). That is about 1,973 elements at 600 people in "Semua".
   - `computeTreeLayout` takes 48–60 ms on an Apple-silicon Mac in Node, and the lineage pipeline calls it up to 2 + (levels) times (6 at 600 people) on each data or viewport change.
   - There is no virtualization.

---

## 1. Files, sizes, and where things live

| File | Lines | Role |
|---|---|---|
| `frontend/lib/tree-layout.ts` | 904 | `computeTreeLayout` (main tree), `tidyLayout` (forest pass), `computePedigreeLayout` (Leluhur). Pure, no React. |
| `frontend/components/tree-view/TreeView.tsx` | 1386 | Canvas: modes, folding, camera (pan/zoom/fit/minimap), selection, hover, keyboard, cards, links, add handles, placeholders, fold pills, share variant. |
| `frontend/lib/lineage.ts` | 126 | `familyGraph`, `defaultRoot`, `rootFor`, `lineageSet`, `foldedFamilies` (garis keturunan). |
| `frontend/lib/generations.ts` | 53 | `generationIndex`/`depthAfterAdding` for the free plan's 4-generation limit (not used for drawing). |
| `frontend/lib/kinship.ts` | 178 | Kinship labels + regional terms (umum/jawa/sunda/batak/minang/bugis). Not used on the canvas. |
| `frontend/lib/people.ts` | 100 | `initials`, `genderClass`, `lifespan` ("1965 –", "± 1943 – 2020", "1940 – ?"), dates. |
| `frontend/lib/duplicates.ts` | 41 | `likelyDuplicates` (same normalised name + shared relative). Panel only; no canvas cue. |
| `frontend/lib/types.ts` | 588 | `Person`, `Relationship` (`end_reason?: "" \| "divorce" \| "death"`, `is_biological`), `_pending`, `_pending_edits`. |
| `frontend/lib/share-family.ts` | ~120+ | Share page graph helpers (`relativesOf`, `birthPosition`). |
| `frontend/components/share/ShareView.tsx` | 310 | Public page; mounts `TreeView variant="share"` (`:234-244`). |
| `frontend/app/globals.css` | 2844 | Tree CSS: `:561-778`, `:1392-1398` (canvas dots), `:2182-2197` (pending/adopted), `:2378-2401` (add handles, ghosts), `:2478-2492` (family badge, line bar), `:2573-2600` (share labels, reveal), `:2691-2695` (fold pill). |
| `frontend/app/trees/[treeId]/page.tsx` | 1102 | Editor page: loads data `:136-159`, ghosts `:194-203`, mounts TreeView `:713-729`. |
| `frontend/app/trees/[treeId]/print/page.tsx` | — | Poster: `<TreeView people rels chrome={false} />` (`:127`) ⇒ mode "Semua", no folds, no chrome. |

`frontend/package.json` dependencies are only `lucide-react 0.460.0`, `next 16.4.6`, `qrcode 1.5.4`, `react 19.3.1`, `react-dom 19.3.1`. There is no `family-chart`, no animation library and no gesture library. For comparison, the sibling project `dearguest/frontend` uses `framer-motion ^11`, and `nusantara-academy/web` uses next 16.4.6 with no animation library.

---

## 2. Architecture

### 2.1 Data in

- **Editor** (`app/trees/[treeId]/page.tsx:136-159`): `Promise.all([getTree, listPeople, listRelationships, listPeople(includeArchived), listChangeRequests(pending)])`. This fetches the whole tree. There is **no lazy loading**, although CLAUDE.md asks for "fetch the requested person's immediate family first, expand outward". **Pagination cap:** see finding 1. `api.listPeople` (`lib/api.ts:298-301`) and `api.listRelationships` (`:346-349`) are `.then(unwrap)`, and `unwrap` (`:139-142`) returns `data.results`, which is page 1 of 100. Other consumers have the same cap: `print/page.tsx:41-42`, `person/[id]/page.tsx:131`, `RelationshipCalculator.tsx:27`.
- **Pending proposals** become ghosts (`lib/proposals.ts:23-90`): `create_person` ops become people with **negative ids** (`ghostId`) and `_pending: crId`, and `create_relationship` ops become links with `_pending`. Other ops add `_pending_edits` counts. They are merged in `page.tsx:195-203` (`displayPeople`, `displayRels`). A pending *delete* or *archive* is not shown on the canvas; only the edit-count badge appears.
- **Share page** (`ShareView.tsx:57-81`): one unpaginated payload (`backend/people/views.py:645-694`). For living people, `birth_date`, `photo`, `notes`, `birth_place` and `domicile` are null (`PRIVATE_LIVING_FIELDS`, `serializers.py:21`). **Marriage `start_date`/`end_date` are also nulled when either spouse is living** (`views.py:666-671`). Consequences for layout:
  - Sibling order falls back from birth date to `birth_order` and then to id.
  - Remarriage order inside a couple block (`orderMembers` sorts by `start_date`) falls back to id.
  - So the share page can order siblings and spouses differently from the editor.
- **Input order matters:** the API returns people **sorted by name**. `computeTreeLayout` builds blocks in input order. For a 2-person block, `orderMembers` returns members unchanged (`tree-layout.ts:174`), so **who stands left and who stands right in a couple is alphabetical** (Darmo left of Siti, but "G1 Istri" left of "G1 Putra"). Root families are also first visited in that order (`:300-301`). The pedigree uses father-left/mother-right; the main tree has no such convention.

### 2.2 View modes and the visible set (TreeView)

`FocusMode = "lineage" | "all" | "ancestors" | "descendants"` (`TreeView.tsx:58`). The default is `"lineage"` when `chrome` is on, else `"all"` (`:164`). The switcher (`:1042-1068`) is a `role="radiogroup"` top-left with id labels **"Garis keturunan" · "Semua" · "Leluhur" · "Keturunan"** (en: "Family line · Everyone · Ancestors · Descendants"). "Leluhur" and "Keturunan" are disabled until someone is selected (`:1055`).

- **Garis keturunan** (`lineage.ts:93-100` `lineageSet`): the root couple, the ancestors of the root and all its spouses, every descendant, and the spouses of all of those. Spouses' own parents and siblings are excluded and are counted as badges.
  - The root is `lineageRoot` (localStorage `silsilah_line_${treeId}`, `:62-70`, `:221-232`) ?? `mainRootId` (owner-pinned `tree.main_root`) ?? `defaultRoot` (`lineage.ts:77-80`).
  - `defaultRoot` picks the parentless person (id > 0) whose **couple** (them + all spouses) heads the most descendants. Ties go to the earliest `birth_date`, then the lowest id (`pickRoot`, `:58-74`). **Bug:** because the spouses' descendants are counted, a married-in person with two marriages can outscore the real founders. Harness scenario 03 opens on **"Garis keturunan Nadia"** (Ahmad's ex-wife). In a tie the earlier-born founder wins, so scenario 16 opens on the *in-law* family **"Garis keturunan Pak Karim"** and the blood line becomes a "+4" badge on Ahmad.
- **Family badge "+N"** (`foldedFamilies`, `lineage.ts:108-126`): for each visible person, the number of hidden people reachable without passing through anyone visible. It is drawn as `.tree-node-family` (top-left of the card, `globals.css:2479-2485`) with the title "Lihat keluarga {name} (N)". Clicking it switches to that person's own line via `rootFor` (`TreeView.tsx:715-726`), and a "← Kembali ke {name}" trail appears in the line bar (`:1070-1084`). "{n} belum terhubung · lihat semua" counts people not reachable at all.
- **Semua**: everyone.
- **Leluhur**: `focusSet` = the active person, their ancestors and all their spouses (`:243-259`), laid out by `computePedigreeLayout(visiblePeople, visibleRels, active)` (`:378-384`). Nothing folds (`pedigree` at `:266`).
- **Keturunan**: the active person, their descendants and the spouses of those, laid out by `computeTreeLayout`. Auto-fold applies.
- Picking someone outside the current line (search, relative chip) switches to their line (`:236-241`).

### 2.3 Folding

- **Auto-fold** (`:281-331`) runs only if `chrome && viewW && !pedigree && baseWidth > viewW * 1.5`, where `baseWidth` is a full `computeTreeLayout` of the visible set (`:271-277`).
  - `keep` = the anchor (`mainId ?? root`), its ancestors and their spouses.
  - Candidates are people with visible children, one per couple, with born-in members first (`:308-315`).
  - It folds whole generation levels from the deepest up, **only levels ≥ 2** (`:319`). After each level it re-runs `computeTreeLayout` and stops once width ≤ 1.5 × viewW.
  - Consequences:
    - (a) Founders and their children never fold, so a wide founder family can never fit a phone.
    - (b) It costs up to `levels + 2` layout runs.
    - (c) `keep` ignores the selected or just-added person (finding 6).
- **Manual folds**: `toggleCollapse` (`:470-477`) writes a `Set<number>` to localStorage `${rootStorageKey}:folds` (`:72-90`). From then on auto-fold is ignored for that tree (`collapsed = manualFolds ?? autoFolded`, `:332`). "Ciutkan semua / Perluas semua" (`:1092-1101`) folds every parent or clears all folds.
- **Hidden set** (`hiddenFor`, `:97-121`): a person is hidden when *all* their parents are "closed" (collapsed, hidden, or married to a collapsed person), or when they have no parents and all their spouses are hidden.
- **Fold pill** (`foldPills`, `:388-406`; markup `:1004-1022`; CSS `globals.css:2692-2695`) reads "{n} anak ▾" (`tree.foldedKids`) with the title "Tampilkan {n} keturunan". It sits under the couple line (or the lone parent) at `y = card bottom + 12`. Style: 26px high pill, gold (`--gold-100` fill, `--gold-border`), plus a 12px dashed connector (`::before`).
- **Per-card toggle**: the "−" button at the card's bottom centre (`.tree-node-toggle`, 28px hit area around a 20px pill, `globals.css:733-766`) appears only while the family is open (`TreeCard showToggle`, `:1299`). The `+{hiddenCount}` branch of that button is dead code, because `showToggle` is false whenever collapsed (`:1299-1300, 1358`).

### 2.4 `computeTreeLayout` step by step (`tree-layout.ts:78-621`)

Constants (`:4-12`): `NODE_W 184`, `NODE_H 64`, `COUPLE_GAP 14` (between spouses), `BLOCK_GAP 34` (between siblings), `FAMILY_GAP 64` (between families), `ROW_GAP 72` (between generations), `LANE_GAP 14` (extra height per extra bar lane), `BAR_CLEARANCE 24`, `PAD 48`.

1. **Adjacency** (`:82-96`): `childrenOf`, `parentsOf`, `spousesOf`. Edges to people not in the input are dropped. This is how folding and filters work: the layout simply never sees hidden people.
2. **Generations** (`:101-143`).
   - `baseGen` = the longest path from any ancestor (memoised DFS; a cycle guard returns 0).
   - Then, **for at most 10 passes**: both spouses are set to the max of the two generations, and every child is pushed to `gen(parent) + 1`.
   - Parents are never pulled down. A parentless in-law parent therefore stays at generation 0, the founders' row. This loop does not always converge (section 4.4).
3. **Blocks** (`:145-202`): union-find of spouses **on the same generation** (`:158`). A block is a couple, a remarriage chain, or a polygamous hub.
   - `orderMembers` (`:173-195`), for blocks of more than 2: walk a path starting from the end whose marriage began first (`marriedOn` = spouse `start_date`, `:161-163`), then **append whoever the path missed** (`:193`). A path can only keep two spouses next to the hub; the rest are appended at the end.
   - Blocks of 2 or fewer keep input (alphabetical) order.
4. **Block graph** (`:204-213`): `blockChildren` and `blockParents` between blocks.
5. **Families** (`:215-237`): `familyKey(m)` = the sorted ids of *all* of m's parents joined by "+". A child with 4 parent edges is one family with 4 parents. `primaryFamily` (`:225-232`): a couple whose two spouses both have parents in view belongs to two families and "stands with the bigger one". `gapBetween` gives 34px within a family and 64px between families.
6. **Rows and initial order** (`:239-301`): DFS from parentless blocks, with children ordered by `orderSiblings`.
   - `orderSiblings` (`:254-276`) first groups children by which couple in the parent block they belong to (`coupleKey` = mean index of their parents in the parent block).
   - Within each group, `inMarriage` (`:279-293`) places children with a `birth_order` in the Nth slot, and the rest by `birth_date` (unknown dates "~" last), then by id.
   - `parentBlockOf(m)` uses **only the first parent** (`ps[0]`, `:250-253`).
7. **Crossing reduction** (`:303-322`): 8 alternating up/down barycenter sorts. Then a "put siblings back in birth order" pass (`:323-348`), a "keep each family's children together" pass with the special case "a couple joining two families" (`:349-396`), and finally "parentless couples move above their children" (`:398-414`).
   - The two-family case puts the spouse's family beside the couple. When the home child has a birth order or date ("birth order wins"), the spouse's family goes on the side nearer the couple's slot, "even if a line crosses" (`:377-389`). **The two members of the couple are never swapped**, so the spouse is often on the wrong side of their own family (scenario 15).
8. **X positions** (`:416-497`): initial packing with family gaps.
   - If **every** block has at most 1 parent block (`isForest`, `:448`), `tidyLayout` runs (Reingold–Tilford, below).
   - Otherwise there are **70 iterations** in which each block moves halfway toward the mean of its parents' midpoint and its children's centres. Overlaps are then resolved per row by merging into clusters placed at their members' average desired position (`:464-496`), which has no left/right bias.
9. **Connectors** (`:499-600`).
   - Families are re-derived per child as `(parents)@childGen` (`:517-541`). The generation is part of the key, so a couple whose children sit on two rows gets two families.
   - `stemX`: if the two parents are **adjacent in the same block**, the stem leaves the middle of the couple line (`fromCouple`). Otherwise it is the **mean of the parents' card centres**, starting at the **bottom edge** of the parent row (`:527-533, 594`).
   - The bar spans from `stemX` to the outermost children's centres (`barLo`/`barHi`).
   - Adopted children are those with any `is_biological === false` edge from these parents (`:509-513, 538`).
10. **Lanes** (`:542-561`): within one generation gap, families whose stem would pierce another family's bar (`inside`) are processed first and take upper lanes. Each family takes the first lane with no other bar within 24px. Every extra lane adds 14px to that gap (`rowY`, `:562-564`), and lanes are centred vertically in the gap (`barY`, `:586`).
11. **Output**: `nodes` (shifted so min x/y = PAD), `couples` (every spouse pair present), `childLinks`, `families`, `width`, `height`.

### 2.5 `tidyLayout` (`:632-727`)

This is a Reingold–Tilford variant on blocks, used only when the whole visible graph is a forest. Each block's subtree is built from its children's contours. Sibling subtrees are pushed together until every row keeps 34px (the children's own row) or 64px (deeper rows). The block is then shifted so the average, over each couple in the block, of "couple stem minus middle of that couple's children" is zero. With remarriages this is a compromise: no single couple sits exactly over its own children. Roots are packed left to right with 64px between them. **This is the part that looks good today** (scenarios 1, 2, 8, 12, 13, 17).

### 2.6 `computePedigreeLayout` (`:746-904`) — Leluhur

- The focus person is at the bottom centre, the father's side on the left and the mother's on the right (`sides`, `:768-787`). Gender picks the side; unknown or duplicate genders fill whichever slot is free. **Only the first two parents are used** (`.slice(0, 2)`, `:769`), in relationship (DB) order.
- `maxDepth` = the deepest known ancestor (`:790-796`). Below that depth a missing parent pair becomes two placeholders: **"Ayah belum diisi" / "Ibu belum diisi"** (en "Father not added yet" / "Mother not added yet"), each with a **"+ Isi"** button (or a lock with "batas Gratis") (`TreeView.tsx:979-1003`; CSS `globals.css:2392-2397`). Placeholders are joined by a dashed "ghost couple" line, and their stem is dashed (`dashed: real.length === 0`).
- Subtrees are packed with 14px between spouses and 64px elsewhere. Each child sits under the middle of its parents' couple line (`:812-831`).
- **Pedigree collapse bug:** a `used` set stops re-expanding an ancestor (`:805`). Because positions are keyed by person (`p${id}`), the second occurrence **overwrites** the first position (`pos.set` in `place`, `:822-823`). The shared ancestor is drawn once on the second branch, and the first branch keeps a stem hanging from empty space (section 3, #15).

### 2.7 Rendering

- One `div.tree-world` carries `transform: translate(x,y) scale(k)` with `transform-origin: 0 0` (`TreeView.tsx:841-848`). Inside it are an `<svg class="tree-links">` sized `layout.width × layout.height` (`:849-929`) and absolutely-positioned HTML cards (`.tree-node-slot`, `left/top` in px, `:931-978`). There is no `foreignObject`; the comment at `:838-840` explains why.
- **Couple line** (`:855-875`): a straight `<line>` from the left card's right edge to the right card's left edge at mid-height (`y = a.y + 32`), `stroke: var(--link-couple)` (#c19a45 light, #b8954a dark), 2px (`globals.css:679`).
  - The same style is used for married, divorced and widowed couples (`end_reason`, `end_date` and `start_date` are not read anywhere in the renderer).
  - If the spouses are on different rows, the line is still drawn flat at the first spouse's height (it never reads `b.y`).
- **Family connector** (`:879-928`): one path = stem `M stemX stemY V barY` plus bar `M barStart barY H barEnd`. Each child gets a drop from the bar to the card top; the two outermost drops turn off the bar with an 8px quadratic corner (`r = 8`, `:887-912`). Style: `stroke: var(--link-parent)` (#c4bca9 light, #45534a dark), 1.5px (`globals.css:680`).
  - Adopted children get `stroke-dasharray: 4 4` on their **drop only** (`:2197`).
  - Pending links: amber `var(--pending)` with `5 4` dashes (`:2195`).
  - Pedigree ghosts: `4 4` dashes at 0.7 opacity (`:2397`).
- **Card** (`TreeCard`, `:1240-1363`; CSS `globals.css:689-778`):
  - 184×64px, `border-radius: var(--r)` = 12px, white surface, 1px `--border` (#e6e2d8), `--shadow-sm`, padding `0 .75rem 0 .6rem`, gap .6rem.
  - Avatar: 38px circle tinted by gender (`--person-male #3f7d68`, `--person-female #b0664c`, `--person-neutral #7d786c`; ring 1.5px at 45 %). A photo becomes a 44px rounded square (radius 8).
  - Name: `--t-sm` (13px), weight 600, 2-line clamp. Sublabel: `--t-xs` (12px), muted, tabular numbers, e.g. "Mbah Uti · ± 1943 – 2020". On the share page a living person shows "Masih hidup"; a pending person shows "Menunggu persetujuan".
  - States:
    - `.deceased`: `--surface-2` background, dashed `--border-strong` border, avatar `saturate(.35)`.
    - `.selected`: `--forest-500` border plus a 3px ring at 22 %.
    - `.dimmed`: opacity .32.
    - `.pending`: amber tint, 1.5px dashed amber border.
    - `.founder` (share page only): 2px `--gold-400` ring.
  - Hover: `--border-strong` border and `--shadow`.
  - The card shows `p.name`, not `fullName` (titles like "H." or "S.Pd." are not shown).
- **Add handles** (`AddHandles`, `:1194-1234`; CSS `:2378-2401`):
  - One row under the **selected** card (`top: calc(100% + 14px)`, or `+44px` under a fold pill) with three pills: **"+ Orang Tua" "+ Pasangan" "+ Anak"**. The labels are `kind.*` = "orang tua/pasangan/anak", and `text-transform: capitalize` turns "orang tua" into "Orang Tua".
  - The pills are 24px high (32px for coarse pointers), deep green fill. A locked pill turns gold with a lock and "· batas Gratis".
  - There is **no "+ Saudara"** handle, although AddRelativeForm supports `kind: "sibling"`.
  - The handles sit in the 72px gap and can cover the selected family's stem and bar.
- **Canvas chrome** (`.tree-float`, `globals.css:579-594`): white at 94 %, 8px blur, radius 12, `--shadow-sm`.
  - Focus switcher: top-left 14px.
  - Line bar: `top: 58px`.
  - Controls: bottom-right, offset by the docked panel or bottom sheet. They are "Ciutkan/Perluas semua", "−", zoom %, "+", "Sesuaikan layar", "Kembali ke leluhur" (share only) and "Pintasan keyboard" (hidden at ≤820px).
  - Minimap: bottom-left, 168×108.
  - Canvas background: `--bg` #f6f5f0 with a 1px dot grid every 20px (`--canvas-dot`, `globals.css:1392-1398`).
- **Share-only extras**:
  - Generation labels: Roman numerals plus the median birth decade ("1960-an") in a left strip 52px wide. They are shown only while rows are at least 40px apart on screen (`:1026-1040`; CSS `:2574-2582`).
  - A ring on the founding couple.
  - A one-time staged reveal (2.12).

### 2.8 Camera

- Transform state: `tf = {x, y, k}` in React state (`:155`). `MIN_K 0.15`, `MAX_K 2.4` (`:123-124`).
- Buttons zoom by ×1.25 around the viewport centre, animated (`zoomBy`, `:555-565`).
- Wheel (`:655-674`): each event zooms ×1.12 or ÷1.12 around the cursor, whatever the delta. ctrl-wheel (trackpad pinch) uses `exp(-deltaY * 0.01)`. **A two-finger trackpad scroll zooms instead of panning** (dozens of events per gesture hit MAX_K).
- Drag to pan (`:677-702`): pointer capture after more than 4px of movement, so clicks still reach cards. **One pointer only**; a second finger overwrites `drag.current`, so there is no pinch, and two-finger panning on a phone jumps.
- `fitAll(smooth)` (`:497-511`): k = min(fit, 1) clamped to [0.15, 2.4]. Horizontally centred; `y = min(max(24, centred), chrome ? 112 : 48)`.
- `frameApp` (`:535-545`): if fit ≥ 0.6, fit all; otherwise k = 0.65 with the root couple centred near y = 112. `frameShare` (`:515-530`): a deep-linked person at k = max(fit, 0.8); else fit all if fit ≥ 0.5; else the founders at 0.62.
- The frame effect runs on `[people, relationships, viewW, viewH]` (`:549-553`), **so every data reload re-frames**, not animated. A second effect fits all, animated, on `[focusMode, root]` (`:637-640`). On the editor's first load both fire in one commit (people and root change together, because TreeView mounts empty while loading — `page.tsx:693-729` renders it before `loaded`). React runs them in order, so **fitAll overrides frameApp's "readable founders" framing**. This is likely; verify in a browser.
- `centerOn` (`:589-604`) keeps the zoom (at least 0.45) and puts the card at `viewH / 2.3`. Every card click recentres (`select` with `center: true`, `:704-712`). Keyboard steps only `ensureVisible` (32px margin, `:607-619`).
- Minimap (`:572-586, 1145-1185`): only when `chrome && nodes > 10 && size.w > 640`, so **never on phones**. Cards are gender-coloured rects at opacity .5, the active one at 1. The viewport is drawn as a gold rect. Click or drag on it pans there.

### 2.9 Selection, hover, paths

- `active` (the selected person) syncs with `selectedId` and `mainId` (`:621-633`).
- Hover (`:461-468`): person plus parents, children and spouses. Every other card dims to .32, every other link to .2, and related links turn `--link-hi` at 2.25px (`globals.css:683-686`). It is driven by `onMouseEnter`/`onMouseLeave` on each card slot (`:941-942`). React's mouse-enter also fires on touch taps through compatibility mouse events, so on phones a tap probably dims the tree until the next tap elsewhere (verify on a device).
- Selection path (`selPath`, `:813-822`): only *immediate* links of the selected person get `.sel` (green, 2.25px), and only when nothing is hovered. There is no full-lineage path highlight (selected → root, or between two people). The relationship calculator exists separately (`components/relationship-calculator`).

### 2.10 Keyboard and accessibility

- Roving tabindex: the active card, else the first (`:812`).
- On a card: ↑ goes to the nearest-x visible parent, ↓ to the nearest-x child, ←/→ to the row neighbour by x (any person, not just siblings). Enter or Space selects; Shift+Enter opens the profile (`:766-792`).
- On the canvas: `+`/`=` zoom in, `-`/`_` zoom out, `0` fits, `Esc` closes the shortcuts popover (`:794-808`). The popover lists ⌘K search, which is handled by the page.
- Cards are `role="button"` with `aria-pressed` and `aria-label` = "name, sublabel". The canvas is `role="group"` with the label "Pohon keluarga".
- The family badge and the fold toggle have `tabIndex=-1`, so they cannot be reached by keyboard. Fold pills and add handles are buttons and are reachable.
- There is no live region announcing the selection, and relationships are never announced.

### 2.11 Re-render triggers and cost

- **Memoised work** (re-runs only when inputs change): `familyGraph`, `lineage`, `folded`, `focusSet`, `baseVisible`, `baseWidth` (one layout), `autoFolded` (up to `levels` layouts), `hidden`, `layout` (one layout), `foldPills`, `genRows`.
  - Inputs that trigger it: data reload, `viewW` (ResizeObserver: panel open/close, window resize, phone rotation), mode, root, `mainId` (search/centre ⇒ new anchor ⇒ fold recompute), folds, and `active` in Leluhur (the pedigree is re-rooted on every click).
- **Not memoised:** all JSX for cards, links, pills, placeholders and minimap. `TreeCard` is not `React.memo`. Every `setTf` (each pointermove while panning, each wheel event), every `setHoverId`, `setActive` and `setAnimate` re-renders every element.
  - At 600 people in "Semua": 601 cards + 279 couple lines + 171 family paths + 321 drops + 601 minimap rects = **1,973 elements per pan frame**.
  - In the default line view with auto-fold the visible set is far smaller (82 of 601 in the harness tree).
- **Layout cost** (Node 25 on Apple silicon; expect 3–6× slower on mid-range Android):

  | Tree | `computeTreeLayout` |
  |---|---|
  | 10–17 people | 0.1–3 ms |
  | 46 people, 9 generations | 2.7–4.5 ms |
  | 601 people | 48–60 ms |

  The 601-person lineage pipeline ran 6 layout calls in 18–50 ms.
  - O(n²)-ish hot spots: `blockFamilies` recomputed many times (`familyKey` sorts the parents each time, `:216-221`); `order.findIndex` and `splice` in loops (`:366-394`); `slots.includes` (`:333`); cluster merging copies arrays on every merge (`:484-489`), 70 times; `inside()` called inside the sort comparator (`:549-553`).

### 2.12 What animates today

| What | How | Where |
|---|---|---|
| Programmatic camera moves (fit, zoom buttons, centre on a person) | CSS `transition: transform 0.45s cubic-bezier(0.16,1,0.3,1)` on the world, only when `animate` is true. Pan and wheel are not animated. | `TreeView.tsx:846` |
| Link highlight and dim | opacity and stroke 0.15s `--ease` | `globals.css:679-680` |
| Card hover, select, dim | box-shadow, border-color, background 0.15s; opacity 0.18s | `:689-706` |
| Fold toggle hover | background and border 0.15s; `:active` scale .95 | `:760-766` |
| Fold pill press | `:active` scale .97 | `:2694` |
| Shortcuts popover | `menuIn` 0.14s (scale .97 → 1, translateY −2px) | `:640, 1649` |
| Share reveal (once, 1.6s) | `genIn` 0.42s: card slots rise 8px and fade in, delayed 110ms × row. `linkDraw` 0.4s on `.link-parent` (`pathLength=1`, dash draw), delayed 110ms × row − 60ms. **Couple lines are not drawn in.** Only with `prefers-reduced-motion: no-preference`. | `:2586-2600`, `TreeView.tsx:441-446, 885-886, 901, 918` |
| Share cover | `coverIn` 0.5s, `coverOut` 0.38s (fade + scale 1.02) | `:2611-2620` |
| Reduced motion | global kill switch: all animation and transition durations 0.001ms | `:557-559` |

**Nothing animates when the layout changes.** Folding and unfolding, adding or removing a person, switching modes or lines, and approving a proposal all make cards jump instantly to new `left`/`top` values (cards are positioned with `left`/`top`, not transforms) and redraw links instantly. Only the camera eases, and only for programmatic moves. In "Semua", one added child moves almost every card (section 4.3), so this is the most visible "jank" in the editor.

### 2.13 Divergences from CLAUDE.md

- "Tree rendering: `family-chart` … don't build a layout engine from scratch": the code is fully custom. Recommendation: keep the custom engine (it is integrated with lineage, folding, pedigree and ghosts) but update CLAUDE.md.
- "Tree view should lazy-load …": not implemented. The whole tree is fetched, and capped at 100 by pagination.
- The rules CLAUDE.md describes (families, stem/bar/drops, lanes, 34/64px, tidyLayout for forests, computePedigreeLayout, "N anak" folding over 1.5×, the top two generations and the centred person's line never folding, in-laws folding with their partner, localStorage folds) **match the code**, except that "the centred person's line" in practice means `mainId ?? root`, not the selected person.

---

## 3. Family structures, one by one

Legend: ✓ renders correctly and clearly · ◐ correct but ambiguous or cluttered · ✗ wrong or misleading.
"Semua" = whole tree; "Garis" = the default family-line view; "Leluhur" = pedigree. Harness ids refer to `scenarios.mjs`.

### 1. Monogamous couple with children — ✓
- Path: one 2-member block, a single family with `fromCouple`, and the stem from the couple-line middle (`:527-533`). In a forest, `tidyLayout` puts the couple exactly over the middle of the children.
- Harness 01: no issues in Semua or Garis.
- Remaining gaps: spouse left/right is alphabetical, not husband-left (`:174` + API name order); marriage date and status are not drawn.

### 2. Remarriage after a spouse died (widower or widow) — ✓ for 2 marriages, ✗ from the 3rd
- Path: block [W1, H, W2] ordered by marriage `start_date` (`orderMembers`, `:179-192`). Children are grouped per couple, left to right (`coupleKey`, `:263-275`), with birth order counted across marriages (`before`, `:279-291`). Two stems leave the two couple lines.
- Harness 02: no issues.
- **Third marriage (harness 02b, `threemar.mjs`):**
  - Order: [Sri (alm.), Darmo, Tini (alm.), Yati]. "Darmo–Yati runs behind Tini (alm.)".
  - "[Darmo + Yati]: stem drops from under Tini (alm.), who is not a parent". Yati's children read as the late second wife's.
- Missing cues:
  - Which marriage ended by death: `end_reason` is unused; only the deceased spouse's dashed card hints at it.
  - Marriage order: no "1", "2" badges.
- Share page: marriage dates of living spouses are redacted, so the order inside the block can fall back to id order.

### 3. Divorce, then both ex-spouses remarry with more children (blended) — ◐
- Path: a chain block [Lestari, Surya, Nadia, Ahmad, Rina]. A path is fine for `orderMembers`, and each couple's children hang from their own couple line.
- Harness 03:
  - "bars of [Nadia+Ahmad] and [Ahmad+Rina] overlap in x, 14px apart (lanes)".
  - "[Ahmad + Rina]: sibling bar spans over Citra".
  - The same happens on the Surya side.
  - Five couples' children have to share the space under a 5-card chain, so bars stack in lanes 14px apart and run over half-siblings.
- Divorce is not shown: the Ahmad–Nadia line looks exactly like a current marriage.
- Step-siblings (Fani/Gilang vs Eka) are only implied.
- **Default line bug:** the tree opens on "Garis keturunan Nadia" (the married-in ex-wife), because `pickRoot` counts Nadia + Ahmad + Surya's descendants (`lineage.ts:62-63`). Darmo/Siti get "+1" badges.

### 4. Polygamy (one husband, 2–4 concurrent wives, children per wife, plus a wife's child from an earlier husband) — ✓ with 2 wives, ✗ with 3+
- Two wives (harness 04b): [Aminah, Umar, Khadijah] and no issues.
- Four wives plus Khadijah's earlier husband Salim (harness 04, screenshot `04-polygamy-4-wives-all.png`):
  - Row order: [Salim (alm.), Khadijah, Haji Umar, Aminah, Fatimah, Zainab].
  - `orderMembers` walks Salim → Khadijah → Umar → Aminah, then appends Fatimah and Zainab (`:193`).
  - "line Haji Umar–Fatimah runs behind Aminah" and "line Haji Umar–Zainab runs behind Aminah, Fatimah". The visible gold segments read as **Aminah–Fatimah** and **Fatimah–Zainab** marriages.
  - "[Haji Umar + Fatimah]: stem drops from under Aminah" (Faisal reads as Aminah's son). Zaki and Zahra (Zainab's) drop from under Fatimah's card (x=1117).
  - "children centred 440px away from the parents' stem (bar 549px long)".
  - Umar's sister Halimah ends up at the far right of the row.
- The child Rahmat (Salim + Khadijah) renders correctly, with Salim dashed as deceased.
- Garis view: identical problems, since all wives are spouses in the line.
- **Editor trap (harness 04c):** adding a child from Umar's card pre-ticks *both* wives under "Juga anak dari" (`AddRelativeForm.tsx:70`). A hurried user creates a child with 3 parents, which hits structure 10's failure: "[Aminah + Haji Umar + Khadijah] is one family with 3 parents", and the stem starts under a card with no couple line.

### 5. Turun ranjang (widower marries his late wife's sister) — ◐ in Garis, ✗ in Semua
- Path: block [Sri (alm.), Karta, Ani]. Sri and Ani both belong to Wiro+Sumi's family, Karta to Joyo+Painem's. The block has two parent blocks, so it is not a forest and barycenter is used.
- Semua (harness 05, screenshot):
  - Wiro's bar (Sri…Tono) and Joyo's bar (Karta…Karti) overlap over 4 cards.
  - "drop [Mbah Wiro+Mbah Sumi]→Ani crosses the sibling bar of [Mbah Joyo+Mbah Painem]", and the same for Tono.
  - Karti stands far right, separated from her brother Karta by Ani and Tono ("Tono … stands between these siblings").
  - Birth order is broken: "Sri, Ani, Tono; expected Sri, Tono, Ani". Some of this is inherent: Sri and Ani must flank Karta.
- Garis (root Mbah Wiro): Karta's family becomes a "+3" badge. Clean apart from the birth-order trade-off.
- There is no cue that the second wife is the first wife's sister. That is right: it follows from the data.

### 6. Two brothers marry two sisters — ✓ in Garis, ✗ in Semua
- Semua (harness 06, screenshot):
  - Row: [Fitri, Andi, Dina, Bambang, Eva, Cahyo]. Fitri, the youngest Rusli daughter, is placed first: "Fitri, Dina, Eva; expected Dina, Eva, Fitri".
  - "stem of [Pak Hadi+Bu Hadi] crosses the sibling bar of [Pak Rusli+Bu Rusli]".
  - "drop …→Dina crosses the sibling bar of [Pak Hadi+Bu Hadi]", and the same for Eva.
  - The result is a lattice of two bars 14px apart across the whole row.
- `primaryFamily` and "couple joining two families" handle only **one** couple per other family (`moved` set, `:365-371`).
- Garis (root Pak Rusli, an arbitrary tie-break by birth date): Andi and Bambang carry "+3" badges. Clean.

### 7. Unmarried parents (two parents, no spouse edge) — ✗
- Path: the parents are separate blocks, so `adjacent` is false and the stem goes from the mean of their centres at the bottom edge (`:527-533`). Maya has no parents and no spouse edge, so she gets generation 0 and **floats in the founders' row**. Spouse alignment does not apply to co-parents (`:129-143` only uses `spousePairs`).
- Harness 07 (screenshot): "[Maya + Rudi]: parents stand on rows 0 and 1; Maya gets no line to Kevin". The stem starts under Rudi's card (x=429), so Kevin reads as Rudi's son only, and Maya looks like an unrelated founder.
- Garis: Maya is not in `lineageSet` (she is neither a spouse nor a descendant), so Kevin gets a "+1" badge and hangs from Rudi's card bottom. Acceptable, but Maya is invisible.

### 8. A single known parent (father unknown), who later marries — ✓ / ◐
- Path: the family key is "Sari" alone, with the stem from Sari's card bottom centre. The Sari+Bowo children use a stem from the couple line 99px away. `orderSiblings` puts the single-parent child on Sari's side.
- Harness 08: no issues.
- Ambiguity: a casual reader can take Tika as Bowo's child. Two stems 99px apart are distinguishable but subtle. There is no "Ayah tidak diketahui" stub in the main tree (only Leluhur shows placeholders).

### 9. A person with no parents in the tree (married-in or root) — ✓
- A married-in spouse sits in their partner's block (harness 09, no issues).
- Garis: unconnected people are counted, as "{n} belum terhubung · lihat semua" (3 in harness 09).
- Semua: a lone or unconnected person or couple is placed in **row 0** beside the founders, regardless of age. A disconnected cluster shows no "not connected" cue.

### 10. Adopted child whose biological parents are also in the tree — ✗
- Path: Citra has 4 parent edges (Dewi, Joko biological; Ahmad, Nur adoptive). `familyKey` gives one family "Ahmad+Nur+Dewi+Joko" (`:216-219, 521`), so `adjacent` is false (it needs exactly 2 parents). The stem goes from the mean of 4 centres and starts at the bottom edge. `adopted` is true because one edge is non-biological (`:538`), so **the whole drop is dashed**.
- Harness 10 (screenshot):
  - "[Ahmad + Nur + Dewi + Joko] is one family with 4 parents".
  - "no couple line joins these parents; the stem starts at the bottom edge between/under cards (x=447)".
  - Visually Citra hangs from the gap between Nur's and Dewi's cards: a child of nobody.
- Leluhur: `sides` keeps only the first 2 parent edges in DB order (`:769`), so one couple disappears, or a cross pair (e.g. Dewi + Ahmad) is drawn as a couple.
- Siblings: `share-family.ts:66` (`shared >= 2 && myParents.length >= 2`) misclassifies full and half siblings when 4 parents exist.

### 11. Foster or raised child (bio parents unknown); a single foster mother — ◐
- Data model: only `is_biological: false` exists, so foster (*anak asuh*), adopted (*anak angkat*) and guardian cannot be told apart.
- Path: a normal family, with a dashed drop for that child (`globals.css:2197`).
- Harness 11: no layout issues. The only cue is a 4-4 dashed drop, with no label or legend. It is easy to miss at 1.5px in light grey #c4bca9.
- The main add flow (`AddRelativeForm`) cannot create a non-biological child at all. Only "Hubungkan dua orang" (`RelationshipForm.tsx:64`) has the toggle.

### 12. Step-child (spouse's child, no parent edge to the step-parent) — ✓ / ◐
- Path: like #8. The wife's single-parent family hangs from her card bottom; the joint children hang from the couple line.
- Harness 12: no issues.
- Garis: Rina's prior child is outside the line, so Rina gets "+1".
- No "anak tiri" cue (correct: it is derived, not stored).

### 13. Twins and triplets, and birth order — ✓ for same dates, ✗ for equal `birth_order`
- Same `birth_date`: ordered by id, so twins and triplets are adjacent (harness 13, no issues). An undated child goes last; an explicit "anak ke-7" takes slot 7.
- **Bug:** equal `birth_order` values (twins both "anak ke-2"), harness 13b: "Sulung (ke-1), Kembar X (ke-2), Bungsu (ke-3), Kembar Y (ke-2)". The splice in `inMarriage` (`:290-291`) inserts each numbered child at `birth_order − 1` as the list grows, so the second ke-2 lands after ke-3 (or before X, depending on later passes).
- There is no twin cue (a shared fork or V-drop, or a "kembar" chip) and no "anak ke-N" on the card.

### 14. A child who died in infancy — ◐
- The card is full size, dashed and greyed (`.deceased`), with the sublabel "1962 – 1962". Harness 14: no issues.
- There is no compact treatment, so infant deaths take as much width as adults in large families.
- The no-symbol policy (`TreeView.tsx:1374-1376`, "Deceased people are told apart by the card's colour, not a symbol or a religious phrase") is a good cultural choice; keep it.

### 15. Cousin marriage (pedigree collapse) — ✗ in Semua, ✗ in Leluhur
- Semua (harness 15, screenshot):
  - Row: [Bayu, Ali, Bunga, Arif]. Bayu (Sumarni+Harjo's son) stands under **Slamet**, and Arif (Slamet+Wulan's son) under **Harjo**.
  - The two bars cross in an X: "stem of [Slamet+Wulan] crosses the sibling bar of [Sumarni+Harjo]"; "children centred 317px away from the parents' stem (bar 525px long)" for both.
  - Cause: the "couple joining two families" logic places the spouse's family on the side nearer the couple's slot (`:383-387`) but never **flips the couple** so that Bunga faces her own family. The ideal order is Arif, Ali | Bunga, Bayu, with zero crossings.
- Leluhur of Cinta (screenshot `15-cousin-marriage-pedigree.png`):
  - "stem to Slamet at x=140 but its parents Mbah Kakung + Mbah Putri stand at x=1287–1669".
  - The shared great-grandparents are drawn once on Sumarni's side, and Slamet's stem hangs from empty space (`used` + `pos` overwrite, `:805, 822-823`).
  - Long couple lines (Ali–Bunga 708px) are normal for a pedigree.
- Variant 15b (a man marries his cousin's daughter, harness 15b, screenshot):
  - Ali is pushed from row 2 to row 3 to sit with Cici.
  - "[Slamet + Wulan] → Ali: children are 2 rows below their parents; the stem crosses 1 row(s)", and "stem passes through Arif's card". The line disappears behind Arif and comes out under him, so **Ali reads as Arif's son**.

### 16. Married-in spouse whose own parents and siblings are in the tree — ✓ in Garis, ◐ in Semua, ✗ when the spouse is generation ≥ 2
- Garis: Nur's family folds into a badge. But in a tie the in-law family can become the **main line** (harness 16 opens on "Garis keturunan Pak Karim", with "+4" on Ahmad).
- Semua (generation 1, harness 16): Nur stands at the edge of her siblings next to Ahmad.
  - "drop [Bu Karim+Pak Karim]→Nur crosses the sibling bar of [Darmo+Siti]".
  - Birth order: "Nadia, Nanda, Nur; expected Nadia, Nur, Nanda".
- **Deeper generations (harness 18, screenshot `18-deep-lineage-all.png`):** parentless *besan* go to the **top row**.
  - "[G3 Besan + G3 Besan Ibu] → G3 Istri: children are 3 rows below".
  - "[G6 Besan …] → G6 Istri: 6 rows below; stem passes through G3 Istri's, G4 Putra's, G5 Putri's card".
  - The in-law wife reads as G5 Putri's daughter.
  - The whole tree also falls into barycenter mode and becomes a diagonal staircase 2,525px wide for 46 people.

### 17. Very wide family (12 children, each with spouse and 2–3 children) — ✓ on desktop, ✗ on phones
- Tidy forest, no issues (harness 17), **6,932px wide**.
- Phone (viewW 390, fold threshold 585px): nothing folds, because candidates are at level 1 and only levels ≥ 2 fold (`TreeView.tsx:319`). The opening frame is the founders at k = 0.65 (`:535-545`), and the rest is pan-only with no minimap and no pinch.

### 18. Deep lineage (8+ generations) — ✓ for a plain line, ✗ with in-laws (see #16)
- Height grows by 136px (64 + 72) per generation plus lanes. Rows are labelled I–IX on the share page.
- Phone: auto-fold reduced 3,323px to 2,757px with 11 folds and 9 layout calls.
- Deep trees expose the generation-alignment fragility (section 4.4).

### 19. Unknown gender (empty) — ✓
- Neutral avatar ring (`--person-neutral`) and the minimap rect class `genderless` (`people.ts:13-18`). Leluhur fills whichever side is free (`:778-782`). Harness 19: no issues. The product rule is male, female or empty; good.

### 20. Large tree (~600 people) — ✗ (data cap, Semua readability, performance)
- **Data:** in the editor, only the first 100 people (alphabetical) and 100 relationships (arbitrary) load (finding 1). The share page loads everything.
- Assuming the cap is lifted (harness `big.mjs`, 601 people, 899 relationships, 7 generations, 12 % of spouses with their own parents, 6 % remarriages, some polygamy, 2 % adoption):
  - **Semua:** 48–60 ms per layout; **42,959 × 1,494 px**. Issues: 505 stem-crosses-bar, 591 drop-crosses-bar, 293 bars-stacked, 145 children-far-from-parents, 129 bar-over-unrelated, 39 stem-through-card, 29 generation-skip. Even at MIN_K 0.15 the tree is 6.4k px on screen. The **print poster** uses this mode.
  - **Garis + auto-fold** (desktop viewW 1076, or phone 390): 6 layout calls, 18–50 ms. Base width 55,787px becomes 12,523px with **82 of 601 visible**, 90 folds, 13 pills and 29 family badges. It still does not fit (the founders' children's level never folds).
  - **Stability ("Semua", add 1 child, 8 samples):** 575–601 of 601 cards move, by a mean of 129–834px and a maximum of 2.9k–11.7k px. In Garis with auto-fold (120 people) most adds move nothing, but 1 in 6 moved 28 of 65 cards by a mean of 84px, and the auto-fold set changed (7 → 8) in 3 of 6 samples.
  - **DOM:** about 1,973 elements re-rendered per pan frame in Semua.

### Cross-cutting: what has no visual cue today

| Cue | Data available? | Drawn? |
|---|---|---|
| Divorced / widowed / current marriage | `end_reason`, `end_date`, `start_date` | No |
| Marriage order (1st, 2nd, 3rd spouse) | `start_date` (redacted on the share page for living spouses) | No |
| Adopted vs foster vs step | Only `is_biological` (boolean) | Dashed drop only; no label |
| Twins / triplets | Equal `birth_date` | No |
| Birth order "anak ke-N" | `birth_order` | Only as position |
| Unknown parent | Absence of an edge | Only in Leluhur ("Ayah belum diisi") |
| Married-in vs born-in | Derivable (no parents in line) | No (except the "+N" badge when the spouse's family exists) |
| Possible duplicate | `likelyDuplicates` | Panel only |
| Deceased | `is_living`, `death_date` | Dashed grey card (keep) |
| Pending proposal | `_pending`, `_pending_edits` | Amber ghost and badge (keep) |
| Claimed by a member ("Ini saya") | `claimed_by` | No |

---

## 4. Harness

### 4.1 Setup
- `tree-layout.ts`, `lineage.ts` and `types.ts` were copied unchanged to `.../harness/src/` and imported directly with `node` (v25 type stripping; all imports are type-only).
- `lib.mjs` holds:
  - a family DSL;
  - `analyze()`, a geometric checker: overlap, couple line behind cards, spouses on different rows, parents not joined or on different rows, stem from a non-parent, generation skip, stem or drop through a card, bar over unrelated cards, children far from the stem, siblings split, stem/drop crossing another bar, bars merging or stacking, birth order;
  - `treeViewPipeline()`, a port of TreeView's lineage + auto-fold + `hiddenFor` + fold pills;
  - `renderHTML()`, which mirrors TreeView's SVG and card drawing.
- People are fed **sorted by name**, as the API sends them (`IDORDER=1` switches to id order).
- Screenshots come from the Playwright headless Chromium already on the machine.

### 4.2 Results (Semua / Garis default view)

| Scenario | Semua issues | Garis (default) |
|---|---|---|
| 01 monogamous | none | none |
| 02 widower remarries (2 wives) | none | none |
| 02b three sequential marriages | couple-line-behind-cards, parents-not-joined, stem-from-nonparent | same |
| 03 divorce, both remarry | 2 bar-over-unrelated, 2 bars-stacked | same; **root = Nadia (married-in)** |
| 04 polygamy, 4 wives + earlier husband | 2 couple-line-behind-cards, 2 parents-not-joined, 1 stem-from-nonparent, 2 bar-over-unrelated, 2 children-far, 2 bars-stacked | same |
| 04b polygamy, 2 wives | none | none |
| 04c child linked to husband + both wives | more-than-two-parents, parents-not-joined | same |
| 05 turun ranjang | bar-over-unrelated, siblings-split, 2 drop-crosses-bar, bars-stacked, birth-order | birth-order only ("+3" badge on Karta) |
| 06 brothers marry sisters | stem-crosses-bar, 2 drop-crosses-bar, bars-stacked, birth-order | none ("+3" on Andi and Bambang) |
| 07 unmarried parents | parents-not-joined, **parents-different-rows** | none (Maya hidden, "+1" on Kevin) |
| 08 single known parent | none | none |
| 09 no parents / unconnected | none | none ("3 belum terhubung") |
| 10 adopted, bio parents in tree | more-than-two-parents (4), parents-not-joined | same |
| 11 foster / raised | none (dashed drop only) | none |
| 12 step-child | none | none |
| 13 twins, triplets, mixed | none | none |
| 13b equal birth_order | birth-order | birth-order |
| 14 infant death | none | none |
| 15 cousin marriage | 2 children-far, stem-crosses-bar, drop-crosses-bar, bars-stacked, birth-order | same. Leluhur: **stem detached** (shared ancestors drawn once) |
| 15b cross-generation marriage | generation-skip, stem-through-card | same. Leluhur: stem detached |
| 16 married-in with family | bars-stacked, drop-crosses-bar, birth-order | none, but **root = Pak Karim (in-law)** |
| 17 very wide (12 kids) | none (6,932px wide) | none; phone: 0 folds possible |
| 18 deep, in-law parents | 2 generation-skip, 3 stem-through-card, 2 children-far, crossings | none (besan become badges) |
| 19 unknown gender | none | none |
| 21 bio father + adoptive father | more-than-two-parents, parents-not-joined, parents-different-rows | none. Leluhur: adoptive father Ahmad **not drawn**; bio father and mother drawn as a couple |
| big (601 people) | 505 / 591 / 293 / 145 / 129 / 39 / 29 (see #20) | 82 visible of 601; 4 children-far, 1 bars-stacked |

### 4.3 Editor-flow experiments
- `newchild.mjs`: on a 120-person tree in Garis view with auto-fold on (desktop 1076 and phone 390), a **first child was added to 16 visible childless couples. In 13 of 16 cases, the new child was hidden right away behind a "1 anak" pill.** Their parents become fold candidates and `keep` only protects the anchor line (`TreeView.tsx:285-295`). The page then selects the new person (`page.tsx:1054-1058`), who is not on the canvas.
- Stability numbers are in #20.

### 4.4 Convergence (`converge.mjs`)
A 14-generation line named so that names sort bottom-first (the API sorts by name), where the gen-1 heir's second wife has 6 generations of ancestry. After the 10 fixed passes (`tree-layout.ts:130`):
- "D gen11 (row 16) and D gen11 istri (row 11) are spouses on different rows";
- "[D gen11 istri + D gen11]: children not below parents";
- the founders' stem crosses 5 rows.

### 4.5 Files
`out/*-all.html`, `*-lineage.html`, `*-pedigree.html` (all scenarios); `out/*.png` (04, 03, 05, 06, 07, 10, 13b, 15, 15-pedigree, 15b, 16, 18); `out/report.json`; `out/summary-console.txt`; `out/big-summary.txt`; `out/big-issues.txt`; `out/big-all.html`; `out/big-lineage-desktop.html`.

---

## 5. Improvement opportunities, ranked (with the code each one changes)

### P0 — correctness the user can see

1. **Load the whole tree** (or page through it).
   - Option A: `pagination_class = None` on `PersonViewSet` (`backend/people/views.py:84`) and `RelationshipViewSet` (`:203`) for `list`.
   - Option B: make `unwrap` in `frontend/lib/api.ts:139-142` follow `next` (an `unwrapAll`).
   - Add `ordering = ["id"]` to `Relationship.Meta` (`models.py:226`) for stable results.
   - Add a test with a 150-person tree.
2. **Polygamy and multiple marriages: a "hub" layout instead of a path.**
   - In `orderMembers` (`tree-layout.ts:173-195`), when a member has 3 or more spouses in the block, place the spouses **alternately on both sides** of the hub in marriage order: ①left, ②right, ③far-left, ④far-right. Draw non-adjacent couple lines as **arcs routed above the cards**, from the hub's top edge to the spouse's top edge, never through cards. Add a small numbered union badge (①②③) on each arc or line.
   - Put each union's stem on its own badge: replace the "mean of centres / bottom edge" rule at `:527-533, 594` with a `unionX/unionY` per couple.
   - Apply the same to sequential remarriages (02b).
   - Editor: in `AddRelativeForm.tsx:70`, **do not pre-tick every spouse**. Pre-tick only the current or most recent spouse (no `end_date`, latest `start_date`), or require a choice when there are 2 or more spouses ("Anak dari pernikahan dengan …").
3. **Model unions, not parent sets.** Replace `familyKey` = "all parents" (`:216-219`, drafts `:517-541`, and `parentBlockOf` using `ps[0]` at `:250-253`) with **unions**: a spouse pair, a co-parent pair (no spouse edge), or a single parent. A child can hang from one **primary** union (biological edges) and have **secondary** links (adoptive or foster edges) drawn as a dashed connector with a chip "angkat"/"asuh" from the other union's stem to the child's card side, never a 4-parent stem. In `computePedigreeLayout` choose the biological pair (`:769`), and offer "Garis angkat" as a toggle.
4. **Generation solver.** Replace the 10-pass loop (`:129-143`) with:
   - (a) longest-path layering;
   - (b) a fixed-point merge of spouse and **co-parent** pairs (unify by max, then propagate to descendants in topological order until stable — always terminates);
   - (c) **pull parentless ancestors down** to `min(gen(children)) − 1` (fixes *besan* in the top row and co-parents floating at row 0);
   - (d) where a spouse is still more than one row from a parent (cross-generation marriage), route the long parent edge as a **polyline through gaps** (Sugiyama dummy points in each crossed row) or attach the child to the parent with a "↗" reference chip, so **no stem ever passes behind a card**. Add a hard check in dev: no connector segment may intersect a card rectangle.
5. **Editor camera and fold behaviour** (`TreeView.tsx`):
   - Re-frame only on the first non-empty load or a tree switch, not on every `[people, relationships]` change (`:549-553`).
   - After an add (the page knows the new id, `page.tsx:1054-1058`), **pan smoothly to the new person** and highlight them.
   - Include the `active` person, their parents and any person created in this session in `keep` (`:285-295`).
   - Freeze auto-folds for the session unless the viewport class changes, so data edits never re-fold.
   - Fix the first-load race between `frameApp` and `fitAll(true)` (`:549-553` vs `:637-640`).

### P1 — clarity for every structure

6. **Per-component tidy layout instead of the global `isForest` switch** (`:448-452`). Lay out the bloodline forest tidily, as now. Attach each in-law family as a **satellite subtree** on the outer side of its married-in member: flip the couple so the spouse faces their family (`orderMembers` `:174`, two-family logic `:362-394`), and give the satellite bar its own lane. Keep the 70-iteration barycenter only as a last resort for real cycles (cousin marriage), and even then seed it from the tidy result. This removes the 43k-px or staircase output and makes adding a person stable.
7. **Couple semantics**:
   - Fixed sides: husband left, wife right (the pedigree convention), unless facing a family as in item 6.
   - Line style by `end_reason`: current = solid gold 2px; divorce = gold with a "//" break and a "cerai" chip on hover or selection; death = solid, muted, with a "wafat {year}" tooltip.
   - Marriage numbers when there are 2 or more spouses.
   - Unmarried co-parents get a thin dotted neutral connector (not gold). Renderer: `TreeView.tsx:855-875`; CSS `globals.css:679`.
8. **Child-link semantics**:
   - Dashed drop plus a small chip on the drop for adopted ("angkat"), foster ("asuh"), and later guardian. This needs a `kind` on parent_child edges (backend `Relationship`, `types.ts:110-123`, `changes.ts`, proposals).
   - A twin fork (one drop splitting in a V for the same `birth_date`).
   - An optional faint stub for an unknown parent in the main tree ("Ayah tidak diketahui").
   - Renderer: `:879-928`; layout: union output.
9. **Pedigree collapse** (`computePedigreeLayout` `:800-852`): keep the *first* placement. For later occurrences draw a compact **reference card** ("Mbah Kakung · lihat ↑") linked by a dotted line, or route a second connector to the single card. Never overwrite `pos` for an existing key.
10. **Birth order**: sort numbered siblings by `(birth_order, birth_date, id)` and merge stably (`inMarriage` `:279-293`). Show "anak ke-N" in the card sublabel or on hover. The share page lacks living birth dates, so `birth_order` matters more there.
11. **Main line choice** (`lineage.ts:58-80`): score only blood descendants of the candidate couple (do not add the descendants of a spouse's other marriages). Prefer the tree owner's claimed person's line (`tree.my_person`), then the earliest-created founder. Nudge the owner to pin it ("Jadikan garis keturunan utama", already there).
12. **Lanes and crossings**:
    - Raise `LANE_GAP` from 14 to about 20–24px and keep `BAR_CLEARANCE` at 24 or more (`:10-11`).
    - Draw a small **hop (bridge)** where a drop crosses another family's bar.
    - On hover or selection, colour the whole union connector (stem + bar + drops) and fade the rest (already partly done at `globals.css:683-686`).

### P2 — mobile, performance, motion

13. **Touch gestures** (`TreeView.tsx:655-702`): a two-pointer pinch with a midpoint anchor, momentum pan, double-tap zoom, and trackpad two-finger scroll = pan with ctrl/⌘ + wheel = zoom. Keep `touch-action: none` on the canvas only. Make the hint text true.
14. **Phone width strategy**:
    - Allow folding level 1 when still too wide (`:319`).
    - Add a **compact stacking** for childless leaf siblings (a vertical list under the bar), which cuts the width of wide families by about 80 %.
    - Show a mini overview on phones (a scrubber or a small minimap toggle; `:579`).
15. **Render performance**:
    - Keep `tf` in a ref and write `style.transform` in `requestAnimationFrame` (no React render per pan frame).
    - Wrap cards and links in `React.memo`.
    - Drive hover and selection with container data attributes and CSS instead of re-rendering every card (`:461-468, 822, 953`).
    - Cull cards and paths outside the viewport plus a margin when there are more than 200 nodes.
    - Draw the minimap once to a `<canvas>`.
    - Cache `blockFamilies`/`familyKey` and remove the quadratic loops (`:216-237, 333, 366-394, 484-489, 549-553`).
    - Compute `baseWidth` and `layout` once when no folding is needed (`:271-277` + `:378-384`).
16. **Hover only for mouse** (`:941-942`): use `onPointerEnter` with `e.pointerType === "mouse"`. On touch, selection is the highlight.
17. **Motion system for the tree** (needed for "good animation"):
    - Position cards with `transform: translate()` instead of `left/top` (`:935-940`).
    - Run a **FLIP** on every layout change: 300–360ms `cubic-bezier(0.16,1,0.3,1)`, a 12–20ms stagger by distance from the change.
    - Animate connectors by tweening the layout numbers (stemX, stemY, barY, barLo/barHi, child x/y) in one rAF loop that writes path `d` attributes directly. SVG `d` transitions are unreliable in Safari, so do not rely on CSS.
    - New person: grow from the "+ Anak" handle (scale .92→1, fade, one ring pulse on the card).
    - Fold: children collapse into the pill (scale and fade toward the pill origin, 220ms); unfold reverses with a stagger.
    - Mode switch: crossfade plus camera ease.
    - Share reveal: also draw couple lines.
    - Honour `prefers-reduced-motion` (already global at `globals.css:557-559`).
18. **Accessibility**:
    - A live region announcing "Dipilih: {name}, anak dari X & Y".
    - Make the family badge and the fold toggle keyboard-reachable (`tabIndex=-1` today, `:1331, 1351`).
    - Add `aria-describedby` with relationships.
    - Add Home/End or "P" (parent) and "S" (spouse) keys.
19. **Copy fixes**: `.tree-add-label { text-transform: capitalize }` gives "Orang Tua"; prefer sentence case "Orang tua" (`globals.css:2386`). Add a "+ Saudara" handle (AddRelativeForm supports it).

---

## 6. Keep (works today and should survive the redesign)

- **The custom engine and its data model coupling**: lineage view, family badges, pedigree with placeholders, ghosts for proposals, folding. Upgrade the algorithms; do not swap in `family-chart`.
- **One world transform** with the SVG connectors under the HTML cards (no `foreignObject`), `TreeView.tsx:838-848`.
- **Family connectors** (stem from the couple-line middle, bar spanning only that family's children, rounded 8px outer drops, lanes) and the 34px / 64px sibling vs family gaps.
- **`tidyLayout`** output for plain lines: each couple exactly over the middle of its children.
- **Garis keturunan by default**, the "+N" family badge with "Kembali ke {name}" trail, "{n} belum terhubung · lihat semua", and the owner-pinned main line.
- **Leluhur pedigree**: father left, mother right, balanced placeholders "Ayah belum diisi / Ibu belum diisi" with an in-place "+ Isi" and the plan lock "batas Gratis".
- **Birth-order semantics** ("anak ke-N" is a slot; per-marriage grouping; dates, then entry order).
- **Fold pills "N anak"** under the couple, per-viewer folds in localStorage, and auto-fold for very wide trees (refined as in section 5).
- **Add handles** under the selected card, with the limit explained in place (lock + "batas Gratis").
- **Pending proposals** as amber dashed ghosts, plus an edit-count badge.
- **Keyboard navigation** with a roving tab stop, and the shortcuts popover.
- **Share page**: Roman-numeral generation labels with decades ("1960-an"), the founders' gold ring, "Kembali ke leluhur", the staged reveal, and reduced-motion respect.
- **Calm cards**: gender only as the avatar ring; deceased shown by a dashed, greyed card **without religious symbols** (an explicit, culturally sensible choice); photo-forward 44px portrait tile; nickname first ("Mbah Uti · ± 1943 – 2020"); uncertain-date marks ±, <, >.
- **Minimap** with a draggable viewport (desktop).

---

## 7. Appendix

### 7.1 Exact canvas copy (id / en), from `lib/i18n.tsx`, `lib/i18n-collab.ts`, `lib/i18n-share.ts`

| Key | Indonesian | English |
|---|---|---|
| `lineage.mode` | "Garis keturunan" | "Family line" |
| `tree.everyone` | "Semua" | "Everyone" |
| `tree.ancestors` | "Leluhur" | "Ancestors" |
| `tree.descendants` | "Keturunan" | "Descendants" |
| `tree.focus` (aria) | "Fokus" | "Focus" |
| `lineage.of` | "Garis keturunan {name}" | "Line of {name}" |
| `lineage.back` | "Kembali ke {name}" | "Back to {name}" |
| `lineage.showFamily` | "Lihat keluarga {name}" | "Show {name}'s own family" |
| `lineage.unconnected` | "{n} belum terhubung · lihat semua" | "{n} not connected · show all" |
| `tree.foldedKids` / `tree.foldedKid` | "{n} anak" / "1 anak" | "{n} children" / "1 child" |
| `tree.foldedTitle` | "Tampilkan {n} keturunan" | "Show {n} descendants" |
| `tree.expand` / `tree.collapse` | "Perluas cabang" / "Ciutkan cabang" | "Expand branch" / "Collapse branch" |
| `tree.expandAll` / `tree.collapseAll` | "Perluas semua" / "Ciutkan semua" | "Expand all" / "Collapse all" |
| `tree.fatherMissing` / `tree.motherMissing` | "Ayah belum diisi" / "Ibu belum diisi" | "Father not added yet" / "Mother not added yet" |
| `tree.fillIn` | "Isi" | "Add" |
| `tree.lockedPlan` | "batas Gratis" | "Free plan limit" |
| `tree.fit` / `tree.zoomIn` / `tree.zoomOut` | "Sesuaikan layar" / "Perbesar" / "Perkecil" | "Fit to screen" / "Zoom in" / "Zoom out" |
| `tree.shortcuts` | "Pintasan keyboard" | "Keyboard shortcuts" |
| keys | "Orang tua / anak", "Generasi yang sama", "Pilih orang", "Buka profil", "Perbesar / perkecil / pas", "Cari orang" | — |
| `tree.hint` | "Seret untuk geser · gulir atau cubit untuk perbesar · klik ganda seseorang untuk membuka profilnya" (pinch does not work on touch today) | — |
| `tree.emptyPeople` | "Belum ada orang. Tambahkan seseorang untuk memulai pohon." | — |
| `tree.canvasLabel` | "Pohon keluarga" | — |
| Add handles (`kind.*`) | "orang tua", "pasangan", "anak" (shown capitalised) | — |
| Share | "Masih hidup" (`spub.living`), "Kembali ke leluhur" (`spub.home`) | — |
| Pending | "Menunggu persetujuan" (`proposals.pendingNode`) | — |
| Add form | "Juga anak dari" (`addrel.alsoChildOf`), all spouses pre-ticked | — |

### 7.2 Colour tokens used by the tree (`globals.css`)

| Token | Light | Dark |
|---|---|---|
| `--link-parent` | #c4bca9 | #45534a |
| `--link-couple` | #c19a45 | #b8954a |
| `--link-hi` | #1d7150 | #7cc6a1 |
| `--person-male` | #3f7d68 | #6fb39a |
| `--person-female` | #b0664c | #d99178 |
| `--person-neutral` | #7d786c | #9aa496 |
| `--forest-500` (selection) | #2c9068 | #5fb38a |
| `--gold-400` (founder ring) | #d8b566 | — |
| `--gold-100` / `--gold-border` (fold pill) | #f5ecd6 / #e8d9ad | — |
| `--pending` (ghosts) | #9a5a00 | #f0b45a |
| `--bg` | #f6f5f0 | #0f1411 |
| `--surface` | #ffffff | #171e1a |
| `--canvas-dot` | rgba(27,31,26,.08) | — |

- `--ease` = cubic-bezier(0.4,0,0.2,1); `--ease-out` = cubic-bezier(0.16,1,0.3,1).
- Radii: `--r` 12px (cards), `--r-sm` 8px.
- Type: `--t-sm` 13px (names), `--t-xs` 12px (sublabels, pills), `--t-2xs` 11px (badges).

### 7.3 Geometry constants
- Cards 184×64; couple gap 14; sibling gap 34; family gap 64; row gap 72; lane step 14; bar clearance 24; padding 48.
- Drop corner radius 8.
- Fold pill: 26px high, 12px below the parents' cards.
- Add-handle row: 14px below the card (44px under a fold pill).
- Zoom 0.15–2.4; button step ×1.25; wheel ×1.12; camera ease 450ms.
- Minimap 168×108 (desktop over 640px, more than 10 nodes).
- Share label strip 52px; generation labels shown when rows are at least 40px apart on screen.
- Reveal: 110ms per row, 420ms per card, 400ms per link.
