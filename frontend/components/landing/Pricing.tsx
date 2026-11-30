"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { api } from "@/lib/api";
import { formatIDR } from "@/lib/money";
import { FALLBACK_PRICES, type PriceCode } from "@/lib/site";
import type { LandingCopy } from "@/lib/landing-copy";
import type { Catalog } from "@/lib/types";
import { StartLink } from "./AuthLinks";

/** Plan cards with the yearly/monthly switch. Prices render from the
 * fallback list on the server and are replaced by the live catalog (the
 * source of truth, backend/billing/plans.py) once it loads. */
export default function Pricing({ c }: { c: LandingCopy["pricing"] }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [cycle, setCycle] = useState<"year" | "month">("year");

  useEffect(() => {
    api.catalog().then(setCatalog).catch(() => {});
  }, []);

  const price = (code: PriceCode) =>
    catalog?.products.find((p) => p.code === code)?.price ?? FALLBACK_PRICES[code];
  const yearly = price("keluarga_year");

  return (
    <>
      <div className="lp-seg" role="radiogroup" aria-label={c.cycleLabel}>
        <button type="button" role="radio" aria-checked={cycle === "year"} onClick={() => setCycle("year")}>
          {c.yearly} <span className="lp-save">{c.save}</span>
        </button>
        <button type="button" role="radio" aria-checked={cycle === "month"} onClick={() => setCycle("month")}>
          {c.monthly}
        </button>
      </div>
      <div className="lp-prices">
        <Plan name={c.gratis.name} tag={c.gratis.tag} amount="Rp 0" sub={c.freeForever} features={c.gratis.f} cta={c.cta} />
        <Plan
          featured={c.popular}
          name={c.keluarga.name}
          tag={c.keluarga.tag}
          amount={formatIDR(cycle === "year" ? yearly : price("keluarga_month"))}
          per={cycle === "year" ? c.perYear : c.perMonth}
          sub={cycle === "year" ? c.perMonthApprox.replace("{x}", formatIDR(yearly / 12)) : c.monthlyNote}
          features={c.keluarga.f}
          cta={c.ctaFeatured}
        />
        <Plan name={c.warisan.name} tag={c.warisan.tag} amount={formatIDR(price("warisan"))} per={c.once} sub={c.warisan.sub} features={c.warisan.f} cta={c.cta} />
        <Plan
          name={c.paguyuban.name}
          tag={c.paguyuban.tag}
          from={c.from}
          amount={formatIDR(price("paguyuban_500_year"))}
          per={c.perYear}
          sub={c.paguyuban.sub}
          features={c.paguyuban.f}
          cta={c.cta}
        />
      </div>
    </>
  );
}

function Plan(p: {
  name: string;
  tag: string;
  amount: string;
  per?: string;
  from?: string;
  sub: string;
  features: string[];
  cta: string;
  featured?: string;
}) {
  return (
    <div className={`lp-plan ${p.featured ? "featured" : ""}`}>
      {p.featured && <span className="lp-plan-pop">{p.featured}</span>}
      <h3>{p.name}</h3>
      <p className="lp-plan-tag">{p.tag}</p>
      <div className="lp-plan-amount num">
        {p.from && <span className="lp-plan-from">{p.from}</span>}
        {p.amount} {p.per && <small>{p.per}</small>}
      </div>
      <span className="lp-plan-sub">{p.sub}</span>
      <ul>
        {p.features.map((f) => <li key={f}><Check size={14} aria-hidden="true" /> {f}</li>)}
      </ul>
      <StartLink className={`btn ${p.featured ? "primary" : ""} full`}>{p.cta}</StartLink>
    </div>
  );
}
