"use client";

import Link from "next/link";
import { Check, Clock, Copy, Printer, Truck, X, type LucideIcon } from "lucide-react";
import { copyText } from "@/components/billing/PatunganList";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import StatusPill from "@/components/ui/StatusPill";
import ErrorState from "@/components/ui/states/ErrorState";
import { useI18n } from "@/lib/i18n";
import type { PrintOrder } from "@/lib/types";

/** One word, one icon and one tone per status (07 Task 32, Paket frame 12): no two statuses share icon and word. */
const STATUS: Record<PrintOrder["status"], { tone: "pending" | "success" | "info"; icon: LucideIcon }> = {
  awaiting_payment: { tone: "pending", icon: Clock },
  paid: { tone: "success", icon: Check },
  in_production: { tone: "info", icon: Printer },
  shipped: { tone: "info", icon: Truck },
  cancelled: { tone: "info", icon: X },
};

export interface PrintOrdersProps {
  /** null while loading. */
  orders: PrintOrder[] | null;
  error: unknown;
  onRetry: () => void;
}

/** "Pesanan cetak Anda": the tree's old print orders, each with a word for its status; hidden without orders. */
export default function PrintOrders({ orders, error, onRetry }: PrintOrdersProps) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  if (error) return <ErrorState level="section" error={error} title={t("printorder.loadFailed")} onRetry={onRetry} />;
  if (!orders?.length) return null;
  return (
    <section className="card print-list" aria-labelledby="print-list-title">
      <h2 id="print-list-title" className="h2">{t("printorder.yourOrders")}</h2>
      <ul>
        {orders.map((o) => {
          const s = STATUS[o.status];
          const what = `${o.quantity}× ${t(`printorder.p.${o.product}`)}${o.city ? ` · ${o.city}` : ""}`;
          const word = o.status === "shipped" && o.tracking_number
            ? t("printorder.shippedWith", { nomor: o.tracking_number })
            : t(`printorder.s.${o.status}`);
          return (
            <li key={o.id} className="print-row">
              {o.status === "awaiting_payment" && o.order_id ? (
                <Link className="print-row-what" href={`/checkout/${o.order_id}`}>{what}</Link>
              ) : (
                <span className="print-row-what">{what}</span>
              )}
              <span className="print-row-status">
                <StatusPill status={s.tone} icon={s.icon}>{word}</StatusPill>
                {o.status === "shipped" && o.tracking_number && (
                  <Button variant="text" icon={Copy} aria-label={t("printorder.copyTracking")} onClick={async () => {
                    const ok = await copyText(o.tracking_number);
                    toast(ok ? { tone: "success", message: t("printorder.trackingCopied") } : { tone: "error", message: t("billing.copyFailed") });
                  }}>{t("billing.copy")}</Button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
