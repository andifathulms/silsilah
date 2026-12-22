"use client";

import { useId, useRef, useState } from "react";
import { CircleAlert, Lock } from "lucide-react";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import { ChipGroup } from "@/components/ui/Chip";
import Field, { Input } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { groupDigits } from "@/lib/prices";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";

const QUICK = [25_000, 50_000, 100_000];

/** Digits typed so far, as a number (0 when none). */
const digitsOf = (s: string) => Number(s.replace(/\D/g, "").slice(0, 12) || "0");

/** The patungan form (07 Task 19, Paket frame 6): name or "Tanpa nama", an optional e-mail, and an amount that a
 *  grandmother can type: chips, thousands dots while typing, and the remainder as the only choice when it is below the
 *  minimum. Submitting goes to the payment page. */
export default function PayForm({ token, remaining, min }: { token: string; remaining: number; min: number }) {
  const { t } = useI18n();
  const onlyRest = remaining < min;
  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState(onlyRest || remaining < 50_000 ? remaining : 50_000);
  const [text, setText] = useState(groupDigits(onlyRest || remaining < 50_000 ? remaining : 50_000));
  const [nameError, setNameError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [adjusted, setAdjusted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const amountId = useId();

  const chips = [
    ...(onlyRest ? [] : QUICK.filter((q) => q < remaining && q >= min).map((q) => ({ value: String(q), label: formatIDR(q) }))),
    { value: "rest", label: t("pay.rest", { amount: formatIDR(remaining) }) },
  ];
  const chosen = amount === remaining ? "rest" : String(amount);

  function set(n: number) {
    setAmount(n);
    setText(n ? groupDigits(n) : "");
    setAmountError(null);
    setAdjusted(false);
  }

  /** Thousands dots while typing; the caret keeps the same number of digits to its right. */
  function onType(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    const right = el.value.slice(el.selectionStart ?? el.value.length).replace(/\D/g, "").length;
    const n = digitsOf(el.value);
    const next = n ? groupDigits(n) : "";
    setAmount(n);
    setText(next);
    setAmountError(null);
    setAdjusted(false);
    requestAnimationFrame(() => {
      if (!input.current) return;
      let pos = next.length;
      for (let seen = 0; pos > 0 && seen < right; pos--) if (/\d/.test(next[pos - 1])) seen++;
      input.current.setSelectionRange(pos, pos);
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFailed(null);
    let ok = true;
    if (!anonymous && !name.trim()) {
      setNameError(t("error.field.required"));
      ok = false;
    }
    if (amount > remaining) {
      set(remaining);
      setAdjusted(true);
      return;
    }
    if (amount < min && amount !== remaining) {
      setAmountError(t("pay.minOrRest", { min: formatIDR(min), rest: formatIDR(remaining) }));
      ok = false;
    }
    if (!ok) return;
    setBusy(true);
    try {
      const { redirect_url } = await api.contribute(token, { name: name.trim(), email: email.trim() || undefined, amount, anonymous });
      window.location.href = redirect_url;
    } catch (err) {
      setFailed(humanizeError(err, t));
      setBusy(false);
    }
  }

  return (
    <form className="pay-form" onSubmit={submit} noValidate>
      <Field label={t("pay.yourName")} error={nameError ?? undefined}>
        <Input
          value={name}
          maxLength={120}
          autoComplete="name"
          required={!anonymous}
          onChange={(e) => {
            setName(e.target.value);
            setNameError(null);
          }}
        />
      </Field>
      <Checkbox
        checked={anonymous}
        onChange={(v) => {
          setAnonymous(v);
          if (v) setNameError(null);
        }}
        label={t("pay.anonymous")}
      />
      <Field label={t("pay.email")}>
        <Input type="email" value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <fieldset className="pay-amount">
        <legend>{t("pay.amount")}</legend>
        <ChipGroup label={t("pay.amount")} options={chips} value={[chosen]} onChange={([v]) => set(v === "rest" ? remaining : Number(v))} />
        <div className="field is-flush">
          <span className="pay-rp">
            <span aria-hidden="true">Rp</span>
            <Input
              ref={input}
              type="text"
              inputMode="numeric"
              value={text}
              readOnly={onlyRest}
              onChange={onType}
              aria-label={t("pay.amount")}
              aria-describedby={`${amountId}-note`}
              invalid={!!amountError}
            />
          </span>
          {amountError ? (
            <p className="error" id={`${amountId}-note`}><CircleAlert className="icon" aria-hidden />{amountError}</p>
          ) : (
            <p className="help" id={`${amountId}-note`}>{adjusted ? t("pay.adjusted") : t("pay.minHelp", { min: formatIDR(min) })}</p>
          )}
        </div>
      </fieldset>
      <Button type="submit" variant="filled" size={56} fullWidth loading={busy}>
        {t("pay.contribute", { amount: formatIDR(Math.min(amount, remaining)) })}
      </Button>
      {failed && (
        <p className="pay-failed" role="alert">
          <CircleAlert className="icon" aria-hidden />
          {failed}
        </p>
      )}
      <p className="pay-privacy">
        <Lock className="icon icon-16" aria-hidden />
        {t("pay.privacy")}
      </p>
    </form>
  );
}
