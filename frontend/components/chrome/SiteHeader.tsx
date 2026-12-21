import LanguageChoice from "@/components/chrome/LanguageChoice";
import Wordmark from "@/components/brand/Wordmark";
import PublicHeader, { type PublicHeaderProps } from "@/components/chrome/PublicHeader";

type SiteHeaderProps = { variant: "focused" } | ({ variant: "public" } & PublicHeaderProps);

/** The top bar of pages that are not the workspace. Phase 07 adds "app".
 * Landing, blog, legal and 404 code imports `PublicHeader` itself: "focused" pulls the language choice, and with it
 * `lib/i18n*`, into the page's chunk. */
export default function SiteHeader(props: SiteHeaderProps) {
  if (props.variant === "public") {
    const { locale, langHref, onLanding, current } = props;
    return <PublicHeader locale={locale} langHref={langHref} onLanding={onLanding} current={current} />;
  }
  return (
    <header className={`site-header is-${props.variant}`} data-testid="site-header">
      <Wordmark href="/" />
      <LanguageChoice variant="button" />
    </header>
  );
}
