"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input } from "@/components/ui/Field";
import { api, mediaUrl } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { MediaItem } from "@/lib/types";

/** After a batch of uploads, once per photo: "Keterangan (opsional)" and "Tanggal peristiwa (opsional)" (07 Task 26.1;
 *  spec-pages §1.10). "Lewati" moves on without a change. */
export default function UploadDetailsDialog({
  treeId,
  personId,
  items,
  onDone,
}: {
  treeId: number;
  personId: number;
  items: MediaItem[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const [at, setAt] = useState(0);
  const [caption, setCaption] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const item = items[at];

  function next() {
    setCaption("");
    setDate("");
    if (at + 1 >= items.length) onDone();
    else setAt(at + 1);
  }

  async function save() {
    if (!item) return;
    if (!caption.trim() && !date) {
      next();
      return;
    }
    setBusy(true);
    try {
      await api.updateMedia(treeId, personId, item.id, { caption: caption.trim(), event_date: date || null });
      next();
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={!!item}
      onClose={onDone}
      title={t("mem.detailsTitle", { n: at + 1, of: items.length })}
      width={440}
      footer={
        <>
          <Button onClick={next}>{t("mem.skip")}</Button>
          <Button variant="filled" loading={busy} onClick={() => void save()}>{t("common.save")}</Button>
        </>
      }
    >
      {item && (
        <div className="prof-form">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="prof-details-img" src={mediaUrl(item.image) ?? ""} alt="" />
          <Field label={t("mem.caption")}>
            <Input value={caption} placeholder={t("mem.captionPh")} onChange={(e) => setCaption(e.target.value)} />
          </Field>
          <Field label={t("mem.eventDate")}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
      )}
    </Dialog>
  );
}
