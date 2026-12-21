"use client";

import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n";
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
