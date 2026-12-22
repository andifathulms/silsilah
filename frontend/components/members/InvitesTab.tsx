"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { Link2 } from "lucide-react";
import { api } from "@/lib/api";
import { fieldErrors, humanizeError } from "@/lib/errors";
import { dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import type { Invitation, ShareLink, Tree } from "@/lib/types";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select } from "@/components/ui/Field";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton from "@/components/ui/states/Skeleton";
import { copyText } from "./InviteDialog";
import InviteCodes from "./InviteCodes";

/** The "Undangan" tab (Anggota frame 2): the codes, then the tree's share links and "Undang lewat email". */
export default function InvitesTab({
  treeId,
  tree,
  codes,
  codesError,
  onReloadCodes,
  onCodes,
  onShow,
  onCreate,
  onMembersChanged,
}: {
  treeId: number;
  tree: Tree;
  codes: Invitation[] | null;
  codesError: unknown;
  onReloadCodes: () => void;
  onCodes: (next: Invitation[]) => void;
  onShow: (inv: Invitation) => void;
  onCreate: () => void;
  /** Someone with an account was added by email. */
  onMembersChanged: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="invites-tab">
      {codesError ? (
        <ErrorState level="section" error={codesError} title={t("codes.oldFailed")} onRetry={onReloadCodes} />
      ) : codes ? (
        <InviteCodes
          treeId={treeId}
          treeName={tree.name}
          codes={codes}
          onShow={onShow}
          onCreate={onCreate}
          onRevoked={(inv) => onCodes(codes.map((c) => (c.id === inv.id ? inv : c)))}
        />
      ) : (
        <div className="card code-card"><Skeleton height={48} /></div>
      )}
      <div className="invites-pair">
        <ShareLinksCard treeId={treeId} />
        <EmailCard treeId={treeId} tree={tree} onCode={onReloadCodes} onMember={onMembersChanged} />
      </div>
    </div>
  );
}

const shareUrl = (token: string) => `${SITE_URL}/share/${token}`;

function ShareLinksCard({ treeId }: { treeId: number }) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const uid = useId();
  const [links, setLinks] = useState<ShareLink[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [revoking, setRevoking] = useState<ShareLink | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    api.listShareLinks(treeId).then(setLinks, setError);
  }, [treeId]);
  useEffect(load, [load]);

  async function allow(link: ShareLink, on: boolean) {
    setLinks((list) => list?.map((l) => (l.id === link.id ? { ...l, allow_join_requests: on } : l)) ?? null);
    try {
      await api.updateShareLink(treeId, link.id, { allow_join_requests: on });
    } catch (err) {
      setLinks((list) => list?.map((l) => (l.id === link.id ? { ...l, allow_join_requests: !on } : l)) ?? null);
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  async function revoke() {
    if (!revoking) return;
    setBusy(true);
    try {
      await api.deleteShareLink(treeId, revoking.id);
      setLinks((list) => list?.filter((l) => l.id !== revoking.id) ?? null);
      setRevoking(null);
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card invites-card" aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`}>{t("links.title")}</h2>
      {error ? (
        <ErrorState level="section" error={error} onRetry={load} />
      ) : !links ? (
        <Skeleton height={48} />
      ) : links.length === 0 ? (
        <>
          <p className="invites-note">{t("links.none")}</p>
          <div>
            <Button href={`/trees/${treeId}?panel=bagikan`}>{t("links.make")}</Button>
          </div>
        </>
      ) : (
        <ul className="share-link-list">
          {links.map((link) => (
            <li key={link.id} className="share-link-item">
              <p className="invites-note">
                {[
                  link.scope === "whole_tree" || link.root_person == null
                    ? t("share.wholeTree")
                    : t("links.branchOf", { name: link.root_person_name ?? "" }),
                  link.created_by_ref ? t("links.madeBy", { name: link.created_by_ref.name }) : null,
                  dayLong(link.created_at.slice(0, 10), locale),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <Checkbox checked={link.allow_join_requests} onChange={(on) => allow(link, on)} label={t("links.allowJoin")} />
              <div className="share-link-actions">
                <Button
                  icon={Link2}
                  onClick={async () => {
                    if (await copyText(shareUrl(link.token))) toast({ tone: "success", message: t("spub.copied") });
                    else toast({ message: shareUrl(link.token), duration: 0 });
                  }}
                >
                  {t("members.copyLink")}
                </Button>
                {link.can_revoke && (
                  <Button variant="danger" onClick={() => setRevoking(link)}>{t("links.revoke")}</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!revoking}
        title={t("share.revokeTitle")}
        body={t("share.revokeBody")}
        confirmLabel={t("links.revoke")}
        danger
        disabled={busy}
        onConfirm={revoke}
        onCancel={() => setRevoking(null)}
      />
    </section>
  );
}

function EmailCard({ treeId, tree, onCode, onMember }: { treeId: number; tree: Tree; onCode: () => void; onMember: () => void }) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const uid = useId();
  const editorsLocked = tree.entitlements?.max_editors === 0;
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("viewer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.invite(treeId, email.trim(), role);
      if (res.result === "code_sent") {
        toast({
          tone: res.emailed ? "success" : "default",
          message: res.emailed
            ? t("members.codeEmailed", { email: email.trim(), code: res.display_code })
            : t("members.codeNotEmailed", { code: res.display_code }),
        });
        onCode();
      } else {
        toast({ tone: "success", message: t("members.addedByEmail", { name: res.user_ref?.name ?? res.username }) });
        onMember();
      }
      setEmail("");
    } catch (err) {
      const fields = fieldErrors(err, t);
      setError(fields.email ?? humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card invites-card" aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`}>{t("members.emailTitle")}</h2>
      <form className="invite-email" onSubmit={invite} noValidate>
        <div className="invite-email-row">
          <Field label={t("members.emailLabel")} id={`${uid}-email`} error={error ?? undefined}>
            <Input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label={t("codes.role")} id={`${uid}-role`}>
            <Select value={role} onChange={(e) => setRole(e.target.value as "editor" | "viewer")}>
              <option value="viewer">{t("role.viewer")}</option>
              <option value="editor" disabled={editorsLocked}>{editorsLocked ? t("members.editorLocked") : t("role.editor")}</option>
            </Select>
          </Field>
          <Button type="submit" loading={busy} disabled={!email.trim()}>{t("members.invite")}</Button>
        </div>
        <p className="help">{t("members.emailHint")}</p>
      </form>
    </section>
  );
}
