import Wordmark from "@/components/brand/Wordmark";
import { COPY, LANDING_PATH, type LandingLocale } from "@/lib/landing-copy";
import { LEGAL_PAGES, legalReady } from "@/lib/legal";
import { joinHref, loginHref, startHref } from "./parts";

/** Footer of the landing, the blog, the legal pages and the 404. A legal link shows only when its page has no owner
 * placeholder left (DECISIONS §11.23). */
export default function Footer({ locale, onLanding = false }: { locale: LandingLocale; onLanding?: boolean }) {
  const { nav: n, footer: t } = COPY[locale];
  const at = (id: string) => (onLanding ? `#${id}` : `${LANDING_PATH[locale]}#${id}`);
  const legal = LEGAL_PAGES.filter((p) => legalReady(p.slug));
  const pages = legal.filter((p) => p.slug !== "contact");
  const contact = legal.find((p) => p.slug === "contact");
  return (
    <footer className="ld-footer" data-dock-hide="">
      <div className="ld-wrap ld-footer-in">
        <div className="ld-footer-cols">
          <div className="ld-footer-about">
            <Wordmark href={LANDING_PATH[locale]} />
            <p>{t.about}</p>
            <p className="ld-muted">{t.domain}</p>
          </div>
          <Group title={t.product} links={[[at("how"), n.how], [at("pricing"), n.pricing], [at("print"), t.print], [at("pricing"), t.paguyuban], ["/blog", t.blog]]} />
          <Group title={t.help} links={[[at("faq"), n.faq], [joinHref(locale), n.code], [loginHref(locale), n.login], [startHref(locale), t.register], ...(contact ? [[contact.route[locale], t.contact] as [string, string]] : [])]} />
          {pages.length > 0 && <Group title={t.legal} links={pages.map((p) => [p.route[locale], p.title[locale]] as [string, string])} />}
          <nav className="ld-footer-group" aria-label={n.language}>
            <p className="ld-label">{n.language}</p>
            <a href={LANDING_PATH.id} hrefLang="id" lang="id" data-lang="id">Indonesia</a>
            <a href={LANDING_PATH.en} hrefLang="en" lang="en" data-lang="en">English</a>
          </nav>
        </div>
        <p className="ld-footer-end">© {new Date().getFullYear()} Jejak Silsilah · {t.tagline}</p>
      </div>
    </footer>
  );
}

function Group({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav className="ld-footer-group" aria-label={title}>
      <p className="ld-label">{title}</p>
      {links.map(([href, label]) => <a key={label} href={href}>{label}</a>)}
    </nav>
  );
}
