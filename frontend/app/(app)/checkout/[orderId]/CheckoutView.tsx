"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Clock, FlaskConical, Info, MessageCircle } from "lucide-react";
import CopyRow from "@/components/billing/CopyRow";
import { whatsappHref } from "@/components/billing/PatunganList";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import StateScreen from "@/components/ui/states/StateScreen";
import { ApiError, api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import { productLabel } from "@/lib/products";
import type { PaymentStatus } from "@/lib/types";

const POLL_MS = 4000;

/** The checkout (07 Task 20, Paket frame 7): where it stands, what is paid for, and for a manual transfer every
 *  detail with its own copy button. Polls every 4 s while pending and the tab is visible, and on focus. */
export default function CheckoutView({ orderId, initial }: { orderId: string; initial: PaymentStatus | null }) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [p, setP] = useState<PaymentStatus | null>(initial);
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [pollFailed, setPollFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setP(await api.paymentStatus(orderId));
      setPollFailed(false);
      setLoadError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setMissing(true);
      else {
        setPollFailed(true);
        setLoadError(err);
      }
    }
  }, [orderId]);

  useEffect(() => {
    if (!initial) void load();
  }, [initial, load]);

  const pending = p?.status === "pending";
  useEffect(() => {
    if (!pending) return;
    const tick = () => {
      if (document.visibilityState === "visible") void load();
    };
    const id = setInterval(tick, POLL_MS);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, [pending, load]);

  async function simulate(result: "paid" | "failed") {
    setBusy(true);
    try {
      await api.simulatePayment(orderId, result);
      await load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  if (missing) {
    return (
      <main className="page-narrow checkout-page">
        <StateScreen
          icon={Info}
          title={t("checkout.notFoundTitle")}
          body={t("checkout.notFoundBody")}
          actions={<Button variant="filled" href="/trees">{t("checkout.toTrees")}</Button>}
        />
      </main>
    );
  }
  if (!p) {
    if (loadError) {
      return (
        <main className="page-narrow checkout-page">
          <StateScreen
            icon={Info}
            title={t("checkout.loadFailed")}
            body={humanizeError(loadError, t)}
            actions={<Button variant="filled" onClick={() => void load()}>{t("common.retry")}</Button>}
          />
        </main>
      );
    }
    return (
      <main className="page-narrow checkout-page" aria-busy="true">
        <SkeletonScreen>
          <Skeleton width={48} height={48} />
          <Skeleton width={260} height={34} />
          <Skeleton height={200} />
        </SkeletonScreen>
      </main>
    );
  }

  const product = productLabel(p.product, locale, p.description);
  const what = p.kind === "contribution" ? t("billing.fromContribution", { name: product }) : product;
  const amount = formatIDR(p.amount);
  const digits = String(Math.round(p.amount));
  const failed = p.status === "failed" || p.status === "expired";
  const head = pending
    ? { tone: "pending", Icon: Clock, title: t("checkout.pending"), body: t("checkout.pendingSub") }
    : p.status === "paid"
      ? { tone: "success", Icon: Check, title: t("checkout.paid"), body: t(`checkout.paidSub.${p.kind}`) }
      : { tone: "info", Icon: Info, title: t("checkout.failed"), body: t("checkout.failedSub") };
  const action =
    p.status === "paid"
      ? p.kind === "plan"
        ? { label: t("checkout.openTree"), href: p.return_path.replace(/\/billing$/, "") }
        : { label: t(p.kind === "contribution" ? "checkout.seePatungan" : "checkout.seeOrder"), href: p.return_path }
      : failed
        ? { label: t("checkout.retry"), href: p.return_path }
        : null;

  const m = p.manual;
  const manual = pending && p.provider === "manual";
  const hasDetails = !!(m.bank || m.account_number || m.qris_url);
  const wa = m.whatsapp ? whatsappHref(t("checkout.waText", { amount, order: p.order_id, tree: p.tree_name }), m.whatsapp) : null;

  return (
    <main className="page-narrow checkout-page">
      <header className="checkout-head">
        <span className={`state-square is-${head.tone}`}>
          <head.Icon className="icon icon-24" aria-hidden />
        </span>
        <h1>{head.title}</h1>
        <p>{head.body}</p>
        {pending && (
          <p className="checkout-checking" role="status">
            <span className="checkout-dot" aria-hidden="true" />
            {pollFailed ? t("checkout.pollFailed") : t("checkout.checking")}
          </p>
        )}
        {action && (
          <Button variant="filled" href={action.href}>
            {action.label}
          </Button>
        )}
      </header>

      <section className="card checkout-card" aria-labelledby="checkout-details">
        <h2 id="checkout-details" className="h3">{t("checkout.details")}</h2>
        <div className="checkout-what">
          <p className="checkout-tree">{p.tree_name}</p>
          <p>{what}</p>
        </div>
        <dl className="copy-rows">
          <CopyRow label={t("checkout.amount")} value={amount} copy={digits} button={t("checkout.copyAmount")} />
          <CopyRow label={t("checkout.order")} value={p.order_id} copy={p.order_id} />
        </dl>
      </section>

      {manual && (
        <section className="card checkout-card" aria-labelledby="checkout-how">
          <h2 id="checkout-how" className="h3">{t("checkout.how")}</h2>
          {hasDetails ? (
            <>
              <dl className="copy-rows">
                {m.bank && <CopyRow label={t("checkout.bankName")} value={m.bank} />}
                {m.account_number && <CopyRow label={t("checkout.accountNumber")} value={m.account_number} copy={m.account_number} />}
                {m.holder && <CopyRow label={t("checkout.holder")} value={m.holder} />}
                <CopyRow label={t("checkout.exactAmount")} value={amount} copy={digits} />
                <CopyRow label={t("checkout.reference")} value={p.order_id} copy={p.order_id} />
              </dl>
              {m.qris_url && (
                // A QR code from the owner's settings: a plain image, never resized by Next.
                <img className="checkout-qris" src={m.qris_url} alt={t("checkout.qris")} width={240} height={240} />
              )}
            </>
          ) : (
            <p className="checkout-missing">{t("checkout.noDetails")}</p>
          )}
          {p.bank_transfer && <p className="checkout-note">{p.bank_transfer}</p>}
          {wa && (
            <div className="checkout-done">
              <p className="checkout-done-title">{t("checkout.sent")}</p>
              <Button icon={MessageCircle} href={wa}>
                {t("checkout.tellUs")}
              </Button>
            </div>
          )}
        </section>
      )}

      {pending && p.can_simulate && (
        <section className="card checkout-dev" aria-labelledby="checkout-dev">
          <h2 id="checkout-dev" className="h3 checkout-dev-title">
            <FlaskConical className="icon" aria-hidden />
            {t("checkout.devTitle")}
          </h2>
          <p>{t("checkout.devSub")}</p>
          <div className="checkout-dev-actions">
            <Button disabled={busy} onClick={() => void simulate("paid")}>{t("checkout.simPaid")}</Button>
            <Button disabled={busy} onClick={() => void simulate("failed")}>{t("checkout.simFailed")}</Button>
          </div>
        </section>
      )}

      <Button variant="text" icon={ArrowLeft} href={p.return_path}>
        {t("checkout.back")}
      </Button>
    </main>
  );
}
