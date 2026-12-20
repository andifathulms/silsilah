import { ArrowRight, Plus } from "lucide-react";
import { legalReady, legalRoute } from "@/lib/legal";
import { SectionHead, type SectionProps } from "./parts";

export default function FaqSection({ c, f, locale }: SectionProps) {
  const s = c.faq;
  return (
    <section className="ld-section" id="faq">
      <div className="ld-wrap ld-faq">
        <div className="ld-faq-head">
          <SectionHead eyebrow={s.eyebrow} title={s.title} />
          {legalReady("contact") && (
            <a href={legalRoute("contact", locale)} className="btn btn-text ld-flush">{s.contact} <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" /></a>
          )}
        </div>
        <div className="ld-faq-list">
          {s.items.map((x, i) => (
            <details key={x.q} open={i === 0}>
              <summary><h3>{x.q}</h3><Plus size={20} strokeWidth={1.75} aria-hidden="true" /></summary>
              <p className="tnum">{f(x.a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
