"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleHelp, Info } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import GenderGlyph from "@/components/ui/GenderGlyph";
import IconButton from "@/components/ui/IconButton";
import Popover from "@/components/ui/Popover";
import { GATES } from "@/lib/gates";
import { useI18n } from "@/lib/i18n";
import { treeWords, wordFill, type LegendKey } from "@/lib/tree-words";

export interface LegendProps {
  /** "redacted": the public link and Pembaca (§12.17: a legend lists only what its viewer can see). */
  audience: "member" | "redacted";
  /** Leluhur: changes no row in this phase (members see "Belum diisi" in every view, §8.9; Appendix 1 item 17). */
  leluhur?: boolean;
  presentation: "popover" | "sheet";
}

/** The rows of DECISIONS §8.9 in order: [key, members only, gate]. */
const ROWS: [LegendKey, boolean, boolean][] = [
  ["descent", false, true],
  ["couple", false, true],
  ["divorce", true, true],
  ["widowed", false, true],
  ["coparent", false, true],
  ["adopted", true, true],
  ["raised", true, GATES.asuh],
  ["twins", false, GATES.kembar],
  ["deceased", false, true],
  ["gender", false, true],
  ["pending", true, true],
  ["placeholder", true, true],
  ["unknownPerson", false, GATES.placeholderPerson],
  ["reference", false, true],
  ["path", false, true],
];

/** Each row's 48 x 24 drawing (the kit's glyphs.json), in the tree's own line classes. */
function Glyph({ k, until }: { k: LegendKey; until: string }) {
  if (k === "gender")
    return (
      <span className="legend-glyphs" aria-hidden="true">
        <GenderGlyph gender="male" size={16} />
        <GenderGlyph gender="female" size={16} />
        <GenderGlyph gender="" size={16} />
      </span>
    );
  if (k === "unknownPerson")
    return <span className="legend-glyphs legend-unknown" aria-hidden="true"><CircleHelp size={16} aria-hidden="true" /></span>;
  const svg = (children: React.ReactNode) => (
    <svg className="tree-svg legend-svg" width="48" height="24" viewBox="0 0 48 24" fill="none" aria-hidden="true">{children}</svg>
  );
  switch (k) {
    case "descent":
      return svg(<path className="line-descent" d="M6 4 H42 M24 4 V20" />);
    case "couple":
      return svg(<><path className="line-couple" d="M4 12 H44" /><path className="line-couple-gap" d="M4 12 H44" /></>);
    case "widowed":
      return (
        <>
          {svg(<><path className="line-couple" d="M4 12 H44" /><path className="line-couple-gap" d="M4 12 H44" /></>)}
          <span className="line-chip" aria-hidden="true">{until}</span>
        </>
      );
    case "divorce":
      return svg(
        <>
          <path className="line-couple" d="M4 12 H19 M29 12 H44" />
          <path className="line-couple-gap" d="M4 12 H19 M29 12 H44" />
          <path className="line-tick" d="M19.17 14.83 L24.83 9.17 M23.17 14.83 L28.83 9.17" />
        </>
      );
    case "coparent":
      return svg(<path className="line-descent" d="M8 4 V12 H40 V4 M24 12 V22" />);
    case "adopted":
      return svg(<><path className="line-descent" d="M24 2 V22" /><circle className="line-ring" cx="24" cy="9" r="5" /></>);
    case "raised":
      return svg(<path className="line-foster" d="M24 3 V22" />);
    case "twins":
      return svg(<path className="line-descent" d="M24 2 V8 M24 8 L12 22 M24 8 L36 22" />);
    case "deceased":
      return svg(
        <>
          <rect className="legend-deceased" x="8.75" y="2.75" width="30.5" height="18.5" rx="5.25" />
          <rect className="legend-deceased-inner" x="11" y="5" width="26" height="14" rx="3" />
        </>
      );
    case "pending":
      return svg(<path className="line-pending" d="M24 2 V22" />);
    case "placeholder":
      return svg(<rect className="line-placeholder" x="8.75" y="2.75" width="30.5" height="18.5" rx="5.25" />);
    case "reference":
      return svg(
        <>
          <rect className="legend-reference" x="4.75" y="4.75" width="38.5" height="14.5" rx="4.25" />
          <path className="line-tick legend-reference-mark" d="M21 15 L27 9 M22.5 9 H27 V13.5" />
        </>
      );
    case "path":
      return svg(<path className="line-path" d="M6 4 H24 V20" />);
  }
  return null;
}

/**
 * "Keterangan" (DECISIONS §8.9, §9 row 26, §12.16-§12.18; CONTRACTS §5.1 row 26): an outline button that opens the
 * legend as a popover (desktop) or a full bottom sheet (phone), each label after its drawing, rows filtered by audience
 * and GATES. Esc (the popover's and the sheet's layer), "Tutup" and, on the sheet, dragging it down close it; focus
 * returns to the button.
 */
export default function Legend({ audience, presentation }: LegendProps) {
  const { locale } = useI18n();
  const words = treeWords(locale);
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  const until = wordFill(words.chip.until, { year: 2015 });
  const rows = ROWS.filter(([, member, gate]) => gate && !(member && audience === "redacted"));
  const list = (
    <ul className="legend-list">
      {rows.map(([k]) => (
        <li key={k} className="legend-row">
          <Glyph k={k} until={until} />
          <span className="legend-label">{words.legend.rows[k]}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <span className="legend-anchor" ref={(el) => { anchorRef.current = el?.querySelector("button") ?? null; }}>
        <Button variant="outline" icon={Info} data-testid="legend-button" aria-expanded={open}
          onClick={() => setOpen((o) => !o)}>
          {words.legend.button}
        </Button>
      </span>
      {presentation === "popover" ? (
        <Popover open={open} onClose={close} title={words.legend.title} width={400} anchorRef={anchorRef}>
          {list}
        </Popover>
      ) : open && createPortal(
        // On the body, so the modal sheet and its scrim sit above the canvas chrome's stacking context.
        <BottomSheet detent="full" label={words.legend.title} modal onClose={close}
          onDetentChange={(d) => { if (d === "peek") close(); }}>
          <div className="legend-head">
            <h3>{words.legend.title}</h3>
            <IconButton kind="close" label={words.legend.close} onClick={close} />
          </div>
          {list}
        </BottomSheet>,
        document.body
      )}
    </>
  );
}
