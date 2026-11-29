"use client";

import { useEffect, useState } from "react";

/** SSR-safe media query hook (false until mounted). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Breakpoint below which the workspace switches to the phone layout. */
export const PHONE_QUERY = "(max-width: 760px)";
