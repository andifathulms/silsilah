"use client";

import { useEffect, useRef, useState } from "react";
import { api, mediaUrl } from "@/lib/api";
import type { MediaItem } from "@/lib/types";
import { ImagePlus, Lock, X } from "lucide-react";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import LockedFeature from "@/components/billing/LockedFeature";
import { useFeedback } from "@/components/ui/Feedback";

interface Props {
  treeId: number;
  personId: number;
  canEdit: boolean;
  /** When the person is living and viewer lacks access, the backend returns
   * nothing — show a privacy hint instead of an empty gallery. */
  redacted?: boolean;
  /** The plan doesn't include the gallery: show the lock instead of upload. */
  locked?: boolean;
}

/**
 * Photo gallery for a Person (PRD #22). Each item is a photo with an optional
 * caption + life-event date. Upload/delete gated to Editor+.
 */
export default function MediaGallery({
  treeId,
  personId,
  canEdit,
  redacted,
  locked,
}: Props) {
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [caption, setCaption] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      setItems(await api.listMedia(treeId, personId));
    } catch {
      setItems([]);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId, personId]);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError(t("media.chooseFirst"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.uploadMedia(treeId, personId, file, caption, eventDate);
      setCaption("");
      setEventDate("");
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (err) {
      setError(humanizeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    const ok = await confirm({
      title: t("media.deleteTitle"),
      body: t("media.deleteConfirm"),
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!ok) return;
    await api.deleteMedia(treeId, personId, id);
    await load();
  }

  return (
    <div>
      {redacted && (
        <p className="legacy-note"><Lock size={15} /> {t("media.privacyHidden")}</p>
      )}

      {items.length === 0 ? (
        <p className={`muted ${redacted ? "mb-0" : ""}`}>
          {t("media.none")}{canEdit ? t("media.addStart") : ""}
        </p>
      ) : (
        <div className="media-grid">
          {items.map((m) => (
            <figure key={m.id} className="media-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(m.image) ?? ""} alt={m.caption || "photo"} />
              {canEdit && (
                <button className="media-del" onClick={() => remove(m.id)} title={t("common.delete")} aria-label={t("common.delete")}>
                  <X size={14} />
                </button>
              )}
              {(m.caption || m.event_date) && (
                <figcaption className="media-cap">
                  {m.caption}
                  {m.event_date ? ` · ${m.event_date}` : ""}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}

      {canEdit && locked && <LockedFeature what={t("media.lockedWhat")} />}
      {canEdit && !locked && (
        <form onSubmit={upload} className="upload-box">
          <label>{t("media.addPhoto")}</label>
          <input ref={fileRef} type="file" accept="image/*" />
          <div className="upload-row">
            <input
              placeholder={t("media.captionPh")}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              aria-label={t("media.dateLabel")}
            />
            <button className="primary" type="submit" disabled={busy}>
              <ImagePlus size={16} /> {busy ? t("common.saving") : t("media.upload")}
            </button>
          </div>
          {error && <div className="error">{error}</div>}
        </form>
      )}
    </div>
  );
}
