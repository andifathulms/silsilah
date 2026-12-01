"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import type { Tree } from "@/lib/types";

/** Shown in the tree header only from 80% of a limit, so free users see a
 * limit coming instead of hitting it. */
export default function PlanMeter({ tree, people, generations }: { tree: Tree; people: number; generations: number }) {
  const { t } = useI18n();
  const ent = tree.entitlements;
  if (!ent) return null;
  const rows: { key: string; used: number; max: number }[] = [];
  if (ent.max_people != null && people >= ent.max_people * 0.8)
    rows.push({ key: "meter.people", used: people, max: ent.max_people });
  if (ent.max_generations != null && generations >= ent.max_generations - 1)
    rows.push({ key: "meter.generations", used: generations, max: ent.max_generations });
  if (!rows.length) return null;
  return (
    <Link href={`/trees/${tree.id}/billing`} className="plan-meter hide-sm" title={t("billing.seePlans")}>
      {rows.map((r) => {
        const pct = Math.min(100, Math.round((r.used / r.max) * 100));
        return (
          <span key={r.key} className="plan-meter-row">
            <span className="num">{t(r.key, { used: r.used, max: r.max })}</span>
            <span className="plan-meter-bar" aria-hidden>
              <span className={`plan-meter-fill${r.used >= r.max ? " full" : ""}`} style={{ width: `${pct}%` }} />
            </span>
          </span>
        );
      })}
    </Link>
  );
}
