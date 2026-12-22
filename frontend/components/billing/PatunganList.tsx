"use client";

import { useState } from "react";
import { Ellipsis, Link2, MessageCircle, X } from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useFeedback } from "@/components/ui/Feedback";
import Menu, { MenuItem } from "@/components/ui/Menu";
import { humanizeError } from "@/lib/errors";
import { relative } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import { OWNER } from "@/lib/owner-values";
import { productLabel } from "@/lib/products";
import type { Patungan } from "@/lib/types";

/** Copies `text`; false when the browser refuses (the caller says so). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export const whatsappHref = (text: string, number = "") => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
export const patunganUrl = (token: string) => `${typeof window === "undefined" ? "" : window.location.origin}/pay/${token}`;

/** The family's WhatsApp message for a patungan (`billing.waText`). */
export function patunganMessage(p: Patungan, treeName: string, t: (k: string, v?: Record<string, string | number>) => string) {
  return t("billing.waText", { tree: treeName, raised: formatIDR(p.raised), target: formatIDR(p.target_amount), link: patunganUrl(p.token) });
}

/** "Patungan yang berjalan" (Paket frame 1): each open patungan with its progress, sharing and cancelling. */
export default function PatunganList({
  items,
  treeName,
  now,
  onCancel,
}: {
  items: Patungan[];
  treeName: string;
  now: Date | null;
  onCancel: (p: Patungan) => Promise<void>;
}) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [cancelling, setCancelling] = useState<Patungan | null>(null);
  const [busy, setBusy] = useState(false);

  async function cancel() {
    if (!cancelling) return;
    setBusy(true);
    try {
      await onCancel(cancelling);
      setCancelling(null);
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card patungan-card" aria-labelledby="patungan-title">
      <h2 id="patungan-title" className="h3">{t("billing.patunganOpen")}</h2>
      <ul className="patungan-items">
        {items.map((p) => {
          const label = productLabel(p.product, locale, p.product_name);
          const ratio = p.target_amount > 0 ? Math.min(1, p.raised / p.target_amount) : 0;
          const n = p.contributors.length;
          return (
            <li key={p.token} className="patungan-item">
              <p className="patungan-name">{t("billing.patunganOf", { product: label })}</p>
              <p className="num">{t("billing.raisedOf", { raised: formatIDR(p.raised), target: formatIDR(p.target_amount) })}</p>
              <span className="usage-track" role="meter" aria-label={t("pay.meter")} aria-valuemin={0} aria-valuemax={p.target_amount} aria-valuenow={p.raised}>
                <span className="usage-fill" style={{ transform: `scaleX(${ratio})` }} />
              </span>
              <p className="patungan-meta num">
                {t("billing.joined", { n })}
                {now && ` · ${t("billing.created", { when: relative(p.created_at, now, locale) })}`}
              </p>
              <div className="patungan-actions">
                <Button icon={MessageCircle} href={whatsappHref(patunganMessage(p, treeName, t))}>
                  {t("billing.shareWa")}
                </Button>
                <Button
                  variant="text"
                  icon={Link2}
                  onClick={async () => {
                    const ok = await copyText(patunganUrl(p.token));
                    toast(ok ? { tone: "success", message: t("billing.linkCopied") } : { tone: "error", message: t("billing.copyFailed") });
                  }}
                >
                  {t("billing.copyLink")}
                </Button>
                <Menu label={t("billing.patunganMenu", { product: label })} triggerClassName="icon-btn is-48" trigger={<Ellipsis className="icon" aria-hidden />}>
                  <MenuItem icon={<X className="icon" aria-hidden />} danger onSelect={() => setCancelling(p)}>
                    {t("billing.cancel")}
                  </MenuItem>
                </Menu>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={cancelling != null}
        title={t("billing.cancelTitle")}
        body={`${t("billing.cancelBody")} ${OWNER.refundPolicy[locale]}`}
        confirmLabel={t("billing.cancel")}
        danger
        disabled={busy}
        onConfirm={cancel}
        onCancel={() => setCancelling(null)}
      />
    </section>
  );
}
