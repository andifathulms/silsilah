"use client";

// "Masuk dengan Google" (Google Identity Services), same approach as dearguest.
// Renders nothing until the API says it is configured (GET /auth/google/
// returns the client id), so the login page works the same without it.
// Google's own button, not a lookalike: their terms require that, and it
// handles the account chooser.

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Info } from "lucide-react";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

type GsiButtonText = "signup_with" | "continue_with";

/** In-app browsers (WhatsApp, Instagram, Facebook, LINE, Android web views), where Google refuses to sign in. */
const IN_APP = /; wv\)|FBAN|FBAV|Instagram|Line\/|WhatsApp/i;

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
}: {
  onCredential: (credential: string) => void;
  /** "continue_with" on Masuk, "signup_with" on Daftar. */
  text?: GsiButtonText;
  locale: string;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const ref = useRef<HTMLDivElement>(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;
  const [shown, setShown] = useState(false);
  // Inside an in-app browser: where to send the visitor instead (null = an ordinary browser, or not known yet).
  const [inApp, setInApp] = useState<{ android: boolean; intent: string } | null>(null);

  useEffect(() => {
    let live = true;
    googleClientId()
      .then((clientId) => {
        if (!clientId || !live) return;
        if (IN_APP.test(navigator.userAgent)) {
          const { host, pathname, search } = window.location;
          setInApp({
            android: /Android/i.test(navigator.userAgent),
            intent: `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`,
          });
          return;
        }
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
            type: "standard",
            theme: "outline",
            size: "large",
            shape: "rectangular",
            text,
            logo_alignment: "left",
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

  async function copyPage() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ message: t("auth.pageCopied"), tone: "success" });
    } catch {
      toast({ message: t("error.unknown"), tone: "error" });
    }
  }

  if (inApp) {
    return (
      <>
        <div className="outcome">
          <Info size={20} aria-hidden />
          <div>
            <p>{t("auth.inApp")}</p>
            {inApp.android ? (
              // A plain link: next/link must not handle an intent:// address.
              <a className="btn" href={inApp.intent}>
                <ExternalLink className="icon" aria-hidden />
                {t("auth.openChrome")}
              </a>
            ) : (
              <Button onClick={copyPage}>{t("auth.copyPage")}</Button>
            )}
          </div>
        </div>
        <div className="auth-or">{t("auth.or")}</div>
      </>
    );
  }
  return (
    <>
      <div ref={ref} className="auth-google" data-shown={shown || undefined} />
      {shown && <div className="auth-or">{t("auth.or")}</div>}
    </>
  );
}
