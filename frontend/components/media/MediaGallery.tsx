"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Ellipsis, Image as ImageIcon, ImagePlus, Lock, Plus } from "lucide-react";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import Lightbox from "@/components/ui/Lightbox";
import Menu, { MenuItem } from "@/components/ui/Menu";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { api, isPlanLimit, mediaUrl } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { dayLong } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { resizeImage } from "@/lib/image-resize";
import type { MediaItem } from "@/lib/types";
import UploadDetailsDialog from "./UploadDetailsDialog";

interface Props {
  treeId: number;
  personId: number;
  /** The person's name, for "Foto {nama}". */
  personName: string;
  canEdit: boolean;
  /** A living person seen by a Pembaca: the server sends no photos. */
  redacted?: boolean;
  /** The plan has no gallery: a locked tile instead of "Tambah foto"; existing photos stay. */
  locked?: boolean;
}

interface Upload {
  id: number;
  file: File;
  progress: number;
  failed: boolean;
}

const AT_ONCE = 2;

/**
 * Foto (07 Task 26.1; spec-pages §1.10): square tiles that open the lightbox, "Tambah foto" first for writers. Each
 * chosen file shrinks to 2048 px, then uploads with its progress, two at a time; a failed one can be tried again.
 * After a batch the details dialog asks once per photo for a caption and a date.
 */
export default function MediaGallery({ treeId, personId, personName, canEdit, redacted, locked }: Props) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [details, setDetails] = useState<MediaItem[] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const queue = useRef<Upload[]>([]);
  const running = useRef(0);
  const batch = useRef<MediaItem[]>([]);
  const nextId = useRef(1);

  const load = useCallback(() => {
    setError(null);
    api.listMedia(treeId, personId).then(setItems, setError);
  }, [treeId, personId]);
  useEffect(load, [load]);

  const patch = (id: number, change: Partial<Upload>) => setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...change } : u)));

  const pump = useCallback(() => {
    while (running.current < AT_ONCE && queue.current.length) {
      const job = queue.current.shift()!;
      running.current += 1;
      void (async () => {
        try {
          const file = await resizeImage(job.file);
          const item = await api.uploadMedia(treeId, personId, file, "", "", (f) => patch(job.id, { progress: Math.round(f * 100) }));
          batch.current.push(item);
          setUploads((list) => list.filter((u) => u.id !== job.id));
          setItems((list) => [...(list ?? []), item]);
        } catch (err) {
          if (isPlanLimit(err)) setUploads((list) => list.filter((u) => u.id !== job.id));
          else patch(job.id, { failed: true });
        } finally {
          running.current -= 1;
          if (!running.current && !queue.current.length && batch.current.length) {
            setDetails(batch.current);
            batch.current = [];
          }
          pump();
        }
      })();
    }
  }, [treeId, personId]);

  function choose(files: FileList | null) {
    const jobs = [...(files ?? [])].map((file) => ({ id: nextId.current++, file, progress: 0, failed: false }));
    if (!jobs.length) return;
    setUploads((list) => [...list, ...jobs]);
    queue.current.push(...jobs);
    pump();
    if (input.current) input.current.value = "";
  }

  function retry(u: Upload) {
    const job = { ...u, progress: 0, failed: false };
    patch(u.id, job);
    queue.current.push(job);
    pump();
  }

  async function remove(m: MediaItem) {
    const ok = await confirm({ title: t("mem.deletePhotoTitle"), body: t("mem.deletePhotoBody"), confirmLabel: t("mem.deletePhoto"), danger: true });
    if (!ok) return;
    try {
      await api.deleteMedia(treeId, personId, m.id);
      setOpen(null);
      load();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    }
  }

  if (error) return <ErrorState level="section" error={error} onRetry={load} />;
  if (!items)
    return (
      <SkeletonScreen>
        <div className="prof-grid">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={112} radius="md" />
          ))}
        </div>
      </SkeletonScreen>
    );

  const alt = (m: MediaItem) => m.caption || t("pp.photoAlt", { name: personName });
  const picker = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      multiple
      hidden
      aria-label={t("photo.add")}
      onChange={(e) => choose(e.target.files)}
    />
  );
  const lockedTile = (
    <button type="button" className="prof-tile is-locked" onClick={() => openUpgradeSheet({ limit: "gallery", allowed: null })}>
      <Lock size={24} aria-hidden />
      <span>{t("mem.locked")}</span>
    </button>
  );

  return (
    <div className="prof-photos">
      {redacted && (
        <p className="prof-lock-row"><Lock size={16} aria-hidden /> {t("media.privacyHidden")}</p>
      )}
      {items.length === 0 && uploads.length === 0 ? (
        <div className="card prof-empty">
          <span className="prof-empty-icon"><ImageIcon size={24} aria-hidden /></span>
          <p className="prof-answer">{t("media.none")}</p>
          {canEdit && (locked ? lockedTile : <Button icon={Plus} onClick={() => input.current?.click()}>{t("photo.add")}</Button>)}
        </div>
      ) : (
        <div className="prof-grid">
          {canEdit &&
            (locked ? (
              lockedTile
            ) : (
              <button type="button" className="prof-tile is-add" onClick={() => input.current?.click()}>
                <ImagePlus size={24} aria-hidden />
                <span>{t("photo.add")}</span>
              </button>
            ))}
          {items.map((m, i) => (
            <button key={m.id} type="button" className="prof-tile" aria-label={alt(m)} onClick={() => setOpen(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(m.image) ?? ""} alt="" loading="lazy" />
            </button>
          ))}
          {uploads.map((u) =>
            u.failed ? (
              <div key={u.id} className="prof-tile is-failed">
                <span>{t("mem.failed")}</span>
                <Button variant="text" size={40} onClick={() => retry(u)}>{t("common.retry")}</Button>
              </div>
            ) : (
              <div
                key={u.id}
                className="prof-tile is-uploading"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={u.progress}
                aria-label={t("mem.uploading", { name: u.file.name })}
              >
                <span className="num">{u.progress}%</span>
                <span className="prof-tile-bar" style={{ width: `${u.progress}%` }} />
              </div>
            )
          )}
        </div>
      )}
      {canEdit && !locked && picker}
      {open != null && items[open] && (
        <Lightbox
          images={items.map((m) => ({
            src: mediaUrl(m.image) ?? "",
            alt: alt(m),
            caption: [m.caption, m.event_date ? dayLong(m.event_date, locale) : ""].filter(Boolean).join(" · ") || undefined,
          }))}
          index={open}
          onIndexChange={setOpen}
          onClose={() => setOpen(null)}
          actions={
            canEdit ? (
              <Menu label={t("mem.photoMenu")} triggerClassName="icon-btn" trigger={<Ellipsis className="icon" aria-hidden />}>
                <MenuItem danger onSelect={() => void remove(items[open])}>{t("mem.deletePhoto")}</MenuItem>
              </Menu>
            ) : undefined
          }
        />
      )}
      {details && (
        <UploadDetailsDialog
          treeId={treeId}
          personId={personId}
          items={details}
          onDone={() => {
            setDetails(null);
            load();
          }}
        />
      )}
    </div>
  );
}
