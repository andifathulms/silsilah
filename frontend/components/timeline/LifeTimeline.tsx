"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { LifeEvent, LifeEventType, Person } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { formatDate } from "@/lib/people";
import { useFeedback } from "@/components/ui/Feedback";
import {
  Baby, Briefcase, Flower2, GraduationCap, Heart, Home, Landmark, Lock, MapPin, Medal, Plane, Plus, Star, Trash2,
} from "lucide-react";

const ICON_PROPS = { size: 16, strokeWidth: 1.75 };
const EVENT_ICON: Record<LifeEventType, React.ReactNode> = {
  birth: <Baby {...ICON_PROPS} />,
  marriage: <Heart {...ICON_PROPS} />,
  death: <Flower2 {...ICON_PROPS} />,
  education: <GraduationCap {...ICON_PROPS} />,
  career: <Briefcase {...ICON_PROPS} />,
  residence: <Home {...ICON_PROPS} />,
  immigration: <Plane {...ICON_PROPS} />,
  military: <Medal {...ICON_PROPS} />,
  religious: <Landmark {...ICON_PROPS} />,
  other: <Star {...ICON_PROPS} />,
};

interface Props {
  treeId: number;
  person: Person;
  canEdit: boolean;
  redacted?: boolean;
}

/**
 * Auto-composes a life timeline: the person's birth and death from their core
 * fields, plus any custom LifeEvents — all sorted chronologically.
 */
export default function LifeTimeline({ treeId, person, canEdit, redacted }: Props) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [events, setEvents] = useState<LifeEvent[]>([]);
  const [adding, setAdding] = useState(false);

  async function load() {
    try {
      setEvents(await api.listEvents(treeId, person.id));
    } catch {
      setEvents([]);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId, person.id]);

  // Merge implicit birth/death with explicit events, sorted by date.
  type Row = { key: string; icon: React.ReactNode; label: string; date: string | null; place?: string; description?: string; id?: number };
  const rows: Row[] = [];
  if (person.birth_date)
    rows.push({ key: "b", icon: EVENT_ICON.birth, label: t("timeline.born"), date: person.birth_date });
  for (const e of events)
    rows.push({
      key: `e${e.id}`,
      icon: EVENT_ICON[e.type],
      label: e.title || t(`event.${e.type}`),
      date: e.date,
      place: e.place,
      description: e.description,
      id: e.id,
    });
  if (person.death_date)
    rows.push({ key: "d", icon: EVENT_ICON.death, label: t("timeline.died"), date: person.death_date });

  rows.sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));

  async function remove(id: number) {
    // Reversible: delete now, re-create on Undo (events carry no history).
    const ev = events.find((e) => e.id === id);
    await api.deleteEvent(treeId, person.id, id);
    await load();
    toast({
      message: t("feedback.eventDeleted", { title: ev?.title || t(`event.${ev?.type ?? "other"}`) }),
      action: ev
        ? {
            label: t("common.undo"),
            onAction: async () => {
              await api.createEvent(treeId, person.id, {
                type: ev.type,
                title: ev.title,
                date: ev.date,
                place: ev.place,
                description: ev.description,
              });
              await load();
            },
          }
        : undefined,
    });
  }

  return (
    <div>
      {redacted && (
        <p className="legacy-note"><Lock size={15} /> {t("timeline.privacyHidden")}</p>
      )}

      {rows.length === 0 ? (
        <p className="muted mb-0">{t("timeline.none")}</p>
      ) : (
        <div className="lifeline">
          {rows.map((r) => (
            <div key={r.key} className="lifeline-item">
              <div className="lifeline-icon">{r.icon}</div>
              <div className="lifeline-body">
                <div className="row spread gap-sm">
                  <strong>{r.label}</strong>
                  <time className="muted text-sm nowrap">
                    {r.date ? formatDate(r.date, locale) : ""}
                  </time>
                </div>
                {r.place && <div className="muted text-sm row gap-xs"><MapPin size={13} /> {r.place}</div>}
                {r.description && <div className="lifeline-desc">{r.description}</div>}
              </div>
              {canEdit && r.id != null && (
                <button className="icon-btn sm ghost" onClick={() => remove(r.id!)} title={t("common.delete")} aria-label={t("common.delete")}>
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canEdit && (
        adding ? (
          <EventForm
            onCancel={() => setAdding(false)}
            onSave={async (body) => {
              await api.createEvent(treeId, person.id, body);
              setAdding(false);
              await load();
            }}
          />
        ) : (
          <button className="form-gap" onClick={() => setAdding(true)}>
            <Plus size={16} /> {t("timeline.add")}
          </button>
        )
      )}
    </div>
  );
}

function EventForm({
  onSave,
  onCancel,
}: {
  onSave: (body: Partial<LifeEvent>) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [type, setType] = useState<LifeEventType>("residence");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await onSave({ type, title, date: date || null, place, description });
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="upload-box">
      <div className="field-row field">
        <select value={type} onChange={(e) => setType(e.target.value as LifeEventType)} aria-label={t("timeline.typeLabel")}>
          {(Object.keys(EVENT_ICON) as LifeEventType[]).map((k) => (
            <option key={k} value={k}>{t(`event.${k}`)}</option>
          ))}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t("timeline.dateLabel")} />
      </div>
      <div className="field">
        <input placeholder={t("timeline.titlePh")} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <input placeholder={t("timeline.placePh")} value={place} onChange={(e) => setPlace(e.target.value)} />
      </div>
      <div className="field">
        <textarea rows={2} placeholder={t("timeline.notesPh")} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="row">
        <button className="primary" type="submit" disabled={busy}>{busy ? t("common.saving") : t("timeline.addEvent")}</button>
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
      </div>
    </form>
  );
}

