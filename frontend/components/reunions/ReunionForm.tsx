"use client";

import { useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Field, { Input, Textarea } from "@/components/ui/Field";
import { ApiError } from "@/lib/api";
import { fieldErrors, humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formWhen } from "@/lib/reunion";
import type { Reunion } from "@/lib/types";

type Values = { title: string; date: string; time: string; location: string; description: string };

function initial(r: Reunion | null): Values {
  if (!r) return { title: "", date: "", time: "10:00", location: "", description: "" };
  return { title: r.title, ...formWhen(r.starts_at), location: r.location, description: r.description };
}

/** "Rencanakan reuni" or "Ubah reuni" (09 Task 15.5). `editing`: the reunion to change; null for a new one. */
export default function ReunionForm({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Reunion | null;
  onClose: () => void;
  /** Creates or changes the reunion; throws what the API threw. */
  onSave: (body: Partial<Reunion>) => Promise<void>;
}) {
  const { t } = useI18n();
  const [v, setV] = useState<Values>(() => initial(editing));
  const [start, setStart] = useState<Values>(() => initial(editing));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const s = initial(editing);
    setV(s);
    setStart(s);
    setErrors({});
    setError(null);
    setBusy(false);
  }, [open, editing]);

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setV((x) => ({ ...x, [k]: value }));
  };
  const dirty = () => (Object.keys(v) as (keyof Values)[]).some((k) => v[k] !== start[k]);

  async function save() {
    const missing: Record<string, string> = {};
    if (!v.title.trim()) missing.title = t("error.field.required");
    if (!v.date) missing.starts_at = t("error.field.required");
    if (!v.time) missing.time = t("error.field.required");
    setErrors(missing);
    setError(null);
    if (Object.keys(missing).length) return;
    setBusy(true);
    try {
      await onSave({
        title: v.title.trim(),
        starts_at: new Date(`${v.date}T${v.time}`).toISOString(),
        location: v.location.trim(),
        description: v.description.trim(),
      });
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.status === 402) return; // the plan sheet opens by itself
      const fields = fieldErrors(err, t);
      setErrors(fields);
      if (!Object.keys(fields).length) setError(humanizeError(err, t));
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? t("reunion.edit") : t("reunion.plan")}
      width={560}
      isDirty={dirty}
      footer={
        <>
          <Button onClick={onClose}>{t("common.cancel")}</Button>
          <Button variant="filled" loading={busy} onClick={() => void save()}>{t("reunion.save")}</Button>
        </>
      }
    >
      <div className="rn-form">
        {!editing && <p className="rn-form-sub">{t("reunion.planSub")}</p>}
        <Field label={t("reunion.fTitle")} error={errors.title}>
          <Input value={v.title} onChange={set("title")} placeholder={t("reunion.fTitlePh")} maxLength={200} required />
        </Field>
        <div className="rn-form-when">
          <Field label={t("reunion.fDate")} error={errors.starts_at}>
            <Input type="date" value={v.date} onChange={set("date")} required />
          </Field>
          <Field label={t("reunion.fTime")} error={errors.time}>
            <Input type="time" value={v.time} onChange={set("time")} required />
          </Field>
        </div>
        <Field label={t("reunion.fPlace")} error={errors.location}>
          <Input value={v.location} onChange={set("location")} maxLength={300} />
        </Field>
        <Field label={t("reunion.fDesc")} error={errors.description}>
          <Textarea value={v.description} onChange={set("description")} placeholder={t("reunion.fDescPh")} />
        </Field>
        {error && <p className="rn-form-error" role="alert"><CircleAlert className="icon" aria-hidden />{error}</p>}
      </div>
    </Dialog>
  );
}
