"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Invitation, Membership, Tree } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { Check, Copy, Link2, Send } from "lucide-react";
import LockedFeature from "@/components/billing/LockedFeature";

function inviteUrl(token: string): string {
  if (typeof window === "undefined") return `/join/${token}`;
  return `${window.location.origin}/join/${token}`;
}

export default function MembersPanel({
  treeId,
  tree,
  onTreeChanged,
}: {
  treeId: number;
  tree?: Tree;
  onTreeChanged?: () => void;
}) {
  const { t } = useI18n();
  const [approval, setApproval] = useState(tree?.approval_mode !== "off");
  const [backup, setBackup] = useState<number | "">(tree?.backup_owner ?? "");
  const [kinStyle, setKinStyle] = useState(tree?.kinship_style ?? "umum");
  // Gratis has no editors: offer the role as a paid option instead of an error.
  const editorsLocked = tree?.entitlements?.max_editors === 0;
  const [members, setMembers] = useState<Membership[]>([]);
  const [invites, setInvites] = useState<Invitation[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("viewer");
  const [linkRole, setLinkRole] = useState<"editor" | "viewer">("viewer");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);

  async function load() {
    try {
      const [m, i] = await Promise.all([
        api.listMembers(treeId),
        api.listInvitations(treeId).catch(() => []),
      ]);
      setMembers(m);
      setInvites(i.filter((x) => !x.accepted_by));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load members");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.invite(treeId, email, role);
      setEmail("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setBusy(false);
    }
  }

  async function makeLink() {
    setError(null);
    try {
      await api.createInvitation(treeId, linkRole);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create link");
    }
  }

  async function copyLink(inv: Invitation) {
    const url = inviteUrl(inv.token);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(inv.id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  async function toggleApproval(on: boolean) {
    setApproval(on);
    setError(null);
    try {
      await api.updateTree(treeId, { approval_mode: on ? "contributors" : "off" });
      onTreeChanged?.();
    } catch (err) {
      setApproval(!on);
      setError(err instanceof Error ? err.message : t("feedback.failed"));
    }
  }

  async function changeBackup(value: number | "") {
    const prev = backup;
    setBackup(value);
    setError(null);
    try {
      await api.updateTree(treeId, { backup_owner: value === "" ? null : value });
      onTreeChanged?.();
    } catch (err) {
      setBackup(prev);
      setError(err instanceof Error ? err.message : t("feedback.failed"));
    }
  }

  async function changeKinStyle(value: NonNullable<Tree["kinship_style"]>) {
    const prev = kinStyle;
    setKinStyle(value);
    try {
      await api.updateTree(treeId, { kinship_style: value });
      onTreeChanged?.();
    } catch (err) {
      setKinStyle(prev);
      setError(err instanceof Error ? err.message : t("feedback.failed"));
    }
  }

  async function toggleTrusted(m: Membership) {
    setError(null);
    try {
      const updated = await api.updateMember(treeId, m.id, { is_trusted: !m.is_trusted });
      setMembers((list) => list.map((x) => (x.id === m.id ? { ...x, ...updated } : x)));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("feedback.failed"));
    }
  }

  async function revokeLink(id: number) {
    await api.deleteInvitation(treeId, id);
    await load();
  }

  return (
    <div>
      {tree && (
        <section className="approval-setting">
          <label className="check" htmlFor="approval-mode">
            <input
              id="approval-mode"
              type="checkbox"
              checked={approval}
              onChange={(e) => toggleApproval(e.target.checked)}
            />
            <span className="strong">{t("approval.on")}</span>
          </label>
          <p className="hint mb-0">{approval ? t("approval.onHint") : t("approval.offHint")}</p>
          {approval && <p className="hint mb-0">{t("approval.trustedHint")}</p>}
        </section>
      )}

      {tree && (
        <section className="approval-setting">
          <label htmlFor="backup-owner" className="strong">{t("backup.title")}</label>
          <select
            id="backup-owner"
            value={backup}
            onChange={(e) => changeBackup(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">{t("backup.none")}</option>
            {members
              .filter((m) => m.role === "editor")
              .map((m) => (
                <option key={m.user} value={m.user}>{m.username}</option>
              ))}
          </select>
          <p className="hint mb-0">{t("backup.hint")}</p>
        </section>
      )}

      {tree && (
        <section className="approval-setting">
          <label htmlFor="kinship-style" className="strong">{t("kin.settingTitle")}</label>
          <select
            id="kinship-style"
            value={kinStyle}
            onChange={(e) => changeKinStyle(e.target.value as NonNullable<Tree["kinship_style"]>)}
          >
            {(["umum", "jawa", "sunda", "batak", "minang", "bugis"] as const).map((k) => (
              <option key={k} value={k}>{t(`kin.style.${k}`)}</option>
            ))}
          </select>
          <p className="hint mb-0">{t("kin.settingHint")}</p>
        </section>
      )}

      {editorsLocked && <LockedFeature what={t("members.editorsLocked")} limit="editors" />}

      <div className="member-list">
        {members.map((m) => (
          <div key={m.id} className="member-row">
            <div className="avatar brand-av">
              {(m.username || "?").charAt(0).toUpperCase()}
            </div>
            <div className="grow">
              <div className="truncate strong">{m.username}</div>
              <div className="muted text-xs truncate">{m.email}</div>
            </div>
            {tree && approval && m.role === "editor" && (
              <label className="check text-sm trusted-check" htmlFor={`trusted-${m.id}`}>
                <input
                  id={`trusted-${m.id}`}
                  type="checkbox"
                  checked={!!m.is_trusted}
                  onChange={() => toggleTrusted(m)}
                />
                {t("approval.trusted")}
              </label>
            )}
            <span className={`badge ${m.role === "owner" ? "owner" : "forest"}`}>{t(`role.${m.role}`)}</span>
          </div>
        ))}
      </div>

      <div className="divider" />

      {/* Invite by shareable link — no account needed up front */}
      <label>{t("members.inviteLink")}</label>
      <div className={`row ${invites.length ? "field" : ""}`}>
        <select
          className="auto-w"
          value={linkRole}
          onChange={(e) => setLinkRole(e.target.value as "editor" | "viewer")}
          aria-label={t("members.inviteLink")}
        >
          <option value="viewer">{t("members.viewer")}</option>
          <option value="editor" disabled={editorsLocked}>
            {t("members.editor")}{editorsLocked ? ` · ${t("upgrade.paid")}` : ""}
          </option>
        </select>
        <button className="primary" type="button" onClick={makeLink}>
          <Link2 size={16} /> {t("members.generateLink")}
        </button>
      </div>

      {invites.map((inv) => (
        <div key={inv.id} className="share-link-row">
          <div className="row spread wrap gap-sm">
            <span className={`badge ${inv.role === "editor" ? "forest" : ""}`}>
              {t("members.roleInvite", { role: inv.role === "editor" ? t("members.editor") : t("members.viewer") })}
            </span>
            <span className="row gap-xs">
              <button className="sm" onClick={() => copyLink(inv)}>
                {copied === inv.id ? <Check size={14} /> : <Copy size={14} />}
                {copied === inv.id ? t("members.copied") : t("members.copyLink")}
              </button>
              <button className="danger sm" onClick={() => revokeLink(inv.id)}>{t("members.revoke")}</button>
            </span>
          </div>
          <code className="share-link-url">{inviteUrl(inv.token)}</code>
        </div>
      ))}

      <div className="divider" />

      <form onSubmit={invite}>
        <label>{t("members.inviteEmail")}</label>
        <div className="row">
          <input
            type="email"
            placeholder="relative@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <select
            className="auto-w"
            value={role}
            onChange={(e) => setRole(e.target.value as "editor" | "viewer")}
            aria-label={t("members.inviteEmail")}
          >
            <option value="viewer">{t("members.viewer")}</option>
            <option value="editor" disabled={editorsLocked}>
            {t("members.editor")}{editorsLocked ? ` · ${t("upgrade.paid")}` : ""}
          </option>
          </select>
          <button className="primary" type="submit" disabled={busy}>
            <Send size={15} /> {t("members.invite")}
          </button>
        </div>
        {error && <div className="error">{error}</div>}
      </form>
    </div>
  );
}
