"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import type { User } from "@/lib/types";

/** The signed-in staff member, or a redirect: visitors to /login, members to
 * their trees. The API enforces the same rule; this only spares a blank page. */
export function useStaff(): User | null {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    api
      .me()
      .then((u) => (u.is_staff ? setUser(u) : router.replace("/trees")))
      .catch(() => router.replace("/login"));
  }, [router]);
  return user;
}

const WIB_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** An ISO time as a datetime-local value in WIB ("2026-12-02T08:00"). */
export function toWibInput(iso: string | null): string {
  if (!iso) return "";
  const p = Object.fromEntries(WIB_PARTS.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

const WHEN = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
export const wibLabel = (iso: string | null) => (iso ? `${WHEN.format(new Date(iso))} WIB` : "");

export const STATE_LABEL = { draft: "Draf", scheduled: "Terjadwal", live: "Terbit" } as const;
