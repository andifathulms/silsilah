"use client";

import { useSyncExternalStore } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Dialog from "@/components/ui/Dialog";
import { MQ } from "@/lib/breakpoints";
import { useI18n } from "@/lib/i18n";

/** From 760 px, right from the first render (the layers are client-only: no server render to match). */
function subscribe(on: () => void) {
  const mql = window.matchMedia(MQ.tablet);
  mql.addEventListener("change", on);
  return () => mql.removeEventListener("change", on);
}
export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(MQ.tablet).matches, () => false);
}

export interface ShareModalProps {
  title: string;
  onClose: () => void;
  /** The text button beside the title on phones ("Batal", "Tutup"); default "Tutup". */
  closeLabel?: string;
  /** The dialog from 760 px. */
  width?: 560 | 440;
  /** Below 760: the sheet's stop (a full sheet unless the content is short). */
  detent?: "half" | "full";
  footer?: React.ReactNode;
  isDirty?: () => boolean;
  testId?: string;
  children: React.ReactNode;
}

/** The share page's modal layers (picker, search, privacy, join, fix): below 760 a modal bottom sheet with the title and
 *  a text button that closes it, from 760 the dialog of row 13. Escape and Back close only the top one (lib/layers.ts). */
export default function ShareModal({ title, onClose, closeLabel, width = 560, detent = "full", footer, isDirty, testId, children }: ShareModalProps) {
  const { t } = useI18n();
  if (useWide())
    return (
      <Dialog open title={title} onClose={onClose} width={width} footer={footer} isDirty={isDirty}>
        <div className="smod" data-testid={testId}>{children}</div>
      </Dialog>
    );
  return (
    <BottomSheet detent={detent} onDetentChange={() => {}} modal onClose={onClose} label={title} testId={testId} footer={footer && <div className="smod-foot">{footer}</div>}>
      <div className="smod">
        <div className="smod-head">
          <h2>{title}</h2>
          <button type="button" className="btn btn-text" onClick={onClose}>{closeLabel ?? t("common.close")}</button>
        </div>
        {children}
      </div>
    </BottomSheet>
  );
}
