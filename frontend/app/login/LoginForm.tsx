"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GitFork, Info, Lock, Mail, Users } from "lucide-react";
import Wordmark from "@/components/brand/Wordmark";
import GoogleButton from "@/components/GoogleButton";
import Button from "@/components/ui/Button";
import Field, { Input } from "@/components/ui/Field";
import Tabs from "@/components/ui/Tabs";
import { api, ApiError } from "@/lib/api";
import { setToken } from "@/lib/auth";
import { MQ } from "@/lib/breakpoints";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { pendingPath, pendingTreeName } from "./next";
import PasswordField from "./PasswordField";

type Mode = "login" | "register";
type FieldName = "identifier" | "name" | "email" | "password";
/** A result that is not a field mistake (BOARDS §12 G19): shown in `.outcome` above the button. */
type Outcome = { text: string; reset?: boolean };

const SAMPLE_URL = process.env.NEXT_PUBLIC_DEMO_SHARE_URL || "";
const FIELD_KEY: Record<string, string> = {
  email_taken: "error.email_taken",
  invalid: "error.auth.email_invalid",
  password_too_short: "error.password_too_short",
  password_too_common: "error.password_too_common",
  password_entirely_numeric: "error.password_entirely_numeric",
};
const ORDER: Record<Mode, FieldName[]> = { login: ["identifier", "password"], register: ["name", "email", "password"] };

/** The left half from 1024 px: why the app exists, in the reader's language (board Masuk, frame 1). */
export function LoginStory() {
  const { t } = useI18n();
  const items = [
    { Icon: GitFork, title: t("auth.f1t"), text: t("auth.f1x") },
    { Icon: Users, title: t("auth.f2t"), text: t("auth.f2x") },
    { Icon: Lock, title: t("auth.f3t"), text: t("auth.f3x") },
  ];
  return (
    <>
      <Wordmark href="/" />
      <div className="story-body">
        <div>
          <h2>{t("auth.storyTitle")}</h2>
          <p className="story-line">{t("auth.storyLine")}</p>
          <p>{t("auth.storyText")}</p>
        </div>
        <ul>
          {items.map(({ Icon, title, text }) => (
            <li key={title}>
              <Icon size={24} aria-hidden />
              <span>
                <strong>{title}</strong>
                {text}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="small muted">{t("auth.storyFoot")}</p>
    </>
  );
}

/** Masuk and Daftar (spec-share §4.2-§4.5): tabs, Google, the email form, calm errors, the way back to an invitation. */
export default function LoginForm({ initialMode, next, ended, demo }: {
  initialMode: Mode;
  next: string | null;
  ended: boolean;
  /** Dev only (NEXT_PUBLIC_DEMO_LOGIN=1): the account "Pakai akun demo" fills in. Sent by the server, so no client
   *  bundle holds it. */
  demo: { identifier: string; password: string } | null;
}) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [switched, setSwitched] = useState(0);
  const [ident, setIdent] = useState(""); // the identifier on Masuk, the email on Daftar
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [emailTaken, setEmailTaken] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<string | null>(null); // tree name, "" for a bare code, null for none
  const inputs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({});
  const focusFirst = useRef(false);

  const label: Record<FieldName, string> = {
    identifier: t("auth.identifier"),
    name: t("auth.name"),
    email: t("auth.email"),
    password: t("auth.password"),
  };

  useEffect(() => {
    setInvite(pendingTreeName());
    if (window.matchMedia(MQ.fine).matches && window.innerWidth >= 1024) inputs.current[ORDER[initialMode][0]]?.focus();
    // Once, on arrival: later tab changes keep focus on the tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!focusFirst.current) return;
    focusFirst.current = false;
    const first = ORDER[mode].find((f) => errors[f]);
    if (first) inputs.current[first]?.focus();
  }, [errors, mode]);

  function showErrors(next: Partial<Record<FieldName, string>>, taken = false) {
    focusFirst.current = true;
    setErrors(next);
    setEmailTaken(taken);
  }

  function changeMode(m: Mode) {
    if (m === mode) return;
    setMode(m);
    setSwitched((n) => n + 1);
    setErrors({});
    setEmailTaken(false);
    setOutcome(null);
    const url = new URL(window.location.href);
    if (m === "register") url.searchParams.set("mode", "register");
    else url.searchParams.delete("mode");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }

  const fieldText = (code: string, field: FieldName) =>
    FIELD_KEY[code] ? t(FIELD_KEY[code]) : t("error.auth.required", { field: label[field] });

  function enter(token: string) {
    setToken(token);
    const pending = next ? null : pendingPath();
    // Until phase 05 Part E, /join/[token] does not clear the stored invitation itself.
    if (pending?.startsWith("/join/")) window.localStorage.removeItem("silsilah_pending_invite");
    router.replace(next ?? pending ?? "/trees");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setOutcome(null);
    const values: Record<FieldName, string> = { identifier: ident, email: ident, name, password };
    const missing: Partial<Record<FieldName, string>> = {};
    for (const f of ORDER[mode]) if (!values[f].trim()) missing[f] = fieldText("required", f);
    if (Object.keys(missing).length) return showErrors(missing);
    setErrors({});
    setEmailTaken(false);
    setBusy(true);
    try {
      const res =
        mode === "login"
          ? await api.login({ identifier: ident.trim(), password })
          : await api.register({ name: name.trim(), email: ident.trim(), password });
      enter(res.token);
    } catch (err) {
      setBusy(false);
      const code = err instanceof ApiError ? err.code : null;
      const fields = err instanceof ApiError ? err.fields : {};
      const found: Partial<Record<FieldName, string>> = {};
      for (const f of ORDER[mode]) {
        const first = fields[f]?.[0];
        if (first) found[f] = fieldText(first, f);
      }
      if (Object.keys(found).length) return showErrors(found, fields.email?.[0] === "email_taken");
      if (code === "invalid_credentials") return setOutcome({ text: t("error.invalid_credentials"), reset: true });
      setOutcome({ text: humanizeError(err, t) });
    }
  }

  async function googleSignIn(credential: string) {
    setOutcome(null);
    setErrors({});
    setBusy(true);
    try {
      const res = await api.googleLogin(credential);
      enter(res.token);
    } catch (err) {
      setBusy(false);
      const taken = err instanceof ApiError && err.status === 409 && err.code === "email_taken";
      setOutcome({ text: taken ? t("error.email_taken.google") : t("auth.googleFailed") });
      if (taken) changeMode("login");
    }
  }

  function fillDemo() {
    changeMode("login");
    if (!demo) return;
    setIdent(demo.identifier);
    setPassword(demo.password);
  }

  const resetHref = `/login/lupa${ident.includes("@") ? `?${new URLSearchParams({ email: ident.trim() })}` : ""}`;
  const register = mode === "register";

  return (
    <main className="flow">
      {ended ? (
        <div className="outcome" role="status">
          <Info size={20} aria-hidden />
          <div><p>{t("session.ended")}</p></div>
        </div>
      ) : invite !== null ? (
        <div className="outcome" role="status">
          <Mail size={20} aria-hidden />
          <div><p>{invite ? t("auth.invited", { tree: invite }) : t("auth.invitedNoName")}</p></div>
        </div>
      ) : null}

      <div className="flow-head">
        <h1 className="h1">{t(register ? "auth.titleRegister" : "auth.titleLogin")}</h1>
        <p>{t(register ? "auth.subRegister" : "auth.subLogin")}</p>
      </div>

      <Tabs
        label={t("auth.tabs")}
        idPrefix="auth"
        active={mode}
        onChange={(id) => changeMode(id as Mode)}
        tabs={[
          { id: "login", label: t("auth.tabLogin") },
          { id: "register", label: t("auth.tabRegister") },
        ]}
      />

      <div role="tabpanel" id={`auth-panel-${mode}`} aria-labelledby={`auth-tab-${mode}`} className="auth-fields">
        <GoogleButton onCredential={googleSignIn} text={register ? "signup_with" : "continue_with"} locale={locale} />

        <form key={`${mode}-${switched}`} className={`auth-fields${switched ? " is-switch" : ""}`} noValidate onSubmit={submit}>
          {register ? (
            <>
              <Field label={label.name} error={errors.name} id="auth-name">
                <Input
                  ref={(el) => { inputs.current.name = el; }}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </Field>
              <div className="field is-flush">
                <Field label={label.email} error={errors.email} id="auth-email">
                  <Input
                    ref={(el) => { inputs.current.email = el; }}
                    type="email"
                    value={ident}
                    onChange={(e) => setIdent(e.target.value)}
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </Field>
                {emailTaken && errors.email && (
                  <div className="field-links">
                    <Button variant="text" onClick={() => changeMode("login")}>{t("auth.tabLogin")}</Button>
                    <Button variant="text" href={resetHref}>{t("auth.resetLink")}</Button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Field label={label.identifier} error={errors.identifier} id="auth-identifier">
              <Input
                ref={(el) => { inputs.current.identifier = el; }}
                value={ident}
                onChange={(e) => setIdent(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
              />
            </Field>
          )}

          <PasswordField
            ref={(el) => { inputs.current.password = el; }}
            id="auth-password"
            label={label.password}
            value={password}
            onChange={setPassword}
            autoComplete={register ? "new-password" : "current-password"}
            help={register ? t("auth.pwHint") : undefined}
            error={errors.password}
            labelAction={register ? undefined : <Button variant="text" href={resetHref}>{t("auth.forgot")}</Button>}
          />

          {outcome && (
            <div className="outcome" role="alert">
              <Info size={20} aria-hidden />
              <div>
                <p>{outcome.text}</p>
                {outcome.reset && <Button variant="text" href={resetHref}>{t("auth.resetLink")}</Button>}
              </div>
            </div>
          )}

          <Button variant="filled" size={56} fullWidth type="submit" loading={busy}>
            {busy ? t("auth.busy") : t(register ? "auth.submitRegister" : "auth.submitLogin")}
          </Button>
        </form>
      </div>

      <div className="auth-foot">
        <span>{t("auth.haveCode")}</span>
        <Button variant="text" href="/join" iconEnd={ArrowRight}>{t("auth.enterCode")}</Button>
      </div>
      {SAMPLE_URL && (
        <div className="auth-foot">
          <span>{t("auth.sample")}</span>
          <Button variant="text" href={SAMPLE_URL} iconEnd={ArrowRight}>{t("auth.sampleLink")}</Button>
        </div>
      )}
      {demo && (
        <div className="auth-foot">
          <Button onClick={fillDemo}>{t("auth.demo")}</Button>
        </div>
      )}
    </main>
  );
}
