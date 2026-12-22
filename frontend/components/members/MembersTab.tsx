"use client";

import { useState } from "react";
import Link from "next/link";
import { Ellipsis, Lock, UserMinus } from "lucide-react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { Membership, Tree } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useFeedback } from "@/components/ui/Feedback";
import { Select } from "@/components/ui/Field";
import Menu, { MenuItem } from "@/components/ui/Menu";
import Switch from "@/components/ui/Switch";
import EmptyState from "@/components/ui/states/EmptyState";
import JoinRequests from "./JoinRequests";

type Role = "editor" | "viewer";

/** The "Anggota" tab (Anggota frame 1, 8): who waits to join, then every member with their role, "Tepercaya", the
 *  person they are in the tree and "Keluarkan dari pohon". */
export default function MembersTab({
  treeId,
  tree,
  members,
  meId,
  now,
  onMembers,
  onChanged,
}: {
  treeId: number;
  tree: Tree;
  members: Membership[];
  meId: number | null;
  now: Date | null;
  onMembers: (next: Membership[]) => void;
  /** A join request was decided: the tree and the list load again. */
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [removing, setRemoving] = useState<Membership | null>(null);
  const [busy, setBusy] = useState(false);
  const approval = tree.approval_mode !== "off";
  const editorsLocked = tree.entitlements?.max_editors === 0;
  const nameOf = (m: Membership) => m.user_ref?.name ?? m.username;
  const showTrusted = approval && members.some((m) => m.role === "editor");

  async function patch(m: Membership, body: { role?: Role; is_trusted?: boolean }) {
    const before = members;
    onMembers(members.map((x) => (x.id === m.id ? { ...x, ...body } : x)));
    try {
      const updated = await api.updateMember(treeId, m.id, body);
      onMembers(before.map((x) => (x.id === m.id ? { ...x, ...updated } : x)));
    } catch (err) {
      onMembers(before);
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  async function remove() {
    if (!removing) return;
    setBusy(true);
    try {
      await api.removeMember(treeId, removing.id);
      onMembers(members.filter((x) => x.id !== removing.id));
      setRemoving(null);
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  const onlyOwner = members.every((m) => m.role === "owner");
  return (
    <div className="members-tab">
      <JoinRequests treeId={treeId} tree={tree} now={now} onChanged={onChanged} />

      {onlyOwner ? (
        <EmptyState align="start" title={t("members.onlyYouTitle")} body={t("members.onlyYouBody")} />
      ) : (
        <ul className="card member-list">
          {members.map((m) => {
            const name = nameOf(m);
            const owner = m.role === "owner";
            return (
              <li key={m.id} className="member-row">
                <div className="member-who">
                  <Avatar person={m.user_ref ?? { name, gender: "" }} size={40} />
                  <div className="member-words">
                    <p className="member-name">
                      {name}
                      {m.user === meId && <span className="member-you"> {t("members.you")}</span>}
                    </p>
                    {m.email && m.user !== meId && <p className="member-email">{m.email}</p>}
                  </div>
                </div>
                <div className="member-role">
                  {owner ? (
                    <span className="member-owner">{t("role.owner")}</span>
                  ) : (
                    <Select
                      aria-label={t("members.roleOf", { name })}
                      value={m.role ?? "viewer"}
                      onChange={(e) => patch(m, { role: e.target.value as Role })}
                    >
                      <option value="viewer">{t("role.viewer")}</option>
                      <option value="editor" disabled={editorsLocked && m.role !== "editor"}>
                        {editorsLocked && m.role !== "editor" ? t("members.editorLocked") : t("role.editor")}
                      </option>
                    </Select>
                  )}
                </div>
                <div className="member-trusted">
                  {approval && m.role === "editor" && (
                    <Switch checked={!!m.is_trusted} onChange={(v) => patch(m, { is_trusted: v })} label={t("approval.trusted")} />
                  )}
                </div>
                <p className="member-person">
                  {m.person != null ? (
                    <>
                      {t("members.inTree")}{" "}
                      <Link href={`/trees/${treeId}/person/${m.person}`}>{m.person_name ?? name}</Link>
                    </>
                  ) : (
                    <span className="member-none">{t("members.noProfile")}</span>
                  )}
                </p>
                <div className="member-more">
                  {!owner && (
                    <Menu
                      label={t("members.optionsFor", { name })}
                      triggerClassName="icon-btn is-48"
                      trigger={<Ellipsis className="icon" aria-hidden />}
                    >
                      <MenuItem icon={<UserMinus className="icon" aria-hidden />} danger onSelect={() => setRemoving(m)}>
                        {t("members.remove")}
                      </MenuItem>
                    </Menu>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {showTrusted && <p className="member-note">{t("approval.trustedHint")}</p>}

      {editorsLocked && (
        <div className="member-locked">
          <Lock size={20} aria-hidden />
          <p>{t("members.editorsLocked")}</p>
          <Button href={`/trees/${treeId}/billing`}>{t("upgrade.see")}</Button>
        </div>
      )}

      <ConfirmDialog
        open={!!removing}
        title={t("members.removeTitle", { name: removing ? nameOf(removing) : "" })}
        body={t("members.removeBody")}
        confirmLabel={t("members.removeConfirm")}
        danger
        disabled={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
