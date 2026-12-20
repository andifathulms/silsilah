import { Check, CircleAlert, Clock, Info } from "lucide-react";

export interface StatusPillProps {
  status: "danger" | "pending" | "success" | "info";
  /** The word: "Menunggu persetujuan", "Gagal disimpan", … */
  children: React.ReactNode;
}

const ICON = { danger: CircleAlert, pending: Clock, success: Check, info: Info };

/** Row 10: icon, word and tint together (DECISIONS §3.4). */
export default function StatusPill({ status, children }: StatusPillProps) {
  const Icon = ICON[status];
  return <span className={`status is-${status}`}><Icon className="icon" aria-hidden />{children}</span>;
}
