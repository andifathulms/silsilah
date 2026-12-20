"use client";

import { useId, useState } from "react";
import { ChangeSet, commit, type CommitResult } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { Relationship } from "@/lib/types";

type Status = "married" | "divorce" | "death";

/** Marriage date and whether it ended (cerai / pasangan wafat). */
export default function MarriageForm({
  treeId,
  rel,
  names,
  proposing,
  onDone,
  onCancel,
}: {
  treeId: number;
  rel: Relationship;
  names: string;
  proposing?: boolean;
  onDone: (result: CommitResult | null) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const uid = useId();
  const [start, setStart] = useState(rel.start_date ?? "");
  const [status, setStatus] = useState<Status>(rel.end_reason === "death" ? "death" : rel.end_reason === "divorce" || rel.end_date ? "divorce" : "married");
  const [end, setEnd] = useState(rel.end_date ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const changes = new ChangeSet().updateRelationship(rel, {
        start_date: start || null,
        end_date: status === "married" ? null : end || null,
        end_reason: status === "married" ? "" : status,
      });
      onDone(await commit(treeId, changes));
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <p className="muted text-sm mt-0">{names}</p>
      <div className="field">
        <label htmlFor={`${uid}-start`}>{t("marriage.start")}</label>
        <input id={`${uid}-start`} type="date" value={start} onChange={(e) => setStart(e.target.value)} />
      </div>
      <div className="segmented segmented-tight" role="radiogroup" aria-label={t("marriage.status")}>
        {(["married", "divorce", "death"] as Status[]).map((s) => (
          <button key={s} type="button" role="radio" aria-checked={status === s} className={status === s ? "active" : ""} onClick={() => setStatus(s)}>
            {t(`marriage.status.${s}`)}
          </button>
        ))}
      </div>
      {status !== "married" && (
        <div className="field">
          <label htmlFor={`${uid}-end`}>{t("marriage.end")}</label>
          <input id={`${uid}-end`} type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      )}
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button type="submit" className="primary" disabled={busy}>
          {busy ? t("common.saving") : proposing ? t("proposals.sendProposal") : t("common.save")}
        </button>
      </div>
    </form>
  );
}
