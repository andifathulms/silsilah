"use client";

// "Masuk dengan Google" (Google Identity Services), same approach as dearguest.
// Renders nothing until the API says it is configured (GET /auth/google/
// returns the client id), so the login page works the same without it.
// Google's own button, not a lookalike: their terms require that, and it
// handles the account chooser.

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

type GsiButtonText = "signin_with" | "signup_with" | "continue_with";

interface Gsi {
  accounts: {
    id: {
      initialize(opts: {
        client_id: string;
        callback: (res: { credential: string }) => void;
        ux_mode?: "popup" | "redirect";
        context?: "signin" | "signup" | "use";
      }): void;
      renderButton(el: HTMLElement, opts: Record<string, unknown>): void;
    };
  };
}

let gsi: Promise<Gsi> | null = null; // one script load per page
function loadGsi(): Promise<Gsi> {
  gsi ||= new Promise<Gsi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve((window as unknown as { google: Gsi }).google);
    s.onerror = () => {
      gsi = null;
      reject(new Error("gsi"));
    };
    document.head.appendChild(s);
  });
  return gsi;
}

// Ask the API once per page which client id to use.
let config: Promise<string | null> | null = null;
function googleClientId(): Promise<string | null> {
  config ||= api
    .googleConfig()
    .then((d) => d.client_id)
    .catch(() => {
      config = null;
      return null;
    });
  return config;
}

export default function GoogleButton({
  onCredential,
  text = "continue_with",
  locale,
  orLabel,
}: {
  onCredential: (credential: string) => void;
  text?: GsiButtonText;
  locale: string;
  orLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let live = true;
    googleClientId()
      .then((clientId) => {
        if (!clientId || !live) return;
        return loadGsi().then((google) => {
          if (!live || !ref.current) return;
          google.accounts.id.initialize({
            client_id: clientId,
            callback: (res) => handler.current(res.credential),
            ux_mode: "popup",
            context: text === "signup_with" ? "signup" : "signin",
          });
          ref.current.innerHTML = "";
          google.accounts.id.renderButton(ref.current, {
            theme: "outline",
            size: "large",
            shape: "pill",
            text,
            locale,
            width: Math.min(ref.current.parentElement?.offsetWidth || 320, 400),
          });
          setShown(true);
        });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [text, locale]);

  return (
    <>
      <div ref={ref} className="auth-google" data-shown={shown || undefined} />
      {shown && (
        <div className="auth-or" aria-hidden="true">
          <span>{orLabel}</span>
        </div>
      )}
    </>
  );
}
