"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Package, Printer, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { byName } from "@/lib/people";
import { isAuthenticated } from "@/lib/auth";
import type { Catalog, Coparent, Person, PrintOrder, Relationship, Tree } from "@/lib/types";
import TreeView from "@/components/tree-view/TreeView";
import { useI18n } from "@/lib/i18n";
import { dayLong, todayIso } from "@/lib/format";
import { formatIDR } from "@/lib/money";
import Logo from "@/components/Logo";
import Modal from "@/components/Modal";
import OrderPrintForm from "@/components/print/OrderPrintForm";

/** A print/PDF-friendly poster of the whole tree. Save it yourself via the
 *  browser's Print dialog. Ordering a printed poster/book shows only while the
 *  catalog offers prints (PRINTS_AVAILABLE in billing/plans.py).
 *  On the free plan the exported poster carries a light watermark. */
export default function PrintPage() {
  const params = useParams();
  const router = useRouter();
  const search = useSearchParams();
  const { t, locale } = useI18n();
  const treeId = Number(params.treeId);

  const [tree, setTree] = useState<Tree | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [rels, setRels] = useState<Relationship[]>([]);
  const [coparents, setCoparents] = useState<Coparent[]>([]);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [orders, setOrders] = useState<PrintOrder[]>([]);
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    Promise.all([
      api.getTree(treeId),
      api.getGraph(treeId),
    ]).then(([tr, graph]) => {
      setTree(tr);
      setPeople(byName(graph.people));
      setCoparents(graph.coparents);
      setRels(graph.relationships);
    });
    api.catalog().then(setCatalog).catch(() => {});
    api.listPrintOrders(treeId).then(setOrders).catch(() => setOrders([]));
  }, [treeId, router]);

  const today = dayLong(todayIso(), locale);

  const canOrder =
    (tree?.my_role === "owner" || tree?.my_role === "editor") &&
    !!catalog?.products.some((p) => p.kind === "print" && p.available);
  const watermark = tree ? !tree.entitlements?.hd_export : false;
  const justOrdered = search.get("ordered") === "1";

  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <button className="ghost" onClick={() => router.push(`/trees/${treeId}`)}>
          <ArrowLeft size={16} /> {t("print.back")}
        </button>
        <span className="muted text-sm hide-md">{t("print.tip")}</span>
        <div className="row gap-sm">
          <button onClick={() => window.print()}>
            <Printer size={16} /> <span className="hide-sm">{t("print.printSave")}</span>
          </button>
          {canOrder && (
            <button className="primary" onClick={() => setOrdering(true)}>
              <Package size={16} /> {t("printorder.cta")}
            </button>
          )}
        </div>
      </div>

      {(justOrdered || orders.length > 0 || watermark) && (
        <div className="print-notes no-print">
          {justOrdered && <p className="legacy-note mb-0">{t("printorder.thanks")}</p>}
          {watermark && (
            <p className="legacy-note mb-0">
              <Sparkles size={15} />
              <span>
                {t("printorder.watermarkNote")}{" "}
                <Link href={`/trees/${treeId}/billing`}>{t("billing.seePlans")}</Link>
              </span>
            </p>
          )}
          {orders.length > 0 && (
            <div className="card print-orders">
              <h2 className="card-title">{t("printorder.yourOrders")}</h2>
              <ul>
                {orders.map((o) => (
                  <li key={o.id}>
                    <span className="grow">
                      {o.quantity}× {t(`printorder.p.${o.product}`)}
                      <span className="muted text-xs"> · {o.city}{o.tracking_number ? ` · ${o.tracking_number}` : ""}</span>
                    </span>
                    <span className="num text-sm">{formatIDR(o.amount)}</span>
                    {o.status === "awaiting_payment" && o.order_id ? (
                      <Link href={`/checkout/${o.order_id}`} className="status-pill pending">{t(`printorder.s.${o.status}`)}</Link>
                    ) : (
                      <span className={`status-pill ${o.status === "shipped" ? "paid" : o.status === "cancelled" ? "failed" : "pending"}`}>
                        {t(`printorder.s.${o.status}`)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className={`print-sheet ${watermark ? "watermarked" : ""}`} data-watermark={t("printorder.watermark")}>
        <header className="print-head">
          <div className="eyebrow">{t("print.familyTree")}</div>
          <h1 className="print-title">{tree?.name ?? "…"}</h1>
          <div className="muted">{t("print.generated", { count: people.length, date: today })}</div>
        </header>

        <div className="print-canvas">
          <TreeView people={people} relationships={rels} chrome={false} coparents={coparents} privateMarks={canOrder} />
        </div>

        <footer className="print-foot muted row gap-xs">
          <Logo size={16} /> {t("print.madeWith")}
        </footer>
      </div>

      {ordering && catalog && (
        <Modal title={t("printorder.title")} subtitle={t("printorder.sub")} onClose={() => setOrdering(false)} size="lg">
          <OrderPrintForm treeId={treeId} products={catalog.products} onCancel={() => setOrdering(false)} />
        </Modal>
      )}
    </div>
  );
}
