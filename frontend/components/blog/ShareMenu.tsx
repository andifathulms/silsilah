"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link as LinkIcon, Share2 } from "lucide-react";
import { CHANNEL_NAMES, LINK_CHANNELS, recordShare, shareHref, shareUrl } from "@/lib/blog-share";

const MENU = "bl-share";
const PLACED = ["position", "inset", "margin", "top", "left"];

/** "Bagikan" in the article's byline row: a native popover (Tab, Escape and a click outside work without code). From
 * 760 it opens under its button, right edges level; below, CSS makes it a bottom sheet. Not the app's menu primitive: its phone sheet is
 * a Dialog, which needs the app's i18n runtime. */
export default function ShareMenu({ slug, title }: { slug: string; title: string }) {
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  function place(e: React.ToggleEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    if (e.newState !== "open") return;
    if (trigger.current && window.matchMedia("(min-width: 760px)").matches) {
      const rect = trigger.current.getBoundingClientRect();
      el.style.position = "absolute";
      el.style.inset = "auto";
      el.style.margin = "0";
      el.style.top = `${rect.bottom + window.scrollY + 8}px`;
      el.style.left = `${Math.max(16, rect.right + window.scrollX - 240)}px`;
    } else {
      PLACED.forEach((p) => el.style.removeProperty(p));
    }
  }

  function copy() {
    navigator.clipboard.writeText(shareUrl(slug, "copy")).then(
      () => {
        setCopied("ok");
        recordShare(slug, "copy");
      },
      () => setCopied("fail")
    );
    menu.current?.hidePopover();
  }

  const label = copied === "ok" ? "Tautan tersalin" : copied === "fail" ? "Gagal menyalin" : "Bagikan";
  const Icon = copied === "ok" ? Check : Share2;
  return (
    <>
      <button ref={trigger} type="button" className="btn" popoverTarget={MENU}>
        <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
        <span aria-live="polite">{label}</span>
      </button>
      <div ref={menu} id={MENU} className="bl-share-menu" popover="auto" role="group" aria-label="Bagikan ke" onBeforeToggle={place}>
        <p className="menu-caption">Bagikan ke</p>
        {LINK_CHANNELS.map((ch) => (
          <a
            key={ch}
            className="menu-row"
            href={shareHref(slug, title, ch)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              recordShare(slug, ch);
              menu.current?.hidePopover();
            }}
          >
            {CHANNEL_NAMES[ch]}
          </a>
        ))}
        <div className="menu-rule" />
        <button type="button" className="menu-row" onClick={copy}>
          <LinkIcon size={20} strokeWidth={1.75} aria-hidden="true" /> {CHANNEL_NAMES.copy}
        </button>
      </div>
    </>
  );
}
