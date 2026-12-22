"use client";

import { Copy } from "lucide-react";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import { useI18n } from "@/lib/i18n";
import { copyText } from "./PatunganList";

/** One row of the checkout's details (Paket frame 7): the label, the value, and when `copy` is given an outline button
 *  that copies it ("{field} disalin"). `button`: the button's word ("Salin jumlah"; default "Salin"). */
export default function CopyRow({ label, value, copy, button }: { label: string; value: string; copy?: string; button?: string }) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const word = button ?? t("billing.copy");
  // "Salin nomor rekening", but "Salin ID pesanan": a capital stays when the next letter is one too.
  const field = /^.[a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label;
  return (
    <div className="copy-row">
      <dt>{label}</dt>
      <dd className="num">{value}</dd>
      {copy != null && (
        <dd className="copy-row-action">
          <Button
            size={40}
            icon={Copy}
            aria-label={button ? undefined : `${word} ${field}`}
            onClick={async () => {
              const ok = await copyText(copy);
              toast(ok ? { tone: "success", message: t("checkout.copied", { field: label }) } : { tone: "error", message: t("billing.copyFailed") });
            }}
          >
            {word}
          </Button>
        </dd>
      )}
    </div>
  );
}
