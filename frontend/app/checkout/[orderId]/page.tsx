"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Clock, Copy, FlaskConical, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import type { PaymentStatus } from "@/lib/types";
import Logo from "@/components/Logo";
import LangToggle from "@/components/LangToggle";

/**
 * Where checkouts land. For Midtrans the customer pays on Midtrans' page and
 * returns to the plan page; this page serves manual (bank transfer / QRIS)
 * payments and development, and polls until the payment settles.
 */
export default function CheckoutPage() {
  const params = useParams();
  const orderId = String(params.orderId);
  const { t } = useI18n();
  const [p, setP] = useState<PaymentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setP(await api.paymentStatus(orderId));
    } catch (err) {
      setError(humanizeError(err, t));
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  // Poll while pending so a webhook / admin confirmation shows up by itself.
  useEffect(() => {
    if (p?.status !== "pending") return;
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
  }, [p?.status, load]);

  async function simulate(result: "paid" | "failed") {
    setBusy(true);
    try {
      await api.simulatePayment(orderId, result);
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="center-page">
      <header className="center-head">
        <Link href="/" className="brand brand-compact" aria-label="Jejak Silsilah"><Logo size={22} /> Jejak Silsilah</Link>
        <LangToggle />
      </header>
      <main className="card checkout-card">
        {error ? (
          <p className="error mb-0">{error}</p>
        ) : !p ? (
          <p className="muted mb-0">{t("common.loading")}</p>
        ) : (
          <>
            <div className={`checkout-state ${p.status}`}>
              {p.status === "paid" ? <CheckCircle2 size={28} /> : p.status === "pending" ? <Clock size={28} /> : <XCircle size={28} />}
              <div>
                <h1 className="checkout-title">
                  {p.status === "paid" ? t("checkout.paid") : p.status === "pending" ? t("checkout.pending") : t("checkout.failed")}
                </h1>
                <p className="muted mb-0">
                  {p.status === "paid" ? t("checkout.paidSub") : p.status === "pending" ? t("checkout.pendingSub") : t("checkout.failedSub")}
                </p>
              </div>
            </div>

            <dl className="checkout-dl">
              <dt>{p.tree_name}</dt>
              <dd>{p.description}</dd>
              <dt>{t("checkout.amount")}</dt>
              <dd className="checkout-amount num">{formatIDR(p.amount)}</dd>
              <dt>{t("checkout.order")}</dt>
              <dd className="row gap-xs">
                <code className="order-id">{p.order_id}</code>
                <button
                  className="icon-btn sm ghost"
                  aria-label={t("billing.copyLink")}
                  onClick={() => navigator.clipboard?.writeText(p.order_id).catch(() => {})}
                >
                  <Copy size={14} />
                </button>
              </dd>
            </dl>

            {p.status === "pending" && p.bank_transfer && (
              <div className="legacy-note">
                <div>
                  <strong>{t("checkout.bank")}</strong>
                  <p className="mb-0">{p.bank_transfer}</p>
                </div>
              </div>
            )}

            {p.status === "pending" && p.can_simulate && (
              <div className="dev-box">
                <div className="row gap-xs"><FlaskConical size={15} /><strong>{t("checkout.devTitle")}</strong></div>
                <p className="muted text-sm">{t("checkout.devSub")}</p>
                <div className="row gap-sm wrap">
                  <button className="primary" disabled={busy} onClick={() => simulate("paid")}>{t("checkout.simPaid")}</button>
                  <button disabled={busy} onClick={() => simulate("failed")}>{t("checkout.simFailed")}</button>
                </div>
              </div>
            )}

            {p.status !== "pending" && (
              <Link href={p.return_path} className="btn primary full">{t("checkout.back")}</Link>
            )}
          </>
        )}
      </main>
    </div>
  );
}
