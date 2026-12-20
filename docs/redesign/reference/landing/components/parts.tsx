import { COPY, type Copy, type LandingLocale } from "@/lib/landing-copy";
import { CATALOG } from "@/lib/catalog-data";
import { fill, priceVars } from "@/lib/prices";

/** What every landing section gets. */
export interface SectionProps {
  c: Copy;
  locale: LandingLocale;
  /** Fills the copy's `{name}` placeholders from the catalog. */
  f: (s: string) => string;
}

export function sectionProps(locale: LandingLocale): SectionProps {
  const vars = priceVars(CATALOG, locale);
  return { c: COPY[locale], locale, f: (s) => fill(s, vars) };
}

/** The sign-in and sign-up links. `lang` makes the app open in the page's language (spec-landing F1). */
export const loginHref = (l: LandingLocale) => `/login?lang=${l}`;
export const joinHref = (l: LandingLocale) => `/join?lang=${l}`;
export const startHref = (l: LandingLocale, plan?: string) => `/login?mode=register&lang=${l}${plan ? `&plan=${plan}` : ""}`;

/** The "Contoh" / "Example" tag on everything that shows an invented family. */
export function Sample({ c }: { c: Copy }) {
  return <span className="tag">{c.sample}</span>;
}

/** A start link that leads a signed-in visitor to their trees. Both links have the same label and size, so the swap
 * moves nothing; `data-authed` on <html> (AuthState.tsx) decides which one shows. */
export function StartLink({ locale, className, children, cta }: { locale: LandingLocale; className: string; children: React.ReactNode; cta?: string }) {
  return (
    <>
      <a href={startHref(locale)} className={`${className} ld-out`} data-cta={cta}>{children}</a>
      <a href="/trees" className={`${className} ld-in`} data-cta={cta}>{children}</a>
    </>
  );
}

export function SectionHead({ eyebrow, title, lede, children }: { eyebrow?: string; title: string; lede?: string; children?: React.ReactNode }) {
  return (
    <div className="ld-head">
      {eyebrow && <p className="ld-label">{eyebrow}</p>}
      <div className="ld-head-main">
        {children ? <div className="ld-head-row"><h2 className="ld-h2">{title}</h2>{children}</div> : <h2 className="ld-h2">{title}</h2>}
        {lede && <p className="lede">{lede}</p>}
      </div>
    </div>
  );
}

/** Icon 24 + bold lead + sentence. */
export function Point({ icon, b, t }: { icon: React.ReactNode; b: string; t: string }) {
  return (
    <div className="ld-point">
      {icon}
      <p><strong>{b}</strong> {t}</p>
    </div>
  );
}

/** A product fragment: decoration for the eye, one sentence for screen readers. Nothing inside is interactive. */
export function Fragment({ sr, head, sample, className = "", children }: { sr: string; head?: React.ReactNode; sample: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={`ld-frag-wrap ${className}`}>
      <p className="ld-sr">{sr}</p>
      <div className="ld-frag" aria-hidden="true">
        <div className="ld-frag-head">{head ?? <span />}{sample}</div>
        {children}
      </div>
    </div>
  );
}
