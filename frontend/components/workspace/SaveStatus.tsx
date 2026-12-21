"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, LoaderCircle, WifiOff } from "lucide-react";
import { SAVE_EVENT, type SaveEventDetail } from "@/lib/changes";
import { useI18n } from "@/lib/i18n";
import { SPINNER_DELAY_MS } from "@/lib/motion";
import { RETRY_EVENT } from "@/lib/save-retry";
import Button from "@/components/ui/Button";

type State = "idle" | "saving" | "saved" | "offline" | "retrying";
const SAVED_MS = 4000;

const retryNow = () => window.dispatchEvent(new Event(RETRY_EVENT));

/** True while the browser says it has no connection; follows the `online` and `offline` events. */
export function useNoConnection(): boolean {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const on = () => setOffline(navigator.onLine === false);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);
  return offline;
}

/** Honest save status (spec-editor §6.6): "Menyimpan…" only after the spinner delay, "Tersimpan" for 4 s, nothing on an
 *  error (the toast or the form says what happened), "Belum tersimpan, mencoba lagi" with "Coba sekarang" while a save
 *  waits to be sent again, "Tidak ada koneksi" while offline. `iconOnly`: the phone bar, where only the offline icon
 *  and the retrying chip show. */
export default function SaveStatus({ onOnline, iconOnly }: { onOnline?: () => void; iconOnly?: boolean }) {
  const { t } = useI18n();
  const [state, setState] = useState<State>("idle");
  const [offline, setOffline] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const retrying = useRef(false);
  const online = useRef(onOnline);
  useEffect(() => {
    online.current = onOnline;
  });

  useEffect(() => {
    function onSave(e: Event) {
      const { phase } = (e as CustomEvent<SaveEventDetail>).detail;
      window.clearTimeout(timer.current);
      if (phase === "start") {
        // A try of a save that is retrying keeps saying so until it is through.
        if (!retrying.current) timer.current = window.setTimeout(() => setState("saving"), SPINNER_DELAY_MS);
        return;
      }
      retrying.current = phase === "retrying";
      if (phase === "done") {
        setState("saved");
        timer.current = window.setTimeout(() => setState("idle"), SAVED_MS);
      } else if (phase === "retrying") setState("retrying");
      else setState("idle");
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
    if (shown === "retrying") return <Retrying size={48} />;
    if (shown !== "offline") return null;
    return (
      <span className="wk-save icon-btn is-48" data-state="offline" role="status" aria-label={t("save.offline")}>
        <WifiOff size={20} aria-hidden />
      </span>
    );
  }
  if (shown === "retrying") return <Retrying size={40} />;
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

/** "Belum tersimpan, mencoba lagi" + "Coba sekarang" (BOARDS Mulai 14). */
function Retrying({ size }: { size: 40 | 48 }) {
  const { t } = useI18n();
  return (
    <span className={`wk-save${size === 48 ? " is-row" : ""}`} data-state="retrying">
      <span role="status" className="wk-save-words">
        <CircleAlert size={16} aria-hidden />
        {t("save.retrying")}
      </span>
      <Button variant="text" size={size} onClick={retryNow}>{t("save.now")}</Button>
    </span>
  );
}

/** The form alert of a save that waits to be sent again (BOARDS Mulai 13, 14): what happened, and "Coba lagi". */
export function RetryAlert({ phone = false }: { phone?: boolean }) {
  const { t } = useI18n();
  const offline = useNoConnection();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} className="rc-alert" role="alert" tabIndex={-1}>
      <CircleAlert size={20} aria-hidden />
      <div className="rc-alert-body">
        <p>{t(offline ? "save.offlineForm" : "save.serverForm")}</p>
        <Button size={phone ? 48 : 40} onClick={retryNow}>{t("common.retry")}</Button>
      </div>
    </div>
  );
}
