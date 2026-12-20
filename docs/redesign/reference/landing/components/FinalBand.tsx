import { ArrowRight } from "lucide-react";
import GarisKeluarga from "@/components/brand/GarisKeluarga";
import { joinHref, StartLink, type SectionProps } from "./parts";

export default function FinalBand({ c, locale }: SectionProps) {
  const s = c.final;
  return (
    <section className="ld-band ld-final" data-dock-hide="">
      <div className="ld-final-motif" aria-hidden="true"><GarisKeluarga on="deep" size="cover-desktop" /></div>
      <div className="ld-wrap">
        <div className="ld-final-in">
          <p className="ld-label">{s.eyebrow}</p>
          <h2>{s.title}</h2>
          <p>{s.sub}</p>
          <StartLink locale={locale} className="btn btn-deep btn-lg">{c.hero.cta} <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" /></StartLink>
          <a href={joinHref(locale)} className="ld-final-link">{c.hero.invite}</a>
        </div>
      </div>
    </section>
  );
}
