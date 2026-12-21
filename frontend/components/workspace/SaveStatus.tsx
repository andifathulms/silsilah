"use client";

import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, WifiOff } from "lucide-react";
import { SAVE_EVENT, type SaveEventDetail } from "@/lib/changes";
import { useI18n } from "@/lib/i18n";
import { SPINNER_DELAY_MS } from "@/lib/motion";

type State = "idle" | "saving" | "saved" | "offline";
const SAVED_MS = 4000;

/** Honest save status (spec-editor §6.6): "Menyimpan…" only after the spinner delay, "Tersimpan" for 4 s, nothing on an
 *  error (the toast or the form says what happened), "Tidak ada koneksi" while offline. `iconOnly`: the phone bar, where
 *  only the offline state shows. */
export default function SaveStatus({ onOnline, iconOnly }: { onOnline?: () => void; iconOnly?: boolean }) {
  const { t } = useI18n();
  const [state, setState] = useState<State>("idle");
  const [offline, setOffline] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const online = useRef(onOnline);
  useEffect(() => {
    online.current = onOnline;
  });

  useEffect(() => {
    function onSave(e: Event) {
      const { phase } = (e as CustomEvent<SaveEventDetail>).detail;
      window.clearTimeout(timer.current);
      if (phase === "start") {
        timer.current = window.setTimeout(() => setState("saving"), SPINNER_DELAY_MS);
      } else if (phase === "done") {
        setState("saved");
        timer.current = window.setTimeout(() => setState("idle"), SAVED_MS);
      } else setState("idle");
    }
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline((was) => {
        if (was) online.current?.();
        return false;
      });
    };
    setOffline(navigator.onLine === false);
    window.addEventListener(SAVE_EVENT, onSave);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener(SAVE_EVENT, onSave);
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  const shown: State = offline ? "offline" : state;
  if (iconOnly) {
    if (shown !== "offline") return null;
    return (
      <span className="wk-save icon-btn is-48" data-state="offline" role="status" aria-label={t("save.offline")}>
        <WifiOff size={20} aria-hidden />
      </span>
    );
  }
  return (
    <span className="wk-save" role="status" data-state={shown}>
      {shown === "saving" && (
        <>
          <LoaderCircle className="spinner" size={16} aria-hidden />
          {t("save.saving")}
        </>
      )}
      {shown === "saved" && (
        <>
          <Check className="anim-fade-in" size={16} aria-hidden />
          {t("status.saved")}
        </>
      )}
      {shown === "offline" && (
        <>
          <WifiOff className="anim-fade-in" size={16} aria-hidden />
          {t("save.offline")}
        </>
      )}
    </span>
  );
}
