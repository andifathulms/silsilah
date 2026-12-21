"use client";

import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/states/EmptyState";
import { useI18n } from "@/lib/i18n";

/** The tree could not be loaded in time: a calm block in the canvas and one way to try again. */
export default function ShareFailed() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="share-body share-failed">
      <EmptyState
        title={t("dead.failedTitle")}
        body={t("dead.failedBody")}
        action={<Button onClick={() => router.refresh()}>{t("common.retry")}</Button>}
      />
    </div>
  );
}
