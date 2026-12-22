"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { TreeCameraHandle, TreeViewMode } from "@/components/tree-view/TreeView";
import type { TreeLayout } from "@/lib/tree-layout";
import type { PublicShare, PublicShareSummary } from "@/lib/types";
import { defaultRoot, familyGraph, lineageSet, rootFor, type FamilyGraph } from "@/lib/lineage";
import { useI18n } from "@/lib/i18n";
import { DUR, prefersReducedMotion } from "@/lib/motion";
import type { Kin } from "@/lib/kin-path";
import type { KinPeople } from "@/lib/kin-words";
import { fullName } from "@/lib/people";
import { markSeen } from "@/lib/share-seen";
import { readThemeChoice, setThemeChoice } from "@/lib/theme";
import { loadFrame } from "./frame-code";

const ShareHeader = dynamic(() => import("./ShareHeader"));
// The layers load when they open: none of them is part of a cover visit (owner ruling, 21 Dec).
const PickerSheet = dynamic(() => import("./PickerSheet"), { ssr: false });
const SearchSheet = dynamic(() => import("./SearchSheet"), { ssr: false });
const PrivacySheet = dynamic(() => import("./PrivacySheet"), { ssr: false });
const JoinSheet = dynamic(() => import("./JoinSheet"), { ssr: false });
const FixSheet = dynamic(() => import("./FixSheet"), { ssr: false });

/** Who is asking (05 Task 20): no account ("guest"), a member of this tree, or signed in without a role ("visitor"). */
export type Membership = "guest" | "member" | "visitor";

/** The kinship engine and its words, loaded once somebody is picked as "Anda". */
export type KinLib = typeof import("@/lib/kin-path") & typeof import("@/lib/kin-words");
export interface KinValue {
  lib: KinLib | null;
  /** Who this person is to "Anda"; null while nobody is picked or the engine is on its way. */
  kinOf: (id: number) => Kin | null;
  people: KinPeople;
}

export interface ShareSupport {
  backHref: string;
  full?: boolean;
  expiresAt?: string | null;
}
export type ShareSheet = null | "picker" | "search" | "privacy" | "join" | "fix" | "menu";
export type ShareListView = "pohon" | "daftar";

export interface ShareValue {
  token: string;
  summary: PublicShareSummary;
  support?: ShareSupport;
  cover: "open" | "leaving" | "gone";
  leaveCover: () => void;
  /** The cover waits for the family or the frame's code. */
  opening: boolean;
  /** Start downloading the frame's code (a finger or the focus on a cover button). */
  preload: () => void;
  /** The payload is here (set by ShareView in its first effect). */
  ready: boolean;
  payload: PublicShare | null;
  setPayload: (p: PublicShare) => void;
  graph: FamilyGraph;
  selectedId: number | null;
  select: (id: number | null, opts?: { centre?: boolean }) => void;
  view: ShareListView;
  setView: (v: ShareListView) => void;
  mode: TreeViewMode;
  setMode: (m: TreeViewMode) => void;
  mainRoot: number | null;
  /** The person the open view starts from: the line's root, the main root ("Semua") or the start person. */
  viewRoot: number | null;
  line: Set<number>;
  /** Bring a person into the open view (opening their line when it is another one) and centre them once. */
  show: (id: number) => void;
  onTreeLayout: (layout: TreeLayout) => void;
  me: number | null;
  setMe: (id: number | null) => void;
  sheet: ShareSheet;
  /** What the open layer was opened with ("Nama saya belum ada" and the typed name, for the join sheet). */
  sheetArg: SheetArg;
  open: (name: Exclude<ShareSheet, null>, arg?: SheetArg) => void;
  close: () => void;
  camera: RefObject<TreeCameraHandle | null>;
  /** A sentence for the page's one polite live region. */
  say: (text: string) => void;
  /** "Anda" words on the cards (on while a person is picked; not stored). */
  captions: boolean;
  setCaptions: (on: boolean) => void;
  kin: KinValue;
  membership: Membership;
}
export interface SheetArg {
  notInTree?: boolean;
  name?: string;
}

const Ctx = createContext<ShareValue | null>(null);

export function useShare(): ShareValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useShare outside ShareState");
  return v;
}

export function useMembership(): Membership {
  return useShare().membership;
}

/** One place computes relations (05 Task 18): the cards, the list and the profile ask here. */
export function useKin(): KinValue {
  return useShare().kin;
}

const VIEW_KEY = "silsilah_share_view";
const meKey = (token: string) => `silsilah_share_me_${token}`;
const DEVICE_DARK = "(prefers-color-scheme: dark)";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // private mode
  }
}
function write(key: string, value: string | null): void {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* private mode: the choice lasts for this page */
  }
}
/** Change the address without a new history entry, keeping the layer count of lib/layers.ts. */
function replaceUrl(edit: (u: URL) => void): void {
  const u = new URL(window.location.href);
  edit(u);
  window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", u.pathname + u.search + u.hash);
}

export interface ShareStateProps {
  token: string;
  summary: PublicShareSummary;
  support?: ShareSupport;
  /** `?p=`: selected before the first frame. */
  person?: number | null;
  /** `?v=daftar`. */
  list?: boolean;
  /** `?gabung=1`: the join sheet reopens (Part D). */
  join?: boolean;
  /** The server rendered the cover. */
  cover?: boolean;
  children: React.ReactNode;
}

/** The share page's one state (05 Task 12): cover, payload, selection, view, "Anda", the open sheet and the camera. */
export default function ShareState({ token, summary, support, person = null, list = false, join = false, cover: coverShown = false, children }: ShareStateProps) {
  const { t, locale } = useI18n();
  const router = useRouter();
  // A new language: the server-rendered parts (cover, list headings, metadata) follow.
  const firstLocale = useRef(locale);
  useEffect(() => {
    if (locale === firstLocale.current) return;
    firstLocale.current = locale;
    if (!support) router.refresh();
  }, [locale, router, support]);
  const [cover, setCover] = useState<"open" | "leaving" | "gone">(coverShown && !support ? "open" : "gone");
  const [payload, setPayloadState] = useState<PublicShare | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(person);
  const [view, setViewState] = useState<ShareListView>(list ? "daftar" : "pohon");
  const [mode, setModeState] = useState<TreeViewMode>("lineage");
  const [me, setMeState] = useState<number | null>(null);
  const [sheet, setSheet] = useState<ShareSheet>(join && !support ? "join" : null);
  const [sheetArg, setSheetArg] = useState<SheetArg>({});
  const [said, setSaid] = useState("");
  const [captions, setCaptions] = useState(true);
  const [lineRoot, setLineRoot] = useState<number | null>(null); // null = the line of summary.root_id
  const [start, setStart] = useState<number | null>(null); // Leluhur and Keturunan
  const camera = useRef<TreeCameraHandle | null>(null);
  const drawn = useRef<Set<number> | null>(null);
  const centreNext = useRef<number | null>(null);
  const leaveAsked = useRef(false);
  /** What the live region said since the cover was asked to leave (a pick from the cover): kept after "Pohon dibuka.". */
  const saidSinceLeave = useRef("");
  const [codeHere, setCodeHere] = useState(!coverShown || !!support);
  const [opening, setOpening] = useState(false);

  // The payload is here and the first selection's line is open: the tree may be laid out (its opening frame is then
  // on the person of ?p=, phase 02's TreeView).
  const [ready, setReady] = useState(false);
  const setPayload = useCallback((p: PublicShare) => setPayloadState((cur) => (cur === p ? cur : p)), []);

  // ---- which part of the tree is open (03 Task A2.3 items 6-7) ----
  const g = useMemo(() => familyGraph(payload?.people ?? [], payload?.relationships ?? []), [payload]);
  const mainRoot = summary.root_id != null && g.byId.has(summary.root_id) ? summary.root_id : defaultRoot(g);
  const root = lineRoot != null && g.byId.has(lineRoot) ? lineRoot : mainRoot;
  const line = useMemo(() => (root == null ? new Set<number>() : lineageSet(g, root)), [g, root]);
  const viewRoot = mode === "lineage" ? root : mode === "all" ? mainRoot : start;

  /** Open the view that holds `id`; true when the current one already does. */
  const reach = useCallback(
    (id: number) => {
      if (!g.byId.has(id)) return;
      if (mode === "lineage") {
        if (!line.has(id)) setLineRoot(rootFor(g, id));
      } else if ((mode === "ancestors" || mode === "descendants") && drawn.current && !drawn.current.has(id)) {
        setModeState("lineage");
        if (!line.has(id)) setLineRoot(rootFor(g, id));
      }
    },
    [g, line, mode]
  );

  const show = useCallback(
    (id: number) => {
      reach(id);
      centreNext.current = id;
    },
    [reach]
  );

  const select = useCallback(
    (id: number | null, opts?: { centre?: boolean }) => {
      setSelectedId(id);
      if (id != null) {
        reach(id);
        if (opts?.centre) centreNext.current = id;
      }
      if (support) return; // a support session writes no ?p=
      try {
        replaceUrl((u) => (id == null ? u.searchParams.delete("p") : u.searchParams.set("p", String(id))));
      } catch {
        /* the address is a convenience only */
      }
    },
    [reach, support]
  );

  const setMode = useCallback(
    (m: TreeViewMode) => {
      if (m === "ancestors" || m === "descendants") setStart(selectedId ?? me ?? mainRoot);
      setModeState(m);
    },
    [selectedId, me, mainRoot]
  );

  /** Centre once, as soon as the camera exists and the drawn layout holds the person. */
  const centre = useCallback(() => {
    const id = centreNext.current;
    if (id == null || !camera.current || !drawn.current?.has(id)) return;
    centreNext.current = null;
    camera.current.centerOn(id);
  }, []);
  useEffect(() => centre());
  const onTreeLayout = useCallback(
    (layout: TreeLayout) => {
      drawn.current = new Set(layout.nodes.map((n) => n.id));
      centre();
    },
    [centre]
  );

  // ---- the first selection, "Anda" and the last view, once the payload is here ----
  const meRead = useRef(false);
  useEffect(() => {
    if (!payload) return;
    if (selectedId != null && !g.byId.has(selectedId)) setSelectedId(null);
    if (meRead.current) return;
    meRead.current = true;
    const saved = Number(read(meKey(token)));
    if (saved && g.byId.has(saved)) setMeState(saved);
    else if (saved) write(meKey(token), null); // no longer in this link: forgotten silently
    if (selectedId != null && g.byId.has(selectedId)) reach(selectedId); // ?p=: its line opens
    setReady(true);
  }, [payload]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (list || support) return;
    if (new URL(window.location.href).searchParams.get("v") == null && read(VIEW_KEY) === "daftar") setViewState("daftar");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setMe = useCallback(
    (id: number | null) => {
      setMeState(id);
      write(meKey(token), id == null ? null : String(id));
    },
    [token]
  );

  const setView = useCallback((v: ShareListView) => {
    setViewState(v);
    write(VIEW_KEY, v);
    try {
      replaceUrl((u) => (v === "daftar" ? u.searchParams.set("v", "daftar") : u.searchParams.delete("v")));
    } catch {
      /* the address is a convenience only */
    }
  }, []);

  // ---- the cover leaves (Task 13) ----
  const say = useCallback((text: string) => {
    if (leaveAsked.current) saidSinceLeave.current = text;
    setSaid("");
    window.setTimeout(() => setSaid(text), 50); // a new node for the same sentence: screen readers read it again
  }, []);
  const finishLeave = useCallback(() => {
    if (prefersReducedMotion()) return setCover("gone");
    setCover("leaving");
    window.setTimeout(() => setCover("gone"), DUR.exit);
  }, []);
  // After the commit that removed the cover, the canvas exists: focus goes there and the live region says so.
  useEffect(() => {
    if (cover !== "gone" || !leaveAsked.current) return;
    const before = saidSinceLeave.current;
    say(before ? `${t("tree.opened")} ${before}` : t("tree.opened"));
    // The tree's code may still be arriving: try for about a second.
    let frame = 0;
    let tries = 60;
    const focus = () => {
      const canvas = document.querySelector<HTMLElement>('[data-testid="tree-canvas"]');
      if (canvas) canvas.focus({ preventScroll: true });
      else if (--tries > 0) frame = requestAnimationFrame(focus);
    };
    focus();
    return () => cancelAnimationFrame(frame);
  }, [cover]); // eslint-disable-line react-hooks/exhaustive-deps
  const preload = useCallback(() => {
    loadFrame().then(
      () => setCodeHere(true),
      () => {} // tried again on the tap
    );
  }, []);
  const leaveCover = useCallback(() => {
    if (cover !== "open" || leaveAsked.current) return;
    leaveAsked.current = true;
    void markSeen(token);
    setOpening(true);
    loadFrame().then(
      () => setCodeHere(true),
      () => window.location.assign("?v=daftar") // no tree code (offline, a new release): the list is a page of its own
    );
  }, [cover, token]);
  useEffect(() => {
    if (ready && codeHere && leaveAsked.current && cover === "open") {
      setOpening(false);
      finishLeave();
    }
  }, [ready, codeHere, cover, opening, finishLeave]);

  // ---- the theme follows the device, never the stored choice (DECISIONS §3.1) ----
  useEffect(() => {
    const wrapper = document.querySelector<HTMLElement>(".share");
    const mql = window.matchMedia(DEVICE_DARK);
    const apply = () => {
      const theme = mql.matches ? "dark" : "light";
      if (wrapper) wrapper.dataset.theme = theme;
      document.documentElement.setAttribute("data-theme", theme);
    };
    apply();
    mql.addEventListener("change", apply);
    return () => {
      mql.removeEventListener("change", apply);
      setThemeChoice(readThemeChoice());
    };
  }, []);

  const open = useCallback((name: Exclude<ShareSheet, null>, arg: SheetArg = {}) => {
    setSheetArg(arg);
    setSheet(name);
  }, []);
  const close = useCallback(() => setSheet(null), []);

  // ---- "Anda": the kinship engine comes with the first pick, never with the cover ----
  const [kinLib, setKinLib] = useState<KinLib | null>(null);
  const kinAsked = useRef(false);
  // The picker opening starts the download, so the pick itself answers at once.
  useEffect(() => {
    if ((me == null && sheet !== "picker") || kinAsked.current) return;
    kinAsked.current = true;
    Promise.all([import("@/lib/kin-path"), import("@/lib/kin-words")]).then(
      ([a, b]) => setKinLib({ ...a, ...b }),
      () => (kinAsked.current = false) // tried again with the next pick
    );
  }, [me, sheet]);
  const kinG = useMemo(() => (kinLib && payload ? kinLib.kinGraph(payload.people, payload.relationships) : null), [kinLib, payload]);
  const kinPeople: KinPeople = useMemo(
    () => new Map((payload?.people ?? []).map((p) => [p.id, { name: fullName(p), gender: p.gender }])),
    [payload]
  );
  const kinOf = useMemo(() => {
    const cache = new Map<number, Kin>();
    return (id: number): Kin | null => {
      if (me == null || !kinG || !kinLib || !kinG.nodes.has(id)) return null;
      let k = cache.get(id);
      if (!k) cache.set(id, (k = kinLib.kinPath(kinG, me, id)));
      return k;
    };
  }, [me, kinG, kinLib]);
  // ---- who is asking: only with a stored token, and the API code comes with it (a guest downloads none) ----
  const [membership, setMembership] = useState<Membership>("guest");
  useEffect(() => {
    if (support) return;
    let token: string | null = null;
    try {
      token = window.localStorage.getItem("silsilah_token");
    } catch {
      /* storage blocked: a guest */
    }
    if (!token) return;
    let live = true;
    import("@/lib/api")
      .then(({ api }) => api.getTree(summary.tree_id, { redirect: false }))
      .then(
        () => live && setMembership("member"),
        (e: { status?: number }) => live && setMembership(e?.status === 403 || e?.status === 404 ? "visitor" : "guest")
      );
    return () => {
      live = false;
    };
  }, [summary.tree_id, support]);

  const kin = useMemo<KinValue>(() => ({ lib: kinLib, kinOf, people: kinPeople }), [kinLib, kinOf, kinPeople]);

  const value: ShareValue = {
    token, summary, support, cover, leaveCover, opening, preload, ready, payload, setPayload, graph: g, selectedId, select, view, setView,
    mode, setMode, mainRoot, viewRoot, line, show, onTreeLayout, me, setMe, sheet, sheetArg, open, close, camera, say, captions, setCaptions,
    kin, membership,
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      {sheet === "picker" && <PickerSheet />}
      {sheet === "search" && <SearchSheet />}
      {sheet === "privacy" && <PrivacySheet />}
      {sheet === "join" && <JoinSheet />}
      {sheet === "fix" && <FixSheet />}
      <div className="sr-only" role="status" aria-live="polite">{said}</div>
    </Ctx.Provider>
  );
}

/** The frame of the page: the skip link, the top bar and the tree or the list. Nothing of it is drawn while the cover
 *  shows (the cover is the page then), so a cover visit does not download it. */
export function ShareFrame({ children, header = true }: { children: React.ReactNode; header?: boolean }) {
  const { cover, view, setView } = useShare();
  const { t } = useI18n();
  if (cover === "open") return <div className="share-frame">{children}</div>;
  return (
    <div className="share-frame">
      {header && (
        <>
          <a
            className="share-skip btn"
            href="?v=daftar"
            onClick={(e) => {
              e.preventDefault();
              if (view !== "daftar") setView("daftar");
              // The list mounts on the next frame.
              requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>("#cari h2")?.focus()));
            }}
          >
            {t("tree.skipToList")}
          </a>
          <ShareHeader />
        </>
      )}
      {children}
    </div>
  );
}
