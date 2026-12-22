"use client";

import { useId, useState } from "react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { Membership, Tree } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";
import { Select } from "@/components/ui/Field";
import Switch from "@/components/ui/Switch";

type KinStyle = NonNullable<Tree["kinship_style"]>;

/** The "Pengaturan" tab (Anggota frame 3): approval, the backup admin and the family's call terms. Each control saves
 *  at once; a failed save puts it back and says why. */
export default function SettingsTab({
  treeId,
  tree,
  members,
  onTree,
}: {
  treeId: number;
  tree: Tree;
  members: Membership[];
  onTree: (next: Tree) => void;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const uid = useId();
  const [approval, setApproval] = useState(tree.approval_mode !== "off");
  const [backup, setBackup] = useState<string>(tree.backup_owner != null ? String(tree.backup_owner) : "");
  const [kin, setKin] = useState<KinStyle>(tree.kinship_style ?? "umum");

  async function save(body: Partial<Tree>, undo: () => void) {
    try {
      onTree(await api.updateTree(treeId, body));
      toast({ tone: "success", message: t("members.settingsSaved") });
    } catch (err) {
      undo();
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  const editors = members.filter((m) => m.role === "editor");
  // Only "Umum (Indonesia)" until the owner's native-speaker check (DECISIONS §10 #17); a tree that already has
  // another style keeps it listed.
  const styles: KinStyle[] = tree.kinship_style && tree.kinship_style !== "umum" ? ["umum", tree.kinship_style] : ["umum"];

  return (
    <div className="settings-tab">
      <section className="card settings-card" aria-labelledby={`${uid}-approval`}>
        <div className="settings-words">
          <h2 id={`${uid}-approval`}>{t("approval.title")}</h2>
          <p>{approval ? t("approval.onHint") : t("approval.offHint")}</p>
        </div>
        <div className="settings-control">
          <Switch
            checked={approval}
            label={t("approval.on")}
            onChange={(on) => {
              setApproval(on);
              save({ approval_mode: on ? "contributors" : "off" }, () => setApproval(!on));
            }}
          />
        </div>
      </section>

      <section className="card settings-card" aria-labelledby={`${uid}-backup`}>
        <div className="settings-words">
          <h2 id={`${uid}-backup`}>{t("backup.title")}</h2>
          <p id={`${uid}-backup-help`}>{t("backup.hint")}</p>
        </div>
        <div className="settings-control">
          <Select
            aria-labelledby={`${uid}-backup`}
            aria-describedby={`${uid}-backup-help`}
            value={backup}
            onChange={(e) => {
              const before = backup;
              const next = e.target.value;
              setBackup(next);
              save({ backup_owner: next ? Number(next) : null }, () => setBackup(before));
            }}
          >
            <option value="">{t("backup.none")}</option>
            {editors.map((m) => (
              <option key={m.user} value={String(m.user)}>{m.user_ref?.name ?? m.username}</option>
            ))}
          </Select>
        </div>
      </section>

      <section className="card settings-card" aria-labelledby={`${uid}-kin`}>
        <div className="settings-words">
          <h2 id={`${uid}-kin`}>{t("kin.settingTitle")}</h2>
          <p id={`${uid}-kin-help`}>{t("kin.settingHint")}</p>
        </div>
        <div className="settings-control">
          <Select
            aria-labelledby={`${uid}-kin`}
            aria-describedby={`${uid}-kin-help`}
            value={kin}
            onChange={(e) => {
              const before = kin;
              const next = e.target.value as KinStyle;
              setKin(next);
              save({ kinship_style: next }, () => setKin(before));
            }}
          >
            {styles.map((k) => (
              <option key={k} value={k}>{t(`kin.style.${k}`)}</option>
            ))}
          </Select>
        </div>
      </section>
    </div>
  );
}
