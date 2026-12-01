"use client";

import { Lock } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { openUpgradeSheet } from "./UpgradeSheet";

/** A quiet "this is in the paid plans" row in place of an upload control. */
export default function LockedFeature({ what, limit = "gallery" }: { what: string; limit?: string }) {
  const { t } = useI18n();
  return (
    <button type="button" className="locked-feature" onClick={() => openUpgradeSheet({ limit, allowed: null })}>
      <Lock size={15} aria-hidden />
      <span className="grow">{what}</span>
      <span className="locked-feature-cta">{t("upgrade.see")}</span>
    </button>
  );
}
