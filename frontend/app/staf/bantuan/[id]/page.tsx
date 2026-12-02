"use client";

import { use, useCallback } from "react";
import ShareView from "@/components/share/ShareView";
import { useStaff } from "@/components/staff/useStaff";
import { staff } from "@/lib/api";

/** /staf/bantuan/<id>: a tree as a Viewer sees it, for support. Needs an open
 * support session (reason given on /staf/pohon/<id>); the API refuses
 * otherwise. Read-only, living people redacted. */
export default function SupportViewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const user = useStaff();
  const load = useCallback(() => staff.supportView(id), [id]);
  if (!user) return null;
  return <ShareView token={`support-${id}`} load={load} support={{ backHref: `/staf/pohon/${id}` }} />;
}
