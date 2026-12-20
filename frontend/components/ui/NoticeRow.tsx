"use client";

import { Clock, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import Button from "./Button";
import IconButton from "./IconButton";

export interface NoticeRowProps {
  tone: "pending" | "info";
  /** The sentence: `<>2 usulan menunggu persetujuan Anda<span className="rest"> · …</span></>`. */
  children: React.ReactNode;
  action?: { label: string; onClick?: () => void; href?: string };
  onDismiss?: () => void;
}

/** Row 11: full width under the top bar; one per screen. */
export default function NoticeRow({ tone, children, action, onDismiss }: NoticeRowProps) {
  const { t } = useI18n();
  const Icon = tone === "pending" ? Clock : Info;
  return (
    <div className={`notice${tone === "info" ? " is-info" : ""}`} role="status">
      <Icon className="icon" aria-hidden />
      <p>{children}</p>
      {action && <Button size={40} href={action.href} onClick={action.onClick}>{action.label}</Button>}
      {onDismiss && <IconButton kind="close" size={40} label={t("common.dismiss")} onClick={onDismiss} />}
    </div>
  );
}
