"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import Button from "@/components/ui/Button";
import StatusPill from "@/components/ui/StatusPill";
import StateScreen from "@/components/ui/states/StateScreen";
import { staff } from "@/lib/api";
import { stamp } from "@/lib/format";
import { shareGraph, treeStats } from "@/lib/share-family";
import type { PublicShare, PublicShareSummary } from "@/lib/types";
import ShareState, { ShareFrame } from "./ShareState";
import ShareView from "./ShareView";
import TreeFrameSkeleton from "./TreeFrameSkeleton";

type Loaded = PublicShare & { expires_at: string | null; full?: boolean };

/** /staf/bantuan/<id> (05 Task 12): a tree as a support session sees it, read-only. No cover, picker, kinship block,
 *  asks, share button or ?p= writing. Phase 09 restyles the page around it. */
export default function SupportView({ id, full = false }: { id: number; full?: boolean }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const backHref = `/staf/pohon/${id}`;

  useEffect(() => {
    let live = true;
    staff.supportView(id).then(
      (d) => live && setData(d),
      () => live && setFailed(true)
    );
    return () => {
      live = false;
    };
  }, [id]);

  if (failed)
    return (
      <div className="share-dead">
        <main>
          <StateScreen
            motif={false}
            title="Sesi bantuan belum dibuka atau sudah berakhir"
            body="Buka lagi dari halaman pohon, dengan alasannya."
            actions={<Button href={backHref} icon={ArrowLeft}>Kembali ke pohon</Button>}
          />
        </main>
      </div>
    );
  if (!data) return <div className="share"><div className="share-frame"><TreeFrameSkeleton /></div></div>;

  const stats = treeStats(shareGraph(data.people, data.relationships));
  const summary: PublicShareSummary = {
    ...stats,
    shape: { nodes: [], edges: [] },
    founders: [],
    more_founders: 0,
    tree_id: data.tree.id,
    tree_name: data.tree.name,
    kinship_style: data.tree.kinship_style ?? "umum",
    scope: data.scope,
    shared_by: "",
    shared_at: data.shared_at,
    allow_join: false,
    root_id: data.root_person ?? data.main_root,
  };
  const flag = full
    ? "Superadmin · pohon lengkap · hanya lihat · tercatat di log"
    : "Mode bantuan · hanya lihat · data orang hidup disamarkan";

  return (
    <div className="share">
      <ShareState token={`support-${id}`} summary={summary} support={{ backHref, full, expiresAt: data.expires_at }}>
        <ShareFrame header={false}>
          <header className="share-bar share-support-bar" data-testid="site-header">
            <Button variant="text" href={backHref} icon={ArrowLeft}>Kembali ke pohon</Button>
            <div className="share-names">
              <h1 className="share-name">{data.tree.name}</h1>
              <StatusPill status="pending" icon={Lock}>
                {flag}
                {data.expires_at && ` · sampai ${stamp(data.expires_at, "id", { wib: true })}`}
              </StatusPill>
            </div>
          </header>
          <ShareView payload={data} />
        </ShareFrame>
      </ShareState>
    </div>
  );
}
