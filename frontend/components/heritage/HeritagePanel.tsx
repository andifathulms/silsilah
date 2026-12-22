"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Ellipsis, Gem, Lock, Mic, Plus, UtensilsCrossed } from "lucide-react";
import LockedFeature from "@/components/billing/LockedFeature";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Textarea } from "@/components/ui/Field";
import Menu, { MenuItem } from "@/components/ui/Menu";
import RadioCardGroup from "@/components/ui/RadioCard";
import Tag from "@/components/ui/Tag";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { api, isPlanLimit, mediaUrl } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { HeritageItem } from "@/lib/types";
import AudioPlayer from "./AudioPlayer";
import VoiceRecorder, { canRecord } from "./VoiceRecorder";

type Kind = HeritageItem["kind"];
const KINDS: Kind[] = ["recording", "story", "recipe", "heirloom"];
const ICONS = { recording: Mic, story: BookOpen, recipe: UtensilsCrossed, heirloom: Gem } as const;
const LONG = 320;

/** Warisan keluarga (07 Task 26.2; Profil frame 4): an elder's voice, the stories, the recipes and the heirlooms. */
export default function HeritagePanel({
  treeId,
  personId,
  personName,
  canAdd,
  redacted,
  filesLocked,
  owner,
}: {
  treeId: number;
  personId: number;
  personName: string;
  canAdd: boolean;
  redacted?: boolean;
  /** No gallery on this plan: stories and recipes as text, no files. */
  filesLocked?: boolean;
  owner?: boolean;
}) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const [items, setItems] = useState<HeritageItem[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [adding, setAdding] = useState(false);
  const [openIds, setOpenIds] = useState<number[]>([]);

  const load = useCallback(() => {
    setError(null);
    api.listHeritage(treeId, personId).then(setItems, setError);
  }, [treeId, personId]);
  useEffect(load, [load]);

  async function remove(item: HeritageItem) {
    const ok = await confirm({
      title: t("heritage.deleteTitle", { title: item.title }),
      body: t("heritage.deleteBody"),
      confirmLabel: t("heritage.delete"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteHeritage(treeId, personId, item.id);
      load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  if (error) return <ErrorState level="section" error={error} onRetry={load} />;
  if (!items)
    return (
      <SkeletonScreen>
        <div className="card"><Skeleton height={96} /></div>
      </SkeletonScreen>
    );

  const add = canAdd && (
    <div>
      <Button icon={Plus} onClick={() => setAdding(true)}>{t("heritage.add")}</Button>
    </div>
  );
  return (
    <div className="prof-heritage">
      {redacted && (
        <p className="prof-lock-row"><Lock size={16} aria-hidden /> {t("heritage.private")}</p>
      )}
      {items.length === 0 ? (
        <div className="card prof-card">
          <p className="prof-answer">{t("mem.heritageEmptyTitle")}</p>
          <p className="prof-text">{t("mem.heritageEmptyBody", { name: personName })}</p>
          {add}
        </div>
      ) : (
        <>
          {items.map((item) => {
            const long = item.body.length > LONG || item.body.split("\n").length > 6;
            const opened = openIds.includes(item.id);
            const who = item.created_by_ref?.name || item.created_by_username;
            const when = item.date ? dayLong(item.date, locale) : dayLong(item.created_at.slice(0, 10), locale);
            const by = who ? t(item.kind === "recording" ? "mem.recordedBy" : "mem.writtenBy", { name: who }) : "";
            return (
              <article key={item.id} className="card prof-card prof-item">
                <div className="prof-card-head">
                  <Tag>{t(`heritage.kind.${item.kind}`)}</Tag>
                  {canAdd && (
                    <Menu label={t("mem.itemMenu", { title: item.title })} triggerClassName="icon-btn" trigger={<Ellipsis className="icon" aria-hidden />}>
                      <MenuItem danger onSelect={() => void remove(item)}>{t("heritage.delete")}</MenuItem>
                    </Menu>
                  )}
                </div>
                <h3 className="prof-card-title">{item.title}</h3>
                {item.file && item.file_kind === "image" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="prof-item-img" src={mediaUrl(item.file) ?? undefined} alt={item.title} loading="lazy" />
                )}
                {item.file && item.file_kind === "audio" && <AudioPlayer src={mediaUrl(item.file) ?? ""} label={item.title} />}
                {item.body && (
                  <>
                    <p className={`prof-text prof-item-body${long && !opened ? " is-clamped" : ""}`}>{item.body}</p>
                    {long && !opened && (
                      <div>
                        <Button variant="text" size={40} onClick={() => setOpenIds((ids) => [...ids, item.id])}>{t("mem.more")}</Button>
                      </div>
                    )}
                  </>
                )}
                <p className="prof-note">{[by, when].filter(Boolean).join(" · ")}</p>
              </article>
            );
          })}
          {add}
        </>
      )}
      {canAdd && (
        <HeritageDialog
          open={adding}
          onClose={() => setAdding(false)}
          filesLocked={!!filesLocked}
          owner={owner}
          onSave={async (body, file) => {
            await api.createHeritage(treeId, personId, body, file);
            setAdding(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function HeritageDialog({
  open,
  onClose,
  filesLocked,
  owner,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  filesLocked: boolean;
  owner?: boolean;
  onSave: (body: { kind: Kind; title: string; body: string; date: string }, file: File | null) => Promise<void>;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [kind, setKind] = useState<Kind>(filesLocked ? "story" : "recording");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [date, setDate] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [recorder, setRecorder] = useState(false);
  useEffect(() => setRecorder(canRecord()), []);

  const needsFile = kind === "recording";
  function reset() {
    setKind(filesLocked ? "story" : "recording");
    setTitle("");
    setBody("");
    setDate("");
    setFile(null);
  }
  const close = () => {
    reset();
    onClose();
  };

  async function save() {
    setBusy(true);
    try {
      await onSave({ kind, title: title.trim(), body, date }, file);
      reset();
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={t("heritage.add")}
      width={560}
      isDirty={() => !!(title || body || date || file)}
      footer={
        <>
          <Button onClick={close}>{t("common.cancel")}</Button>
          <Button variant="filled" loading={busy} disabled={!title.trim() || (needsFile && !file)} onClick={() => void save()}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      <div className="prof-form">
        <RadioCardGroup<Kind>
          label={t("heritage.kindLabel")}
          name="heritage-kind"
          value={kind}
          onChange={(k) => {
            setKind(k);
            setFile(null);
          }}
          options={KINDS.map((k) => ({
            value: k,
            title: t(`heritage.kind.${k}`),
            icon: ICONS[k],
            disabled: filesLocked && k === "recording",
            reason: filesLocked && k === "recording" ? t("mem.needsPlan") : undefined,
          }))}
        />
        <Field label={t("heritage.title")}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t(`heritage.titleHint.${kind}`)} />
        </Field>
        <Field label={t("heritage.date")}>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={kind === "recipe" ? t("heritage.recipeBody") : t("heritage.body")}>
          <Textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        {filesLocked ? (
          <LockedFeature what={t("heritage.filesLocked")} owner={owner} />
        ) : (
          <>
            {needsFile && recorder && <VoiceRecorder key={String(open)} onRecorded={setFile} />}
            <Field label={needsFile ? t("heritage.audio") : t("heritage.photo")} help={needsFile ? t("heritage.audioHint") : undefined}>
              <Input
                key={kind}
                type="file"
                accept={needsFile ? "audio/*" : "image/*"}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </Field>
          </>
        )}
      </div>
    </Dialog>
  );
}
