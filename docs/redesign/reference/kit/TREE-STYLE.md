# TREE-STYLE: drawing a positioned tree with `docs/redesign/reference/kit/tree-draw.mjs`

The kit draws trees; it does not lay them out. Positions come from the layout agent (TREES.md, written later), or
for now from the hand-placed scenes in `docs/redesign/reference/kit/fixtures/`. Every colour, width, size and word below is DECISIONS §3.5
and §8 (light and Teduh); `tree-draw.mjs` holds them as literals, so a board never writes a tree value by hand.

Rendered specimens: `docs/redesign/reference/kit/gallery/Kit-tree.dc.html` (every card state, full and compact, light and Teduh; a family
with every line cue; family structures; Ikhtisar) and `docs/redesign/reference/kit/gallery/Kit-motion.dc.html` (a live tree with motion).

## 1. API (Node ES module)

```js
import { renderScene, renderNodeCard, renderSceneData, PALETTE, GEOMETRY } from '<kit>/tree-draw.mjs';

renderScene(scene, { theme: 'light' | 'dark', label, canvas, hostStyle, host: true })  // -> HTML string
renderNodeCard(node, { theme, preset: 'full' | 'compact', canvas, position: 'relative' | 'absolute', offset: {x, y} })
renderSceneData(scene, { theme })   // -> plain data for <sc-for> in an interactive board (section 6)
// round 3 (DECISIONS §12.1-§12.4), pure helpers with unit tests in tools/fit.test.mjs (generator checks on engine
// output: tools/check.test.mjs, with layout.mjs's linesCovered(rect, segments) and andaTabWorldRect(node, preset)):
fitYearsLine({ name, years, preset | column, slot, lead, keepName, weight })  // -> { name, years, steps, ellipsis, … } (§12.2)
yearsTextWidth(text, { weight })    // px of a years-line string (textmetrics.json + letter-spacing 0.01em)
findCrossings(segments, groups)     // -> [{ early, late, x, y, kind }] lines of two families that cross (§12.4)
andaTabRect(preset)                 // the "Anda" tab's box relative to its card (§12.3)
```

- `renderScene` returns one host `<div role="group" aria-label="…" style="position: relative; width; height;
  overflow: hidden; background: <canvas>">` holding, in this order: one small `<svg>` per line segment (lines
  first, then lines on the path, then couple rules, so a couple's canvas stroke covers the stem top), then the cards
  (real `<button>`s), chips, fold pills, the generation rail, and Ikhtisar labels. `host: false` returns the
  children only (to drop into your own frame). `canvas` overrides the background and the canvas colour of the "="
  stroke, the adoption ring, the line casings (§12.4) and a reference card's fill (§12.1); pass it when the tree
  sits on something other than `--bg` (Teduh scenes take the dark canvas by themselves).
- **Line crossings (DECISIONS §12.4).** When lines of two different families cross (`findCrossings`: segments with
  different `group`s; a line ending on another family's line counts too), the whole scene is drawn family by family
  in engine order (`scene.groups`, else first appearance): for each family, first the casings of its lines that
  cross an earlier family's line (the line's own path in the canvas colour, stroke width + 4, so 2 px of canvas on
  each side), then its own strokes in the order above. The later family's line therefore cuts the earlier one, a
  family's own junctions stay joined (its casings are under all of its strokes), cards stay above every line. A
  scene with no crossing keeps the plain order and has no casing element (same pixels either way). **The path stays
  whole:** where the earlier family's line is on the selected path and the later one is not, a short piece of the
  path (with its own casing) is drawn on top after every family, so there the other line is the one that is cut.
  Scenes without `group`s (the hand-placed fixtures, except `structures/polygamy3.json`) never get casings.
- Static boards never call it at runtime: put a marker region in the board and let `tools/inject.mjs` fill it
  (README "Trees on a board"). The output is literal markup (no holes), as BRIEF rules 66-68 want.
- Camera: `scene.camera = {k, tx, ty}` maps world to screen (`screen = world * k + t`). At k = 1 cards are
  written in screen px; at any other k the cards sit in one scaled world layer while lines stay in screen px
  with their on-screen widths (non-scaling stroke, §8.3), exactly as the app draws them.

## 2. Scene format (world coordinates, px at k = 1)

```jsonc
{
  "label": "Pohon keluarga …",          // host aria-label
  "preset": "full" | "compact",         // GEOMETRY_FULL 184 x 76 / GEOMETRY_COMPACT 148 x 76 (§8.1, §11.7)
  "level": "baca" | "ikhtisar",         // §8.6; ikhtisar draws overview bars + labels instead of cards
  "viewport": { "w": 1252, "h": 640 },  // the host size (the canvas area after chrome)
  "camera": { "k": 1, "tx": 262, "ty": 48 },
  "nodes":    [ /* section 3 */ ],
  "groups":   [ "ahmad+nadia", "bapak+siti", … ],   // families in engine order (§12.4); optional
  "segments": [ /* section 4; each with its family's "group" */ ],
  "chips":    [ { "id", "x", "y", "text", "kind": "line" | "pending" | "success", "anchor": "centre" | "left" } ],
  "foldPills":[ { "id", "x", "y", "text": "3 anak", "label": "3 anak, buka", "hover": false } ],
  "rail":     { "width": 64 | 36, "rows": [ { "y", "numeral": "I", "decade": "1940-an" } ] },
  "overview": { "bars": [ { "id", "x", "y", "w": 184, "h": 28, "states": ["deceased"|"pending"|"selected"], "label" } ],
                "labels": [ { "id", "x", "y", "text", "anchor" } ] }   // labels are SCREEN px (constant size)
}
```

Chip `x` is the chip's centre (top `y`); fold pill `x, y` is its centre; rail row `y` is the row's centre line in
world y (the rail moves with y only); a 36 px rail shows numerals only, a 64 px rail adds decades (§8.8).

## 3. Nodes

```jsonc
{ "id": "ahmad", "x": 224, "y": 156,            // top-left, world
  "name": "Ahmad Rahman",                       // exactly as stored, titles kept (§4.8, §11.18)
  "yearsLine": "lahir 1965",                    // §4.7 card strings; "1940–2015", "± 1943–2020", "1880–?", "wafat 2015",
                                                //  "wafat, tahun belum diisi", "tahun belum diisi"
  "gender": "male" | "female" | "empty",
  "states": [ … ],                               // one or more, below
  "kinWord": "Bibi Anda",                        // redacted + Anda set: replaces "Masih hidup"
  "preset": "compact", "w": 184, "h": 76,        // optional overrides
  "fullName": "…", "keepName": false }           // keepName: do not move an academic suffix to the years line
```

| State | Drawing (DECISIONS §3.5, §8.2) |
|---|---|
| `living` | surface fill, 1.5 px `#717A6E` edge |
| `deceased` | `#E3E8DC` fill, 1.5 px outer + 1 px inner ring 2 px inside, `#6A7367`; name stays ink; aria "…, sudah wafat, 1940–2015" |
| `redacted` | years line "Masih hidup" in `#535E56` (or `kinWord` in ink-soft) |
| `selected` | 3 px `#175A3E` (1.5 border + 1.5 ring), `#DCEDE1` fill (a deceased node keeps its fill and inner ring) |
| `focused` | 3 px `#17664A` outline, offset 3 |
| `hover`, `pressed` | edge `#34433A`; scale 0.98 (static specimens; live boards get these from the `k-node` class) |
| `centred` | `locate-fixed` 16 in the state slot, `#34433A` |
| `claimed` | `user-check` 16 in the state slot, `#17664A` |
| `pendingEdit` | `clock` 16 in the state slot, `#8A5200` (a proposal edits this existing person, BOARDS §12 G3) |
| `archived` | `#E3E8DC` fill, `archive` 16 + "Diarsipkan" |
| `anda` | 24 px tab above the top edge, left 12: `#175A3E`, `user` 16 + "Anda" 14/700 white (share only) |
| `pending` | ghost: 2 px dashed (6 4) `#A86800`, `#FCEFD8` fill, years line `clock` 16 + "Usulan" 14/600 `#8A5200` |
| `placeholder` | empty slot: 1.5 px dashed (4 4) `#717A6E`, no fill, centred `plus` 16 + `name` ("Ibu belum diisi") 14 `#535E56`; Leluhur, members only |
| `placeholderPerson` | a normal node; years line `circle-help` 16 + "Belum diketahui" `#535E56` (gated: tag "Menyusul (tahap 8)") |
| `reference` | **a full-size card** (184 x 76, 148 x 76; §12.1): 1.5 px solid `#717A6E` / `#7B887D`, fill = the canvas (`#EDF1E7` / `#0F1511`, or the `canvas` option), radius 10; no gender glyph, no state slot, never the selected look, never dashed. Line 1 the stored name or "{a} & {b}" 16/700 `#34433A` / `#C5CFC6`, 2-line clamp; line 2 `arrow-up-right` 16 + "sudah tampil" 14/500 `#535E56` / `#9DA99F`. `aria-label` "{nama}, sudah tampil di tempat lain. Ketuk untuk menuju.", `title` the name(s), `data-ref` = `node.ref` (the person drawn in full). A tap or Enter does what a tap on that person's real card does (§12.12): the selection, the panel and the path move to them and, in the same frame, the camera centres their real card in one move (400 ms; at once under reduced motion); the reference card itself never shows the selected state |

Only one state-slot icon shows; priority `pendingEdit` > `centred` > `claimed` > `archived`. Cards never show
photos or initials.

**The years line always fits (§12.2, `fitYearsLine`).** One line in the text column: FULL 128 px, COMPACT 96 px, less
20 px when the state slot shows an icon, less 20 px when a lead icon shows (`clock` "Usulan", `circle-help`
"Belum diketahui"). Widths come from `textmetrics.json` ("years": 14/500 with tabular figures, measured in the DOM;
"chip": 14/600 for "Usulan", measured the same way, §12.12) plus the 0.01em letter-spacing (0.14 px a character);
within 1 px of the browser. The
full form moves an academic suffix after ", " to the start of the years line ("Dewi Rahman" / "S.Pd. · lahir
1968"); while the line does not fit: (1) the suffix goes back to the end of the name (2-line clamp), (2) " Anda"
drops from a relation word ("Keponakan Anda" → "Keponakan"), (3) "wafat, tahun belum diisi" → "wafat", (4) "tahun
belum diisi" → "belum diisi", (5) the text is cut with "…" (CLI warning `years-ellipsis`); the colour stays that of
the full form ("wafat" stays muted). `aria-label` always has the full words; `title` is the full name, plus " · " and
the full years text when step 5 cut it. **A suffix that fits nowhere (§12.12):** when the name with its suffix needs
more than two lines, the card's normal 2-line clamp ends it in "…" like any long name; nothing is dropped (§4.8). On a
compact card "Dewi Rahman, S.Pd." needs three lines at 16/700 ("Dewi Rahman," alone is 106 px against 96), so it reads
"Dewi" / "Rahman,…" over "lahir 1968"; `title`, `aria-label`, the panel, the sheet and the profile show the full name.
FULL cards are unchanged: "Dewi Rahman" over "S.Pd. · lahir 1968". `tools/fit.test.mjs` pins both, and the long
"Prof. Dr. H. Muhammad Ilham Syafi'i, M.A." on both presets.

**The "Anda" tab (§12.3)**: FULL `user` 16 + "Anda" (ends about 10 px left of the drop into the card's top centre);
COMPACT the word only (ends about 12 px left of it). `andaTabRect(preset)` gives its box; the CLI check fails when a
tab, chip or fold pill covers a line that is not its own.

## 4. Segments (one `<svg>` per straight piece; polylines only for brackets and rounded outer drops)

```jsonc
{ "id": "s:ahmad+rina", "kind": "descent", "x1": 428, "y1": 194, "x2": 428, "y2": 270, "onPath": false }
{ "id": "d:budi", "kind": "descent", "points": [[-50, 288], [-58, 288], [-58, 312]], "r": 8 }   // rounded outer drop
```

| kind | Drawn as (light / Teduh) | Extra fields |
|---|---|---|
| `descent` | 2 px `#56635A` / `#8C998F`, square caps (bars and drops meet without gaps) | `growFrom` (bar: x the bar grows from) |
| `couple` | "=": 5 px line colour with a 2 px canvas casing (two 1.5 px rules 2 px apart), at card mid-height across the couple gap; with `points` it is the bracket under the row (§11.4) | `points` for a bracket |
| `coupleDivorced` | "=" with a 10 px gap starting 4 px from the stem toward the ex-spouse and two 45° ticks (1.5 px, 8 long, 4 apart). Draw it as its own segment from the ex-spouse's card edge to the stem; the stem side is an ordinary `couple` | `stemX`, `exSide: "left" | "right"` |
| `coupleCoparent` | single 2 px bracket: 12 px stubs down from both parents' bottom centres, a join, the children's stem from its middle (use `points`) | `points` |
| `adoptedDrop` | 2 px drop + open ring r 5 (2 px, canvas fill) centred 6 px below the bar (`y1` = the bar) | `ring: false` to omit |
| `raisedDrop` | 2.5 px round dots every 6 px (gated "asuh") | |
| `twinFork` | diagonal from one bar point to each twin's top centre (gated "kembar") | |
| `pending` | 2 px dashed 6 4 `#A86800` / `#D99A30` | |
| `placeholderLink` | 1.5 px dashed 4 4 `#717A6E` | |
| `path` / `onPath: true` | 3 px `#175A3E` / `#62C281`; a couple rule on the path keeps its "=" and turns path colour | |

Every segment also accepts `id` (stable key, needed for motion), `label` (gives the svg `role="img"` and an
`aria-label`; otherwise `aria-hidden`), and `group` (its family: the couple's union key, e.g. "ahmad+rina"; the
generator gives every line one, and the scene's `groups` lists the families in engine order, §12.4). Lines never
cross a card and nothing tappable sits on a line; where two families' lines cross, the later family is cased
(section 1).

Placement rules the layout agent follows (§8.4, §11.4): a couple chip sits on the couple's stem with its top 4 px
below the card row ("ke-1 · cerai 2001", "ke-2", "hingga 2015"); a bracketed union's chip 4 px below its bracket;
an adoption chip ("angkat") 14 px below the bar (under the ring); a pending chip ("Usulan", kind `pending`) on the
pending drop's midpoint; a fold pill on the family's own stem; co-parent brackets carry no chip.
A fold belongs to a family and hides every descendant (§12.13, §12.14): folding a person hides the children of every
family they head and everything below them, whoever their other parent is, never a family they do not head (a
partner's own child, drawn under that partner alone, stays). An in-law with another partner in view stays beside that
partner; the children they had with the hidden line are hidden and counted by the fold above (polygamy4, Semua:
folding Haji Ismail hides Kamal and Kartini, Khadijah stays beside Salim, one pill "2 anak" under the founders). A
pending child ("Usulan") is never hidden by a fold and never counted in "N anak" (§8.7). One pill per folded family,
under its own pair (a person with two folded families shows two), on that family's stem (the gap's middle, the
co-parent join's middle, a bracket's foot, the card's centre), its top 12 px below the pair, the co-parent join or the
bracket, 8 px below a chip. The generator places pills after the chips with `lineage.ts` `placeFoldPills`, the code
TreeView runs, in the engine's family order: a pill that would overlap a card, a chip, another pill or another
family's line moves down its own stem until it is 4 px clear (the later family's pill moves; polygamy4 COMPACT,
folding Khadijah: her family with Haji Umar's bracket gives way to hers with Salim); where its stem has no clear place
it follows the family's own line into the stand-in's empty slot. In Ikhtisar, pills are screen size, 12 px under the
bar; there too the later family's pill moves down its stem until clear (wide600 T-Z2, T-Z5), and a pill that would
touch a bar is left out with a warning. The parents stay where they were and stay joined: the generator lays every
folded family out with a stand-in child (`lineage.ts` `withStandIns`, as TreeView does) that is never drawn and never
listed in a scene, `rows` or `selection`. Keturunan takes partners as Garis keturunan does (`descendantSet`, §12.14):
spouses and the other parent each child is drawn under (a public view's Nadia), never their own parents or siblings.
The automatic folding is `lineage.ts` `autoFold` (§12.14): engine family order, a fold that does not make the tree
narrower is not made (Rahman on a phone folds nothing).
No chip, tab or pill covers a line that is not its own (§12.3), and no pill covers a pill (§12.14; `pill-on-pill`): a
chip that would (a side-by-side union's chip on the hub's bracket) slides down its own stem, below the bracket, never
past its bar. The checks measure a chip or pill with `textmetrics.json` "chip" (14/600 in the DOM with tabular
figures, §12.12) plus its own 0.005em letter-spacing, padding and border, so every box the checks use is at least as
wide as the browser draws it.

## 5. Fixtures in `docs/redesign/reference/kit/fixtures/`

| File | What |
|---|---|
| `node-states.json` | `cards[]`: every node state of §8.2 (BOARDS §1.7 `node-states`), each `{key, label, labelCompact?, gate?, node}` (`labelCompact`: the caption on a compact card where it differs: 26 `long-title` "Gelar kembali ke nama", §12.12); render with `renderNodeCard(entry.node, {theme, preset})`. Round 3 appended (indices 0-26 unchanged) 27 `reference-person` (Gita, a single-person reference card) and 28 `redacted-kin-long` (Hana, "Keponakan Anda": "Keponakan" on compact cards) |
| `family-demo.json` | rahman, member view (Dewi): divorce break + "ke-1 · cerai 2001", "ke-2", "hingga 2015", adoption ring + "angkat", pending Kirana, deceased founders with `pendingEdit`, Dewi selected, Citra centred, the path; full preset, rail 64 |
| `family-ikhtisar.json` | the same family at k 0.5 in Ikhtisar (derived by `tools/build-gallery.mjs`) |
| `motion-before.json`, `motion-after.json` | Ahmad + Rina → Eka, Fajar (adopted); after: + Gilang ("tahun belum diisi"). Same keys in both, for FLIP |
| `motion-ref.data.json` | live data for Kit-motion's reference-card section (§12.12): deep10, Semua, cropped to two frames, Sarinah's reference card under her parents and her real card beside Karto; written by `tools/build-motion.mjs` from the real engine |
| `structures/*.json` | polygamy3 (bracket under the row; its lines carry `group`s, so Fatma's stem is cased where it crosses Aminah's bracket, §12.4), coparents, reference card (full size since round 3, §12.1), placeholder (Leluhur slots + placeholder person), asuh, twins |

These are hand-placed specimens for the kit galleries, not engine output. Board trees come from TREES.md; a tree
the kit cannot produce yet is a visible placeholder box "[POHON: T-id]" (BOARDS §0.8), never hand-placed nodes.

## 6. Live trees: `renderSceneData()`

Returns `{ theme, host, world, lines[], nodes[], chips[], pills[], rail, bars[], labels[], crossings[], cased[] }`;
every item has a stable `key`. Nodes carry `style` and `selStyle` (the selected variant), `x, y, w, h`, `aria`,
`title`, `name`, `nameColor` (ink; ink-soft on a reference card), `years` (already fitted, §12.2), `yearsColor`,
`yearsWeight`, gender flags `gMale/gFemale/gEmpty` + `gFill/gEdge` (all false on a reference card), optional `lead`
and `slot` icons `{d, color}` (a reference card's lead is `arrow-up-right`), `anda`, `tabIcon` (false on COMPACT:
the tab is the word only, §12.3), `tabStyle`, `userD`, `isRef`, and on a reference card `ref` and
`selects` (the person it stands for: a tap selects that id and centres their real card, §12.12; use `selects`,
because a live template's `renderVals` usually overwrites `ref` with the element callback), `cls`. A reference card's
`selStyle` equals its `style` (the card itself never looks selected), and the generator fails a tree whose reference
card's person has no `selection` row. Lines carry `left, top, w,
h`, `style`, up to three paths `d1..d3` with `c* w* cap* f*` and `dash1`, `grow` and `origin`, `group` (the family),
and `pc1/pw1` (stroke on the path). **Casings (§12.4)** are lines too: `key` "casing:<line key>", `kind` "casing",
`of` = the line key, the line's own box (so FLIP, the crossfade and the old layer treat it like its line), `c1` =
`pc1` = the canvas, `w1` = the line's width + 4, `pw1` = its path width + 4, `onPath` false; they come right before
their family's strokes. **Path patches** (`patch` set; keys "casing:patch:<a>@<b>", "patch:<a>@<b>", and for a
couple "patch-inner:<a>@<b>") are `c1: 'transparent'` until the selection lists them: the generator's `selection`
table (`toData`) lists "casing:<key>" next to every cased key on a path, and a crossing's patch keys when the path
takes its earlier line and not its later one. Chips carry `x, y, centred, style, text, icon`. Feed them to
`<sc-for>`; README "Live trees and motion" has the template and the FLIP pattern (`gallery/Kit-motion.dc.html` is the
working proof).
