"use client";

import { useId, useState } from "react";
import { FileText, Plus, Trash2 } from "lucide-react";
import { api, isPlanLimit, mediaUrl } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { FactField, PersonFact } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";
import LockedFeature from "@/components/billing/LockedFeature";
import Button from "@/components/ui/Button";

const FIELDS: FactField[] = ["name", "birth_date", "death_date", "birth_place", "death_place", "burial_place", "parents", "other"];

/** The newest source for a field sets the confidence tag shown beside it. */
export function confidenceFor(facts: PersonFact[], field: FactField): PersonFact["confidence"] | null {
  const src = facts.find((f) => f.field === field && f.kind === "source");
  return src ? src.confidence : null;
}

export function ConfidenceTag({ value }: { value: PersonFact["confidence"] | null }) {
  const { t } = useI18n();
  if (!value) return null;
  return <span className={`conf conf-${value}`}>{t(`facts.conf.${value}`)}</span>;
}

/**
 * Sumber & versi lain: where each fact comes from, and other versions the
 * family keeps beside the main value instead of overwriting it.
 */
export default function FactsPanel({
  treeId,
  personId,
  facts,
  canAdd,
  attachLocked,
  onChanged,
}: {
  treeId: number;
  personId: number;
  facts: PersonFact[];
  canAdd: boolean;
  /** No gallery on this plan: sources are text only. */
  attachLocked?: boolean;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const { toast, confirm } = useFeedback();
  const uid = useId();
  const [adding, setAdding] = useState(false);
  const [field, setField] = useState<FactField>("birth_date");
  const [kind, setKind] = useState<"source" | "alternative">("source");
  const [value, setValue] = useState("");
  const [source, setSource] = useState("");
  const [confidence, setConfidence] = useState<PersonFact["confidence"]>("likely");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const groups = FIELDS.map((f) => ({ field: f, items: facts.filter((x) => x.field === f) })).filter(
    (g) => g.items.length
  );

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createFact(treeId, personId, { field, kind, value: kind === "alternative" ? value : "", source, confidence }, file);
      setAdding(false);
      setValue("");
      setSource("");
      setFile(null);
      onChanged();
    } catch (err) {
      if (!isPlanLimit(err))
        toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  async function remove(f: PersonFact) {
    const ok = await confirm({ title: t("facts.deleteTitle"), body: t("facts.deleteBody"), confirmLabel: t("facts.delete"), danger: true });
    if (!ok) return;
    try {
      await api.deleteFact(treeId, personId, f.id);
      onChanged();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  return (
    <div className="facts">
      {groups.length === 0 && !adding && <p className="muted mb-0">{t("facts.empty")}</p>}
      {groups.map((g) => (
        <div key={g.field} className="facts-group">
          <div className="facts-field">{t(`facts.field.${g.field}`)}</div>
          <ul className="facts-list">
            {g.items.map((f) => (
              <li key={f.id} className={`fact fact-${f.kind}`}>
                <div className="grow">
                  {f.kind === "alternative" ? (
                    <span>
                      <span className="muted">{t("facts.otherVersion")}:</span> <span className="strong">{f.value}</span>
                    </span>
                  ) : (
                    <ConfidenceTag value={f.confidence} />
                  )}{" "}
                  {f.source && <span className="fact-source">{f.source}</span>}
                  {f.attachment && (
                    <a className="fact-doc" href={mediaUrl(f.attachment) ?? "#"} target="_blank" rel="noopener noreferrer">
                      <FileText size={13} /> {t("facts.document")}
                    </a>
                  )}
                  <div className="muted text-xs">{f.created_by_username}</div>
                </div>
                {canAdd && (
                  <button
                    type="button"
                    className="icon-btn sm ghost"
                    onClick={() => remove(f)}
                    aria-label={`${t("facts.delete")}: ${f.source || f.value}`}
                    title={t("facts.delete")}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}

      {canAdd && !adding && (
        <div>
          <Button size={40} icon={Plus} onClick={() => setAdding(true)}>{t("facts.add")}</Button>
        </div>
      )}

      {adding && (
        <form className="facts-form" onSubmit={add}>
          <div className="field-row">
            <div className="field">
              <label htmlFor={`${uid}-field`}>{t("facts.forField")}</label>
              <select id={`${uid}-field`} value={field} onChange={(e) => setField(e.target.value as FactField)}>
                {FIELDS.map((f) => (
                  <option key={f} value={f}>{t(`facts.field.${f}`)}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${uid}-kind`}>{t("facts.kind")}</label>
              <select id={`${uid}-kind`} value={kind} onChange={(e) => setKind(e.target.value as "source" | "alternative")}>
                <option value="source">{t("facts.kind.source")}</option>
                <option value="alternative">{t("facts.kind.alternative")}</option>
              </select>
            </div>
          </div>
          {kind === "alternative" && (
            <div className="field">
              <label htmlFor={`${uid}-value`}>{t("facts.value")}</label>
              <input id={`${uid}-value`} value={value} onChange={(e) => setValue(e.target.value)} required placeholder="1929" />
            </div>
          )}
          <div className="field">
            <label htmlFor={`${uid}-source`}>{t("facts.source")}</label>
            <input
              id={`${uid}-source`}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder={t("facts.sourceHint")}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor={`${uid}-conf`}>{t("facts.confidence")}</label>
              <select id={`${uid}-conf`} value={confidence} onChange={(e) => setConfidence(e.target.value as PersonFact["confidence"])}>
                <option value="sure">{t("facts.conf.sure")}</option>
                <option value="likely">{t("facts.conf.likely")}</option>
                <option value="unsure">{t("facts.conf.unsure")}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${uid}-file`}>{t("facts.attach")}</label>
              {attachLocked ? (
                <LockedFeature what={t("facts.attachLocked")} />
              ) : (
                <input id={`${uid}-file`} type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              )}
            </div>
          </div>
          <div className="form-actions">
            <button type="button" onClick={() => setAdding(false)}>{t("common.cancel")}</button>
            <button type="submit" className="primary" disabled={busy || (!source.trim() && !file)}>
              {busy ? t("common.saving") : t("common.save")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
