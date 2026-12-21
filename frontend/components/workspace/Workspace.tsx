"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MousePointerClick, PanelRightClose, PanelRightOpen, Plus, Sprout, UserPlus } from "lucide-react";
import { ApiError, api, isPlanLimit } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { ChangeSet, commit, type CommitResult } from "@/lib/changes";
import { buildGhosts, proposalTitle, touchesPerson, type Ghosts } from "@/lib/proposals";
import { inboxCount as countInbox, notices, pickNotice, type NoticeKind } from "@/lib/notices";
import { depthAfterAdding, generationIndex } from "@/lib/generations";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { defaultRoot, familyGraph, lineageSet, rootFor } from "@/lib/lineage";
import { MQ, useBreakpoint } from "@/lib/breakpoints";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import { treeWords, wordFill } from "@/lib/tree-words";
import { likelyDuplicates } from "@/lib/duplicates";
import type { ChangeRequest, Coparent, Person, Relationship, Tree, TreeGraph, User } from "@/lib/types";
import type { TreeLayout } from "@/lib/tree-layout";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import TreeView, { type TreeCameraHandle, type TreeViewMode } from "@/components/tree-view/TreeView";
import Legend from "@/components/tree-view/Legend";
import ZoomBar from "@/components/tree-view/ZoomBar";
import CommandPalette from "@/components/tree-view/CommandPalette";
import { OccasionsDialog, useOccasions } from "@/components/occasions/OnThisDay";
import PersonDetailPanel from "@/components/person-detail/PersonDetailPanel";
import BottomSheet from "@/components/ui/BottomSheet";
import { useFeedback, type ToastInput } from "@/components/ui/Feedback";
import ShareButton from "@/components/share/ShareButton";
import ProposalCard from "@/components/proposals/ProposalCard";
import ClaimStrip from "@/components/proposals/ClaimStrip";
import type { RelativeKind } from "@/components/relationship-form/AddRelativeForm";
import WorkspaceDialogs from "./WorkspaceDialogs";
import ViewSwitch, { type ViewPill } from "./ViewSwitch";
import WorkspaceTopBar from "./WorkspaceTopBar";
import InboxPopover from "./InboxPopover";
import KeyboardHelp from "./KeyboardHelp";
import { VIEW_ORDER } from "./ViewSwitch";
import { topLayer } from "@/lib/layers";
import NoticeRow from "@/components/ui/NoticeRow";
import Dialog from "@/components/ui/Dialog";

const PANEL_W = 340;
const PANEL_GAP = 12;
/** Visible height of the phone bottom sheet when collapsed ("peek"). */
const SHEET_PEEK = 176;
/** Polling (spec-editor §6.6): every minute while visible, never twice within 5 s. */
const POLL_MS = 60_000;
const POLL_GAP_MS = 5_000;

export type WorkspaceDialog =
  | "addPerson"
  | "connect"
  | "share"
  | "data"
  | "places"
  | "archived"
  | "rename"
  | "editPerson"
  | "changeParents"
  | "merge"
  | null;

type Status = "loading" | "ready" | "denied" | "error";

/** A people search in pick mode: its question, and what happens with the answer. */
interface Pick {
  title: string;
  onPick: (id: number) => void;
}

/** What the workspace's parts need (CONTRACTS §5.2). */
export interface WorkspaceState {
  treeId: number;
  tree: Tree | null;
  status: Status;
  people: Person[];
  relationships: Relationship[];
  coparents: Coparent[];
  archived: Person[];
  pending: ChangeRequest[];
  /** The viewer's own approved or rejected proposals not seen yet. */
  decisions: ChangeRequest[];
  ghosts: Ghosts;
  selected: Person | null;
  selectedId: number | null;
  /** The root of the open view: the Jalur and the panel's first line start here (DECISIONS §11.5). */
  centredId: number | null;
  view: TreeViewMode;
  canEdit: boolean;
  canReview: boolean;
  isOwner: boolean;
  proposing: boolean;
  select: (id: number | null, opts?: { centre?: boolean }) => void;
  openComposer: (anchorId: number | null, kind?: RelativeKind) => void;
  openDialog: (d: Exclude<WorkspaceDialog, null>) => void;
  refresh: () => Promise<void>;
  camera: React.RefObject<TreeCameraHandle | null>;
  // Today's forms (WorkspaceDialogs), until phase 04 replaces them.
  dialog: WorkspaceDialog;
  closeDialog: () => void;
  toast: (input: ToastInput) => void;
  attempt: (fn: () => Promise<void>) => Promise<void>;
  announceProposal: (result: CommitResult | null) => boolean;
  deleteForever: (id: number, name: string, wasSelected?: boolean) => Promise<void>;
  restorePerson: (id: number, reselect?: boolean) => Promise<void>;
  addRelative: RelativeKind | null;
  setAddRelative: (k: RelativeKind | null) => void;
  addSide: "father" | "mother" | undefined;
  addForId: number | null;
  mergeWith: number | undefined;
  orderParentIds: number[] | null;
  setOrderParentIds: (ids: number[] | null) => void;
  marriageRelId: number | null;
  setMarriageRelId: (id: number | null) => void;
  guided: boolean;
  setGuided: (on: boolean) => void;
  review: (cr: ChangeRequest) => void;
  takeover: () => void;
}

/** Keep the old object when nothing changed, so memos and the tree do not run again. */
function same<V>(cur: V, next: V): V {
  return JSON.stringify(cur) === JSON.stringify(next) ? cur : next;
}

const anyDialogOpen = () =>
  typeof document !== "undefined" && !!document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');

function readKey(store: "local" | "session", key: string): string | null {
  try {
    return (store === "local" ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}
function writeKey(store: "local" | "session", key: string, value: string | null) {
  try {
    const s = store === "local" ? localStorage : sessionStorage;
    if (value == null) s.removeItem(key);
    else s.setItem(key, value);
  } catch {
    /* private mode: nothing is remembered */
  }
}

/** The signed-in tree page (DECISIONS §9.2): one component that loads the tree once from /graph/ and owns the view. */
export default function Workspace({ treeId }: { treeId: number }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const words = treeWords(locale);
  const { toast, confirm } = useFeedback();
  const cameraRef = useRef<TreeCameraHandle>(null);
  const [zoomK, setZoomK] = useState(1);
  const bp = useBreakpoint();
  /** The generation rail's width (DECISIONS §8.8): the interim controls keep clear of it. */
  const railW = bp === "desktop" ? 64 : 36;
  const wide = useMediaQuery(MQ.wide);
  const isPhone = useMediaQuery(PHONE_QUERY);

  // ---- data ----
  const [status, setStatus] = useState<Status>("loading");
  const [loadError, setLoadError] = useState<unknown>(null);
  const [tree, setTree] = useState<Tree | null>(null);
  const [graph, setGraph] = useState<TreeGraph | null>(null);
  const [pending, setPending] = useState<ChangeRequest[]>([]);
  const [decided, setDecided] = useState<ChangeRequest[]>([]);
  const ready = useRef(false);
  const lastRefresh = useRef(0);
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    api.me().then(setUser).catch(() => setUser(null));
  }, []);
  const occasions = useOccasions(treeId);

  const refresh = useCallback(async () => {
    lastRefresh.current = Date.now();
    try {
      const [tr, g, prs, dec] = await Promise.all([
        api.getTree(treeId),
        api.getGraph(treeId),
        api.listChangeRequests(treeId, { status: "pending" }).catch(() => [] as ChangeRequest[]),
        api.listChangeRequests(treeId, { status: "approved,rejected", mine: true, limit: 20 }).catch(() => [] as ChangeRequest[]),
      ]);
      setTree((cur) => same(cur, tr));
      setGraph(g); // the same object on a 304: React skips the render
      setPending((cur) => same(cur, prs));
      setDecided((cur) => same(cur, dec));
      ready.current = true;
      setStatus("ready");
    } catch (err) {
      // A failed later refresh keeps the last data and stays silent.
      if (ready.current) return;
      setLoadError(err);
      setStatus(err instanceof ApiError && (err.status === 403 || err.status === 404) ? "denied" : "error");
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace(`/login?next=/trees/${treeId}`);
      return;
    }
    refresh();
  }, [treeId, refresh, router]);

  // Read again every minute while visible, when the page comes back, never twice within 5 s, never under a dialog.
  useEffect(() => {
    const again = () => {
      if (!ready.current || document.visibilityState !== "visible" || anyDialogOpen()) return;
      if (Date.now() - lastRefresh.current < POLL_GAP_MS) return;
      refresh();
    };
    const timer = window.setInterval(again, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && again();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", again);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", again);
    };
  }, [refresh]);

  const people = useMemo(() => graph?.people ?? [], [graph]);
  const relationships = useMemo(() => graph?.relationships ?? [], [graph]);
  const coparents = useMemo(() => graph?.coparents ?? [], [graph]);
  const archived = useMemo(() => graph?.archived ?? [], [graph]);
  const ghosts = useMemo(() => buildGhosts(pending, treeId), [pending, treeId]);

  // Decisions on the viewer's own proposals that they have not seen yet.
  const seenKey = `silsilah_inbox_seen_${treeId}`;
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => {
    let v = readKey("local", seenKey);
    if (v == null) {
      v = new Date().toISOString();
      writeKey("local", seenKey, v);
    }
    setSeen(v);
  }, [seenKey]);
  const decisions = useMemo(
    () => (seen == null ? [] : decided.filter((cr) => !cr.auto_applied && cr.reviewed_at != null && cr.reviewed_at > seen)),
    [decided, seen]
  );

  // The tree opened last comes first on "Pohon saya".
  useEffect(() => {
    if (status !== "ready") return;
    let list: number[] = [];
    try {
      const v = JSON.parse(readKey("local", "silsilah_last_trees") ?? "[]");
      if (Array.isArray(v)) list = v.filter((x) => typeof x === "number");
    } catch {
      /* a broken value starts again */
    }
    writeKey("local", "silsilah_last_trees", JSON.stringify([treeId, ...list.filter((x) => x !== treeId)].slice(0, 20)));
  }, [status, treeId]);

  const canEdit = tree?.my_role === "owner" || tree?.my_role === "editor";
  const isOwner = tree?.my_role === "owner";
  const proposing = tree?.my_write_mode === "propose";
  const canReview = !!tree?.my_can_review;

  // ---- view state ----
  const [view, setView] = useState<TreeViewMode>("lineage");
  const [lineRoot, setLineRoot] = useState<number | null>(null); // null = the main line
  const [start, setStart] = useState<number | null>(null); // Leluhur and Keturunan
  const g = useMemo(() => familyGraph(people, relationships), [people, relationships]);
  const mainRoot = tree?.main_root != null && g.byId.has(tree.main_root) ? tree.main_root : defaultRoot(g);
  const root = lineRoot != null && g.byId.has(lineRoot) ? lineRoot : mainRoot;
  const line = useMemo(() => (root == null ? new Set<number>() : lineageSet(g, root)), [g, root]);
  const viewRoot = view === "lineage" ? root : view === "all" ? mainRoot : start;
  const lineKey = `silsilah_line_${treeId}`;
  const lineRead = useRef(false);
  useEffect(() => {
    if (!graph || lineRead.current) return;
    lineRead.current = true;
    const v = Number(readKey("local", lineKey));
    if (readKey("local", lineKey) != null && Number.isFinite(v)) setLineRoot(v);
  }, [graph, lineKey]);
  useEffect(() => {
    if (!lineRead.current || mainRoot == null) return;
    writeKey("local", lineKey, lineRoot == null || lineRoot === mainRoot ? null : String(lineRoot));
  }, [lineRoot, mainRoot, lineKey]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = people.find((p) => p.id === selectedId) || null;
  const selectedReal = selected?.id ?? null;
  const recent = useRef<number[]>([]);
  const drawn = useRef<Set<number> | null>(null);
  const centreNext = useRef<number | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const nameOf = useCallback((id: number | null) => {
    if (id == null) return "";
    const p = g.byId.get(id);
    return p ? fullName(p) : "";
  }, [g]);

  /** The one way to select (and, with `centre`, to move the camera once). */
  const select = useCallback(
    (id: number | null, opts?: { centre?: boolean }) => {
      const replace = (search: string) =>
        window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", search || window.location.pathname);
      if (id == null) {
        setSelectedId(null);
        replace("");
        return;
      }
      let anchor: number | null = id;
      if (id < 0) {
        const link = ghosts.relationships.find((r) => (r.person_a === id && r.person_b > 0) || (r.person_b === id && r.person_a > 0));
        anchor = link ? (link.person_a === id ? link.person_b : link.person_a) : null;
      }
      const toLine = () => {
        if (anchor != null && g.byId.has(anchor) && !line.has(anchor)) setLineRoot(rootFor(g, anchor));
      };
      if (view === "lineage") toLine();
      else if ((view === "ancestors" || view === "descendants") && drawn.current && !drawn.current.has(id)) {
        setView("lineage");
        toLine();
      }
      setSelectedId(id);
      setPanelOpen(true);
      if (id > 0) recent.current = [id, ...recent.current.filter((x) => x !== id)].slice(0, 5);
      replace(id > 0 ? `?p=${id}` : "");
      if (opts?.centre) centreNext.current = id;
    },
    [ghosts, g, line, view]
  );

  // Centre after the commit, so a new line is laid out first.
  useEffect(() => {
    if (centreNext.current == null) return;
    const id = centreNext.current;
    centreNext.current = null;
    cameraRef.current?.centerOn(id);
  });

  const changeView = useCallback(
    (v: TreeViewMode) => {
      if (v === "ancestors" || v === "descendants") setStart(selectedReal ?? tree?.my_person ?? mainRoot);
      setView(v);
    },
    [selectedReal, tree?.my_person, mainRoot]
  );

  // ---- dialogs and forms ----
  const [dialog, setDialog] = useState<WorkspaceDialog>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  const [marriageRelId, setMarriageRelId] = useState<number | null>(null);
  const [guided, setGuided] = useState(false);
  const [addRelative, setAddRelative] = useState<RelativeKind | null>(null);
  const [addSide, setAddSide] = useState<"father" | "mother" | undefined>(undefined);
  const [addForId, setAddForId] = useState<number | null>(null);
  const [mergeWith, setMergeWith] = useState<number | undefined>(undefined);
  const [orderParentIds, setOrderParentIds] = useState<number[] | null>(null);
  const [palette, setPalette] = useState<Pick | "search" | null>(null);

  // First selection, once: ?usulan=, else ?p=, else the viewer's own person; then ?panel=.
  const firstDone = useRef(false);
  useEffect(() => {
    if (status !== "ready" || !tree || firstDone.current) return;
    firstDone.current = true;
    const q = new URLSearchParams(window.location.search);
    const usulan = Number(q.get("usulan"));
    const p = Number(q.get("p"));
    const cr = usulan ? pending.find((x) => x.id === usulan) : undefined;
    if (cr) {
      const ghost = [...ghosts.ghostRequest.entries()].find(([, rid]) => rid === cr.id)?.[0];
      const touched = people.find((x) => touchesPerson(cr, x.id))?.id;
      const id = ghost ?? touched;
      if (id != null) select(id, { centre: true });
    } else if (p && g.byId.has(p)) select(p, { centre: true });
    else if (tree.my_person != null && g.byId.has(tree.my_person)) select(tree.my_person);
    const panel = q.get("panel");
    if (panel === "bagikan") setDialog("share");
    else if (panel === "arsip") setDialog("archived");
  }, [status, tree, pending, ghosts, people, g, select]);

  // Generation depth for the free plan's limit (the server still enforces it).
  const gens = useMemo(() => generationIndex(people.map((p) => p.id), relationships), [people, relationships]);

  const selectedGhostRequest =
    selectedId != null && selectedId < 0 ? pending.find((cr) => cr.id === ghosts.ghostRequest.get(selectedId)) ?? null : null;

  // A parent's spouse who isn't ALSO a parent of the selected person is a likely missing co-parent.
  const coParentSuggestions: Person[] = useMemo(() => {
    if (!selected) return [];
    const parentIds = relationships.filter((r) => r.type === "parent_child" && r.person_b === selected.id).map((r) => r.person_a);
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

  // ---- handlers (moved from the page unchanged, except refresh() and humanizeError) ----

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

  /** Start adding a relative: the locked case explains itself instead of opening a form that would fail on save. */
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
      select(personId);
    }
    setAddSide(side);
    setAddRelative(kind);
  }

  /** CONTRACTS §5.2: every add entry calls this; phase 04 swaps the body, never the signature. */
  function openComposer(anchorId: number | null, kind?: RelativeKind) {
    if (anchorId != null) return requestAdd(anchorId, kind ?? "child");
    setPalette({ title: t("workspace.pickAnchor"), onPick: (id) => requestAdd(id, kind ?? "child") });
  }

  /** Owner: the tree opens on this person's family line for everyone. */
  async function pinMainLine(p: Person) {
    const unpin = tree?.main_root === p.id;
    await attempt(async () => {
      await api.updateTree(treeId, { main_root: unpin ? null : p.id });
      await refresh();
      toast({ tone: "success", message: unpin ? t("lineage.unpinned") : t("lineage.pinned", { name: p.name }) });
    });
  }

  /** Show a proposal: its ghost, else the first real person it touches; the panel shows it. */
  function review(cr: ChangeRequest) {
    const ghost = [...ghosts.ghostRequest.entries()].find(([, rid]) => rid === cr.id)?.[0];
    const id = ghost ?? people.find((p) => touchesPerson(cr, p.id))?.id;
    if (id != null) select(id, { centre: true });
  }

  function openProposals(personId: number | null = null) {
    router.push(`/trees/${treeId}/usulan${personId != null ? `?p=${personId}` : ""}`);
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
      await refresh();
      announceProposal(result);
    });
  }

  // Run an action; surface failures as an error toast instead of throwing.
  async function attempt(fn: () => Promise<void>) {
    try {
      await fn();
    } catch (err) {
      // Plan limits already get their own sheet.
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
      await refresh();
      if (announceProposal(result)) return;
      toast({
        message: t(p.is_living ? "feedback.markedDeceased" : "feedback.markedLiving", { name: p.name }),
        action: {
          label: t("common.undo"),
          onAction: () =>
            attempt(async () => {
              await commit(treeId, new ChangeSet().updatePerson({ ...p, is_living: !p.is_living }, { is_living: p.is_living }));
              await refresh();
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
      await refresh();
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
      await refresh();
      if (announceProposal(result)) return;
      select(null);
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
      await refresh();
      if (announceProposal(result)) return;
      toast({
        message: t("feedback.disconnected", { a: name, b: otherName }),
        action: rel
          ? {
              label: t("common.undo"),
              onAction: () =>
                attempt(async () => {
                  await commit(treeId, new ChangeSet().relink(rel));
                  await refresh();
                }),
            }
          : undefined,
      });
    });
  }

  async function restorePerson(id: number, reselect = false) {
    await attempt(async () => {
      const result = await commit(treeId, new ChangeSet().restore(id));
      await refresh();
      if (announceProposal(result)) return;
      if (reselect) select(id);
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
      if (wasSelected) select(null);
      await refresh();
    });
  }

  // ---- the line pill (step 10) ----
  const pickLine = (then: (id: number) => void) => setPalette({ title: t("workspace.pickLine"), onPick: then });
  let pill: ViewPill | null = null;
  if (view === "lineage" && root != null && mainRoot != null && root !== mainRoot) {
    pill = {
      label: t("view.line.lineage", { name: nameOf(root) }),
      items: [
        { label: t("view.mainLine", { name: nameOf(mainRoot) }), onSelect: () => setLineRoot(null) },
        { label: t("view.other"), onSelect: () => pickLine((id) => select(id, { centre: true })) },
      ],
    };
  } else if ((view === "ancestors" || view === "descendants") && start != null && selectedReal != null && selectedReal !== start) {
    pill = {
      label: t(`view.line.${view}`, { name: nameOf(start) }),
      items: [
        { label: t("view.from", { name: nameOf(selectedReal) }), onSelect: () => setStart(selectedReal) },
        { label: t("view.other"), onSelect: () => pickLine((id) => setStart(id)) },
      ],
    };
  }

  const docked = !isPhone && panelOpen && people.length > 0;
  const selectedPendingCount = selected ? pending.filter((cr) => touchesPerson(cr, selected.id)).length : 0;

  const ws: WorkspaceState = {
    treeId,
    tree,
    status,
    people,
    relationships,
    coparents,
    archived,
    pending,
    decisions,
    ghosts,
    selected,
    selectedId,
    centredId: viewRoot,
    view,
    canEdit,
    canReview,
    isOwner,
    proposing,
    select,
    openComposer,
    openDialog: setDialog,
    refresh,
    camera: cameraRef,
    dialog,
    closeDialog,
    toast,
    attempt,
    announceProposal,
    deleteForever,
    restorePerson,
    addRelative,
    setAddRelative,
    addSide,
    addForId,
    mergeWith,
    orderParentIds,
    setOrderParentIds,
    marriageRelId,
    setMarriageRelId,
    guided,
    setGuided,
    review,
    takeover,
  };

  const panelContent = selectedGhostRequest ? (
    <div className="panel-proposal">
      <div className="eyebrow">{t("proposals.ghostTitle")}</div>
      <ProposalCard treeId={treeId} cr={selectedGhostRequest} people={people} canReview={canReview} treeName={tree?.name} onChanged={() => refresh()} />
    </div>
  ) : selected ? (
    <>
      {selectedPendingCount > 0 && (
        <button type="button" className="panel-pending" onClick={() => openProposals(selected.id)}>
          <span className="panel-pending-dot" aria-hidden>{selectedPendingCount}</span>
          <span className="grow">
            {selectedPendingCount === 1 ? t("proposals.personPendingOne") : t("proposals.personPending", { n: selectedPendingCount })}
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
        onAddRelative={(kind) => openComposer(selected.id, kind)}
        onRecenter={(id) => select(id, { centre: true })}
        onSelectPerson={(id) => select(id, { centre: true })}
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
      {tree && <ClaimStrip treeId={treeId} tree={tree} person={selected} onChanged={refresh} />}
    </>
  ) : (
    <div className="panel-empty">
      <div className="empty-icon"><MousePointerClick size={24} /></div>
      <p className="muted mb-0">{t("tree.selectEmpty")}</p>
    </div>
  );

  const pick = palette && palette !== "search" ? palette : null;
  const [shareOpen, setShareOpen] = useState(false);
  const [occasionsOpen, setOccasionsOpen] = useState(false);
  const inboxAnchor = useRef<HTMLSpanElement>(null);
  const inboxCount = tree ? countInbox(tree, pending, decisions) : 0;
  const [inboxOpen, setInboxOpen] = useState(false);
  // "Usulan" may sit in ⋯ (the last fit step): the popover then stands by ⋯.
  const inboxAt = useMemo(
    () => ({
      get current(): HTMLElement | null {
        return inboxAnchor.current ?? document.querySelector<HTMLElement>('[data-testid="more-button"]');
      },
    }),
    []
  );
  const [whyOpen, setWhyOpen] = useState(false);
  const [dismissed, setDismissed] = useState(0);
  const [keysOpen, setKeysOpen] = useState(false);

  // The keys of spec-editor §8.1 that move around the tree; the canvas handles its own first (defaultPrevented).
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.closest("input, textarea, select, [contenteditable='true']"))) return;
    if (anyDialogOpen()) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      setPalette("search");
      return;
    }
    if (e.key === "Escape") {
      const top = topLayer();
      if (top) top();
      else if (selectedId != null) select(null);
      return;
    }
    if (mod || e.altKey) return;
    const inScope =
      !target || target === document.body || !!target.closest("#pohon, .ws-panel, [data-testid='person-panel'], [data-testid='person-sheet'], .sheet");
    if (!inScope) return;
    const go = (id: number | null | undefined) => id != null && g.byId.has(id) && select(id, { centre: true });
    const k = e.key;
    let done = true;
    if (k === "/") setPalette("search");
    else if (k === "Home") {
      if (tree?.my_person != null) go(tree.my_person);
    } else if (k === "End") go(viewRoot);
    else if (k === "c" || k === "C") {
      if (selectedId != null) cameraRef.current?.centerOn(selectedId);
    } else if (k >= "1" && k <= "4") changeView(VIEW_ORDER[Number(k) - 1]);
    else if (k === "f" || k === "F") {
      if (selectedReal != null) cameraRef.current?.toggleFold(selectedReal);
    } else if (k === "i" || k === "I") openInbox();
    else if (k === "?") setKeysOpen(true);
    else done = false;
    if (done) e.preventDefault();
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyRef.current(e);
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, []);
  const openInbox = () => {
    writeKey("local", seenKey, new Date().toISOString()); // the decisions on screen stay until it closes
    setInboxOpen(true);
  };
  const closeInbox = () => {
    setInboxOpen(false);
    setSeen(readKey("local", seenKey));
  };
  const notice = useMemo(() => {
    if (!tree) return null;
    const list = notices({
      tree,
      people: people.length,
      pending,
      decisions,
      view,
      nameOf: (id) => nameOf(id) || null,
      titleOf: (cr) => proposalTitle(cr, t, people),
      t,
    });
    return pickNotice(list, (kind) => readKey("session", `silsilah_notice_${treeId}_${kind}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, people, pending, decisions, view, nameOf, t, treeId, dismissed]);
  function noticeAction(kind: NoticeKind): { onClick?: () => void; href?: string } {
    const mine = pending.filter((cr) => cr.is_mine);
    switch (kind) {
      case "takeover":
        return { onClick: takeover };
      case "review":
        return { onClick: () => pending[0] && review(pending[0]) };
      case "join":
        return { href: `/trees/${treeId}/anggota` };
      case "decision":
        return { onClick: openInbox };
      case "mine":
        return { onClick: () => mine[0] && review(mine[0]) };
      case "suggestOnly":
        return { onClick: () => setWhyOpen(true) };
      case "claim":
        return { onClick: () => setPalette({ title: t("notice.claim"), onPick: (id) => select(id, { centre: true }) }) };
      default:
        return {};
    }
  }
  const atPeopleLimit = tree?.entitlements?.max_people != null && people.length >= tree.entitlements.max_people;

  // The tree repaints only when its own props change: a popover closing, a poll that changed nothing or the zoom
  // readout never commit the canvas (spec-editor §3.2, gate check tree-commits).
  const selectRef = useRef(select);
  selectRef.current = select;
  const onTreeSelect = useCallback((id: number | null) => selectRef.current(id), []);
  const onTreeOpen = useCallback((id: number) => id > 0 && router.push(`/trees/${treeId}/person/${id}`), [router, treeId]);
  const onTreeLayout = useCallback((layout: TreeLayout) => {
    drawn.current = new Set(layout.nodes.map((n) => n.id));
  }, []);
  const insetRight = docked ? PANEL_W + PANEL_GAP * 2 : 0;
  const insetBottom = isPhone ? SHEET_PEEK : 0;
  const insets = useMemo(() => ({ top: 0, right: insetRight, bottom: insetBottom, left: 0 }), [insetRight, insetBottom]);
  const treeLabel = wordFill(words.canvas.label, { tree: tree?.name ?? "" });
  const mainRootId = tree?.main_root ?? null;
  const treeView = useMemo(
    () => (
      <TreeView
        people={people}
        relationships={relationships}
        coparents={coparents}
        ghosts={ghosts}
        variant="app"
        privateMarks={canEdit}
        view={view}
        lineRootId={view === "all" ? null : viewRoot}
        mainRootId={mainRootId}
        centredId={viewRoot}
        selectedId={selectedId}
        onSelect={onTreeSelect}
        onOpen={onTreeOpen}
        insets={insets}
        storageKey={lineKey}
        cameraRef={cameraRef}
        onCamera={setZoomK}
        onLayout={onTreeLayout}
        label={treeLabel}
      />
    ),
    [people, relationships, coparents, ghosts, canEdit, view, viewRoot, mainRootId, selectedId, onTreeSelect, onTreeOpen, insets, lineKey, onTreeLayout, treeLabel]
  );

  return (
    <div className="wk">
      <a className="wk-skip btn" href="#pohon">{t("workspace.skip")}</a>
      <h1 className="sr-only">{t("workspace.title", { tree: tree?.name ?? "" })}</h1>
      <WorkspaceTopBar
        ws={ws}
        user={user}
        occasions={occasions}
        generations={gens.total}
        inboxCount={inboxCount}
        inboxAnchor={inboxAnchor}
        onInbox={openInbox}
        onSearch={() => setPalette("search")}
        onShare={() => setShareOpen(true)}
        onOccasions={() => setOccasionsOpen(true)}
        onKeys={() => setKeysOpen(true)}
        onAdd={() =>
          atPeopleLimit
            ? openUpgradeSheet({ limit: "people", allowed: tree!.entitlements!.max_people })
            : openComposer(selectedReal)
        }
        addLocked={atPeopleLimit}
        addOutline={selectedGhostRequest != null}
        onDeleteTree={handleDeleteTree}
        onOnline={() => {
          toast({ message: t("save.online") });
          refresh();
        }}
      />

      {status === "error" && <div className="error ws-error">{humanizeError(loadError, t)}</div>}
      {status === "denied" && <div className="error ws-error">{humanizeError(loadError, t)}</div>}

      {notice && (
        <div data-testid="notice-row" className="anim-fade-in">
          <NoticeRow
            tone={notice.tone}
            action={notice.action ? { label: notice.action, ...noticeAction(notice.kind) } : undefined}
            onDismiss={() => {
              writeKey("session", `silsilah_notice_${treeId}_${notice.kind}`, String(notice.count));
              setDismissed((n) => n + 1);
            }}
          >
            {notice.head}
            {notice.detail && <span className="rest"> · {notice.detail}</span>}
          </NoticeRow>
        </div>
      )}

      <main className="wk-body">
        <div className="wk-canvas" id="pohon" tabIndex={-1}>
          {status === "ready" && people.length === 0 ? (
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
            treeView
          )}
          {people.length > 0 && (
            <>
              {/* Interim view switch and zoom bar (Part B places them for good, §12.10). */}
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", top: 10, left: railW + 10, right: 10, padding: 6, overflowX: "auto", pointerEvents: "none" }}>
                <div style={{ width: "max-content", pointerEvents: "auto", display: "flex", gap: 8, alignItems: "center" }}>
                  <ViewSwitch view={view} onChange={changeView} pill={pill} />
                </div>
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", left: railW + 16, bottom: isPhone ? SHEET_PEEK + 12 + 48 + 12 : 16 }}>
                <Legend audience={canEdit ? "member" : "redacted"} leluhur={view === "ancestors"} presentation={isPhone ? "sheet" : "popover"} />
              </div>
              <div style={{ position: "absolute", zIndex: "var(--z-canvas-chrome)", right: 16 + (docked ? PANEL_W + PANEL_GAP * 2 : 0), bottom: isPhone ? SHEET_PEEK + 12 : 16 }}>
                <ZoomBar
                  camera={cameraRef}
                  k={zoomK}
                  showReadout={bp === "tablet" || (bp === "desktop" && wide)}
                  toMe={tree?.my_person != null ? () => select(tree.my_person as number, { centre: true }) : undefined}
                />
              </div>
            </>
          )}
        </div>

        {people.length > 0 && !isPhone && !panelOpen && (
          <button className="ws-panel-reopen tree-float" onClick={() => setPanelOpen(true)} title={t("tree.showPanel")} aria-label={t("tree.showPanel")}>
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
            <button className="icon-btn sm ghost ws-panel-close" onClick={() => setPanelOpen(false)} title={t("tree.hidePanel")} aria-label={t("tree.hidePanel")}>
              <PanelRightClose size={16} />
            </button>
            {panelContent}
          </aside>
        )}

        {isPhone && canEdit && people.length > 0 && !sheetExpanded && (
          <button className="fab primary" style={{ bottom: SHEET_PEEK + 64 }} onClick={() => setDialog("addPerson")} aria-label={t("tree.addPerson")} title={t("tree.addPerson")}>
            <Plus size={22} />
          </button>
        )}
      </main>

      <CommandPalette
        open={palette != null}
        onClose={() => setPalette(null)}
        people={people}
        relationships={relationships}
        title={pick?.title}
        meId={tree?.my_person ?? null}
        recent={recent.current}
        onPickPerson={(id) => {
          setPalette(null);
          if (pick) pick.onPick(id);
          else select(id, { centre: true });
          setSheetExpanded(false); // the phone sheet goes back to its peek
        }}
      />
      <KeyboardHelp open={keysOpen} onClose={() => setKeysOpen(false)} />

      <WorkspaceDialogs ws={ws} />
      <InboxPopover open={inboxOpen} onClose={closeInbox} anchorRef={inboxAt} ws={ws} />
      <Dialog open={whyOpen} onClose={() => setWhyOpen(false)} title={t("notice.suggestOnly")} width={440}>
        <p>{t("workspace.overLimit")}</p>
      </Dialog>
      {tree && ws.canEdit && (
        <ShareButton treeId={treeId} treeName={tree.name} onManage={() => setDialog("share")} open={shareOpen} onClose={() => setShareOpen(false)} />
      )}
      {occasions && occasions.length > 0 && (
        <OccasionsDialog open={occasionsOpen} onClose={() => setOccasionsOpen(false)} treeId={treeId} occasions={occasions} />
      )}
    </div>
  );
}
