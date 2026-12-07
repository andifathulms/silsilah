"use client";

import { useEffect } from "react";
import { reloadForStaleBuild, reportError } from "@/lib/report-error";

/** Last resort, when even the root layout failed: no app styles here. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    if (!reloadForStaleBuild(error)) reportError(error);
  }, [error]);
  return (
    <html lang="id">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#f6f5f0", color: "#1b1f1a" }}>
        <div style={{ textAlign: "center", padding: 24, maxWidth: 360 }}>
          <h1 style={{ fontSize: 20 }}>Ada yang tidak beres</h1>
          <p style={{ color: "#6b6a63" }}>Halaman ini mengalami galat dan sudah kami catat. Data Anda aman.</p>
          <button onClick={() => window.location.reload()} style={{ padding: "10px 18px", borderRadius: 10, border: 0, background: "#16563d", color: "#fff", fontSize: 15 }}>
            Muat ulang
          </button>
        </div>
      </body>
    </html>
  );
}
