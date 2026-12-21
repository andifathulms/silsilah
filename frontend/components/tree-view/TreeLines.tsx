import type { CSSProperties, ReactNode } from "react";
import { segmentPath, type DrawItem, type LineSegment } from "@/lib/tree-lines";

const isCouple = (s: LineSegment) => s.kind === "couple" || s.kind === "coupleDivorced";
const pathCls = (s: LineSegment) => (s.onPath ? " is-path" : "");

/** The elements of one line (DECISIONS §8.3): gated kinds (asuh, kembar) draw nothing until phase 08. */
function line(key: string, s: LineSegment): ReactNode {
  const p = segmentPath(s);
  switch (s.kind) {
    case "descent":
    case "coupleCoparent":
      return <path key={key} className={"line-descent" + pathCls(s)} d={p.d} />;
    case "couple":
      return [
        <path key={key} className={"line-couple" + pathCls(s)} d={p.d} />,
        <path key={key + ":gap"} className="line-couple-gap" d={p.d} />,
      ];
    case "coupleDivorced":
      return [
        <path key={key} className={"line-couple" + pathCls(s)} d={p.d} />,
        <path key={key + ":gap"} className="line-couple-gap" d={p.d} />,
        p.ticks ? <path key={key + ":ticks"} className="line-tick" d={p.ticks} /> : null,
      ];
    case "adoptedDrop":
      return [
        <path key={key} className={"line-descent" + pathCls(s)} d={p.d} />,
        p.ring ? <circle key={key + ":ring"} className="line-ring" cx={p.ring.cx} cy={p.ring.cy} r={5} /> : null,
      ];
    case "pending":
      return <path key={key} className="line-pending" d={p.d} />;
    case "placeholderLink":
      return <path key={key} className="line-placeholder" d={p.d} />;
    default:
      return null; // raisedDrop, twinFork: GATES.asuh, GATES.kembar (phase 08)
  }
}

function casing(key: string, s: LineSegment): ReactNode {
  const cls = "line-casing" + (isCouple(s) ? " is-couple" : s.onPath ? " is-path" : s.kind === "placeholderLink" ? " is-thin" : "");
  return <path key={key} className={cls} d={segmentPath(s).d} />;
}

/** The classes a patch half is drawn with, in order: the segment's own (an "=" patch: the rule, then its gap). */
function patchClasses(item: Extract<DrawItem, { role: "patch-casing" | "patch" }>): string[] {
  const s = item.seg;
  if (item.role === "patch-casing") return [isCouple(s) ? "line-casing is-couple" : "line-casing is-path"];
  if (isCouple(s)) return ["line-couple" + pathCls(s), "line-couple-gap"];
  if (s.kind === "pending") return ["line-pending"];
  if (s.kind === "placeholderLink") return ["line-placeholder"];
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

function item(it: DrawItem): ReactNode {
  if ("at" in it) return patch(it);
  return it.role === "casing" ? casing(it.key, it.seg) : line(it.key, it.seg);
}

/**
 * The tree's lines in draw order (lib/tree-lines.ts drawRuns, DECISIONS §12.4): one `<g data-family>` per run of a
 * drawing family, in order. Server-safe: no hooks, no handlers.
 */
export default function TreeLines({ items }: { items: DrawItem[] }) {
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
          {r.items.map(item)}
        </g>
      ))}
    </>
  );
}
