"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Clock, Info, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import { relative } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { proposalTitle } from "@/lib/proposals";
import type { ChangeRequest, JoinRequest } from "@/lib/types";
import Button from "@/components/ui/Button";
import Popover from "@/components/ui/Popover";
import type { WorkspaceState } from "./Workspace";

const JOIN_ROWS = 3;

export interface InboxPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  ws: WorkspaceState;
}

/** The Kotak masuk behind "Usulan" (DECISIONS §9.2): every attention item, then "Lihat semua usulan". A sheet below 760. */
export default function InboxPopover({ open, onClose, anchorRef, ws }: InboxPopoverProps) {
  const { t, locale } = useI18n();
  const { tree, treeId, people, pending, decisions } = ws;
  const [joins, setJoins] = useState<JoinRequest[]>([]);
  const owner = tree?.my_role === "owner";
  useEffect(() => {
    if (!open || !owner) return;
    api.listJoinRequests(treeId).then(setJoins).catch(() => setJoins([]));
  }, [open, owner, treeId]);

  const now = new Date();
  const when = (iso: string | null) => (iso ? relative(iso, now, locale) : "");
  const title = (cr: ChangeRequest) => proposalTitle(cr, t, people);
  const author = (cr: ChangeRequest) => cr.author_name ?? cr.author_username ?? "";
  /** "Tanggal lahir · diusulkan oleh Budi · 2 jam lalu" when one field changes, else "Diusulkan oleh Budi · 2 jam lalu". */
  const byLine = (cr: ChangeRequest) => {
    const only = cr.ops.length === 1 && cr.ops[0].action === "update_person" ? cr.ops[0] : null;
    const fields = only ? Object.keys(only.payload).filter((f) => !f.endsWith("_precision")) : [];
    return fields.length === 1
      ? t("inbox.byField", { field: t(`cr.field.${fields[0]}`), name: author(cr), when: when(cr.created_at) })
      : t("inbox.by", { name: author(cr), when: when(cr.created_at) });
  };
  /** A row's button closes the popover first, then acts. */
  const act = (fn: () => void) => () => {
    onClose();
    fn();
  };

  const review = ws.canReview ? pending : [];
  const mine = ws.canReview ? [] : pending.filter((cr) => cr.is_mine);
  const takeover = tree?.takeover_state ?? null;
  const joinName = (j: JoinRequest) => j.person_name ?? j.new_person?.name ?? j.username;
  const rows = (takeover ? 1 : 0) + review.length + (owner ? joins.length : 0) + decisions.length + mine.length;

  return (
    <Popover open={open} onClose={onClose} anchorRef={anchorRef} title={t("inbox.title")} width={400}>
      {ws.canReview && !ws.isOwner && <p className="pv-line">{t("backup.reviewing", { n: tree?.owner_inactive_days ?? 0 })}</p>}
      <ul className="inbox" data-testid="inbox">
        {takeover && (
          <li>
            <Info size={20} aria-hidden />
            <span className="what">
              {t(takeover === "request" ? "backup.canRequest" : takeover === "waiting" ? "backup.waiting" : "backup.canConfirm", {
                n: tree?.owner_inactive_days ?? 0,
              })}
            </span>
            {takeover !== "waiting" && (
              <Button size={40} onClick={act(ws.takeover)}>{t(takeover === "request" ? "backup.request" : "backup.confirm")}</Button>
            )}
          </li>
        )}
        {review.map((cr) => (
          <li key={cr.id}>
            <Clock size={20} aria-hidden className="is-pending" />
            <span className="what">
              {title(cr)}
              <small>{byLine(cr)}</small>
            </span>
            <Button size={40} onClick={act(() => ws.review(cr))}>{t("common.review")}</Button>
          </li>
        ))}
        {owner &&
          joins.slice(0, JOIN_ROWS).map((j) => (
            <li key={`j${j.id}`}>
              <UserPlus size={20} aria-hidden />
              <span className="what">
                {t("inbox.joinAs", { name: joinName(j), role: t(`role.${j.role}`) })}
                <small>{t("inbox.joinVia", { code: j.code ?? "", when: when(j.created_at) })}</small>
              </span>
              <Button size={40} href={`/trees/${treeId}/anggota`} onClick={onClose}>{t("common.review")}</Button>
            </li>
          ))}
        {owner && joins.length > JOIN_ROWS && (
          <li>
            <UserPlus size={20} aria-hidden />
            <span className="what">{t("inbox.joinMore", { n: joins.length - JOIN_ROWS })}</span>
          </li>
        )}
        {decisions.map((cr) => (
          <li key={`d${cr.id}`}>
            {cr.status === "approved" ? (
              <Check size={20} aria-hidden className="is-success" />
            ) : (
              <Info size={20} aria-hidden className="is-info" />
            )}
            <span className="what">
              {cr.status === "approved"
                ? t("inbox.approved", { title: title(cr) })
                : cr.review_note
                  ? t("inbox.rejected", { title: title(cr), reason: cr.review_note })
                  : t("inbox.rejectedPlain", { title: title(cr) })}
              <small>{when(cr.reviewed_at)}</small>
            </span>
          </li>
        ))}
        {mine.map((cr) => (
          <li key={`m${cr.id}`}>
            <Clock size={20} aria-hidden />
            <span className="what">
              {title(cr)}
              <small>{t("inbox.mine", { when: when(cr.created_at) })}</small>
            </span>
            <Button size={40} onClick={act(() => ws.review(cr))}>{t("proposals.view")}</Button>
          </li>
        ))}
        {rows === 0 && (
          <li>
            <span className="what">
              {t("inbox.empty")}
              <small>{t("inbox.emptyBody")}</small>
            </span>
          </li>
        )}
      </ul>
      <Link className="inbox-all" href={`/trees/${treeId}/usulan`} onClick={onClose}>
        {t("inbox.all")}
      </Link>
    </Popover>
  );
}
