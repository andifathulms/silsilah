import { memo, type CSSProperties } from "react";
import { Archive, ArrowUpRight, CircleHelp, Clock, LocateFixed, User, UserCheck } from "lucide-react";
import GenderGlyph from "@/components/ui/GenderGlyph";
import type { CardModel } from "@/lib/card-fit";

const LEAD = { clock: Clock, "circle-help": CircleHelp, "arrow-up-right": ArrowUpRight } as const;
const SLOT = { clock: Clock, "locate-fixed": LocateFixed, "user-check": UserCheck, archive: Archive } as const;
const FRAME: Record<CardModel["frame"], string> = {
  living: "",
  deceased: " is-deceased",
  pending: " is-pending",
  archived: " is-archived",
  reference: " is-ref",
};

export interface TreeCardProps {
  card: CardModel;
  /** "node": a real card (`data-node`); "ref": a reference card "sudah tampil" (`data-ref`, §12.1). */
  kind: "node" | "ref";
  personId: number;
  gender: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The canvas's one Tab stop (roving tabindex, spec-editor §11.1). */
  tabbable: boolean;
  /** A pending ghost: its proposal's id (`data-ghost`). */
  ghostRequest?: number;
  /** The layer fading out after a level switch: no data attributes, never a Tab stop. */
  bare?: boolean;
  /** The share's first reveal (Task 18): its class and `--row`. */
  motion?: { cls: string; style?: CSSProperties };
  /** The poster (07): false draws no years line, the name centred in the card. Default true. */
  years?: boolean;
  /** The poster (07): a 24 x 24 photo in place of the gender glyph, in the glyph's shape (DECISIONS §10 #4). */
  photo?: string;
}

/**
 * One tree card (DECISIONS §8.2, §12.1-§12.3), positioned in world px. Server-safe: no hooks, no handlers; TreeView
 * handles every event by delegation on the world element. No initials, no chevron, no badge; a photo only on the poster.
 */
function TreeCard({ card, kind, personId, gender, x, y, w, h, tabbable, ghostRequest, bare, motion, years = true, photo }: TreeCardProps) {
  const cls = "node" + FRAME[card.frame] + (card.selected ? " is-selected" : "") + (years ? "" : " no-years") + (motion ? ` ${motion.cls}` : "");
  const shape = gender === "male" ? "is-m" : gender === "female" ? "is-f" : "is-x";
  const Lead = card.lead ? LEAD[card.lead] : null;
  const Slot = card.slot ? SLOT[card.slot.icon] : null;
  return (
    <button type="button" className={cls} {...(bare ? {} : kind === "ref" ? { "data-ref": personId } : { "data-node": personId })}
      {...(ghostRequest != null && !bare ? { "data-ghost": ghostRequest } : {})} tabIndex={tabbable && !bare ? 0 : -1}
      aria-label={card.aria} aria-pressed={kind === "node" ? card.selected : undefined} title={card.title}
      style={{ left: x, top: y, width: w, height: h, ...motion?.style }}>
      {card.tab && <span className="you" aria-hidden="true">{card.tab.icon && <User size={16} aria-hidden="true" />}{card.tab.word}</span>}
      {card.tab && " "}
      {card.glyph && (photo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img className={`glyph ${shape} glyph-photo`} src={photo} alt="" width={24} height={24} />
        : <GenderGlyph gender={gender} size={24} />)}
      <span className={`nm${card.nameTone === "soft" ? " tone-soft" : ""}`}>{card.nameCut
        ? <>{card.nameCut}<span className="nm-rest">{card.name.slice(card.nameCut.length)}</span></>
        : card.name}</span>
      {/* Text joined without a space reads as one word ("Rahmanlahir") to tools that read the visible text (axe
          label-content-name-mismatch); a whitespace-only text node is not a grid item, so the layout is unchanged. */}
      {years && " "}
      {years && <span className={`yr tone-${card.yearsTone}${card.yearsWeight === 600 ? " w600" : ""}`}>
        {Lead && <Lead size={16} aria-hidden="true" className={`lead tone-${card.leadTone}`} />}
        {/* The whole line is in the DOM; CSS cuts it with "…" (owner ruling 2026-12-21: the visible text stays a run
            inside the aria-label). `card.years` is the measured cut, which the layout and the title use. */}
        <span className="yt">{card.yearsText}</span>
        {Slot && <Slot size={16} aria-hidden="true" className={`slot tone-${card.slot!.tone}`} />}
      </span>}
    </button>
  );
}

export default memo(TreeCard);
