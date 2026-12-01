"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { BookOpen, Gem, Mic, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { api, isPlanLimit, mediaUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { formatDate } from "@/lib/people";
import type { HeritageItem } from "@/lib/types";
import { useFeedback } from "@/components/ui/Feedback";
import LockedFeature from "@/components/billing/LockedFeature";

const KINDS: HeritageItem["kind"][] = ["recording", "story", "recipe", "heirloom"];
const ICONS = {
  recording: Mic,
  story: BookOpen,
  recipe: UtensilsCrossed,
  heirloom: Gem,
} as const;

/** Warisan: an elder's voice, the stories, the recipes and the heirlooms. */
export default function HeritagePanel({
  treeId,
  personId,
  canAdd,
  redacted,
  filesLocked,
}: {
  treeId: number;
  personId: number;
  canAdd: boolean;
  redacted?: boolean;
  /** No gallery on this plan: stories and recipes as text, no files. */
  filesLocked?: boolean;
}) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const uid = useId();
  const [items, setItems] = useState<HeritageItem[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<HeritageItem["kind"]>(filesLocked ? "story" : "recording");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [date, setDate] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.listHeritage(treeId, personId).then(setItems).catch(() => setItems([]));
  }, [treeId, personId]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createHeritage(treeId, personId, { kind, title: title.trim(), body, date }, file);
      setAdding(false);
      setTitle("");
      setBody("");
      setDate("");
      setFile(null);
      load();
    } catch (err) {
      if (!isPlanLimit(err))
        toast({ tone: "error", message: err instanceof Error ? err.message : t("feedback.failed") });
    } finally {
      setBusy(false);
    }
  }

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
      toast({ tone: "error", message: err instanceof Error ? err.message : t("feedback.failed") });
    }
  }

  const needsFile = kind === "recording";

  return (
    <div className="heritage">
      {redacted && <p className="muted">{t("heritage.private")}</p>}
      {items && items.length === 0 && !adding && !redacted && <p className="muted mb-0">{t("heritage.empty")}</p>}
      {KINDS.map((k) => {
        const list = items?.filter((i) => i.kind === k) ?? [];
        if (!list.length) return null;
        const Icon = ICONS[k];
        return (
          <div key={k} className="heritage-group">
            <div className="heritage-kind">
              <Icon size={15} aria-hidden /> {t(`heritage.kind.${k}`)}
            </div>
            {list.map((item) => (
              <article key={item.id} className="heritage-item">
                <div className="heritage-item-head">
                  <h3 className="heritage-title">{item.title}</h3>
                  {canAdd && (
                    <button
                      type="button"
                      className="icon-btn sm ghost"
                      onClick={() => remove(item)}
                      aria-label={`${t("heritage.delete")}: ${item.title}`}
                      title={t("heritage.delete")}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <div className="muted text-xs">
                  {[item.date && formatDate(item.date, locale), item.created_by_username].filter(Boolean).join(" · ")}
                </div>
                {item.file && item.file_kind === "audio" && (
                  <audio className="heritage-audio" controls preload="none" src={mediaUrl(item.file) ?? undefined} />
                )}
                {item.file && item.file_kind === "image" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="heritage-img" src={mediaUrl(item.file) ?? undefined} alt={item.title} loading="lazy" />
                )}
                {item.body && <p className="prewrap mb-0">{item.body}</p>}
              </article>
            ))}
          </div>
        );
      })}

      {canAdd && !adding && (
        <button type="button" className="sm" onClick={() => setAdding(true)}>
          <Plus size={14} /> {t("heritage.add")}
        </button>
      )}

      {adding && (
        <form className="facts-form" onSubmit={add}>
          <div className="field-row">
            <div className="field">
              <label htmlFor={`${uid}-kind`}>{t("heritage.kindLabel")}</label>
              <select id={`${uid}-kind`} value={kind} onChange={(e) => setKind(e.target.value as HeritageItem["kind"])}>
                {KINDS.map((k) => (
                  <option key={k} value={k} disabled={filesLocked && k === "recording"}>
                    {t(`heritage.kind.${k}`)}
                    {filesLocked && k === "recording" ? ` · ${t("upgrade.paid")}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${uid}-date`}>{t("heritage.date")}</label>
              <input id={`${uid}-date`} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor={`${uid}-title`}>{t("heritage.title")}</label>
            <input id={`${uid}-title`} value={title} onChange={(e) => setTitle(e.target.value)} required placeholder={t(`heritage.titleHint.${kind}`)} />
          </div>
          {filesLocked ? (
            <LockedFeature what={t("heritage.filesLocked")} />
          ) : (
          <div className="field">
            <label htmlFor={`${uid}-file`}>{needsFile ? t("heritage.audio") : t("heritage.photo")}</label>
            <input
              id={`${uid}-file`}
              type="file"
              accept={needsFile ? "audio/*" : "image/*"}
              required={needsFile}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {needsFile && <p className="hint">{t("heritage.audioHint")}</p>}
          </div>
          )}
          <div className="field">
            <label htmlFor={`${uid}-body`}>{kind === "recipe" ? t("heritage.recipeBody") : t("heritage.body")}</label>
            <textarea id={`${uid}-body`} rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <div className="form-actions">
            <button type="button" onClick={() => setAdding(false)}>{t("common.cancel")}</button>
            <button type="submit" className="primary" disabled={busy || !title.trim() || (needsFile && !file)}>
              {busy ? t("common.saving") : t("common.save")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
