"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CalendarPlus, Info, MessageCircle } from "lucide-react";
import SiteHeader from "@/components/chrome/SiteHeader";
import { tellOwnerHref } from "@/components/billing/UpgradeSheet";
import ReunionCard from "@/components/reunions/ReunionCard";
import ReunionForm from "@/components/reunions/ReunionForm";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import PageHeader from "@/components/ui/PageHeader";
import EmptyState from "@/components/ui/states/EmptyState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import TreeState from "@/components/ui/states/TreeState";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { chip } from "@/lib/reunion";
import type { Reunion, Tree } from "@/lib/types";

type List = { upcoming: Reunion[]; past: Reunion[] };

/** Reuni (09 Task 15, spec-pages §1.9): coming reunions with one answer each, the past ones, and the plan's lock. */
export default function ReunionsPage() {
  const { treeId: raw } = useParams<{ treeId: string }>();
  const treeId = Number(raw);
  const router = useRouter();
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const [tree, setTree] = useState<Tree | null>(null);
  const [data, setData] = useState<List | null>(null);
  const [error, setError] = useState<unknown>(null);
  /** The form: closed, a new reunion, or the one being changed. */
  const [form, setForm] = useState<{ editing: Reunion | null } | null>(null);
  const scrolled = useRef(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [tr, list] = await Promise.all([api.getTree(treeId), api.listReunions(treeId)]);
      setTree(tr);
      setData(list);
    } catch (err) {
      setError(err);
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}/reunions`);
      return;
    }
    void load();
  }, [load, router, treeId]);

  // "#r12" in the address (the WhatsApp link): that card, once the list is drawn. No highlight, no motion.
  useEffect(() => {
    if (!data || scrolled.current) return;
    scrolled.current = true;
    const m = /^#r(\d+)$/.exec(window.location.hash);
    if (m) document.getElementById(`r${m[1]}`)?.scrollIntoView({ block: "start" });
  }, [data]);

  function replace(r: Reunion) {
    setData((d) => (d ? { upcoming: d.upcoming.map((x) => (x.id === r.id ? r : x)), past: d.past.map((x) => (x.id === r.id ? r : x)) } : d));
  }

  async function remove(r: Reunion) {
    const ok = await confirm({
      title: t("reunion.deleteTitle", { title: r.title }),
      body: t("reunion.deleteBody"),
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteReunion(treeId, r.id);
      toast({ message: t("feedback.eventDeleted", { title: r.title }) });
      await load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  async function save(body: Partial<Reunion>) {
    const editing = form?.editing;
    if (editing) await api.updateReunion(treeId, editing.id, body);
    else await api.createReunion(treeId, body);
    setForm(null);
    await load();
  }

  const back = tree ? { label: tree.name, href: `/trees/${treeId}` } : { label: t("nav.myTrees"), href: "/trees" };

  if (error) {
    return (
      <>
        <SiteHeader variant="app" back={back} />
        <main className="page-content app-page">
          <TreeState error={error} title={t("reunion.error")} onRetry={() => void load()} />
        </main>
      </>
    );
  }
  if (!tree || !data) {
    return (
      <>
        <SiteHeader variant="app" back={back} />
        <main className="page-content app-page rn-page">
          <SkeletonScreen>
            <div className="rn-skeleton">
              <Skeleton width={200} height={38} />
              {[0, 1].map((i) => (
                <div key={i} className="card rn-skel-card">
                  <Skeleton width={64} height={64} radius="md" />
                  <div className="rn-skel-lines">
                    <Skeleton width="60%" height={30} />
                    <Skeleton width="40%" height={24} />
                    <Skeleton height={48} radius="md" />
                  </div>
                </div>
              ))}
            </div>
          </SkeletonScreen>
        </main>
      </>
    );
  }

  const owner = tree.my_role === "owner";
  const canEdit = owner || tree.my_role === "editor";
  const hasPlan = !!tree.entitlements?.reunions;
  const none = data.upcoming.length === 0 && data.past.length === 0;

  let upcoming: React.ReactNode;
  if (!hasPlan && none) {
    upcoming = (
      <EmptyState
        title={t("reunion.upsellTitle")}
        body={t("reunion.upsellText")}
        action={
          owner ? (
            <Button variant="filled" href={`/trees/${treeId}/billing`}>{t("billing.seePlans")}</Button>
          ) : (
            <Button icon={MessageCircle} href={tellOwnerHref(t, tree, tree.plan?.name ?? "", true, "reunion.waUpgrade")}>{t("upgrade.tellOwner")}</Button>
          )
        }
      />
    );
  } else if (data.upcoming.length === 0) {
    upcoming = <EmptyState title={t("reunion.emptyTitle")} body={canEdit && hasPlan ? t("reunion.emptyText") : t("reunion.emptyViewer")} />;
  } else {
    upcoming = (
      <div className="rn-list">
        {data.upcoming.map((r) => (
          <ReunionCard
            key={r.id}
            treeId={treeId}
            reunion={r}
            canEdit={canEdit}
            onChange={replace}
            onEdit={() => setForm({ editing: r })}
            onDelete={() => void remove(r)}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <SiteHeader variant="app" back={back} />
      <main className="page-content app-page rn-page">
        <Breadcrumbs items={[{ label: t("nav.myTrees"), href: "/trees" }, { label: tree.name, href: `/trees/${treeId}` }, { label: t("reunion.title") }]} />
        <PageHeader
          title={t("reunion.title")}
          subtitle={t("reunion.sub")}
          actions={canEdit && hasPlan && (
            <Button variant="filled" icon={CalendarPlus} onClick={() => setForm({ editing: null })}>{t("reunion.plan")}</Button>
          )}
        />
        {!hasPlan && !none && (
          <p className="rn-notice" role="note">
            <Info className="icon" aria-hidden />
            <span>{t("reunion.upsellTitle")}</span>
          </p>
        )}
        {upcoming}
        {data.past.length > 0 && (
          <section className="rn-past" aria-labelledby="rn-past-title">
            <h2 id="rn-past-title">{t("reunion.past")}</h2>
            <ul>
              {data.past.map((r) => {
                const c = chip(r.starts_at, locale);
                return (
                  <li key={r.id} id={`r${r.id}`}>
                    <span className="rn-past-when tnum">{c.month} {c.year}</span>
                    <span className="rn-past-title">{r.title}</span>
                    <span className="rn-past-count tnum">{t("reunion.attended", { n: r.counts.yes })}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
      <ReunionForm open={form != null} editing={form?.editing ?? null} onClose={() => setForm(null)} onSave={save} />
    </>
  );
}
