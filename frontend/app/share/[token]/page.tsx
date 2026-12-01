"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowRight, Eye, Lock, MousePointerClick } from "lucide-react";
import { fetchPublicShare, mediaUrl } from "@/lib/api";
import type { PublicPerson, PublicShare } from "@/lib/types";
import TreeView from "@/components/tree-view/TreeView";
import { useI18n } from "@/lib/i18n";
import { formatPersonDate, fullName, genderClass, initials, lifespan } from "@/lib/people";
import { PHONE_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import LangToggle from "@/components/LangToggle";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import BottomSheet from "@/components/ui/BottomSheet";
import { genderLabel } from "@/components/person-detail/PersonDetailPanel";

const PANEL_W = 340;
const PANEL_GAP = 12;
const SHEET_PEEK = 176;

/**
 * Anonymous, read-only view of a shared tree or branch. No auth: the token in
 * the URL is the capability. Living people are already redacted server-side.
 */
export default function PublicSharePage() {
  const params = useParams();
  const { t } = useI18n();
  const token = String(params.token);
  const isPhone = useMediaQuery(PHONE_QUERY);

  const [share, setShare] = useState<PublicShare | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  useEffect(() => {
    fetchPublicShare(token)
      .then((s) => {
        setShare(s);
        if (s.people.length) setSelectedId(s.root_person ?? s.people[0].id);
      })
      .catch((err) => setError(err.message));
  }, [token]);

  if (error)
    return (
      <div className="container join-wrap">
        <div className="card join-card">
          <div className="empty-icon"><Lock size={24} /></div>
          <p className="mb-0">{t("pub.invalidLink")}</p>
        </div>
      </div>
    );
  if (!share) return <div className="container muted">{t("common.loading")}</div>;

  const selected: PublicPerson | null =
    share.people.find((p) => p.id === selectedId) ?? null;

  const panel = (
    <>
      {selected ? (
        <ReadOnlyDetail person={selected} />
      ) : (
        <div className="panel-empty">
          <div className="empty-icon"><MousePointerClick size={24} /></div>
          <p className="muted mb-0">{t("pub.selectPerson")}</p>
        </div>
      )}
      <p className="ws-foot muted text-xs">
        {t("pub.madeWith")} <strong>Silsilah</strong> {t("pub.startFree")}
      </p>
    </>
  );

  return (
    <div className="workspace">
      <header className="topbar wide">
        <div className="topbar-inner">
          <div className="topbar-left">
            <a href="/login" className="brand brand-compact" aria-label="Silsilah">
              <Logo size={22} />
            </a>
            <div className="topbar-context">
              <h1 className="ws-title truncate">{share.tree.name}</h1>
              <span className="badge hide-sm">
                <Eye size={12} /> {t("pub.readonly")}
                {share.scope === "branch" ? t("pub.branch") : ""}
              </span>
            </div>
          </div>
          <div className="topbar-right">
            <span className="hide-sm"><LangToggle /></span>
            <ThemeToggle />
            <a href="/login" className="btn primary sm">
              {t("pub.buildYours")} <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </header>

      <main className="ws-body">
        <div className="ws-canvas">
          <TreeView
            people={share.people}
            relationships={share.relationships}
            mainId={share.root_person}
            selectedId={selectedId}
            onSelect={setSelectedId}
            insetRight={isPhone ? 0 : PANEL_W + PANEL_GAP * 2}
            insetBottom={isPhone ? SHEET_PEEK : 0}
          />
        </div>
        {isPhone ? (
          <BottomSheet
            expanded={sheetExpanded}
            onExpandedChange={setSheetExpanded}
            label={t("tree.panelLabel")}
            expandLabel={t("tree.showPanel")}
            collapseLabel={t("tree.hidePanel")}
          >
            {panel}
          </BottomSheet>
        ) : (
          <aside className="ws-panel" aria-label={t("tree.panelLabel")}>{panel}</aside>
        )}
      </main>
    </div>
  );
}

function ReadOnlyDetail({ person }: { person: PublicPerson }) {
  const { t, locale } = useI18n();
  const g = genderClass(person.gender);
  const born = formatPersonDate(person.birth_date, person.birth_date_precision, locale);
  const died = formatPersonDate(person.death_date, person.death_date_precision, locale);
  return (
    <div className="pd">
      <div className="pd-head">
        <span className={`avatar lg ${g}`}>{initials(person.name)}</span>
        <div className="grow">
          <h2 className="pd-name">{fullName(person)}</h2>
          {person.nickname && <div className="pd-nick">&ldquo;{person.nickname}&rdquo;</div>}
          <div className="pd-life num">
            {lifespan(person) || (person.is_living ? t("person.living") : t("person.inMemory"))}
          </div>
        </div>
      </div>
      <div className="pd-section">
        {person._private_redacted && (
          <p className="notice"><Lock size={15} /> {t("pub.hidden")}</p>
        )}
        <dl className="pd-facts">
          {person.gender && (<><dt>{t("form.gender")}</dt><dd>{genderLabel(t, person.gender)}</dd></>)}
          {born && (<><dt>{t("person.born")}</dt><dd className="num">{born}</dd></>)}
          {died && (<><dt>{t("person.died")}</dt><dd className="num">{died}</dd></>)}
          <dt>{t("person.status")}</dt>
          <dd>{person.is_living ? t("person.living") : t("person.deceased")}</dd>
        </dl>
        {person.notes && <p className="prewrap text-sm pd-notes">{person.notes}</p>}
        {person.media.length > 0 && (
          <div className="media-grid compact">
            {person.media.map((m) => (
              <figure key={m.id} className="media-tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m.image) ?? ""} alt={m.caption || "photo"} title={m.caption} />
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
