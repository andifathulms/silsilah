import { Check, CircleAlert, Clock, Info, type LucideIcon } from "lucide-react";

export interface TagProps {
  variant?: "neutral" | "contoh" | "pending" | "success" | "info" | "danger";
  icon?: LucideIcon;
  children: React.ReactNode;
}

const ICON = { neutral: null, contoh: null, pending: Clock, success: Check, info: Info, danger: CircleAlert };

/** Row 8: a 24 px label. Status variants carry their icon; "contoh" looks neutral and says "Contoh". */
export default function Tag({ variant = "neutral", icon, children }: TagProps) {
  const Icon = icon ?? ICON[variant];
  const tone = variant === "neutral" || variant === "contoh" ? "" : ` is-${variant}`;
  return <span className={`tag${tone}`}>{Icon && <Icon className="icon" aria-hidden />}{children}</span>;
}
