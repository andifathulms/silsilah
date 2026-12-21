"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { reloadForStaleBuild, reportError } from "@/lib/report-error";

/** Our own "couldn't load" page instead of Next's bare one. A stale build
 * (the app was updated while this tab was open) reloads itself; anything
 * else is reported to staff and offers a retry that keeps the tab. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const en = useI18n().locale === "en";
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    if (reloadForStaleBuild(error)) setReloading(true);
    else reportError(error);
  }, [error]);

  return (
    <main className="app-error">
      <div className="app-error-card">
        <h1>{reloading ? (en ? "Updating…" : "Memperbarui…") : en ? "Something went wrong" : "Ada yang tidak beres"}</h1>
        <p className="muted">
          {reloading
            ? en
              ? "Jejak Silsilah was just updated. Loading the new version."
              : "Jejak Silsilah baru saja diperbarui. Memuat versi terbaru."
            : en
              ? "This page hit an error. We've been told about it. Try again; your data is safe."
              : "Halaman ini mengalami galat dan sudah kami catat. Coba lagi; data Anda aman."}
        </p>
        {!reloading && (
          <div className="app-error-actions">
            <button className="primary" onClick={() => reset()}>{en ? "Try again" : "Coba lagi"}</button>
            <button onClick={() => window.location.reload()}>{en ? "Reload page" : "Muat ulang"}</button>
          </div>
        )}
      </div>
    </main>
  );
}
