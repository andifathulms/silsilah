"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { relativeTime } from "@/lib/proposals";
import type { JoinRequest, Tree } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";

/** People waiting to join (or for a higher role): approve, change the role, or decline. */
export default function JoinRequests({ treeId, tree, onChanged }: { treeId: number; tree: Tree; onChanged?: () => void }) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [items, setItems] = useState<JoinRequest[]>([]);
  const [roles, setRoles] = useState<Record<number, "editor" | "viewer">>({});
  const [busy, setBusy] = useState<number | null>(null);
  const editorsLocked = tree.entitlements?.max_editors === 0;

  const load = () => api.listJoinRequests(treeId).then(setItems).catch(() => setItems([]));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId]);

  async function decide(req: JoinRequest, approve: boolean) {
    setBusy(req.id);
    try {
      if (approve) {
        const res = await api.approveJoinRequest(treeId, req.id, roles[req.id] ?? req.role);
        toast({
          tone: "success",
          message: res.downgraded ? t("joinreq.approvedViewer", { name: req.user_name }) : t("joinreq.approved", { name: req.user_name }),
        });
      } else {
        await api.declineJoinRequest(treeId, req.id);
        toast({ message: t("joinreq.declined", { name: req.user_name }) });
      }
      await load();
      onChanged?.();
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(null);
    }
  }

  if (!items.length) return null;
  return (
    <section className="joinreqs">
      <h3 className="codes-title">
        {t("joinreq.title")} <span className="ws-proposals-count num">{items.length}</span>
      </h3>
      {items.map((req) => (
        <div key={req.id} className="joinreq">
          <div className="avatar brand-av">{req.user_name.charAt(0).toUpperCase()}</div>
          <div className="joinreq-body">
            <div className="strong truncate">{req.user_name}</div>
            {req.person_name ? <div className="joinreq-claim">{t("joinreq.says", { name: req.person_name })}</div> : null}
            {req.new_person_label ? (
              <div className="joinreq-claim">
                {req.new_person_label.parents.length
                  ? t("joinreq.addMeUnder", { name: req.new_person_label.name, parents: req.new_person_label.parents.join(" & ") })
                  : t("joinreq.addMe", { name: req.new_person_label.name })}
              </div>
            ) : null}
            {req.message ? <div className="joinreq-claim">{t("joinreq.message", { text: req.message })}</div> : null}
            <div className="muted text-xs">
              {[
                req.via_share_link_by != null
                  ? req.via_share_link_by
                    ? t("joinreq.viaLink", { name: req.via_share_link_by })
                    : t("joinreq.viaLinkPlain")
                  : req.code && t("joinreq.withCode", { code: req.code }),
                req.current_role && t("joinreq.upgrade", { from: t(`role.${req.current_role}`) }),
                relativeTime(req.created_at, locale),
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
            {req.person_claimed_by_other && (
              <div className="cr-conflict"><AlertTriangle size={13} /> {t("joinreq.claimedWarn")}</div>
            )}
          </div>
          <div className="joinreq-actions">
            <select
              className="auto-w member-role"
              aria-label={t("joinreq.role")}
              value={roles[req.id] ?? req.role}
              onChange={(e) => setRoles((r) => ({ ...r, [req.id]: e.target.value as "editor" | "viewer" }))}
            >
              <option value="viewer">{t("role.viewer")}</option>
              <option value="editor" disabled={editorsLocked}>
                {t("role.editor")}{editorsLocked ? ` · ${t("upgrade.paid")}` : ""}
              </option>
            </select>
            <button type="button" className="primary sm" disabled={busy === req.id} onClick={() => decide(req, true)}>
              <Check size={14} /> {t("joinreq.approve")}
            </button>
            <button
              type="button"
              className="icon-btn sm danger"
              disabled={busy === req.id}
              onClick={() => decide(req, false)}
              aria-label={t("joinreq.decline")}
              title={t("joinreq.decline")}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
