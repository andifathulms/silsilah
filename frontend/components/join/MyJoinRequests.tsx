"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { JoinRequest } from "@/lib/types";

const DECLINED_SHOWN_MS = 14 * 864e5;

export interface MyJoinRequests {
  /** Still waiting for an admin. */
  pending: JoinRequest[];
  /** Declined in the last 14 days. */
  declined: JoinRequest[];
  /** Take a waiting request back, then load the list again. */
  withdraw(id: number): Promise<void>;
}

/** The viewer's own requests to join a tree, for "Perlu perhatian" on Pohon saya. A failed load shows nothing: the
 *  rows are reminders, not the page's content. */
export function useMyJoinRequests(): MyJoinRequests {
  const [items, setItems] = useState<JoinRequest[]>([]);
  const [now, setNow] = useState<number | null>(null);
  const load = useCallback(
    () =>
      api.myJoinRequests().then(
        (list) => {
          setItems(list);
          setNow(Date.now());
        },
        () => setItems([])
      ),
    []
  );
  useEffect(() => {
    void load();
  }, [load]);
  const withdraw = useCallback(async (id: number) => {
    await api.withdrawJoinRequest(id);
    await load();
  }, [load]);
  return {
    pending: items.filter((r) => r.status === "pending"),
    declined:
      now == null
        ? []
        : items.filter((r) => r.status === "declined" && r.decided_at && now - new Date(r.decided_at).getTime() < DECLINED_SHOWN_MS),
    withdraw,
  };
}
