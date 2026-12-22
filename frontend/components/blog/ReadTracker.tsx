"use client";

import { useEffect } from "react";
import { PUBLIC_API_BASE } from "@/lib/blog";
import { todayIso } from "@/lib/format";

/** Counts a reading once per browser and day (WIB; the server also ignores
 * repeats). A link from the share buttons carries utm_medium=share: sent
 * along, then dropped from the address bar so a reader who copies the
 * address doesn't pass the tag on. */
export default function ReadTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const medium = params.get("utm_medium") || "";
    if (params.has("utm_source") || params.has("utm_medium")) {
      params.delete("utm_source");
      params.delete("utm_medium");
      const rest = params.toString();
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
    }
    const key = `silsilah_blog_viewed_${slug}`;
    const today = todayIso();
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch {
      /* private mode: the server's own check still applies */
    }
    fetch(`${PUBLIC_API_BASE}/blog/${slug}/view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referrer: document.referrer || "", utm_medium: medium }),
      keepalive: true,
    }).catch(() => {});
  }, [slug]);
  return null;
}
