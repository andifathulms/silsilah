"use client";

import { useId, useMemo, useState } from "react";
import { ChangeSet, commit, type CommitResult } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { Person, Relationship } from "@/lib/types";

/**
 * "Ganti orang tua": move a child (and everyone below them, whose links don't
 * change) to the right parents in one step, instead of disconnecting and
 * connecting again. Couples come first, since that's the usual fix after a
 * remarriage; a single parent is offered too. Cycles are refused by the server.
 */
export default function ChangeParentsForm({
  treeId,
  child,
  people,
  relationships,
  proposing,
  onDone,
  onCancel,
}: {
  treeId: number;
  child: Person;
  people: Person[];
  relationships: Relationship[];
  proposing?: boolean;
  onDone: (result: CommitResult | null) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const uid = useId();
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const currentEdges = relationships.filter((r) => r.type === "parent_child" && r.person_b === child.id && !r._pending);
  const currentKey = currentEdges.map((r) => r.person_a).sort((a, b) => a - b).join(",");

  const options = useMemo(() => {
    const out: { key: string; ids: number[]; label: string }[] = [];
    for (const r of relationships) {
      if (r.type !== "spouse" || r._pending) continue;
      if (r.person_a === child.id || r.person_b === child.id) continue;
      const a = byId.get(r.person_a);
      const b = byId.get(r.person_b);
      if (!a || !b) continue;
      const ids = [a.id, b.id].sort((x, y) => x - y);
      out.push({ key: ids.join(","), ids, label: `${a.name} & ${b.name}` });
    }
    out.sort((x, y) => x.label.localeCompare(y.label));
    const singles = people
      .filter((p) => p.id !== child.id)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => ({ key: String(p.id), ids: [p.id], label: t("changeParents.only", { name: p.name }) }));
    return [...out, ...singles];
  }, [relationships, byId, people, child.id, t]);

  const [choice, setChoice] = useState(currentKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const picked = options.find((o) => o.key === choice);
    if (!picked || choice === currentKey) return onCancel();
    setBusy(true);
    setError(null);
    try {
      const changes = new ChangeSet();
      const keep = new Set(picked.ids);
      const biological = currentEdges[0]?.is_biological ?? true;
      for (const r of currentEdges) if (!keep.has(r.person_a)) changes.unlink(r.id);
      const have = new Set(currentEdges.map((r) => r.person_a));
      for (const id of picked.ids) if (!have.has(id)) changes.link("parent_child", id, child.id, { is_biological: biological });
      onDone(await commit(treeId, changes));
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  const current = currentEdges.map((r) => byId.get(r.person_a)?.name).filter(Boolean).join(" & ");

  return (
    <form onSubmit={submit}>
      <p className="muted text-sm mt-0">
        {current ? t("changeParents.now", { name: child.name, parents: current }) : t("changeParents.none", { name: child.name })}
      </p>
      <div className="field">
        <label htmlFor={`${uid}-to`}>{t("changeParents.to")}</label>
        <select id={`${uid}-to`} value={choice} onChange={(e) => setChoice(e.target.value)}>
          {!currentKey && <option value="">{t("addrel.selectPerson")}</option>}
          {options.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </select>
        <p className="hint">{t("changeParents.hint", { name: child.name })}</p>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button type="submit" className="primary" disabled={busy || !choice || choice === currentKey}>
          {busy ? t("common.saving") : proposing ? t("proposals.sendProposal") : t("changeParents.submit")}
        </button>
      </div>
    </form>
  );
}
