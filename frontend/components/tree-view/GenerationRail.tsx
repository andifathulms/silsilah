import type { TreeLayout } from "@/lib/tree-layout";
import { wordFill, type TreeWords } from "@/lib/tree-words";
import type { Person } from "@/lib/types";

export interface RailRow {
  numeral: string;
  decade: string | null;
  /** The row's centre line, world px. */
  y: number;
}

export interface GenerationRailProps {
  rows: RailRow[];
  /** From 1024 and only in Baca (DECISIONS §8.8). */
  showDecade: boolean;
  /** Print: the rows sit in world px inside the scaled world. Otherwise TreeView's camera host moves each row's
   * `transform` with the tree's y per frame. */
  world?: boolean;
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"],
  [5, "V"], [4, "IV"], [1, "I"],
];

/** 1 → "I", 4 → "IV", 14 → "XIV". */
export function toRoman(n: number): string {
  let out = "";
  let left = Math.max(1, Math.floor(n));
  for (const [v, s] of ROMAN)
    while (left >= v) {
      out += s;
      left -= v;
    }
  return out;
}

/**
 * The rail's rows (DECISIONS §8.8; the kit's rule, phase 02 Appendix 1 item 23): one per drawn row, numbered by its
 * generation in the whole tree (the most common `absRow` among the row's cards, ties the lower; none: the row's own
 * number), with the decade of the median birth year of every person of that generation whose year is shown (not
 * redacted, not pending; the mean of the two middle years for an even count). `absRow`: each person's row in the layout
 * of the whole tree.
 */
export function railRows(layout: TreeLayout, absRow: Map<number, number>, people: Iterable<Person>, words: TreeWords,
  ghostIds: Set<number> = new Set()): RailRow[] {
  const rowY = layout.rowY ?? [];
  const nodeH = layout.geometry?.nodeH ?? 76;
  const rowOf = (n: TreeLayout["nodes"][number]) => {
    if (n.row != null) return n.row;
    let best = 0;
    rowY.forEach((y, i) => {
      if (Math.abs(y - n.y) < Math.abs(rowY[best] - n.y)) best = i;
    });
    return best;
  };
  const years = new Map<number, number[]>();
  for (const p of people) {
    const g = absRow.get(p.id);
    if (g == null || !p.birth_date || p._private_redacted || ghostIds.has(p.id)) continue;
    const y = Number(p.birth_date.slice(0, 4));
    if (!Number.isFinite(y)) continue;
    (years.get(g) ?? years.set(g, []).get(g)!).push(y);
  }
  return rowY.map((top, i) => {
    const counts = new Map<number, number>();
    for (const n of layout.nodes) {
      if (rowOf(n) !== i) continue;
      const g = absRow.get(n.id);
      if (g != null) counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    let g: number | null = null;
    for (const [r, c] of counts) if (g == null || c > counts.get(g)! || (c === counts.get(g)! && r < g)) g = r;
    const list = g != null ? [...(years.get(g) ?? [])].sort((a, b) => a - b) : [];
    let decade: string | null = null;
    if (list.length) {
      const mid = list.length / 2;
      const median = list.length % 2 ? list[Math.floor(mid)] : (list[mid - 1] + list[mid]) / 2;
      decade = wordFill(words.rail.decade, { d: Math.floor(median / 10) * 10 });
    }
    return { numeral: toRoman((g ?? i) + 1), decade, y: top + nodeH / 2 };
  });
}

/** The generation rail (DECISIONS §8.8): Roman numerals and, from 1024 in Baca, decades; not tappable. Server-safe. */
export default function GenerationRail({ rows, showDecade, world }: GenerationRailProps) {
  return (
    <div className="gen-rail tree-rail" data-testid="gen-rail" aria-hidden="true">
      {rows.map((r) => (
        <div key={r.y} className="rail-row" data-y={r.y}
          style={world ? { transform: `translateY(${r.y}px) translateY(-50%)` } : undefined}>
          <span className="n">{r.numeral}</span>
          {showDecade && r.decade && <span className="d">{r.decade}</span>}
        </div>
      ))}
    </div>
  );
}
