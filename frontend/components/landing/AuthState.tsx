"use client";

import { useEffect } from "react";
import { isAuthenticated } from "@/lib/auth";
import { isLocale, writeLocale } from "@/lib/locale";

/** The public pages' only always-on script. It marks a signed-in visitor on <html> (CSS swaps the link pairs), saves the
 * language when a language link is followed, and closes the menu sheet when one of its links is. Renders nothing. */
export default function AuthState() {
  useEffect(() => {
    const html = document.documentElement;
    const mark = () => html.toggleAttribute("data-authed", isAuthenticated());
    mark();
    window.addEventListener("pageshow", mark);
    window.addEventListener("storage", mark);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (!a) return;
      const lang = a.dataset.lang;
      if (isLocale(lang)) writeLocale(lang);
      const menu = document.getElementById("ld-menu");
      if (menu?.contains(a) && menu.matches(":popover-open")) menu.hidePopover();
    };
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("pageshow", mark);
      window.removeEventListener("storage", mark);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
