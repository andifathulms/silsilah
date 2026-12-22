"use client";

import { useEffect, useState } from "react";
import { Link as LinkIcon, MessageCircle, Share2 } from "lucide-react";
import { CHANNEL_NAMES, LINK_CHANNELS, recordShare, shareHref, shareUrl } from "@/lib/blog-share";

/** The box at the end of an article: every way to share it, each a worded outline button, no brand colour. Phones with
 * a share sheet get "Bagikan…" first. */
export default function ShareButtons({ slug, title, excerpt }: { slug: string; title: string; excerpt?: string }) {
  const [copied, setCopied] = useState("");
  const [canNative, setCanNative] = useState(false);
  useEffect(() => setCanNative(typeof navigator.share === "function"), []);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  async function native() {
    try {
      await navigator.share({ title, text: excerpt || title, url: shareUrl(slug, "native") });
      recordShare(slug, "native");
    } catch {
      /* closed without sharing */
    }
  }

  function copy() {
    navigator.clipboard.writeText(shareUrl(slug, "copy")).then(
      () => {
        setCopied("Tautan tersalin");
        recordShare(slug, "copy");
      },
      () => setCopied("Gagal menyalin")
    );
  }

  return (
    <section className="bl-share" aria-labelledby="bl-share-title">
      <h2 id="bl-share-title">Bagikan artikel ini</h2>
      <div className="bl-share-buttons">
        {canNative && (
          <button type="button" className="btn" onClick={native}>
            <Share2 size={20} strokeWidth={1.75} aria-hidden="true" /> {CHANNEL_NAMES.native}
          </button>
        )}
        {LINK_CHANNELS.map((ch) => (
          <a
            key={ch}
            className="btn"
            href={shareHref(slug, title, ch)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => recordShare(slug, ch)}
          >
            {ch === "whatsapp" && <MessageCircle size={20} strokeWidth={1.75} aria-hidden="true" />} {CHANNEL_NAMES[ch]}
          </a>
        ))}
        <button type="button" className="btn" onClick={copy}>
          <LinkIcon size={20} strokeWidth={1.75} aria-hidden="true" /> <span aria-live="polite">{copied || CHANNEL_NAMES.copy}</span>
        </button>
      </div>
    </section>
  );
}
