"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Archive, ArrowLeft, Camera, GitCompareArrows, History, Info } from "lucide-react";
import SiteHeader from "@/components/chrome/SiteHeader";
import ProfilePhotoButton, { useProfilePhoto } from "@/components/person-detail/ProfilePhotoButton";
import PersonForm from "@/components/person-form/PersonForm";
import { factRows } from "@/components/person-page/FactsList";
import CompareCard from "@/components/person-page/CompareCard";
import HistoryFeed from "@/components/person-page/HistoryFeed";
import MemoriesTab from "@/components/person-page/MemoriesTab";
import FamilyTab from "@/components/person-page/FamilyTab";
import OverviewTab, { RelationCard } from "@/components/person-page/OverviewTab";
import PersonHero, { type HeroAction } from "@/components/person-page/PersonHero";
import LifeTimeline from "@/components/timeline/LifeTimeline";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import { MenuItem, MenuSeparator } from "@/components/ui/Menu";
import Tabs, { TabPanel } from "@/components/ui/Tabs";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import StateScreen from "@/components/ui/states/StateScreen";
import TreeState from "@/components/ui/states/TreeState";
import { ApiError, api, mediaUrl } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { MQ } from "@/lib/breakpoints";
import { ChangeSet, commit } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { familyCount } from "@/lib/family-tab";
import { useI18n } from "@/lib/i18n";
import { kinGraph, kinPath } from "@/lib/kin-path";
import { kinTerm } from "@/lib/kin-words";
import { personFeed } from "@/lib/history";
import { fullName } from "@/lib/people";
import { birthScope, shareGraph } from "@/lib/share-family";
import type { ChangeLogEntry, ChangeRequest, Person, PersonFact, Tree, TreeGraph } from "@/lib/types";
import { useFamily } from "@/lib/useFamily";
import { useMediaQuery } from "@/lib/useMediaQuery";

type TabId = "ringkasan" | "keluarga" | "lini-masa" | "kenangan" | "riwayat";
const TABS: TabId[] = ["ringkasan", "keluarga", "lini-masa", "kenangan", "riwayat"];
/** Old hashes, mapped once on load: tab and the anchor inside it. */
const OLD: Record<string, [TabId, string?]> = {
  overview: ["ringkasan"],
  family: ["keluarga"],
  timeline: ["lini-masa"],
  history: ["riwayat"],
  photos: ["kenangan", "foto"],
  heritage: ["kenangan", "warisan"],
  stories: ["kenangan", "kisah"],
  foto: ["kenangan", "foto"],
  warisan: ["kenangan", "warisan"],
  kisah: ["kenangan", "kisah"],
  kalkulator: ["keluarga", "kalkulator"],
};

/** The person page (07 Part E; Profil frames 1, 3-7): a data shell around the hero and five tabs. */
export default function PersonPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PersonShell />
    </Suspense>
  );
}

function Loading({ tree }: { tree?: Tree | null }) {
  const { t } = useI18n();
  return (
    <>
      <SiteHeader variant="app" back={tree ? { label: tree.name, href: `/trees/${tree.id}` } : { label: t("nav.myTrees"), href: "/trees" }} />
      <main className="page-content app-page prof-page" aria-busy="true">
        <SkeletonScreen>
          <div className="prof-layout">
            <div className="card prof-hero prof-skel">
              <Skeleton height={200} radius="md" />
              <Skeleton width="70%" height={30} />
              <Skeleton width="50%" />
              <Skeleton width="40%" />
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} width="80%" />
              ))}
            </div>
            <div className="prof-main">
              <Skeleton height={48} />
              {[0, 1].map((i) => (
                <div key={i} className="card"><Skeleton height={120} /></div>
              ))}
            </div>
          </div>
        </SkeletonScreen>
      </main>
    </>
  );
}

function PersonShell() {
  const params = useParams<{ treeId: string; id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const desktop = useMediaQuery(MQ.desktop);
  const treeId = Number(params.treeId);
  const personId = Number(params.id);

  const [tree, setTree] = useState<Tree | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [treeError, setTreeError] = useState<unknown>(null);
  const [missing, setMissing] = useState(false);
  // The object api.getGraph gave: a new one only when the tree changed, so /family/ is asked again only then.
  const [graph, setGraph] = useState<TreeGraph | null>(null);
  const [graphError, setGraphError] = useState<unknown>(null);
  const [facts, setFacts] = useState<PersonFact[]>([]);
  const [requests, setRequests] = useState<ChangeRequest[] | null>(null);
  const [changelog, setChangelog] = useState<ChangeLogEntry[] | null>(null);
  const [editing, setEditing] = useState(false);
  const dirty = useRef(false);
  const [tab, setTabState] = useState<TabId>("ringkasan");
  const anchor = useRef<string | null>(null);

  const loadFacts = useCallback(() => {
    api.listFacts(treeId, personId).then(setFacts, () => setFacts([]));
  }, [treeId, personId]);
  const [historyError, setHistoryError] = useState<unknown>(null);
  const loadRequests = useCallback(() => {
    setHistoryError(null);
    api.listChangeRequests(treeId, { person: personId, limit: 100 }).then(setRequests, setHistoryError);
  }, [treeId, personId]);

  /** First paint needs the tree and the person; the rest loads beside them and never holds the page. */
  const load = useCallback(async () => {
    const [tr, p] = await Promise.allSettled([api.getTree(treeId), api.getPerson(treeId, personId)]);
    if (tr.status === "rejected") {
      setTreeError(tr.reason);
      return;
    }
    setTreeError(null);
    setTree(tr.value);
    if (p.status === "rejected") {
      if (p.reason instanceof ApiError && p.reason.status === 404) setMissing(true);
      else setTreeError(p.reason);
      return;
    }
    setMissing(p.value.is_archived);
    setPerson(p.value);
    api.getGraph(treeId).then(
      (g) => {
        setGraphError(null);
        setGraph(g);
      },
      (err) => setGraphError(err)
    );
    loadFacts();
    loadRequests();
    if (tr.value.my_role === "owner" || tr.value.my_role === "editor") {
      api.getChangelog(treeId, personId).then(setChangelog, setHistoryError);
    }
  }, [treeId, personId, loadFacts, loadRequests]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}/person/${personId}`);
      return;
    }
    void load();
  }, [load, router, treeId, personId]);

  // Old and new hashes map once on load; the tab writes its own hash and Back never walks through tabs.
  useEffect(() => {
    const h = window.location.hash.slice(1);
    const hit = (TABS as string[]).includes(h) ? ([h as TabId] as [TabId, string?]) : OLD[h];
    if (!hit) return;
    setTabState(hit[0]);
    anchor.current = hit[1] ?? null;
    window.history.replaceState(window.history.state, "", `#${hit[1] ?? hit[0]}`);
  }, []);

  const isSelf = tree?.my_person != null && tree.my_person === personId;
  const canEdit = tree?.my_role === "owner" || tree?.my_role === "editor";
  const canSuggest = !!tree && tree.my_role === "viewer" && !isSelf;
  const canEditThis = canEdit || isSelf || canSuggest;
  const proposing = !isSelf && (tree?.my_write_mode === "propose" || canSuggest);

  // "Ubah detail" from the tree panel deep-links here with ?edit=1.
  const editAsked = useRef(false);
  useEffect(() => {
    if (editAsked.current || !person || !canEditThis || search.get("edit") !== "1") return;
    editAsked.current = true;
    setEditing(true);
  }, [person, canEditThis, search]);

  // A hash that points into a tab scrolls there once the tab is drawn.
  useEffect(() => {
    const id = anchor.current;
    if (!id || !person) return;
    const el = document.getElementById(id);
    if (!el) return;
    anchor.current = null;
    el.scrollIntoView({ block: "start" });
  }, [tab, person, graph]);

  function setTab(id: string, to?: string) {
    setTabState(id as TabId);
    anchor.current = to ?? null;
    window.history.replaceState(window.history.state, "", `#${to ?? id}`);
  }

  // Under 1024 the active tab scrolls into the row's view.
  useEffect(() => {
    if (desktop) return;
    const el = document.getElementById(`profile-tab-${tab}`);
    const row = el?.parentElement;
    if (!el || !row) return;
    const left = el.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
    const right = left + el.offsetWidth;
    if (left < row.scrollLeft) row.scrollLeft = Math.max(0, left - 16);
    else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth + 16;
  }, [tab, desktop, person, graph]);

  const g = useMemo(() => (graph ? shareGraph(graph.people, graph.relationships) : null), [graph]);
  const kg = useMemo(() => (graph ? kinGraph(graph.people, graph.relationships) : null), [graph]);
  const kin = useMemo(() => {
    if (!kg || !tree?.my_person || !person) return null;
    return kinPath(kg, tree.my_person, person.id);
  }, [kg, tree?.my_person, person]);
  const [compareFocus, setCompareFocus] = useState(0);
  // One /family/ for both tabs (Keluarga and Ringkasan's chips). Without /graph/ it is never asked: its error stands in.
  const fam = useFamily(treeId, personId, graph);
  const familyError = fam.error ?? (graph ? null : graphError);
  const retryFamily = () => (graph ? fam.retry() : void load());

  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), [requests]);
  const writer = tree?.my_role === "owner" || tree?.my_role === "editor";
  const feed = useMemo(() => {
    if (!requests || !person || (writer && !changelog)) return null;
    return personFeed(requests, changelog ?? [], person.id, t, locale, fullName(person));
  }, [requests, changelog, person, writer, t, locale]);
  const [reverting, setReverting] = useState<ChangeRequest | null>(null);
  async function revert() {
    const cr = reverting;
    if (!cr) return;
    setReverting(null);
    try {
      const next = await api.revertChangeRequest(treeId, cr.id);
      toast({ message: next.skipped_ops?.length ? t("cr.revertedPartly") : t("cr.reverted") });
      void load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  const kinPeople = useMemo(
    () => new Map((graph?.people ?? []).map((p) => [p.id, { name: fullName(p), gender: p.gender }])),
    [graph]
  );
  // "Tambah catatan" opens the form with the notes field focused.
  const focusNotes = useRef(false);
  useEffect(() => {
    if (!editing || !focusNotes.current) return;
    focusNotes.current = false;
    const id = window.setTimeout(() => document.querySelector<HTMLTextAreaElement>('dialog[open] textarea[id$="-notes"]')?.focus(), 60);
    return () => window.clearTimeout(id);
  }, [editing]);

  const photo = useProfilePhoto(treeId, personId, () => void load());

  /** A change that went to the admin instead of the tree: say so. */
  function sentForApproval(applied: boolean | undefined) {
    if (applied !== false) return false;
    toast({ tone: "success", message: t("proposals.sent") });
    return true;
  }

  // Archiving is reversible: do it, return to the tree, offer Undo.
  async function archive() {
    const name = person?.name ?? "";
    try {
      const result = await commit(treeId, new ChangeSet().archive(personId));
      if (sentForApproval(result?.applied)) return;
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
      return;
    }
    toast({
      message: t("feedback.archived", { name }),
      action: {
        label: t("common.undo"),
        onAction: async () => {
          await commit(treeId, new ChangeSet().restore(personId));
          router.push(`/trees/${treeId}/person/${personId}`);
        },
      },
    });
    router.push(`/trees/${treeId}`);
  }

  if (treeError) {
    return (
      <>
        <SiteHeader variant="app" back={{ label: t("nav.myTrees"), href: "/trees" }} />
        <main className="page-content app-page">
          <TreeState error={treeError} onRetry={() => void load()} />
        </main>
      </>
    );
  }
  if (missing && tree) {
    const writer = tree.my_role === "owner" || tree.my_role === "editor";
    return (
      <>
        <SiteHeader variant="app" back={{ label: tree.name, href: `/trees/${treeId}` }} />
        <main className="page-content app-page">
          <Breadcrumbs items={[{ label: t("nav.myTrees"), href: "/trees" }, { label: tree.name, href: `/trees/${treeId}` }]} />
          <StateScreen
            icon={Info}
            title={t("pp.notFoundTitle")}
            body={t("pp.notFoundBody")}
            actions={
              <>
                <Button variant="filled" icon={ArrowLeft} href={`/trees/${treeId}`}>{t("pp.backToTree")}</Button>
                {writer && <Button variant="text" href={`/trees/${treeId}?panel=arsip`}>{t("pp.seeArchived")}</Button>}
              </>
            }
          />
        </main>
      </>
    );
  }
  if (!tree || !person) return <Loading tree={tree} />;

  const name = fullName(person);
  const term = kin && kin.type !== "self" ? kinTerm(kin, person, locale) : "";
  const chip = isSelf ? t("claim.you") : term ? t("pp.chip", { term: locale === "id" ? term.charAt(0).toUpperCase() + term.slice(1) : term }) : null;
  const rows = factRows(person, facts, g ? birthScope(g, person.id) : null, t, locale);
  const editor = tree.my_write_mode != null;
  const pending = (requests ?? []).filter((cr) => cr.status === "pending").length;
  const showHistory = canEditThis;

  const actionLabel = isSelf
    ? t("panel.editMine")
    : canSuggest
      ? t("suggest.button")
      : tree.my_write_mode === "propose"
        ? t("pp.propose")
        : t("person.editDetails");
  const primary: HeroAction | null = canEditThis
    ? {
        label: actionLabel,
        hint: !isSelf && tree.my_write_mode === "propose" ? t("pp.proposeHint") : undefined,
        onClick: () => setEditing(true),
      }
    : null;
  const dialogTitle = canSuggest ? t("pp.suggestFor", { name }) : t("pp.dialogTitle", { action: actionLabel, name });
  const canPhoto = tree.my_role === "owner" || isSelf || (tree.my_role === "editor" && !!tree.my_write_mode);
  const photoUrl = mediaUrl(person.photo);

  const menu = (
    <>
      {!desktop && canPhoto && (
        <MenuItem icon={<Camera size={20} aria-hidden />} onSelect={photo.pick}>
          {photoUrl ? t("photo.change") : t("photo.add")}
        </MenuItem>
      )}
      <MenuItem icon={<GitCompareArrows size={20} aria-hidden />} onSelect={() => {
          setTab("keluarga", "kalkulator");
          setCompareFocus((n) => n + 1);
        }}>
        {t("person.relCalc")}
      </MenuItem>
      {showHistory && (
        <MenuItem icon={<History size={20} aria-hidden />} onSelect={() => setTab("riwayat")}>
          {t("person.changeHistory")}
        </MenuItem>
      )}
      {canEdit && (
        <>
          <MenuSeparator />
          <MenuItem icon={<Archive size={20} aria-hidden />} onSelect={() => void archive()} danger>
            {t("panel.archivePerson")}
          </MenuItem>
        </>
      )}
    </>
  );

  const tabs = [
    { id: "ringkasan", label: t("person.tabOverview") },
    { id: "keluarga", label: t("person.family"), count: fam.family ? familyCount(fam.family, editor) : undefined },
    { id: "lini-masa", label: t("person.tabTimeline") },
    { id: "kenangan", label: t("pp.tabMemories") },
    ...(showHistory ? [{ id: "riwayat", label: t("person.tabHistory") }] : []),
  ];

  return (
    <>
      <SiteHeader variant="app" back={{ label: tree.name, href: `/trees/${treeId}?p=${personId}` }} />
      <main className="page-content app-page prof-page">
        <Breadcrumbs items={[{ label: t("nav.myTrees"), href: "/trees" }, { label: tree.name, href: `/trees/${treeId}` }, { label: name }]} />
        <div className="prof-layout">
          <PersonHero
            tree={tree}
            person={person}
            photoUrl={photoUrl}
            chip={chip}
            rows={rows}
            primary={primary}
            photoButton={desktop && canPhoto ? <ProfilePhotoButton treeId={treeId} personId={personId} hasPhoto={!!photoUrl} onChanged={() => void load()} /> : null}
            menu={menu}
            pending={pending}
            onSeePending={() => setTab("riwayat")}
            desktop={desktop}
            onChanged={load}
          />
          {photo.input}
          <div className="prof-main">
            <div className="prof-tabs">
              <Tabs tabs={tabs} active={tab} onChange={(id) => setTab(id)} label={t("person.sections")} idPrefix="profile" />
            </div>

            <TabPanel id="ringkasan" active={tab} idPrefix="profile">
              <OverviewTab
                tree={tree}
                person={person}
                facts={facts}
                kin={kin}
                people={kinPeople}
                family={fam.family}
                familyError={familyError}
                onRetryFamily={retryFamily}
                isSelf={isSelf}
                canEdit={canEdit}
                onAddNotes={() => {
                  focusNotes.current = true;
                  setEditing(true);
                }}
                onChanged={() => void load()}
                onFacts={loadFacts}
                onSeeFamily={() => setTab("keluarga")}
              />
            </TabPanel>

            <TabPanel id="keluarga" active={tab} idPrefix="profile">
              <FamilyTab
                tree={tree}
                person={person}
                people={graph?.people ?? [person]}
                relationships={graph?.relationships ?? []}
                family={fam.family}
                error={familyError}
                onRetry={retryFamily}
                relation={<RelationCard treeId={treeId} tree={tree} person={person} kin={kin} people={kinPeople} />}
                compare={
                  <CompareCard
                    tree={tree}
                    person={person}
                    people={graph?.people ?? []}
                    relationships={graph?.relationships ?? []}
                    graph={kg}
                    names={kinPeople}
                    focusKey={compareFocus}
                  />
                }
              />
            </TabPanel>

            <TabPanel id="lini-masa" active={tab} idPrefix="profile">
              <div className="prof-column">
                <LifeTimeline
                  treeId={treeId}
                  person={person}
                  people={graph?.people ?? [person]}
                  relationships={graph?.relationships ?? []}
                  canEdit={canEdit}
                  redacted={person._private_redacted}
                />
              </div>
            </TabPanel>

            <TabPanel id="kenangan" active={tab} idPrefix="profile">
              <MemoriesTab tree={tree} person={person} canEdit={canEdit} />
            </TabPanel>

            {showHistory && (
              <TabPanel id="riwayat" active={tab} idPrefix="profile">
                <div className="prof-column">
                  <HistoryFeed
                    treeId={treeId}
                    treeName={tree.name}
                    personName={name}
                    items={feed}
                    error={historyError}
                    onRetry={loadRequests}
                    now={now}
                    people={graph?.people ?? [person]}
                    canReview={!!tree.my_can_review}
                    onRevert={setReverting}
                    onChanged={() => void load()}
                  />
                </div>
              </TabPanel>
            )}
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={!!reverting}
        title={t("cr.revertTitle")}
        body={t("cr.revertBody")}
        confirmLabel={t("cr.revert")}
        danger
        onConfirm={() => void revert()}
        onCancel={() => setReverting(null)}
      />
      <Dialog open={editing} onClose={() => setEditing(false)} title={dialogTitle} width={560} isDirty={() => dirty.current}>
        <PersonForm
          treeId={treeId}
          initial={person}
          mode={canSuggest ? "suggest" : "edit"}
          own={isSelf}
          submitLabel={t("person.saveChanges")}
          proposing={proposing}
          onPhotoChange={() => void load()}
          onDirty={(d) => {
            dirty.current = d;
          }}
          onCancel={() => setEditing(false)}
          onSubmit={async (values, note) => {
            const result = await commit(treeId, new ChangeSet().updatePerson(person, { ...values }), note);
            dirty.current = false;
            setEditing(false);
            await load();
            if (sentForApproval(result?.applied)) return;
            toast({ tone: "success", message: t("feedback.saved") });
          }}
        />
      </Dialog>
    </>
  );
}
