import Skeleton from "@/components/ui/states/Skeleton";

/** The tree frame while the payload streams in: the final layout in grey, no word (spec-share §1.2). */
export default function TreeFrameSkeleton() {
  return (
    <div className="share-body share-skeleton" aria-busy="true">
      <div className="share-chips">
        <Skeleton width={180} height={48} radius="md" />
        <Skeleton width={150} height={48} radius="md" />
        <Skeleton width={130} height={48} radius="md" />
      </div>
      <div className="share-main">
        <TreeCanvasSkeleton />
        <div className="share-panel share-skel-panel" />
      </div>
    </div>
  );
}

/** The canvas part alone: also the `loading` of the lazily loaded tree. */
export function TreeCanvasSkeleton() {
  return (
    <div className="share-canvas share-skel-canvas" aria-hidden>
      <div className="skel-row">
        <Skeleton width="var(--node-w)" height="var(--node-h)" radius="md" />
        <Skeleton width="var(--node-w)" height="var(--node-h)" radius="md" />
      </div>
      <div className="skel-row is-three">
        <Skeleton width="var(--node-w)" height="var(--node-h)" radius="md" />
        <Skeleton width="var(--node-w)" height="var(--node-h)" radius="md" />
        <Skeleton width="var(--node-w)" height="var(--node-h)" radius="md" />
      </div>
      <div className="skel-row">
        <Skeleton width="var(--node-w)" height="var(--node-h)" radius="md" />
        <Skeleton width="var(--node-w)" height="var(--node-h)" radius="md" />
      </div>
    </div>
  );
}
