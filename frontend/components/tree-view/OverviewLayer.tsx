"use client";

import { Fragment, type Ref } from "react";
import type { ChipSpec, PillSpec } from "@/lib/tree-lines";
import { treeWords, wordFill } from "@/lib/tree-words";
import type { Locale } from "@/lib/locale";
import FoldPill from "./FoldPill";
import LineChip from "./LineChip";

export interface OverviewLabel {
  id: number;
  text: string;
}

export interface OverviewLayerProps {
  /** Ikhtisar only; empty in Baca. */
  pills: PillSpec[];
  /** The chips on the selected person's own lines. */
  chips: ChipSpec[];
  /** At most 40, chosen by TreeView. */
  labels: OverviewLabel[];
  tabStopId?: number | null;
  locale: Locale;
  /** Fading in after a level switch. */
  entering: boolean;
  overlayRef?: Ref<HTMLDivElement>;
}

/**
 * Ikhtisar's screen-space overlay (DECISIONS §8.6, TREE-STYLE.md: chips and pills in screen space): the fold pills with
 * their stems, the selected person's chips and up to 40 name labels, all at their screen size (14 px text at every k).
 * Nothing here carries a position from React: TreeView's camera host writes each element's `transform` per frame, in
 * the order rendered (`.ov-stem` and `.fold-hit` in the order of `pills`, then `.line-chip`, then `.ov-label`).
 */
export default function OverviewLayer({ pills, chips, labels, tabStopId, locale, entering, overlayRef }: OverviewLayerProps) {
  const words = treeWords(locale);
  return (
    <div ref={overlayRef} className={"tree-overlay" + (entering ? " lv-in" : "")}>
      {pills.map((pill) => {
        const text = pill.count === 1 ? words.fold.child : wordFill(words.fold.children, { n: pill.count });
        return (
          <Fragment key={pill.key}>
            <span className="ov-stem" aria-hidden="true" />
            <FoldPill pill={pill} text={text} label={wordFill(words.fold.open, { text })} screen
              tabbable={tabStopId != null && pill.parents.includes(tabStopId)} />
          </Fragment>
        );
      })}
      {chips.map((c) => <LineChip key={c.key} chip={c} screen />)}
      {labels.map((l) => <span key={l.id} className="ov-label" aria-hidden="true">{l.text}</span>)}
    </div>
  );
}
