"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  CreditCard,
  FolderInput,
  Inbox,
  Link2,
  MapPin,
  MoreHorizontal,
  MousePointerClick,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  Printer,
  Search,
  Share2,
  Sprout,
  Trash2,
  UserPlus,
  ChevronDown,
  Users,
} from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { ChangeSet, commit, type CommitResult } from "@/lib/changes";
import { buildGhosts, relativeTime, touchesPerson } from "@/lib/proposals";
import { depthAfterAdding, generationIndex } from "@/lib/generations";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import PlanMeter from "@/components/billing/PlanMeter";
import TreeSwitcher from "@/components/tree-view/TreeSwitcher";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { byName, genderClass, initials } from "@/lib/people";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import type { ChangeRequest, Coparent, Person, Relationship, Tree } from "@/lib/types";
import TopBar from "@/components/TopBar";
import TreeView, { type TreeCameraHandle, type TreeViewMode } from "@/components/tree-view/TreeView";
import { treeWords, wordFill } from "@/lib/tree-words";
import Legend from "@/components/tree-view/Legend";
import ZoomBar from "@/components/tree-view/ZoomBar";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { MQ, useBreakpoint } from "@/lib/breakpoints";
import CommandPalette, { type PaletteAction } from "@/components/tree-view/CommandPalette";
import OnThisDay from "@/components/occasions/OnThisDay";
import DataPanel from "@/components/data/DataPanel";
import PlacesPanel from "@/components/places/PlacesPanel";
import PersonDetailPanel from "@/components/person-detail/PersonDetailPanel";
import Modal from "@/components/Modal";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";
import BottomSheet from "@/components/ui/BottomSheet";
import { useFeedback } from "@/components/ui/Feedback";
import PersonForm from "@/components/person-form/PersonForm";
import RelationshipForm from "@/components/relationship-form/RelationshipForm";
import AddRelativeForm, { RelativeKind } from "@/components/relationship-form/AddRelativeForm";
import MembersPanel from "@/components/members/MembersPanel";
import ShareLinksPanel from "@/components/share/ShareLinksPanel";
import ShareButton from "@/components/share/ShareButton";
import ProposalsPanel from "@/components/proposals/ProposalsPanel";
import ProposalCard from "@/components/proposals/ProposalCard";
import ClaimStrip from "@/components/proposals/ClaimStrip";
import ChangeParentsForm from "@/components/relationship-form/ChangeParentsForm";
import MergeForm from "@/components/relationship-form/MergeForm";
import BirthOrderForm from "@/components/relationship-form/BirthOrderForm";
import { likelyDuplicates } from "@/lib/duplicates";
import MarriageForm from "@/components/relationship-form/MarriageForm";
import GuidedStart from "@/components/onboarding/GuidedStart";

const VIEW_ORDER: TreeViewMode[] = ["lineage", "all", "ancestors", "descendants"];
const PANEL_W = 340;
const PANEL_GAP = 12;
/** Visible height of the phone bottom sheet when collapsed ("peek"). */
const SHEET_PEEK = 176;

type Dialog =
  | "addPerson"
  | "connect"
  | "members"
  | "share"
  | "data"
  | "places"
  | "archived"
  | "rename"
  | "proposals"
  | "editPerson"
  | "changeParents"
  | "merge"
  | null;

export default function TreePage() {
  const params = useParams();
  const router = useRouter();
  const { t, locale } = useI18n();
  const words = treeWords(locale);
  const { toast, confirm } = useFeedback();
  const treeId = Number(params.treeId);
  const [view, setView] = useState<TreeViewMode>("lineage");
  const cameraRef = useRef<TreeCameraHandle>(null);
  const [zoomK, setZoomK] = useState(1);
  const bp = useBreakpoint();
  /** The generation rail's width (DECISIONS §8.8): the interim controls keep clear of it. */
  const railW = bp === "desktop" ? 64 : 36;
  const wide = useMediaQuery(MQ.wide);
  const isPhone = useMediaQuery(PHONE_QUERY);
  const compact = useMediaQuery("(max-width: 820px)");

  const [tree, setTree] = useState<Tree | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [coparents, setCoparents] = useState<Coparent[]>([]);
  const [archived, setArchived] = useState<Person[]>([]);
  // Pending proposals the requester can see (drawn on the tree as ghosts).
  const [pending, setPending] = useState<ChangeRequest[]>([]);
  // Person filter for the proposals dialog (null = all).
  const [proposalsPerson, setProposalsPerson] = useState<number | null>(null);
  // Spouse link being edited (marriage date / cerai / wafat).
  const [marriageRelId, setMarriageRelId] = useState<number | null>(null);
  // The guided first-tree questions, shown over the canvas so the tree grows behind.
  const [guided, setGuided] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mainId, setMainId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [dialog, setDialog] = useState<Dialog>(null);
  const [addRelative, setAddRelative] = useState<RelativeKind | null>(null);
  const [addSide, setAddSide] = useState<"father" | "mother" | undefined>(undefined);
  // Whose relative is being added (a Leluhur placeholder adds without
  // selecting, so the pedigree doesn't re-centre under the dialog).
  const [addForId, setAddForId] = useState<number | null>(null);
  // "Gabungkan duplikat" opened from a suggestion: the copy it named.
  const [mergeWith, setMergeWith] = useState<number | undefined>(undefined);
  // "Urutkan": whose children are being put in birth order.
  const [orderParentIds, setOrderParentIds] = useState<number[] | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const canEdit = tree?.my_role === "owner" || tree?.my_role === "editor";
  const isOwner = tree?.my_role === "owner";
  // This user's ordinary edits become proposals for the owner.
  const proposing = tree?.my_write_mode === "propose";
  // Owner, or the backup admin while the owner is away.
  const canReview = !!tree?.my_can_review;

  const reload = useCallback(async () => {
    try {
      const [tr, graph, prs] = await Promise.all([
        api.getTree(treeId),
        api.getGraph(treeId),
        api.listChangeRequests(treeId, { status: "pending" }).catch(() => [] as ChangeRequest[]),
      ]);
      setTree(tr);
      const ppl = byName(graph.people);
      setPeople(ppl);
      setCoparents(graph.coparents);
      setRelationships(graph.relationships);
      setArchived(graph.archived);
      setPending(prs);
      // Ghost ids are negative; keep a ghost selected only while it's pending.
      const ghostIds = new Set(buildGhosts(prs, treeId).people.map((g) => g.id));
      setSelectedId((cur) =>
        cur != null && (ppl.some((p) => p.id === cur) || ghostIds.has(cur)) ? cur : ppl[0]?.id ?? null
      );
    } catch (err) {
      setError(humanizeError(err, t));
    } finally {
      setLoaded(true);
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    reload();
  }, [treeId, reload, router]);

  // ⌘K / Ctrl+K (and "/") open the command bar from anywhere on the page.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (e.key === "/" && !typing && !dialog) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  const selected = people.find((p) => p.id === selectedId) || null;
  const addAnchor = addForId != null ? people.find((p) => p.id === addForId) ?? null : selected;
  // Generation depth for the free plan's limit (the server still enforces it).
  const gens = useMemo(() => generationIndex(people.map((p) => p.id), relationships), [people, relationships]);

  // Pending proposals on the canvas: ghost people/links and edit badges.
  const ghosts = useMemo(() => buildGhosts(pending, treeId), [pending, treeId]);
  const selectedGhostRequest =
    selectedId != null && selectedId < 0
      ? pending.find((cr) => cr.id === ghosts.ghostRequest.get(selectedId)) ?? null
      : null;
  const minePending = pending.filter((cr) => cr.is_mine);
  const oldestPending = pending.reduce<string | null>(
    (o, cr) => (o == null || cr.created_at < o ? cr.created_at : o),
    null
  );

  // A parent's spouse who isn't ALSO a parent of the selected person is a
  // likely missing co-parent (the exact "marriage ≠ parenthood" gap).
  const coParentSuggestions: Person[] = useMemo(() => {
    if (!selected) return [];
    const parentIds = relationships
      .filter((r) => r.type === "parent_child" && r.person_b === selected.id)
      .map((r) => r.person_a);
    const parentSet = new Set(parentIds);
    const found = new Set<number>();
    for (const pid of parentIds) {
      for (const r of relationships) {
        if (r.type !== "spouse") continue;
        const other = r.person_a === pid ? r.person_b : r.person_b === pid ? r.person_a : null;
        if (other != null && other !== selected.id && !parentSet.has(other)) found.add(other);
      }
    }
    return [...found].map((id) => people.find((p) => p.id === id)).filter(Boolean) as Person[];
  }, [selected, relationships, people]);

  const duplicateSuggestions: Person[] = useMemo(
    () => (selected ? likelyDuplicates(selected, people, relationships) : []),
    [selected, people, relationships]
  );

  function focusPerson(id: number) {
    setMainId(id);
    setSelectedId(id);
    setPanelOpen(true);
  }

  /** Would adding a NEW person as `kind` of `personId` pass the plan? */
  function addBlockedBy(personId: number, kind: RelativeKind): "people" | "generations" | null {
    const ent = tree?.entitlements;
    if (!ent) return null;
    if (ent.max_people != null && people.length >= ent.max_people) return "people";
    if (ent.max_generations != null && kind !== "spouse" && kind !== "sibling") {
      if (depthAfterAdding(gens, personId, kind) > ent.max_generations) return "generations";
    }
    return null;
  }

  /** Start adding a relative: the locked case explains itself instead of
   * opening a form that would fail on save. */
  function requestAdd(personId: number, kind: RelativeKind, side?: "father" | "mother") {
    const blocked = addBlockedBy(personId, kind);
    if (blocked) {
      const ent = tree!.entitlements!;
      openUpgradeSheet({ limit: blocked, allowed: blocked === "people" ? ent.max_people : ent.max_generations });
      return;
    }
    if (side) setAddForId(personId);
    else {
      setAddForId(null);
      setSelectedId(personId);
    }
    setAddSide(side);
    setAddRelative(kind);
  }

  /** Owner: the tree opens on this person's family line for everyone. */
  async function pinMainLine(p: Person) {
    const unpin = tree?.main_root === p.id;
    await attempt(async () => {
      await api.updateTree(treeId, { main_root: unpin ? null : p.id });
      await reload();
      toast({ tone: "success", message: unpin ? t("lineage.unpinned") : t("lineage.pinned", { name: p.name }) });
    });
  }

  function openProposals(personId: number | null = null) {
    setProposalsPerson(personId);
    setDialog("proposals");
  }

  /** Toast for a change that went to the admin instead of the tree. */
  function announceProposal(result: CommitResult | null) {
    if (!result || result.applied) return false;
    toast({
      tone: "success",
      message: t("proposals.sent"),
      action: { label: t("proposals.view"), onAction: () => openProposals(null) },
    });
    return true;
  }

  async function linkParent(parentId: number) {
    if (!selected) return;
    await attempt(async () => {
      const result = await commit(treeId, new ChangeSet().link("parent_child", parentId, selected.id));
      await reload();
      announceProposal(result);
    });
  }

  // Run an action; surface failures as an error toast instead of throwing.
  async function attempt(fn: () => Promise<void>) {
    try {
      await fn();
    } catch (err) {
      // Plan limits already get their own toast (with an upgrade action).
      if (isPlanLimit(err)) return;
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  // Reversible: apply immediately, offer Undo.
  async function toggleLiving() {
    if (!selected) return;
    const p = selected;
    await attempt(async () => {
      const result = await commit(treeId, new ChangeSet().updatePerson(p, { is_living: !p.is_living }));
      await reload();
      if (announceProposal(result)) return;
      toast({
        message: t(p.is_living ? "feedback.markedDeceased" : "feedback.markedLiving", { name: p.name }),
        action: {
          label: t("common.undo"),
          onAction: () =>
            attempt(async () => {
              await commit(treeId, new ChangeSet().updatePerson({ ...p, is_living: !p.is_living }, { is_living: p.is_living }));
              await reload();
            }),
        },
      });
    });
  }

  // Backup admin handover: ask first (owner is emailed), confirm after notice.
  async function takeover() {
    if (!tree?.takeover_state) return;
    const confirming = tree.takeover_state === "confirm";
    const ok = await confirm({
      title: t(confirming ? "backup.confirmTitle" : "backup.requestTitle"),
      body: t(confirming ? "backup.confirmBody" : "backup.requestBody"),
      confirmLabel: t(confirming ? "backup.confirm" : "backup.request"),
    });
    if (!ok) return;
    await attempt(async () => {
      await api.takeover(treeId);
      await reload();
      toast({ tone: "success", message: t(confirming ? "backup.done" : "backup.requested") });
    });
  }

  // Permanent: in-app dialog stating what will be lost; type the name.
  async function handleDeleteTree() {
    if (!tree) return;
    const ok = await confirm({
      title: t("tree.deleteTitle", { name: tree.name }),
      body: t("tree.deleteBody", { people: people.length + archived.length, rels: relationships.length }),
      confirmLabel: t("tree.deleteTree"),
      danger: true,
      requireText: tree.name,
    });
    if (!ok) return;
    await attempt(async () => {
      await api.deleteTree(treeId);
      toast({ tone: "success", message: t("feedback.treeDeleted", { name: tree.name }) });
      router.push("/trees");
    });
  }

  async function removePerson() {
    if (!selected) return;
    const p = selected;
    await attempt(async () => {
      const result = await commit(treeId, new ChangeSet().archive(p.id));
      await reload();
      if (announceProposal(result)) return;
      setSelectedId(null);
      toast({
        message: t("feedback.archived", { name: p.name }),
        action: { label: t("common.undo"), onAction: () => restorePerson(p.id, true) },
      });
    });
  }

  async function disconnectRel(relId: number, otherName: string) {
    if (!selected) return;
    const rel = relationships.find((r) => r.id === relId);
    const name = selected.name;
    await attempt(async () => {
      const result = await commit(treeId, new ChangeSet().unlink(relId));
      await reload();
      if (announceProposal(result)) return;
      toast({
        message: t("feedback.disconnected", { a: name, b: otherName }),
        action: rel
          ? {
              label: t("common.undo"),
              onAction: () =>
                attempt(async () => {
                  await commit(treeId, new ChangeSet().relink(rel));
                  await reload();
                }),
            }
          : undefined,
      });
    });
  }

  async function restorePerson(id: number, reselect = false) {
    await attempt(async () => {
      const result = await commit(treeId, new ChangeSet().restore(id));
      await reload();
      if (announceProposal(result)) return;
      if (reselect) setSelectedId(id);
    });
  }

  async function deleteForever(id: number, name: string, wasSelected = false) {
    const ok = await confirm({
      title: t("tree.deleteForeverTitle", { name }),
      body: t("tree.deleteForeverConfirm", { name }),
      confirmLabel: t("tree.deleteForever"),
      danger: true,
    });
    if (!ok) return;
    await attempt(async () => {
      await api.deletePerson(treeId, id);
      if (wasSelected) setSelectedId(null);
      await reload();
    });
  }

  const paletteActions: PaletteAction[] = useMemo(() => {
    const list: PaletteAction[] = [];
    if (canEdit) {
      list.push({ id: "add", label: t("tree.addPerson"), icon: <UserPlus size={16} />, run: () => setDialog("addPerson") });
      if (people.length >= 2)
        list.push({ id: "connect", label: t("tree.connect"), icon: <Link2 size={16} />, run: () => setDialog("connect") });
      if (selected) {
        (["parent", "sibling", "spouse", "child"] as RelativeKind[]).forEach((k) =>
          list.push({
            id: `rel-${k}`,
            label: t("palette.addRelTo", { kind: t(`kind.${k}`), name: selected.name }),
            icon: <Plus size={16} />,
            run: () => requestAdd(selected.id, k),
            keywords: t(`panel.${k}`),
          })
        );
      }
    }
    if (people.length) {
      list.push({ id: "places", label: t("tree.placesTitle"), icon: <MapPin size={16} />, run: () => setDialog("places") });
      list.push({ id: "print", label: t("tree.print"), icon: <Printer size={16} />, run: () => router.push(`/trees/${treeId}/print`) });
    }
    if (isOwner) {
      list.push({ id: "members", label: t("tree.members"), icon: <Users size={16} />, run: () => setDialog("members") });
      list.push({ id: "share", label: t("tree.share"), icon: <Share2 size={16} />, run: () => setDialog("share") });
    }
    return list;
  }, [canEdit, isOwner, people.length, selected, t, router, treeId]);

  const docked = !isPhone && panelOpen && people.length > 0;

  const selectedPendingCount = selected ? pending.filter((cr) => touchesPerson(cr, selected.id)).length : 0;

  const panelContent = selectedGhostRequest ? (
    <div className="panel-proposal">
      <div className="eyebrow">{t("proposals.ghostTitle")}</div>
      <ProposalCard
        treeId={treeId}
        cr={selectedGhostRequest}
        people={people}
        canReview={canReview}
        treeName={tree?.name}
        onChanged={() => reload()}
      />
    </div>
  ) : selected ? (
    <>
      {selectedPendingCount > 0 && (
        <button type="button" className="panel-pending" onClick={() => openProposals(selected.id)}>
          <span className="panel-pending-dot" aria-hidden>{selectedPendingCount}</span>
          <span className="grow">
            {selectedPendingCount === 1
              ? t("proposals.personPendingOne")
              : t("proposals.personPending", { n: selectedPendingCount })}
          </span>
          <span className="panel-pending-cta">{t("proposals.view")}</span>
        </button>
      )}
    <PersonDetailPanel
      treeId={treeId}
      person={selected}
      canEdit={canEdit}
      relationships={relationships}
      coParentSuggestions={coParentSuggestions}
      onLinkParent={linkParent}
      onToggleLiving={toggleLiving}
      onRemove={removePerson}
      onDeleteForever={isOwner ? () => deleteForever(selected.id, selected.name, true) : undefined}
      onDisconnect={disconnectRel}
      onAddRelative={(kind) => requestAdd(selected.id, kind)}
      onRecenter={focusPerson}
      onSelectPerson={focusPerson}
      onEdit={canEdit ? () => setDialog("editPerson") : undefined}
      onChangeParents={canEdit ? () => setDialog("changeParents") : undefined}
      onMerge={
        canEdit
          ? (otherId) => {
              setMergeWith(otherId);
              setDialog("merge");
            }
          : undefined
      }
      duplicateSuggestions={duplicateSuggestions}
      onOrderChildren={canEdit ? setOrderParentIds : undefined}
      onEditMarriage={canEdit ? (relId) => setMarriageRelId(relId) : undefined}
      onSetMainLine={isOwner ? () => pinMainLine(selected) : undefined}
      isMainLine={tree?.main_root === selected.id}
      people={people}
      meId={tree?.my_person ?? null}
      kinshipStyle={tree?.kinship_style}
    />
    {tree && <ClaimStrip treeId={treeId} tree={tree} person={selected} onChanged={reload} />}
    </>
  ) : (
    <div className="panel-empty">
      <div className="empty-icon"><MousePointerClick size={24} /></div>
      <p className="muted mb-0">{t("tree.selectEmpty")}</p>
    </div>
  );
  const closeDialog = () => setDialog(null);

  const context = (
    <nav className="ws-crumbs" aria-label="Breadcrumb">
      <TreeSwitcher currentId={treeId} name={tree?.name ?? "…"} />
      {tree && <PlanMeter tree={tree} people={people.length} generations={gens.total} />}
    </nav>
  );

  const actions = (
    <div className="ws-actions">
      <button className="ws-search" onClick={() => setPaletteOpen(true)} aria-label={t("palette.label")}>
        <Search size={16} />
        <span className="hide-md">{t("palette.trigger")}</span>
        <kbd className="hide-md">⌘K</kbd>
      </button>
      <OnThisDay treeId={treeId} />
      {(canReview || pending.length > 0) && (
        <button
          className={`ws-proposals${pending.length ? " has-pending" : ""}`}
          onClick={() => openProposals(null)}
          aria-label={`${t("proposals.title")}${pending.length ? ` (${pending.length})` : ""}`}
          title={t("proposals.title")}
        >
          <Inbox size={16} />
          <span className="hide-md">{t("proposals.title")}</span>
          {pending.length > 0 && <span className="ws-proposals-count num">{pending.length}</span>}
        </button>
      )}
      {canEdit && tree && (
        <ShareButton treeId={treeId} treeName={tree.name} onManage={() => setDialog("share")} compact={compact} />
      )}
      {canEdit && (
        // "Tambah orang", with "Hubungkan dua orang" (link two people already
        // in the tree) behind the arrow instead of its own unclear button.
        <span className="split-btn hide-phone">
          <button className="primary" onClick={() => setDialog("addPerson")} aria-label={t("tree.addPerson")}>
            <Plus size={16} /> <span className="hide-sm">{t("tree.addPerson")}</span>
          </button>
          <Menu label={t("tree.addMore")} triggerClassName="primary split-btn-arrow" trigger={<ChevronDown size={16} />} align="end">
            <MenuItem icon={<UserPlus size={16} />} onSelect={() => setDialog("addPerson")}>{t("tree.addPerson")}</MenuItem>
            <MenuItem icon={<Link2 size={16} />} onSelect={() => setDialog("connect")} disabled={people.length < 2}>
              {t("tree.connectTwo")}
            </MenuItem>
          </Menu>
        </span>
      )}
      <Menu
        label={t("common.more")}
        triggerClassName="icon-btn ghost"
        trigger={<MoreHorizontal size={18} />}
      >
        {canEdit && compact && (
          <MenuItem icon={<Link2 size={16} />} onSelect={() => setDialog("connect")} disabled={people.length < 2}>
            {t("tree.connectTwo")}
          </MenuItem>
        )}
        {people.length > 0 && (
          <>
            <MenuItem icon={<MapPin size={16} />} onSelect={() => setDialog("places")}>{t("tree.places")}</MenuItem>
            <MenuItem icon={<Printer size={16} />} href={`/trees/${treeId}/print`}>{t("tree.print")}</MenuItem>
          </>
        )}
        {canEdit && (
          <MenuItem icon={<FolderInput size={16} />} onSelect={() => setDialog("data")}>{t("tree.dataTitle")}</MenuItem>
        )}
        {canEdit && archived.length > 0 && (
          <MenuItem icon={<Archive size={16} />} onSelect={() => setDialog("archived")} hint={archived.length}>
            {t("tree.archivedTitle")}
          </MenuItem>
        )}
        <MenuItem icon={<CalendarDays size={16} />} href={`/trees/${treeId}/reunions`}>{t("reunion.title")}</MenuItem>
        <MenuItem icon={<CreditCard size={16} />} href={`/trees/${treeId}/billing`} hint={tree?.plan?.name}>
          {t("billing.title")}
        </MenuItem>
        {isOwner && (
          <>
            <MenuSeparator />
            <MenuItem icon={<Users size={16} />} onSelect={() => setDialog("members")}>{t("tree.members")}</MenuItem>
            <MenuItem icon={<Pencil size={16} />} onSelect={() => setDialog("rename")}>{t("tree.rename")}</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<Trash2 size={16} />} onSelect={handleDeleteTree} danger>{t("tree.deleteTree")}</MenuItem>
          </>
        )}
      </Menu>
    </div>
  );

  return (
    <div className="workspace">
      <TopBar wide context={context} actions={actions} />

      {error && <div className="error ws-error">{error}</div>}

      {canReview && !isOwner && (
        <div className="cr-banner" role="status">
          <span>{t("backup.reviewing", { n: tree?.owner_inactive_days ?? 0 })}</span>
        </div>
      )}
      {tree?.takeover_state && (
        <div className="cr-banner" role="status">
          <span>
            {tree.takeover_state === "request"
              ? t("backup.canRequest", { n: tree.owner_inactive_days ?? 0 })
              : tree.takeover_state === "waiting"
                ? t("backup.waiting")
                : t("backup.canConfirm")}
          </span>
          {tree.takeover_state !== "waiting" && (
            <button className="sm" onClick={takeover}>
              {tree.takeover_state === "request" ? t("backup.request") : t("backup.confirm")}
            </button>
          )}
        </div>
      )}
      {isOwner && (tree?.join_request_count ?? 0) > 0 && (
        <div className="cr-banner" role="status">
          <span>
            <b>
              {tree!.join_request_count === 1
                ? t("joinreq.bannerOne")
                : t("joinreq.banner", { n: tree!.join_request_count ?? 0 })}
            </b>
          </span>
          <button className="primary sm" onClick={() => setDialog("members")}>{t("joinreq.review")}</button>
        </div>
      )}
      {canReview && pending.length > 0 && (
        <div className="cr-banner" role="status">
          <span>
            <b>
              {pending.length === 1
                ? t("proposals.bannerOwnerOne")
                : t("proposals.bannerOwner", { n: pending.length })}
            </b>
            {oldestPending && (
              <span className="muted hide-sm"> · {t("proposals.bannerOldest", { when: relativeTime(oldestPending, locale) })}</span>
            )}
          </span>
          <button className="primary sm" onClick={() => openProposals(null)}>{t("proposals.review")}</button>
        </div>
      )}
      {!canReview && minePending.length > 0 && (
        <div className="cr-banner" role="status">
          <span>
            {minePending.length === 1
              ? t("proposals.bannerMineOne")
              : t("proposals.bannerMine", { n: minePending.length })}
          </span>
          <button className="sm" onClick={() => openProposals(null)}>{t("proposals.view")}</button>
        </div>
      )}

      <main className="ws-body">
        <div className="ws-canvas">
          {loaded && people.length === 0 ? (
            <div className="onboarding">
              <div className="empty-icon"><Sprout size={26} /></div>
              <h2 className="onboarding-title">{canEdit ? t("tree.onboardTitle") : t("tree.emptyPeople")}</h2>
              {canEdit && (
                <>
                  <p className="muted onboarding-text">{t("tree.onboardText")}</p>
                  <button className="primary" onClick={() => setGuided(true)}>
                    <UserPlus size={16} /> {t("guided.start")}
                  </button>
                  <button className="ghost" onClick={() => setDialog("addPerson")}>{t("tree.startSelf")}</button>
                  <ol className="onboarding-steps">
                    <li>{t("tree.step1")}</li>
                    <li>{t("tree.step2")}</li>
                    <li>{t("tree.step3")}</li>
                  </ol>
                </>
              )}
            </div>
          ) : (
            <TreeView
              people={people}
              relationships={relationships}
              coparents={coparents}
              ghosts={ghosts}
              variant="app"
              privateMarks={canEdit}
              view={view}
              mainRootId={tree?.main_root ?? null}
              centredId={mainId}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                if (id != null) setPanelOpen(true);
              }}
              onOpen={(id) => id > 0 && router.push(`/trees/${treeId}/person/${id}`)}
              insets={{ top: 0, right: docked ? PANEL_W + PANEL_GAP * 2 : 0, bottom: isPhone ? SHEET_PEEK : 0, left: 0 }}
              storageKey={`silsilah_line_${treeId}`}
              cameraRef={cameraRef}
              onCamera={(k) => setZoomK(k)}
              label={wordFill(words.canvas.label, { tree: tree?.name ?? "" })}
            />
          )}
          {people.length > 0 && (
            <>
              {/* Interim view switch and zoom bar (phase 03 places them for good, §12.10). */}
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", top: 10, left: railW + 10, right: 10, padding: 6, overflowX: "auto", pointerEvents: "none" }}>
                <div style={{ width: "max-content", pointerEvents: "auto" }}>
                  <SegmentedControl label={words.viewsLabel} value={view} onChange={setView}
                    options={VIEW_ORDER.map((v) => ({ value: v, label: words.views[v] }))} />
                </div>
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", left: railW + 16, bottom: isPhone ? SHEET_PEEK + 12 + 48 + 12 : 16 }}>
                <Legend audience={canEdit ? "member" : "redacted"} leluhur={view === "ancestors"} presentation={isPhone ? "sheet" : "popover"} />
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", right: 16 + (docked ? PANEL_W + PANEL_GAP * 2 : 0), bottom: isPhone ? SHEET_PEEK + 12 : 16 }}>
                <ZoomBar camera={cameraRef} k={zoomK} showReadout={bp === "tablet" || (bp === "desktop" && wide)}
                  toMe={tree?.my_person != null ? () => {
                    const p = tree.my_person as number;
                    setSelectedId(p);
                    cameraRef.current?.centerOn(p);
                  } : undefined} />
              </div>
            </>
          )}
        </div>

        {people.length > 0 && !isPhone && !panelOpen && (
          <button
            className="ws-panel-reopen tree-float"
            onClick={() => setPanelOpen(true)}
            title={t("tree.showPanel")}
            aria-label={t("tree.showPanel")}
          >
            <PanelRightOpen size={18} />
          </button>
        )}

        {people.length > 0 && isPhone && (
          <BottomSheet
            expanded={sheetExpanded}
            onExpandedChange={setSheetExpanded}
            label={t("tree.panelLabel")}
            expandLabel={t("tree.showPanel")}
            collapseLabel={t("tree.hidePanel")}
          >
            {panelContent}
          </BottomSheet>
        )}

        {people.length > 0 && !isPhone && panelOpen && (
          <aside className="ws-panel" aria-label={t("tree.panelLabel")}>
            <button
              className="icon-btn sm ghost ws-panel-close"
              onClick={() => setPanelOpen(false)}
              title={t("tree.hidePanel")}
              aria-label={t("tree.hidePanel")}
            >
              <PanelRightClose size={16} />
            </button>
            {panelContent}
          </aside>
        )}

        {isPhone && canEdit && people.length > 0 && !sheetExpanded && (
          <button
            className="fab primary"
            style={{ bottom: SHEET_PEEK + 64 }}
            onClick={() => setDialog("addPerson")}
            aria-label={t("tree.addPerson")}
            title={t("tree.addPerson")}
          >
            <Plus size={22} />
          </button>
        )}
      </main>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        people={people}
        actions={paletteActions}
        onPickPerson={focusPerson}
      />

      {dialog === "addPerson" && (
        <Modal title={t("tree.addPerson")} subtitle={t("tree.addPersonSub")} onClose={closeDialog}>
          <PersonForm
            submitLabel={t("tree.addPerson")}
            proposing={proposing}
            onCancel={closeDialog}
            onSubmit={async (values, note) => {
              const changes = new ChangeSet();
              const ref = changes.createPerson({ ...values });
              const result = await commit(treeId, changes, note);
              closeDialog();
              await reload();
              if (announceProposal(result)) return;
              const id = result?.refs[ref];
              if (id) focusPerson(id);
            }}
          />
        </Modal>
      )}

      {guided && (
        <div className="guided-float" role="dialog" aria-label={t("guided.start")}>
          <GuidedStart
            treeId={treeId}
            onSaved={async (id) => {
              await reload();
              if (id) focusPerson(id);
            }}
            onFinish={() => setGuided(false)}
          />
        </div>
      )}

      {dialog === "editPerson" && selected && (
        <Modal title={t("panel.editDetails")} subtitle={selected.name} onClose={closeDialog}>
          <PersonForm
            initial={selected}
            submitLabel={t("person.saveChanges")}
            proposing={proposing}
            onCancel={closeDialog}
            onSubmit={async (values, note) => {
              const result = await commit(treeId, new ChangeSet().updatePerson(selected, { ...values }), note);
              closeDialog();
              await reload();
              if (!announceProposal(result) && result) toast({ tone: "success", message: t("feedback.saved") });
            }}
          />
        </Modal>
      )}

      {orderParentIds != null && (() => {
        const parents = people.filter((p) => orderParentIds.includes(p.id));
        if (!parents.length) return null;
        return (
          <Modal title={t("order.title")} subtitle={parents.map((p) => p.name).join(" & ")} onClose={() => setOrderParentIds(null)}>
            <BirthOrderForm
              treeId={treeId}
              parents={parents}
              people={people}
              relationships={relationships}
              proposing={proposing}
              onCancel={() => setOrderParentIds(null)}
              onDone={async (result) => {
                setOrderParentIds(null);
                await reload();
                if (!announceProposal(result) && result) toast({ tone: "success", message: t("order.done") });
              }}
            />
          </Modal>
        );
      })()}

      {dialog === "merge" && selected && (
        <Modal title={t("merge.title")} subtitle={selected.name} onClose={closeDialog}>
          <MergeForm
            treeId={treeId}
            person={selected}
            initialOther={mergeWith}
            people={people}
            relationships={relationships}
            proposing={proposing}
            onCancel={closeDialog}
            onDone={async (result, keepId) => {
              closeDialog();
              await reload();
              if (announceProposal(result) || !result) return;
              const kept = people.find((p) => p.id === keepId);
              focusPerson(keepId);
              toast({
                tone: "success",
                message: t("merge.done", { name: kept?.name ?? "" }),
                action: canReview
                  ? {
                      label: t("common.undo"),
                      onAction: () =>
                        attempt(async () => {
                          await api.revertChangeRequest(treeId, result.request.id);
                          await reload();
                        }),
                    }
                  : undefined,
              });
            }}
          />
        </Modal>
      )}

      {dialog === "changeParents" && selected && (
        <Modal title={t("changeParents.title")} subtitle={selected.name} onClose={closeDialog}>
          <ChangeParentsForm
            treeId={treeId}
            child={selected}
            people={people}
            relationships={relationships}
            proposing={proposing}
            onCancel={closeDialog}
            onDone={async (result) => {
              closeDialog();
              await reload();
              if (!announceProposal(result) && result) toast({ tone: "success", message: t("changeParents.done") });
            }}
          />
        </Modal>
      )}

      {marriageRelId != null && (() => {
        const rel = relationships.find((r) => r.id === marriageRelId);
        if (!rel) return null;
        const names = [rel.person_a, rel.person_b].map((id) => people.find((p) => p.id === id)?.name ?? "?").join(" & ");
        return (
          <Modal title={t("marriage.title")} onClose={() => setMarriageRelId(null)}>
            <MarriageForm
              treeId={treeId}
              rel={rel}
              names={names}
              proposing={proposing}
              onCancel={() => setMarriageRelId(null)}
              onDone={async (result) => {
                setMarriageRelId(null);
                await reload();
                if (!announceProposal(result) && result) toast({ tone: "success", message: t("feedback.saved") });
              }}
            />
          </Modal>
        );
      })()}

      {dialog === "connect" && (
        <Modal title={t("tree.connect")} subtitle={t("tree.connectSub")} onClose={closeDialog}>
          <RelationshipForm
            people={people}
            anchorId={selectedId ?? undefined}
            onCancel={closeDialog}
            onSubmit={async ({ type, person_a, person_b, ...extra }) => {
              const result = await commit(treeId, new ChangeSet().link(type, person_a, person_b, extra));
              closeDialog();
              await reload();
              announceProposal(result);
            }}
          />
        </Modal>
      )}

      {dialog === "archived" && (
        <Modal title={t("tree.archivedTitle")} subtitle={t("tree.archivedSub")} onClose={closeDialog}>
          {archived.length === 0 ? (
            <p className="muted mb-0">{t("tree.noArchived")}</p>
          ) : (
            <div className="member-list">
              {archived.map((p) => (
                <div key={p.id} className="member-row">
                  <span className={`avatar ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                  <span className="grow truncate">{p.name}</span>
                  {isOwner && (
                    <button
                      className="icon-btn sm danger"
                      onClick={() => deleteForever(p.id, p.name)}
                      title={t("tree.deleteForever")}
                      aria-label={`${t("tree.deleteForever")}: ${p.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                  <button className="sm" onClick={() => restorePerson(p.id)}>
                    <ArchiveRestore size={15} /> {t("tree.restore")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {dialog === "rename" && tree && (
        <Modal title={t("tree.rename")} onClose={closeDialog}>
          <RenameForm
            initial={tree.name}
            onCancel={closeDialog}
            onSave={async (name) => {
              await api.updateTree(treeId, { name });
              closeDialog();
              await reload();
            }}
          />
        </Modal>
      )}

      {dialog === "members" && tree && (
        <Modal title={t("tree.members")} subtitle={t("tree.membersSub")} onClose={closeDialog} size="lg">
          <MembersPanel treeId={treeId} tree={tree} people={people} onTreeChanged={reload} />
        </Modal>
      )}

      {dialog === "proposals" && tree && (
        <Modal title={t("proposals.title")} subtitle={t("proposals.sub")} onClose={closeDialog} size="lg">
          <ProposalsPanel
            treeId={treeId}
            people={people}
            canReview={canReview}
            treeName={tree.name}
            personId={proposalsPerson}
            onChanged={reload}
          />
        </Modal>
      )}

      {dialog === "share" && tree && (
        <Modal title={t("tree.share")} subtitle={t("tree.shareSub")} onClose={closeDialog} size="lg">
          <ShareLinksPanel treeId={treeId} people={people} />
        </Modal>
      )}

      {dialog === "places" && tree && (
        <Modal title={t("tree.placesTitle")} subtitle={t("tree.placesSub")} onClose={closeDialog} size="lg">
          <PlacesPanel treeId={treeId} />
        </Modal>
      )}

      {dialog === "data" && tree && (
        <Modal title={t("tree.dataTitle")} subtitle={t("tree.dataSub")} onClose={closeDialog}>
          <DataPanel
            treeId={treeId}
            treeName={tree.name}
            onImported={() => reload()}
            canImport={isOwner || tree.approval_mode === "off"}
          />
        </Modal>
      )}

      {addRelative && addAnchor && (
        <Modal
          title={t("addrel.addKind", { kind: t(`kind.${addRelative}`) })}
          subtitle={t("tree.addPersonSub")}
          onClose={() => setAddRelative(null)}
        >
          <AddRelativeForm
            treeId={treeId}
            anchor={addAnchor}
            kind={addRelative}
            side={addSide}
            people={people}
            proposing={proposing}
            onCancel={() => setAddRelative(null)}
            onDone={async (result, personId) => {
              setAddRelative(null);
              await reload();
              if (announceProposal(result)) return;
              if (personId && !addForId) setSelectedId(personId);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function RenameForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        try {
          await onSave(name.trim());
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="tree-name">{t("tree.nameLabel")}</label>
      <input id="tree-name" value={name} onChange={(e) => setName(e.target.value)} required />
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button className="primary" type="submit" disabled={busy || !name.trim()}>
          {busy ? t("common.saving") : t("common.save")}
        </button>
      </div>
    </form>
  );
}
