"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Camera, ChevronDown, CircleAlert, Info, LoaderCircle } from "lucide-react";
import { ApiError, api, isPlanLimit, mediaUrl } from "@/lib/api";
import { RetryAlert } from "@/components/workspace/SaveStatus";
import type { ComposerFamily } from "@/lib/composer";
import { fieldErrors, humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { parseQuickName } from "@/lib/quick-names";
import type { DatePrecision, Person } from "@/lib/types";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import Avatar from "@/components/ui/Avatar";
import Button, { useSpinner } from "@/components/ui/Button";
import DateInput, { type DateValue } from "@/components/ui/DateInput";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Textarea } from "@/components/ui/Field";
import GenderChoice from "@/components/ui/GenderChoice";
import IconButton from "@/components/ui/IconButton";
import Switch from "@/components/ui/Switch";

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
  /** Only for a person not yet identified ("Ayah Rizal"): absent otherwise, so nobody else sends it. */
  is_placeholder?: boolean;
}

export type PersonFormMode = "edit" | "suggest" | "wafat";

export interface PersonFormProps {
  initial?: Partial<Person>;
  /** edit: every field; suggest: a Pembaca's correction (Usulan frame 9); wafat: spec-editor §4.5. */
  mode?: PersonFormMode;
  /** The change will wait for the admin: the note field, "Kirim usulan". */
  proposing?: boolean;
  /** The member's own claimed person ("Ubah data saya"): applied at once whatever the write mode. */
  own?: boolean;
  /** The person's close family, for the soft warnings and the birth year hint. */
  family?: ComposerFamily | null;
  submitLabel?: string;
  treeId: number;
  /** Throws to keep the form open: the form shows the refusal under its field or in its alert. */
  onSubmit: (values: PersonFormValues, note: string) => Promise<void>;
  onCancel?: () => void;
  onDirty?: (dirty: boolean) => void;
  /** After the profile photo changed (it uploads at once, outside the save). */
  onPhotoChange?: () => void;
  footer?: boolean;
  /** The save waits to be sent again (Task 25): read-only, the retry alert, "Batal" still works. */
  retrying?: boolean;
  /** Values kept across a 401 (lib/form-draft.ts): the form starts from them. */
  draft?: Partial<PersonFormValues>;
  /** Reads the form's values for lib/form-draft.ts while it is open. */
  onValues?: (values: PersonFormValues | null) => void;
}

type Section = "names" | "places" | "culture";
const SECTION_OF: Record<string, Section> = {
  nickname: "names",
  birth_order: "names",
  title_prefix: "names",
  title_suffix: "names",
  marga: "names",
  other_names: "names",
  origin_place: "places",
  domicile: "places",
  death_place: "places",
  burial_place: "places",
  burial_plot: "places",
  burial_lat: "places",
  burial_lng: "places",
  religion: "culture",
  ethnicity: "culture",
};
/** What the server names a field, and the element that takes the focus. */
const FOCUS_OF: Record<string, string> = { birth_date: "birth-day", death_date: "death-day", burial_lat: "coords", burial_lng: "coords" };

function valuesOf(p?: Partial<Person>): PersonFormValues {
  return {
    name: p?.name ?? "",
    gender: p?.gender ?? "",
    birth_date: p?.birth_date ?? "",
    death_date: p?.death_date ?? "",
    is_living: p?.is_living ?? true,
    notes: p?.notes ?? "",
    nickname: p?.nickname ?? "",
    title_prefix: p?.title_prefix ?? "",
    title_suffix: p?.title_suffix ?? "",
    marga: p?.marga ?? "",
    other_names: p?.other_names ?? [],
    birth_date_precision: p?.birth_date_precision ?? "exact",
    death_date_precision: p?.death_date_precision ?? "exact",
    birth_order: p?.birth_order ?? null,
    birth_place: p?.birth_place ?? "",
    death_place: p?.death_place ?? "",
    origin_place: p?.origin_place ?? "",
    domicile: p?.domicile ?? "",
    burial_place: p?.burial_place ?? "",
    burial_plot: p?.burial_plot ?? "",
    burial_lat: p?.burial_lat != null ? Number(p.burial_lat) : null,
    burial_lng: p?.burial_lng != null ? Number(p.burial_lng) : null,
    religion: p?.religion ?? "",
    ethnicity: p?.ethnicity ?? "",
    ...(p?.is_placeholder ? { is_placeholder: true } : {}),
  };
}

/** "-7.2891, 112.7589" (also pasted from a maps link's "@lat,lng") → [lat, lng]. */
export function parseCoords(text: string): [number, number] | null {
  const m = text.match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [Math.round(lat * 1e6) / 1e6, Math.round(lng * 1e6) / 1e6];
}

const yearOf = (date: string | null | undefined, precision?: DatePrecision | null) =>
  date && precision !== "before" && precision !== "after" ? Number(date.slice(0, 4)) : null;

/** The values a save sends: a living person keeps no death fields (backend rule `living_with_death_date`). */
function output(v: PersonFormValues, otherNames: string, coords: string): PersonFormValues {
  const ll = parseCoords(coords);
  const out: PersonFormValues = {
    ...v,
    name: v.name.trim(),
    other_names: otherNames.split(",").map((s) => s.trim()).filter(Boolean),
    burial_lat: ll?.[0] ?? null,
    burial_lng: ll?.[1] ?? null,
  };
  if (out.is_living)
    Object.assign(out, { death_date: "", death_date_precision: "exact", death_place: "", burial_place: "", burial_plot: "", burial_lat: null, burial_lng: null });
  return out;
}

/** The fields a mode shows and sends; a redacted living person's private fields are never part of a suggestion. */
function shownKeys(mode: PersonFormMode, redacted: boolean): (keyof PersonFormValues)[] | null {
  if (mode === "suggest") return redacted ? ["name"] : ["name", "birth_date", "birth_date_precision", "birth_place"];
  if (mode === "wafat") return ["is_living", "death_date", "death_date_precision", "death_place", "burial_place", "burial_plot"];
  return null;
}

function pick(v: PersonFormValues, keys: (keyof PersonFormValues)[] | null): Partial<PersonFormValues> {
  if (!keys) return v;
  return Object.fromEntries(keys.map((k) => [k, v[k]])) as Partial<PersonFormValues>;
}

/**
 * One person form (spec-editor §4.5, §4.6; BOARDS Ubah 1, 2, 12, Usulan 9): the panel's edit view, the phone sheet
 * and, until phase 07, the person page. The parent saves; a refusal comes back as a throw and stands under its field
 * or in the alert above the footer, every value kept.
 */
export default function PersonForm({
  initial, mode = "edit", proposing: proposingProp = false, own = false, family, submitLabel, treeId, onSubmit, onCancel,
  onDirty, onPhotoChange, footer = true, retrying = false, draft, onValues,
}: PersonFormProps) {
  const { t } = useI18n();
  const uid = useId();
  const fid = (k: string) => `${uid}-${k}`;
  const phone = useMediaQuery(PHONE_QUERY);
  const proposing = proposingProp && !own;
  const redacted = !!initial?._private_redacted && mode === "suggest";
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const [values, setValues] = useState<PersonFormValues>(() => {
    const v = { ...valuesOf(initial), ...draft };
    return mode === "wafat" ? { ...v, is_living: false } : v;
  });
  const [otherNames, setOtherNames] = useState((initial?.other_names ?? []).join(", "));
  const [coords, setCoords] = useState(
    initial?.burial_lat != null && initial?.burial_lng != null ? `${initial.burial_lat}, ${initial.burial_lng}` : ""
  );
  const [coordsLeft, setCoordsLeft] = useState(false);
  const coordsValid = !coords.trim() || parseCoords(coords) !== null;
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<Record<Section, boolean>>({ names: false, places: false, culture: false });
  const [nameError, setNameError] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [badDates, setBadDates] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  function set<K extends keyof PersonFormValues>(key: K, val: PersonFormValues[K]) {
    setValues((v) => ({ ...v, [key]: val }));
    setAlert(null);
    if (errors[key])
      setErrors((e) => {
        const next = { ...e };
        delete next[key];
        return next;
      });
  }

  // What would be sent, against what was there: nothing changed keeps the submit back with its reason.
  const keys = shownKeys(mode, !!initial?._private_redacted);
  const out = output(values, otherNames, coords);
  const base = useMemo(() => JSON.stringify(pick(output(valuesOf(initial), (initial?.other_names ?? []).join(", "),
    initial?.burial_lat != null && initial?.burial_lng != null ? `${initial.burial_lat}, ${initial.burial_lng}` : ""), keys)),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  []);
  const changed = JSON.stringify(pick(out, keys)) !== base;
  const dirty = changed || note.trim() !== "";
  const onDirtyRef = useRef(onDirty);
  onDirtyRef.current = onDirty;
  useEffect(() => onDirtyRef.current?.(dirty), [dirty]);
  const onValuesRef = useRef(onValues);
  onValuesRef.current = onValues;
  useEffect(() => onValuesRef.current?.(dirty ? values : null), [dirty, values]);

  // Focus "Nama" on opening (wafat: the date).
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const el =
        formRef.current?.querySelector<HTMLElement>("[data-autofocus]") ??
        formRef.current?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)");
      if (el && !formRef.current?.contains(document.activeElement)) el.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (alert) alertRef.current?.focus();
  }, [alert]);

  const datesOk = !badDates.birth && (values.is_living || !badDates.death);
  const blocked = !changed || !datesOk || !coordsValid;

  function focusField(field: string) {
    const section = SECTION_OF[field];
    if (section) setOpen((o) => ({ ...o, [section]: true }));
    requestAnimationFrame(() => document.getElementById(fid(FOCUS_OF[field] ?? field))?.focus());
  }

  async function submit() {
    if (busyRef.current || blocked) return;
    if (!values.name.trim() && mode !== "wafat") {
      setNameError(true);
      document.getElementById(fid("name"))?.focus();
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setAlert(null);
    try {
      await onSubmit(out, note.trim());
    } catch (err) {
      if (isPlanLimit(err)) return; // the upgrade sheet opened over the intact form
      const byField = { ...fieldErrors(err, t) };
      const field = err instanceof ApiError && typeof err.params.field === "string" ? err.params.field : null;
      if (field) byField[field] = humanizeError(err, t);
      const known = Object.keys(byField).filter((f) => f === "name" || f === "gender" || f in values);
      if (known.length) {
        setErrors(Object.fromEntries(known.map((f) => [f, byField[f]])));
        focusField(known[0]);
      } else setAlert(humanizeError(err, t));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  // Soft warnings (spec-editor §4.6): never blocking, from the years only.
  const warnings = useMemo(() => {
    if (mode !== "edit") return [];
    const out: string[] = [];
    const born = yearOf(values.birth_date, values.birth_date_precision);
    const died = values.is_living ? null : yearOf(values.death_date, values.death_date_precision);
    if (born != null && died != null && died < born) out.push(t("edit.warnDeathFirst"));
    if (!family || born == null) return out;
    const name = values.name.trim() || initial?.name || "";
    const check = (parent: Person, child: string, childYear: number | null) => {
      const py = yearOf(parent.birth_date, parent.birth_date_precision);
      if (py == null || childYear == null) return;
      const n = childYear - py;
      if (n < 12) out.push(t("edit.warnYoungParent", { parent: parent.name, n, name: child }));
      else if (n > 55 && parent.gender === "female") out.push(t("edit.warnOldMother", { parent: parent.name, n, name: child }));
    };
    for (const p of family.parents) if (p.kind === "bio") check(p.person, name, born);
    const self = { ...family.anchor, birth_date: values.birth_date || null, birth_date_precision: values.birth_date_precision, gender: values.gender };
    for (const r of family.relationships) {
      if (r.type !== "parent_child" || r.person_a !== family.anchor.id || r.is_biological === false) continue;
      const child = family.people.find((x) => x.id === r.person_b);
      if (child) check(self as Person, child.name, yearOf(child.birth_date, child.birth_date_precision));
    }
    return out;
  }, [mode, values.birth_date, values.birth_date_precision, values.death_date, values.death_date_precision, values.is_living, values.name, values.gender, family, initial?.name, t]);

  const thisYear = new Date().getFullYear();
  const parentYears = (family?.parents ?? []).map((p) => yearOf(p.person.birth_date, p.person.birth_date_precision)).filter((y): y is number => y != null);
  const hintYear = parentYears.length ? Math.min(...parentYears) + 25 : thisYear - 40;

  const birth: DateValue = { date: values.birth_date || null, precision: values.birth_date_precision };
  const death: DateValue = { date: values.death_date || null, precision: values.death_date_precision };
  const deathInput = (
    <DateInput
      id={fid("death")}
      label={t("composer.deathDate")}
      value={death}
      startUnknown
      error={errors.death_date}
      onChange={(v) => {
        set("death_date", v.date ?? "");
        set("death_date_precision", v.precision);
      }}
      onValidity={(ok) => setBadDates((b) => ({ ...b, death: !ok }))}
    />
  );
  const placeholderBurial = t("pf.burialHint");
  const deathPlace = (
    <Field label={t("edit.deathPlace")} id={fid("death_place")} error={errors.death_place}>
      <Input value={values.death_place} onChange={(e) => set("death_place", e.target.value)} />
    </Field>
  );
  const burial = (
    <>
      <Field label={t("pf.burialPlace")} id={fid("burial_place")} error={errors.burial_place}>
        <Input value={values.burial_place} placeholder={placeholderBurial} onChange={(e) => set("burial_place", e.target.value)} />
      </Field>
      <Field label={t("pf.burialPlot")} id={fid("burial_plot")} error={errors.burial_plot}>
        <Input value={values.burial_plot} placeholder="Blok C-14" onChange={(e) => set("burial_plot", e.target.value)} />
      </Field>
    </>
  );
  const noteField = (proposing || mode === "suggest") && (
    <Field label={t("proposals.noteLabel")} id={fid("note")}>
      <Textarea rows={3} value={note} placeholder={t("proposals.notePlaceholder")} onChange={(e) => setNote(e.target.value)} />
    </Field>
  );

  const alm = parseQuickName(values.name).prefix;
  const nameField = (
    <div className="rc-group">
      <Field label={t("edit.name")} id={fid("name")} error={nameError && !values.name.trim() ? t("edit.nameRequired") : errors.name}>
        <Input
          value={values.name}
          autoComplete="off"
          data-autofocus=""
          onChange={(e) => {
            set("name", e.target.value);
            // Writing the real name turns "Belum diketahui siapa" off; the reader can turn it on again.
            if (values.is_placeholder !== undefined) set("is_placeholder", false);
            if (e.target.value.trim()) setNameError(false);
          }}
        />
      </Field>
      {mode === "edit" && values.is_placeholder !== undefined && (
        <Switch
          checked={values.is_placeholder}
          onChange={(on) => set("is_placeholder", on)}
          label={t("edit.unknownPerson")}
          help={t("edit.unknownPersonHelp")}
        />
      )}
      {alm && (
        <div>
          <Button size={phone ? 48 : 40} onClick={() => {
            const at = values.name.indexOf(alm);
            set("name", (values.name.slice(0, at) + values.name.slice(at + alm.length)).replace(/\s+/g, " ").trim());
          }}>
            {t("composer.alm.remove", { prefix: alm.trim() })}
          </Button>
        </div>
      )}
    </div>
  );

  let fields: React.ReactNode;
  if (mode === "wafat") {
    const ongoing = (family?.spouses ?? []).filter((s) => !s.ended);
    fields = (
      <>
        {deathInput}
        {deathPlace}
        {burial}
        {ongoing.map((s) => (
          <p key={s.person.id} className="rc-muted">{t("edit.deathMarriage", { name: s.person.name })}</p>
        ))}
        {noteField}
      </>
    );
  } else if (mode === "suggest") {
    fields = (
      <>
        {nameField}
        {!redacted && (
          <>
            <DateInput
              id={fid("birth")}
              label={t("composer.birthDate")}
              value={birth}
              hintYear={hintYear}
              error={errors.birth_date}
              onChange={(v) => {
                set("birth_date", v.date ?? "");
                set("birth_date_precision", v.precision);
              }}
              onValidity={(ok) => setBadDates((b) => ({ ...b, birth: !ok }))}
            />
            <Field label={t("edit.birthPlace")} id={fid("birth_place")} error={errors.birth_place}>
              <Input value={values.birth_place} placeholder={t("edit.birthPlacePh")} onChange={(e) => set("birth_place", e.target.value)} />
            </Field>
          </>
        )}
        {noteField}
      </>
    );
  } else {
    const nth = values.birth_order ? t("edit.nth", { n: values.birth_order }) : "";
    fields = (
      <>
        {nameField}
        <GenderChoice value={values.gender === "male" || values.gender === "female" ? values.gender : ""} onChange={(v) => set("gender", v)} />
        <div className="rc-group">
          <Switch checked={values.is_living} onChange={(on) => set("is_living", on)} label={t("edit.living")} />
          {!values.is_living && deathInput}
        </div>
        <div className="rc-group">
          <DateInput
            id={fid("birth")}
            label={t("composer.birthDate")}
            value={birth}
            hintYear={hintYear}
            error={errors.birth_date}
            onChange={(v) => {
              set("birth_date", v.date ?? "");
              set("birth_date_precision", v.precision);
            }}
            onValidity={(ok) => setBadDates((b) => ({ ...b, birth: !ok }))}
          />
          {warnings.map((w) => (
            <p key={w} className="pf-warn"><Info size={16} aria-hidden /><span>{w}</span></p>
          ))}
        </div>
        <Field label={t("edit.birthPlace")} id={fid("birth_place")} error={errors.birth_place}>
          <Input value={values.birth_place} placeholder={t("edit.birthPlacePh")} onChange={(e) => set("birth_place", e.target.value)} />
        </Field>

        <Disclosure
          title={t("pf.namesSection")}
          summary={[nth, values.nickname].filter(Boolean).join(" · ")}
          open={open.names}
          onToggle={() => setOpen((o) => ({ ...o, names: !o.names }))}
        >
          <Field label={t("pf.nickname")} help={t("pf.nicknameHint")} id={fid("nickname")} error={errors.nickname}>
            <Input value={values.nickname} onChange={(e) => set("nickname", e.target.value)} />
          </Field>
          <Field label={t("pf.birthOrder")} id={fid("birth_order")} error={errors.birth_order}>
            <span className="pf-step">
              <IconButton
                kind="zoom-out"
                label={t("edit.stepDown")}
                disabled={!values.birth_order || values.birth_order <= 1}
                onClick={() => set("birth_order", values.birth_order && values.birth_order > 1 ? values.birth_order - 1 : null)}
              />
              <Input
                inputMode="numeric"
                maxLength={2}
                value={values.birth_order ?? ""}
                onChange={(e) => {
                  const n = Number(e.target.value.replace(/\D/g, ""));
                  set("birth_order", n ? Math.min(30, Math.max(1, n)) : null);
                }}
              />
              <IconButton
                kind="zoom-in"
                label={t("edit.stepUp")}
                disabled={(values.birth_order ?? 0) >= 30}
                onClick={() => set("birth_order", Math.min(30, (values.birth_order ?? 0) + 1))}
              />
            </span>
          </Field>
          <Field label={t("pf.titlePrefix")} id={fid("title_prefix")} error={errors.title_prefix}>
            <Input value={values.title_prefix} placeholder="H., Hj., Raden, dr." onChange={(e) => set("title_prefix", e.target.value)} />
          </Field>
          <Field label={t("pf.titleSuffix")} id={fid("title_suffix")} error={errors.title_suffix}>
            <Input value={values.title_suffix} placeholder="S.Pd., M.Sc." onChange={(e) => set("title_suffix", e.target.value)} />
          </Field>
          <Field label={t("pf.marga")} id={fid("marga")} error={errors.marga}>
            <Input value={values.marga} onChange={(e) => set("marga", e.target.value)} />
          </Field>
          <Field label={t("pf.otherNames")} help={t("pf.otherNamesHint")} id={fid("other_names")} error={errors.other_names}>
            <Input value={otherNames} onChange={(e) => setOtherNames(e.target.value)} />
          </Field>
        </Disclosure>

        <Disclosure
          title={t("pf.placesSection")}
          summary={[values.origin_place, values.is_living ? values.domicile : values.burial_place].filter(Boolean).join(" · ")}
          open={open.places}
          onToggle={() => setOpen((o) => ({ ...o, places: !o.places }))}
        >
          <Field label={t("pf.originPlace")} help={t("pf.originHint")} id={fid("origin_place")} error={errors.origin_place}>
            <Input value={values.origin_place} onChange={(e) => set("origin_place", e.target.value)} />
          </Field>
          {values.is_living ? (
            <Field label={t("pf.domicile")} help={t("pf.domicileHint")} id={fid("domicile")} error={errors.domicile}>
              <Input value={values.domicile} onChange={(e) => set("domicile", e.target.value)} />
            </Field>
          ) : (
            <>
              {deathPlace}
              {burial}
              <Field
                label={t("pf.burialCoords")}
                help={t("pf.coordsHint")}
                id={fid("coords")}
                error={errors.burial_lat ?? errors.burial_lng ?? (coordsLeft && !coordsValid ? t("pf.coordsInvalid") : undefined)}
              >
                <Input
                  value={coords}
                  inputMode="decimal"
                  placeholder="-7.2891, 112.7589"
                  onChange={(e) => {
                    setCoords(e.target.value);
                    setCoordsLeft(false);
                  }}
                  onBlur={() => setCoordsLeft(true)}
                />
              </Field>
            </>
          )}
        </Disclosure>

        <Disclosure
          title={t("pf.cultureSection")}
          summary={[values.religion, values.ethnicity].filter(Boolean).join(" · ")}
          open={open.culture}
          onToggle={() => setOpen((o) => ({ ...o, culture: !o.culture }))}
        >
          <p className="rc-muted">{t("pf.cultureHint")}</p>
          <Field label={t("pf.religion")} id={fid("religion")} error={errors.religion}>
            <Input value={values.religion} onChange={(e) => set("religion", e.target.value)} />
          </Field>
          <Field label={t("pf.ethnicity")} id={fid("ethnicity")} error={errors.ethnicity}>
            <Input value={values.ethnicity} onChange={(e) => set("ethnicity", e.target.value)} />
          </Field>
        </Disclosure>

        {initial?.id != null && initial.id > 0 && (
          <PhotoField treeId={treeId} person={initial} phone={phone} onChange={onPhotoChange} />
        )}

        <Field label={t("form.notes")} id={fid("notes")} error={errors.notes}>
          <Textarea rows={4} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>
        {noteField}
      </>
    );
  }

  const label =
    mode === "suggest"
      ? t("edit.suggest")
      : proposing
        ? t("composer.submit.propose")
        : mode === "wafat"
          ? t("common.save")
          : submitLabel ?? t("edit.save");
  const footNote = mode === "suggest" ? null : proposing ? t("edit.reviewed") : t("edit.logged");

  return (
    <form
      ref={formRef}
      className={`rc pf${phone ? " is-phone" : ""}`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={onKeyDown}
    >
      <div className="rc-scroll">
        <fieldset className="rc-fields" disabled={busy}>
          {fields}
        </fieldset>
      </div>
      {retrying ? <RetryAlert phone={phone} /> : alert && (
        <div ref={alertRef} className="rc-alert" role="alert" tabIndex={-1}>
          <CircleAlert size={20} aria-hidden />
          <p>{alert}</p>
        </div>
      )}
      {footer && (
        <FormFooter
          note={footNote}
          phone={phone}
          submitLabel={label}
          reason={!changed ? t("edit.nothingChanged") : null}
          blocked={blocked}
          submitting={busy}
          retrying={retrying}
          onCancel={onCancel}
          onSubmit={submit}
        />
      )}
    </form>
  );
}

/** A section that opens in place (spec-editor §4.6): a 48 px row; the height snaps, the content fades. */
function Disclosure({
  title, summary, open, onToggle, children,
}: { title: string; summary: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const id = useId();
  return (
    <div className="pf-disc">
      <button type="button" className="pf-disc-head" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span className="pf-disc-title">{title}</span>
        {summary && <span className="pf-disc-sum">{summary}</span>}
        <ChevronDown size={20} aria-hidden />
      </button>
      <div id={id} className="pf-disc-body" hidden={!open}>
        {children}
      </div>
    </div>
  );
}

/** "Foto profil": uploads at once, outside the form's save (B46). */
function PhotoField({ treeId, person, phone, onChange }: { treeId: number; person: Partial<Person>; phone: boolean; onChange?: () => void }) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const id = useId();
  const [photo, setPhoto] = useState<string | null>(person.photo ?? null);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine !== false);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);

  async function run(fn: () => Promise<string | null>) {
    setBusy(true);
    try {
      setPhoto(await fn());
      onChange?.();
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }
  const pid = person.id as number;
  const word = photo ? t("edit.changePhoto") : t("edit.addPhoto");
  return (
    <div className="rc-group">
      <span className="rc-label" id={`${id}-l`}>{t("edit.photo")}</span>
      <div className="pf-photo" role="group" aria-labelledby={`${id}-l`}>
        <Avatar person={{ name: person.name ?? "", gender: person.gender ?? "" }} photoUrl={mediaUrl(photo)} size={64} />
        {online ? (
          <label className={`btn${phone ? "" : " btn-dense"}${busy ? " is-busy" : ""}`}>
            {busy ? <LoaderCircle className="spinner" size={16} aria-hidden /> : <Camera className="icon" aria-hidden />}
            <span>{word}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) run(async () => (await api.setProfilePhoto(treeId, pid, file)).photo ?? null);
              }}
            />
          </label>
        ) : (
          <Button size={phone ? 48 : 40} icon={Camera} disabled reason={t("edit.photoOffline")}>{word}</Button>
        )}
        {photo && online && (
          <DangerText dense={!phone} onClick={() => run(async () => (await api.removeProfilePhoto(treeId, pid), null))}>
            {t("edit.removePhoto")}
          </DangerText>
        )}
      </div>
    </div>
  );
}

export interface FormFooterProps {
  /** 14/20 muted, above the buttons ("Perubahan tercatat di riwayat"). */
  note?: string | null;
  phone: boolean;
  submitLabel: string;
  /** Why the submit waits ("Belum ada yang diubah."): aria-disabled with this line. */
  reason?: string | null;
  /** The submit does nothing (a reason above, or an invalid field that says so itself). */
  blocked: boolean;
  submitting: boolean;
  /** The save waits to be sent again: "Batal" still asks (and "Buang" stops it). */
  retrying?: boolean;
  onCancel?: () => void;
  onSubmit: () => void;
  /** A danger text button at the left (desktop) or above the buttons, full width (phone). */
  danger?: React.ReactNode;
}

/** The sticky footer of the edit, marriage and link views: the composer's footer without the preview line. */
export function FormFooter({ note, phone, submitLabel, reason, blocked, submitting, retrying = false, onCancel, onSubmit, danger }: FormFooterProps) {
  const { t } = useI18n();
  const whyId = useId();
  const spin = useSpinner(submitting);
  const explained = blocked && !!reason;
  return (
    <div className={`rc-foot pf-foot${phone ? " is-phone" : ""}`}>
      {note && <p className="rc-line is-hint">{note}</p>}
      {phone && danger && <div className="pf-foot-danger">{danger}</div>}
      <div className="rc-foot-row">
        {!phone && danger ? <span className="rc-hint pf-foot-left">{danger}</span> : !phone && <span className="rc-hint" />}
        <div className="rc-foot-buttons">
          {onCancel && <Button size={phone ? 56 : 48} onClick={() => (!submitting || retrying) && onCancel()}>{t("common.cancel")}</Button>}
          <button
            type="button"
            className={`btn btn-filled${phone ? " btn-lg" : ""}`}
            disabled={blocked && !explained}
            aria-disabled={explained || undefined}
            aria-describedby={explained ? whyId : undefined}
            aria-busy={submitting || undefined}
            onClick={() => !blocked && !submitting && onSubmit()}
          >
            {spin && <LoaderCircle className="spinner" size={16} aria-hidden />}
            {submitLabel}
          </button>
        </div>
      </div>
      {explained && <p id={whyId} className="rc-why" aria-hidden>{reason}</p>}
    </div>
  );
}

/** A danger text button ("Hapus pernikahan ini", "Putuskan hubungan"): never a red fill (DECISIONS §3.8). */
export function DangerText({ dense, full, onClick, children }: { dense?: boolean; full?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={`btn btn-text is-danger${dense ? " btn-dense" : ""}${full ? " btn-block" : ""}`} onClick={onClick}>
      {children}
    </button>
  );
}
