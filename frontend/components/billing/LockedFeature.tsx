"use client";

import { Lock } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { openUpgradeSheet } from "./UpgradeSheet";

/** A 48 px outline row in place of an upload control: the lock, why, and the way forward ("Lihat paket" for the
 *  owner, "Kabari pemilik" for everyone else). Both open the plan sheet, which reads the reader's role itself.
 *  `owner` unknown: "Lihat paket". */
export default function LockedFeature({ what, limit = "gallery", owner }: { what: string; limit?: string; owner?: boolean }) {
  const { t } = useI18n();
  return (
    <button type="button" className="locked-row" onClick={() => openUpgradeSheet({ limit, allowed: null })}>
      <Lock className="icon" aria-hidden />
      <span className="locked-row-words">{what}</span>
      <span className="locked-row-cta">{t(owner === false ? "upgrade.tellOwnerShort" : "upgrade.see")}</span>
    </button>
  );
}
