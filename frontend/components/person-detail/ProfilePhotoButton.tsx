"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { useFeedback } from "@/components/ui/Feedback";

/** Set or change a person's profile photo (free on every plan). */
export default function ProfilePhotoButton({
  treeId,
  personId,
  hasPhoto,
  onChanged,
}: {
  treeId: number;
  personId: number;
  hasPhoto: boolean;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast({ tone: "error", message: t("photo.tooBig") });
      return;
    }
    setBusy(true);
    try {
      await api.setProfilePhoto(treeId, personId, file);
      onChanged();
      toast({ tone: "success", message: t("photo.saved") });
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <button
        type="button"
        className="profile-photo-btn"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={hasPhoto ? t("photo.change") : t("photo.add")}
        title={hasPhoto ? t("photo.change") : t("photo.add")}
      >
        <Camera size={15} />
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
        }}
      />
    </>
  );
}
