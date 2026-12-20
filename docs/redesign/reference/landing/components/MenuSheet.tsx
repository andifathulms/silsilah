import { ChevronRight, KeyRound, X } from "lucide-react";
import { COPY, type LandingLocale } from "@/lib/landing-copy";
import { LangLinks, navLinks } from "@/components/chrome/PublicHeader";
import { joinHref, loginHref, startHref } from "./parts";

/** The phone and tablet menu: a native popover, so Esc, a tap outside and the close button work without JavaScript. */
export default function MenuSheet({ locale, langHref, onLanding }: { locale: LandingLocale; langHref: Record<LandingLocale, string>; onLanding: boolean }) {
  const n = COPY[locale].nav;
  const next = <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />;
  return (
    <div id="ld-menu" className="ld-menu" popover="auto" role="dialog" aria-label={n.menu}>
      <div className="ld-menu-body">
        <div className="ld-menu-head">
          <h2 className="ld-h3">{n.menu}</h2>
          <button type="button" className="icon-btn" popoverTarget="ld-menu" popoverTargetAction="hide" aria-label={n.close}>
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <nav className="ld-menu-list" aria-label={n.label}>
          {navLinks(locale, onLanding).map((l) => <a key={l.key} href={l.href} className="ld-menu-row"><span>{l.label}</span>{next}</a>)}
        </nav>
        <a href={joinHref(locale)} className="ld-menu-row ld-menu-rule">
          <KeyRound size={20} strokeWidth={1.75} aria-hidden="true" /><span>{n.code}</span>{next}
        </a>
        <div className="ld-menu-lang ld-menu-rule">
          <span>{n.language}</span>
          <LangLinks locale={locale} langHref={langHref} label={n.language} />
        </div>
      </div>
      <div className="ld-menu-foot ld-out">
        <a href={loginHref(locale)} className="btn">{n.login}</a>
        <a href={startHref(locale)} className="btn btn-filled">{n.start}</a>
      </div>
      <div className="ld-menu-foot ld-in"><a href="/trees" className="btn btn-filled">{n.trees}</a></div>
    </div>
  );
}
