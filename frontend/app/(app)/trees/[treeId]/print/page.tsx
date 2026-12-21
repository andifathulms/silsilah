"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Package, Printer, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { byName } from "@/lib/people";
import { isAuthenticated } from "@/lib/auth";
import type { Catalog, Coparent, Person, PrintOrder, Relationship, Tree } from "@/lib/types";
import TreeScene from "@/components/tree-view/TreeScene";
import { K_BACA } from "@/components/tree-view/camera";
import { layoutRanks } from "@/lib/ranks";
import { computeTreeLayout, GEOMETRY_FULL } from "@/lib/tree-layout";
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

  // The interim tree (phase 07 builds the poster): TreeScene at FULL, scaled to fit .print-canvas (never above 1) when
  // that scale is at least 0.9; else at 100 % in a scrolling box, so names are never drawn small (§8.6, §12.5).
  const layout = useMemo(
    () => computeTreeLayout(people, rels, { geometry: GEOMETRY_FULL, ranks: layoutRanks({ people, relationships: rels, coparents }) }),
    [people, rels, coparents]
  );
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, []);
  const s = box && layout.width ? Math.min(1, box.w / layout.width, box.h / layout.height) : 1;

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

        <div className="print-canvas" ref={canvasRef}>
          {box && layout.nodes.length > 0 && (() => {
            const scene = (
              <TreeScene layout={layout} people={byId} relationships={rels} preset="full" locale={locale} privateMarks={canOrder} />
            );
            return s >= K_BACA ? (
              <div style={{ width: layout.width * s, height: layout.height * s, margin: "0 auto" }}>
                <div style={{ transform: `scale(${s})`, transformOrigin: "0 0" }}>{scene}</div>
              </div>
            ) : (
              <div style={{ position: "relative", overflow: "auto", width: box.w, height: box.h }}>{scene}</div>
            );
          })()}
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
