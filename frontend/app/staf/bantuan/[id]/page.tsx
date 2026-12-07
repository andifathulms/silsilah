"use client";

import { use, useCallback } from "react";
import ShareView from "@/components/share/ShareView";
import { useStaff } from "@/components/staff/useStaff";
import { staff } from "@/lib/api";

/** /staf/bantuan/<id>: a tree, read-only. Staff see it as a Viewer (living
 * people redacted) during a support session opened with a reason on
 * /staf/pohon/<id>; superadmins see the whole tree at any time. */
export default function SupportViewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const user = useStaff();
  const load = useCallback(() => staff.supportView(id), [id]);
  if (!user) return null;
  return <ShareView token={`support-${id}`} load={load} support={{ backHref: `/staf/pohon/${id}`, full: !!user.is_superuser }} />;
}
