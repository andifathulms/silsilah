"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import BottomSheet from "@/components/ui/BottomSheet";
import IconButton from "@/components/ui/IconButton";

export interface ViewHeaderProps {
  /** The person the view belongs to ("← Ahmad Rahman"); none in "Tambah keluarga untuk siapa?". */
  backLabel?: string;
  title?: string;
  onBack: () => void;
  onClose: () => void;
}

/** The head of every panel view (spec-editor §5.2): back to the person, and "Tutup". 56 tall. */
export default function ViewHeader({ backLabel, title, onBack, onClose }: ViewHeaderProps) {
  const { t } = useI18n();
  return (
    <div className="view-head">
      {backLabel ? (
        // Named by its visible words (owner ruling 2026-12-21, WCAG 2.5.3); "Kembali ke …" is its description.
        <button type="button" className="btn btn-text view-back" onClick={onBack} title={t("view.back", { name: backLabel })}>
          <ChevronLeft size={20} aria-hidden />
          <span>{backLabel}</span>
        </button>
      ) : (
        <span className="view-back-gap" />
      )}
      {title && <span className="view-title">{title}</span>}
      <IconButton kind="close" label={t("common.close")} onClick={onClose} />
    </div>
  );
}

/**
 * A panel view on a phone (phase 04 "Values" 3): a full modal sheet with "✕" and the view's title in its head; the
 * form fills the rest, its footer standing on the keyboard (CONTRACTS §2.3 `--vv-bottom`).
 */
export function PhoneView({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    const sheet = ref.current?.closest<HTMLElement>(".detent-sheet");
    if (!vv || !sheet) return;
    let frame = 0;
    const set = () => {
      frame = 0;
      sheet.style.setProperty("--vv-bottom", `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(set);
    };
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    set();
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
      cancelAnimationFrame(frame);
      sheet.style.removeProperty("--vv-bottom");
    };
  }, []);
  return (
    <BottomSheet detent="full" onDetentChange={(d) => d !== "full" && onClose()} label={title} modal onClose={onClose}>
      <div ref={ref} className="view-sheet">
        <div className="view-sheet-head">
          <IconButton kind="close" label={t("common.close")} onClick={onClose} />
          <h2>{title}</h2>
        </div>
        {children}
      </div>
    </BottomSheet>
  );
}
