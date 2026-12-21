"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton from "@/components/ui/states/Skeleton";
import { api, ApiError } from "@/lib/api";
import { setToken } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { FIELD_KEY, pendingPath } from "../next";
import PasswordField from "../PasswordField";

type State = { kind: "checking" } | { kind: "valid" } | { kind: "invalid" } | { kind: "failed"; error: unknown };

const isInvalid = (err: unknown) => err instanceof ApiError && (err.status === 400 || err.code === "link_invalid");

/** A new password from a reset link (spec-share §4.4): the link is checked before anyone types, and leaves the address
 *  bar once it has answered, so the token stays out of history and referrers. */
export default function ResetForm({ uid, token }: { uid: string; token: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [state, setState] = useState<State>({ kind: "checking" });
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [errors, setErrors] = useState<{ pw1?: string; pw2?: string }>({});
  const [outcome, setOutcome] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const second = useRef<HTMLInputElement>(null);

  const check = useCallback(async () => {
    setState({ kind: "checking" });
    if (!uid || !token) return setState({ kind: "invalid" });
    try {
      await api.checkPasswordReset(uid, token);
      setState({ kind: "valid" });
    } catch (err) {
      setState(isInvalid(err) ? { kind: "invalid" } : { kind: "failed", error: err });
    } finally {
      window.history.replaceState(null, "", "/login/atur-ulang");
    }
  }, [uid, token]);

  useEffect(() => {
    void check();
  }, [check]);

  const passwordText = (code: string) =>
    FIELD_KEY[code] ? t(FIELD_KEY[code]) : t("error.auth.required", { field: t("auth.newPassword") });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setOutcome(null);
    const next: { pw1?: string; pw2?: string } = {};
    if (!pw1) next.pw1 = passwordText("required");
    if (!pw2) next.pw2 = t("error.auth.required", { field: t("auth.repeatPassword") });
    else if (pw1 && pw1 !== pw2) next.pw2 = t("auth.differ");
    setErrors(next);
    if (next.pw1) return first.current?.focus();
    if (next.pw2) return second.current?.focus();
    setBusy(true);
    try {
      const res = await api.confirmPasswordReset(uid, token, pw1);
      setToken(res.token);
      toast({ message: t("auth.saved"), tone: "success" });
      router.replace(pendingPath() ?? "/trees");
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.code === "link_invalid") return setState({ kind: "invalid" });
      const code = err instanceof ApiError ? err.fields.password?.[0] : undefined;
      if (code) {
        setErrors({ pw1: passwordText(code) });
        return first.current?.focus();
      }
      setOutcome(humanizeError(err, t));
    }
  }

  if (state.kind === "checking") {
    return (
      <main className="flow" aria-busy="true">
        <Skeleton height={34} width="70%" />
        <Skeleton height={76} />
        <Skeleton height={76} />
      </main>
    );
  }
  if (state.kind === "failed") {
    return (
      <main className="flow">
        <ErrorState level="section" error={state.error} onRetry={check} />
      </main>
    );
  }
  if (state.kind === "invalid") {
    return (
      <main className="flow">
        <div className="flow-head">
          <h1 className="h1">{t("auth.deadTitle")}</h1>
          <p>{t("auth.deadText")}</p>
        </div>
        <Button variant="filled" size={56} fullWidth href="/login/lupa">{t("auth.askNew")}</Button>
      </main>
    );
  }
  return (
    <main className="flow">
      <div className="flow-head">
        <h1 className="h1">{t("auth.newTitle")}</h1>
      </div>
      <form className="auth-fields" noValidate onSubmit={submit}>
        <PasswordField
          ref={first}
          id="reset-password"
          label={t("auth.newPassword")}
          value={pw1}
          onChange={setPw1}
          autoComplete="new-password"
          help={t("auth.pwHint")}
          error={errors.pw1}
        />
        <PasswordField
          ref={second}
          id="reset-repeat"
          label={t("auth.repeatPassword")}
          value={pw2}
          onChange={setPw2}
          autoComplete="new-password"
          error={errors.pw2}
        />
        {outcome && (
          <div className="outcome" role="alert">
            <Info size={20} aria-hidden />
            <div><p>{outcome}</p></div>
          </div>
        )}
        <Button variant="filled" size={56} fullWidth type="submit" loading={busy}>
          {busy ? t("auth.busy") : t("auth.saveNew")}
        </Button>
      </form>
    </main>
  );
}
