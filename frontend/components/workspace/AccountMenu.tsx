"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gauge, Home, LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { clearToken } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { User } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Popover from "@/components/ui/Popover";
import ThemeChoice from "@/components/chrome/ThemeChoice";
import LanguageChoice from "@/components/chrome/LanguageChoice";

/** Sign out wherever it is offered: the server forgets the token, the browser too. */
export function useSignOut() {
  const router = useRouter();
  return async () => {
    try {
      await api.logout();
    } catch {
      /* clear locally regardless */
    }
    clearToken();
    router.push("/login");
  };
}

/** The account button of the top bar (DECISIONS §9.2): a Popover "Akun" with the name, "Tema", the language, "Pohon
 *  saya", "Backoffice" (staff) and "Keluar". A Popover, not a Menu: segmented controls are not menu items. */
export default function AccountMenu({ user, gender }: { user: User | null; gender: string }) {
  const { t } = useI18n();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const name = user?.first_name || user?.username || "";
  const close = () => setOpen(false);
  return (
    <>
      <button
        ref={btn}
        type="button"
        className="wk-account"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t("workspace.account", { name })}
        title={t("workspace.account", { name })}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar person={{ name: name || "?", gender }} size={32} />
      </button>
      <Popover open={open} onClose={close} anchorRef={btn} title={t("nav.account")} width={400}>
        <div className="wk-acct">
          <div className="wk-who">
            <b>{name}</b>
            {user?.email && <small>{user.email}</small>}
          </div>
          <ThemeChoice />
          <LanguageChoice variant="segmented" />
          <div>
            <div className="menu-rule" role="separator" />
            <Link className="menu-row" href="/trees" onClick={close}>
              <Home className="icon" aria-hidden />
              <span className="menu-words">{t("nav.myTrees")}</span>
            </Link>
            {user?.is_staff && (
              <Link className="menu-row" href="/staf" onClick={close}>
                <Gauge className="icon" aria-hidden />
                <span className="menu-words">{t("nav.staff")}</span>
              </Link>
            )}
            <button
              type="button"
              className="menu-row"
              onClick={() => {
                close();
                signOut();
              }}
            >
              <LogOut className="icon" aria-hidden />
              <span className="menu-words">{t("nav.logout")}</span>
            </button>
          </div>
        </div>
      </Popover>
    </>
  );
}
