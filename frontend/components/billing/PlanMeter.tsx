"use client";

import Link from "next/link";
import type { Tree } from "@/lib/types";
import { useI18n } from "@/lib/i18n";

/**
 * "29 orang · 4/4 generasi · Gratis": the tree's size in one calm chip. It
 * turns gold when a limit is reached (a nudge, not an error) and links to
 * the plans; on paid plans it shows only the count.
 */
export default function PlanMeter({ tree, people, generations }: { tree: Tree; people: number; generations: number }) {
  const { t } = useI18n();
  const ent = tree.entitlements;
  const parts = [t("tree.people", { count: people })];
  let full = false;
  if (ent?.max_generations != null && generations >= ent.max_generations - 1) {
    parts.push(t("meter.gensShort", { used: generations, max: ent.max_generations }));
    full ||= generations >= ent.max_generations;
  }
  if (ent?.max_people != null && people >= ent.max_people * 0.8) {
    parts[0] = t("meter.peopleShort", { used: people, max: ent.max_people });
    full ||= people >= ent.max_people;
  }
  const limited = parts.length > 1 || (ent?.max_people != null && people >= ent.max_people * 0.8);
  if (limited && tree.plan?.name) parts.push(tree.plan.name);
  const body = <span className="num">{parts.join(" · ")}</span>;
  if (!limited) return <span className="plan-chip hide-sm">{body}</span>;
  return (
    <Link
      href={`/trees/${tree.id}/billing`}
      className={`plan-chip hide-sm${full ? " full" : " near"}`}
      title={full ? t("meter.fullHint") : t("billing.seePlans")}
    >
      {body}
    </Link>
  );
}
