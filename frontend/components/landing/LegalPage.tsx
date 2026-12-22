import { Mail, MapPin, MessageCircle } from "lucide-react";
import PublicHeader from "@/components/chrome/PublicHeader";
import PageHeader from "@/components/ui/PageHeader";
import { LANDING_PATH, type LandingLocale } from "@/lib/landing-copy";
import { LEGAL_PAGES, legalReady } from "@/lib/legal";
import { CONTACT, LEGAL, LEGAL_UI, OWNER, type LegalSlug } from "@/lib/legal-copy";
import Footer from "./Footer";

/** One legal page in one language: a server component, the same for all eight routes. */
export default function LegalPage({ slug, locale }: { slug: LegalSlug; locale: LandingLocale }) {
  const d = LEGAL[slug][locale];
  const ui = LEGAL_UI[locale];
  const { route } = LEGAL_PAGES.find((p) => p.slug === slug)!;
  const toc = d.sections.length > 3;
  return (
    <div className="ld">
      <PublicHeader locale={locale} langHref={route} />
      <main id="isi" className={`page-content ld-legal${toc ? " has-toc" : ""}`}>
        <div className="ld-legal-main">
          {!legalReady(slug) && <p className="notice ld-draft">{ui.draft}</p>}
          <PageHeader overline="Jejak Silsilah" title={d.title} subtitle={d.subtitle} />
          {d.sections.map((s) => (
            <section key={s.id} id={s.id}>
              <h2 className="h2">{s.h}</h2>
              {s.p.map((t) => <p key={t}>{t}</p>)}
              {s.list && <ul>{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
            </section>
          ))}
          {slug === "contact" && <ContactRows locale={locale} />}
        </div>
        {toc && (
          <nav className="ld-legal-toc" aria-label={ui.toc}>
            <p className="ld-label">{ui.toc}</p>
            {d.sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.h}</a>)}
          </nav>
        )}
      </main>
      <Footer locale={locale} />
    </div>
  );
}

function ContactRows({ locale }: { locale: LandingLocale }) {
  const t = CONTACT[locale];
  const icon = { size: 20, strokeWidth: 1.75, "aria-hidden": true } as const;
  return (
    <div className="ld-contact">
      <a href={`https://wa.me/${OWNER.whatsapp}`} className="btn btn-filled btn-lg"><MessageCircle {...icon} />{t.whatsapp}</a>
      <a href={`mailto:${OWNER.email}`} className="ld-contact-row"><Mail {...icon} /><span><b>{t.email}</b>{OWNER.email}</span></a>
      <p className="ld-contact-row"><MapPin {...icon} /><span><b>{t.address}</b>{OWNER.address}</span></p>
      <a href={`${LANDING_PATH[locale]}#faq`} className="btn btn-text ld-flush">{t.faq}</a>
    </div>
  );
}
