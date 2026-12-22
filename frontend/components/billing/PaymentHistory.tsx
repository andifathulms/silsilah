"use client";

import Link from "next/link";
import { Copy } from "lucide-react";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import StatusPill from "@/components/ui/StatusPill";
import { dayLong, todayIso } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import { productLabel } from "@/lib/products";
import type { PaymentRecord } from "@/lib/types";
import { copyText } from "./PatunganList";

const PILL = { paid: "success", pending: "pending", failed: "info", expired: "info" } as const;

/** "Riwayat pembayaran" (Paket frame 1): a table from 760, a list below (the same rows, restyled). */
export default function PaymentHistory({ payments }: { payments: PaymentRecord[] }) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();

  function describe(p: PaymentRecord) {
    if (p.kind === "contribution") return t("billing.fromContribution", { name: p.payer_name });
    const name = productLabel(p.product, locale, p.description);
    const count = p.kind === "print" ? /^(\d+)×\s/.exec(p.description)?.[1] : undefined;
    const words = count ? `${count}× ${name}` : name;
    return p.amount === 0 ? `${words} · ${t("billing.gift")}` : words;
  }

  return (
    <section className="billing-history" aria-labelledby="history-title">
      <h2 id="history-title" className="h3">{t("billing.history")}</h2>
      {payments.length === 0 ? (
        <p className="billing-empty">{t("billing.noHistory")}</p>
      ) : (
        <table className="history-table">
          <thead>
            <tr>
              <th scope="col">{t("billing.col.date")}</th>
              <th scope="col">{t("billing.col.what")}</th>
              <th scope="col" className="is-amount">{t("billing.col.amount")}</th>
              <th scope="col">{t("billing.col.status")}</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => {
              const pill = <StatusPill status={PILL[p.status]}>{t(`billing.status.${p.status}`)}</StatusPill>;
              return (
                <tr key={p.order_id}>
                  <td className="is-date num">{dayLong(todayIso(new Date(p.paid_at ?? p.created_at)), locale)}</td>
                  <td className="is-what">
                    <span className="history-what">{describe(p)}</span>
                    <span className="history-id">
                      <span className="num">{p.order_id}</span>
                      <Button
                        variant="text"
                        size={40}
                        icon={Copy}
                        aria-label={t("billing.copyOrderLabel")}
                        onClick={async () => {
                          const ok = await copyText(p.order_id);
                          toast(ok ? { tone: "success", message: t("billing.orderCopied") } : { tone: "error", message: t("billing.copyFailed") });
                        }}
                      >
                        {t("billing.copy")}
                      </Button>
                    </span>
                  </td>
                  <td className="is-amount num">{formatIDR(p.amount)}</td>
                  <td className="is-status">
                    {p.status === "pending" ? (
                      <Link href={`/checkout/${p.order_id}`} className="history-pay" aria-label={`${t(`billing.status.${p.status}`)}, ${p.order_id}`}>
                        {pill}
                      </Link>
                    ) : (
                      pill
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
