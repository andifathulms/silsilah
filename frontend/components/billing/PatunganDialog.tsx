"use client";

import { useEffect, useState } from "react";
import { Link2, MessageCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Textarea } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import { productLabel } from "@/lib/products";
import type { Patungan, Product } from "@/lib/types";
import { copyText, patunganMessage, patunganUrl, whatsappHref } from "./PatunganList";

/** "Patungan {produk}" (Paket frame 5): the target, an optional message, then the link ready for WhatsApp. */
export default function PatunganDialog({
  product,
  treeId,
  treeName,
  min,
  onClose,
  onCreated,
}: {
  /** null: closed. */
  product: Product | null;
  treeId: number;
  treeName: string;
  /** The catalog's `min_contribution`. */
  min: number;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [made, setMade] = useState<Patungan | null>(null);

  useEffect(() => {
    if (!product) return;
    setMessage("");
    setError(null);
    setMade(null);
  }, [product]);

  async function create() {
    if (!product) return;
    setBusy(true);
    setError(null);
    try {
      setMade(await api.createPatungan(treeId, product.code, message.trim()));
      onCreated();
    } catch (err) {
      setError(humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  const label = product ? productLabel(product.code, locale, product.name) : "";
  const footer = made ? (
    <>
      <Button
        icon={Link2}
        onClick={async () => {
          const ok = await copyText(patunganUrl(made.token));
          toast(ok ? { tone: "success", message: t("billing.linkCopied") } : { tone: "error", message: t("billing.copyFailed") });
        }}
      >
        {t("billing.copyLink")}
      </Button>
      <Button variant="filled" icon={MessageCircle} href={whatsappHref(patunganMessage(made, treeName, t))}>
        {t("billing.shareWa")}
      </Button>
    </>
  ) : (
    <>
      <Button onClick={onClose}>{t("common.cancel")}</Button>
      <Button variant="filled" loading={busy} onClick={create}>
        {t("billing.splitCreate")}
      </Button>
    </>
  );

  return (
    <Dialog
      open={product != null}
      onClose={onClose}
      title={t("billing.patunganOf", { product: label })}
      width={560}
      footer={footer}
      isDirty={() => !made && message.trim() !== ""}
    >
      {product && (
        <div className="patungan-dialog">
          <div>
            <p className="patungan-kicker">{t("billing.target")}</p>
            <p className="patungan-amount tnum">{formatIDR(product.price)}</p>
          </div>
          {made ? (
            <div className="patungan-ready" role="status">
              <p className="patungan-ready-title">{t("billing.linkReady")}</p>
              <p className="patungan-link">{patunganUrl(made.token)}</p>
            </div>
          ) : (
            <>
              <p className="patungan-note">{t("billing.patunganNote", { min: formatIDR(min) })}</p>
              <Field label={t("billing.splitMsg")} error={error ?? undefined}>
                <Textarea value={message} maxLength={300} placeholder={t("billing.splitMsgPh")} onChange={(e) => setMessage(e.target.value)} />
              </Field>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}
