"use client";

import { forwardRef, useId, useState } from "react";
import { Check, CircleAlert, Clock, Ellipsis, Info, LocateFixed, MessageCircle, Pencil, Undo2 } from "lucide-react";
import { api, ApiError, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { day, dayLong, relative } from "@/lib/format";
import { changeLine, opChanges, opSentenceBare } from "@/lib/history";
import { useI18n } from "@/lib/i18n";
import { useBreakpoint } from "@/lib/breakpoints";
import { editableOp, proposalTitle, refName } from "@/lib/proposals";
import { SITE_URL } from "@/lib/site";
import type { ChangeOp, ChangeRequest, DatePrecision, Person } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Textarea } from "@/components/ui/Field";
import GenderGlyph from "@/components/ui/GenderGlyph";
import Menu, { MenuItem } from "@/components/ui/Menu";
import DiffRow from "./DiffRow";
import { FieldInput, shownFields } from "./op-rows";

interface Props {
  treeId: number;
  cr: ChangeRequest;
  people?: Person[];
  /** The viewer reviews this tree (approve, reject, revert). */
  canReview: boolean;
  /** For the WhatsApp reminder text. */
  treeName?: string;
  /** The request after an action; a decided one leaves the queue. */
  onChanged: (cr: ChangeRequest) => void;
  /** The card is leaving (after a decision): it fades with `--dur-exit`. */
  leaving?: boolean;
}

// Fields that can be kept as another version instead of replacing the value.
const FACT_FIELDS = new Set(["name", "birth_date", "death_date", "birth_place", "death_place", "burial_place"]);
const STATUS_ICON = { pending: Clock, approved: Check } as const;

/** The first real person a request is about: "Lihat di pohon" centres them, `usulan` selects the ghost. */
export function personOf(cr: ChangeRequest): number | null {
  for (const op of cr.ops) {
    for (const v of [op.target_person, op.payload.person_a, op.payload.person_b, op.base.person_a, op.base.person_b, op.payload.into]) {
      if (typeof v === "number" && v > 0) return v;
    }
  }
  return null;
}

/** What a request changes, as the Usulan queue shows it: field diffs, new people as dashed cards, links in words. */
export function ProposalChanges({
  cr,
  people,
  editing = false,
  edits,
  onEdit,
  idPrefix,
}: {
  cr: ChangeRequest;
  people?: Person[];
  editing?: boolean;
  edits?: Record<number, Record<string, unknown>>;
  onEdit?: (opId: number, field: string, v: unknown) => void;
  idPrefix: string;
}) {
  const { t, locale } = useI18n();
  const name = (ref: unknown) => refName(cr, ref, people);
  const created = cr.ops.filter((o) => o.action === "create_person");
  const shownNew = created.slice(0, 3);
  const rest = cr.ops.filter((o) => o.action !== "create_person" && !isLinkOfNew(o, created));

  function relationOf(op: ChangeOp): string | null {
    const link = cr.ops.find((o) => o.action === "create_relationship" && (o.payload.person_a === op.temp_ref || o.payload.person_b === op.temp_ref));
    if (!link) return null;
    const me = String(op.payload.name ?? "?");
    const other = name(link.payload.person_a === op.temp_ref ? link.payload.person_b : link.payload.person_a);
    if (link.payload.type === "spouse") return t("cr.relSpouse", { name: me, other });
    return link.payload.person_b === op.temp_ref ? t("cr.relChild", { name: me, other }) : t("cr.relParent", { name: me, other });
  }

  function bornOf(op: ChangeOp): string | null {
    const date = op.payload.birth_date;
    if (typeof date !== "string" || !date) return null;
    const p = (op.payload.birth_date_precision as DatePrecision | undefined) ?? "exact";
    return t("cr.born", { date: p === "exact" ? dayLong(date, locale) : day(date, p, locale) });
  }

  return (
    <div className="cr-changes">
      {shownNew.map((op) =>
        editing && editableOp(op) ? (
          <div key={op.id} className="cr-edit">
            {shownFields(op).map((f) => (
              <FieldInput
                key={f}
                id={`${idPrefix}-${op.id}-${f}`}
                field={f}
                label={t(`cr.field.${f}`)}
                values={edits?.[op.id] ?? op.payload}
                onChange={(field, v) => onEdit?.(op.id, field, v)}
              />
            ))}
          </div>
        ) : (
          <div key={op.id} className="cr-new">
            {/* Dashed means "not real yet": only a waiting proposal draws its ghost card. */}
            {cr.status === "pending" && <div className="cr-ghost" aria-hidden>
              <span className="cr-ghost-name">
                <GenderGlyph gender={String(op.payload.gender ?? "")} size={16} />
                <span>{String(op.payload.name ?? "?")}</span>
              </span>
              <span className="cr-ghost-state">
                <Clock size={16} aria-hidden />
                {t("status.proposal")}
              </span>
            </div>}
            <div className="cr-new-words">
              {relationOf(op) && <p>{t("cr.relLine", { text: relationOf(op)! })}</p>}
              <p className="cr-new-meta">
                {[
                  t("cr.newPerson"),
                  op.payload.gender === "male" || op.payload.gender === "female" ? t(`gender.${op.payload.gender}`) : null,
                  bornOf(op),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
        )
      )}
      {created.length > 3 && <p className="cr-more">{t("cr.andMore", { n: created.length - 3 })}</p>}
      {rest.map((op) => {
        const conflict = op.conflicts.length > 0 && (
          <p className="cr-conflict">
            <CircleAlert size={20} aria-hidden />
            {t("cr.conflict")}
          </p>
        );
        if (op.action === "update_person") {
          if (editing) {
            return (
              <div key={op.id} className="cr-edit">
                {shownFields(op).map((f) => (
                  <FieldInput
                    key={f}
                    id={`${idPrefix}-${op.id}-${f}`}
                    field={f}
                    label={t(`cr.field.${f}`)}
                    values={edits?.[op.id] ?? op.payload}
                    onChange={(field, v) => onEdit?.(op.id, field, v)}
                  />
                ))}
              </div>
            );
          }
          return (
            <div key={op.id} className="cr-diffs">
              {opChanges(op).map((c) => {
                const line = changeLine(c, t, locale);
                const grave = (v: unknown) => (Array.isArray(v) && v.some((x) => x != null && x !== "") ? v.filter((x) => x != null && x !== "").join(", ") : null);
                return c.field === "burial_lat" ? (
                  <DiffRow key={c.field} label={line.label} from={grave(c.from)} to={grave(c.to)} />
                ) : (
                  <DiffRow key={c.field} label={line.label} from={line.from} to={line.to} />
                );
              })}
              {conflict}
            </div>
          );
        }
        if (op.action === "update_relationship") {
          return (
            <div key={op.id} className="cr-diffs">
              <p>{opSentenceBare(cr, op, t, locale, people)}</p>
              {opChanges(op).map((c) => {
                const line = changeLine(c, t, locale);
                return <DiffRow key={c.field} label={line.label} from={line.from} to={line.to} />;
              })}
              {conflict}
            </div>
          );
        }
        return (
          <div key={op.id} className="cr-diffs">
            <p>{opSentenceBare(cr, op, t, locale, people)}</p>
            {conflict}
          </div>
        );
      })}
    </div>
  );
}

/** A link that only attaches a person this request creates: the new person's card already says it. */
function isLinkOfNew(op: ChangeOp, created: ChangeOp[]): boolean {
  if (op.action !== "create_relationship") return false;
  return created.some((c) => op.payload.person_a === c.temp_ref || op.payload.person_b === c.temp_ref);
}

/** One proposal of the Usulan page (frames 2-4): who, what, the changes, the note, and the decisions. */
const ProposalCard = forwardRef<HTMLHeadingElement, Props>(function ProposalCard(
  { treeId, cr, people, canReview, treeName, onChanged, leaving = false },
  titleRef
) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const uid = useId();
  const phone = useBreakpoint() === "phone";
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<number, Record<string, unknown>>>({});
  const [rejecting, setRejecting] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [thread, setThread] = useState(cr.comments.length > 0);
  const [stale, setStale] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  const pending = cr.status === "pending";
  const title = proposalTitle(cr, t, people);
  const author = cr.author_ref?.name ?? cr.author_name ?? cr.author_username ?? t("hist.someone");
  const reviewer = pending && canReview && !cr.is_mine;
  const authorView = pending && cr.is_mine && !canReview;
  const canEdit = cr.ops.some(editableOp);
  const canKeepAlternative =
    cr.ops.length > 0 &&
    cr.ops.every((op) => op.action === "update_person") &&
    cr.ops.some((op) => Object.keys(op.payload).some((f) => FACT_FIELDS.has(f)));
  const personId = personOf(cr);
  const statusKey = cr.status === "approved" && cr.auto_applied ? "auto" : cr.status;
  const StatusIcon = STATUS_ICON[cr.status as keyof typeof STATUS_ICON] ?? Info;
  const head = pending && cr.kind === "suggestion" ? t("cr.kind.suggestion") : t(`cr.status.${statusKey}`);

  async function run(fn: () => Promise<ChangeRequest>, done?: (next: ChangeRequest) => void) {
    setBusy(true);
    setStale(null);
    try {
      const next = await fn();
      done?.(next);
      onChanged(next);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // The request changed under us: say so in the card and load it again.
        setStale(t("error.stale"));
        try {
          const fresh = await api.listChangeRequests(treeId, { status: "pending,stale" });
          const me = fresh.find((x) => x.id === cr.id);
          if (me) onChanged(me);
        } catch {
          /* the sentence above already says what to do */
        }
      } else if (!isPlanLimit(err)) {
        toast({ tone: "error", message: humanizeError(err, t) });
      }
    } finally {
      setBusy(false);
    }
  }

  function startEdit() {
    const init: Record<number, Record<string, unknown>> = {};
    cr.ops.filter(editableOp).forEach((op) => (init[op.id] = { ...op.payload }));
    setEdits(init);
    setEditing(true);
  }

  const approve = () =>
    run(
      () => api.approveChangeRequest(treeId, cr.id, editing ? edits : undefined),
      (next) => {
        setEditing(false);
        toast({
          tone: "success",
          message: t("cr.approvedToast", { title }),
          action: {
            label: t("common.undo"),
            onAction: async () => {
              try {
                onChanged(await api.revertChangeRequest(treeId, next.id));
              } catch (err) {
                toast({ tone: "error", message: humanizeError(err, t) });
              }
            },
          },
        });
      }
    );

  const reject = () =>
    run(
      () => api.rejectChangeRequest(treeId, cr.id, reason.trim()),
      () => {
        setRejecting(false);
        toast({ message: t("cr.rejectedToast") });
      }
    );

  const keepAlternative = () =>
    run(() => api.keepAsAlternative(treeId, cr.id), () => toast({ tone: "success", message: t("cr.keptToast") }));

  const withdraw = () =>
    run(
      () => api.withdrawChangeRequest(treeId, cr.id),
      () => {
        setWithdrawing(false);
        toast({ message: t("cr.withdrawnToast") });
      }
    );

  const send = () => run(() => api.commentOnChangeRequest(treeId, cr.id, comment.trim()), () => setComment(""));

  const revert = () =>
    run(
      () => api.revertChangeRequest(treeId, cr.id),
      (next) => toast({ message: next.skipped_ops?.length ? t("cr.revertedPartly") : t("cr.reverted") })
    );

  const link = `${SITE_URL}/trees/${treeId}/usulan`;
  const wa = `https://wa.me/?text=${encodeURIComponent(t("cr.whatsappText", { tree: treeName ?? "", title, link }))}`;
  const openThread = () => {
    setThread(true);
    setTimeout(() => document.getElementById(`${uid}-comment`)?.focus(), 0);
  };

  const more = (canKeepAlternative || (phone && canEdit)) && !editing && (
    <Menu label={t("cr.more")} triggerClassName="icon-btn is-48" trigger={<Ellipsis className="icon" aria-hidden />}>
      {phone && canEdit && (
        <MenuItem icon={<Pencil className="icon" aria-hidden />} onSelect={startEdit}>{t("cr.editApprove")}</MenuItem>
      )}
      {canKeepAlternative && (
        <MenuItem onSelect={keepAlternative}>
          <span className="cr-menu-words">
            <span>{t("cr.keepAlternative")}</span>
            <span className="menu-hint">{t("cr.keepHint")}</span>
          </span>
        </MenuItem>
      )}
    </Menu>
  );

  return (
    <article className={`card cr-card${leaving ? " is-leaving" : ""}`} aria-labelledby={`${uid}-title`}>
      <p className="cr-line">
        <StatusIcon size={16} aria-hidden className={pending ? "is-pending" : undefined} />
        <span className={`cr-state${pending ? " is-pending" : ""}`}>{head}</span>
        {" · "}
        {cr.author_role ? t("cr.fromRole", { name: author, role: t(`role.${cr.author_role}`) }) : t("cr.fromPlain", { name: author })}
        {" · "}
        {relative(cr.created_at, now, locale)}
        {" · "}
        {cr.ops.length === 1 ? t("cr.change") : t("cr.changes", { n: cr.ops.length })}
      </p>
      <div className="cr-head">
        <h2 id={`${uid}-title`} ref={titleRef} tabIndex={-1}>{title}</h2>
        {pending && personId != null && (
          <Button variant="text" icon={LocateFixed} href={`/trees/${treeId}?p=${personId}&usulan=${cr.id}`}>{t("cr.seeInTree")}</Button>
        )}
      </div>

      <ProposalChanges
        cr={cr}
        people={people}
        editing={editing}
        edits={edits}
        onEdit={(opId, field, v) => setEdits((e) => ({ ...e, [opId]: { ...e[opId], [field]: v } }))}
        idPrefix={uid}
      />

      {cr.note && (
        <p className="cr-note">
          <b>{t("cr.authorNote", { name: author })}:</b> {cr.note}
        </p>
      )}
      {cr.review_note && <p className="cr-review-note">{t("cr.reason", { reason: cr.review_note })}</p>}
      {stale && (
        <p className="cr-conflict" role="alert">
          <CircleAlert size={20} aria-hidden />
          {stale}
        </p>
      )}

      {(reviewer || authorView || (cr.status === "approved" && canReview)) && <hr className="cr-rule" />}

      {reviewer && editing && (
        <div className="cr-actions">
          <Button onClick={() => setEditing(false)}>{t("common.cancel")}</Button>
          <Button icon={Check} loading={busy} onClick={approve}>{t("cr.saveApprove")}</Button>
        </div>
      )}
      {reviewer && !editing && (
        <div className="cr-actions">
          <Button variant="danger" disabled={busy} onClick={() => setRejecting(true)}>{t("cr.reject")}</Button>
          <Button aria-expanded={thread} onClick={() => (thread ? setThread(false) : openThread())}>{t("cr.ask")}</Button>
          {canEdit && !phone && <Button disabled={busy} onClick={startEdit}>{t("cr.editApprove")}</Button>}
          {more}
          <span className="cr-approve-slot">
            <Button icon={Check} size={phone ? 56 : 48} fullWidth={phone} loading={busy} onClick={approve}>
              {t("cr.approve")}
            </Button>
          </span>
        </div>
      )}
      {authorView && (
        <div className="cr-actions">
          <Button variant="danger" disabled={busy} onClick={() => setWithdrawing(true)}>{t("cr.withdraw")}</Button>
          {cr.comments.length > 0 && <Button onClick={openThread}>{t("cr.reply")}</Button>}
          <a className="btn btn-text" href={wa} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="icon" aria-hidden />
            {t("cr.whatsapp")}
          </a>
        </div>
      )}
      {cr.status === "approved" && canReview && (
        <div className="cr-actions">
          <Button variant="text" icon={Undo2} disabled={busy} onClick={revert}>{t("cr.revert")}</Button>
        </div>
      )}

      {thread && pending && (reviewer || cr.is_mine) && (
        <div className="cr-thread">
          {cr.comments.map((c) => {
            const who = c.author_ref?.name ?? c.author_username ?? t("hist.someone");
            return (
              <div key={c.id} className="cr-comment">
                <Avatar person={c.author_ref ?? { name: who, gender: "" }} size={32} />
                <div className="cr-comment-words">
                  <p className="cr-comment-head">
                    <b>{who}</b> <span>{relative(c.created_at, now, locale)}</span>
                  </p>
                  <p className="prewrap">{c.body}</p>
                </div>
              </div>
            );
          })}
          <form
            className="cr-comment-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (comment.trim()) send();
            }}
          >
            <Field
              label={reviewer ? t("cr.askLabel", { name: author }) : t("cr.replyLabel")}
              help={reviewer ? t("cr.askHelp", { name: author }) : undefined}
              id={`${uid}-comment`}
            >
              <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
            </Field>
            <div className="cr-comment-send">
              <Button type="submit" icon={MessageCircle} disabled={busy || !comment.trim()}>{t("cr.send")}</Button>
            </div>
          </form>
        </div>
      )}

      <Dialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        title={t("cr.rejectTitle")}
        width={440}
        footer={
          <>
            <Button onClick={() => setRejecting(false)}>{t("common.cancel")}</Button>
            <Button variant="danger" disabled={busy || !reason.trim()} onClick={reject}>{t("cr.confirmReject")}</Button>
          </>
        }
      >
        <p className="cr-reject-meta">{t("cr.rejectMeta", { title, name: author })}</p>
        <Field label={t("cr.rejectReasonLabel")} help={t("cr.rejectHelp", { name: author })} id={`${uid}-reason`}>
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required />
        </Field>
      </Dialog>
      <ConfirmDialog
        open={withdrawing}
        title={t("cr.withdrawTitle")}
        body={t("cr.withdrawBody")}
        confirmLabel={t("cr.withdraw")}
        danger
        disabled={busy}
        onConfirm={withdraw}
        onCancel={() => setWithdrawing(false)}
      />
    </article>
  );
});

export default ProposalCard;
