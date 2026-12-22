"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, Info, MessageCircle, Users } from "lucide-react";
import SiteHeader from "@/components/chrome/SiteHeader";
import PatunganDialog from "@/components/billing/PatunganDialog";
import PatunganList, { whatsappHref } from "@/components/billing/PatunganList";
import PaymentHistory from "@/components/billing/PaymentHistory";
import PlanCompare, { familyOf, type PlanFamily } from "@/components/billing/PlanCompare";
import { meterState } from "@/components/billing/PlanMeter";
import { tellOwnerHref } from "@/components/billing/UpgradeSheet";
import UsageCard from "@/components/billing/UsageCard";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import PageHeader from "@/components/ui/PageHeader";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import TreeState from "@/components/ui/states/TreeState";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { priceVars } from "@/lib/prices";
import type { Catalog, Product, Tree, TreeBilling } from "@/lib/types";

type Cycle = "year" | "month";

/** Paket & pembayaran (07 Task 18, Paket frames 1, 2, 4, 5): what the tree has and uses, the plans, patungan and the
 *  history for the owner; for everyone else the same plan and table without buttons, and a way to reach the owner. */
export default function BillingPage() {
  const { treeId: raw } = useParams<{ treeId: string }>();
  const treeId = Number(raw);
  const router = useRouter();
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [tree, setTree] = useState<Tree | null>(null);
  const [billing, setBilling] = useState<TreeBilling | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [cycle, setCycle] = useState<Cycle>("year");
  const [size, setSize] = useState("paguyuban_500_year");
  const [busy, setBusy] = useState<string | null>(null);
  const [split, setSplit] = useState<Product | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [tr, b, c] = await Promise.all([api.getTree(treeId), api.treeBilling(treeId), api.catalog()]);
      setTree(tr);
      setBilling(b);
      setCatalog(c);
      if (b.plan.code.startsWith("paguyuban")) setSize(`${b.plan.code}_year`);
    } catch (err) {
      setError(err);
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}/billing`);
      return;
    }
    setNow(new Date());
    void load();
  }, [load, router, treeId]);

  // "Patungan keluarga" in the plan sheet lands here with ?split=1: the owner's dialog for Keluarga, at once.
  useEffect(() => {
    if (!catalog || !billing?.is_owner) return;
    if (new URLSearchParams(window.location.search).get("split") !== "1") return;
    setSplit(catalog.products.find((p) => p.code === "keluarga_year") ?? null);
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, [catalog, billing]);

  async function pay(code: string) {
    setBusy(code);
    try {
      const { redirect_url } = await api.checkout(treeId, code);
      window.location.href = redirect_url;
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
      setBusy(null);
    }
  }

  const back = tree ? { label: tree.name, href: `/trees/${treeId}` } : { label: t("nav.myTrees"), href: "/trees" };

  if (error) {
    return (
      <>
        <SiteHeader variant="app" back={back} />
        <main className="page-content app-page">
          <TreeState error={error} title={t("billing.loadFailed")} onRetry={() => void load()} />
        </main>
      </>
    );
  }
  if (!tree || !billing || !catalog) {
    return (
      <>
        <SiteHeader variant="app" back={back} />
        <main className="page-content app-page billing">
          <SkeletonScreen>
            <div className="billing-skeleton">
              <Skeleton width={280} height={38} />
              <Skeleton height={232} />
              <div className="plans">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} height={520} />
                ))}
              </div>
            </div>
          </SkeletonScreen>
        </main>
      </>
    );
  }

  const owner = billing.is_owner;
  const current = billing.plan.code;
  const product = (code: string) => catalog.products.find((p) => p.code === code) ?? null;
  const keluarga = product(cycle === "year" ? "keluarga_year" : "keluarga_month");
  const pag = product(size);
  const ent = billing.entitlements;
  const limited = [
    [billing.usage.people, ent.max_people],
    [tree.generation_count ?? 0, ent.max_generations],
    [billing.usage.storage_bytes, ent.storage_mb * 1024 * 1024],
  ].some(([used, max]) => max != null && max > 0 && meterState(used as number, max) !== "ok");
  // The product the expiry notice renews: the one last paid for, else the plan's yearly product.
  const lastPaid = billing.payments?.find((p) => p.kind === "plan" && p.status === "paid" && product(p.product)?.plan === current);
  const renewCode = lastPaid?.product ?? catalog.products.find((p) => p.kind === "plan" && p.plan === current && p.days === 365)?.code;

  const split_ = (p: Product | null) =>
    p && (
      <Button variant="text" icon={Users} disabled={busy != null} onClick={() => setSplit(p)}>
        {t("billing.split")}
      </Button>
    );
  const payButton = (p: Product | null, opts: { filled?: boolean; renew?: boolean; reason?: string }) =>
    p && (
      <Button
        variant={opts.filled && !opts.reason ? "filled" : "outline"}
        loading={busy === p.code}
        disabled={!!opts.reason || (busy != null && busy !== p.code)}
        reason={opts.reason}
        onClick={() => void pay(p.code)}
      >
        {t(opts.renew ? "billing.renew" : "billing.payNow")}
      </Button>
    );

  const actions = (family: PlanFamily) => {
    if (!owner) return null;
    if (family === "keluarga") {
      if (current === "warisan") return payButton(keluarga, { reason: t("billing.hasWarisan") });
      return (
        <>
          {payButton(keluarga, { filled: true, renew: current === "keluarga" })}
          {split_(keluarga)}
        </>
      );
    }
    if (family === "warisan") {
      if (current === "warisan") return null;
      const w = product("warisan");
      if (catalog.warisan_left <= 0) return payButton(w, { reason: t("billing.soldOutReason") });
      return (
        <>
          {payButton(w, {})}
          {split_(w)}
        </>
      );
    }
    if (family === "paguyuban") {
      const wa = catalog.contact_whatsapp;
      return (
        <>
          {payButton(pag, { renew: pag?.plan === current })}
          {split_(pag)}
          {wa && (
            <Button variant="text" icon={MessageCircle} href={whatsappHref(t("billing.askWa", { tree: tree.name }), wa)}>
              {t("billing.askFirst")}
            </Button>
          )}
        </>
      );
    }
    return null;
  };

  const saving = priceVars(catalog, locale).yearSavingPct;
  const choose = (
    <section className="billing-choose" aria-labelledby="choose-title">
      <div className="billing-choose-head">
        <h2 id="choose-title" className="h2">{t("billing.choose")}</h2>
        <SegmentedControl
          label={t("billing.cycle")}
          value={cycle}
          onChange={setCycle}
          options={[
            { value: "year", label: t("billing.yearlySave", { pct: saving }) },
            { value: "month", label: t("billing.monthly") },
          ]}
        />
      </div>
      <PlanCompare
        catalog={catalog}
        locale={locale}
        context="billing"
        current={{ plan: current, isOwner: owner }}
        cycle={cycle}
        size={size}
        onSize={setSize}
        warisanLeft={catalog.warisan_left}
        actions={actions}
      />
    </section>
  );

  return (
    <>
      <SiteHeader variant="app" back={back} />
      <main className="page-content app-page billing">
        <Breadcrumbs items={[{ label: t("nav.myTrees"), href: "/trees" }, { label: tree.name, href: `/trees/${treeId}` }, { label: t("billing.title") }]} />
        <PageHeader title={t("billing.title")} subtitle={t("billing.lede")} />
        {!owner && (
          <div className="billing-notice" role="note">
            <Info className="icon" aria-hidden />
            <p>{t("upgrade.ownerOnly")}</p>
            <div className="billing-notice-actions">
              <Button icon={MessageCircle} href={tellOwnerHref(t, tree, billing.plan.name, limited)}>
                {t("upgrade.tellOwner")}
              </Button>
              {billing.open_patungan && <Button href={`/pay/${billing.open_patungan}`}>{t("upgrade.join")}</Button>}
            </div>
          </div>
        )}
        <UsageCard
          billing={billing}
          generations={tree.generation_count ?? null}
          now={now}
          onRenew={owner && renewCode ? () => void pay(renewCode) : undefined}
          renewBusy={busy === renewCode}
        />
        {owner && (billing.patungan?.length ?? 0) > 0 && (
          <PatunganList
            items={billing.patungan!}
            treeName={tree.name}
            now={now}
            onCancel={async (p) => {
              await api.cancelPatungan(p.token);
              await load();
            }}
          />
        )}
        {choose}
        {owner && (
          <>
            <p className="billing-free">
              <Check className="icon" aria-hidden />
              <span>{t("billing.alwaysFree")}</span>
            </p>
            <PaymentHistory payments={billing.payments ?? []} />
          </>
        )}
      </main>
      <PatunganDialog
        product={split}
        treeId={treeId}
        treeName={tree.name}
        min={catalog.min_contribution}
        onClose={() => setSplit(null)}
        onCreated={() => void load()}
      />
    </>
  );
}
