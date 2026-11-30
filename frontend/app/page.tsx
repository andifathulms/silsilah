"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";

/** Temporary root: send signed-in people to their trees, others to login. */
export default function RootPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace(isAuthenticated() ? "/trees" : "/login");
  }, [router]);
  return null;
}
