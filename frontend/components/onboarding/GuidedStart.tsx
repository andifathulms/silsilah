"use client";

import { useId, useState } from "react";
import { ChangeSet, commit } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";

type Step = "me" | "parents" | "fatherParents" | "motherParents" | "done";
type Parents = { father?: number; mother?: number };

/** The step after `step`, skipping a grandparents side nobody was given for. */
function after(step: Step, p: Parents): Step {
  if (step === "me") return "parents";
  if (step === "parents") return p.father ? "fatherParents" : p.mother ? "motherParents" : "done";
  if (step === "fatherParents") return p.mother ? "motherParents" : "done";
  return "done";
}

const STEP_NO: Record<Step, number> = { me: 1, parents: 2, fatherParents: 3, motherParents: 4, done: 4 };

/**
 * A first tree in about a minute: you, your parents, then each side's
 * grandparents. Every step is saved as it's answered (it appears on the
 * canvas behind), any step can be skipped, and the full editor takes over
 * afterwards. Three generations also stays inside the free plan.
 */
export default function GuidedStart({ treeId, onSaved, onFinish }: { treeId: number; onSaved: (focusId?: number) => Promise<void> | void; onFinish: () => void }) {
  const { t } = useI18n();
  const uid = useId();
  const [step, setStep] = useState<Step>("me");
  const [me, setMe] = useState<{ id: number; gender: string } | null>(null);
  const [parentIds, setParentIds] = useState<Parents>({});
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [gender, setGender] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = (to: Step) => {
    setA("");
    setB("");
    setStep(to);
  };

  /** Add a father/mother pair (either may be blank) as parents of `childId`. */
  async function addParents(childId: number): Promise<Parents> {
    const changes = new ChangeSet();
    const fRef = a.trim() ? changes.createPerson({ name: a.trim(), gender: "male" }) : null;
    const mRef = b.trim() ? changes.createPerson({ name: b.trim(), gender: "female" }) : null;
    for (const r of [fRef, mRef]) if (r) changes.link("parent_child", r, childId);
    if (fRef && mRef) changes.link("spouse", fRef, mRef);
    const res = await commit(treeId, changes);
    return { father: fRef ? res?.refs[fRef] : undefined, mother: mRef ? res?.refs[mRef] : undefined };
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let ids = parentIds;
      if (step === "me") {
        if (!a.trim()) return;
        const changes = new ChangeSet();
        const ref = changes.createPerson({ name: a.trim(), gender });
        const res = await commit(treeId, changes);
        const id = res?.refs[ref];
        if (id) setMe({ id, gender });
        await onSaved(id);
      } else if (step === "parents" && me) {
        if (a.trim() || b.trim()) {
          ids = await addParents(me.id);
          setParentIds(ids);
          await onSaved();
        }
      } else if (step === "fatherParents" && parentIds.father && (a.trim() || b.trim())) {
        await addParents(parentIds.father);
        await onSaved();
      } else if (step === "motherParents" && parentIds.mother && (a.trim() || b.trim())) {
        await addParents(parentIds.mother);
        await onSaved();
      }
      go(after(step, ids));
    } catch (err) {
      setError(humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  if (step === "done") {
    return (
      <div className="guided">
        <h2 className="onboarding-title">{t("guided.doneTitle")}</h2>
        <p className="muted">{t("guided.doneText")}</p>
        <button className="primary" onClick={onFinish}>{t("guided.openTree")}</button>
      </div>
    );
  }

  const n = STEP_NO[step];
  const pair = step !== "me";
  return (
    <form className="guided" onSubmit={save}>
      <span className="eyebrow">{t("guided.step", { n, of: 4 })}</span>
      <h2 className="onboarding-title">{t(`guided.q.${step}`)}</h2>
      {pair ? (
        <div className="field-row">
          <div className="field">
            <label htmlFor={`${uid}-a`}>{t(step === "parents" ? "quick.father" : "guided.grandfather")}</label>
            <input id={`${uid}-a`} value={a} onChange={(e) => setA(e.target.value)} autoFocus autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor={`${uid}-b`}>{t(step === "parents" ? "quick.mother" : "guided.grandmother")}</label>
            <input id={`${uid}-b`} value={b} onChange={(e) => setB(e.target.value)} autoComplete="off" />
          </div>
        </div>
      ) : (
        <>
          <div className="field">
            <label htmlFor={`${uid}-a`}>{t("form.name")}</label>
            <input id={`${uid}-a`} value={a} onChange={(e) => setA(e.target.value)} autoFocus autoComplete="off" required />
          </div>
          <div className="chips-row">
            {["male", "female"].map((g) => (
              <button key={g} type="button" className={`chip-btn${gender === g ? " on" : ""}`} onClick={() => setGender(gender === g ? "" : g)}>
                {t(`gender.${g}`)}
              </button>
            ))}
          </div>
        </>
      )}
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        {step === "me" ? (
          <button type="button" className="ghost" onClick={onFinish}>{t("guided.skipAll")}</button>
        ) : (
          <button type="button" onClick={() => go(after(step, parentIds))}>{t("guided.skip")}</button>
        )}
        <button type="submit" className="primary" disabled={busy || (step === "me" && !a.trim())}>
          {busy ? t("common.saving") : t("guided.next")}
        </button>
      </div>
    </form>
  );
}
