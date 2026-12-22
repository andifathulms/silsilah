"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import SiteHeader from "@/components/chrome/SiteHeader";
import Button from "@/components/ui/Button";
import StateScreen from "@/components/ui/states/StateScreen";
import { useI18n } from "@/lib/i18n";
import { reloadForStaleBuild, reportError } from "@/lib/report-error";

/** Our own "couldn't load" page instead of Next's bare one (spec-pages §1.12). A stale build (the app was updated
 *  while this tab was open) reloads itself; anything else is reported to staff and offers a retry that keeps the tab.
 *  The words are common ones (lib/i18n-common.ts): this boundary also sits over the share page. */
export default function AppError({
  error,
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  const { t } = useI18n();
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    if (reloadForStaleBuild(error)) setReloading(true);
    else reportError(error);
  }, [error]);

  return (
    <>
      <SiteHeader variant="focused" />
      <main className="app-error-page">
        {reloading ? (
          <div className="state-screen" role="status">
            <LoaderCircle className="spinner state-spinner" size={16} aria-hidden />
            <h1>{t("state.stale.title")}</h1>
            <p>{t("state.stale.body")}</p>
          </div>
        ) : (
          <StateScreen
            title={t("state.error.title")}
            body={t("state.error.body")}
            actions={
              <>
                <Button variant="filled" onClick={() => (retry ?? reset)?.()}>{t("common.retry")}</Button>
                <Button variant="text" href="/trees">{t("state.toTrees")}</Button>
              </>
            }
          />
        )}
      </main>
    </>
  );
}
