"use client";

import { useEffect, useState } from "react";
import { reloadForStaleBuild, reportError } from "@/lib/report-error";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

/** Last resort, when even the root layout failed: no app styles, fonts or dictionaries here, so the light palette is
 *  written out (EXEMPT) and the words are the error screen's Indonesian ones (spec-pages §1.12). */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    if (reloadForStaleBuild(error)) setReloading(true);
    else reportError(error);
  }, [error]);
  return (
    <html lang="id" data-theme="light">
      <body style={{ margin: 0, minHeight: "100vh", background: "#EDF1E7", color: "#14201A", fontFamily: FONT }}>
        <main style={{ boxSizing: "border-box", maxWidth: 680, margin: "12vh auto 0", padding: "0 20px", textAlign: "center" }}>
          <h1 style={{ margin: "0 0 16px", fontSize: 28, lineHeight: "34px", fontWeight: 600 }}>
            {reloading ? "Memuat versi terbaru…" : "Maaf, halaman ini gagal dimuat"}
          </h1>
          <p style={{ margin: "0 0 24px", fontSize: 18, lineHeight: "28px", color: "#34433A" }}>
            {reloading ? "Jejak Silsilah baru saja diperbarui." : "Kami sudah mencatat masalahnya. Data keluarga Anda aman."}
          </p>
          {!reloading && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                height: 48, padding: "0 24px", border: 0, borderRadius: 10, background: "#175A3E", color: "#FFFFFF",
                fontFamily: FONT, fontSize: 16, fontWeight: 600, cursor: "pointer",
              }}
            >
              Muat ulang
            </button>
          )}
        </main>
      </body>
    </html>
  );
}
