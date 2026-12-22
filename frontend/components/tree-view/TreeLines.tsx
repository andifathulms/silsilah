import type { CSSProperties, ReactNode } from "react";
import { segmentPath, type DrawItem, type LineSegment } from "@/lib/tree-lines";

const isCouple = (s: LineSegment) => s.kind === "couple" || s.kind === "coupleDivorced";
const pathCls = (s: LineSegment) => (s.onPath ? " is-path" : "");

/** A first reveal's growth per segment id (Task 18): its generation row, its axis and, for a bar, its stem's place. */
export type LineReveal = Map<string, { row: number; axis: "x" | "y"; from?: string }>;
/** What every element of one segment carries: `data-seg` (TreeView finds a segment's elements for the relayout
 * motion) and, during a first reveal, its class and `--row` (and `--grow-from`). */
type SegAttrs = { "data-seg": string; cls: string; style?: CSSProperties };
function segAttrs(s: LineSegment, reveal?: LineReveal): SegAttrs {
  const r = reveal?.get(s.id);
  if (!r) return { "data-seg": s.id, cls: "" };
  const style = { "--row": r.row, ...(r.from ? { "--grow-from": r.from } : {}) } as CSSProperties;
  return { "data-seg": s.id, cls: r.axis === "x" ? " reveal-x" : " reveal-y", style };
}

/** The elements of one line (DECISIONS §8.3). The data-gated kinds come only while their gate is on (lib/gates.ts). */
function line(key: string, s: LineSegment, a: SegAttrs): ReactNode {
  const p = segmentPath(s);
  const at = { "data-seg": a["data-seg"], style: a.style };
  switch (s.kind) {
    case "descent":
    case "coupleCoparent":
      return <path key={key} className={"line-descent" + pathCls(s) + a.cls} d={p.d} {...at} />;
    case "couple":
      return [
        <path key={key} className={"line-couple" + pathCls(s) + a.cls} d={p.d} {...at} />,
        <path key={key + ":gap"} className={"line-couple-gap" + a.cls} d={p.d} {...at} />,
      ];
    case "coupleDivorced":
      return [
        <path key={key} className={"line-couple" + pathCls(s) + a.cls} d={p.d} {...at} />,
        <path key={key + ":gap"} className={"line-couple-gap" + a.cls} d={p.d} {...at} />,
        p.ticks ? <path key={key + ":ticks"} className={"line-tick" + a.cls} d={p.ticks} {...at} /> : null,
      ];
    case "adoptedDrop":
      return [
        <path key={key} className={"line-descent" + pathCls(s) + a.cls} d={p.d} {...at} />,
        p.ring ? <circle key={key + ":ring"} className={"line-ring" + a.cls} cx={p.ring.cx} cy={p.ring.cy} r={5} {...at} /> : null,
      ];
    case "raisedDrop":
      return <path key={key} className={"line-foster" + pathCls(s) + a.cls} d={p.d} {...at} />;
    case "pending":
      return <path key={key} className={"line-pending" + a.cls} d={p.d} {...at} />;
    case "placeholderLink":
      return <path key={key} className={"line-placeholder" + a.cls} d={p.d} {...at} />;
    default:
      return null; // twinFork: GATES.kembar (phase 08)
  }
}

function casing(key: string, s: LineSegment, a: SegAttrs): ReactNode {
  const cls = "line-casing" + (isCouple(s) ? " is-couple" : s.onPath ? " is-path" : s.kind === "placeholderLink" ? " is-thin" : "");
  return <path key={key} className={cls + a.cls} d={segmentPath(s).d} data-seg={a["data-seg"]} style={a.style} />;
}

/** The classes a patch half is drawn with, in order: the segment's own (an "=" patch: the rule, then its gap). */
function patchClasses(item: Extract<DrawItem, { role: "patch-casing" | "patch" }>): string[] {
  const s = item.seg;
  if (item.role === "patch-casing") return [isCouple(s) ? "line-casing is-couple" : "line-casing is-path"];
  if (isCouple(s)) return ["line-couple" + pathCls(s), "line-couple-gap"];
  if (s.kind === "pending") return ["line-pending"];
  if (s.kind === "placeholderLink") return ["line-placeholder"];
  if (s.kind === "raisedDrop") return ["line-foster" + pathCls(s)];
  return ["line-descent" + pathCls(s)];
}

/** A path patch (§12.12): two halves from the crossing, each scaled by tree.css `.tree-patch`. */
function patch(item: Extract<DrawItem, { role: "patch-casing" | "patch" }>): ReactNode {
  const { at, dir, half, toStart, toEnd } = item;
  return (
    <g key={item.key} transform={`translate(${at[0]} ${at[1]})`}>
      {patchClasses(item).map((cls, i) => [
        <path key={`${i}:a`} className={cls + " tree-patch"} style={{ "--patch-half": half, "--patch-to": toStart } as CSSProperties}
          d={`M 0 0 L ${-half * dir[0]} ${-half * dir[1]}`} />,
        <path key={`${i}:b`} className={cls + " tree-patch"} style={{ "--patch-half": half, "--patch-to": toEnd } as CSSProperties}
          d={`M 0 0 L ${half * dir[0]} ${half * dir[1]}`} />,
      ])}
    </g>
  );
}

function item(it: DrawItem, reveal?: LineReveal): ReactNode {
  if ("at" in it) return patch(it);
  const a = segAttrs(it.seg, reveal);
  return it.role === "casing" ? casing(it.key, it.seg, a) : line(it.key, it.seg, a);
}

/**
 * The tree's lines in draw order (lib/tree-lines.ts drawRuns, DECISIONS §12.4): one `<g data-family>` per run of a
 * drawing family, in order; every element of a segment carries `data-seg`. Server-safe: no hooks, no handlers.
 */
export default function TreeLines({ items, reveal }: { items: DrawItem[]; reveal?: LineReveal }) {
  const runs: { group: string; items: DrawItem[] }[] = [];
  for (const it of items) {
    const last = runs[runs.length - 1];
    if (last && last.group === it.seg.group) last.items.push(it);
    else runs.push({ group: it.seg.group, items: [it] });
  }
  return (
    <>
      {runs.map((r, i) => (
        <g key={`${i}:${r.group}`} data-family={r.group}>
          {r.items.map((it) => item(it, reveal))}
        </g>
      ))}
    </>
  );
}
