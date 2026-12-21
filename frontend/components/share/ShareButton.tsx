"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, QrCode, Settings2, Share2 } from "lucide-react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { familyTitle } from "@/lib/family-title";
import Modal from "@/components/Modal";

interface Props {
  treeId: number;
  treeName: string;
  /** Opens the full link manager (branch links, revoking). */
  onManage: () => void;
  /** Icon-only trigger, for narrow top bars. */
  compact?: boolean;
  /** Opened from elsewhere (the workspace top bar and its ⋯ menu): no trigger of its own. */
  open?: boolean;
  onClose?: () => void;
}

export function shareUrl(token: string): string {
  if (typeof window === "undefined") return `/share/${token}`;
  return `${window.location.origin}/share/${token}`;
}

/**
 * One-tap "Bagikan": reuses the tree's whole-tree link (creating it the first
 * time) and offers copy, WhatsApp and a QR code. Branch links and revoking
 * stay in the full manager.
 */
export default function ShareButton({ treeId, treeName, onManage, compact, open: openProp, onClose }: Props) {
  const { t, locale } = useI18n();
  const [openOwn, setOpenOwn] = useState(false);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : openOwn;
  const setOpen = (o: boolean) => (controlled ? !o && onClose?.() : setOpenOwn(o));
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (!open || url) return;
    let alive = true;
    setError(false);
    (async () => {
      const links = await api.listShareLinks(treeId);
      const whole = links.find((l) => l.scope === "whole_tree");
      const link = whole ?? (await api.createShareLink(treeId, { root_person: null }));
      if (alive) setUrl(shareUrl(link.token));
    })().catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [open, url, treeId]);

  useEffect(() => {
    if (!showQr || !url || qr) return;
    QRCode.toDataURL(url, { margin: 1, width: 360, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(null));
  }, [showQr, url, qr]);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt(t("sharebtn.copy"), url);
    }
  }

  const wa = url
    ? `https://wa.me/?text=${encodeURIComponent(t("sharebtn.waText", { familyTitle: familyTitle(treeName, locale), url }))}`
    : undefined;

  return (
    <>
      {!controlled && <button
        type="button"
        className={compact ? "icon-btn ghost" : ""}
        onClick={() => setOpen(true)}
        aria-label={t("sharebtn.title")}
        title={t("sharebtn.title")}
      >
        <Share2 size={16} />
        {!compact && <span className="hide-md">{t("tree.share")}</span>}
      </button>}
      {open && (
        <Modal title={t("sharebtn.title")} subtitle={t("sharebtn.sub")} onClose={() => setOpen(false)}>
          <div className="share-sheet">
            {error ? (
              <p className="error mb-0">{t("sharebtn.error")}</p>
            ) : !url ? (
              <p className="muted mb-0">{t("sharebtn.making")}</p>
            ) : (
              <>
                <code className="share-link-url share-sheet-url">{url}</code>
                <div className="share-sheet-actions">
                  <a className="btn primary" href={wa} target="_blank" rel="noopener noreferrer">
                    <WhatsAppGlyph /> {t("sharebtn.whatsapp")}
                  </a>
                  <button type="button" onClick={copy}>
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? t("sharebtn.copied") : t("sharebtn.copy")}
                  </button>
                </div>
                <div className="share-sheet-more">
                  <button type="button" className="link-btn text-sm" onClick={() => setShowQr((v) => !v)}>
                    <QrCode size={14} /> {showQr ? t("sharebtn.qrHide") : t("sharebtn.qrShow")}
                  </button>
                  <button
                    type="button"
                    className="link-btn text-sm"
                    onClick={() => {
                      setOpen(false);
                      onManage();
                    }}
                  >
                    <Settings2 size={14} /> {t("sharebtn.manage")}
                  </button>
                </div>
                {showQr && qr && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="big-code-qr share-sheet-qr" src={qr} alt={t("sharebtn.qrAlt")} width={220} height={220} />
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

/** WhatsApp's speech-bubble mark, drawn in currentColor. */
export function WhatsAppGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.83 9.83 0 0 0 12.04 2Zm5.8 14.1c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.92-4.66-4.1-.13-.18-1.1-1.47-1.1-2.8 0-1.33.7-1.99.95-2.26.24-.27.53-.34.71-.34h.51c.16 0 .38-.06.6.46.23.54.77 1.87.84 2 .07.14.11.3.02.48-.09.18-.14.29-.27.45-.14.16-.29.35-.41.47-.14.14-.28.28-.12.55.16.27.7 1.16 1.51 1.88 1.04.93 1.91 1.21 2.18 1.35.27.14.43.11.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.61-.14.25.09 1.58.75 1.85.88.27.14.45.2.52.32.07.11.07.66-.17 1.34Z" />
    </svg>
  );
}
