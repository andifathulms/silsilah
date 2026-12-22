"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { resizeImage } from "@/lib/image-resize";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";

const MAX_MB = 5;

/** Set or change a person's profile photo (free on every plan). The photo shrinks to 1200 px first; only what is
 *  still over 5 MB after that is refused. `input` goes in the page once; `pick` opens the file chooser. */
export function useProfilePhoto(treeId: number, personId: number, onChanged: () => void) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(chosen: File) {
    setBusy(true);
    try {
      const file = await resizeImage(chosen, 1200);
      if (file.size > MAX_MB * 1024 * 1024) {
        toast({ tone: "error", message: t("error.tooLarge", { n: MAX_MB }) });
        return;
      }
      await api.setProfilePhoto(treeId, personId, file);
      onChanged();
      toast({ tone: "success", message: t("photo.saved") });
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  const input = (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void upload(f);
      }}
    />
  );
  return { input, busy, pick: () => ref.current?.click() };
}

/** The outline "Ganti foto" / "Tambah foto" under the photo of the person page (Profil frame 1). */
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
  const photo = useProfilePhoto(treeId, personId, onChanged);
  return (
    <>
      <Button icon={Camera} fullWidth loading={photo.busy} onClick={photo.pick}>
        {hasPhoto ? t("photo.change") : t("photo.add")}
      </Button>
      {photo.input}
    </>
  );
}
