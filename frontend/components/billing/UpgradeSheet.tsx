"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { PLAN_LIMIT_EVENT } from "@/lib/api";
import type { PlanLimitDetail } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import Modal from "@/components/Modal";

/** Ask any component to show the upgrade sheet without a server round trip
 * (e.g. tapping a locked "+" handle). */
export function openUpgradeSheet(detail: Pick<PlanLimitDetail, "limit" | "allowed"> & Partial<PlanLimitDetail>) {
  window.dispatchEvent(new CustomEvent(PLAN_LIMIT_EVENT, { detail: { code: "plan_limit", plan: "", detail: "", ...detail } }));
}

/**
 * One sheet for every plan limit (people, generations, editors, gallery…):
 * a one-sentence reason and three ways forward — upgrade, ask the family to
 * chip in (patungan), or carry on within the limit. Never an error.
 */
export default function UpgradeSheet() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [detail, setDetail] = useState<PlanLimitDetail | null>(null);

  useEffect(() => {
    function onLimit(e: Event) {
      setDetail((e as CustomEvent<PlanLimitDetail>).detail);
    }
    window.addEventListener(PLAN_LIMIT_EVENT, onLimit);
    return () => window.removeEventListener(PLAN_LIMIT_EVENT, onLimit);
  }, []);

  if (!detail) return null;
  const treeId = pathname?.match(/^\/trees\/(\d+)/)?.[1];
  const key = `limit.${detail.limit}`;
  const message = t(key, { n: detail.allowed ?? "" });
  const titleKey = `upgrade.title.${detail.limit}`;
  const title = t(titleKey) === titleKey ? t("upgrade.title.default") : t(titleKey);
  const close = () => setDetail(null);
  const go = (suffix: string) => {
    close();
    if (treeId) router.push(`/trees/${treeId}/billing${suffix}`);
  };

  return (
    <Modal title={title} onClose={close}>
      <div className="upgrade-sheet">
        <p className="upgrade-reason">
          <Lock size={16} aria-hidden /> <span>{message === key ? detail.detail : message}</span>
        </p>
        <p className="muted text-sm mb-0">{t("upgrade.safe")}</p>
        <div className="form-actions upgrade-actions">
          <button type="button" onClick={close}>{t("upgrade.later")}</button>
          {treeId && (
            <>
              <button type="button" onClick={() => go("?split=1")}>{t("upgrade.patungan")}</button>
              <button type="button" className="primary" onClick={() => go("")}>{t("upgrade.cta")}</button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
