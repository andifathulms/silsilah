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
  /** The layer fading out after a level switch: no `data-fold`, never a Tab stop. */
  bare?: boolean;
  /** Ikhtisar's screen-space overlay: no world position; TreeView's camera host writes its transform per frame. */
  screen?: boolean;
}

/**
 * The "N anak" pill of a folded family (DECISIONS §8.4, §12.13, §12.14): a 32 px pill in a 48 screen-px hit box at
 * every k (`--inv-k`). `data-fold` is the family's key (FoldFamily.key), not a person id. Server-safe.
 */
function FoldPill({ pill, text, label, tabbable, bare, screen }: FoldPillProps) {
  return (
    <button type="button" className="fold-hit" {...(bare ? {} : { "data-fold": pill.key.slice("fold:".length) })}
      aria-label={label} tabIndex={tabbable && !bare ? 0 : -1} style={screen ? undefined : { left: pill.x, top: pill.y }}>
      <span className="fold-pill">{text}<ChevronDown size={16} aria-hidden="true" /></span>
    </button>
  );
}

export default memo(FoldPill);
