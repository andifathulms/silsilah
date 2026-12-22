"use client";

import Link from "next/link";
import { ChevronDown, ChevronLeft, Gauge, Home, LogOut, User as UserIcon } from "lucide-react";
import Wordmark from "@/components/brand/Wordmark";
import LanguageChoice from "@/components/chrome/LanguageChoice";
import ThemeChoice from "@/components/chrome/ThemeChoice";
import { useMe, useSignOut } from "@/components/chrome/useMe";
import Avatar from "@/components/ui/Avatar";
import Menu, { MenuItem } from "@/components/ui/Menu";
import { useI18n } from "@/lib/i18n";
import type { User } from "@/lib/types";

export interface AppHeaderProps {
  /** Below 1024 px, in place of the wordmark: "‹ {label}". */
  back?: { label: string; href: string };
}

/** The first name the header shows: the account's own, else the first word of its display name. */
export function firstName(me: User | null): string {
  if (!me) return "";
  return (me.first_name || me.display_name || "").trim().split(/\s+/)[0] ?? "";
}

/** `SiteHeader variant="app"` (07 Task 8): the wordmark (or a back link on narrow screens) and the account menu. */
export default function AppHeader({ back }: AppHeaderProps) {
  const { t } = useI18n();
  const { me, loading } = useMe();
  const signOut = useSignOut();
  const first = firstName(me);
  const label = first ? t("nav.accountOf", { name: first }) : t("nav.account");

  return (
    <header className="site-header is-app" data-testid="site-header">
      <div className="page-content site-header-row">
        <span className={back ? "app-home has-back" : "app-home"}>
          <Wordmark href="/trees" label={t("nav.home")} />
        </span>
        {back && (
          <Link href={back.href} className="app-back">
            <ChevronLeft className="icon" aria-hidden />
            <span className="app-back-words">{back.label}</span>
          </Link>
        )}
        <Menu
          label={label}
          align="end"
          testId="account-button"
          namedByTrigger
          triggerClassName="app-account"
          trigger={
            <>
              {me ? (
                <Avatar person={{ name: first || "?", gender: me.gender ?? "" }} size={32} />
              ) : (
                <span className={`app-account-ph${loading ? "" : " is-idle"}`} aria-hidden />
              )}
              {first && <span className="app-account-name">{first}</span>}
              <span className="sr-only">{first ? t("nav.accountAfterName") : t("nav.account")}</span>
              <ChevronDown className="icon app-account-chev" aria-hidden />
            </>
          }
          header={
            me && (
              <div className="app-account-head">
                <b>{me.display_name}</b>
                {me.email && <small>{me.email}</small>}
              </div>
            )
          }
          footer={
            <>
              <LanguageChoice variant="segmented" />
              <ThemeChoice />
              {me?.is_staff && (
                <Link className="menu-row" href="/staf">
                  <Gauge className="icon" aria-hidden />
                  <span className="menu-words">{t("nav.staff")}</span>
                </Link>
              )}
              <div className="menu-rule" role="separator" />
              <button type="button" className="menu-row is-danger" onClick={signOut}>
                <LogOut className="icon" aria-hidden />
                <span className="menu-words">{t("nav.logout")}</span>
              </button>
            </>
          }
        >
          <MenuItem icon={<Home className="icon" aria-hidden />} href="/trees">
            {t("nav.myTrees")}
          </MenuItem>
          <MenuItem icon={<UserIcon className="icon" aria-hidden />} href="/akun">
            {t("nav.myAccount")}
          </MenuItem>
        </Menu>
      </div>
    </header>
  );
}
