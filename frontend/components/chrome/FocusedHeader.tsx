import LanguageButton from "@/components/chrome/LanguageButton";
import Wordmark from "@/components/brand/Wordmark";

/** `SiteHeader variant="focused"` on its own: the error screen, which also sits over the share page, imports this
 *  file and none of the other variants. `end` replaces the language button (`SiteHeader`'s `close`). */
export default function FocusedHeader({ end }: { end?: React.ReactNode }) {
  return (
    <header className="site-header is-focused" data-testid="site-header">
      <Wordmark href="/" />
      {end ?? <LanguageButton />}
    </header>
  );
}
