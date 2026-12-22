"use client";

import { Clock, Lock } from "lucide-react";
import Button from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import { dayLong, num } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { formatBytes } from "@/lib/money";
import type { TreeBilling } from "@/lib/types";
import { meterState } from "./PlanMeter";

export interface UsageCardProps {
  billing: TreeBilling;
  /** The tree's generation count (`Tree.generation_count`); null while unknown. */
  generations: number | null;
  /** Set after mount: the expiry notice depends on today. */
  now: Date | null;
  /** The owner's "Perpanjang" in the expiry notice (the checkout of the same product). */
  onRenew?: () => void;
  renewBusy?: boolean;
}

type Row = { key: string; label: string; used: number; max: number | null; format?: (n: number) => string };

const DAY = 86_400_000;

/** "Paket saat ini" (Paket frames 1, 2, 4): the plan, until when, and one row per limit. Unlimited shows no bar, a
 *  feature the plan lacks says so with a lock, and a full meter turns amber, never red (DECISIONS §3.4, §7.3). */
export default function UsageCard({ billing, generations, now, onRenew, renewBusy }: UsageCardProps) {
  const { t, locale } = useI18n();
  const plan = billing.plan;
  const ent = billing.entitlements;
  const expires = billing.plan_expires_at;
  const bytes = (n: number) => formatBytes(n, locale);
  const rows: Row[] = [
    { key: "people", label: t("billing.people"), used: billing.usage.people, max: ent.max_people },
    { key: "generations", label: t("billing.generations"), used: generations ?? 0, max: ent.max_generations },
    { key: "editors", label: t("billing.editors"), used: billing.usage.editors, max: ent.max_editors },
    { key: "storage", label: t("billing.storage"), used: billing.usage.storage_bytes, max: ent.storage_mb * 1024 * 1024, format: bytes },
  ];
  const soon = expires && now ? new Date(expires).getTime() - now.getTime() < 30 * DAY : false;
  const since =
    plan.code === "gratis" ? t("billing.freeForever") : expires ? t("billing.activeUntil", { date: dayLong(expires.slice(0, 10), locale) }) : t("billing.lifetime");

  return (
    <section className="card usage-card" aria-labelledby="usage-plan">
      <div className="usage-plan">
        <p className="usage-kicker">{t("billing.currentPlan")}</p>
        <h2 id="usage-plan" className="usage-name">{plan.name}</h2>
        <StatusPill status="success">{t("billing.yourPlan")}</StatusPill>
        <p className="usage-since">{since}</p>
      </div>
      <div className="usage-rows">
        {soon && expires && (
          <div className="usage-notice" role="status">
            <Clock className="icon" aria-hidden />
            <p>{t("billing.endsSoon", { date: dayLong(expires.slice(0, 10), locale) })}</p>
            {onRenew && (
              <Button loading={renewBusy} onClick={onRenew}>
                {t("billing.renew")}
              </Button>
            )}
          </div>
        )}
        <dl className="usage-list">
          {rows.map((r) => (
            <UsageRow key={r.key} row={r} planName={plan.name} off={r.key === "editors" && r.max === 0} />
          ))}
          {!ent.gallery && <UsageRow row={{ key: "gallery", label: t("billing.gallery"), used: 0, max: 0 }} planName={plan.name} off />}
        </dl>
      </div>
    </section>
  );
}

function UsageRow({ row, planName, off }: { row: Row; planName: string; off: boolean }) {
  const { t, locale } = useI18n();
  const f = row.format ?? ((n: number) => num(n, locale));
  if (off) {
    return (
      <div className="usage-row">
        <dt>{row.label}</dt>
        <dd className="usage-value">
          <Lock className="icon icon-16" aria-hidden />
          {t("billing.notIn", { plan: planName })}
        </dd>
      </div>
    );
  }
  if (row.max == null) {
    return (
      <div className="usage-row">
        <dt>{row.label}</dt>
        <dd className="usage-value num">{t("billing.usedUnlimited", { used: f(row.used) })}</dd>
      </div>
    );
  }
  const state = meterState(row.used, row.max);
  const text = t("billing.usedOf", { used: f(row.used), max: f(row.max) });
  const word = state === "full" ? t("meter.full") : state === "near" ? t("meter.nearlyFull") : "";
  const Icon = state === "full" ? Lock : Clock;
  return (
    <div className="usage-row" data-state={state}>
      <dt>{row.label}</dt>
      <dd className="usage-value">
        <span className="num">{text}</span>
        {word && (
          <span className="usage-word">
            <Icon className="icon icon-16" aria-hidden />
            {word}
          </span>
        )}
        {state === "full" && row.key === "generations" && <span className="usage-help">{t("billing.generationsFull")}</span>}
      </dd>
      <dd className="usage-bar">
        <span
          className="usage-track"
          role="meter"
          aria-label={row.label}
          aria-valuemin={0}
          aria-valuemax={row.max}
          aria-valuenow={Math.min(row.used, row.max)}
          aria-valuetext={word ? `${text}, ${word}` : text}
        >
          <span className="usage-fill" style={{ transform: `scaleX(${Math.min(1, row.max > 0 ? row.used / row.max : 1)})` }} />
        </span>
      </dd>
    </div>
  );
}
