"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { HeartHandshake, Lock, PartyPopper } from "lucide-react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import type { Patungan } from "@/lib/types";
import Logo from "@/components/Logo";
import LangToggle from "@/components/LangToggle";

const MIN = 10_000;
const QUICK = [25_000, 50_000, 100_000];

/** Public patungan page: relatives chip in without needing an account. */
export default function PatunganPage() {
  const params = useParams();
  const token = String(params.token);
  const { t } = useI18n();
  const [p, setP] = useState<Patungan | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState(50_000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getPatungan(token)
      .then((d) => {
        setP(d);
        const remaining = d.target_amount - d.raised;
        if (remaining > 0 && remaining < 50_000) setAmount(Math.max(MIN, remaining));
      })
      .catch(() => setNotFound(true));
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { redirect_url } = await api.contribute(token, { name: name.trim(), email: email.trim() || undefined, amount });
      window.location.href = redirect_url;
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  const remaining = p ? Math.max(0, p.target_amount - p.raised) : 0;
  const pct = p ? Math.min(100, (p.raised / p.target_amount) * 100) : 0;
  const quick = [...QUICK.filter((q) => q < remaining), remaining].filter((v, i, a) => v >= MIN && a.indexOf(v) === i);

  return (
    <div className="center-page">
      <header className="center-head">
        <Link href="/" className="brand brand-compact" aria-label="Jejak Silsilah"><Logo size={22} /> Jejak Silsilah</Link>
        <LangToggle />
      </header>
      <main className="card pay-card">
        {notFound ? (
          <p className="mb-0">{t("pay.notFound")}</p>
        ) : !p ? (
          <p className="muted mb-0">{t("common.loading")}</p>
        ) : (
          <>
            <div className="pay-head">
              <span className="empty-icon"><HeartHandshake size={26} /></span>
              <span className="eyebrow">{t("pay.title")} · {p.product_name}</span>
              <h1 className="pay-title">
                <span className="muted pay-for">{t("pay.for")}</span> {p.tree_name}
              </h1>
              {p.message && <p className="pay-message">“{p.message}”</p>}
            </div>

            <div className="pay-progress">
              <div className="meter-bar lg" role="progressbar" aria-valuemin={0} aria-valuemax={p.target_amount} aria-valuenow={p.raised}>
                <i style={{ width: `${pct}%` }} />
              </div>
              <p className="num mb-0">
                {t("pay.raised", { raised: formatIDR(p.raised), target: formatIDR(p.target_amount) })}
              </p>
            </div>

            {p.status === "funded" ? (
              <div className="checkout-state paid">
                <PartyPopper size={26} />
                <div>
                  <h2 className="checkout-title">{t("pay.funded")}</h2>
                  <p className="muted mb-0">{t("pay.fundedSub")}</p>
                </div>
              </div>
            ) : p.status === "cancelled" ? (
              <p className="legacy-note mb-0">{t("pay.closed")}</p>
            ) : (
              <form onSubmit={submit} className="pay-form">
                <div className="field">
                  <label htmlFor="pay-name">{t("pay.yourName")}</label>
                  <input id="pay-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="name" />
                </div>
                <div className="field">
                  <label htmlFor="pay-email">{t("pay.email")}</label>
                  <input id="pay-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </div>
                <div className="field">
                  <label htmlFor="pay-amount">{t("pay.amount")}</label>
                  <div className="quick-amounts" role="group" aria-label={t("pay.amount")}>
                    {quick.map((q) => (
                      <button
                        type="button"
                        key={q}
                        className={`sm ${amount === q ? "primary" : ""}`}
                        onClick={() => setAmount(q)}
                        aria-pressed={amount === q}
                      >
                        {q === remaining ? `${t("pay.remaining")} · ${formatIDR(q)}` : formatIDR(q)}
                      </button>
                    ))}
                  </div>
                  <input
                    id="pay-amount"
                    type="number"
                    inputMode="numeric"
                    min={MIN}
                    max={remaining}
                    step={1000}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                  />
                  <p className="hint">{t("pay.min", { amount: formatIDR(MIN) })}</p>
                </div>
                {error && <div className="error">{error}</div>}
                <button className="primary full pay-submit" type="submit" disabled={busy || !name.trim() || amount < MIN}>
                  {t("pay.contribute", { amount: formatIDR(Math.min(amount, remaining)) })}
                </button>
                <p className="hint row gap-xs"><Lock size={12} /> {t("pay.privacy")}</p>
              </form>
            )}

            <div className="pay-contributors">
              <span className="label">{t("pay.contributors")}</span>
              {p.contributors.length === 0 ? (
                <p className="muted text-sm mb-0">{t("pay.noneYet")}</p>
              ) : (
                <ul>
                  {p.contributors.map((c, i) => (
                    <li key={i}>
                      <span className="truncate">{c.name}</span>
                      <span className="num muted">{formatIDR(c.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
