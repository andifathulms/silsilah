"use client";

import { useId, useState } from "react";
import type { DatePrecision, Person } from "@/lib/types";
import { useI18n } from "@/lib/i18n";

export interface PersonFormValues {
  name: string;
  gender: string;
  birth_date: string;
  death_date: string;
  is_living: boolean;
  notes: string;
  // Names
  nickname: string;
  title_prefix: string;
  title_suffix: string;
  marga: string;
  other_names: string[];
  // Uncertain dates
  birth_date_precision: DatePrecision;
  death_date_precision: DatePrecision;
  birth_order: number | null;
  // Places and the grave
  birth_place: string;
  death_place: string;
  origin_place: string;
  domicile: string;
  burial_place: string;
  burial_plot: string;
  burial_lat: number | null;
  burial_lng: number | null;
  // Culture (private)
  religion: string;
  ethnicity: string;
}

interface Props {
  initial?: Partial<Person>;
  submitLabel?: string;
  /** The change will be a proposal: ask for a note for the admin. */
  proposing?: boolean;
  onSubmit: (values: PersonFormValues, note: string) => Promise<void>;
  onCancel?: () => void;
}

const PRECISIONS: DatePrecision[] = ["exact", "year", "about", "before", "after"];

export default function PersonForm({ initial, submitLabel, proposing, onSubmit, onCancel }: Props) {
  const { t } = useI18n();
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [values, setValues] = useState<PersonFormValues>({
    name: initial?.name ?? "",
    gender: initial?.gender ?? "",
    birth_date: initial?.birth_date ?? "",
    death_date: initial?.death_date ?? "",
    is_living: initial?.is_living ?? true,
    notes: initial?.notes ?? "",
    nickname: initial?.nickname ?? "",
    title_prefix: initial?.title_prefix ?? "",
    title_suffix: initial?.title_suffix ?? "",
    marga: initial?.marga ?? "",
    other_names: initial?.other_names ?? [],
    birth_date_precision: initial?.birth_date_precision ?? "exact",
    death_date_precision: initial?.death_date_precision ?? "exact",
    birth_order: initial?.birth_order ?? null,
    birth_place: initial?.birth_place ?? "",
    death_place: initial?.death_place ?? "",
    origin_place: initial?.origin_place ?? "",
    domicile: initial?.domicile ?? "",
    burial_place: initial?.burial_place ?? "",
    burial_plot: initial?.burial_plot ?? "",
    burial_lat: initial?.burial_lat != null ? Number(initial.burial_lat) : null,
    burial_lng: initial?.burial_lng != null ? Number(initial.burial_lng) : null,
    religion: initial?.religion ?? "",
    ethnicity: initial?.ethnicity ?? "",
  });
  const [coords, setCoords] = useState(
    initial?.burial_lat != null && initial?.burial_lng != null ? `${initial.burial_lat}, ${initial.burial_lng}` : ""
  );
  const coordsValid = !coords.trim() || parseCoords(coords) !== null;
  const [otherNames, setOtherNames] = useState((initial?.other_names ?? []).join(", "));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Open the extra sections straight away when they already hold something.
  const hasNames = !!(initial?.nickname || initial?.title_prefix || initial?.title_suffix || initial?.marga || initial?.other_names?.length);
  const hasPlaces = !!(initial?.birth_place || initial?.death_place || initial?.origin_place || initial?.domicile || initial?.burial_place);

  function set<K extends keyof PersonFormValues>(key: K, val: PersonFormValues[K]) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const names = otherNames
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const ll = parseCoords(coords);
      await onSubmit(
        { ...values, other_names: names, burial_lat: ll?.[0] ?? null, burial_lng: ll?.[1] ?? null },
        note.trim()
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="field">
        <label htmlFor={id("name")}>{t("form.name")}</label>
        <input
          id={id("name")}
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          required
          autoFocus
          autoComplete="off"
        />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor={id("gender")}>{t("form.gender")}</label>
          <select id={id("gender")} value={values.gender} onChange={(e) => set("gender", e.target.value)}>
            <option value="">{t("gender.unspecified")}</option>
            <option value="male">{t("gender.male")}</option>
            <option value="female">{t("gender.female")}</option>
            <option value="other">{t("gender.other")}</option>
          </select>
        </div>
        <div className="field field-check">
          <label className="check">
            <input type="checkbox" checked={values.is_living} onChange={(e) => set("is_living", e.target.checked)} />
            {t("form.living")}
          </label>
        </div>
      </div>
      <div className="field-row">
        <PreciseDate
          id={id("birth")}
          label={t("form.birthDate")}
          date={values.birth_date}
          precision={values.birth_date_precision}
          onDate={(v) => set("birth_date", v)}
          onPrecision={(v) => set("birth_date_precision", v)}
        />
        <PreciseDate
          id={id("death")}
          label={t("form.deathDate")}
          date={values.death_date}
          precision={values.death_date_precision}
          onDate={(v) => set("death_date", v)}
          onPrecision={(v) => set("death_date_precision", v)}
          disabled={values.is_living}
        />
      </div>

      <details className="form-more" open={hasNames}>
        <summary>{t("pf.namesSection")}</summary>
        <div className="field-row">
          <div className="field">
            <label htmlFor={id("nick")}>{t("pf.nickname")}</label>
            <input id={id("nick")} value={values.nickname} onChange={(e) => set("nickname", e.target.value)} placeholder={t("pf.nicknameHint")} />
          </div>
          <div className="field">
            <label htmlFor={id("order")}>{t("pf.birthOrder")}</label>
            <input
              id={id("order")}
              type="number"
              min={1}
              max={30}
              inputMode="numeric"
              value={values.birth_order ?? ""}
              onChange={(e) => set("birth_order", e.target.value ? Number(e.target.value) : null)}
            />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor={id("tpre")}>{t("pf.titlePrefix")}</label>
            <input id={id("tpre")} value={values.title_prefix} onChange={(e) => set("title_prefix", e.target.value)} placeholder="H., Hj., Raden, dr." />
          </div>
          <div className="field">
            <label htmlFor={id("tsuf")}>{t("pf.titleSuffix")}</label>
            <input id={id("tsuf")} value={values.title_suffix} onChange={(e) => set("title_suffix", e.target.value)} placeholder="S.Pd., M.Sc." />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor={id("marga")}>{t("pf.marga")}</label>
            <input id={id("marga")} value={values.marga} onChange={(e) => set("marga", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={id("other")}>{t("pf.otherNames")}</label>
            <input id={id("other")} value={otherNames} onChange={(e) => setOtherNames(e.target.value)} placeholder={t("pf.otherNamesHint")} />
          </div>
        </div>
      </details>

      <details className="form-more" open={hasPlaces}>
        <summary>{t("pf.placesSection")}</summary>
        <div className="field-row">
          <div className="field">
            <label htmlFor={id("bplace")}>{t("pf.birthPlace")}</label>
            <input id={id("bplace")} value={values.birth_place} onChange={(e) => set("birth_place", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={id("origin")}>{t("pf.originPlace")}</label>
            <input id={id("origin")} value={values.origin_place} onChange={(e) => set("origin_place", e.target.value)} placeholder={t("pf.originHint")} />
          </div>
        </div>
        {values.is_living ? (
          <div className="field">
            <label htmlFor={id("dom")}>{t("pf.domicile")}</label>
            <input id={id("dom")} value={values.domicile} onChange={(e) => set("domicile", e.target.value)} />
            <p className="hint">{t("pf.domicileHint")}</p>
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor={id("dplace")}>{t("pf.deathPlace")}</label>
              <input id={id("dplace")} value={values.death_place} onChange={(e) => set("death_place", e.target.value)} />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor={id("burial")}>{t("pf.burialPlace")}</label>
                <input id={id("burial")} value={values.burial_place} onChange={(e) => set("burial_place", e.target.value)} placeholder={t("pf.burialHint")} />
              </div>
              <div className="field">
                <label htmlFor={id("plot")}>{t("pf.burialPlot")}</label>
                <input id={id("plot")} value={values.burial_plot} onChange={(e) => set("burial_plot", e.target.value)} placeholder="Blok C-14" />
              </div>
            </div>
            <div className="field">
              <label htmlFor={id("coords")}>{t("pf.burialCoords")}</label>
              <input
                id={id("coords")}
                value={coords}
                onChange={(e) => setCoords(e.target.value)}
                placeholder="-7.2891, 112.7589"
                inputMode="decimal"
                aria-invalid={!coordsValid}
              />
              <p className={coordsValid ? "hint" : "hint error-text"}>
                {coordsValid ? t("pf.coordsHint") : t("pf.coordsInvalid")}
              </p>
            </div>
          </>
        )}
      </details>

      <details className="form-more" open={!!(initial?.religion || initial?.ethnicity)}>
        <summary>{t("pf.cultureSection")}</summary>
        <div className="field-row">
          <div className="field">
            <label htmlFor={id("religion")}>{t("pf.religion")}</label>
            <input id={id("religion")} value={values.religion} onChange={(e) => set("religion", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={id("ethnicity")}>{t("pf.ethnicity")}</label>
            <input id={id("ethnicity")} value={values.ethnicity} onChange={(e) => set("ethnicity", e.target.value)} placeholder="Jawa, Batak, Minang…" />
          </div>
        </div>
        <p className="hint mt-0">{t("pf.cultureHint")}</p>
      </details>

      <div className="field">
        <label htmlFor={id("notes")}>{t("form.notes")}</label>
        <textarea id={id("notes")} rows={4} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
      </div>
      {proposing && (
        <div className="field">
          <label htmlFor={id("note")}>{t("proposals.noteLabel")}</label>
          <input
            id={id("note")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("proposals.notePlaceholder")}
          />
          <p className="hint">{t("proposals.modeHint")}</p>
        </div>
      )}
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        {onCancel && (
          <button type="button" onClick={onCancel}>
            {t("common.cancel")}
          </button>
        )}
        <button className="primary" type="submit" disabled={busy || !coordsValid}>
          {busy ? t("common.saving") : proposing ? t("proposals.sendProposal") : submitLabel ?? t("common.save")}
        </button>
      </div>
    </form>
  );
}

/** A date with how sure it is. Anything but "exact" only asks for a year
 * (stored as 1 January of that year). */
function PreciseDate({
  id,
  label,
  date,
  precision,
  onDate,
  onPrecision,
  disabled,
}: {
  id: string;
  label: string;
  date: string;
  precision: DatePrecision;
  onDate: (v: string) => void;
  onPrecision: (v: DatePrecision) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const yearOnly = precision !== "exact";
  // Typed text, so partial input ("19") isn't lost before it's a full year.
  const [yearText, setYearText] = useState(date ? date.slice(0, 4) : "");
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="precise-date">
        <select
          aria-label={`${label}: ${t("pf.precision")}`}
          value={precision}
          disabled={disabled}
          onChange={(e) => {
            const next = e.target.value as DatePrecision;
            onPrecision(next);
            if (next !== "exact" && date) {
              onDate(`${date.slice(0, 4)}-01-01`);
              setYearText(date.slice(0, 4));
            }
          }}
        >
          {PRECISIONS.map((p) => (
            <option key={p} value={p}>{t(`pf.precision.${p}`)}</option>
          ))}
        </select>
        {yearOnly ? (
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={1000}
            max={2100}
            placeholder={t("pf.year")}
            value={yearText}
            disabled={disabled}
            onChange={(e) => {
              const v = e.target.value;
              setYearText(v);
              if (/^\d{4}$/.test(v)) onDate(`${v}-01-01`);
              else if (!v) onDate("");
            }}
          />
        ) : (
          <input id={id} type="date" value={date ?? ""} onChange={(e) => onDate(e.target.value)} disabled={disabled} />
        )}
      </div>
    </div>
  );
}

/** "-7.2891, 112.7589" (also pasted from a maps link's "@lat,lng") → [lat, lng]. */
function parseCoords(text: string): [number, number] | null {
  const m = text.match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [Math.round(lat * 1e6) / 1e6, Math.round(lng * 1e6) / 1e6];
}
