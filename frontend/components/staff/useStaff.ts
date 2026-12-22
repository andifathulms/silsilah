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
