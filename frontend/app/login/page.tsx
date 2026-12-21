"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { setToken } from "@/lib/auth";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { ArrowRight, Eye, EyeOff, GitFork, Lock, Users } from "lucide-react";
import GoogleButton from "@/components/GoogleButton";
import LangToggle from "@/components/LangToggle";
import Logo from "@/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const FEATURES = [
    { icon: <GitFork size={18} />, title: t("login.f1t"), text: t("login.f1x") },
    { icon: <Users size={18} />, title: t("login.f2t"), text: t("login.f2x") },
    { icon: <Lock size={18} />, title: t("login.f3t"), text: t("login.f3x") },
  ];
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // /login?mode=register (from the landing page) opens the sign-up tab.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "register") setMode("register");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res =
        mode === "login"
          ? await api.login({ identifier: username, password })
          : await api.register({ name: username, email, password });
      enter(res.token);
    } catch (err) {
      setError(humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  function enter(token: string) {
    setToken(token);
    const pendingInvite = window.localStorage.getItem("silsilah_pending_invite");
    if (pendingInvite) {
      window.localStorage.removeItem("silsilah_pending_invite");
      router.push(`/join/${pendingInvite}`);
    } else {
      router.push("/trees");
    }
  }

  async function googleSignIn(credential: string) {
    setError(null);
    setBusy(true);
    try {
      const res = await api.googleLogin(credential);
      enter(res.token);
    } catch (err) {
      const taken = err instanceof ApiError && (err.data as { code?: string } | null)?.code === "email_taken";
      setError(taken ? t("login.googleEmailTaken") : t("login.googleFailed"));
      if (taken) setMode("login");
    } finally {
      setBusy(false);
    }
  }

  function useDemo() {
    setMode("login");
    setUsername("demo");
    setPassword("demopass123");
  }

  return (
    <div className="auth-shell">
      {/* Left — emotional hero */}
      <aside className="auth-hero">
        <div className="auth-hero-glow" />
        <div className="auth-hero-inner">
          <div className="brand-lockup">
            <Logo size={28} className="on-dark" />
            <span>Jejak Silsilah</span>
          </div>
          <div className="brand-gloss">{t("login.gloss")}</div>

          <h1 className="hero-title">
            {t("login.heroTitle")}
            <span className="hero-accent"> {t("login.heroAccent")}</span>
          </h1>
          <p className="hero-sub">{t("login.heroSub")}</p>

          <ul className="hero-features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <span className="hero-feature-icon">{f.icon}</span>
                <span>
                  <strong>{f.title}</strong>
                  <span className="muted-light">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="hero-foot">{t("login.heroFoot")}</div>
        </div>
        <TreeArt />
      </aside>

      {/* Right — auth card */}
      <main className="auth-panel">
        <div className="auth-lang">
          <LangToggle />
        </div>
        <div className="auth-card animate-in">
          <div className="brand-lockup mobile-brand">
            <Logo size={26} />
            <span>Jejak Silsilah</span>
          </div>

          <h2 className="auth-heading">
            {mode === "login" ? t("login.welcome") : t("login.createAccount")}
          </h2>
          <p className="muted auth-sub">
            {mode === "login" ? t("login.subLogin") : t("login.subRegister")}
          </p>

          <div className="segmented">
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
            >
              {t("login.tabLogin")}
            </button>
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
            >
              {t("login.tabSignup")}
            </button>
          </div>

          <GoogleButton
            onCredential={googleSignIn}
            text={mode === "login" ? "signin_with" : "signup_with"}
            locale={locale}
            orLabel={t("login.or")}
          />

          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="login-username">{t("login.username")}</label>
              <input
                id="login-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                autoFocus
              />
            </div>
            {mode === "register" && (
              <div className="field">
                <label htmlFor="login-email">{t("login.email")}</label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="login-password">{t("login.password")}</label>
              <div className="input-affix">
                <input
                  id="login-password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="icon-btn sm ghost"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? t("login.hidePassword") : t("login.showPassword")}
                  aria-pressed={showPw}
                  title={showPw ? t("login.hidePassword") : t("login.showPassword")}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {mode === "register" && <p className="hint">{t("login.pwHint")}</p>}
            </div>
            {error && <div className="error">{error}</div>}
            <button className="primary full auth-submit" type="submit" disabled={busy}>
              {busy ? t("login.busy") : mode === "login" ? t("login.btnLogin") : t("login.btnRegister")}
            </button>
          </form>

          <div className="demo-hint">
            <span className="muted">{t("joincode.loginHint")}</span>
            <a href="/join" className="btn ghost sm">
              {t("joincode.title")} <ArrowRight size={14} />
            </a>
          </div>
          <div className="demo-hint">
            <span className="muted">{t("login.demoHint")}</span>
            <button type="button" className="ghost sm" onClick={useDemo}>
              {t("login.demoBtn")} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

function TreeArt() {
  return (
    <svg className="tree-art" viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <g stroke="rgba(224,184,76,0.5)" strokeWidth="1.4" strokeLinecap="round">
        <path d="M100 190 V120" />
        <path d="M100 130 C100 110 60 110 60 88" />
        <path d="M100 130 C100 110 140 110 140 88" />
        <path d="M60 96 C60 80 40 80 40 62" />
        <path d="M60 96 C60 80 80 80 80 62" />
        <path d="M140 96 C140 80 120 80 120 62" />
        <path d="M140 96 C140 80 160 80 160 62" />
      </g>
      <g fill="rgba(224,184,76,0.9)">
        <circle cx="100" cy="120" r="6" />
        <circle cx="60" cy="88" r="5" />
        <circle cx="140" cy="88" r="5" />
        <circle cx="40" cy="60" r="4" />
        <circle cx="80" cy="60" r="4" />
        <circle cx="120" cy="60" r="4" />
        <circle cx="160" cy="60" r="4" />
      </g>
    </svg>
  );
}
