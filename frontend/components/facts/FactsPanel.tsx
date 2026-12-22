"use client";

import { useState } from "react";
import { Ellipsis, FileText, History, Paperclip, Plus } from "lucide-react";
import LockedFeature from "@/components/billing/LockedFeature";
import Button from "@/components/ui/Button";
import DateInput, { type DateValue } from "@/components/ui/DateInput";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select } from "@/components/ui/Field";
import Menu, { MenuItem } from "@/components/ui/Menu";
import RadioGroup from "@/components/ui/Radio";
import Tag from "@/components/ui/Tag";
import { api, isPlanLimit, mediaUrl } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { day, dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { FactField, Person, PersonFact } from "@/lib/types";

const FIELDS: FactField[] = ["name", "birth_date", "death_date", "birth_place", "death_place", "burial_place", "parents", "other"];

/** The newest source for a field sets the confidence tag shown beside it. */
export function confidenceFor(facts: PersonFact[], field: FactField): PersonFact["confidence"] | null {
  const src = facts.find((f) => f.field === field && f.kind === "source");
  return src ? src.confidence : null;
}

/** The value a source vouches for, as the page shows it; null when the field has none to show. */
function currentValue(person: Person, field: FactField, locale: "id" | "en"): string | null {
  const date = (d: string | null, p: Person["birth_date_precision"]) => (d ? ((p ?? "exact") === "exact" ? dayLong(d, locale) : day(d, p, locale)) : null);
  switch (field) {
    case "name": return fullName(person);
    case "birth_date": return date(person.birth_date, person.birth_date_precision);
    case "death_date": return date(person.death_date, person.death_date_precision);
    case "birth_place": return person.birth_place || null;
    case "death_place": return person.death_place || null;
    case "burial_place": return person.burial_place || null;
    default: return null;
  }
}

/**
 * "Sumber dan versi lain" (07 Task 23.6; Profil frame 1): where each fact comes from, and other versions the family
 * keeps beside the main value instead of overwriting it.
 */
export default function FactsPanel({
  treeId,
  person,
  facts,
  canAdd,
  attachLocked,
  owner,
  onChanged,
}: {
  treeId: number;
  person: Person;
  facts: PersonFact[];
  canAdd: boolean;
  /** No gallery on this plan: sources are text only. */
  attachLocked?: boolean;
  /** The reader owns the tree: the locked row says "Lihat paket", else "Kabari pemilik". */
  owner?: boolean;
  onChanged: () => void;
}) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const [adding, setAdding] = useState(false);
  const [field, setField] = useState<FactField>("birth_date");
  const [kind, setKind] = useState<"source" | "alternative">("source");
  const [value, setValue] = useState("");
  const [dateValue, setDateValue] = useState<DateValue>({ date: null, precision: "exact" });
  const [source, setSource] = useState("");
  const [confidence, setConfidence] = useState<PersonFact["confidence"]>("likely");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const isDate = field === "birth_date" || field === "death_date";
  const rows = FIELDS.flatMap((f) => facts.filter((x) => x.field === f));
  const altValue = isDate ? (dateValue.date ? day(dateValue.date, dateValue.precision, "id") : "") : value.trim();
  const dirty = () => !!(source.trim() || value.trim() || dateValue.date || file);

  function reset() {
    setValue("");
    setDateValue({ date: null, precision: "exact" });
    setSource("");
    setFile(null);
  }

  async function add() {
    setBusy(true);
    try {
      await api.createFact(treeId, person.id, { field, kind, value: kind === "alternative" ? altValue : "", source, confidence }, file);
      setAdding(false);
      reset();
      onChanged();
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  async function remove(f: PersonFact) {
    const ok = await confirm({ title: t("facts.deleteTitle"), body: t("facts.deleteBody"), confirmLabel: t("facts.delete"), danger: true });
    if (!ok) return;
    try {
      await api.deleteFact(treeId, person.id, f.id);
      onChanged();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  const blocked = (!source.trim() && !file) || (kind === "alternative" && !altValue);

  return (
    <section className="card prof-card">
      <h2 className="prof-card-title">{t("facts.title")}</h2>
      {rows.length === 0 && <p className="prof-text">{t("facts.empty")}</p>}
      {rows.length > 0 && (
        <ul className="prof-sources">
          {rows.map((f) => {
            const label = t(`facts.field.${f.field}`);
            const now = currentValue(person, f.field, locale);
            const author = f.created_by_ref?.name || f.created_by_username;
            const words =
              f.kind === "alternative"
                ? [t("pp.otherIs", { value: f.value }), f.source].filter(Boolean).join(" · ")
                : [now ? t("pp.factLine", { label, value: now }) : label, f.source && t("pp.sourceIs", { source: f.source })].filter(Boolean).join(" · ");
            return (
              <li key={f.id} className="prof-source">
                {f.kind === "alternative" ? <History size={20} aria-hidden /> : <FileText size={20} aria-hidden />}
                <div className="prof-source-words">
                  <p className="prof-text">
                    {words}
                    {f.kind === "source" && (
                      <>
                        {" "}
                        <Tag>{t(`facts.conf.${f.confidence}`)}</Tag>
                      </>
                    )}
                  </p>
                  {author && <p className="prof-note">{author}</p>}
                  {f.attachment && (
                    <a className="prof-doc" href={mediaUrl(f.attachment) ?? "#"} target="_blank" rel="noopener noreferrer">
                      <Paperclip size={16} aria-hidden />
                      {t("pp.seeDoc")}
                    </a>
                  )}
                </div>
                {canAdd && (
                  <Menu label={t("pp.factMenu")} triggerClassName="icon-btn" trigger={<Ellipsis className="icon" aria-hidden />}>
                    <MenuItem danger onSelect={() => void remove(f)}>{t("facts.delete")}</MenuItem>
                  </Menu>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {canAdd && (
        <div>
          <Button size={40} icon={Plus} onClick={() => setAdding(true)}>{t("facts.add")}</Button>
        </div>
      )}

      <Dialog
        open={adding}
        onClose={() => {
          setAdding(false);
          reset();
        }}
        title={t("facts.add")}
        width={560}
        isDirty={dirty}
        footer={
          <>
            <Button onClick={() => { setAdding(false); reset(); }}>{t("common.cancel")}</Button>
            <Button variant="filled" loading={busy} disabled={blocked} onClick={() => void add()}>{t("common.save")}</Button>
          </>
        }
      >
        <div className="prof-form">
          <Field label={t("facts.forField")}>
            <Select value={field} onChange={(e) => setField(e.target.value as FactField)}>
              {FIELDS.map((f) => (
                <option key={f} value={f}>{t(`facts.field.${f}`)}</option>
              ))}
            </Select>
          </Field>
          <RadioGroup
            label={t("facts.kind")}
            value={kind}
            onChange={(v) => setKind(v)}
            options={[
              { value: "source", label: t("facts.kind.source") },
              { value: "alternative", label: t("facts.kind.alternative") },
            ]}
          />
          {kind === "alternative" &&
            (isDate ? (
              <DateInput label={t("facts.value")} value={dateValue} onChange={setDateValue} allowUnknown={false} />
            ) : (
              <Field label={t("facts.value")}>
                <Input value={value} onChange={(e) => setValue(e.target.value)} />
              </Field>
            ))}
          <Field label={t("facts.source")}>
            <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder={t("facts.sourceHint")} />
          </Field>
          <Field label={t("facts.confidence")}>
            <Select value={confidence} onChange={(e) => setConfidence(e.target.value as PersonFact["confidence"])}>
              <option value="sure">{t("facts.conf.sure")}</option>
              <option value="likely">{t("facts.conf.likely")}</option>
              <option value="unsure">{t("facts.conf.unsure")}</option>
            </Select>
          </Field>
          {attachLocked ? (
            <LockedFeature what={t("facts.attachLocked")} owner={owner} />
          ) : (
            <Field label={t("facts.attach")}>
              <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </Field>
          )}
        </div>
      </Dialog>
    </section>
  );
}
