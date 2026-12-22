"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { ApiError, api, isPlanLimit } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { announceSave, ChangeSet, commit, newIdempotencyKey, undoCommit, type CommitResult } from "@/lib/changes";
import { isRetryable, retryDelay, RETRY_EVENT } from "@/lib/save-retry";
import { takeDraft } from "@/lib/form-draft";
import type { GuidedMode } from "@/lib/guided";
import GuidedStart from "@/components/onboarding/GuidedStart";
import { familyOf, kindReasons, type RelativeKind } from "@/lib/composer";
import { dropUndo, newestUndoable, pushUndo, type UndoEntry } from "@/lib/undo";
import { buildGhosts, proposalTitle, touchesPerson, type Ghosts } from "@/lib/proposals";
import { inboxCount as countInbox, notices, pickNotice, type NoticeKind } from "@/lib/notices";
import { depthAfterAdding, generationIndex } from "@/lib/generations";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { defaultRoot, descendantSet, familyGraph, foldedFamilies, lineageSet, rootFor } from "@/lib/lineage";
import { MQ, useBreakpoint } from "@/lib/breakpoints";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { treeWords, wordFill } from "@/lib/tree-words";
import { likelyDuplicates } from "@/lib/duplicates";
import type { ChangeRequest, Coparent, Person, Relationship, Tree, TreeGraph, User } from "@/lib/types";
import type { TreeLayout } from "@/lib/tree-layout";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import TreeView, { type TreeCameraHandle, type TreeViewMode } from "@/components/tree-view/TreeView";
import CommandPalette from "@/components/tree-view/CommandPalette";
import { OccasionsDialog, useOccasions } from "@/components/occasions/OnThisDay";
import type { Detent } from "@/components/ui/BottomSheet";
import { useFeedback, type ToastInput } from "@/components/ui/Feedback";
import ShareButton from "@/components/share/ShareButton";
import { focusComposer, type RelativeComposerProps } from "@/components/relative-composer/RelativeComposer";
import { ClaimPicker } from "@/components/proposals/ClaimStrip";
import WorkspaceDialogs from "./WorkspaceDialogs";
import PersonPanel, { type PanelView } from "./PersonPanel";
import PersonSheet, { ViewSheet } from "./PersonSheet";
import { type ViewPill } from "./ViewSwitch";
import CanvasControls from "./CanvasControls";
import ContextBar from "./ContextBar";
import { EmptyTree, PanelSkeleton, WorkspaceError, WorkspaceSkeleton } from "./WorkspaceStates";
import WorkspaceTopBar from "./WorkspaceTopBar";
import InboxPopover from "./InboxPopover";
import KeyboardHelp from "./KeyboardHelp";
import { VIEW_ORDER } from "./ViewSwitch";
import { pushLayer, topLayer } from "@/lib/layers";
import NoticeRow from "@/components/ui/NoticeRow";
import Dialog from "@/components/ui/Dialog";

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
  | "changeParents"
  | "merge"
  | null;

type Status = "loading" | "ready" | "denied" | "error";

/** A people search in pick mode: its question, and what happens with the answer. */
interface Pick {
  title: string;
  onPick: (id: number) => void;
}

/** The panel's view (spec-editor §2.5): the person, or a form beside the tree (phase 04). */
export interface PanelViewState {
  view: PanelView;
  kind?: RelativeKind; // composer; undefined = chooser
  context?: RelativeComposerProps["context"];
  /** Composer chooser opened by the key T: the last kind is already chosen. */
  preselect?: boolean;
  anchorId?: number | null; // composer; null = "untuk siapa?"
  /** The form's values kept across a 401 (lib/form-draft.ts): its initial state. */
  draft?: unknown;
  relationshipId?: number; // marriage, link
  requestId?: number; // review
  mode?: "edit" | "suggest" | "wafat"; // edit
}

export interface SaveOptions {
  /** The toast of an applied change, and what "Urungkan" names. */
  summary: string;
  note?: string;
  /** The toast of a change that waits for the admin; default "Diajukan untuk ditinjau: {summary}. …". */
  pending?: string;
  after?: (result: CommitResult) => void;
  /** The toast's one action instead of "Urungkan" ("Lihat" after a restore); Ctrl/⌘ + Z still takes it back. */
  action?: { label: string; onAction: () => void };
  /** Runs after "Urungkan" took the change back (archive: select the person again). */
  onUndo?: () => void;
  /** The save met no answer or a server error and waits to be sent again: the form turns read-only and says so. */
  onRetrying?: () => void;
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
  /** The object api.getGraph gave: a new one only when the tree changed (useFamily asks /family/ again then). */
  graph: TreeGraph | null;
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
  openComposer: (anchorId: number | null, kind?: RelativeKind, context?: RelativeComposerProps["context"]) => void;
  /** The open panel view and how to change it (phase 04). */
  viewState: PanelViewState;
  openView: (next: PanelViewState) => Promise<void>;
  /** Back to the person view; false when a dirty form was kept. */
  closeView: () => Promise<boolean>;
  /** A view reports whether it holds unsaved input (the dirty guard asks before leaving). */
  setViewDirty: (dirty: boolean) => void;
  /** The one save of the editor: one request, one refetch, one toast with "Urungkan" (spec-editor §4.0, §6.5). A save
   *  that meets a dead connection is sent again with the same key until it is through (Task 25); stopped, it gives null. */
  saveChanges: (changes: ChangeSet, opts: SaveOptions) => Promise<CommitResult | null>;
  /** "Buang" on a form whose save is retrying: the loop stops and nothing is sent again. */
  stopRetry: () => void;
  /** A change made outside saveChanges (an approval): its toast with "Urungkan", and Ctrl/⌘ + Z. */
  toastUndo: (request: ChangeRequest, summary: string, message?: string) => void;
  isPhone: boolean;
  recent: number[];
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
  restorePerson: (id: number) => Promise<void>;
  mergeWith: number | undefined;
  orderParentIds: number[] | null;
  setOrderParentIds: (ids: number[] | null) => void;
  /** The guided start of an empty tree (phase 04 Task 26), and how it began; null when it is not shown. */
  guided: GuidedMode | null;
  setGuided: (mode: GuidedMode | null) => void;
  review: (cr: ChangeRequest) => void;
  takeover: () => void;
  // The person panel (Part B).
  /** What the panel shows; any value but "person" hides the context bar and turns "Tambah orang" outline (G2). */
  panelView: PanelView;
  /** Everyone the tree draws now (the last layout). */
  drawnIds: Set<number> | null;
  openSearch: () => void;
  openMerge: (otherId?: number) => void;
  /** "Tandai masih hidup": asks once, then clears every death field (spec-editor §4.5). */
  markLiving: () => void;
  archivePerson: () => void;
  pinMainLine: () => void;
  duplicateSuggestions: Person[];
  /** A selected in-law's own family that the open view leaves out ("Keluarga Nadia: 6 orang tidak ditampilkan"). */
  hiddenFamily: { n: number; show: () => void } | null;
}

/** The guided start's card: 440 wide, 24 px in from the canvas's right edge (phase 04 Task 26). */
const GUIDED_RIGHT = 440 + 24;

/** What a retrying save gives back after "Buang". */
const STOPPED = Symbol("stopped");

/** Leaving the page while a save is retrying asks first (the browser's own question). */
function askBeforeLeaving(e: BeforeUnloadEvent) {
  e.preventDefault();
  e.returnValue = "";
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
  const wide = useMediaQuery(MQ.wide);
  const isPhone = bp === "phone";

  // ---- data ----
  const [status, setStatus] = useState<Status>("loading");
  const [tree, setTree] = useState<Tree | null>(null);
  const [graph, setGraph] = useState<TreeGraph | null>(null);
  const [pending, setPending] = useState<ChangeRequest[]>([]);
  const [decided, setDecided] = useState<ChangeRequest[]>([]);
  const ready = useRef(false);
  const lastRefresh = useRef(0);
  // A save that waits to be sent again (Task 25): polling pauses, leaving the page asks first.
  const retryingRef = useRef(false);
  const retryLoop = useRef<{ stop: () => void } | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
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
      if (!ready.current || document.visibilityState !== "visible" || anyDialogOpen() || retryingRef.current) return;
      if (navigator.onLine === false) return; // offline: the tree works from memory; "online" reads again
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
  // "Yang mana Anda?" never offers someone not identified yet.
  const claimable = useMemo(() => people.filter((p) => !p.is_placeholder), [people]);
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
  const [drawnIds, setDrawnIds] = useState<Set<number> | null>(null);
  const [detent, setDetent] = useState<Detent>("peek");
  // The sheet's stop: the first selection opens at the peek, a ghost at half; a card tap keeps the stop.
  const prevSelected = useRef<number | null>(null);
  useEffect(() => {
    const prev = prevSelected.current;
    prevSelected.current = selectedId;
    if (selectedId == null || selectedId === prev) return;
    if (selectedId < 0) setDetent("half");
    else if (prev == null) setDetent("peek");
  }, [selectedId]);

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
      if (viewRef.current.view === "review") setViewState({ view: "person" }); // a review belongs to its selection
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
    async (v: TreeViewMode) => {
      if (!(await leaveRef.current())) return; // a dirty form asks first
      if (v === "ancestors" || v === "descendants") setStart(selectedReal ?? tree?.my_person ?? mainRoot);
      setView(v);
    },
    [selectedReal, tree?.my_person, mainRoot]
  );

  // ---- dialogs and forms ----
  const [dialog, setDialog] = useState<WorkspaceDialog>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  const [guided, setGuided] = useState<GuidedMode | null>(null);
  const [mergeWith, setMergeWith] = useState<number | undefined>(undefined);
  const [orderParentIds, setOrderParentIds] = useState<number[] | null>(null);
  const [palette, setPalette] = useState<Pick | "search" | null>(null);
  const [viewState, setViewState] = useState<PanelViewState>({ view: "person" });
  const viewRef = useRef(viewState);
  viewRef.current = viewState;
  // Closing a panel view (a save, "Batal", Escape) returns focus to what opened it, else to the selected card, never
  // to the page's body (spec-editor §11.1): the last focus outside a view is remembered.
  const focusBefore = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const on = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && !e.target.closest(".wk-view, .view-sheet")) focusBefore.current = e.target;
    };
    document.addEventListener("focusin", on);
    return () => document.removeEventListener("focusin", on);
  }, []);
  const viewWas = useRef(viewState.view);
  useEffect(() => {
    const was = viewWas.current;
    viewWas.current = viewState.view;
    if (was === "person" || viewState.view !== "person") return;
    const now = document.activeElement;
    if (now && now !== document.body && now.isConnected) return;
    const back = focusBefore.current?.isConnected ? focusBefore.current : null;
    (back ?? (selectedId != null ? document.querySelector<HTMLElement>(`[data-node="${selectedId}"]`) : null))?.focus({ preventScroll: true });
  }, [viewState.view]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const saveKey = useRef<{ content: string; key: string } | null>(null);
  const undoStack = useRef<UndoEntry[]>([]);
  const afterUndo = useRef(new Map<number, () => void>());
  const setViewDirty = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  // ?tambah=1 (CONTRACTS §8.2, from the Usulan page's "Tambah orang"): the composer with no anchor, once. With ?p= and
  // tambah=parent|spouse|child|sibling (the person page's Keluarga tab, 08): the composer for that person and kind.
  // The parameter leaves the URL, ?p= stays. Before the first selection, which rewrites the query.
  const tambahDone = useRef(false);
  useEffect(() => {
    if (status !== "ready" || !tree || tambahDone.current) return;
    tambahDone.current = true;
    const q = new URLSearchParams(window.location.search);
    const tambah = q.get("tambah");
    const kind = (["parent", "spouse", "child", "sibling"] as const).find((k) => k === tambah);
    if (tambah !== "1" && !kind) return;
    q.delete("tambah");
    const rest = q.toString();
    window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", rest ? `?${rest}` : window.location.pathname);
    if (tree.my_write_mode == null) return;
    const p = Number(q.get("p"));
    if (kind && !(p && g.byId.has(p))) return;
    // After this commit: the composer opens with flushSync, which a running effect may not call.
    window.setTimeout(() => (kind ? openComposer(p, kind) : openComposer(null)), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, tree]);

  // First selection, once: ?usulan=, else ?p=, else the viewer's own person; then ?panel=.
  const firstDone = useRef(false);
  useEffect(() => {
    if (status !== "ready" || !tree || firstDone.current) return;
    firstDone.current = true;
    const q = new URLSearchParams(window.location.search);
    const usulan = Number(q.get("usulan"));
    const p = Number(q.get("p"));
    const cr = usulan ? pending.find((x) => x.id === usulan) : undefined;
    if (cr) review(cr);
    else if (p && g.byId.has(p)) {
      select(p, { centre: true });
      // ?usul=1 (CONTRACTS §8.2): that person's edit view, or "Sarankan koreksi"; `usul` leaves the URL, the depth stays.
      if (q.get("usul") === "1") {
        const editor = tree.my_role === "owner" || tree.my_role === "editor";
        setViewState({ view: "edit", mode: editor ? "edit" : "suggest" });
        window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", "?p=" + p);
      }
    } else if (tree.my_person != null && g.byId.has(tree.my_person)) select(tree.my_person);
    const panel = q.get("panel");
    if (panel === "bagikan") setDialog("share");
    else if (panel === "arsip") setDialog("archived");
  }, [status, tree, pending, ghosts, people, g, select]);

  // What a form held when the session ended comes back once, after signing in again (lib/form-draft.ts).
  const draftDone = useRef(false);
  useEffect(() => {
    if (status !== "ready" || !tree || draftDone.current) return;
    draftDone.current = true;
    const kept = takeDraft(window.location.pathname);
    const v = kept?.view as (PanelViewState & { personId?: number }) | undefined;
    if (!kept || !v) return;
    const id = v.view === "composer" ? v.anchorId : v.personId;
    if (id == null || !g.byId.has(id)) return;
    select(id, { centre: true });
    const { personId: _skip, ...view } = v;
    void _skip;
    setViewState({ ...view, draft: kept.values });
    toast({ message: t("save.draftBack") });
  }, [status, tree, g, select, toast, t]);

  // ?mulai=saya|leluhur (CONTRACTS §8.2): an empty tree, for members who write, opens the guided start; the parameter
  // leaves the URL either way. Never while loading, never on a tree that has people.
  const mulaiDone = useRef(false);
  const guidedMode = useRef<GuidedMode>("me");
  useEffect(() => {
    if (status !== "ready" || !tree || mulaiDone.current) return;
    mulaiDone.current = true;
    const q = new URLSearchParams(window.location.search);
    const mulai = q.get("mulai");
    guidedMode.current = mulai === "leluhur" ? "elder" : "me";
    if (people.length === 0 && tree.my_write_mode != null) setGuided(guidedMode.current);
    if (mulai != null) {
      q.delete("mulai");
      const rest = q.toString();
      window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", rest ? `?${rest}` : window.location.pathname);
    }
  }, [status, tree, people.length]);

  // Generation depth for the free plan's limit (the server still enforces it).
  const gens = useMemo(() => generationIndex(people.map((p) => p.id), relationships), [people, relationships]);

  const selectedGhostRequest =
    selectedId != null && selectedId < 0 ? pending.find((cr) => cr.id === ghosts.ghostRequest.get(selectedId)) ?? null : null;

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

  /**
   * CONTRACTS §5.2: every add entry calls this. With a person it opens the RelativeComposer (the chooser when no kind
   * is given); with none it first asks "Tambah keluarga untuk siapa?". A locked entry (the plan's limit) explains
   * itself instead. The form mounts inside the tap's own handler and takes the focus there, so a phone opens its
   * keyboard (iOS only does that for a focus inside the tap).
   */
  function openComposer(anchorId: number | null, kind?: RelativeKind, context?: RelativeComposerProps["context"], preselect = false) {
    if (anchorId != null && anchorId < 0) return; // ghosts never open it
    if (anchorId != null && kind) {
      const blocked = addBlockedBy(anchorId, kind);
      if (blocked) {
        const ent = tree!.entitlements!;
        openUpgradeSheet({ limit: blocked, allowed: blocked === "people" ? ent.max_people : ent.max_generations });
        return;
      }
    }
    if (anchorId != null && anchorId !== selectedId) select(anchorId);
    const next: PanelViewState = { view: "composer", anchorId, kind, context, preselect: preselect || undefined };
    if (viewRef.current.view !== "person") {
      void openView(next);
      return;
    }
    flushSync(() => setViewState(next));
    focusComposer();
  }

  // ---- panel views and the one save path (phase 04 Part D) ----

  /** Leave the open view; a dirty one asks first ("Buang perubahan?"). False when the reader keeps it. */
  async function leaveView(): Promise<boolean> {
    if (viewRef.current.view === "person") return true;
    if (savingRef.current && !retryingRef.current) return false;
    if (dirtyRef.current || retryingRef.current) {
      const ok = await confirm({
        title: t("dirty.title"),
        body: t("dirty.body"),
        cancelLabel: t("dirty.keep"),
        confirmLabel: t("dirty.discard"),
        danger: true,
      });
      if (!ok) return false;
    }
    retryLoop.current?.stop(); // "Buang": nothing is sent again
    dirtyRef.current = false;
    saveKey.current = null;
    setViewState({ view: "person" });
    return true;
  }
  async function openView(next: PanelViewState) {
    if (viewRef.current.view === "person") {
      // From the person view nothing can be lost: mount inside the tap, and focus there, so a phone opens its keyboard.
      dirtyRef.current = false;
      flushSync(() => setViewState(next));
      document.querySelector<HTMLElement>(".view-sheet [data-autofocus], .wk-view [data-autofocus]")?.focus({ preventScroll: true });
      return;
    }
    if (!(await leaveView())) return;
    dirtyRef.current = false;
    setViewState(next);
  }
  const leaveRef = useRef(leaveView);
  leaveRef.current = leaveView;
  // An open view is one layer: Escape and Back leave it (the phone's sheet is its own layer).
  const viewOpen = viewState.view !== "person";
  useEffect(() => {
    if (!viewOpen || isPhone) return;
    return pushLayer(() => void leaveRef.current());
  }, [viewOpen, isPhone]);

  /** "Urungkan": take back an applied change (BE-5) or withdraw a pending one. */
  async function undo(entry: UndoEntry) {
    try {
      const answer = await undoCommit(treeId, entry.request);
      undoStack.current = dropUndo(undoStack.current, entry.request.id);
      await refresh();
      afterUndo.current.get(entry.request.id)?.();
      afterUndo.current.delete(entry.request.id);
      toast({ message: answer.skipped_ops?.length ? t("undo.partial") : t("undo.done", { summary: entry.summary }) });
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  /**
   * The only caller of `commit` in the workspace (spec-editor §4.0): one idempotency key per action (kept while the
   * same content is retried), one request, one refetch that sets the tree in one render, the view closed, one toast
   * with "Urungkan". The camera is left to TreeView, which reveals a hidden new card by itself (DECISIONS §12.17).
   * A refusal is thrown back to the form, which keeps every value.
   */
  async function saveChanges(changes: ChangeSet, opts: SaveOptions): Promise<CommitResult | null> {
    // One save at a time: a second one waits for the first (and for its retries).
    const before = saveQueue.current;
    let release = () => {};
    saveQueue.current = new Promise<void>((r) => (release = r));
    await before;
    try {
      const note = opts.note ?? "";
      const content = JSON.stringify([changes.ops, note]);
      if (saveKey.current?.content !== content) saveKey.current = { content, key: newIdempotencyKey() };
      const key = saveKey.current.key;
      savingRef.current = true;
      let result: CommitResult | null;
      try {
        const sent = await commitRetrying(changes, note, key, opts.onRetrying);
        if (sent === STOPPED) return null;
        result = sent;
        await refresh();
      } finally {
        savingRef.current = false;
      }
      dirtyRef.current = false;
      saveKey.current = null;
      setViewState({ view: "person" });
      if (isPhone) setDetent("half");
      if (!result) return null;
      const entry: UndoEntry = { request: result.request, summary: opts.summary, at: Date.now() };
      undoStack.current = pushUndo(undoStack.current, entry);
      if (opts.onUndo) afterUndo.current.set(result.request.id, opts.onUndo);
      const action = opts.action ?? { label: t("common.undo"), onAction: () => undo(entry) };
      toast(
        result.applied
          ? { tone: "success", message: opts.summary, action }
          : { message: opts.pending ?? t("undo.pending", { summary: opts.summary }), icon: Clock, action }
      );
      opts.after?.(result);
      return result;
    } finally {
      release();
    }
  }

  /**
   * `commit`, sent again while it meets no answer or a server error (spec-editor §6.6): the same bundle, note and key,
   * after 2, 4, 8, 16 s and then every 30 s, or at once on the window's `online` event or "Coba sekarang". Any other
   * answer ends the loop and is thrown back to the form. STOPPED after "Buang".
   */
  async function commitRetrying(changes: ChangeSet, note: string, key: string, onRetrying?: () => void): Promise<CommitResult | null | typeof STOPPED> {
    const ctl = { stopped: false, wake: null as null | (() => void) };
    let n = 0;
    try {
      for (;;) {
        try {
          return await commit(treeId, changes, note, key);
        } catch (err) {
          if (!isRetryable(err)) throw err;
          n += 1;
          if (n === 1) {
            retryingRef.current = true;
            retryLoop.current = { stop: () => { ctl.stopped = true; ctl.wake?.(); } };
            window.addEventListener("beforeunload", askBeforeLeaving);
            onRetrying?.();
          }
          announceSave("retrying");
          await new Promise<void>((resolve) => {
            const go = () => {
              window.clearTimeout(timer);
              window.removeEventListener("online", go);
              window.removeEventListener(RETRY_EVENT, go);
              ctl.wake = null;
              resolve();
            };
            const timer = window.setTimeout(go, retryDelay(n));
            window.addEventListener("online", go);
            window.addEventListener(RETRY_EVENT, go);
            ctl.wake = go;
          });
          if (ctl.stopped) return STOPPED;
        }
      }
    } finally {
      if (n > 0) {
        retryingRef.current = false;
        retryLoop.current = null;
        window.removeEventListener("beforeunload", askBeforeLeaving);
      }
      if (ctl.stopped) announceSave("error"); // the top bar stops saying "mencoba lagi"
    }
  }

  function toastUndo(request: ChangeRequest, summary: string, message?: string) {
    const entry: UndoEntry = { request, summary, at: Date.now() };
    undoStack.current = pushUndo(undoStack.current, entry);
    toast({ tone: "success", message: message ?? summary, action: { label: t("common.undo"), onAction: () => undo(entry) } });
  }

  /** Owner: the tree opens on this person's family line for everyone. */
  async function pinMainLine(p: Person | null) {
    if (!p) return;
    const unpin = tree?.main_root === p.id;
    await attempt(async () => {
      await api.updateTree(treeId, { main_root: unpin ? null : p.id });
      await refresh();
      toast({ tone: "success", message: unpin ? t("lineage.unpinned") : t("lineage.pinned", { name: p.name }) });
    });
  }

  /** Show a proposal beside its ghost, else beside the first real person it touches: the review view (phone: the
   *  person sheet at half). */
  function review(cr: ChangeRequest) {
    const ghost = [...ghosts.ghostRequest.entries()].find(([, rid]) => rid === cr.id)?.[0];
    const id = ghost ?? people.find((p) => touchesPerson(cr, p.id))?.id;
    if (id != null) select(id, { centre: true });
    dirtyRef.current = false;
    viewRef.current = { view: "review", requestId: cr.id };
    setViewState(viewRef.current);
    if (isPhone) setDetent("half");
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

  /** "Tandai masih hidup" (spec-editor §4.5): one question, then the same clearing change as the edit view. */
  async function markLiving() {
    if (!selected || selected.id < 0 || selected.is_living) return;
    const p = selected;
    const ok = await confirm({
      title: t("edit.livingTitle", { name: p.name }),
      body: t("edit.livingBody"),
      confirmLabel: t("edit.markLiving"),
    });
    if (!ok) return;
    const changes = new ChangeSet().updatePerson(p, {
      is_living: true, death_date: null, death_date_precision: "exact", death_place: "", burial_place: "", burial_plot: "", burial_lat: null, burial_lng: null,
    });
    await attempt(async () => {
      await saveChanges(changes, {
        summary: t("edit.livingDone", { name: p.name }),
        pending: t("undo.pending", { summary: t("cr.titleEdit", { name: p.name }) }),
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

  /**
   * "Arsipkan" (spec-editor §4.7): no question, one toast with "Urungkan". The selection moves to the first parent,
   * else the first spouse, else nobody, in the same render as the refreshed tree; "Urungkan" selects the person again.
   */
  async function archivePerson() {
    if (!selected || selected.id < 0) return;
    const p = selected;
    const parent = relationships.find((r) => r.type === "parent_child" && r.person_b === p.id)?.person_a;
    const spouseRel = relationships.find((r) => r.type === "spouse" && (r.person_a === p.id || r.person_b === p.id));
    const next = parent ?? (spouseRel ? (spouseRel.person_a === p.id ? spouseRel.person_b : spouseRel.person_a) : null);
    await attempt(async () => {
      await saveChanges(new ChangeSet().archive(p.id), {
        summary: t("archive.done", { name: p.name }),
        pending: t("archive.pending", { name: p.name }),
        after: (result) => {
          if (result.applied) select(next ?? null);
        },
        onUndo: () => select(p.id),
      });
    });
  }

  /** "Pulihkan" in the archive list: the toast offers "Lihat" (select, centre, close the list). */
  async function restorePerson(id: number) {
    const p = archived.find((x) => x.id === id);
    await attempt(async () => {
      await saveChanges(new ChangeSet().restore(id), {
        summary: t("archive.restored", { name: p?.name ?? "" }),
        action: {
          label: t("archive.show"),
          onAction: () => {
            setDialog(null);
            select(id, { centre: true });
          },
        },
      });
    });
  }

  /** "Hapus permanen" (owner): the one change that cannot be undone, and says so. */
  async function deleteForever(id: number, name: string, wasSelected = false) {
    const ok = await confirm({
      title: t("archive.deleteTitle", { name }),
      body: t("archive.deleteBody", { name }),
      confirmLabel: t("archive.delete"),
      danger: true,
    });
    if (!ok) return;
    await attempt(async () => {
      await api.deletePerson(treeId, id);
      if (wasSelected) select(null);
      await refresh();
      toast({ message: t("archive.deleted", { name }) });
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

  const drawer = bp === "tablet";
  const panelView: PanelView = viewState.view !== "person" ? viewState.view : selectedGhostRequest ? "review" : "person";
  const writes = tree?.my_write_mode != null;
  // The context bar: from 1024, with write rights, a selected real person and the panel on "person".
  const showCtx = bp === "desktop" && writes && selected != null && selected.id > 0 && panelView === "person" && guided == null;

  // Toasts keep clear of the panel, the context bar and the zoom bar (§9 row 12): two runtime properties on the root.
  const toastRight = bp === "desktop" ? "var(--w-panel)" : bp === "tablet" && drawer && selected != null ? "400px" : "0px";
  const toastBottom = bp === "desktop" ? (showCtx ? "156px" : "76px") : bp === "tablet" ? "76px" : "0px";
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--toast-right", toastRight);
    root.setProperty("--toast-bottom", toastBottom);
  }, [toastRight, toastBottom]);
  useEffect(
    () => () => {
      const root = document.documentElement.style;
      root.removeProperty("--toast-right");
      root.removeProperty("--toast-bottom");
    },
    []
  );

  // A selected in-law whose own family the open view leaves out: "Keluarga Nadia: 6 orang tidak ditampilkan".
  const hiddenFamily = useMemo(() => {
    if (!selected || selected.id < 0 || (view !== "lineage" && view !== "descendants")) return null;
    const visible = view === "lineage" ? line : start != null ? descendantSet(g, start) : null;
    const id = selected.id;
    const parents = g.parents.get(id) ?? [];
    if (!visible || !visible.has(id) || parents.some((p) => visible.has(p))) return null;
    const n = foldedFamilies(g, visible).counts.get(id) ?? 0;
    if (n <= 0) return null;
    return {
      n,
      show: () => {
        setView("lineage");
        setLineRoot(rootFor(g, parents[0] ?? id));
        centreNext.current = id;
      },
    };
  }, [selected, view, line, start, g]);

  // The add entries' reasons for the selected person ("Ayah dan ibu sudah ada"), the composer's own, and the plan's limit.
  const addDisabled = useMemo(() => {
    const f = selectedReal != null && selectedReal > 0 ? familyOf(selectedReal, people, relationships) : null;
    const reasons = f ? kindReasons(f, t) : {};
    return Object.keys(reasons).length ? reasons : undefined;
  }, [selectedReal, people, relationships, t]);
  const planName = tree?.plan?.name ?? "";
  const addLocked = useMemo(() => {
    if (!selected || selected.id < 0) return undefined;
    const out: Partial<Record<RelativeKind, string>> = {};
    for (const kind of ["parent", "spouse", "child", "sibling"] as RelativeKind[]) {
      if (addBlockedBy(selected.id, kind)) out[kind] = t("add.planLimit", { plan: planName });
    }
    return Object.keys(out).length ? out : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, people.length, gens, tree?.entitlements, planName, t]);
  const selectedRef = useRef<number | null>(null);
  selectedRef.current = selectedReal;
  const openComposerRef = useRef(openComposer);
  openComposerRef.current = openComposer;
  const onAddFor = useCallback((kind: RelativeKind) => selectedRef.current != null && openComposerRef.current(selectedRef.current, kind), []);

  const ws: WorkspaceState = {
    treeId,
    tree,
    status,
    people,
    relationships,
    coparents,
    archived,
    graph,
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
    viewState,
    openView,
    closeView: () => leaveView(),
    setViewDirty,
    saveChanges,
    stopRetry: () => retryLoop.current?.stop(),
    toastUndo,
    isPhone,
    recent: recent.current,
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
    mergeWith,
    orderParentIds,
    setOrderParentIds,
    guided,
    setGuided,
    review,
    takeover,
    panelView,
    drawnIds,
    openSearch: () => setPalette("search"),
    openMerge: (otherId?: number) => {
      setMergeWith(otherId);
      setDialog("merge");
    },
    markLiving,
    archivePerson,
    pinMainLine: () => pinMainLine(selected),
    duplicateSuggestions,
    hiddenFamily,
  };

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
  const [claimOpen, setClaimOpen] = useState(false);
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
    // Ctrl/⌘ + Z: the newest change that can still be taken back (spec-editor §6.5), never inside a text field.
    if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      const entry = newestUndoable(undoStack.current, Date.now());
      if (entry) void undo(entry);
      else toast({ message: t("undo.nothing") });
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
    // The editing keys (spec-editor §8.1): members with a write mode, a real person selected.
    const editing = tree?.my_write_mode != null && selected != null && selected.id > 0;
    const KIND_KEYS: Record<string, RelativeKind> = { o: "parent", p: "spouse", a: "child", s: "sibling" };
    const editKey = (key: string, p: Person): boolean => {
      const lower = key.toLowerCase();
      if (lower === "t") openComposer(p.id, undefined, undefined, true);
      else if (lower in KIND_KEYS) {
        const kind = KIND_KEYS[lower];
        if (!addDisabled?.[kind]) openComposer(p.id, kind);
      } else if (lower === "u") void openView({ view: "edit" });
      else if (lower === "w") {
        if (p.is_living) void openView({ view: "edit", mode: "wafat" });
      } else if (key === "Delete" || key === "Backspace") void archivePerson();
      else return false;
      return true;
    };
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
    else if (editing && selected && editKey(k, selected)) {
      /* handled */
    }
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
        return { onClick: () => setClaimOpen(true) };
      default:
        return {};
    }
  }
  const atPeopleLimit = tree?.entitlements?.max_people != null && people.length >= tree.entitlements.max_people;

  // The tree repaints only when its own props change: a popover closing, a poll that changed nothing or the zoom
  // readout never commit the canvas (spec-editor §3.2, gate check tree-commits).
  const selectRef = useRef(select);
  selectRef.current = select;
  // Choosing another card while a form is open: a clean form closes at once, a dirty one asks first.
  const onTreeSelect = useCallback((id: number | null) => {
    const v = viewRef.current;
    if (v.view === "person" || id === (v.anchorId ?? null)) return selectRef.current(id);
    void leaveRef.current().then((ok) => ok && selectRef.current(id));
  }, []);
  const onTreeOpen = useCallback((id: number) => id > 0 && router.push(`/trees/${treeId}/person/${id}`), [router, treeId]);
  const onTreeLayout = useCallback((layout: TreeLayout) => {
    const ids = new Set(layout.nodes.map((n) => n.id));
    drawn.current = ids;
    setDrawnIds((cur) => (cur && cur.size === ids.size && [...ids].every((x) => cur.has(x)) ? cur : ids));
  }, []);
  // The safe viewport (CSS px, the rail not included): by layout and role, never by whether somebody is selected,
  // so a first selection does not move the tree. Tablets: the drawer; phones: the sheet's stop.
  const drawerOpen = drawer && selected != null;
  const sheetHigh = isPhone && selected != null && detent !== "peek";
  // The guided start's card stands at the canvas's right edge (phone: a sheet at half): new cards stay clear of it.
  const guidedOn = guided != null;
  const insets = useMemo(
    () =>
      bp === "desktop"
        ? { top: 80, right: guidedOn ? GUIDED_RIGHT : 16, bottom: writes ? 160 : 80, left: 16 }
        : bp === "tablet"
          ? { top: 80, right: guidedOn ? GUIDED_RIGHT : drawerOpen ? 416 : 16, bottom: 80, left: 16 }
          : { top: 72, right: 12, bottom: sheetHigh || guidedOn ? 434 : 212, left: 12 },
    [bp, writes, drawerOpen, sheetHigh, guidedOn]
  );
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
        centredId={guided != null && selectedId != null ? selectedId : viewRoot}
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
    [people, relationships, coparents, ghosts, canEdit, view, viewRoot, mainRootId, selectedId, onTreeSelect, onTreeOpen, insets, lineKey, onTreeLayout, treeLabel, guided]
  );

  const controls = {
    view,
    onView: changeView,
    pill,
    member: canEdit,
    camera: cameraRef,
    k: zoomK,
    wide,
    toMe: tree?.my_person != null ? () => select(tree.my_person as number, { centre: true }) : undefined,
    covered: sheetHigh,
  };

  return (
    <div className="wk" data-sheet={isPhone && people.length > 0 && selected ? "true" : undefined}>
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
            : people.length === 0
              ? setGuided(guidedMode.current) // an empty tree starts with the guided start, as it began
              : openComposer(selectedReal)
        }
        addLocked={atPeopleLimit}
        addOutline={panelView !== "person" || guided != null}
        onDeleteTree={handleDeleteTree}
        onOnline={() => {
          toast({ message: t("save.online") });
          refresh();
        }}
      />


      {notice && status === "ready" && (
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
        <div className="wk-canvas" id="pohon" tabIndex={-1} data-drawer={drawerOpen || undefined} aria-busy={status === "loading" || undefined}>
          {status === "ready" && people.length > 0 && <CanvasControls part="top" {...controls} />}
          {status === "loading" ? (
            <>
              <span className="sr-only" role="status">{t("workspace.loading")}</span>
              <WorkspaceSkeleton />
            </>
          ) : status === "error" || status === "denied" ? (
            <WorkspaceError denied={status === "denied"} onRetry={refresh} />
          ) : people.length === 0 ? (
            !guided && <EmptyTree onAdd={tree?.my_write_mode != null ? () => setGuided(guidedMode.current) : undefined} />
          ) : (
            <div className="wk-tree anim-fade-in">{treeView}</div>
          )}
          {status === "ready" && guided && <GuidedStart ws={ws} mode={guided} onClose={() => setGuided(null)} />}
          {status === "ready" && people.length > 0 && (
            <>
              {showCtx && selected && (
                <div className="wk-float wk-ctx">
                  <ContextBar personName={fullName(selected)} showLabel={wide} onAdd={onAddFor} disabled={addDisabled} locked={addLocked} />
                </div>
              )}
              <CanvasControls part="bottom" {...controls} />
            </>
          )}
        </div>

        {status === "loading" && bp === "desktop" && (
          <aside className="wk-panel" aria-hidden>
            <PanelSkeleton />
          </aside>
        )}

        {status === "ready" && people.length > 0 && isPhone && selected && !guided && (
          <PersonSheet ws={ws} detent={detent} onDetentChange={setDetent} onAdd={onAddFor} disabled={addDisabled} locked={addLocked} />
        )}

        {status === "ready" && people.length > 0 && !isPhone && !guided && <PersonPanel ws={ws} drawer={drawer} />}

        {status === "ready" && people.length > 0 && isPhone && <ViewSheet ws={ws} />}

      </main>

      <CommandPalette
        open={palette != null}
        onClose={() => setPalette(null)}
        people={people}
        relationships={relationships}
        selectedId={selectedId}
        title={pick?.title}
        meId={tree?.my_person ?? null}
        recent={recent.current}
        onPickPerson={async (id) => {
          setPalette(null);
          if (!(await leaveView())) return;
          if (pick) pick.onPick(id);
          else select(id, { centre: true });
          setDetent("peek"); // a pick from the search opens the sheet at its peek
        }}
      />
      <KeyboardHelp open={keysOpen} onClose={() => setKeysOpen(false)} writes={writes} />

      <WorkspaceDialogs ws={ws} />
      <InboxPopover open={inboxOpen} onClose={closeInbox} anchorRef={inboxAt} ws={ws} />
      <ClaimPicker open={claimOpen} onClose={() => setClaimOpen(false)} treeId={treeId} people={claimable} relationships={relationships} onChanged={refresh} />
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
