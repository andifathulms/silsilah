"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import SiteHeader from "@/components/chrome/SiteHeader";
import PosterStudio from "@/components/print/PosterStudio";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/states/EmptyState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import TreeState from "@/components/ui/states/TreeState";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { PrintOrder, ShareLink, Tree, TreeGraph } from "@/lib/types";

/** Poster pohon keluarga (07 Task 30, Paket frame 8): choose what is on the poster and how big, see the exact paper,
 *  and save a PDF to print yourself (DECISIONS §12.19: prints are not sold). */
export default function PrintPage() {
  const { treeId: raw } = useParams<{ treeId: string }>();
  const treeId = Number(raw);
  const router = useRouter();
  const { t } = useI18n();
  const [data, setData] = useState<{ tree: Tree; graph: TreeGraph; links: ShareLink[] } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [orders, setOrders] = useState<PrintOrder[] | null>(null);
  const [ordersError, setOrdersError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [tree, graph] = await Promise.all([api.getTree(treeId), api.getGraph(treeId)]);
      // Share links: owner and Kontributor only (the QR code points to a whole-tree link).
      const writer = tree.my_role === "owner" || tree.my_role === "editor";
      const links = writer ? await api.listShareLinks(treeId) : [];
      setData({ tree, graph, links });
    } catch (err) {
      setError(err);
    }
  }, [treeId]);

  // Old print orders: their own section, so a failure never blanks the studio.
  const loadOrders = useCallback(async () => {
    setOrdersError(null);
    try {
      setOrders(await api.listPrintOrders(treeId));
    } catch (err) {
      setOrdersError(err);
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}/print`);
      return;
    }
    void load();
    void loadOrders();
  }, [load, loadOrders, router, treeId]);

  const tree = data?.tree ?? null;
  const back = tree ? { label: tree.name, href: `/trees/${treeId}` } : { label: t("nav.myTrees"), href: "/trees" };
  const crumbs = tree && (
    <Breadcrumbs items={[{ label: t("nav.myTrees"), href: "/trees" }, { label: tree.name, href: `/trees/${treeId}` }, { label: t("poster.crumb") }]} />
  );

  let body: React.ReactNode;
  if (error) body = <TreeState error={error} title={t("poster.loadFailed")} onRetry={() => void load()} />;
  else if (!data)
    body = (
      <SkeletonScreen>
        <div className="poster-skeleton">
          <Skeleton width={320} height={38} />
          <div className="poster-skeleton-row">
            <div className="poster-skeleton-side"><Skeleton height={640} radius="md" /></div>
            <div className="poster-skeleton-paper"><Skeleton height="100%" radius="lg" /></div>
          </div>
        </div>
      </SkeletonScreen>
    );
  else if (!data.graph.people.length)
    body = (
      <EmptyState title={t("poster.empty")} body=""
        action={<Button href={`/trees/${treeId}`}>{t("poster.openTree")}</Button>} />
    );
  else
    body = (
      <PosterStudio tree={data.tree} people={data.graph.people} relationships={data.graph.relationships}
        coparents={data.graph.coparents} links={data.links} orders={orders} ordersError={ordersError}
        onRetryOrders={() => void loadOrders()} />
    );

  return (
    <>
      <SiteHeader variant="app" back={back} />
      <main className="page-content app-page poster-page">
        {crumbs}
        {body}
      </main>
    </>
  );
}
