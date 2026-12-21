"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, ArrowRight, Link as LinkIcon, Lock, MessageCircle, UserRound } from "lucide-react";
import { useFeedback } from "@/components/ui/Feedback";
import Avatar from "@/components/ui/Avatar";
import Card from "@/components/ui/Card";
import IconButton from "@/components/ui/IconButton";
import Lightbox from "@/components/ui/Lightbox";
import PersonRow from "@/components/ui/PersonRow";
import { mediaUrl } from "@/lib/api-base";
import { familyTitle } from "@/lib/family-title";
import { day, lifeLine } from "@/lib/format";
import { I18nExtend, useI18n, type DictSet } from "@/lib/i18n";
import { peopleEn, peopleId } from "@/lib/i18n-people";
import { panelFamily, type FamilyGroup, type FamilySection } from "@/lib/panel-family";
import { fullName } from "@/lib/people";
import { birthPosition, lifeMoments, shareGraph } from "@/lib/share-family";
import type { Person, PublicPerson, PublicShare } from "@/lib/types";
import KinshipCard from "./KinshipCard";
import { useKin, useShare } from "./ShareState";

const PEOPLE: DictSet = { en: peopleEn, id: peopleId };

export interface PublicProfileProps {
  payload: PublicShare;
  personId: number;
  /** The phone sheet at its 200 px stop: name, one line and one action. */
  peek?: boolean;
  /** "Lihat jalurnya": the sheet goes up to its half stop, at the kinship block. */
  onSeePath?: () => void;
  /** Close the phone sheet (clears the selection). */
  onClose?: () => void;
  /** Relation words of living people once "Anda" is picked. */
  words?: Map<number, string>;
}

/**
 * What a visitor reads about one person (05 Task 17; boards Share-phone frame 4, Share-desktop frames 2-3): the
 * sheet, the docked panel and the drawer. Part of the frame's chunk, with its own words (lib/i18n-people.ts).
 */
export default function PublicProfile(props: PublicProfileProps) {
  return (
    <I18nExtend dicts={PEOPLE}>
      <Profile {...props} />
    </I18nExtend>
  );
}

function Profile({ payload, personId, peek = false, onSeePath, onClose, words }: PublicProfileProps) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const s = useShare();
  const kin = useKin();
  const top = useRef<HTMLElement>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  const graph = useMemo(() => shareGraph(payload.people, payload.relationships), [payload]);
  const person: PublicPerson | undefined = graph.byId.get(personId) as PublicPerson | undefined;
  const full = !!s.support?.full;

  // A new person starts at the top of the panel; the focus stays in the tree.
  useEffect(() => {
    const el = top.current;
    const scroller = el?.closest(".share-panel, .detent-body, .sl-person");
    if (scroller) scroller.scrollTop = 0;
    setPhoto(null);
  }, [personId]);

  if (!person) return null;
  const name = fullName(person);
  const f = panelFamily({
    person, centredId: null, people: payload.people, relationships: payload.relationships, coparents: payload.coparents ?? [],
    editor: full, canReview: false, nameOf: fullName, t, locale,
  });
  const pos = birthPosition(graph, person.id);
  const life = [lifeLine(person, locale), pos ? t("panel.birthPos", { n: pos.n, of: pos.of }) : ""].filter(Boolean).join(" · ");
  const isMe = s.me === person.id;
  const k = s.me != null && !isMe ? kin.kinOf(person.id) : null;
  const shown = !!k && !!kin.lib && kin.lib.kinShown(k);
  const word = k && kin.lib && shown ? kin.lib.kinCardWord(k, person, locale) : "";
  // A sheet has one "Ada yang salah?" (§12.18): the kinship block shows it for an unconnected person.
  const unconnected = !!k && !!kin.lib && !shown && !s.support;

  const relation =
    s.me == null || s.support ? null : isMe ? (
      <p className="pp-relation">
        <span className="pp-chip"><UserRound size={16} aria-hidden />{t("kin.isYou")}</span>
        <button type="button" className="btn btn-text" onClick={() => s.setMe(null)}>{t("kin.notMe")}</button>
      </p>
    ) : unconnected ? (
      peek ? (
        <p className="pp-relation">
          <span className="pp-chip is-plain">{t("kin.unconnected")}</span>
          <button type="button" className="btn btn-text" onClick={() => s.open("fix")}>{t("fix.menu")}</button>
        </p>
      ) : null
    ) : word || (peek && shown) ? (
      <p className="pp-relation">
        {word && <span className="pp-chip"><UserRound size={16} aria-hidden />{word}</span>}
        {peek && onSeePath && <button type="button" className="btn btn-text" onClick={onSeePath}>{t("kin.seePath")}</button>}
      </p>
    ) : null;
  const ask =
    !s.support && s.me == null && payload.people.length > 1 ? (
      <button type="button" className="btn btn-block pp-ask" onClick={() => s.open("picker")}>
        <ArrowLeftRight className="icon" aria-hidden />
        <span>{t("kin.ask", { name })}</span>
      </button>
    ) : null;

  if (peek)
    return (
      <article className="pp is-peek" ref={top}>
        <div className="pp-peek-head">
          <h2 className="pp-name">{name}</h2>
          {onClose && <IconButton kind="close" label={t("common.close")} onClick={onClose} />}
        </div>
        <p className="pp-life num">{life}</p>
        {relation ?? ask}
      </article>
    );

  const url = typeof window === "undefined" ? `/share/${s.token}?p=${person.id}` : `${window.location.origin}/share/${s.token}?p=${person.id}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: t("spub.copied"), tone: "success" });
    } catch {
      window.prompt(t("spub.copy"), url);
    }
  };
  const wa = `https://wa.me/?text=${encodeURIComponent(t("spub.waText", { name, familyTitle: familyTitle(payload.tree.name, locale), url }))}`;

  const moments = lifeMoments(graph, person.id);
  const born = person.birth_date ? day(person.birth_date, person.birth_date_precision ?? "exact", locale) : "";
  const died = person.death_date ? day(person.death_date, person.death_date_precision ?? "exact", locale) : "";
  const facts: [string, string][] = (
    [
      [t("spub.born"), [born, person.birth_place].filter(Boolean).join(", ")],
      [t("spub.died"), [died, person.death_place].filter(Boolean).join(", ")],
      [t("spub.burial"), [person.burial_place, person.burial_plot].filter(Boolean).join(", ")],
      [t("spub.origin"), person.origin_place ?? ""],
      [t("spub.marga"), person.marga ?? ""],
    ] as [string, string][]
  ).filter(([, v]) => v && (!person.is_living || full || v === person.marga));
  const living = (p: Person) => p.is_living;
  const metaOf = (p: Person, meta: string) => meta || (living(p) ? (s.me != null && s.me !== p.id ? words?.get(p.id) : undefined) ?? t("spub.living") : "");
  const photos = !person.is_living ? person.media : [];

  return (
    <article className="pp" ref={top}>
      <header className="pp-head">
        <div className="pp-who">
          <Avatar person={person} photoUrl={person.is_living && !full ? null : mediaUrl(person.photo)} />
          <div className="pp-id">
            <h2 className="pp-name">{name}</h2>
            {person.nickname && <p className="pp-nick">“{person.nickname}”</p>}
          </div>
        </div>
        <p className="pp-life num">{life}</p>
        {relation}
      </header>

      {!s.support && s.me != null ? <KinshipCard person={person} /> : ask}

      {person.is_living && !full && (
        <div className="pp-lock">
          <p><Lock size={16} aria-hidden />{t("privacy.lockNote")}</p>
          <button type="button" className="btn btn-text" onClick={() => s.open("privacy")}>{t("common.learnMore")}</button>
        </div>
      )}

      {moments.length >= 2 && (
        <section className="pp-section">
          <h3>{t("spub.timeline")}</h3>
          <ol className="pp-moments">
            {moments.map((m, i) => (
              <li key={i}>
                <b className="num">{m.year}</b>
                <span>
                  {m.kind === "married" && m.partner != null && graph.byId.get(m.partner)
                    ? t("spub.moment.marriedTo", { name: fullName(graph.byId.get(m.partner)!) })
                    : t(`spub.moment.${m.kind}`)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {facts.length > 0 && (
        <dl className="pp-facts">
          {facts.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      )}

      {f.groups.some((g) => g.count > 0) && (
        <section className="pp-section pp-family">
          <h3>{t("spub.family")}</h3>
          {familyBlocks(f.groups, person, graph, t).map((b) => (
            <div key={b.key} className="pp-group">
              <p className="pp-sub">{b.label}</p>
              {b.rows.map((r) => (
                <PersonRow key={r.person.id} person={r.person} meta={metaOf(r.person, r.meta) || undefined} onSelect={(id) => s.select(id, { centre: true })} />
              ))}
            </div>
          ))}
        </section>
      )}

      {!person.is_living && person.notes && <p className="pp-notes">{person.notes}</p>}

      {photos.length > 0 && (
        <section className="pp-section">
          <h3>{t("spub.photos")}</h3>
          <div className="pp-photos">
            {photos.map((m, i) => (
              <button key={m.id} type="button" onClick={() => setPhoto(i)} aria-label={m.caption || t("spub.photo", { n: i + 1 })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m.image) ?? ""} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </section>
      )}

      {!s.support && (
        <section className="pp-section pp-share">
          <h3>{t("spub.shareThis")}</h3>
          <button type="button" className="btn btn-block" onClick={() => void copy()}>
            <LinkIcon className="icon" aria-hidden />
            {t("spub.copy")}
          </button>
          <a className="btn btn-block" href={wa} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="icon" aria-hidden />
            {t("spub.whatsapp")}
          </a>
          {!unconnected && (
            <p><button type="button" className="btn btn-text" onClick={() => s.open("fix")}>{t("fix.menu")}</button></p>
          )}
        </section>
      )}

      {photo != null && photos[photo] && (
        <Lightbox
          images={photos.map((m, i) => ({ src: mediaUrl(m.image) ?? "", alt: m.caption || t("spub.photo", { n: i + 1 }), caption: m.caption || undefined }))}
          index={photo}
          onIndexChange={setPhoto}
          onClose={() => setPhoto(null)}
        />
      )}

      {!s.support && s.membership === "member" ? (
        <Card as="section" className="pp-askcard">
          <p>{t("ask.member")}</p>
          <a className="btn" href={`/trees/${s.summary.tree_id}?p=${person.id}`}>{t("ask.open")}</a>
        </Card>
      ) : !s.support && s.summary.allow_join ? (
        <Card as="section" className="pp-askcard" aria-labelledby={`ask-${person.id}`}>
          <h3 id={`ask-${person.id}`}>{t("ask.title")}</h3>
          <p>{t("ask.body")}</p>
          <button type="button" className="btn btn-filled btn-block" onClick={() => s.open("join")}>
            {s.me != null && s.graph.byId.get(s.me) ? t("ask.buttonAs", { name: fullName(s.graph.byId.get(s.me)!) }) : t("ask.button")}
          </button>
        </Card>
      ) : null}

      {!s.support && (
        <p className="pp-foot">
          {t("pub.madeWith")} · <a href={locale === "en" ? "/en" : "/"}>{t("pub.makeYours")} <ArrowRight size={14} aria-hidden /></a>
        </p>
      )}
    </article>
  );
}

/** Siblings by the parents they share, as panel-family's siblingWord decides "seayah": two known parents on both sides. */
function sideOf(graph: ReturnType<typeof shareGraph>, me: number, other: number): "full" | "paternal" | "maternal" | "one" {
  const mine = graph.parents.get(me) ?? [];
  const theirs = graph.parents.get(other) ?? [];
  const shared = mine.filter((x) => theirs.includes(x));
  if (!(shared.length === 1 && mine.length >= 2 && theirs.length >= 2)) return "full";
  const g = graph.byId.get(shared[0])?.gender;
  return g === "male" ? "paternal" : g === "female" ? "maternal" : "one";
}

type T = (key: string, vars?: Record<string, string | number>) => string;
interface Block { key: string; label: string; rows: FamilySection["rows"] }

/** The family as the profile lists it: "Orang tua", "Pasangan", "Anak" or "Anak dari Nadia (2)" per other parent, then
 *  the siblings split by the parents they share ("Saudara kandung", "Saudara seayah", …). */
function familyBlocks(groups: FamilyGroup[], person: Person, graph: ReturnType<typeof shareGraph>, t: T): Block[] {
  const out: Block[] = [];
  for (const g of groups) {
    if (!g.count) continue;
    if (g.kind === "parent") out.push({ key: "parent", label: t("panel.parents"), rows: g.sections.flatMap((x) => x.rows) });
    else if (g.kind === "spouse") out.push({ key: "spouse", label: t("panel.spouses"), rows: g.sections.flatMap((x) => x.rows) });
    else if (g.kind === "child") {
      g.sections.forEach((sec, i) => {
        if (sec.label == null) return out.push({ key: `child-${i}`, label: t("panel.children"), rows: sec.rows });
        const other = (graph.parents.get(sec.rows[0].person.id) ?? []).find((p) => p !== person.id);
        const otherP = other != null ? graph.byId.get(other) : undefined;
        const label = otherP ? t("list.childrenOf", { name: fullName(otherP) }) : t("list.childrenOneParent");
        out.push({ key: `child-${i}`, label: t("spub.childrenN", { label, n: sec.rows.length }), rows: sec.rows });
      });
    } else {
      const sides = new Map<string, Block>();
      for (const r of g.sections.flatMap((x) => x.rows)) {
        const side = sideOf(graph, person.id, r.person.id);
        if (!sides.has(side)) sides.set(side, { key: `sib-${side}`, label: t(`spub.sib.${side}`), rows: [] });
        sides.get(side)!.rows.push(r);
      }
      for (const side of ["full", "paternal", "maternal", "one"]) if (sides.has(side)) out.push(sides.get(side)!);
    }
  }
  return out;
}
