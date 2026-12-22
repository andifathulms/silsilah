"use client";

import { useState } from "react";
import { Ellipsis, MessageCircle, QrCode, X } from "lucide-react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Invitation } from "@/lib/types";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useFeedback } from "@/components/ui/Feedback";
import Menu, { MenuItem } from "@/components/ui/Menu";
import Tag from "@/components/ui/Tag";
import EmptyState from "@/components/ui/states/EmptyState";
import { copyText, inviteMessage, whatsappHref } from "./InviteDialog";

/** The invite codes of the Undangan tab (Anggota frame 2): one card per active code with its WhatsApp message, the
 *  big view and "Batalkan kode"; the old ones behind "Tampilkan {n} kode lama". */
export default function InviteCodes({
  treeId,
  treeName,
  codes,
  onShow,
  onCreate,
  onRevoked,
}: {
  treeId: number;
  treeName: string;
  codes: Invitation[];
  onShow: (inv: Invitation) => void;
  onCreate: () => void;
  onRevoked: (inv: Invitation) => void;
}) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [showOld, setShowOld] = useState(false);
  const [revoking, setRevoking] = useState<Invitation | null>(null);
  const [busy, setBusy] = useState(false);
  const active = codes.filter((c) => !c.problem);
  const old = codes.filter((c) => c.problem);

  async function revoke() {
    if (!revoking) return;
    setBusy(true);
    try {
      onRevoked(await api.revokeInvitation(treeId, revoking.id));
      setRevoking(null);
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  const meta = (inv: Invitation) =>
    [
      t(inv.role === "editor" ? "role.editor" : "role.viewer"),
      inv.max_uses != null ? t("codes.usedOf", { used: inv.uses, max: inv.max_uses }) : t("codes.usedOfAny", { used: inv.uses }),
      inv.expires_at ? t("codes.validUntil", { date: dayLong(inv.expires_at.slice(0, 10), locale) }) : t("codes.noExpiry"),
      inv.needs_approval ? t("codes.approvalShort") : null,
    ].filter((x): x is string => !!x);

  const name = (inv: Invitation) => inv.label || (inv.person_name ? t("codes.for", { name: inv.person_name }) : null);

  return (
    <div className="codes">
      {active.length === 0 ? (
        <EmptyState
          align="start"
          title={t("codes.none")}
          body={t("codes.noneBody")}
          action={<Button onClick={onCreate}>{t("codes.createInvite")}</Button>}
        />
      ) : (
        <ul className="code-cards">
          {active.map((inv) => {
            const text = inviteMessage(inv, treeName, t);
            return (
              <li key={inv.id} className="card code-card">
                <div className="code-card-words">
                  <p className="code-card-head">
                    <span className="code">{inv.display_code}</span>
                    {name(inv) && <span className="code-card-label">{name(inv)}</span>}
                  </p>
                  <p className="code-card-meta">
                    {meta(inv).map((part, i) => (
                      <span key={i}>{i > 0 && " · "}<span className="nowrap">{part}</span></span>
                    ))}
                  </p>
                </div>
                <div className="code-card-actions">
                  <a className="btn" href={whatsappHref(text)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="icon" aria-hidden />
                    {t("codes.sendWa")}
                  </a>
                  <Button
                    variant="text"
                    onClick={async () => {
                      if (await copyText(text)) toast({ tone: "success", message: t("codes.copied") });
                      else onShow(inv);
                    }}
                  >
                    {t("codes.copyMessage")}
                  </Button>
                  <Button icon={QrCode} onClick={() => onShow(inv)}>{t("codes.showBig")}</Button>
                  <Menu
                    label={t("codes.optionsFor", { code: inv.display_code })}
                    triggerClassName="icon-btn is-48"
                    trigger={<Ellipsis className="icon" aria-hidden />}
                  >
                    <MenuItem icon={<X className="icon" aria-hidden />} danger onSelect={() => setRevoking(inv)}>
                      {t("codes.revoke")}
                    </MenuItem>
                  </Menu>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {old.length > 0 && (
        <div className="codes-old">
          <Button variant="text" aria-expanded={showOld} onClick={() => setShowOld((v) => !v)}>
            {showOld ? t("codes.hideOld") : t("codes.showOld", { n: old.length })}
          </Button>
          {showOld && (
            <ul className="code-cards">
              {old.map((inv) => (
                <li key={inv.id} className="card code-card is-old">
                  <div className="code-card-words">
                    <p className="code-card-head">
                      <span className="code">{inv.display_code}</span>
                      {name(inv) && <span className="code-card-label">{name(inv)}</span>}
                      <Tag>{t(`codes.problem.${inv.problem}`)}</Tag>
                    </p>
                    <p className="code-card-meta">
                      {meta(inv).map((part, i) => (
                        <span key={i}>{i > 0 && " · "}<span className="nowrap">{part}</span></span>
                      ))}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!revoking}
        title={t("codes.revokeTitle", { code: revoking?.display_code ?? "" })}
        body={t("codes.revokeBody")}
        confirmLabel={t("codes.revoke")}
        danger
        disabled={busy}
        onConfirm={revoke}
        onCancel={() => setRevoking(null)}
      />
    </div>
  );
}
