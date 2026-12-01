"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { ChangeSet, commit, type CommitResult } from "@/lib/changes";
import type { Person, PersonRef, Relatives } from "@/lib/types";
import PersonForm from "@/components/person-form/PersonForm";
import { useI18n } from "@/lib/i18n";

export type RelativeKind = "parent" | "child" | "spouse" | "sibling";

interface Props {
  treeId: number;
  anchor: Person;
  kind: RelativeKind;
  people: Person[];
  /** Changes go to the admin as a proposal. */
  proposing?: boolean;
  /** `personId` is the created/linked person once it is in the tree. */
  onDone: (result: CommitResult | null, personId: number | null) => void;
  onCancel: () => void;
}

/**
 * Add a relative in one flow — either creating a NEW person or LINKING an
 * existing one — always with correct edges:
 *  - child   → linked to the anchor and (optionally) the anchor's spouse(s)
 *  - sibling → linked to the anchor's parents (shared couple)
 *  - parent/spouse → single edge
 */
export default function AddRelativeForm({ treeId, anchor, kind, people, proposing, onDone, onCancel }: Props) {
  const { t } = useI18n();
  const kindLabel = t(`kind.${kind}`);
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [relatives, setRelatives] = useState<Relatives | null>(null);
  const [coParentIds, setCoParentIds] = useState<Set<number>>(new Set());
  const [existingId, setExistingId] = useState<number | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getRelatives(treeId, anchor.id)
      .then((r) => {
        setRelatives(r);
        setCoParentIds(new Set(r.spouses.map((s) => s.id)));
      })
      .catch(() => setRelatives({
        parents: [], children: [], spouses: [],
        siblings_full: [], siblings_half: [], grandparents: [],
      }));
  }, [treeId, anchor.id]);

  // People already in this relation — hide from the "existing" picker.
  const excluded = useMemo(() => {
    const set = new Set<number>([anchor.id]);
    if (!relatives) return set;
    const add = (list: Person[]) => list.forEach((p) => set.add(p.id));
    if (kind === "parent") add(relatives.parents);
    else if (kind === "spouse") add(relatives.spouses);
    else if (kind === "child") add(relatives.children);
    else if (kind === "sibling") {
      add(relatives.siblings_full);
      add(relatives.siblings_half);
      add(relatives.parents);
    }
    return set;
  }, [relatives, kind, anchor.id]);

  const candidates = useMemo(
    () => people.filter((p) => !excluded.has(p.id)).sort((a, b) => a.name.localeCompare(b.name)),
    [people, excluded]
  );

  function toggleCoParent(id: number) {
    setCoParentIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  /** Add the correct edges for `kind` to a target (existing id or new ref). */
  function addLinks(changes: ChangeSet, target: PersonRef) {
    if (kind === "spouse") {
      changes.link("spouse", anchor.id, target);
    } else if (kind === "parent") {
      changes.link("parent_child", target, anchor.id);
    } else if (kind === "child") {
      changes.link("parent_child", anchor.id, target);
      for (const spouseId of coParentIds) changes.link("parent_child", spouseId, target);
    } else if (kind === "sibling") {
      for (const parent of relatives?.parents ?? []) changes.link("parent_child", parent.id, target);
    }
  }

  async function handleNew(values: Record<string, unknown>, note: string) {
    const changes = new ChangeSet();
    const ref = changes.createPerson(values);
    addLinks(changes, ref);
    const result = await commit(treeId, changes, note);
    onDone(result, result?.applied ? result.refs[ref] ?? null : null);
  }

  async function handleExisting(e: React.FormEvent) {
    e.preventDefault();
    if (existingId === "") {
      setError(t("addrel.pickToLink"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const changes = new ChangeSet();
      addLinks(changes, Number(existingId));
      const result = await commit(treeId, changes);
      onDone(result, Number(existingId));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("addrel.linkError"));
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="muted text-sm mt-0">
        {t("addrel.addingA")} <strong>{kindLabel}</strong> {t("addrel.of")} <strong>{anchor.name}</strong>.
      </p>

      <div className="segmented segmented-tight">
        <button type="button" className={mode === "new" ? "active" : ""} onClick={() => setMode("new")}>
          {t("addrel.newPerson")}
        </button>
        <button type="button" className={mode === "existing" ? "active" : ""} onClick={() => setMode("existing")}>
          {t("addrel.existingPerson")}
        </button>
      </div>

      {kind === "child" && (relatives?.spouses.length ?? 0) > 0 && (
        <div className="coparent-box">
          <div className="label coparent-title">{t("addrel.alsoChildOf")}</div>
          {relatives!.spouses.map((s) => (
            <label key={s.id} className="check coparent-check">
              <input type="checkbox" checked={coParentIds.has(s.id)} onChange={() => toggleCoParent(s.id)} />
              {s.name}
            </label>
          ))}
        </div>
      )}

      {kind === "sibling" && relatives && (
        <div className="coparent-box">
          {relatives.parents.length > 0 ? (
            <span className="muted text-sm">
              {relatives.parents.length > 1 ? t("addrel.willShare") : t("addrel.willShareOne")}{" "}
              <strong>{relatives.parents.map((p) => p.name).join(" & ")}</strong>.
            </span>
          ) : (
            <span className="muted text-sm">
              {t("addrel.noParents", { name: anchor.name })}
            </span>
          )}
        </div>
      )}

      {mode === "new" ? (
        <PersonForm
          submitLabel={t("addrel.addKind", { kind: kindLabel })}
          proposing={proposing}
          onSubmit={(values, note) => handleNew({ ...values }, note)}
          onCancel={onCancel}
        />
      ) : (
        <form onSubmit={handleExisting}>
          <div className="field">
            <label>{t("addrel.chooseExisting")}</label>
            <select value={existingId} onChange={(e) => setExistingId(e.target.value ? Number(e.target.value) : "")}>
              <option value="">{t("addrel.selectPerson")}</option>
              {candidates.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {candidates.length === 0 && (
              <p className="hint">{t("addrel.noEligible")}</p>
            )}
          </div>
          {error && <div className="error">{error}</div>}
          <div className="form-actions">
            <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
            <button className="primary" type="submit" disabled={busy || existingId === ""}>
              {busy ? t("addrel.linking") : proposing ? t("proposals.sendProposal") : t("addrel.linkAs", { kind: kindLabel })}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
