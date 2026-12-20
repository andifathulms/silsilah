"use client";

import { CircleAlert } from "lucide-react";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import Button from "../Button";
import StateScreen from "./StateScreen";

export interface ErrorStateProps {
  level: "page" | "section";
  /** Whatever was caught; the sentence comes from humanizeError. */
  error: unknown;
  onRetry?: () => void;
  back?: { label: string; href: string };
  /** A title of its own: "Daftar pohon gagal dimuat." */
  title?: string;
}

/** Row 29: something did not load. A failed section never takes the page with it. */
export default function ErrorState({ level, error, onRetry, back, title }: ErrorStateProps) {
  const { t } = useI18n();
  if (level === "page") {
    const offline = !(error && typeof error === "object" && "status" in error);
    return (
      <div role="alert">
        <StateScreen
          title={title ?? t(offline ? "state.offline" : "state.loadFailed")}
          body={title ? humanizeError(error, t) : t(offline ? "state.offlineBody" : "state.loadFailedBody")}
          actions={
            <>
              {onRetry && <Button variant="filled" onClick={onRetry}>{t("common.retry")}</Button>}
              {back && <Button variant="text" href={back.href}>{back.label}</Button>}
            </>
          }
        />
      </div>
    );
  }
  return (
    <div className="state-block is-start" role="alert">
      <span className="state-icon"><CircleAlert className="icon icon-24" aria-hidden /></span>
      <div className="state-words">
        <h2>{title ?? t("state.sectionFailed")}</h2>
        <p>{humanizeError(error, t)}</p>
      </div>
      {onRetry && <Button onClick={onRetry}>{t("common.retry")}</Button>}
      {back && <Button variant="text" href={back.href}>{back.label}</Button>}
    </div>
  );
}
