"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal, flushSync } from "react-dom";
import TreeScene from "@/components/tree-view/TreeScene";
import { tableMeasure } from "@/lib/card-fit";
import type { Locale } from "@/lib/locale";
import { fullName } from "@/lib/people";
import { previewLabels, MARGIN, TITLE_BAND, FOOTER_BAND, FOOTER_BAND_QR, LABEL_H } from "@/lib/poster";
import type { TreeLayout } from "@/lib/tree-layout";
import type { Person, Relationship } from "@/lib/types";

/** The poster's print drawing carries the generation rail at its left: 64 px more layout width (07 Task 30.6). */
export const RAIL_PX = 64;
/** 1 mm in CSS px. */
const PX_PER_MM = 96 / 25.4;
/** The QR code on paper, mm. */
const QR_MM = 22;

export interface PosterSheetProps {
  mode: "screen" | "print";
  layout: TreeLayout;
  /** Every person of the tree by id (names already carry nicknames when they are on). */
  people: Map<number, Person>;
  relationships: Relationship[];
  /** sheetFit() of the layout plus the rail. */
  fit: { w: number; h: number; landscape: boolean; scale: number };
  title: string;
  subtitle: string;
  footer: string;
  /** The QR code's picture, or null for none. */
  qr: string | null;
  /** "Jejak Silsilah · Gratis" when the plan has no hd export. */
  watermark: string | null;
  locale: Locale;
  privateMarks: boolean;
  years: boolean;
  photos?: Map<number, string>;
  /** Screen: the sheet's accessible name. */
  label?: string;
}

/** The watermark: three times at -24°, under the tree and above the paper, never over text (07 Task 30.8). */
function Watermark({ text }: { text: string }) {
  return (
    <div className="poster-wm" aria-hidden="true">
      <span>{text}</span>
      <span>{text}</span>
      <span>{text}</span>
    </div>
  );
}

/**
 * One poster sheet (07 Tasks 30.5-30.6, DECISIONS §8.6, §11.22). `screen`: the paper in proportion, the tree in
 * Ikhtisar (bars and 14 px labels that do not scale), inert, named as a picture. `print`: the same sheet in
 * millimetres, the tree in Baca with the rail, mounted in a portal on <body> only between `beforeprint` and
 * `afterprint`, so the page never holds two tree worlds.
 */
export default function PosterSheet(props: PosterSheetProps) {
  return props.mode === "print" ? <PrintSheet {...props} /> : <ScreenSheet {...props} />;
}

function ScreenSheet({ layout, people, relationships, fit, title, subtitle, footer, qr, watermark, locale, privateMarks, label }: PosterSheetProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<{ w: number; h: number; u: number } | null>(null);
  useLayoutEffect(() => {
    const el = areaRef.current;
    const paper = el?.closest<HTMLElement>(".poster-paper");
    if (!el || !paper) return;
    const read = () => setArea({ w: el.clientWidth, h: el.clientHeight, u: paper.clientWidth / fit.w });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    ro.observe(paper);
    read();
    return () => ro.disconnect();
  }, [fit.w]);
  const lw = layout.width + RAIL_PX;
  const lh = layout.height;
  // In proportion to the paper (mm per px × px per mm), never larger than the box the bands leave for the tree.
  const k = area && lw > 0 && lh > 0 ? Math.min(fit.scale * area.u, area.w / lw, area.h / lh) : 0;
  const names = useMemo(() => new Map(layout.nodes.map((n) => [n.id, fullName(people.get(n.id) ?? n.person)])), [layout, people]);
  const labels = useMemo(
    () => (k > 0 ? previewLabels(layout, k, names, (s) => tableMeasure(s, 600) - 0.14 * [...s].length) : []),
    [layout, k, names]
  );
  const left = area ? (area.w - lw * k) / 2 + RAIL_PX * k : 0;
  const top = area ? (area.h - lh * k) / 2 : 0;
  const u = area?.u ?? 0;
  const footerMm = qr ? FOOTER_BAND_QR : FOOTER_BAND;
  return (
    <div className="poster-paper poster-sheet" data-theme="light" role="img" aria-label={label}
      style={{ aspectRatio: `${fit.w} / ${fit.h}`, width: `min(100%, calc((100vh - 240px) * ${fit.w / fit.h}))`, padding: MARGIN * u }}>
      <div className="poster-in" inert>
        <div className="poster-head" style={{ minHeight: TITLE_BAND * u }}>
          <p className="poster-title">{title}</p>
          {subtitle && <p className="poster-sub">{subtitle}</p>}
        </div>
        <div className="poster-area" ref={areaRef}>
          {watermark && <Watermark text={watermark} />}
          {k > 0 && (
            <>
              <div className="poster-cam" style={{ left, top, transform: `scale(${k})`, "--inv-k": 1 / k } as CSSProperties}>
                <TreeScene layout={layout} people={people} relationships={relationships} preset="full" locale={locale}
                  privateMarks={privateMarks} level="ikhtisar" paper />
              </div>
              <div className="poster-labels" style={{ left, top }}>
                {labels.map((l) => {
                  const text = names.get(l.id) ?? "";
                  const w = tableMeasure(text, 600) - 0.14 * [...text].length + 14;
                  return (
                    <span key={l.id} className="ov-label" aria-hidden="true"
                      style={{ transform: `translate(${l.x - w / 2}px, ${l.y - LABEL_H / 2}px)` }}>{text}</span>
                  );
                })}
              </div>
            </>
          )}
        </div>
        <div className="poster-foot" style={{ minHeight: footerMm * u }}>
          <p>{footer}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr && <img className="poster-qr" src={qr} alt="" width={48} height={48} />}
        </div>
      </div>
    </div>
  );
}

function PrintSheet({ layout, people, relationships, fit, title, subtitle, footer, qr, watermark, locale, privateMarks, years, photos }: PosterSheetProps) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    // flushSync: the sheet is in the document before the browser lays out the print, so its own menu works too.
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  if (!printing) return null;
  const footerMm = qr ? FOOTER_BAND_QR : FOOTER_BAND;
  const areaW = fit.w - 2 * MARGIN;
  const areaH = fit.h - 2 * MARGIN - TITLE_BAND - footerMm;
  const s = fit.scale; // mm per layout px
  const treeW = (layout.width + RAIL_PX) * s;
  const treeH = layout.height * s;
  return createPortal(
    <div className="poster-print">
      <style data-poster-page>{`@page { size: ${fit.w}mm ${fit.h}mm; margin: 0 }`}</style>
      <div className="poster-print-paper poster-sheet" data-theme="light"
        style={{ width: `${fit.w}mm`, height: `${fit.h}mm`, padding: `${MARGIN}mm` }}>
        <div className="poster-print-head" style={{ height: `${TITLE_BAND}mm` }}>
          <p className="poster-print-title">{title}</p>
          {subtitle && <p className="poster-print-sub">{subtitle}</p>}
        </div>
        <div className="poster-print-area" style={{ width: `${areaW}mm`, height: `${areaH}mm` }}>
          {watermark && <Watermark text={watermark} />}
          <div className="poster-print-cam"
            style={{ left: `${(areaW - treeW) / 2 + RAIL_PX * s}mm`, top: `${(areaH - treeH) / 2}mm`, transform: `scale(${s * PX_PER_MM})` }}>
            <TreeScene layout={layout} people={people} relationships={relationships} preset="full" locale={locale}
              privateMarks={privateMarks} level="baca" paper rail years={years} photos={photos} />
          </div>
        </div>
        <div className="poster-print-foot" style={{ height: `${footerMm}mm` }}>
          <p>{footer}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr && <img src={qr} alt="" style={{ width: `${QR_MM}mm`, height: `${QR_MM}mm` }} />}
        </div>
      </div>
    </div>,
    document.body
  );
}
