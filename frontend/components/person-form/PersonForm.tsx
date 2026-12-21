"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import type { DatePrecision, Person } from "@/lib/types";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import GenderChoice from "@/components/ui/GenderChoice";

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
  const [badDates, setBadDates] = useState<Record<string, boolean>>({});
  const dateValid = (k: string) => (ok: boolean) => setBadDates((b) => (b[k] === !ok ? b : { ...b, [k]: !ok }));
  const birthValid = useCallback(dateValid("birth"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const deathValid = useCallback(dateValid("death"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const datesOk = !badDates.birth && (values.is_living || !badDates.death);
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
        {
          ...values,
          // Switched to living: the death date (hidden now) isn't kept.
          ...(values.is_living ? { death_date: "", death_date_precision: "exact" as DatePrecision } : {}),
          other_names: names,
          burial_lat: ll?.[0] ?? null,
          burial_lng: ll?.[1] ?? null,
        },
        note.trim()
      );
    } catch (err) {
      setError(humanizeError(err, t));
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
      <div className="pf-who">
        <div className="field">
          <GenderChoice
            label={t("form.gender")}
            value={values.gender === "male" || values.gender === "female" ? values.gender : ""}
            onChange={(v) => set("gender", v)}
          />
        </div>
        <label className="pf-toggle">
          <input type="checkbox" role="switch" checked={values.is_living} onChange={(e) => set("is_living", e.target.checked)} />
          <span className="pf-toggle-track" aria-hidden />
          {t("form.living")}
        </label>
      </div>
      <PreciseDate
        id={id("birth")}
        label={t("form.birthDate")}
        date={values.birth_date}
        precision={values.birth_date_precision}
        onDate={(v) => set("birth_date", v)}
        onPrecision={(v) => set("birth_date_precision", v)}
        onValid={birthValid}
      />
      {/* A living person has no death date to fill in. */}
      {!values.is_living && (
        <PreciseDate
          id={id("death")}
          label={t("form.deathDate")}
          date={values.death_date}
          precision={values.death_date_precision}
          onDate={(v) => set("death_date", v)}
          onPrecision={(v) => set("death_date_precision", v)}
          onValid={deathValid}
        />
      )}

      <details className="form-more" open={hasNames}>
        <summary>
          {t("pf.namesSection")}
          <Summary parts={[values.nickname, values.birth_order ? t("pf.nthChild", { n: values.birth_order }) : "", values.title_prefix, values.marga]} />
        </summary>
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
        <summary>
          {t("pf.placesSection")}
          <Summary parts={[values.birth_place, values.is_living ? values.domicile : values.burial_place]} />
        </summary>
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
        <summary>
          {t("pf.cultureSection")}
          <Summary parts={[values.religion, values.ethnicity]} />
        </summary>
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
      {/* Stays at the bottom of the dialog while the form scrolls. */}
      <div className="form-actions pf-actions">
        <span className="muted text-xs pf-actions-note">{proposing ? t("proposals.modeHint") : t("pf.historyNote")}</span>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            {t("common.cancel")}
          </button>
        )}
        <button className="primary" type="submit" disabled={busy || !coordsValid || !datesOk} aria-busy={busy}>
          {busy && <Loader2 size={15} className="spin" aria-hidden />}
          {busy ? t("common.saving") : proposing ? t("proposals.sendProposal") : submitLabel ?? t("common.save")}
        </button>
      </div>
    </form>
  );
}

/** What a folded section holds ("anak ke-1 · Bugis"), or "belum diisi". */
function Summary({ parts }: { parts: (string | null | undefined)[] }) {
  const { t } = useI18n();
  const text = parts.filter(Boolean).join(" · ");
  return <span className="pf-summary">{text || t("pf.empty")}</span>;
}

const FIRST_YEAR = 1500;

/** "1965-03-12" → [12, 3, 1965]; zeros where empty. */
function isoParts(iso: string): [number, number, number] {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? [Number(m[3]), Number(m[2]), Number(m[1])] : [0, 0, 0];
}

const daysIn = (month: number, year: number) => new Date(Date.UTC(year || 2000, month || 1, 0)).getUTCDate();

/** A date with how sure it is: a row of choices (every label readable, no
 * cut-off select), then dropdowns to tap rather than type: day, month and
 * year for an exact date, only the year otherwise (stored as 1 January). */
function PreciseDate({
  id,
  label,
  date,
  precision,
  onDate,
  onPrecision,
  onValid,
}: {
  id: string;
  label: string;
  date: string;
  precision: DatePrecision;
  onDate: (v: string) => void;
  onPrecision: (v: DatePrecision) => void;
  /** Told whether what's picked is a usable date, so the form can wait. */
  onValid?: (ok: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const yearOnly = precision !== "exact";
  // Picked parts, so a half-picked date (month only) isn't lost.
  const [parts, setParts] = useState<[number, number, number]>(() => isoParts(date));
  const [day, month, year] = parts;
  const picked = [day, month, year].filter(Boolean).length;
  const partial = !yearOnly && picked > 0 && picked < 3;
  useEffect(() => onValid?.(!partial), [partial, onValid]);

  const thisYear = new Date().getFullYear();
  const years = useMemo(() => Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => thisYear - i), [thisYear]);
  const months = useMemo(() => {
    const f = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
    return Array.from({ length: 12 }, (_, i) => f.format(new Date(Date.UTC(2000, i, 1))));
  }, [locale]);

  function pick(next: [number, number, number]) {
    let [d, m, y] = next;
    if (d && m) d = Math.min(d, daysIn(m, y));
    setParts([d, m, y]);
    if (yearOnly) onDate(y ? `${y}-01-01` : "");
    else if (d && m && y) onDate(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    else if (!d && !m && !y) onDate("");
  }

  const yearSelect = (selectId: string) => (
    <select
      id={selectId}
      aria-label={t("pf.year")}
      value={year || ""}
      onChange={(e) => pick([day, month, Number(e.target.value) || 0])}
    >
      <option value="">{t("pf.year")}</option>
      {years.map((y) => (
        <option key={y} value={y}>{y}</option>
      ))}
    </select>
  );

  return (
    <div className="field pf-date">
      <label htmlFor={id}>{label}</label>
      <div className="chip-choice" role="radiogroup" aria-label={`${label}: ${t("pf.precision")}`}>
        {PRECISIONS.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={precision === p}
            className={precision === p ? "on" : ""}
            onClick={() => {
              onPrecision(p);
              if (p !== "exact") {
                setParts([0, 0, year]);
                onDate(year ? `${year}-01-01` : "");
              } else {
                setParts(isoParts(date));
              }
            }}
          >
            {t(`pf.chip.${p}`)}
          </button>
        ))}
      </div>
      {yearOnly ? (
        <div className="pf-date-selects one">{yearSelect(id)}</div>
      ) : (
        <>
          <div className="pf-date-selects">
            <select id={id} aria-label={t("pf.day")} value={day || ""} onChange={(e) => pick([Number(e.target.value) || 0, month, year])}>
              <option value="">{t("pf.day")}</option>
              {Array.from({ length: daysIn(month || 1, year) }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select aria-label={t("pf.month")} value={month || ""} onChange={(e) => pick([day, Number(e.target.value) || 0, year])}>
              <option value="">{t("pf.month")}</option>
              {months.map((name, i) => (
                <option key={i} value={i + 1}>{name}</option>
              ))}
            </select>
            {yearSelect(`${id}-y`)}
          </div>
          {partial && <p className="hint error-text">{t("pf.datePartial")}</p>}
        </>
      )}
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
