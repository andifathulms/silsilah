"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { isAlwaysLight, setThemeChoice } from "@/lib/theme";

/** Light/dark button of the pages the redesign has not rebuilt yet. Renders nothing on always-light pages
 *  (CONTRACTS §2.5). New code uses ThemeChoice (phase 03). */
export default function ThemeToggle() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-theme") === "dark");
  }, [pathname]);

  if (isAlwaysLight(pathname)) return null;

  function toggle() {
    setThemeChoice(dark ? "light" : "dark");
    setDark(!dark);
  }

  const label = dark ? t("theme.toLight") : t("theme.toDark");
  return (
    <button className="icon-btn ghost" onClick={toggle} title={label} aria-label={label}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
