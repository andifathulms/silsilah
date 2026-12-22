"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase, Ellipsis, Flower2, GraduationCap, Heart, Home, Landmark, Lock, Medal, Plane, Plus, Star, Users, type LucideIcon,
} from "lucide-react";
import { longDay } from "@/components/person-page/FactsList";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select, Textarea } from "@/components/ui/Field";
import Menu, { MenuItem } from "@/components/ui/Menu";
import Tag from "@/components/ui/Tag";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { api } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { lifeEvents, type LifeKind, type LifeRow } from "@/lib/life-events";
import type { LifeEvent, LifeEventType, Person, Relationship } from "@/lib/types";

const ICON: Record<LifeKind, LucideIcon> = {
  birth: Star,
  marriage: Heart,
  child: Users,
  death: Flower2,
  education: GraduationCap,
  career: Briefcase,
  residence: Home,
  immigration: Plane,
  military: Medal,
  religious: Landmark,
  other: Star,
};
const TYPES: LifeEventType[] = ["birth", "marriage", "death", "education", "career", "residence", "immigration", "military", "religious", "other"];

interface Props {
  treeId: number;
  person: Person;
  /** The loaded graph (the server already hid what this reader may not see). */
  people: Person[];
  relationships: Relationship[];
  canEdit: boolean;
  redacted?: boolean;
}

/** Lini masa (07 Task 25; Profil frame 3): what the tree already knows, with its date precision, then the family's own
 *  events. */
export default function LifeTimeline({ treeId, person, people, relationships, canEdit, redacted }: Props) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const [events, setEvents] = useState<LifeEvent[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    setError(null);
    api.listEvents(treeId, person.id).then(setEvents, setError);
  }, [treeId, person.id]);
  useEffect(load, [load]);

  const rows = useMemo(() => (events ? lifeEvents(person, people, relationships, events) : []), [events, person, people, relationships]);
  const titleOf = (r: LifeRow) => (typeof r.title === "string" ? r.title : t(r.title.key, r.title.vars));

  async function remove(id: number) {
    const ev = events?.find((e) => e.id === id);
    try {
      await api.deleteEvent(treeId, person.id, id);
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
      return;
    }
    load();
    toast({
      message: t("feedback.eventDeleted", { title: ev?.title || t(`event.${ev?.type ?? "other"}`) }),
      action: ev
        ? {
            label: t("common.undo"),
            onAction: async () => {
              await api.createEvent(treeId, person.id, { type: ev.type, title: ev.title, date: ev.date, place: ev.place, description: ev.description });
              load();
            },
          }
        : undefined,
    });
  }

  if (error) return <ErrorState level="section" error={error} onRetry={load} />;
  if (!events)
    return (
      <SkeletonScreen>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={56} />
        ))}
      </SkeletonScreen>
    );

  const manual = events.length > 0;
  const add = canEdit && (
    <div>
      <Button icon={Plus} onClick={() => setAdding(true)}>{t("life.add")}</Button>
    </div>
  );
  return (
    <div className="prof-timeline">
      {redacted && (
        <p className="prof-lock-row"><Lock size={16} aria-hidden /> {t("timeline.privacyHidden")}</p>
      )}
      {rows.length > 0 && (
        <ol className="prof-line">
          {rows.map((r) => {
            const Icon = ICON[r.kind] ?? Star;
            const title = titleOf(r);
            const when = [r.date ? longDay(r.date, r.precision, locale) : "", r.place].filter(Boolean).join(" · ");
            return (
              <li key={r.key} className="prof-step">
                <span className="prof-step-icon"><Icon size={20} aria-hidden /></span>
                <div className="prof-step-body">
                  <p className="prof-step-title">
                    {title}
                    {r.auto && (
                      <>
                        {" "}
                        <Tag>{t("life.auto")}</Tag>
                      </>
                    )}
                  </p>
                  {when && <p className="prof-step-when num">{when}</p>}
                  {r.description && <p className="prof-text">{r.description}</p>}
                </div>
                {canEdit && r.eventId != null && (
                  <Menu label={t("life.rowMenu", { title })} triggerClassName="icon-btn" trigger={<Ellipsis className="icon" aria-hidden />}>
                    <MenuItem danger onSelect={() => void remove(r.eventId!)}>{t("life.delete")}</MenuItem>
                  </Menu>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {manual ? (
        add
      ) : (
        <section className="card prof-card">
          <p className="prof-answer">{t("life.noneTitle")}</p>
          <p className="prof-text">{t("life.noneBody")}</p>
          {add}
        </section>
      )}
      {canEdit && (
        <EventDialog
          open={adding}
          onClose={() => setAdding(false)}
          onSave={async (body) => {
            await api.createEvent(treeId, person.id, body);
            setAdding(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function EventDialog({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (body: Partial<LifeEvent>) => Promise<void> }) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [type, setType] = useState<LifeEventType>("residence");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("");
  const [description, setDescription] = useState("");
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);

  function reset() {
    setType("residence");
    setTitle("");
    setDate("");
    setPlace("");
    setDescription("");
    setMissing(false);
  }
  const close = () => {
    reset();
    onClose();
  };

  async function submit() {
    if (!title.trim() && !date) {
      setMissing(true);
      return;
    }
    setBusy(true);
    try {
      await onSave({ type, title: title.trim(), date: date || null, place, description });
      reset();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={t("life.add")}
      width={560}
      isDirty={() => !!(title || date || place || description)}
      footer={
        <>
          <Button onClick={close}>{t("common.cancel")}</Button>
          <Button variant="filled" loading={busy} onClick={() => void submit()}>{t("life.add")}</Button>
        </>
      }
    >
      <div className="prof-form">
        <Field label={t("timeline.typeLabel")}>
          <Select value={type} onChange={(e) => setType(e.target.value as LifeEventType)}>
            {TYPES.map((k) => (
              <option key={k} value={k}>{t(`event.${k}`)}</option>
            ))}
          </Select>
        </Field>
        <Field label={t("life.date")}>
          <Input type="date" value={date} onChange={(e) => { setDate(e.target.value); setMissing(false); }} />
        </Field>
        <Field label={t("life.title")} error={missing ? t("life.needOne") : undefined}>
          <Input value={title} placeholder={t("life.titlePh")} onChange={(e) => { setTitle(e.target.value); setMissing(false); }} />
        </Field>
        <Field label={t("life.place")}>
          <Input value={place} onChange={(e) => setPlace(e.target.value)} />
        </Field>
        <Field label={t("life.notes")}>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}
