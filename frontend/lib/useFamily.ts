"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import type { PersonFamily } from "./types";

const known = new Map<string, PersonFamily>();
// Login and logout (lib/auth.ts): never show one account the answers of another.
if (typeof window !== "undefined") window.addEventListener("silsilah:auth", () => known.clear());

/** /family/ of one person. `graph` is the object api.getGraph returned: it is a new one only when the tree changed
 * (a 304 gives the same object back), and then the family is asked again. Until the answer arrives the last known
 * one stays, so a refresh never blinks; `family` is null only the first time. */
export function useFamily(treeId: number, personId: number | null, graph: unknown) {
  const key = personId != null && personId > 0 ? `${treeId}:${personId}` : null;
  const [, redraw] = useState(0);
  const [failed, setFailed] = useState<{ key: string; error: unknown } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!key || personId == null || !graph) return;
    let live = true;
    api.getFamily(treeId, personId).then(
      (family) => {
        known.set(key, family);
        if (live) { setFailed(null); redraw((n) => n + 1); }
      },
      (error) => { if (live) setFailed({ key, error }); }
    );
    return () => { live = false; };
  }, [key, treeId, personId, graph, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const family = key ? known.get(key) ?? null : null;
  return { family, error: !family && failed?.key === key ? failed?.error : null, retry };
}
