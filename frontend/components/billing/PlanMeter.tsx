"use client";

import Link from "next/link";
import { Clock, Lock } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface PlanMeterProps {
  used: number;
  /** null: the plan has no limit here, and nothing renders. */
  max: number | null;
  kind: "people" | "generations";
  /** The top bar's chip: rendered only from 90 %. */
  compact?: boolean;
  /** Where the chip leads (the tree's billing page). */
  href?: string;
}

/** "near" from 90 %, "full" from 100 %: the one place these thresholds live (PlanMeter, UsageCard). */
export function meterState(used: number, max: number): "ok" | "near" | "full" {
  const pct = max > 0 ? used / max : 1;
  return pct >= 1 ? "full" : pct >= 0.9 ? "near" : "ok";
}

/** Row 32: "38 dari 50 orang" over an 8 px bar. From 90 % `--pending` with `clock` "Hampir penuh", at 100 % `lock`
 *  "Penuh"; never red, and only the colour changes (DECISIONS §9 row 32, §11.10). */
export default function PlanMeter({ used, max, kind, compact, href }: PlanMeterProps) {
  const { t } = useI18n();
  if (max == null || max <= 0) return null;
  const pct = used / max;
  const state = meterState(used, max);
  const text = t(kind === "people" ? "meter.people" : "meter.generations", { used, max });
  const word = state === "full" ? t("meter.full") : state === "near" ? t("meter.nearlyFull") : "";
  const Icon = state === "full" ? Lock : Clock;

  if (compact) {
    if (state === "ok") return null;
    const body = (
      <>
        <Icon size={16} aria-hidden />
        <span className="num">{text}</span>
      </>
    );
    return href ? (
      <Link href={href} className="wk-chip" data-state={state}>
        {body}
      </Link>
    ) : (
      <span className="wk-chip" data-state={state}>{body}</span>
    );
  }

  return (
    <div
      className="wk-meter"
      data-state={state}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(used, max)}
      aria-label={word ? `${text}, ${word}` : text}
    >
      <div>
        <span className="num">{text}</span>
        {word && (
          <span className="state">
            <Icon size={16} aria-hidden />
            {word}
          </span>
        )}
      </div>
      <div className="track">
        <div className="fill" style={{ width: `${Math.min(100, pct * 100)}%` }} />
      </div>
    </div>
  );
}
