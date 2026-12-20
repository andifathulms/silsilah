"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { readThemeChoice, resolveTheme } from "@/lib/theme";

/** THEME_SCRIPT sets the theme on a full page load; this keeps it right after a client navigation between an
 *  always-light page and an app page, and while the device switches between light and dark. */
export default function ThemeSync() {
  const pathname = usePathname();
  useEffect(() => {
    const apply = () =>
      document.documentElement.setAttribute("data-theme", resolveTheme(readThemeChoice(), pathname));
    apply();
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    mql.addEventListener("change", apply);
    return () => mql.removeEventListener("change", apply);
  }, [pathname]);
  return null;
}
