import { Lock } from "lucide-react";
import GarisKeluarga from "@/components/brand/GarisKeluarga";
import Wordmark from "@/components/brand/Wordmark";
import { monthYear } from "@/lib/format";
import { shareT } from "@/lib/i18n-share";
import type { Locale } from "@/lib/locale";
import type { PublicShareSummary } from "@/lib/types";
import { CoverActions, CoverLeave, CoverMore } from "./CoverActions";
import FoundersLine from "./FoundersLine";

/**
 * The cover (DECISIONS §9.1; board Share-phone frame 2, Share-desktop frame 1): the family's name on deep green,
 * three numbers, the couple it starts from, one filled button. A server component, complete without JavaScript;
 * always light, static and opaque on its first frame.
 */
export default function ShareCover({ summary, locale }: { summary: PublicShareSummary; locale: Locale }) {
  const t = shareT(locale);
  const date = monthYear(summary.shared_at, locale);
  const byline = summary.shared_by ? t("cover.sharedBy", { name: summary.shared_by, date }) : t("cover.sharedOn", { date });
  const founders = summary.founders;
  const years = founders.length < 3;
  return (
    <CoverLeave>
      <div className="cover-top">
        <span className="garis is-cover-phone"><GarisKeluarga on="deep" size="cover-phone" /></span>
        <span className="garis is-cover-desktop"><GarisKeluarga on="deep" size="cover-desktop" /></span>
        <Wordmark tone="deep" href={locale === "en" ? "/en" : "/"} />
        <div className="cover-id">
          <p className="cover-label">{summary.scope === "branch" ? t("cover.branch") : t("cover.kicker")}</p>
          <h1 id="cover-title" className="cover-title">{summary.tree_name}</h1>
          <p className="cover-by">{byline}</p>
        </div>
      </div>
      <div className="cover-body">
        <p className="cover-stats">
          <span><b className="num">{summary.people}</b><span>{t("cover.people")}</span></span>
          {summary.generations > 0 && <span><b className="num">{summary.generations}</b><span>{t("cover.generations")}</span></span>}
          {summary.since != null && <span><b className="num">{summary.since}</b><span>{t("cover.since")}</span></span>}
        </p>
        {founders.length > 0 && (
          <div>
            <p className="cover-label-ink">{t("cover.from")}</p>
            <FoundersLine founders={founders} more={summary.more_founders} years={years} locale={locale} />
          </div>
        )}
        <CoverActions />
        <div className="cover-lock">
          <p><Lock size={16} aria-hidden />{t("cover.private")}</p>
          <CoverMore />
        </div>
      </div>
    </CoverLeave>
  );
}
