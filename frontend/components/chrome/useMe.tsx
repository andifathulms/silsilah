"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { AUTH_EVENT, clearToken, getToken } from "@/lib/auth";
import type { User } from "@/lib/types";

export interface MeValue {
  me: User | null;
  loading: boolean;
  /** Ask the server again (after the name was changed on /akun). */
  refresh(): Promise<void>;
  /** Why the last load failed (null when it did not): Akun saya shows it. */
  error?: unknown;
}

interface Store extends MeValue {
  /** A `useMe()` mounted: load once, if there is a token. */
  claim(): () => void;
}

const MeContext = createContext<Store | null>(null);

/** The signed-in account, loaded once per page for everyone who asks (the header, Pohon saya, Akun saya). The provider
 *  itself never calls the API: public pages mount it and must not ask who is signed in; the first `useMe()` does. */
export function MeProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const inflight = useRef<Promise<void> | null>(null);
  const loaded = useRef(false);
  const users = useRef(0);

  const load = useCallback((): Promise<void> => {
    if (inflight.current) return inflight.current;
    if (!getToken()) {
      setMe(null);
      setLoading(false);
      return Promise.resolve();
    }
    setLoading(true);
    const p = api
      .me()
      .then(
        (u) => {
          setMe(u);
          setError(null);
        },
        (err) => {
          setMe(null);
          setError(err);
        }
      )
      .finally(() => {
        loaded.current = true;
        inflight.current = null;
        setLoading(false);
      });
    inflight.current = p;
    return p;
  }, []);

  const claim = useCallback(() => {
    users.current += 1;
    if (!loaded.current) void load();
    return () => {
      users.current -= 1;
    };
  }, [load]);

  // Signing in or out elsewhere in the tab: forget the account, and ask again if someone still shows it.
  useEffect(() => {
    function onAuth() {
      loaded.current = false;
      setMe(null);
      if (users.current > 0) void load();
      else setLoading(true);
    }
    window.addEventListener(AUTH_EVENT, onAuth);
    return () => window.removeEventListener(AUTH_EVENT, onAuth);
  }, [load]);

  const value = useMemo<Store>(() => ({ me, loading, error, refresh: load, claim }), [me, loading, error, load, claim]);
  return <MeContext.Provider value={value}>{children}</MeContext.Provider>;
}

const NONE: MeValue = { me: null, loading: false, refresh: () => Promise.resolve() };

/** `{ me, loading, refresh }`. Outside a `MeProvider` (a test, the share page): nobody, not loading. */
export function useMe(): MeValue {
  const store = useContext(MeContext);
  const claim = store?.claim;
  useEffect(() => claim?.(), [claim]);
  if (!store) return NONE;
  return { me: store.me, loading: store.loading, refresh: store.refresh, error: store.error };
}

/** Sign out wherever it is offered: the server forgets the token, the browser too. */
export function useSignOut() {
  const router = useRouter();
  return async () => {
    try {
      await api.logout();
    } catch {
      /* clear locally regardless */
    }
    clearToken();
    router.push("/login");
  };
}
