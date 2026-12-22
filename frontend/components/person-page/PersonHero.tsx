"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Clock, Ellipsis, Lock, Network, Pencil, User } from "lucide-react";
import { ClaimLine } from "@/components/proposals/ClaimStrip";
import Button from "@/components/ui/Button";
import Menu from "@/components/ui/Menu";
import { lifeLine } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person, Tree } from "@/lib/types";
import FactsList, { type FactRow } from "./FactsList";

/** Title words that initials skip (DECISIONS §4.8): "H. Bapak Rahman" → "BR", "Hj. Ibu Siti" → "IS". */
const TITLE = /^(h|hj|dr|drs|ir|prof|kh|alm|almh|r|rr|tn|ny|nn)\.$/i;
export function heroInitials(name: string): string {
  const words = name.split(",")[0].trim().split(/\s+/).filter((w) => w && !TITLE.test(w));
  if (!words.length) return "?";
  return (words[0].charAt(0) + (words.length > 1 ? words[words.length - 1].charAt(0) : "")).toUpperCase();
}

export interface HeroAction {
  label: string;
  hint?: string;
  onClick: () => void;
}

export interface PersonHeroProps {
  tree: Tree;
  person: Person;
  photoUrl: string | null;
  /** "Kakek Anda", "Ini Anda", or null. */
  chip: string | null;
  rows: FactRow[];
  /** The one filled button, or none (no write right at all). */
  primary: HeroAction | null;
  /** The outline "Ganti foto" (desktop); on the phone the page puts it in `menu`. */
  photoButton: React.ReactNode;
  /** The ⋯ menu's items. */
  menu: React.ReactNode;
  pending: number;
  onSeePending: () => void;
  desktop: boolean;
  onChanged: () => void | Promise<void>;
}

/** The person page's hero (07 Task 22.3-22.4; Profil frames 1 and 5): the aside from 1024, the top of the page below. */
export default function PersonHero({ tree, person, photoUrl, chip, rows, primary, photoButton, menu, pending, onSeePending, desktop, onChanged }: PersonHeroProps) {
  const { t, locale } = useI18n();
  const name = fullName(person);
  const factsId = useId();
  const [open, setOpen] = useState(false);
  const life = lifeLine(person, locale).split(" · ");
  // The aside stays in view only while it is shorter than the window (07 Task 22.2).
  const aside = useRef<HTMLElement>(null);
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    const el = aside.current;
    if (!desktop || !el) return;
    const fit = () => setSticky(el.offsetHeight + 88 <= window.innerHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [desktop]);

  const photo = photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="prof-photo" src={photoUrl} alt={t("pp.photoAlt", { name })} />
  ) : (
    <span className="prof-photo is-empty" role="img" aria-label={t("pp.noPhoto", { name })}>
      <span aria-hidden>{heroInitials(person.name)}</span>
    </span>
  );
  const who = (
    <div className="prof-who">
      <h1 className="h1 prof-name">{name}</h1>
      {person.nickname && <p className="prof-nick">“{person.nickname}”</p>}
      <p className="prof-life num">
        {life.map((part, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className="prof-nb">{i < life.length - 1 ? `${part} ·` : part}</span>
          </span>
        ))}
      </p>
      {chip && (
        <p className="prof-chip">
          <User size={16} aria-hidden />
          {chip}
        </p>
      )}
    </div>
  );
  const lock = person._private_redacted && (
    <p className="prof-lock">
      <Lock size={16} aria-hidden />
      {t("pp.lockLine")}
    </p>
  );
  const action = primary && (
    <div className="prof-primary">
      <Button variant="filled" size={desktop ? 48 : 56} icon={Pencil} fullWidth onClick={primary.onClick}>{primary.label}</Button>
      {primary.hint && <p className="prof-hint">{primary.hint}</p>}
    </div>
  );
  const more = (
    <div className="prof-more">
      <Button href={`/trees/${tree.id}?p=${person.id}`} icon={Network}>{t("person.viewInTree")}</Button>
      <Menu label={t("pp.more", { name })} triggerClassName="icon-btn" trigger={<Ellipsis className="icon" aria-hidden />}>
        {menu}
      </Menu>
    </div>
  );
  const pendingBox = pending > 0 && (
    <div className="prof-pending">
      <Clock size={20} aria-hidden />
      <p>{pending === 1 ? t("pp.pendingOne") : t("pp.pending", { n: pending })}</p>
      <Button variant="text" size={40} onClick={onSeePending}>{t("pp.see")}</Button>
    </div>
  );
  // Someone not identified yet can't be claimed: no "Ini saya?".
  const claim = person.is_placeholder ? null : <ClaimLine treeId={tree.id} tree={tree} person={person} onChanged={onChanged} />;

  if (desktop) {
    return (
      <aside ref={aside} className={`card prof-hero${sticky ? " is-sticky" : ""}`} aria-label={name}>
        {photo}
        {photoButton}
        {who}
        {lock}
        {claim}
        <hr className="prof-rule" />
        <FactsList rows={rows} />
        <hr className="prof-rule" />
        {action}
        {more}
        {pendingBox}
      </aside>
    );
  }
  return (
    <section className="prof-hero is-phone" aria-label={name}>
      <div className="prof-top">
        {photo}
        {who}
      </div>
      {lock}
      {claim}
      {action}
      {more}
      {pendingBox}
      {rows.length > 0 && (
        <>
          <Button fullWidth iconEnd={ChevronDown} aria-expanded={open} aria-controls={factsId} onClick={() => setOpen((v) => !v)}>
            {t("pp.allDetails", { n: rows.length })}
          </Button>
          <div id={factsId} className="prof-facts-wrap" hidden={!open}>
            <FactsList rows={rows} />
          </div>
        </>
      )}
    </section>
  );
}
