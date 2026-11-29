"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/** Light/dark toggle. Persists to localStorage; layout applies it pre-paint. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-theme") === "dark");
  }, []);

  function toggle() {
    const next = dark ? "light" : "dark";
    setDark(!dark);
    // Always explicit: removing the attribute would fall back to the OS theme.
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("silsilah_theme", next);
    } catch {
      /* ignore */
    }
  }

  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button className="icon-btn ghost" onClick={toggle} title={label} aria-label={label}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
