"use client";

import { use } from "react";
import SupportView from "@/components/share/SupportView";
import { useStaffUser } from "@/components/staff/ui";

/** /staf/bantuan/<id>: a tree, read-only, inside the backoffice (Staf frame 3). Staff see it as a Pembaca (living
 * people redacted) during a support session opened with a reason; superadmins see the whole tree at any time. */
export default function SupportViewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const user = useStaffUser();
  if (!user) return null;
  return <SupportView id={id} full={!!user.is_superuser} />;
}
