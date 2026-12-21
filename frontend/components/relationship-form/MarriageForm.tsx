"use client";

import { useId } from "react";
import { NO_DATE, type DateValue, type MarriageStatus } from "@/lib/composer";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person, Relationship } from "@/lib/types";
import Chip from "@/components/ui/Chip";
import DateInput from "@/components/ui/DateInput";
import SegmentedControl from "@/components/ui/SegmentedControl";

export interface MarriageValues {
  start: DateValue;
  /** What was typed; null: not touched, so "Ditinggal wafat" takes the partner's date of death. */
  end: DateValue | null;
  status: MarriageStatus;
  /** Both partners living and "Ditinggal wafat": the one to mark as deceased (an update_person in the same bundle). */
  died: number | null;
}

const STATUSES: MarriageStatus[] = ["married", "divorce", "death"];

/** A stored marriage as the form's values. */
export function marriageValuesOf(rel: Relationship): MarriageValues {
  const status: MarriageStatus = rel.end_reason === "death" ? "death" : rel.end_reason === "divorce" || rel.end_date ? "divorce" : "married";
  return {
    start: { date: rel.start_date ?? null, precision: rel.start_date_precision ?? "exact" },
    end: status !== "married" && rel.end_date ? { date: rel.end_date, precision: rel.end_date_precision ?? "exact" } : null,
    status,
    died: null,
  };
}

/** The partner whose death ended it: the one who died first. */
export function deceasedPartner(a: Person, b: Person): Person | null {
  const dead = [a, b].filter((p) => !p.is_living);
  if (dead.length < 2) return dead[0] ?? null;
  const [x, y] = dead;
  if (!x.death_date) return y.death_date ? y : x;
  if (!y.death_date) return x;
  return x.death_date <= y.death_date ? x : y;
}

/** The end date that will be saved. */
export function effectiveEnd(v: MarriageValues, a: Person, b: Person): DateValue {
  if (v.status === "married") return NO_DATE;
  if (v.end) return v.end;
  if (v.status === "divorce") return NO_DATE;
  const who = deceasedPartner(a, b);
  return who?.death_date ? { date: who.death_date, precision: who.death_date_precision ?? "exact" } : NO_DATE;
}

/** Both dates exact and the end first (spec-editor §4.15 AC): the save waits. */
export function endBeforeStart(v: MarriageValues, a: Person, b: Person): boolean {
  const end = effectiveEnd(v, a, b);
  return !!v.start.date && !!end.date && v.start.precision === "exact" && end.precision === "exact" && end.date < v.start.date;
}

export interface MarriageFormProps {
  start: DateValue;
  end: DateValue | null;
  status: MarriageStatus;
  died?: number | null;
  a: Person;
  b: Person;
  onChange: (patch: Partial<MarriageValues>) => void;
  /** Which date field started or stopped blocking the save. */
  onValidity?: (field: "start" | "end", ok: boolean) => void;
}

/** The fields of a marriage (spec-editor §4.15; BOARDS Ubah 3, 4): used by MarriageView and "Hubungkan dua orang". */
export default function MarriageForm({ start, end, status, died = null, a, b, onChange, onValidity }: MarriageFormProps) {
  const { t } = useI18n();
  const uid = useId();
  const values: MarriageValues = { start, end, status, died };
  const shown = effectiveEnd(values, a, b);
  const who = deceasedPartner(a, b);
  const bad = endBeforeStart(values, a, b);
  const sameAsDeath = status === "death" && !!who?.death_date && shown.date === who.death_date;
  const bothLiving = a.is_living && b.is_living;

  return (
    <>
      <DateInput id={`${uid}-start`} label={t("marriage.start")} value={start} onChange={(v) => onChange({ start: v })} onValidity={(ok) => onValidity?.("start", ok)} />
      <div className="rc-group">
        <span className="rc-label">{t("composer.status")}</span>
        <SegmentedControl
          label={t("composer.status")}
          options={STATUSES.map((v) => ({ value: v, label: t(`composer.status.${v}`) }))}
          value={status}
          onChange={(next) => {
            onValidity?.("end", true); // the end field starts again
            onChange({ status: next, end: null, died: null });
          }}
        />
      </div>
      {status === "death" && bothLiving && (
        <div className="rc-group">
          <span className="rc-label">{t("marriage.who")}</span>
          <div className="rc-toggles">
            {[a, b].map((p) => (
              <Chip key={p.id} selected={died === p.id} onClick={() => onChange({ died: died === p.id ? null : p.id })}>
                {t("marriage.whoDied", { name: p.name })}
              </Chip>
            ))}
          </div>
        </div>
      )}
      {status !== "married" && (
        <div className="rc-group">
          <DateInput
            key={status}
            id={`${uid}-end`}
            label={t(status === "divorce" ? "marriage.end.divorce" : "marriage.end.death")}
            value={shown}
            error={bad ? t("marriage.endBeforeStart") : undefined}
            onChange={(v) => onChange({ end: v })}
            onValidity={(ok) => onValidity?.("end", ok)}
          />
          {sameAsDeath && who && <p className="rc-muted">{t("composer.sameAsDeath", { name: fullName(who) })}</p>}
        </div>
      )}
    </>
  );
}
