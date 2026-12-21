import LanguageChoice from "@/components/chrome/LanguageChoice";
import Wordmark from "@/components/brand/Wordmark";

/** The top bar of pages that are not the workspace. Phase 06 adds "public", phase 07 "app". */
export default function SiteHeader({ variant }: { variant: "focused" }) {
  return (
    <header className={`site-header is-${variant}`} data-testid="site-header">
      <Wordmark href="/" />
      <LanguageChoice variant="button" />
    </header>
  );
}
