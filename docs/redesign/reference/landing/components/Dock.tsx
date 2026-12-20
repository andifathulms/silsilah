"use client";

import { useEffect, useState } from "react";

/** Phone only: "Gratis hingga 50 orang" + "Mulai gratis" at the bottom once the hero's button has scrolled away. Hidden
 * while another filled button, the final band or the footer is on screen, or the menu is open (one filled button per
 * screen, DECISIONS §3.8). It appears and disappears without motion (§7.3). */
export default function Dock({ label, text, start, startHref, trees }: { label: string; text: string; start: string; startHref: string; trees: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const seen = new Set<Element>();
    let menuOpen = false;
    const update = () => setShow(seen.size === 0 && !menuOpen);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
      update();
    });
    document.querySelectorAll("[data-dock-hide]").forEach((el) => io.observe(el));
    const menu = document.getElementById("ld-menu");
    const onToggle = (e: Event) => {
      menuOpen = (e as ToggleEvent).newState === "open";
      update();
    };
    menu?.addEventListener("toggle", onToggle);
    return () => {
      io.disconnect();
      menu?.removeEventListener("toggle", onToggle);
    };
  }, []);
  return (
    <div className="ld-dock" role="region" aria-label={label} hidden={!show}>
      <p>{text}</p>
      <a href={startHref} className="btn btn-filled ld-out">{start}</a>
      <a href="/trees" className="btn ld-in">{trees}</a>
    </div>
  );
}
