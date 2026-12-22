import { Check, ChevronDown, Minus } from "lucide-react";
import { startHref } from "@/components/landing/parts";
import StatusPill from "@/components/ui/StatusPill";
import { COPY, type LandingLocale } from "@/lib/landing-copy";
import { legalReady, legalRoute } from "@/lib/legal";
import { num } from "@/lib/format";
import { planRows } from "@/lib/plan-rows";
import { fill, formatRupiah, plan as planOf, priceVars, product, type PublicCatalog } from "@/lib/prices";

export type PlanFamily = "gratis" | "keluarga" | "warisan" | "paguyuban";

export interface PlanCompareProps {
  /** lib/catalog-data.ts CATALOG on static pages; the API's catalog in the app. */
  catalog: PublicCatalog;
  locale: LandingLocale;
  /** "landing": four cards with sign-up links. "billing": the comparison table of the billing page (phase 07). */
  context: "landing" | "billing";
  current?: { plan: string; isOwner: boolean };
  /** Billing: the Keluarga price shown. */
  cycle?: "year" | "month";
  /** Billing: the Paguyuban product code chosen in its size select. */
  size?: string;
  onSize?: (code: string) => void;
  /** Billing: Warisan places left (live, from the API). */
  warisanLeft?: number;
  /** Billing: the buttons under a column (the owner's; nothing for everyone else). */
  actions?: (family: PlanFamily) => React.ReactNode;
}

/** The column a plan code belongs to: Warisan is its own column although its plan family is "keluarga". */
export function familyOf(plan: string): PlanFamily {
  return plan === "warisan" ? "warisan" : plan.startsWith("paguyuban") ? "paguyuban" : plan === "keluarga" ? "keluarga" : "gratis";
}

const PAGUYUBAN_SIZES = ["paguyuban_500_year", "paguyuban_2000_year", "paguyuban_plus_year"];

const WORDS = {
  id: {
    yourPlan: "Paket Anda",
    names: { gratis: "Gratis", keluarga: "Keluarga", warisan: "Warisan", paguyuban: "Paguyuban" },
    forever: "selamanya",
    perYear: "{price} / tahun",
    perMonth: "{price} / bulan",
    equal: "setara {price} per bulan",
    once: "sekali bayar",
    left: "Tersisa {n} dari {cap} keluarga",
    from: "mulai {price}",
    yearly: "per tahun",
    size: "Ukuran keluarga",
    upTo: "Hingga {n} orang",
    unlimited: "Tanpa batas orang",
  },
  en: {
    yourPlan: "Your plan",
    names: { gratis: "Gratis", keluarga: "Keluarga", warisan: "Warisan", paguyuban: "Paguyuban" },
    forever: "forever",
    perYear: "{price} / year",
    perMonth: "{price} / month",
    equal: "about {price} a month",
    once: "one payment",
    left: "{n} of {cap} families left",
    from: "from {price}",
    yearly: "per year",
    size: "Family size",
    upTo: "Up to {n} people",
    unlimited: "Unlimited people",
  },
} as const;

const put = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

/** The billing page's comparison (07 Task 17, Paket frame 1): four cards whose rows line up through a subgrid, every
 *  number from the catalog. Server-renderable like the landing's cards; the size select needs `onSize`. */
function BillingPlans({ catalog, locale, current, cycle = "year", size = PAGUYUBAN_SIZES[0], onSize, warisanLeft, actions }: PlanCompareProps) {
  const w = WORDS[locale];
  const mine = current ? familyOf(current.plan) : null;
  const keluarga = product(catalog, cycle === "year" ? "keluarga_year" : "keluarga_month");
  const year = product(catalog, "keluarga_year").price;
  const warisan = product(catalog, "warisan");
  const pag = product(catalog, size);
  const sizes = PAGUYUBAN_SIZES.map((code) => {
    const max = planOf(catalog, product(catalog, code).plan ?? "").max_people;
    return { code, label: max == null ? w.unlimited : put(w.upTo, { n: num(max, locale) }) };
  });
  const cards: { family: PlanFamily; price: string; sub: React.ReactNode; rows: ReturnType<typeof planRows> }[] = [
    { family: "gratis", price: formatRupiah(0), sub: <p>{w.forever}</p>, rows: planRows(planOf(catalog, "gratis"), null, locale) },
    {
      family: "keluarga",
      price: put(cycle === "year" ? w.perYear : w.perMonth, { price: formatRupiah(keluarga.price) }),
      sub: cycle === "year" ? <p>{put(w.equal, { price: formatRupiah(Math.round(year / 12)) })}</p> : null,
      rows: planRows(planOf(catalog, "keluarga"), keluarga.days, locale),
    },
    {
      family: "warisan",
      price: formatRupiah(warisan.price),
      sub: (
        <>
          <p>{w.once}</p>
          {warisanLeft != null && <p>{put(w.left, { n: num(warisanLeft, locale), cap: num(catalog.warisan_cap, locale) })}</p>}
        </>
      ),
      rows: planRows(planOf(catalog, "warisan"), warisan.days, locale),
    },
    {
      family: "paguyuban",
      price: size === PAGUYUBAN_SIZES[0] ? put(w.from, { price: formatRupiah(pag.price) }) : formatRupiah(pag.price),
      sub: (
        <>
          <p>{w.yearly}</p>
          <span className="select plans-size">
            <select className="input" aria-label={w.size} value={size} onChange={(e) => onSize?.(e.target.value)}>
              {sizes.map((o) => (
                <option key={o.code} value={o.code}>{o.label}</option>
              ))}
            </select>
            <ChevronDown className="icon" aria-hidden="true" />
          </span>
        </>
      ),
      rows: planRows(planOf(catalog, pag.plan ?? ""), pag.days, locale),
    },
  ];
  return (
    <div className="plans">
      {cards.map((c) => (
        <article key={c.family} className={`plans-card${c.family === mine ? " is-current" : ""}`}>
          <div className="plans-slot">{c.family === mine && <StatusPill status="success">{w.yourPlan}</StatusPill>}</div>
          <h3 className="plans-name">{w.names[c.family]}</h3>
          <p className="plans-price tnum">{c.price}</p>
          <div className="plans-sub tnum">{c.sub}</div>
          <dl className="plans-rows">
            {c.rows.map((r) => (
              <div key={r.key} className={r.on ? "" : "is-off"}>
                <dt>{r.label}</dt>
                <dd>
                  {r.on ? <Check className="icon icon-16" aria-hidden="true" /> : <Minus className="icon icon-16" aria-hidden="true" />}
                  <span className="tnum">{r.value}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="plans-actions">{actions?.(c.family)}</div>
        </article>
      ))}
    </div>
  );
}

/** The four plans. Every number comes from the catalog. Server-renderable: the year/month switch is two radios and CSS. */
export default function PlanCompare(props: PlanCompareProps) {
  if (props.context === "billing") return <BillingPlans {...props} />;
  const { catalog, locale } = props;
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
