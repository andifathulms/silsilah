import { Fragment } from "react";
import { lifespan } from "@/lib/format";
import { shareT } from "@/lib/i18n-share";
import type { Locale } from "@/lib/locale";
import { fullName } from "@/lib/people";
import type { Founder } from "@/lib/types";

/**
 * The couple a family starts from, with the drawn "=" (board Share-phone frame 2, Gabung frame 2): the cover and the
 * invitation. Pure markup, no hooks: a server component on the cover, inside JoinFlow on the client.
 */
export default function FoundersLine({ founders, more, years, locale }: {
  founders: Founder[];
  /** Founders beyond those sent ("+2 lainnya"). */
  more: number;
  /** Years under each name (deceased only: the summary sends no dates of the living). */
  years: boolean;
  locale: Locale;
}) {
  const t = shareT(locale);
  return (
    <p className="cover-founders">
      {founders.map((f, i) => (
        <Fragment key={f.id}>
          {i === 1 && (
            <span className="eq">
              <svg width="20" height="7" viewBox="0 0 20 7" aria-hidden><path d="M0 1.25H20M0 5.75H20" /></svg>
              <span className="sr-only">{t("cover.married")}</span>
            </span>
          )}
          {i > 1 && <span className="sep"> · </span>}
          <span className="founder">
            <b>{fullName(f)}</b>
            {years && <small className="num">{lifespan(f, locale)}</small>}
          </span>
        </Fragment>
      ))}
      {more > 0 && <span className="sep">{" "}{t("cover.more", { n: more })}</span>}
    </p>
  );
}
