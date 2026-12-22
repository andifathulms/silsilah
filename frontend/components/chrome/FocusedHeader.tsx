import LanguageButton from "@/components/chrome/LanguageButton";
import Wordmark from "@/components/brand/Wordmark";

/** `SiteHeader variant="focused"` on its own: the error screen, which also sits over the share page, imports this
 *  file and none of the other variants. */
export default function FocusedHeader() {
  return (
    <header className="site-header is-focused" data-testid="site-header">
      <Wordmark href="/" />
      <LanguageButton />
    </header>
  );
}
