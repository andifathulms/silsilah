"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PLAN_LIMIT_EVENT } from "@/lib/api";
import type { PlanLimitDetail } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";
import { useI18n } from "@/lib/i18n";

/**
 * One place that turns any 402 plan_limit response into a friendly toast
 * with a "See plans" action — so every form that can hit a limit (add
 * person, invite editor, upload photo, plan a reunion) behaves the same.
 */
export default function PlanLimitListener() {
  const { toast } = useFeedback();
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    function onLimit(e: Event) {
      const d = (e as CustomEvent<PlanLimitDetail>).detail;
      const treeId = pathname?.match(/^\/trees\/(\d+)/)?.[1];
      const key = `limit.${d.limit}`;
      const msg = t(key, { n: d.allowed ?? "" });
      toast({
        tone: "error",
        duration: 9000,
        message: msg === key ? d.detail : msg,
        action: treeId
          ? { label: t("billing.seePlans"), onAction: () => router.push(`/trees/${treeId}/billing`) }
          : undefined,
      });
    }
    window.addEventListener(PLAN_LIMIT_EVENT, onLimit);
    return () => window.removeEventListener(PLAN_LIMIT_EVENT, onLimit);
  }, [pathname, router, t, toast]);

  return null;
}
