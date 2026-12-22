import { CreditCard, HandCoins, Lock } from "lucide-react";
import PlanCompare from "@/components/billing/PlanCompare";
import { CATALOG } from "@/lib/catalog-data";
import { PAYMENT_NOTE } from "@/lib/legal-copy";
import { Point, SectionHead, type SectionProps } from "./parts";

const ICON = { size: 24, strokeWidth: 1.75, "aria-hidden": true } as const;

export default function PricingSection({ c, f, locale }: SectionProps) {
  const s = c.pricing;
  return (
    <section className="ld-section" id="pricing">
      <div className="ld-wrap ld-stack">
        <SectionHead eyebrow={s.eyebrow} title={s.title} lede={f(s.lede)} />
        <div className="ld-pricing">
          <PlanCompare catalog={CATALOG} locale={locale} context="landing" />
          <div className="ld-notes">
            <Point icon={<Lock {...ICON} />} b={s.always.b} t={s.always.t} />
            <Point icon={<HandCoins {...ICON} />} b={s.patungan.b} t={f(s.patungan.t)} />
            <Point icon={<CreditCard {...ICON} />} b={PAYMENT_NOTE[locale].b} t={PAYMENT_NOTE[locale].t} />
          </div>
        </div>
      </div>
    </section>
  );
}
