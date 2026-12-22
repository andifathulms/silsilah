"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Clock, MapPin, MessageCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { dayLong, todayIso } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { milestoneDays, nextHaul, type Haul } from "@/lib/remembrance";
import type { Person } from "@/lib/types";

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Makam": where they rest, with directions for ziarah (07 Task 23.4). */
export function GraveCard({ person }: { person: Person }) {
  const { t } = useI18n();
  if (!person.burial_place && person.burial_lat == null) return null;
  const hasCoords = person.burial_lat != null && person.burial_lng != null;
  const directions = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${person.burial_lat},${person.burial_lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(person.burial_place ?? "")}`;
  return (
    <section className="card prof-card">
      <h2 className="prof-card-title">{t("grave.title")}</h2>
      <p className="prof-text">{[person.burial_place || t("grave.unnamed"), person.burial_plot].filter(Boolean).join(" · ")}</p>
      <div>
        <a className="btn btn-dense" href={directions} target="_blank" rel="noopener noreferrer">
          <MapPin className="icon" aria-hidden />
          {t("grave.directions")}
        </a>
      </div>
    </section>
  );
}

/** "Peringatan" (07 Task 23.5; Profil frame 1): 7 / 40 / 100 / 1000 hari and the haul, for an exact death date. Past
 *  days keep full contrast with a check; the nearest coming one stands under them. "Today" is read after mount. */
export function RemembranceCard({ person }: { person: Person }) {
  const { t, locale } = useI18n();
  const exact = !person.is_living && !!person.death_date && (person.death_date_precision ?? "exact") === "exact";
  const days = useMemo(() => (exact ? milestoneDays(person.death_date!) : []), [exact, person.death_date]);
  const [today, setToday] = useState<string | null>(null);
  const [haul, setHaul] = useState<Haul | null>(null);
  useEffect(() => {
    setToday(todayIso());
    setHaul(exact ? nextHaul(person.death_date!, locale) : null);
  }, [exact, person.death_date, locale]);
  if (!exact) return null;

  const tiles = days.map((d) => ({ day: d.day, iso: toISO(d.date) }));
  const coming = today ? tiles.find((x) => x.iso >= today) : undefined;
  return (
    <section className="card prof-card">
      <h2 className="prof-card-title">{t("remember.title")}</h2>
      <ul className="prof-days">
        {tiles.map((x) => {
          const passed = today != null && x.iso < today;
          return (
            <li key={x.day}>
              <span className="prof-day-n num">{t("remember.day", { n: x.day })}</span>
              {today == null ? null : passed ? (
                <span className="prof-day-when"><Check size={16} aria-hidden /> {t("pp.passed")}</span>
              ) : (
                <span className="prof-day-when num">{dayLong(x.iso, locale)}</span>
              )}
            </li>
          );
        })}
      </ul>
      {today && (coming || haul) && (
        <div className="prof-next">
          <p className="prof-next-label"><Clock size={16} aria-hidden /> {t("pp.next")}</p>
          {coming ? (
            <>
              <p className="prof-next-title num">{t("remember.day", { n: coming.day })}</p>
              <p className="prof-next-line num">{dayLong(coming.iso, locale)}</p>
            </>
          ) : (
            haul && (
              <>
                <p className="prof-next-title num">{t("remember.haul", { n: haul.nth })}</p>
                <p className="prof-next-line num">{t("pp.haulLine", { hijri: haul.hijri, date: dayLong(toISO(haul.date), locale) })}</p>
              </>
            )
          )}
        </div>
      )}
      <p className="prof-note">{t("remember.hint")}</p>
    </section>
  );
}

/**
 * "Kontak" (07 Task 23.3): WhatsApp and e-mail of a living, claimed person. The claimant edits them in place and picks
 * who sees them; everyone else sees what the server allows.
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
    <section className="card prof-card">
      <div className="prof-card-head">
        <h2 className="prof-card-title">{t("contact.title")}</h2>
        {isSelf && !editing && <Button variant="text" size={40} onClick={() => setEditing(true)}>{t("contact.edit")}</Button>}
      </div>
      {editing ? (
        <form className="prof-form" onSubmit={save}>
          <Field label={t("contact.phone")}>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0812…" />
          </Field>
          <Field label={t("contact.email")}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label={t("contact.visibility")}>
            <Select value={visibility} onChange={(e) => setVisibility(e.target.value as typeof visibility)}>
              <option value="members">{t("contact.vis.members")}</option>
              <option value="admin">{t("contact.vis.admin")}</option>
              <option value="nobody">{t("contact.vis.nobody")}</option>
            </Select>
          </Field>
          <div className="prof-actions">
            <Button onClick={() => setEditing(false)}>{t("common.cancel")}</Button>
            <Button variant="filled" type="submit" loading={busy}>{t("common.save")}</Button>
          </div>
        </form>
      ) : (
        <>
          {person.phone && (
            <div className="prof-contact">
              <p className="prof-text num">{person.phone}</p>
              <div className="prof-actions">
                <a className="btn btn-dense" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="icon" aria-hidden />
                  {t("pp.waSend")}
                </a>
                <Button variant="text" size={40} onClick={() => void copy(person.phone!)}>{t("contact.copy")}</Button>
              </div>
            </div>
          )}
          {person.contact_email && (
            <p className="prof-text">
              <a href={`mailto:${person.contact_email}`}>{person.contact_email}</a>
            </p>
          )}
          {isSelf && !person.phone && !person.contact_email && <p className="prof-text is-muted">{t("contact.none")}</p>}
          {isSelf && person.contact_visibility && (
            <p className="prof-note">{t("contact.visibility")}: {t(`contact.vis.${person.contact_visibility}`)}</p>
          )}
        </>
      )}
    </section>
  );
}
