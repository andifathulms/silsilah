import { memo } from "react";
import { Check, Clock } from "lucide-react";
import type { ChipSpec } from "@/lib/tree-lines";

/** A chip on a line (DECISIONS §8.4), positioned in world px. Hidden from screen readers: the card labels and the
 * legend carry the meaning. Server-safe. */
function LineChip({ chip }: { chip: ChipSpec }) {
  const cls = "line-chip" + (chip.tone === "pending" ? " is-pending" : chip.tone === "success" ? " is-success" : "") +
    (chip.anchor === "centre" ? " is-centre" : "");
  return (
    <span className={cls} style={{ left: chip.x, top: chip.y }} aria-hidden="true">
      {chip.tone === "pending" && <Clock size={16} aria-hidden="true" />}
      {chip.tone === "success" && <Check size={16} aria-hidden="true" />}
      {chip.text}
    </span>
  );
}

export default memo(LineChip);
