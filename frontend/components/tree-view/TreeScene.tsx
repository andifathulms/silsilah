import { memo, type CSSProperties, type ReactNode, type Ref } from "react";
import { Plus } from "lucide-react";
import { cardModel, tableMeasure, type CardState, type Measure } from "@/lib/card-fit";
import { lifespan } from "@/lib/format";
import type { FoldFamily, FoldStem } from "@/lib/lineage";
import type { Locale } from "@/lib/locale";
import { fullName } from "@/lib/people";
import type { Ghosts } from "@/lib/proposals";
import { raisedLinks, twinSets } from "@/lib/family-rules";
import { GATES } from "@/lib/gates";
import { computeTreeLayout, type TreeLayout } from "@/lib/tree-layout";
import {
  chipBox, chipWidth, drawRuns, findCrossings, foldPills, layoutSegments, lineChips, linesToBars, markPath, pillBox, pillStems, segmentPieces,
  type ChipSpec, type LineSegment,
} from "@/lib/tree-lines";
import { treeWords, wordFill } from "@/lib/tree-words";
import type { Person, Relationship } from "@/lib/types";
import FoldPill from "./FoldPill";
import GenerationRail, { railRows } from "./GenerationRail";
import LineChip from "./LineChip";
import TreeCard from "./TreeCard";
import TreeLines from "./TreeLines";

export interface TreeSceneProps {
  /** With folds: splitStandIns()' layout, no stand-in in it. */
  layout: TreeLayout;
  people: Map<number, Person>;
  /** Divorce years, pending links. */
  relationships: Relationship[];
  folds?: { families: FoldFamily[]; stems: Map<string, FoldStem> };
  preset: "full" | "compact";
  locale: Locale;
  /** Divorce, adoption and asuh marks and the Leluhur placeholder slots: Pemilik and Kontributor only. */
  privateMarks: boolean;
  /** Default "baca". */
  level?: "baca" | "ikhtisar";
  /** The level being left, for DUR.state after a switch (TreeView): drawn under the new one, fading out. */
  leaving?: "baca" | "ikhtisar" | null;
  selectedId?: number | null;
  centredId?: number | null;
  youId?: number | null;
  /** lib/tree-lines.ts jalurIds(). */
  pathIds?: number[] | null;
  ghosts?: Ghosts;
  relationWords?: Map<number, string>;
  /** Static rail (print). */
  rail?: boolean;
  /** Print: .poster-sheet colours. */
  paper?: boolean;
  /** Print (07): years lines on or off, default on. */
  years?: boolean;
  /** Print (07): a 24 x 24 photo in place of the gender glyph. */
  photos?: Map<number, string>;
  /** "Disetujui" chips after an approval. */
  approvedIds?: number[];
  /** The canvas's one Tab stop (its fold pills are Tab stops too). */
  tabStopId?: number | null;
  /** World px; null or absent draws everything. */
  cull?: { x: number; y: number; w: number; h: number } | null;
  worldRef?: Ref<HTMLDivElement>;
  /** Default tableMeasure; TreeView passes canvasMeasure() in the browser. */
  measure?: Measure;
  /** TreeView: sceneData() of these props, computed once per layout, selection, folds and level (Task 19). */
  data?: SceneData;
  /** The share tree's first reveal (§7.4, Task 18): every line grows and every card arrives by its generation row. */
  reveal?: boolean;
  /** TreeView's relayout clones (Task 18): the old lines fading out, drawn under the lines. */
  exitLines?: ReactNode;
  /** TreeView's relayout clones (Task 18): leaving cards and a closing pill, drawn above the cards. */
  exitNodes?: ReactNode;
}

const pairKey = (a: number, b: number) => (a < b ? `s:${a}:${b}` : `s:${b}:${a}`);

export interface SceneMarksInput {
  layout: TreeLayout;
  people: Map<number, Person>;
  relationships: Relationship[];
  folds?: { families: FoldFamily[]; stems: Map<string, FoldStem> };
  privateMarks: boolean;
  ghosts?: Ghosts;
  locale: Locale;
  measure?: Measure;
}

/** The lines, chips and fold pills of a layout (lib/tree-lines.ts): what TreeScene draws, and what TreeView's Ikhtisar
 * overlay places in screen space (the same calls, so both agree). */
export function sceneMarks({ layout, people, relationships, folds, privateMarks, ghosts, locale, measure = tableMeasure }: SceneMarksInput) {
  const words = treeWords(locale);
  const ghostIds = new Set((ghosts?.people ?? []).map((p) => p.id));
  const pendingPairs = new Set<string>();
  for (const r of relationships) {
    if (!r._pending) continue;
    pendingPairs.add(r.type === "spouse" ? pairKey(r.person_a, r.person_b) : `p:${r.person_a}>${r.person_b}`);
  }
  const { segments, groups } = layoutSegments(layout, {
    privateMarks, ghostIds, pendingPairs,
    raised: GATES.asuh ? raisedLinks(relationships) : undefined,
    twins: GATES.kembar ? twinSets(people.values(), relationships) : undefined,
  });
  const chips = lineChips(layout, segments, { relationships, people, words, privateMarks, ghostIds, measure });
  const pills = folds ? foldPills(layout, folds.families, folds.stems, chips, words, measure) : [];
  return { ghostIds, segments, groups, chips, pills };
}

/** How a new line grows (§7.2 rule 6): a straight horizontal one by scaleX, a bar outward from its family's stem
 * (`--grow-from`, the stem's x within the bar as a percentage); a stem, a drop or a bracket by scaleY from its top. */
export function growOf(s: LineSegment, layout: TreeLayout): { axis: "x" | "y"; from?: string } {
  if (s.points || s.x1 == null || s.x2 == null || s.y1 !== s.y2 || s.x1 === s.x2) return { axis: "y" };
  const m = /^bar:(.+):\d+$/.exec(s.id);
  const f = m ? layout.families.find((q) => q.key === m[1]) : undefined;
  if (!f) return { axis: "x" };
  const x1 = Math.min(s.x1, s.x2);
  const x2 = Math.max(s.x1, s.x2);
  return { axis: "x", from: `${((f.stemX - x1) / (x2 - x1)) * 100}%` };
}

/** The "Disetujui" chip of an approved person (§7.4, Task 18): on their drop's midpoint, as a pending chip. */
function approvedChips(ids: number[] | undefined, segments: LineSegment[], text: string, measure: Measure): ChipSpec[] {
  const out: ChipSpec[] = [];
  for (const id of ids ?? []) {
    const s = segments.find((q) => q.id.startsWith("drop:") && q.id.endsWith(`:${id}`) && q.people[q.people.length - 1] === id);
    if (!s) continue;
    const pieces = segmentPieces(s);
    const [x1, y1, x2, y2] = pieces[pieces.length - 1];
    out.push({ key: `chip:approved:${id}`, text, tone: "success", x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 12, anchor: "centre",
      w: chipWidth(text, measure, true), group: s.group, people: s.people });
  }
  return out;
}

export type SceneData = ReturnType<typeof sceneData>;

/** Everything TreeScene draws, from its props (pure): lines in draw order, card models, chips and pills. TreeView
 * computes it once per layout, selection, folds and level and passes it as `data`, and reads it for the relayout
 * motion. */
export function sceneData(props: TreeSceneProps) {
  const { layout, people, relationships, folds, preset, locale, privateMarks, selectedId, centredId, youId,
    pathIds, ghosts, relationWords, approvedIds } = props;
  const level = props.level ?? "baca";
  const words = treeWords(locale);
  const measure = props.measure ?? tableMeasure;

  // 1-5. Pending people and links, lines, chips, fold pills, the Jalur and the draw order. In Ikhtisar the chips and
  // pills are drawn by TreeView's screen-space overlay with their own stems, so the world draws neither.
  const { ghostIds, segments, groups, chips: lineChipsNow, pills } = sceneMarks({ layout, people, relationships, folds, privateMarks, ghosts, locale, measure });
  const chips = [...lineChipsNow, ...approvedChips(approvedIds, segments, words.chip.approved, measure)];
  const baca = level === "baca";
  const lines = baca ? [...segments, ...pillStems(pills)] : linesToBars(segments, layout);
  const order = baca ? [...groups, ...pills.map((p) => p.key)] : groups;
  const marked = pathIds?.length ? markPath(lines, layout, pathIds) : lines;
  const items = drawRuns(marked, order, findCrossings(marked, order));

  // 6. Card models, in reading order (row by row, left to right).
  const nodeW = layout.geometry?.nodeW ?? (preset === "full" ? 184 : 148);
  const nodeH = layout.geometry?.nodeH ?? 76;
  const nodes = [...layout.nodes].sort((a, b) => a.y - b.y || a.x - b.x);
  const cards = nodes.map((n) => {
    const p = people.get(n.id) ?? n.person;
    const states: CardState[] = [];
    if (!p.is_living) states.push("deceased");
    if (p._private_redacted) states.push("redacted");
    if (ghostIds.has(n.id)) states.push("pending");
    if ((ghosts?.editCounts.get(n.id) ?? 0) > 0) states.push("pendingEdit");
    if (n.id === centredId) states.push("centred");
    if (p.claimed_by != null) states.push("claimed");
    if (p.is_archived) states.push("archived");
    if (GATES.placeholderPerson && p.is_placeholder) states.push("placeholderPerson");
    if (n.id === selectedId) states.push("selected");
    if (n.id === youId) states.push("anda");
    const yearsMuted = p.is_living ? !p.birth_date : !p.birth_date && !p.death_date;
    const card = cardModel({ name: fullName(p), yearsLine: lifespan(p, locale), yearsMuted, states,
      kinWord: relationWords?.get(n.id), preset, w: nodeW, gender: p.gender }, words, measure);
    return { n, p, card };
  });
  const refs = (layout.refs ?? []).map((q) => {
    const name = (id: number) => {
      const p = people.get(id);
      return p ? fullName(p) : "";
    };
    const label = q.ids?.length ? q.ids.map(name).join(" & ") : name(q.id);
    const card = cardModel({ name: label, yearsLine: "", states: ["reference"], preset, w: q.w }, words, measure);
    return { q, card };
  });
  // Culling (Task 19): each line group's box, and the groups of the Jalur, which are always drawn.
  const groupBoxes = new Map<string, [number, number, number, number]>();
  const pathGroups = new Set<string>();
  for (const sg of marked) {
    if (sg.onPath) pathGroups.add(sg.group);
    const b = groupBoxes.get(sg.group) ?? [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x1, y1, x2, y2] of segmentPieces(sg)) {
      b[0] = Math.min(b[0], x1, x2);
      b[1] = Math.min(b[1], y1, y2);
      b[2] = Math.max(b[2], x1, x2);
      b[3] = Math.max(b[3], y1, y2);
    }
    groupBoxes.set(sg.group, b);
  }
  return { ghostIds, segments, groups, chips, pills, lines: marked, items, nodeW, nodeH, cards, refs, level, groupBoxes, pathGroups };
}

/** Culling starts above this many cards (spec-editor §3.2). */
export const CULL_FROM = 200;

/** An Ikhtisar bar (§8.6): no text in the scaled world; a 48 screen-px hit box at every k (`--inv-k`). */
const OverviewBar = memo(function OverviewBar({ id, kind, label, x, y, cls, tabbable, bare }: {
  id: number; kind: "node" | "ref"; label: string; x: number; y: number; cls: string; tabbable: boolean; bare: boolean;
}) {
  return (
    <button type="button" className="bar-hit" {...(bare ? {} : kind === "ref" ? { "data-ref": id } : { "data-node": id })}
      tabIndex={tabbable ? 0 : -1} aria-label={label} style={{ left: x, top: y }}>
      <span className={cls} />
    </button>
  );
});

/** Generation rows by card top (a first reveal staggers by row, §7.4): the row of a card, and of a line its lowest
 * card row whose bottom is above the line's top (a stem, bar or drop goes with the children it leads to). */
function rowsOf(layout: TreeLayout, nodeH: number) {
  const ys = [...new Set(layout.nodes.map((n) => n.y))].sort((a, b) => a - b);
  const card = (y: number) => Math.max(0, ys.findIndex((q) => Math.abs(q - y) < 0.5));
  const line = (s: LineSegment) => {
    const top = Math.min(...segmentPieces(s).flatMap(([, y1, , y2]) => [y1, y2]));
    return ys.filter((q) => q + nodeH <= top + 0.5).length;
  };
  return { card, line };
}

/**
 * The drawing of one computed layout (CONTRACTS §5.3; DECISIONS §8.2-§8.5, §12.1-§12.4, §12.12-§12.14): lines with
 * casings and path patches, cards, reference cards, Leluhur placeholder slots (members only), chips and fold pills.
 * Pure and server-safe: no hooks, no browser APIs, no handlers. TreeView handles events by delegation on the world
 * element; the landing hero (06) and print (07) render it on the server.
 */
export default function TreeScene(props: TreeSceneProps) {
  const { layout, people, relationships, preset, locale, privateMarks, ghosts, paper, tabStopId, worldRef, leaving, rail,
    reveal, exitLines, exitNodes } = props;
  const level = props.level ?? "baca";
  const words = treeWords(locale);
  const data = props.data ?? sceneData(props);
  const baca = level === "baca";
  const { ghostIds, nodeW, nodeH } = data;
  // Culling (Task 19, spec-editor §3.2): over 200 cards, only what meets `cull` is drawn, and always the tab stop, the
  // selected card and the Jalur's line groups.
  const cull = props.cull && layout.nodes.length > CULL_FROM ? props.cull : null;
  const meets = (l: number, t: number, r: number, b: number) =>
    !cull || (l <= cull.x + cull.w && r >= cull.x && t <= cull.y + cull.h && b >= cull.y);
  const kept = (id: number) => id === tabStopId || id === props.selectedId;
  const cards = cull ? data.cards.filter(({ n }) => kept(n.id) || meets(n.x, n.y, n.x + nodeW, n.y + nodeH)) : data.cards;
  const refs = cull ? data.refs.filter(({ q }) => meets(q.x, q.y, q.x + q.w, q.y + q.h)) : data.refs;
  const placeholders = (layout.placeholders ?? []).filter((ph) => meets(ph.x, ph.y, ph.x + nodeW, ph.y + nodeH));
  const chips = cull ? data.chips.filter((c) => meets(...chipBox(c))) : data.chips;
  const pills = cull ? data.pills.filter((p) => meets(...pillBox(p))) : data.pills;
  const items = cull
    ? data.items.filter((it) => {
      const b = data.groupBoxes.get(it.seg.group);
      return data.pathGroups.has(it.seg.group) || !b || meets(...b);
    })
    : data.items;
  // The first reveal (Task 18): each line and card with its generation row (`--row`; rows after the fourth go with it).
  const rows = reveal ? rowsOf(layout, nodeH) : null;
  const lineReveal = rows
    ? new Map(data.lines.map((s) => [s.id, { row: rows.line(s), ...growOf(s, layout) }]))
    : undefined;
  const cardReveal = (y: number) => (rows ? { cls: "reveal-node", style: { "--row": rows.card(y) } as CSSProperties } : undefined);

  /** One level's layer. `bare`: the layer that fades out after a level switch: no data attributes, no Tab stop. */
  const layer = (lv: "baca" | "ikhtisar", bare: boolean) => {
    const tab = (on: boolean) => !bare && on;
    if (lv === "ikhtisar") {
      // §8.6: overview bars, no text inside the scaled world; a 48 screen-px hit box at every k (`--inv-k`).
      return (
        <>
          {cards.map(({ n, card }) => (
            <OverviewBar key={n.id} id={n.id} kind="node" label={card.aria} x={n.x + nodeW / 2} y={n.y + nodeH / 2} bare={bare}
              tabbable={tab(tabStopId != null && n.id === tabStopId)}
              cls={"node-bar" + (card.frame === "deceased" ? " is-deceased" : "") +
                (card.frame === "pending" ? " is-pending" : "") + (card.selected ? " is-selected" : "")} />
          ))}
          {refs.map(({ q, card }) => (
            <OverviewBar key={`ref:${q.key}`} id={q.id} kind="ref" label={card.aria} x={q.x + q.w / 2} y={q.y + q.h / 2}
              bare={bare} tabbable={false} cls="node-bar" />
          ))}
        </>
      );
    }
    return (
      <>
        {cards.map(({ n, p, card }) => (
          <TreeCard key={n.id} card={card} kind="node" personId={n.id} gender={p.gender} x={n.x} y={n.y} w={nodeW}
            h={nodeH} tabbable={tab(tabStopId != null && n.id === tabStopId)} ghostRequest={ghosts?.ghostRequest.get(n.id)} bare={bare}
            motion={bare ? undefined : cardReveal(n.y)} years={props.years ?? true} photo={props.photos?.get(n.id)} />
        ))}
        {refs.map(({ q, card }) => (
          <TreeCard key={`ref:${q.key}`} card={card} kind="ref" personId={q.id} gender="" x={q.x} y={q.y} w={q.w} h={q.h}
            tabbable={false} bare={bare} motion={bare ? undefined : cardReveal(q.y)} />
        ))}
        {privateMarks && placeholders.map((ph) => (
          <div key={ph.key} className="node is-placeholder" aria-hidden="true"
            style={{ left: ph.x, top: ph.y, width: nodeW, height: nodeH }}>
            <Plus size={16} aria-hidden="true" />
            {ph.role === "father" ? words.placeholder.father : words.placeholder.mother}
          </div>
        ))}
        {chips.map((c) => <LineChip key={c.key} chip={c} />)}
        {pills.map((pill) => {
          const text = pill.count === 1 ? words.fold.child : wordFill(words.fold.children, { n: pill.count });
          return (
            <FoldPill key={pill.key} pill={pill} text={text} label={wordFill(words.fold.open, { text })}
              tabbable={tab(tabStopId != null && pill.parents.includes(tabStopId))} bare={bare} />
          );
        })}
      </>
    );
  };
  const out = leaving && leaving !== level ? leaving : null;
  // The static rail (print, Task 16): the same rows, in world px inside the world, so it scales with the tree.
  const railRowsNow = rail
    ? railRows(layout, new Map(computeTreeLayout([...people.values()], relationships, { geometry: layout.geometry })
      .nodes.map((n) => [n.id, n.row ?? 0])), people.values(), words, ghostIds)
    : [];

  return (
    <div ref={worldRef} className={"tree-world" + (paper ? " poster-sheet" : "")} data-tree-world=""
      data-zoom-level={level} data-preset={preset} style={{ width: layout.width, height: layout.height }}>
      <svg className="tree-svg" width={layout.width} height={layout.height} aria-hidden="true">
        {exitLines}
        <TreeLines items={items} reveal={lineReveal} />
      </svg>
      {/* §7.4 level switch: the new layer fades in while the old one fades out; TreeView drops it after DUR.state. */}
      <div className={out ? "lv-in" : undefined}>{layer(level, false)}</div>
      {out && <div className="lv-out" aria-hidden="true">{layer(out, true)}</div>}
      {exitNodes}
      {rail && <GenerationRail rows={railRowsNow} showDecade={baca} world />}
    </div>
  );
}
