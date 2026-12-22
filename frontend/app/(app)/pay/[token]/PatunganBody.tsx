"use client";

import { useEffect, useState } from "react";
import { Check, HandHeart, Info, Link2Off } from "lucide-react";
import PayForm from "@/components/billing/PayForm";
import Button from "@/components/ui/Button";
import StateScreen from "@/components/ui/states/StateScreen";
import { CATALOG } from "@/lib/catalog-data";
import { num, relative } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { formatIDR } from "@/lib/money";
import { productLabel } from "@/lib/products";
import type { Patungan } from "@/lib/types";

/** The patungan page's body (07 Task 19, Paket frame 6). The server fetched the patungan, so all of it is in the first
 *  HTML; it is a client component only so that the language button keeps working. Relative times wait for the mount. */
export default function PatunganBody({ token, p }: { token: string; p: Patungan | null }) {
  const { t, locale } = useI18n();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  if (!p) {
    return (
      <main className="page-narrow pay-page">
        <StateScreen
          icon={Link2Off}
          title={t("pay.notFoundTitle")}
          body={t("pay.notFoundBody")}
          actions={<Button variant="filled" href="/">{t("pay.home")}</Button>}
        />
      </main>
    );
  }

  const product = CATALOG.products.find((x) => x.code === p.product);
  const plan = CATALOG.plans.find((x) => x.code === product?.plan);
  const remaining = Math.max(0, p.target_amount - p.raised);
  const ratio = p.target_amount > 0 ? Math.min(1, p.raised / p.target_amount) : 0;
  const n = p.contributors.length;
  const raised = formatIDR(p.raised);
  const [before, after] = t("pay.raisedOf", { raised: "\u0000", target: formatIDR(p.target_amount) }).split("\u0000");

  return (
    <main className="page-narrow pay-page">
      <header className="pay-head">
        <span className="pay-square">
          <HandHeart className="icon icon-24" aria-hidden />
        </span>
        <p className="pay-kicker">{t("pay.kicker")}</p>
        <h1>{p.tree_name}</h1>
        <p className="pay-for">{t("pay.forFamily", { product: productLabel(p.product, locale, p.product_name) })}</p>
      </header>
      {p.message && (
        <figure className="pay-quote">
          <blockquote>“{p.message}”</blockquote>
          {p.created_by_name && <figcaption>{p.created_by_name}</figcaption>}
        </figure>
      )}
      <div className="pay-progress">
        <p className="pay-raised num">
          {before}
          <b>{raised}</b>
          {after}
        </p>
        <span className="pay-track" role="meter" aria-label={t("pay.meter")} aria-valuemin={0} aria-valuemax={p.target_amount} aria-valuenow={p.raised}>
          <span className="pay-fill" style={{ transform: `scaleX(${ratio})` }} />
        </span>
        <p className="pay-count">{n ? t("pay.joined", { n }) : t("pay.noneYet")}</p>
      </div>
      {plan && (
        <section className="card pay-gets" aria-labelledby="pay-gets">
          <h2 id="pay-gets" className="pay-gets-title">{t("pay.gets")}</h2>
          <ul>
            <li>
              <Check className="icon" aria-hidden />
              {plan.max_people == null ? t("pay.getsUnlimited") : t("pay.getsUpTo", { n: num(plan.max_people, locale) })}
            </li>
            <li>
              <Check className="icon" aria-hidden />
              {t("pay.getsEditors")}
            </li>
            <li>
              <Check className="icon" aria-hidden />
              {t("pay.getsGallery", { n: num(plan.storage_mb / 1024, locale, 1) })}
            </li>
          </ul>
        </section>
      )}
      {p.status === "open" ? (
        <PayForm token={token} remaining={remaining} min={CATALOG.min_contribution} />
      ) : (
        <div className="pay-ended" role="status">
          <span className={`state-square is-${p.status === "funded" ? "success" : "info"}`}>
            {p.status === "funded" ? <Check className="icon icon-24" aria-hidden /> : <Info className="icon icon-24" aria-hidden />}
          </span>
          <h2 className="h3">{t(p.status === "funded" ? "pay.funded" : "pay.closed")}</h2>
          <p>
            {p.status === "funded"
              ? t("pay.fundedSub")
              : p.created_by_name
                ? t("pay.closedAsk", { name: p.created_by_name })
                : t("pay.closedAskFamily")}
          </p>
        </div>
      )}
      {n > 0 && (
        <section className="pay-who" aria-labelledby="pay-who">
          <h2 id="pay-who" className="pay-kicker">{t("pay.contributors")}</h2>
          <ul>
            {p.contributors.map((c, i) => (
              <li key={i}>
                <b>{c.name}</b>
                <span className="num">
                  {formatIDR(c.amount)}
                  {now && c.paid_at ? ` · ${relative(c.paid_at, now, locale)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
