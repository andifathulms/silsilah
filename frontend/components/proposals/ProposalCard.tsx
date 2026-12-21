"use client";

import GenderChoice from "@/components/ui/GenderChoice";
import { useId, useState } from "react";
import { AlertTriangle, Check, Layers, MessageCircle, Pencil, RotateCcw, Send, Undo2, X } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { day } from "@/lib/format";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { editableOp, proposalTitle, refName, relativeTime } from "@/lib/proposals";
import { RELATIONSHIP_DATA_FIELDS } from "@/lib/types";
import type { ChangeOp, ChangeRequest, DatePrecision, Person } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";

interface Props {
  treeId: number;
  cr: ChangeRequest;
  people?: Person[];
  /** The viewer is the tree's admin (approve, reject, revert). */
  canReview: boolean;
  /** For the WhatsApp reminder text. */
  treeName?: string;
  onChanged: (cr: ChangeRequest) => void;
}

// Fields that can be kept as another version instead of replacing the value.
const FACT_FIELDS = new Set(["name", "birth_date", "death_date", "birth_place", "death_place", "burial_place"]);

const FIELD_ORDER = [
  "title_prefix",
  "name",
  "title_suffix",
  "nickname",
  "marga",
  "other_names",
  "gender",
  "birth_date",
  "birth_date_precision",
  "death_date",
  "death_date_precision",
  "birth_order",
  "is_living",
  "birth_place",
  "origin_place",
  "domicile",
  "death_place",
  "burial_place",
  "burial_plot",
  "burial_lat",
  "burial_lng",
  "religion",
  "ethnicity",
  "notes",
];

export default function ProposalCard({ treeId, cr, people, canReview, treeName, onChanged }: Props) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const uid = useId();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<number, Record<string, unknown>>>({});
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [showThread, setShowThread] = useState(cr.comments.length > 0);

  const pending = cr.status === "pending";
  const title = proposalTitle(cr, t, people);
  const canDiscuss = pending && (canReview || cr.is_mine);
  const statusKey = cr.status === "approved" && cr.auto_applied ? "auto" : cr.status;

  /** `precision` dates a link's start or end ("± 1985"); people's dates
   * and other values ignore it. */
  function fmt(field: string, value: unknown, precision: unknown = "exact"): string {
    if (value === null || value === undefined || value === "") return t("cr.empty");
    if (field === "is_living") return value ? t("cr.yes") : t("cr.no");
    if (field === "gender") return t(`gender.${value}`);
    if (field.endsWith("_precision")) return t(`pf.precision.${value}`);
    if (field === "end_reason") return t(`marriage.reason.${value}`);
    if (field === "is_biological") return value ? t("cr.biological") : t("cr.adopted");
    if (field === "nonbio_kind") return t(value === "raised" ? "cr.raised" : "cr.adopted");
    if (Array.isArray(value)) return value.length ? value.join(", ") : t("cr.empty");
    if (field.endsWith("_date")) return day(String(value), (precision || "exact") as DatePrecision, locale);
    return String(value);
  }

  async function run(fn: () => Promise<ChangeRequest>, done?: (next: ChangeRequest) => void) {
    setBusy(true);
    try {
      const next = await fn();
      onChanged(next);
      done?.(next);
    } catch (err) {
      if (!isPlanLimit(err)) {
        toast({ tone: "error", message: humanizeError(err, t) });
      }
      // A stale proposal changed status on the server: refresh it.
      try {
        const fresh = await api.listChangeRequests(treeId, { status: "pending,stale" });
        const me = fresh.find((x) => x.id === cr.id);
        if (me) onChanged(me);
      } catch {
        /* keep the current view */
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
      () => {
        setEditing(false);
        toast({ tone: "success", message: t("cr.approvedToast", { title }) });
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

  // Disputed details ("Bapak lahir 1929, bukan 1931") can be kept beside the
  // current value rather than chosen between.
  const canKeepAlternative =
    cr.ops.length > 0 &&
    cr.ops.every((op) => op.action === "update_person") &&
    cr.ops.some((op) => Object.keys(op.payload).some((f) => FACT_FIELDS.has(f)));

  const keepAlternative = () =>
    run(() => api.keepAsAlternative(treeId, cr.id), () => toast({ tone: "success", message: t("cr.keptToast") }));

  const withdraw = () =>
    run(() => api.withdrawChangeRequest(treeId, cr.id), () => toast({ message: t("cr.withdrawnToast") }));

  async function revert() {
    const ok = await confirm({ title: t("cr.revertTitle"), body: t("cr.revertBody"), confirmLabel: t("cr.revert"), danger: true });
    if (!ok) return;
    run(
      () => api.revertChangeRequest(treeId, cr.id),
      (next) => toast({ message: next.skipped_ops?.length ? t("cr.revertedPartly") : t("cr.reverted") })
    );
  }

  const send = () =>
    run(
      () => api.commentOnChangeRequest(treeId, cr.id, comment.trim()),
      () => setComment("")
    );

  return (
    <article className={`cr-card cr-${cr.status}`} aria-labelledby={`${uid}-title`}>
      <header className="cr-head">
        <div className="cr-eyebrow">
          <span className={`cr-status cr-status-${statusKey}`}>{t(`cr.status.${statusKey}`)}</span>
          {cr.kind === "suggestion" && <span className="muted">· {t("cr.kind.suggestion")}</span>}
        </div>
        <h3 id={`${uid}-title`} className="cr-title">{title}</h3>
        <div className="cr-meta">
          {t("cr.from", { name: cr.author_username ?? "?" })}
          {cr.author_role && ` (${t(`role.${cr.author_role}`)})`} · {relativeTime(cr.created_at, locale)} ·{" "}
          {cr.ops.length === 1 ? t("cr.change") : t("cr.changes", { n: cr.ops.length })}
        </div>
      </header>

      <div className="cr-ops">
        {cr.ops.map((op) => (
          <OpRow
            key={op.id}
            op={op}
            cr={cr}
            people={people}
            fmt={fmt}
            editing={editing && editableOp(op)}
            values={edits[op.id]}
            onEdit={(field, v) => setEdits((e) => ({ ...e, [op.id]: { ...e[op.id], [field]: v } }))}
            idPrefix={`${uid}-${op.id}`}
          />
        ))}
      </div>

      {cr.note && (
        <blockquote className="cr-note">
          <span className="cr-note-label">{t("cr.authorNote", { name: cr.author_username ?? "?" })}</span>
          {cr.note}
        </blockquote>
      )}
      {cr.review_note && <p className="cr-review-note">{t("cr.reason", { reason: cr.review_note })}</p>}
      {!pending && !cr.auto_applied && cr.reviewed_by_username && (
        <p className="cr-foot muted">{t("cr.reviewedBy", { name: cr.reviewed_by_username })}</p>
      )}
      {cr.reverted_by_username && <p className="cr-foot muted">{t("cr.revertedBy", { name: cr.reverted_by_username })}</p>}

      {(showThread || cr.comments.length > 0) && (
        <div className="cr-thread">
          {cr.comments.map((c) => (
            <div key={c.id} className="cr-comment">
              <span className="strong">{c.author_username}</span> <span className="muted text-xs">{relativeTime(c.created_at, locale)}</span>
              <p className="mb-0 prewrap">{c.body}</p>
            </div>
          ))}
          {canDiscuss && (
            <form
              className="cr-comment-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (comment.trim()) send();
              }}
            >
              <input
                id={`${uid}-comment`}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t("cr.commentPlaceholder")}
                aria-label={t("cr.commentPlaceholder")}
              />
              <button type="submit" className="sm" disabled={busy || !comment.trim()}>{t("cr.send")}</button>
            </form>
          )}
        </div>
      )}

      {rejecting && (
        <div className="cr-reject">
          <label htmlFor={`${uid}-reason`}>{t("cr.rejectReason")}</label>
          <textarea id={`${uid}-reason`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          <div className="form-actions">
            <button type="button" className="sm" onClick={() => setRejecting(false)}>{t("common.cancel")}</button>
            <button type="button" className="sm danger" disabled={busy || !reason.trim()} onClick={reject}>
              {t("cr.confirmReject")}
            </button>
          </div>
        </div>
      )}

      {pending && canReview && !rejecting && (
        <footer className="cr-actions">
          <button type="button" className="primary sm" disabled={busy} onClick={approve}>
            <Check size={15} /> {editing ? t("cr.saveApprove") : t("cr.approve")}
          </button>
          {editing ? (
            <button type="button" className="sm" onClick={() => setEditing(false)}>{t("common.cancel")}</button>
          ) : (
            cr.ops.some(editableOp) && (
              <button type="button" className="sm" disabled={busy} onClick={startEdit}>
                <Pencil size={14} /> {t("cr.editApprove")}
              </button>
            )
          )}
          {canKeepAlternative && !editing && (
            <button type="button" className="sm" disabled={busy} onClick={keepAlternative} title={t("cr.keepHint")}>
              <Layers size={14} /> {t("cr.keepAlternative")}
            </button>
          )}
          {!cr.is_mine && (
            <button
              type="button"
              className="sm"
              onClick={() => {
                setShowThread(true);
                setTimeout(() => document.getElementById(`${uid}-comment`)?.focus(), 0);
              }}
            >
              <MessageCircle size={14} /> {t("cr.ask")}
            </button>
          )}
          <button type="button" className="sm danger" disabled={busy} onClick={() => setRejecting(true)}>
            <X size={14} /> {t("cr.reject")}
          </button>
        </footer>
      )}

      {pending && cr.is_mine && !canReview && (
        <footer className="cr-actions">
          <button type="button" className="sm" disabled={busy} onClick={withdraw}>
            <Undo2 size={14} /> {t("cr.withdraw")}
          </button>
          {!showThread && (
            <button type="button" className="sm" onClick={() => setShowThread(true)}>
              <MessageCircle size={14} /> {t("cr.ask")}
            </button>
          )}
          <a
            className="btn sm"
            href={whatsappLink(t("cr.whatsappText", { tree: treeName ?? "", title, link: treeLink(treeId) }))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Send size={14} /> {t("cr.whatsapp")}
          </a>
        </footer>
      )}

      {cr.status === "approved" && canReview && (
        <footer className="cr-actions">
          <button type="button" className="sm" disabled={busy} onClick={revert}>
            <RotateCcw size={14} /> {t("cr.revert")}
          </button>
        </footer>
      )}
    </article>
  );
}

function OpRow({
  op,
  cr,
  people,
  fmt,
  editing,
  values,
  onEdit,
  idPrefix,
}: {
  op: ChangeOp;
  cr: ChangeRequest;
  people?: Person[];
  fmt: (field: string, v: unknown, precision?: unknown) => string;
  editing: boolean;
  values?: Record<string, unknown>;
  onEdit: (field: string, v: unknown) => void;
  idPrefix: string;
}) {
  const { t } = useI18n();
  const kind = t(`cr.op.${op.action}`);
  const fields = FIELD_ORDER.filter((f) => f in op.payload);

  let body: React.ReactNode = null;
  if (op.action === "create_person" || op.action === "update_person") {
    body = (
      <dl className="cr-fields">
        {fields.map((f) => (
          <div key={f} className="cr-field">
            <dt>{t(`cr.field.${f}`)}</dt>
            <dd>
              {editing ? (
                <FieldInput id={`${idPrefix}-${f}`} field={f} value={values?.[f]} onChange={(v) => onEdit(f, v)} />
              ) : (
                <>
                  {op.action === "update_person" && f in op.base && (
                    <>
                      <span className="cr-old">{fmt(f, op.base[f])}</span> →{" "}
                    </>
                  )}
                  <span className="cr-new">{fmt(f, op.payload[f])}</span>
                  {op.original_payload && op.original_payload[f] !== op.payload[f] && (
                    <span className="cr-edited">{t("cr.editedByAdmin", { value: fmt(f, op.original_payload[f]) })}</span>
                  )}
                </>
              )}
              {op.conflicts.includes(f) && (
                <span className="cr-conflict">
                  <AlertTriangle size={13} /> {t("cr.conflict")}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    );
  } else if (op.action === "update_relationship") {
    const fields = RELATIONSHIP_DATA_FIELDS.filter((f) => f in op.payload);
    // A link's date reads with its own precision: the one sent with it, else
    // the stored one ("sekitar 1985" reads "± 1985").
    const newPrecision = (f: string) => op.payload[`${f}_precision`] ?? op.base[`${f}_precision`] ?? "exact";
    const oldPrecision = (f: string) => op.base[`${f}_precision`] ?? "exact";
    body = (
      <>
        <p className="cr-rel">
          <span className="strong">{refName(cr, op.base.person_a, people)}</span>{" "}
          <span className="muted">{op.base.type === "spouse" ? t("cr.spouseOf") : t("cr.parentOf")}</span>{" "}
          <span className="strong">{refName(cr, op.base.person_b, people)}</span>
        </p>
        <dl className="cr-fields">
          {fields.map((f) => (
            <div key={f} className="cr-field">
              <dt>{t(`cr.field.${f}`)}</dt>
              <dd>
                {f in op.base && (
                  <>
                    <span className="cr-old">{fmt(f, op.base[f], oldPrecision(f))}</span> →{" "}
                  </>
                )}
                <span className="cr-new">{fmt(f, op.payload[f], newPrecision(f))}</span>
              </dd>
            </div>
          ))}
        </dl>
      </>
    );
  } else if (op.action === "create_relationship" || op.action === "delete_relationship") {
    const src = op.action === "create_relationship" ? op.payload : op.base;
    const a = refName(cr, src.person_a, people);
    const b = refName(cr, src.person_b, people);
    body = (
      <p className="cr-rel">
        <span className="strong">{a}</span>{" "}
        <span className="muted">{src.type === "spouse" ? t("cr.spouseOf") : t("cr.parentOf")}</span>{" "}
        <span className="strong">{b}</span>
        {src.type === "parent_child" && (src.nonbio_kind === "raised" || src.nonbio_kind === "adopted" || src.is_biological === false) && (
          <span className="muted"> · {t(src.nonbio_kind === "raised" ? "cr.raised" : "cr.adopted")}</span>
        )}
      </p>
    );
  } else if (op.action === "merge_person") {
    body = (
      <p className="cr-rel">
        <span className="strong">{op.target_name ?? refName(cr, op.target_person, people)}</span>{" "}
        <span className="muted">{t("cr.mergeInto")}</span>{" "}
        <span className="strong">{refName(cr, op.payload.into, people)}</span>
        {op.payload.photo === true && <span className="muted"> · {t("merge.takePhoto")}</span>}
      </p>
    );
  } else {
    body = <p className="cr-rel strong">{op.target_name ?? refName(cr, op.target_person, people)}</p>;
  }

  return (
    <div className={`cr-op cr-op-${op.action}`}>
      <span className="cr-op-kind">{kind}</span>
      <div className="cr-op-body">{body}</div>
    </div>
  );
}

function FieldInput({
  id,
  field,
  value,
  onChange,
}: {
  id: string;
  field: string;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const { t } = useI18n();
  if (field === "is_living")
    return (
      <label className="check" htmlFor={id}>
        <input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {t("cr.field.is_living")}
      </label>
    );
  if (field === "gender")
    return (
      <GenderChoice
        hideLabel
        label={t("cr.field.gender")}
        value={value === "male" || value === "female" ? value : ""}
        onChange={onChange}
      />
    );
  if (field.endsWith("_precision"))
    return (
      <select id={id} value={String(value ?? "exact")} onChange={(e) => onChange(e.target.value)}>
        {["exact", "year", "about", "before", "after"].map((p) => (
          <option key={p} value={p}>{t(`pf.precision.${p}`)}</option>
        ))}
      </select>
    );
  if (field === "other_names")
    return (
      <input
        id={id}
        value={Array.isArray(value) ? value.join(", ") : String(value ?? "")}
        onChange={(e) => onChange(e.target.value.split(",").map((x) => x.trim()).filter(Boolean))}
      />
    );
  if (field === "burial_lat" || field === "burial_lng")
    return (
      <input
        id={id}
        inputMode="decimal"
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      />
    );
  if (field === "birth_order")
    return (
      <input
        id={id}
        type="number"
        min={1}
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      />
    );
  if (field.endsWith("_date"))
    return (
      <input id={id} type="date" value={String(value ?? "")} onChange={(e) => onChange(e.target.value || null)} />
    );
  if (field === "notes")
    return <textarea id={id} rows={2} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
  return <input id={id} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
}

function treeLink(treeId: number) {
  return typeof window === "undefined" ? `/trees/${treeId}` : `${window.location.origin}/trees/${treeId}`;
}

/** A wa.me share link: opens WhatsApp with the message ready to send to anyone. */
function whatsappLink(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
