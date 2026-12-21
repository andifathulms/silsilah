"use client";

import { useEffect, useId, useState } from "react";
import { Check, Ellipsis } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { editableOp, proposalTitle, relativeTime } from "@/lib/proposals";
import type { ChangeRequest, Person } from "@/lib/types";
import { OpRow } from "@/components/proposals/op-rows";
import BottomSheet, { type Detent } from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Textarea } from "@/components/ui/Field";
import Menu, { MenuItem } from "@/components/ui/Menu";
import StatusPill from "@/components/ui/StatusPill";
import type { WorkspaceState } from "../Workspace";
import ViewHeader from "./ViewHeader";
import { ViewAlert } from "./MarriageView";

/** The request a review view shows: the one it was opened for, else the selected ghost's. */
export function reviewRequest(ws: WorkspaceState): ChangeRequest | null {
  const id = ws.viewState.view === "review" && ws.viewState.requestId != null
    ? ws.viewState.requestId
    : ws.selectedId != null && ws.selectedId < 0 ? ws.ghosts.ghostRequest.get(ws.selectedId) : undefined;
  return id == null ? null : ws.pending.find((cr) => cr.id === id) ?? null;
}

/** The real person a ghost hangs from (its parent, spouse or child in the tree). */
function anchorOf(ws: WorkspaceState, id: number | null): number | null {
  if (id == null || id > 0) return id;
  const link = ws.ghosts.relationships.find((r) => (r.person_a === id && r.person_b > 0) || (r.person_b === id && r.person_a > 0));
  return link ? (link.person_a === id ? link.person_b : link.person_a) : null;
}

/** Fields that can be kept beside the current value instead of replacing it. */
const FACT_FIELDS = new Set(["name", "birth_date", "death_date", "birth_place", "death_place", "burial_place"]);

/**
 * Deciding on a proposal beside the person it is about (BOARDS Workspace S5, S6; Usulan 4, 6, 7, 14): the reviewer
 * approves, declines, edits first, keeps it as another version or asks; the author edits, withdraws or reminds.
 * Desktop: a panel view. Phone: the person sheet at half, its buttons in the sheet's footer.
 */
export default function ReviewView({
  ws, phone, detent, onDetentChange,
}: { ws: WorkspaceState; phone: boolean; detent?: Detent; onDetentChange?: (d: Detent) => void }) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const uid = useId();
  const cr = reviewRequest(ws);
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<number, Record<string, unknown>>>({});
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);
  const dirty = editing || comment.trim() !== "";
  const setViewDirty = ws.setViewDirty;
  useEffect(() => setViewDirty(dirty), [dirty, setViewDirty]);
  useEffect(() => {
    setEditing(false);
    setAsking(false);
    setComment("");
    setAlert(null);
  }, [cr?.id]);

  if (!cr) return null;
  const request = cr;
  const people = ws.people;
  const title = proposalTitle(request, t, people);
  const mine = request.is_mine;
  const reviewer = ws.canReview && !mine;
  const author = request.author_name ?? request.author_username ?? "?";
  const when = relativeTime(request.created_at, locale);
  const selected = ws.selectedId;
  const anchor = anchorOf(ws, selected);

  // A new person: "Anak Citra · orang tua lainnya belum diisi".
  let context: string | null = null;
  let shownOps = request.ops;
  const created = request.ops.filter((o) => o.action === "create_person");
  if (created.length === 1) {
    const ref = created[0].temp_ref;
    const parentLinks = request.ops.filter((o) => o.action === "create_relationship" && o.payload.type === "parent_child" && o.payload.person_b === ref);
    const parents = parentLinks.map((o) => people.find((p) => p.id === o.payload.person_a)).filter((p): p is Person => !!p);
    if (parents.length && parents.length === parentLinks.length) {
      const line = t("merge.childOf", { names: parents.map(fullName).join(" & ") });
      context = line.charAt(0).toUpperCase() + line.slice(1);
      if (parents.length === 1) context += " · " + t("review.parentMissing", { side: t("review.otherParent") });
      shownOps = request.ops.filter((o) => !parentLinks.includes(o)); // the line above says it
    }
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setAlert(null);
    try {
      await fn();
    } catch (err) {
      if (!isPlanLimit(err)) setAlert(humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }
  const leave = async () => {
    ws.setViewDirty(false);
    await ws.closeView();
  };

  const approve = () =>
    run(async () => {
      const done = await api.approveChangeRequest(ws.treeId, request.id, editing ? edits : undefined);
      // The ghost that became real: its op's new id (ghost ids are -(request * 1000 + op index + 1)).
      const ops = [...done.ops].sort((a, b) => a.order - b.order);
      const at = selected != null && selected < 0 ? (-selected - 1) % 1000 : -1;
      const realId = (at >= 0 ? ops[at]?.result_id : null) ?? ops.find((o) => o.result_id)?.result_id ?? anchor;
      await ws.refresh();
      await leave();
      if (realId != null) ws.select(realId);
      ws.toastUndo(done, title, t("review.approved", { title }));
    });

  const keepAlt = () =>
    run(async () => {
      await api.keepAsAlternative(ws.treeId, request.id);
      await ws.refresh();
      await leave();
      toast({ tone: "success", message: t("review.keptAlt", { title }) });
    });

  async function reject() {
    if (!reason.trim()) {
      setReasonError(true);
      document.getElementById(`${uid}-reason`)?.focus();
      return;
    }
    setRejecting(false);
    await run(async () => {
      await api.rejectChangeRequest(ws.treeId, request.id, reason.trim());
      await ws.refresh();
      await leave();
      if (anchor != null) ws.select(anchor);
      toast({ message: t("review.rejected", { title }) });
    });
  }

  async function withdraw() {
    const ok = await confirm({ title: t("review.withdrawTitle"), body: t("review.withdrawBody"), confirmLabel: t("review.withdraw"), danger: true });
    if (!ok) return;
    await run(async () => {
      await api.withdrawChangeRequest(ws.treeId, request.id);
      await ws.refresh();
      await leave();
      if (anchor != null) ws.select(anchor);
      toast({ message: t("review.withdrawn", { title }) });
    });
  }

  const saveMine = () =>
    run(async () => {
      const ops = [...request.ops]
        .sort((a, b) => a.order - b.order)
        .map((op) => ({
          action: op.action,
          ...(op.target_person != null ? { target_person: op.target_person } : {}),
          ...(op.temp_ref ? { temp_ref: op.temp_ref } : {}),
          payload: edits[op.id] ?? op.payload,
        }));
      await api.updateChangeRequest(ws.treeId, request.id, ops);
      setEditing(false);
      await ws.refresh();
      toast({ tone: "success", message: t("review.savedMine") });
    });

  const send = () =>
    run(async () => {
      await api.commentOnChangeRequest(ws.treeId, request.id, comment.trim());
      setComment("");
      setAsking(false);
      await ws.refresh();
    });

  function startEdit() {
    const init: Record<number, Record<string, unknown>> = {};
    request.ops.filter(editableOp).forEach((op) => (init[op.id] = { ...op.payload }));
    setEdits(init);
    setEditing(true);
  }

  const canKeepAlt =
    request.ops.length > 0 &&
    request.ops.every((op) => op.action === "update_person") &&
    request.ops.some((op) => Object.keys(op.payload).some((f) => FACT_FIELDS.has(f)));
  const canEditOps = request.ops.some(editableOp);
  const remind = `https://wa.me/?text=${encodeURIComponent(
    t("review.remindText", {
      tree: ws.tree?.name ?? "",
      title,
      url: `${typeof window === "undefined" ? "" : window.location.origin}/trees/${ws.treeId}/usulan`,
    })
  )}`;
  const size = phone ? 48 : 40;

  const askBox = (asking || request.comments.length > 0) && (reviewer || mine) && (
    <div className="rv-ask">
      <Field label={t(mine ? "review.replyLabel" : "review.askLabel", { name: mine ? request.comments.at(-1)?.author_username ?? author : author })} id={`${uid}-ask`}>
        <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} autoFocus={asking} />
      </Field>
      <div>
        <Button size={size} disabled={busy || !comment.trim()} onClick={send}>{t("review.send")}</Button>
      </div>
    </div>
  );

  const content = (
    <div className="rv">
      <div><StatusPill status="pending">{t("status.pending")}</StatusPill></div>
      <h3 className="h3 rc-title">{title}</h3>
      <p className="rc-muted">{mine ? t("review.mine", { when }) : t("review.from", { name: author, role: t(`role.${request.author_role}`), when })}</p>
      {context && <p className="rv-context">{context}</p>}
      <div className="rv-ops">
        {shownOps.map((op) => (
          <OpRow
            key={op.id}
            op={op}
            cr={request}
            people={people}
            kind={shownOps.length > 1}
            editing={editing && editableOp(op)}
            values={edits[op.id]}
            onEdit={(field, v) => setEdits((e) => ({ ...e, [op.id]: { ...e[op.id], [field]: v } }))}
            idPrefix={`${uid}-${op.id}`}
          />
        ))}
      </div>
      {request.note && <p className="rv-note">{t("review.note", { name: author, note: request.note })}</p>}
      {request.comments.length > 0 && (
        <div className="rv-thread">
          {request.comments.map((c) => (
            <div key={c.id} className="rv-comment">
              <span className="rv-who">{c.author_username}</span>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
      )}
      {askBox}
    </div>
  );

  // The buttons: one filled at most (DECISIONS §3.8 rule 1).
  let actions: React.ReactNode = null;
  if (reviewer && editing) {
    actions = (
      <div className={`rv-actions${phone ? " is-phone" : ""}`}>
        <Button size={phone ? 56 : 48} variant="filled" icon={Check} loading={busy} onClick={approve} fullWidth={phone}>{t("review.approve")}</Button>
        <Button size={phone ? 48 : 48} onClick={() => setEditing(false)}>{t("common.cancel")}</Button>
      </div>
    );
  } else if (reviewer) {
    const more = (
      <Menu label={t("common.more")} triggerClassName={`icon-btn${phone ? " is-48" : ""}`} trigger={<Ellipsis className="icon" aria-hidden />} placement="up">
        {canEditOps && <MenuItem onSelect={startEdit}>{t("review.editApprove")}</MenuItem>}
        {canKeepAlt && <MenuItem onSelect={keepAlt} hint={t("review.keepAltHint")}>{t("review.keepAlt")}</MenuItem>}
        {!phone && <MenuItem onSelect={() => setAsking(true)}>{t("review.ask")}</MenuItem>}
      </Menu>
    );
    actions = phone ? (
      <div className="rv-actions is-phone">
        <Button size={56} variant="filled" icon={Check} loading={busy} onClick={approve} fullWidth>{t("review.approve")}</Button>
        <div className="rv-row">
          <Button variant="danger" onClick={() => setRejecting(true)}>{t("review.reject")}</Button>
          <Button onClick={() => setAsking(true)}>{t("review.ask")}</Button>
          {(canEditOps || canKeepAlt) && more}
        </div>
      </div>
    ) : (
      <div className="rv-actions">
        <Button variant="filled" icon={Check} loading={busy} onClick={approve}>{t("review.approve")}</Button>
        <Button variant="danger" onClick={() => setRejecting(true)}>{t("review.reject")}</Button>
        {more}
      </div>
    );
  } else if (mine && editing) {
    actions = (
      <div className={`rv-actions${phone ? " is-phone" : ""}`}>
        <Button size={phone ? 56 : 48} variant="filled" loading={busy} onClick={saveMine} fullWidth={phone}>{t("review.saveMine")}</Button>
        <Button onClick={() => setEditing(false)}>{t("common.cancel")}</Button>
      </div>
    );
  } else if (mine) {
    actions = (
      <div className={`rv-actions is-author${phone ? " is-phone" : ""}`}>
        <div className="rv-row">
          {canEditOps && <Button size={size} onClick={startEdit}>{t("review.editMine")}</Button>}
          <Button size={size} variant="danger" onClick={withdraw}>{t("review.withdraw")}</Button>
        </div>
        <a className={`btn btn-text${phone ? "" : " btn-dense"}`} href={remind} target="_blank" rel="noopener">{t("review.remind")}</a>
      </div>
    );
  }

  const rejectDialog = (
    <Dialog
      open={rejecting}
      onClose={() => setRejecting(false)}
      title={t("review.rejectTitle")}
      width={440}
      footer={
        <>
          <Button onClick={() => setRejecting(false)}>{t("common.cancel")}</Button>
          <Button variant="danger" onClick={reject}>{t("review.rejectYes")}</Button>
        </>
      }
    >
      <Field label={t("review.rejectLabel")} id={`${uid}-reason`} error={reasonError && !reason.trim() ? t("error.msg.reject_reason") : undefined}>
        <Textarea rows={3} value={reason} data-autofocus="" onChange={(e) => setReason(e.target.value)} />
      </Field>
    </Dialog>
  );

  const foot = actions && (
    <div className={`rc-foot rv-foot${phone ? " is-phone" : ""}`}>
      {actions}
    </div>
  );

  if (phone)
    return (
      <>
        <BottomSheet
          detent={detent ?? "half"}
          onDetentChange={(d) => onDetentChange?.(d)}
          label={title}
          modal={false}
          testId="person-sheet"
          footer={detent !== "peek" ? <>{alert && <ViewAlert text={alert} />}{foot}</> : undefined}
        >
          <div className="ps rv-sheet">{content}</div>
        </BottomSheet>
        {rejectDialog}
      </>
    );
  const close = async () => {
    if (await ws.closeView()) ws.select(anchor);
  };
  const back = anchor != null ? people.find((p) => p.id === anchor) : null;
  return (
    <div className="wk-view wk-swap" key={`review-${request.id}`}>
      <ViewHeader backLabel={back ? fullName(back) : undefined} onBack={close} onClose={close} />
      <div className="rc-scroll">{content}</div>
      <ViewAlert text={alert} />
      {foot}
      {rejectDialog}
    </div>
  );
}
