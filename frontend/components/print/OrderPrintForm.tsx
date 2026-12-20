"use client";

import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import type { Product } from "@/lib/types";

interface Props {
  treeId: number;
  products: Product[];
  onCancel: () => void;
}

/** Order a printed poster or family book; the price is quoted by the server. */
export default function OrderPrintForm({ treeId, products, onCancel }: Props) {
  const { t } = useI18n();
  const prints = products.filter((p) => p.kind === "print" && p.available);
  const [product, setProduct] = useState(prints[0]?.code ?? "poster_a2");
  const [quantity, setQuantity] = useState(1);
  const [quote, setQuote] = useState<{ amount: number; discount_pct: number } | null>(null);
  const [form, setForm] = useState({ recipient_name: "", phone: "", address: "", city: "", postal_code: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosen = prints.find((p) => p.code === product);

  useEffect(() => {
    let live = true;
    const q = Math.max(1, Math.min(500, quantity || 1));
    api
      .printQuote(treeId, product, q)
      .then((r) => live && setQuote(r))
      .catch(() => live && setQuote(null));
    return () => {
      live = false;
    };
  }, [treeId, product, quantity]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const order = await api.createPrintOrder(treeId, { product, quantity, ...form });
      window.location.href = order.redirect_url;
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset className="print-products">
        <legend className="sr-only">{t("printorder.product")}</legend>
        {prints.map((p) => (
          <label key={p.code} className={`print-option ${product === p.code ? "on" : ""}`}>
            <input type="radio" name="product" value={p.code} checked={product === p.code} onChange={() => setProduct(p.code)} />
            <span className="grow">
              <strong>{t(`printorder.p.${p.code}`)}</strong>
              {p.bulk_min && (
                <span className="muted text-xs">{t("printorder.bulk", { n: p.bulk_min, pct: p.bulk_discount_pct })}</span>
              )}
            </span>
            <span className="num">{formatIDR(p.price)}</span>
          </label>
        ))}
      </fieldset>
      {chosen?.note && <p className="hint">{t(`printorder.note.${chosen.code}`)}</p>}

      <div className="field-row">
        <div className="field">
          <label htmlFor="po-qty">{t("printorder.quantity")}</label>
          <input id="po-qty" type="number" min={1} max={500} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
        </div>
        <div className="field print-total">
          <span className="label">{t("printorder.total")}</span>
          <span className="num print-total-amount">{quote ? formatIDR(quote.amount) : "…"}</span>
          {quote && quote.discount_pct > 0 && (
            <span className="badge forest">−{quote.discount_pct}%</span>
          )}
        </div>
      </div>

      <h4 className="print-ship-title"><Truck size={16} /> {t("printorder.shipping")}</h4>
      <div className="field-row">
        <div className="field">
          <label htmlFor="po-name">{t("printorder.recipient")}</label>
          <input id="po-name" value={form.recipient_name} onChange={set("recipient_name")} required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="po-phone">{t("printorder.phone")}</label>
          <input id="po-phone" type="tel" value={form.phone} onChange={set("phone")} required autoComplete="tel" placeholder="08…" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="po-address">{t("printorder.address")}</label>
        <textarea id="po-address" rows={2} value={form.address} onChange={set("address")} required autoComplete="street-address" />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="po-city">{t("printorder.city")}</label>
          <input id="po-city" value={form.city} onChange={set("city")} required autoComplete="address-level2" />
        </div>
        <div className="field">
          <label htmlFor="po-postal">{t("printorder.postal")}</label>
          <input id="po-postal" value={form.postal_code} onChange={set("postal_code")} autoComplete="postal-code" inputMode="numeric" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="po-notes">{t("printorder.notes")}</label>
        <input id="po-notes" value={form.notes} onChange={set("notes")} maxLength={500} />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button className="primary" type="submit" disabled={busy || !quote}>
          {t("printorder.pay", { amount: quote ? formatIDR(quote.amount) : "" })}
        </button>
      </div>
    </form>
  );
}
