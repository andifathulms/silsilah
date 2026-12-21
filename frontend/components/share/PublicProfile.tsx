"use client";

import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Lock, X } from "lucide-react";
import { mediaUrl } from "@/lib/api-base";
import type { Person, PublicPerson } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { formatPersonDate, fullName, genderClass, initials, lifespan } from "@/lib/people";
import { familyTitle } from "@/lib/family-title";
import { birthPosition, lifeMoments, relativesOf, type ShareGraph } from "@/lib/share-family";
import WhatsAppGlyph from "./WhatsAppGlyph";

interface Props {
  person: PublicPerson;
  graph: ShareGraph;
  treeName: string;
  /** Link to this person on the share page (`?p=<id>`). */
  personUrl: string;
  /** Staff support view: no "share this profile". */
  noShare?: boolean;
  onSelect: (id: number) => void;
  /** "How am I related?" card, rendered under the family. */
  kinship?: React.ReactNode;
}

/** Read-only profile for a share-link visitor. No edit, comment or claim. */
export default function PublicProfile({ person, graph, treeName, personUrl, onSelect, kinship, noShare }: Props) {
  const { t, locale } = useI18n();
  const [copied, setCopied] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const g = genderClass(person.gender);
  const photo = mediaUrl(person.photo);
  const rel = relativesOf(graph, person.id);
  const pos = birthPosition(graph, person.id);
  const moments = lifeMoments(graph, person.id);
  const born = formatPersonDate(person.birth_date, person.birth_date_precision, locale);
  const died = formatPersonDate(person.death_date, person.death_date_precision, locale);
  const span = lifespan(person);
  const siblings = [...rel.siblingsFull, ...rel.siblingsHalf];

  useEffect(() => setLightbox(null), [person.id]);

  const sub = [
    pos ? t("spub.birthPos", { n: pos.n, of: pos.of }) : "",
    person.birth_place || person.origin_place || "",
  ].filter(Boolean);

  async function copy() {
    try {
      await navigator.clipboard.writeText(personUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt(t("sharebtn.copy"), personUrl);
    }
  }
  const wa = `https://wa.me/?text=${encodeURIComponent(
    t("spub.waText", { name: fullName(person), familyTitle: familyTitle(treeName, locale), url: personUrl })
  )}`;

  return (
    <article className="sp">
      <header className={`sp-head ${person.is_living ? "living" : "deceased"}`}>
        <div className={`sp-portrait ${g}${photo ? " has-photo" : ""}`}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" />
          ) : (
            <span aria-hidden>{initials(person.name)}</span>
          )}
        </div>
        <div className="sp-id">
          <h2 className="sp-name">{fullName(person)}</h2>
          {person.nickname && <div className="sp-nick">&ldquo;{person.nickname}&rdquo;</div>}
          <div className="sp-life num">{span || (person.is_living ? t("spub.living") : "")}</div>
          {sub.length > 0 && <div className="sp-sub">{sub.join(" · ")}</div>}
        </div>
      </header>

      {moments.length >= 2 && (
        <ol className="sp-timeline" aria-label={t("spub.timeline")}>
          {moments.map((m) => (
            <li key={m.kind}>
              <b className="num">{m.year}</b>
              <span>{t(`spub.moment.${m.kind}`)}</span>
            </li>
          ))}
        </ol>
      )}

      {person._private_redacted && (
        <p className="sp-private"><Lock size={14} /> {t("spub.private")}</p>
      )}

      {(born || died || person.burial_place || person.origin_place || person.marga) && (
        <dl className="sp-facts">
          {born && (<><dt>{t("spub.born")}</dt><dd>{[born, person.birth_place].filter(Boolean).join(", ")}</dd></>)}
          {died && (<><dt>{t("spub.died")}</dt><dd>{[died, person.death_place].filter(Boolean).join(", ")}</dd></>)}
          {person.burial_place && (
            <><dt>{t("spub.burial")}</dt><dd>{[person.burial_place, person.burial_plot].filter(Boolean).join(", ")}</dd></>
          )}
          {person.origin_place && (<><dt>{t("spub.origin")}</dt><dd>{person.origin_place}</dd></>)}
          {person.marga && (<><dt>{t("spub.marga")}</dt><dd>{person.marga}</dd></>)}
        </dl>
      )}

      <div className="sp-family">
        <FamilyRow label={t("panel.parents")} people={rel.parents} onSelect={onSelect} />
        <FamilyRow label={t("panel.spouses")} people={rel.spouses} onSelect={onSelect} />
        <FamilyRow label={t("panel.children")} people={rel.children} onSelect={onSelect} />
        <FamilyRow label={t("spub.siblings")} people={siblings} onSelect={onSelect} />
      </div>

      {kinship}

      {person.notes && <p className="sp-notes prewrap">{person.notes}</p>}

      {person.media.length > 0 && (
        <section className="sp-photos" aria-label={t("spub.photos")}>
          <div className="sp-label">{t("spub.photos")}</div>
          <div className="sp-grid">
            {person.media.map((m, i) => (
              <button key={m.id} type="button" className="sp-thumb" onClick={() => setLightbox(i)} aria-label={m.caption || t("spub.photo", { n: i + 1 })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m.image) ?? ""} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </section>
      )}

      {!noShare && <div className="sp-share">
        <div className="sp-label">{t("spub.shareThis")}</div>
        <div className="sp-share-row">
          <button type="button" onClick={copy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? t("sharebtn.copied") : t("sharebtn.copy")}
          </button>
          <a className="btn primary" href={wa} target="_blank" rel="noopener noreferrer">
            <WhatsAppGlyph size={15} /> WhatsApp
          </a>
        </div>
      </div>}

      {lightbox != null && person.media[lightbox] && (
        <Lightbox
          items={person.media}
          index={lightbox}
          onIndex={setLightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </article>
  );
}

function FamilyRow({ label, people, onSelect }: { label: string; people: Person[]; onSelect: (id: number) => void }) {
  if (!people.length) return null;
  return (
    <div className="sp-row">
      <div className="sp-label">{label}</div>
      <div className="sp-chips">
        {people.map((p) => {
          const photo = mediaUrl(p.photo);
          return (
            <button key={p.id} type="button" className="sp-chip" onClick={() => onSelect(p.id)}>
              <span className={`sp-chip-av ${genderClass(p.gender)}${p.is_living ? "" : " deceased"}`}>
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="" />
                ) : (
                  initials(p.name)
                )}
              </span>
              <span className="truncate">{p.nickname || p.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Lightbox({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: PublicPerson["media"];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const item = items[index];
  const many = items.length > 1;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && many) onIndex((index + 1) % items.length);
      else if (e.key === "ArrowLeft" && many) onIndex((index - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, many, onClose, onIndex]);

  return (
    <div className="sp-lightbox" role="dialog" aria-modal="true" aria-label={item.caption || t("spub.photos")} onClick={onClose}>
      <button type="button" className="sp-lb-close icon-btn" onClick={onClose} aria-label={t("spub.close")}>
        <X size={20} />
      </button>
      <figure onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl(item.image) ?? ""} alt={item.caption || ""} />
        {(item.caption || many) && (
          <figcaption>
            {item.caption}
            {many && <span className="num"> · {index + 1}/{items.length}</span>}
          </figcaption>
        )}
      </figure>
      {many && (
        <>
          <button type="button" className="sp-lb-nav prev icon-btn" aria-label={t("spub.prev")}
            onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + items.length) % items.length); }}>
            <ChevronLeft size={22} />
          </button>
          <button type="button" className="sp-lb-nav next icon-btn" aria-label={t("spub.next")}
            onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % items.length); }}>
            <ChevronRight size={22} />
          </button>
        </>
      )}
    </div>
  );
}
