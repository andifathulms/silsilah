"use client";

import { useCallback, useEffect, useState } from "react";
import TreeView, { type TreeViewMode } from "@/components/tree-view/TreeView";
import { api, fetchPublicShare } from "@/lib/api";
import { fullName } from "@/lib/people";
import { buildGhosts, type Ghosts } from "@/lib/proposals";
import type { TreeLayout } from "@/lib/tree-layout";
import type { Coparent, Person, Relationship } from "@/lib/types";

/** The search parameters of /qa/tree (CONTRACTS §8, §9.5; phase 02 Appendix 2). */
export interface QaTreeProps {
  /** "rahman" (Keluarga Besar Rahman) or "uji1" … "uji9" (seed_structures' "Uji n …"). */
  tree: string;
  audience: "member" | "public";
  /** "full", "compact" or "auto" (by width). */
  preset: string;
  /** A TreeViewMode. */
  view: string;
  /** Display names (lib/people.ts fullName). */
  start?: string;
  selected?: string;
  centred?: string;
  you?: string;
  /** The opening scale. */
  k?: string;
  /** "none", or display names folded by hand, separated by commas. */
  folds?: string;
  /** "light" or "dark". */
  theme?: string;
  /** "1": with audience=member, the tree's pending proposals are drawn as ghosts. */
  pending?: string;
}

interface Loaded {
  name: string;
  people: Person[];
  relationships: Relationship[];
  coparents: Coparent[];
  privateMarks: boolean;
  variant: "app" | "share";
  ghosts?: Ghosts;
}

const SHARE_TOKEN = "contoh-rahman";
const RAHMAN = "Keluarga Besar Rahman";

const VIEWS: TreeViewMode[] = ["lineage", "all", "ancestors", "descendants"];
/** The storage key of /qa/tree's folds (`${QA_KEY}:folds`). */
const QA_KEY = "silsilah_line_qa";

async function load(tree: string, audience: "member" | "public", pending: boolean): Promise<Loaded> {
  if (audience === "public") {
    const share = await fetchPublicShare(SHARE_TOKEN);
    return {
      name: share.tree.name,
      people: share.people,
      relationships: share.relationships,
      coparents: share.coparents ?? [],
      privateMarks: false,
      variant: "share",
    };
  }
  const trees = await api.listTrees();
  const uji = /^uji(\d+)$/.exec(tree);
  const match = uji ? new RegExp(`^Uji ${uji[1]}\\b`) : null;
  const found = trees.find((t) => (match ? match.test(t.name) : tree === "rahman" && t.name === RAHMAN));
  if (!found) throw new Error(`Pohon "${tree}" tidak ditemukan`);
  const graph = await api.getGraph(found.id);
  const ghosts = pending ? buildGhosts(await api.listChangeRequests(found.id, { status: "pending" }), found.id) : undefined;
  return {
    name: found.name,
    people: graph.people,
    relationships: graph.relationships,
    coparents: graph.coparents,
    privateMarks: found.my_role === "owner" || found.my_role === "editor",
    variant: "app",
    ghosts,
  };
}

/** One tree full-bleed with no chrome (QA only). Its first child is always the page's one h1. */
export default function QaTree(props: QaTreeProps) {
  const { tree, audience, start, selected, centred, you, folds, theme } = props;
  const pending = props.pending === "1" && audience === "member";
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The layout's node count, so a check can compare it with the cards drawn (culling, Task 19).
  const [layoutNodes, setLayoutNodes] = useState<number | null>(null);
  const onLayout = useCallback((layout: TreeLayout) => setLayoutNodes(layout.nodes.length), []);

  useEffect(() => {
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    let live = true;
    load(tree, audience, pending).then(
      (d) => {
        if (!live) return;
        // Folds by hand, written before the first render of the tree (Appendix 2: "none" folds nothing).
        try {
          if (folds == null) window.localStorage.removeItem(`${QA_KEY}:folds`);
          else {
            const ids = folds === "none" ? [] : folds.split(",").map((n) => d.people.find((p) => fullName(p) === n.trim())?.id).filter((x): x is number => x != null);
            window.localStorage.setItem(`${QA_KEY}:folds`, JSON.stringify(ids));
          }
        } catch {
          /* QA only */
        }
        setData(d);
      },
      (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => {
      live = false;
    };
  }, [tree, audience, pending, folds]);

  const idOf = (name?: string) => (name && data ? data.people.find((p) => fullName(p) === name)?.id ?? null : null);
  const view = VIEWS.includes(props.view as TreeViewMode) ? (props.view as TreeViewMode) : "lineage";
  const k = props.k != null && Number.isFinite(Number(props.k)) ? Number(props.k) : undefined;

  return (
    <div data-testid="qa-tree" data-layout-nodes={layoutNodes ?? undefined} style={{ position: "fixed", inset: 0 }}>
      <h1 className="sr-only">{data?.name ? `Pohon keluarga ${data.name}` : "Pohon keluarga"}</h1>
      {error && <p>{error}</p>}
      {data && (
        <TreeView
          people={data.people}
          relationships={data.relationships}
          coparents={data.coparents}
          privateMarks={data.privateMarks}
          variant={data.variant}
          view={view}
          lineRootId={idOf(start)}
          centredId={idOf(centred)}
          selectedId={idOf(selected)}
          youId={idOf(you)}
          ghosts={data.ghosts}
          preset={props.preset === "full" || props.preset === "compact" ? props.preset : undefined}
          openK={k}
          storageKey={folds != null ? QA_KEY : undefined}
          onLayout={onLayout}
          label={`Pohon keluarga ${data.name}`}
        />
      )}
    </div>
  );
}
