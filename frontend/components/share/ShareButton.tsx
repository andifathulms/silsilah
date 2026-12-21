"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Info, MessageCircle, QrCode, Settings2, Share2 } from "lucide-react";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import Skeleton from "@/components/ui/states/Skeleton";
import { api } from "@/lib/api";
import { API_BASE } from "@/lib/api-base";
import { familyTitle } from "@/lib/family-title";
import { useI18n } from "@/lib/i18n";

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

/** The card WhatsApp shows: the share page's og:image (05 Task 16 names it "kartu"). */
const cardPath = (token: string) => `/share/${token}/opengraph-image/kartu`;

/**
 * "Bagikan" (05 Task 21): the tree's whole-tree link (made the first time), the card the family will see in WhatsApp,
 * WhatsApp, copy and a QR code. Branch links and revoking stay in the link manager.
 */
export default function ShareButton({ treeId, treeName, onManage, compact, open: openProp, onClose }: Props) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [openOwn, setOpenOwn] = useState(false);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : openOwn;
  const setOpen = (o: boolean) => (controlled ? !o && onClose?.() : setOpenOwn(o));
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [qr, setQr] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [card, setCard] = useState<"loading" | "shown" | "failed">("loading");
  const [alt, setAlt] = useState("");

  useEffect(() => {
    if (!open || token) return;
    let alive = true;
    setError(false);
    (async () => {
      const links = await api.listShareLinks(treeId);
      const whole = links.find((l) => l.scope === "whole_tree");
      const link = whole ?? (await api.createShareLink(treeId, { root_person: null }));
      if (alive) setToken(link.token);
    })().catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [open, token, treeId, attempt]);

  // The card's words, as og:image:alt says them (05 Task 16).
  useEffect(() => {
    if (!token) return;
    let alive = true;
    fetch(`${API_BASE}/share/${token}/summary/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s: { people: number; generations: number } | null) => {
        if (alive && s) setAlt(t("sharebtn.previewAlt", { familyTitle: familyTitle(treeName, locale), people: s.people, gens: s.generations }));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [token, treeName, locale, t]);

  const url = token ? shareUrl(token) : null;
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
      toast({ message: t("spub.copied"), tone: "success" });
    } catch {
      window.prompt(t("sharebtn.copy"), url);
    }
  }

  const wa = url ? `https://wa.me/?text=${encodeURIComponent(t("sharebtn.waText", { familyTitle: familyTitle(treeName, locale), url }))}` : undefined;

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
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("sharebtn.title")}
        width={560}
        footer={
          url && (
            <>
              <button type="button" className="btn" onClick={() => void copy()}>
                <Copy className="icon" aria-hidden />
                {t("sharebtn.copy")}
              </button>
              <a className="btn btn-filled" href={wa} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="icon" aria-hidden />
                {t("sharebtn.whatsapp")}
              </a>
            </>
          )
        }
      >
        <div className="sharebtn" aria-busy={!url && !error ? true : undefined}>
          <p className="sharebtn-sub">{t("sharebtn.sub")}</p>
          {error ? (
            <div className="outcome" role="alert">
              <Info size={20} aria-hidden />
              <div>
                <p>{t("sharebtn.error")}</p>
                <button type="button" className="btn" onClick={() => { setError(false); setAttempt((n) => n + 1); }}>{t("common.retry")}</button>
              </div>
            </div>
          ) : !token ? (
            <>
              <Skeleton width={200} height={14} />
              <div className="sharebtn-frame"><Skeleton height="100%" radius="md" /></div>
              <Skeleton height={48} radius="md" />
            </>
          ) : (
            <>
              {card !== "failed" && (
                <figure className="sharebtn-card">
                  <figcaption>{t("sharebtn.preview")}</figcaption>
                  <div className="sharebtn-frame">
                    {card === "loading" && <Skeleton height="100%" radius="md" />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cardPath(token)}
                      width={1200}
                      height={630}
                      alt={alt || familyTitle(treeName, locale)}
                      onLoad={() => setCard("shown")}
                      onError={() => setCard("failed")}
                      className={card === "loading" ? "is-loading" : undefined}
                    />
                  </div>
                </figure>
              )}
              <Input readOnly value={url ?? ""} aria-label={t("sharebtn.address")} onFocus={(e) => e.currentTarget.select()} />
              <div className="sharebtn-more">
                <button type="button" className="btn btn-text" onClick={() => setShowQr((v) => !v)}>
                  <QrCode className="icon" aria-hidden />
                  {showQr ? t("sharebtn.qrHide") : t("sharebtn.qrShow")}
                </button>
                <button
                  type="button"
                  className="btn btn-text"
                  onClick={() => {
                    setOpen(false);
                    onManage();
                  }}
                >
                  <Settings2 className="icon" aria-hidden />
                  {t("sharebtn.manage")}
                </button>
              </div>
              {showQr && qr && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="sharebtn-qr" src={qr} alt={t("sharebtn.qrAlt")} width={220} height={220} />
              )}
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
