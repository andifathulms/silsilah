"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Gauge, Home, LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { clearToken } from "@/lib/auth";
import type { User } from "@/lib/types";
import ThemeToggle from "@/components/ThemeToggle";
import LangToggle from "@/components/LangToggle";
import Logo from "@/components/Logo";
import Menu, { MenuItem } from "@/components/ui/Menu";
import { useI18n } from "@/lib/i18n";

interface Props {
  /** Page context shown after the brand (e.g. tree name + breadcrumb). */
  context?: React.ReactNode;
  /** Page-level actions shown before the account controls. */
  actions?: React.ReactNode;
  /** Full-width bar for workspace pages (tree view). */
  wide?: boolean;
}

export default function TopBar({ context, actions, wide }: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    api.me().then(setUser).catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      /* clear locally regardless */
    }
    clearToken();
    router.push("/login");
  }

  const initial = (user?.username || "?").charAt(0).toUpperCase();

  return (
    <header className={`topbar ${wide ? "wide" : ""}`}>
      <div className="topbar-inner">
        <div className="topbar-left">
          <Link
            href="/trees"
            className={`brand ${context ? "brand-compact" : ""}`}
            title={`Jejak Silsilah · ${t("brand.gloss")}`}
            aria-label="Jejak Silsilah"
          >
            <Logo size={context ? 22 : 24} />
            <span className={context ? "brand-word hide-md" : "brand-word"}>Jejak Silsilah</span>
          </Link>
          {context && <div className="topbar-context">{context}</div>}
        </div>

        <div className="topbar-right">
          {actions}
          {/* Workspace pages keep the bar for the tree's own actions; language
              and theme are in the account menu there. */}
          {!actions && (
            <>
              <span className="hide-sm"><LangToggle /></span>
              <span className="hide-sm"><ThemeToggle /></span>
            </>
          )}
          <Menu
            label={t("nav.account")}
            align="end"
            trigger={
              <>
                <span className="avatar brand-av sm">{initial}</span>
                {!actions && <span className="hide-sm">{user?.username ?? t("nav.account")}</span>}
                <ChevronDown size={14} className="muted account-chevron" />
              </>
            }
            triggerClassName="ghost account-trigger"
            header={
              <div className="menu-head">
                <span className="avatar brand-av">{initial}</span>
                <div className="grow">
                  <div className="truncate" style={{ fontWeight: 600 }}>{user?.username}</div>
                  <div className="muted text-xs truncate">{user?.email}</div>
                </div>
              </div>
            }
          >
            <div className="menu-prefs">
              <LangToggle />
              <ThemeToggle />
            </div>
            <MenuItem icon={<Home size={16} />} href="/trees">
              {t("nav.myTrees")}
            </MenuItem>
            {user?.is_staff && (
              <MenuItem icon={<Gauge size={16} />} href="/staf">
                {t("nav.staff")}
              </MenuItem>
            )}
            <MenuItem icon={<LogOut size={16} />} onSelect={handleLogout} danger>
              {t("nav.logout")}
            </MenuItem>
          </Menu>
        </div>
      </div>
    </header>
  );
}
