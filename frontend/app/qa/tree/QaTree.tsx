"use client";

import { useEffect, useState } from "react";
import TreeView from "@/components/tree-view/TreeView";
import { api, fetchPublicShare } from "@/lib/api";
import { fullName } from "@/lib/people";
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
}

interface Loaded {
  name: string;
  people: Person[];
  relationships: Relationship[];
  coparents: Coparent[];
  privateMarks: boolean;
  variant: "app" | "share";
}

const SHARE_TOKEN = "contoh-rahman";
const RAHMAN = "Keluarga Besar Rahman";

async function load(tree: string, audience: "member" | "public"): Promise<Loaded> {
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
  return {
    name: found.name,
    people: graph.people,
    relationships: graph.relationships,
    coparents: graph.coparents,
    privateMarks: found.my_role === "owner" || found.my_role === "editor",
    variant: "app",
  };
}

/** One tree full-bleed with no chrome (QA only). Its first child is always the page's one h1. */
export default function QaTree(props: QaTreeProps) {
  const { tree, audience, start, selected, centred, theme } = props;
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    let live = true;
    load(tree, audience).then(
      (d) => live && setData(d),
      (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => {
      live = false;
    };
  }, [tree, audience]);

  const idOf = (name?: string) => (name && data ? data.people.find((p) => fullName(p) === name)?.id ?? null : null);
  const mainId = idOf(centred) ?? idOf(start);

  return (
    <div data-testid="qa-tree" style={{ position: "fixed", inset: 0 }}>
      <h1 className="sr-only">{data?.name ? `Pohon keluarga ${data.name}` : "Pohon keluarga"}</h1>
      {error && <p>{error}</p>}
      {data && (
        <TreeView
          people={data.people}
          relationships={data.relationships}
          coparents={data.coparents}
          privateMarks={data.privateMarks}
          variant={data.variant}
          mainId={mainId}
          selectedId={idOf(selected)}
        />
      )}
    </div>
  );
}
