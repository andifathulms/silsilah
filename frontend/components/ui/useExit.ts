"use client";

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** Keeps a floating layer on the page for its exit animation: `mounted` until `ms` after `open` turned false, `leaving`
 *  during that time (the layer is then `inert`). At once under reduced motion. */
export function useExit(open: boolean, ms: number): { mounted: boolean; leaving: boolean } {
  const [kept, setKept] = useState(open);
  useEffect(() => {
    if (open) return setKept(true);
    if (!kept) return;
    const id = setTimeout(() => setKept(false), prefersReducedMotion() ? 0 : ms);
    return () => clearTimeout(id);
  }, [open, kept, ms]);
  return { mounted: open || kept, leaving: !open && kept };
}
