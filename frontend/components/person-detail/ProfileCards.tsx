"use client";

import { useId, useMemo, useState } from "react";
import { Copy, MapPin, Navigation } from "lucide-react";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatDate } from "@/lib/people";
import { milestoneDays, nextHaul } from "@/lib/remembrance";
import type { Person } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Where they rest, with a directions link for ziarah. */
export function GraveCard({ person }: { person: Person }) {
  const { t } = useI18n();
  if (!person.burial_place && person.burial_lat == null) return null;
  const hasCoords = person.burial_lat != null && person.burial_lng != null;
  const directions = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${person.burial_lat},${person.burial_lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(person.burial_place ?? "")}`;
  return (
    <section className="card">
      <h2 className="card-title">{t("grave.title")}</h2>
      <p className="grave-line">
        <MapPin size={16} aria-hidden />
        <span>
          <span className="strong">{person.burial_place || t("grave.unnamed")}</span>
          {person.burial_plot && <span className="muted"> · {person.burial_plot}</span>}
        </span>
      </p>
      <a className="btn sm" href={directions} target="_blank" rel="noopener noreferrer">
        <Navigation size={14} /> {t("grave.directions")}
      </a>
    </section>
  );
}

/** 7 / 40 / 100 / 1000 hari and the next haul, for a death with an exact date. */
export function RemembranceCard({ person }: { person: Person }) {
  const { t, locale } = useI18n();
  const exact = !!person.death_date && (person.death_date_precision ?? "exact") === "exact";
  const days = useMemo(() => (exact ? milestoneDays(person.death_date!) : []), [exact, person.death_date]);
  const haul = useMemo(() => (exact ? nextHaul(person.death_date!, locale) : null), [exact, person.death_date, locale]);
  if (person.is_living || !exact) return null;
  const today = toISO(new Date());
  return (
    <section className="card">
      <h2 className="card-title">{t("remember.title")}</h2>
      {haul && (
        <p className="remember-haul">
          <span className="strong">{t("remember.haul", { n: haul.nth })}</span> · {haul.hijri}{" "}
          <span className="muted">(≈ {formatDate(toISO(haul.date), locale)})</span>
        </p>
      )}
      <ul className="remember-days">
        {days.map((d) => {
          const iso = toISO(d.date);
          return (
            <li key={d.day} className={iso < today ? "past" : ""}>
              <span className="remember-n num">{t("remember.day", { n: d.day })}</span>
              <span className="num">{formatDate(iso, locale)}</span>
            </li>
          );
        })}
      </ul>
      <p className="hint mb-0">{t("remember.hint")}</p>
    </section>
  );
}

/**
 * WhatsApp / email for a living, claimed person. The claimant edits them
 * and picks who sees them; everyone else sees what the server allows.
 */
export function ContactCard({
  treeId,
  person,
  isSelf,
  onChanged,
}: {
  treeId: number;
  person: Person;
  isSelf: boolean;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState(person.phone ?? "");
  const [email, setEmail] = useState(person.contact_email ?? "");
  const [visibility, setVisibility] = useState(person.contact_visibility ?? "members");
  const [busy, setBusy] = useState(false);

  if (!person.claimed_by) return null;
  if (!isSelf && !person.phone && !person.contact_email) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.updateContact(treeId, person.id, { phone: phone.trim(), contact_email: email.trim(), contact_visibility: visibility });
      setEditing(false);
      onChanged();
      toast({ tone: "success", message: t("feedback.saved") });
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast({ message: t("contact.copied") });
    } catch {
      /* the number stays selectable */
    }
  }

  const wa = person.phone ? person.phone.replace(/\D/g, "").replace(/^0/, "62") : "";

  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">{t("contact.title")}</h2>
        {isSelf && !editing && (
          <button className="ghost sm" onClick={() => setEditing(true)}>{t("contact.edit")}</button>
        )}
      </div>
      {editing ? (
        <form onSubmit={save}>
          <div className="field">
            <label htmlFor={`${uid}-phone`}>{t("contact.phone")}</label>
            <input id={`${uid}-phone`} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0812…" />
          </div>
          <div className="field">
            <label htmlFor={`${uid}-email`}>{t("contact.email")}</label>
            <input id={`${uid}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${uid}-vis`}>{t("contact.visibility")}</label>
            <select id={`${uid}-vis`} value={visibility} onChange={(e) => setVisibility(e.target.value as typeof visibility)}>
              <option value="members">{t("contact.vis.members")}</option>
              <option value="admin">{t("contact.vis.admin")}</option>
              <option value="nobody">{t("contact.vis.nobody")}</option>
            </select>
          </div>
          <div className="form-actions">
            <button type="button" onClick={() => setEditing(false)}>{t("common.cancel")}</button>
            <button className="primary" type="submit" disabled={busy}>{busy ? t("common.saving") : t("common.save")}</button>
          </div>
        </form>
      ) : (
        <dl className="pd-facts">
          {person.phone && (
            <>
              <dt>WhatsApp</dt>
              <dd className="contact-row">
                <span className="num selectable">{person.phone}</span>
                <a className="link-btn" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">{t("contact.chat")}</a>
                <button type="button" className="icon-btn sm ghost" onClick={() => copy(person.phone!)} aria-label={t("contact.copy")} title={t("contact.copy")}>
                  <Copy size={13} />
                </button>
              </dd>
            </>
          )}
          {person.contact_email && (
            <>
              <dt>{t("contact.email")}</dt>
              <dd className="selectable">{person.contact_email}</dd>
            </>
          )}
          {isSelf && !person.phone && !person.contact_email && <dd className="muted">{t("contact.none")}</dd>}
          {isSelf && person.contact_visibility && (
            <>
              <dt>{t("contact.visibility")}</dt>
              <dd>{t(`contact.vis.${person.contact_visibility}`)}</dd>
            </>
          )}
        </dl>
      )}
    </section>
  );
}
