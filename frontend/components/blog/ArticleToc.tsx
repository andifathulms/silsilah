"use client";

import { useEffect, useState } from "react";
import type { TocEntry } from "@/lib/blog";

// The section being read: the last heading whose top has passed the line
// just under the sticky header. Checked once per frame while scrolling.
const READ_LINE = 140;

function useCurrentSection(ids: string[]) {
  const key = ids.join("|");
  const [current, setCurrent] = useState(-1);
  useEffect(() => {
    const list = key ? key.split("|") : [];
    if (!list.length) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) return setCurrent(list.length - 1);
      let index = -1;
      list.forEach((id, i) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= READ_LINE) index = i;
      });
      setCurrent(index);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key]);
  return current;
}

/** "Isi artikel": the article's sections, following the reader. */
export default function ArticleToc({ toc, children }: { toc: TocEntry[]; children?: React.ReactNode }) {
  const current = useCurrentSection(toc.map((h) => h.id));
  return (
    <nav className="bl-toc" aria-label="Isi artikel">
      <span className="eyebrow">Isi artikel</span>
      <ol>
        {toc.map((h, i) => (
          <li key={h.id} className={i === current ? "current" : i < current ? "read" : ""}>
            <a href={`#${h.id}`} aria-current={i === current ? "location" : undefined}>{h.text}</a>
          </li>
        ))}
      </ol>
      {children}
    </nav>
  );
}
