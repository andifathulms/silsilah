"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Membership, Person, Tree } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { formatDate } from "@/lib/people";
import { Send, UserMinus } from "lucide-react";
import LockedFeature from "@/components/billing/LockedFeature";
import { useFeedback } from "@/components/ui/Feedback";
import InviteCodes from "./InviteCodes";
import JoinRequests from "./JoinRequests";

export default function MembersPanel({
  treeId,
  tree,
  people = [],
  onTreeChanged,
}: {
  treeId: number;
  tree?: Tree;
  people?: Person[];
  onTreeChanged?: () => void;
}) {
  const { confirm, toast } = useFeedback();
  // Bumped to refresh the codes list after an email invite creates a code.
  const [codesKey, setCodesKey] = useState(0);
  const { locale } = useI18n();
  const { t } = useI18n();
  const [approval, setApproval] = useState(tree?.approval_mode !== "off");
  const [backup, setBackup] = useState<number | "">(tree?.backup_owner ?? "");
  const [kinStyle, setKinStyle] = useState(tree?.kinship_style ?? "umum");
  // Gratis has no editors: offer the role as a paid option instead of an error.
  const editorsLocked = tree?.entitlements?.max_editors === 0;
  const [members, setMembers] = useState<Membership[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("viewer");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setMembers(await api.listMembers(treeId));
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
      const res = await api.invite(treeId, email, role);
      if (res.result === "code_sent") {
        toast({
          tone: res.emailed ? "success" : "default",
          message: res.emailed
            ? t("members.codeEmailed", { email, code: res.display_code })
            : t("members.codeNotEmailed", { code: res.display_code }),
        });
      } else {
        toast({ tone: "success", message: t("members.addedByEmail", { name: res.username }) });
      }
      setEmail("");
      await load();
      setCodesKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(m: Membership, next: "editor" | "viewer") {
    setError(null);
    try {
      const updated = await api.updateMember(treeId, m.id, { role: next });
      setMembers((list) => list.map((x) => (x.id === m.id ? { ...x, ...updated } : x)));
      onTreeChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("feedback.failed"));
    }
  }

  async function remove(m: Membership) {
    const ok = await confirm({
      title: t("members.removeTitle", { name: m.username }),
      body: t("members.removeBody"),
      confirmLabel: t("members.remove"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.removeMember(treeId, m.id);
      await load();
      onTreeChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("feedback.failed"));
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

  const settings = (
    <>
      <h3 className="codes-title settings-title">{t("members.settings")}</h3>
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
    </>
  );

  return (
    <div>
      {tree && <JoinRequests treeId={treeId} tree={tree} onChanged={() => { load(); onTreeChanged?.(); }} />}

      {editorsLocked && <LockedFeature what={t("members.editorsLocked")} limit="editors" />}

      <div className="member-list">
        {members.map((m) => (
          <div key={m.id} className="member-row">
            <div className="avatar brand-av">
              {(m.username || "?").charAt(0).toUpperCase()}
            </div>
            <div className="grow">
              <div className="truncate strong">{m.username}</div>
              <div className="muted text-xs truncate">
                {[
                  m.email,
                  m.joined_via_code && t("members.joinedVia", { code: m.joined_via_code }),
                  m.joined_at && formatDate(m.joined_at.slice(0, 10), locale),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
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
            {m.role === "owner" ? (
              <span className="badge owner">{t("role.owner")}</span>
            ) : (
              <>
                <select
                  className="auto-w member-role"
                  aria-label={t("members.roleOf", { name: m.username })}
                  value={m.role ?? "viewer"}
                  onChange={(e) => changeRole(m, e.target.value as "editor" | "viewer")}
                >
                  <option value="viewer">{t("role.viewer")}</option>
                  <option value="editor" disabled={editorsLocked && m.role !== "editor"}>
                    {t("role.editor")}{editorsLocked && m.role !== "editor" ? ` · ${t("upgrade.paid")}` : ""}
                  </option>
                </select>
                <button
                  type="button"
                  className="icon-btn sm ghost"
                  onClick={() => remove(m)}
                  aria-label={t("members.removeTitle", { name: m.username })}
                  title={t("members.remove")}
                >
                  <UserMinus size={15} />
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="divider" />

      {tree && <InviteCodes key={codesKey} treeId={treeId} tree={tree} people={people} />}

      <div className="divider" />

      <form onSubmit={invite}>
        <h3 className="codes-title invite-email-title">{t("members.inviteEmail")}</h3>
        <p className="hint mt-0">{t("members.emailHint")}</p>
        <div className="row invite-email-row">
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

      <div className="divider" />
      {settings}
    </div>
  );
}
