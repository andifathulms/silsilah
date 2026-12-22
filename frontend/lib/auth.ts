"use client";

const TOKEN_KEY = "silsilah_token";

/** Fired on `window` whenever the token is set or cleared (`useMe`, and phase 08's `useFamily`, forget their answers). */
export const AUTH_EVENT = "silsilah:auth";

function announce(): void {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
  announce();
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  announce();
}

export function isAuthenticated(): boolean {
  return getToken() !== null;
}
