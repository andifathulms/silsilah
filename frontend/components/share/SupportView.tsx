"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock } from "lucide-react";
import Button from "@/components/ui/Button";
import ErrorState from "@/components/ui/states/ErrorState";
import StateScreen from "@/components/ui/states/StateScreen";
import SupportBar from "@/components/staff/SupportBar";
import { ApiError, staff, type StaffSupportView } from "@/lib/api";
import { shareGraph, treeStats } from "@/lib/share-family";
import type { PublicShareSummary } from "@/lib/types";
import ShareState, { ShareFrame } from "./ShareState";
import ShareView from "./ShareView";
import TreeFrameSkeleton from "./TreeFrameSkeleton";

/** /staf/bantuan/<id> (05 Task 12, 09 Task 12): a tree as a support session sees it, read-only, inside the
 *  backoffice. No cover, picker, kinship block, asks, share button or ?p= writing. The session's clock lives here:
 *  when it runs out, or the server says the session is closed, the tree goes and "Sesi bantuan berakhir" shows. */
export default function SupportView({ id, full = false }: { id: number; full?: boolean }) {
  const [data, setData] = useState<StaffSupportView | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [ended, setEnded] = useState(false);
  const backHref = `/staf/pohon/${id}`;

  const load = useCallback(() => {
    let live = true;
    setError(null);
    staff.supportView(id).then(
      (d) => live && setData(d),
      (e) => {
        if (!live) return;
        if (e instanceof ApiError && e.code === "support_closed") setEnded(true);
        else setError(e);
      }
    );
    return () => {
      live = false;
    };
  }, [id]);
  useEffect(load, [load]);

  // The session runs out: drop the tree at that moment.
  const expiresAt = full ? null : data?.expires_at ?? null;
  useEffect(() => {
    if (!expiresAt) return;
    const ms = Date.parse(expiresAt) - Date.now();
    const close = () => {
      setData(null);
      setEnded(true);
    };
    if (ms <= 0) return close();
    // setTimeout holds at most ~24.8 days; a session lasts 30 minutes.
    const timer = setTimeout(close, ms);
    return () => clearTimeout(timer);
  }, [expiresAt]);

  if (ended)
    return (
      <StateScreen
        motif={false}
        icon={Clock}
        title="Sesi bantuan berakhir"
        body="Buka lagi dari halaman pohon, dengan alasan baru."
        actions={<Button variant="filled" href={backHref}>Ke halaman pohon</Button>}
      />
    );
  if (error) return <ErrorState level="page" error={error} onRetry={load} />;
  if (!data) return <div className="share bo-support"><div className="share-frame"><TreeFrameSkeleton /></div></div>;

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

  return (
    <div className="share bo-support">
      <ShareState token={`support-${id}`} summary={summary} support={{ backHref, full, expiresAt: data.expires_at }}>
        <ShareFrame header={false}>
          <SupportBar view={data} treeId={id} full={full} />
          <ShareView payload={data} />
        </ShareFrame>
      </ShareState>
    </div>
  );
}
