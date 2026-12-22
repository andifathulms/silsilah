"use client";

import { WifiOff } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import Button from "../Button";
import ErrorState from "./ErrorState";
import StateScreen from "./StateScreen";

export interface TreeStateProps {
  /** Whatever the tree page's first load threw. */
  error: unknown;
  onRetry?: () => void;
  /** The generic failure's own title ("Paket gagal dimuat."). */
  title?: string;
}

/** True for a request that never reached the server (no connection). */
export function isOffline(error: unknown): boolean {
  return (error instanceof ApiError && error.status === 0) || error instanceof TypeError;
}

/** A tree page whose first load failed (spec-pages §1.12): no access, not found, offline, or the server's trouble. */
export default function TreeState({ error, onRetry, title }: TreeStateProps) {
  const { t } = useI18n();
  const status = error instanceof ApiError ? error.status : null;
  if (status === 403) {
    return (
      <StateScreen
        title={t("state.noAccess.title")}
        body={t("state.noAccess.body")}
        actions={
          <>
            <Button variant="filled" href="/trees">{t("state.toTrees")}</Button>
            <Button variant="text" href="/join">{t("state.haveCode")}</Button>
          </>
        }
      />
    );
  }
  if (status === 404) {
    return (
      <StateScreen
        title={t("state.noTree.title")}
        body={t("state.noTree.body")}
        actions={<Button variant="filled" href="/trees">{t("state.toTrees")}</Button>}
      />
    );
  }
  if (isOffline(error)) {
    return (
      <StateScreen
        icon={WifiOff}
        title={t("state.offline")}
        body={t("state.offlineBody")}
        actions={onRetry && <Button variant="filled" onClick={onRetry}>{t("common.retry")}</Button>}
      />
    );
  }
  return <ErrorState level="page" error={error} onRetry={onRetry} title={title} />;
}
