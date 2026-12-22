import { ArrowDown, ArrowRight, Check } from "lucide-react";
import PublicHeader from "@/components/chrome/PublicHeader";
import { SHOWCASE_SHARE_PATH } from "@/lib/site";
import type { LandingLocale } from "@/lib/landing-copy";
import Dock from "./Dock";
import FamilySection from "./FamilySection";
import FaqSection from "./FaqSection";
import FinalBand from "./FinalBand";
import Footer from "./Footer";
import HeritageSection from "./HeritageSection";
import HeroTree from "./HeroTree";
import HowSteps from "./HowSteps";
import JsonLd from "./JsonLd";
import KinshipSection from "./KinshipSection";
import { joinHref, sectionProps, startHref, StartLink } from "./parts";
import PricingSection from "./PricingSection";
import PrivacySection from "./PrivacySection";
import StructureVignettes from "./StructureVignettes";

/** The public landing page, "/" and "/en". A static server component: all copy is in the HTML. Only HeroTreeIsland,
 * AuthState and Dock run on the client. */
export default function Landing({ locale }: { locale: LandingLocale }) {
  const p = sectionProps(locale);
  const { c, f } = p;
  const icon = { size: 20, strokeWidth: 1.75, "aria-hidden": true } as const;
  return (
    <div className="ld">
      <JsonLd locale={locale} />
      <PublicHeader locale={locale} onLanding />
      <main id="isi" className="ld-main">
        <section id="top" className="ld-hero">
          <div className="ld-hero-copy">
            <div className="ld-hero-title">
              <p className="ld-label"><span className="ld-from-tablet">{c.hero.eyebrow}</span><span className="ld-phone">{c.hero.eyebrowPhone}</span></p>
              <h1 className="display">{c.hero.title}</h1>
            </div>
            <p className="lede"><span className="ld-from-tablet">{c.hero.lede}</span><span className="ld-phone">{c.hero.ledePhone}</span></p>
            <div className="ld-hero-act">
              <div className="ld-hero-cta" data-dock-hide="">
                <StartLink locale={locale} className="btn btn-filled btn-lg" cta="hero">{c.hero.cta} <ArrowRight {...icon} /></StartLink>
              </div>
              {SHOWCASE_SHARE_PATH
                ? <a href={SHOWCASE_SHARE_PATH} className="btn btn-text">{c.hero.showcase} <ArrowRight {...icon} /></a>
                : <a href="#how" className="btn btn-text">{c.hero.how} <ArrowDown {...icon} /></a>}
            </div>
            <div className="ld-hero-foot">
              <p className="ld-trust tnum"><Check size={16} strokeWidth={1.75} aria-hidden="true" />{f(c.hero.trust)}</p>
              <a href={joinHref(locale)} className="btn btn-text ld-flush ld-from-tablet">{c.hero.invite}</a>
            </div>
          </div>
          <HeroTree {...p} />
        </section>
        <StructureVignettes {...p} />
        <HowSteps {...p} />
        <FamilySection {...p} />
        <PrivacySection {...p} />
        <KinshipSection {...p} />
        <HeritageSection {...p} />
        <PricingSection {...p} />
        <FaqSection {...p} />
        <FinalBand {...p} />
      </main>
      <Footer locale={locale} onLanding />
      <Dock label={c.dock.label} text={f(c.dock.text)} start={c.nav.start} startHref={startHref(locale)} trees={c.nav.trees} />
    </div>
  );
}
