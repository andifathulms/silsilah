import { memo } from "react";
import { ChevronDown } from "lucide-react";
import type { PillSpec } from "@/lib/tree-lines";

export interface FoldPillProps {
  pill: PillSpec;
  /** "{n} anak", "1 anak". */
  text: string;
  /** "{text}, buka". */
  label: string;
  /** Only the pills of the families of the canvas's tab-stop card are Tab stops (spec-editor §11.1). */
  tabbable: boolean;
}

/**
 * The "N anak" pill of a folded family (DECISIONS §8.4, §12.13, §12.14): a 32 px pill in a 48 screen-px hit box at
 * every k (`--inv-k`). `data-fold` is the family's key (FoldFamily.key), not a person id. Server-safe.
 */
function FoldPill({ pill, text, label, tabbable }: FoldPillProps) {
  return (
    <button type="button" className="fold-hit" data-fold={pill.key.slice("fold:".length)} aria-label={label}
      tabIndex={tabbable ? 0 : -1} style={{ left: pill.x, top: pill.y }}>
      <span className="fold-pill">{text}<ChevronDown size={16} aria-hidden="true" /></span>
    </button>
  );
}

export default memo(FoldPill);
