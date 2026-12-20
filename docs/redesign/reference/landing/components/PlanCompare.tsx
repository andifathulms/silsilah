import { Check, ChevronDown } from "lucide-react";
import { startHref } from "@/components/landing/parts";
import { COPY, type LandingLocale } from "@/lib/landing-copy";
import { legalReady, legalRoute } from "@/lib/legal";
import { fill, priceVars, product, type PublicCatalog } from "@/lib/prices";

export interface PlanCompareProps {
  /** lib/catalog-data.ts CATALOG on static pages; the API's catalog in the app. */
  catalog: PublicCatalog;
  locale: LandingLocale;
  /** "landing": four cards with sign-up links. "billing": the comparison table of the billing page (phase 07). */
  context: "landing" | "billing";
  current?: { plan: string; isOwner: boolean };
}

/** The four plans. Every number comes from the catalog. Server-renderable: the year/month switch is two radios and CSS. */
export default function PlanCompare({ catalog, locale }: PlanCompareProps) {
  const t = COPY[locale].pricing;
  const vars = priceVars(catalog, locale);
  const f = (s: string) => fill(s, vars);
  const start = (plan: string) => startHref(locale, plan);
  const list = (items: string[]) => (
    <ul className="ld-feats">
      {items.map((x) => <li key={x} className="tnum"><Check size={16} strokeWidth={1.75} aria-hidden="true" />{f(x)}</li>)}
    </ul>
  );
  /** Phone: the two rarer plans keep their contents closed. */
  const folded = (items: string[], extra?: React.ReactNode) => (
    <details className="ld-more ld-phone">
      <summary>{t.more}<ChevronDown size={20} strokeWidth={1.75} aria-hidden="true" /></summary>
      {extra}
      {list(items)}
    </details>
  );
  const tiers = (
    <dl className="ld-tiers tnum">
      {t.paguyuban.tiers.map((x) => <div key={x.label}><dt>{f(x.label)}</dt><dd>{f(x.price)}</dd></div>)}
    </dl>
  );
  const price = (amount: string, unit: string, sub?: string) => (
    <>
      <p className="ld-price tnum">{amount}</p>
      <p>{unit}</p>
      {sub && <p className="ld-muted tnum">{sub}</p>}
    </>
  );
  const warisan = product(catalog, "warisan");
  const contact = legalReady("contact");
  return (
    <div className="ld-plans">
      <article className="ld-plan">
        <div className="ld-plan-name"><h3 className="ld-h3">{t.gratis.name}</h3></div>
        <p className="ld-plan-tag">{t.gratis.tag}</p>
        <div className="ld-plan-cycle" />
        <div className="ld-plan-price">{price(t.gratis.price, t.gratis.unit)}</div>
        {list(t.gratis.features)}
        <div className="ld-plan-cta"><a href={start("gratis")} className="btn">{t.gratis.cta}</a></div>
      </article>

      <article className="ld-plan is-pick" data-dock-hide="">
        <div className="ld-plan-name"><h3 className="ld-h3">{t.keluarga.name}</h3><span className="tag">{t.keluarga.badge}</span></div>
        <p className="ld-plan-tag">{t.keluarga.tag}</p>
        <div className="ld-plan-cycle">
          <fieldset className="ld-seg">
            <legend className="ld-sr">{t.keluarga.cycle}</legend>
            <label className="tnum"><input type="radio" name="ld-cycle" value="year" defaultChecked />{f(t.keluarga.yearly)}</label>
            <label><input type="radio" name="ld-cycle" value="month" />{t.keluarga.monthly}</label>
          </fieldset>
        </div>
        <div className="ld-plan-price">
          <div className="ld-year">{price(vars.keluargaYear, t.keluarga.unitYear, f(t.keluarga.subYear))}</div>
          <div className="ld-month">{price(vars.keluargaMonth, t.keluarga.unitMonth, t.keluarga.subMonth)}</div>
        </div>
        {list(t.keluarga.features)}
        <div className="ld-plan-cta">
          <a href={start("keluarga_year")} className="btn btn-filled ld-year">{t.keluarga.cta}</a>
          <a href={start("keluarga_month")} className="btn btn-filled ld-month">{t.keluarga.cta}</a>
        </div>
      </article>

      <article className="ld-plan is-folded">
        <div className="ld-plan-name"><h3 className="ld-h3">{t.warisan.name}</h3></div>
        <p className="ld-plan-tag">{t.warisan.tag}</p>
        <div className="ld-plan-cycle" />
        <div className="ld-plan-price">{price(vars.warisan, t.warisan.unit, f(t.warisan.sub))}</div>
        {list(t.warisan.features)}
        <div className="ld-plan-cta">
          {warisan.available ? <a href={start("warisan")} className="btn">{t.warisan.cta}</a> : <p className="ld-strong">{t.warisan.soldOut}</p>}
        </div>
        {folded(t.warisan.features)}
      </article>

      <article className="ld-plan is-folded">
        <div className="ld-plan-name"><h3 className="ld-h3">{t.paguyuban.name}</h3></div>
        <p className="ld-plan-tag">{t.paguyuban.tag}</p>
        <div className="ld-plan-cycle" />
        <div className="ld-plan-price">{price(f(t.paguyuban.price), t.paguyuban.unit)}<div className="ld-from-tablet">{tiers}</div></div>
        {list(t.paguyuban.features)}
        <div className="ld-plan-cta">
          <a href={start("paguyuban_500_year")} className="btn">{t.paguyuban.cta}</a>
          {contact && <a href={legalRoute("contact", locale)} className="btn btn-text">{t.paguyuban.contact}</a>}
        </div>
        {folded(t.paguyuban.features, tiers)}
      </article>
    </div>
  );
}
