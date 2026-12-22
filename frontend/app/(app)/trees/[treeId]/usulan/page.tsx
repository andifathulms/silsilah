"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { useMe } from "@/components/chrome/useMe";
import SiteHeader from "@/components/chrome/SiteHeader";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import { OccasionsDialog, useOccasions } from "@/components/occasions/OnThisDay";
import HistoryRow from "@/components/proposals/HistoryRow";
import ProposalCard, { ProposalChanges } from "@/components/proposals/ProposalCard";
import CommandPalette from "@/components/tree-view/CommandPalette";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import Chip, { ChipGroup } from "@/components/ui/Chip";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Select } from "@/components/ui/Field";
import PageHeader from "@/components/ui/PageHeader";
import SegmentedControl from "@/components/ui/SegmentedControl";
import EmptyState from "@/components/ui/states/EmptyState";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import TreeState from "@/components/ui/states/TreeState";
import WorkspaceTopBar, { type TopBarState } from "@/components/workspace/WorkspaceTopBar";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { generationIndex } from "@/lib/generations";
import { groupByDay, treeFeed } from "@/lib/history";
import { useI18n } from "@/lib/i18n";
import { DUR, prefersReducedMotion } from "@/lib/motion";
import { inboxCount } from "@/lib/notices";
import { fullName } from "@/lib/people";
import { touchesPerson } from "@/lib/proposals";
import type { ChangeRequest, Person, Relationship, Tree } from "@/lib/types";

type View = "menunggu" | "riwayat";
type Filter = "all" | "approved" | "rejected" | "reverted" | "alternative";
const HISTORY = "approved,rejected,withdrawn,stale,reverted,alternative";
const FIRST_PAGE = 100;
const MAX_PAGE = 200; // the API's largest page

/** Usulan (07 Task 15, Usulan frames 2-5): the queue of proposals and the tree's history, under the workspace's bar. */
export default function UsulanPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Usulan />
    </Suspense>
  );
}

function Loading() {
  const { t } = useI18n();
  return (
    <>
      <SiteHeader variant="app" back={{ label: t("nav.myTrees"), href: "/trees" }} />
      <main className="page-content app-page usulan">
        <SkeletonScreen>
          <div className="members-skeleton">
            <Skeleton width={200} height={38} />
            {[0, 1].map((i) => (
              <div key={i} className="card"><Skeleton height={160} /></div>
            ))}
          </div>
        </SkeletonScreen>
      </main>
    </>
  );
}

function Usulan() {
  const { treeId: raw } = useParams<{ treeId: string }>();
  const treeId = Number(raw);
  const router = useRouter();
  const search = useSearchParams();
  const { t } = useI18n();
  const { me } = useMe();
  const { toast, confirm } = useFeedback();
  const occasions = useOccasions(treeId);
  const [tree, setTree] = useState<Tree | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState<ChangeRequest[] | null>(null);
  const [pendingError, setPendingError] = useState<unknown>(null);
  const [history, setHistory] = useState<ChangeRequest[] | null>(null);
  const [historyError, setHistoryError] = useState<unknown>(null);
  const [limit, setLimit] = useState(FIRST_PAGE);
  const [sort, setSort] = useState<"old" | "new">("old");
  const [filter, setFilter] = useState<Filter>("all");
  const [leaving, setLeaving] = useState<number[]>([]);
  const [reverting, setReverting] = useState<ChangeRequest | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [occasionsOpen, setOccasionsOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const titles = useRef(new Map<number, HTMLHeadingElement | null>());
  const inboxAnchor = useRef<HTMLSpanElement>(null);
  const view: View = search.get("lihat") === "riwayat" ? "riwayat" : "menunggu";
  const personId = Number(search.get("p")) || null;

  const loadTree = useCallback(async () => {
    setError(null);
    try {
      const [tr, g] = await Promise.all([api.getTree(treeId), api.getGraph(treeId)]);
      setTree(tr);
      setPeople(g.people);
      setRelationships(g.relationships);
    } catch (err) {
      setError(err);
    }
  }, [treeId]);
  const loadPending = useCallback(() => {
    setPendingError(null);
    api.listChangeRequests(treeId, { status: "pending" }).then(setPending, setPendingError);
  }, [treeId]);
  const loadHistory = useCallback(() => {
    setHistoryError(null);
    api.listChangeRequests(treeId, { status: HISTORY, limit }).then(setHistory, setHistoryError);
  }, [treeId, limit]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}/usulan`);
      return;
    }
    setNow(new Date());
    void loadTree();
    loadPending();
  }, [loadTree, loadPending, router, treeId]);
  useEffect(() => {
    if (view === "riwayat" || history) loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, loadHistory]);

  /** `?lihat=riwayat` and `?p=` live in the URL; the depth of open layers stays (CONTRACTS §4). */
  function setQuery(change: (q: URLSearchParams) => void) {
    const q = new URLSearchParams(window.location.search);
    change(q);
    const qs = q.toString();
    window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", qs ? `?${qs}` : window.location.pathname);
  }
  const choose = (v: View) => setQuery((q) => (v === "riwayat" ? q.set("lihat", "riwayat") : q.delete("lihat")));

  const only = (list: ChangeRequest[] | null) => (list && personId != null ? list.filter((cr) => touchesPerson(cr, personId)) : list);
  const queue = useMemo(() => {
    const list = only(pending);
    if (!list) return null;
    return [...list].sort((a, b) => (sort === "old" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, sort, personId]);

  /** A decided proposal fades out, the count drops, and the next card's title takes the focus. */
  function changed(next: ChangeRequest) {
    if (history) loadHistory();
    if (next.status === "pending") {
      setPending((list) => list?.map((x) => (x.id === next.id ? next : x)) ?? null);
      return;
    }
    const order = queue ?? [];
    const at = order.findIndex((x) => x.id === next.id);
    const after = order[at + 1] ?? order[at - 1];
    const gone = () => {
      setPending((list) => list?.filter((x) => x.id !== next.id) ?? null);
      setLeaving((ids) => ids.filter((id) => id !== next.id));
      if (after) titles.current.get(after.id)?.focus();
    };
    if (at < 0) {
      loadPending();
      return;
    }
    setLeaving((ids) => [...ids, next.id]);
    if (prefersReducedMotion()) gone();
    else window.setTimeout(gone, DUR.exit);
  }

  async function revert() {
    const cr = reverting;
    if (!cr) return;
    setReverting(null);
    try {
      const next = await api.revertChangeRequest(treeId, cr.id);
      toast({ message: next.skipped_ops?.length ? t("cr.revertedPartly") : t("cr.reverted") });
      loadHistory();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  async function deleteTree() {
    if (!tree) return;
    const ok = await confirm({
      title: t("tree.deleteTitle", { name: tree.name }),
      body: t("tree.deleteBody", { people: people.length, rels: relationships.length }),
      confirmLabel: t("tree.deleteTree"),
      danger: true,
      requireText: tree.name,
    });
    if (!ok) return;
    try {
      await api.deleteTree(treeId);
      toast({ tone: "success", message: t("feedback.treeDeleted", { name: tree.name }) });
      router.push("/trees");
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  const gens = useMemo(() => generationIndex(people.map((p) => p.id), relationships), [people, relationships]);

  if (error) {
    return (
      <>
        <SiteHeader variant="app" back={{ label: t("nav.myTrees"), href: "/trees" }} />
        <main className="page-content app-page">
          <TreeState error={error} onRetry={() => void loadTree()} />
        </main>
      </>
    );
  }
  if (!tree) return <Loading />;

  const canReview = !!tree.my_can_review;
  const filtered = personId != null ? people.find((p) => p.id === personId) : null;
  const atLimit = tree.entitlements?.max_people != null && people.length >= tree.entitlements.max_people;
  const go = (path: string) => router.push(path);
  const ws: TopBarState = {
    tree,
    treeId,
    people,
    archived: [],
    status: "ready",
    canEdit: tree.my_role === "owner" || tree.my_role === "editor",
    isOwner: tree.my_role === "owner",
    // What needs the canvas opens the tree (the archive list and the share dialog by their parameters).
    openDialog: (d) => go(d === "archived" ? `/trees/${treeId}?panel=arsip` : d === "share" ? `/trees/${treeId}?panel=bagikan` : `/trees/${treeId}`),
  };
  const count = inboxCount(tree, pending ?? [], []);

  return (
    <div className="usulan-page">
      <WorkspaceTopBar
        ws={ws}
        page="usulan"
        user={me}
        occasions={occasions}
        generations={gens.total}
        inboxCount={count}
        inboxAnchor={inboxAnchor}
        onInbox={() => choose("menunggu")}
        onSearch={() => setSearchOpen(true)}
        onShare={() => go(`/trees/${treeId}?panel=bagikan`)}
        onOccasions={() => setOccasionsOpen(true)}
        onAdd={() => (atLimit ? openUpgradeSheet({ limit: "people", allowed: tree.entitlements!.max_people }) : go(`/trees/${treeId}?tambah=1`))}
        addLocked={atLimit}
        addOutline
        onDeleteTree={deleteTree}
        onOnline={() => {
          void loadTree();
          loadPending();
        }}
      />
      <main className="page-content app-page usulan">
        <Breadcrumbs items={[{ label: t("nav.myTrees"), href: "/trees" }, { label: tree.name, href: `/trees/${treeId}` }, { label: t("proposals.title") }]} />
        <PageHeader title={t("proposals.title")} subtitle={t("proposals.sub")} />
        <div className="usulan-controls">
          <SegmentedControl<View>
            label={t("proposals.viewLabel")}
            value={view}
            onChange={choose}
            options={[
              { value: "menunggu", label: t("proposals.pendingN", { n: queue?.length ?? 0 }) },
              { value: "riwayat", label: t("proposals.tabHistory") },
            ]}
          />
          {view === "menunggu" && (
            <div className="usulan-sort">
              <Field label={t("proposals.sort")}>
                <Select value={sort} onChange={(e) => setSort(e.target.value as "old" | "new")}>
                  <option value="old">{t("proposals.oldest")}</option>
                  <option value="new">{t("proposals.newest")}</option>
                </Select>
              </Field>
            </div>
          )}
        </div>
        {filtered && (
          <div>
            <Chip selected icon={X} onClick={() => setQuery((q) => q.delete("p"))}>
              {t("proposals.only", { name: fullName(filtered) })}
            </Chip>
          </div>
        )}

        {view === "menunggu" ? (
          pendingError ? (
            <ErrorState level="section" error={pendingError} onRetry={loadPending} />
          ) : !queue ? (
            <SkeletonScreen>
              {[0, 1].map((i) => (
                <div key={i} className="card"><Skeleton height={160} /></div>
              ))}
            </SkeletonScreen>
          ) : queue.length === 0 ? (
            canReview ? (
              <EmptyState title={t("proposals.emptyReviewerTitle")} body={t("proposals.emptyReviewerBody")} />
            ) : (
              <EmptyState title={t("proposals.emptyAuthor")} body="" action={<Button onClick={() => choose("riwayat")}>{t("proposals.seeHistory")}</Button>} />
            )
          ) : (
            <div className="cr-list">
              {queue.map((cr) => (
                <ProposalCard
                  key={cr.id}
                  ref={(el) => {
                    titles.current.set(cr.id, el);
                  }}
                  treeId={treeId}
                  cr={cr}
                  people={people}
                  canReview={canReview}
                  treeName={tree.name}
                  leaving={leaving.includes(cr.id)}
                  onChanged={changed}
                />
              ))}
            </div>
          )
        ) : (
          <History
            items={only(history)}
            error={historyError}
            onRetry={loadHistory}
            filter={filter}
            onFilter={setFilter}
            now={now}
            people={people}
            canReview={canReview}
            onRevert={setReverting}
            more={!!history && history.length >= limit && limit < MAX_PAGE}
            onMore={() => setLimit(MAX_PAGE)}
          />
        )}
      </main>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        people={people}
        relationships={relationships}
        meId={tree.my_person ?? null}
        onPickPerson={(id) => {
          setSearchOpen(false);
          go(`/trees/${treeId}?p=${id}`);
        }}
      />
      <OccasionsDialog open={occasionsOpen} onClose={() => setOccasionsOpen(false)} treeId={treeId} occasions={occasions ?? []} />
      <ConfirmDialog
        open={!!reverting}
        title={t("cr.revertTitle")}
        body={t("cr.revertBody")}
        confirmLabel={t("cr.revert")}
        danger
        onConfirm={revert}
        onCancel={() => setReverting(null)}
      />
    </div>
  );
}

function History({
  items,
  error,
  onRetry,
  filter,
  onFilter,
  now,
  people,
  canReview,
  onRevert,
  more,
  onMore,
}: {
  items: ChangeRequest[] | null;
  error: unknown;
  onRetry: () => void;
  filter: Filter;
  onFilter: (f: Filter) => void;
  now: Date | null;
  people: Person[];
  canReview: boolean;
  onRevert: (cr: ChangeRequest) => void;
  more: boolean;
  onMore: () => void;
}) {
  const { t, locale } = useI18n();
  const feed = useMemo(() => (items ? treeFeed(items, t, locale, people) : null), [items, t, locale, people]);
  if (error) return <ErrorState level="section" error={error} onRetry={onRetry} />;
  if (!feed) {
    return (
      <SkeletonScreen>
        {[0, 1].map((i) => (
          <div key={i} className="card"><Skeleton height={64} /></div>
        ))}
      </SkeletonScreen>
    );
  }
  const shown = feed.filter((item) =>
    filter === "all" ? true : filter === "approved" ? item.status === "approved" || item.status === "auto" : item.status === filter
  );
  const groups = now ? groupByDay(shown, now, t, locale) : [];
  return (
    <div className="hist">
      <ChipGroup<Filter>
        label={t("proposals.filter")}
        value={[filter]}
        onChange={(v) => onFilter(v[0] ?? "all")}
        options={[
          { value: "all", label: t("proposals.f.all") },
          { value: "approved", label: t("proposals.f.approved") },
          { value: "rejected", label: t("proposals.f.rejected") },
          { value: "reverted", label: t("proposals.f.reverted") },
          { value: "alternative", label: t("proposals.f.alternative") },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState title={t("proposals.emptyHistory")} body={t("proposals.emptyHistoryBody")} />
      ) : (
        groups.map((g) => (
          <section key={g.label} className="hist-day" aria-label={g.label}>
            <h2 className="hist-day-label">{g.label}</h2>
            <ul className="hist-list">
              {g.items.map((item) => (
                <HistoryRow
                  key={item.key}
                  item={item}
                  now={now}
                  canRevert={canReview && item.request?.status === "approved"}
                  onRevert={() => item.request && onRevert(item.request)}
                  changes={item.request ? <ProposalChanges cr={item.request} people={people} idPrefix={item.key} /> : null}
                />
              ))}
            </ul>
          </section>
        ))
      )}
      {more && (
        <div>
          <Button variant="text" onClick={onMore}>{t("proposals.more")}</Button>
        </div>
      )}
    </div>
  );
}
