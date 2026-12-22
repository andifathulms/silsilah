"use client";

import { forwardRef, useId } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import Checkbox from "@/components/ui/Checkbox";
import Field, { Input } from "@/components/ui/Field";
import IconButton from "@/components/ui/IconButton";
import PersonPicker, { usePersonIndex } from "@/components/ui/PersonPicker";
import RadioCardGroup from "@/components/ui/RadioCard";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useI18n } from "@/lib/i18n";
import { PAPERS, PAPER_SIZES, TEXT_MAX, type Content, type Direction, type PaperSize, type PosterOptions as Options } from "@/lib/poster";
import type { Person, Relationship } from "@/lib/types";

/** A small outline of each paper in proportion: A1 is 24 px tall (07 Task 30.3). */
const PAPER_ICONS = Object.fromEntries(
  PAPER_SIZES.map((size) => {
    const h = (PAPERS[size].h / PAPERS.a1.h) * 24;
    const w = (PAPERS[size].w / PAPERS.a1.h) * 24;
    const Icon = forwardRef<SVGSVGElement, LucideProps>(function PaperIcon({ className }, ref) {
      return (
        <svg ref={ref} className={className} width={20} height={24} viewBox="0 0 20 24" aria-hidden="true">
          <rect x={(20 - w) / 2 + 0.75} y={(24 - h) / 2 + 0.75} width={w - 1.5} height={h - 1.5} rx={1} fill="none"
            stroke="currentColor" strokeWidth={1.5} />
        </svg>
      );
    });
    return [size, Icon as unknown as LucideIcon];
  })
) as Record<PaperSize, LucideIcon>;

export interface PosterOptionsProps {
  options: Options;
  /** The person each of the two choices names (Keturunan dari, Leluhur dari). */
  picks: { keturunan: number | null; leluhur: number | null };
  onChange: (patch: Partial<Options>) => void;
  onPick: (isi: "keturunan" | "leluhur", id: number | null) => void;
  /** Generations of the chosen set before the stepper cuts it. */
  generations: number;
  people: Person[];
  relationships: Relationship[];
  youId: number | null;
  hasPhotos: boolean;
  hasLink: boolean;
}

/** The options column (Paket frame 8): what is on the poster, generations, paper, orientation, titles, what shows. */
export default function PosterOptions({ options: o, picks, onChange, onPick, generations, people, relationships, youId, hasPhotos, hasLink }: PosterOptionsProps) {
  const { t } = useI18n();
  const uid = useId();
  const index = usePersonIndex(people, relationships);
  const gen = o.gen ?? generations;
  const content: Content[] = ["semua", "keturunan", "leluhur"];
  return (
    <div className="poster-options">
      <fieldset className="poster-group">
        <legend>{t("poster.content")}</legend>
        <div className="radio-group">
          {content.map((isi) => (
            <div key={isi} className="poster-choice">
              <label className="choice">
                <span className="choice-control">
                  <input type="radio" name={`${uid}-isi`} checked={o.isi === isi} onChange={() => onChange({ isi })} />
                  <span className="choice-dot" aria-hidden />
                </span>
                <span className="choice-words"><span>{t(`poster.isi.${isi}`)}</span></span>
              </label>
              {isi !== "semua" && (
                <fieldset className="poster-pick" disabled={o.isi !== isi}>
                  <PersonPicker people={people} relationships={relationships} index={index} label={t(`poster.isi.${isi}`)} hideLabel
                    value={picks[isi]} youId={youId} anchorId={youId} onChange={(id) => onPick(isi, id)} />
                </fieldset>
              )}
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="poster-group">
        <legend>{t("poster.gen")}</legend>
        <div className="poster-stepper">
          <IconButton kind="zoom-out" label={t("poster.genLess")} disabled={gen <= 1}
            onClick={() => onChange({ gen: Math.max(1, gen - 1) })} />
          <span className="poster-step-value" aria-live="polite">
            {gen >= generations ? t("poster.genAll", { n: generations }) : String(gen)}
          </span>
          <IconButton kind="zoom-in" label={t("poster.genMore")} disabled={gen >= generations}
            onClick={() => onChange({ gen: gen + 1 >= generations ? null : gen + 1 })} />
        </div>
      </fieldset>

      <div className="poster-group">
        <RadioCardGroup<PaperSize> label={t("poster.size")} name={`${uid}-paper`} value={o.ukuran}
          onChange={(ukuran) => onChange({ ukuran })}
          options={PAPER_SIZES.map((size) => ({ value: size, title: t(`poster.paper.${size}`), icon: PAPER_ICONS[size] }))} />
      </div>

      <div className="poster-group">
        <p className="poster-legend" id={`${uid}-dir`}>{t("poster.dir")}</p>
        <SegmentedControl<Direction> label={t("poster.dir")} value={o.arah} onChange={(arah) => onChange({ arah })}
          options={(["auto", "mendatar", "tegak"] as Direction[]).map((d) => ({ value: d, label: t(`poster.dir.${d}`) }))} />
      </div>

      <div className="poster-group poster-texts">
        <Field label={t("poster.judul")}>
          <Input value={o.judul} maxLength={TEXT_MAX} onChange={(e) => onChange({ judul: e.target.value })} />
        </Field>
        <Field label={t("poster.sub")}>
          <Input value={o.sub} maxLength={TEXT_MAX} placeholder={t("poster.subPlaceholder")} onChange={(e) => onChange({ sub: e.target.value })} />
        </Field>
      </div>

      <fieldset className="poster-group">
        <legend>{t("poster.show")}</legend>
        <div className="poster-checks">
          <Checkbox label={t("poster.show.tahun")} checked={o.tahun} onChange={(tahun) => onChange({ tahun })} />
          <Checkbox label={t("poster.show.foto")} checked={hasPhotos && o.foto} disabled={!hasPhotos}
            reason={hasPhotos ? undefined : t("poster.noPhotos")} onChange={(foto) => onChange({ foto })} />
          <Checkbox label={t("poster.show.panggilan")} checked={o.panggilan} onChange={(panggilan) => onChange({ panggilan })} />
          <Checkbox label={t("poster.show.qr")} checked={hasLink && o.qr} disabled={!hasLink}
            reason={hasLink ? undefined : t("poster.noLink")} onChange={(qr) => onChange({ qr })} />
        </div>
      </fieldset>
    </div>
  );
}
