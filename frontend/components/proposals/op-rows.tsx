"use client";

import { useCallback } from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { day } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { refName } from "@/lib/proposals";
import { RELATIONSHIP_DATA_FIELDS } from "@/lib/types";
import type { ChangeOp, ChangeRequest, DatePrecision, Person } from "@/lib/types";
import DateInput from "@/components/ui/DateInput";
import Field, { Input, Textarea } from "@/components/ui/Field";
import GenderChoice from "@/components/ui/GenderChoice";
import Switch from "@/components/ui/Switch";

/** The order person fields are read in. */
export const FIELD_ORDER = [
  "title_prefix",
  "name",
  "title_suffix",
  "nickname",
  "marga",
  "other_names",
  "gender",
  "birth_date",
  "birth_date_precision",
  "death_date",
  "death_date_precision",
  "birth_order",
  "twin_group",
  "is_placeholder",
  "is_living",
  "birth_place",
  "origin_place",
  "domicile",
  "death_place",
  "burial_place",
  "burial_plot",
  "burial_lat",
  "burial_lng",
  "religion",
  "ethnicity",
  "notes",
];

export type OpFormat = (field: string, value: unknown, precision?: unknown) => string;

/** One value of a proposed change in words: `precision` dates a date ("± 1985"). */
export function useOpFormat(): OpFormat {
  const { t, locale } = useI18n();
  return useCallback(
    (field, value, precision = "exact") => {
      // The twin number is never shown: only whether the person is a twin.
      if (field === "twin_group") return value === null || value === undefined || value === "" ? t("cr.no") : t("cr.yes");
      if (field === "is_placeholder") return value === true ? t("cr.yes") : t("cr.no");
      if (value === null || value === undefined || value === "") return t("cr.empty");
      if (field === "is_living") return value ? t("hist.valueAlive") : t("hist.valueDead");
      if (field === "gender") return t(`gender.${value}`);
      if (field.endsWith("_precision")) return t(`pf.precision.${value}`);
      if (field === "end_reason") return t(`marriage.reason.${value}`);
      if (field === "is_biological") return value ? t("cr.biological") : t("cr.adopted");
      if (field === "nonbio_kind") return t(value === "raised" ? "cr.raised" : "cr.adopted");
      if (Array.isArray(value)) return value.length ? value.join(", ") : t("cr.empty");
      if (field.endsWith("_date")) return day(String(value), (precision || "exact") as DatePrecision, locale);
      return String(value);
    },
    [t, locale]
  );
}

/** The person fields an op shows: a date carries its own precision, so the precision fields have no row; a new
 *  person who is living needs no "Masih hidup" row. */
export function shownFields(op: ChangeOp): string[] {
  const keys = new Set(Object.keys(op.payload));
  // A changed precision alone still shows its date.
  for (const f of ["birth_date", "death_date"]) if (keys.has(`${f}_precision`)) keys.add(f);
  return FIELD_ORDER.filter(
    (f) => keys.has(f) && !f.endsWith("_precision") && !(op.action === "create_person" && f === "is_living" && op.payload[f] !== false)
  );
}

const precisionOf = (src: Record<string, unknown>, f: string, fallback?: Record<string, unknown>) =>
  (src[`${f}_precision`] ?? fallback?.[`${f}_precision`] ?? "exact") as DatePrecision;

/** An old value struck through, an arrow, the new value; each with its spoken word ("dari", "menjadi"). */
function Diff({ old, next }: { old: string; next: string }) {
  const { t } = useI18n();
  return (
    <span className="op-diff">
      <span className="op-old"><span className="sr-only">{t("review.was")} </span>{old}</span>
      <ArrowRight className="icon" size={16} aria-hidden />
      <span className="op-new"><span className="sr-only">{t("review.now")} </span>{next}</span>
    </span>
  );
}

export interface OpRowProps {
  op: ChangeOp;
  cr: ChangeRequest;
  people?: Person[];
  editing: boolean;
  values?: Record<string, unknown>;
  onEdit: (field: string, v: unknown) => void;
  idPrefix: string;
  /** Show the op's kind above its rows ("Ubah data"). */
  kind?: boolean;
}

/** One row per proposed change (Usulan page, Riwayat and the review view): label 14/20, value 16/24. */
export function OpRow({ op, cr, people, editing, values, onEdit, idPrefix, kind = true }: OpRowProps) {
  const { t } = useI18n();
  const fmt = useOpFormat();
  const label = (f: string) => (op.action === "create_person" && f === "birth_date" ? t("person.born") : t(`cr.field.${f}`));

  let body: React.ReactNode;
  if (op.action === "create_person" || op.action === "update_person") {
    const fields = shownFields(op);
    body = editing ? (
      <div className="op-fields is-editing">
        {fields.map((f) => (
          <FieldInput key={f} id={`${idPrefix}-${f}`} field={f} label={label(f)} values={values ?? op.payload} onChange={onEdit} />
        ))}
      </div>
    ) : (
      <dl className="op-fields">
        {fields.map((f) => {
          const isDate = f.endsWith("_date");
          const newValue = fmt(f, op.payload[f] ?? (isDate && op.action === "update_person" ? op.base[f] : undefined), isDate ? precisionOf(op.payload, f, op.base) : undefined);
          return (
            <div key={f} className="op-field">
              <dt>{label(f)}</dt>
              <dd>
                {op.action === "update_person" && (f in op.base || `${f}_precision` in op.base) ? (
                  <Diff old={fmt(f, op.base[f], isDate ? precisionOf(op.base, f) : undefined)} next={newValue} />
                ) : (
                  <span className="op-value">{newValue}</span>
                )}
                {op.original_payload && op.original_payload[f] !== op.payload[f] && (
                  <span className="op-note">{t("cr.editedByAdmin", { value: fmt(f, op.original_payload[f]) })}</span>
                )}
                {op.conflicts.includes(f) && (
                  <span className="op-note is-conflict"><AlertTriangle size={16} aria-hidden /> {t("cr.conflict")}</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    );
  } else if (op.action === "update_relationship") {
    const fields = RELATIONSHIP_DATA_FIELDS.filter((f) => f in op.payload && !f.endsWith("_precision"));
    for (const f of ["start_date", "end_date"] as const) if (`${f}_precision` in op.payload && !fields.includes(f)) fields.push(f);
    body = (
      <>
        <p className="op-rel">
          <b>{refName(cr, op.base.person_a, people)}</b> {op.base.type === "spouse" ? t("cr.spouseOf") : t("cr.parentOf")}{" "}
          <b>{refName(cr, op.base.person_b, people)}</b>
        </p>
        <dl className="op-fields">
          {fields.map((f) => {
            const isDate = f.endsWith("_date");
            const next = fmt(f, f in op.payload ? op.payload[f] : op.base[f], isDate ? precisionOf(op.payload, f, op.base) : undefined);
            return (
              <div key={f} className="op-field">
                <dt>{t(`cr.field.${f}`)}</dt>
                <dd>
                  {f in op.base ? <Diff old={fmt(f, op.base[f], isDate ? precisionOf(op.base, f) : undefined)} next={next} /> : <span className="op-value">{next}</span>}
                </dd>
              </div>
            );
          })}
        </dl>
      </>
    );
  } else if (op.action === "create_relationship" || op.action === "delete_relationship") {
    const src = op.action === "create_relationship" ? op.payload : op.base;
    body = (
      <p className="op-rel">
        <b>{refName(cr, src.person_a, people)}</b> {src.type === "spouse" ? t("cr.spouseOf") : t("cr.parentOf")} <b>{refName(cr, src.person_b, people)}</b>
        {src.type === "parent_child" && (src.nonbio_kind === "raised" || src.nonbio_kind === "adopted" || src.is_biological === false) && (
          <> · {t(src.nonbio_kind === "raised" ? "cr.raised" : "cr.adopted")}</>
        )}
      </p>
    );
  } else if (op.action === "merge_person") {
    body = (
      <p className="op-rel">
        <b>{op.target_name ?? refName(cr, op.target_person, people)}</b> {t("cr.mergeInto")} <b>{refName(cr, op.payload.into, people)}</b>
        {op.payload.photo === true && <> · {t("merge.takePhoto")}</>}
      </p>
    );
  } else {
    body = <p className="op-rel"><b>{op.target_name ?? refName(cr, op.target_person, people)}</b></p>;
  }

  return (
    <div className={`op-row op-${op.action}`}>
      {kind && <span className="op-kind">{t(`cr.op.${op.action}`)}</span>}
      {body}
    </div>
  );
}

/** A proposed value as a field, for "Ubah lalu setujui" and "Ubah usulan": the editor's own controls. */
export function FieldInput({
  id, field, label, values, onChange,
}: { id: string; field: string; label: string; values: Record<string, unknown>; onChange: (field: string, v: unknown) => void }) {
  const value = values[field];
  if (field === "is_living") return <Switch checked={!!value} onChange={(v) => onChange(field, v)} label={label} />;
  if (field === "gender")
    return <GenderChoice label={label} value={value === "male" || value === "female" ? value : ""} onChange={(v) => onChange(field, v)} />;
  if (field.endsWith("_date"))
    return (
      <DateInput
        id={id}
        label={label}
        value={{ date: (value as string | null) ?? null, precision: (values[`${field}_precision`] as DatePrecision) ?? "exact" }}
        onChange={(v) => {
          onChange(field, v.date);
          onChange(`${field}_precision`, v.precision);
        }}
      />
    );
  const control =
    field === "notes" ? (
      <Textarea rows={3} value={String(value ?? "")} onChange={(e) => onChange(field, e.target.value)} />
    ) : field === "other_names" ? (
      <Input
        value={Array.isArray(value) ? value.join(", ") : String(value ?? "")}
        onChange={(e) => onChange(field, e.target.value.split(",").map((x) => x.trim()).filter(Boolean))}
      />
    ) : field === "burial_lat" || field === "burial_lng" || field === "birth_order" ? (
      <Input
        inputMode="decimal"
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(field, e.target.value === "" ? null : Number(e.target.value))}
      />
    ) : (
      <Input value={String(value ?? "")} onChange={(e) => onChange(field, e.target.value)} />
    );
  return <Field label={label} id={id}>{control}</Field>;
}
