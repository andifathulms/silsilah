"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isAuthenticated } from "@/lib/auth";

/** The token lives in localStorage, so the server always renders the
 * signed-out version and this swaps it after mount. */
function useAuthed() {
  const [authed, setAuthed] = useState(false);
  useEffect(() => setAuthed(isAuthenticated()), []);
  return authed;
}

/** A "start your tree" link: sign-up for visitors, the tree list once signed in. */
export function StartLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const authed = useAuthed();
  return (
    <Link href={authed ? "/trees" : "/login?mode=register"} className={className}>
      {children}
    </Link>
  );
}

export function NavAuth({ login, start, open }: { login: string; start: string; open: string }) {
  const authed = useAuthed();
  if (authed) return <Link href="/trees" className="btn primary">{open}</Link>;
  return (
    <>
      <Link href="/login" className="btn ghost hide-sm">{login}</Link>
      <Link href="/login?mode=register" className="btn primary">{start}</Link>
    </>
  );
}
