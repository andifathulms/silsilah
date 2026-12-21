"use client";

import { useMemo } from "react";
import { Lock } from "lucide-react";
import { canvasMeasure, type Measure } from "@/lib/card-fit";
import { useI18n } from "@/lib/i18n";
import type { PreviewBox, PreviewDiagram } from "@/lib/composer";

export interface FamilyPreviewProps {
  diagram: PreviewDiagram;
  /** The preview sentence: the drawing's accessible name. */
  label: string;
  /** Phone: the drawing takes the full width. */
  phone?: boolean;
}

const W = 88;
const H = 44;
const TEXT = 76;
const TOP_X = [48, 184];
const BAR_Y = 68;
const ROW2_Y = 92;
const TAG_H = 24;

/** Two lines of words at most, measured with the real font; the second ends in "…" when the name goes on. */
function twoLines(name: string, measure: Measure): string[] {
  const fit = (s: string) => measure(s, 600) <= TEXT;
  const cut = (s: string) => {
    let out = s;
    while (out.length > 1 && !fit(`${out}…`)) out = out.slice(0, -1);
    return `${out.trimEnd()}…`;
  };
  const words = name.split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  let first = words[0];
  let i = 1;
  while (i < words.length && fit(`${first} ${words[i]}`)) first += ` ${words[i++]}`;
  if (!fit(first)) return [cut(first)];
  const rest = words.slice(i).join(" ");
  if (!rest) return [first];
  return [first, fit(rest) ? rest : cut(rest)];
}

/** Bottom-row x positions (spec: one 116; two 58, 174; three 0, 116, 232; a "+n" box at 0, the others from 40). */
function bottomXs(boxes: PreviewBox[]): number[] {
  const more = boxes[0]?.state === "more";
  const rest = more ? boxes.length - 1 : boxes.length;
  const base = more ? [40, 136, 232] : rest === 1 ? [116] : rest === 2 ? [58, 174] : [0, 116, 232];
  return boxes.map((_, i) => (more ? (i === 0 ? 0 : base[i - 1]) : base[i]));
}

/**
 * The composer's family drawing (phase 04 Task 15 step 11, spec-editor §5.5): two people on top, their children
 * below, new people framed in the accent with a "Baru" tag. Pure SVG from `composerPreview`; nothing moves but new
 * boxes fading in.
 */
export default function FamilyPreview({ diagram, label, phone = false }: FamilyPreviewProps) {
  const { t } = useI18n();
  const measure = useMemo(() => canvasMeasure(), []);
  const newWord = t("composer.new");
  const tagW = Math.ceil(measure(newWord, 600)) + 16;
  const topNew = diagram.top.some((b) => b.state === "new");
  const bottomNew = diagram.bottom.some((b) => b.state === "new");
  const dy = topNew ? TAG_H + 8 : 0;
  // A couple alone (Pasangan) has no bottom row: the drawing ends under the top boxes.
  const height = (!diagram.bottom.length ? H : bottomNew ? 168 : 136) + dy;
  // One person on top (a sibling's parents not known yet): centred, the stem straight from them.
  const single = diagram.top.length === 1;
  const topXs = single ? [116] : TOP_X;
  const xs = bottomXs(diagram.bottom);
  const centres = diagram.bottom.map((b, i) => xs[i] + (b.state === "more" ? 16 : W / 2));
  const stemTop = single ? H : diagram.married ? 22 : 56;
  const left = Math.min(160, ...centres);
  const right = Math.max(160, ...centres);

  const box = (b: PreviewBox, x: number, y: number, tag: "above" | "below") => {
    const more = b.state === "more";
    const w = more ? 32 : W;
    const lines = more ? [b.label] : twoLines(b.label, measure);
    const lock = diagram.locked && b.state === "new";
    const cls = `fp-box is-${b.state}`;
    const cx = x + w / 2 + (lock ? 10 : 0);
    const first = y + H / 2 - (lines.length - 1) * 8;
    return (
      <g key={b.key} className={b.state === "new" ? "fp-new" : undefined}>
        <title>{b.label}</title>
        <rect className={cls} x={x + 0.75} y={y + 0.75} width={w - 1.5} height={H - 1.5} rx={6} />
        {lock && <Lock x={x + 6} y={y + H / 2 - 8} width={16} height={16} className="fp-lock" aria-hidden />}
        {lines.map((line, i) => (
          <text key={i} className={`fp-name is-${b.state}`} x={cx} y={first + i * 16} textAnchor="middle" dominantBaseline="central">
            {line}
          </text>
        ))}
        {b.state === "new" && (
          <g className="fp-tag">
            <rect x={x + w / 2 - tagW / 2} y={tag === "below" ? y + H + 8 : y - 8 - TAG_H} width={tagW} height={TAG_H} rx={6} />
            <text x={x + w / 2} y={(tag === "below" ? y + H + 8 : y - 8 - TAG_H) + TAG_H / 2} textAnchor="middle" dominantBaseline="central">
              {newWord}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <svg
      className="fp"
      viewBox={`0 0 320 ${height}`}
      width={phone ? "100%" : 320}
      height={phone ? undefined : height}
      role="img"
      aria-label={label}
    >
      <g transform={dy ? `translate(0 ${dy})` : undefined}>
        <g className="fp-lines">
          {single ? null : diagram.married ? (
            <>
              <line x1={136} y1={20} x2={184} y2={20} />
              <line x1={136} y1={24} x2={184} y2={24} />
            </>
          ) : (
            <path d="M92 44V56H228V44" fill="none" />
          )}
          {diagram.bottom.length > 0 && (
            <>
              <line x1={160} y1={stemTop} x2={160} y2={BAR_Y} />
              <line x1={left} y1={BAR_Y} x2={right} y2={BAR_Y} />
              {diagram.bottom.map((b, i) => (
                <line key={b.key} x1={centres[i]} y1={BAR_Y} x2={centres[i]} y2={ROW2_Y} className={b.mark === "raised" ? "is-raised" : undefined} />
              ))}
            </>
          )}
        </g>
        {diagram.bottom.map((b, i) =>
          b.mark === "adopted" ? <circle key={`ring-${b.key}`} className="fp-ring" cx={centres[i]} cy={BAR_Y + 7} r={4.25} /> : null
        )}
        {diagram.top.slice(0, 2).map((b, i) => box(b, topXs[i], 0, "above"))}
        {diagram.bottom.map((b, i) => box(b, xs[i], ROW2_Y, "below"))}
      </g>
    </svg>
  );
}
