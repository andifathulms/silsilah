"use client";

import { useRef, useState } from "react";

interface Props {
  answers: Record<number, [string, string]>;
  paths: Record<number, string[]>;
  rows: number[][];
  defaultId: number;
  children: React.ReactNode;
}

/** Tap or arrow through the hero's cards. Everything shown is in the server's HTML; this only moves the selected look,
 * the path and the two lines. No kinship logic and no dictionary in here. */
export default function HeroTreeIsland({ answers, paths, rows, defaultId, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [id, setId] = useState(defaultId);
  const [swaps, setSwaps] = useState(0);

  const show = (next: number) => {
    const root = box.current;
    if (!root) return;
    const on = new Set(paths[next]);
    root.querySelectorAll<HTMLElement>("[data-node]").forEach((el) => {
      const me = Number(el.dataset.node) === next;
      el.classList.toggle("is-selected", me);
      el.setAttribute("aria-pressed", String(me));
      el.tabIndex = me ? 0 : -1;
    });
    root.querySelectorAll<SVGGElement>("[data-seg]").forEach((g) => {
      g.querySelectorAll(".line-descent, .line-couple").forEach((p) => p.classList.toggle("is-path", on.has(g.dataset.seg!)));
    });
  };

  const pick = (next: number) => {
    document.documentElement.removeAttribute("data-hero");
    if (next === id) return;
    show(next);
    setId(next);
    setSwaps((n) => n + 1);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const from = Number((e.target as HTMLElement).closest<HTMLElement>("[data-node]")?.dataset.node);
    const r = rows.findIndex((ids) => ids.includes(from));
    if (r < 0) return;
    const at = (n: number) => box.current!.querySelector<HTMLElement>(`[data-node="${n}"]`)!;
    const x = (n: number) => at(n).offsetLeft;
    let to: number | undefined;
    if (e.key === "ArrowLeft") to = rows[r][rows[r].indexOf(from) - 1];
    else if (e.key === "ArrowRight") to = rows[r][rows[r].indexOf(from) + 1];
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      to = rows[r + (e.key === "ArrowUp" ? -1 : 1)]?.slice().sort((a, b) => Math.abs(x(a) - x(from)) - Math.abs(x(b) - x(from)))[0];
    } else return;
    e.preventDefault();
    if (to == null) return;
    pick(to);
    at(to).focus();
  };

  return (
    <>
      <div
        ref={box} className="ld-hero-tree" data-testid="landing-hero" onKeyDown={onKeyDown}
        onClick={(e) => {
          const n = (e.target as HTMLElement).closest<HTMLElement>("[data-node]");
          if (n) pick(Number(n.dataset.node));
        }}
      >
        {children}
      </div>
      <div className="ld-hero-say" aria-live="polite" data-testid="hero-sentence">
        <div key={swaps} className={swaps ? "ld-swap" : undefined}>
          <p>{answers[id][0]}</p>
          <p>{answers[id][1]}</p>
        </div>
      </div>
    </>
  );
}
