"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { CircleAlert, Clock } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { relative } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { JoinRequest, Tree } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Select, Textarea } from "@/components/ui/Field";
import EmptyState from "@/components/ui/states/EmptyState";
import ErrorState from "@/components/ui/states/ErrorState";

type Role = "editor" | "viewer";

/** "Menunggu bergabung (n)" (Anggota frame 1, Usulan frame 13): who asks, as whom, through what; the role, "Tolak" and
 *  "Setujui". The owner sees nothing when nobody waits; the backup admin (`showEmpty`) reads that nobody does. */
export default function JoinRequests({
  treeId,
  tree,
  now,
  showEmpty = false,
  onChanged,
}: {
  treeId: number;
  tree: Tree;
  /** The clock for "14 menit lalu", set after mount; null before. */
  now: Date | null;
  showEmpty?: boolean;
  onChanged?: () => void;
}) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const uid = useId();
  const [items, setItems] = useState<JoinRequest[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [roles, setRoles] = useState<Record<number, Role>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [declining, setDeclining] = useState<JoinRequest | null>(null);
  const [note, setNote] = useState("");
  const editorsLocked = tree.entitlements?.max_editors === 0;

  const load = useCallback(() => {
    setError(null);
    api.listJoinRequests(treeId).then(setItems, setError);
  }, [treeId]);
  useEffect(load, [load]);

  async function approve(req: JoinRequest) {
    setBusy(req.id);
    try {
      const res = await api.approveJoinRequest(treeId, req.id, roles[req.id] ?? req.role);
      toast({
        tone: "success",
        message: res.downgraded ? t("joinreq.approvedViewer", { name: req.user_name }) : t("joinreq.approved", { name: req.user_name }),
      });
      setItems((list) => list?.filter((x) => x.id !== req.id) ?? null);
      onChanged?.();
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(null);
    }
  }

  async function decline() {
    const req = declining;
    if (!req) return;
    setBusy(req.id);
    try {
      await api.declineJoinRequest(treeId, req.id, note.trim());
      toast({ message: t("joinreq.declined", { name: req.user_name }) });
      setItems((list) => list?.filter((x) => x.id !== req.id) ?? null);
      setDeclining(null);
      setNote("");
      onChanged?.();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(null);
    }
  }

  if (error) return <ErrorState level="section" error={error} onRetry={load} />;
  if (!items) return null;
  if (!items.length) return showEmpty ? <EmptyState align="start" title={t("members.noneWaiting")} body="" /> : null;

  return (
    <section className="joinreqs" aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`} className="joinreqs-title">
        <Clock size={20} aria-hidden />
        {t("joinreq.titleN", { n: items.length })}
      </h2>
      <ul className="joinreqs-list">
        {items.map((req) => {
          const name = req.user_ref?.name ?? req.user_name;
          const claim = req.person_name
            ? req.person_hint
              ? t("joinreq.saysHint", { name: req.person_name, hint: req.person_hint })
              : t("joinreq.says", { name: req.person_name })
            : req.new_person_label
              ? req.new_person_label.parents.length
                ? t("joinreq.asksAdd", { name: req.new_person_label.name, parents: req.new_person_label.parents.join(" & ") })
                : t("joinreq.asksAddPlain", { name: req.new_person_label.name })
              : null;
          const via =
            req.via_share_link_by != null
              ? req.via_share_link_by
                ? t("joinreq.viaLinkShort", { name: req.via_share_link_by })
                : t("joinreq.viaLinkShortPlain")
              : req.code
                ? t("joinreq.withCode", { code: req.code })
                : null;
          const meta = [
            via,
            req.current_role ? t("joinreq.upgrade", { from: t(`role.${req.current_role}`) }) : null,
            now ? relative(req.created_at, now, locale) : null,
          ].filter(Boolean);
          return (
            <li key={req.id} className="joinreq-row">
              <Avatar person={req.user_ref ?? { name, gender: "" }} size={40} />
              <div className="joinreq-words">
                <p>
                  <b>{name}</b>
                  {claim && <> · {claim}</>}
                </p>
                {meta.length > 0 && (
                  <p className="joinreq-meta">
                    {meta.map((m, i) => (
                      <span key={i}>{i > 0 && " · "}{m}</span>
                    ))}
                  </p>
                )}
                {req.message && <p className="joinreq-message">{t("joinreq.quote", { text: req.message })}</p>}
                {req.person_claimed_by_other && (
                  <p className="joinreq-warn">
                    <CircleAlert size={16} aria-hidden />
                    {t("joinreq.claimedWarn")}
                  </p>
                )}
              </div>
              <div className="joinreq-actions">
                <div className="joinreq-role">
                  <Field label={t("joinreq.role")} id={`${uid}-role-${req.id}`}>
                    <Select
                      value={roles[req.id] ?? req.role}
                      onChange={(e) => setRoles((r) => ({ ...r, [req.id]: e.target.value as Role }))}
                    >
                      <option value="viewer">{t("role.viewer")}</option>
                      <option value="editor" disabled={editorsLocked}>
                        {editorsLocked ? t("members.editorLocked") : t("role.editor")}
                      </option>
                    </Select>
                  </Field>
                </div>
                <div className="joinreq-buttons">
                  <Button variant="danger" disabled={busy === req.id} onClick={() => setDeclining(req)}>
                    {t("joinreq.decline")}
                  </Button>
                  <Button loading={busy === req.id && !declining} onClick={() => approve(req)}>
                    {t("joinreq.approve")}
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={!!declining}
        title={t("joinreq.declineTitle", { name: declining ? declining.user_ref?.name ?? declining.user_name : "" })}
        body={
          <Field label={t("joinreq.declineNote")} id={`${uid}-note`}>
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        }
        confirmLabel={t("joinreq.decline")}
        danger
        disabled={busy != null}
        onConfirm={decline}
        onCancel={() => {
          setDeclining(null);
          setNote("");
        }}
      />
    </section>
  );
}
