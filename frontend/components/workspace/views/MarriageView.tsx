"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { isPlanLimit } from "@/lib/api";
import { ChangeSet } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person } from "@/lib/types";
import { DangerText, FormFooter } from "@/components/person-form/PersonForm";
import MarriageForm, { effectiveEnd, endBeforeStart, marriageValuesOf, type MarriageValues } from "@/components/relationship-form/MarriageForm";
import { useFeedback } from "@/components/ui/Feedback";
import type { WorkspaceState } from "../Workspace";
import ViewHeader, { PhoneView } from "./ViewHeader";
import { RetryAlert } from "../SaveStatus";

/** A refusal of a view's save: "Hubungan ini sudah tidak ada." refreshes and closes; anything else stays in the form. */
export function useViewSave(ws: WorkspaceState) {
  const { t } = useI18n();
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The save waits to be sent again (Task 25): read-only, the retry alert.
  const [retrying, setRetrying] = useState(false);
  const onRetrying = useCallback(() => setRetrying(true), []);
  const run = useCallback(
    async (fn: () => Promise<unknown>) => {
      setBusy(true);
      setAlert(null);
      try {
        await fn();
      } catch (err) {
        if (isPlanLimit(err)) return;
        const text = humanizeError(err, t);
        if (text === t("error.msg.relationship_gone")) {
          ws.setViewDirty(false);
          await ws.refresh();
          await ws.closeView();
          ws.toast({ message: text });
        } else setAlert(text);
      } finally {
        setBusy(false);
        setRetrying(false);
      }
    },
    [ws, t]
  );
  return { alert, setAlert, busy, run, retrying, onRetrying };
}

/** The form alert above the footer (`role="alert"`, focus moved to it); while the save retries, the retry alert. */
export function ViewAlert({ text, retrying = false, phone = false }: { text: string | null; retrying?: boolean; phone?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (text) ref.current?.focus();
  }, [text]);
  if (retrying) return <RetryAlert phone={phone} />;
  if (!text) return null;
  return (
    <div ref={ref} className="rc-alert" role="alert" tabIndex={-1}>
      <CircleAlert size={20} aria-hidden />
      <p>{text}</p>
    </div>
  );
}

/** The views' frame: the panel's header and h3 on desktop, a full sheet on a phone. */
export function ViewFrame({ ws, phone, title, children }: { ws: WorkspaceState; phone: boolean; title: string; children: React.ReactNode }) {
  const close = () => void ws.closeView();
  if (phone) return <PhoneView title={title} onClose={close}>{children}</PhoneView>;
  return (
    <div className="wk-view wk-swap">
      <ViewHeader backLabel={ws.selected ? fullName(ws.selected) : undefined} onBack={close} onClose={close} />
      <div className="view-intro">
        <h3 className="h3 rc-title">{title}</h3>
      </div>
      {children}
    </div>
  );
}

/** "Ubah pernikahan" (spec-editor §4.11, §4.15; BOARDS Ubah 3, 4): dates, status, rujuk, and removing the marriage. */
export default function MarriageView({ ws, phone }: { ws: WorkspaceState; phone: boolean }) {
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const rel = ws.relationships.find((r) => r.id === ws.viewState.relationshipId && r.type === "spouse");
  const byId = (id?: number) => ws.people.find((p) => p.id === id);
  const selectedId = ws.selected?.id;
  const first = rel ? byId(rel.person_a === selectedId || rel.person_b !== selectedId ? rel.person_a : rel.person_b) : undefined;
  const second = rel ? byId(first?.id === rel.person_a ? rel.person_b : rel.person_a) : undefined;
  const [initial] = useState(() => (rel ? marriageValuesOf(rel) : null));
  const [values, setValues] = useState<MarriageValues | null>(initial);
  const [badDate, setBadDate] = useState<Record<string, boolean>>({});
  const { alert, setAlert, busy, run, retrying, onRetrying } = useViewSave(ws);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const setViewDirty = ws.setViewDirty;
  useEffect(() => setViewDirty(dirty), [dirty, setViewDirty]);

  if (!rel || !first || !second || !values) return null;
  const a: Person = first;
  const b: Person = second;
  const names = { a: a.name, b: b.name };
  const trusted = ws.tree?.my_write_mode === "trusted";
  const blocked = !dirty || !!badDate.start || !!badDate.end || endBeforeStart(values, a, b);
  const close = () => void ws.closeView();
  const pendingOf = (summary: string) => t("undo.pending", { summary });

  function save() {
    const v = values!;
    const end = effectiveEnd(v, a, b);
    const changes = new ChangeSet();
    const died = v.status === "death" && v.died != null ? [a, b].find((p) => p.id === v.died) : undefined;
    if (died) changes.updatePerson(died, { is_living: false });
    // Rujuk (DECISIONS §10 #15): "Masih menikah" clears the end, its precision and the reason.
    changes.updateRelationship(rel!, {
      start_date: v.start.date,
      start_date_precision: v.start.date ? v.start.precision : "exact",
      end_date: end.date,
      end_date_precision: end.date ? end.precision : "exact",
      end_reason: v.status === "married" ? "" : v.status,
    });
    const summary = t("marriage.done", names);
    return run(() => ws.saveChanges(changes, { summary, pending: pendingOf(t("cr.titleMarriage", names)), onRetrying }));
  }

  async function remove() {
    const ok = await confirm({
      title: t("marriage.removeTitle"),
      body: t("marriage.removeBody", names),
      confirmLabel: t("marriage.remove"),
      danger: true,
    });
    if (!ok) return;
    const summary = t("marriage.removed", names);
    await run(() => ws.saveChanges(new ChangeSet().unlink(rel!.id), { summary, pending: pendingOf(t("cr.titleUnlink", names)), onRetrying }));
  }

  const danger = (
    <span className="pf-danger-wrap">
      <DangerText dense={!phone} full={phone} onClick={remove}>{t("marriage.remove")}</DangerText>
      {trusted && <span className="rc-muted">{t("link.needsReview")}</span>}
    </span>
  );

  return (
    <ViewFrame ws={ws} phone={phone} title={t("view.marriage", names)}>
      <form
        className={`rc${phone ? " is-phone" : ""}`}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!blocked && !busy) save();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            if (!blocked && !busy) save();
          }
        }}
      >
        <div className="rc-scroll">
          <fieldset className="rc-fields" disabled={busy}>
            <MarriageForm
              start={values.start}
              end={values.end}
              status={values.status}
              died={values.died}
              a={a}
              b={b}
              onChange={(patch) => {
                setAlert(null);
                setValues((v) => (v ? { ...v, ...patch } : v));
              }}
              onValidity={(field, ok) => setBadDate((d) => (d[field] === !ok ? d : { ...d, [field]: !ok }))}
            />
          </fieldset>
        </div>
        <ViewAlert text={alert} retrying={retrying} phone={phone} />
        <FormFooter
          phone={phone}
          submitLabel={ws.proposing ? t("composer.submit.propose") : t("common.save")}
          reason={!dirty ? t("edit.nothingChanged") : null}
          blocked={blocked}
          submitting={busy}
          retrying={retrying}
          onCancel={close}
          onSubmit={save}
          danger={danger}
        />
      </form>
    </ViewFrame>
  );
}
