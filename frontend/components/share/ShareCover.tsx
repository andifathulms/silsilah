"use client";

import { ArrowRight, Lock } from "lucide-react";
import { mediaUrl } from "@/lib/api";
import type { Person, PublicShare } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { fullName, genderClass, initials, lifespan } from "@/lib/people";
import type { TreeStats } from "@/lib/share-family";

interface Props {
  share: PublicShare;
  stats: TreeStats;
  founders: Person[];
  onOpen: () => void;
  leaving: boolean;
}

/**
 * The first thing a visitor from WhatsApp sees: the family's name, how big
 * and how old the tree is, and who it begins with. Shown once per link.
 */
export default function ShareCover({ share, stats, founders, onOpen, leaving }: Props) {
  const { t, locale } = useI18n();
  const when = formatMonth(share.shared_at, locale);
  const byline = share.shared_by
    ? t("cover.sharedBy", { name: share.shared_by, date: when })
    : t("cover.sharedOn", { date: when });

  return (
    <div className={`share-cover${leaving ? " leaving" : ""}`} role="dialog" aria-modal="true" aria-labelledby="share-cover-title">
      <svg className="share-cover-ghost" viewBox="0 0 220 200" aria-hidden="true">
        <path d="M95 22 H125 M110 22 V58 H44 V92 M110 58 H176 V92 M110 58 V92 M44 92 V128 H22 V160 M44 128 H66 V160 M176 92 V128 H154 V160 M176 128 H198 V160 M110 92 V160" />
      </svg>
      <div className="share-cover-inner">
        <span className="share-cover-kicker">
          {share.scope === "branch" ? t("cover.branch") : t("cover.kicker")}
        </span>
        <h1 id="share-cover-title" className="share-cover-title">{share.tree.name}</h1>
        <p className="share-cover-by">{byline}</p>

        <dl className="share-cover-stats">
          <div><dt>{t("cover.people")}</dt><dd className="num">{stats.people}</dd></div>
          <div><dt>{t("cover.generations")}</dt><dd className="num">{stats.generations}</dd></div>
          {stats.since != null && (
            <div><dt>{t("cover.since")}</dt><dd className="num">{stats.since}</dd></div>
          )}
        </dl>

        {founders.length > 0 && (
          <div className="share-cover-root">
            <span className="share-cover-label">{t("cover.from")}</span>
            <div className="share-cover-pair">
              {founders.slice(0, 2).map((p, i) => (
                <div key={p.id} className="share-cover-person">
                  {i > 0 && <span className="share-cover-amp" aria-hidden>&amp;</span>}
                  <span className={`share-cover-av ${genderClass(p.gender)}`}>
                    {mediaUrl(p.photo) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(p.photo)!} alt="" />
                    ) : (
                      initials(p.name)
                    )}
                  </span>
                  <span className="share-cover-name">
                    {fullName(p)}
                    <span className="num">{lifespan(p) || (p.is_living ? t("spub.living") : "")}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <button type="button" className="share-cover-go" onClick={onOpen} autoFocus>
          {t("cover.open")} <ArrowRight size={18} />
        </button>
        <p className="share-cover-private"><Lock size={13} /> {t("cover.private")}</p>
      </div>
    </div>
  );
}

function formatMonth(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", { month: "long", year: "numeric" }).format(
      new Date(iso)
    );
  } catch {
    return "";
  }
}
