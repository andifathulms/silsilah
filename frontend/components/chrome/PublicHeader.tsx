import { Menu } from "lucide-react";
import Wordmark from "@/components/brand/Wordmark";
import { COPY, LANDING_PATH, type LandingLocale } from "@/lib/landing-copy";
import AuthState from "@/components/landing/AuthState";
import MenuSheet from "@/components/landing/MenuSheet";
import { loginHref, startHref } from "@/components/landing/parts";

export interface PublicHeaderProps {
  locale: LandingLocale;
  /** The same page in the other language; the landing when it has none. */
  langHref?: Record<LandingLocale, string>;
  /** On the landing the section links are plain anchors. */
  onLanding?: boolean;
  current?: "blog";
}

/** The section links of the header and the menu sheet (DECISIONS §11.24). `more`: shown only where the bar has room. */
export function navLinks(locale: LandingLocale, onLanding = false) {
  const n = COPY[locale].nav;
  const at = (id: string) => (onLanding ? `#${id}` : `${LANDING_PATH[locale]}#${id}`);
  return [
    { key: "how", href: at("how"), label: n.how, more: false },
    { key: "family", href: at("family"), label: n.family, more: true },
    { key: "privacy", href: at("privacy"), label: n.privacy, more: true },
    { key: "pricing", href: at("pricing"), label: n.pricing, more: false },
    { key: "faq", href: at("faq"), label: n.faq, more: false },
    { key: "blog", href: "/blog", label: n.blog, more: false },
  ];
}

/** Header of the landing, the blog, the legal pages and the 404: a server component; the menu is a popover and works
 * without JavaScript (DECISIONS §11.8, §11.24). */
export default function PublicHeader({ locale, langHref = LANDING_PATH, onLanding = false, current }: PublicHeaderProps) {
  const n = COPY[locale].nav;
  return (
    <>
      <a href="#isi" className="ld-skip">{n.skip}</a>
      <header className="ld-header" data-testid="site-header">
        <div className="ld-header-in">
          <Wordmark href={LANDING_PATH[locale]} />
          <nav className="ld-nav" aria-label={n.label}>
            {navLinks(locale, onLanding).map((l) => (
              <a key={l.key} href={l.href} className={l.more ? "ld-nav-more" : undefined} aria-current={current === l.key ? "page" : undefined} hrefLang={l.key === "blog" ? "id" : undefined}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ld-header-end">
            <LangLinks locale={locale} langHref={langHref} label={n.language} short />
            <div className="ld-auth">
              <div className="ld-auth-out">
                <a href={loginHref(locale)} className="btn btn-text">{n.login}</a>
                <a href={startHref(locale)} className="btn ld-from-tablet">{n.start}</a>
              </div>
              <div className="ld-auth-in"><a href="/trees" className="btn">{n.trees}</a></div>
            </div>
            <button type="button" className="btn btn-text ld-menu-open" popoverTarget="ld-menu">
              <Menu size={20} strokeWidth={1.75} aria-hidden="true" /> {n.menu}
            </button>
          </div>
        </div>
      </header>
      <MenuSheet locale={locale} langHref={langHref} onLanding={onLanding} />
      <AuthState />
    </>
  );
}

/** The language choice as two links that look like the segmented control: each language is its own page. The short
 * links' names start with their visible "ID" / "EN" (owner ruling 21 Dec, WCAG 2.5.3). */
export function LangLinks({ locale, langHref, label, short = false }: { locale: LandingLocale; langHref: Record<LandingLocale, string>; label: string; short?: boolean }) {
  return (
    <nav className={`ld-seg${short ? " ld-header-lang" : ""}`} aria-label={label}>
      {(["id", "en"] as const).map((l) => (
        <a key={l} href={langHref[l]} hrefLang={l} lang={l} data-lang={l} aria-current={l === locale ? "true" : undefined} aria-label={short ? { id: "ID, Indonesia", en: "EN, English" }[l] : undefined}>
          {short ? l.toUpperCase() : { id: "Indonesia", en: "English" }[l]}
        </a>
      ))}
    </nav>
  );
}
