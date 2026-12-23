"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Lock, MessageCircle } from "lucide-react";
import { PLAN_LIMIT_EVENT, api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import type { PlanLimitDetail, Tree, TreeBilling } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import PlanMeter from "./PlanMeter";

/** Ask any component to show the upgrade sheet without a server round trip
 * (e.g. tapping a locked "+" handle). */
export function openUpgradeSheet(detail: Pick<PlanLimitDetail, "limit" | "allowed"> & Partial<PlanLimitDetail>) {
  window.dispatchEvent(new CustomEvent(PLAN_LIMIT_EVENT, { detail: { code: "plan_limit", plan: "", detail: "", ...detail } }));
}

/** "Kabari pemilik lewat WhatsApp": the message a member sends the owner. `limited`: a limit of the plan is (nearly)
 *  reached, so the message names it; otherwise it simply proposes Keluarga. `message`: a page's own text instead
 *  ({tree}, {url}), e.g. the reunion page's, which asks for Paguyuban. */
export function tellOwnerHref(
  t: (k: string, v?: Record<string, string | number>) => string,
  tree: { id: number; name: string },
  plan: string,
  limited: boolean,
  message?: string
): string {
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/trees/${tree.id}/billing`;
  const text = message
    ? t(message, { tree: tree.name, url })
    : limited
      ? t("billing.waLimit", { tree: tree.name, plan, url })
      : t("billing.waPropose", { tree: tree.name, url });
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * One sheet for every plan limit (people, generations, editors, gallery…): a one-sentence reason and the ways forward.
 * Never an error, never red (DECISIONS §3.4). The owner can upgrade or ask the family to chip in; everyone else can
 * tell the owner, or join a patungan that is already open.
 */
export default function UpgradeSheet() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [detail, setDetail] = useState<PlanLimitDetail | null>(null);
  const [billing, setBilling] = useState<TreeBilling | null>(null);
  const [tree, setTree] = useState<Tree | null>(null);
  const treeId = Number(pathname?.match(/^\/trees\/(\d+)/)?.[1] ?? 0) || null;

  useEffect(() => {
    function onLimit(e: Event) {
      setDetail((e as CustomEvent<PlanLimitDetail>).detail);
    }
    window.addEventListener(PLAN_LIMIT_EVENT, onLimit);
    return () => window.removeEventListener(PLAN_LIMIT_EVENT, onLimit);
  }, []);

  // Who is asking decides the footer: read when the sheet opens. The body shows at once; the buttons wait, disabled.
  const [failed, setFailed] = useState<unknown>(null);
  useEffect(() => {
    if (!detail || !treeId) return;
    setBilling(null);
    setFailed(null);
    let alive = true;
    api.treeBilling(treeId).then((b) => alive && setBilling(b), (err) => alive && setFailed(err));
    api.getTree(treeId).then((tr) => alive && setTree(tr), () => {});
    return () => {
      alive = false;
    };
  }, [detail, treeId]);

  const key = detail ? `limit.${detail.limit}` : "";
  const message = detail ? t(key, { n: detail.allowed ?? "" }) : "";
  const titleKey = detail ? `upgrade.title.${detail.limit}` : "";
  const title = !detail ? "" : t(titleKey) === titleKey ? t("upgrade.title.default") : t(titleKey);
  const close = () => setDetail(null);
  const ent = billing?.entitlements;
  const owner = billing?.is_owner;
  const waiting = billing == null;

  const later = (
    <Button variant="text" onClick={close}>
      {t("upgrade.later")}
    </Button>
  );
  const footer = !treeId ? (
    later
  ) : waiting || owner ? (
    <>
      {later}
      <Button disabled={waiting} href={`/trees/${treeId}/billing?split=1`} onClick={close}>{t("upgrade.patungan")}</Button>
      <Button variant="filled" disabled={waiting} href={`/trees/${treeId}/billing`} onClick={close}>{t("upgrade.cta")}</Button>
    </>
  ) : (
    <>
      {later}
      <Button icon={MessageCircle} href={tellOwnerHref(t, { id: treeId, name: tree?.name ?? "" }, billing.plan.name, true)} onClick={close}>
        {t("upgrade.tellOwner")}
      </Button>
      {billing.open_patungan && <Button href={`/pay/${billing.open_patungan}`} onClick={close}>{t("upgrade.join")}</Button>}
    </>
  );

  return (
    <Dialog open={detail != null} onClose={close} title={title} footer={footer}>
      {detail && (
        <div className="upgrade-sheet">
          <p className="upgrade-reason">
            <Lock size={20} aria-hidden className="upgrade-lock" />
            <span>{message === key ? detail.detail : message}</span>
          </p>
          <p className="upgrade-safe">{t("upgrade.safe")}</p>
          {detail.limit === "people" && billing && (
            <PlanMeter kind="people" used={billing.usage.people} max={detail.allowed ?? ent?.max_people ?? null} />
          )}
          {detail.limit === "generations" && tree?.generation_count != null && (
            <PlanMeter kind="generations" used={tree.generation_count} max={detail.allowed ?? ent?.max_generations ?? null} />
          )}
          {billing && !owner && <p className="upgrade-safe">{t("upgrade.ownerOnly")}</p>}
          {failed != null && <p className="upgrade-safe">{humanizeError(failed, t)}</p>}
        </div>
      )}
    </Dialog>
  );
}
