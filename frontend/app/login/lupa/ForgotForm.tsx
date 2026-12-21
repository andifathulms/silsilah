"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Info } from "lucide-react";
import Button from "@/components/ui/Button";
import Field, { Input } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";

const WAIT_S = 60;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** "Lupa kata sandi?" (spec-share §4.4): one answer whether or not the address has an account; "Kirim ulang" waits
 *  60 seconds and says so (DECISIONS §12.9, §12.12). */
export default function ForgotForm({ email: initial }: { email: string }) {
  const { t } = useI18n();
  const [email, setEmail] = useState(initial);
  const [error, setError] = useState<string | undefined>();
  const [outcome, setOutcome] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null); // the address the link went to
  const [wait, setWait] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const counting = wait > 0;

  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setWait((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [counting]);

  useEffect(() => {
    if (sent) title.current?.focus();
  }, [sent]);

  async function send(address: string): Promise<boolean> {
    setBusy(true);
    setOutcome(null);
    try {
      await api.requestPasswordReset(address);
      setWait(WAIT_S);
      return true;
    } catch (err) {
      setOutcome(humanizeError(err, t));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const address = email.trim();
    const problem = !address
      ? t("error.auth.required", { field: t("auth.email") })
      : EMAIL.test(address) ? undefined : t("error.auth.email_invalid");
    setError(problem);
    if (problem) return input.current?.focus();
    if (await send(address)) setSent(address);
  }

  const failed = outcome && (
    <div className="outcome" role="alert">
      <Info size={20} aria-hidden />
      <div><p>{outcome}</p></div>
    </div>
  );

  if (sent) {
    return (
      <main className="flow">
        <div className="flow-head">
          <span className="state-dot is-success" aria-hidden><Check size={24} /></span>
          <h1 className="h1" ref={title} tabIndex={-1}>{t("auth.sentTitle")}</h1>
          <p>
            {t("auth.sentBefore")} <strong className="address">{sent}</strong> {t("auth.sentAfter")}
          </p>
        </div>
        {failed}
        <Button fullWidth loading={busy} disabled={counting} reason={t("auth.wait", { s: wait })} onClick={() => send(sent)}>
          {t("auth.resend")}
        </Button>
        <Button variant="text" icon={ArrowLeft} href="/login">{t("auth.backToLogin")}</Button>
      </main>
    );
  }

  return (
    <main className="flow">
      <div className="flow-head">
        <h1 className="h1">{t("auth.forgot")}</h1>
        <p>{t("auth.forgotText")}</p>
      </div>
      <form className="auth-fields" noValidate onSubmit={submit}>
        <Field label={t("auth.email")} error={error} id="forgot-email">
          <Input
            ref={input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
        {failed}
        <Button variant="filled" size={56} fullWidth type="submit" loading={busy}>
          {busy ? t("auth.busy") : t("auth.sendLink")}
        </Button>
      </form>
      <Button variant="text" icon={ArrowLeft} href="/login">{t("auth.backToLogin")}</Button>
    </main>
  );
}
