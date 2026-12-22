"use client";

import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/** One changed field in a proposal (Usulan frame 2): the label, the old value struck through, an arrow heard as
 *  "menjadi", the new value. An added value has no old one; a cleared one reads "(kosong)". Readable without colour. */
export default function DiffRow({ label, from, to }: { label: string; from: string | null; to: string | null }) {
  const { t } = useI18n();
  return (
    <div className="diff-row">
      <span className="diff-label">{label}</span>
      <span className="diff-values">
        {from != null && (
          <>
            <del>{from}</del>
            <ArrowRight className="icon" size={20} aria-hidden />
            <span className="sr-only"> {t("review.now")} </span>
          </>
        )}
        <ins>{to ?? t("cr.empty")}</ins>
      </span>
    </div>
  );
}
