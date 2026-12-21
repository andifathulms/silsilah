"use client";

import { use } from "react";
import SupportView from "@/components/share/SupportView";
import { useStaff } from "@/components/staff/useStaff";

/** /staf/bantuan/<id>: a tree, read-only. Staff see it as a Viewer (living
 * people redacted) during a support session opened with a reason on
 * /staf/pohon/<id>; superadmins see the whole tree at any time. */
export default function SupportViewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const user = useStaff();
  if (!user) return null;
  return <SupportView id={id} full={!!user.is_superuser} />;
}
