"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, QrCode, Settings2, Share2 } from "lucide-react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { familyTitle } from "@/lib/family-title";
import Modal from "@/components/Modal";
import WhatsAppGlyph from "./WhatsAppGlyph";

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

