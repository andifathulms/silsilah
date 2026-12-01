"use client";

import { useId, useState } from "react";
import type { Person } from "@/lib/types";
import { useI18n } from "@/lib/i18n";

export interface PersonFormValues {
  name: string;
  gender: string;
  birth_date: string;
  death_date: string;
  is_living: boolean;
  notes: string;
}

interface Props {
  initial?: Partial<Person>;
  submitLabel?: string;
  /** The change will be a proposal: ask for a note for the admin. */
  proposing?: boolean;
  onSubmit: (values: PersonFormValues, note: string) => Promise<void>;
  onCancel?: () => void;
}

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
  });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof PersonFormValues>(
    key: K,
    val: PersonFormValues[K]
  ) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit(values, note.trim());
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
          <select
            id={id("gender")}
            value={values.gender}
            onChange={(e) => set("gender", e.target.value)}
          >
            <option value="">{t("gender.unspecified")}</option>
            <option value="male">{t("gender.male")}</option>
            <option value="female">{t("gender.female")}</option>
            <option value="other">{t("gender.other")}</option>
          </select>
        </div>
        <div className="field field-check">
          <label className="check">
            <input
              type="checkbox"
              checked={values.is_living}
              onChange={(e) => set("is_living", e.target.checked)}
            />
            {t("form.living")}
          </label>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor={id("birth")}>{t("form.birthDate")}</label>
          <input
            id={id("birth")}
            type="date"
            value={values.birth_date ?? ""}
            onChange={(e) => set("birth_date", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={id("death")}>{t("form.deathDate")}</label>
          <input
            id={id("death")}
            type="date"
            value={values.death_date ?? ""}
            onChange={(e) => set("death_date", e.target.value)}
            disabled={values.is_living}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor={id("notes")}>{t("form.notes")}</label>
        <textarea
          id={id("notes")}
          rows={4}
          value={values.notes}
          onChange={(e) => set("notes", e.target.value)}
        />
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
        <button className="primary" type="submit" disabled={busy}>
          {busy ? t("common.saving") : proposing ? t("proposals.sendProposal") : submitLabel ?? t("common.save")}
        </button>
      </div>
    </form>
  );
}
