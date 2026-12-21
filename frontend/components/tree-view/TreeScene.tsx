import type { Ref } from "react";
import { Plus } from "lucide-react";
import { cardModel, tableMeasure, type CardState, type Measure } from "@/lib/card-fit";
import { lifespan } from "@/lib/format";
import type { FoldFamily, FoldStem } from "@/lib/lineage";
import type { Locale } from "@/lib/locale";
import { fullName } from "@/lib/people";
import type { Ghosts } from "@/lib/proposals";
import { computeTreeLayout, type TreeLayout } from "@/lib/tree-layout";
import { drawRuns, findCrossings, foldPills, layoutSegments, lineChips, markPath, pillStems } from "@/lib/tree-lines";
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
  const { segments, groups } = layoutSegments(layout, { privateMarks, ghostIds, pendingPairs });
  const chips = lineChips(layout, segments, { relationships, people, words, privateMarks, ghostIds, measure });
  const pills = folds ? foldPills(layout, folds.families, folds.stems, chips, words, measure) : [];
  return { ghostIds, segments, groups, chips, pills };
}

/**
 * The drawing of one computed layout (CONTRACTS §5.3; DECISIONS §8.2-§8.5, §12.1-§12.4, §12.12-§12.14): lines with
 * casings and path patches, cards, reference cards, Leluhur placeholder slots (members only), chips and fold pills.
 * Pure and server-safe: no hooks, no browser APIs, no handlers. TreeView handles events by delegation on the world
 * element; the landing hero (06) and print (07) render it on the server.
 */
export default function TreeScene(props: TreeSceneProps) {
  const { layout, people, relationships, folds, preset, locale, privateMarks, selectedId, centredId, youId,
    pathIds, ghosts, relationWords, paper, tabStopId, worldRef, leaving, rail } = props;
  const level = props.level ?? "baca";
  const words = treeWords(locale);
  const measure = props.measure ?? tableMeasure;

  // 1-5. Pending people and links, lines, chips, fold pills, the Jalur and the draw order. In Ikhtisar the chips and
  // pills are drawn by TreeView's screen-space overlay with their own stems, so the world draws neither.
  const { ghostIds, segments, groups, chips, pills } = sceneMarks({ layout, people, relationships, folds, privateMarks, ghosts, locale, measure });
  const baca = level === "baca";
  const lines = baca ? [...segments, ...pillStems(pills)] : segments;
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

  /** One level's layer. `bare`: the layer that fades out after a level switch: no data attributes, no Tab stop. */
  const layer = (lv: "baca" | "ikhtisar", bare: boolean) => {
    const tab = (on: boolean) => !bare && on;
    if (lv === "ikhtisar") {
      // §8.6: overview bars, no text inside the scaled world; a 48 screen-px hit box at every k (`--inv-k`).
      return (
        <>
          {cards.map(({ n, card }) => (
            <button key={n.id} type="button" className="bar-hit" {...(bare ? {} : { "data-node": n.id })}
              tabIndex={tab(tabStopId != null && n.id === tabStopId) ? 0 : -1} aria-label={card.aria}
              style={{ left: n.x + nodeW / 2, top: n.y + nodeH / 2 }}>
              <span className={"node-bar" + (card.frame === "deceased" ? " is-deceased" : "") +
                (card.frame === "pending" ? " is-pending" : "") + (card.selected ? " is-selected" : "")} />
            </button>
          ))}
          {refs.map(({ q, card }) => (
            <button key={`ref:${q.key}`} type="button" className="bar-hit" {...(bare ? {} : { "data-ref": q.id })}
              tabIndex={-1} aria-label={card.aria} style={{ left: q.x + q.w / 2, top: q.y + q.h / 2 }}>
              <span className="node-bar" />
            </button>
          ))}
        </>
      );
    }
    return (
      <>
        {cards.map(({ n, p, card }) => (
          <TreeCard key={n.id} card={card} kind="node" personId={n.id} gender={p.gender} x={n.x} y={n.y} w={nodeW}
            h={nodeH} tabbable={tab(tabStopId != null && n.id === tabStopId)} ghostRequest={ghosts?.ghostRequest.get(n.id)} bare={bare} />
        ))}
        {refs.map(({ q, card }) => (
          <TreeCard key={`ref:${q.key}`} card={card} kind="ref" personId={q.id} gender="" x={q.x} y={q.y} w={q.w} h={q.h}
            tabbable={false} bare={bare} />
        ))}
        {privateMarks && (layout.placeholders ?? []).map((ph) => (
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
        <TreeLines items={items} />
      </svg>
      {/* §7.4 level switch: the new layer fades in while the old one fades out; TreeView drops it after DUR.state. */}
      <div className={out ? "lv-in" : undefined}>{layer(level, false)}</div>
      {out && <div className="lv-out" aria-hidden="true">{layer(out, true)}</div>}
      {rail && <GenerationRail rows={railRowsNow} showDecade={baca} world />}
    </div>
  );
}
