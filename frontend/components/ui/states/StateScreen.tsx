import type { LucideIcon } from "lucide-react";
import GarisKeluarga from "@/components/brand/GarisKeluarga";

export interface StateScreenProps {
  /** The page's h1. */
  title: string;
  body: string;
  /** One filled Button, then text Buttons. */
  actions?: React.ReactNode;
  motif?: boolean;
  /** A 48 px tinted square with this icon in place of the motif ("Tidak ada koneksi internet": `wifi-off`). */
  icon?: LucideIcon;
  /** The square's colours (DECISIONS §3.4: a bad outcome is `info` or `pending`; `danger` is for system errors). */
  tone?: "info" | "pending" | "danger";
}

/** Row 29, page level: 404, no access, offline, server trouble (BOARDS §9.4). */
export default function StateScreen({ title, body, actions, motif = true, icon: Icon, tone = "info" }: StateScreenProps) {
  return (
    <div className="state-screen">
      {Icon ? (
        <span className={`state-square is-${tone}`}>
          <Icon className="icon icon-24" aria-hidden />
        </span>
      ) : (
        motif && <GarisKeluarga on="light" size="empty" />
      )}
      <h1>{title}</h1>
      <p>{body}</p>
      {actions && <div className="state-actions">{actions}</div>}
    </div>
  );
}
