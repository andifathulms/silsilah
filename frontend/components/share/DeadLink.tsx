import SiteHeader from "@/components/chrome/SiteHeader";
import Button from "@/components/ui/Button";
import StateScreen from "@/components/ui/states/StateScreen";
import { shareT } from "@/lib/i18n-share";
import type { Locale } from "@/lib/locale";
import ShareFailed from "./ShareFailed";

export { ShareFailed };

/** A revoked, mistyped or unreachable link (spec-share §1.12; board Share-desktop frame 4). Server-rendered, so it shows
 *  without JavaScript; the HTTP status stays 200. "Coba lagi" is a plain link to the same page. */
export default function DeadLink({ kind, locale, href }: { kind: "gone" | "failed"; locale: Locale; href: string }) {
  const t = shareT(locale);
  const retry = locale === "en" ? "Try again" : "Coba lagi"; // common.retry, which shareT cannot read
  return (
    <div className="share-dead" data-theme="light">
      <SiteHeader variant="focused" />
      <main>
        {kind === "gone" ? (
          <StateScreen
            title={t("dead.title")}
            body={t("dead.body")}
            actions={
              <>
                <Button href="/">{t("dead.start")}</Button>
                <Button variant="text" href="/login">{t("dead.login")}</Button>
              </>
            }
          />
        ) : (
          <StateScreen title={t("dead.failedTitle")} body={t("dead.failedBody")} actions={<a className="btn" href={href}>{retry}</a>} />
        )}
      </main>
    </div>
  );
}
