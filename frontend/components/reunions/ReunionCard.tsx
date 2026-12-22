"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Check, ChevronRight, Ellipsis, MapPin, MessageCircle, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useFeedback } from "@/components/ui/Feedback";
import Menu, { MenuItem } from "@/components/ui/Menu";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { event } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { chip, googleCalendarUrl, icsFile, mapsUrl, reunionUrl, whatsappText } from "@/lib/reunion";
import type { Reunion, RsvpStatus } from "@/lib/types";

const MAX_GUESTS = 20;
const GUEST_PAUSE_MS = 600; // one request after the last tap (spec-pages §1.9)

/** The month and day of a reunion, beside its title (09 Task 15). Decorative: the date is written out under the title. */
export function DateChip({ iso }: { iso: string }) {
  const { locale } = useI18n();
  const c = chip(iso, locale);
  return (
    <span className="rn-chip" aria-hidden>
      <span className="rn-chip-m">{c.month}</span>
      <span className="rn-chip-d tnum">{c.day}</span>
    </span>
  );
}

/** One coming reunion: when and where, the answer of the reader with their guests, sharing, the calendar, and who is
 *  coming. Every answer is saved at once; the guest count once the taps pause. */
export default function ReunionCard({
  treeId,
  reunion: r,
  canEdit,
  onChange,
  onEdit,
  onDelete,
}: {
  treeId: number;
  reunion: Reunion;
  canEdit: boolean;
  /** The reunion as the server returned it after an answer (new counts and attendees). */
  onChange: (r: Reunion) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [answer, setAnswer] = useState<RsvpStatus | null>(r.my_rsvp?.status ?? null);
  const [guests, setGuests] = useState(r.my_rsvp?.guests ?? 0);
  const [url, setUrl] = useState("");

  // Requests: each gets a number; an answer that comes back after a newer request was sent is ignored.
  const seq = useRef(0);
  const saved = useRef({ status: r.my_rsvp?.status ?? null, guests: r.my_rsvp?.guests ?? 0 });
  const timer = useRef<number | null>(null);
  const pendingGuests = useRef<number | null>(null);
  const latest = useRef({ treeId, id: r.id, onChange });
  useEffect(() => {
    latest.current = { treeId, id: r.id, onChange };
  });

  useEffect(() => setUrl(reunionUrl(window.location.origin, treeId, r.id)), [treeId, r.id]);

  async function send(status: RsvpStatus, g: number, announce: boolean) {
    const mine = ++seq.current;
    const before = saved.current;
    try {
      const next = await api.rsvp(latest.current.treeId, latest.current.id, { status, guests: status === "yes" ? g : 0 });
      saved.current = { status, guests: status === "yes" ? g : 0 };
      if (mine !== seq.current) return;
      latest.current.onChange(next);
      if (announce) toast({ tone: "success", message: t("reunion.saved") });
    } catch (err) {
      if (mine !== seq.current) return;
      setAnswer(before.status);
      setGuests(before.guests);
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  /** A guest count still waiting for its pause goes out now (before another answer, or when the page goes away). */
  function flush() {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
    const g = pendingGuests.current;
    pendingGuests.current = null;
    if (g != null) void send("yes", g, false);
  }

  useEffect(() => {
    const onHide = () => flush();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choose(status: RsvpStatus) {
    if (status === answer) return;
    flush();
    setAnswer(status);
    void send(status, guests, true);
  }

  function step(by: 1 | -1) {
    const g = Math.min(MAX_GUESTS, Math.max(0, guests + by));
    if (g === guests) return;
    setGuests(g);
    pendingGuests.current = g;
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, GUEST_PAUSE_MS);
  }

  function downloadIcs() {
    const blob = new Blob([icsFile(r, url)], { type: "text/calendar" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `reuni-${r.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  const options = (["yes", "maybe", "no"] as const).map((s) => ({
    value: s as RsvpStatus,
    label: t(`reunion.rsvp.${s}`),
    icon: answer === s ? Check : undefined,
  }));
  const wa = `https://wa.me/?text=${encodeURIComponent(whatsappText(r, url, t("reunion.waCta"), locale))}`;

  return (
    <Card as="article" id={`r${r.id}`} className="rn-card">
      <div className="rn-top">
        <DateChip iso={r.starts_at} />
        <div className="rn-head">
          <h2 className="rn-title">{r.title}</h2>
          <p className="rn-when tnum">{event(r.starts_at, locale)}</p>
          {r.location && (
            <p className="rn-place">
              <MapPin className="icon" aria-hidden />
              <span>
                {r.location}{" "}
                <a href={mapsUrl(r.location)} target="_blank" rel="noopener noreferrer" className="rn-map">{t("reunion.map")}</a>
              </span>
            </p>
          )}
        </div>
        {canEdit && (
          <Menu label={t("reunion.more")} triggerClassName="icon-btn is-48" trigger={<Ellipsis className="icon" aria-hidden />}>
            <MenuItem icon={<Pencil className="icon" aria-hidden />} onSelect={onEdit}>{t("reunion.edit")}</MenuItem>
            <MenuItem icon={<Trash2 className="icon" aria-hidden />} danger onSelect={onDelete}>{t("reunion.delete")}</MenuItem>
          </Menu>
        )}
      </div>

      {r.description && <p className="rn-desc">{r.description}</p>}

      <p className="rn-counts tnum">
        <span className="rn-headcount">{t("reunion.headcount", { n: r.counts.headcount })}</span>
        {" · "}
        <span className="rn-muted">{t("reunion.countLine", { yes: r.counts.yes, maybe: r.counts.maybe, no: r.counts.no })}</span>
      </p>

      <div className="rn-answer">
        <p className="rn-label">{t("reunion.areYouComing")}</p>
        <SegmentedControl<RsvpStatus | "">
          label={t("reunion.yourAnswer")}
          options={options}
          value={answer ?? ""}
          onChange={(v) => v && choose(v)}
        />
        {answer === "yes" && (
          <div className="rn-guests">
            <span>{t("reunion.bringing")}</span>
            <button type="button" className="btn rn-step" aria-label={t("reunion.lessGuests")} title={t("reunion.lessGuests")}
              disabled={guests <= 0} onClick={() => step(-1)}>
              <Minus className="icon" aria-hidden />
            </button>
            <span className="rn-guests-n tnum" aria-live="polite">{guests}</span>
            <button type="button" className="btn rn-step" aria-label={t("reunion.moreGuests")} title={t("reunion.moreGuests")}
              disabled={guests >= MAX_GUESTS} onClick={() => step(1)}>
              <Plus className="icon" aria-hidden />
            </button>
          </div>
        )}
      </div>

      <div className="rn-actions">
        <Button icon={MessageCircle} href={wa}>{t("reunion.whatsapp")}</Button>
        <Menu
          label={t("reunion.calendar")}
          triggerClassName="btn"
          namedByTrigger
          align="start"
          trigger={<><CalendarPlus className="icon" aria-hidden />{t("reunion.calendar")}</>}
        >
          <MenuItem onSelect={() => window.open(googleCalendarUrl(r, url), "_blank", "noopener,noreferrer")}>{t("reunion.google")}</MenuItem>
          <MenuItem onSelect={downloadIcs}>{t("reunion.ics")}</MenuItem>
        </Menu>
      </div>

      {r.attendees.length > 0 && (
        <details className="rn-who">
          <summary>
            <ChevronRight className="icon rn-chevron" aria-hidden />
            <span>{t("reunion.whoComing")} ({r.attendees.length})</span>
          </summary>
          <ul>
            {r.attendees.map((a, i) => (
              <li key={i}>
                <span className="rn-who-name">{a.name}</span>
                <span className="rn-muted tnum">{t(`reunion.rsvp.${a.status}`)}{a.status === "yes" && a.guests ? ` · +${a.guests}` : ""}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
