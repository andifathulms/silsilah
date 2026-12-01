"use client";

import Link from "next/link";
import CodeEntry from "@/components/join/CodeEntry";
import Logo from "@/components/Logo";
import { useI18n } from "@/lib/i18n";

/** Type an invite code without having the link. */
export default function JoinCodePage() {
  const { t } = useI18n();
  return (
    <div className="container join-wrap">
      <div className="card join-card animate-in">
        <div className="empty-icon"><Logo size={28} /></div>
        <CodeEntry />
        <Link href="/trees" className="muted text-sm">{t("join.goHome")}</Link>
      </div>
    </div>
  );
}
