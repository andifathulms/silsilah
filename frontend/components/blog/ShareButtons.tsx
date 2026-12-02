"use client";

import { useEffect, useState } from "react";
import { Link2, Share2 } from "lucide-react";
import { PUBLIC_API_BASE } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

type Channel = "whatsapp" | "facebook" | "x" | "telegram" | "copy" | "native";

const WA = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="18" height="18"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.83 9.83 0 0 0 12.04 2Zm5.8 14.1c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.92-4.66-4.1-.13-.18-1.1-1.47-1.1-2.8 0-1.33.7-1.99.95-2.26.24-.27.53-.34.71-.34h.51c.16 0 .38-.06.6.46.23.54.77 1.87.84 2 .07.14.11.3.02.48-.09.18-.14.29-.27.45-.14.16-.29.35-.41.47-.14.14-.28.28-.12.55.16.27.7 1.16 1.51 1.88 1.04.93 1.91 1.21 2.18 1.35.27.14.43.11.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.61-.14.25.09 1.58.75 1.85.88.27.14.45.2.52.32.07.11.07.66-.17 1.34Z" /></svg>
);
const FB = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="18" height="18"><path d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" /></svg>
);
const X = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="16" height="16"><path d="M17.8 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.2L5.6 21h-3l7.1-8.1L2.2 3h6.2l4.3 5.7L17.8 3zm-1 16.2h1.7L7.4 4.7H5.6l11.2 14.5z" /></svg>
);
const TG = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="18" height="18"><path d="M21.4 4.1 2.9 11.2c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.5c.3-1.3-.5-1.8-1.4-1.1zM9.9 14.6l-.4 4-1.5-4.8 10.2-6.5-8.3 7.3z" /></svg>
);

const NAMES: Record<Channel, string> = {
  whatsapp: "WhatsApp", facebook: "Facebook", x: "X", telegram: "Telegram", copy: "Salin tautan", native: "Bagikan…",
};

/** The article's address for one channel, tagged so a reader who arrives
 * through it counts as coming from a share (backend blog/stats.source_of). */
const shareUrl = (slug: string, ch: Channel) => `${SITE_URL}/blog/${slug}?utm_source=${ch}&utm_medium=share`;

const LINKS: Record<"whatsapp" | "facebook" | "x" | "telegram", (url: string, title: string) => string> = {
  whatsapp: (url, title) => `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
  facebook: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  x: (url, title) => `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
  telegram: (url, title) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
};
const ICONS = { whatsapp: WA, facebook: FB, x: X, telegram: TG };

function record(slug: string, channel: Channel) {
  fetch(`${PUBLIC_API_BASE}/blog/${slug}/share/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ channel }),
    keepalive: true,
  }).catch(() => {});
}

/** Share buttons for an article: "icons" is the round row (byline, contents),
 * "block" the labelled set at the end. Phones with a share sheet get it first. */
export default function ShareButtons({
  slug,
  title,
  excerpt,
  variant = "icons",
}: {
  slug: string;
  title: string;
  excerpt?: string;
  variant?: "icons" | "block";
}) {
  const [copied, setCopied] = useState("");
  const [canNative, setCanNative] = useState(false);
  useEffect(() => setCanNative(typeof navigator.share === "function"), []);

  async function native() {
    try {
      await navigator.share({ title, text: excerpt || title, url: shareUrl(slug, "native") });
      record(slug, "native");
    } catch {
      /* closed without sharing */
    }
  }

  function copy() {
    navigator.clipboard
      .writeText(shareUrl(slug, "copy"))
      .then(() => {
        setCopied("Tautan tersalin");
        record(slug, "copy");
      })
      .catch(() => setCopied("Gagal menyalin"));
    setTimeout(() => setCopied(""), 2200);
  }

  const block = variant === "block";
  return (
    <div className={`bl-share ${variant}`}>
      <div className="bl-share-buttons">
        {canNative && (
          <button type="button" className="bl-share-btn native" onClick={native} aria-label="Bagikan lewat menu ponsel">
            <Share2 size={17} aria-hidden="true" />
            {block && <span>{NAMES.native}</span>}
          </button>
        )}
        {(["whatsapp", "facebook", "x", "telegram"] as const).map((ch) => (
          <a
            key={ch}
            className={`bl-share-btn ${ch}`}
            href={LINKS[ch](shareUrl(slug, ch), title)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Bagikan ke ${NAMES[ch]}`}
            onClick={() => record(slug, ch)}
          >
            {ICONS[ch]}
            {block && <span>{NAMES[ch]}</span>}
          </a>
        ))}
        <button type="button" className="bl-share-btn copy" onClick={copy} aria-label="Salin tautan artikel">
          <Link2 size={17} aria-hidden="true" />
          {block && <span>{copied || NAMES.copy}</span>}
        </button>
      </div>
      {!block && <span className="bl-share-note" aria-live="polite">{copied}</span>}
    </div>
  );
}
