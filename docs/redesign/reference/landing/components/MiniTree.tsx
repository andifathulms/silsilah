import TreeScene from "@/components/tree-view/TreeScene";
import { GEOMETRY_FULL } from "@/lib/tree-layout";
import type { Drawing } from "@/lib/landing-fixture";
import { lineChips, layoutSegments } from "@/lib/tree-lines";
import { treeWords } from "@/lib/tree-words";
import type { LandingLocale } from "@/lib/landing-copy";

const BAR = 28;

export interface MiniLabel { id: number; text: string; below?: boolean }

/** A still drawing of a tree, scaled into a box and centred: cards at `k` >= 0.9, otherwise overview bars with 14 px
 * labels and chips drawn at screen size beside them. Decoration: the caller names it for screen readers. */
export default function MiniTree({ d, w, h, k, locale, labels = [], chipsFor, paper = false }: {
  d: Drawing; w: number; h: number; k: number; locale: LandingLocale; labels?: MiniLabel[];
  /** Overview only: draw the chips of the lines these people are on. */
  chipsFor?: number[]; paper?: boolean;
}) {
  const bars = k < 0.9;
  const { nodeW, nodeH } = d.layout.geometry ?? GEOMETRY_FULL;
  const x0 = (w - d.layout.width * k) / 2;
  const y0 = (h - d.layout.height * k) / 2;
  const people = new Map(d.people.map((p) => [p.id, p]));
  const { segments } = layoutSegments(d.layout, { privateMarks: true });
  const chips = bars && chipsFor
    ? lineChips(d.layout, segments, { relationships: d.relationships, people, words: treeWords(locale), privateMarks: true }).filter((c) => c.people.some((p) => chipsFor.includes(p)))
    : [];
  return (
    <div className="ld-mini" style={{ width: w, height: h }} inert>
      <div className="ld-mini-cam" style={{ left: x0, top: y0, transform: `scale(${k})`, "--inv-k": 1 / k } as React.CSSProperties}>
        <TreeScene
          layout={d.layout} people={people} relationships={d.relationships} preset={nodeW === GEOMETRY_FULL.nodeW ? "full" : "compact"}
          locale={locale} privateMarks level={bars ? "ikhtisar" : "baca"} selectedId={d.selectedId} centredId={d.centredId} pathIds={d.pathIds} paper={paper}
        />
      </div>
      {labels.map((l) => {
        const n = d.layout.nodes.find((x) => x.id === l.id)!;
        const mid = y0 + (n.y + nodeH / 2) * k;
        return <span key={l.id} className="ov-label ld-mini-label" style={{ left: x0 + (n.x + nodeW / 2) * k, top: l.below ? mid + (BAR * k) / 2 + 4 : mid - (BAR * k) / 2 - 28 }}>{l.text}</span>;
      })}
      {chips.map((c) => <span key={c.key} className="line-chip ld-mini-label" style={{ left: x0 + (c.anchor === "centre" ? c.x : c.x + c.w / 2) * k, top: y0 + (c.y + 12) * k - 12 }}>{c.text}</span>)}
    </div>
  );
}
